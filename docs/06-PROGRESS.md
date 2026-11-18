# 06 — Progress & Session Log

## Current state
- **Product:** CHESS REALMS (renamed from Living Chess; ADR-010). New brief received 2026-11-18.
- **Phase:** 0 — Architecture & Planning ✅ (owner approved as written, 2026-11-18). **Next: Phase 1** per `12-PHASE1-PLAN.md`. Phase 0 documents written: `02` architecture/tech/repo structure, `03` GDD, `04` art and audio, `08` characters, `09` animation, `10` asset inventory, `11` risks, `12` Phase 1 plan; ADR-010..013; OQ-11..16.
- **Code:** commit `8f4a275` (built under the earlier plan): chess-core (24 tests), animation timelines (9 tests), R3F board with **primitive placeholder pieces**, game store, clocks, history/review, undo, draw/resign, promotion picker, 2D board, Hoof Strike prototype. Package scope is still `@living-chess/*`.
- **Mapping to the brief:** rules, selection, highlighting, history, undo/restart are done. Factions, stone battlefield, placeholder characters, menus, save/continue, desktop shell and all character art/animation are not.

## Next steps
1. Phase 1, step 1 of `12-PHASE1-PLAN.md`: rename `@living-chess/*` → `@chess-realms/*` and restructure into `src/game/*` systems (behaviour unchanged)
2. Continue Phase 1 steps 2–10 in order
3. Owner, in parallel: generate the Knight rider + horse (both factions) with the prompts in `08-CHARACTER-SPEC.md` §4; decide OQ-15 before the Phase 2 Knight gate

## Known issues
- FPS not yet measured (the in-app browser pane was hidden during testing).
- Short/Off finisher modes and the generic strike are unit-tested but haven't been watched in the browser.
- 2D board is click-only (no drag).
- Cinematic camera has no occlusion handling yet (Phase 2: fade occluders).

---

## Session log (newest first)

### 2026-11-18 — Session 1g: CHESS REALMS Phase 0
- Owner supplied the CHESS REALMS master brief (desktop-first, living stone statues, two factions, audience Everyone).
- Inspected the repo and docs; wrote the Phase 0 set (see Current state). No code changes.
- Owner approved Phase 0 as written; ADR-012/013 accepted; OQ-11..14 resolved with the proposed defaults.
- Recommendations made: stay on Three.js/R3F with a checkpoint after Phase 2 (ADR-013); Electron shell (ADR-012); Knight as the first art/animation quality gate.

### 2026-11-18 — Session 1f: Phase 1 features
- chess-core: endings, history helpers, 11 new tests (incl. perft positions 3–5).
- Web: game store, side panel, clocks, dialogs, 2D board, drag-to-move, last-move/check markers, camera fit/turn.
- Fixed: board cropped in the narrower stage (aspect-aware camera distance); FPS counter overlapping the panel (now mounted inside the stage).

### 2026-11-18 — Session 1e: Phase 0 closed
- Owner approved the spike and asked for board coordinates (added). Phase 1 planned above.

### 2026-11-18 — Session 1d: Hoof Strike spike
- Added `packages/animation` (pure timelines + tests) and wired the finisher director, cinematic camera, impact FX and overlay into the web app.
- Added board coordinates: a–h on the near/far edges, 1–8 on the left/right edges (canvas-texture labels, no font download). Board frame widened to 9×9.
- Raised the cinematic camera after the first browser test showed foreground pawns blocking the shot.
- pnpm 12 needed `allowBuilds: { esbuild: true }`; the lockfile had to be regenerated after an interrupted install.

### 2026-11-18 — Session 1c: Scaffold
- Fixed broken Homebrew Node (`brew reinstall node` → v26.13.1).
- Scaffolded the monorepo, chess-core with event stream + tests, web 3D board, server stub, `.claude/launch.json`.

### 2026-11-18 — Session 1b: Owner decisions
- Owner answered OQ-1 to OQ-6. Updated ADR-001/003 to Accepted and added ADR-008 (AI-generated models) and ADR-009 (free).
- Added the AI model prompt library for the Kingdom theme to `04-ART-AUDIO.md`.
- Found broken Homebrew Node; scaffolding is waiting on that fix.

### 2026-11-18 — Session 1: Planning
- Captured the owner's vision: living chess pieces that move in character, themed capture finishers, AI / local / online modes, reputation, and a Learn academy.
- Created the documentation system: CLAUDE.md, vision, roadmap (9 phases, 0–8), architecture, game design, art/audio, ADRs 001–007, open questions.
- Built a visual concept mockup: `concept/living-chess-concept.html`, published at https://claude.ai/artifact/U276Wc2e6YhUbCgnGn54Gj (3 playable 2D finisher sketches: Knight Hoof Strike, Rook Tower Slam, Bishop Arcane Bolt).
- Decided: original IP only (ADR-002), animation independent of state (ADR-004), Stockfish WASM (ADR-005).
