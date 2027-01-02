# Crown & Kingdoms — controlled Vercel releases

**Current production evidence:** the [roadmap's release and acceptance table](../ROADMAP.md#starting-position--verify-again-when-beginning-new-work) owns the last verified public revision and its CI evidence. This guide owns the release procedure, not a second deployment status log.

## Branches and build gate

Develop on `development` and use GitHub Actions for quick and focused checks. The repository allows automatic Vercel Git integration on `main` only. The Ignored Build Step runs `scripts/vercel-deployment-gate.mjs`. It exits 1 to build when the Git commit message contains a standalone `[deploy]` marker and exits 0 to skip otherwise, including when the message is unreadable. Manual Vercel deploys can bypass this control and are outside the normal release workflow.

Use a short-lived `release/YYYY-MM-DD` branch for the reviewed development revision. GitHub can delete merged PR head branches. The release PR guard rejects using `development` directly as the head. Keep permanent branch protection and preserve the free-only hosting rules.

## Validation scope

Routine CI compares the checked-out revision with the PR base or previous push SHA. A missing base, unknown path or shared change selects the entire standalone inventory. Only mapped changes use the critical core plus affected files. Local `--focused` without `CK_DIFF_BASE` retains the broad plan.

On a development push requesting all four acceptance gates, verify five successful jobs on the same SHA. The standalone job covers the focused and Xbox Node files once, each in a fresh process. It runs two at a time on one runner and reserves both slots for the simulation helper. Quick, campaign, seeded AI and Chromium run independently. Do not accept missing or cancelled jobs. Keep the release PR checks and hardware acceptance separate.

The [2 January validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53255819953) took 6m22s from first job start to last finish, versus 10m58s in [the previous release run](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53248307910). These are observed runner times, excluding queue and publication. Check status after the expected duration and inspect job logs only for verification or diagnosis.

## Owner-authorized release

Under [standing approval](../AGENTS.md), the lead developer may publish tested batches without another owner prompt. Keep the same release gates and preserve a rollback reference before publication. The owner can also request a release with `https://github.com/johnstacey16-ui/crown-and-kingdoms deploy`. The normal cadence is about one tested release per week when ready.

1. Review the exact candidate and its changes since the last public release. Run quick, focused, full standalone, seeded AI, all current campaign, Chromium and Xbox software checks as required for the candidate. Fix and rerun required failures before merging.
2. Create the temporary release branch at the reviewed development commit. After current-head checks pass, merge the reviewed development tree into `main` through that branch with one normal merge commit marked `[deploy]`. Verify its tree matches the tested candidate and fast-forward `development` to the release merge with an expected-head check.
3. Check GitHub deployment evidence and the public production revision where accessible. Run a bounded smoke test for startup, offline assets and affected features. Report the release SHA, observed results and any outstanding live or physical Xbox verification.
4. If publication fails, stop further deployments and report the observed failure. The owner manages Vercel quotas, billing, retention and rollback. Preserve rollback history and record a restored alias only after it has been verified.

## Verify the release through GitHub

Resolve main to its full merge SHA. Use GitHub’s combined commit status for that SHA and inspect the latest **Vercel** entry for this project. Record its state and deployment link. Check the GitHub Actions runs for the same SHA separately. A green test run alone cannot confirm deployment. If the entry is missing or pending, allow one delayed recheck and report any remaining uncertainty. Never redeploy to obtain a status.

Where available, use the Vercel integration to confirm the linked deployment is READY for production with the same Git SHA and public alias. If unavailable, label the result as GitHub-reported. Record public startup and file comparisons separately. Neither status proves file contents or physical Xbox acceptance. Respect access limits and leave blocked checks open.

[Earlier release and account notes](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/504e40b53ffcb266594b4cd8533ec9a63133933c/docs/VERCEL_RELEASES.md) preserve the dated retention settings, previous skipped builds and branch incident details.
