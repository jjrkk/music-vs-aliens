import { create } from 'zustand';
import { CONSUMABLE_BY_ID } from '../data/items';
import { EQUIPMENT_BY_ID } from '../data/equipment';
import { ZONE_MAPS, isTileSolid } from '../data/maps';
import type {
  DialogPage,
  Direction,
  EquipmentSlot,
  EquippedGear,
  GameFlags,
  PartyMemberState,
  TilePosition,
  ZoneId,
} from '../data/types';
import { VINYL_BY_ID } from '../data/vinyls';

export type ActiveModal = 'none' | 'crate' | 'gear' | 'shop' | 'controls';
export type GameScreen = 'title' | 'playing' | 'demo_victory';

export interface PendingBattleTrigger {
  squadId: string;
  enemyIds: string[];
}

export interface RunStats {
  aliensVibed: number;
  aliensShredded: number;
  totalBucksEarned: number;
  bossOutcome: 'vibed' | 'shredded' | null;
}

export const BASE_CRATE_SLOTS = 4;
export const BASE_RANDY_MAX_HP = 80;

export interface EffectiveRandyStats {
  atk: number;
  def: number;
  maxHp: number;
  speed: number;
  crateSlots: number;
  vibeGainBonus: number;
  grooveGainBonus: number;
  grooveBonusPct: number;
  summonPowerPct: number;
  vibeCostReduction: number;
  skipChanceOnHit: number;
  splashPct: number;
  immuneToneDeaf: boolean;
}

export function computeRandyStats(
  randy: PartyMemberState,
  equipped: EquippedGear,
): EffectiveRandyStats {
  const slots: Array<string | null> = [
    equipped.instrument,
    equipped.deck,
    equipped.headphones,
    equipped.amp,
  ];

  let atk = randy.baseAtk;
  let def = randy.baseDef;
  let maxHp = BASE_RANDY_MAX_HP;
  let crateSlots = BASE_CRATE_SLOTS;
  let vibeGainBonus = 0;
  let grooveGainBonus = 0;
  let grooveBonusPct = 0;
  let summonPowerPct = 0;
  let vibeCostReduction = 0;
  let skipChanceOnHit = 0;
  let splashPct = 0;
  let immuneToneDeaf = false;

  for (const id of slots) {
    if (!id) continue;
    const item = EQUIPMENT_BY_ID[id];
    if (!item) continue;
    atk += item.atkBonus ?? 0;
    def += item.defBonus ?? 0;
    maxHp += item.hpBonus ?? 0;
    crateSlots += item.crateSlotsBonus ?? 0;
    vibeGainBonus += item.vibeGainBonus ?? 0;
    grooveGainBonus += item.grooveGainBonus ?? 0;
    grooveBonusPct += item.grooveBonusPct ?? 0;
    summonPowerPct += item.summonPowerPct ?? 0;
    vibeCostReduction += item.vibeCostReduction ?? 0;
    skipChanceOnHit = Math.max(skipChanceOnHit, item.skipChanceOnHit ?? 0);
    splashPct += item.splashPct ?? 0;
    if (item.immuneToneDeaf) immuneToneDeaf = true;
  }

  return {
    atk,
    def,
    maxHp,
    speed: randy.speed,
    crateSlots,
    vibeGainBonus,
    grooveGainBonus,
    grooveBonusPct,
    summonPowerPct,
    vibeCostReduction,
    skipChanceOnHit,
    splashPct,
    immuneToneDeaf,
  };
}

export interface GameState {
  // High-level screen state
  screen: GameScreen;

  // World & Overworld positions (tile coordinates)
  currentZone: ZoneId;
  playerPos: TilePosition;
  playerFacing: Direction;
  wooferPos: TilePosition;
  wooferFacing: Direction;

  // Dialogue & Modal state
  activeDialogue: DialogPage[] | null;
  dialogueIndex: number;
  activeModal: ActiveModal;
  pendingModalAfterDialogue: ActiveModal;
  pendingBattleAfterDialogue: PendingBattleTrigger | null;
  readyBattleTrigger: PendingBattleTrigger | null;

