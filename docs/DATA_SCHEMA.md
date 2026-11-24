# Canonical Data Schemas & Content Tables (`src/data/`)

Keep these TypeScript interfaces canonical across all 5 milestones so Antigravity never introduces mismatched state shapes.

```ts
export type Genre = 'ambient' | 'rnb' | 'soul' | 'rock' | 'hiphop';

export type ZoneId = 'apartment' | 'record_store' | 'maple_street';

export interface VinylRecord {
  id: string;
  artist: string;        // Parody homage name
  title: string;
  genre: Genre;
  vibeCost: number;
  damage: number;        // Base AoE or single-target damage
  groove: number;        // Base Groove added
  target: 'single' | 'all';
  healParty?: number;
  shattersShield?: boolean;
  inflictsStatus?: 'swaying' | 'confused' | 'atk_down';
  palette: [string, string, string]; // Battle BG palette override
  trackId: string;       // Maps to src/audio/tracks.ts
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
  grooveBonusPct?: number;
  summonPowerPct?: number;
  skipChanceOnHit?: number; // Discman quirk: 0.15
  crateSlotsBonus?: number; // Zune quirk: +2 slots
  splashPct?: number;       // Belt amp quirk: 0.30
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
  moves: Array<{
    name: string;
    damage: number;
    vibeDrain?: number;
    inflictsToneDeaf?: boolean;
    grantsNoiseShield?: boolean;
    message: string;
  }>;
}
```

---

## Starter Content Tables

### 1. The 5 Demo Vinyl Records (`src/data/vinyls.ts`)
Player starts owning **Sal Green** and **Franc Ocean** (pre-loaded in the Battle Crate). The other 3 are discovered in the world/shop:
- **Queens of the Tone Age** — Bought at Needle Drop Records ($25) OR awarded after first battle.
- **Boards of Kanada** — Hidden Vinyl Cache 1 (Maple Street park bench; Woofer sniffs it out).
- **MF GROOVE** — Hidden Vinyl Cache 2 (Maple Street suburban garage; Woofer sniffs it out).

| ID | Artist | Title | Genre | Cost | Dmg | Groove | Target | Special Effect | Palette |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `sal_green` | Sal Green | Let's Stay Together-ish | `soul` | 40 | 0 | 42 | `all` | Inflicts `swaying` (1 turn) | `['#f59e0b','#7c2d12','#fde68a']` |
| `franc_ocean` | Franc Ocean | Channel Tangerine | `rnb` | 50 | 0 | 60 | `single` | Heals party `+25 HP` | `['#fb923c','#ea580c','#ffedd5']` |
| `boards_kanada` | Boards of Kanada | Roy G. Vib | `ambient` | 45 | 0 | 48 | `all` | Inflicts `atk_down` (2 turns) | `['#14b8a6','#1e3a5f','#d9f99d']` |
| `queens_tone` | Queens of the Tone Age | No One Hears | `rock` | 55 | 46 | 10 | `all` | `shattersShield: true` | `['#dc2626','#450a0a','#fca5a5']` |
| `mf_groove` | MF GROOVE | All Caps Lock | `hiphop` | 45 | 30 | 38 | `single` | Inflicts `confused` (2 turns) | `['#22c55e','#14532d','#a3e635']` |

### 2. Equipment Roster (`src/data/equipment.ts`)
| ID | Name | Slot | Price | Stats / Quirk |
| :--- | :--- | :--- | :---: | :--- |
| `acoustic_guitar` | Thrift-Store Acoustic | `instrument` | Starter | `+4 Atk` |
| `keytar_3000` | Keytar 3000 | `instrument` | `$35` | `+8 Atk`, `+8 Vibe/Jam`, `+12 Groove/Jam` |
| `walkman` | Beat-Up Walkman | `deck` | Starter | `+10% Groove` on all summons |
| `discman` | Portable Discman | `deck` | `$40` | `+25% Summon Power`, **15% skip chance** if Randy took HP damage since last turn |
| `zune_brick` | Cult-Classic Zune | `deck` | `$55` | `+2 Crate Slots`, `+10 Max HP`, `-5 Vibe Cost` on summons |
| `foam_buds` | Orange Foam Earbuds | `headphones` | Starter | `+2 Def` |
| `studio_cans` | Studio Monitor Cans | `headphones` | `$30` | `+7 Def`, `immuneToneDeaf: true` |
| `belt_amp` | Clip-On Belt Amp | `amp` | `$45` | `30% splash` damage/groove to other enemies on single-target moves |

### 3. Consumables (`src/data/items.ts`)
- **Iced Coffee (`$12`):** Restores `40 HP` to one party member.
- **Canned Air (`$10`):** Clears `Tone Deaf` and restores `10 HP`.
- **Minty Vinyl Brush (`$15`):** Restores `+35 Vibe` immediately.

### 4. Enemy Roster (`src/data/enemies.ts`)
| ID | Name | HP | Groove | Atk | Def | Spd | Fav Genre | Bucks | Signature Moves |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `scout` | Suburban Scout | 55 | 80 | 12 | 4 | 9 | `soul` | `$18` | Polite Shushing (8 dmg, -10 Vibe), Laser Tap (12 dmg) |
| `hoa_drone` | HOA Drone | 75 | 90 | 14 | 6 | 8 | `ambient` | `$22` | Noise Ordinance (grants Noise Shield), Citation Beam (15 dmg) |
| `tripod` | Bass-Hater Tripod | 95 | 95 | 17 | 7 | 11 | `rock` | `$28` | Feedback Screech (12 dmg + Tone Deaf), Stomp (18 dmg) |
| `inspector_silence` | Inspector Silence (Boss) | 180 | 120 | 20 | 8 | 12 | `ambient` -> `rnb` | `$100` | Strict Bylaw (Noise Shield), Cease & Desist (22 dmg), Feedback Screech |
