# 11 — Risk Assessment

Likelihood (L) and Impact (I): High / Med / Low. Reviewed each phase.

| # | Risk | L | I | Mitigation | Trigger to act |
|---|---|---|---|---|---|
| R1 | **Character art quality and consistency.** AI-generated models vary in style and topology, and cleanup is slow. "Premium PC game" is a high bar for a small team. | H | H | Stone-statue concept plus one shared stone material unify the look. Strict prompt baseline. Budget ~1–2 days of cleanup per model. Do one full character (Knight) end-to-end first as the quality gate. | Knight gate fails the owner review → reassess sourcing (commission hero pieces) |
| R2 | **Animation quality, especially the horse.** Mixamo has no quadrupeds, and hand-keyed gallops and jumps are hard. Retargeted clips may slide or clip into armour. | H | H | Root motion off with speed-matched playback. Horse animated with Cascadeur's physics assist. Combat clips short and stylised. The Knight is the first character built. | Horse gallop still unconvincing after 1 iteration → simplify to "stone horse glides/leaps" with strong VFX |
| R3 | **Engine ceiling.** Three.js may not reach the desired cinematic look (GI, volumetrics). | M | M | Baked lighting for the static environment, fog layers, careful post-processing. Re-evaluate at the end of Phase 2 with real characters (ADR-013). | Owner rejects the Phase 2 look → Godot 4 evaluation spike |
| R4 | **Performance** with 32 skinned characters, shadows and post. | M | M | Mixers only for awake characters; dormant = static pose. LODs, KTX2, merged environment, graphics presets. Profile every phase. | < 50 fps on the reference GPU |
| R5 | **Animation interfering with rules or input** (desync, stuck state). | L | H | ADR-004 contract: the engine applies moves first and presentation is replayable/skippable. Tests on state; Playwright games driven only through commands. | Any bug where the board shown ≠ FEN |
| R6 | **Licensing / IP.** AI tool terms, CC licences, resemblance to franchise designs. | M | H | `assets/LICENSES.md` for every asset. Only CC0 or explicit commercial licences. Original names and designs (ADR-002). No franchise references. | Any asset without recorded terms → removed before release |
| R7 | **Scope creep** (online, Learn, more realms) delaying 1.0. | H | M | Post-1.0 phases are explicit. Phase exit criteria. Owner review at each phase. | A phase overruns by > 50% |
| R8 | **Desktop packaging** (GPU blocklists, code signing, notarisation, auto-update). | M | M | Electron bundles Chromium. Smoke-test the packaged build in Phase 1. Signing/notarisation in Phase 5. | WebGL fails in the packaged build on a test machine |
| R9 | **Combat fatigue.** Repeated battles get tedious over a 40-move game. | M | M | Short default length, variants, Full/Short/Off, skip, Move-speed setting. Playtest with a stopwatch: target ≤ 15% of game time spent in animations at default settings. | Playtesters skip > 50% of battles |
| R10 | **Readability in a dark scene** (which side, which piece, what's legal). | M | H | Value contrast between factions, silhouette test, high-contrast decals, colour-blind mode, 2D board fallback. | Any first-time tester confused about turn or legality |
| R11 | **Large repo / asset churn.** | M | L | Git LFS, source vs export folders, CI ignores assets. | Repo clone > 2 GB |
| R12 | **Solo/AI continuity.** Context lost between sessions. | M | M | Docs-first workflow (CLAUDE.md, progress log, ADRs) updated every session. | — |
