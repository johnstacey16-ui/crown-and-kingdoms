# Figma game UI design and implementation contract

**Editable Figma file:** [Crown & Kingdoms — Game UI & Visual Design System](https://www.figma.com/design/xCa6EgkpRf0Y1zUxK1yRXD)  
**Created:** 10 November 2026. **Scope:** original interface and art-review design; no runtime, gameplay, save, networking or source-sprite replacement has been approved by creating these mockups.

## What's in the Figma file

| Page | Editable design work |
| --- | --- |
| 01 · Foundations | 20 medieval-dark colour variables, 12 layout variables, 7 text styles, a swatch/rules reference artboard, and reusable navigation-row variants, framed panel, resource chip and Xbox control hint components |
| 02 · Game Screens | Eight 1920×1080 artboards: title, skirmish setup, in-match HUD, campaign briefing, pause/options, multiplayer room, technology tree and save/load confirmation |
| 03 · Art Direction & QA | Four Elite unit equipment/silhouette **specification-only** cards and a separate art/UI/Xbox verification board |

Screen frames currently use editable Figma text, shapes, auto-layout containers and some component instances; the gameplay/map portions are explicitly **concept placeholders**, not exported screenshots or approved artwork. Sample resource numbers, mission objectives, names and configuration values are illustrative, not claims about a verified running game. The design file is a collaborative reference, not a packaged asset or automatically linked runtime UI.

## Code and design responsibilities

| Design concern | Authoritative code today | Safe implementation route |
| --- | --- | --- |
| Title, setup, campaign, save and pause menu | `js/ui-screens.js`, `js/menus.js`, `js/ui.js` | Match hierarchy, layout, focus/readability in Canvas2D only with behavioural tests |
| In-game resource bar, unit HUD, radial commands, minimap | `js/ui.js`, `js/ui-commands.js`, `js/minimap.js` | Preserve simulation, controller semantics and render ordering; benchmark new UI draws |
| Multiplayer room HTML overlay | `styles.css`, `multiplayer.js`, `js/network-lobby.js` | Consume `--ck-*` CSS variables; keep accessible input and error states |
| Controller input mappings and focused actions | `js/input.js`, `js/menus.js`, `XBOX_CONTROLLER_PARITY.md` | Design **describes**, never rewrites, mappings |
| Painted units/buildings | `assets/painted-*.webp`, manifests, renderer modules | Export original, approved individual art to established atlas/animation pipeline, **not** a flattened Figma screenshot |
| Offline rendering/cache | `assets/art-revisions.json`, `sw.js` | Regenerate only when actual assets or shell code change; do not infer tests from Figma |

## Tokens and accessibility

The design palette and spacing snapshot lives in [`docs/game-ui-tokens.json`](game-ui-tokens.json). The matching `--ck-*` declarations in [`styles.css`](../styles.css) preserve the current colours in DOM and focus treatments. **There is no live automatic sync between Figma, CSS and canvas drawing commands.** Updating a Figma variable requires a deliberate review of the JSON contract and affected code.

- Figma reference: 16:9 at 1920×1080, target 48 px TV safe edge, controller targets at least 48 px high, high-contrast labels, visible non-colour-only focus and discernible confirmation/danger states.
- Use real in-game font rendering, scaling, line length, D-pad order, hold/tap behaviour and Xbox control semantics when implementing, rather than hardcoding Figma's sample strings.
- Confirm at 1280×720, 1920×1080, variable UI scale, narrow mobile viewport, browser zoom and large-font/contrast settings. Maintain logical navigation and no cropped text.
- Keep an on-device Series S performance and readability gate. Figma screenshot QA or Chromium is **not** physical Xbox acceptance.

## Four Elite sprite briefs

The Art Direction page maps to [`docs/ELITE_ART_PRODUCTION.md`](ELITE_ART_PRODUCTION.md): Goth `huskarl`, Briton `lbow`, Mongol `mgd` and Frank `axe`. These are **visual planning cards only**, not finished base/Elite frames. Follow the original sprite workflow and preserve existing image and manifest bytes until real, licensed/original, visually verified replacement sheets exist.

## Change checklist

1. Inspect current `development`, existing Figma file and canonical UI owner before editing. Do not duplicate controls in a parallel runtime UI layer.
2. Design the change in an existing Figma artboard/component; reuse variables and preserve 48 px navigation/readability constraints.
3. Review implementation against actual game state and controller mapping; code review owns real strings and action semantics.
4. Change code in small verified slices. For DOM changes, check the JSON/CSS colour contract; for Canvas changes, run relevant `node scripts/run-checks.mjs --quick` and focused UI/controller tests.
5. For real sprite changes, run packer/manifest/art-revision validation, offline/reload, Chromium render checks, and physical Series S inspection as applicable.
6. Keep separate statuses for **design mockup**, **merged runtime implementation**, **validated browser**, and **accepted physical Xbox**. No paid Figma AI, export service or hosting feature is required by this workflow.

**Incremental runtime handoff (10 November 2026):** The shared Canvas2D list presenter in `js/ui-screens.js` now keeps highlighted setup/options/campaign/save entries within a bounded, controller-readable viewport. It uses the matching gold focus, selected-slate, mint instructions and cream emphasis from the Figma reference, without moving model/handler ownership. Long labels, values and two-line descriptions are width-bounded. The lower HUD now docks unit details above the quick-select strip on viewports narrower than 1000 CSS pixels, with bounded detail text and compact controller hints; the four D-pad shortcut meanings and wide Xbox arrangement stay intact. The live resource/age/match-clock HUD now has screen-width-dependent layout and matching slate, gold and cream palette tokens; it stays on one row at Xbox 720p/1080p widths and expands to two rows below 1000 CSS pixels. Campaign objectives begin below that header. The controller-owned radial commands now have a compact scrollable layout for viewports below 720px wide or 500px tall, and the radial, control-group and villager-priority selections use a gold outline plus slate focus fill from the Figma contract. Their underlying selected command/page indices and all action handlers are unchanged. The title screen and the remaining artboards are still design references, not complete implemented redesigns. The existing multiplayer room DOM keeps its HTML layout, accessible native inputs and gamepad-independent keyboard flow, but now consumes shared Figma colour/focus variables in `styles.css`. Focused UI and inventory tests guard the shared presenter. Dedicated four-Elite animation sheets remain outstanding. Routine commit intentionally contains no `[deploy]` trigger.

### Chromium evidence (verified on 10 November 2026)

The real game UI now has a dedicated browser acceptance script, `tests/browser/hud-layout.mjs`, that draws the production `hud()` and `drawRadial()` functions on a snapshot canvas using a seeded match fixture. It checks four CSS viewport sizes (1920×1080, 1280×720, 480×720 and 390×844), records eight PNG images and a JSON evidence summary, guards gameplay-state hashes, and fails for overlap, lost labels or browser errors. This script runs in the existing **weekly/manual** `battlefield-browser.yml` workflow. A single explicit `[verify-hud-browser]` commit can also invoke a **bounded 10-minute** dedicated browser job for an isolated in-progress visual review. Do not add this label to routine commits. Initial Chromium screenshots showed genuine 1280px-wide hint overlap and narrow-screen truncated hint text; the lower caption now wraps into the space left of the D-pad dock, compact help spans two readable lines above the decorative divider, and browser validation measures text bounds including the small-screen command footer. GitHub Actions success does not substitute for a human screenshot review or physical Xbox Series S measurements.

**Verified visual acceptance:** [Chromium job 42914878402](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/42914878402) for runtime commit `0520955` captured eight PNGs and one JSON evidence report in the [`crown-kingdoms-hud-ui` artifact](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/42914878402/artifacts/13808338886). [Subsequent test-only `b2baa59`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/b2baa59f646ff7a6e1ec20a29faf3d7a652c53ca) passed 5 quick gates and 1,367 focused tests in [run 42915134961](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/42915134961). The final test-only change did not alter the accepted Canvas2D runtime. These evidence screenshots isolate interface overlays on a flat background; terrain compositing, performance, original Elite animation frames and physical Xbox acceptance remain separate work.

### Real battlefield/UI compositing gate

The isolated Figma UI screenshots do not prove gameplay scene readability. `tests/browser/hud-battlefield.mjs` now paints the existing `draw(0)` pipeline **over actual painted terrain, fog and units**, using both the deterministic normal match and the 372-unit/238-building Series S fixture. It captures HUD and open command wheels at 1280×720, 1920×1080 and 390×844. It checks for non-flat world pixels, selected command/clock/age presence, browser exceptions and unchanged simulation hashes; it writes `figma-world-*.png` and `figma-world-ui-evidence.json` beside the isolated UI evidence. The existing 10-minute `[verify-hud-browser]` opt-in triggers this alongside isolated UI tests; the full artwork workflow remains weekly/manual. A green Chromium image is a browser acceptance *only*, not physical Xbox performance or a full campaign run.

**Composited-browser follow-up (10 November 2026):** The first test frame was overwritten by the disconnected-controller pause UI before Playwright captured the screenshot, so `hud-battlefield.mjs` now copies the real Canvas2D output synchronously to an evidence canvas. The opening fixture retains real fog; the 372-unit battle fixture reveals the field so painted terrain, all armies and command overlays can be reviewed. Visual inspection of the resulting live battle screenshots identified truncated idle worker counts at 390 and 1280 pixels; the production top bar now scales that specific caption without dropping the count. Browser acceptance still does not measure frame pacing or substitute for a physical Xbox Series S.

**Verified composited-browser milestone:** [Revision `6652ae9`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/6652ae95c1ea527c65b814c64233956c9cb34cda) passed both [Chromium screenshot composition and 5/5 quick plus 1,368/1,368 focused tests](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/42917969001). [Download the GitHub evidence artifact](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/42917969001/artifacts/13810891141) for 12 real-world scene screenshots, 8 isolated UI screenshots and JSON diagnostics. Visual review directly detected the truncated large-army `Idle …` chip; the runtime fix now preserves the full count at 390px/720p/1080p. The screenshot process first copies the actual play frame atomically before returning to pause, avoiding contamination by a disconnected-controller menu. Physical Xbox frame pacing and input acceptance remain outstanding.
