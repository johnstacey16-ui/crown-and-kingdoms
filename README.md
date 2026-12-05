# Crown & Kingdoms

**[Play the game](https://crown-and-kingdoms.vercel.app/)** · **[Current roadmap + new-chat development handover](ROADMAP.md)** · **[Xbox controls](XBOX_CONTROLLER_PARITY.md)** · **[Independent audit](docs/audits/2026-10-31-consolidated-audit.md)**

An original, controller-first medieval real-time strategy game built for **Microsoft Edge on Xbox Series S**. Its end goal is complete functional-category parity with *Age of Empires II: Definitive Edition* on Xbox Series X, including all Xbox-available gameplay DLC. **The full game is not finished or accepted on Xbox hardware.**

**Current status.** Production is the 5 December release at [`ff73bab`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/ff73bab5ed8d00d17609961eababe157b93651d4). Development adds the Burmese relic minimap bonus, Arambai overhaul, Hulk → War Hulk → Carrack line and shared Burmese Dock upgrades. See [the roadmap’s build status](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) for the latest verification and pending work.

**Development workflow.** Use [`development`](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/development) for source work. `main` is the production branch. The free-only [release policy](docs/VERCEL_RELEASES.md) requires an intentional `[deploy]` release and disables automatic Vercel previews from other branches.

**Project references.** The [roadmap](ROADMAP.md) owns priorities and acceptance. The [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) expands the 43-civilization and system backlog. The [architecture inventory](docs/REFACTORING_INVENTORY.md) names runtime owners. The [graphics inventory](docs/graphics-inventory.json), [building and unit art checklist](docs/GRAPHICS_OVERHAUL_CHECKLIST.md) and [build journal](.github/skills/browser-rts-game-dev/references/journal.md) track original assets and implementation evidence.

**Current tree inventory:** 293 standalone regression files, 65 production browser scripts, 50 core scripts, 46 headless scripts and 43 Markdown documents.

**Series S sustained-battle evidence (2 Nov 2026, owner hardware):** After about 15 minutes without the previous crash, the 4-team battle was at **9 FPS / 116.8 ms RAF**, **372 total / 131 rendered units**, **238 total / 20 rendered buildings**, and **2160×1063 backing pixels at 100% scale**. Profiling showed **SIM 11.4 ms, DRAW 52.1 ms, WORLD 48.8 ms, UNIT 44.1 ms, LOOP 70.1 ms, GAP 46.7 ms**. This confirms a large visible-troop render bottleneck, not hardware acceptance. Latest fix retains native frame quality and uses a direct draw for forward-facing motion frames; the FPS HUD now exposes team-tint cache hit/create/evict counts and cropped-frame usage. **FPS improvement is unmeasured until the same Xbox scene is retested.**

**Xbox Series S test scene:** From the title screen, highlight **Xbox FPS Test**, use **D-pad Left/Right** to choose **50, 100 or 200 total units**, and press **A**. The same two-settlement scene uses original painted artwork, displays unit count/FPS and supports the pause-menu pixel and layer benchmarks. Only a separate reserved test-save key is used; normal manual/autosaves are untouched. Record actual Series S Edge FPS and frame time for all three loads; desktop Chromium or simulated Node results are not console evidence.

**Repeatable 200-unit movement probe:** `node scripts/stress-200.mjs --ticks=2400` prints route/pathfinding, wall-crossing, movement completion and Node timing metrics. The narrow artificial corridor is not an Xbox hardware benchmark.

**Live audit counts:** `node scripts/report-repository-inventory.mjs` generates current numbers from the checked-out tree. The focused regression validates the README snapshot whenever source or tests are added.

**Professional quality and release gates:** [professional acceptance playbook](docs/PROFESSIONAL_QUALITY.md) and read-only `node scripts/professional-readiness.mjs` inventory distinguish source coverage from human, Xbox, multiplayer and production acceptance. [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md).

## What exists

- **Solo RTS:** resource gathering, ages, buildings, troops, combat, AI skirmishes, naval units, monks/relics, formations, diplomacy, victory modes, manual saves and autosaves. Blocked training reports the needed House count or the configured population limit. Numeric and feature parity are incomplete.
- **Civilizations:** 43 partial playable factions (stable IDs 0–42), including Armenian Composite Bowman/Warrior Priest and extra Galley arrows, plus Georgian Monaspa, elevated defence, team repair savings, regeneration, Castle technologies and population rules alongside Roman, Sicilian, Polish, Bohemian, Dravidian, Bengali and Gurjara systems. Runtime inventory: **88 unit definitions** (85 non-defence identities, including Ratha's alternate mode, plus 3 defence proxies), **28 buildings** and **217 technologies**. The graphics ledger has 85 painted animated unit kinds, forty-five dedicated Elite sheets (all 43 current main unique-unit kinds plus melee Ratha and dismounted Konnik) and 28 painted building bases; procedural fallback remains available on image failure. Mule Cart has eight walking/wheel poses in two authored facings plus its parked base; full directional/state graphics, remaining Elite art and complete DLC parity remain unfinished. Full reference-rules accuracy, dedicated Elite/independent direction/death art, full CI/gameplay, WAN multiplayer and physical Xbox Series S acceptance remain **PARTIAL/UNVERIFIED**.
- **Campaigns:** 19 original missions. [Design quality review of all 19 scenarios](docs/verification/campaign-design-review-2026-11-08.json) distinguishes promising foundations, thin stages and unresolved defeats; these are not yet handcrafted AoE II: DE-quality campaigns. The [5 November isolated playthrough record](docs/verification/campaign-2026-11-05.json) has **14 scripted victories, 5 scripted-player defeats and 0 timeouts** with mission seeds, unfinished objectives and defeat causes. Starting armies now retain all declared troops for both kingdoms when the Town Centre perimeter is full. The scripted construction helper now pays for completed prerequisites through the live player building rules, and idle relic carriers can be sent to a completed owned Monastery. These are not 19 victories or proof of human/Xbox completion.
- **Graphics:** original painted terrain, resources (including **stone, gold and berries**), buildings, construction/damage/fire/projectiles and painted movement/attack art for **85 of 93 playable unit kinds**. Independent directional/death/work frames, regional architecture and DLC art remain open. See [graphics checklist](docs/GRAPHICS_OVERHAUL_CHECKLIST.md).
- **Audio:** original procedural Web Audio sound/music with spatial effects. Complete audio quality and event coverage have not been accepted.
- **Controller:** solo and the preview support the shared selection and map gestures listed in the [Xbox controller contract](XBOX_CONTROLLER_PARITY.md). Solo has the R3 villager-priority wheel. The preview adds contextual Y production shortcuts, Find, the Technology Tree, local navigation waypoints, and minimap filters and flares. Physical Xbox control and performance coverage remains open.
- **Multiplayer:** authenticated **two-human battlefield preview** with direct WebRTC and guarded commands. Reconnect, restrictive NAT fallback, independent-network full-match acceptance and more seats remain open.

These are status descriptions, **not release claims**. [ROADMAP.md](ROADMAP.md) is the active 48-task completion ledger. Earlier dated implementation milestones belong in the [historical evidence index](docs/HISTORY.md), not the current project status.

**Development saves:** Until the game reaches its completed release, a new update may make saves from earlier test builds incompatible. The game should still support saves created by its current version and safely reject incompatible files; long-term backward compatibility and migrations will be finalised at release. Start a new game or regenerate a test save after a breaking development change.

## Play and multiplayer preview

The public game is hosted **only on Vercel** under the free-only policy. Railway and Docker are **not approved or needed for deployment**, and their retired setup must not be reactivated. The local Node relay remains solely as a browser/security test harness, not a production host. Removing deployment files does not terminate any historical external service or revoke account credentials. Read [FREE_HOSTING.md](FREE_HOSTING.md) before infrastructure changes.

For multiplayer, choose **Multiplayer → Two-player battlefield preview**; the host creates a private invitation, the guest pastes it to join, and the host verifies the map before starting. Menu opens local options without pausing the online game. LB gives eight local control-group slots and RB opens the expanded minimap. Invitation text entry still needs controller-only UX work. Not all networks can establish direct connections.

## Local development and checks

Serve the repository root using a static HTTP server and open `index.html` with a connected gamepad. The browser uses classic scripts in a deliberate load order: changing source paths requires coordinated `index.html`, `sw.js`, cache/asset manifest and regression updates.

Use **Node.js 22** for checks on Windows, macOS or Linux. These commands run locally and do not require GitHub Actions or paid infrastructure:

```sh
node scripts/run-checks.mjs                    # Five quick source/asset gates
node scripts/run-checks.mjs --focused          # The fast hosted Node --test selection
node scripts/run-checks.mjs --regression-files # All standalone regression files (current inventory above)
node scripts/run-checks.mjs --stability        # Bounded 30-minute lifecycle soak, three seeds/maps
node scripts/run-checks.mjs --skirmishes       # Three seeded production-AI matches
node scripts/run-checks.mjs --campaigns        # 19 individually isolated missions
node scripts/run-checks.mjs --browser-profile  # Manual matched zoom/CPU profile + live audio runs
node scripts/run-checks.mjs --xbox-contracts   # Xbox controller/graphics software checks
node scripts/run-checks.mjs --regressions      # Quick gates + every standalone test
node scripts/run-checks.mjs --full             # Quick, all regressions, AI, campaigns and lifecycle soak
```

The single runner continues after individual failures, preserves isolated scenario processes, and writes grouped logs and a GitHub Actions summary. The full suite can take substantially longer. Chromium requires the workflow's pinned Playwright installation (`playwright@1.56.1` and Chromium); after installing it, use `node scripts/run-checks.mjs --browser` for both art and multiplayer-layout checks. The optional private Windows runner uses the same commands. **Xbox software contracts are not a physical Xbox Series S Edge FPS/controller test**, and these commands do not establish independent-network multiplayer acceptance.

**Verified development baseline.** [`9c52b01`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/9c52b01aa951568e3353c5c5f43d440fc1435ad9) passed 293 standalone regression files, three seeded skirmishes, 19 scripted campaign wins, two Chromium checks, eight Xbox software checks and [GitHub validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/47489496519). The full 293-file suite also passed on [`787620a`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/787620a2d5f4b68e23c2b1ee901afa7e9cf6cf4c) with the shared warship change. The focused plan covers 287 standalone files. Physical Series S acceptance and an independent-network game to natural victory still need direct evidence.

## Where to work

| Files | Purpose |
|---|---|
| `index.html`, `styles.css`, `engine.js`, `js/` | Browser startup, gameplay, input, simulation, AI and rendering |
| `assets/` | Original art atlases, sources, manifests and revisions |
| `sw.js`, `persistence.js`, `js/save.js` | Offline shell/cache and save integrity |
| `multiplayer.js`, `js/network-*.js`, `server/` | Existing preview, compatibility paths, transport and verification — **not automatically obsolete** |
| `scripts/`, `tests/`, `.github/workflows/` | Generation, validation, game and browser tests |
| [AGENTS.md](AGENTS.md) | Development rules: work on `development`, preserve Xbox controls, safeguards and free hosting |
| [ROADMAP.md](ROADMAP.md) | **Current** tasks and acceptance criteria |
| [XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md](XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md) | Complete Xbox gameplay, DLC and multiplayer requirements |
| [docs/HISTORY.md](docs/HISTORY.md) | Archived evidence, dated journals and historic `CK-###` identifiers |

The [older AoE II journal](docs/HISTORY.md#retired-implementation-journals), graphics history and prior CI/deployment notes are historical evidence, **not active instructions**. Git history retains superseded prose. Do not bulk-delete legacy-looking runtime, artwork, save, security, network or test files without proving them unused and running the relevant regression checks.


**Xbox large battle save:** Select **Large Battle Test Save** on the title screen and press **A**. It prepares a reproducible four-kingdom battlefield with **372 real units, 238 completed buildings** and opposing armies staged near the map centre with saved attack orders. The game opens **paused**, so choose **Resume** when you want the fighting to begin. Performance HUD is enabled and normal manual/autosave slots are not touched; the test uses the reserved `ck_series_s_prebattle_fixture_v1` key. The battle is regenerated from the same seed when selected again; it is not a replacement for your campaign or ordinary saves. Check sustained FPS/unit rendering after resuming on physical Xbox Series S Edge.
