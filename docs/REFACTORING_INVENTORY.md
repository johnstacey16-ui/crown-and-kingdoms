# Crown & Kingdoms — active refactoring inventory

**5 December ownership update.** The Burmese fleet profiles live in `js/config.js`. `js/simulation-research.js` applies upgrade health deltas, and the existing queue, combat, movement and team-relative projection modules use the profiles. The active controller/transport and graphics owners are listed below. Follow the [roadmap](../ROADMAP.md) for current work.

## Current footprint and ownership

| Area | Current live owner and decision |
|---|---|
| Browser and headless runtime | `index.html` defines the production browser script graph. Run `node scripts/report-repository-inventory.mjs` for live browser/core/headless counts. `scripts/runtime-sources.mjs` is the canonical ordered loader; `scripts/check-game.mjs` and `scripts/audit-runtime-graph.mjs` check all source/offline dependencies. |
| Offline/versioned artwork | `sw.js` owns the versioned shell and artwork installation, `assets/atlas-manifest.json`, painted WebP atlases and generator inputs are ACTIVE. Do not remove or degrade stone, gold, berry, Fish Trap, terrain, building, troop or procedural fallback resources. |
| Engine picture quality and graphics | `js/engine-picture.js` owns Xbox picture presets, crisp-HUD backing scale, adaptive RAF sampling and the gap helper; `js/engine-graphics-benchmark.js` owns FPS/layer diagnostics and the opt-in reproducible test-save generator. `engine.js` owns fixed-step frame scheduling; `js/render-terrain.js` owns painted texture sampling, blends, palette, landmarks, visible chunk LRU and 16 MiB viewport cache; `js/render-resources.js` owns original resource-node/environment rendering, atlas-crop caching and sight-remembered quantities; `js/render-buildings.js` owns painted/procedural building artwork, observed-age construction and damage caches; `js/render-troops.js` owns 50-unit pose, painted-frame LRU and in-match troop painting; `js/render-effects.js` owns projectile artwork, particle emission/draw/lifetime and sprite warm-up; `js/render.js` owns world/fog; `js/render-tint-workspace.js` owns leased overflow pixels; `js/input.js` owns in-match Xbox controls, gesture state, Y/R3 wheels, radial commands, local zoom/haptics and mode dispatch. `js/save.js` owns manual slot discovery, overwrite/delete confirmation and save/load serialization; remap preference saving lives with input. `js/economy.js` owns live/queued population, housing capacity, resource charges and market transactions; `js/civilizations.js` owns the live roster/unique technologies; `js/kingdom.js` owns civilization modifiers, regional training, full research matrices, the `rsOf` selector and villager priorities. Real 50/100/200-unit physical Xbox profiling remains required. |
| Xbox UI rendering | `js/ui.js` owns in-match status/performance HUD, top bar and screen routing; `js/ui-commands.js` owns the original radial, R3 worker-priority, control-group and quick-selection drawing; `js/ui-screens.js` owns title/option, save-slot, campaign/briefing, and shared panel/error drawing. `js/title-battle.js` runs the isolated title siege. `js/ui-civilizations.js` draws the roster and `js/ui-tech-tree.js` lays out the projected or live technology branches. Input dispatch remains in `js/input.js`; `js/input-selection.js` now single-owns Xbox selection state, Y/R3 shortcuts, radial policy, formation and order targeting. The controller menu remains in `js/menus.js`. |
| Simulation and AI | `js/simulation*.js` own tick, stable entity/projectile compaction, combat, victory, logistics, production, research, unit state and separation. `js/ai.js` orchestrates AI; `js/ai-production.js` owns paid training, research and Town Centre growth; `js/ai-policy.js` owns seven personality profiles/army weights and shared technology, research, builder, scouting and hostile-classification policies; `js/ai-economy.js` owns villagers, gathering, farm/build assignment, building repairs and allied resource transfer; `js/ai-defence.js` owns military retreat, villager evacuation, Town Centre protection and allied/local anti-raid orders; `js/ai-maritime.js` owns land/sea merchant escorts, fishing, fleet repairs, damaged-warship disengagement and naval targeting; `js/ai-offence.js` owns siege targeting, opening thresholds, idle-wave recovery, staged waves, economic raids and offensive launch; `js/ai-construction.js` owns placement, walls, docks and resource-site building orders. |
| Acceptance | Use `node scripts/report-repository-inventory.mjs` for live full and focused regression counts. The [roadmap](../ROADMAP.md#starting-position--verify-again-when-beginning-new-work) names the last tested revision for campaigns, seeded AI, Chromium and Xbox software checks. |
| Multiplayer | Authenticated two-human WebRTC preview; `js/network-unit-projection.js` owns team-visible battlefield copies, `js/network-unit-render.js` paints terrain/entities and `js/network-unit-map.js` owns controller/selection UI. WAN, reconnect and hidden-state/security acceptance remain open. |
| Docs | `ROADMAP.md` retains the audited 48-task backlog, `AGENTS.md` the operating constraints, this file the current refactoring inventory. Existing audited snapshots, delivery register and Git history preserve dated evidence; avoid re-copying the same checkpoint prose across these files. |

## Evidence and priorities

Use the [roadmap](../ROADMAP.md#starting-position--verify-again-when-beginning-new-work) for revision-scoped acceptance and current blockers. Earlier renderer and integration checkpoints are in the [archived inventory](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/docs/REFACTORING_INVENTORY.md).

## Refactoring guidance for changes that need it

1. Keep gameplay decisions separated from overloaded engine, AI, renderer and transport files; perform small, byte/behaviour-preserving moves first and cover each by executable regressions. Refactor `js/ai.js`, `engine.js`, `js/render.js`, `multiplayer.js` and `js/network-unit-map.js` by responsibilities, **not bulk rewrites**.
2. Replace brittle source-string and duplicate test harnesses with canonical runtime-owner and behavioural checks. Remove redundant tests **only** when the retained suite proves equivalent coverage.
3. Audit any apparently unused scripts, templates, docs, atlas inputs or legacy adapters against **both** production and headless/offline/build/test graphs. Retain uncertain dependencies; never delete solely by file name or age.
4. Preserve exact Xbox controller defaults, original visual assets, deterministic simulation, current-build saves, authenticated ownership/replay guards, and free-only hosting.
5. Run `node scripts/run-checks.mjs --quick` and `--focused` after code refactors; use `--regression-files`, `--skirmishes`, `--campaigns`, `--browser` and Xbox hardware where available. Keep expensive GitHub workflows weekly/manual, separately gated. Label acceptance VERIFIED/PARTIAL/OPEN with exact SHA.

## Archived detailed change evidence

Older checkpoints were consolidated. Full original documents remain at [the archived revision `ef2a635`](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/ef2a6356692626bd60900a60c9d3e42db94da694) and through Git history; use ROADMAP.md for current work.

## Simulation smoke and cleanup review

Run `node tests/helpers/simulation-groups.mjs` to run the five standalone groups with two workers. The regression runner uses this command and keeps the 19 mission playthroughs separate. To reproduce one group, run e.g. `CK_SMOKE_GROUP=maps node tests/simulation-smoke.test.mjs`. A group cannot be combined with `CK_MISSION`. Direct invocation without selectors still includes all checks and all missions. For serial standalone checks use `CK_SKIP_CAMPAIGN=1 node tests/simulation-smoke.test.mjs`.

| Group | Coverage |
|---|---|
| rules | Hill control, save RNG, upgrades, economy, construction, naval commands, First Hearth |
| ai | 1,200 simulated seconds, defence, siege, relics and farm reseeding |
| maps | Layouts, scenario boot and goals for all 28 missions, events, victory and defeat, ship retargeting |
| war | Skirmish, four-kingdom war, autosave, campaign reload, Town Bell |
| stress | Separation, combat sampling and 2,000-unit mass battle |

### Review candidates only

Snapshot relative to development commit `256ebfc0`. Keep all files and branches pending owner review. Recheck current tips, open PRs, linked evidence and active work before any removal.

- Tests — `tests/campaign-tidewatch-harbour.test.mjs` runs mission 14 inside the standalone suite, duplicating a playthrough in the full mission matrix. Consider sharing the result only when both gates run. Preserve the harbour-specific assertions, the standalone outcome check and the stricter matrix victory requirement.
- Docs — `CLAUDE.md` and `docs/ai/HANDOFF.md` point to the same instructions and roadmap. Retain their entry points and archive link. The AUD register in `docs/audits/2026-10-31-consolidated-audit.md` overlaps `ROADMAP.md`; keep the dated audit as historical evidence and update only the live roadmap.
- Workflows — `game-validation.yml`, `game-regression.yml` and `free-self-hosted-acceptance.yml` share regression commands but differ in triggers and runner access. Consider consolidating repeated setup only. `battlefield-browser.yml` adds HUD probes. Local and live WebRTC and Supabase checks exercise different transports or infrastructure. Keep the branch hygiene guard.
- Branches — always retain `main` and `development`. The table records GitHub comparisons against the pinned development base, excluding newly created work for this review.

| Comparison | Branches | Recommendation |
|---|---|---|
| Zero commits ahead | `feat/menu-scene-reveal`, `feat/menu-vista-detail`, `release/2026-12-22` | First review candidates. All three tips are ancestors of the base. Check release references. |
| Unique commits, no file changes from merge base | `acceptance-2026-11-02-full-suite`, `audit/campaign-19-verification-20261103`, `audit/campaign-acceptance-20261103`, `verify/active-ai-reload-2026-11-02`, `verify/current-ai-skirmishes-2026-11-02` | Check verification records and workflow history before retirement. |
| Unique commits and file changes | `feat/lithuanian-bonuses`, `fix/coastal-campaign-scouting-bot-20261103`, `verify/live-release-2026-12-10`, `work/gameplay-content-completion`, `work/greywatch-siege-verification` | Keep pending individual diffs and owner review. |

Classical preview keeps the same authoritative production, research, movement and damage owners. The three additional faction IDs use a separate solo match pool and curated ancient eligibility; medieval restriction tables and peer room admission remain independently bounded.
