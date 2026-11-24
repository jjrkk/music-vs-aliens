import { create } from 'zustand';
import { ZONE_MAPS, isTileSolid } from '../data/maps';
import type {
  DialogPage,
  Direction,
  EquippedGear,
  GameFlags,
  PartyMemberState,
  TilePosition,
  ZoneId,
} from '../data/types';

export interface GameState {
  // World & Overworld positions (tile coordinates)
  currentZone: ZoneId;
  playerPos: TilePosition;
  playerFacing: Direction;
  wooferPos: TilePosition;
  wooferFacing: Direction;

  // Dialogue state
  activeDialogue: DialogPage[] | null;
  dialogueIndex: number;

  // Party & Progression
  party: {
    randy: PartyMemberState;
    woofer: PartyMemberState;
  };
  ownedVinyls: string[];
  battleCrate: string[];
  ownedGear: string[];
  equippedGear: EquippedGear;
  inventory: Record<string, number>;
  vinylBucks: number;
  flags: GameFlags;

  // Audio status (Tone.js unlock & mute toggle)
  audioUnlocked: boolean;
  isMuted: boolean;

  // Actions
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
  openDialogue: (pages: DialogPage[]) => void;
  advanceDialogue: () => void;
  closeDialogue: () => void;
  healPartyFull: () => void;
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

  // Fallback: start on the exact entry tile so Woofer steps right behind Randy on the first move
  return { x: targetX, y: targetY };
}

export const useGameStore = create<GameState>((set, get) => ({
  currentZone: 'apartment',
  playerPos: { x: 6, y: 5 },
  playerFacing: 'down',
  wooferPos: { x: 6, y: 4 },
  wooferFacing: 'down',

  activeDialogue: null,
  dialogueIndex: 0,

  party: {
    randy: {
      id: 'randy',
      name: 'Randy',
      level: 1,
      hp: 80,
      maxHp: 80,
      baseAtk: 14,
      baseDef: 8,
      speed: 10,
    },
    woofer: {
      id: 'woofer',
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
  battleCrate: ['sal_green', 'franc_ocean'],
  ownedGear: ['acoustic_guitar', 'walkman', 'foam_buds'],
  equippedGear: {
    instrument: 'acoustic_guitar',
    deck: 'walkman',
    headphones: 'foam_buds',
    amp: null,
  },
  inventory: {
    iced_coffee: 1,
  },
  vinylBucks: 30,

  flags: {
    metGabe: false,
    restedInBed: false,
    visitedMapleStreet: false,
    defeatedBoss: false,
    collectedCaches: {},
    pacifiedEnemies: {},
    defeatedSquads: {},
  },

  audioUnlocked: false,
  isMuted: false,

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

  openDialogue: (pages) => {
    if (pages.length === 0) return;
    set({ activeDialogue: pages, dialogueIndex: 0 });
  },

  advanceDialogue: () => {
    const { activeDialogue, dialogueIndex } = get();
    if (!activeDialogue) return;
    if (dialogueIndex + 1 < activeDialogue.length) {
      set({ dialogueIndex: dialogueIndex + 1 });
    } else {
      set({ activeDialogue: null, dialogueIndex: 0 });
    }
  },

  closeDialogue: () => set({ activeDialogue: null, dialogueIndex: 0 }),

  healPartyFull: () =>
    set((state) => ({
      party: {
        randy: { ...state.party.randy, hp: state.party.randy.maxHp },
        woofer: { ...state.party.woofer, hp: state.party.woofer.maxHp },
      },
      flags: { ...state.flags, restedInBed: true },
    })),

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
