# 10 — Asset Inventory & Replacement Pipeline

Status legend: ❌ missing · 🧱 placeholder in game (labelled) · 🛠 in production · ✅ final.
Nothing is ✅ yet. Since Phase 1 step 4 the game uses **labelled placeholder characters** built in code (`apps/web/src/game/characters/placeholders.ts`, `08-CHARACTER-SPEC.md` §3): spec heights, sockets, +Z forward, faction styling, shared living-stone material with `uAwaken`. They are not final art; the HUD and Credits say so.

## 1. Characters (per faction × 2 = Dominion, Covenant)
| Asset | Count per faction | Source plan | Status |
|---|---|---|---|
| King | 1 | AI-gen → Blender cleanup → Mixamo rig | 🧱 code placeholder |
| Queen | 1 | same | 🧱 code placeholder |
| Bishop | 1 model (2 instances) | same | 🧱 code placeholder |
| Rook guardian | 1 model (2 instances) | same, heavy-proportion humanoid rig | 🧱 code placeholder |
| Knight rider | 1 model (2 instances) | same | 🧱 code placeholder (merged with horse proxy) |
| Knight warhorse | 1 model (2 instances) | AI-gen → Blender → **custom quadruped rig** | 🧱 code placeholder |
| Pawn soldiers | 3 variants (8 instances) | AI-gen → Blender → Mixamo rig | 🧱 code placeholder, 3 variants by file |
| Weapons/shields/crowns | ~10 props | Modelled in Blender or AI-gen, socket-attached | 🧱 merged into the placeholder characters |
| **Total** | **9 models + props per faction → 18 character models** | | |

## 2. Animation clips
| Set | Clips | Source | Status |
|---|---|---|---|
| Humanoid shared | dormant pose, awaken, idle ×2, walk ×3 gaits, jog, defend, hit, death, victory, return-to-stone | Mixamo (retarget) + Blender edits | ❌ |
| Signature attacks | King ×2, Queen ×2, Bishop ×2, Rook ×2, Pawn ×2, Rider ×1 | Hand-keyed / Cascadeur | ❌ |
| Special beats | check reaction, checkmate kneel, castling sync, promotion kneel | Hand-keyed | ❌ |
| Horse | rest, awaken, idle, walk, gallop, take-off, air, land, rear-up strike, defend, death, victory | Hand-keyed (Blender/Cascadeur) | ❌ |
| Prototype timelines | Knight Hoof Strike, generic strike (code-driven, primitive meshes) | `packages/animation` | 🧱 |

## 3. Environment & board
| Asset | Source plan | Status |
|---|---|---|
| Board tiles ×2 territories, dais, rim with engraved coordinates | Blender (modular) + CC0 PBR stone (ambientCG / Poly Haven) | 🧱 bevelled instanced tiles, two territories, dais + rim frame, procedural stone textures (ADR-015), glowing canvas-text coordinates |
| Rune decals (sun/moon glyphs, centre seam) | Original vector art → textures | 🧱 canvas-drawn glyphs and seam |
| Amphitheatre ruins, pillars, banners, braziers | Blender kit-bash + CC0 textures; AI-gen props with cleanup | ❌ |
| Sky / lighting | CC0 HDRI (Poly Haven) | ❌ |
| Main-menu scene | Reuses board + dormant armies | 🧱 slow orbit over the live board (no fog volumes/environment yet) |

## 4. VFX
Particles and shaders are made in code: stone material with awaken/crumble, dust, sparks, fragments, rune trails, pillar. Textures: noise and flipbook sprites (original or CC0). Status: 🧱 prototype shards, dust ring and flash exist.

## 5. Audio
Music (4 stems + 3 stingers), ~60 SFX, 3 ambience loops. Sources: original composition or a commissioned/CC0/royalty-free library with commercial terms; Freesound filtered to CC0. Status: ❌.

## 6. UI
Fonts: OFL-licensed serif display + sans (Google Fonts, bundled locally for desktop). Faction crests, stone panel frames and icons are original vector art. Status: 🧱 faction crests are inline SVG (original); stone panels are CSS; fonts are still system serif/sans.

## 7. Replacement pipeline (placeholder → final)
1. **Generate:** AI tool (Meshy/Tripo) with the prompt baseline in `08-CHARACTER-SPEC.md` §4. Record tool, plan, date, prompt and seed in `assets/LICENSES.md`. Confirm the plan's terms allow commercial use and redistribution in a game.
2. **Clean up in Blender:** fix scale/orientation (+Z forward, feet at origin), retopology to budget, UVs, bake normal/AO to 2K, apply the shared stone material, paint the rune/crack/eye mask, LOD1.
3. **Rig:** humanoids through Mixamo auto-rig (then verify the skeleton naming matches our rig profile); horse with our quadruped rig template.
4. **Animate:** retarget shared clips, author the signature clips, name clips exactly as in `09-ANIMATION-SPEC.md`.
5. **Export:** `assets/export/<faction>/<piece>.glb` with Draco/Meshopt + KTX2; run `gltf-transform` validation.
6. **Register:** add the entry to `packages/factions/<faction>.ts` (model path, clip map, sockets, scale). The Character Manager uses it automatically and falls back to the placeholder if loading fails.
7. **Verify:** automated check (bounds within footprint, required clips present, triangle budget) plus a visual silhouette test screenshot.
8. **Mark status** in this file. Only mark ✅ after in-game verification.

Git LFS tracks `*.blend, *.glb, *.ktx2, *.png, *.wav, *.ogg` under `assets/`.
