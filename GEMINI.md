# GEMINI.md — Engineering Rules for Music vs. Aliens

## 1. Core Stack & Dependencies
- Framework: **Vite + React 18+ + TypeScript (strict mode)** with **Tailwind CSS** for RPG menus/HUDs.
- Rendering: **HTML5 Canvas 2D** for the top-down overworld and psychedelic battle backgrounds (`ctx.imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`).
- State Management: **Zustand** (`src/state/gameStore.ts`).
- Audio: **Tone.js** for procedural chiptune/synth BGM, SFX, and Vinyl Summon riffs.
- Do NOT install additional game engines (no Phaser, Pixi, Three.js) or extra npm packages unless explicitly approved by the user.

## 2. Architecture & Portability Rules
- **Strict Data/View Separation:** All game content (vinyl records, enemies, gear, items, map layouts, NPC dialogue) MUST live as pure TypeScript/JSON data modules inside `src/data/`. Never hardcode enemy stats, track notes, or dialogue inside React components or Canvas loops.
- **Swappable Asset Manifest:** All pixel sprites and tiles MUST render through `src/engine/spriteRenderer.ts`. Phase 1 uses crisp procedural 16x16 pixel matrices cached to offscreen canvases, exposed via named keys so real PNG sprite sheets can be swapped in later without modifying game logic.
- **Logical Viewport:** Render the Canvas at a fixed **16:9 retro logical resolution (480x270)** scaled cleanly via CSS to fill the container while preserving crisp pixel art and handheld readability.

## 3. Input & UX Standards
- Every single interaction (movement, menus, battle commands, crate management, shop, dialogue) MUST be 100% playable via **Keyboard** (`WASD` / Arrow keys, `Enter` or `Z` / `Space` to confirm/interact, `Escape` or `X` to cancel/back, `M` to mute).
- Mouse click support on UI buttons is encouraged as a convenience, but keyboard focus navigation must always work cleanly.
- Never auto-play audio before a user gesture. Unlock `Tone.start()` on the first keypress or click, and display a subtle mute/audio status indicator in the HUD.

## 4. Coding & Milestone Discipline
- Only build the scope defined in the active milestone prompt. Do not skip ahead and scaffold broken half-finished features from later milestones.
- Use `PascalCase` for React components and TypeScript types/interfaces, `camelCase` for functions/variables, and `UPPER_SNAKE_CASE` for gameplay constants.
- Before completing any milestone, run `npm run build` (or `npx tsc --noEmit`) and verify zero TypeScript or bundler errors.
