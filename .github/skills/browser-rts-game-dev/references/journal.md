# Living build journal — portable RTS development lessons

This is a **small, reusable engineering-method journal**, not a second roadmap, acceptance ledger or transcript archive. Current tasks and pass/fail status are in [ROADMAP.md](../../../../ROADMAP.md). The [complete original 2026-10-21 through 2026-11-14 journal](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/.github/skills/browser-rts-game-dev/references/journal.md) remains recoverable in Git history; [docs/HISTORY.md](../../../../docs/HISTORY.md) indexes it. Consult the archive only to investigate the original engineering method or exact earlier SHA.

## Lessons retained

- **Canonical gameplay ownership:** describe civilization, unit, research, building, AI and command rules once; ensure authoritative host orders, controller menus, technology tree, production AI and save/load consult that same rule.
- **Cross-system feature slices:** make new civilizations or bonuses fully playable (UI, actual gameplay effects, AI, command validation, saves, tests and original/fallback visuals) before marking any content category complete.
- **Validation:** test on the exact code revision; quick/focused checks do not substitute for full regressions, seeded skirmishes, isolated 19-campaign simulations, Chromium or real Xbox Series S Edge.
- **Visual work:** use original sprites, real play-scale screenshots, explicit atlas/manifest and offline-cache tests; procedural art is fallback, not proof of full direction/work/death or Elite coverage.
- **Controller safety:** keep official default mappings consistent across UI, input, overlays, focus and automated software checks. Only physical hardware establishes Xbox responsiveness and FPS.
- **Security and saves:** validate all untrusted multiplayer commands at the authoritative receiver, preserve current-build save/load and deterministic game state, and avoid treating browser-host validation as full trusted-server security.
- **Free-only releases:** develop on `development`; run appropriate acceptance checks and use the explicit `[deploy]` gate before production `main`; never infer live production from a green commit or preview.

## Entry template for future substantial, verified method improvements

### YYYY-MM-DD — method or reusable lesson
- **Commit and test evidence:** SHA, actual command(s)/CI URL and result; state what was not checked.
- **What changed and what other developers should reuse:** one or two concise sentences describing the working approach, not a detailed feature status log.
- **Remaining limitations:** browser / hardware / network / art / release gates, where relevant.

Only add an entry when the **method or reusable technique changes**. Ordinary feature status belongs in the roadmap, commit and associated verification artifact. Keep the journal short; older detail is available from the frozen snapshot and Git log.

