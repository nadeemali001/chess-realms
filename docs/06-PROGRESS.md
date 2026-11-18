# 06 — Progress & Session Log

## Current state
- **Phase:** 1 — Core Chess + Local 2-Player (🟨 features done; waiting on owner play-test + housekeeping). Phase 0 ✅.
- **Owner decisions:** name "Living Chess" · 3D · gore-free 13+ · AI-generated models · Kingdom first · completely free (ADR-001/003/008/009).
- **Code:** git initialised, **nothing committed yet**. 33 tests pass (chess-core 24, animation 9); typecheck and production build clean.
  - `packages/chess-core`: rules + event stream, non-move endings (`resign`, `agreeDraw`, `flag`), history helpers (`moves`, `fenAt`, `lastMove`, `checkSquare`, `lostPieces`, `materialBalance`, `fromPgn`), `REASON_TEXT`.
  - `packages/animation`: finisher timelines (Hoof Strike + generic strike).
  - `apps/web`:
    - `lib/gameStore.ts` (zustand) holds the game, pieces, selection, promotion/draw dialogs, clocks (`tick`), review cursor (`viewPly`), flip/auto-rotate, 3D/2D view and time controls. Dev builds expose it as `window.__livingChess` for debugging and browser tests.
    - `components/GameApp.tsx` is the layout (header, board, side panel). `BoardScene.tsx` is the 3D board (drag, camera fit, camera turn). `Board2D.tsx`, `GamePanel.tsx` (players, clocks, move list, actions) and `GameDialogs.tsx` (promotion, draw, game over, new game).
  - `apps/server`: Socket.IO stub.
- **Verified in browser (scripted through the 2D board and the store):** castling both sides, en passant, promotion picker (under-promotion to knight), checkmate (+ check glow), undo after mate, move review blocking input, draw offer/accept, resign, stalemate, timeout, time-control picker, PGN result tag. In 3D: drag e2→e4, auto-turn camera with flipped labels, and the Hoof Strike via the store with clocks paused during it.

## Next steps
1. Owner: play a full game in a visible browser (both 3D and 2D) and report anything that feels off; read the FPS counter
2. First commit + GitHub remote + CI (needs the owner's go-ahead)
3. Close Phase 1, then Phase 2: living pieces and full Kingdom finisher set (needs the AI knight model to start the art pipeline)

## Known issues
- FPS not yet measured (the in-app browser pane was hidden during testing).
- Short/Off finisher modes and the generic strike are unit-tested but haven't been watched in the browser.
- 2D board is click-only (no drag).
- Cinematic camera has no occlusion handling yet (Phase 2: fade occluders).

---

## Session log (newest first)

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
