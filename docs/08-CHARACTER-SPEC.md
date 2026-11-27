# 08 — Character Design Specification

All characters are **living stone statues**: carved stone bodies with worn edges and moss in the crevices. Armour, weapons and cloth are carved stone too, with selective metal inlays. When awake, hairline cracks glow, runes light up and the eyes burn. This unifying idea also hides differences between AI-generated models, because one shared stone material and rune treatment ties them together (`09-ANIMATION-SPEC.md` §4).

## 1. Shared technical spec
| Item | Spec |
|---|---|
| Scale | 1 board square = 1.0 m in world units. Footprint ≤ 0.8 m (stays inside its square in idle). Heights below. |
| Up / forward | +Y up, **+Z forward** (the character faces +Z in its rest pose), origin at the feet centre |
| Polycount (LOD0) | Pawn 6–8k · Bishop 8–10k · Rook 10–14k · Queen 10–12k · King 12–14k · Knight rider + horse 14–18k tris |
| LODs | LOD1 at ~50%, used for the far camera and the main-menu flyover |
| Textures | PBR metal/rough, 2048² per character type per faction (base colour, normal, ORM) + 1 shared tiling stone detail normal + 1 **rune/crack mask** (R = cracks, G = runes, B = eyes) |
| Rig | Humanoids: Mixamo-compatible skeleton (65 bones max) so the shared clip library retargets. Horse: custom quadruped rig (≈ 40 bones). Rook guardian: humanoid with heavy proportions. |
| Sockets | `hand_r`, `hand_l` (weapons/shields as separate meshes so variants swap), `head` (crown/helm), `eyes` (emissive anchor), `root` |
| Silhouette test | Every piece type must be recognisable as a black silhouette from the default camera at 1080p, at a distance where a square is 60 px wide |
| Faction read | Readable at a glance by material value (light limestone vs dark basalt) **and** rune colour (gold vs violet). Never by hue alone (colour-blind safe). |

## 2. Characters
Heights are at rest, to the crown or helm top. The hierarchy King > Queen > Bishop > Knight > Rook body > Pawn stays readable. The rook is the bulkiest, not the tallest.

### King (1.55 m)
- Ancient stone king, broad shoulders, long beard carved in stone, **large royal crown** (Dominion: sun-rayed crown; Covenant: jagged iron crown).
- Heavy plate armour, ankle-length cape, **sword** (two-handed grip for strikes) and **kite/tower shield**.
- Personality: dignified, deliberate. Never runs. Looks around warily when in check.
- Signature animation beats: commanding raised-sword idle, shield bash, kneel-and-petrify on checkmate.

### Queen (1.45 m)
- Warrior queen, elegant fitted plate with flowing stone-cloth skirt panels, slim crown, **rune-glaive** (polearm with a glowing blade).
- Personality: graceful and aggressive. Fastest mover; afterimage trail on long moves.
- Signature: spinning glaive combo ending in a rune burst.

### Knight (1.50 m to rider's helm)
- **Living stone warhorse** with barding plus an armoured rider with lance and small shield. The rider is a separate skinned mesh parented to the saddle bone, so the rider and horse animate on their own.
- Horse anatomy must support a convincing gallop cycle, take-off, airborne tuck, landing and rear-up.
- Personality: proud, restless (paws the ground, snorts dust).
- Signature: rear-up hoof strike followed by a lance thrust.

### Bishop (1.40 m)
- Hooded mystic guardian, tall mitre-like hood, long robes, **long staff** topped with a rune crystal (Dominion: sun disc; Covenant: crescent).
- Personality: calm, otherworldly. Floats a few centimetres when awake.
- Movement: diagonal glide with brief rune "blink" trails. The body still travels every step of the path (brief: no teleporting).
- Signature: staff slam → rune shockwave.

### Rook (1.30 m, very wide)
- **Fortress guardian**: hulking construct whose torso is a crenellated tower, arms like buttresses, enormous **maul**.
- Personality: slow, unstoppable. Each footstep shakes the board and kicks up dust.
- Signature: leap and ground-pound.

### Pawn (1.05 m) — 3 variants per faction
- Medieval foot soldiers: **spear, shield, helmet**. Variants differ in helmet, shield emblem and a small pose offset: (A) veteran with a dented helm, (B) young soldier with a round shield, (C) sergeant with a crest plume. Variants are assigned by file so both armies look varied but symmetric.
- Personality: disciplined; the idle has a small fidget (adjusts grip, glances).
- Signature: spear thrust, shield shove.