  // Apartment turntable active preview record
  spinningVinylId: string | null;

  // Celebratory popup when Randy & Woofer discover a hidden vinyl cache
  foundVinylPopup: {
    vinylId: string;
    autoPacked: boolean;
  } | null;

  // Party & Progression
  party: {
    randy: PartyMemberState;
    woofer: PartyMemberState;
  };
  ownedVinyls: string[];
  vinylCounts: Record<string, number>;
  battleCrate: string[];
  ownedGear: string[];
  equippedGear: EquippedGear;
  inventory: Record<string, number>;
  vinylBucks: number;
  flags: GameFlags;
  stats: RunStats;

  // Audio status (Tone.js unlock & mute toggle)
  audioUnlocked: boolean;
  isMuted: boolean;

  // Actions
  setScreen: (screen: GameScreen) => void;
  setPlayerState: (
    playerPos: TilePosition,
    playerFacing: Direction,
    wooferPos: TilePosition,
    wooferFacing: Direction,
  ) => void;
  transitionZone: (
    targetZone: ZoneId,
    targetX: number,
    targetY: number,
    targetFacing: Direction,
  ) => void;
  openDialogue: (
    pages: DialogPage[],
    nextModal?: ActiveModal,
    nextBattle?: PendingBattleTrigger | null,
  ) => void;
  advanceDialogue: () => void;
  closeDialogue: () => void;
  consumeReadyBattleTrigger: () => PendingBattleTrigger | null;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  setSpinningVinyl: (vinylId: string | null) => void;
  toggleBattleCrate: (vinylId: string) => { ok: boolean; reason?: string };
  equipGear: (itemId: string) => void;
  unequipGear: (slot: EquipmentSlot) => void;
  buyEquipment: (itemId: string) => { ok: boolean; message: string };
  buyConsumable: (itemId: string) => { ok: boolean; message: string };
  buyVinyl: (vinylId: string, price: number) => { ok: boolean; message: string };
  sellDuplicateVinyl: (vinylId: string) => { ok: boolean; message: string };
  setPartyHp: (member: 'randy' | 'woofer', hp: number) => void;
  consumeItem: (itemId: string) => boolean;
  addConsumable: (itemId: string, qty?: number) => void;
  addVinylBucks: (amount: number) => void;
  recordBattleOutcome: (
    vibedCount: number,
    shreddedCount: number,
    bucksEarned: number,
    bossOutcome?: 'vibed' | 'shredded' | null,
  ) => void;
  markSquadDefeated: (squadId: string) => void;
  markEnemyPacified: (enemyId: string) => void;
  collectHiddenVinylCache: (cacheId: string, vinylId: string) => boolean;
  dismissFoundVinylPopup: () => void;
  recoverAtApartmentBed: () => void;
  healPartyFull: () => void;
  restartDemo: () => void;
  setFlag: <K extends keyof GameFlags>(key: K, value: GameFlags[K]) => void;
  setAudioUnlocked: (unlocked: boolean) => void;
  toggleMute: () => void;
}

const OPPOSITE_OFFSET: Record<Direction, TilePosition> = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: 1, y: 0 },
  right: { x: -1, y: 0 },
};

function computeSafeWooferSpawn(
  zoneId: ZoneId,
  targetX: number,
  targetY: number,
  facing: Direction,
): TilePosition {
  const map = ZONE_MAPS[zoneId];
  const behind = OPPOSITE_OFFSET[facing];
  const candidateX = targetX + behind.x;
  const candidateY = targetY + behind.y;

  const isInside =
    candidateX >= 0 &&
    candidateX < map.width &&
    candidateY >= 0 &&
    candidateY < map.height;

  if (isInside) {
    const tile = map.tiles[candidateY][candidateX];
    const blockedByNpc = map.npcs.some((n) => n.x === candidateX && n.y === candidateY);
    const blockedByPortal = map.portals.some((p) => p.x === candidateX && p.y === candidateY);
    if (!isTileSolid(tile) && !blockedByNpc && !blockedByPortal) {
      return { x: candidateX, y: candidateY };
    }
  }

  return { x: targetX, y: targetY };
}

