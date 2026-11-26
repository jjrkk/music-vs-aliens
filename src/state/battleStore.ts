import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import type { TrackId } from '../audio/tracks';
import { ENEMY_BY_ID } from '../data/enemies';
import { CONSUMABLE_BY_ID } from '../data/items';
import type { DialogPage, Genre, VinylRecord } from '../data/types';
import { VINYL_BY_ID } from '../data/vinyls';
import { BOSS_BATTLE_PALETTE, DEFAULT_BATTLE_PALETTE } from '../engine/battleBgRenderer';
import { computeRandyStats, useGameStore } from './gameStore';

export type BattlePhase =
  | 'idle'
  | 'randy_command'
  | 'woofer_command'
  | 'enemy_turn'
  | 'summoning'
  | 'boss_interjection'
  | 'animating'
  | 'victory'
  | 'defeat';

export interface ActiveVinylSummon {
  vinyl: VinylRecord;
  startedAt: number;
}

export interface BattleCallout {
  id: number;
  text: string;
  kind: 'bop' | 'skip' | 'shield' | 'heal';
}

export interface FloatingPopup {
  id: number;
  text: string;
  kind: 'dmg' | 'groove' | 'heal' | 'vibe';
  offsetX: number;
}

const BOSS_PHASE_2_PALETTE: [string, string, string] = ['#ea580c', '#2e1065', '#fde047'];

const BOSS_PHASE_2_INTERJECTION: DialogPage[] = [
  {
    speaker: 'Inspector Silence',
    text: '"My clipboard! My pristine laminate! ...Wait. Is that a warm 1974 analog synth sweep?"',
  },
  {
    speaker: 'Inspector Silence',
    text: '"Fine! I admit it! I hosted a 2 AM R&B college radio show on Zeta Reticuli! Brace for my SONIC BYLAW!"',
  },
];

export type TurnActorId = 'randy' | 'woofer' | string;

export interface BattleEnemyState {
  uid: string;
  defId: string;
  name: string;
  isBoss: boolean;
  spriteKey: string;
  hp: number;
  maxHp: number;
  groove: number;
  maxGroove: number;
  atk: number;
  def: number;
  speed: number;
  favoriteGenre: Genre;
  revealedGenre: boolean;
  noiseShieldHitsLeft: number;
  swayingTurns: number;
  confusedTurns: number;
  atkDownTurns: number;
  outcome: 'active' | 'shredded' | 'vibed';
  flashKind: 'none' | 'hit' | 'groove';
  flashNonce: number;
}

export interface BattleVictorySummary {
  mode: 'shred' | 'vibe' | 'mixed';
  bucksEarned: number;
  bonusDropName?: string;
  pacifiedNames: string[];
  shreddedNames: string[];
}

export interface BattleState {
  active: boolean;
  squadId: string | null;
  isBossBattle: boolean;
  bossPhase: 1 | 2;
  bossInterjection: DialogPage[] | null;
  bossInterjectionIndex: number;
  phase: BattlePhase;
  enemies: BattleEnemyState[];
  turnQueue: TurnActorId[];
  activeActorId: TurnActorId | null;

  vibe: number;
  maxVibe: number;
  randyInKeyBuff: boolean;
  randyToneDeafTurns: number;
  wooferToneDeafTurns: number;
  randyTookDamageSinceLastTurn: boolean;

  palette: [string, string, string];
  activeSummon: ActiveVinylSummon | null;
  floatingCallout: BattleCallout | null;
  floatingPopups: FloatingPopup[];
  screenShakeNonce: number;
  log: string[];
  victorySummary: BattleVictorySummary | null;

  // Actions
  startBattle: (squadId: string, enemyIds: string[]) => void;
  randyJam: (targetUid: string) => void;
  randyDropVinyl: (vinylId: string, targetUid: string) => void;
  randyUseItem: (itemId: string, targetMember?: 'randy' | 'woofer') => void;
  randyCheckVibe: (targetUid: string) => void;
  wooferBorkInKey: (targetUid: string) => void;
  wooferSniffFrequency: (targetUid: string) => void;
  wooferGoodBoyHowl: () => void;
  advanceBossInterjection: () => void;
  fleeBattle: () => void;
  finishVictory: () => void;
  finishDefeat: () => void;
  resetBattle: () => void;
}

const STARTING_VIBE = 25;
const MAX_VIBE = 100;
const SUMMON_DURATION_MS = 2200;

let pendingTurnTimer: number | null = null;
let calloutTimer: number | null = null;
let calloutCounter = 0;
let popupCounter = 0;
const popupTimers = new Set<number>();

function clearTurnTimer(): void {
  if (pendingTurnTimer !== null) {
    window.clearTimeout(pendingTurnTimer);
    pendingTurnTimer = null;
  }
}

function clearCalloutTimer(): void {
  if (calloutTimer !== null) {
    window.clearTimeout(calloutTimer);
    calloutTimer = null;
  }
}

function clearPopupTimers(): void {
  for (const id of popupTimers) {
    window.clearTimeout(id);
  }
  popupTimers.clear();
}

function scheduleTurn(ms: number, fn: () => void): void {
  clearTurnTimer();
  pendingTurnTimer = window.setTimeout(() => {
    pendingTurnTimer = null;
    fn();
  }, ms);
}

function variance(min = 0.9, max = 1.1): number {
  return min + Math.random() * (max - min);
}

function buildRoundQueue(enemies: BattleEnemyState[]): TurnActorId[] {
  const party = useGameStore.getState().party;
  const entries: Array<{ id: TurnActorId; speed: number }> = [];

  if (party.woofer.hp > 0) {
    entries.push({ id: 'woofer', speed: party.woofer.speed + Math.random() * 0.4 });
  }
  if (party.randy.hp > 0) {
    entries.push({ id: 'randy', speed: party.randy.speed + Math.random() * 0.4 });
  }
  for (const enemy of enemies) {
    if (enemy.outcome === 'active') {
      entries.push({ id: enemy.uid, speed: enemy.speed + Math.random() * 0.4 });
    }
  }

  entries.sort((a, b) => b.speed - a.speed);
  return entries.map((e) => e.id);
}

