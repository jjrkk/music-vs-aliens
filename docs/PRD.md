# PRD: Music vs. Aliens (Working Title) — Playable Demo Vertical Slice

## 1. Concept & Creative Direction
*Music vs. Aliens* is a sunny, quirky 16-bit JRPG inspired by *EarthBound*, *Stardew Valley*, and *War of the Worlds*. When an overly polite, rhythm-averse alien faction (**The Monotones**) lands in the sleepy suburb of **Needle Creek**, casual vinyl collector **Randy** and his earmuff-wearing dog **Woofer** discover the aliens' bizarre biological weakness: music.

Loud live instruments overload alien sensory organs (**Shred**), while dropping the right pre-recorded vinyl summons overrides their hostility and turns them into laid-back music fans (**Vibe**).

### Pillars
1. **Live Instruments vs. Vinyl Summons:** Live gear (Acoustic Guitar, Keytar) drives reliable turn-to-turn attacks and builds the **Vibe Meter**. Packed vinyl records unleash dramatic *Final Fantasy*-style one-shot summons that swap the battle music and palette.
2. **Shred or Vibe (Dual Victory):** Every alien can be defeated via HP depletion (retreats in static) OR pacified at 100% Groove (switches sides, drops bonus rewards, and moves into the local record store's $2 bargain bin).
3. **Nostalgic Audio Gear as RPG Equipment:** Walkmans, Discmans, Zunes, foam earbuds, and belt amps replace swords and shields—complete with playful hardware quirks.
4. **Legally Distinct Musical Homages:** Parody artist names (*Boards of Kanada*, *Franc Ocean*, *Sal Green*, *Queens of the Tone Age*, *MF GROOVE*) paired with original procedural Tone.js synth riffs that capture each artist's sonic texture without sampling copyrighted audio.

---

## 2. Core Gameplay Loop (10–15 Minute Vertical Slice)
1. **Apartment Prep (2F):** Start in Randy's apartment above **Needle Drop Records**. Spin owned records on the turntable to preview tracks as room BGM, manage the **4-slot Battle Crate**, or nap in bed to restore HP.
2. **Record Store Hub (1F):** Walk downstairs to chat with **Gabe** (the deadpan record store clerk), buy gear/consumables with **Vinyl Bucks**, sell duplicate pressings, and see pacified aliens browsing the bargain bin.
3. **Suburban Exploration (Maple Street):** Step outside into bright daytime suburbia. Talk to quirky neighbors, watch Woofer bark and emit a `!` icon near hidden vinyl caches, and encounter visible roaming aliens (touch to trigger battle; brief invulnerability grace period after fleeing).
4. **Turn-Based Musical Combat:** First-person *EarthBound*-style battle view with an animated psychedelic sine-wave canvas backdrop, Randy + Woofer status cards, and menu-driven turns.
5. **Climax:** Confront **Inspector Silence** beside the hovering chrome saucer in the cul-de-sac. Defeating or pacifying him triggers the **Demo Victory Screen** tallying Shredded vs. Vibed aliens, vinyls collected, and a "Play Again / Keep Exploring" option.

---

## 3. World & Zone Specifications

### Zone 1: Randy's Apartment (14 x 10 tiles, 16px/tile)
- **Visual Vibe:** Warm hardwood floors, cozy rug, stacked milk crates, bed, sunlit window, turntable setup, vinyl wall display.
- **Interactables:**
  - **Turntable (`[3, 2]`):** Opens Turntable / Crate Modal. Selecting any owned record plays its Tone.js loop immediately in the room.
  - **Vinyl Crate (`[5, 2]`):** Same modal, focused on equipping up to **4 records** for battle.
  - **Bed (`[11, 3]`):** Restores Randy & Woofer to full HP with quirky flavor text ("You took a 45-RPM power nap.").
  - **Stairs Down (`[12, 8]`):** Transitions to Zone 2 (Needle Drop Records).

### Zone 2: Needle Drop Records (18 x 12 tiles)
- **Visual Vibe:** Checkered floor, wooden record bins, indie concert posters, front counter with turntable, sunny storefront glass.
- **Interactables & NPCs:**
  - **Gabe (Clerk behind counter):** Dialog + Shop/Trade menu (buy Keytar 3000, Portable Discman, Zune Brick, Studio Cans, Clip-On Belt Amp, Iced Coffee, Canned Air; sell duplicate vinyls).
  - **Bargain Bin Area (`[3..7, 7..9]`):** Starts empty. Every alien species pacified via Groove spawns a friendly, bobbing alien sprite here with humorous music-nerd dialogue (e.g., *"I used to enforce noise bylaws. Now I only listen to 180-gram Japanese pressings."*).
  - **Stairs Up (`[15, 2]`):** Returns to Zone 1.
  - **Front Door (`[8..9, 11]`):** Exits to Zone 3 (Maple Street).

### Zone 3: Maple Street Block (40 x 30 tiles)
- **Visual Vibe:** Bright *EarthBound* daytime suburbia—lush green lawns, pastel suburban houses, white picket fences, paved road ending in a cul-de-sac, flower patches, mailboxes, and a shiny retro-chrome UFO parked in the cul-de-sac.
- **Key Locations & Entities:**
  - **Needle Drop Storefront (`[18..21, 3]`):** Door portal back into Zone 2.
  - **Neighbor NPC 1 — Mailman Pete:** Complains the aliens shushed his whistling; hints that the silver spheres love smooth soul music.
  - **Neighbor NPC 2 — Mrs. Henderson:** Watering her lawn unfazed; mentions Woofer keeps staring at the bushes near the park bench.
  - **Hidden Vinyl Cache 1 (Behind Park Bench):** Contains **Boards of Kanada — "Roy G. Vib"**. Woofer barks and displays a floating note/exclamation indicator when Randy walks within 4 tiles.
  - **Hidden Vinyl Cache 2 (By Suburban Garage):** Contains **MF GROOVE — "All Caps Lock"**.
  - **Roaming Enemy Squads (3 visible encounters on map):**
    1. *Suburban Scout* (patrolling sidewalk near store)
    2. *HOA Drone* (patrolling lawn near park bench)
    3. *Bass-Hater Tripod* (patrolling approach to cul-de-sac)
  - **Cul-de-Sac Mini-Boss — Inspector Silence:** Stationary in front of the UFO. Triggers pre-battle banter before launching the boss fight.

---

## 4. Combat Mechanics & Math Specification

### Party Starting Stats
- **Randy (Lv 1):** `Max HP: 80`, `Sonic Atk: 14`, `Sonic Def: 8`, `Speed: 10`
- **Woofer (Lv 1):** `Max HP: 65`, `Sonic Atk: 9`, `Sonic Def: 10`, `Speed: 13`
- **Shared Vibe Meter:** Starts each battle at `25 / 100` (capped at `100`). Persists across turns within a battle; resets to `25` next battle.

### Turn Order & Flow
1. Player selects action for **Randy**, then action for **Woofer** (standard classic JRPG command phase, or immediate per-character turn—either works; **immediate per-character turn in Speed order** feels snappier and avoids wasted target selection if an enemy is already defeated).
2. Let's standardize on **Speed-Ordered Individual Turns**:
   - Actors execute one by one sorted by `Speed` descending (Woofer -> Randy -> Enemies, with minor tie-breaker randomness).
   - If Woofer or Randy is selected, the battle menu opens for that character.

### Randy's Commands
1. **Jam (Basic Attack):**
   - Deals Sonic Damage: `max(1, (Randy.atk + Weapon.atk - Enemy.def) * variance(0.9..1.1))`
   - Generates `+20 Vibe` (or `+28 Vibe` with Keytar 3000; Keytar also adds `+12 Groove`).
   - If `Woofer's Bork in Key` buff is active, multiply Damage & Groove by `1.35x` and consume the buff.
2. **Drop Vinyl (Summon):**
   - Choose from the 4 packed records in Randy's Battle Crate. Requires `Vibe >= Vinyl.vibeCost`.
   - **Playback Deck Quirk Check:**
     - *Walkman:* `+10% Groove` bonus on all summons.
     - *Portable Discman:* `+25% Summon Power` (both Damage & Groove), **EXCEPT** if Randy took HP damage since his last turn, there is a **15% chance the CD skips** (plays a hilarious glitch SFX, deals 0 effect, refunds half the Vibe cost, and prints *"The Discman skipped! Randy blew on the laser lens."*).
     - *Zune Brick:* Unlocks all owned records in battle (or increases crate capacity to 6) + `+10 Max HP` and `-5 Vibe cost` on summons.
   - **Summon Presentation (2.2s sequence):**
     - Spinning vinyl graphic sweeps across center screen with artist/track banner.
     - Psychedelic background shifts to that record's signature color palette.
     - Tone.js pauses normal battle BGM and plays that record's 2-bar procedural synth stinger before seamlessly resuming battle BGM.
   - **Genre Affinity Multiplier:**
     - If `Vinyl.genre === Enemy.favoriteGenre`: Groove gain is multiplied by **`1.6x`** with floating text `"IT'S A BOP!"`.
     - If `Enemy.noiseShieldActive` and the vinyl is NOT `rock`: Damage is halved (`0.5x`), though Groove still applies normally. `Queens of the Tone Age` immediately shatters Noise Shields!
3. **Item:** Use consumable from inventory (`Iced Coffee`: +40 HP; `Canned Air`: cures Tone Deaf / Shushed; `Minty Brush`: +35 Vibe).
4. **Check Vibe:** Free insight message hinting at target's favorite genre and current Noise Shield state.

### Woofer's Commands
1. **Bork in Key:** Light sonic damage (`max(1, Woofer.atk - Enemy.def/2)`), generates `+15 Vibe`, and applies **In Key Buff (`1.35x` next Randy Jam or Vinyl Summon)**.
2. **Sniff Frequency:** Permanently reveals the target enemy's exact `favoriteGenre` on the enemy HUD bar and adds `+18 Groove`.
3. **Good Boy Howl:** Restores `20 HP` to both Randy & Woofer and cures status debuffs (`Tone Deaf`).

### Status Effects
- **Tone Deaf (2 turns):** Target's Jam accuracy/damage drops by 35% (prevented by **Studio Cans**).
- **Swaying (1 turn):** Inflicted by *Sal Green* summon; enemy skips its next attack to awkwardly bob its head.
- **Confused (2 turns):** Inflicted by *MF GROOVE* summon; 50% chance enemy buffs party Vibe or hits itself with polite static.
- **Noise Shield:** Applied by HOA Drone / Inspector Silence; reduces incoming Sonic Damage by 50% until shattered by *Queens of the Tone Age* or 3 live Jams.

### Dual Victory & Rewards
- **Shred Victory (`HP <= 0`):** Enemy retreats in a puff of TV static. Grants standard Vinyl Bucks (e.g., `$15–$25`).
- **Vibe Victory (`Groove >= 100`):** Enemy puts on tiny shades/starts vibing, plays a cheerful chime, grants **1.5x Vinyl Bucks**, drops a guaranteed consumable or unowned vinyl (if eligible), and sets `pacifiedEnemies[enemy.id] = true` so it appears in **Needle Drop Records**.
- **Defeat (Randy & Woofer both at `0 HP`):** Gentle *EarthBound*-style recovery—Randy wakes up in his apartment bed with full HP and keeps all Vinyl Bucks/records, minus a lighthearted message (*"You got shushed into next Tuesday. Woofer dragged you upstairs."*).

### Mini-Boss: Inspector Silence (Two-Phase State Machine)
- `Max HP: 180`, `Max Groove: 120`, `Favorite Genre: 'soul' | 'ambient'` (switches by phase!).
- **Phase 1 — Strict Ordinance (`100%–50% HP` & `<60 Groove`):** Periodically raises a **Noise Shield** and uses *Citation Beam* + *Polite Shushing*. Weak to Rock (*Queens of the Tone Age* shatters his shield) and Ambient (*Boards of Kanada*).
- **Phase 2 — Cracked Facade (triggered once shield shatters OR Groove >= 60):** Drops his clipboard, reveals he secretly misses college radio, shifts `favoriteGenre` to `'rnb'` / `'soul'`, hits harder with *Sonic Bylaw*, and becomes doubly vulnerable to Groove summons (*Franc Ocean* / *Sal Green*).

---

## 5. Audio & Visual Direction

### Procedural Audio (`src/audio/soundEngine.ts` + `tracks.ts`)
- Built entirely on **Tone.js** using lightweight synths (`PolySynth`, `MonoSynth`, `MembraneSynth`, `NoiseSynth`) with a master gain node and clean `stopAll()` transitions so tracks never overlap or leak oscillators.
- **Required Loops:**
  1. `hub_bgm`: Cozy warm lo-fi electric piano chords (92 BPM) for Apartment & Record Store.
  2. `street_bgm`: Bouncy, upbeat *EarthBound*-style suburban synth bass + cheerful lead (112 BPM).
  3. `battle_bgm`: Funky, slightly weird syncopated chiptune groove (124 BPM).
  4. `boss_bgm`: Higher-energy bassline with quirky alien theremin-like sine bends (132 BPM).
  5. **5 Vinyl Summon Stingers / Turntable Loops** (each 2–4 bars, loopable on the Apartment Turntable AND playable as a one-shot burst in combat):
     - *Boards of Kanada*: Detuned warm triangle/saw pads with slow vibrato LFO + dusty kick/snare.
     - *Franc Ocean*: Lush major-7th Rhodes-style FM chords + airy sine melody.
     - *Sal Green*: Warm organ chords + crisp rimshot + walking smooth bass.
     - *Queens of the Tone Age*: Fuzzy square-wave distorted power riff + stomping rock drums.
     - *MF GROOVE*: Choppy jazzy minor-9th synth stabs + crunchy boom-bap beat.
- **SFX:** Menu blip, confirm chime, Woofer bark, guitar strum, vinyl scratch/drop, Discman skip glitch, hit thud, Groove chime, victory fanfare.

### Visual Style (`src/engine/spriteRenderer.ts` & `battleBgRenderer.ts`)
- **Daytime Suburbia Palette:** Warm pastel roofs, vibrant lawn greens (`#68b85c`, `#529c48`), cream sidewalks, cobalt sky accents, crisp dark-navy outlines (`#1e1b2e`) instead of harsh pure black.
- **Procedural 16x16 Pixel Art:** Define readable 16x16 ASCII/color-indexed pixel matrices for Randy (band tee, messy hair, headphones), Woofer (golden scruffy pup with bright red earmuffs), Gabe, 2 neighbors, 4 aliens, UFO, turntable, record bins, trees, picket fences, houses, and floating vinyl icons.
- **Psychedelic Battle Background:** A full-canvas animated retro effect inspired by *EarthBound*—layered horizontal sine-wave scanline distortions + cycling retro color bands that smoothly morph color palettes whenever a Vinyl Summon is triggered.
