# Living build journal — portable RTS development lessons

See the [roadmap](../../../../ROADMAP.md) for current work and the [history index](../../../../docs/HISTORY.md) for archived methods, including the [21 October–14 November 2026 journal](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/.github/skills/browser-rts-game-dev/references/journal.md).

## Lessons retained

- Share rules across simulation, UI, saves and AI. Use focused batch checks and reserve broader runs for risks and milestones. Verify all release gates on the release revision, including Chromium and Series S.

2026-12-30 · 2efe2a97. Use 1× HUD and zoom on fresh profiles. Check the 20px hints from the sofa.
- Verify original art, animation, offline fallback and multiplayer separately.
- Check default mappings in software and responsiveness on hardware.
- Validate host commands and preserve deterministic saves.

2026-12-30 · [b5df2061](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/b5df2061288a04727d4953c52aa343a500cdba2d). Scope decoded sheets to the resolved roster and measure both entry and exit. Chromium retained seven title images and 51 for seed 12345 with four kingdoms. Hardware review remains open.
- **Free-only releases** require the explicit `[deploy]` gate on `main`. A green development build does not establish production status.

[25 December records](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/e5d87bdff65c336a01db002d06e1f72b21944dc8/.github/skills/browser-rts-game-dev/references/journal.md) cover queued units, dismounted ranks and starting bonuses. Check both seats and reserve paid population.

2026-12-30 · 7a9af6ea. Recheck available forces at confirmation. Fit multi-line commands without changing buttons.

## 2026-12-27 — Ranged research

Use the same recipient lists for AI demand and combat. Test reload separately from accuracy. A Skirmisher gains accuracy alone. Check demand just below the threshold, then add one matching paid order and vary building readiness.

2026-12-30 · 0ba0d48b. Check fresh and saved map choices separately. Medium is 96×96.

## 2026-12-26 — Army composition and captured buildings

[014b28a](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/014b28a1e18f9d4a80c06b7132c1324b2d083aae) passed 336 local tests. Match AI demand to combat classes, count paid orders only at live sites and test actual research payments after ownership changes. The captured church fixture assigns ownership directly. Conversion and balance still need playtesting.

2026-12-30 · cce3d9b2. Check rank names and visuals on both peers. Track dedicated art independently.

## 2026-12-26 — Ratha orders and regeneration

[768d3d2](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/768d3d214290a51725802704cfb057e58ddfd320) passed both stance transitions in the AI team loop and the 43-civilization Elite recipient check. Verify that stance changes preserve targets and cooldowns. Apply passive healing before retreat and automatic work can return early. Balance and console checks remain open.

2026-12-30 · 149ae0c1. Run isolated smoke groups with explicit four-team fixtures. Keep cleanup candidates for review.

## 2026-12-26 — Regional infantry

[b28e392](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/b28e3924b92342da331cc638eb3b5988929811d5) passed all 13 Byzantine tests. Exercise both host and projected orders, preserve wounds across rank changes and distinguish live combat from building attacks when awarding gold. Test procedural portraits separately from painted inventory. Painted Guard motion and console acceptance remain open.

## 2026-12-26 — Mounted crossbow line

[9704f00](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/9704f00878152a7b33ea488df3e70c10328dd353) passed host availability, Heavy upgrade, projectile and payment tests. Check base access separately from each research option. Refund the paid price across discount changes and cancel the windup if a target escapes. Procedural animation is available. Painted motion, balance and Series S play remain open.

## Recording new methods

Record date, commit, evidence, lesson and limits. Routine updates go in the roadmap and PR.

