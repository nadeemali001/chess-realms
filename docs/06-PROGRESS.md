# 06 — Progress & Session Log

## Current state
- **Product:** CHESS REALMS (ADR-010).
- **Phase:** 1 built (steps 1–9); owner play-test still welcome. **Phase 2 code-side work started** (ADR-018): movement controller and GLB loader done; the Knight gate now only needs the models.
- **Code:** see the session 2 log below. Highlights: `@chess-realms/*` scope, `packages/factions`, stone battlefield, labelled placeholder characters with an awaken shader, camera presets, full UI shell (ADR-014), save/continue, Electron desktop build (ADR-017).
- **Vs AI (ADR-021):** playable. Setup → Vs AI → level 1–8; the AI plays the other army with Stockfish 19 lite in a Web Worker. Verified in Chrome (E2E) and in the Electron shell (`app://`).
- **Audio (ADR-033):** synthesised footsteps per piece, battle sounds, clock ticks, win/lose/draw stingers and hall ambience; Settings volumes apply. Vs AI is the default mode.
- **Tests:** 157 unit (chess-core 67, factions 12, animation 29, web 49) + 10 Playwright E2E, all green.
- **Desktop smoke test (2026-11-18, packaged app):** launches from `app://`, renders 3D (WebGL2), a 3D click-move plays e4, the save is written to `~/Library/Application Support/Chess Realms/save.json`, and kill -9 → relaunch → Continue restores the game.
- **FPS (reference machine: Apple M4, packaged Electron app, 1440×868 window at 2× DPR, High preset, placeholders, idle board): 60.3 fps.** (Chrome measured 30 because of a browser frame cap, not the GPU.)

## Next steps
1. **Owner:** play a few games vs AI at different levels and say which feel too easy or too hard (levels are one table in `game/ai/levels.ts`).
1. **Owner:** Knight models for the Phase 2 gate (AI-generated, OQ-15). When ready, drop the `.glb` in and test with `?glb=n:/assets/<file>.glb`, or ask me to register it.
2. **Owner play-test** of the desktop build (`apps/desktop/release/Chess-Realms-0.1.0-arm64.dmg`, or `pnpm --filter @chess-realms/desktop package`) and the browser build. Sign-off moves us to Phase 2.
2. Owner, in parallel: generate the Knight rider + horse (`08-CHARACTER-SPEC.md` §4); decide OQ-15 before the Phase 2 Knight gate.
3. Housekeeping awaiting the owner's OK: GitHub remote, CI (needs `playwright install chromium`), Git LFS (then CC0 stone PBR can replace the procedural textures, ADR-015).

## Known issues
- In Chrome, rAF can be capped at 30 fps (Energy Saver / automation); measure FPS in the desktop build.
- Shells started from VS Code have `ELECTRON_RUN_AS_NODE=1`; launch Electron with `env -u ELECTRON_RUN_AS_NODE …` or it acts as plain Node.
- After `pnpm install`, `node_modules/electron/dist` may be incomplete (unzip fails under Node 26). Fix: `ditto -x -k ~/Library/Caches/electron/*/electron-v39.2.3-darwin-arm64.zip <electron>/dist` and write `Electron.app/Contents/MacOS/Electron` to `<electron>/path.txt`.
- Finisher poses still use the Phase 0 timelines (launch-and-tumble); Phase 3 replaces them with the crumble (ADR-003 amended).
- Stone textures are procedural (ADR-015); CC0 PBR sets need the Git LFS decision first.

---

## Session log (newest first)

### 2026-11-27 — Session 3u: sound and Vs AI by default (ADR-033)
- Owner asked for walk, kill, ambient, win/lose and clock sounds. All are synthesised with Web Audio in `apps/web/src/game/audio` (no asset files). A scripted Légal's Mate showed every cue firing in sync, with no errors.
- New battle now defaults to Vs AI; the E2E hot-seat helper picks Hot-seat explicitly. 49 web unit tests (8 new), 10/10 E2E.
- Dev handle `__chessRealmsAudio()` returns the engine. Next: owner listens and tunes. Recorded or commissioned audio can replace each voice later.

### 2026-11-27 — Session 3t: live on Vercel
- Pushed to private GitHub nadeemali001/chess-realms. The Vercel project chess-realms is deployed to https://chess-realms-flame.vercel.app.
- Smoke-tested live: vs AI answered e2-e4 with e7-e5, and no failed requests. Added `.vercelignore`.

### 2026-11-27 — Session 3s: Vercel packaging (ADR-032)
- Stats meter is opt-in (`?stats`). Added `apps/web/vercel.json` and docs/13-DEPLOY.md; the production build is verified locally (15 MB static).

