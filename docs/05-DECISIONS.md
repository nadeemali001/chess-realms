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

---
## CHESS REALMS brief (2026-11-18)

### ADR-010 — Rename to CHESS REALMS; desktop-first; release scope
- **Date:** 2026-11-18 · **Status:** Accepted (owner brief)
- **Context:** The owner's CHESS REALMS brief redefines the product: desktop-first, cinematic, two fantasy factions of living stone statues, audience Everyone, free.
- **Decision:** Product name **CHESS REALMS** (supersedes OQ-1 "Living Chess"). Release 1.0 = local hot-seat + vs AI on desktop. Online play, reputation and the Learn academy move to post-1.0 phases (pending OQ-11).
- **Consequences:** Package scope rename to `@chess-realms/*` in Phase 1. Roadmap renumbered to the brief's phases 0–5.

### ADR-003 (amended) — Audience Everyone
- **Date:** 2026-11-18 · **Status:** Accepted
- **Decision:** Target rating "Everyone" (mild fantasy combat). Defeated pieces crumble into stone fragments; no blood, no dismemberment, no "kicked off the board" humiliation beats. The Hoof Strike prototype's launch-and-tumble death gets replaced by a crumble in Phase 3.

### ADR-011 — Art direction: realistic dark-fantasy living stone statues
- **Date:** 2026-11-18 · **Status:** Accepted (supersedes the stylized painterly direction in the original 04-ART-AUDIO)
- **Decision:** All characters are weathered stone statues that awaken (glowing cracks, runes, eyes). One shared stone material with faction rune colours.
- **Consequences:** Unifies AI-generated models (helps R1). Needs a custom shader (`09-ANIMATION-SPEC.md` §4).

### ADR-012 — Desktop shell: Electron (proposed)
- **Date:** 2026-11-18 · **Status:** Accepted (owner approved Phase 0 as written, 2026-11-18)
- **Context:** Desktop-first target with a WebGL renderer.
- **Decision:** Electron, for bundled Chromium and consistent WebGL2/WebGPU across Windows, macOS and Linux. Tauri was rejected because system WebViews (WebKit on macOS/Linux) have weaker WebGL.
- **Consequences:** ~100+ MB installers; code signing/notarisation in Phase 5.

### ADR-013 — Engine: stay on Three.js / R3F, re-evaluate after Phase 2 (proposed)
- **Date:** 2026-11-18 · **Status:** Accepted (owner approved Phase 0 as written, 2026-11-18)
- **Context:** The brief asks whether Godot or Unity would give a significantly better result.
- **Decision:** Keep Three.js/R3F + TypeScript (existing tested code, shared TS with a future server, browser builds). Checkpoint at the end of Phase 2 with real characters; Godot 4 is the fallback. Trade-offs in `02-ARCHITECTURE.md` §2.1.

### ADR-014 — Menus are screens in one page, not Next.js routes
- **Date:** 2026-11-18 · **Status:** Accepted (Phase 1 step 6; deviates from the `/` + `/play` routes sketched in `12-PHASE1-PLAN.md`)
- **Context:** The main menu shows the dormant battlefield slowly circling; the game shows the same scene. The desktop build loads a static export.
- **Decision:** One page (`/`). `ui/uiStore` switches between the Menu and Play screens and overlays (setup, pause, settings, faction, credits). The WebGL canvas stays mounted throughout.
- **Consequences:** No canvas teardown or shader recompiles when entering or leaving a game; no client-side routing to break under `app://` in Electron. Deep links to a game screen aren't possible (not needed for 1.0).

### ADR-015 — Procedural placeholder stone textures until CC0 PBR sets are added
- **Date:** 2026-11-18 · **Status:** Accepted (Phase 1 step 3)
- **Context:** The plan calls for CC0 stone PBR (ambientCG / Poly Haven). Adding them means downloading third-party files and setting up Git LFS (housekeeping still awaiting the owner's OK).
- **Decision:** `game/board/stoneTexture.ts` generates tileable limestone/basalt albedo, bump and roughness maps on a canvas at startup. Tiles vary their UV offset per instance to hide repetition. The API matches what a texture loader would return, so CC0 sets can replace it without touching the board code.
- **Consequences:** No asset downloads or licences yet. Lower fidelity than scanned PBR; tracked as 🧱 in `10-ASSET-INVENTORY.md`.

### ADR-016 — Test stack: vitest in node for stores, Playwright on the installed Chrome
- **Date:** 2026-11-18 · **Status:** Accepted (Phase 1 step 8)
- **Decision:** Store tests run in vitest's node environment (storage access is guarded, so jsdom isn't needed). Playwright E2E drives the accessible 2D board through the real UI, using the locally installed Google Chrome (`channel: 'chrome'`) so no browser download is needed. On CI (`CI=1`) it uses Playwright's bundled Chromium.
- **Consequences:** CI must run `playwright install chromium`. E2E covers menus, a full checkmate game, stalemate, timeout (fake clock), save/continue and pause.

