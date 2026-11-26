import { soundEngine } from '../audio/soundEngine';
import { ENEMY_BY_ID } from '../data/enemies';
import { TILE_SIZE, ZONE_MAPS, isTileSolid } from '../data/maps';
import { BARGAIN_BIN_SPOTS } from '../data/pacifiedSpots';
import { GABE_REPEAT_GREETING } from '../data/shop';
import type { Direction, MapEnemySpawn, MapInteractable, MapNpc, ZoneId } from '../data/types';
import { useBattleStore } from '../state/battleStore';
import { useGameStore } from '../state/gameStore';
import { drawCharacter, drawSprite, drawTile } from './spriteRenderer';

export const LOGICAL_WIDTH = 480;
export const LOGICAL_HEIGHT = 270;

const STEP_DURATION_SEC = 0.145;
const FADE_DURATION_SEC = 0.16;
const ENEMY_CONTACT_COOLDOWN_SEC = 2.2;

const DIR_OFFSET: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

interface RuntimeEnemy {
  spawn: MapEnemySpawn;
  x: number;
  y: number;
  phase: number;
}

interface PendingPortal {
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  targetFacing: Direction;
}

export class OverworldController {
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  // Input priority stack (most recently pressed movement key wins)
  private heldDirections: Direction[] = [];

  // Smooth tile interpolation for Randy
  private playerFrom = { x: 6, y: 5 };
  private playerTo = { x: 6, y: 5 };
  private playerFacing: Direction = 'down';
  private isStepping = false;
  private stepProgress = 0;
  private walkToggle: 0 | 1 = 0;

  // Smooth tile interpolation for Woofer
  private wooferFrom = { x: 6, y: 4 };
  private wooferTo = { x: 6, y: 4 };
  private wooferFacing: Direction = 'down';
  private wooferStepping = false;

  // Zone tracking & fade transition
  private activeZoneId: ZoneId = 'apartment';
  private fadeAlpha = 0;
  private fadeMode: 'none' | 'out' | 'in' = 'none';
  private pendingPortal: PendingPortal | null = null;

  // Runtime patrolling enemies & contact grace period
  private runtimeEnemies: RuntimeEnemy[] = [];
  private enemyContactCooldown = 0;
  private wasBattleActive = false;

  // Woofer vinyl-sniffing proximity tracker (bark once per approach within 4 tiles)
  private alertedCacheIds = new Set<string>();
  private wooferSniffActive = false;

