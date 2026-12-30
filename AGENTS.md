# Crown & Kingdoms — contributor and agent workflow

Start with the [current audit](ROADMAP.md#current-audit), implementation order and new-chat checklist. Report the branch and commit. Follow the operating rules below.

## Current source of truth

- **Working branch:** `development` at [Crown & Kingdoms](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/development) for regular code, tests, art and docs. `main` remains the GitHub default and **Vercel Production branch**; touch it only for a reviewed, accepted release or critical hotfix. GitHub default-branch file tools read `main` unless supplied `ref: 'development'`: always supply that ref for ordinary work and use non-force expected-head updates.
- **Active product backlog and new-chat handover:** [ROADMAP.md](ROADMAP.md) begins with current evidence and the ordered work, followed by the 48 audited `AUD-###` tasks and milestones. [archived historical register](docs/HISTORY.md#retired-implementation-journals) preserves the original `CK-###` identifiers in Git history; do not replace or silently renumber them.
- **Architecture/cleanup status:** [docs/REFACTORING_INVENTORY.md](docs/REFACTORING_INVENTORY.md). Historical detail is available through Git history (including [the pre-consolidation snapshot](https://github.com/johnstacey16-ui/crown-and-kingdoms/tree/ef2a6356692626bd60900a60c9d3e42db94da694)) and existing dated audit files. Do not create more duplicate checkpoint logs in this file.
- **Historical October audit and scope:** [docs/audits/2026-10-31-consolidated-audit.md](docs/audits/2026-10-31-consolidated-audit.md), [XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md](XBOX_SERIES_X_FULL_PARITY_AND_MULTIPLAYER_PLAN.md), [XBOX_CONTROLLER_PARITY.md](XBOX_CONTROLLER_PARITY.md), and [FREE_HOSTING.md](FREE_HOSTING.md).

## Cross-assistant memory

The owner resumed the [Series S performance handoff](docs/ai/HANDOFF.md) on 30 December 2026. Read and update it for this investigation. For other work continue from [ROADMAP.md](ROADMAP.md), the code and Git evidence.

## Branch workflow and cleanup (15 November 2026)

**Release-branch safety (15 November deployment lesson):** GitHub auto-deletes merged PR head branches in this repository. Never use the permanent `development` branch as the head of a PR into `main` — GitHub can delete it. Create a short-lived `release/YYYY-MM-DD` branch at the verified `development` commit, PR that branch to `main`, require current-SHA checks, and merge with `[deploy]` only on accepted releases. After the deployment, fast-forward `development` to the resulting production merge commit and allow GitHub to delete only the temporary release branch. Do not force-push, auto-release, or disable the existing free-tier guard.



Use just two permanent branches: `main` (production/release history) and `development` (routine integration and CI). Create short-lived branches from the latest `development` only for substantial, concurrent or riskier changes: `feat/<topic>`, `fix/<topic>`, `test/<topic>`, `refactor/<topic>` or `docs/<topic>`. Small, low-risk changes may be committed directly to `development` with expected-head safety. PRs from those branches must target `development`, **not** `main`; require green relevant checks before merging and delete the merged head branch. Do not indiscriminately merge unrelated historical branches.

Release accepted, tested `development` changes to `main` only through the existing intentional `[deploy]` gate; protect the free-only Vercel deployment and keep costly full/campaign/browser checks opt-in or weekly. Emergency production fixes start from `main` via `hotfix/<topic>` and are reintegrated into `development` after review. GitHub's `main` default branch stays unchanged. The [branch-hygiene workflow](.github/workflows/branch-hygiene.yml) may prune exact merged-PR heads or branch tips proven ancestors of `main`/`development`, with no open PR or protection; keep unmerged, diverged, unknown and protected branches until independently reviewed. All historic commits/PRs remain in Git history.

## Living, reusable RTS development skill

Use and maintain [browser-rts-game-dev](.github/skills/browser-rts-game-dev/SKILL.md) for meaningful new gameplay, original sprites, AI, campaigns, multiplayer, Xbox and publishing methods. It is a standard Agent Skills package and historical case study, **not a second backlog**. For each substantial tested feature batch, add a concise **dated, commit-bound** lesson to the [build journal](.github/skills/browser-rts-game-dev/references/journal.md); update a focused guide only when the engineering/art procedure changes. Keep gameplay, graphics/Elite appearances, network, hardware and release acceptance **separate**, and record unfinished sprite states rather than declaring a civilization complete from code alone. Never invent test, art or deployed-revision evidence.

## Professional quality and human/device acceptance

Use [docs/PROFESSIONAL_QUALITY.md](docs/PROFESSIONAL_QUALITY.md) for real game-feel, multi-seed balance, graphics/sprite, human campaigns, security, accessibility, Xbox FPS and publish gates. The read-only `node scripts/professional-readiness.mjs` reports source coverage without granting acceptance; its regression belongs in the focused suite. Keep incomplete acceptance explicit and do not rewrite original source licences or release without a verified build.

## Standing delivery instructions

**Series S performance exception, 30 December 2026.** Waiting for John’s approval overrides autonomous continuation for performance work. Complete only the approved step in one PR to `development`, update [the handoff](docs/ai/HANDOFF.md), then stop. Wait for John’s approval before the next step, merging or deploying. Keep CPU rendering as default and stop developing tint-and-copy WebGL.

The owner authorizes autonomous continuation and routine decisions on the roadmap. Work on `development`, make meaningful verified changes and continue without routine approval prompts. This is **not** authorization to spend money, activate paid tiers, change account billing, delete infrastructure, force-push, message others or break security boundaries.

The end goal is an original browser RTS with full *Age of Empires II: Definitive Edition* Xbox Series X functional-category parity including all Xbox-available gameplay DLC, operable on **physical Xbox Series S Edge** with the **same default controller actions and semantics**. Implement original art/audio; never copy commercial protected assets. Do not mistake partial content coverage or a browser screenshot for complete parity.

**Content-first from 10 November 2026:** follow [ROADMAP.md — Owner-directed completion priority](ROADMAP.md#owner-directed-completion-priority--10-november-2026). Finish the shared tech-tree foundation, the existing partial civilizations in the live catalogue, missing base/DLC civilizations and the remaining game systems. Do not make routine micro-cleanup the main work; perform only needed refactors and fixes in safe, tested batches. When cleanup is necessary, reduce duplicate source, misleading docs, tests and dependencies through small reversible, well-tested refactors. Investigate browser `index.html`, `sw.js`, source/test imports, generator manifests, artwork and deployment references before removing anything. In particular, preserve painted **stone, gold and berry** assets, original art, lossless music, default visual/audio quality, procedural fallback, movement/combat correctness, current-build saves, authenticated network authority and controller mapping.

**Completion workflow:** The owner is the sole development playtester. Treat their sessions as acceptance testing. Group several related features in one PR to development. Split independent work across the swarm, assign one owner per file and share test results. Run targeted behaviour checks during development. Validate the integrated revision once with quick and focused checks before merging. Repeat affected checks after fixes or changes. Reserve full regressions, seeded AI and campaign matrices for relevant risks, milestones and release gates. Retain weekly checks. Record material results, tested revision and next work in the roadmap or checklist, plus the required journal lesson. Carry this workflow across chats.

**Owner's short release command:** The repository URL followed by `deploy` means **test, fix and publish the latest accepted development build**. Check current GitHub `development`/`main`, run suitable quick, focused, full regression, seeded AI, 19-campaign and browser/software checks; fix failures and rerun before publishing. Only when required code gates pass, publish one non-force expected-head `[deploy]` release commit to `main` without needing a second owner prompt. The **owner personally monitors Vercel quotas, billing, deployment status and rollback**; do **not** require Vercel project API access or check usage/storage as an agent release gate. Keep free-only infrastructure and never initiate paid resources. Verify live/public responses and GitHub deployment statuses where accessible; if unverified, explicitly report that limitation rather than claiming a Ready/live release. Never place `[deploy]` on this documentation commit. See [docs/VERCEL_RELEASES.md](docs/VERCEL_RELEASES.md).

**Controlled Vercel releases (11 November 2026):** All routine commits go to `development`. Vercel `git.deploymentEnabled` allows only `main` and disables all non-production branch previews (rather than creating canceled builds), while GitHub quick/focused validation runs on `development` and `main`. Keep `main` as the production branch and preserve its original fail-closed `scripts/vercel-deployment-gate.mjs` ignored-build rule. At an accepted release, merge the tested development tree into `main` with **one `[deploy]` release commit** where possible. Do not add `[deploy]` to regular code/test/doc commits; ignored builds on `main` may still consume deployment quota. See [docs/VERCEL_RELEASES.md](docs/VERCEL_RELEASES.md).

## Source organization, reuse and trust boundaries (owner guidance, 10 November 2026)

- **Look before adding.** Search existing code, data definitions and tests for the same feature before creating a new module or duplicating logic. Extend the existing single owner and reuse shared helpers; remove duplication only with behavioural verification.
- **One clear responsibility per file.** Prefer human-readable modules of roughly **300 lines or less** for *new* source, splitting by cohesive behaviour rather than by arbitrary counts. Do not minify/condense lines to meet this target. Existing larger modules should be split **incrementally when touched or when they block content work**, not mass-moved just for an arbitrary line limit.
- **Organize by the application's actual architecture.** Screens/views belong with the existing game screen and UI modules (or a `pages/` folder for distinct web pages). Reusable buttons, minimap/health/HUD widgets and rendering helpers belong in shared UI/game components when genuine reuse exists. Canonical gameplay content and declarative definitions belong in `data/` where practical; persistence and validation stay in the current save/data owners until tested migration. Avoid forcing canvas simulation, classic scripts or network code into a conventional web-page folder structure.
- **Refactors must preserve the running script graph.** If moving browser code, update and verify `index.html`, service worker, headless/browser script lists, multiplayer command authority, gameplay determinism, UI/controller semantics, production queues and current-build save/load. Do not create two owners for the same action.
- **Never trust client input.** Treat remote/browser-sent commands, numbers, team IDs, permissions, researched flags, costs, ranks, positions and entity IDs as untrusted. At every authoritative receiving boundary, validate schema, finite values, limits, ownership, legal actions, visibility where required and replay/sequence constraints; recalculate game-critical values from authoritative state rather than accepting the sender's claims. For genuine server APIs, validate on the server and keep secrets server-side. The current multiplayer host runs in a browser: host command validation is necessary but **not a substitute for a trusted server or complete anti-cheat**.
- **Do not stall game completion on cosmetic reorganizing.** Prioritize the civilization and technology tree, remaining gameplay, AI, campaigns and Xbox work under ROADMAP.md. Extract files when it makes a feature safer, easier to test or maintain; keep quick/focused CI green.

## Reproducible tests and evidence

Use the central `scripts/run-checks.mjs` rather than new handwritten workflow test lists:

- `--quick`: five source, runtime/offline, civilization, atlas and graphics gates.
- `--focused`: the canonical fast hosted selection; use `node scripts/report-repository-inventory.mjs` for current counts. Never call this the full suite.
- `--regression-files`: all isolated standalone regressions, including the expensive network/simulation fixtures.
- `--skirmishes`: three seeded production-AI scenarios; `--campaigns`: 19 isolated campaign simulations.
- `--browser`: Chromium game/room checks after Playwright installation; `--xbox-contracts`: software/controller tests, **not physical Xbox results**. `--full` is the expensive local combined plan.

Per-push [game-validation](.github/workflows/game-validation.yml) runs quick and focused on `development` and `main` only. [game-regression](.github/workflows/game-regression.yml) and [battlefield-browser](.github/workflows/battlefield-browser.yml) remain weekly/manual **to preserve free GitHub Actions minutes**. Separate game-regression jobs let skirmishes run even if other tests fail.

**Historical handover:** The original November checkpoints and their SHA-scoped test results remain in [Git history](docs/HISTORY.md) and the [active roadmap](ROADMAP.md). Always recheck current code, PRs, CI and the actual production revision; do not treat a dated handover as current Xbox or live-release acceptance.

## Controller, hosting, security and save policy

Read [XBOX_CONTROLLER_PARITY.md](XBOX_CONTROLLER_PARITY.md) before changing input. Keep context, tap/hold/release, modifiers, radial menus and help text aligned with the official Xbox controls. Never invent mappings or substitute PC/AoE IV buttons; test refocus behaviour. The owner-reported radial menu `undefined[0]` crash has a source fix, but repeated physical-hardware acceptance is outstanding.

**Free-only hosting is mandatory.** Vercel is the only approved public game host; Railway and Docker deployment are retired by owner decision (3 November 2026) and must not be reintroduced. Read [FREE_HOSTING.md](FREE_HOSTING.md) before changes to Vercel, Supabase or WebRTC. Never turn on paid overages, trials or billing. The two-player authenticated WebRTC preview has unfinished reconnection, wider-party/fallback transport and WAN acceptance; the Supabase SQL relay is not established as the active gameplay fallback.

**Owner clarification 10 November 2026:** the owner means **their own personal old saved games** from earlier Crown & Kingdoms development builds. Backward compatibility/migration for those old personal saves is not a goal; schema or civilization changes may make them unloadable. Do **not** remove current-build automated save/load tests: newly created saves, malformed-input rejection, deterministic simulation, controller UX, replay and multiplayer security still must work. Do not silently delete stored user data or deploy without the release gate.

Update the active owner in the same PR: ROADMAP for priorities/acceptance, README for validated numeric summaries, content/controller/graphics guides for remaining detail, journal for dated lessons. Refresh README counts with `node scripts/report-repository-inventory.mjs --write-readme`, cite the tested SHA, label historical snapshots, and record open hardware, multiplayer and release gates. Never duplicate live counts, next tasks or latest PRs in skills or secondary guides.
