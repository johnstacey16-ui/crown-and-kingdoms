# Crown & Kingdoms

**[Play the game](https://crown-and-kingdoms.vercel.app/)** · **[Current roadmap + new-chat development handover](ROADMAP.md)** · **[Xbox controls](XBOX_CONTROLLER_PARITY.md)** · **[Current audit](ROADMAP.md#current-audit) · [October audit (historical)](docs/audits/2026-10-31-consolidated-audit.md)**

An original, controller-first medieval real-time strategy game built for **Microsoft Edge on Xbox Series S**. Its end goal is complete functional-category parity with *Age of Empires II: Definitive Edition* on Xbox Series X, including all Xbox-available gameplay DLC. **The full game is not finished or accepted on Xbox hardware.**

**Summarising the game?** Start with the [latest development audit](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/development/ROADMAP.md#current-audit). State which branch and revision you reviewed. The figures below describe the checked-out source. Public releases can lag behind development.

**Build status.** See the [roadmap’s build status](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) for the last verified public release, current development work and open acceptance gates.

**Development workflow.** Use [`development`](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/development) for source work. `main` is the production branch. The free-only [release policy](docs/VERCEL_RELEASES.md) requires an intentional `[deploy]` release and disables automatic Vercel previews from other branches.

**Project references.** The [roadmap](ROADMAP.md) owns priorities and acceptance. The [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) expands the civilization and system backlog. The [architecture inventory](docs/REFACTORING_INVENTORY.md) names runtime owners. The [graphics inventory](docs/graphics-inventory.json), [building and unit art checklist](docs/GRAPHICS_OVERHAUL_CHECKLIST.md) and [build journal](.github/skills/browser-rts-game-dev/references/journal.md) track original assets and implementation evidence.

**Current tree inventory:** 293 standalone regression files, 68 production browser scripts, 52 core scripts, 46 headless scripts and 43 Markdown documents.

**Xbox Series S test scene:** From the title screen, highlight **Xbox FPS Test**, use **D-pad Left/Right** to choose **50, 100 or 200 total units**, and press **A**. The same two-settlement scene uses original painted artwork, displays unit count/FPS and supports the pause-menu pixel and layer benchmarks. Only a separate reserved test-save key is used; normal manual/autosaves are untouched. Record actual Series S Edge FPS and frame time for all three loads; desktop Chromium or simulated Node results are not console evidence.

**Repeatable 200-unit movement probe:** `node scripts/stress-200.mjs --ticks=2400` prints route/pathfinding, wall-crossing, movement completion and Node timing metrics. The narrow artificial corridor is not an Xbox hardware benchmark.

**Live audit counts:** `node scripts/report-repository-inventory.mjs`, `node scripts/check-civilization-catalogue.mjs` and `node scripts/professional-readiness.mjs` report the checked-out tree and source coverage. Run `node scripts/report-repository-inventory.mjs --write-readme` to regenerate the numeric README fields, or `--check-readme` to check them without writing. The focused regression rejects drift; the roadmap owns current work and acceptance, not duplicate inventory totals.

**Professional quality and release gates:** [professional acceptance playbook](docs/PROFESSIONAL_QUALITY.md) and read-only `node scripts/professional-readiness.mjs` inventory distinguish source coverage from human, Xbox, multiplayer and production acceptance. [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md).

## What exists

- **Solo RTS:** resource gathering, ages, buildings, troops, combat, AI skirmishes, naval units, monks/relics, formations, diplomacy, victory modes, manual saves and autosaves. Blocked training reports the needed House count or the configured population limit. Numeric and feature parity are incomplete.
- **Civilizations:** 43 playable factions with partial rules coverage and 19 regional-unit access entries. The [completion checklist](docs/FULL_GAME_COMPLETION_CHECKLIST.md) tracks missing mechanics and original art.
- **Catalogue coverage.** 43 of 43 factions are marked partial. 43 register two distinct unique technology IDs and 43 register an Elite upgrade. These counts measure catalogue entries. Gameplay accuracy and console acceptance require separate checks.
- **Campaigns:** 19 original missions. The [roadmap](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) links the last verified scripted results. Human Xbox playthroughs remain open.
- **Graphics:** original painted terrain, resources (including **stone, gold and berries**), buildings, construction/damage/fire/projectiles and painted movement/attack art for **93 of 93 playable unit kinds** and **30 of 30 painted building bases**. Independent directional/death/work frames, regional architecture and DLC art remain open. See [graphics checklist](docs/GRAPHICS_OVERHAUL_CHECKLIST.md).
- **Audio:** original procedural Web Audio sound/music with spatial effects. Complete audio quality and event coverage have not been accepted.
- **New solo games** start with Balanced gathering and Auto Farms enabled. Standard resources are 200 food, 200 wood, 100 gold and 100 stone before faction bonuses. The first five villagers aim for two on food, two on wood and one on gold. The sixth looks for stone. Press R3 to adjust priorities or turn off automatic farm spending. Online rooms start both teams with manual orders.
- **Technology Tree** in the pause menu lets you choose a building with D-pad up or down. Press left or right to browse every unit and upgrade, including prices, age requirements, research time and upgrade effects.
- **Controller:** solo and the preview support the shared selection and map gestures listed in the [Xbox controller contract](XBOX_CONTROLLER_PARITY.md). Solo has the R3 villager-priority wheel. The preview adds contextual Y production shortcuts, Find, the Technology Tree, local navigation waypoints, and minimap filters and flares. Physical Xbox control and performance coverage remains open.
- **Multiplayer:** authenticated **two-human battlefield preview** with direct WebRTC and guarded commands. Reconnect, restrictive NAT fallback, independent-network full-match acceptance and more seats remain open.

These are status descriptions, **not release claims**. [ROADMAP.md](ROADMAP.md) is the active 48-task completion ledger. Earlier dated implementation milestones belong in the [historical evidence index](docs/HISTORY.md), not the current project status.

**Development saves:** New builds can break compatibility with older personal test saves. Current-build saves and reloads remain supported and older data is left in storage. Incompatible files should fail safely.

## Play and multiplayer preview

**New Game** opens the civilization gallery. Move with the D-pad, press **X** to preview the highlighted kingdom’s technology tree, then press **B** to return or **A** in the gallery to choose. In setup, press **A** on either civilization row to reopen the gallery. The first opponent can also stay on **Random**.

In the tree, use **Up/Down** to change buildings and **Left/Right** to follow units and research. **Ages & bonuses** shows advancement requirements. The preview lists Imperial prices before optional upgrades. **Pause → Technology Tree** reflects current prices, prerequisites and research progress. Desktop menus also accept arrows, Enter, X and Escape. Gameplay still requires a controller.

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
node scripts/run-checks.mjs --campaigns        # All individually isolated missions
node scripts/run-checks.mjs --browser-profile  # Manual matched zoom/CPU profile + live audio runs
node scripts/run-checks.mjs --xbox-contracts   # Xbox controller/graphics software checks
node scripts/run-checks.mjs --regressions      # Quick gates + every standalone test
node scripts/run-checks.mjs --full             # Quick, all regressions, AI, campaigns and lifecycle soak
```

The single runner continues after individual failures, preserves isolated scenario processes, and writes grouped logs and a GitHub Actions summary. The full suite can take substantially longer. Chromium requires the workflow's pinned Playwright installation (`playwright@1.56.1` and Chromium); after installing it, use `node scripts/run-checks.mjs --browser` for both art and multiplayer-layout checks. The optional private Windows runner uses the same commands. **Xbox software contracts are not a physical Xbox Series S Edge FPS/controller test**, and these commands do not establish independent-network multiplayer acceptance.

See the [roadmap](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) for revision-scoped evidence and pending physical Xbox and multiplayer acceptance.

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
| [XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md](XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md) | Original Xbox scope and archived delivery plan |
| [docs/HISTORY.md](docs/HISTORY.md) | Archived evidence, dated journals and historic `CK-###` identifiers |

The [older AoE II journal](docs/HISTORY.md#retired-implementation-journals), graphics history and prior CI/deployment notes are historical evidence, **not active instructions**. Git history retains superseded prose. Do not bulk-delete legacy-looking runtime, artwork, save, security, network or test files without proving them unused and running the relevant regression checks.


**Xbox large battle save:** Select **Large Battle Test Save** on the title screen and press **A**. It prepares a reproducible four-kingdom battlefield with **372 real units, 238 completed buildings** and opposing armies staged near the map centre with saved attack orders. The game opens **paused**, so choose **Resume** when you want the fighting to begin. Performance HUD is enabled and normal manual/autosave slots are not touched; the test uses the reserved `ck_series_s_prebattle_fixture_v1` key. The battle is regenerated from the same seed when selected again; it is not a replacement for your campaign or ordinary saves. Check sustained FPS/unit rendering after resuming on physical Xbox Series S Edge.
