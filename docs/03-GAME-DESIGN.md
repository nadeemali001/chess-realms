# 03 — Game Design

## 1. Piece personalities (Theme #1 "Kingdom" as reference)
Each piece has: **idle**, **signature move**, **threatened reaction**, **attack style**, **death style**.

| Piece | Character | Signature movement | Idle / reactions | Attack style |
|---|---|---|---|---|
| ♟ Pawn | Eager foot soldier | Marches in step; 2-square opening = short charge | Shifts shield; trembles when attacked | Spear thrust, shield bash |
| ♞ Knight | Living warhorse with rider | **Gallops** along the L, leaping over pieces in an arc, lands with a dust burst | Paws the ground, snorts, tosses mane | **Rears up and strikes with its front hooves** |
| ♝ Bishop | Battle mage / monk | Glides diagonally, robes trailing, rune trail on the floor | Reads a floating tome | Arcane bolt, staff sweep |
| ♜ Rook | Walking stone tower / golem | **Rumbles** straight, the board shakes slightly, debris falls | Crumbles a little and resettles | Body slam; crushes from above |
| ♛ Queen | Warrior-sorceress | Fast, elegant dash with an afterimage trail | Twirls a blade, looks around regally | Blade flurry + spell finisher |
| ♚ King | Old armored monarch | One heavy step, cape sweep | Adjusts crown; **sweats and looks around in check** | Royal greatsword strike (rare, so it feels special) |

Special moves:
- **Castling:** king and rook swap places with a shield-raise "fortify" moment.
- **En passant:** a sneaky sidestep strike from behind.
- **Promotion:** the pawn glows, lifts off the ground and transforms into the new piece.
- **Checkmate:** the king drops his sword and kneels; the board dims; the winning side cheers.

## 2. Finishers (capture cinematics)
- **Structure:** Approach (0.5 s) → Clash (0.8–1.5 s) → Finish (0.6–1 s) → Settle (0.3 s). Target length is 2.5 s; 4 s maximum.
- **Matrix:** every attacker has a generic finisher against any victim, plus **signature pairs** (e.g. Knight × Rook: the horse kicks the tower down). We start with 6 generic + 6 signature finishers per theme.
- **Variety:** 2–3 variants per attacker, picked at random, so repeats don't get boring.
- **Death styles (no gore):** shatter into stone shards, dissolve into embers, launched off the board, turned to stone and toppled, a magic poof.
- **Camera:** a cinematic cut to a low angle, brief slow-mo on impact, small screen shake, then back to the board camera.
- **Rarity tiers:** Common finishers come free. Epic and Legendary finishers are unlocked through play (achievements, level-ups, streaks).
- **Settings:** Full / Short (the impact moment only, under 1 s) / Off. Click, space or Esc to skip. In online blitz and bullet the default is Short.
- **Final blow:** the move that delivers checkmate gets a special, longer "Last Stand" finisher (up to 6 s) that gets saved as a shareable clip.

## 3. Themes
Each theme is a full set: 6 piece models, movement styles, finishers, board, environment, music and SFX.
| # | Theme | Board/arena | Flavor |
|---|---|---|---|
| 1 | **Kingdom** (launch) | Stone courtyard at dusk | Knights, golems, mages |
| 2 | **Samurai** | Cherry-blossom dojo | Ronin pawns, kirin knight, pagoda rooks |
| 3 | **Norse** | Frozen fjord | Shieldmaidens, wolf-riders, rune stones |
| 4 | **Mech** | Neon cyber-arena | Drones, mech walkers, laser finishers |
| 5 | **Undead vs Celestial** (asymmetric) | Shattered sky temple | Each side has a different army |
| 6 | **Pharaoh** | Desert temple | Scarabs, sphinx knight, obelisk rook |

Players can pick a different theme for each side (my samurai vs your Norse).

## 4. Modes
- **Vs AI:** 8 levels plus named AI personas ("Sir Blunder" Lv1 … "The Iron Regent" Lv8). Undo and hints allowed in unrated games.
- **Local 2-Player (hot-seat):** the camera auto-rotates each turn (optional), with shared clocks.
- **Online:** Quick Match (rated, by time control), Play a Friend (link), Rematch, Spectate.
- **Time controls:** Bullet 1+0 · Blitz 3+2, 5+0 · Rapid 10+0, 15+10 · Casual (no clock).

## 5. Reputation & progression
Two separate axes, so skill and behaviour don't get mixed:
1. **Skill Rating (Glicko-2):** one per time control, shown as a number plus a League (Squire → Knight → Baron → Duke → Archmage → Grandmaster).
2. **Honor (0–100, starts at 80):**
   - \+ for finishing games, accepting rematches, being rated well by opponents ("good game" thumbs-up)
   - − for abandoning, stalling on a lost position, reports that moderators confirm
   - Low honor puts you in a low-honor matchmaking pool and turns off chat. High honor earns cosmetic auras.
3. **XP & Level:** from any game, lesson or puzzle; unlocks finishers, themes, titles and frames.
4. **Badges:** "First Blood", "Horse Whisperer" (50 knight captures), "Pawn Storm", "Comeback Kid", "Scholar" (Learn chapter complete)…
5. **Profile card:** avatar, league crest, honor aura, favorite piece, signature finisher, recent form (W/L/D dots).

## 6. Learn Academy
| Track | Content | Format |
|---|---|---|
| **Basics** | The board, each piece (taught *by that piece character*), check, mate, special moves | Guided interactive mini-levels |
| **Tactics** | Fork, pin, skewer, discovered attack, deflection, decoy, back-rank | Rated puzzles |
| **Checkmate patterns** | Back-rank, smothered, Anastasia, Arabian, ladder… | Puzzle drills |
| **Openings** | Principles (center, develop, king safety), then Italian, Ruy Lopez, Sicilian, Queen's Gambit, London, Caro-Kann | Explorer + quizzes |
| **Strategy** | Pawn structure, outposts, open files, bishop pair, prophylaxis | Annotated model games |
| **Endgames** | K+Q vs K, K+R vs K, opposition, Lucena, Philidor | Practice vs engine |
| **How engines think** | Minimax, alpha-beta pruning, evaluation functions, search depth: you watch the AI's search tree grow live | Interactive visualizer |
| **Coach** | Post-game review that marks blunders and mistakes, explains *why* in plain language, and suggests a lesson | Engine + LLM |

Each lesson is narrated by the relevant piece character ("I'm the Knight. I jump, I don't walk!"), which ties Learn to the living-piece identity.

## 7. Engagement ideas
- **Daily puzzle** with a streak counter
- **Weekly event:** a "Knights Only" variant or a featured theme
- **Story campaign** (later): fight AI generals across themed lands, each with a rule twist
- **Finisher replays:** auto-save your best capture of the game and share it as a GIF
- **Piece mastery:** use one piece type a lot to level it up and unlock its legendary finisher
- **Commentator voice lines** (optional): "Brutal!", "The tower falls!"
