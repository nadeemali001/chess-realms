# 00 — Vision: CHESS REALMS

> Renamed from "Living Chess" on 2026-11-18 (ADR-010). Visual identity: **Magical Living Chess**.

## One-liner
A desktop-first, cinematic 3D chess game. Every piece is an ancient stone warrior that awakens when commanded, marches or gallops to its square, fights in short battles, and returns to stone. It should feel like commanding two real fantasy armies on an enchanted battlefield.

## Core loop (the "awakening")
1. **Dormant:** all 32 pieces stand as weathered stone statues on a rune-carved battlefield.
2. **Command:** the player selects a piece. Its runes flicker and legal squares glow.
3. **Awaken:** stone cracks, glowing eyes and runes ignite, dust falls, and the character comes to life.
4. **Move:** the character physically travels the real chess path. Knights gallop and leap; everyone else walks, and none of them teleport.
5. **Battle** (on capture): a short cinematic duel. The loser crumbles into glowing stone fragments; the winner plays a victory beat.
6. **Return to stone:** the character settles into its dormant pose and petrifies again.

## Pillars
1. **Living armies.** Every piece is a character with its own identity, weight and movement. There are no ordinary chess tokens.
2. **Real chess.** Full standard rules from a proven engine (chess.js). Animation never changes, delays or bends the rules.
3. **Cinematic but brisk.** Battles are dramatic but short (target 2.5–4 s), always skippable, and timing is configurable.
4. **Premium dark-fantasy look.** Detailed stone warriors, glowing runes, fog, cinematic light. No cartoon look.
5. **Honest assets.** Placeholders are labelled as placeholders until real models replace them through a defined pipeline.

## Product facts
| | |
|---|---|
| Platform | Desktop first (Windows, macOS; Linux best-effort), packaged web build. Browser build kept for testing/sharing. |
| Audience | Everyone (fantasy combat, no blood or gore; defeated pieces crumble to stone) |
| Monetization | Free |
| Modes at release | Local 2-player (hot-seat) and vs AI. Online play is designed for (multiplayer-ready state) but built after release. |

## Kept from the earlier plan, now scheduled after release
These come from the original vision. They're kept as post-release phases (see `01-ROADMAP.md`); the owner confirms in OQ-11.
- Online matchmaking with ratings and Honor reputation
- Learn academy (lessons, puzzles, openings, how engines think)
- Additional realms/themes beyond the two launch factions

## Success criteria for 1.0
- A full game in either faction plays end to end with every special rule, at ≥ 60 fps on a mid-range desktop GPU (GTX 1660 / M1 class)
- All 12 animation states exist for every piece type (see `09-ANIMATION-SPEC.md`)
- No placeholder assets remain in the shipped build
- A first-time player understands whose turn it is and what is legal without reading anything