  // Facing overrides when talking to NPCs
  private npcFacingOverrides = new Map<string, Direction>();

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.syncFromStore();
  }

  public start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setDirectionHeld(dir: Direction, held: boolean): void {
    this.heldDirections = this.heldDirections.filter((d) => d !== dir);
    if (held) {
      this.heldDirections.push(dir);
    }
  }

  public clearHeldDirections(): void {
    this.heldDirections = [];
  }

  public syncFromStore(): void {
    const state = useGameStore.getState();
    this.activeZoneId = state.currentZone;
    this.playerFrom = { ...state.playerPos };
    this.playerTo = { ...state.playerPos };
    this.playerFacing = state.playerFacing;
    this.wooferFrom = { ...state.wooferPos };
    this.wooferTo = { ...state.wooferPos };
    this.wooferFacing = state.wooferFacing;
    this.isStepping = false;
    this.wooferStepping = false;
    this.stepProgress = 0;
    this.npcFacingOverrides.clear();
    this.alertedCacheIds.clear();
    this.wooferSniffActive = false;
    this.initZoneEnemies(state.currentZone);
  }

  private getPacifiedStoreAliens(): Array<{
    enemyId: string;
    name: string;
    spriteKey: string;
    x: number;
    y: number;
    dialogue: string;
  }> {
    if (this.activeZoneId !== 'record_store') return [];
    const pacified = useGameStore.getState().flags.pacifiedEnemies;
    return BARGAIN_BIN_SPOTS.filter((spot) => Boolean(pacified[spot.enemyId]))
      .map((spot) => {
        const def = ENEMY_BY_ID[spot.enemyId];
        if (!def) return null;
        return {
          enemyId: def.id,
          name: def.name,
          spriteKey: def.spriteKey,
          x: spot.x,
          y: spot.y,
          dialogue: def.pacifiedDialogue,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  private initZoneEnemies(zoneId: ZoneId): void {
    const map = ZONE_MAPS[zoneId];
    const defeated = useGameStore.getState().flags.defeatedSquads;
    this.runtimeEnemies = map.enemies
      .filter((spawn) => !defeated[spawn.id])
      .map((spawn, idx) => ({
        spawn,
        x: spawn.x,
        y: spawn.y,
        phase: idx * 1.4,
      }));
  }

  public tryInteract(): boolean {
    const state = useGameStore.getState();
    if (
      state.screen !== 'playing' ||
      state.activeDialogue ||
      state.activeModal !== 'none' ||
      state.foundVinylPopup !== null ||
      useBattleStore.getState().active ||
      this.fadeMode !== 'none' ||
      this.isStepping
    ) {
      return false;
    }

    const map = ZONE_MAPS[this.activeZoneId];
    const offset = DIR_OFFSET[this.playerFacing];
    const fx = this.playerTo.x + offset.x;
    const fy = this.playerTo.y + offset.y;

    // 1. Check direct NPC in front
    let npc = this.findNpcAt(map.npcs, fx, fy);

    // 2. Allow talking across shop counters (e.g. Gabe behind front counter)
    if (
      !npc &&
      fy >= 0 &&
      fy < map.height &&
      fx >= 0 &&
      fx < map.width &&
      map.tiles[fy][fx] === 'counter'
    ) {
      npc = this.findNpcAt(map.npcs, fx + offset.x, fy + offset.y);
    }

    if (npc) {
      this.npcFacingOverrides.set(npc.id, oppositeDirection(this.playerFacing));
      soundEngine.playSfx('menuConfirm');
      if (npc.action === 'shop_clerk') {
        const pages = state.flags.metGabe ? GABE_REPEAT_GREETING : npc.dialogue;
        state.setFlag('metGabe', true);
        state.openDialogue(pages, 'shop');
      } else {
        state.openDialogue(npc.dialogue);
      }
      this.clearHeldDirections();
      return true;
    }

    // 2.5 Check pacified aliens browsing the Needle Drop Records Bargain Bin
    const pacifiedAlien = this.getPacifiedStoreAliens().find(
      (alien) => alien.x === fx && alien.y === fy,
    );
    if (pacifiedAlien) {
      soundEngine.playSfx('grooveChime');
      state.openDialogue([
        {
          speaker: `${pacifiedAlien.name} (Vibing)`,
          text: `"${pacifiedAlien.dialogue}"`,
        },
      ]);
      this.clearHeldDirections();
      return true;
    }

    // 3. Check interactables (bed, turntable, crate, signs, hidden caches)
    const interactable = this.findInteractableAt(map.interactables, fx, fy);
    if (interactable) {
      if (interactable.action === 'turntable' || interactable.action === 'crate') {
        soundEngine.playSfx('menuConfirm');
        state.openModal('crate');
        this.clearHeldDirections();
        return true;
      }

      if (interactable.action === 'hidden_cache' && interactable.cacheVinylId) {
        if (!state.flags.collectedCaches[interactable.id]) {
          soundEngine.playSfx('victory');
          state.collectHiddenVinylCache(interactable.id, interactable.cacheVinylId);
        } else {
          soundEngine.playSfx('menuConfirm');
          state.openDialogue([
            {
              speaker: interactable.speaker ?? 'Maple Street',
              text: 'Just rustling leaves now. Woofer looks immensely proud of his golden nose.',
            },
          ]);
        }
        this.clearHeldDirections();
        return true;
      }

      if (interactable.action === 'heal_bed') {
        state.healPartyFull();
        soundEngine.playSfx('grooveChime');
      } else {
        soundEngine.playSfx('menuConfirm');
      }
      state.openDialogue(interactable.dialogue);
      this.clearHeldDirections();
      return true;
    }

    // 4. Check enemies directly in front (Inspector Silence plays 3-line confrontation first!)
    const enemy = this.runtimeEnemies.find(
      (e) => Math.abs(e.x - fx) < 0.75 && Math.abs(e.y - fy) < 0.75,
    );
    if (enemy) {
      this.enemyContactCooldown = ENEMY_CONTACT_COOLDOWN_SEC;
      this.clearHeldDirections();
      if (enemy.spawn.isBoss) {
        soundEngine.playSfx('menuConfirm');
        state.openDialogue(enemy.spawn.encounterDialogue, 'none', {
          squadId: enemy.spawn.id,
          enemyIds: [enemy.spawn.enemyId],
        });
      } else {
        useBattleStore.getState().startBattle(enemy.spawn.id, [enemy.spawn.enemyId]);
      }
      return true;
    }

    return false;
  }

  private findNpcAt(npcs: MapNpc[], x: number, y: number): MapNpc | undefined {
    return npcs.find((npc) => npc.x === x && npc.y === y);
  }

  private findInteractableAt(
    interactables: MapInteractable[],
    x: number,
    y: number,
  ): MapInteractable | undefined {
    return interactables.find((item) => item.x === x && item.y === y);
  }

  private update(dt: number): void {
    const state = useGameStore.getState();
    const battleActive = useBattleStore.getState().active;

    if (state.screen !== 'playing') {
      this.clearHeldDirections();
      if (state.currentZone !== this.activeZoneId) {
        this.syncFromStore();
      }
      return;
    }

    if (battleActive) {
      this.wasBattleActive = true;
      this.clearHeldDirections();
      return;
    }

    // Just returned from battle: prune defeated squads & grant flee grace period
    if (this.wasBattleActive) {
      this.wasBattleActive = false;
      this.enemyContactCooldown = ENEMY_CONTACT_COOLDOWN_SEC;
      const defeated = state.flags.defeatedSquads;
      this.runtimeEnemies = this.runtimeEnemies.filter((e) => !defeated[e.spawn.id]);
    }

    // Detect external zone changes or Demo Restart position reset
    const teleported =
      !this.isStepping &&
      (Math.abs(state.playerPos.x - this.playerTo.x) > 1 ||
        Math.abs(state.playerPos.y - this.playerTo.y) > 1);
    if ((state.currentZone !== this.activeZoneId || teleported) && this.fadeMode === 'none') {
      this.syncFromStore();
    }

    // Handle zone fade transitions
    if (this.fadeMode === 'out') {
      this.fadeAlpha = Math.min(1, this.fadeAlpha + dt / FADE_DURATION_SEC);
      if (this.fadeAlpha >= 1 && this.pendingPortal) {
        const portal = this.pendingPortal;
        this.pendingPortal = null;
        state.transitionZone(
          portal.targetZone,
          portal.targetX,
          portal.targetY,
          portal.targetFacing,
        );
        this.syncFromStore();
        this.fadeMode = 'in';
      }
      return;
    }

    if (this.fadeMode === 'in') {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt / FADE_DURATION_SEC);
      if (this.fadeAlpha <= 0) {
        this.fadeMode = 'none';
      }
      return;
    }

    // Freeze overworld simulation while dialogue, modal, or vinyl popup is open
    if (state.activeDialogue || state.activeModal !== 'none' || state.foundVinylPopup !== null) {
      this.clearHeldDirections();
      return;
    }

    if (this.enemyContactCooldown > 0) {
      this.enemyContactCooldown = Math.max(0, this.enemyContactCooldown - dt);
    }

    this.updateEnemies(dt);
    this.updatePlayerMovement(dt);
    this.updateWooferSniffing();
    this.checkEnemyContact();
  }

  private updateWooferSniffing(): void {
    const map = ZONE_MAPS[this.activeZoneId];
    const collected = useGameStore.getState().flags.collectedCaches;
    const px = this.getInterpolatedPlayerX();
    const py = this.getInterpolatedPlayerY();

    let nearAnyUncollected = false;

    for (const inter of map.interactables) {
      if (inter.action !== 'hidden_cache') continue;
      if (collected[inter.id]) {
        this.alertedCacheIds.delete(inter.id);
        continue;
      }

      const dist = Math.hypot(px - inter.x, py - inter.y);
      if (dist <= 4.0) {
        nearAnyUncollected = true;
        if (!this.alertedCacheIds.has(inter.id)) {
          this.alertedCacheIds.add(inter.id);
          soundEngine.playSfx('wooferBark');
        }
      } else if (dist > 4.8) {
        this.alertedCacheIds.delete(inter.id);
      }
    }

    this.wooferSniffActive = nearAnyUncollected;
  }

  private updatePlayerMovement(dt: number): void {
    if (this.isStepping) {
      this.stepProgress += dt / STEP_DURATION_SEC;
      if (this.stepProgress >= 1) {
        this.stepProgress = 0;
        this.isStepping = false;
        this.wooferStepping = false;
        this.playerFrom = { ...this.playerTo };
        this.wooferFrom = { ...this.wooferTo };

        useGameStore
          .getState()
          .setPlayerState(
            { ...this.playerTo },
            this.playerFacing,
            { ...this.wooferTo },
            this.wooferFacing,
          );

        if (this.checkPortalAt(this.playerTo.x, this.playerTo.y)) {
          return;
        }
      } else {
        return;
      }
    }

    const desiredDir = this.heldDirections[this.heldDirections.length - 1];
    if (!desiredDir) return;

    this.playerFacing = desiredDir;
    const offset = DIR_OFFSET[desiredDir];
    const nextX = this.playerTo.x + offset.x;
    const nextY = this.playerTo.y + offset.y;

    if (this.canWalkTo(nextX, nextY)) {
      const prevPlayerX = this.playerTo.x;
      const prevPlayerY = this.playerTo.y;

      this.playerFrom = { x: prevPlayerX, y: prevPlayerY };
      this.playerTo = { x: nextX, y: nextY };
      this.isStepping = true;
      this.stepProgress = 0;
      this.walkToggle = this.walkToggle === 0 ? 1 : 0;

      // Woofer trails smoothly 1 tile behind Randy
      if (this.wooferTo.x !== prevPlayerX || this.wooferTo.y !== prevPlayerY) {
        this.wooferFrom = { ...this.wooferTo };
        this.wooferTo = { x: prevPlayerX, y: prevPlayerY };
        this.wooferFacing = directionFromDelta(
          this.wooferTo.x - this.wooferFrom.x,
          this.wooferTo.y - this.wooferFrom.y,
          this.playerFacing,
        );
        this.wooferStepping = true;
      } else {
        this.wooferFacing = this.playerFacing;
        this.wooferStepping = false;
      }
    } else {
      // Update facing even when blocked against a wall or NPC
      useGameStore
        .getState()
        .setPlayerState(
          { ...this.playerTo },
          this.playerFacing,
          { ...this.wooferTo },
          this.wooferFacing,
        );
    }
  }

  private canWalkTo(x: number, y: number): boolean {
    const map = ZONE_MAPS[this.activeZoneId];
    if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
      return false;
    }

    if (isTileSolid(map.tiles[y][x])) {
      return false;
    }

    if (map.npcs.some((npc) => npc.x === x && npc.y === y)) {
      return false;
    }

    if (this.getPacifiedStoreAliens().some((alien) => alien.x === x && alien.y === y)) {
      return false;
    }

    for (const prop of map.props) {
      if (!prop.solid) continue;
      if (
        x >= prop.x &&
        x < prop.x + prop.widthTiles &&
        y >= prop.y &&
        y < prop.y + prop.heightTiles
      ) {
        return false;
      }
    }

    return true;
  }

  private checkPortalAt(x: number, y: number): boolean {
    const map = ZONE_MAPS[this.activeZoneId];
    const portal = map.portals.find((p) => p.x === x && p.y === y);
    if (!portal) return false;

    this.pendingPortal = {
      targetZone: portal.targetZone,
      targetX: portal.targetX,
      targetY: portal.targetY,
      targetFacing: portal.targetFacing,
    };
    this.fadeMode = 'out';
    this.fadeAlpha = 0;
    return true;
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.runtimeEnemies) {
      const axis = enemy.spawn.patrolAxis ?? 'none';
      const radius = enemy.spawn.patrolRadius ?? 0;
      const speed = enemy.spawn.patrolSpeed ?? 1;
      if (axis === 'none' || radius <= 0) continue;

      enemy.phase += dt * speed;
      const wave = Math.sin(enemy.phase) * radius;
      if (axis === 'x') {
        enemy.x = enemy.spawn.x + wave;
        enemy.y = enemy.spawn.y;
      } else {
        enemy.x = enemy.spawn.x;
        enemy.y = enemy.spawn.y + wave;
      }
    }
  }

  private checkEnemyContact(): void {
    if (this.enemyContactCooldown > 0 || this.runtimeEnemies.length === 0) return;

    const px = this.getInterpolatedPlayerX();
    const py = this.getInterpolatedPlayerY();

    for (const enemy of this.runtimeEnemies) {
      const dx = px - enemy.x;
      const dy = py - enemy.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.72) {
        this.enemyContactCooldown = ENEMY_CONTACT_COOLDOWN_SEC;
        this.clearHeldDirections();
        if (enemy.spawn.isBoss) {
          soundEngine.playSfx('menuConfirm');
          useGameStore.getState().openDialogue(enemy.spawn.encounterDialogue, 'none', {
            squadId: enemy.spawn.id,
            enemyIds: [enemy.spawn.enemyId],
          });
        } else {
          useBattleStore.getState().startBattle(enemy.spawn.id, [enemy.spawn.enemyId]);
        }
        return;
      }
    }
  }

  private getInterpolatedPlayerX(): number {
    if (!this.isStepping) return this.playerTo.x;
    return this.playerFrom.x + (this.playerTo.x - this.playerFrom.x) * this.stepProgress;
  }

  private getInterpolatedPlayerY(): number {
    if (!this.isStepping) return this.playerTo.y;
    return this.playerFrom.y + (this.playerTo.y - this.playerFrom.y) * this.stepProgress;
  }

  private getInterpolatedWooferX(): number {
    if (!this.wooferStepping) return this.wooferTo.x;
    return this.wooferFrom.x + (this.wooferTo.x - this.wooferFrom.x) * this.stepProgress;
  }

  private getInterpolatedWooferY(): number {
    if (!this.wooferStepping) return this.wooferTo.y;
    return this.wooferFrom.y + (this.wooferTo.y - this.wooferFrom.y) * this.stepProgress;
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const map = ZONE_MAPS[this.activeZoneId];
    const mapPixelW = map.width * TILE_SIZE;
    const mapPixelH = map.height * TILE_SIZE;

    // Clear logical viewport
    ctx.fillStyle = '#151221';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const playerPxX = this.getInterpolatedPlayerX() * TILE_SIZE;
    const playerPxY = this.getInterpolatedPlayerY() * TILE_SIZE;

    // Camera calculation: center smaller interiors, follow smoothly on larger maps
    let camX = 0;
    let camY = 0;
    if (mapPixelW <= LOGICAL_WIDTH) {
      camX = -Math.floor((LOGICAL_WIDTH - mapPixelW) / 2);
    } else {
      const targetX = playerPxX + TILE_SIZE / 2 - LOGICAL_WIDTH / 2;
      camX = Math.max(0, Math.min(mapPixelW - LOGICAL_WIDTH, targetX));
    }

    if (mapPixelH <= LOGICAL_HEIGHT) {
      camY = -Math.floor((LOGICAL_HEIGHT - mapPixelH) / 2);
    } else {
      const targetY = playerPxY + TILE_SIZE / 2 - LOGICAL_HEIGHT / 2;
      camY = Math.max(0, Math.min(mapPixelH - LOGICAL_HEIGHT, targetY));
    }

    camX = Math.round(camX);
    camY = Math.round(camY);

    // Subtle interior room outer frame
    if (mapPixelW < LOGICAL_WIDTH || mapPixelH < LOGICAL_HEIGHT) {
      ctx.fillStyle = '#262138';
      ctx.fillRect(-camX - 3, -camY - 3, mapPixelW + 6, mapPixelH + 6);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(-camX - 1, -camY - 1, mapPixelW + 2, mapPixelH + 2);
    }

    // Draw visible tile slice
    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(map.width - 1, Math.ceil((camX + LOGICAL_WIDTH) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(map.height - 1, Math.ceil((camY + LOGICAL_HEIGHT) / TILE_SIZE));

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        drawTile(ctx, map.tiles[row][col], col * TILE_SIZE - camX, row * TILE_SIZE - camY);
      }
    }

    // Subtle golden sparkle on uncollected hidden vinyl caches when Woofer sniffs nearby
    const collectedCaches = useGameStore.getState().flags.collectedCaches;
    for (const inter of map.interactables) {
      if (inter.action !== 'hidden_cache' || collectedCaches[inter.id]) continue;
      const pulse = Math.sin(this.elapsed * 5.5 + inter.x);
      if (pulse > 0.1) {
        const sx = Math.round(inter.x * TILE_SIZE - camX + 6);
        const sy = Math.round(inter.y * TILE_SIZE - camY + 4);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx, sy + 1, 4, 1);
        ctx.fillRect(sx + 1, sy, 2, 3);
      }
    }

    // Build Y-sorted draw queue for characters, NPCs, enemies, and large props
    interface Renderable {
      sortY: number;
      draw: () => void;
    }

    const renderables: Renderable[] = [];

    // Large Props (e.g. hovering chrome UFO in the cul-de-sac)
    for (const prop of map.props) {
      const hoverOffset = prop.spriteKey === 'prop_ufo' ? Math.round(Math.sin(this.elapsed * 2.6) * 1.5) : 0;
      const drawX = prop.x * TILE_SIZE - camX;
      const drawY = prop.y * TILE_SIZE - camY + hoverOffset;
      renderables.push({
        sortY: (prop.y + prop.heightTiles - 0.2) * TILE_SIZE,
        draw: () => {
          drawSprite(
            ctx,
            prop.spriteKey,
            drawX,
            drawY,
            prop.widthTiles * TILE_SIZE,
            prop.heightTiles * TILE_SIZE,
          );
        },
      });
    }

    // NPCs
    for (const npc of map.npcs) {
      const drawX = npc.x * TILE_SIZE - camX;
      const drawY = npc.y * TILE_SIZE - camY;
      renderables.push({
        sortY: npc.y * TILE_SIZE,
        draw: () => {
          ctx.fillStyle = 'rgba(20, 18, 36, 0.28)';
          ctx.fillRect(drawX + 3, drawY + 13, 10, 2);
          drawSprite(ctx, npc.spriteKey, drawX, drawY);
        },
      });
    }

    // Enemies
    for (const enemy of this.runtimeEnemies) {
      const drawX = enemy.x * TILE_SIZE - camX;
      const bob = Math.round(Math.sin(this.elapsed * 4 + enemy.phase) * 1);
      const drawY = enemy.y * TILE_SIZE - camY + bob;
      renderables.push({
        sortY: enemy.y * TILE_SIZE,
        draw: () => {
          ctx.fillStyle = 'rgba(20, 18, 36, 0.3)';
          ctx.fillRect(Math.round(drawX) + 3, Math.round(enemy.y * TILE_SIZE - camY) + 13, 10, 2);
          drawSprite(ctx, enemy.spawn.spriteKey, drawX, drawY);

          // Tiny boss crown/alert glint above Inspector Silence
          if (enemy.spawn.isBoss) {
            ctx.fillStyle = '#1e1b2e';
            ctx.fillRect(Math.round(drawX) + 5, Math.round(drawY) - 6, 6, 5);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(Math.round(drawX) + 6, Math.round(drawY) - 5, 4, 3);
          }
        },
      });
    }

    // Pacified aliens happily bobbing near the Needle Drop Records Bargain Bin
    const pacifiedAliens = this.getPacifiedStoreAliens();
    pacifiedAliens.forEach((alien, idx) => {
      const drawX = alien.x * TILE_SIZE - camX;
      const bob = Math.round(Math.sin(this.elapsed * 5.2 + idx * 1.3) * 1.5);
      const drawY = alien.y * TILE_SIZE - camY + bob;
      renderables.push({
        sortY: alien.y * TILE_SIZE,
        draw: () => {
          ctx.fillStyle = 'rgba(20, 18, 36, 0.28)';
          ctx.fillRect(drawX + 3, alien.y * TILE_SIZE - camY + 13, 10, 2);
          drawSprite(ctx, alien.spriteKey, drawX, drawY);

          // Tiny floating emerald musical note over vibing alien
          const noteY = drawY - 7 + Math.round(Math.cos(this.elapsed * 4 + idx) * 1);
          ctx.fillStyle = '#1e1b2e';
          ctx.fillRect(drawX + 9, noteY, 6, 6);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(drawX + 10, noteY + 3, 2, 2);
          ctx.fillRect(drawX + 11, noteY + 1, 1, 3);
          ctx.fillRect(drawX + 12, noteY + 1, 2, 1);
        },
      });
    });

    // Woofer
    const wooferPxX = this.getInterpolatedWooferX() * TILE_SIZE;
    const wooferPxY = this.getInterpolatedWooferY() * TILE_SIZE;
    const wooferFrame: 0 | 1 = this.wooferStepping ? this.walkToggle : 0;
    renderables.push({
      sortY: wooferPxY - 0.1,
      draw: () => {
        drawCharacter(ctx, 'woofer', this.wooferFacing, wooferFrame, wooferPxX - camX, wooferPxY - camY);

        // Woofer hidden vinyl sniff alert bubble ("♪ !")
        if (this.wooferSniffActive) {
          const bob = Math.round(Math.sin(this.elapsed * 8) * 1.5);
          const bx = Math.round(wooferPxX - camX + 1);
          const by = Math.round(wooferPxY - camY - 12 + bob);
          ctx.fillStyle = '#1e1b2e';
          ctx.fillRect(bx, by, 14, 10);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(bx + 1, by + 1, 12, 8);
          // Musical note on left
          ctx.fillStyle = '#0d9488';
          ctx.fillRect(bx + 2, by + 5, 2, 2);
          ctx.fillRect(bx + 3, by + 2, 1, 4);
          ctx.fillRect(bx + 4, by + 2, 2, 1);
          // Exclamation on right
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(bx + 9, by + 2, 2, 3);
          ctx.fillRect(bx + 9, by + 6, 2, 1);
        }
      },
    });

    // Randy
    const randyFrame: 0 | 1 = this.isStepping ? this.walkToggle : 0;
    renderables.push({
      sortY: playerPxY,
      draw: () => {
        drawCharacter(ctx, 'randy', this.playerFacing, randyFrame, playerPxX - camX, playerPxY - camY);
      },
    });

    renderables.sort((a, b) => a.sortY - b.sortY);
    for (const item of renderables) {
      item.draw();
    }

    // Subtle floating interact indicator when facing an NPC or interactable
    this.drawInteractHint(ctx, camX, camY);

    // Zone transition fade overlay
    if (this.fadeAlpha > 0) {
      ctx.fillStyle = `rgba(21, 18, 33, ${this.fadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  }

  private drawInteractHint(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const state = useGameStore.getState();
    if (
      state.activeDialogue ||
      state.activeModal !== 'none' ||
      state.foundVinylPopup !== null ||
      this.isStepping ||
      this.fadeMode !== 'none'
    ) {
      return;
    }

    const map = ZONE_MAPS[this.activeZoneId];
    const offset = DIR_OFFSET[this.playerFacing];
    const fx = this.playerTo.x + offset.x;
    const fy = this.playerTo.y + offset.y;

    let targetPos: { x: number; y: number } | null = null;

    const directNpc = this.findNpcAt(map.npcs, fx, fy);
    if (directNpc) {
      targetPos = { x: directNpc.x, y: directNpc.y };
    } else if (
      fy >= 0 &&
      fy < map.height &&
      fx >= 0 &&
      fx < map.width &&
      map.tiles[fy][fx] === 'counter'
    ) {
      const counterNpc = this.findNpcAt(map.npcs, fx + offset.x, fy + offset.y);
      if (counterNpc) {
        targetPos = { x: counterNpc.x, y: counterNpc.y };
      }
    }

    if (!targetPos) {
      const pacifiedAlien = this.getPacifiedStoreAliens().find((a) => a.x === fx && a.y === fy);
      if (pacifiedAlien) {
        targetPos = { x: pacifiedAlien.x, y: pacifiedAlien.y };
      }
    }

    if (!targetPos) {
      const inter = this.findInteractableAt(map.interactables, fx, fy);
      if (inter) {
        targetPos = { x: inter.x, y: inter.y };
      }
    }

    if (!targetPos) {
      const boss = this.runtimeEnemies.find(
        (e) => e.spawn.isBoss && Math.abs(e.x - fx) < 0.75 && Math.abs(e.y - fy) < 0.75,
      );
      if (boss) {
        targetPos = { x: Math.round(boss.x), y: Math.round(boss.y) };
      }
    }

    if (!targetPos) return;

    const bob = Math.round(Math.sin(this.elapsed * 6) * 1.5);
    const bx = Math.round(targetPos.x * TILE_SIZE - camX + 3);
    const by = Math.round(targetPos.y * TILE_SIZE - camY - 10 + bob);

    // Crisp mini speech/action bubble ("!")
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(bx, by, 10, 9);
    ctx.fillStyle = '#fef9ef';
    ctx.fillRect(bx + 1, by + 1, 8, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(bx + 4, by + 2, 2, 3);
    ctx.fillRect(bx + 4, by + 6, 2, 1);
  }
}

function oppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case 'up':
      return 'down';
    case 'down':
      return 'up';
    case 'left':
      return 'right';
    case 'right':
      return 'left';
  }
}

function directionFromDelta(dx: number, dy: number, fallback: Direction): Direction {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  if (Math.abs(dy) > 0) {
    return dy > 0 ? 'down' : 'up';
  }
  return fallback;
}
