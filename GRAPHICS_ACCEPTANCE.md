# Battlefield graphics — current acceptance criteria

## Current acceptance criteria

The [graphics inventory](docs/graphics-inventory.json) and `node scripts/professional-readiness.mjs` report live unit and building art coverage. The Hulk line has three distinct original procedural hulls. The [roadmap](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) records revision-scoped Chromium artwork and room checks; do not carry a pass forward to untested revisions. Physical Series S pacing, controller response and rendering recovery still need the same settings and scene. Use the title-screen **Xbox FPS Test** presets (50/100/200) and **Large Battle Test Save** (372 units, 238 buildings). Older investigations are available at the pinned revisions below.

## Historical graphics investigations

The [November rendering and canvas recovery record](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/GRAPHICS_ACCEPTANCE.md) preserves the diagnostics, rejected experiments, same-scene procedures and measured results. The [October and early November archive](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/GRAPHICS_ACCEPTANCE.md) contains earlier captures and benchmarks.

## Required acceptance (not yet fully achieved)

1. **Original and readable:** preserve existing painted stone, gold, berries, terrain and unit/building art, plus known procedural fallbacks. Review game-play scale, clarity, faction/style differences, construction, damage, projectile and FX rendering against [the graphics checklist](docs/GRAPHICS_OVERHAUL_CHECKLIST.md) and [painted-art source](docs/PAINTED_ART.md).
2. **Real motion coverage:** dedicated independent facings, work/death animations, Elites, regional architecture and coherent age upgrades need more than a base or tinted sprite. New roster items also need fallback art and acceptance checks. See [motion notes](docs/PAINTED_MOTION.md) and [Elite art brief](docs/ELITE_ART_PRODUCTION.md).
3. **Offline and recovery:** generated atlases, WebP/manifest and `sw.js` shell must work offline, recover lost canvas textures and avoid blank/black transition/fog regions. Preserve cached-art integrity and save data. See [historical recovery evidence](docs/verification/canvas-recovery-2026-11-05.json), [terrain blend](docs/verification/terrain-blend-recovery-2026-11-05.json) and [fog profile](docs/verification/browser-fog-profile-2026-11-05.json).
4. **Measured performance:** compare repeatable 50/100/200-unit and large-battle scenes on a stable game revision, zoom, graphics scale and camera. Record FPS, draw/sim/RAF/compositor costs, object counts, terrain/fog and memory bounds; never promote simulated Node performance to hardware FPS. Refer to [performance audit](docs/PERFORMANCE_RENDER_AUDIT.md) and [ROADMAP.md](ROADMAP.md).
5. **Separate sign-off:** quick/focused source checks, actual Chromium browser screenshots/layout/art probes and **physical Xbox Series S Edge** clarity/FPS/controller checks are different gates. Browser or contract success is **not** physical hardware acceptance. Record each test with the commit SHA and observable evidence; see [professional acceptance](docs/PROFESSIONAL_QUALITY.md).

## How to verify

Use `node scripts/run-checks.mjs --quick` and the appropriate focused graphics tests; after installing the repository's pinned Playwright version run `node scripts/run-checks.mjs --browser`. `node scripts/run-checks.mjs --xbox-contracts` checks software/controller contracts, not a console. The graphics inventory is generated from `docs/graphics-inventory.json` via `node scripts/audit-graphics.mjs --check` where supported. Keep slow/hosted checks within the manual CI and free-hosting rules in [AGENTS.md](AGENTS.md).

**Status:** source inventory and historical browser experiments exist, but full original art, consistent physical Xbox rendering and whole-game visual quality remain **PARTIAL/UNVERIFIED** until tested on the exact accepted build.
