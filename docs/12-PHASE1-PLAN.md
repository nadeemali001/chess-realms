# 12 — Phase 1 Implementation Plan: Playable Chess Prototype

**Goal:** a full hot-seat game between two visually distinct factions on a stone battlefield. It's started from a main menu and runs in the packaged desktop build, with honest placeholder characters and all chess rules tested.
**Not in Phase 1:** real character models, skeletal animation, combat clips, audio, AI opponent.
**Estimate:** 8–10 working days (solo + AI assistance).

## Starting point
Commit `8f4a275`. Rules engine, game store, board interaction, clocks, history and 2D board already work (`02-ARCHITECTURE.md` §1). The plan builds on them; nothing gets rewritten without a reason.

## Steps (in order; each ends with green tests and a browser check)
| # | Step | Details | Done when |
|---|---|---|---|
| 1 | **Rename and restructure** | Scope `@living-chess/*` → `@chess-realms/*`. Move web code into `src/game/{state,board,characters,animation,combat,camera}` and `src/ui`. Split `BoardScene.tsx` into BoardManager, CharacterManager, CameraController components. Behaviour unchanged. | Typecheck, 33 tests, and existing browser flows unchanged |
| 2 | **Faction data** | `packages/factions`: `dominion.ts`, `covenant.ts` manifests (palette, rune colour, stone values, territory textures, piece → model entry (placeholder for now), battle-table stub). Faction ↔ chess colour mapping in settings. | Unit test: every piece type has an entry for both factions |
| 3 | **Stone battlefield** | Bevelled tile meshes (instanced) with CC0 stone PBR; limestone ranks 1–4, basalt ranks 5–8; rune seam; dais and rim with engraved, faintly glowing coordinates; decal highlights (selected, legal, capture, last move, check); colour-blind-safe variant. | Screenshot review; light/dark squares distinguishable in both territories |
| 4 | **Placeholder characters** | CharacterManager builds per-type placeholder characters to spec proportions: capsule bodies, helmet/crown, weapon and shield proxies, horse proxy, tower-torso rook, 3 pawn variants. Shared stone material with an `uAwaken` uniform (select = runes flicker). Faces +Z, feet at origin, sockets defined. "Placeholder art" tag in HUD. | Silhouette test: each type identifiable at default zoom; tag visible |
| 5 | **Camera controller** | Presets White / Black / Top / Free with smooth 0.8 s transitions; zoom and orbit limits; fit-to-viewport; auto-turn option; finisher camera kept. Keyboard: 1–4 presets, R reset. | Manual check of every preset; no clipping into the board |
| 6 | **UI shell** | Routes: `/` main menu (Play Game, Continue, Select Faction, Settings, Credits, Quit-on-desktop) over a slow-orbit view of the dormant board; setup (mode = hot-seat, faction, time control); in-game HUD per `03-GAME-DESIGN.md` §7; pause menu (Resume, Restart, Undo, Offer draw, Resign, Settings, Main menu); turn banner; check/checkmate notifications. Basic settings: battle length, move speed, auto-turn, 2D board, volumes (stored, unused until audio). | Every menu path reachable by keyboard and mouse |
| 7 | **Save / Continue** | Autosave after each move: PGN, time control, clocks, faction mapping, settings. Desktop: app-data file via preload API; browser: localStorage. Continue restores the position and history. | Kill-and-restart restores the exact FEN, clocks within 1 s, and history |
| 8 | **Tests** | chess-core: per-piece movement tests (each type from centre/edge/corner, blocked paths), castling through/out of check prohibited, en passant only immediately, promotion to all four. Store tests (vitest + jsdom): attempt/undo/restart/save round-trip. Playwright: scripted full game via the UI (Scholar's mate), one stalemate, one timeout. | CI green |
| 9 | **Desktop shell (smoke)** | `apps/desktop` Electron: loads the static export, preload save API, dev and package scripts; build a macOS dmg locally. | Packaged app launches, renders 3D, plays a move, saves |
| 10 | **Docs and review** | Update progress log, inventory statuses, ADRs; owner play-test. | Owner sign-off → Phase 2 |

## Housekeeping (parallel, needs owner OK)
GitHub remote; CI (install, typecheck, unit tests, Playwright headless); Git LFS for `assets/`.

## Definition of done for Phase 1
- All rules in `03-GAME-DESIGN.md` §8 covered by automated tests and passing
- A full game from the main menu in the packaged desktop build, both factions visible and distinct
- No primitive "chess token" meshes remain; every placeholder is labelled
- 60 fps on the reference machine with placeholders (measured with the window visible and recorded in the progress log)
