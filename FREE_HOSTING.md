# Free-only hosting requirement

**5 December operating status.** The [public game](https://crown-and-kingdoms.vercel.app/) serves [`ff73bab`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/ff73bab5ed8d00d17609961eababe157b93651d4). The approved public multiplayer path is the opt-in direct WebRTC preview with existing Supabase identity and signalling. The two-player authenticated command path has tested limits. Independent-network full-match acceptance, reconnect and fallback for restrictive networks remain open. The SQL gameplay relay and local Node server are engineering and verification paths. The owner monitors account quotas and billing. [Current release evidence](docs/VERCEL_RELEASES.md)

The owner chose free-only hosting on 21 October 2026 and explicitly retired
Railway/Docker deployment on 3 November 2026. The approved playable site is hosted
on Vercel, with the existing Supabase components used only within free-tier limits.
The Node HTTP/relay modules are retained for local development and browser/security
regressions; they are **not** an approved externally deployed backend.

## Cost rules

- Do not upgrade plans, add payment methods, buy credits, enable paid add-ons or
  uncap usage. Do not provision another paid/trial-dependent host to bypass this rule.
- Use the existing Supabase project only after confirming its Free plan and quotas.
  Keep static hosting within an existing confirmed free plan.
- If a free quota is reached, stop/restrict the feature rather than enable paid
  overages. Measure message, connection, database and egress usage before making
  claims about player capacity or uninterrupted free operation.
- Do not connect to, deploy to or reactivate Railway for this project. Keep
  source and production changes on GitHub/Vercel under the free-only policy.

## Current transport and rollout

The public game uses the opt-in two-player WebRTC preview. Supabase provides guest identity, admission and bounded signalling. Gameplay travels over the authenticated data channel. See [the local relay and multiplayer test harness](server/README.md) for implementation and test commands and the [roadmap](ROADMAP.md#starting-position--verify-again-when-beginning-new-work) for current acceptance. Independent-network play, restrictive NAT, reconnect, Auth retention and Series S acceptance remain open.

Keep room admission and sender/team identity trusted, expire inactive rooms, bound messages and queues, and keep credentials and authenticated traffic out of URLs, logs and offline caches. Validate spoofing, replay, ownership, disconnect and final-frame acknowledgement before wider rollout. The SQL gameplay relay remains a verification path. At the historically configured 100,000-message application cap, continuous 30 Hz frame and ACK traffic would exhaust the allowance in about 28 minutes before other traffic. Keep any real-project probes bounded.

## Retired infrastructure and history

Railway and Docker are retired for this project. Repository cleanup alone provides no evidence about old external services, grants, domains, tokens or billing. The [historical hosting and transport record](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/FREE_HOSTING.md) contains the original migration notes, probe runs, throughput measurements and Railway observations. Use [the release guide](docs/VERCEL_RELEASES.md) for the current publishing procedure.
