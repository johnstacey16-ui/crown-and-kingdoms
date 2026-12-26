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

## 2026-12-25 — Founding bonuses and research

[6c9c4a8](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/6c9c4a825a3f88ce79c455ae00f58d1bcdcfd609) passed 271 AI and civilization tests. Test both seats before the first tick, after mode presets and again after building updates. Verify relic ownership separately from allied building speed. Reserve queued population before buying reinforcements. Hardware and balance checks remain open.

## 2026-12-26 — Army composition and captured buildings

[014b28a](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/014b28a1e18f9d4a80c06b7132c1324b2d083aae) passed 336 local tests. Match AI demand to combat classes, count paid orders only at live sites and test actual research payments after ownership changes. The captured church fixture assigns ownership directly. Conversion and balance still need playtesting.

## 2026-12-26 — Ratha orders and regeneration

[768d3d2](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/768d3d214290a51725802704cfb057e58ddfd320) passed both stance transitions in the AI team loop and the 43-civilization Elite recipient check. Verify that stance changes preserve targets and cooldowns. Apply passive healing before retreat and automatic work can return early. Balance and console checks remain open.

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

### 18 December 2026 — Archived implementation notes

[Detailed checks and commits](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/be0d6a176d33aab65d83ab112eafb852366d77aa/.github/skills/browser-rts-game-dev/references/journal.md#18-december-2026--cavalry-health-and-rank). Preserve wounds and construction progress when maximum health changes. Test age grants, siege contact, farm ownership and diplomacy through reloads. Verify payments from the guest seat and retest campaign tactics after changing fortifications.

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
