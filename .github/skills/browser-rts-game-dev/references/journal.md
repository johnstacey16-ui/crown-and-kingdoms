# Living build journal — portable RTS development lessons

See the [roadmap](../../../../ROADMAP.md) for current work and the [history index](../../../../docs/HISTORY.md) for archived methods, including the [21 October–14 November 2026 journal](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/.github/skills/browser-rts-game-dev/references/journal.md).

## Lessons retained

- Share rules across simulation, UI, saves and AI. Use focused batch checks and reserve broader runs for risks and milestones. Verify all release gates on the release revision, including Chromium and Series S.

2026-12-30 · 2efe2a97. Use 1× HUD and zoom on fresh profiles. Check the 20px hints from the sofa.
- Verify original art, animation, offline fallback and multiplayer separately.
- Check default mappings in software and responsiveness on hardware.
- Validate host commands and preserve deterministic saves.

- **Free-only releases** require the explicit `[deploy]` gate on `main`. A green development build does not establish production status.

[25 December records](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/e5d87bdff65c336a01db002d06e1f72b21944dc8/.github/skills/browser-rts-game-dev/references/journal.md) cover queued units, dismounted ranks and starting bonuses. Check both seats and reserve paid population.


## 2026-12-27 — Ranged research

Use the same recipient lists for AI demand and combat. Test reload separately from accuracy. A Skirmisher gains accuracy alone. Check demand just below the threshold, then add one matching paid order and vary building readiness.

2026-12-30 · 0ba0d48b. Check fresh and saved map choices separately. Medium is 96×96.

[Archived 26 December army-composition and Ratha lessons](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/ef15d9cceea51f5758256740b414a75257d18e17/.github/skills/browser-rts-game-dev/references/journal.md) cover paid queues, captured churches, stance transitions and regeneration.

[Archived regional infantry lessons, 26 December](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/6629f0e22348c18e7bb06e673beafdd55b3e9ecf/.github/skills/browser-rts-game-dev/references/journal.md): share host/projection rules, preserve wounds, and test art separately.

[Archived mounted crossbow line lessons](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/c4064bf636df822b30f192d2b0c8d14963edbb01/.github/skills/browser-rts-game-dev/references/journal.md) cover independent availability, paid-price refunds and escaped targets.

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

[27–28 December detailed research, combat and economy lessons](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/15b44d5981f73d1c0f65b0e6d799c54772e7a1c6/.github/skills/browser-rts-game-dev/references/journal.md). Preserve recipient eligibility, paid queue budgets, cargo types and reachable routes when changing shared mechanics.

### 29 December 2026 — Evacuation

Count incoming occupants. Recheck danger.


2026-12-29 · 8989609 base. Test late siege separately. Exclude converts.

2026-12-29 · 09939a5 base. Test final stops, turns and volley bounds on rectangular maps.


2026-12-31 · eef9d80 base. Separate pending draws from completed RAF intervals. Compare speculative tint work by stage to detect costs shifted into later demand draws.


31 December 2026 · Based on 0c3d47b. After three D3D11 Texture2D allocation failures, isolate context creation for retained troop tints and crops. Report requests and acknowledged attributes separately. Only physical tests and Edge logs can establish whether crashes stop.

2026-12-31 · 9ae51e8 base. Count repeated atlas reads across team colours without extra pixel reads. Test Xbox defaults separately in ordinary play.

2026-12-31 · Frankish bonus batch, base 54fe2e5, tested tree c890fd157dc9b17dfef17882095732bc1f3d5840. Scale current mounted rank health before/after paid upgrades to retain wounds; grant automatic farm tiers only with a live completed Mill, sharing the crop-capacity update with paid research. Quick 5/5, focused 2,485 pass/1 skipped. Physical acceptance remains open.

2026-12-31 · Inca Settlement, base 15b44d5, tested source tree b1f718638. A combined depot must share construction, resource deposit, research, housing and age gates, not just visual labels. Original procedural art and roster preview. AI reached Feudal at seed 123456 by 600s with a completed Settlement and no forbidden camps. Quick 5/5; 2,487 focused passed, one skipped. Xbox not yet verified.

2026-12-31 · Inca Champi, base 0ba1ba6, source tree 8790f5da9316. Paid infantry ranks keep injured units and queues, share named profiles across solo and authenticated play, and limit military construction to owned Outposts. Preserve old campaign/save actors; new recruitment uses Champi. Procedural art is not painted or Xbox acceptance.

2026-12-31 · Eagle ranks, base 69390f2, source tree b3356ebacd66. Use a distinct Feudal scout actor, turn paid queues and living scouts into Warriors without dropping wounds or paid work, and retain old Castle save entitlement. New saves still require the paid upgrade. Dedicated Scout art and Xbox verification remain open.

2026-12-31 · Mapuche lesson archived at b586faf086daa8f1b241bc79c061036d170405f8: preserve stable IDs and cargo state.

2026-12-31 · Catapult Galleon, base 975dbfe, source tree a7b2c6dd400a. A regional artillery replacement shares solo, host, AI and ground-attack legality, but unlike the replaced ship has no Chemistry requirement. Preserve historical actors and paid queues; do not classify a stone catapult as gunpowder. Painted motion and Xbox review remain open.

2026-12-31 · Shared naval ranks, base 6629f0e, source tree 7d278d138c5c. Use one hull-profile owner with per-faction capped lines. Maintain original paid work and living wounds, migrate old rank purchases once, apply ship discounts after source base prices. Remaining fleet cohorts and physical/play acceptance stay open.

2026-12-31 · Muisca integration, base c4064bf, source tree 594ec28d7630. Share regional rules without leaking personal bonuses. Test paid ranks, source yield, healing and tempo in AI, authority and saves. Provisional tuning and art/device gaps remain.

2026-12-31 · Tupi: paid pairs reserve one slot; archive at b586faf086daa8f1b241bc79c061036d170405f8.

2026-12-31 · Danes: loot once at destruction, food bonus on deposit; targeted torch and wound bonus survive save/hash. Record source gaps.

2026-12-31 · Saxons: use projected live structures for discounts; preserve dropsite grant and javelin cooldown in save/hash.

2026-12-31 · Varangians: track gold on actual deposits and axe hits; Bloodlines keeps wounds.

2026-12-31 · b586faf: contact-sheet fallback keys must match inventoried, explicitly queued missing art exactly; exercise every team, pose and facing without mutating the world. Raster availability and art acceptance remain separate.

2026-12-31 · Jurchens base 570c685: charge blocks only genuine melee; ships snapshot target-dependent attack type, shared blast finalizer triggers once; early research uses the common policy. Document shared-rule gaps.