function appendLog(log: string[], messages: string[]): string[] {
  const next = [...log, ...messages];
  return next.slice(-6);
}

export const useBattleStore = create<BattleState>((set, get) => {
  const spawnPopup = (text: string, kind: FloatingPopup['kind']) => {
    popupCounter += 1;
    const id = popupCounter;
    const offsetX = Math.round((Math.random() - 0.5) * 44);
    set((state) => ({
      floatingPopups: [...state.floatingPopups.slice(-5), { id, text, kind, offsetX }],
    }));
    const timer = window.setTimeout(() => {
      popupTimers.delete(timer);
      set((state) => ({
        floatingPopups: state.floatingPopups.filter((p) => p.id !== id),
      }));
    }, 1050);
    popupTimers.add(timer);
  };

  const triggerShake = () => {
    set((state) => ({ screenShakeNonce: state.screenShakeNonce + 1 }));
  };

  const checkVictoryOrContinue = () => {
    const state = get();
    const game = useGameStore.getState();

    // Update enemy resolution flags
    let changed = false;
    const extraLogs: string[] = [];
    const updatedEnemies = state.enemies.map((enemy) => {
      if (enemy.outcome !== 'active') return enemy;
      if (enemy.groove >= enemy.maxGroove) {
        changed = true;
        soundEngine.playSfx('grooveChime');
        extraLogs.push(`${enemy.name} puts on tiny shades and starts vibing!`);
        return { ...enemy, groove: enemy.maxGroove, outcome: 'vibed' as const };
      }
      if (enemy.hp <= 0) {
        changed = true;
        extraLogs.push(`${enemy.name} retreats in a puff of TV static!`);
        return { ...enemy, hp: 0, outcome: 'shredded' as const };
      }
      return enemy;
    });

    if (changed) {
      set({
        enemies: updatedEnemies,
        log: appendLog(get().log, extraLogs),
      });
    }

    const latestEnemies = get().enemies;
    const anyActive = latestEnemies.some((e) => e.outcome === 'active');

    if (!anyActive) {
      clearTurnTimer();
      let totalBucks = 0;
      const pacifiedNames: string[] = [];
      const shreddedNames: string[] = [];
      let bossOutcome: 'vibed' | 'shredded' | null = null;

      for (const enemy of latestEnemies) {
        const def = ENEMY_BY_ID[enemy.defId];
        const baseReward = def?.rewardBucks ?? 18;
        if (enemy.outcome === 'vibed') {
          totalBucks += Math.round(baseReward * 1.5);
          pacifiedNames.push(enemy.name);
          game.markEnemyPacified(enemy.defId);
          if (enemy.isBoss) bossOutcome = 'vibed';
        } else {
          totalBucks += baseReward;
          shreddedNames.push(enemy.name);
          if (enemy.isBoss) bossOutcome = 'shredded';
        }
      }

      game.addVinylBucks(totalBucks);
      game.recordBattleOutcome(pacifiedNames.length, shreddedNames.length, totalBucks, bossOutcome);
      if (state.squadId) {
        game.markSquadDefeated(state.squadId);
      }

      let bonusDropName: string | undefined;
      if (pacifiedNames.length > 0) {
        const dropId = Math.random() < 0.5 ? 'iced_coffee' : 'minty_brush';
        game.addConsumable(dropId, 1);
        bonusDropName = CONSUMABLE_BY_ID[dropId]?.name ?? 'Iced Coffee';
      }

      const mode: BattleVictorySummary['mode'] =
        pacifiedNames.length > 0 && shreddedNames.length === 0
          ? 'vibe'
          : shreddedNames.length > 0 && pacifiedNames.length === 0
            ? 'shred'
            : 'mixed';

      soundEngine.playSfx('victory');

      const summaryLine =
        mode === 'vibe'
          ? `VIBE VICTORY! Earned $${totalBucks} Vinyl Bucks${bonusDropName ? ` & ${bonusDropName}` : ''}!`
          : `SHRED VICTORY! Earned $${totalBucks} Vinyl Bucks!`;

      set({
        phase: 'victory',
        activeActorId: null,
        victorySummary: {
          mode,
          bucksEarned: totalBucks,
          bonusDropName,
          pacifiedNames,
          shreddedNames,
        },
        log: appendLog(get().log, [summaryLine]),
      });
      return;
    }

    // Check party defeat
    const partyNow = useGameStore.getState().party;
    if (partyNow.randy.hp <= 0 && partyNow.woofer.hp <= 0) {
      clearTurnTimer();
      soundEngine.playSfx('menuCancel');
      set({
        phase: 'defeat',
        activeActorId: null,
        log: appendLog(get().log, [
          'You got shushed into next Tuesday. Woofer dragged you upstairs.',
        ]),
      });
      return;
    }

    // Inspector Silence Phase 1 -> Phase 2 (Cracked Facade) transition!
    // Triggers automatically once his Noise Shield shatters OR Groove >= 60.
    const latestState = get();
    if (latestState.isBossBattle && latestState.bossPhase === 1) {
      const boss = latestState.enemies.find((e) => e.isBoss && e.outcome === 'active');
      if (boss && (boss.noiseShieldHitsLeft === 0 || boss.groove >= 60)) {
        clearTurnTimer();
        soundEngine.playSfx('grooveChime');
        triggerShake();
        set({
          bossPhase: 2,
          phase: 'boss_interjection',
          bossInterjection: BOSS_PHASE_2_INTERJECTION,
          bossInterjectionIndex: 0,
          palette: BOSS_PHASE_2_PALETTE,
          enemies: latestState.enemies.map((e) =>
            e.isBoss
              ? {
                  ...e,
                  favoriteGenre: 'rnb',
                  revealedGenre: true,
                  atk: e.atk + 4,
                }
              : e,
          ),
          log: appendLog(latestState.log, [
            'PHASE 2 — CRACKED FACADE! Inspector Silence dropped his clipboard! Favorite Genre shifted to R&B!',
          ]),
        });
        return;
      }
    }

    set({ phase: 'animating' });
    scheduleTurn(520, () => {
      advanceTurn();
    });
  };

  const executeEnemyTurn = (enemyUid: string) => {
    const state = get();
    if (!state.active || state.phase === 'victory' || state.phase === 'defeat') return;

    const enemy = state.enemies.find((e) => e.uid === enemyUid);
    if (!enemy || enemy.outcome !== 'active') {
      advanceTurn();
      return;
    }

    const def = ENEMY_BY_ID[enemy.defId];
    if (!def) {
      advanceTurn();
      return;
    }

    // 1. Swaying status skips enemy turn
    if (enemy.swayingTurns > 0) {
      soundEngine.playSfx('grooveChime');
      set({
        enemies: state.enemies.map((e) =>
          e.uid === enemyUid
            ? { ...e, swayingTurns: Math.max(0, e.swayingTurns - 1) }
            : e,
        ),
        log: appendLog(state.log, [
          `${enemy.name} is Swaying! It awkwardly bobs its head and skips its turn.`,
        ]),
      });
      checkVictoryOrContinue();
      return;
    }

    // 2. Confused status: 50% self-hit or party Vibe boost
    if (enemy.confusedTurns > 0) {
      const nextConfused = Math.max(0, enemy.confusedTurns - 1);
      if (Math.random() < 0.5) {
        if (Math.random() < 0.5) {
          const selfDmg = 10;
          soundEngine.playSfx('hit');
          set({
            enemies: state.enemies.map((e) =>
              e.uid === enemyUid
                ? {
                    ...e,
                    hp: Math.max(0, e.hp - selfDmg),
                    confusedTurns: nextConfused,
                    flashKind: 'hit',
                    flashNonce: e.flashNonce + 1,
                  }
                : e,
            ),
            log: appendLog(state.log, [
              `${enemy.name} is Confused and zaps itself with polite static for ${selfDmg} damage!`,
            ]),
          });
        } else {
          soundEngine.playSfx('grooveChime');
          set({
            vibe: Math.min(MAX_VIBE, state.vibe + 12),
            enemies: state.enemies.map((e) =>
              e.uid === enemyUid ? { ...e, confusedTurns: nextConfused } : e,
            ),
            log: appendLog(state.log, [
              `${enemy.name} is Confused and accidentally hums a catchy bassline! +12 Vibe!`,
            ]),
          });
        }
        checkVictoryOrContinue();
        return;
      }

      // Still acts normally this turn, decrement confused counter
      set({
        enemies: state.enemies.map((e) =>
          e.uid === enemyUid ? { ...e, confusedTurns: nextConfused } : e,
        ),
      });
    }

    // 3. Pick a move from enemy definition (avoid re-casting Noise Shield if already active)
    // In Boss Phase 2 (Cracked Facade), Inspector Silence drops his shield gimmick for heavier Sonic Bylaw pressure!
    const isBossPhase2 = enemy.isBoss && get().bossPhase === 2;
    const candidateMoves = isBossPhase2
      ? [
          {
            name: 'Sonic Bylaw',
            damage: 25,
            vibeDrain: 10,
            message: 'Inspector Silence unleashes an amplified SONIC BYLAW shockwave!',
          },
          ...def.moves.filter((m) => !m.grantsNoiseShield),
        ]
      : def.moves.filter((m) => !(m.grantsNoiseShield && enemy.noiseShieldHitsLeft > 0));
    const movePool = candidateMoves.length > 0 ? candidateMoves : def.moves;
    const move = movePool[Math.floor(Math.random() * movePool.length)];

    const game = useGameStore.getState();
    const randyStats = computeRandyStats(game.party.randy, game.equippedGear);
    const logs: string[] = [move.message];

    let nextVibe = get().vibe;
    let nextRandyToneDeaf = get().randyToneDeafTurns;
    let nextWooferToneDeaf = get().wooferToneDeafTurns;
    let randyTookHit = get().randyTookDamageSinceLastTurn;
    let nextEnemies = get().enemies;

    if (move.grantsNoiseShield) {
      soundEngine.playSfx('menuConfirm');
      nextEnemies = nextEnemies.map((e) =>
        e.uid === enemyUid ? { ...e, noiseShieldHitsLeft: 3 } : e,
      );
      logs.push(`${enemy.name}'s Noise Shield halves incoming Sonic Damage!`);
    }

    if (move.damage > 0) {
      const livingTargets: Array<'randy' | 'woofer'> = [];
      if (game.party.randy.hp > 0) livingTargets.push('randy');
      if (game.party.woofer.hp > 0) livingTargets.push('woofer');

      if (livingTargets.length > 0) {
        const targetId = livingTargets[Math.floor(Math.random() * livingTargets.length)];
        const targetDef = targetId === 'randy' ? randyStats.def : game.party.woofer.baseDef;
        const atkMult = enemy.atkDownTurns > 0 ? 0.72 : 1;
        const raw = (move.damage * atkMult - targetDef * 0.45) * variance(0.9, 1.1);
        const finalDmg = Math.max(3, Math.round(raw));

        soundEngine.playSfx('hit');
        if (finalDmg >= 15 || enemy.isBoss) {
          triggerShake();
        }
        const currentHp = game.party[targetId].hp;
        game.setPartyHp(targetId, currentHp - finalDmg);
        logs.push(
          `${targetId === 'randy' ? 'Randy' : 'Woofer'} takes ${finalDmg} sonic damage!`,
        );

        if (targetId === 'randy') {
          randyTookHit = true;
        }

        if (move.inflictsToneDeaf) {
          if (targetId === 'randy' && randyStats.immuneToneDeaf) {
            logs.push("Randy's Studio Monitor Cans blocked Tone Deaf!");
          } else if (targetId === 'randy') {
            nextRandyToneDeaf = 2;
            logs.push('Randy became Tone Deaf! (Jam damage -35% for 2 turns)');
          } else {
            nextWooferToneDeaf = 2;
            logs.push('Woofer became Tone Deaf!');
          }
        }
      }
    }

    if (move.vibeDrain && move.vibeDrain > 0) {
      nextVibe = Math.max(0, nextVibe - move.vibeDrain);
      logs.push(`Vibe Meter dropped by ${move.vibeDrain}!`);
    }

    // Tick down enemy atk_down at end of its turn
    if (enemy.atkDownTurns > 0) {
      nextEnemies = nextEnemies.map((e) =>
        e.uid === enemyUid ? { ...e, atkDownTurns: Math.max(0, e.atkDownTurns - 1) } : e,
      );
    }

    set({
      enemies: nextEnemies,
      vibe: nextVibe,
      randyToneDeafTurns: nextRandyToneDeaf,
      wooferToneDeafTurns: nextWooferToneDeaf,
      randyTookDamageSinceLastTurn: randyTookHit,
      log: appendLog(get().log, logs),
    });

    checkVictoryOrContinue();
  };

  const advanceTurn = () => {
    const state = get();
    if (!state.active || state.phase === 'victory' || state.phase === 'defeat') return;

    const party = useGameStore.getState().party;
    if (party.randy.hp <= 0 && party.woofer.hp <= 0) {
      set({
        phase: 'defeat',
        activeActorId: null,
        log: appendLog(state.log, [
          'You got shushed into next Tuesday. Woofer dragged you upstairs.',
        ]),
      });
      return;
    }

    let queue = [...state.turnQueue];
    let nextActor: TurnActorId | null = null;

    const isActorValid = (id: TurnActorId): boolean => {
      if (id === 'randy') return party.randy.hp > 0;
      if (id === 'woofer') return party.woofer.hp > 0;
      const enemy = state.enemies.find((e) => e.uid === id);
      return Boolean(enemy && enemy.outcome === 'active');
    };

    while (queue.length > 0 && !nextActor) {
      const candidate = queue.shift()!;
      if (isActorValid(candidate)) {
        nextActor = candidate;
      }
    }

    if (!nextActor) {
      queue = buildRoundQueue(state.enemies);
      while (queue.length > 0 && !nextActor) {
        const candidate = queue.shift()!;
        if (isActorValid(candidate)) {
          nextActor = candidate;
        }
      }
    }

    if (!nextActor) {
      checkVictoryOrContinue();
      return;
    }

    if (nextActor === 'randy') {
      set({
        turnQueue: queue,
        activeActorId: 'randy',
        phase: 'randy_command',
      });
    } else if (nextActor === 'woofer') {
      set({
        turnQueue: queue,
        activeActorId: 'woofer',
        phase: 'woofer_command',
      });
    } else {
      set({
        turnQueue: queue,
        activeActorId: nextActor,
        phase: 'enemy_turn',
      });
      const enemyId = nextActor;
      scheduleTurn(420, () => {
        executeEnemyTurn(enemyId);
      });
    }
  };

  return {
    active: false,
    squadId: null,
    isBossBattle: false,
    bossPhase: 1,
    bossInterjection: null,
    bossInterjectionIndex: 0,
    phase: 'idle',
    enemies: [],
    turnQueue: [],
    activeActorId: null,

    vibe: STARTING_VIBE,
    maxVibe: MAX_VIBE,
    randyInKeyBuff: false,
    randyToneDeafTurns: 0,
    wooferToneDeafTurns: 0,
    randyTookDamageSinceLastTurn: false,

    palette: DEFAULT_BATTLE_PALETTE,
    activeSummon: null,
    floatingCallout: null,
    floatingPopups: [],
    screenShakeNonce: 0,
    log: [],
    victorySummary: null,

    startBattle: (squadId, enemyIds) => {
      clearTurnTimer();
      clearCalloutTimer();
      clearPopupTimers();
      const enemies: BattleEnemyState[] = enemyIds
        .map<BattleEnemyState | null>((id, idx) => {
          const def = ENEMY_BY_ID[id];
          if (!def) return null;
          return {
            uid: `${id}_${idx}`,
            defId: def.id,
            name: def.name,
            isBoss: Boolean(def.isBoss),
            spriteKey: def.spriteKey,
            hp: def.maxHp,
            maxHp: def.maxHp,
            groove: 0,
            maxGroove: def.maxGroove,
            atk: def.atk,
            def: def.def,
            speed: def.speed,
            favoriteGenre: def.favoriteGenre,
            revealedGenre: false,
            // Inspector Silence begins Phase 1 (Strict Ordinance) behind a Noise Shield
            noiseShieldHitsLeft: def.isBoss ? 3 : 0,
            swayingTurns: 0,
            confusedTurns: 0,
            atkDownTurns: 0,
            outcome: 'active',
            flashKind: 'none',
            flashNonce: 0,
          };
        })
        .filter((e): e is BattleEnemyState => e !== null);

      if (enemies.length === 0) return;

      const isBossBattle = enemies.some((e) => e.isBoss);
      const initialQueue = buildRoundQueue(enemies);
      const firstNames = enemies.map((e) => e.name).join(' & ');

      // Ensure any open overworld dialogue or modal is dismissed cleanly
      useGameStore.getState().closeModal();
      useGameStore.getState().closeDialogue();

      set({
        active: true,
        squadId,
        isBossBattle,
        bossPhase: 1,
        bossInterjection: null,
        bossInterjectionIndex: 0,
        phase: 'animating',
        enemies,
        turnQueue: initialQueue,
        activeActorId: null,
        vibe: STARTING_VIBE,
        maxVibe: MAX_VIBE,
        randyInKeyBuff: false,
        randyToneDeafTurns: 0,
        wooferToneDeafTurns: 0,
        randyTookDamageSinceLastTurn: false,
        palette: isBossBattle ? BOSS_BATTLE_PALETTE : DEFAULT_BATTLE_PALETTE,
        activeSummon: null,
        floatingCallout: null,
        floatingPopups: [],
        screenShakeNonce: 0,
        log: [
          isBossBattle
            ? 'Inspector Silence activates his Noise Shield! (Phase 1: Strict Ordinance)'
            : `${firstNames} steps out with a decibel meter! Drop the beat!`,
        ],
        victorySummary: null,
      });

      soundEngine.playSfx('menuConfirm');
      scheduleTurn(260, () => {
        advanceTurn();
      });
    },

    randyJam: (targetUid) => {
      const state = get();
      if (state.phase !== 'randy_command') return;

      const enemy = state.enemies.find((e) => e.uid === targetUid && e.outcome === 'active');
      if (!enemy) return;

      const game = useGameStore.getState();
      const stats = computeRandyStats(game.party.randy, game.equippedGear);
      const inKey = state.randyInKeyBuff;

      let dmg = Math.max(1, (stats.atk - enemy.def) * variance(0.9, 1.1));
      if (state.randyToneDeafTurns > 0) {
        dmg *= 0.65;
      }
      if (inKey) {
        dmg *= 1.35;
      }

      let nextShield = enemy.noiseShieldHitsLeft;
      const logs: string[] = [];

      if (nextShield > 0) {
        dmg *= 0.5;
        nextShield = Math.max(0, nextShield - 1);
      }

      const finalDmg = Math.max(1, Math.round(dmg));
      const vibeGain = 20 + stats.vibeGainBonus;
      const grooveGain =
        stats.grooveGainBonus > 0
          ? Math.round(stats.grooveGainBonus * (inKey ? 1.35 : 1))
          : 0;

      // Clip-On Belt Amp quirk: 30% splash damage/groove to other active foes
      const splashDmg = stats.splashPct > 0 ? Math.max(1, Math.round(finalDmg * stats.splashPct)) : 0;
      const splashGroove =
        stats.splashPct > 0 && grooveGain > 0 ? Math.round(grooveGain * stats.splashPct) : 0;
      const hasOtherFoes =
        stats.splashPct > 0 &&
        state.enemies.some((e) => e.uid !== targetUid && e.outcome === 'active');

      soundEngine.playSfx('guitarStrum');
      window.setTimeout(() => soundEngine.playSfx('hit'), 70);
      spawnPopup(`-${finalDmg} HP`, 'dmg');
      if (grooveGain > 0) spawnPopup(`+${grooveGain} GROOVE`, 'groove');
      if (finalDmg >= 15 || (enemy.noiseShieldHitsLeft > 0 && nextShield === 0)) {
        triggerShake();
      }

      logs.push(
        `Randy jams out${inKey ? ' IN KEY (1.35x)' : ''}! ${enemy.name} takes ${finalDmg} sonic damage! (+${vibeGain} Vibe${grooveGain > 0 ? `, +${grooveGain} Groove` : ''})`,
      );
      if (hasOtherFoes) {
        logs.push(
          `Clip-On Belt Amp splashes ${splashDmg} dmg${splashGroove > 0 ? ` & +${splashGroove} Groove` : ''} to other foes!`,
        );
      }
      if (enemy.noiseShieldHitsLeft > 0 && nextShield === 0) {
        logs.push(`${enemy.name}'s Noise Shield cracked and shattered!`);
      }

      set({
        vibe: Math.min(MAX_VIBE, state.vibe + vibeGain),
        randyInKeyBuff: false,
        randyToneDeafTurns: Math.max(0, state.randyToneDeafTurns - 1),
        randyTookDamageSinceLastTurn: false,
        enemies: state.enemies.map((e) => {
          if (e.uid === targetUid) {
            return {
              ...e,
              hp: Math.max(0, e.hp - finalDmg),
              groove: Math.min(e.maxGroove, e.groove + grooveGain),
              noiseShieldHitsLeft: nextShield,
              flashKind: 'hit',
              flashNonce: e.flashNonce + 1,
            };
          }
          if (hasOtherFoes && e.outcome === 'active') {
            return {
              ...e,
              hp: Math.max(0, e.hp - splashDmg),
              groove: Math.min(e.maxGroove, e.groove + splashGroove),
              flashKind: 'hit',
              flashNonce: e.flashNonce + 1,
            };
          }
          return e;
        }),
        log: appendLog(state.log, logs),
      });

      checkVictoryOrContinue();
    },

    randyDropVinyl: (vinylId, targetUid) => {
      const state = get();
      if (state.phase !== 'randy_command') return;

      const vinyl = VINYL_BY_ID[vinylId];
      if (!vinyl) return;

      const game = useGameStore.getState();
      const stats = computeRandyStats(game.party.randy, game.equippedGear);
      const actualCost = Math.max(0, vinyl.vibeCost - stats.vibeCostReduction);
      if (state.vibe < actualCost) {
        soundEngine.playSfx('menuCancel');
        set({
          log: appendLog(state.log, [`Need ${actualCost} Vibe to drop "${vinyl.title}"!`]),
        });
        return;
      }

      const targets =
        vinyl.target === 'all'
          ? state.enemies.filter((e) => e.outcome === 'active')
          : state.enemies.filter((e) => e.uid === targetUid && e.outcome === 'active');

      if (targets.length === 0) return;

      const showCallout = (text: string, kind: BattleCallout['kind']) => {
        clearCalloutTimer();
        calloutCounter += 1;
        const id = calloutCounter;
        set({ floatingCallout: { id, text, kind } });
        calloutTimer = window.setTimeout(() => {
          calloutTimer = null;
          if (get().floatingCallout?.id === id) {
            set({ floatingCallout: null });
          }
        }, 1650);
      };

      // Portable Discman Quirk: 15% skip chance if Randy took HP damage since last turn
      if (
        stats.skipChanceOnHit > 0 &&
        state.randyTookDamageSinceLastTurn &&
        Math.random() < stats.skipChanceOnHit
      ) {
        const halfCost = Math.floor(actualCost / 2);
        soundEngine.playSfx('skipGlitch');
        set({
          vibe: Math.max(0, state.vibe - halfCost),
          randyToneDeafTurns: Math.max(0, state.randyToneDeafTurns - 1),
          randyTookDamageSinceLastTurn: false,
          log: appendLog(state.log, [
            `The Discman skipped! Randy blew on the laser lens. (Refunded ${actualCost - halfCost} Vibe)`,
          ]),
        });
        showCallout('CD SKIPPED!', 'skip');
        checkVictoryOrContinue();
        return;
      }

      // Launch 2.2-second Final Fantasy-style Vinyl Summon sequence
      const inKey = state.randyInKeyBuff;
      const resumeBgm: TrackId = state.isBossBattle ? 'boss_bgm' : 'battle_bgm';

      soundEngine.playSfx('vinylDrop');
      soundEngine.playStinger(vinyl.trackId as TrackId, SUMMON_DURATION_MS + 60, resumeBgm);

      set({
        vibe: Math.max(0, state.vibe - actualCost),
        phase: 'summoning',
        palette: vinyl.palette,
        activeSummon: {
          vinyl,
          startedAt: performance.now(),
        },
        log: appendLog(state.log, [
          `★ VINYL SUMMON: ${vinyl.artist} — "${vinyl.title}"${inKey ? ' (IN KEY 1.35x!)' : '!'}`,
        ]),
      });

      scheduleTurn(SUMMON_DURATION_MS, () => {
        const current = get();
        if (!current.active || current.phase !== 'summoning') return;

        const latestGame = useGameStore.getState();
        const latestStats = computeRandyStats(latestGame.party.randy, latestGame.equippedGear);

        const inKeyMult = inKey ? 1.35 : 1;
        // Discman: +25% summon power (both dmg & groove); Walkman: +10% groove
        const dmgPowerMult = 1 + latestStats.summonPowerPct;
        const groovePowerMult = (1 + latestStats.summonPowerPct) * (1 + latestStats.grooveBonusPct);

        const primaryTargets =
          vinyl.target === 'all'
            ? current.enemies.filter((e) => e.outcome === 'active')
            : current.enemies.filter((e) => e.uid === targetUid && e.outcome === 'active');

        const primaryUids = new Set(primaryTargets.map((t) => t.uid));
        const hasBeltSplash =
          vinyl.target === 'single' &&
          latestStats.splashPct > 0 &&
          current.enemies.some((e) => !primaryUids.has(e.uid) && e.outcome === 'active');

        const logs: string[] = [];
        let triggeredBop = false;
        let triggeredShieldShatter = false;
        let primaryFinalDmg = 0;
        let primaryFinalGroove = 0;

        soundEngine.playSfx(vinyl.damage > 0 ? 'hit' : 'grooveChime');

        const nextEnemies = current.enemies.map((enemy) => {
          if (enemy.outcome !== 'active') return enemy;

          if (primaryUids.has(enemy.uid)) {
            let nextShield = enemy.noiseShieldHitsLeft;
            let shieldShattered = false;
            if (vinyl.shattersShield && nextShield > 0) {
              nextShield = 0;
              shieldShattered = true;
              triggeredShieldShatter = true;
            }

            let dmg = vinyl.damage * inKeyMult * dmgPowerMult;
            if (nextShield > 0 && vinyl.genre !== 'rock') {
              dmg *= 0.5;
            }
            const finalDmg = vinyl.damage > 0 ? Math.max(1, Math.round(dmg)) : 0;

            const isFav = vinyl.genre === enemy.favoriteGenre;
            if (isFav) triggeredBop = true;
            const favMult = isFav ? 1.6 : 1;
            const phase2Bonus =
              enemy.isBoss && current.bossPhase === 2 && (vinyl.genre === 'rnb' || vinyl.genre === 'soul')
                ? 1.25
                : 1;
            const finalGroove =
              vinyl.groove > 0
                ? Math.round(vinyl.groove * inKeyMult * groovePowerMult * favMult * phase2Bonus)
                : 0;

            primaryFinalDmg = Math.max(primaryFinalDmg, finalDmg);
            primaryFinalGroove = Math.max(primaryFinalGroove, finalGroove);

            if (finalDmg > 0) {
              spawnPopup(`-${finalDmg} HP`, 'dmg');
              if (finalDmg >= 15) triggerShake();
            }
            if (finalGroove > 0) {
              spawnPopup(`+${finalGroove} GROOVE`, 'groove');
            }
            if (shieldShattered) {
              triggerShake();
              logs.push(`Queens of the Tone Age SHATTERED ${enemy.name}'s Noise Shield!`);
            }

            const effectChunks: string[] = [];
            if (finalDmg > 0) effectChunks.push(`${finalDmg} dmg`);
            if (finalGroove > 0) {
              effectChunks.push(`+${finalGroove} Groove${isFav ? " — IT'S A BOP!" : ''}`);
            }
            if (effectChunks.length > 0) {
              logs.push(`${enemy.name}: ${effectChunks.join(', ')}`);
            }

            let swayingTurns = enemy.swayingTurns;
            let confusedTurns = enemy.confusedTurns;
            let atkDownTurns = enemy.atkDownTurns;

            if (vinyl.inflictsStatus === 'swaying') {
              swayingTurns = 1;
              logs.push(`${enemy.name} starts Swaying and will skip its next turn!`);
            } else if (vinyl.inflictsStatus === 'confused') {
              confusedTurns = 2;
              logs.push(`${enemy.name} is Confused by the choppy boom-bap beat!`);
            } else if (vinyl.inflictsStatus === 'atk_down') {
              atkDownTurns = 2;
              logs.push(`${enemy.name}'s attack dropped from nostalgic tape warmth!`);
            }

            return {
              ...enemy,
              hp: Math.max(0, enemy.hp - finalDmg),
              groove: Math.min(enemy.maxGroove, enemy.groove + finalGroove),
              noiseShieldHitsLeft: nextShield,
              swayingTurns,
              confusedTurns,
              atkDownTurns,
              flashKind: finalDmg > 0 ? ('hit' as const) : ('groove' as const),
              flashNonce: enemy.flashNonce + 1,
            };
          }

          if (hasBeltSplash) {
            const splashDmg =
              vinyl.damage > 0
                ? Math.max(1, Math.round(vinyl.damage * inKeyMult * dmgPowerMult * latestStats.splashPct))
                : 0;
            const splashGroove =
              vinyl.groove > 0
                ? Math.round(vinyl.groove * inKeyMult * groovePowerMult * latestStats.splashPct)
                : 0;
            return {
              ...enemy,
              hp: Math.max(0, enemy.hp - splashDmg),
              groove: Math.min(enemy.maxGroove, enemy.groove + splashGroove),
              flashKind: splashDmg > 0 ? ('hit' as const) : ('groove' as const),
              flashNonce: enemy.flashNonce + 1,
            };
          }

          return enemy;
        });

        if (hasBeltSplash) {
          const splashDmgNote = primaryFinalDmg > 0 ? `${Math.round(primaryFinalDmg * latestStats.splashPct)} dmg` : '';
          const splashGrooveNote =
            primaryFinalGroove > 0
              ? `+${Math.round(primaryFinalGroove * latestStats.splashPct)} Groove`
              : '';
          const summary = [splashDmgNote, splashGrooveNote].filter(Boolean).join(' & ');
          if (summary) {
            logs.push(`Clip-On Belt Amp splashes ${summary} to other foes!`);
          }
        }

        if (vinyl.healParty && vinyl.healParty > 0) {
          if (latestGame.party.randy.hp > 0) {
            latestGame.setPartyHp('randy', latestGame.party.randy.hp + vinyl.healParty);
          }
          if (latestGame.party.woofer.hp > 0) {
            latestGame.setPartyHp('woofer', latestGame.party.woofer.hp + vinyl.healParty);
          }
          logs.push(`Warm Rhodes chords heal Randy & Woofer for +${vinyl.healParty} HP!`);
        }

        if (triggeredBop) {
          showCallout("IT'S A BOP! 1.6x", 'bop');
        } else if (triggeredShieldShatter) {
          showCallout('SHIELD SHATTERED!', 'shield');
        } else if (vinyl.healParty) {
          showCallout(`PARTY +${vinyl.healParty} HP!`, 'heal');
        }

        set({
          activeSummon: null,
          randyInKeyBuff: false,
          randyToneDeafTurns: Math.max(0, current.randyToneDeafTurns - 1),
          randyTookDamageSinceLastTurn: false,
          enemies: nextEnemies,
          log: appendLog(current.log, logs),
        });

        checkVictoryOrContinue();
      });
    },

    randyUseItem: (itemId, targetMember = 'randy') => {
      const state = get();
      if (state.phase !== 'randy_command') return;

      const item = CONSUMABLE_BY_ID[itemId];
      if (!item) return;

      const game = useGameStore.getState();
      if (!game.consumeItem(itemId)) {
        soundEngine.playSfx('menuCancel');
        return;
      }

      const logs: string[] = [];
      let nextVibe = state.vibe;
      let nextRandyToneDeaf = Math.max(0, state.randyToneDeafTurns - 1);
      let nextWooferToneDeaf = state.wooferToneDeafTurns;

      if (item.restoreVibe) {
        nextVibe = Math.min(MAX_VIBE, nextVibe + item.restoreVibe);
        soundEngine.playSfx('grooveChime');
        logs.push(`Randy uses ${item.name}! Shared Vibe Meter surges by +${item.restoreVibe}!`);
      } else {
        const targetName = targetMember === 'randy' ? 'Randy' : 'Woofer';
        const curHp = game.party[targetMember].hp;
        if (item.healHp) {
          game.setPartyHp(targetMember, curHp + item.healHp);
        }
        if (item.curesStatus) {
          if (targetMember === 'randy') nextRandyToneDeaf = 0;
          else nextWooferToneDeaf = 0;
        }
        soundEngine.playSfx('grooveChime');
        logs.push(
          `Randy gives ${item.name} to ${targetName}!${item.healHp ? ` +${item.healHp} HP` : ''}${item.curesStatus ? ' & Tone Deaf cured!' : '!'}`,
        );
      }

      set({
        vibe: nextVibe,
        randyToneDeafTurns: nextRandyToneDeaf,
        wooferToneDeafTurns: nextWooferToneDeaf,
        randyTookDamageSinceLastTurn: false,
        log: appendLog(state.log, logs),
      });

      checkVictoryOrContinue();
    },

    randyCheckVibe: (targetUid) => {
      const state = get();
      if (state.phase !== 'randy_command') return;

      const enemy = state.enemies.find((e) => e.uid === targetUid && e.outcome === 'active');
      if (!enemy) return;

      const def = ENEMY_BY_ID[enemy.defId];
      if (!def) return;

      soundEngine.playSfx('menuConfirm');
      const shieldText =
        enemy.noiseShieldHitsLeft > 0
          ? ` [Noise Shield ACTIVE: ${enemy.noiseShieldHitsLeft} Jam hits or Rock vinyl to shatter]`
          : ' [Noise Shield: None]';

      set({
        log: appendLog(state.log, [`CHECK VIBE — ${enemy.name}: ${def.flavorHint}${shieldText}`]),
      });
    },

    wooferBorkInKey: (targetUid) => {
      const state = get();
      if (state.phase !== 'woofer_command') return;

      const enemy = state.enemies.find((e) => e.uid === targetUid && e.outcome === 'active');
      if (!enemy) return;

      const woofer = useGameStore.getState().party.woofer;
      let dmg = Math.max(1, (woofer.baseAtk - enemy.def / 2) * variance(0.9, 1.1));
      if (state.wooferToneDeafTurns > 0) dmg *= 0.65;
      if (enemy.noiseShieldHitsLeft > 0) dmg *= 0.5;
      const finalDmg = Math.max(1, Math.round(dmg));

      soundEngine.playSfx('wooferBark');
      spawnPopup(`-${finalDmg} HP`, 'dmg');
      spawnPopup('+15 VIBE', 'vibe');

      set({
        vibe: Math.min(MAX_VIBE, state.vibe + 15),
        randyInKeyBuff: true,
        wooferToneDeafTurns: Math.max(0, state.wooferToneDeafTurns - 1),
        enemies: state.enemies.map((e) =>
          e.uid === targetUid
            ? {
                ...e,
                hp: Math.max(0, e.hp - finalDmg),
                flashKind: 'hit',
                flashNonce: e.flashNonce + 1,
              }
            : e,
        ),
        log: appendLog(state.log, [
          `Woofer lets out a crisp Bork in Key! ${enemy.name} takes ${finalDmg} dmg (+15 Vibe). Randy is IN KEY (1.35x next move)!`,
        ]),
      });

      checkVictoryOrContinue();
    },

    wooferSniffFrequency: (targetUid) => {
      const state = get();
      if (state.phase !== 'woofer_command') return;

      const enemy = state.enemies.find((e) => e.uid === targetUid && e.outcome === 'active');
      if (!enemy) return;

      soundEngine.playSfx('wooferBark');
      window.setTimeout(() => soundEngine.playSfx('grooveChime'), 130);
      spawnPopup('+18 GROOVE', 'groove');

      set({
        wooferToneDeafTurns: Math.max(0, state.wooferToneDeafTurns - 1),
        enemies: state.enemies.map((e) =>
          e.uid === targetUid
            ? {
                ...e,
                revealedGenre: true,
                groove: Math.min(e.maxGroove, e.groove + 18),
                flashKind: 'groove',
                flashNonce: e.flashNonce + 1,
              }
            : e,
        ),
        log: appendLog(state.log, [
          `Woofer sniffs ${enemy.name}'s frequency! Favorite genre revealed: ${enemy.favoriteGenre.toUpperCase()}! (+18 Groove)`,
        ]),
      });

      checkVictoryOrContinue();
    },

    wooferGoodBoyHowl: () => {
      const state = get();
      if (state.phase !== 'woofer_command') return;

      const game = useGameStore.getState();
      game.setPartyHp('randy', game.party.randy.hp + 20);
      game.setPartyHp('woofer', game.party.woofer.hp + 20);
      soundEngine.playSfx('grooveChime');
      spawnPopup('+20 PARTY HP', 'heal');

      set({
        randyToneDeafTurns: 0,
        wooferToneDeafTurns: 0,
        log: appendLog(state.log, [
          'Woofer lets out a soothing Good Boy Howl! Randy & Woofer recover +20 HP and clear Tone Deaf!',
        ]),
      });

      checkVictoryOrContinue();
    },

    advanceBossInterjection: () => {
      const state = get();
      if (state.phase !== 'boss_interjection' || !state.bossInterjection) return;
      soundEngine.playSfx('menuConfirm');
      if (state.bossInterjectionIndex + 1 < state.bossInterjection.length) {
        set({ bossInterjectionIndex: state.bossInterjectionIndex + 1 });
      } else {
        set({
          bossInterjection: null,
          bossInterjectionIndex: 0,
          phase: 'animating',
        });
        scheduleTurn(300, () => {
          advanceTurn();
        });
      }
    },

    fleeBattle: () => {
      const state = get();
      if (state.phase !== 'randy_command' && state.phase !== 'woofer_command') return;
      clearTurnTimer();
      clearCalloutTimer();
      clearPopupTimers();
      soundEngine.playSfx('menuCancel');
      set({
        active: false,
        squadId: null,
        isBossBattle: false,
        bossPhase: 1,
        bossInterjection: null,
        bossInterjectionIndex: 0,
        phase: 'idle',
        enemies: [],
        turnQueue: [],
        activeActorId: null,
        activeSummon: null,
        floatingCallout: null,
        floatingPopups: [],
        victorySummary: null,
        log: [],
      });
    },

    finishVictory: () => {
      const wasBoss = get().isBossBattle;
      clearTurnTimer();
      clearCalloutTimer();
      clearPopupTimers();
      soundEngine.playSfx('menuConfirm');
      set({
        active: false,
        squadId: null,
        isBossBattle: false,
        bossPhase: 1,
        bossInterjection: null,
        bossInterjectionIndex: 0,
        phase: 'idle',
        enemies: [],
        turnQueue: [],
        activeActorId: null,
        activeSummon: null,
        floatingCallout: null,
        floatingPopups: [],
        victorySummary: null,
        log: [],
      });
      if (wasBoss) {
        useGameStore.getState().setScreen('demo_victory');
      }
    },

    finishDefeat: () => {
      clearTurnTimer();
      clearCalloutTimer();
      clearPopupTimers();
      soundEngine.playSfx('menuConfirm');
      set({
        active: false,
        squadId: null,
        isBossBattle: false,
        bossPhase: 1,
        bossInterjection: null,
        bossInterjectionIndex: 0,
        phase: 'idle',
        enemies: [],
        turnQueue: [],
        activeActorId: null,
        activeSummon: null,
        floatingCallout: null,
        floatingPopups: [],
        victorySummary: null,
        log: [],
      });
      useGameStore.getState().recoverAtApartmentBed();
    },

    resetBattle: () => {
      clearTurnTimer();
      clearCalloutTimer();
      clearPopupTimers();
      set({
        active: false,
        squadId: null,
        isBossBattle: false,
        bossPhase: 1,
        bossInterjection: null,
        bossInterjectionIndex: 0,
        phase: 'idle',
        enemies: [],
        turnQueue: [],
        activeActorId: null,
        activeSummon: null,
        floatingCallout: null,
        floatingPopups: [],
        victorySummary: null,
        log: [],
      });
    },
  };
});