The [17–30 November journal entries](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/.github/skills/browser-rts-game-dev/references/journal.md#2026-11-17--graphics-integration-candidate) are archived. Use them for dated methods and evidence as needed.

## Archived 1–10 December 2026 feature evidence

The [complete December journal at the pre-consolidation revision](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md) retains every dated entry, source reference and commit identifier. Read it when investigating a specific implementation. The following transferable methods are retained here instead of repeating all feature descriptions:

- [Authoritative multiplayer interaction](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-01--relic-orders-in-the-two-player-preview): validate current selection, ownership, visibility, legal target and path before replacing host orders; use shared solo simulation semantics. Keep local camera, minimap and waypoint presentation separate from authoritative world changes.
- [Automatic faction research](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-05--automatic-faction-research-uses-the-existing-ledger): use the existing research ledger for automatic age grants, normal payment, menu eligibility and current-build reload rather than applying a separate permanent bonus.
- [Naval progression](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-05--burmese-shared-warship-tiers): keep rank, unlock, health, attack, range, armour and speed profiles consistent across UI, production, upgrades and team-relative projection; preserve missing HP when rank or health changes.
- [Projectile and rank-specific behaviour](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-07--portuguese-organ-guns): retain distinct projectiles, source-owned launch state and deterministic target selection. Rank-specific data belongs to existing shared profiles, not a separate HUD formula.
- [Civilization economy and shared class eligibility](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-07--bengali-naval-and-elephant-bonuses): test own, allied, hostile and converted units; derive effective prices and class bonuses once and verify actual resource, production and damage changes.
- [Construction durations](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-10--construction-duration-across-age-changes): capture duration at placement where required; persist it in the world, save, render progress and network checksum rather than recomputing it from a later age.
- [Building-local recruitment allowances](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-10--building-local-recruit-allowances): reserve and refund limited recruitment at the building that owns the allowance; verify other buildings, completed recruits, reload and diplomacy changes.

Keep future notes focused on new methods. Record ordinary implementation progress in the commit/PR and current checklist. When this journal exceeds 12,000 characters, consolidate dated entries into a commit-pinned archive with retained lessons and add the archive to the history index. Never discard source references or revision-specific evidence.

### 11–15 December 2026 — Objectives and terrain

[Archived tests and revisions](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/66b38a5b25f42582cbe98aa4e39558bff57fc7f4/.github/skills/browser-rts-game-dev/references/journal.md) cover canonical objective progress, independent terrain randomness, shared slope corners and painted building cutouts. Keep projection separate from simulation coordinates and test cursor round trips.

### 15–16 December 2026 — Animation and profiling

[Archived notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/b38ff4d6f15a19aaf4ff311b0879d8993a278ce6/.github/skills/browser-rts-game-dev/references/journal.md) cover the 93 base types and villager jobs. Check transparency and pose completeness before packing. Preserve old sheet pixels, align contact effects to the pose clock and retire copies after drawing. Verify routes and replay outcomes before comparing frame times.

### 17 December 2026 — Terrain, startup and title siege
[Terrain notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/ffc596b8e61b42a5c7721678f4f29f5ac21ae330/.github/skills/browser-rts-game-dev/references/journal.md) cover fog sampling, targeting and sprite readback.
- [db7048b](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/db7048bebb032ed44bdf21dafb5e76804858dcd8) assigns workers after sight. Separate AI delivery lanes from player bounds. Test corner walls through the stick and pathfinder. Keep title choreography outside simulation and compare fog against matching compositing paths.

### 17 December 2026 — Economy and research

- [1ab0e41](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/1ab0e41f7df57f33796229ed68225aedf8ce3acf) tests new defaults separately from saves, worker deposits and peer fairness. Matching hashes can hide asymmetric automation.
- [07d62a3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/07d62a30f01049ce627e3b74a557460390f66df9) reserves siege wood through player controls while preserving objectives and deadlines.
- [e9be3e3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/e9be3e3a9c0f0b3d59490b44a841942b862548f7) uses live research rates, farm prices and weapon IDs.
- [2749082](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/27490828916a8e6773477cf1affcaaccacae5b16) compares stacked upgrades to new buildings, checks naval recipients by tier and tests exact AI budgets.
- [53ec90a](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/53ec90a5677f23a12b394604e9c4d855c4d230ae) keeps queue work unscaled. Preview times divide by the same rate as live orders. Test projected upgrades against a different active match and check both human teams independently.
- [818ab72](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/818ab72c6daa85616ece156fb6acb6942e798d9f) preserves the seed stream and food budget when assigning herdables. Compare resource coordinates and quantities, then check survivors at the deadline as well as completed objectives.
- [78660f1](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/78660f1eb80706066250363e5ee13924aec768cc) records Warwolf at launch for direct and ground shots. Compare saved and restored hashes mid-flight. Fix the accuracy roll when testing damage separately from aim.

### 18 December 2026 — Cavalry health and rank

- [48f6752](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/48f67526a12afe71c2ead29f99b615af20c56e54) scales tier health separately from flat research. Verify a wounded rider, a fresh recruit and an older save at each age. Check the enemy's unmodified HP in the same host frame. The Elite helmet and plume use the existing rider animation.

### 18 December 2026 — Byzantine defences and siege tactics

- [cd549ad](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/cd549ad9a1befc1b590dffe841fcfc755599df19) recalculates building HP at each age while preserving damage and foundation progress. Test exact payments and cancellation from the guest seat. When stronger fortifications stopped the Kronburg assault, targeting both flank towers first let two rams survive without changing the scenario or victory checks.

### 18 December 2026 — Siege contact and defence

- [0081904](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/00819040456fc410f01a4fab2acead626efa4524) anchors trample to the nearest point on a building. Test both walls, a nearby unit and a secondary footprint. Separate pierce armour from ram class resistance. Compare ordinary and Elite attacks on a defended Castle.

### 18 December 2026 — Age grants

- [189cd63](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/189cd63a8c60de3fa7549edb442fae453f997fd9) grants free research after scenario setup. Check an Imperial lobby entering an early mission. Compare wounded and fresh infantry after age, tier and ownership changes.
