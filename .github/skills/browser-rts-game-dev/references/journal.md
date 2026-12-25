# Living build journal — portable RTS development lessons

See the [roadmap](../../../../ROADMAP.md) for current work and the [history index](../../../../docs/HISTORY.md) for archived methods, including the [21 October–14 November 2026 journal](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/.github/skills/browser-rts-game-dev/references/journal.md).

## Lessons retained

- Share civ, unit, building, research and AI rules across the host, menus, tree and saves.
- Verify simulation, AI, campaigns, multiplayer, art, assets and tooltips before calling a civilization complete.
- Test the exact revision with quick and focused checks, standalone regressions, seeded skirmishes, 19 campaigns, Chromium and physical Series S Edge.
- Use original sprites, play-scale screenshots, atlas and offline-cache tests. Check every movement, work, death and Elite state beyond procedural fallbacks.
- **Controller safety:** keep official default mappings consistent across UI, input, overlays, focus and automated software checks. Only physical hardware establishes Xbox responsiveness and FPS.
- **Security and saves:** validate all untrusted multiplayer commands at the authoritative receiver, preserve current-build save/load and deterministic game state, and avoid treating browser-host validation as full trusted-server security.
- **Free-only releases:** develop on `development`; run appropriate acceptance checks and use the explicit `[deploy]` gate before production `main`; never infer live production from a green commit or preview.

## 2026-12-25 — Elite research and production

[3c1ebee](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/3c1ebeeb6b7d8d04e4474a5815d6f01f04a1d17a) passed 208 AI checks and 27 civilization tests. Count paid orders alongside live beneficiaries. A dismounted Konnik still gains from research, while free Kipchaks already have Elite stats. Check that the AI can build its production site and counts foundations before ordering another. Balance and Series S play remain open.

## Recording new methods

Record date, commit, evidence, lesson and limits. Routine updates go in the roadmap and PR.

