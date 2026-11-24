# Antigravity Phased Build Prompts (Milestones 1–5 + Optional 6)

Feed **one milestone at a time** to Antigravity. Wait for `npm run build` to pass and manually playtest the Acceptance Checklist before advancing to the next milestone.

---

## Milestone 1: Project Scaffold, Overworld Engine & 3-Zone Hub Loop

### Copy-Paste Prompt for Antigravity
> Read `GEMINI.md`, `docs/PRD.md`, and `docs/DATA_SCHEMA.md` thoroughly before writing any code.
>
> Implement **Milestone 1** only:
> 1. Scaffold a Vite + React + TypeScript + Tailwind CSS + Zustand + Tone.js project (`package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`).
> 2. Create the canonical TypeScript types and full starter data files in `src/data/` (`vinyls.ts`, `equipment.ts`, `items.ts`, `enemies.ts`, `maps.ts`).
> 3. Create `src/engine/spriteRenderer.ts` with clean, readable procedural 16x16 pixel-art sprites cached to offscreen canvases (Randy, Woofer with red earmuffs, Gabe the clerk, 2 suburban neighbors, the 4 alien enemies, UFO, turntable, record bins, bed, doors, grass, sidewalks, picket fences, houses, and trees).
> 4. Create the Zustand store (`src/state/gameStore.ts`) tracking current zone, player position/facing, Woofer trailing position, active dialogue, owned records, equipped battle crate (default: Sal Green + Franc Ocean), gear, Vinyl Bucks (`$30` start), and game flags.
> 5. Build the HTML5 Canvas 2D overworld renderer (`src/engine/overworldLoop.ts` + `OverworldCanvas.tsx`) at logical `480x270` resolution scaled crisp-pixelated, supporting:
>    - Smooth grid-friendly movement (`WASD` / Arrows) with tile collision.
>    - Woofer smoothly following 1 tile behind Randy.
>    - All 3 connected zones from `docs/PRD.md`: **Randy's Apartment (2F)** <-> **Needle Drop Records (1F)** <-> **Maple Street Block** (including the parked UFO and visible enemy sprites patrolling or standing guard; touching an enemy can trigger a placeholder dialogue like *"Alien encounter! (Battle Engine arrives in Milestone 3)"* for now).
>    - Interactive typewriter `DialogBox.tsx` (`Enter`/`Z`/`Space` to interact & advance) for Randy's bed (full heal), Gabe, Mailman Pete, Mrs. Henderson, and signs.
> 6. Include a clean retro top-bar HUD showing current Zone name, Vinyl Bucks, and key controls hint.
> 7. Run `npm run build` to confirm zero TypeScript or build errors.

### Acceptance Checklist (Verify before Milestone 2)
- [ ] Randy walks smoothly around Apartment, downstairs into Needle Drop Records, and outside onto Maple Street with zero stuck-collision bugs.
- [ ] Woofer trails behind Randy cleanly across zone transitions.
- [ ] Talking to Gabe, Mailman Pete, Mrs. Henderson, and Randy's Bed displays crisp typewriter dialogue and closes properly.
- [ ] Pixel art looks crisp (no blurry bilinear smoothing) and the 16:9 viewport fits cleanly on screen.

---

## Milestone 2: Tone.js Procedural Audio Engine, Turntable & Gear/Shop Modals

