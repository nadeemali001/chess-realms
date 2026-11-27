# 02 — Architecture & Technology (CHESS REALMS)

## 1. Current implementation (inspected 2026-11-18, commit `8f4a275`)
| Area | What exists | Fit with the CHESS REALMS brief |
|---|---|---|
| Rules | `packages/chess-core`: chess.js wrapper → `GameEvent[]` per move; resign/draw/timeout; history helpers. 24 tests incl. perft. | ✅ Keep as-is. This is the "chess rules engine". |
| Cinematic timelines | `packages/animation`: pure, time-based finisher timelines (Knight Hoof Strike + generic strike), camera shots, particles. 9 tests. | ✅ Keep. It becomes the core of the Combat Manager. |
| Game state | `apps/web/lib/gameStore.ts` (zustand): game, presentation pieces, selection, clocks, dialogs, review cursor. | ✅ Keep; split UI concerns out (see §3). |
| 3D scene | `apps/web/components/BoardScene.tsx`: board, coordinates, primitive pieces, drag/click, camera fit/turn. | ⚠️ Pieces are primitive **placeholders** that read like chess tokens. They get replaced by the Character Manager. Board is a plain checker, not a stone battlefield. |
| UI | Side panel, dialogs, 2D fallback board. No main menu, no faction select, no settings, no pause. | ⚠️ Partial. |
| Desktop | None (browser only, Next.js dev server). | ❌ To add (§2.3). |
| Audio | None. | ❌ To add. |

**Rule kept from ADR-004:** the chess engine validates and applies a move first, then emits events; animation only consumes events and can always be skipped. This is exactly the brief's "validate first, then instruct the animation system".

## 2. Technology selection

### 2.1 Engine: stay on Three.js / React Three Fiber (recommended; ADR-013, needs review)
| Option | For | Against |
|---|---|---|
| **Three.js + R3F + TypeScript** (current) | Existing working code and 33 tests; one language end-to-end; the chess engine (chess.js) and future online play share code with a TS server; instant browser builds for sharing and testing; GLB + AnimationMixer cover skeletal animation, cross-fades and additive layers; PBR, shadows and post-processing are mature. | We build tooling ourselves: there's no animation-graph editor and no visual timeline (we already have a code timeline). Top-end lighting (GI, volumetrics) needs care and baked lighting. Desktop needs a shell. |
| **Godot 4** (free, MIT) | AnimationTree state machines, a visual timeline editor, good built-in lighting (SDFGI, volumetric fog), native desktop export, small runtime. | Full rewrite in GDScript or C#. No mature chess.js equivalent (port the rules or embed JS). A web export exists but is weaker. Throws away the current code. |
| **Unity** (HDRP/URP) | Best-in-class tooling: Mecanim, Timeline, Cinemachine, Asset Store. Highest ceiling for a premium look. | Full rewrite in C#. Licence and runtime-fee history. Heavier builds. The asset-store path conflicts with original-IP needs. Steeper solo workflow. |

**Recommendation:** stay on Three.js/R3F. Our bottleneck is **assets and animation quality**, not the renderer. A dark stone-statue art style (ADR-011) suits real-time WebGL well: rough PBR stone, emissive runes, fog and bloom are cheap and good-looking. Re-evaluate at the **end of Phase 2** with real characters on screen. If the look misses the bar, Godot 4 is the fallback (free, desktop-native), and chess-core would be ported or run through a JS bridge.

### 2.2 Stack
| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| Rendering | three r187 via @react-three/fiber 9, @react-three/drei; post-processing (bloom, vignette, DoF on cinematics) via `postprocessing` |
| Rules | chess.js (via `@chess-realms/chess-core`) |
| Characters | GLB (Draco/Meshopt geometry, KTX2 textures) loaded with GLTFLoader; `AnimationMixer` with cross-fade per character |
| Stone/awakening look | One shared stone material extended with an `awaken` uniform (crack emissive mask, rune glow, eye glow). See `09-ANIMATION-SPEC.md` §4. |
| State | zustand (game, settings, session) |
| Audio | Web Audio API through a small `AudioManager` (buses: music, sfx, ambience, ui); no dependency unless needed |
| Desktop shell | **Electron** (recommended; ADR-012). It bundles Chromium, so WebGL2/WebGPU behave the same on every OS. Tauri is lighter but uses the system WebView: Safari WebKit on macOS and WebKitGTK on Linux both have weaker WebGL performance and features. |
| App framework | Next.js (static export, `output: 'export'`) inside Electron. Migrating to Vite is optional and low-risk later. |
| Tests | Vitest (rules, timelines, state), Playwright (scripted games through the UI, incl. desktop build smoke test) |
| Assets | Blender as hub; Git LFS for `.blend`/`.glb`/textures |

### 2.3 Desktop packaging
Electron main process loads the static export from disk, with no server needed for local play. Settings and saves go to the OS app-data folder through a small preload API (`window.realms.save/load`). Build with electron-builder for Windows (NSIS), macOS (dmg, notarised later) and Linux (AppImage). Steam is optional after 1.0.

