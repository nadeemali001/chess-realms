# Living Chess — AI Context Entry Point

> **Read this first in every session.** It points to everything needed to resume work without prior chat history.

## What this is
A web chess game where the pieces are *alive*: each piece moves in character (the knight gallops, the rook rumbles, the queen glides) and every capture plays a short, themed, cinematic **Finisher** — dramatic and over-the-top, but stylized rather than gory. It has three play modes (vs AI, local 2-player, online matchmaking), player reputation, and a **Learn** academy that teaches chess from zero up to strategy.

The theme and characters are **original IP**. Do not use Harry Potter, Mortal Kombat or any other franchise's names, characters, art, sounds or catchphrases (see `docs/05-DECISIONS.md`, ADR-002).

## Document map (read in this order when context is lost)
| File | Purpose | Update when… |
|---|---|---|
| `docs/06-PROGRESS.md` | **Current state**, what was done last, what is next | End of every working session |
| `docs/01-ROADMAP.md` | Phases, milestones, exit criteria | A phase starts/ends or scope changes |
| `docs/00-VISION.md` | Product vision, pillars, audience | Rarely |
| `docs/03-GAME-DESIGN.md` | Piece personalities, finishers, themes, modes, reputation, Learn | Any gameplay change |
| `docs/02-ARCHITECTURE.md` | Tech stack, system design, data model | Any tech choice changes |
| `docs/04-ART-AUDIO.md` | Art direction, asset pipeline, animation specs | Asset decisions |
| `docs/05-DECISIONS.md` | Architecture/decision log (ADRs) | Every non-trivial decision |
| `docs/07-OPEN-QUESTIONS.md` | Unresolved questions for the owner | Questions asked/answered |

## Working rules for AI assistants
1. Start by reading `docs/06-PROGRESS.md`, then the phase section of `docs/01-ROADMAP.md`.
2. Work only within the current phase unless the owner says otherwise.
3. Record every non-trivial decision as a new ADR in `docs/05-DECISIONS.md`.
4. Before ending a session, append an entry to the log in `docs/06-PROGRESS.md` and update "Current state" and "Next steps".
5. Chess rules come from a proven library (chess.js); never hand-roll move legality.
6. Gameplay logic must never depend on animations. Animations are presentation only and must be skippable.

## Stack (summary — details in docs/02-ARCHITECTURE.md)
Next.js + TypeScript · React Three Fiber (Three.js) · chess.js · Stockfish (WASM) · Node game server with Socket.IO · PostgreSQL + Prisma · Redis · pnpm monorepo (Turborepo).

## Commands (run from repo root)
```bash
pnpm install                                 # install all workspaces
pnpm --filter @living-chess/web dev          # web app on :3000
pnpm --filter @living-chess/server dev       # socket server on :4000 (GET /health)
pnpm test                                    # vitest (chess-core, animation)
pnpm typecheck                               # tsc across all packages
```
Toolchain: Node 26 (Homebrew), pnpm 12, Next 16, React 19, three r187, TypeScript 7.
pnpm 12 blocks dependency build scripts unless they're listed under `allowBuilds` in `pnpm-workspace.yaml` (esbuild is allowed). If an install gets interrupted, delete `pnpm-lock.yaml` and all `node_modules` and reinstall.

## Where things live
- Rules + event stream: `packages/chess-core/src/index.ts`
- Finisher timelines (pure): `packages/animation/src/index.ts` (`planFinisher`, `attackerPose`, `victimPose`, `cameraShot`, `shardAt`)
- Game state (zustand): `apps/web/lib/gameStore.ts` (dev: `window.__livingChess`); presentation pieces: `lib/pieces.ts`; finisher state: `lib/finisherStore.ts`
- UI: `components/GameApp.tsx` (layout), `BoardScene.tsx` (3D), `Board2D.tsx`, `GamePanel.tsx`, `GameDialogs.tsx`, `FinisherFX.tsx`, `FinisherOverlay.tsx`
