# Crown & Kingdoms — active roadmap and new-chat handover

**Start here for project status.** The [current audit](#current-audit) records what was checked and what remains open. The [README inventory](README.md#what-exists) supplies generated counts. The [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) tracks individual mechanics. [AGENTS.md](AGENTS.md) covers workflow. [Historical register](docs/HISTORY.md) · [Unabridged checkpoint](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/ef2a6356692626bd60900a60c9d3e42db94da694)

**Professional quality criteria:** [docs/PROFESSIONAL_QUALITY.md](docs/PROFESSIONAL_QUALITY.md) contains human Xbox, gameplay feel/balance, accessibility, security, original sprite, production and multiplayer quality gates. `node scripts/professional-readiness.mjs` reports verifiable source counts only; this is not a second backlog.

## Owner-directed completion priority — 10 November 2026

**Finish the game, not endless micro-polish.** Prioritize (1) extending the shared technology tree, (2) completion of all existing partial civilizations in the live catalogue, (3) missing Xbox-available base/DLC civilizations and distinct rulesets, then (4) full gameplay, AI, naval, original campaigns, multiplayer, art/audio and Xbox systems, in overlapping tested batches. See the detailed [full-game completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md). Old **personal saves** need no backward compatibility; current-build save/load and automated save tests do. Keep the existing P0–P4 safety, testing, free-tier and opt-in release gates intact.

## Starting position — verify again when beginning new work

| Area | Latest recorded position |
| --- | --- |
| Production | On 17 December the public index, service worker, renderer and combat bonuses matched [main at 05b501a](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/05b501a34a39890b78ea59a3902d22f4987908eb) byte for byte. Chrome reached the title menu. [Release checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/49891039339) cover the candidate for [#247](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/247). |
| Menu and technology tree | [#260](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/260) adds the gallery, linked upgrades and an isolated title siege. [53c462e](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/53c462eb32b7cc8dd69662198cbe592c32335be6) packs 173 portraits together. First gallery draw took about 130 ms locally in Chromium with assets loaded. Rebuild with `node scripts/build-menu-portraits.mjs` after replacing art. Check D-pad travel, legibility, frame pacing and reduced motion on Series S. |
| Development | 30 Dec 2026 (149ae0c1). Run isolated smoke groups with explicit four-team fixtures. Keep cleanup candidates for review. [Ranged volleys](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/f51e7f62c50a3846087e2f8c1931dabbd6efe1a9) passed hosted checks. Siege impact checks now cover lost targets, building footprints and Onager blast tiers. Balance and Xbox checks remain open. |
| 31 Dec content and art checks | [b586faf](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/b586faf086daa8f1b241bc79c061036d170405f8) adds the 51st playable civilization (Varangians). [Browser run 53019619856](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53019619856) passed Settlement and painted-raster diagnostics, then failed an outdated procedural contact-sheet whitelist. Require exact inventoried fallback coverage and test all team/state poses. Native motion sheets, full browser rerun, campaign missions 6/17 and Xbox acceptance remain open. |
| Prior work | [Civilizations, economy, training times and fleet changes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/be0d6a176d33aab65d83ab112eafb852366d77aa/ROADMAP.md#starting-position--verify-again-when-beginning-new-work) |
| Research controls | [e9be3e3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/e9be3e3a9c0f0b3d59490b44a841942b862548f7) adds D-pad research browsing and timers. Verify the details panel on Series S. |
| Opening economy | 30 Dec 2026 (0ba0d48b). Check fresh and saved map choices separately. Medium is 96×96. [1ab0e41](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/1ab0e41f7df57f33796229ed68225aedf8ce3acf) starts solo with Balanced priorities and auto farms. R3 adjusts priorities. Online workers start manual. |
| Previous milestone | [db7048b](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/db7048bebb032ed44bdf21dafb5e76804858dcd8) allows building at map edges. Check worker deposits, audio and title pacing on Series S. |
| Controls | 30 Dec 2026 (7a9af6ea). Recheck available forces at confirmation. Fit multi-line commands without changing buttons. [76a5450](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/76a54509c073d0a22bc37174bbaf6fb6041976e8) added PC input. [29cccb3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/29cccb386fc698e6f7e8e46f3e0c40aa9ff47c3f) added [three guides](README.md#controls). Chromium passed with a simulated Sony pad. Check Series S, Sony pads and online play. |
| Scope and art | See the [validated public source summary](README.md#what-exists), [civilization catalogue](data/civilizations.json), [content checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) and [graphics inventory](docs/graphics-inventory.json). Run `node scripts/professional-readiness.mjs` and `node scripts/check-civilization-catalogue.mjs` for current numeric coverage. Source coverage is not acceptance. |
| Xbox Series S | 30 Dec 2026 (2efe2a97). Use 1× HUD and zoom on fresh profiles. Check the 20px hints from the sofa. Physical acceptance is open. Recheck the earlier 9 FPS at 372 units and 5 FPS at startup with matching settings. [Graphics acceptance](GRAPHICS_ACCEPTANCE.md) |
| Multiplayer | Authenticated two-human preview has local controller and replay coverage. Native WebRTC browser results apply to their tested revisions. Independent-network full-match, reconnect, restrictive NAT fallback and physical Xbox acceptance remain open. [Transport history](FREE_HOSTING.md) |

## Current audit

**10 December 2026.** The table above identifies the audited builds. For a later checkout, record the branch and full commit, inspect changes since that baseline and identify any newer test results. A downloaded snapshot describes only its own revision.

| Area | Evidence | Remaining work |
| --- | --- | --- |
| Solo and campaigns | Economy, combat, saves, diplomacy, AI and original missions run. Scripted wins exercise victory conditions. | Test human difficulty, optional objectives, onboarding and long matches. |
| Civilizations and DLC | 30 Dec 2026 (cce3d9b2). Check rank names and visuals on both peers. Track dedicated art independently. The shared tree and validator run. Portuguese, Burmese and Tatars are playable. Obuch armour loss, Flemish Revolution and Donjon progression have regression coverage. | Finish faction rules, AI use and art. Berbers have Camel Archers and both Castle technologies in [11be341](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/11be34175dbb7e309ae072b73ce0c2de3b8a4538). Malay Docks gain defensive fire through Thalassocracy. Track additional packs and separate rulesets in the checklist. |
| Siege and naval | Rams, Petards, ship combat and transports have working implementations. | Verify upgrades, counters, fleet composition, landings and AI decisions. |
| Controller | Solo includes the R3 worker wheel. The [controller matrix](XBOX_CONTROLLER_PARITY.md) separates solo and preview support. | Check contextual actions, waypoint sequences, readability and input transitions on hardware. |
| Art and sound | 30 Dec 2026 (b5df2061). Scope decoded sheets to the resolved roster and measure both entry and exit. Chromium retained seven title images and 51 for seed 12345 with four kingdoms. The inventory counts painted bases and motion frames. Music and effects have playback logic. | Review directional coverage, work and death animations, regional buildings and audible output. Preserve quality while profiling. |
| Multiplayer | Two-human preview with authenticated commands and replicated simulation. A modified peer may inspect hidden state. | Treat matches as trusted. Test a full independent-network match, reconnect and network loss before expanding seats. |

### Recheck of October findings

The following automated checks passed locally on the audited gameplay revision. Each result covers the named behaviour. Reopen a finding with a reproducer if it returns.

| October finding | Evidence today | Still open |
| --- | --- | --- |
| F-001 tutorial | [Campaign test](tests/campaign-content.test.mjs) checks A to gather and RT for commands. | First-time controller usability |
| F-002 starting health | [Starting bonuses](tests/civilization-starting-bonuses.test.mjs) check initial health, repeat application and later production. | Wider faction and save coverage |
| F-008 held buttons | [Focus tests](tests/gamepad-focus-edges.test.mjs) require neutral input before accepting new presses. | Physical Edge focus, menus and placement |
| F-009 resumed audio | [Suspension tests](tests/audio-suspension.test.mjs) exercise first alert playback and music scheduling. | Listen on target devices |

**Test scope.** The four suites above and the simulation smoke suite passed together locally (54 tests). The gameplay change also passed quick validation and 2,045 focused tests. Runs overlap. Hosted CI on this revision, the complete release suite and physical Xbox acceptance remain unverified here. Earlier CI failures and successes apply to their own revisions.

**How to report progress.** Use separate measures for playable content, registered rules, tested behaviour and hardware acceptance. A catalogue entry or a passing test cannot establish full reference parity. No overall percentage has a validated denominator.

**Next hardware session.** Record the public revision, console/browser version, map, seed or save, camera, settings and unit counts. Capture startup, a small skirmish and the same large battle before and after changes. Record frame pacing, input response, audio after refocus and any crashes against AUD-005/021. Keep content work moving while hardware evidence is pending.

## Implementation order for the next conversation

The owner approves autonomous work on `development` with GitHub CI; merge accepted work into production `main` only for an explicit tested `[deploy]` release. `vercel.json` disables automatic `development` previews. **Prioritize full-game content completion** over cleanup. Keep VERIFIED / PARTIAL / UNVERIFIED status accurate. See [controlled releases](docs/VERCEL_RELEASES.md).

**Integrated content:** The [per-civilization checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) owns current remaining mechanics; the [dated build journal](.github/skills/browser-rts-game-dev/references/journal.md) owns implementation evidence. The [pre-consolidation 7 December progress narrative](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/2c879299ddb9cd94d313bcba8f6ba12722cbb515/ROADMAP.md#implementation-order-for-the-next-conversation) preserves the full prior description. Do not restart implemented content from historical snapshots.

**Next content batch:** Review siege deployment and attack-ground orders. Campaign guidance covers all 19 missions with live counts and timers for 26 goals. Verify readability on Xbox and run seeded AI and campaign matrices before acceptance. Elite Turtle artwork remains open.

### P0 — deployed revision, remaining correctness, and acceptance

**Release cadence:** About one tested release per week when ready. The owner can issue `https://github.com/johnstacey16-ui/crown-and-kingdoms deploy` to authorize testing, fixing and one expected-head `[deploy]` release on `main` after code gates pass. **Vercel usage/storage, billing, deployment and rollback monitoring are owner-managed**, not agent release gates; report observed public/GitHub deployment evidence without claiming unverified Ready status. Never buy resources or deploy with failing tests.

1. **Maintain release evidence.** Run the full software acceptance suite on the next release candidate, and verify the new public revision after an intentional release. The owner monitors Vercel usage and billing together with rollback readiness.
2. **Extend crash recovery coverage without repeating fixed defects.** Missing `TE[s[0].rs.k]` research HUD and the King-mode `tc` guard were addressed in [PR #67](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/67); the #61 menu normalizer and #63 failure capture also remain. Investigate any newly reproducible empty-selection dereference before changing input, and extend behavioural full-draw/error recovery tests rather than duplicate source-text assertions.
3. **Complete controller/menu help and physical checks without remapping gameplay.** The existing behavioural `menu-screen-ui-extraction` regression verifies Start/Menu back in setup/options/slots/campaign/briefing; check actual Xbox Edge behavior before claiming hardware acceptance. Initial left-stick guidance (LS pans camera, A selects at centre), expanded-minimap-only `Cursor speed` help and objectives RB-close hints have software coverage. **Small-minimap A diamond containment was corrected on 9 November 2026**: only a press inside the visible diamond navigates, while its transparent corners and surrounding HUD retain ordinary A world selection. The Xbox controller contract now verifies both paths. Physical Series S menu, focus and controller acceptance remains open.
4. **Keep all 19 scripted campaign wins green.** Human/controller playthroughs, optional Causeway objectives, escort/delivery goals and scenario variety remain open. Preserve the required natural victory conditions.
5. **Long-match stability acceptance (PARTIAL):** `node scripts/run-checks.mjs --stability` now runs three deterministic 30-minute destruction/cache fixtures plus a 45-second quiet tail, reloads at 15/30 minutes, and checks dead-entity removal, rubble/effect/particle cleanup, corpse cap and sprite pixel-budget accounting. It uses production lifecycle code with AI disabled in the fixture; it is not a natural match, browser heap measurement or Xbox benchmark. The existing weekly/manual regression job runs it with a three-minute process deadline; fast per-push validation is unchanged. Alternate production-AI seeds, real browser memory growth and physical Xbox extended play remain open.

6. **Vercel account monitoring (OWNER-MANAGED, not a deployment gate for this agent):** The owner checks free-plan transfer/storage, billing, Vercel deployment readiness and rollback directly. Historical 9 Nov measurements (28.65 GB Crown & Kingdoms transfer; 12.23/10 GB deployment storage) are **not current facts**. Agents retain the free-only/no-paid-services rule, versioned offline art and `[deploy]` gate, but must not query Vercel usage/project APIs or block accepted releases solely because those APIs are inaccessible. Use bounded public/GitHub verification where possible and label unverified deployment status honestly.

### P1 — measured Xbox rendering performance

**16 December 2026.** Run `node --expose-gc scripts/profile-200.mjs --json` for the seeded 200-unit Node simulation. On Node 24.24.0, combat p99 fell from 117.0 to 32.7 ms versus edf41cb across 30 fresh 30-tick samples. 30/900 still exceeded 16 ms. The separate chokepoint test kept identical routes and outcomes but showed no wall-time improvement. Browser timing is available with `CK_PROFILE_200=1 node tests/browser/battlefield-art.mjs` when Playwright is installed.

Xbox starts at native resolution. Reduced picture presets require explicit selection in the pause menu. Benchmark saves keep native scale for comparison. The offline performance HUD shows individual simulation ticks over 16 ms in a rolling 900-tick window. Record this alongside draw time, RAF gaps and context losses on hardware. Physical acceptance remains open.


1. **Confirm the frozen-canvas/RAF pacing diagnostic is live**, then run Full → Frozen full → Flat field → Frozen flat → Full repeat on actual Series S Edge. Also run the layer-isolation benchmark and reproducible 50/100/200-unit test scenes, with comparable camera/scale/picture settings. Record SIM, DRAW, unit/world/fog/FX/UI times, LOOP and residual RAF GAP, FPS, visible/total object counts, pixel scale, assets/cache counters and controller latency.
2. **Startup FPS OPEN:** Series S Original reportedly starts at ~5 FPS. `6950af6b` source sharing passed pixels/software but had zero reuse in the starting view; remove it. Hosted Chromium paused cold/warm draws: ~433/19 ms, not Xbox results. Paused FPS/DRAW/SIM/GAP now live above Resume; preserve picture quality and fixed ticks.
3. **Optimize isolated measured bottlenecks:** eliminate redundant `w2s` for units, prefer explicit per-call output buffers over a globally aliased scratch array, pool/reuse world depth-sort entries where proven, avoid unnecessary descriptor spreads in `assetFrame` with correct invalidation, reuse selection membership for buildings, consider safe particle batching that retains alpha/colour/size, and review per-frame canvas state setting. Recheck visuals and FPS after each small patch.
4. **Bound procedural sprite cache `SPC`** with a pixel-budgeted LRU; review tinted-frame, painted troop, building-damage, terrain and resource cache budgets/hit rates on Xbox without sacrificing stone/gold/berry art, construction or team readability. Keep art manifest and offline cache integrity checks.
5. **Measure autosave blocking:** `JSON.stringify`, `localStorage.setItem` and verification are currently synchronous in RAF about every 60 seconds. Instrument first, then schedule/serialize safely if necessary; `setTimeout(0)` alone does **not** run work off the main thread. Preserve reliable current-version saves and background/foreground handling.
6. **Do not blindly clamp fixed-step accumulator** or skip simulation to hide frame drops; protect 30 Hz deterministic gameplay, replays and network pacing. Any work budget requires dedicated behaviour and timing tests.

### P2 — architecture, testing and controller parity

1. Continue **incremental cleanup**, not a rewrite: the live `CIV` roster/unique technologies are now in `js/civilizations.js`; research availability remains in `js/kingdom.js`. Continue validated data migration, keep `index.html`, `scripts/runtime-sources.mjs`, service-worker/offline graph and browser/headless checks synchronized. Simplify compact code in `render.js`, `js/ui.js`, `js/input*.js`, save and AI in small reviewable PRs.
2. Consolidate confusing ownership (e.g., minimal `js/economy.js`) where tests show a safe boundary. Maintain a **single** active roadmap, compact `AGENTS.md` and refactoring inventory; preserve the 48 `AUD-###` and `CK-###` history. Remove only proven redundant Markdown/tests; increase real runtime/behaviour assertions instead of inflating counts with regex ownership tests.
3. Preserve Xbox reference button behaviour: A/context/box selection, RT radial, LB groups, RB minimap, View objectives, R3 villager priorities, LT modifiers and Y shortcuts. **Group rally** now uses the existing A action on selected production buildings in solo and the authenticated preview. The preview already has military waypoint queues, local navigation markers, Find, contextual Y production, the Technology Tree and expanded minimap controls. Finish multiplayer R3 priorities and remaining wheel/notification coverage, quick chat, remapping, contrast and hold-vs-toggle options. Hardware-verify focus/blur/neutral-until-release, disconnect, controller rumble, sector choices and selection on Xbox Edge.
4. Keep fast PR CI `--quick`/`--focused`, expensive isolated regressions, 3 skirmishes, 19 campaigns and Chromium weekly/manual. Introduce bounded save/network input fuzzing, deterministic replay tests, network concurrency/load and cross-browser behaviour only where they give actual coverage. Do not add expensive new weekly runners for routine tests.

### P3 — full gameplay, AI, civilizations, campaigns, graphics, DLC

1. **Gameplay parity:** verify reference-version economy, trade, gathering, research, counters, siege, armour, elevation, projectiles, formations, monks, garrisons, victory/map/start modes. Preserve Imperial Castle age alternative (`AG[3].single='castle'`); the older audit claim removing it was incorrect.
2. **AI:** paid Town Centre expansion (275 wood/100 stone; 2/3 Castle/Imperial cap) is already implemented and tested; do not repeat. Expand build orders, scouting, defence, siege/monk/naval control, late-game economy, route retries and multi-seed skirmish verification.
3. **Civilizations PARTIAL:** `91c4bbec` repairs Cataphract class armour (12 base/16 Elite) and combines counters before resistance, with host and reload coverage. Prior technology repairs remain. Continue full class tables, obsolete techs, regional units, team bonuses, architecture and faction/version reconciliation; see [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md).
4. **Naval:** all intended vessels and upgrade lines, fleet AI, reliable beach landing, water-map campaigns, Xbox controls and large-fleet performance.
5. **Campaigns:** deepen event/trigger scripting, mission progression, player choices and DLC-style *original* missions; do not copy existing game stories/dialogue.
6. **Art/audio:** complete directional movement/work/combat/death, regional buildings, biomes, construction/damage, HUD/accessibility and original audio. Retain painted resources and test browser/Xbox memory and visuals.
7. **Release acceptance:** full content, economy/combat/AI/campaign/controller/naval/multiplayer, current-build saves, confirmed physical Series S Edge performance/controls and a deliberately verified live deployment. Node-only green tests never imply Xbox acceptance.

### P4 — multiplayer reliability and free-tier security

1. The existing **legacy Supabase marker/presence stack is not full multiplayer**; the advanced authenticated host-authoritative WebRTC/relay two-human preview is opt-in and **not** complete public multiplayer. Verify live connectivity before enabling it by default.
2. Prioritize authenticated match **reconnect/resume** (token/identity lifecycle, bounded missed-frame journal/checkpoint recovery, exact sequence validation and replay rejection). Then address host loss/migration, fallback for restrictive NAT where a genuinely free solution is available, full match to victory, additional player counts, spectators, Xbox in-match commands and chat.
3. Preserve strict command-size/ownership/fog validation, sender SID/role, host authority, private tokens, input hardening and safe Supabase public-key usage; host-authoritative design is **not** server-authoritative anti-cheat. Add adversarial protocol tests and network congestion/packet-loss cases.
4. The documented 100,000-message monthly application relay budget supports roughly **28 minutes** of 30 Hz frame-and-ACK traffic if used continuously; never design mandatory per-frame polling through Supabase RPC. Monitor free-tier messages/egress/Auth and fail closed on limits, no billing or paid TURN. Check WebRTC STUN-only connectivity limits and any off-origin relay security.
5. Deployment/security housekeeping: revision-aware Vercel check, current-run integration tests, service-worker no-secret/no-relay caching rules and bounded job times. Railway and Docker deployment were retired by the owner on 3 November 2026; do not restore them. Retain the local Node HTTP test harness required by browser and security regressions. Any external account/service closure is separate from GitHub file cleanup.

## New-chat launch checklist

1. Read `AGENTS.md` and the starting position above. Inspect the relevant priority and backlog rows, current code and Git status. Use the linked implementation guides and archived evidence only when they concern the task.
2. Address an actionable crash, correctness or acceptance blocker first. Continue the next content batch when those gates are clear. Check the relevant branch and CI evidence. Verify the public production revision after an intentional release.
3. Follow the [completion workflow](AGENTS.md#standing-delivery-instructions). Batch related features, split independent work across the swarm and reuse targeted results. Run quick and focused validation once per integrated revision. Repeat affected tests after changes. Report commits, checks and deployment separately.
4. Do not request approval for routine incremental implementation. Do not authorize payments, paid infrastructure, force-push, protected-content copying or destructive deployment changes without permission.
5. Run: `node scripts/run-checks.mjs --quick`, `--focused`, `--regression-files`, `--skirmishes`, `--campaigns`, `--browser`, `--xbox-contracts` or `--full` as relevant. Headless/browser tests do not substitute for real Series S acceptance.
6. The owner monitors Vercel account usage, billing, readiness and rollback; avoid unnecessary hosted traffic. Do not gate code acceptance on unavailable Vercel project APIs.
7. **Release only after tests pass:** An owner deploy request authorizes a single `[deploy]` commit after required code gates pass. Do not check owner-managed Vercel usage/storage; verify public/GitHub release evidence where available and disclose anything unverifiable.

---

## Non-negotiable end goal

Original browser RTS with **full functional-category parity** for Age of Empires II: Definitive Edition on Xbox Series X, including **all 11 Xbox gameplay DLC families in the 31 October 2026 baseline**; every default Xbox controller action must function on **Xbox Series S Edge** in solo, campaigns, menus and multiplayer. Preserve the existing engine, art and security safeguards. No copied commercial assets, music or protected scenarios. Only confirmed free hosting, no paid upgrades, credits, overages or Railway reactivation; fail closed on quotas.

## Historical November evidence

The [12–17 November checkpoints](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/9c52b01aa951568e3353c5c5f43d440fc1435ad9/ROADMAP.md#12-november-2026--consolidated-five-ai-audit-triage) preserve the original campaign, browser, graphics and AI audit results. The [historical index](docs/HISTORY.md) links older audits and the original `CK-###` register.

## Ordered milestones and gates

1. **P0 evidence and correctness (AUD-001–007).** Check CI for the candidate, retain the tested fixes above, investigate reproduced regressions and collect physical Xbox timings.
2. **P1: Controllers, independent multiplayer and data core (AUD-008–021).** R3 priorities, X context, View, LT waypoints, RT/LB sectors, accessible invite UI; prove one normal 1v1 win across separate networks; define lockstep fog threat model, packet loss/rejoin, Auth and quota failures; build validated per-civ, per-tech and regional-unit content schemas. Profile 50/150/200 and 800 mixed-unit scenes *before* a renderer rewrite.
3. **P2: Complete base mechanics (AUD-022–033).** Base civilizations, two unique technologies and restrictions, unit/armor classes, naval/siege, farms/extra Town Centres, AI, elevation/maps, original scenario triggers, complete controller-first tutorial, scalable multiplayer only after stable 1v1.
4. **P2: All DLC mechanics (AUD-034–040).** Lords of the West; Dawn of the Dukes; Dynasties of India; Mountain Royals; Three Kingdoms; Last Chieftains; Viking Sagas; Victors and Vanquished; Return of Rome; Chronicles: Battle for Greece; Chronicles: Alexander the Great. Implement original mechanical equivalents and campaign stories; separate antiquity/Chronicles rulepacks and model regional units/civ reworks.
5. **P2/P3: Art, audio and whole-product acceptance (AUD-041–048).** Original directional/work/death assets, regional building styles, consistent UI and accessibility, new soundtrack, SW/live security, Xbox Series S hardware soak and sign-off. Performance and hardware checks run **continuously**, not only at the end.

## Full 48-task live backlog

The 48 rows preserve the original audit scope and IDs. Each row describes an acceptance target. An open target can include working code. Use the current audit for tested behaviour and the checklist for specific gaps. The implementation order above governs current work.

IDs `AUD-###` are suggestions for the existing master register; **do not overwrite or silently renumber** existing CK tasks.

| ID | Priority | Task and affected files | Acceptance / dependency |
|---|---|---|---|
| AUD-001 | P0 · PARTIAL | Hosted GitHub Actions validation and weekly/manual acceptance | 5 December evidence covers 293 standalone files, three seeded skirmishes, 19 scripted wins, two Chromium checks and eight Xbox software checks. Rerun for the next release candidate. Original pre-step service failure cause remains unconfirmed |
| AUD-002 | P0 · VERIFIED SOURCE | First Hearth A-versus-X gathering tutorial and control handler | First Hearth says A to select and gather and RT for commands; `039221d` executable campaign/controller VM checks match the live A-release handler and reject an X-only substitute. Physical Xbox mission acceptance remains separately OPEN |
| AUD-003 | P0 · PARTIAL | Starting civilisation HP reconciliation: `js/mapgen.js`, `js/entities.js` | `0db7e2b` + 923/923 hosted and later 925/925; initial Indian villager / Byzantine TC HP, repeat application, future production and new-game isolation verified in Node. Full civilisation matrix, save/load and physical Xbox acceptance OPEN |
| AUD-004 | P0 · PARTIAL | Harden Gamepad API focus, blur, visibility and silent disconnects: `js/input.js`, `engine.js` | `2a0f567` and `2a304b5`; 925/925 hosted assertions verify neutral-until-release with focus/tab changes and missing/explicit disconnect events. Real Xbox Edge refocus, radial/menu/placement continuity and controls parity OPEN |
| AUD-005 | P0 | Establish physical Series S baseline, capture saved reproducible scene and HUD | Presets 50/100/200 and 372-unit fixture, measured FPS/draw/sim, Xbox build/Edge version/controller video, no invented performance claims |
| AUD-006 | P0 · VERIFIED SOURCE | Keep the README and server guide current | Public revision, transport scope and revision-scoped test coverage are recorded above. Refresh the roadmap on later releases and material acceptance changes |
| AUD-007 | P0 | Create official reference feature register: data + docs | Every base/DLC/category/console binding has VERIFIED/PARTIAL/MISSING/UNVERIFIED disposition and citation |
| AUD-008 | P1 · PARTIAL | Guard AudioContext resume and UI cue recovery: `js/audio.js` | `c444bdd` + 921/921 hosted focused assertions verify throttling, hidden-tab silence, fresh UI sound and resumed music scheduling; Chromium audible output and Xbox Edge hardware acceptance remain OPEN |
| AUD-009 | P1 | Correct campaign acceptance: `tests/simulation-smoke.test.mjs`, `js/campaign.js` | No timeout/defeat misreported as a human win; each mission has feasible documented controller win path |
| AUD-010 | P1 · PARTIAL | R3 priorities UI + worker automation: `js/input.js`, `js/ui.js`, `js/kingdom.js` | Seven presets, manual ratios, farm behavior, cancellation and paid orders match captured reference; Xbox proof |
| AUD-011 | P1 | Contextual X and View notification: `engine.js`, `js/input.js`, `js/ui.js` | No conflict with LB X group assignment; complete context matrix with Xbox evidence |
| AUD-012 | P1 | LT-held categories and waypoint tools: input, minimap and MP map | Exact Xbox gestures and data limits; no incorrect shortcuts |
| AUD-013 | P1 | Exact RT/LB wheel comparison and multiplayer Y build/train: input and network UI | Each official sector/gesture/confirmation available and host-validated, hardware recorded |
| AUD-014 | P1 | Controller-only multiplayer invitation entry: `js/network-lobby.js` | Can create, join and play via Xbox controller with no external keyboard/mouse |
| AUD-015 | P1 | Stabilize 1v1 natural victory over independent networks | One full match to normal terminal result with frame/hash/ACK evidence, no local-loopback substitution |
| AUD-016 | P1 | Define multiplayer fog/anti-cheat threat model | Explicit choice between trust-based full-world peers vs trusted state redaction and free feasibility |
| AUD-017 | P1 | Disconnect/rejoin, timeout, hash mismatch and frame stall protocol | Reconnect if safe; otherwise both clients terminate visibly without divergence; loss injection tests |
| AUD-018 | P1 | Review Auth relay expiry, quotas and NAT failure policy | Proven effect of 2h session on already-connected peers; fail-closed UX; no paid TURN enabled |
| AUD-019 | P1 · PARTIAL | Extend the existing civilization catalogue and validator | Existing civs unaffected; upgrades, bonuses, unique techs, team/regional units fully expressible |
| AUD-020 | P1 | Current Xbox civ and DLC baseline diff harness | Machine-readable reference version; no false completeness from a name or icon |
| AUD-021 | P1 | Benchmark large-army actual device before renderer redesign | Profile same-kind/mixed scenes and identify CPU, GPU, atlas, GC and path bottlenecks |
| AUD-022 | P2 · PARTIAL | Base roster completion: reconcile the original nine gaps against the current catalogue and missing-roster checklist; finish remaining civilizations, bonuses and unique units. | Each civ can complete a full skirmish; availability, AI, controller and art checks |
| AUD-023 | P2 | Second unique techs and complete civ restrictions | All effective tech trees, bonuses and age rules reference-diffed |
| AUD-024 | P2 | Full unit and armor-class upgrade trees | Separate tactical behaviour and visuals where needed, tiered cost/effect tests |
| AUD-025 | P2 | Expand naval line and dock tech | Fire/demo/cannon etc, pathing, transport/shore, AI and controller-only victory |
| AUD-026 | P2 | Siege, defensive structures and gates | Ram/siege tower/petard/upgrades, packed trebuchet, gate interaction; tests |
| AUD-027 | P2 | Multiple TCs, boar/sheep, farming and civ economy exceptions | Costs, prerequisites, ownership, auto-economy, pathing and save/load tested |
| AUD-028 | P2 | AI strategy and long-game reliability | AI ages, builds, scouts, spends and attacks; reproducible anti-stall benchmarks |
| AUD-029 | P2 | Map sizes, cliff/elevation and complete fog semantics | Performance + map-validity tests at Xbox reference sizes |
| AUD-030 | P2 | Advanced original scenario engine | Multi-faction triggers, cinematics/event categories, mission choices, controller presentation |
| AUD-031 | P2 | Full controller-first tutorials and accessibility | Every reference control explained accurately; usability-tested TV distances |
| AUD-032 | P2 | 3–4 human rooms after 1v1 proven | Admission/host ordering, scalable architecture and quota stress tests |
| AUD-033 | P2 | More multiplayer settings, diplomacy, replay/spectator where Xbox-supported | Reference comparison; fully controller accessible |
| AUD-034 | P2 · PARTIAL | DLC wave I: Lords of the West + Dawn of the Dukes | Civs, unique buildings/effects, tech trees, AI, original scenarios, Xbox tests |
| AUD-035 | P2 · PARTIAL | DLC wave II: Dynasties of India + Mountain Royals | Correct civ split, elephant/regional lines, mountain abilities, architecture, original scenarios |
| AUD-036 | P2 | DLC wave III: The Three Kingdoms + Last Chieftains + Viking Sagas | Civs, reworks, regional-unit access, original campaigns and UI |
| AUD-037 | P2 | DLC scenarios: Victors and Vanquished | 19 original mechanically equivalent scenario categories with advanced triggers and accessibility |
| AUD-038 | P2 | Separate `Return of Rome` antiquity ruleset | Independent unit/building/age/economy data, AI and original scenarios |
| AUD-039 | P2 | Separate Chronicles pack 1: Battle for Greece | Dedicated systems and campaign, testing distinct from medieval core |
| AUD-040 | P2 | Separate Chronicles pack 2: Alexander the Great | Three civs + 18 original scenario equivalents and campaign progression |
| AUD-041 | P2 | Complete unit direction/work/death/boarding graphics | Consistent scale/anchors/performance, originals, visual acceptance incl. DLC units |
| AUD-042 | P2 | Finish faction/age architecture and building impact/destroy states | Source catalogue, full art and native fallback tests; preserve current resource art |
| AUD-043 | P2 | TV HUD, icons, contrast, graphics preset/performance acceptance | Physical 1080p/TV checks, UI not blurred at 50% field preset |
| AUD-044 | P2 | Original full audio/music production and accessibility | Event matrix completed, bus mixing, no duplicated/late sounds on resume |
| AUD-045 | P2 | Service-worker, actual-origin and offline-upgrade validation | Consistent versions, integrity tests, restore after interrupted installs |
| AUD-046 | P2 | Final security/operational/asset-provenance review | No credentials in logs, free quotas respected, licenses for original assets, no paid dependencies |
| AUD-047 | P3 | Physical Series S whole-game acceptance | Complete solo/skirmish/campaign and MP tests, no keyboard/mouse, long soak |
| AUD-048 | P3 | Whole-product parity sign-off | All official Xbox gameplay categories and DLC rows verified or specifically identified as true platform impossibilities |

## Safe repository cleanup and refactoring sequence

**Avoid bulk deletion and whole-engine rewrites.** The README is now a current-status guide rather than a stack of dated graphic milestones, obsolete Railway play links and old test counts. Historical implementation evidence stays available through the dated register and Git history.

1. Inventory *actual* runtime entries: `index.html` scripts, `sw.js` cache dependencies, art manifests/generator inputs, browser and Node tests, GitHub Actions, Supabase/Node transports and Vercel deployment. Mark each file **active**, **historical**, **unused proven** or **uncertain**.
2. Audit suspected redundant code such as `CIV0` and legacy lobby/transport adapters by searching all runtime/test references and reproducing behavior. `multiplayer.js` is still part of the game shell; do not delete it merely because it includes older room code.
3. Refactor in **small, testable patches**, starting with schema-validated civ/unit/tech definitions, stable module responsibilities, better-structured controller gestures and explicit network adapters. Preserve **current-build** save/load correctness and safe rejection of incompatible older saves, Xbox button defaults, simulation correctness, original assets and free quotas; historical pre-release save migration is not required.
4. Remove old files, script paths or art **only after** dependency proof, replacement/compatibility checks, and updated `index.html`, service worker, generator manifests and tests. Never weaken a test simply to make cleanup pass.
5. Record exact commit and local/hosted CI evidence for every change. Physical Xbox acceptance and complete network matches remain independent gates; pre-step CI failures cannot be called successful runs.

## Working instructions and next steps

- Compare current `development` with production `main`; follow `AGENTS.md`, work on `development`, and verify before releasing.
- Follow the [single implementation order](#implementation-order-for-the-next-conversation). Refresh the audit after material changes or releases. Record the tested revision separately from the public revision and keep historical findings dated.
- Label findings **VERIFIED**, **PARTIAL**, **MISSING**, **UNVERIFIED** or **BLOCKED**, with test/commit/source evidence. Do not convert reported bugs into facts without reproduction. Never invent Xbox default bindings; no fixed-point or WebGL overhaul without evidence.
- Update task acceptance/evidence **here** and link exact commits, test runs and dated verification artifacts. Do not append a duplicate implementation journal; the original register is [archived](docs/HISTORY.md). Keep the source audit frozen as a historical evidence snapshot. Keep Xbox/DLC/reference entitlement version pinned and updated when verified.
