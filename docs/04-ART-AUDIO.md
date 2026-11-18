# 04 — Art, Animation & Audio

## Art direction (Kingdom theme, stylized 3D, gore-free)
- **Style:** stylized 3D ("painterly hero" style: chunky proportions, readable silhouettes, saturated rim lighting). Easier to animate and to keep consistent than realism, and it runs better in browsers.
- **Readability first:** from the default camera every piece type must be identifiable by silhouette alone. Sides are distinguished by palette (warm gold/ivory vs cool obsidian/violet) plus an emissive team rim.
- **Target poly budget:** ~5–12k tris per piece, 1 × 1024² texture atlas per theme side.

## Asset sourcing: AI-generated 3D (decided, ADR-008)
| Option | Cost | Speed | Quality/consistency |
|---|---|---|---|
| A. Commission a 3D artist + animator | High ($$$) | Slow | Best, fully custom |
| B. Asset store packs (Synty, Quaternius, KayKit) + custom finishers | Low | Fast | Good; risk of a "generic" look |
| C. AI 3D generation (Meshy, Tripo) + Mixamo/Cascadeur animation, cleaned up in Blender | Low–Med | Fast | Variable; needs cleanup |

**Chosen:** Option C. Pipeline: generate in Meshy or Tripo → clean up and retopologise in Blender → rig and animate with Mixamo (auto-rig) or Cascadeur → export GLB (Draco/Meshopt, KTX2). Hand-keyed finisher motion is layered on in Blender where Mixamo clips fall short. Check each tool's terms permit commercial use of generated output.

Licenses: every asset must permit commercial use in a web game. Track each one in `assets/LICENSES.md`.

## Animation spec per piece
Clips (GLB): `idle`, `idle_alt`, `move_start`, `move_loop`, `move_end`, `threatened`, `attack_<variant>`, `hit`, `death_<variant>`, `victory`, `check_panic` (king only).
Root motion is OFF. The AnimationDirector drives position along the movement path (straight, L-arc or diagonal) so motion syncs exactly to board squares.

## Finisher authoring
A finisher is a timeline JSON referencing clips, camera shots, VFX and SFX at timestamps:
```json
{ "id": "knight_hoof_strike", "attacker": "n", "victim": "*", "durationMs": 2600,
  "tracks": [
    { "t": 0,    "camera": "low_side_orbit" },
    { "t": 0,    "attacker": "move_charge" },
    { "t": 700,  "attacker": "attack_rear", "sfx": "neigh" },
    { "t": 1250, "victim": "hit", "vfx": "impact_dust", "slowmo": 0.3, "shake": 0.4 },
    { "t": 1500, "victim": "death_launch", "sfx": "stone_shatter" },
    { "t": 2300, "camera": "board_default" } ] }
```
Short mode plays only the `t` window around the main impact.

## Audio
- Per-theme music: a calm "thinking" loop plus a tension layer that fades in on check or low clock
- SFX: move sounds per piece (hooves, stone grind, robe swish), impacts, crowd reactions
- Volume sliders: master, music, SFX, voice. Mute on blur.
- Sources: commissioned or royalty-free with commercial license (tracked in `assets/LICENSES.md`)

## AI model prompt library — Kingdom theme
Shared style suffix for every prompt, so all pieces stay consistent:
> `stylized hand-painted fantasy game character, chunky proportions, clean readable silhouette, standing on a round stone base, full body, T-pose or neutral standing pose, single character, no background, game-ready low poly`

Team variants: **Light** = `ivory armor with gold trim, warm tones`. **Dark** = `obsidian armor with violet glowing runes, cool tones`.

| Piece | Prompt (prepend to style suffix + team variant) | Rig |
|---|---|---|
| Pawn | `young foot soldier with round shield and short spear, small helmet` | Humanoid (Mixamo) |
| Knight | `armored warhorse with a knight rider, horse in neutral four-legged stance, barding cloth` | Quadruped (Cascadeur / manual); rider is a separate mesh |
| Bishop | `battle mage monk with tall hood, long robes, wooden staff with glowing crystal` | Humanoid |
| Rook | `walking stone tower golem, crenellated top, stubby stone arms and legs, glowing window eyes` | Custom simple rig |
| Queen | `warrior sorceress queen with slim crown, flowing cape, slender sword` | Humanoid |
| King | `old bearded king in heavy plate armor, large crown, fur cape, greatsword` | Humanoid |

Keep the generated source files, the prompts and seeds used, and the tool and date in `assets/LICENSES.md` for every model.
