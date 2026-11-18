# 10 — Asset Inventory & Replacement Pipeline

Status legend: ❌ missing · 🧱 placeholder in game (labelled) · 🛠 in production · ✅ final.
Nothing is ✅ yet. Today the game uses **primitive placeholder pieces** (cylinders and boxes) that don't meet the brief; Phase 1 replaces them with labelled placeholder characters (`08-CHARACTER-SPEC.md` §3).

## 1. Characters (per faction × 2 = Dominion, Covenant)
| Asset | Count per faction | Source plan | Status |
|---|---|---|---|
| King | 1 | AI-gen → Blender cleanup → Mixamo rig | ❌ (primitive placeholder) |
| Queen | 1 | same | ❌ |
| Bishop | 1 model (2 instances) | same | ❌ |
| Rook guardian | 1 model (2 instances) | same, heavy-proportion humanoid rig | ❌ |
| Knight rider | 1 model (2 instances) | same | ❌ |
| Knight warhorse | 1 model (2 instances) | AI-gen → Blender → **custom quadruped rig** | ❌ |
| Pawn soldiers | 3 variants (8 instances) | AI-gen → Blender → Mixamo rig | ❌ |
| Weapons/shields/crowns | ~10 props | Modelled in Blender or AI-gen, socket-attached | ❌ |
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
| Board tiles ×2 territories, dais, rim with engraved coordinates | Blender (modular) + CC0 PBR stone (ambientCG / Poly Haven) | 🧱 (flat boxes; coordinates as canvas labels) |
| Rune decals (sun/moon glyphs, centre seam) | Original vector art → textures | ❌ |
| Amphitheatre ruins, pillars, banners, braziers | Blender kit-bash + CC0 textures; AI-gen props with cleanup | ❌ |
| Sky / lighting | CC0 HDRI (Poly Haven) | ❌ |
| Main-menu scene | Reuses board + dormant armies | ❌ |

## 4. VFX
Particles and shaders are made in code: stone material with awaken/crumble, dust, sparks, fragments, rune trails, pillar. Textures: noise and flipbook sprites (original or CC0). Status: 🧱 prototype shards, dust ring and flash exist.

## 5. Audio
Music (4 stems + 3 stingers), ~60 SFX, 3 ambience loops. Sources: original composition or a commissioned/CC0/royalty-free library with commercial terms; Freesound filtered to CC0. Status: ❌.

## 6. UI
Fonts: OFL-licensed serif display + sans (Google Fonts, bundled locally for desktop). Faction crests, stone panel frames and icons are original vector art. Status: ❌ (current UI uses system fonts).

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