function createInitialRunSlice() {
  return {
    currentZone: 'apartment' as ZoneId,
    playerPos: { x: 6, y: 5 },
    playerFacing: 'down' as Direction,
    wooferPos: { x: 6, y: 4 },
    wooferFacing: 'down' as Direction,

    activeDialogue: null as DialogPage[] | null,
    dialogueIndex: 0,
    activeModal: 'none' as ActiveModal,
    pendingModalAfterDialogue: 'none' as ActiveModal,
    pendingBattleAfterDialogue: null as PendingBattleTrigger | null,
    readyBattleTrigger: null as PendingBattleTrigger | null,

    spinningVinylId: null as string | null,
    foundVinylPopup: null as { vinylId: string; autoPacked: boolean } | null,

    party: {
      randy: {
        id: 'randy' as const,
        name: 'Randy',
        level: 1,
        hp: BASE_RANDY_MAX_HP,
        maxHp: BASE_RANDY_MAX_HP,
        baseAtk: 14,
        baseDef: 8,
        speed: 10,
      },
      woofer: {
        id: 'woofer' as const,
        name: 'Woofer',
        level: 1,
        hp: 65,
        maxHp: 65,
        baseAtk: 9,
        baseDef: 10,
        speed: 13,
      },
    },

    ownedVinyls: ['sal_green', 'franc_ocean'],
    vinylCounts: {
      sal_green: 1,
      franc_ocean: 1,
    } as Record<string, number>,
    battleCrate: ['sal_green', 'franc_ocean'],
    ownedGear: ['acoustic_guitar', 'walkman', 'foam_buds'],
    equippedGear: {
      instrument: 'acoustic_guitar',
      deck: 'walkman',
      headphones: 'foam_buds',
      amp: null,
    } as EquippedGear,
    inventory: {
      iced_coffee: 1,
    } as Record<string, number>,
    vinylBucks: 30,

    flags: {
      metGabe: false,
      restedInBed: false,
      visitedMapleStreet: false,
      defeatedBoss: false,
      collectedCaches: {},
      pacifiedEnemies: {},
      defeatedSquads: {},
    } as GameFlags,

    stats: {
      aliensVibed: 0,
      aliensShredded: 0,
      totalBucksEarned: 0,
      bossOutcome: null,
    } as RunStats,
  };
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'title',
  ...createInitialRunSlice(),

  audioUnlocked: false,
  isMuted: false,

  setScreen: (screen) => set({ screen }),

  setPlayerState: (playerPos, playerFacing, wooferPos, wooferFacing) =>
    set({ playerPos, playerFacing, wooferPos, wooferFacing }),

  transitionZone: (targetZone, targetX, targetY, targetFacing) => {
    const wooferSpawn = computeSafeWooferSpawn(targetZone, targetX, targetY, targetFacing);
    set((state) => ({
      currentZone: targetZone,
      playerPos: { x: targetX, y: targetY },
      playerFacing: targetFacing,
      wooferPos: wooferSpawn,
      wooferFacing: targetFacing,
      flags:
        targetZone === 'maple_street'
          ? { ...state.flags, visitedMapleStreet: true }
          : state.flags,
    }));
  },

  openDialogue: (pages, nextModal = 'none', nextBattle = null) => {
    if (pages.length === 0) return;
    set({
      activeDialogue: pages,
      dialogueIndex: 0,
      pendingModalAfterDialogue: nextModal,
      pendingBattleAfterDialogue: nextBattle,
    });
  },

  advanceDialogue: () => {
    const {
      activeDialogue,
      dialogueIndex,
      pendingModalAfterDialogue,
      pendingBattleAfterDialogue,
    } = get();
    if (!activeDialogue) return;
    if (dialogueIndex + 1 < activeDialogue.length) {
      set({ dialogueIndex: dialogueIndex + 1 });
    } else {
      set({
        activeDialogue: null,
        dialogueIndex: 0,
        activeModal:
          pendingModalAfterDialogue !== 'none' ? pendingModalAfterDialogue : get().activeModal,
        pendingModalAfterDialogue: 'none',
        pendingBattleAfterDialogue: null,
        readyBattleTrigger: pendingBattleAfterDialogue ?? get().readyBattleTrigger,
      });
    }
  },

  closeDialogue: () => {
    const { pendingModalAfterDialogue, pendingBattleAfterDialogue } = get();
    set({
      activeDialogue: null,
      dialogueIndex: 0,
      activeModal:
        pendingModalAfterDialogue !== 'none' ? pendingModalAfterDialogue : get().activeModal,
      pendingModalAfterDialogue: 'none',
      pendingBattleAfterDialogue: null,
      readyBattleTrigger: pendingBattleAfterDialogue ?? get().readyBattleTrigger,
    });
  },

  consumeReadyBattleTrigger: () => {
    const trigger = get().readyBattleTrigger;
    if (!trigger) return null;
    set({ readyBattleTrigger: null });
    return trigger;
  },

  openModal: (modal) =>
    set({
      activeModal: modal,
      activeDialogue: null,
      dialogueIndex: 0,
      pendingModalAfterDialogue: 'none',
      pendingBattleAfterDialogue: null,
    }),

  closeModal: () => set({ activeModal: 'none' }),

  setSpinningVinyl: (vinylId) => set({ spinningVinylId: vinylId }),

  toggleBattleCrate: (vinylId) => {
    const state = get();
    if (!state.ownedVinyls.includes(vinylId)) {
      return { ok: false, reason: 'Record not owned.' };
    }

    const isPacked = state.battleCrate.includes(vinylId);
    if (isPacked) {
      set({ battleCrate: state.battleCrate.filter((id) => id !== vinylId) });
      return { ok: true };
    }

    const capacity = computeRandyStats(state.party.randy, state.equippedGear).crateSlots;
    if (state.battleCrate.length >= capacity) {
      return { ok: false, reason: `Battle Crate full (${capacity}/${capacity}). Unpack a record first.` };
    }

    set({ battleCrate: [...state.battleCrate, vinylId] });
    return { ok: true };
  },

  equipGear: (itemId) => {
    const state = get();
    const item = EQUIPMENT_BY_ID[itemId];
    if (!item || !state.ownedGear.includes(itemId)) return;

    const prevStats = computeRandyStats(state.party.randy, state.equippedGear);
    const nextEquipped: EquippedGear = {
      ...state.equippedGear,
      [item.slot]: itemId,
    };
    const nextStats = computeRandyStats(state.party.randy, nextEquipped);

    const hpDelta = nextStats.maxHp - prevStats.maxHp;
    const nextHp = Math.min(nextStats.maxHp, Math.max(1, state.party.randy.hp + Math.max(0, hpDelta)));
    const trimmedCrate = state.battleCrate.slice(0, nextStats.crateSlots);

    set({
      equippedGear: nextEquipped,
      battleCrate: trimmedCrate,
      party: {
        ...state.party,
        randy: {
          ...state.party.randy,
          maxHp: nextStats.maxHp,
          hp: nextHp,
        },
      },
    });
  },

  unequipGear: (slot) => {
    const state = get();
    if (!state.equippedGear[slot]) return;

    const nextEquipped: EquippedGear = {
      ...state.equippedGear,
      [slot]: null,
    };
    const nextStats = computeRandyStats(state.party.randy, nextEquipped);
    const nextHp = Math.min(nextStats.maxHp, state.party.randy.hp);
    const trimmedCrate = state.battleCrate.slice(0, nextStats.crateSlots);

    set({
      equippedGear: nextEquipped,
      battleCrate: trimmedCrate,
      party: {
        ...state.party,
        randy: {
          ...state.party.randy,
          maxHp: nextStats.maxHp,
          hp: nextHp,
        },
      },
    });
  },

  buyEquipment: (itemId) => {
    const state = get();
    const item = EQUIPMENT_BY_ID[itemId];
    if (!item) return { ok: false, message: 'Unknown gear.' };
    if (state.ownedGear.includes(itemId)) {
      return { ok: false, message: `You already own ${item.name}.` };
    }
    if (state.vinylBucks < item.price) {
      return { ok: false, message: `Need $${item.price} Vinyl Bucks (you have $${state.vinylBucks}).` };
    }

    set({
      vinylBucks: state.vinylBucks - item.price,
      ownedGear: [...state.ownedGear, itemId],
    });
    return { ok: true, message: `Bought ${item.name}! Equip it in the Equip tab.` };
  },

  buyConsumable: (itemId) => {
    const state = get();
    const item = CONSUMABLE_BY_ID[itemId];
    if (!item) return { ok: false, message: 'Unknown item.' };
    if (state.vinylBucks < item.price) {
      return { ok: false, message: `Need $${item.price} Vinyl Bucks (you have $${state.vinylBucks}).` };
    }

    set({
      vinylBucks: state.vinylBucks - item.price,
      inventory: {
        ...state.inventory,
        [itemId]: (state.inventory[itemId] ?? 0) + 1,
      },
    });
    return { ok: true, message: `Picked up ${item.name}!` };
  },

  buyVinyl: (vinylId, price) => {
    const state = get();
    const vinyl = VINYL_BY_ID[vinylId];
    if (!vinyl) return { ok: false, message: 'Unknown vinyl record.' };
    if (state.vinylBucks < price) {
      return { ok: false, message: `Need $${price} Vinyl Bucks (you have $${state.vinylBucks}).` };
    }

    const nextCount = (state.vinylCounts[vinylId] ?? 0) + 1;
    const nextOwned = state.ownedVinyls.includes(vinylId)
      ? state.ownedVinyls
      : [...state.ownedVinyls, vinylId];

    set({
      vinylBucks: state.vinylBucks - price,
      ownedVinyls: nextOwned,
      vinylCounts: {
        ...state.vinylCounts,
        [vinylId]: nextCount,
      },
    });
    return {
      ok: true,
      message:
        nextCount > 1
          ? `Picked up a duplicate pressing of ${vinyl.artist} — "${vinyl.title}"!`
          : `Added ${vinyl.artist} — "${vinyl.title}" to your collection!`,
    };
  },

  sellDuplicateVinyl: (vinylId) => {
    const state = get();
    const vinyl = VINYL_BY_ID[vinylId];
    const count = state.vinylCounts[vinylId] ?? 0;
    if (!vinyl || count <= 1) {
      return { ok: false, message: 'No duplicate pressing to sell.' };
    }

    set({
      vinylBucks: state.vinylBucks + vinyl.sellPrice,
      vinylCounts: {
        ...state.vinylCounts,
        [vinylId]: count - 1,
      },
    });
    return {
      ok: true,
      message: `Sold duplicate ${vinyl.artist} pressing to Gabe for +$${vinyl.sellPrice}!`,
    };
  },

  setPartyHp: (member, hp) =>
    set((state) => {
      const current = state.party[member];
      const clamped = Math.max(0, Math.min(current.maxHp, Math.round(hp)));
      return {
        party: {
          ...state.party,
          [member]: { ...current, hp: clamped },
        },
      };
    }),

  consumeItem: (itemId) => {
    const qty = get().inventory[itemId] ?? 0;
    if (qty <= 0) return false;
    set((state) => ({
      inventory: {
        ...state.inventory,
        [itemId]: Math.max(0, (state.inventory[itemId] ?? 0) - 1),
      },
    }));
    return true;
  },

  addConsumable: (itemId, qty = 1) =>
    set((state) => ({
      inventory: {
        ...state.inventory,
        [itemId]: (state.inventory[itemId] ?? 0) + qty,
      },
    })),

  addVinylBucks: (amount) =>
    set((state) => ({
      vinylBucks: Math.max(0, state.vinylBucks + Math.round(amount)),
    })),

  recordBattleOutcome: (vibedCount, shreddedCount, bucksEarned, bossOutcome = null) =>
    set((state) => ({
      flags: bossOutcome ? { ...state.flags, defeatedBoss: true } : state.flags,
      stats: {
        aliensVibed: state.stats.aliensVibed + vibedCount,
        aliensShredded: state.stats.aliensShredded + shreddedCount,
        totalBucksEarned: state.stats.totalBucksEarned + Math.round(bucksEarned),
        bossOutcome: bossOutcome ?? state.stats.bossOutcome,
      },
    })),

  markSquadDefeated: (squadId) =>
    set((state) => ({
      flags: {
        ...state.flags,
        defeatedSquads: {
          ...state.flags.defeatedSquads,
          [squadId]: true,
        },
      },
    })),

  markEnemyPacified: (enemyId) =>
    set((state) => ({
      flags: {
        ...state.flags,
        pacifiedEnemies: {
          ...state.flags.pacifiedEnemies,
          [enemyId]: true,
        },
      },
    })),

  collectHiddenVinylCache: (cacheId, vinylId) => {
    const state = get();
    if (state.flags.collectedCaches[cacheId]) return false;
    if (!VINYL_BY_ID[vinylId]) return false;

    const alreadyOwned = state.ownedVinyls.includes(vinylId);
    const nextOwned = alreadyOwned ? state.ownedVinyls : [...state.ownedVinyls, vinylId];
    const nextCount = (state.vinylCounts[vinylId] ?? 0) + 1;

    const crateCapacity = computeRandyStats(state.party.randy, state.equippedGear).crateSlots;
    const canAutoPack = !state.battleCrate.includes(vinylId) && state.battleCrate.length < crateCapacity;
    const nextCrate = canAutoPack ? [...state.battleCrate, vinylId] : state.battleCrate;

    set({
      ownedVinyls: nextOwned,
      vinylCounts: {
        ...state.vinylCounts,
        [vinylId]: nextCount,
      },
      battleCrate: nextCrate,
      flags: {
        ...state.flags,
        collectedCaches: {
          ...state.flags.collectedCaches,
          [cacheId]: true,
        },
      },
      foundVinylPopup: {
        vinylId,
        autoPacked: canAutoPack,
      },
    });
    return true;
  },

  dismissFoundVinylPopup: () => set({ foundVinylPopup: null }),

  recoverAtApartmentBed: () =>
    set((state) => ({
      currentZone: 'apartment',
      playerPos: { x: 10, y: 3 },
      playerFacing: 'down',
      wooferPos: { x: 10, y: 2 },
      wooferFacing: 'down',
      activeModal: 'none',
      pendingModalAfterDialogue: 'none',
      activeDialogue: [
        {
          speaker: 'Needle Creek',
          text: 'You got shushed into next Tuesday. Woofer dragged you upstairs.',
        },
        {
          speaker: 'Needle Creek',
          text: 'Randy & Woofer rested up to full HP — and kept every Vinyl Buck and record!',
        },
      ],
      dialogueIndex: 0,
      party: {
        randy: { ...state.party.randy, hp: state.party.randy.maxHp },
        woofer: { ...state.party.woofer, hp: state.party.woofer.maxHp },
      },
    })),

  healPartyFull: () =>
    set((state) => ({
      party: {
        randy: { ...state.party.randy, hp: state.party.randy.maxHp },
        woofer: { ...state.party.woofer, hp: state.party.woofer.maxHp },
      },
      flags: { ...state.flags, restedInBed: true },
    })),

  restartDemo: () =>
    set({
      screen: 'playing',
      ...createInitialRunSlice(),
    }),

  setFlag: (key, value) =>
    set((state) => ({
      flags: {
        ...state.flags,
        [key]: value,
      },
    })),

  setAudioUnlocked: (unlocked) => set({ audioUnlocked: unlocked }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
}));
