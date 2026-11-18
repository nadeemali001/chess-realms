# 04 — Art Direction & Audio (CHESS REALMS)

> Supersedes the earlier "stylized painterly Kingdom" direction (ADR-011). Characters: `08-CHARACTER-SPEC.md`. Animation: `09-ANIMATION-SPEC.md`. Assets and licences: `10-ASSET-INVENTORY.md`.

## 1. Visual direction
- **Dark medieval fantasy, grounded and realistic.** Weathered stone, believable armour and weapons, physically based materials. No cartoon proportions, flat illustration or toy-like chess tokens.
- **Magic is light.** The only saturated colours are rune emission: Dominion gold-white, Covenant violet with ember cores. Everything else is desaturated stone, iron, moss and fog.
- **Cinematic lighting.** A low, warm key light from the Dominion side and a cool rim from the Covenant side split the field. Volumetric-looking fog layers sit near the ground. Bloom only on emissive runes, eyes and sparks.
- **Readability beats realism.** At the default camera, piece type and side must read instantly (silhouette and value). Highlights for legal moves and check are clear even in the darkest areas.

## 2. Battlefield (board)
- 8×8 grid of individually modelled stone tiles (bevelled, slightly uneven heights ≤ 1 cm, chipped edges), raised on a stone dais.
- **Two territories:** ranks 1–4 pale sun-bleached limestone with carved sun glyphs; ranks 5–8 dark basalt with carved moon glyphs. A cracked rune seam runs along the centre line.
- Square colour (light/dark) stays distinguishable inside each territory: a value difference of at least 25% L*.
- **Rune channels** carved around the board rim pulse softly. Coordinates a–h / 1–8 are engraved in the rim and glow faintly.
- Highlights are projected decals on the tile surface: selected = gold ring, legal move = small rune dot, capture = red rune ring, last move = faint trail, check = pulsing red circle under the king. Colour-blind-safe mode adds shape differences.

## 3. Environment
Ruined amphitheatre on a cliff at dusk: broken pillars, faction banners, braziers, distant mountains (HDRI sky), drifting ground fog, slow falling ash and embers. Ambient life is limited to a few motes, banner cloth and flickering braziers, so nothing pulls the eye from the board.

## 4. VFX list
Awakening dust and crack spread · rune flicker on select · footstep dust (Rook: heavy, with shake) · knight take-off/landing dust · bishop rune trail · queen afterimage · weapon trails · impact flash and sparks · stone-fragment crumble with rune flash · promotion rune pillar · check pulse · checkmate petrify wave.

## 5. Audio
| Layer | Content |
|---|---|
| Music | Calm "dormant" bed → tension layer when in check or on low clock → short battle sting on captures → victory/defeat cue. Adaptive cross-fades. |
| Ambience | Wind, distant thunder, braziers, faint choir drone (Covenant side darker) |
| Characters | Stone grind on awaken/return, footsteps per type (Rook heavy), hooves and snorts, armour clinks, weapon whooshes and clashes, crumble |
| Magic | Rune hum on select, awakening shimmer, promotion swell |
| UI | Soft stone clicks, denied tick, notification chimes |

Mixing: ducks ambience during battles; every bus has its own volume setting. Sources must be original, CC0, or licensed for commercial use (tracked in `assets/LICENSES.md`).