## 3. Game systems
```
             ┌───────────────┐   validated move    ┌──────────────────┐
  input ───► │  UI Manager   │ ──────────────────► │ Game State Mgr   │──► Chess Rules Engine (chess-core)
             └───────────────┘                     └────────┬─────────┘        (authoritative, sync)
                                                            │ GameEvent[]
                                                            ▼
                     ┌───────────────────── Presentation Director ─────────────────────┐
                     │  Board Manager · Character Manager · Animation Controller        │
                     │  Combat Manager · Camera Controller · Audio Manager              │
                     └──────────────────────────────────────────────────────────────────┘
```
| System | Responsibility | Lives in (target) | Today |
|---|---|---|---|
| **Chess Rules Engine** | Legality, special moves, endings, history, PGN/FEN. No rendering, no timing. | `packages/chess-core` | ✅ |
| **Game State Manager** | Owns the `ChessGame`, turn, clocks, review cursor, pending promotion/draw, save/continue, game mode. Exposes commands (`attempt`, `undo`, `restart`…) and an event stream. Serialisable, so it's multiplayer-ready. | `apps/web/src/game/state` | ✅ `gameStore.ts` (to split) |
| **Board Manager** | Square ↔ world mapping, board mesh and territories, highlights (selected, legal, last move, check), rune effects on squares. | `src/game/board` | partial in `BoardScene.tsx` |
| **Character Manager** | Spawns a character per piece from the faction manifest (GLB or placeholder), tracks piece id → character, handles promotion swaps and captured removal. | `src/game/characters` | ❌ (primitive meshes) |
| **Animation Controller** | Per-character state machine (12 states, `09-ANIMATION-SPEC.md`), path following (walk/run/gallop/jump arcs), facing, cross-fades, stone↔awake material blend. Returns a promise per command. | `src/game/animation` + `packages/animation` | partial (finisher poses) |
| **Combat Manager** | Turns a `captured` event into a battle sequence (approach → clash → death → victory → return), choosing per attacker×defender. Uses pure timelines, so it's skippable and its timing is configurable. | `src/game/combat` + `packages/animation` | ✅ prototype (Hoof Strike) |
| **Camera Controller** | Player orbit/zoom with limits, presets (White / Black / top / cinematic), smooth transitions, cinematic shots for combat, auto-turn. | `src/game/camera` | partial (`CameraRig`, `CameraTurn`, `FitCamera`) |
| **Audio Manager** | Buses, one-shots positioned per square, music states (calm / tension / battle / victory), ducking during cinematics. | `src/game/audio` | partial (ADR-033: synthesised SFX, ambience, stingers; no music states yet) |
| **UI Manager** | Main menu, faction select, settings, pause, HUD (players, turn, captured, history, notifications), dialogs. | `src/ui` | partial |
| **Net (later)** | Same commands and events over Socket.IO; the server runs chess-core authoritatively. | `apps/server` | stub |

**Contract between state and presentation:** `GameEvent[]` from chess-core plus `{ id, type, color, square }` piece identities. The presentation layer may lag the logical state (animations) but never feeds back into it. Skip = fast-forward every queued timeline to its end state.

## 4. Repository structure (target; moves happen in Phase 1, see `12-PHASE1-PLAN.md`)
```
apps/
  web/                    Renderer app (Next.js static export)
    src/app/              routes: / (main menu), /play
    src/game/
      state/              gameStore, settingsStore, save/continue
      board/              BoardManager, territories, highlights, runes
      characters/         CharacterManager, placeholder characters, GLB loader
      animation/          AnimationController (state machine, path following, stone material)
      combat/             CombatManager (battle selection, sequencing)
      camera/             CameraController (orbit, presets, cinematic)
      audio/              AudioManager
    src/ui/               menus, HUD, dialogs, 2D board
  desktop/                Electron shell (Phase 5; smoke test in Phase 1)
  server/                 multiplayer (post-release)
packages/
  chess-core/             rules engine (pure TS)
  animation/              pure timelines: poses, paths, camera shots, particles
  factions/               faction manifests: models, clips, palettes, SFX, battle table (data only)
assets/
  source/                 .blend sources (Git LFS)
  export/                 .glb, textures (Git LFS) → copied to apps/web/public/assets
  LICENSES.md             every third-party / AI-generated asset with source and terms
docs/
```
Renames: npm scope `@living-chess/*` → `@chess-realms/*` (Phase 1, mechanical).

## 5. Performance budget (desktop, 1080p, mid-range GPU)
- 60 fps during idle and ordinary moves; ≥ 50 fps during combat cinematics
- 32 characters at 8–15k tris each (≈ 0.5M tris total) + board/environment ≤ 300k tris
- Only **awake** characters run their AnimationMixer; dormant statues are frozen poses, so their skinning cost is zero after the first update
- Textures: one 2K PBR set per character type per faction (KTX2), shared stone detail textures
- Draw calls < 300: merge static environment, instance board details
- Graphics presets: Low (no shadows/post), Medium, High (soft shadows, bloom, fog volumes, DoF in cinematics)
