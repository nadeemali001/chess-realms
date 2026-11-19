# 01 — Roadmap (CHESS REALMS)

Status: ⬜ not started · 🟨 in progress · 🔍 awaiting owner review · ✅ done.
Phases follow the CHESS REALMS brief (2026-11-18). Work done earlier under "Living Chess" (commit `8f4a275`) is mapped into these phases below; it isn't counted as complete unless it meets the new bar.

---

## Phase 0 — Architecture & Planning ✅
- [x] Inspect repository, docs and implementation (`02-ARCHITECTURE.md` §1)
- [x] System architecture and game systems (`02-ARCHITECTURE.md` §3)
- [x] Technology selection and engine trade-offs (`02-ARCHITECTURE.md` §2; ADR-012, ADR-013 proposed)
- [x] Game design document (`03-GAME-DESIGN.md`)
- [x] Character design spec (`08-CHARACTER-SPEC.md`)
- [x] Animation spec (`09-ANIMATION-SPEC.md`)
- [x] Asset inventory and replacement pipeline (`10-ASSET-INVENTORY.md`)
- [x] Repository structure (`02-ARCHITECTURE.md` §4)
- [x] Risk assessment (`11-RISKS.md`)
- [x] Phase 1 implementation plan (`12-PHASE1-PLAN.md`)
- [x] **Owner review:** approved as written on 2026-11-18 (OQ-11..14 resolved; OQ-15/16 deferred to Phases 2/5)

**Exit:** owner approves the architecture, engine choice and Phase 1 plan.

## Phase 1 — Playable Chess Prototype 🟨 (steps 1–9 done; owner play-test remains)
Already working (from the earlier work, verified in the browser): full rules via chess.js (check, mate, stalemate, castling, en passant, promotion picker, all draw conditions), click and drag selection, legal-move highlighting, last-move and check markers, move history with review, undo, restart, clocks, resign/draw, 2D fallback board, orbit camera with fit and auto-turn. 33 unit tests.

Remaining (detailed in `12-PHASE1-PLAN.md`):
- [x] Restructure into the game systems and rename to `@chess-realms/*`
- [x] Two factions: Dominion / Covenant materials, rune colours, territories
- [x] Stone battlefield board (tiles, two territories, rune rim, engraved coordinates)
- [x] Placeholder **characters** (not tokens), labelled as placeholders, with correct proportions, facing and sockets
- [x] Camera controller: presets, smooth zoom and transitions, limits
- [x] UI: main menu, faction select, setup, pause menu, basic settings, check/checkmate notifications, HUD layout
- [x] Save / Continue (autosave)
- [x] Per-piece movement tests and a scripted full-game UI test (Playwright)
- [x] Electron shell smoke test (packaged build launches and renders)

**Exit:** a full hot-seat game with both factions, played from the main menu in the packaged desktop build, all rules tests green.

## Phase 2 — Living Characters ⬜
- [ ] Quality gate first: **Knight** (rider + horse) generated, cleaned, rigged, animated: dormant, awaken, idle, gallop, jump, return to stone
- [ ] Owner review of the Knight gate (risks R1/R2), then the other 5 types × 2 factions
- [ ] Animation Controller state machine with AnimationMixer, path following, facing, cross-fades. Path following, facing and states done (ADR-019); mixer and cross-fades wait for rigged models
- [ ] Stone/awake material system (awaken, cracks, eyes, runes). Awaken, crack spread, eyes, runes done on placeholders and GLBs; mask textures wait for models; crumble is Phase 3
- [ ] Walk/run gaits per type; castling and promotion sequences. Gait selection and timing, castling and promotion done against placeholders; clips wait for models
- [ ] **Engine re-evaluation** checkpoint (ADR-013)

## Phase 3 — Combat ⬜
- [ ] Combat Manager: battle table per attacker × defender (generic + signature)
- [ ] Attack, defend, death (crumble), victory clips for every type
- [ ] Stone-fragment and rune VFX; checkmate cinematic
- [ ] Full / Short / Off; skip; timing config

## Phase 4 — Cinematic Experience ⬜
- [ ] Environment, lighting pass, post-processing presets. Ancient hall (floor, walls, pilasters, torches) done early at the owner's request (ADR-024)
- [ ] Audio Manager, music states, SFX, ambience
- [ ] Camera sequences (main-menu flyover, battles, checkmate)
- [ ] UI polish (carved-stone theme, fonts, crests), accessibility (colour-blind mode, 2D board)

## Phase 5 — Final Game ⬜
- [x] Vs AI (Stockfish WASM, 8 levels): pulled forward and built in Phase 2 (ADR-021); tune levels after play-testing
- [ ] Performance optimisation and graphics presets
- [ ] Full settings; credits generated from `assets/LICENSES.md`
- [ ] Test pass (rules, UI, packaged builds on Windows/macOS/Linux)
- [ ] Packaging: installers, signing/notarisation, release

## Post-1.0 (from the original vision; owner to confirm, OQ-11)
- Phase 6 — Online play (matchmaking, server-authoritative chess-core, ratings, Honor)
- Phase 7 — Learn academy (lessons narrated by the characters, puzzles, openings, how engines think)
- Phase 8 — More realms and factions, shareable battle clips