### 2026-11-27 — Session 3r: marble statue style (ADR-031)
- Pieces default to marble with metal trim, with a Settings choice of Marble or Painted. Original Meshy prompts for a marble set are in 08 §5. All tests pass (10/10 E2E).

### 2026-11-27 — Session 3q: long notation in the move list (ADR-030)
- Owner found moves like `gxh6` hard to read. The record now shows `g7xh6` style. 2 new chess-core tests; 10/10 E2E.

### 2026-11-27 — Session 3p: weapon kill reverted (ADR-029 amendment 1)
- Owner: walk first. The weapons and victim stagger were removed; the gait stays. Next: owner rigs models in Meshy (humanoids first).

### 2026-11-27 — Session 3o: walk gait and rank weapons (ADR-029)
- Rigid-body gait per piece type in place of the glide-and-bob. Battles: rank weapon drawn, raised and struck; the victim staggers then shatters.
- animation 32 tests; 10/10 E2E.

### 2026-11-27 — Session 3n: symbol under the selected piece (ADR-028 amendment 1)
- The floating badges were moved under the piece: selecting a piece lifts it and shows its symbol disc underneath. The "Piece symbols" setting was removed.
- 10/10 E2E pass.

### 2026-11-26 — Session 3m: colourful, readable pieces (ADR-028)
- The models keep their painted colours with team shifts: Dominion crimson and gold, Covenant blue and silver.
- Clearer height ladder, chess-symbol badges (Settings toggle), idle breathing, and brighter lighting with front fills.
- Unit tests and 11/11 E2E pass.

### 2026-11-19 — Session 3l: one board for both armies (ADR-027)
- Owner asked for the same board for both teams. Both halves now use limestone with the Dominion tile colours; the rim channel and glyphs share one colour.

### 2026-11-19 — Session 3k: lighting per owner feedback
- No awaken glow on the piece being played (ADR-025).
- Even ambient lighting; turn light reduced to a gentle lift; Covenant tiles lightened (ADR-024 amendment 2).
- Hover: a movable piece lifts off its square (pick-up) instead of the hover ring (ADR-026).
- Removed the centre rune seam; symmetric neutral lighting; turn light is now a spotlight over the side to move's half (same colour for both), not a glow on the pieces. ADR-024 amended.

### 2026-11-19 — Session 3j: ancient hall + turn glow (ADR-024)
- Owner: the board should stand in a room with ancient walls, and the side to move should be lit.
- Hall: flagstone floor, ashlar walls with pilasters, flickering wall torches; fog pushed back. Turn glow: rim light in the faction rune colour on the side to move.
- Verified in the browser (60 fps in the Playwright Chrome). All tests green.

### 2026-11-19 — Session 3i: full AI-generated set
- Owner supplied king, rook, knight and camel (bishop) GLBs (~15k tris each). Optimised to budget; every piece type now uses an AI-generated static mesh for both factions.
- Owner: Covenant darker, no ring. Ring and plinth removed; Covenant re-tinted (`#565061` at 0.92). `fitToHeight` caps the footprint at 0.9 m so animal bodies stay on their square (+1 test).
- Next: rigging/animation (Knight first, for the gate). Pieces still move as rigid statues.

### 2026-11-19 — Session 3h: shared models, faction recolour, pawn
- Owner: both queens should use the model, told apart by colour or a ring. ADR-023: per-faction `modelTint` recolour in the shader (Dominion pale limestone) + faction plinth with a gold/violet rune ring under every GLB piece.
- Owner supplied a pawn GLB (15.8k tris, 5 MB) → `pawn.glb` 6.8k tris, 1.1 MB; used by both factions. `covenant-queen.glb` renamed `queen.glb`.
- Verified in the browser: armies read apart at a glance. All tests green.

### 2026-11-19 — Session 3g: first AI model (Covenant queen)
- Owner supplied a queen GLB: 3.13 M tris, 90.6 MB, one JPEG, no rig. Raw file moved to `assets/source/queen/` (git-ignored).
- `scripts/optimize-model.sh` (ADR-022): 11.6k tris, 1.0 MB, 2048². Registered as the **Covenant** Night Queen (dark robes and gold suit the Covenant). Verified in game: right height, faces the right way, 57–59 FPS.
- Dominion queen stays on the placeholder until a pale/limestone version is generated.

