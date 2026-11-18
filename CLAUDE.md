# CHESS REALMS — AI Context Entry Point

> **Read this first in every session.** It points to everything needed to resume work without prior chat history.

## What this is
**CHESS REALMS** (formerly "Living Chess", ADR-010): a desktop-first, cinematic 3D chess game. Every piece is a living stone statue that **awakens** when commanded, physically travels its real chess path (knights gallop and leap), fights a short battle on captures (loser crumbles into stone fragments), and **returns to stone**. Two original factions: Sunforged Dominion (White) and Umbral Covenant (Black). Audience Everyone, free. Release 1.0 = local hot-seat + vs AI; online and Learn come after 1.0.

All names, characters and art are **original IP** (ADR-002); no franchise references.

**Current status:** Phase 1 steps 1–9 done; waiting on the owner play-test (step 10) before Phase 2. See `docs/06-PROGRESS.md`.

## Document map (read in this order when context is lost)
| File | Purpose |
|---|---|
| `docs/06-PROGRESS.md` | **Current state**, last session, next steps (read first) |
| `docs/01-ROADMAP.md` | Phases 0–5 (+ post-1.0) with status |
| `docs/12-PHASE1-PLAN.md` | Step-by-step plan for the current build phase |
| `docs/00-VISION.md` | Vision, core loop, pillars, product facts |
| `docs/02-ARCHITECTURE.md` | Current code audit, tech selection, game systems, repo structure, perf budget |
| `docs/03-GAME-DESIGN.md` | Factions, piece identities, turn flow, combat, modes, UI, rules coverage |
| `docs/08-CHARACTER-SPEC.md` | Per-piece character specs, technical asset spec, placeholder rules, AI prompts |
| `docs/09-ANIMATION-SPEC.md` | 12-state machine, clips, stone material, paths, combat beats |
| `docs/04-ART-AUDIO.md` | Visual direction, board, environment, VFX, audio |
| `docs/10-ASSET-INVENTORY.md` | Every asset with status + placeholder→final pipeline |
| `docs/11-RISKS.md` | Risk register |
| `docs/05-DECISIONS.md` | ADR log |
| `docs/07-OPEN-QUESTIONS.md` | Questions for the owner |

## Working rules for AI assistants
1. Start by reading `docs/06-PROGRESS.md`, then the phase section of `docs/01-ROADMAP.md`.
2. Work only within the current phase unless the owner says otherwise.
3. Record every non-trivial decision as a new ADR in `docs/05-DECISIONS.md`.
4. Before ending a session, append an entry to the log in `docs/06-PROGRESS.md` and update "Current state" and "Next steps".
5. Chess rules come from a proven library (chess.js); never hand-roll move legality.
6. Gameplay logic must never depend on animations. Animations are presentation only and must be skippable.
7. Never call a placeholder a finished asset; track asset status in `docs/10-ASSET-INVENTORY.md`.

## Stack (summary — details in docs/02-ARCHITECTURE.md)
Next.js + TypeScript · React Three Fiber (Three.js) · chess.js · Stockfish (WASM) · Node game server with Socket.IO · PostgreSQL + Prisma · Redis · pnpm monorepo (Turborepo).

## Commands (run from repo root)
```bash
pnpm install                                 # install all workspaces
pnpm --filter @chess-realms/web dev          # web app on :3000
pnpm --filter @chess-realms/server dev       # socket server on :4000 (GET /health)
pnpm test                                    # vitest (chess-core, animation)
pnpm typecheck                               # tsc across all packages
pnpm --filter @chess-realms/web e2e          # Playwright E2E (installed Chrome)
pnpm --filter @chess-realms/desktop package  # web export + macOS .app/.dmg in apps/desktop/release
```
Electron from a VS Code shell: unset `ELECTRON_RUN_AS_NODE` first (see `docs/06-PROGRESS.md` Known issues).
Toolchain: Node 26 (Homebrew), pnpm 12, Next 16, React 19, three r187, TypeScript 7.
pnpm 12 blocks dependency build scripts unless they're listed under `allowBuilds` in `pnpm-workspace.yaml` (esbuild is allowed). If an install gets interrupted, delete `pnpm-lock.yaml` and all `node_modules` and reinstall.

## Where things live
- Rules + event stream: `packages/chess-core/src/index.ts` (rules tests: `rules.test.ts`)
- Factions (data only): `packages/factions/src/{dominion,covenant,index}.ts`
- Finisher timelines (pure): `packages/animation/src/index.ts`
- Web app (`apps/web/src`): `game/state/{gameStore,settingsStore,save,pieces}.ts` (dev handles: `window.__chessRealms`, `__chessRealmsSettings`, `__chessRealmsUi`, `__chessRealmsCamera`) · `game/GameScene.tsx` · `game/board/` (BoardManager, stone textures) · `game/characters/` (CharacterManager, placeholders, stone material) · `game/camera/` (presets, controller) · `game/combat/` (finisher store/FX) · `ui/` (GameApp shell, menus, HUD, dialogs, 2D board)
- Desktop shell: `apps/desktop/src/{main,preload}.cjs` (Electron; loads `apps/web/out` via `app://`), packaging `apps/desktop/scripts-package.cjs` (ADR-017)
- Tests: `pnpm test` (vitest) · `pnpm --filter @chess-realms/web e2e` (Playwright, uses installed Chrome)
