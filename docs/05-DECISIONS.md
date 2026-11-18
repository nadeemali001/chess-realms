# 05 — Decision Log (ADRs)

Format: `ADR-NNN — Title` · Date · Status (Proposed / Accepted / Superseded) · Context · Decision · Consequences.
Add new entries at the bottom. Never delete entries; supersede them instead.

---

### ADR-001 — Web app with 3D via React Three Fiber
- **Date:** 2026-11-18 · **Status:** Accepted (owner confirmed 3D, OQ-2)
- **Context:** Living pieces and finishers need skeletal animation, cinematic cameras and VFX. A 2D sprite approach would cap the spectacle.
- **Decision:** Next.js + React Three Fiber for 3D, with a 2D fallback board for low-end devices and accessibility.
- **Consequences:** Higher art cost; we need to watch performance budgets. One codebase for menus and 3D.

### ADR-002 — Original IP only
- **Date:** 2026-11-18 · **Status:** Accepted
- **Context:** The inspiration (living, battling chess pieces; dramatic finishing moves) comes from popular franchises.
- **Decision:** All names, characters, art, sounds and terminology are original. No franchise references in code, assets or marketing. Kills are called **"Finishers"**.
- **Consequences:** We can publish commercially without licensing risk. We need our own lore and naming.

### ADR-003 — Stylized, gore-free violence
- **Date:** 2026-11-18 · **Status:** Accepted (owner confirmed, OQ-3)
- **Decision:** Pieces shatter, dissolve, petrify or get launched; there is no blood. This targets a 13+ audience and keeps the game shareable.

### ADR-004 — Game state is independent of animation
- **Date:** 2026-11-18 · **Status:** Accepted
- **Decision:** `chess-core` is authoritative and synchronous; animations consume an event stream and are always skippable. Online clocks never pause for finishers.

### ADR-005 — Client-side Stockfish (WASM) for AI
- **Date:** 2026-11-18 · **Status:** Accepted
- **Decision:** Run the AI in a Web Worker. There's no server cost and it works offline. Weaker levels use Elo limiting and injected mistakes.

### ADR-006 — Separate realtime server (Socket.IO) from Next.js
- **Date:** 2026-11-18 · **Status:** Proposed
- **Context:** Serverless hosting (Vercel) does not hold long-lived WebSocket connections well.
- **Decision:** `apps/server` runs on Fly.io/Railway with a Redis adapter for horizontal scaling.

### ADR-007 — Two-axis reputation (Glicko-2 skill + Honor)
- **Date:** 2026-11-18 · **Status:** Proposed
- **Decision:** Skill and behaviour are tracked separately. Honor affects matchmaking pool and chat, never rating.

### ADR-008 — AI-generated 3D models for piece art
- **Date:** 2026-11-18 · **Status:** Accepted (owner decision, OQ-4)
- **Context:** Commissioning a 3D artist and animator is expensive and slow. Asset-store packs look generic.
- **Decision:** Generate models with AI 3D tools (Meshy / Tripo). Clean them up in Blender, rig with Mixamo or Cascadeur, and export compressed GLB. Code uses procedural placeholder pieces until real models exist, so art never blocks engineering.
- **Consequences:** We need a strict style guide and prompt library so all 12 pieces of a theme look consistent. We need to verify each tool's commercial-use terms and record them in `assets/LICENSES.md`. Expect manual cleanup time per model (topology, UVs, rig fixes).

### ADR-009 — Completely free at launch
- **Date:** 2026-11-18 · **Status:** Accepted (owner decision, OQ-6)
- **Decision:** No payments, ads or paywalls. Themes and finishers are unlocked through play (XP, achievements).
- **Consequences:** Keep running costs near zero: client-side Stockfish, free hosting tiers where possible, compressed assets on cheap object storage (R2 has no egress fees). Design the unlock system so cosmetic purchases could be added later without touching gameplay. Pay-to-win stays ruled out.
