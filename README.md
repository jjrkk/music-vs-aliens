# Music vs. Aliens — Antigravity Build Package (Demo Vertical Slice)

A quirky, daytime-suburbia 16-bit JRPG vertical slice (*EarthBound* meets *High Fidelity* meets *Mars Attacks!*), structured for step-by-step agentic development in **Google Antigravity**.

## Package Contents
- `GEMINI.md` — Workspace engineering rules automatically read by Antigravity (tech stack, coding constraints, input standards, architecture rules).
- `docs/PRD.md` — Full Product Requirements Document covering world design, combat math, audio/visual direction, and demo flow.
- `docs/DATA_SCHEMA.md` — Canonical TypeScript interfaces and complete content tables (5 parody vinyls, 4 alien enemies, gear/decks, items, and dialogue tone).
- `docs/MILESTONES.md` — Exact copy-paste prompts and acceptance checklists for **Milestones 1 through 5** (plus optional Milestone 6 for gamepad & desktop packaging).

## How to Run This in Antigravity (Mac)
1. Unzip this folder somewhere convenient (e.g. `~/Projects/music-vs-aliens`).
2. Open the `music-vs-aliens` folder as your workspace in **Antigravity**.
3. Open `docs/MILESTONES.md` and copy the **Milestone 1 Prompt** into Antigravity's agent chat.
4. Once Milestone 1 builds cleanly, run `npm run dev`, test every item in the **Milestone 1 Acceptance Checklist**, and fix any quirks before moving on.
5. Repeat sequentially for Milestones 2, 3, 4, and 5.

## Recommended Local Tooling (Mac)
- Node.js 20+ (`node -v`)
- Modern browser (Chrome/Safari/Arc) for instant hot-reload playtesting
- Optional Phase 2 Art Tools: **Aseprite** (sprite polishing), **LimeZu Modern Exteriors/Interiors** (16x16 itch.io tilesets)
