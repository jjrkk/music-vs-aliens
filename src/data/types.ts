export type Genre = 'ambient' | 'rnb' | 'soul' | 'rock' | 'hiphop';

export type ZoneId = 'apartment' | 'record_store' | 'maple_street';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface VinylRecord {
  id: string;
  artist: string; // Parody homage name
  title: string;
  genre: Genre;
  vibeCost: number;
  damage: number; // Base AoE or single-target damage
  groove: number; // Base Groove added
  target: 'single' | 'all';
  healParty?: number;
  shattersShield?: boolean;
  inflictsStatus?: 'swaying' | 'confused' | 'atk_down';
  palette: [string, string, string]; // Battle BG palette override
  trackId: string; // Maps to src/audio/tracks.ts
  flavorText: string;
  sellPrice: number;
}

export type EquipmentSlot = 'instrument' | 'deck' | 'headphones' | 'amp';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipmentSlot;
  price: number;
  atkBonus?: number;
  defBonus?: number;
  hpBonus?: number;
  vibeGainBonus?: number;
  grooveGainBonus?: number; // Keytar 3000: +12 Groove on Jam
  vibeCostReduction?: number; // Zune Brick: -5 Vibe cost on summons
  grooveBonusPct?: number;
  summonPowerPct?: number;
  skipChanceOnHit?: number; // Discman quirk: 0.15
  crateSlotsBonus?: number; // Zune quirk: +2 slots
  splashPct?: number; // Belt amp quirk: 0.30
  immuneToneDeaf?: boolean; // Studio Cans
  description: string;
}

export interface ConsumableItem {
  id: string;
  name: string;
  price: number;
  healHp?: number;
  restoreVibe?: number;
  curesStatus?: boolean;
  description: string;
}

export interface EnemyMove {
  name: string;
  damage: number;
  vibeDrain?: number;
  inflictsToneDeaf?: boolean;
  grantsNoiseShield?: boolean;
  message: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  isBoss?: boolean;
  maxHp: number;
  maxGroove: number;
  atk: number;
  def: number;
  speed: number;
  favoriteGenre: Genre;
  rewardBucks: number;
  dropVinylId?: string;
  pacifiedDialogue: string;
  flavorHint: string;
  spriteKey: string;
  moves: EnemyMove[];
}

export interface TilePosition {
  x: number;
  y: number;
}

export interface DialogPage {
  speaker?: string;
  text: string;
}

export type TileType =
  | 'void'
  | 'wood_floor'
  | 'rug'
  | 'wall_apt'
  | 'window_apt'
  | 'poster_wall'
  | 'vinyl_wall'
  | 'stairs_down'
  | 'stairs_up'
  | 'checkered_floor'
  | 'wall_shop'
  | 'shop_window'
  | 'counter'
  | 'record_bin'
  | 'bargain_bin'
  | 'door_mat'
  | 'grass'
  | 'grass_flower'
  | 'sidewalk'
  | 'road'
  | 'road_line'
  | 'culdesac'
  | 'picket_fence'
  | 'tree'
  | 'bush'
  | 'house_wall_pink'
  | 'house_wall_blue'
  | 'house_wall_yellow'
  | 'house_roof_coral'
  | 'house_roof_teal'
  | 'house_roof_amber'
  | 'house_door'
  | 'house_window'
  | 'garage_door'
  | 'store_wall'
  | 'store_awning'
  | 'store_sign'
  | 'store_door'
  | 'mailbox'
  | 'park_bench'
  | 'street_sign'
  | 'bed_top'
  | 'bed_bottom'
  | 'turntable_table'
  | 'milk_crate';

export interface ZonePortal {
  id: string;
  x: number;
  y: number;
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  targetFacing: Direction;
}

export type InteractableAction =
  | 'dialogue'
  | 'heal_bed'
  | 'turntable'
  | 'crate'
  | 'shop_clerk'
  | 'hidden_cache';

export interface MapInteractable {
  id: string;
  x: number;
  y: number;
  speaker?: string;
  spriteKey?: string;
  solid?: boolean;
  action: InteractableAction;
  dialogue: DialogPage[];
  cacheVinylId?: string;
}

export interface MapNpc {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: Direction;
  spriteKey: string;
  action: InteractableAction;
  dialogue: DialogPage[];
}

export interface MapEnemySpawn {
  id: string;
  enemyId: string;
  name: string;
  x: number;
  y: number;
  spriteKey: string;
  isBoss?: boolean;
  patrolAxis?: 'x' | 'y' | 'none';
  patrolRadius?: number;
  patrolSpeed?: number; // tiles per second
  encounterDialogue: DialogPage[];
}

export interface MapProp {
  id: string;
  x: number;
  y: number;
  widthTiles: number;
  heightTiles: number;
  spriteKey: string;
  solid?: boolean;
}

export interface ZoneMapData {
  id: ZoneId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  bgmTrackId: string;
  tiles: TileType[][];
  portals: ZonePortal[];
  npcs: MapNpc[];
  interactables: MapInteractable[];
  enemies: MapEnemySpawn[];
  props: MapProp[];
}

export interface PartyMemberState {
  id: 'randy' | 'woofer';
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  baseAtk: number;
  baseDef: number;
  speed: number;
}

export interface EquippedGear {
  instrument: string | null;
  deck: string | null;
  headphones: string | null;
  amp: string | null;
}

export interface GameFlags {
  metGabe: boolean;
  restedInBed: boolean;
  visitedMapleStreet: boolean;
  defeatedBoss: boolean;
  collectedCaches: Record<string, boolean>;
  pacifiedEnemies: Record<string, boolean>;
  defeatedSquads: Record<string, boolean>;
}
