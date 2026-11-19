# 03 — Game Design Document (CHESS REALMS)

## 1. Fantasy and tone
Two ancient realms settle their war on the **Sundered Field**, an enchanted stone battlefield where their armies sleep as statues until commanded. The tone is dark medieval fantasy: solemn, weighty and magical. Violence is fantasy combat rated for **Everyone**: weapons clash and defeated warriors **crumble into glowing stone fragments**. There is no blood and no dismemberment.

All names, characters and visuals are original (ADR-002). "Living chess" is a general idea; we use no franchise names, characters, designs or sounds.

## 2. Factions (launch)
| | **Sunforged Dominion** (White) | **Umbral Covenant** (Black) |
|---|---|---|
| Material | Pale limestone and weathered marble, gilded bronze trim | Dark basalt and obsidian, blackened iron trim |
| Runes / magic | Warm gold-white runes, sunfire sparks, halo motes | Violet runes with ember cores, smoke wisps, shadow motes |
| Armour language | Rounded plate, layered tabards, sun-disc emblems, open helms | Angular plate, spikes and ridges, crescent emblems, closed visors |
| Weapons | Longswords, kite shields, glaives | Curved blades, tower shields, halberds |
| Territory on board | Ranks 1–4: sunlit limestone, carved sun glyphs, warm fog | Ranks 5–8: shadowed basalt, carved moon glyphs, cool fog |
| Sound palette | Bright chimes, bronze clangs | Low drones, iron scrapes |

**Select Faction** chooses which army the human commands in vs-AI, and which army sits at the bottom in hot-seat. Chess colours stay fixed: Dominion is White and moves first. Swapping that mapping is a setting (OQ-12).

## 3. Piece identities
Full specs in `08-CHARACTER-SPEC.md`. Summary:
| Piece | Identity | Movement personality | Signature combat |
|---|---|---|---|
| King | Ancient stone king, great crown, heavy armour, sword and shield | Slow, dignified walk; cape sways | Shield bash, then an overhead sword strike |
| Queen | Warrior queen in elegant magical armour, crown, rune-glaive | Graceful, fast glide-run with an afterimage | Spinning glaive combo ending in a rune burst |
| Knight | Armoured rider on a living stone warhorse | Gallops the L, **leaps over** intervening pieces | Horse rears, hooves strike; rider's lance follows |
| Bishop | Hooded mystic guardian with a long staff | Diagonal step-glide; short rune "blink" trails between squares (visual only, the body still travels) | Staff slam with a rune shockwave |
| Rook | Massive fortress guardian, tower-like armour, huge maul | Slow, heavy stomps; ground shakes | Leap and ground-pound with the maul |
| Pawn | Foot soldiers with spear, shield and helmet; 3 variants per faction | Disciplined march; 2-square opening is a short charge | Spear thrust, shield shove |

## 4. Turn flow
1. **Select:** hover shows a faint rune ring. Clicking (or dragging) a piece of the side to move selects it: its runes flicker, its eyes open slightly, and legal squares light up (move = rune dot, capture = red rune ring). Illegal clicks give a soft "denied" cue.
2. **Commit:** click a legal square, or release a drag on one. chess-core validates and applies the move **instantly**. The clock switches immediately in timed games.
3. **Perform:** the Animation Controller plays awaken → travel → (battle) → return to stone. Inputs for the next move are accepted once the current performance finishes or is skipped (Space / Esc / click "Skip"). Settings: battle length Full / Short / Off; move speed 0.75×–2×.
4. **Feedback:** the last move stays marked with a rune trail. Check shows a pulsing red rune circle under the king plus a "Check" banner. Checkmate gets a final cinematic (the king kneels and petrifies) and the result screen.

## 5. Captures and combat
Sequence (`09-ANIMATION-SPEC.md` §5): attacker awakens and **approaches** → defender awakens → short **duel** (attack, block or parry, decisive blow) → defender **death** (cracks spread, crumbles into stone fragments with a rune flash) → attacker **victory** beat → attacker steps onto the square → **returns to stone**.
- Length: Full 2.5–4 s; Short ≤ 1.2 s (impact only); Off = instant crumble.
- Variety: each attacker type has a generic duel plus signature duels against specific defenders (e.g., Rook vs Knight: maul knocks the horse off its feet). Two variants each where possible, to avoid repetition.
- En passant: the pawn lunges sideways at the passing pawn, then steps to the destination square.
- Promotion: the pawn kneels, the rune pillar engulfs it, and it rises as the chosen piece (character swap hidden by the effect).
- Castling: king and rook awaken together; the rook strides past, the king steps behind its wall, and both petrify.

Combat is **presentation only**: the outcome is already decided by chess-core, and nothing in a duel can fail or change the game.

## 6. Modes
| Mode | Release | Notes |
|---|---|---|
| Local 2-player (hot-seat) | 1.0 | Optional camera auto-turn to the side to move |
| Vs AI | 1.0 | Stockfish WASM in a worker, 8 levels (ADR-005, ADR-021): Novice, Apprentice, Squire, Knight-errant, Captain, Champion, Warlord, Sovereign |
| Continue | 1.0 | Autosave after every move (PGN + settings); Continue resumes the last unfinished game |
| Online | Post-1.0 | Same events over the network; the server runs chess-core |

## 7. Interface
- **Main menu** (3D background: the dormant armies under drifting fog; camera slowly circles): Play Game · Continue (disabled without a save) · Select Faction · Settings · Credits · Quit (desktop).
- **Play Game → setup:** mode (Hot-seat / Vs AI + level), your faction, time control (None, 1+0, 3+2, 5+0, 10+0, 15+10).
- **In-game HUD** (minimal, edge-anchored, collapsible):
  - Top-left: Pause. Top-centre: turn banner ("Dominion to move") and check/checkmate notifications.
  - Left and right edges: player cards (faction crest, clock, captured pieces as small stone icons, material lead).
  - Right drawer: move history (SAN, click to review, ⏮ ◀ ▶ ⏭).
  - Bottom-right: camera presets (White / Black / Top / Free).
- **Pause menu:** Resume, Restart, Undo (local), Offer draw, Resign, Settings, Main menu.
- **Settings:** graphics preset, resolution scale, battle length, move speed, camera auto-turn, colour-blind-safe highlights, volumes (master, music, SFX, ambience), language (English first), 2D board toggle (accessibility).
- **Credits:** team, tools, and every third-party / AI asset with licence (generated from `assets/LICENSES.md`).

Visual style of UI: carved-stone panels with thin gilt edges, a serif display face for headings, a clean sans for numbers and history. Low opacity, so the battlefield stays the hero.

## 8. Rules coverage (must all be tested)
Check · checkmate · stalemate · castling both sides (incl. through-check prohibition) · en passant · promotion to Q/R/B/N · threefold repetition · fifty-move rule · insufficient material · resignation · agreed draw · timeout (incl. timeout vs insufficient material) · undo · restart · move history and PGN/FEN export.

## 9. Later (post-1.0; carried from the original vision)
Online matchmaking with Glicko-2 ratings and Honor reputation; Learn academy (lessons narrated by the characters, puzzles, openings, "how engines think"); more realms and factions; shareable battle clips.