### 2026-11-19 — Session 3f: vs AI (Stockfish)
- Owner: pull vs AI forward; no budget for a 3D artist, so all models are AI-generated (OQ-14, OQ-15 resolved).
- Stockfish 19 lite single-threaded in a Web Worker (`game/ai/engine.ts`), 8 levels with Skill Level, search caps and injected mistakes (`game/ai/levels.ts`), and a driver that waits for performances, battles and menus (`game/ai/aiPlayer.ts`).
- Store: `ai` opponent, `engineMove`, two-ply undo, the AI declines draws, no auto-turn, opponent saved and kept on Restart. Setup dialog: Vs AI + level picker.
- chess-core `PlayedMove.promotion`; Electron `app://` serves `.wasm` as `application/wasm`.
- Tests: +9 level tests, +4 store tests, +1 E2E (real engine replies, Undo takes back both moves). Electron smoke test: the engine answered 1.e4 with c5 over `app://`.

### 2026-11-19 — Session 3e: camera occlusion
- Battle camera occlusion: bystanders standing between the camera and the fight fade to 20 % over 0.2 s and return afterwards. Pure cylinder-vs-view test in `packages/animation/src/occlusion.ts`; fade via `setGroupOpacity` (works for placeholders and GLBs).
- Dev handle `__chessRealmsFaded` (ids of faded pieces). +6 animation tests, +1 E2E.
- With this, every Phase 2 item that does not need models is done; the rest waits on the Knight gate.

### 2026-11-19 — Session 3d: awaken polish
- Glowing cracks now spread outward from the chest as a statue awakens (09 §4).
- Check reaction: a king in check stirs half-awake and looks around until the threat is resolved (08 §2).

### 2026-11-19 — Session 3c: GLB loader (ADR-020)
- Manifest GLBs load with normalisation (height, feet, centring), the awaken shader patch, clip playback by motion state with fallbacks and cross-fades, a mixer that runs only while awake, and a placeholder fallback on load or failure.
- Dev fixture `test-statue.glb` (generated) and the `?glb=` override; verified in the browser: pawns from the GLB, rooks pointed at a missing file fell back cleanly.

### 2026-11-19 — Session 3b: Phase 2 movement controller (ADR-018, ADR-019)
- Owner chose to start Phase 2 code before the play-test.
- `planMove` / `sampleMove`: awaken → travel along the real path → turn to the enemy → return to stone. Per-type speeds with a 2.2 s cap and Move-speed scaling, ease-out over the last 0.4 m, facing toward travel, a knight's L with corner turn and jump (1.2 m blocked / 0.6 m clear), gaits (pawn charge, queen glide-run, king never runs). Castling walks king and rook together.
- Promotion: the pawn travels as a pawn; the new piece appears under a rune pillar on arrival.
- Placeholder gait stand-ins: distance-driven bob (rook stomps, bishop floats and glides).
- Input waits for arrival; Space or drag-drop skips. +11 animation tests, +4 store tests, +1 E2E.

### 2026-11-19 — Session 3: Phase 1 polish (03 §4 gaps)
- Denied cue on refused clicks (illegal target or enemy piece): red cross shake on the 3D board, red pulse on the 2D board; the selection is kept. Drag drops onto an illegal square are refused the same way.
- Last move shown as a rune trail along its real path (knights trace their L) over a fainter square tint.
- Placeholder knight reworked: upright neck, head and ears above the rider, mane, tail and saddle cloth. Readable from both sides now.
- 2D board accessible names use faction and piece names ("e2, Dominion pawn").
- Tests: +1 store test, +1 E2E (denied click).

### 2026-11-18 — Session 2: Phase 1 steps 1–8 (+ step 9 code)
- Step 1: renamed to `@chess-realms/*`; moved code into `src/game/*` and `src/ui`; split BoardScene into GameScene, BoardManager, CharacterManager and CameraController.
- Step 2: `packages/factions` (manifests, mapping, tests); settings store with faction mapping.
- Step 3: stone battlefield; procedural textures (ADR-015). Fixed the rim slab hiding tiles by turning it into a raised frame.
- Step 4: placeholder characters with spec heights, sockets and pawn variants; living-stone `uAwaken` shader; HUD tag.
- Step 5: camera presets, transitions, keyboard, menu orbit; `camera/presets.ts` is pure and tested.
- Step 6: UI shell as screens in one page (ADR-014); consolidated settings (battle length, move speed, auto-turn, 2D board, colour-blind, graphics, volumes).
- Step 7: save/continue (localStorage, or the desktop bridge when present); `ChessGame.fromPgn` now keeps custom start FENs and restores positional endings. Clocks pause while a menu is open.
- Step 8: rules tests per §8 (movement, castling edge cases, en passant expiry, all promotions, threefold, fifty-move), store tests, Playwright E2E (ADR-016).
- Step 9: static export; `apps/desktop` Electron shell (app:// protocol, atomic save file, Quit); packaging per ADR-017; smoke test passed; 60.3 fps measured in the packaged app.
- Owner decisions this session: install Electron (yes), commit on master (yes).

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
