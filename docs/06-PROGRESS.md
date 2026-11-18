# 06 — Progress & Session Log

## Current state
- **Product:** CHESS REALMS (ADR-010).
- **Phase:** 1 — Playable Chess Prototype, **in progress**. Steps 1–8 of `12-PHASE1-PLAN.md` are done; step 9 (Electron) has code written but Electron isn't installed yet; step 10 (docs + owner play-test) is in progress.
- **Code (uncommitted at the end of session 2):**
  - Scope renamed to `@chess-realms/*`; web code now lives in `apps/web/src/{app,game/{state,board,characters,camera,combat},ui}`.
  - `packages/factions`: Dominion / Covenant manifests, colour mapping (swappable), pawn variants, L* contrast check.
  - Stone battlefield: instanced bevelled tiles in two territories, rune seam, dais and rim frame, glowing coordinates, decal highlights (select, move, capture, last move, check pulse, hover), colour-blind variant.
  - Placeholder characters: 6 types × 2 factions plus 3 pawn variants; 4 draw calls each; living-stone shader with `uAwaken` (cracks glow on select, move and battle); "Placeholder art" tag.
  - Camera controller: White / Black / Top / Free presets with 0.8 s transitions, keys 1–4 and R, fit-to-viewport, auto-turn, main-menu orbit.
  - UI shell: main menu, setup, select faction, settings, credits, pause, HUD (turn banner, check/checkmate notices, faction player cards with clocks and captures, history drawer).
  - Save/Continue: autosave after every move and every second while a clock runs; Continue restores FEN, history, clocks and mapping.
  - Tests: 107 unit (chess-core 65, factions 12, animation 9, web stores/camera 21) plus 6 Playwright E2E, all green.

## Next steps
1. **Owner:** OK to install Electron + electron-builder (downloads the Electron binary, ~100 MB, plus builder tooling) so step 9 can be run, packaged and smoke-tested.
2. Step 9: `pnpm --filter @chess-realms/desktop start`, then `package` → dmg; check that the packaged app launches, renders 3D, plays a move and saves.
3. Measure FPS with Chrome Energy Saver off, or in the Electron build, and record the result here (see Known issues).
4. Step 10: owner play-test → Phase 2 sign-off. Owner, in parallel: Knight models (`08-CHARACTER-SPEC.md` §4), OQ-15.
5. Housekeeping awaiting the owner's OK: GitHub remote, CI (needs `playwright install chromium`), Git LFS.

## Known issues
- **FPS not yet measured validly.** In the test browser, `requestAnimationFrame` is capped at 30 fps even with WebGL off (Chrome Energy Saver / automation), so Low/Medium/High all read 30. Re-measure without the cap.
- Placeholder knights read less clearly from behind (rider dominates the horse proxy).
- Finisher poses still use the Phase 0 timelines (launch-and-tumble); Phase 3 replaces them with the crumble (ADR-003 amended).
- Cinematic camera has no occlusion handling yet (Phase 2: fade occluders).
- Stone textures are procedural (ADR-015); CC0 PBR sets need the Git LFS decision first.

---

## Session log (newest first)

### 2026-11-18 — Session 2: Phase 1 steps 1–8 (+ step 9 code)
- Step 1: renamed to `@chess-realms/*`; moved code into `src/game/*` and `src/ui`; split BoardScene into GameScene, BoardManager, CharacterManager and CameraController.
- Step 2: `packages/factions` (manifests, mapping, tests); settings store with faction mapping.
- Step 3: stone battlefield; procedural textures (ADR-015). Fixed the rim slab hiding tiles by turning it into a raised frame.
- Step 4: placeholder characters with spec heights, sockets and pawn variants; living-stone `uAwaken` shader; HUD tag.
- Step 5: camera presets, transitions, keyboard, menu orbit; `camera/presets.ts` is pure and tested.
- Step 6: UI shell as screens in one page (ADR-014); consolidated settings (battle length, move speed, auto-turn, 2D board, colour-blind, graphics, volumes).
- Step 7: save/continue (localStorage, or the desktop bridge when present); `ChessGame.fromPgn` now keeps custom start FENs and restores positional endings. Clocks pause while a menu is open.
- Step 8: rules tests per §8 (movement, castling edge cases, en passant expiry, all promotions, threefold, fifty-move), store tests, Playwright E2E (ADR-016).
- Step 9: static export enabled; `apps/desktop` Electron shell written (app:// protocol, atomic save file, Quit). Not installed or run yet.
- Measured: rAF capped at 30 fps in the test Chrome (cap, not GPU), so no valid FPS number yet.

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