The [17–30 November journal entries](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/.github/skills/browser-rts-game-dev/references/journal.md#2026-11-17--graphics-integration-candidate) are archived.

## Archived 1–10 December 2026 feature evidence

The [complete December journal at the pre-consolidation revision](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md) preserves the dated entries and source references.

- [Authoritative multiplayer interaction](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-01--relic-orders-in-the-two-player-preview): validate current selection, ownership, visibility, legal target and path before replacing host orders; use shared solo simulation semantics. Keep local camera, minimap and waypoint presentation separate from authoritative world changes.
- [Automatic faction research](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-05--automatic-faction-research-uses-the-existing-ledger): use the existing research ledger for automatic age grants, normal payment, menu eligibility and current-build reload rather than applying a separate permanent bonus.
- [Naval progression](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-05--burmese-shared-warship-tiers): keep rank, unlock, health, attack, range, armour and speed profiles consistent across UI, production, upgrades and team-relative projection; preserve missing HP when rank or health changes.
- [Projectile and rank-specific behaviour](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-07--portuguese-organ-guns): retain distinct projectiles, source-owned launch state and deterministic target selection. Rank-specific data belongs to existing shared profiles, not a separate HUD formula.
- [Civilization economy and shared class eligibility](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-07--bengali-naval-and-elephant-bonuses): test own, allied, hostile and converted units; derive effective prices and class bonuses once and verify actual resource, production and damage changes.
- [Construction durations](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-10--construction-duration-across-age-changes): capture duration at placement where required; persist it in the world, save, render progress and network checksum rather than recomputing it from a later age.
- [Building-local recruitment allowances](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md#2026-12-10--building-local-recruit-allowances): reserve and refund limited recruitment at the building that owns the allowance; verify other buildings, completed recruits, reload and diplomacy changes.

At 12,000 characters, archive older entries at a pinned commit, retain lessons, links and evidence, and update the history index.

### 11–17 December 2026 — Archived implementation notes

[Objective, terrain, animation, startup and economy evidence](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/84de4cc79b659f24c76e99abfd406a4e05a4d88e/.github/skills/browser-rts-game-dev/references/journal.md) includes the original revision links and profiling procedures. Check live play at normal zoom as well as isolated sprites. Test prices against actual queue deductions.

### 18 December 2026 — Cavalry health and rank

- [48f6752](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/48f67526a12afe71c2ead29f99b615af20c56e54) scales tier health separately from flat research. Verify a wounded rider, a fresh recruit and an older save at each age. Check the enemy's unmodified HP in the same host frame. The Elite helmet and plume use the existing rider animation.

### 18 December 2026 — Byzantine defences and siege tactics

- [cd549ad](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/cd549ad9a1befc1b590dffe841fcfc755599df19) recalculates building HP at each age while preserving damage and foundation progress. Test exact payments and cancellation from the guest seat. When stronger fortifications stopped the Kronburg assault, targeting both flank towers first let two rams survive without changing the scenario or victory checks.

### 18 December 2026 — Siege contact and defence

- [0081904](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/00819040456fc410f01a4fab2acead626efa4524) anchors trample to the nearest point on a building. Test both walls, a nearby unit and a secondary footprint. Separate pierce armour from ram class resistance. Compare ordinary and Elite attacks on a defended Castle.

### 18 December 2026 — Age grants

- [189cd63](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/189cd63a8c60de3fa7549edb442fae453f997fd9) grants free research after scenario setup. Check an Imperial lobby entering an early mission. Compare wounded and fresh infantry after age, tier and ownership changes.

### 18 December 2026 — Crop ownership and diplomacy

- [17f9053](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/17f90537bb8b96bcca2d6236d068f722e41108a1) records farm eligibility at planting and in multiplayer checkpoints. Break the alliance and reload before research, then verify that the harvested amount stays deducted. Recheck eligibility on paid reseeding.

### 18 December 2026 — Roster names and saved bonuses

- [a2d3f56](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/a2d3f56da1b739215f5a6952a9e2581420d017f6) retains numeric IDs when renaming a kingdom. Check name-based technology lists too. For a changed bonus, load a wounded unit alongside researched upgrades, save and reload, then compare against fresh production to catch double application.

### 19 December 2026 — Paying for upgrades

- [e5e7803](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/e5e780315176b324793d88be2e7f4e5ce4e670e6) uses the same age price for AI savings and player orders. Test stock before queuing, while waiting, on completion and after reloading. When paid research becomes automatic, refund a pending order once and clear it before granting the upgrade.

### 19 December 2026 — Shared hunting grounds and research bonuses

- [4c863b3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/4c863b39985ef8f0138ff52f1cc07c8b07861520) scales depletion per hunter so two kingdoms sharing an animal keep distinct yields. For research-based HP, test a wounded unit, a new recruit and a second reload. Include an upgrade that already adds HP to ensure both bonuses survive.

### 19 December 2026 — Alliance pricing and vision

- [339ecee](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/339ecee855f9f19f79a0346a6efac1c292203098) checks an Outpost against both a live alliance and an independent projected world. Test a nearby building type as a control. Apply personal and team discounts before rounding and charge AI construction through the same price helper.

### 19 December 2026 — Automatic upgrades and queues

- [8e15860](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/8e1586010b66ed0835deb09bd11cfb9191cc624e) separates technology availability from purchase permission. Test age grants and original payments independently. Reload twice with pending research and a wounded Elite unit to catch duplicate refunds and health increases.

### 20 December 2026 — Hull upgrades

- [41433a5](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/41433a50397dc1076a3ed9209e2e30979c270413) calculates age HP from the promoted hull. Check a damaged ship after promotion, conversion and two reloads. Keep flat research bonuses separate.

### 21 December 2026 — Civilization previews

- [6e0a5bd](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/6e0a5bde815537a645ca01e68096233e807751dd) isolates preview prices. Check both recruit and prerequisite ages. [53c462e](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/53c462eb32b7cc8dd69662198cbe592c32335be6) packs first poses together. Time the first gallery draw in Chromium before testing repeat visits. Series S remains open.

### 21 December 2026 — Deterministic AI decisions

- [eaff519](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/eaff51926f5976d6132c3b95645ee944ef4caeae) matched all three baseline skirmish logs. Rank counters once per pass. Check queues, rejected orders and fallback draws.
- [f217fe8](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/f217fe8669a4ca4fa21283b30d96bdef32a7c799) matched 688 research cases. Keep the first tied choice and recheck budgets after payment. Series S timing remains open.

### 21 December 2026 — Research eligibility

- [95059f6](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/95059f60763251027744bdc2da17d5b9528c43b0) passed 221 targeted tests. Read eligibility from the supplied world and recheck live orders. Test a stale wheel and a guest preview before checking the controls on hardware.

### 22 December 2026 — Input and controls

- [76a5450](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/76a54509c073d0a22bc37174bbaf6fb6041976e8) passed 141 targeted tests. Bind grid keys to catalogue IDs. Test scaled clicks without a pad, then check controller handover on Series S.
- [29cccb3](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/29cccb386fc698e6f7e8e46f3e0c40aa9ff47c3f) passed 153 tests. Keep guide tabs separate from prompt settings. Verify real pads after simulated switching.