### ADR-017 — Desktop packaging without electron-builder (for now)
- **Date:** 2026-11-18 · **Status:** Accepted (Phase 1 step 9)
- **Context:** pnpm 12 refuses electron-builder because a subdependency (`@electron/node-gyp`) is git-hosted (`blockExoticSubdeps`). `@electron/packager` and Electron's own postinstall both unzip with a library that silently dies under Node 26.
- **Decision:** `apps/desktop/scripts-package.cjs` uses Electron's documented manual layout: copy the prebuilt `Electron.app`, add `Resources/app` (main + preload) and `Resources/web` (static export), set the Info.plist name/id, ad-hoc sign, then `hdiutil` → dmg. The security setting stays on. The main process finds the web root on disk (the bundle keeps Electron's executable name, so `app.isPackaged` is false).
- **Consequences:** Unsigned, macOS-only build for now. Real signing, notarisation, icons, Windows/Linux and auto-update get revisited in Phase 5 (electron-builder may work by then, or use Electron Forge). If `node_modules/electron/dist` is incomplete after install, re-extract the cached zip with `ditto -x -k` (see `06-PROGRESS.md` Known issues).

### ADR-018 — Start Phase 2 code before the Phase 1 play-test
- **Date:** 2026-11-19 · **Status:** Accepted (owner: "Start Phase 2 code")
- **Decision:** Phase 1 counts as provisionally signed off. Model-independent Phase 2 systems (movement controller, GLB loading with placeholder fallback) are built against the placeholders while the owner play-tests and prepares the Knight models. The Knight quality gate still needs real models and owner review.