## 3. Placeholder characters (Phase 1, honest)
Until real models exist, the Character Manager builds **placeholder characters** from simple primitives with correct proportions, footprint, facing and sockets: capsule body, helmet shape, weapon proxy, horse proxy for the knight, tower torso for the rook. They use the shared stone material and rune colours so the awakening system can be built against them.
- They are labelled in-game: a small "Placeholder art" tag in the HUD and in Credits.
- They are never described as finished models in docs or progress notes (`10-ASSET-INVENTORY.md` tracks status).

## 4. AI-generation prompt baseline (Meshy / Tripo; ADR-008)
Style suffix (all pieces):
> `ancient weathered stone statue of a medieval fantasy warrior, carved granite, worn edges, moss in crevices, realistic PBR, highly detailed armour carved in stone, neutral A-pose, full body, standing on nothing, single character, no background, game-ready`

Faction suffix: **Dominion**: `pale limestone and white marble, gilded bronze trim, sun emblems, rounded plate armour`. **Covenant**: `dark basalt and obsidian, blackened iron trim, crescent emblems, angular spiked plate armour`.

| Piece | Prompt core |
|---|---|
| King | `old bearded king, large royal crown, heavy plate armour, long cape, longsword and large shield` |
| Queen | `warrior queen, elegant fitted plate armour, slim crown, flowing armoured skirt, glaive polearm` |
| Knight rider | `armoured knight rider seated pose, lance and small shield` (generated separately from the horse) |
| Knight horse | `armoured warhorse, plate barding, four-legged neutral stance, muscular, realistic proportions` |
| Bishop | `hooded mystic priest guardian, tall hood, long robes, long staff with crystal` |
| Rook | `hulking fortress guardian golem, torso shaped like a crenellated stone tower, massive arms, huge maul` |
| Pawn A/B/C | `medieval foot soldier, spear and shield, helmet` + variant detail |

Every generated model gets cleanup in Blender before it enters the game: retopology to budget, UV repack, bake to 2K, apply the shared stone material, author the rune/crack mask, rig, and verify the silhouette. That cleanup is where most of the time goes, so the asset plan budgets for it (`11-RISKS.md` R1).

## 5. Marble statue set — Meshy prompts (ADR-031)
Owner direction: pieces should read as **carved marble statues with gilded trim on stone pedestals** (inspired by the classic "living statue chess" idea). The designs must stay **original** (ADR-002): do not copy any film or franchise set's figures, poses or details. In particular, avoid a figure bursting out of a tower for the rook and a crouching shield-bearer for the pawn.

**Shared style line (paste at the start of every prompt):**
> Original fantasy chess piece, full-body carved statue of polished white Carrara marble with thin grey veins and gilded gold trim, standing on a short octagonal marble pedestal with a ring of small carved columns and a gold band, game-ready 3D model, neutral A-pose where it has arms, arms slightly away from the body, symmetrical lighting, no background, single object.

| Piece | Prompt (after the style line) | Notes |
|---|---|---|
| Pawn | A young foot soldier in a simple open-faced helmet and quilted tabard with a sun emblem, holding a short spear upright beside him and a small round buckler on his arm, standing alert. | Smallest piece. Humanlike, so it can be rigged. |
| Rook | A massive armoured gatekeeper built like a living fortress: broad stone-block shoulder plates shaped like battlements, a tower-shield carved with masonry, a heavy warhammer resting head-down, a crenellated crown-helm. | Wide and stocky, not tall. Humanlike, so it can be rigged. |
| Knight | An armoured rider on a strong warhorse standing four-square (all hooves on the pedestal), the rider holding a lance upright with a pennant, the horse with a sun-crested chamfron and barding. | Avoid a rearing pose (looks like copies and is hard to animate). A four-legged mount needs a custom rig. |
| Bishop | A robed seer riding a seated-then-rising camel, holding a tall staff topped with a sun disc, flowing scarf, saddle with tassels. | Keeps your camel identity. A four-legged mount needs a custom rig. |
| Queen | A tall warrior-queen in a long fitted gown over scale mail, a high sunburst crown, holding a slender sword point-down in front of her with both hands. | Gown may deform when rigged; a split skirt rigs better. |
| King | The tallest piece: a bearded king in plate armour and a long fur-trimmed mantle, a tall crown with a sun at its peak, resting both hands on a greatsword planted before him. | Tallest piece. Humanlike, so it can be rigged. |

The Covenant uses the **same models**: the game turns them into black marble with silver trim (ADR-031). Generate White's set only. Export GLB at 20k–60k triangles if Meshy offers it; the optimise script brings them to budget.
