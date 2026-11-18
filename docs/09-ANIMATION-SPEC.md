# 09 — Animation Specification

## 1. Principles
1. **Logic first.** chess-core has already applied the move; animation only plays it back. Every sequence can be skipped and jumps to the final pose.
2. **Physically travels.** Characters move along the real chess path, square by square, facing their direction of travel. Ordinary movement never teleports.
3. **Root motion off.** Clips play in place; the Animation Controller drives world position along the path, so feet land on exact square centres. Clip playback rate is matched to path speed to limit foot sliding.
4. **Configurable timing.** All durations live in one `timing` config (per piece type and per state) and scale with the Move-speed setting.
5. **Smooth transitions.** Cross-fade 0.15–0.3 s between clips. The stone↔awake material blend runs on its own curve.

## 2. State machine (per character)
```
 Dormant ──select──► Awakening ──► Idle(awake) ──move──► Walk / Run / Gallop(+Jump) ──arrive──► Idle ──► ReturnToStone ──► Dormant
                                       │                          │
                                       └── capture ──► Attack ◄──►Defend(other char) ──► Victory ──► ReturnToStone
 Defender:  Dormant ──► Awakening ──► Defend ──► Death ──► (removed: stone fragments)
 Promotion: … ──► Death-like dissolve (pawn) ──► new character Awakening (rune pillar covers the swap)
```

## 3. Clip list (12 states)
| # | State | Humanoids (King, Queen, Bishop, Rook, Pawn, Rider) | Horse | Duration (default) | Loop |
|---|---|---|---|---|---|
| 1 | **Dormant statue** | Signature rest pose (single frame) | Rest stance | — | pose |
| 2 | **Awakening** | Shake off stone: head lift, shoulders roll, weapon grip | Head toss, stamp | 0.6 s | no |
| 3 | **Idle breathing** | Subtle breathing, weight shift; per-type fidget every 4–8 s | Breathing, ear/tail flick, paw | 2–4 s | yes |
| 4 | **Walking** | Per-type gait (King stately, Rook stomping, Pawn marching, Bishop gliding) | Walk (castling assist only) | speed-matched | yes |
| 5 | **Running** | Queen glide-run; others jog for moves ≥ 4 squares (except King, who never runs) | — | speed-matched | yes |
| 6 | **Horse galloping** | Rider: seated gallop bounce | Gallop cycle | speed-matched | yes |
| 7 | **Horse jumping** | Rider: brace and lean | Take-off → air → land | 0.7 s | no |
| 8 | **Attacking** | 1–2 signature attacks per type | Rear-up hoof strike | 0.5–0.9 s | no |
| 9 | **Defending** | Block/parry, flinch | Rear back, sidestep | 0.4–0.6 s | no |
| 10 | **Death** | Stagger → cracks spread → crumble (clip + VFX) | Same, collapses | 0.8–1.0 s | no |
| 11 | **Victory** | Weapon raise / salute / roar (short) | Rear up | 0.6 s | no |
| 12 | **Returning to stone** | Settle into rest pose; cracks seal | Settle | 0.5 s | no |

Additional beats: **check reaction** (King looks around, grips sword; loops while in check), **checkmate** (King kneels, petrifies, crown slips), **castling** (synchronised King + Rook walk), **promotion** (pawn kneel → rune pillar → new piece awakening).

Source: humanoid clips from the Mixamo library, retargeted to our rig and edited in Blender (ADR-008), plus hand-keyed signature attacks. Horse clips are hand-keyed in Blender or Cascadeur, since Mixamo has no quadrupeds. This is the largest animation risk (`11-RISKS.md` R2).

## 4. Stone ↔ awake material
One shared stone shader on every character, extended with uniforms:
- `uAwaken` 0→1: blends from matte weathered stone to awake. Crack mask emission rises (rune colour), the eye mask burns, and roughness drops slightly so the stone looks charged.
- `uRuneColor`: faction colour (gold / violet-ember).
- `uCrumble` 0→1 (death only): a noise-driven dissolve along the cracks, spawning stone-fragment particles at the dissolve edge.
- Awakening: `uAwaken` 0→1 over 0.6 s with a dust burst and a crack-spread pattern from the chest outward. Returning to stone runs the reverse over 0.5 s.

## 5. Movement and path rules
| Piece | Path | Locomotion | Facing |
|---|---|---|---|
| Pawn | Straight 1–2 squares; diagonal for captures | Walk (march); 2-square = short jog | Toward travel |
| Knight | **L-path**: long leg, turn, short leg | Gallop; **jump arc** at take-off over any intervening piece (arc apex ≥ 1.2 m when the path is blocked, 0.6 m when clear); lands with dust | Turns at the corner (0.15 s blend) |
| Bishop | Diagonal, square by square | Glide with rune trail | Toward travel |
| Rook | Rank/file | Heavy walk; board-shake per footstep | Toward travel |
| Queen | Any line | Glide-run (≥ 3 squares) or walk | Toward travel |
| King | 1 square; castling 2 | Stately walk | Toward travel, then turns back to face the enemy |

- Speeds (m/s at 1×): Pawn 1.4 · King 1.0 · Rook 0.9 · Bishop 1.6 · Queen 2.6 · Knight 3.2. Every move is capped at 2.2 s at 1× so long moves don't drag (speed rises to fit).
- Arrival: decelerate over the final 0.4 m, then turn to face the enemy side (rest yaw) before returning to stone.
- Collision: pieces never pass through each other. Sliding pieces have clear paths by chess rules; only knights cross occupied squares, and they jump.

## 6. Combat sequence (default "Full")
| Beat | Time (s) | Attacker | Defender | Camera |
|---|---|---|---|---|
| Awaken | 0.0–0.6 | Awakening | — | Ease toward a low side angle |
| Approach | 0.6–1.6 | Travel to a point 0.6 m before the defender | Awakening (starts at 0.9) | Track the attacker |
| Clash | 1.6–2.4 | Attack (1–2 swings) | Defend / parry | Medium two-shot, slight push-in |
| Decisive blow | 2.4–2.6 | Final strike | Hit reaction | Slow-mo 0.3× for 0.3 s, shake, flash |
| Death | 2.6–3.4 | Victory beat | Death + crumble | Hold |
| Settle | 3.4–4.0 | Step onto square, ReturnToStone | (gone) | Return to the player camera |

Short mode: approach at 2× speed, decisive blow, crumble (≤ 1.2 s). Off: instant crumble plus normal move. All beat times live in the battle table in `packages/factions` and scale with Move speed.

## 7. Existing implementation to evolve
`packages/animation` already provides the time-based model (`timelineTime`, slow-mo, `attackerPose`, `victimPose`, `cameraShot`, `shardAt`) with tests. The Animation Controller extends it from "pose functions for primitive meshes" to "clip + path + material commands for skinned characters", keeping its deterministic, skippable design.
