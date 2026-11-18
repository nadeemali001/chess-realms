# 01 — Roadmap (Phases)

Each phase ends with something playable. Phases are sequential and each one de-risks the next.
Status legend: ⬜ not started · 🟨 in progress · ✅ done

---

## Phase 0 — Foundations & Visual Prototype ✅  (~1–2 weeks)
**Goal:** Lock the decisions and prove the "living piece" feel is achievable in a browser.
- [x] Answer open questions: name = Living Chess, 3D, gore-free 13+, AI-generated models, Kingdom first, free
- [x] Monorepo scaffold: `apps/web`, `apps/server`, `packages/chess-core` (`packages/ui`, `animation`, `themes` added when needed)
- [ ] CI: lint, typecheck, unit tests
- [x] **Spike (placeholder art):** knight gallops the L-path and plays the Hoof Strike finisher (cinematic camera, slow-mo, shards, skip, Full/Short/Off). Remaining: measure fps with the browser visible, then repeat with the rigged AI model
- [ ] Art direction board for the first theme

**Exit criteria:** The spike runs at ≥ 50 fps in Chrome and Safari, and the owner signs off on the look.
**Closed 2026-11-18:** owner approved the look. Carried into Phase 1: fps measurement, CI, first commit. Carried until the model exists: rigged AI knight.

## Phase 1 — Core Chess + Local 2-Player 🟨  (~2–3 weeks)
**Goal:** A correct, polished chess game in 3D (with a 2D fallback board).
- [x] `chess-core` wrapping chess.js: legal moves, check/mate/stalemate, castling, en passant, promotion, 50-move rule, threefold repetition, insufficient material, plus resignation, agreed draw and timeout (with the timeout-vs-insufficient-material draw)
- [x] 3D board + camera (orbit, fits narrow screens, optional auto-turn to the side to move, flip), 2D fallback/accessibility board (auto-selected without WebGL)
- [x] Click and drag input (drag is 3D only; 2D is click), legal-move dots, last-move tint, red glow on a king in check, promotion picker
- [x] Move list (SAN) with click-to-review and ⏮ ◀ ▶ ⏭, captured pieces with material lead, undo (local), Copy PGN / Copy FEN
- [x] Clocks (local) with time-control picker; increments; pause during finishers; flag → game over
- [x] Resign, draw offer (accept/decline on the same screen), game-over dialog (Rematch / New game / Copy PGN)
- [ ] Housekeeping carried from Phase 0: first commit, GitHub remote + CI, fps measured with a visible browser
- [ ] Owner play-test of a full game in a visible browser

**Exit criteria:** 100% pass on a perft and rules test suite, and a full local game is playable end to end.

## Phase 2 — Living Pieces & Finishers (Theme #1) ⬜  (~4–6 weeks; the biggest art phase)
**Goal:** The signature feature, built for one complete theme.
- [ ] Animation state machine per piece: idle → move → attack → victory / hit → death
- [ ] Signature movement for all 6 piece types (see `03-GAME-DESIGN.md`)
- [ ] Finisher system: attacker × victim matrix with a fallback per attacker (6 attackers × generic + special pairs)
- [ ] Cinematic camera for finishers, slow-mo, screen shake, particles, SFX
- [ ] Reactions: threatened tremble, king-in-check panic, promotion transformation
- [ ] Settings: finisher mode = Full / Short / Off; skip by click or key
- [ ] Animation queue that never blocks game state

**Exit criteria:** All 36 attacker × victim combos play an animation; skip works; frame budget holds.

## Phase 3 — Single Player vs AI ⬜  (~2 weeks)
- [ ] Stockfish WASM in a Web Worker
- [ ] 8 difficulty levels (Elo-limited + depth/time + deliberate mistakes at low levels)
- [ ] AI personas with flavor text and play style (aggressive, defensive, trickster)
- [ ] Hints and post-game "best move" review (feeds Learn later)

**Exit criteria:** Level 1 is beatable by a beginner; level 8 beats a 2000-rated player.

## Phase 4 — Accounts, Profiles & Reputation ⬜  (~2–3 weeks)
- [ ] Auth (email magic link + Google), guest play with upgrade path
- [ ] Profile: avatar, chosen theme, stats, game history, replays
- [ ] Rating: Glicko-2 per time control (bullet / blitz / rapid)
- [ ] Honor score, XP/levels, titles, badges (see `03-GAME-DESIGN.md`)
- [ ] Unlockables: themes and finishers earned through play

## Phase 5 — Online Multiplayer ⬜  (~4 weeks)
- [ ] Authoritative game server (Socket.IO); server validates every move
- [ ] Matchmaking queue by rating band and time control, widening over time
- [ ] Play-a-friend via invite link, rematch
- [ ] Server clocks with latency compensation; disconnect/reconnect grace period
- [ ] Finishers play client-side and **do not consume clock time**
- [ ] Chat (preset emotes + optional text with filter), report/block
- [ ] Basic anti-cheat: engine-correlation flagging, abandonment penalties
- [ ] Spectate live games

**Exit criteria:** 500 concurrent simulated games with p95 move latency < 150 ms.

## Phase 6 — Learn Academy ⬜  (~4 weeks, content-heavy)
- [ ] Interactive lessons: board, pieces, rules, checkmate patterns
- [ ] Puzzles (tactics: fork, pin, skewer, discovered attack…) with rating
- [ ] Openings explorer with explanations (principles first, lines second)
- [ ] Strategy: pawn structure, piece activity, endgames
- [ ] "Algorithms" corner: how chess engines think (minimax, alpha-beta, evaluation), visualised live
- [ ] AI Coach: post-game review in plain language (engine eval + LLM explanation)
- [ ] Progress tracking and badges tied to the reputation system

## Phase 7 — More Themes, Polish & Audio ⬜  (ongoing)
- [ ] Themes #2–#4, each with a full finisher set
- [ ] Music per theme, adaptive intensity (tension rises in check / time pressure)
- [ ] Board environments (arena, castle, dojo…)
- [ ] Performance tiers (low / med / high), mobile-browser tuning, PWA install

## Phase 8 — Launch & Community ⬜
- [ ] Leaderboards (global, weekly, friends)
- [ ] Tournaments (arena / Swiss)
- [ ] Shareable finisher clips (auto-record a GIF/MP4 of the winning blow)
- [ ] Analytics, error tracking, moderation tools, legal (ToS, privacy, COPPA)
