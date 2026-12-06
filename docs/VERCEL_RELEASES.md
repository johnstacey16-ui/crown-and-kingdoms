# Crown & Kingdoms — controlled Vercel releases

**Production as of 5 December 2026.** [The public game](https://crown-and-kingdoms.vercel.app/) serves [`ff73bab`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/ff73bab5ed8d00d17609961eababe157b93651d4). The public entry point, service worker and selected game scripts matched the release files. GitHub reported Vercel success. [Game validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/47483078315) and [Chromium WebRTC transport](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/47483078305) passed on the release. Development-only work and documentation updates ship on the next intentional release. [Active acceptance status](../ROADMAP.md#starting-position--verify-again-when-beginning-new-work)

## Branches and build gate

Develop on `development` and use GitHub Actions for quick and focused checks. The repository allows automatic Vercel Git integration on `main` only. The Ignored Build Step runs `scripts/vercel-deployment-gate.mjs`. It exits 1 to build when the Git commit message contains a standalone `[deploy]` marker and exits 0 to skip otherwise, including when the message is unreadable. Manual Vercel deploys can bypass this control and are outside the normal release workflow.

Use a short-lived `release/YYYY-MM-DD` branch for the reviewed development revision. GitHub can delete merged PR head branches. The release PR guard rejects using `development` directly as the head. Keep permanent branch protection and preserve the free-only hosting rules.

## Owner-authorized release

The owner can request a release with `https://github.com/johnstacey16-ui/crown-and-kingdoms deploy`. The normal cadence is about one tested release per week when ready.

1. Review the exact candidate and its changes since the last public release. Run quick, focused, full standalone, seeded AI, all 19 campaign, Chromium and Xbox software checks as required for the candidate. Fix and rerun required failures before merging.
2. Create the temporary release branch at the reviewed development commit. After current-head checks pass, merge the reviewed development tree into `main` through that branch with one normal merge commit marked `[deploy]`. Verify its tree matches the tested candidate and fast-forward `development` to the release merge with an expected-head check.
3. Check GitHub deployment evidence and the public production revision where accessible. Run a bounded smoke test for startup, offline assets and affected features. Report the release SHA, observed results and any outstanding live or physical Xbox verification.
4. If publication fails, stop further deployments and report the observed failure. The owner manages Vercel quotas, billing, retention and rollback. Preserve rollback history and record a restored alias only after it has been verified.

[Earlier release and account notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/504e40b53ffcb266594b4cd8533ec9a63133933c/docs/VERCEL_RELEASES.md) preserve the dated retention settings, previous skipped builds and branch incident details.
