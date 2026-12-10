# Crown & Kingdoms — active roadmap and new-chat handover

**Status refreshed 7 December 2026.** This is the active execution plan. The original 48 `AUD-###` tasks and their acceptance requirements remain below. [AGENTS.md](AGENTS.md) holds operating rules, [the completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) expands the content scope, and [the architecture inventory](docs/REFACTORING_INVENTORY.md) names owners. [Historical register](docs/HISTORY.md#retired-implementation-journals) · [Unabridged checkpoint](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/ef2a6356692626bd60900a60c9d3e42db94da694)

**Professional quality criteria:** [docs/PROFESSIONAL_QUALITY.md](docs/PROFESSIONAL_QUALITY.md) contains human Xbox, gameplay feel/balance, accessibility, security, original sprite, production and multiplayer quality gates. `node scripts/professional-readiness.mjs` reports verifiable source counts only; this is not a second backlog.

## Owner-directed completion priority — 10 November 2026

**Finish the game, not endless micro-polish.** Prioritize (1) the shared technology-tree foundation, (2) completion of all existing 43 partial civilizations, (3) missing Xbox-available base/DLC civilizations and distinct rulesets, then (4) full gameplay, AI, naval, original campaigns, multiplayer, art/audio and Xbox systems, in overlapping tested batches. See the detailed [full-game completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md). Old **personal saves** need no backward compatibility; current-build save/load and automated save tests do. Keep the existing P0–P4 safety, testing, free-tier and opt-in release gates intact.

## Starting position — verify again when beginning new work

| Area | Latest recorded position |
| --- | --- |
| Production | [`ff7b69e`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/ff7b69e8b24cf7451e3235872dcf025e0134232a) is the live 7 December release. The public shell, service worker and selected runtime and art files matched the release. GitHub reported Vercel success. [Release procedure](docs/VERCEL_RELEASES.md) |
| Development | [PR #204](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/204) adds shore fishing to skirmishes and verifies the remaining Dravidian bonuses. This release also includes Urumi and Thirisadai combat, Vietnamese economy and Portuguese siege updates, and Turkish gunpowder and naval updates. [PR #206](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/206) merged the Bengali gameplay batch into development. [PR #207](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/207) updated Gurjara Mill income and Camel Scout stats. [PR #208](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/208) added Castle Age scout promotion and Shrivamsha ranks. [PR #209](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/209) updated Roman infantry and cavalry. [PR #210](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/210) corrected Roman naval armour, Ballistas and Scorpion bonuses. [PR #211](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/211) updated Armenian combat and healing. [PR #212](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/212) wired Warrior Priest relic orders and checked Armenian Mule Cart bonuses. [PR #213](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/213) updated Georgian formation, regeneration and tower combat. [PR #214](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/214) corrected Aznauri Cavalry and verified Georgian economy and defence. [PR #215](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/215) added free Bulgarian Militia ranks, pricing and Bagains armour. [PR #216](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/216) updated the Konnik, Krepost and Stirrups. [PR #217](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/217) implemented Tatar livestock, age grants, elevation damage and sight. [Civilization checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) |
| Software evidence | Candidate [`cb397d6`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/cb397d638bcc9bb24050d53ccd8be5a0033122e8) passed 293 standalone regression files, three seeded AI scenarios, 19 campaign simulations, two Chromium checks and eight Xbox software checks. [Release CI](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/47801261848) |
| Scope and art | **43** partial civilizations, **19** original missions, **85/93** painted unit bases and movement/attack sheets, and **28/30** painted building bases. [Content checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) · [Graphics inventory](docs/graphics-inventory.json) |
| Xbox Series S | Physical acceptance is open. Earlier reported readings of roughly 9 FPS in the 372-unit scene and 5 FPS at startup are dated observations. Reproduce the same scene and settings before comparing builds. [Graphics acceptance](GRAPHICS_ACCEPTANCE.md) |
| Multiplayer | Authenticated two-human preview has local controller and replay coverage. Native WebRTC browser results apply to their tested revisions. Independent-network full-match, reconnect, restrictive NAT fallback and physical Xbox acceptance remain open. [Transport history](FREE_HOSTING.md) |

## Implementation order for the next conversation

The owner approves autonomous work on `development` with GitHub CI; merge accepted work into production `main` only for an explicit tested `[deploy]` release. `vercel.json` disables automatic `development` previews. **Prioritize full-game content completion** over cleanup. Keep VERIFIED / PARTIAL / UNVERIFIED status accurate. See [controlled releases](docs/VERCEL_RELEASES.md).

**Current content:** Imperial Bombard Towers have shared University research, construction and combat. Turks pay half for the research and gain +2 range from Artillery. Koreans receive the unlock after Chemistry. The building has original procedural art.

Portuguese Arquebus leads moving targets and speeds eligible projectiles, including Bombard Tower shots, at the corrected Castle price and research time.

Caravels use the revised Dock price, ranks and naval counters, and fire through hostile units in a line.

Organ Guns use revised Castle production and six- or seven-pellet volleys with per-pellet impacts.

Feitorias use their own armour, University durability upgrades and paid gold-and-stone repairs.

Vietnamese minimaps mark enemy starting Town Centres. Vietnamese and allied kingdoms can research Imperial Skirmisher after Elite Skirmisher.

Vietnamese economic upgrades use no wood and research twice as fast. Rattan Archer ranks and free Imperial Conscription use the updated rules.

Chatras grants Battle Elephants 100 HP at its revised Castle price. Paper Money earns gold while lumberjacks chop, and Vietnamese fishing upgrades now affect live ships.

The Battle Elephant line has updated production, building counters and trample. Dravidians can train the base rank. The Elite rank has an original armour accent.

Dravidian Medical Corps covers all modelled elephant types. Wootz Steel preserves the armour of ships, siege and structures.

Urumi ranks have updated production and charged strikes. The Dravidian siege wood discount includes Castle-trained Trebuchets.

Thirisadai trains as a single Imperial Age warship and fires one main arrow and four light arrows.

Dravidian shore fishermen and Fishing Ships deliver larger catches. New skirmish maps generate shore fish. Live tests cover faster ranged volleys, paid Barracks research and allied Dock population.

Bengali Rathas use distinct melee and ranged attacks with shared armour and health across stances. Castle queues use 24 seconds for the base unit and 18 for Elite. Paiks applies to both stances and all modelled elephant types. Melee Rathas deal 20% trample within half a tile, and Bengali melee cavalry gain +2 damage against the Skirmisher line.

Bengali ships recover 15 HP per minute. The elephant counter and conversion bonuses cover all four modelled elephant types, and Monks get +3 melee and pierce armour. Trade Cart and allied Trade Cog deliveries have live coverage for the 10% food bonus.

Gurjara skirmish starts have two 175-food forage bushes. Their Mills calculate diminishing livestock income using the kingdom’s total stored food, and Camel Scouts train in 22 base seconds and gain attack, speed and sight in Feudal Age.

Gurjara Camel Scouts become Camel Riders at Castle Age, and paid Scout queues deliver the promoted unit. The Imperial Stable offers Elite Shrivamsha Rider research. Direct projectile shields recover over 20 seconds for both ranks. The Gurjara team bonus covers all modelled camels and elephants.

Roman Legionaries use revised Barracks research, production and counters. Centurion ranks use corrected health and armour. Both auras speed attacks by 20%, with stronger movement and wider range at Elite. Comitatenses training and charge timing have paid-research, save and multiplayer checksum coverage.

Roman Ballistas speeds Scorpion attacks and adds two Galley attack points. Galley and Dromon armour bonuses stay at one point per class. Both Scorpion ranks use the half-gold price and allies share the reduced minimum range while allied.

Armenian Composite Bowman ranks use their revised Castle costs, training times and armour bypass against eligible land units. Warrior Priests heal one friendly unit at a time, and Fereters doubles the rate and adds 30 infantry HP outside the Spearman line.

Armenian Warrior Priests can collect and deposit relics through solo and authenticated multiplayer orders. Destroyed Fortified Churches drop their relics at the building centre, and rebuilding does not repeat the first-Church grant. Paid Mule Cart research has live gathering checks for Armenian wood and mining bonuses.

Georgian Monaspas gain one attack per seven owned Monaspas or Knights within 15 tiles, capped at four and shown in the unit panel. Mounted regeneration includes Scouts, Knights and mounted archers. Svan Towers uses its revised research cost and the Watch Tower line fires through enemy units along its shot path.

Georgian starts, high-ground defence, the Fortified Church work aura and allied repair costs have live regression coverage. Paid Aznauri Cavalry takes 45 seconds and cuts all mounted unit population costs by 20%. Training reserves the fractional cost and rechecks housing before releasing each unit.

Bulgarian Militia advance automatically through Two-Handed Swordsman and retain their wounds. Blacksmith and Siege Workshop research uses half food, and additional Town Centres use half stone. Bagains adds five melee armour after 40 seconds of Imperial Castle research.

Bulgarian Kreposts are available in both construction menus for 350 stone. They train Konniks, can research their Elite rank and add 20 population capacity. A fallen Konnik reserves its slot until the infantry form rises three seconds later. Stirrups cuts the attack interval of the Scout, Knight and mounted Konnik lines by one quarter.

Tatars receive two herdable sheep when a new Town Centre finishes in Castle Age or later. A Tatar Villager's first harvest increases the livestock's remaining food by 50% once. Thumb Ring and Parthian Tactics unlock automatically, the high-ground damage bonus uses the ranged launch tile, and the allied mounted-archer sight bonus follows diplomacy.

Tatar Keshik ranks use current Castle production and gain gold while actively fighting hostile units. Silk Armour covers Scout Cavalry, Steppe Lancers and eligible mounted archers. Timurid Siegecraft extends Trebuchet range, and Flaming Camels train from Imperial Age Siege Workshops. Legacy paid Castle queues still complete after a reload.

**Next content batch:** Verify the Cuman Feudal Town Centre, Feudal Siege Workshop, age-based cavalry speed and allied palisades.

### P0 — deployed revision, remaining correctness, and acceptance

**Release cadence:** About one tested release per week when ready. The owner can issue `https://github.com/johnstacey16-ui/crown-and-kingdoms deploy` to authorize testing, fixing and one expected-head `[deploy]` release on `main` after code gates pass. **Vercel usage/storage, billing, deployment and rollback monitoring are owner-managed**, not agent release gates; report observed public/GitHub deployment evidence without claiming unverified Ready status. Never buy resources or deploy with failing tests.

1. **Maintain release evidence.** The 7 December release is verified above. Run the full software acceptance suite on the next release candidate, and verify the new public revision after an intentional release. The owner monitors Vercel usage and billing together with rollback readiness.
2. **Extend crash recovery coverage without repeating fixed defects.** Missing `TE[s[0].rs.k]` research HUD and the King-mode `tc` guard were addressed in [PR #67](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/67); the #61 menu normalizer and #63 failure capture also remain. Investigate any newly reproducible empty-selection dereference before changing input, and extend behavioural full-draw/error recovery tests rather than duplicate source-text assertions.
3. **Complete controller/menu help and physical checks without remapping gameplay.** The existing behavioural `menu-screen-ui-extraction` regression verifies Start/Menu back in setup/options/slots/campaign/briefing; check actual Xbox Edge behavior before claiming hardware acceptance. Initial left-stick guidance (LS pans camera, A selects at centre), expanded-minimap-only `Cursor speed` help and objectives RB-close hints have software coverage. **Small-minimap A diamond containment was corrected on 9 November 2026**: only a press inside the visible diamond navigates, while its transparent corners and surrounding HUD retain ordinary A world selection. The Xbox controller contract now verifies both paths. Physical Series S menu, focus and controller acceptance remains open.
4. **Keep all 19 scripted campaign wins green.** Human/controller playthroughs, optional Causeway objectives, escort/delivery goals and scenario variety remain open. Preserve the required natural victory conditions.
5. **Long-match stability acceptance (PARTIAL):** `node scripts/run-checks.mjs --stability` now runs three deterministic 30-minute destruction/cache fixtures plus a 45-second quiet tail, reloads at 15/30 minutes, and checks dead-entity removal, rubble/effect/particle cleanup, corpse cap and sprite pixel-budget accounting. It uses production lifecycle code with AI disabled in the fixture; it is not a natural match, browser heap measurement or Xbox benchmark. The existing weekly/manual regression job runs it with a three-minute process deadline; fast per-push validation is unchanged. Alternate production-AI seeds, real browser memory growth and physical Xbox extended play remain open.

6. **Vercel account monitoring (OWNER-MANAGED, not a deployment gate for this agent):** The owner checks free-plan transfer/storage, billing, Vercel deployment readiness and rollback directly. Historical 9 Nov measurements (28.65 GB Crown & Kingdoms transfer; 12.23/10 GB deployment storage) are **not current facts**. Agents retain the free-only/no-paid-services rule, versioned offline art and `[deploy]` gate, but must not query Vercel usage/project APIs or block accepted releases solely because those APIs are inaccessible. Use bounded public/GitHub verification where possible and label unverified deployment status honestly.

### P1 — measured Xbox rendering performance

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
3. **Civilizations PARTIAL (43):** `91c4bbec` repairs Cataphract class armour (12 base/16 Elite) and combines counters before resistance, with host and reload coverage. Prior technology repairs remain. Continue full class tables, obsolete techs, regional units, team bonuses, architecture and faction/version reconciliation; see [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md).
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
3. Implement a coherent batch, add/adjust **behavioural** regressions (prefer editing existing test files), run appropriate checks, land tested work on `development`; report commits, tests, and deployment **separately**.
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

1. **P0: Evidence and correctness (AUD-001–007).** Diagnose hosted Actions pre-step failures. Correct the First Hearth X-versus-A gathering guidance, apply civilization starting HP bonuses correctly, reproduce/fix gamepad refocus edge cases, record the first physical Xbox Series S baseline and establish a current Xbox reference/status matrix.
2. **P1: Controllers, independent multiplayer and data core (AUD-008–021).** R3 priorities, X context, View, LT waypoints, RT/LB sectors, accessible invite UI; prove one normal 1v1 win across separate networks; define lockstep fog threat model, packet loss/rejoin, Auth and quota failures; build validated per-civ, per-tech and regional-unit content schemas. Profile 50/150/200 and 800 mixed-unit scenes *before* a renderer rewrite.
3. **P2: Complete base mechanics (AUD-022–033).** Base civilizations, two unique technologies and restrictions, unit/armor classes, naval/siege, farms/extra Town Centres, AI, elevation/maps, original scenario triggers, complete controller-first tutorial, scalable multiplayer only after stable 1v1.
4. **P2: All DLC mechanics (AUD-034–040).** Lords of the West; Dawn of the Dukes; Dynasties of India; Mountain Royals; Three Kingdoms; Last Chieftains; Viking Sagas; Victors and Vanquished; Return of Rome; Chronicles: Battle for Greece; Chronicles: Alexander the Great. Implement original mechanical equivalents and campaign stories; separate antiquity/Chronicles rulepacks and model regional units/civ reworks.
5. **P2/P3: Art, audio and whole-product acceptance (AUD-041–048).** Original directional/work/death assets, regional building styles, consistent UI and accessibility, new soundtrack, SW/live security, Xbox Series S hardware soak and sign-off. Performance and hardware checks run **continuously**, not only at the end.

## Full 48-task live backlog

`AUD-###` is a new set of audit IDs; existing `CK-###` milestones retain their original meaning. All items below are **OPEN** unless subsequently closed with exact code/test/hardware evidence, and "open" does not imply the underlying system has no implementation.

IDs `AUD-###` are suggestions for the existing master register; **do not overwrite or silently renumber** existing CK tasks.

| ID | Priority | Task and affected files | Acceptance / dependency |
|---|---|---|---|
| AUD-001 | P0 · PARTIAL | Hosted GitHub Actions validation and weekly/manual acceptance | 5 December evidence covers 293 standalone files, three seeded skirmishes, 19 scripted wins, two Chromium checks and eight Xbox software checks. Rerun for the next release candidate. Original pre-step service failure cause remains unconfirmed |
| AUD-002 | P0 · VERIFIED SOURCE | First Hearth A-versus-X gathering tutorial and control handler | First Hearth says A to select and gather and RT for commands; `039221d` executable campaign/controller VM checks match the live A-release handler and reject an X-only substitute. Physical Xbox mission acceptance remains separately OPEN |
| AUD-003 | P0 · PARTIAL | Starting civilisation HP reconciliation: `js/mapgen.js`, `js/entities.js` | `0db7e2b` + 923/923 hosted and later 925/925; initial Indian villager / Byzantine TC HP, repeat application, future production and new-game isolation verified in Node. Full civilisation matrix, save/load and physical Xbox acceptance OPEN |
| AUD-004 | P0 · PARTIAL | Harden Gamepad API focus, blur, visibility and silent disconnects: `js/input.js`, `engine.js` | `2a0f567` and `2a304b5`; 925/925 hosted assertions verify neutral-until-release with focus/tab changes and missing/explicit disconnect events. Real Xbox Edge refocus, radial/menu/placement continuity and controls parity OPEN |
| AUD-005 | P0 | Establish physical Series S baseline, capture saved reproducible scene and HUD | Presets 50/100/200 and 372-unit fixture, measured FPS/draw/sim, Xbox build/Edge version/controller video, no invented performance claims |
| AUD-006 | P0 · VERIFIED SOURCE | Keep the README and server guide current | 5 December public revision, transport scope and current test coverage are recorded. Refresh the roadmap on later releases and material acceptance changes |
| AUD-007 | P0 | Create official reference feature register: data + docs | Every base/DLC/category/console binding has VERIFIED/PARTIAL/MISSING/UNVERIFIED disposition and citation |
| AUD-008 | P1 · PARTIAL | Guard AudioContext resume and UI cue recovery: `js/audio.js` | `c444bdd` + 921/921 hosted focused assertions verify throttling, hidden-tab silence, fresh UI sound and resumed music scheduling; Chromium audible output and Xbox Edge hardware acceptance remain OPEN |
| AUD-009 | P1 | Correct campaign acceptance: `tests/simulation-smoke.test.mjs`, `js/campaign.js` | No timeout/defeat misreported as a human win; each mission has feasible documented controller win path |
| AUD-010 | P1 | R3 priorities UI + worker automation: `js/input.js`, `js/ui.js`, `js/kingdom.js` | Seven presets, manual ratios, farm behavior, cancellation and paid orders match captured reference; Xbox proof |
| AUD-011 | P1 | Contextual X and View notification: `engine.js`, `js/input.js`, `js/ui.js` | No conflict with LB X group assignment; complete context matrix with Xbox evidence |
| AUD-012 | P1 | LT-held categories and waypoint tools: input, minimap and MP map | Exact Xbox gestures and data limits; no incorrect shortcuts |
| AUD-013 | P1 | Exact RT/LB wheel comparison and multiplayer Y build/train: input and network UI | Each official sector/gesture/confirmation available and host-validated, hardware recorded |
| AUD-014 | P1 | Controller-only multiplayer invitation entry: `js/network-lobby.js` | Can create, join and play via Xbox controller with no external keyboard/mouse |
| AUD-015 | P1 | Stabilize 1v1 natural victory over independent networks | One full match to normal terminal result with frame/hash/ACK evidence, no local-loopback substitution |
| AUD-016 | P1 | Define multiplayer fog/anti-cheat threat model | Explicit choice between trust-based full-world peers vs trusted state redaction and free feasibility |
| AUD-017 | P1 | Disconnect/rejoin, timeout, hash mismatch and frame stall protocol | Reconnect if safe; otherwise both clients terminate visibly without divergence; loss injection tests |
| AUD-018 | P1 | Review Auth relay expiry, quotas and NAT failure policy | Proven effect of 2h session on already-connected peers; fail-closed UX; no paid TURN enabled |
| AUD-019 | P1 | Data-driven civ schema and validator: `engine.js`, `js/config.js`, new `data/` | Existing civs unaffected; upgrades, bonuses, unique techs, team/regional units fully expressible |
| AUD-020 | P1 | Current Xbox civ and DLC baseline diff harness | Machine-readable reference version; no false completeness from a name or icon |
| AUD-021 | P1 | Benchmark large-army actual device before renderer redesign | Profile same-kind/mixed scenes and identify CPU, GPU, atlas, GC and path bottlenecks |
| AUD-022 | P2 | Nine missing base civilizations + bonuses and unique units | Each civ can complete a full skirmish; availability, AI, controller and art checks |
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
| AUD-034 | P2 | DLC wave I: Lords of the West + Dawn of the Dukes | Civs, unique buildings/effects, tech trees, AI, original scenarios, Xbox tests |
| AUD-035 | P2 | DLC wave II: Dynasties of India + Mountain Royals | Correct civ split, elephant/regional lines, mountain abilities, architecture, original scenarios |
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
- **Immediate engineering order:** AUD-001 CI; AUD-002 First Hearth prompt; AUD-003 starting civ bonuses; AUD-004 held-button refocus; AUD-006 accurate README and baseline; AUD-005 real Xbox measurements; AUD-007/019/020 data/register scaffolding; AUD-010–018 controller/1v1.
- Label findings **VERIFIED**, **PARTIAL**, **MISSING**, **UNVERIFIED** or **BLOCKED**, with test/commit/source evidence. Do not convert reported bugs into facts without reproduction. Never invent Xbox default bindings; no fixed-point or WebGL overhaul without evidence.
- Update task acceptance/evidence **here** and link exact commits, test runs and dated verification artifacts. Do not append a duplicate implementation journal; the original register is [archived](docs/HISTORY.md). Keep the source audit frozen as a historical evidence snapshot. Keep Xbox/DLC/reference entitlement version pinned and updated when verified.
