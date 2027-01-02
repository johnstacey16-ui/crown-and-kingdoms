# Series S performance handoff · 1 January 2027

Read this from `development`. The owner resumed this handoff for the Xbox investigation. Keep it current as work proceeds. Check the actual GitHub heads and latest CI before continuing.

Follow [standing approval](../../AGENTS.md) for continued work, reviewed merges and verified releases. Earlier requests to pause for approval below are historical. Physical testing stays with John.

## Current production · 2 January 2027

[Release #412](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/412) is live at `ea66caeefe711d810a31c7fc9fd57358935fbb57`. Includes #410 setup, offline fixes and artwork through #411. [Checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53248307910) passed. Vercel succeeded. Seven production files matched and the simulated input test passed against the live files. Physical Xbox results pending. Rollback branch `rollback/pre-410-6131e7d`.

Xbox Edge startup guide. The game cannot inspect the Edge switches. On detected Xbox, verify the address-bar controller icon and Use game controls, then press A if the Xbox hardware renderer was identified. Otherwise check the green Use graphics acceleration when available switch in Edge settings and press X to confirm. A fresh controller press is required on each load. A masked console with no Xbox renderer evidence cannot be distinguished from desktop. Check startup with browsing controls, game controls, settings refocus and restart. John observed the controller prompt with acceleration enabled on #412. Neither prompt appeared with acceleration disabled after restart and clearing cookies. The renderer was not recorded. The new fallback offers both instructions on Edge with software or unavailable renderer evidence without changing the console cache policy. Continue on PC is only for unconfirmed devices. Use ?xboxSetup=1 to request help explicitly. Retest both settings after release.

Next physical baseline: fresh online Xbox Edge on the plain [live URL](https://crown-and-kingdoms.vercel.app/), without cache query overrides; Large Battle Test → Full → Resume, zoom 1.00 and steady camera if practical. Capture the full report (or photo) and whether the map stayed visible. Both `adapter` and `user-agent` detection are valid; record cache read mode, hint counts, losses and end adapter. If detection is none, save that report before trying `?unitCache=read` in a separately labelled run. Do not infer ordinary-play stability or higher FPS from one fixture.

## Bitmap lifetime checks shipped in #404

The optional offline bitmap fixture could retain a released atlas until exit and can request duplicate bitmaps for a shared source. Synthetic image tests reproduced both cases. The fix retires the released copy, updates held bytes, and leaves other conversions running. Late results after timeout or exit are closed. These checks measure ownership, not physical GPU memory or FPS. No change to the plain production baseline.

## Combined validation of #397 and #398 (shipped in #401)

Based on development `35defb8a`. Both branches passed individual quick and focused checks. The combined branch includes both test files (302 standalone files total). Do not apply the two original PRs again. The offline bitmap fixture now blocks gameplay commands while preparing. Check Menu, disconnect and recovery after loading or fallback on Series S. Physical FPS and crash recovery remain unverified.

## Terrain scan experiment on `perf/series-s-terrain-rows`

Development base `35defb8a`. The row bounds preserve the original final visibility check. The standalone Node regression compared 90 synthetic views against the rectangular scan, with identical visible tile order and 112,824 vs 189,104 candidate visits. No hardware result yet. Check fog and terrain edges while panning at fractional zoom. Compare matched Large Battle reports on the same revision with and without the change before attributing any FPS difference. Production remains the baseline.

## Historical release blocker after #343 integration · 31 December 2026

Owner authorized conditional release. PR #343 passed quick/focused on [53013760893](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53013760893), merged safely into development at `f6093d0d976ea939653158b1aab9f133366809a3` with full acceptance markers. Main remains `361c61406a45932fce06700f3847843b0c109bb9`; rollback branch `rollback/pre-343-361c614` preserves it. No release PR or deployment triggered.

[Combined acceptance run 53014322396](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53014322396) passed seeded AI; Chromium failed in [job 164151613851](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/53014322396/job/164151613851) with `Missing mandatory painted age art for settlement team 0 age 0` at tests/browser/building-age-details.mjs:5 via battlefield-art.mjs:117. Room layout and desktop controls passed; Xbox software step skipped after Chromium failure. Focused/campaign and standalone jobs still running at time of record; recheck their final outcomes. **Dot:** investigate Settlement building art availability across age/team and satisfy the existing mandatory painted-art contract; do not weaken the test or claim acceptance from procedural fallbacks. No duplicate gameplay work by engine lane. Revalidate exact combined candidate after correction before release; preserve original graphics quality and fixed simulation. No physical Xbox result for #343 yet.

## Pending masked Xbox detection candidate · 31 December 2026

Owner's #335 Full report (17:57:38 UTC): map visible, one world canvas loss at tick 223, restored after 837 ms. Xbox browser detected false; cache default; zero hint requests. Start/end WebGL adapter SraKmd_arden. Completed tick 600 at 2.14 instantaneous FPS, 585.9 MiB estimated graphics storage (not actual GPU residency). Zoom 1.46 differs from earlier 1.00 trials, so do not compare FPS directly. Traced repeat reads 15/356/118 with 102.6/6241.8/3447.8 ms respectively (9.7922 s summed); no unclassified reads. These timings can include preparation and must not be treated as exclusive frame time. Exact GPU process crash status unknown without the same-session Edge export.

Candidate 79d0841d1a0fedbfbe0e249193a5284edeea5c43 on fix/xbox-masked-adapter-detection, based on development ea6845a (Muisca #341). Explicit Xbox UA remains sufficient; masked Edge uses one tiny temporary startup WebGL probe and the exact observed SraKmd_arden hardware signature, released immediately via existing probe cleanup. Do not treat generic AMD/Microsoft GPUs or gamepads as Xbox. Explicit unitCache and battleCache overrides retain precedence; report indicates user-agent/adapter/none. No new persistent settings, sprite pixels, simulation, or budget changes. Targeted Series S Node suite 44/44 against pinned development source plus candidate; physical Xbox and combined CI pending. No extra probe per frame or recovery; a failed/unavailable probe falls back to UA/override behavior. Actual masked UA string not captured, so retest detection on Series S Edge; if unsuccessful use unitCache=read and capture fresh evidence. Startup probe cost and context behavior need hardware verification. Repeat reads remain separate investigation; earlier 2 MiB reuse did not consistently improve Xbox timing.

## Production #335 Xbox default and read timing · 31 December 2026

#334 candidate f2007714fada5d80b6f3bfb7df919e38abd5afc9 passed development 52994034309 and release 52994057366 with 2481 focused tests each. Local Series S suite 42/42. Production 361c61406a45932fce06700f3847843b0c109bb9 matched with zero file differences. [Vercel success via GitHub](https://vercel.com/acme-a675/crown-and-kingdoms/6vjDrSndMp4iFZ37N4v7iU5AiN75), direct lookup 404. Development fast-forward verified before this note. Rollback rollback/pre-335-7980a7a at 7980a7a444177f4c9dc4ceb5271bab80d2704a36. Public Chrome Small with unitCache=read correctly reported Xbox false and read mode. At tick 180 recorded 81 first and 46 repeated reads. Offline operation, visual parity and physical Xbox verification still outstanding.

Xbox user agents request willReadFrequently for retained troop tints and crops in ordinary play and benchmarks. Use ?unitCache=default to revert or ?unitCache=read if Xbox identification is masked. battleCache overrides only benchmarks. No changes to world/HUD, art sizes, simulation or cache budgets. Reports classify traced source reads across teams by image and rectangle, bounded to 4096 keys. Check actual Xbox detection, ordinary play graphics, losses and frame times before accepting. No FPS improvement established.

## #333 Series S Medium default control · 31 December 13:15 UTC

Owner saw map and reported three crashes. Completed 600. Default cache, zero hint requests. SraKmd_arden initially, end adapter unavailable. Three separate recovered episodes across five canvas losses. World only at 77 (539 ms), world and HUD twice at 374 (959 and 553 ms). Last two started 7448 ms apart without simulation advancing. Camera stable, visible units 76/65/38. Peak untracked gap 6816.6 ms at 351 versus 473 and 219.6 ms in the two same-build Medium read runs with zero losses and hardware at both ends. Edge export at 13:16:46 UTC confirms three GPU process crashes. At 13:14:04.764, 13:14:43.782 and 13:15:04.010 D3D11 Texture2D allocation failed (0x8007000E), each followed by GL_OUT_OF_MEMORY and RESULT_CODE_GPU_EXIT_ON_CONTEXT_LOST. Canvas, compositing and rasterization software only afterward, WebGL disabled. Browser and game counts agree but event spacing differs, so do not assign process exits to exact ticks. Same-release Medium and Full read-hint GPU exports showed zero crashes and no such failures. Strong support for Xbox-specific validation in ordinary play. Exact failed texture and GPU residency unknown. Recovery reset session counters.

Ticks 180/360/600. FPS 6.00/0.51/20.00, frame ms 166.8/1968.9/50, simulation 12.6/16.1/3.6, drawing 75.9/1842.3/13, unit drawing 55.1/1476/4.2, canvases 677/916/1015, graphics estimates MiB 553.9/558.9/583.9.

## #333 Series S Full cache read repeat · 31 December 13:10 UTC

Owner saw map and reported zero crashes. Completed tick 600, no canvas losses, SraKmd_arden both probes, normal warmup. No separate Edge log for this repeat. Stable camera, visible units 162/130/94. Tint 751/751 and crop 910/910 requests reported true. Largest untracked gap 203.1 ms. Overall 198 frames in 35802.7 ms (5.53 FPS), late 36 in 13880.3 ms (2.59 FPS). Unit reads 2240.5/6609/3524.6 ms, 34.6% of elapsed frame time. Investigate repeated versus first source reads before changing cache budgets.

Ticks 180/360/600. FPS 19.92/2.07/7.50, frame ms 50.2/484/133.4, simulation 19.3/43.1/8.5, drawing 31.7/388.8/67.6, unit drawing 15.9/300.2/37.6, canvases 1043/1134/1099, graphics estimates MiB 581.3/588.9/589.1. Two Medium and two Full clean with hint. Earlier failing controls on #331. Keep opt-in pending same-build control and ordinary play checks.

## #333 Series S Full cache read · 31 December 13:05 UTC

Owner saw map and reported no crash. Completed tick 600, zero canvas losses, SraKmd_arden on both probes. Edge GPU export 13:07:37 UTC after Full shows GPU process crash count 0, SraKmd_arden and accelerated Canvas, compositing, rasterization and WebGL. No Texture2D allocation failure, 0x8007000E or GL_OUT_OF_MEMORY logged. One unsupported EGL context version error as in Medium. Repeat Full before generalizing. Normal warmup. Tint 738/738 and crop 895/895 requests reported true. Camera stable. Visible units 162/130/94. Session 209 frames in 33150.2 ms (6.30 FPS). Stage averages 14.95/5.86/2.46 FPS. Late unit reads 4010.7 ms over 35 frames in 14247.7 ms. Largest untracked gap 285.8 ms. Two Medium runs and one Full without reported crashes. Late slowdown unresolved. Opt-in only.

Ticks 180/360/600. FPS 14.95/3.33/5.45, frame ms 66.9/300.3/183.5, simulation 17.5/65/55.2, drawing 33.8/190.1/29.2, unit drawing 10.7/118.8/10.7, canvases 1039/1143/1102, graphics estimates MiB 581.1/588.9/588.8.

## #333 Xbox Medium cache read repeat · 31 December 13:02 UTC

Owner saw the map and reported no crashes. Completed 600 with zero canvas losses and SraKmd_arden at both probes for the second consecutive run. No separate Edge GPU log for this repeat. Tint 611/611 and crop 622/622 reported true. Camera stable. Visible units 76/65/38. Largest untracked gap 219.6 ms versus 473.0 ms previously. Session 367 frames in 21421.6 ms (17.13 FPS vs 13.35 before), late 51 frames in 8525.2 ms (5.98 FPS vs 5.94). Late slowdown remains. Next Full with battleCache=read. No default change.

Ticks 180/360/600. FPS 60.24/6.66/11.99, frame ms 16.6/150.1/83.4, simulation 4.1/7.1/8.2, drawing 20.4/48.8/25.0, unit drawing 11.6/15.7/8.2, canvases 836/1018/1043, estimated graphics MiB 574.0/582.8/585.9.

## #333 physical Series S Medium cache read · 31 December 12:58 UTC

Owner reports zero crashes. Completed tick 600, no canvas losses, SraKmd_arden at both probes. Normal warmup. Tint 595/595 and crop 598/598 requests reported true. Four preceding #331 runs each logged three episodes and ended with unavailable adapter. Peak untracked gap 473 ms versus 2324.8–5124.6 ms previously. One run only. Owner confirmed map visible throughout. Edge GPU export 12:59:45 UTC shows 0 GPU process crashes, SraKmd_arden and accelerated Canvas, compositing, rasterization and WebGL. No 0x8007000E, Texture2D allocation errors or GL_OUT_OF_MEMORY logged. An unsupported EGL context version was logged separately. Repeat Medium read after fresh Edge restart to check reproducibility before Full. No direct evidence of reduced GPU memory usage.

Ticks 180/360/600. FPS 19.96/6.66/7.50, frame ms 50.1/150.2/133.3, simulation 9.7/16.6/9.0, drawing 29.5/67.7/30.2, unit drawing 14.7/38.8/10.7, canvases 837/1010/1034, estimated graphics MiB 574.1/582.6/585.8. Stable camera, visible units 76/65/38. Stage averages 25.26/12.94/5.94 FPS, overall 319 frames in 23890.8 ms. Late performance still poor.

## Production #333 unit cache comparison · 31 December 2026

#332 candidate 422f1ecad427d16abeb423ecfbdefbb6608e3f28 passed development 52967941228 and release 52967963260 with 2479 focused tests each. Local Series S suite 40/40. Production 7980a7a444177f4c9dc4ceb5271bab80d2704a36 matched with zero file differences. [Vercel success via GitHub](https://vercel.com/acme-a675/crown-and-kingdoms/AARdAHjtc9MmuQ6UWCpoCv1NHKGn), direct lookup 404. Development fast-forward verified before this note. Rollback rollback/pre-333-7a8a917 at 7a8a917173294798735517f96eff76a6e513c4e1. Public Chrome Small saved report after tick 180 showed read mode with 306/306 tint and 190/190 crop requests reported true, normal warmup, adapter unavailable. Offline operation and physical Xbox performance unverified.

 Compare normal Medium with ?battleSize=medium&battleCache=read using fresh Edge starts, acceleration on, normal warmup. Only retained troop tint and crop contexts request willReadFrequently at creation. Scratch already requests it. World, HUD, cache limits and source art unchanged. Report creation requests and returned true attributes separately. Neither proves CPU backing. Compare visual quality, frame times, losses and same-session edge://gpu texture allocation failures. Upload costs could offset any gains. Physical acceptance outstanding.

## Xbox Edge GPU evidence · 31 December 2026 after Medium normal repeat

Owner supplied edge://gpu after the 12:38 run. Three GPU process crashes. At 12:37:51.114, 12:38:06.635 and 12:38:26.833 ANGLE D3D11 ResourceManager11 failed to allocate Texture2D (HRESULT 0x8007000E). Each led to GL_OUT_OF_MEMORY, shared context loss and RESULT_CODE_GPU_EXIT_ON_CONTEXT_LOST. These are browser process events, distinct from five individual canvas losses. Subsequent shared context creation failures. Current Canvas, compositing and rasterization software only, WebGL disabled. Hardware section still identifies SraKmd_arden. Do not treat late speedups as confirmed hardware performance.

Failure mechanism established for this session. Exact texture, allocation budget and fallback tick unknown. Game estimates are not actual GPU residency. Next audit peak simultaneous texture use, atlas uploads, temporary surfaces and release/rebuild overlap during recovery. Preserve artwork quality and simulation. No need to repeat warmup comparison.

## #331 Medium normal repeat and paired result · 31 December 12:38 UTC

Owner saw three or four interruptions. Three logged episodes. Check same-session edge://gpu Problems Detected and Log Messages before restart if available. Normal completed. World loss 64 (534 ms), world and HUD 250 (653 ms) and 308 (553 ms). Stage warm attempts 104/408/243 and creations 44/22/0. Peak untracked gaps 2673.7/1379.4/127.8 ms. Late 104 frames in 8208 ms (12.67 FPS). Camera stable. Visible units 76/65/38.

Ticks 180/360/600. FPS 5.45/5.99/8.57, frame ms 183.6/166.9/116.7, simulation 14.2/16.6/5.4, drawing 48.8/93.2/34.5, units 29.7/76.5/7.5, canvases 675/815/1034, estimated MiB 553.4/566.5/585.2.

All four runs normal/defer/defer/normal show three distinct episodes each, world only then twice world + HUD. SraKmd_arden initially and adapter unavailable at end on all four. No evidence to ship deferral as a fix. Late improvement also occurred with normal warmup. Check loss counting and adapter evidence before assuming renderer fallback. Fresh starts and map appearance unconfirmed.

## #331 Medium deferred repeat · 31 December 12:33 UTC

Owner corrected the count to three crashes. Three logged loss episodes, five canvas losses. World only at tick 57 (576 ms), world and HUD at 79 (558 ms) and 234 (580 ms). Completed 600. SraKmd_arden initially, end probe unavailable. Camera stable, 76/65/38 visible units. Map appearance and fresh start unconfirmed. Zero speculative attempts or creations. Stage peak untracked gaps 2324.8/470.7/136.2 ms. No late losses in either deferred run, but late frame rate fell from 117 frames in 8091.2 ms (14.46 FPS) to 52 in 9375.9 ms (5.55 FPS). Next normal Medium to complete reverse order.

Ticks 180/360/600. FPS 9.98/20.00/5.99, frame ms 100.2/50/166.9, simulation 23/3.7/10, draw 34.1/14.9/59.5, unit draw 19.3/4.5/26.9, canvases 759/991/1024, estimated graphics MiB 558.2/581.3/585.1.

## #331 Xbox Medium deferred · 31 December 12:28 UTC

Owner reported three crashes, completed tick 600. SraKmd_arden at start, end adapter unavailable in both runs. Deferred play recorded zero speculative attempts and creations across all stages versus 646 attempts and 53 creations normally. Still three incidents, five canvas losses. World at 238 (567 ms), world and HUD at 318 (541 ms) and 321 (543 ms). Just three simulation ticks but 7283 ms between final loss onsets. No losses after 321. Camera stable, visible units 76/65/38. Visual map status and fresh start unconfirmed.

Ticks 180/360/600. FPS 1.33/4.28/8.57, frame ms 750.1/233.5/116.7, sim 160.3/16.6/14.2, draw 326/183.7/25.3, units 175.9/125.7/14, canvases 797/800/1040, graphics estimates MiB 573.7/563.5/585.3. Stage untracked peaks 3494/2581.2/115.9 ms. Stage unit reads 4722.7/8170/1207.5 ms. Recovery resets some counters. Avoid inferring a sustained speedup from tick 600. Active speculative tint work is unnecessary for loss. Next reverse order with fresh Edge starts, deferred first. Investigate recovery timing if clustering repeats.

## #331 Xbox Medium normal · 31 December 12:23 UTC

SraKmd_arden, normal warmup, completed. Owner reported three crashes. World loss at 302, paired world/HUD losses at 394 and 573. All restored (754/536/571 ms from first loss to last restore per incident). Five canvas losses across three incidents. Camera stable, visible units 76/65/38. Map appearance and fresh start unconfirmed.

Ticks 180/360/600 respectively. FPS 1.36/5.00/3.53, frame ms 734.1/200.2/283.6, sim 88.8/2.8/9.7, draw 484.8/75.8/255.5, units 319.9/29.1/217.5, canvases 734/865/635, graphics MiB estimated 565.3/574.2/544.0. Stage warm attempts 47/349/250, created 27/10/16. Untracked gaps 5124.6 ms at 294 and 3468.4 ms at 550, zero warm creations on both frames. Cause unknown. Next Medium deferred with acceleration on.

## Production #331 · 31 December 2026

#330 candidate 11ddd6553b7dff81d7deede23060181f53bba0c9 passed development 52962787813 and release 52962820846 with 2478 focused tests each. Production 7a8a917173294798735517f96eff76a6e513c4e1 matched with zero file differences. [Vercel success via GitHub](https://vercel.com/acme-a675/crown-and-kingdoms/8KtVYqgMb74wniHM873Q2V9TcHCj), direct lookup 404. Development fast-forwarded before this note. Rollback rollback/pre-331-1518295 at 1518295fb10dc6028c4d7d2766a24b7a7b4ec400. Public Chrome Small saved report through tick 221 showed defer, zero warm attempts, stage gaps and no loss. Much of the view was black with terrain and units visible on the left. Offline operation unverified. Physical Series S Medium hardware normal then deferred on fresh Edge starts pending.

## Development experiment · 31 December 2026 · Background tint preparation

The tick 128 figure 99.7% describes occupancy of the troop tint pixel budget. No cache hit rate or GPU limit can be inferred. The long unattributed interval is a timing residual, not a GPU measurement.

After release, compare Medium default with `?battleSize=medium&battleWarmup=defer`. The latter skips roster tint and prediction processing only during fixture play. Paused preparation, required recovery, procedural sprite preparation and demand rendering stay enabled. Use matching settings, same delay before Resume and fresh Edge starts, alternating modes. Check Play tint warmup, attempts, creations and reads by stage. Warm time includes procedural work. If control has no speculative work the comparison is inconclusive.

Compare the largest untracked gap through tick 180 and its five-frame history, then later stages through 600 for displaced stalls. Each interval belongs to the frame ending at the next callback. A pending draw at loss lacks a completed interval. Track observed interruptions separately. Require repeated evidence before adopting any default change.

## Xbox Medium retest after #329 · 31 December 2026

Owner reported one interruption. Only the world canvas logged loss and restoration at tick 135, 548 ms between events. This interval excludes any additional delay before gameplay resumed. No HUD loss logged. Both WebGL probes identified SraKmd_arden. Camera (-800, 1642.5) held from the first sample through all checkpoints. Queued units 76/65/38, resources 18/22/24. No empty queues in this run. Late stage 44 frames in 15950.1 ms (2.76 FPS). Stability and performance remain open. Reopened raw report matched the completed capture. The last completed sample (sequence 549 at tick 128) began 11358.2 ms after report start. Its 4097.9 ms animation-frame interval included 573.2 ms measured loop and 105.6 ms tracing, leaving 3419.1 ms unattributed. Next callback timestamp approximately 15456.1 ms, world loss event at 15929 ms (tick 135) with 744 canvases and 563.0 MiB estimated. No completed timing for tick 135. Tick 128 draw 464.9 ms including units 246.2 ms, unit read 142.5 ms, UI 128.8 ms. Troop tint cache 16728778/16777216 pixels, four evictions, 110 warmup entries pending. Ticks 360 and 600 had higher cache occupancy and more canvases without further loss. No established cause. Prioritise capturing frame phase and timing at loss without extra readbacks. Compare active warmup against completed warmup separately.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default   Loss ticks 135
TICK                         180         360         600
FPS                         2.22        1.93        3.51
Frame ms                   450.4       517.3       284.5
Simulation ms                6.5        10.0         4.7
Draw ms                     94.3        52.5       218.3
Units draw ms               18.9        25.0        69.2
Chunk ms                     2.9         0.9         0.3
Gap ms                     348.8       446.9        61.3
Recent mean ms             681.6       739.5       518.3
Recent median ms           483.9       533.9       367.1
Recent p95 ms             1468.1      1651.6      1351.4
Recent max ms             1468.1      1968.7      1968.7
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     634         955        1036
Graphics est. MiB          550.1       581.8       585.9
Interruptions                  1           1           1
FULL RESULTS   /   MEDIUM
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T11:34:13.463Z
Canvas loss ticks   135
End adapter probe   hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
First world view   {"tick":7,"cameraX":-800,"cameraY":1642.5,"zoom":1,"screenWidth":1600,"screenHeight":799,"x0":37,"x1":90,"y0":37,"y1":90,"alive":192,"positioned":192,"inBounds":152,"visible":38,"onScreen":38,"queuedUnits":38,"queuedBuildings":0,"queuedResources":6,"emptyQueue":false}
15929 ms · tick 135 · world lost
16477 ms · tick 135 · world restored
```

## Camera fix released · 31 December 2026

PR #329 released 1518295fb10dc6028c4d7d2766a24b7a7b4ec400 from bc39adc748e0c28280e4f1ef7ebd8e18099535a6 with zero file differences. Development run 52950204551 and release run 52952302857 passed 2476 focused tests each. GitHub reported [Vercel success](https://vercel.com/acme-a675/crown-and-kingdoms/7amGHmK1QV2trkTEDrLTg5C2d8yf). Direct deployment lookup returned 404. Previous production b14f945f06556f1fb5ed1123cfa51ab46c4611dd. Verified development fast-forward before this note.

Public Chrome Medium with mouse Resume and pointer parked at the top edge completed and saved. Camera (-681.5, 1574) remained fixed at 180, 360 and 600 with 76, 65 and 42 queued units and no interruptions. Repeat on Series S with acceleration ON. This addresses passive scrolling only. Earlier context losses and frame stalls remain open.

## Medium repeat · 31 December 2026 · Passive edge scrolling

Owner reported black map without crashes. Hardware probe both ends, zero canvas losses. Exclude FPS from rendered comparisons. Initial camera Y 1572.43 versus centred 1642.5. At ticks 180/360/600 X stayed -800, Y reached -383.5, both tile bounds 0–27, ten units in bounds, none visible and all three object queues empty.

At logical 1600 × 799 a stationary top-edge mouse pointer with a 100.1 ms first input step reproduced both Y values, bounds and empty queue in headless Medium. This demonstrates a mechanism, not the original input source. Suppress passive pointer and idle controller cursor edge scrolling only while a Large Battle report is active. Preserve explicit pan controls and regular gameplay. Retest after release with the pointer at the top edge. Separate from unresolved graphics context losses.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                        59.88       59.88       30.40
Frame ms                    16.7        16.7        32.9
Simulation ms                3.7         5.0         7.5
Draw ms                      4.1        11.9        14.9
Units draw ms                0.0         0.0         0.0
Chunk ms                     0.0         0.2         0.4
Gap ms                       8.5         0.0         9.8
Recent mean ms              16.7        23.4        41.4
Recent median ms            16.7        17.1        33.7
Recent p95 ms               16.7        33.9        83.5
Recent max ms               16.8        83.2       133.4
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                  0           0           0
Canvases                     701         701         701
Graphics est. MiB          558.9       558.9       558.9
Interruptions                  0           0           0
FULL RESULTS   /   MEDIUM
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T10:40:26.703Z
Canvas loss ticks   none
End adapter probe   hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
First world view   {"tick":3,"cameraX":-800,"cameraY":1572.4299999999998,"zoom":1,"screenWidth":1600,"screenHeight":799,"x0":35,"x1":88,"y0":35,"y1":88,"alive":192,"positioned":192,"inBounds":152,"visible":38,"onScreen":38,"queuedUnits":38,"queuedBuildings":0,"queuedResources":6,"emptyQueue":false}
```

## Medium follow-up · 31 December 2026 · Both probes SraKmd_arden, no losses

Normal Edge ON requested. Owner reported no crashes. New report format. Both WebGL probes identified SraKmd_arden, which does not establish the Canvas2D path. Camera and queues matched the preceding InPrivate test (units 76/65/38 and resources 18/22/24). Late stage 32 frames in 17250.6 ms (1.86 FPS versus 4.92 InPrivate with unknown adapter). Late unit reads 2112.3 ms, cleanup 376.4 ms. Tick 360 unit read 173.4 ms and unit canvas 98.9 ms. Tick 600 had a 334.4 ms untracked gap. Stability and slow frames remain separate issues. Repeat Medium in the same session to test carry-over.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                         3.00        1.58        2.31
Frame ms                   333.4       634.0       433.7
Simulation ms               28.4        66.6        39.2
Draw ms                    205.5       476.3        57.5
Units draw ms              147.7       362.8        37.1
Chunk ms                     0.3         1.2         0.4
Gap ms                      99.4        89.2       336.1
Recent mean ms             154.6       369.5       567.2
Recent median ms           100.1       250.3       442.1
Recent p95 ms              500.4      1000.8      1201.1
Recent max ms              583.9      1952.0      1952.0
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     825         964        1007
Graphics est. MiB          573.4       582.5       585.9
Interruptions                  0           0           0
FULL RESULTS   /   MEDIUM
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T10:36:46.970Z
Canvas loss ticks   none
End adapter probe   hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
First world view   {"tick":0,"cameraX":-800,"cameraY":1642.5,"zoom":1,"screenWidth":1600,"screenHeight":799,"x0":37,"x1":90,"y0":37,"y1":90,"alive":192,"positioned":192,"inBounds":152,"visible":38,"onScreen":38,"queuedUnits":38,"queuedBuildings":0,"queuedResources":6,"emptyQueue":false}
```

## Medium follow-up · 31 December 2026 · New diagnostics confirmed

Requested InPrivate with acceleration ON. Owner reported zero crashes. No canvas losses. Both adapter probes unavailable, so actual rendering path unknown. Camera held at (-800, 1642.5). Queued units 76/65/38, resources 18/22/24, buildings 0/0/0. No empty queues. Late 45 frames in 9142.2 ms (4.92 FPS) versus 51 in 8842 ms (5.77 FPS) on prior interrupted run. Do not attribute stability to cache or profile from one run. Compare the same updated report in regular Edge after a full restart with the same settings.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
unconfirmed · adapter unavailable
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                         9.99        6.66        5.45
Frame ms                   100.1       150.2       183.5
Simulation ms               15.7        20.7         7.1
Draw ms                     67.8        65.0        96.3
Units draw ms               45.7        46.8        79.8
Chunk ms                     0.2         0.6         1.0
Gap ms                      16.4        63.6        79.6
Recent mean ms             131.7       132.1       212.4
Recent median ms            66.7        91.8       175.2
Recent p95 ms              383.8       333.6       417.2
Recent max ms              900.9       517.2       600.6
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     804        1013        1038
Graphics est. MiB          574.0       582.8       585.7
Interruptions                  0           0           0
FULL RESULTS   /   MEDIUM
unconfirmed · adapter unavailable
Captured 2026-12-31T07:56:16.150Z
Canvas loss ticks   none
End adapter probe   unconfirmed · adapter unavailable
First world view   {"tick":1,"cameraX":-800,"cameraY":1642.5,"zoom":1,"screenWidth":1600,"screenHeight":799,"x0":37,"x1":90,"y0":37,"y1":90,"alive":192,"positioned":192,"inBounds":152,"visible":38,"onScreen":38,"queuedUnits":38,"queuedBuildings":0,"queuedResources":6,"emptyQueue":false}
```

## Xbox Medium follow-up · 31 December 2026 · Legacy report format confirmed

Owner reported three recoverable black screens, the first before pressing Resume. Five canvas losses at ticks 0, 127, 127, 219, 219. A tick-zero loss also appeared on the prior hardware Medium retry. Active combat was not required for this first observed interruption. All three captures completed. No end adapter, camera, queue or per-canvas event rows in the pasted scorecard despite capture after #328. Reopened report matched the original text and capture time exactly. Parsed raw JSON lacks startedMs, contextEvents, firstView, endRenderer and all checkpoint view objects. This run used the older report format. Cache or tab reuse is possible but unproven. The last stored loss at 219 references a prior completed frame at tick 211 (951 ms interval, 530.3 ms draw, 765 canvases). The separate 3-canvas snapshot at loss may reflect recovery cleanup. No causal attribution. Next isolate the client with a fresh InPrivate Medium run, preserving normal-profile data. Do not infer canvas identity or adapter continuity from this paste.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default   Loss ticks 127, 219, 219
TICK                         180         360         600
FPS                         4.99       20.00        7.50
Frame ms                   200.3        50.0       133.4
Simulation ms               24.1         6.8        30.2
Draw ms                    144.5        13.3        20.9
Units draw ms              119.7         4.3        10.8
Chunk ms                     0.3         0.2         0.5
Gap ms                      31.5        29.7        81.7
Recent mean ms             769.5       189.6       156.0
Recent median ms           375.4        66.7       133.5
Recent p95 ms             2485.7       734.0       333.7
Recent max ms             2485.7      1367.9       467.1
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     635         990        1028
Graphics est. MiB          548.9       581.3       585.3
Interruptions                  3           5           5
FULL RESULTS   /   MEDIUM
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T07:48:57.894Z
Canvas loss ticks   0, 127, 127, 219, 219
```

## Released diagnostics · 31 December 2026 · Pending physical verification

Owner approved #327 and release #328. Development 0a5bc606e517037b90217c7aea3835386a078651 passed [validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52925159942) with 2475 focused tests and [release checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52925193970). Local Series S suite 36/36. Production b14f945f06556f1fb5ed1123cfa51ab46c4611dd has no file differences from the candidate. [Vercel status](https://vercel.com/acme-a675/crown-and-kingdoms/3CMb1JZU4Lf99p4VU4p591fJAM8N) successful via GitHub. Direct connector returned 404. Development fast-forward verified. Previous production 585511de8c8f69f7b1f4703e0103c1cb67ad2422.

Public cloud Chrome Medium completed with first view at tick 7, queued units 76 / 65 / 42, empty queue false throughout and final adapter unavailable. This is browser smoke evidence only.

Local headless experiment at 1920 × 959, default zoom, 30 control and simulation steps per second, no stick input. Fresh Medium started centred. A deliberately bottom-centred cursor (960,959) triggered edge scrolling. Camera Y moved from 1562.5 to 3600.5 by tick 180. At 180/360/600 each sample had 10 units in bounds but zero passing visibility, no queued units, buildings or resources. Centred control queued 76 / 65 / 42. This reproduces empty queues, not a confirmed cause for the Xbox black map or graphics losses. Next physical test is fresh Edge ON Medium.

John confirmed the first ON Medium attempt followed ON Small without restarting Edge and he did not touch the sticks. The black map with visible UI remains unexplained. The prior run’s losses could matter. Camera coordinates and actual queue lengths were not captured then, so neither camera state nor adapter fallback is established.

The first sampled world frame and checkpoint frames now record camera, logical dimensions, zoom, tile bounds, unit filter counts and queued units, buildings and resource nodes. The screen test uses the existing drawing margin. An empty queue is evidence about submitted objects, not proof of black pixels. Compare a fresh Medium start against Medium following Small in the same session. Record each visible interruption separately from per-canvas loss and restore events timed from report startup.

The temporary WebGL adapter probe runs at startup and after saving tick 600, never during recovery. Neither reading establishes Canvas2D acceleration or the renderer between samples. Unavailable means unknown. No gameplay or quality changes intended.

## Xbox Series S · 6 of 6 · ON Full and comparison

Owner saw the map and three recoverable black screens. Five canvas losses at ticks 23, 90 and 148 preceded the first checkpoint. Visible unit counts matched OFF at every capture. Raw RAF intervals were 183.6, 200.2 and 200.2 ms. Unit reads took 1.3, 42.1 and 186.6 ms. Late totals were 50 frames in 9826.4 ms, 2773.8 ms read and 289 evictions.

```text
LARGE BATTLE   /   FULL   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default   Loss ticks 90, 148, 148
TICK                         180         360         600
FPS                         6.00        7.49        3.52
Frame ms                   166.7       133.5       283.7
Simulation ms               24.0         8.1        11.9
Draw ms                    100.1        63.2       203.8
Units draw ms               18.0        54.3       198.2
Chunk ms                     0.0         0.1         0.2
Gap ms                      42.2        61.5        67.8
Recent mean ms             633.9       272.1       196.3
Recent median ms           467.2       183.6       166.9
Recent p95 ms             1301.3      1301.2       383.7
Recent max ms             1301.3      1301.3       734.0
Units / buildings      369 / 238   319 / 240   232 / 240
Visible units                162         130          94
Canvases                     879        1145        1083
Graphics est. MiB          562.8       588.6       588.6
Interruptions                  5           5           5
FULL RESULTS   /   FULL
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T07:14:40.678Z
Canvas loss ticks   23, 90, 90, 148, 148
```

| Size | Late FPS OFF / ON | Late read ms per frame OFF / ON | Canvas losses OFF / ON | Owner recoveries ON |
|---|---|---|---|---|
| Small | 10.09 / 26.14 | 0.57 / 1.98 | 0 / 5 | 3 |
| Medium retry | 5.41 / 8.10 | 20.15 / 16.67 | 0 / 5 | 4 |
| Full | 9.03 / 5.09 | 23.38 / 55.48 | 0 / 5 | 3 |

Late rates exclude early recoveries. One matched pair per size. Keep the separate black-map attempt outside FPS comparisons. Physical stability acceptance remains open. Investigate loss and restoration by canvas and elapsed time, plus missing world output despite visible UI. Profile unit reads separately. These data do not establish the cause of context loss.

## Xbox Series S · 5 of 6 · ON Medium retry · Visible map

Owner observed four recoverable interruptions and a visible map. Five canvas losses at three distinct ticks cannot independently identify all four incidents. All logged losses preceded tick 180. All captures survived and matched OFF Medium visible unit counts.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default   Loss ticks 140, 179, 179
TICK                         180         360         600
FPS                         1.82       14.99        7.49
Frame ms                   550.6        66.7       133.5
Simulation ms               16.4         7.1        19.8
Draw ms                    461.0        15.3        30.8
Units draw ms              328.2         7.5        13.6
Chunk ms                    49.6         0.2         0.8
Gap ms                      73.0        44.0        82.2
Recent mean ms             550.6       170.3       124.0
Recent median ms           550.6        66.7       133.4
Recent p95 ms              550.6       934.2       200.2
Recent max ms              550.6      1634.9       600.6
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     373         905         939
Graphics est. MiB          515.1       573.3       577.3
Interruptions                  5           5           5
FULL RESULTS   /   MEDIUM
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T07:10:47.541Z
Canvas loss ticks   0, 140, 140, 179, 179
```

At 180 unit reads took 308.9 ms of 328.2 ms unit rendering immediately following the loss at 179. No causal conclusion. Raw RAF intervals were 2118.7, 133.4 and 150.2 ms. Late stage 70 frames in 8641.9 ms (8.10 FPS versus 5.41 OFF), 1166.7 ms read and 122 evictions. Building Count was zero even with the map visible, so that field alone cannot identify a black map.

## Xbox Series S · 5 of 6 · ON Medium attempt 1 · Black map

Owner reported no crash, black map and visible outer UI. Acceleration ON requested, adapter unavailable. Simulation completed. Preserve this rendering failure separately and exclude its FPS from normal gameplay comparisons.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
unconfirmed · adapter unavailable
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                        30.03       60.24       15.02
Frame ms                    33.3        16.6        66.6
Simulation ms                4.9         2.6         5.8
Draw ms                      4.6         3.7         6.8
Units draw ms                0.0         0.0         0.0
Chunk ms                     0.0         0.2         0.3
Gap ms                      23.4        10.1        53.6
Recent mean ms              20.0        18.6        21.1
Recent median ms            16.7        16.7        16.7
Recent p95 ms               33.4        33.4        33.5
Recent max ms               33.4        33.4        66.8
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                  0           0           0
Canvases                     672         672         672
Graphics est. MiB          557.8       557.8       557.8
Interruptions                  0           0           0
FULL RESULTS   /   MEDIUM
unconfirmed · adapter unavailable
Captured 2026-12-31T07:05:55.937Z
Canvas loss ticks   none
```

World time 0.1 / 0 / 0.3 ms, UI 2.8 / 3.2 / 5.3 ms. Zero building and node draws at each sample. OFF Medium showed 76 / 65 / 38 visible units at the same population counts. Battle rendered and drawn flags were true despite the black map. No recorded canvas loss. Root cause unknown.

## Xbox Series S · 4 of 6 · ON Small

Owner observed three black screens and three recoveries. Five canvas losses at three distinct simulation ticks match those observations. Count visible incidents separately from loss events. All captures survived.

```text
LARGE BATTLE   /   SMALL   /   COMPLETE   /   saved
hardware · SraKmd_arden
1920 × 959   Zoom 1.00   default   Loss ticks 213, 319, 319
TICK                         180         360         600
FPS                        12.00        2.40       11.98
Frame ms                    83.3       417.1        83.5
Simulation ms               13.1        10.5         6.1
Draw ms                     23.7       374.9        17.6
Units draw ms                6.6       366.7         2.3
Chunk ms                     0.2         0.1         0.6
Gap ms                      46.3        31.4        59.3
Recent mean ms             262.2       483.8        39.2
Recent median ms           133.6       483.8        33.4
Recent p95 ms              650.6       683.9       100.0
Recent max ms              650.7       683.9       116.7
Units / buildings        96 / 63     94 / 71     89 / 71
Visible units                 28          26          21
Canvases                     618         597         810
Graphics est. MiB          543.1       538.8       561.0
Interruptions                  1           5           5
FULL RESULTS   /   SMALL
hardware · ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)
Captured 2026-12-31T07:03:00.001Z
Canvas loss ticks   82, 213, 213, 319, 319
```

Small OFF had zero losses. Matched resolution, zoom and unit counts. At 360 unit reads took 341.9 ms of 366.7 ms unit rendering. Late stage 205 frames in 7841 ms (26.14 FPS vs 10.09 OFF), 404.9 ms read and zero evictions. Late throughput excludes earlier interruptions. Raw RAF intervals were 383.7, 683.9 and 83.4 ms. Cause undetermined.

## Xbox Series S · 3 of 6 · OFF Full

Owner report captured 2026-12-31T06:59:08.898Z. Initial fixture 372 units and 238 buildings. All three OFF runs completed without recorded canvas loss.

```text
LARGE BATTLE   /   FULL   /   COMPLETE   /   saved
software · Microsoft Basic Render Driver
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                         6.66        3.00        4.00
Frame ms                   150.1       333.7       250.3
Simulation ms               12.7        19.2        14.5
Draw ms                     90.9       256.5       172.4
Units draw ms                5.7       246.6       166.2
Chunk ms                     0.1         0.1         0.2
Gap ms                      46.2        57.8        63.2
Recent mean ms             169.7       168.5       107.0
Recent median ms            91.8       116.8        83.4
Recent p95 ms              750.7       350.4       233.6
Recent max ms              817.4       450.5       283.6
Units / buildings      369 / 238   319 / 240   232 / 240
Visible units                162         130          94
Canvases                    1032        1129        1089
Graphics est. MiB          580.9       588.8       588.9
Interruptions                  0           0           0
```

Unit read time was 0.3, 222.2 and 156.3 ms. At ticks 360 and 600 this was 90% and 94% of unit rendering. Raw RAF intervals were 200.2, 166.8 and 133.4 ms. Late totals were 74 frames in 8191.4 ms (9.03 FPS), 1730.4 ms read and 327 evictions. Late throughput exceeded Medium (5.41 FPS) despite lower checkpoint FPS. Compare matched ON runs before inferring a cause.

## Xbox Series S · 2 of 6 · OFF Medium

Owner report captured 2026-12-31T06:56:53.071Z. Initial fixture 192 units and 120 buildings. All checkpoints present.

```text
LARGE BATTLE   /   MEDIUM   /   COMPLETE   /   saved
software · Microsoft Basic Render Driver
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                         9.98        9.99        7.49
Frame ms                   100.2       100.1       133.5
Simulation ms               17.0         9.9        15.0
Draw ms                     56.9        28.2        36.6
Units draw ms               41.8        12.5        17.2
Chunk ms                     0.2         0.4         0.5
Gap ms                      26.0        60.6        81.1
Recent mean ms              65.3       117.9       193.5
Recent median ms            50.0        50.1       166.9
Recent p95 ms              150.1       350.4       333.7
Recent max ms              317.0       634.0       634.0
Units / buildings      192 / 121   173 / 123   132 / 124
Visible units                 76          65          38
Canvases                     833        1014        1037
Graphics est. MiB          573.9       582.7       585.7
Interruptions                  0           0           0
```

Late stage recorded 46 frames in 8508.4 ms (5.41 FPS versus 10.09 Small). Late read time rose from 46.1 to 926.7 ms and evictions from 26 to 113. The raw RAF intervals were 317.0, 183.5 and 200.2 ms, distinct from the scorecard. No canvas losses. Cause remains open.

## Xbox Series S · 1 of 6 · OFF Small

Owner report captured 2026-12-31T06:54:29.040Z. Initial fixture 96 units and 60 buildings. All checkpoints present. Pasted details extend through Late totals. Copy method unconfirmed. Keep optimisations paused until matched comparisons.

```text
LARGE BATTLE   /   SMALL   /   COMPLETE   /   saved
software · Microsoft Basic Render Driver
1920 × 959   Zoom 1.00   default
TICK                         180         360         600
FPS                        29.94       12.00        9.98
Frame ms                    33.4        83.3       100.2
Simulation ms                3.7        14.6        19.7
Draw ms                     14.9        18.1        13.4
Units draw ms                5.8         8.6         2.0
Chunk ms                     0.2         0.5         0.5
Gap ms                      14.5        50.1        66.1
Recent mean ms              39.5        65.9        99.5
Recent median ms            33.4        33.4       100.1
Recent p95 ms               83.5       150.2       116.8
Recent max ms              150.1       467.2       133.5
Units / buildings        96 / 63     94 / 71     89 / 71
Visible units                 28          26          21
Canvases                     768         898         939
Graphics est. MiB          568.9       575.8       577.9
Interruptions                  0           0           0
```

The late stage recorded 81 frames in 8024.6 ms (10.09 FPS). At 360 the raw frame RAF interval was 133.6 ms. Keep this separate from the scorecard's 83.3 ms. The growing gap remains unexplained.

## Released · Report copying · 31 December 2026

Selectable text and Copy full report apply to completed and reopened reports. Clipboard denial selects the report for native Copy. Verify with Xbox Edge game controls off. #326 released 585511de8c8f69f7b1f4703e0103c1cb67ad2422 from a2ae88213de740f61eadfa835a35af51bd78f5c3. Development run 52918180276 passed 2473 focused tests and release PR run 52918571833 passed. No file differences after merge. GitHub Vercel status succeeded, direct lookup returned 404. Public Chrome saved Small report showed Copied! and Ctrl+A selected all 510 characters. Clipboard readback was empty so verify actual paste in Edge. Development fast-forward verified. Previous production 986f901e4fdb4e33af001697b0c50f15d2eeb579. No simulation or rendering changes.

## Current checkpoint · 31 December 2026 · Series S diagnostics released

Owner approved #324. This supersedes the release holds below. Tested candidate 62bc2b88792d23bd095bf16b5c1cff04c5c55987 passed [development validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52915412267) including quick, focused, Chromium battlefield and multiplayer, and Xbox software contracts. [PR validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52915422129) passed. Optional standalone, AI and campaign jobs were skipped. No reruns. #105 and #221 remain separate.

[Production merge](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/986f901e4fdb4e33af001697b0c50f15d2eeb579) 986f901e4fdb4e33af001697b0c50f15d2eeb579 carried [deploy]. GitHub comparison showed one commit ahead and zero files changed from the candidate. GitHub reported [Vercel success](https://vercel.com/acme-a675/crown-and-kingdoms/8EAakXDbb5UiL8SfssedUobESYjs). Public Edge test URL ?battleSize=small loaded in cloud Chrome, showed 96 units and 60 buildings and opened paused with adapter, canvases, graphics estimate and saved checkpoint. Direct Vercel lookup returned 404 so the public SHA was not independently read. Offline graph passed CI. Live offline mode and full completion remain unverified. Fast-forwarded development with expected head and verified the merge before this docs change. Rollback branch rollback/pre-323-027331e verified at 027331ebc77d20dea189853e985a5c498d149cb1.

All six configurations recorded above. Keep health bar changes paused.

## Previous checkpoint · 31 December 2026 · Automatic battle results

Large Battle Test with the default performance overlay and standard rendering stops on tick 600. Multi-step frames break at 180, 360 and 600 so each sample uses the actual completed frame at that tick. A forced local checkpoint stores the frame, recent timing summary, session and stage counters. Recent statistics cover up to 60 frames since the latest diagnostics reset. Graphics estimates are in MiB.

After release, run small, medium, then full. Resume after a graphics interruption. Captured columns survive the timing reset. Photograph the one-screen results at 600, then close with B, Escape or Back to title. After a crash use `?battleReport=1` before starting another fixture. Both automatic and reopened reports show detailed three-column tables below the comparison. Scroll for every recorded frame, timing, session and stage field. Interruption counts are canvas loss events, so simultaneous HUD and world losses may count twice. The summary shows the last three loss ticks.

Local simulated multi-step and recovery coverage added. Verify timing, full-screen fit, controller exit and real recovery on Xbox. Production remains on hold.

## Previous checkpoint · 31 December 2026 · Battle report controls

Based on development a4a27dcb after #323. Release #324 is on hold. Keep health bar work paused. No main merge or deployment.

- Open `?battleReport=1` on the same origin before another test. Wheel, arrows, Page Up/Down, D-pad up/down and right stick scroll. Click Back to title, press Escape or use B to close. The game loop skips input while the report owns the screen.
- A building checkpoint with intended counts replaces the previous local report before generation. A page exit adds exitAt without replacing the reason or savedAt. Local storage remains best effort.
- 58 Node checks passed locally across picture presets, cache and network startup. On physical Series S verify native wheel and key scrolling, D-pad and right stick direction and speed, no input reaching the title, B exit without a second action, and report retention after Edge exits, crashes or loses context. Browser artwork and desktop controls checks on #324 need separate verification.

## Previous checkpoint · 31 December 2026 · Series S renderer and stability

**Health bar investigation paused.** Keep the shipped single-selection behaviour. All earlier experiment instructions are historical. One diagnostic PR from development 6c1aabb4. Wait for approval before merge or deployment.

John normally ran Xbox Edge with graphics acceleration **OFF** (Microsoft Basic Render Driver, software). Treat every earlier Xbox comparison below, including WebGL tint, ImageBitmap, normal, reuse and health bar runs, as OFF unless the individual setting is unknown, in which case mark it unconfirmed. None establishes hardware performance. Desktop and synthetic evidence remain separate.

With acceleration **ON** (SraKmd_arden, hardware), John's canvas sprite test took 106 ms versus 784 ms OFF. The game itself has sometimes lagged more, gone black or crashed with acceleration ON. The microbenchmark cannot establish the cause or predict game stability.

### After separate release approval

1. Record Edge setting and restart Edge for each configuration. Open Large Battle Test with `?battleSize=small` (96 units, 60 buildings), then `?battleSize=medium` (192, 120), then the default (372, 238) only if stable. Keep camera, zoom, resolution and read mode matched. No normal limits or quality changes.
2. Photograph the paused adapter line and completed-frame overlay. The temporary WebGL probe identifies the browser adapter. It cannot prove Canvas2D acceleration. Record unavailable or masked results as unconfirmed. Compare matched ticks and note black screens, loss or crashes.
3. Before starting another fixture, open `?battleReport=1` on the same origin and profile. The latest localStorage record (`ck_large_battle_latest_v1`) includes startup, the first completed frame, roughly one-second checkpoints, page exit and a retained context-loss snapshot. A hard crash can lose the last interval. Storage failures are shown in the overlay.
4. Canvas count covers unique tracked surfaces including offscreen caches. Estimated MiB includes RGBA backing stores, decoded atlases, bitmap copies, tracked GL and tint buffers. Driver allocations, sharing and browser overhead are unknown. This is not measured VRAM.

Local Node VM with stub browser APIs verified all three fixture counts, invalid-size fallback, adapter labels, storage failure, completed-frame reporting, paused memory refresh and simulated loss persistence. The paused inventory refreshes about once per second without replacing the last gameplay frame. The recovery page shows a short summary above the full data. Browser and physical Series S checks pending.

## Historical checkpoint · 31 December 2026 · single-unit health bars

John superseded the mass health bar experiment in [PR #321](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/321). Show one overhead bar only when a single unit is selected, even at full health. No selection and group selections show none. Mouse and controller share the existing selection state. Building and construction bars are unchanged. The renderer skips the bar-specific max HP lookup for unselected units.

The bitmap diagnostic now reports SINGLE or OFF. The fixture-only override still hides the selected bar. Selected dmg # counts only damaged single selections. The old counts and four-run test plan below are historical. No more performance experiments requested. Local subset passed 109 tests with Chrome skipped locally. Covered single damaged, full, deselected, grouped, and fixture-only override behaviour. No Xbox speed claim. John approved [release #322](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/322). Production `027331ebc77d20dea189853e985a5c498d149cb1` shipped after [release validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52876084005) and [Vercel success](https://vercel.com/acme-a675/crown-and-kingdoms/8L1kUN4zNhrXm2PoZ89Z3nXsuXhn). Previous production preserved at `rollback/pre-321-fc53daf`. PR #321 passed 2,469 focused tests including the single-selection test and Chrome four-team pixel parity. Xbox behaviour remains unverified. No further release approved.

## Historical checkpoint · health bar diagnostics before selection change

John authorised one diagnostic PR from development `2d5c1558` only. No optimisation, merge, release or default change. Earlier instructions below are historical. Stop after this PR and wait for John.

- After a separately approved release, compare Large Battle Test with `?unitRead=bitmap` (HP BARS ON) and `?unitRead=bitmap&hpBars=off` (OFF). Bare `?hpBars=off` also selects the bitmap fixture. Do not mix with other unitRead experiments. Check BITMAP ready 11/11 on both. Use a fresh load for ON, OFF, OFF, ON at seed 202692, zoom 0.89, unchanged camera, near tick 610. Capture both panels including frame counts and overhead.
- OFF suppresses only the visible unit health bar draw in this fixture. Both arms run mhp and count damaged units. Damaged # and Bars drawn # are counts per completed frame. No save, simulation, AI, building bars or cache changes.
- Direct wall timers bracket mhp, the conditional bar call and the final per-unit trace cleanup in the render loop. Earlier tint-scope cleanup stays in Sprite setup. Remainder is signed UNIT less all timed parts, including time between spans and instrumentation. The old HP + exit residual was never a direct health bar timer.
- The table retains phase means and adds frame interval, LOOP, DRAW total and CHUNK. Late starts at tick 361. Late mean, median (midpoint for even n), nearest-rank P95 and max include zeros and use the same most recent 2,048 late frames at most, with n displayed. The original BATTLE TIME summary covers the entire phase. Calibration estimates the extra clock pairs using sampled bar frequency. Collection includes late statistics maintenance and calibration. HUD cost covers the phase table. These costs overlap the existing frame measurements.
- Compare frame interval with UNIT, CHUNK, SIM, GAP and drawing costs. A faster bar timer alone cannot establish a net win. Waits may shift to another call. No Xbox timing for this PR yet.

Local tests passed 109 with Chrome skipped locally. Temporary headless before/after fixture at 0.89 and seven ticks per callback reproduced all 13,872 unit draws across 120 callbacks and the same final 80-draw totals (395 tints, 617 crops, 19,433,617 read pixels) in the baseline and both arms. Across 119 completed frames early/mid/late damaged counts were 272/2,373/6,024 for both arms. Bars drawn totalled 8,669 ON versus 0 OFF. Mock clock and canvases provide counts only. [PR #321](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/321) [hosted focused validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52872277930) passed 2,469 tests at `4ec61890`, zero skipped. Real Chrome 159 ran the four-team pixel comparison. All 44 sheet/colour combinations passed with zero mismatches across 101,056,512 pixels.

## Claude review, 30 December 2026 (reviewed at 3fe8d146)

This checkpoint supersedes earlier plans. Stop developing tint-and-copy WebGL. CPU stays default. Waiting for John's approval overrides autonomous continuation in AGENTS.md for performance work. One approved step per PR to development, then stop. John approved #317 and [release #318](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/318). Production `a52a86e4f6f6137f11a75c867da1978ff0665014` shipped after [release checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52831531000) and [Vercel success](https://vercel.com/acme-a675/crown-and-kingdoms/8P6CtReKaEF99mys6rLXML3wvpBf). Previous production preserved at `rollback/pre-317-d2952c3`. Live [bitmap trial](https://crown-and-kingdoms.vercel.app/?unitRead=bitmap) in cloud Chrome showed BITMAP ready 11/11 sheets, est 96.4 MiB. John supplied all four Xbox runs below. John subsequently approved one diagnostic PR only. John approved merging #319 and deploying [release #320](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/320). Production `fc53daf994b4e4c5b6d652cdefc317e627c19595` passed [release checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52838622514) on the release branch and [Vercel deployment](https://vercel.com/acme-a675/crown-and-kingdoms/5BfyMUs56MWsYjQiWPieA3QFsovn) succeeded. Rollback #318 verified at `rollback/pre-319-a52a86e`. Live cloud Chrome showed BITMAP ready 11/11 and values in EARLY, MID and LATE including all three overhead rows. John supplied the original Series S photo. Corrected readings below. No optimisation or further release approved.

### Bitmap UNIT diagnostics · live for Xbox testing · Xbox acceleration unconfirmed (assume OFF)

Based on development `cdb63456`. Large Battle Test with `?unitRead=bitmap` only, including labelled bitmap fallback. No new cache, rendering, gameplay or simulation changes. The previous normal/bitmap runs below predate this instrumentation. Keep CPU default.

The second HUD table shows ms per completed frame including zeros. Early ends at tick 180, mid at 360, late starts at 361. Read each column alongside its frame count in BATTLE TIME. The next RAF completes the sample. Invalid/paused frames are excluded. GAP is interval less LOOP. TILE excludes FOG.

- UNIT uses the existing outer drawUnit timer. Pose + setup includes entry, position, animation and opening the tint scope. Atlas + cache covers frame selection, tint cache work and checks. Fallback + FX covers procedural sprite selection or generation and dust. Ground covers shadows and selection. Sprite setup includes transforms, LOD, crop-cache work and tint-scope close. Marks + cargo includes rank, work and cargo painting. HP + exit is the remaining interval from the last mark through health bars and trace cleanup, derived by subtraction.
- Read, tint, canvas, write, crop and draw are the original leaf timers. Their elapsed increments are subtracted from atlas and sprite sections before aggregation. Add the 13 components once. Small display rounding differences are expected. None of these wall timers isolate driver or GPU execution.
- Six new clock reads per visible unit, no per-unit records. Timers est. replays 64 empty sequences every 30 completed samples starting with the first per phase, scaled by mean visible units. Collect + probe measures the added aggregation and calibration. Extra HUD measures drawing the new table. These overlap existing times. Do not add them to frame time or mistake the pre-existing trace timer for the extra cost. Calibration is an estimate and excludes asynchronous presentation.
- Seed 202692, zoom 0.89, 120 synthetic callbacks at seven ticks each. A temporary headless harness using mock bitmaps gave identical baseline and diagnostic output, 13,872 unit draws in the same order and 119 completed frames (25/26/68). Both measured 395 tints, 617 crops and 19,433,617 read pixels over the final 80 draws. Mock clocks supply no performance evidence. Local subset passed 107 checks and skipped Chrome. [PR #319](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/319) [hosted focused checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52837375308) passed 2,467 tests at `0091cd47`, none skipped. Confirmed real Chrome 159 ran the four-team comparison on all 11 sheets. All 44 comparisons passed with 101,056,512 pixels checked and zero differing RGBA bytes.
### Release #320 · Series S capture #791, tick 620 · Xbox acceleration unconfirmed (assume OFF)

Zoom 0.89, 2400×1198, DPR 1.20, 229 units, 94 drawn, 240 buildings. Bitmap ready 11/11, estimated 699.7 MiB total, no context losses. Last 60 mean/median/P95/max 226.6/233.6/350.4/467.2 ms. Session 159 frames, mean READ 4.1 ms, FREE 1.3 ms. Captured frame RAF 367.1, CHUNK 134.8 of DRAW 184.8, UNIT 17.6 (six original parts 11.3), GAP 115.8 ms. One CHUNK spike does not establish its average.

| Per-frame ms unless noted | Early | Mid | Late |
|---|---:|---:|---:|
| Frames | 71 | 52 | 36 |
| Mean / max | 84.4 / 200.3 | 124.5 / 350.3 | 278.5 / 467.2 |
| BATTLE TIME READ | 1.4 | 4.6 | 8.7 |
| GAP | 39.0 | 51.3 | 74.7 |
| SIM | 10.5 | 23.4 | 56.9 |
| TILE / FOG | 1.8 / 8.7 | 0.7 / 4.0 | 1.8 / 14.8 |
| Timers est. / collect / extra HUD | 0.48 / 0.03 / 2.09 | 0.12 / 0.05 / 2.09 | 0.42 / 0.11 / 2.53 |

Verified against John's original photo 1000001504.jpg. Worst #784 shows SIM 62.3, DRAW 276.4, READ 19.5, FREE 1.7 and GAP 127.9 ms.

| UNIT breakdown, ms/frame | Early | Mid | Late |
|---|---:|---:|---:|
| UNIT total | 12.2 | 32.7 | 95.1 |
| Pose + setup | 1.0 | 1.3 | 2.2 |
| Atlas + cache | 1.6 | 3.0 | 4.5 |
| Fallback + FX | 0.1 | 0.1 | 0.1 |
| Ground | 0.3 | 7.0 | 6.1 |
| Sprite setup | 1.3 | 2.1 | 3.5 |
| Marks + cargo | 0.2 | 0.2 | 0.4 |
| HP + exit | 0.2 | 0.4 | 46.2 |
| Read | 1.4 | 4.6 | 8.6 |
| Tint | 0.2 | 0.7 | 0.8 |
| Canvas | 0.5 | 1.5 | 3.1 |
| Write | 0.6 | 2.2 | 4.2 |
| Crop | 0.9 | 2.0 | 4.5 |
| Draw | 4.0 | 7.5 | 11.0 |

Right-hand late Read appears to show 8.6 versus 8.7 in BATTLE TIME. Keep the small discrepancy unresolved. HP + exit accounts for 48.6% of late UNIT and 16.6% of late frame time. It is a residual after the marks checkpoint, including mhp(u), conditional bar drawing and exit/trace cleanup. The cause is unconfirmed. Proposed diagnostic only, pending John’s approval: time maximum HP lookup and bar drawing separately, count damaged units/bars, retain independent exit residual and record spikes versus typical frames. No optimisation or release approved.

### Xbox Series S · release #318 · results received · Xbox acceleration unconfirmed (assume OFF)

John ran the seeded Large Battle Test at 2400×1198, DPR 1.20, 100% scale, zoom 0.89. All four captures had 240 buildings, 93 units drawn and zero context losses. Times in ms unless stated.

| Metric | 1 Normal | 2 Bitmap | 3 Bitmap | 4 Normal |
|---|---:|---:|---:|---:|
| Tick / units | 604 / 230 | 617 / 229 | 616 / 229 | 609 / 229 |
| Session frames | 113 | 157 | 159 | 106 |
| Session mean READ | 88.9 | 3.8 | 3.5 | 88.3 |
| Last 60 mean / median | 375.6 / 308.7 | 220.8 / 233.6 | 211.9 / 217.0 | 372.0 / 333.6 |
| Last 60 P95 / max | 800.7 / 867.5 | 350.4 / 417.0 | 316.9 / 400.4 | 683.9 / 934.3 |
| Worst frame READ / GAP | 548.1 / 128.2 | 37.9 / 139.6 | 9.6 / 133.0 | 436.3 / 133.1 |
| Early frames / mean / READ | 51 / 142.3 / 48.7 | 69 / 87.0 / 1.5 | 70 / 85.8 / 1.4 | 45 / 186.9 / 70.4 |
| Mid frames / mean / READ | 27 / 407.8 / 168.3 | 51 / 122.0 / 3.8 | 52 / 121.6 / 4.2 | 27 / 370.1 / 117.6 |
| Late frames / mean / READ | 35 / 345.1 / 86.2 | 37 / 268.7 / 7.9 | 37 / 250.7 / 6.4 | 34 / 369.0 / 88.6 |
| Session crops / evictions | 881 / 462 | 978 / 558 | 972 / 554 | 848 / 426 |
| Estimated MiB incl. atlases | 602.5 | 699.4 | 699.1 | 602.5 |
| Snapshot UNIT / six timers residual | 88.2 / 79.6 | 134.5 / 88.1 | 148.3 / 101.1 | 101.0 / 85.1 |

Both bitmap runs reported ready 11/11, estimated 96.4 MiB. Equal-weight means of run summaries show 95.9% lower session READ, 42.1% lower last-60 mean and 55.1% lower mean of P95s. Last-60 windows cover different battle spans. Summing stage counts × means gives approximately 30.35, 22.17, 21.61 and 30.95 seconds of measured intervals respectively, excluding startup. The effect reproduced in this fixture. Repeated atlas disposal remains unproven. Long-session memory and Xbox visual parity remain open.

The approved diagnostic step above follows up on these measurements. Residual = UNIT less READ, TINT, CANVAS, WRITE, CROP and DRAW, not a diagnosis. No new code or release authorised.

### Evidence and limits

- In tryTroopGL, readTeamFrameSource with uploadOnly still draws the atlas into a CPU scratch canvas. It uploads the crop, submits the shader, calls getError and copies back to Canvas2D. Zero READ did not remove that preparation cost. Its share of the stall remains unknown.
- The Xbox probe measured reads under 1 ms after the first flush. Claude's desktop Chromium measurements only showed 29–70 ms for the first draw from each of 11 troop sheets even after decode(), about 0.2 ms for repeats and about 0.3 ms for a first ImageBitmap draw. These desktop timings have not been reproduced on Xbox.
- Unproven hypothesis: Xbox repeatedly discards prepared sheets and pays that first-draw cost again. The bitmap experiment tests whether holding a prepared source helps.
- Xbox normal frame #538 had 168.4 ms UNIT, with 85.5 ms in the six reported sub-timers and about 83 ms unaccounted for. This residual has no established cause.
- The normal run near tick 610 at zoom 0.89 would still average about 180 ms per frame even if READ disappeared. This rough session estimate weights the reported early, mid and late means by frame count and subtracts session READ. The 386.2 ms figure covers the last 60 frames only. With a 250 ms elapsed-time cap, a steady 386 ms frame implies roughly 65% real-time game speed at 1×. This is an estimate, not a measured simulation rate.

### Bitmap trial · implementation and test protocol

Only the local Large Battle Test opts in via `?unitRead=bitmap`. Its loading gate waits for the existing images and prepares one ImageBitmap per distinct roster motion sheet. Only readTeamFrameSource substitutes the source. Failed or timed-out sheets keep their normal image. Exit closes retained and late bitmaps. The HUD reports ready/fallback, held/expected count and estimated RGBA MiB. All 11 sheets total 96.375 MiB nominal, included in the estimate. Actual additional memory depends on browser sharing. Cache limits stay unchanged.

On release #318 run normal, bitmap, bitmap, normal from fresh loads with the same camera, 0.89 zoom and seed 202692. Resume each Large Battle Test and capture the full panel near TICK 610. Record bitmap status and count, memory, context losses, visual differences, last 60 mean/median/P95/max, session READ, stage means and frame counts, UNIT, SIM and GAP. Treat fallback as a separate result.

Local subset passed 105 tests. A temporary seeded headless model at zoom 0.89, seven ticks per callback, matched the normal sequence of 13,872 unit draws across 120 callbacks. The final 80 draws in both runs made 395 tints, 617 crops and read 19,433,617 pixels. These counts do not measure preparation time or console speed.

[PR #317](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/317) targets development. [Hosted focused validation at 8aedcc61](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52830371739) passed 2,465 tests, none skipped. Linux headless Chrome 159 compared all 11 complete WebP sheets in all four team colours. The test verified use of the bitmap source, compared 101,056,512 tinted pixels and found zero differing RGBA bytes. Lifecycle tests cover deduplication, partial failure, unsupported browsers, timeout, late completion and exit. This establishes Chrome pixel parity for those sheets. First console timings are above. Real memory use and Xbox visual acceptance remain open. Stop here for John's review.

## Previous handover at 3fe8d146 · instructions below are historical

Read this entire file on `development`, including the tables below. The current checkpoint takes precedence over earlier test plans and approvals. Older entries describe what was known at each release. The archive at the end covers earlier project history.

**Stop after reviewing the evidence.** John requested a handover. The next diagnostic PR is proposed only. Keep CPU rendering as default. No new merge to main, deployment, rollback or switch to GPU is authorised. For future approved work use one step per PR from development, report same-seed before/after measurements, then pause for a Series S test. Preserve art, colours, draw order, animations, unit limits, AI, 30 Hz simulation, controls and saves. Free services only.

### What changed in order

- #307 measured troop costs and working sets. #309 relieved crop entry pressure and let troops borrow idle building tint space. The 1,468 → 1,318 → 617 ms snapshots had different unit counts. They show where to investigate, not a controlled speedup. Avoid adding memory or changing mirror and half-size filtering without evidence of identical output.
- #311 / release #312 separated first-read waits from pixel work and clarified FPS. A tiny synchronising read moved the wait ahead of the full read. Decode, deferred drawing and driver synchronisation remain possible contributors. The probe did not isolate one cause.
- #313 / release #314 paired finished frames with the next RAF. The 2 MiB source reuse trial saved pixels but its initial improvement did not repeat in reversed order at tick 610. Leave reuse opt-in.
- #315 / release #316 tested GPU tinting. The desktop operation model predicted 93.7% fewer read pixels. The first Xbox pair eliminated measured troop READ and worsened last-60 mean frame time by 52.9%. Lower read counts alone are insufficient. No subsequent TILE, FOG or GAP optimisation has shipped.

### Prior release checkpoint

Owner approved #315 and [release #316](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/316). Production `d2952c36a237d6800b204c299e58623d03227f5d` passed [release checks](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52823345271) on its release branch and [Vercel deployment](https://vercel.com/acme-a675/crown-and-kingdoms/F4BAGqsL4YRHpnLW3DeDrDHfUm1W) succeeded. Rollback #314 verified at `rollback/pre-315-fc1609f`. Browser opened the [GPU test](https://crown-and-kingdoms.vercel.app/?unitRead=gpu). Xbox pair received. Keep [normal rendering](https://crown-and-kingdoms.vercel.app/) as default. No default change or further release approved.

### Xbox Series S · #316 first pair · Xbox acceleration unconfirmed (assume OFF)

Normal then GPU at zoom 0.89, 2400×1198, DPR 1.20, 229 units, 93 drawn, 240 buildings, zero context losses. Ticks 612 and 609. Compare within this pair only. Earlier tests used 0.80.

| Metric (ms unless noted) | Normal | GPU |
|---|---:|---:|
| Last 60 mean | 386.2 | 590.6 |
| Median | 308.7 | 483.8 |
| P95 | 867.4 | 1067.6 |
| Max | 1084.4 | 1434.8 |
| Early / mid / late mean | 139.8 / 337.7 / 406.1 | 305.7 / 839.7 / 419.5 |
| Session frames | 117 | 95 |
| Session mean READ | 86.8 | 0.0 |
| Crops / evictions | 890 / 478 | 921 / 535 |

GPU ready, setup 324.9 ms. 535 tints, zero fallbacks, 28,008,513 pixels. Combined submit + copy 20,930.1 ms (220.3 per session frame, 39.1 per tint). Includes source preparation, allocation, upload, draw, checks and copy. CPU wall time may include waits. Do not add nested timers or infer the exact stall. Crop budget also changed from 24 to 22 MiB. Single pair, unequal frame windows, visual parity on Xbox unconfirmed. Recommend one diagnostic PR splitting these costs before optimizing. Keep the toggle experimental and stop for owner approval before release.

### Latest pair · additional Xbox details · Xbox acceleration unconfirmed (assume OFF)

Both runs had teams 60/60/54/55, scale 100%, 41 nodes, no buildings drawn, seven simulation ticks on the captured frame. Fixed zoom 0.89 differed from the earlier 0.80 plan. Times in ms. These are individual frames unless stated.

| Counter | Normal #538 | GPU #334 |
|---|---:|---:|
| FPS / RAF | 3.33 / 300.3 | 2.50 / 400.4 |
| LOOP / GAP / trace | 252.9 / 47.4 / 3.0 | 351.8 / 48.6 / 2.3 |
| SIM / DRAW / WORLD / UNIT | 62.4 / 189.8 / 172.1 / 168.4 | 52.2 / 298.1 / 280.5 / 277.1 |
| TILE / FOG | 7.7 / 1.0 | 3.5 / 1.0 |
| READ / TINT / CANVAS / WRITE / CROP / DRAW within UNIT | 71.1 / 0.7 / 2.1 / 2.2 / 3.6 / 5.8 | 0 / 0 / 2.5 / 0 / 6.9 / 7.9 |
| Read pixels / new tints / new crops | 182714 / 3 / 4 | 0 / 4 / 6 |
| Retained canvases / estimated MiB incl. atlases | 1105 / 602.4 | 1065 / 602.3 |
| Worst of last 60, frame / DRAW / READ / GAP | #536 / 902.3 / 606.3 / 141.0 | #282 / 1163.5 / 0 / 123.8 |
| Early / mid / late frame counts | 53 / 29 / 35 | 37 / 24 / 34 |
| Early / mid / late mean READ | 46.7 / 113.8 / 125.4 | 0 / 0 / 0 |

GPU frame #334 handled four tints in 173.7 ms combined. The largest stage difference was mid-battle (+502.0 ms mean). Late differed by only +13.4 ms. Last 60 frames cover different simulation spans. If repeating, reverse order at zoom 0.89, same camera and seed, capture near tick 610, confirm GPU ready and check colours, alpha edges, layering and animations. Compare stage means and tails as well as session totals.

### Code map and unresolved question

- `js/assets.js` contains paintedTeamFrame, readTeamFrameSource, tryTroopGL, createTroopGL and paint. Eligible visible troop misses use a scratch Canvas2D crop, WebGL2 upload and shader, then drawImage back to a native Canvas2D cache entry. Synthetic setup uses readbacks for alpha calibration and palette checks. Zero measured READ does not establish zero GPU transfers.
- If authorised, split the existing glMs timer into scratch preparation, target canvas creation, texSubImage2D, shader submission, context/error checks including getError, and drawImage copy. Keep setup separate and account for overlap with existing crop and canvas timers. Do not add synchronising reads or gl.finish to the measured path. CPU submission time cannot establish GPU execution time. Direct GPU drawing remains a hypothesis, not an approved rewrite.
- `js/render-troops.js` owns crop limits. GPU reserves 2 MiB from crops. `js/engine-picture.js` collects completed frames and session totals. `js/ui.js` displays them. See `tests/team-frame-cache.test.mjs` and `scripts/profile-unit-cache.mjs` for fallback, parity and seeded reproduction. Focused validation passed. Do not infer full regression, AI, campaign or Xbox visual acceptance.
- The normal and GPU links showed the same castle menu, Multiplayer and Large Battle Test. The live cloud browser showed GPU fallback unavailable, 135 fallbacks and zero GPU tints. This verified the new HUD only. Xbox independently reported GPU ready. No menu regression established.

## Historical checkpoints · earlier instructions below are superseded

Owner approved [#313](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/313). [Release #314](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/314) published `fc1609f1ed0b2b3f13ff6cec30213151302547fb`. [GitHub validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52817273621) passed and [Vercel reported success](https://vercel.com/acme-a675/crown-and-kingdoms/H2HYbw9kzs3B9tjBzPbB3hMUixdn). Preserve #312 at `rollback/pre-313-2079301`. Owner supplied two comparisons, including reversed order at tick 610. Keep normal rendering as default. Test links for [normal](https://crown-and-kingdoms.vercel.app/) and [2 MiB reuse](https://crown-and-kingdoms.vercel.app/?unitRead=reuse&sourceMiB=2). The owner subsequently approved the toggle prototype only. Historical approval notes below predate this step.

### Prototype evidence · merged [#315](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/315) · Xbox acceleration unconfirmed (assume OFF)

Branch `test/series-s-webgl-tint` at `ed1dc34` from `77664ec`. [Focused validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52822622399) passed. Superseded by #316.

Released for testing. Default remains CPU. Local Large Battle Test only with `?unitRead=gpu`. WebGL2 fills visible troop cache misses and Canvas2D retains draw order. One-time synthetic checks calibrate alpha and compare all four palettes. Unsupported devices, parity failure or GL loss use CPU. Reserve 2 MiB from crops for the GL buffers and textures (~1.33 MiB nominal, driver allocations unknown).

#### Seeded operation counts
Run `node scripts/profile-unit-cache.mjs off 4 7 --callbacks --order` and repeat with `gpu 4 7 --callbacks --order --model-gpu`. The model stubs GPU output. Over 80 measured draws after 40 warmups, CPU read pixels fell from 19,433,617 to 1,230,250 (373 modeled GPU tints). Crops rose 617 → 703 and crop evictions 603 → 718. Both created 395 tints and ended with 207 units, 72 visible. Identical 13,872 unit draw calls by simulation index, team, type and coordinates across 120 draws. Without the stub the headless fallback retained all 19,433,617 read pixels.

#### Validation
103 local tests passed. A separate temporary desktop Mesa llvmpipe GLES harness compiled the shader. Zero premultiplied RGBA mismatches against JS on 655,360 synthetic comparisons and a second 655,360 comparisons including 154,000 nontransparent samples across 11 WebP troop sheets × four teams. Browser upload, canvas copy and Xbox timing remain unverified. Upload, getError or copy can move the stall. HUD measures CPU submission and copy time, not GPU execution.

After explicit release approval compare normal and GPU in both orders at tick 610. Check ready/fallback, colours and edges, session READ, last 60 mean/median/P95/max, GAP and context loss. Stop before any default change.

1. Owner approved #311. [Release #312](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/312) published commit `207930165bf441880b2616163f11876c09400c61`. [GitHub validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52788467544) passed and GitHub recorded [Vercel success](https://vercel.com/acme-a675/crown-and-kingdoms/GJ5bF1Q2dpyAiFqvYfytE7X8uzTd). Public page access was unavailable to the agent. Normal, probe and five 2 MiB reuse samples received. Keep reuse opt-in pending a matched interval comparison.
2. Preserve #309 at `rollback/pre-311-8da92cb` (commit `8da92cb75b6e19707e96c7bd17c1621139d9dd95`, [deployment](https://vercel.com/acme-a675/crown-and-kingdoms/AH2LJRhM7eQopKDvRV8WAzjcoDoB)). Older #307 remains at `rollback/pre-309-5be1d30`. No shader work or further releases approved.
3. Resolve the cause of READ before considering shaders. Compare cheap source reuse against the normal path first. One step per PR with before/after evidence from the same seeded battle. Stop for the owner's console test at each step. TILE, FOG and GAP come later.
4. Preserve art, colour, animation, draw order, unit limits, AI, 30 Hz simulation, controls and saves. Use free services only. Keep Xbox results separate from browser timings and simulated counts.

## Shipped and measured · Xbox acceleration unconfirmed (assume OFF)

[PR #307](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/307) added timers and cache pressure counters. [PR #309](https://github.com/johnstacey16-ui/crown-and-kingdoms/pull/309) raised the crop entry cap from 160 to 480 within 24 MiB. Troops can borrow unused building space within 64 MiB of tints. Buildings reclaim up to 12 MiB. The combined pixel cap stayed at 88 MiB. More live canvases and higher actual occupancy are expected. Reflections and scaled crops still use the existing filters.

Owner snapshots in Large Battle Test, 2400×1198 canvas, DPR 1.20, zoom 0.80, scale 100%, zero context losses. Different battle stages and visible counts make these indicative single frames.

| Metric | #307 | #309 |
|---|---:|---:|
| Units / drawn / buildings | 360 / 154 / 238 | 318 / 129 / 240 |
| RAF ms | 1317.9 | 617.3 |
| DRAW / UNIT ms | 1148.7 / 1101.2 | 501.4 / 348.5 |
| READ ms / pixels | 869.1 / 1161894 | 214.5 / 258886 |
| TINT / CANVAS / WRITE ms | 3.5 / 23.1 / 16.5 | 0.7 / 4.3 / 2.4 |
| CROP / final drawImage ms | 28.6 / 99.0 | 4.5 / 19.7 |
| New tints / crops | 21 / 30 | 5 / 15 |
| Crop entries / MiB | 160 / 8.4 | 445 / 23.9 |
| Crop entry / pixel / parent pressure | 73 / 0 / 0 | 0 / 9 / 12 |
| Retained canvases / MiB | 793 / 117.6 | 1128 / 145.0 |
| SIM ms / ticks | 101.2 / 7 | 75.0 / 7 |
| TILE / FOG / GAP ms | 30.3 / 25.7 / 129.7 | 1.7 / 0.6 / 36.2 |

READ still accounts for 61.5% of the latest UNIT time. The report says TINT POOL 445 and GLOBAL 4. In js/assets.js each pool-pressure increment follows a tint creation, so five creations allow at most five such hits. 445 also matches crop occupancy. Request a screenshot before using this value. FRAME pixels include background work while READ ms covers visible unit work. Their ratio is not a precise readback benchmark.

Through #309, PERF rounded an 85% previous / 15% current FPS average. 617.3 ms corresponds to 1.62 FPS for that interval, even though PERF said 3. DRAW and LOOP finish after overlay rendering and can refer to the preceding frame. In #311 the first row shows reciprocal FPS and RAF ms together, with smoothing labelled separately.

## Release #312 · Series S Test 1, normal · Xbox acceleration unconfirmed (assume OFF)

Owner snapshot at 2400×1198, DPR 1.20, zoom 0.80, 100% scale, 325 units (133 drawn), 240 buildings. RAF 433.7 ms, 2.31 FPS instantaneous, 3.1 smoothed. DRAW 325.4 ms, LOOP 390.3 ms, GAP 43.4 ms. SIM 95.1 ms / 8 ticks, 19/343 above 16 ms. WORLD 121.5 ms, NODE 75.8 ms (33), UNIT 44.0 ms, TILE 1.4 ms, FOG 0.6 ms.

Unit READ 5.1 ms, TINT 1.0, CANVAS 3.9, WRITE 4.8, CROP 3.3, DRAW 13.3. Frame read 331,810 px, 7 new tints / 10 crops, 6 / 10 evictions. Troop tints 63.8/64 MiB, 450 crops at 23.9/24 MiB. Entry pressure 0, pixel pressure 2, parent evictions 7. Retained 1162 canvases / 145 MiB, estimated with atlases 601.8 MiB, no losses.

Normal mode has no source reuse enabled. The prior #309 capture had 214.5 ms READ and 1.0 ms NODE. Check for intermittent stalls across multiple samples. Avoid attributing this one-frame difference to the release or summing current breakdowns against preceding DRAW.

## Release #312 · Series S Test 2, probe · Xbox acceleration unconfirmed (assume OFF)

Owner snapshot at the same scale, zoom and DPR, 323 units (133 drawn), 240 buildings. RAF 550.5 ms, 1.82 FPS, smooth 2.6. SIM 53.5 ms / 8 ticks, DRAW 349.3 ms, WORLD 279.9 ms, NODE 1.0 ms, UNIT 211.0 ms, GAP 49.5 ms. No context losses. Frame 8 tints / 12 crops / 385,008 logical pixels. Crop occupancy 452, 24/24 MiB, 0 entry hits, 5 pixel hits, 6 parent evictions. UNIT READ 80.7 ms including the sampled 73.8 ms sync.

| Control | n | Mean pixels | Atlas ms | Sync ms | Full ms | Repeat ms | CPU read ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Direct | 16 | 55k | 0.2 | — | 11.7 | 0.2 | 0.2 |
| Sync | 16 | 61k | 0.2 | 7.2 | 0.2 | 0.3 | 0.2 |

Single sample in ms: atlas 0.5, sync 73.8, full 0.4, repeat 0.5, CPU write 0.1, CPU read 0.4. Initial load decode ready 150.3 ms, outside this frame. Reported SAMPLE 761,533 px exceeds FRAME 385,008 px. The code includes the sample rectangle in FRAME, so exclude that sample size pending screenshot verification.

Strong evidence of a first-read wait on pending atlas work or synchronisation. Specific driver, GPU transfer and re-decode causes are unresolved. The two windows sample different misses. Do not treat a one-pixel read as a speedup. Probe adds diagnostic work. Compare Test 3 with normal and include SOURCE REUSE hits and multiple frames before deciding on any change.

## Release #312 · Series S Test 3, 2 MiB reuse · Xbox acceleration unconfirmed (assume OFF)

Five owner captures at 2400×1198, scale 100%, DPR 1.20, zoom 0.80. Treat as snapshots at different battle stages. The increasing cumulative counters are consistent with one continuous session. No context losses. Times in ms.

| Sample | Units / visible | FPS | RAF | LOOP | GAP | DRAW | SIM / ticks | WORLD | UNIT | READ | Source hits |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|
| 1 | 369 / 162 | 5.45 | 183.4 | 144.2 | 39.2 | 102.0 | 24.9 / 5 | 84.6 | 83.3 | 70.7 | 1 |
| 2 | 347 / 146 | 1.54 | 650.6 | 542.1 | 108.5 | 441.1 | 70.4 / 7 | 237.0 | 98.5 | 66.5 | 0 |
| 3 | 300 / 124 | 1.58 | 634.0 | 591.6 | 42.4 | 538.0 | 76.5 / 8 | 47.3 | 44.2 | 3.3 | 0 |
| 4 | 270 / 109 | 1.54 | 650.6 | 610.1 | 40.5 | 541.2 | 77.0 / 7 | 128.1 | 124.8 | 5.5 | 0 |
| 5 | 248 / 104 | 1.28 | 784.1 | 739.0 | 45.1 | 464.4 | 58.7 / 7 | 109.1 | 105.2 | 70.1 | 0 |

| Sample | Frame pixels | New tints / crops | Crop MiB / 22 | Pixel hits / parent evictions | Source MiB / 2 | TILE / FOG |
|---|---:|---|---:|---|---:|---|
| 1 | 169719 | 5 / 7 | 18.6 | 0 / 0 | 1.9 | 20.8 / 20.0 |
| 2 | 323587 | 7 / 11 | 22.0 | 1 / 7 | 1.9 | 2.8 / 2.0 |
| 3 | 224406 | 4 / 13 | 22.0 | 11 / 4 | 2.0 | 29.2 / 25.3 |
| 4 | 270335 | 3 / 7 | 22.0 | 5 / 2 | 1.8 | 4.0 / 1.3 |
| 5 | 190655 | 4 / 8 | 21.9 | 3 / 6 | 2.0 | 23.4 / 24.4 |

Crop entry hits were zero. One source hit across the five individual frames, not a session total. No matched normal control to establish net benefit. Sample 4 reports four troop pressure events but three tint creations, inconsistent with the counter increment order. Treat that count as unverified.

The #313 release addresses this diagnostic recommendation: use completed frame records to align DRAW, LOOP, SIM and all render phases with the following RAF interval. Track source lookups, hits, bytes avoided, crop churn and unaccounted time over matched simulation tick windows, with median and tail timings. Current HUD shows preceding DRAW and LOOP beside current SIM and UNIT. Sample 5 has 274.6 ms in LOOP outside DRAW, distinct from 45.1 ms GAP. Do not subtract current SIM from it. No shader or release authorisation.

## Completed-frame diagnostics in #313

The release pairs each actual fixture draw with the following RAF interval. The panel includes current completed-frame residuals, native tint/crop setup, warmup, synchronous surface release, and trace cost. Nested timers overlap parent buckets. FREE is not a GC measurement. Legacy TILE includes fog, so the new panel subtracts FOG once. Last 60 valid frames show mean, median, p95, maximum and the worst frame. Session totals track raw hits / eligible lookups and estimated source bytes avoided. Stage boundaries are simulation ticks 180 and 360.

101 local tests and [hosted focused validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52816664170) passed. Use the #313 script in both trees with `node scripts/profile-unit-cache.mjs reuse 2 7 --callbacks` and `node scripts/profile-unit-cache.mjs probe 4 3 --callbacks`. Same seed as below. Both runs recorded 119 completed intervals from 120 callbacks. Over 80 measured draws the seven-tick reuse case matched base at 17,691,789 pixels / 703 crops / 718 crop evictions. Three-tick probe matched at 14,683,669 / 477 / 294. The full 119-interval reuse session had 84 hits / 755 lookups and 25 early, 26 mid, 68 late samples. Synthetic clock and mock canvases cannot establish actual overhead or Xbox performance.

For the next Xbox comparison, capture normal and 2 MiB reuse with the same camera at zoom 0.80. Take one screenshot per mode shortly after tick 360 plus a later one if practical. Compare worst-frame breakdowns, source hits / lookups and crop churn. Full suite, browser visuals and hardware checks remain outstanding.

## Release #314 · first Series S comparison · Xbox acceleration unconfirmed (assume OFF)

Owner logs at zoom 0.80, 2400×1198, DPR 1.20, scale 100%, no context losses. One run per setting. Timings in ms.

| Metric | Normal | 2 MiB source reuse |
|---|---:|---:|
| Tick / units / visible | 400 / 296 / 120 | 379 / 305 / 124 |
| Last 60 mean / median | 290.0 / 250.3 | 243.3 / 150.2 |
| Last 60 p95 / max | 734.0 / 950.8 | 717.4 / 917.6 |
| READ on worst frame | 521.8 | 470.4 |
| Session frames / mean READ / mean FREE | 71 / 124.0 / 2.1 | 84 / 90.1 / 1.5 |
| Crops / evictions | 707 / 272 | 717 / 322 |
| Early frames / avg / avg READ | 41 / 245.0 / 113.6 | 52 / 143.1 / 46.5 |
| Mid frames / avg / avg READ | 24 / 495.6 / 157.6 | 29 / 348.0 / 144.6 |
| Late frames / avg / avg READ | 6 / 342.0 / 61.1 | 3 / 633.9 / 319.7 |

Reuse hit 67/343 lookups (19.5%), avoided 16.6 MiB, with 10/116 early, 55/211 mid and 2/16 late. Weighted stage READ means reconcile with the session averages. Mean and median improved but p95 fell only 2.3%. Worst frames still spent over half their intervals in READ. Keep opt-in while testing later combat.

Check the original second screenshot before using instantaneous phase values. Its RAF 467.1 minus LOOP 361.2 implies 105.9 GAP, not 35.2. UNIT 264.3 exceeds WORLD 206.1. These fields conflict with the deployed formulas. Do not infer a specific code defect from a transcription. The reverse-order comparison below supersedes the first pair for the default decision. No gameplay changes.

## Release #314 · reversed Series S comparison at tick 610 · Xbox acceleration unconfirmed (assume OFF)

Test 1 ran 2 MiB reuse first, Test 2 normal second. Both had 229 units, 93 visible, 240 buildings, teams 60/60/54/55, 2400×1198, DPR 1.20, zoom 0.80, no context losses. Times in ms. Both RAF intervals reconcile with LOOP + GAP.

| Metric | Normal | Reuse |
|---|---:|---:|
| Last 60 mean / median | 375.1 / 325.3 | 403.4 / 350.4 |
| Last 60 p95 / max | 750.8 / 850.8 | 734.0 / 1134.5 |
| Worst frame READ / DRAW | 557.2 / 733.7 | 686.0 / 914.1 |
| Session frames / mean READ / mean FREE | 114 / 90.9 / 1.9 | 112 / 98.6 / 1.8 |
| Crops / evictions | 897 / 477 | 922 / 534 |
| Early frames / mean / mean READ | 49 / 153.6 / 48.0 | 51 / 147.5 / 48.8 |
| Mid frames / mean / mean READ | 30 / 331.4 / 128.8 | 26 / 411.3 / 166.8 |
| Late frames / mean / mean READ | 35 / 384.7 / 118.4 | 35 / 395.6 / 120.5 |
| Tick 610 RAF / UNIT / READ | 216.9 / 105.5 / 3.1 | 450.5 / 319.6 / 212.1 |

Weighting each stage mean by its frame count gives approximately 30.93 s normal vs 32.06 s reuse in sampled intervals. Reuse avoided 16.3 MiB with 69/459 hits (10/118 early, 48/198 mid, 11/143 late). Mean READ did not improve in any stage. The earlier apparent win did not repeat. Leave 2 MiB opt-in. Do not generalise a single matched pair into a universal slowdown. Worst-frame READ remains 60–66% of the interval. Next priority is avoiding first-read waits while proving colour, alpha and order parity. No further release or shader authorised.

## Series S test links for releases #312 and #314

Run Large Battle Test and Resume separately for [normal](https://crown-and-kingdoms.vercel.app/), [probe](https://crown-and-kingdoms.vercel.app/?unitRead=probe) and [2 MiB reuse](https://crown-and-kingdoms.vercel.app/?unitRead=reuse&sourceMiB=2).

Use the same camera, zoom, battle phase and similar visible counts in separate fresh runs. Capture several screenshots including UNIT, RAF, READ, retained memory, losses and both bottom rows.

- Default gives the baseline. The game already requests image.decode() where available. A completed load does not guarantee later pixel residency.
- `?unitRead=probe` samples one visible source miss per draw. DIRECT measures atlas submission and the first full read. SYNC inserts a one-pixel read before that full read. Both then repeat a clean read and reread after a CPU putImageData write. A = atlas submission, S = sync, REP = clean repeat, CPU = read after CPU write. The bottom rows keep independent rolling means for up to 16 samples per path. Compare similar pixel sizes. LOAD is initial decode promise latency outside the frame. Extra diagnostic work distorts probe FPS.
- If wait moves to S while FULL, REP and CPU are cheap, deferred work is likely. A slow A indicates synchronous atlas submission. If all reads are slow, investigate copying, allocation or conversion. A one-pixel read may flush only one tile. These controls cannot prove a browser re-decode by themselves.
- `?unitRead=reuse&sourceMiB=2` is the first recommended comparison after the probe. It keeps original untinted bytes by atlas identity and rectangle, using 2 MiB from crops and leaving 22 MiB for crops. Sizes 1–4 are supported. Omitting the size or passing an invalid value in reuse mode selects 4 MiB. Compare total frame and UNIT times, colours, memory and crop churn. Reload without the parameter to restore normal limits. This is experimental.

## Reproduction and checks

On the released revision run `node scripts/profile-unit-cache.mjs` separately with arguments `off`, `probe` and `reuse`. Seed 202692, RNG 123, 11 atlas manifests, 3 ticks per draw, 40 warmup and 80 measured draws. Mock Canvas2D and a synthetic clock yield operation counts only.

| Totals | Pre-309 | #309 / off | 4 MiB reuse |
|---|---:|---:|---:|
| Logical pixels read | 47010361 | 14683669 | 9411220 |
| New tints | 999 | 291 | 291 |
| New crops | 3300 | 477 | 585 |
| Crop evictions | 3300 | 294 | 481 |

Each run finished with 319 units and 130 visible. Reuse avoided 91 source reads but created 108 additional crops. The console cause and net benefit are unresolved. No shader was built.

The original #311 head passed 59 local tests but failed two hosted HUD contracts. Commit `a287d45` fixed both without weakening the assertions and added bounded probe windows. All 97 local tests across team-frame-cache, troop-cache-working-set, series-s-painted-troop-frame-cache, raf-gap-performance and series-s-xbox-picture-presets passed. [GitHub focused validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52786710436) passed on that code revision. Full regression, real browser profiling and physical Series S tests for #311 remain outstanding.

## Budget comparison on d41deb8 · Xbox acceleration unconfirmed (assume OFF)

Recommended order for this approved test build: default, probe, then 2 MiB reuse. Only proceed to 4 MiB if the measured benefit justifies the crop churn. Keep the default unchanged until Xbox data exists. No browser or hardware speedup is asserted.

Use `node scripts/profile-unit-cache.mjs reuse 2 7` or `node scripts/profile-unit-cache.mjs off 4 7`. Vary the size from 1 to 4 and the last argument between 3 and 7. The seven-tick schedule models a stalled draw with 0.25 s clamped presentation time. It does not reproduce actual Xbox scheduling. Production remains at 30 Hz.

The script reports two windows. `matched` covers ticks after 126 through 357, ending on 321 units, 132 visible in every case. Compare down each column. Three ticks gives 77 draws and seven gives 33. Each cell shows logical pixels read / new crops.

| Source MiB | Three ticks | Seven ticks |
|---|---:|---:|
| Off | 14,265,334 / 465 | 21,831,833 / 509 |
| 1 | 11,080,667 / 476 | 18,781,534 / 513 |
| 2 | 9,769,923 / 491 | 17,794,150 / 517 |
| 3 | 9,363,876 / 527 | 17,139,858 / 532 |
| 4 | 9,129,844 / 564 | 16,720,499 / 545 |

With 2 MiB the matched seven-tick window read 18.5% fewer pixels with 1.6% more crops. The longer seven-tick `totals` window (80 measured draws, ending at 207 units) was less favourable. Off used 19,433,617 pixels / 617 crops, 2 MiB used 17,691,789 / 703 and 4 MiB used 16,481,948 / 927. Capture both early and later combat. Queue sizes and pixel counts alone cannot distinguish delayed atlas work from read costs.

All ten runs preserved unit and demand counts within each cadence and reproduced their 80-draw totals on rerun. 99 targeted local tests passed, including four-team colour bytes and foot anchors on synthetic RGBA input and the 24 MiB shared source/crop cap. [Focused GitHub validation](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/52787752886) passed at `d41deb8`.

[Roadmap](../../ROADMAP.md) · [Repository instructions](../../AGENTS.md) · [Archived handoff](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/docs/ai/HANDOFF.md)