The [17–30 November journal entries](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/.github/skills/browser-rts-game-dev/references/journal.md#2026-11-17--graphics-integration-candidate) are archived.

## Archived 1–10 December 2026 feature evidence

The [complete December journal at the pre-consolidation revision](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/d22c729afbd998c2b25dee6da306b8680c825fce/.github/skills/browser-rts-game-dev/references/journal.md) preserves the dated entries and source references.

- **Authoritative multiplayer interaction** — validate current selection, ownership, visibility, legal target and path before replacing host orders; use shared solo simulation semantics. Keep local camera, minimap and waypoint presentation separate from authoritative world changes.
- **Automatic faction research** — use the existing research ledger for automatic age grants, normal payment, menu eligibility and current-build reload rather than applying a separate permanent bonus.
- **Naval progression** — keep rank, unlock, health, attack, range, armour and speed profiles consistent across UI, production, upgrades and team-relative projection; preserve missing HP when rank or health changes.
- **Projectile and rank-specific behaviour** — retain distinct projectiles, source-owned launch state and deterministic target selection. Rank-specific data belongs to existing shared profiles, not a separate HUD formula.
- **Civilization economy and shared class eligibility** — test own, allied, hostile and converted units; derive effective prices and class bonuses once and verify actual resource, production and damage changes.
- **Construction durations** — capture duration at placement where required; persist it in the world, save, render progress and network checksum rather than recomputing it from a later age.
- **Building-local recruitment allowances** — reserve and refund limited recruitment at the building that owns the allowance; verify other buildings, completed recruits, reload and diplomacy changes.

At 12,000 characters, archive older entries at a pinned commit, retain lessons, links and evidence, and update the history index.

### 11–17 December 2026 — Archived implementation notes

[Objective, terrain, animation, startup and economy evidence](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/84de4cc79b659f24c76e99abfd406a4e05a4d88e/.github/skills/browser-rts-game-dev/references/journal.md) includes the original revision links and profiling procedures. Check live play at normal zoom as well as isolated sprites. Test prices against actual queue deductions.

### 18 December 2026 — Archived implementation notes

[Detailed checks and commits](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/be0d6a176d33aab65d83ab112eafb852366d77aa/.github/skills/browser-rts-game-dev/references/journal.md#18-december-2026--cavalry-health-and-rank). Preserve wounds and construction progress when maximum health changes. Test age grants, siege contact, farm ownership and diplomacy through reloads. Verify payments from the guest seat and retest campaign tactics after changing fortifications.

### 19 December 2026 — Archived implementation notes

[Payment, hunting, alliances and automatic research](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/a6a6e9d1cb104115bea7c0fba0c8e3afeccb8d8f/.github/skills/browser-rts-game-dev/references/journal.md#19-december-2026--paying-for-upgrades). Test actual payments, refunds, queues and sight after ownership or team changes.

### 20–26 December 2026

[Archived entries and evidence](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/f569a64f099d6f6d7f5f6317d58a128fc844b0ba/.github/skills/browser-rts-game-dev/references/journal.md#20-december-2026--hull-upgrades)

### 27 December 2026 — Stable upgrades

Share demand thresholds between the planner and scoring. Test the last required rider in a paid queue, then destroy the Stable and verify demand drops. Keep counts and research assertions in sync with the test inventory.

### 27 December 2026 — Siege Workshop

Check both the research site and the training site. Reinforced Siege Engines affects trebuchets queued at Castles as well as Workshop units. Test both queues and exclude destroyed buildings. Preserve the technology ID when clarifying duplicate names.

### 27 December 2026 — University defence

Use building IDs for minimum range and weapon IDs for projectile bonuses. Compare AI demand and priority with damaged, unfinished and destroyed sites. Test chained shortcuts after the earlier research completes.

### 27 December 2026 — Monastery

Count Warrior Priests for Sanctity and Fervor only. Check conversion targeting after eligibility filtering. Exercise nearby allies, enemies and mechanical units together when changing field healing.

### 28 December 2026 — Blacksmith

Keep weapon counts separate from armour classes. A Hand Cannoneer benefits from archer armour but cannot use Fletching. Test the actual planner too, since a zero priority can still win when all other options are unavailable.

### 28 December 2026 — Castle research

Match civilisation research to the projected menu by key. Check desktop rally and unload handlers before assigning shortcuts. For production bonuses, distinguish a working site from a paid queue indicating active recruitment.

### 28 December 2026 — Dock orders

Reserve T for rally. Check Shift research separately from batch training. Count paid orders toward recruitment limits but only deployed escorts toward coastal siege support. Read hull and weapon recipients from the technology catalogue.

### 28 December 2026 — Market decisions

Use the live quote for both ranking and settlement. Keep automatic purchases separate from player orders. Reuse the first reachable merchant path and preserve manual routes when diplomacy changes.

### 28 December 2026 — Interrupted gathering

Check the deposited resource and amount across job changes. Rank distance before scanning worker claims. Resolve duplicate farm claims by simulation order only for existing claimants. A newly assigned worker must wait for an unclaimed plot.

### 28 December 2026 — Resource orders

Keep cargo type and requested worksite separate until delivery. Choose replacement nodes near the ordered patch using the issuing team's visibility. Never reuse a route computed before a depot detour.

### 28 December 2026 — Repair crews

Rank safe sites before testing routes. Reserve path checks for fallback targets. Test Town Centre repairs with no stone and a blocked route to the highest priority site.

### 29 December 2026 — Evacuation

Count incoming occupants. Recheck danger.

2026-12-29 · 7e0d7c5 base. Share victory counters. Raid by observed risk. Test sheltered scouts and idle survivors.

2026-12-29 · 8989609 base. Test late siege separately. Exclude converts.

2026-12-29 · 09939a5 base. Test final stops, turns and volley bounds on rectangular maps.

2026-12-29 · f51e7f6 base. Test lost siege targets mid-flight and blast distance to building edges.

2026-12-31 · eef9d80 base. Separate pending draws from completed RAF intervals. Compare speculative tint work by stage to detect costs shifted into later demand draws.


31 December 2026 · Based on 0c3d47b. After three D3D11 Texture2D allocation failures, isolate context creation for retained troop tints and crops. Report requests and acknowledged attributes separately. Only physical tests and Edge logs can establish whether crashes stop.

2026-12-31 · 9ae51e8 base. Count repeated atlas reads across team colours without extra pixel reads. Test Xbox defaults separately in ordinary play.

2026-12-31 · Frankish bonus batch, base 54fe2e5, tested tree c890fd157dc9b17dfef17882095732bc1f3d5840. Scale current mounted rank health before/after paid upgrades to retain wounds; grant automatic farm tiers only with a live completed Mill, sharing the crop-capacity update with paid research. Quick 5/5, focused 2,485 pass/1 skipped. Physical acceptance remains open.
