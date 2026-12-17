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

### 2026-12-11 — Rate-adjusted objective progress
- **Commit and test evidence:** `0220410e73c1` — 659 locally available Node regression cases passed, including actual research, diplomacy, rival objective timers, ETA ordering and save/load; hosted quick/focused validation required before integration.
- **Reusable method:** Store accumulated objective progress in canonical units and derive future progress and remaining time from one live rate. Do not retroactively rewrite earned progress when research or diplomacy changes; rank visible countdowns by ETA rather than raw progress.
- **Remaining limitations:** balance, original art, full campaign/browser and physical Xbox acceptance are separate gates.

### 15 December 2026 — Seeded terrain relief ([5f8a3d7](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/5f8a3d794059de87f6325bc8e37dfc542ac47ab9))

- **Reusable method** — Derive a separate random stream from the map generator state. Taper ridges around protected land and water with two distance sweeps. Bake slope lighting into the terrain cache and reuse the same painter at fallback zoom.
- **Evidence** — Eleven headless elevation checks passed, including save validation, multiplayer checkpoint changes, opposing slope lighting and cache reuse at both densities.
- **Open work** — Verify painted slopes in a browser and on physical Xbox. Vertical projection requires matching changes to picking, fog and object placement.

### 15 December 2026 — Projected slopes ([935ec90](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/935ec903ffb91d13448f66afd9b675fe5cc830a9))

- **Reusable method** — Average adjacent elevation samples at shared corners. Split each textured diamond on the same diagonal used for object heights. Invert screen coordinates along the equal-X/Y axis and check tile boundaries through several zoom levels.
- **Evidence** — 352 local targeted checks passed including slope transforms, cursor round trips, fog and cache suites. This validates geometry in the headless harness. Browser seams, Xbox memory and physical controller acceptance remain open.

### 15 December 2026 — Imperial building cutouts ([e304310](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/e304310eaef20e0409088f041f31461d0a8de3c2))

- The new Caravanserai and Bombard Tower complete 30 painted base buildings. Pack native transparent cutouts with margin, preserve footprint anchors and suppress redundant shared age flags on these Imperial-only paintings.
- Checked game-scale rendering in two team colours on a local canvas and four-team frame resolution, fallback and geometry in the building suite. Dedicated construction and destruction sheets, regional architecture, live browser and physical Xbox review remain open.

### 15 December 2026 — Movement and activity coverage ([d798630](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/d798630db7e05b81c1b75d545bd60f0d53bfbf3a))

- All eight remaining base types now have original walk/travel and action frames. The catalogue covers 93 playable kinds with 90 painted base sheets, including the existing three Galley aliases.
- Check transparency before packing, reject incomplete poses, align the activity event to the authored contact pose, then compare native anchors at game scale across teams. The solo and team-map renderers retain distinct upgraded hulls.
- Eight native 16-pose source checks, a four-team canvas sample and 369 targeted checks passed locally. Independent directions, bespoke deaths, dedicated upgraded ship paintings, browser playback and console memory remain open.

### 15–16 December 2026 — Villager jobs, animation and profiling
[Archived notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/05b501a34a39890b78ea59a3902d22f4987908eb/.github/skills/browser-rts-game-dev/references/journal.md)

- Preserve existing sheet pixels when adding jobs. Drive contact effects from the resolved pose clock and hide cargo only when basket art resolves. Check silhouettes in both projections.
- Retire derived copies after draw batches. Compare routes and replay outcomes before timing. Separate simulation ticks, browser RAF intervals and device FPS.

### 17 December 2026 — Terrain, startup and title siege
[Terrain notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/ffc596b8e61b42a5c7721678f4f29f5ac21ae330/.github/skills/browser-rts-game-dev/references/journal.md) cover fog sampling, targeting and sprite readback.
- [db7048b](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/db7048bebb032ed44bdf21dafb5e76804858dcd8) assigns workers after sight. Separate AI delivery lanes from player bounds. Test corner walls through the stick and pathfinder. Keep title choreography outside simulation and compare fog against matching compositing paths.

### 17 December 2026 — Starting economies

- [1ab0e41](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/1ab0e41f7df57f33796229ed68225aedf8ce3acf) distinguishes a new world from an old save with missing settings. Test the sixth worker's stone deposit and the first farm payment. Check each human team's orders before hashing an online start because identical peer hashes alone can hide asymmetric automation.
- [07d62a3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/07d62a30f01049ce627e3b74a557460390f66df9) uses player controls to reserve wood for siege production. Preserve mission goals, deadlines and starting stock while testing alternate openings.