### Copy-Paste Prompt for Antigravity
> Read `GEMINI.md` and `docs/PRD.md` Section 5 (Audio) & Section 3 (Hub Interactables).
>
> Implement **Milestone 2**:
> 1. Build `src/audio/tracks.ts` and `src/audio/soundEngine.ts` using **Tone.js**:
>    - Safely unlock `Tone.start()` on the first user click or keypress.
>    - Implement distinct, pleasant, non-harsh procedural synth loops for: `hub_bgm`, `street_bgm`, `battle_bgm`, `boss_bgm`, and all **5 parody Vinyl tracks** (*Boards of Kanada*, *Franc Ocean*, *Sal Green*, *Queens of the Tone Age*, *MF GROOVE*) matching the sonic descriptions in `docs/PRD.md`.
>    - Add crisp Web Audio SFX: `menuMove`, `menuConfirm`, `menuCancel`, `wooferBark`, `vinylDrop`, `skipGlitch`, `hit`, `grooveChime`, and `victory`.
>    - Ensure switching zones or spinning a record cleanly stops previous Tone.js Parts/Transport loops without overlapping audio or memory leaks.
>    - Add a working Mute toggle (`M` key + HUD icon button).
> 2. Build `src/components/CrateModal.tsx` (opened by interacting with the **Turntable** or **Vinyl Shelf** in Randy's Apartment):
>    - Displays all owned vinyl records with artist, title, genre badge, Vibe cost, flavor text, and effects.
>    - Allows spinning any owned record live on the turntable to preview its procedural track as the apartment BGM (with a spinning pixel vinyl animation!).
>    - Allows toggling records into/out of the active **Battle Crate** (default cap: 4 slots; dynamically respects Zune Brick's +2 bonus).
> 3. Build `src/components/GearModal.tsx` (accessible via `Tab`/`I` key or a HUD button, plus a Shop tab when talking to **Gabe** in Needle Drop Records):
>    - Equip/unequip Instruments, Playback Decks, Headphones, and Amps with live stat preview.
>    - Buy gear, consumables, and the store vinyl (*Queens of the Tone Age*) from Gabe using Vinyl Bucks; sell duplicate vinyls if any exist.
> 4. Run `npm run build` and verify zero errors.

### Acceptance Checklist (Verify before Milestone 3)
- [ ] First keypress unlocks audio and plays cozy hub music; stepping onto Maple Street transitions smoothly to upbeat suburban BGM.
- [ ] Interacting with the Apartment Turntable lets you spin *Sal Green* and *Franc Ocean* and hear two genuinely distinct musical styles.
- [ ] Talking to Gabe opens the Record Store shop, deducts Vinyl Bucks, equips gear, and updates stats cleanly.
- [ ] Pressing `M` mutes/unmutes immediately without breaking music resumption.

---

## Milestone 3: Turn-Based Battle Engine & Psychedelic Backdrop

### Copy-Paste Prompt for Antigravity
> Read `GEMINI.md`, `docs/PRD.md` Section 4 (Combat System), and `docs/DATA_SCHEMA.md`.
>
> Implement **Milestone 3**:
> 1. Build `src/engine/battleBgRenderer.ts` — an animated *EarthBound*-inspired psychedelic sine-wave canvas backdrop that cycles smooth retro wave bands and exposes a `setPalette([c1, c2, c3])` hook for future Vinyl Summons.
> 2. Build the core turn-based battle state machine in `src/state/battleStore.ts` (or dedicated slice inside `gameStore.ts`):
>    - Trigger battle when colliding with any roaming alien on Maple Street (replace the Milestone 1 placeholder). Switch BGM to `battle_bgm` (or `boss_bgm` for Inspector Silence).
>    - Implement speed-ordered individual turns for **Randy**, **Woofer**, and active enemy(ies).
>    - Implement dual enemy meters: **HP (Red)** and **Groove (Teal/Gold)**, plus enemy status badges (`Noise Shield`, `Swaying`, `Confused`, `Atk Down`) and revealed `favoriteGenre` badge.
>    - Implement **Randy's actions:** `Jam` (live instrument attack + Vibe generation), `Item` (use consumables), `Check Vibe` (hint text), and `Drop Vinyl` (basic menu wired to Battle Crate—full summon flourish arrives in Milestone 4, or wire base damage/groove now).
>    - Implement **Woofer's actions:** `Bork in Key` (light damage + `1.35x` In Key buff for Randy + Vibe), `Sniff Frequency` (reveals exact favorite genre + adds Groove), and `Good Boy Howl` (party heal + cures Tone Deaf).
>    - Implement Alien AI turns using their defined `moves`, including `Noise Shield`, `Tone Deaf`, and `Vibe Drain`.
> 3. Build `src/components/BattleHUD.tsx`:
>    - Classic *EarthBound* layout: centered pixel enemy sprite(s) over the psychedelic canvas, retro bordered battle log banner at top, Randy + Woofer status cards (HP, Buffs/Status) + shared **Vibe Meter (0–100)** + keyboard-navigable command menu at bottom.
>    - Handle **Shred Victory (`HP <= 0`)**, **Vibe Victory (`Groove >= 100`)**, **Flee**, and **Defeat** (gentle wake-up in Randy's apartment bed keeping all items/bucks).
>    - Remove defeated/pacified overworld squads from Maple Street for the current session.
> 4. Run `npm run build` and verify zero errors.

### Acceptance Checklist (Verify before Milestone 4)
- [ ] Touching an alien on Maple Street launches the psychedelic battle scene with battle BGM.
- [ ] You can win a fight via Shred (0 HP) OR via Vibe (100% Groove) using keyboard-only controls.
- [ ] Woofer's `Sniff Frequency` reveals the enemy's favorite genre and `Bork in Key` visibly boosts Randy's next attack.
- [ ] Losing a fight sends Randy gently back to his apartment bed at full HP without soft-locking.

---

## Milestone 4: Vinyl Summons, Hardware Quirks, Woofer Sniffing & Pacified Town Loop

### Copy-Paste Prompt for Antigravity
> Read `docs/PRD.md` Sections 3 & 4 and `docs/DATA_SCHEMA.md`.
>
> Implement **Milestone 4**:
> 1. **Full Final Fantasy-Style Vinyl Summons:**
>    - When Randy uses `Drop Vinyl` in battle, run a crisp 2.2-second summon sequence: spinning pixel vinyl overlay + bold artist/track banner + `battleBgRenderer` shifts to the vinyl's signature color palette + Tone.js pauses battle BGM to fire that record's procedural stinger before resuming.
>    - Wire every special vinyl effect: `Sal Green` (`swaying` skip-turn), `Franc Ocean` (party heal), `Boards of Kanada` (`atk_down`), `Queens of the Tone Age` (`shattersShield` + heavy AoE), and `MF GROOVE` (`confused`).
>    - Apply the `1.6x` favorite-genre Groove multiplier with floating `"IT'S A BOP!"` combat text.
> 2. **Playback Deck & Accessory Quirks:**
>    - Wire **Walkman** (`+10% Groove`), **Portable Discman** (`+25% Summon Power` + **15% skip chance** with glitch SFX and funny message if Randy took HP damage since his last turn), **Cult-Classic Zune** (`+2 crate slots`, `-5 Vibe cost`), **Studio Monitor Cans** (`Tone Deaf` immunity), and **Clip-On Belt Amp** (`30% splash` on single-target moves).
> 3. **Woofer Overworld Vinyl Sniffing:**
>    - Place the 2 hidden vinyl caches on Maple Street (*Boards of Kanada* near park bench, *MF GROOVE* near suburban garage).
>    - When Randy walks within 4 tiles of an uncollected cache, play `wooferBark` (once per approach) and draw a floating musical-note / `!` indicator over Woofer's head. Interacting with the spot adds the vinyl to Randy's collection with a celebratory popup.
> 4. **Pacified Aliens in Needle Drop Records:**
>    - Whenever an enemy species is defeated via **100% Groove (Vibe)**, mark it pacified in `gameStore`.
>    - Render pacified aliens happily bobbing near the Bargain Bin inside **Needle Drop Records**, complete with their custom music-nerd `pacifiedDialogue` when Randy talks to them.
> 5. Run `npm run build` and verify zero errors.

### Acceptance Checklist (Verify before Milestone 5)
- [ ] Dropping each of the 5 vinyl records triggers its unique synth stinger, palette shift, spinning graphic, and status effect.
- [ ] Equipping the Discman occasionally triggers the CD-skip quirk after Randy gets hit.
- [ ] Woofer alerts you near both hidden Maple Street vinyl caches, and collecting them adds them to your Apartment Turntable & Battle Crate.
- [ ] Pacifying an alien via Groove causes that alien to show up chatting about records inside Needle Drop Records.

---

## Milestone 5: Inspector Silence Mini-Boss, Polish & Demo Victory Screen

### Copy-Paste Prompt for Antigravity
> Read `docs/PRD.md` Section 4 (Mini-Boss) & Section 2 (Climax).
>
> Implement **Milestone 5**:
> 1. **Mini-Boss Encounter — Inspector Silence:**
>    - Interacting with Inspector Silence by the cul-de-sac UFO plays a short 3-line deadpan confrontation dialogue before launching the boss battle with `boss_bgm`.
>    - Implement his **Two-Phase State Machine**:
>      - Phase 1 (*Strict Ordinance*): Starts with or periodically applies `Noise Shield`, favorite genre is `ambient`.
>      - Phase 2 (*Cracked Facade*): Triggers automatically with a mid-battle dialogue interjection once his shield is shattered OR his Groove reaches `>= 60`. Shifts his favorite genre to `rnb` and increases offensive pressure.
> 2. **Title Screen & Demo Completion Screen:**
>    - Add a charming retro pixel Title Screen (*Music vs. Aliens — Needle Creek Demo*) with a `"Press Enter / Click to Drop the Needle"` prompt (which cleanly unlocks Tone.js audio right from the start!).
>    - Upon defeating or pacifying Inspector Silence, trigger a celebratory **Demo Victory Screen** showing:
>      - Outcome flavor text (different ending blurb if Inspector Silence was **Vibed** vs. **Shredded**!).
>      - Run stats: Aliens Vibed vs. Shredded, Vinyls Collected (`X / 5`), and Total Vinyl Bucks earned.
>      - Buttons to **"Keep Exploring Needle Creek"** (returns to town with Inspector Silence now vibing in the record store if pacified) or **"Restart Demo"**.
> 3. **Final Polish Pass:**
>    - Add subtle screen-shake on big hits, floating damage/groove pop-up numbers in combat, and a quick Controls Legend modal (`?` or `H` key).
>    - Verify full 10-minute playthrough from Title Screen -> Apartment -> Store -> Maple Street -> Hidden Vinyls -> Inspector Silence -> Victory Screen with zero console errors.
> 4. Run `npm run build` and confirm a clean production build.

### Acceptance Checklist (Final Demo Sign-Off)
- [ ] Title screen unlocks audio cleanly and transitions straight into Randy's apartment.
- [ ] Inspector Silence transitions cleanly from Phase 1 to Phase 2 with mid-battle dialogue.
- [ ] Both Shred and Vibe endings work and display accurate stats.
- [ ] Zero React console warnings, zero stuck audio loops, clean `npm run build`.

---

## Optional Milestone 6: Gamepad Support, Local Saves & Steam Packaging Prep

### Copy-Paste Prompt for Antigravity (Run after the Demo Feels Fun)
> Add optional Steam/handheld readiness to the completed demo:
> 1. Add HTML5 **Gamepad API** polling (Xbox / Switch Pro / DualSense / Steam Deck controllers) mapped to movement, confirm (`A`), cancel (`B`), and gear menu (`Y`/`Start`).
> 2. Add `localStorage` auto-save & manual Save/Load at Randy's apartment bed.
> 3. Add a lightweight `electron/` or `tauri/` wrapper configuration (or document exact build steps) so `npm run build` can be bundled into a standalone macOS/Windows desktop app for Steam testing.