### ADR-019 — Movement performances are pure plans attached to pieces
- **Date:** 2026-11-19 · **Status:** Accepted
- **Decision:** `packages/animation/src/motion.ts` turns a move into a `MovePlan` covering the path (a knight's L), gait, jump apex, phase times and speed profile. `sampleMove(plan, ms)` returns position, yaw, state and awaken. `applyEvents` attaches a plan to every moved piece (castling: king and rook together). The Character Manager only samples it. Input waits until arrival; Space or a drag-drop skips. The 2D board never animates.
- **Consequences:** Clips (Phase 2 models) plug in by mapping `MotionState` to clip names; distance travelled drives gait phase, so feet don't slide. Battles still use the Phase 0 finisher poses until Phase 3.

### ADR-020 — GLB loading: normalise, patch, fall back
- **Date:** 2026-11-19 · **Status:** Accepted
- **Decision:** `game/characters/GlbBody.tsx` loads a manifest `glb` entry with drei `useGLTF` and clones it (SkeletonUtils, so skinned meshes work). It scales the model to the manifest height, puts the feet at y = 0 and centres it on x/z (`fit.ts`). Every MeshStandard/Physical material gets the living-stone awaken patch (shared uniforms with the character). Clips play by motion state through a fallback table (e.g. gallop → run → walk) with 0.2 s cross-fades; the manifest can rename clips. The mixer only ticks while the character is awake. Loading shows the placeholder, and a failed load keeps it (error boundary + console warning).
- **Draco is off** (its decoder would be fetched from a CDN); the export pipeline uses Meshopt, whose decoder is bundled. Revisit if Draco is needed, by shipping the decoder in `public/`.
- **Dev override:** `?glb=<type>:<url>[,…]` swaps models in without editing a manifest (development builds only).

### ADR-021 — Vs AI pulled forward: Stockfish 19 lite, single-threaded
- **Date:** 2026-11-19 · **Status:** Accepted (owner asked to pull vs AI forward from Phase 5; OQ-14)
- **Decision:** Use npm `stockfish@19.0.1`, build `stockfish-19-lite-single` (≈1.8 MB WASM, small NNUE). It's single-threaded, so it needs no SharedArrayBuffer/cross-origin isolation and runs on any static host and in the Electron `app://` shell (the handler sends `.wasm` as `application/wasm`). `scripts/copy-engine.mjs` copies it into `public/engine/` on `dev`/`build` (git-ignored). The full 94 MB build is not worth the download for this audience.
- **Levels:** 8 levels in `game/ai/levels.ts`: Stockfish Skill Level 0→20 with depth and movetime caps, and injected random-move mistakes at levels 1–4 (35 % → 4 %). The engine gets the start FEN plus the full move list, so it sees repetitions. The AI waits at least 0.6 s, and for performances, battles and menus to finish, before moving. If the engine fails to load, it plays a random legal move (logged with `[ai]`) so a game never hangs.
- **Rules of play:** human input is refused on the AI's turn; Undo takes back the AI's reply too; the AI declines draw offers; no auto-turn (the player's army stays at the bottom); the opponent is saved with the game and kept on Restart/Rematch.
- **Licence:** Stockfish is GPL-3.0. It ships as a separate, unmodified program that the game talks to over UCI, with `engine/COPYING.txt` next to it. Before a public release: credit it, link the source (github.com/nmrugg/stockfish.js, official-stockfish/Stockfish), and include the licence in the installer (Phase 5, credits from `assets/LICENSES.md`).

### ADR-022 — AI models go in as decimated static meshes first
- **Date:** 2026-11-19 · **Status:** Accepted
- **Context:** The owner has no artist budget (OQ-15). AI generators export dense meshes (the first queen was 3.1 M tris and 90.6 MB) with no rig.
- **Decision:** Every raw model goes through `scripts/optimize-model.sh` (glTF-Transform 4.5.1: weld, meshopt simplify to the 08 §1 budget, textures ≤ 2048², Meshopt compression), then into the game as a static statue. The awaken shader, movement and battles already work without clips (ADR-020 falls back cleanly). Rigging and clips follow per piece later. Raw files stay out of git in `assets/source/` (git-ignored) until the Git LFS decision.
- **Consequences:** Pieces look final-ish while still sliding as statues; a model needs a re-export (not a code change) when its rig arrives. Generated models with one colour scheme are registered to the faction they match (the first queen is dark and gold → Covenant).

### ADR-023 — One model per piece type, recoloured per faction, on a faction plinth
- **Date:** 2026-11-19 · **Status:** Accepted (owner: both queens should use the model, told apart by colour or a ring underneath)
- **Decision:** Both factions may point at the same GLB. Each faction has a `modelTint` (`color`, `strength`); the living-stone shader replaces the texture's colour with the tint scaled by the texture's luminance, so light and shade survive (Dominion: limestone `#e9dfca` at 0.85; Covenant: as authored). Every GLB character also stands on a 5 cm faction plinth with a rune ring in the faction rune colour (gold / violet) that brightens as the piece awakens. Placeholders are unchanged.
- **Consequences:** Half the generation and clean-up work per piece type. Faction-specific models can still replace a shared one later (just change the manifest URL and set that faction's tint strength to 0).
- **Amendment (2026-11-19):** owner asked for darker Covenant pieces and no ring. The plinth and ring are removed; Covenant now re-tints too (`#565061` at 0.92). Colour alone tells the armies apart. Long bodies (horse, camel, elephant) are capped at a 0.9 m footprint in `fit.ts`, so they stay on their square.

### ADR-024 — Ancient hall environment and turn glow (owner request, pulled forward from Phase 4)
- **Date:** 2026-11-19 · **Status:** Accepted
- **Hall:** `game/environment/Hall.tsx`. A 48 × 48 m hall with a flagstone floor at the dais base (y = −0.47), 13 m ashlar walls with pilasters every 8 m, and wall torches (flame meshes on every torch; 8 flickering point lights near the wall centres, off on Low graphics). The walls stand at 24 m, beyond the camera's horizontal reach (≈ 23 m at max distance and tilt), so the camera never clips them. Fog moved to 26–62 m so the walls read. Textures are procedural (`flagstone`, `ashlar` in `stoneTexture.ts`, ADR-015).
- **Turn glow:** the army whose move it is gets a rim light in its rune colour (gold / violet). This is a fresnel term in the living-stone shader (`uHighlight`, strength 0.55, exponent 3.5) that fades over 0.4 s. It is off in the menu, while reviewing moves and after the game ends.
- **Amendment (2026-11-19):** owner asked for no line between the armies, the same light on both halves, and light on the side to move's area instead of on the pieces. The rune seam is removed. Lighting is now symmetric: a warm key light from +x (it casts the shadows), a soft fill from −x, and a neutral hemisphere light. The per-faction violet point light, the cool north rim light and the shader rim glow are gone. `environment/TurnLight.tsx` uses one soft spotlight per half, the same colour for both, cross-fading to 220 cd over the side to move's half. Both lights always exist (at 0 intensity when off), so a turn change never recompiles shaders.

### ADR-025 — No awaken glow on the piece being played (owner request)
- **Date:** 2026-11-19 · **Status:** Accepted
- **Decision:** The glowing cracks and runes (`uAwaken` visual, 09 §4) no longer show when a piece is selected, moving, fighting or in check. `AWAKEN_GLOW = false` in `CharacterManager.tsx`; the internal awaken value still drives animation state and clips. Selection is still shown by the lift and the board decals.

### ADR-026 — Hover picks the piece up instead of a ring (owner request)
- **Date:** 2026-11-19 · **Status:** Accepted
- **Decision:** The hover ring on the board is removed. Hovering a piece the player may move (their colour, their turn, not the AI's side, game running, not in review) lifts it 28 cm with a slight lean and sway, easing in and out (smoothstep, ~0.17 s). The cursor becomes a grab hand. The selection ring and the move and capture decals stay.
- **Amendment 2 (2026-11-19):** owner found the waiting side's half too dark and asked for one even, ambient-style light. Now an ambient light (0.55) plus a brighter hemisphere light (1.3), an overhead key (1.6) and a soft fill. The turn light drops to a gentle 70 cd lift. Covenant tiles are lighter (`#9b94a3` / `#56505e`) but still clearly darker than the Dominion's.

### ADR-027 — One board for both armies (owner request)
- **Date:** 2026-11-19 · **Status:** Accepted
- **Decision:** All 64 squares use the same stone (limestone) and the same light/dark tile colours (White's faction territory). The rim channel is one colour and both rim glyphs share it. The armies are told apart by their pieces only (ADR-023 tint). Supersedes the split territories of 04 §2. The Covenant `territory` tile values stay in the manifest but are not drawn.

### ADR-028 — Colourful, readable pieces (owner request)
- **Date:** 2026-11-26 · **Status:** Accepted
- **Context:** The owner couldn't tell pieces apart (the camel bishop and the rook looked alike), the board looked dim, and the pieces looked like flat stone.
- **Decision:**
  - Team colours replace the flat recolour. The models' own painted colours are kept, and only the blue cloth and gold trim shift per team in HSV (`modelColors` in the manifests). Dominion is crimson and gold; Covenant is royal blue and silver.
  - The height ladder is clearer: King 1.8, Queen 1.62, Knight 1.42, Bishop 1.32, Rook 1.1, Pawn 0.95.
  - A small team-coloured chess-symbol badge floats over each piece. It is on by default and can be turned off in Settings → "Piece symbols".
  - Pieces gently breathe and look around while at rest.
  - The lighting is brighter, with a low front fill from each end so faces read.
- **Consequences:** This supersedes ADR-023's luminance tint. The E2E occlusion test now uses knights as bystanders, because the shorter rooks no longer block that camera angle.
- **Amendment 1 (2026-11-27):** the owner asked for the symbol under the piece instead of floating above it. The floating badges and the "Piece symbols" setting are gone. The selected piece now stands on a team-coloured symbol disc, which replaces the plain selection ring (a thin gold outline stays). A selected piece floats 0.42 m up so the symbol shows underneath it.

### ADR-029 — Rigid-body walk and rank weapons (owner request)
- **Date:** 2026-11-27 · **Status:** Accepted
- **Context:** The owner wanted a proper walk in place of the sliding glide, and wanted a capture to show the attacker drawing a weapon that suits their rank. The AI models are static meshes with no skeleton (ADR-022), so limbs can't move.
- **Decision:**
  - **Walk:** the whole body walks. `gaitPose` (packages/animation/src/gait.ts) gives an alternating side-to-side roll per step, a forward lean, a hop, a footfall squash and a body twist. Each piece type has its own profile: pawn brisk march, rook heavy stomp, camel rolling pace, knight see-saw gallop, queen swift glide, king stately. It is driven by distance travelled, so feet don't slide, and it eases in and out so nothing pops.
  - **Weapons:** the attacker draws a weapon for its rank: pawn spear, rook war hammer, bishop orb staff, knight lance, queen sword, king greatsword.
  - **Weapon timeline:** the weapon materialises in a flash of rune light, is raised overhead (or pulled back for a thrust), strikes at impact, then is put away. The pure timeline is `weaponPose`; the props are built from primitives in `combat/Weapon.tsx` and are placeholder art.
  - **Victim:** the struck piece now staggers back before it crumbles.
- **Amendment 1 (2026-11-27):** the owner reverted the weapon kill for now ("only work on walk first"). The weapons, `weaponPose` and the victim stagger were removed, and captures are back to the earlier finishers. The walk gait stays. The weapon code is in git history (8086cce) if it's wanted later.
- **Consequences:** Real limb animation still needs rigged and animated models. Humanoids (pawn, queen, king) can be auto-rigged for free; the camel, horse and rook need a quadruped or custom rig. When clips exist, GlbBody already plays them by motion state (ADR-020), and the rigid gait can be scaled down.

### ADR-030 — Long notation in the move list (owner request)
- **Date:** 2026-11-27 · **Status:** Accepted
- **Decision:** The battle record shows each move with both squares as marked on the board: `d2-d4`, `Ng8-f6`, `g7xh6`, `Qd1xd5`, `a7-a8=Q`, with `+` and `#` kept. Castling reads as the king's move (`Ke1-g1`). Hovering a move shows its standard short form. Copy PGN still exports standard notation, so other chess tools can read it. `longNotation` lives in chess-core; `PlayedMove` gains `piece`.

### ADR-031 — Marble statue style (owner request)
- **Date:** 2026-11-27 · **Status:** Accepted
- **Context:** The owner wants the pieces to look like carved marble chess statues, and shared a franchise set as the inspiration. We match the general look only. Copying that set's designs is ruled out (ADR-002).
- **Decision:**
  - A "Piece style" setting with two choices: **Marble** (default) or **Painted** (ADR-028 colours).
  - Marble keeps each model's sculpted light and shade, adds thin procedural veins, and turns everything except metal trim into the team's stone: white marble with gold trim for the Dominion, black marble with dimmed silver trim for the Covenant.
  - The stone colour is set per faction in `modelColors.marble`.
  - Original Meshy prompts for a purpose-made marble set are in 08 §5.

### ADR-032 — Web build on Vercel; stats meter hidden (owner request)
- **Date:** 2026-11-27 · **Status:** Accepted
- **Decision:**
  - The static export deploys to Vercel, configured in `apps/web/vercel.json`.
    - Install is filtered to the web app and the packages it uses, so Electron is not downloaded.
    - Models and the engine are cached for one day.
    - The pinned pnpm is used through Corepack.
    - Setup steps are in docs/13-DEPLOY.md.
  - The drei performance meter is hidden for players. Add `?stats` to the URL to show it.

### ADR-033 — Synthesised audio; Vs AI is the default mode (owner request)
- **Date:** 2026-11-27 · **Status:** Accepted
- **Decision:**
  - All sound is synthesised with the Web Audio API (`apps/web/src/game/audio`). There are no sample files, so nothing to license and no Git LFS needed. These are placeholder sounds (see 10 §5).
    - `synth.ts` (AudioEngine): sfx, ambience and music buses feeding master, driven by the Settings volume sliders.
    - `audioDirector.ts` watches the stores; `cues.ts` holds the pure, unit-tested decisions.
    - Footsteps per piece type, synced to the sampled walk distance and gait stride (ADR-029): pawn tap, king step with armour clink, queen shimmer, rook stomp, padded camel bishop. Knights gallop, leap and land.
    - Battles follow the finisher timeline: tension, whoosh at wind-up, impact (hoof thud, or a metallic ring for a strike), then a stone crumble. Music and ambience are ducked while a battle plays.
    - Clock tick/tock each second while a clock runs; sharper in the last 10 s.
    - Game-over stinger once the final move arrives: victory or defeat vs AI, victory for any decisive hot-seat result, an open-fifth chord for a draw.
    - Ambience: hall air, torch crackle and a low drone (music bus), in the menu and in play.
  - Audio starts on the first click or key press (browser autoplay rules), pauses while the tab is hidden, and is presentation only (CLAUDE.md rule 6).
  - New battle defaults to Vs AI. A hot-seat game in progress keeps hot-seat for its rematch.

