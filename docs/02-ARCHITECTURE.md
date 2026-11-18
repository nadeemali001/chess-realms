# 02 — Architecture

## Stack
| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js (App Router) + TypeScript** | SSR for landing/learn pages (SEO), API routes, one language everywhere |
| 3D | **React Three Fiber + drei + three.js** | Declarative 3D in React; GLTF + skeletal animation; huge ecosystem |
| Animation | GLTF animation clips + **GSAP** for camera/timelines | Rigged clips for bodies, GSAP for cinematic choreography |
| VFX | three-nebula / custom shaders, postprocessing (bloom, DOF, chromatic) | Finisher punch |
| Rules | **chess.js** | Battle-tested legality, SAN, FEN, PGN |
| AI | **Stockfish 16+ WASM** in a Web Worker | Strong, free, runs client-side (zero server cost) |
| State | Zustand | Simple, works well with R3F render loop |
| Realtime | **Node + Socket.IO** (separate `apps/server`) | Rooms, reconnection, fallbacks; easy to scale with Redis adapter |
| DB | **PostgreSQL + Prisma** | Relational data (users, games, ratings) |
| Cache/queues | **Redis** | Matchmaking queues, presence, pub/sub across server nodes |
| Auth | Auth.js (NextAuth) | Magic link + OAuth, guest sessions |
| Audio | Howler.js | Sprites, spatial-ish audio, mobile unlock handling |
| Testing | Vitest (unit), Playwright (e2e), perft suite for chess-core |
| Hosting | Vercel (web) · Fly.io or Railway (game server + Redis) · Neon/Supabase (Postgres) · Cloudflare R2 (assets/replays) |

## Repository layout (pnpm + Turborepo)
```
apps/
  web/            Next.js app: UI, 3D scene, Learn, profiles
  server/         Socket.IO game server, matchmaking, clocks
packages/
  chess-core/     Pure TS: rules wrapper, game state, PGN, rating math (Glicko-2). No DOM.
  animation/      Pure finisher timelines (poses, camera, particles as functions of time); no three.js. Built.
  themes/         Theme manifests (models, clips, finishers, SFX, palettes)
  ui/             Shared React components
  config/         eslint, tsconfig, tailwind presets
docs/             These documents
```

## Core principle: game state ≠ presentation
```
 input ──► chess-core (authoritative, sync) ──► GameEvent stream ──► AnimationDirector (async, skippable)
                         ▲                                                  │
     server (online) ────┘                                                  ▼
                                                                    R3F scene renders
```
- `chess-core` applies the move instantly and emits events: `Moved`, `Captured{attacker, victim}`, `Check`, `Promoted`, `Castled`, `GameOver`.
- `AnimationDirector` queues timelines. If a new move arrives (or the user skips), it fast-forwards the queue to the final state.
- In online play, the server owns the clock. A finisher never delays sending or receiving a move.

## Theme manifest (data-driven finishers)
```ts
type ThemeManifest = {
  id: 'kingdom' | 'samurai' | ...;
  pieces: Record<PieceType, { model: string; clips: { idle; move; attack; hit; death; victory } }>;
  movement: Record<PieceType, MovementStyle>;           // gallop, glide, stomp...
  finishers: Array<{ attacker: PieceType; victim: PieceType | '*'; timeline: string; durationMs: number }>;
  sfx: Record<string, string>;
  board: { model: string; env: string; palette: Palette };
};
```
Adding a theme should not need engine code changes, only a new manifest and assets.

## Data model (initial)
- `User(id, handle, email, avatar, createdAt, xp, level, honor, selectedThemeId)`
- `Rating(userId, timeControl, rating, rd, volatility, games)`  — Glicko-2
- `Game(id, whiteId, blackId, mode, timeControl, pgn, result, termination, ratedBefore/After, createdAt)`
- `Unlock(userId, kind: theme|finisher|title|badge, refId, unlockedAt)`
- `LessonProgress(userId, lessonId, status, stars)` · `PuzzleAttempt(userId, puzzleId, solved, ms)`
- `Report(reporterId, targetId, gameId, reason, status)`

## Online protocol (Socket.IO events)
`queue:join {tc}` → `match:found {gameId, color, opponent}` → `game:move {uci, clientTs}` → server validates → `game:state {fen, lastMove, clocks}` broadcast. Also: `game:resign`, `game:drawOffer`, `game:reconnect`, `chat:emote`.

## Performance budget
- Initial JS < 300 KB gz (3D lazy-loaded after menu)
- Per-theme assets < 15 MB (Draco/Meshopt-compressed GLB, KTX2 textures)
- 60 fps target on mid laptops; "Low" tier drops shadows/postprocessing
- 2D board mode for low-end devices and accessibility
