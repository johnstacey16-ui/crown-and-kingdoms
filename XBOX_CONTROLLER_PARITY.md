# Xbox controller parity contract

**5 December controller status.** The two-human preview implements contextual Y production, LT+RT Find, LT+B removal, LT+X rally, LT+D-pad military categories, military march queues, local navigation markers, expanded minimap filters/flares and an in-match Technology Tree. The bindings below record source/software behaviour. Physical Series S Edge acceptance, remaining R3 and notification parity, controller-only invitation input and full accessibility are open. [Current acceptance evidence](ROADMAP.md#starting-position--verify-again-when-beginning-new-work)

## Gamepad focus and visibility acceptance — 1 November 2026

Source fix [`2a0f567`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/2a0f5673a06904bd91edbc7393dcb4a7dd69bbf7) clears pending Gamepad API presses, holds, releases and gestures on **focus, blur and tab visibility changes**. It requires a fully released controller before accepting another command after these transitions, including when Xbox Edge restores a hidden tab without firing a window focus event. The original button mapping and game commands are unchanged. [Hosted CI 41361293820](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/41361293820) passed **916/916 focused assertions**, including two new executable blur/visibility cases. Additional [`2a304b5`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/2a304b5872b0cd3eee0c069325fafba6d859fd78) tests protect against **silent** Gamepad API disconnection, not only dispatched disconnect events, without synthesising A/LB/RT release edges. The [925/925 hosted run](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/41362879377) includes both new cases. **Physical Series S Edge** transition testing, placement/menu continuation and exact reference-console parity are not yet accepted.


User requirement: the whole button system and its functions must mimic
**Age of Empires II: Definitive Edition on Xbox Series X**. This is a required
default, not an optional inspiration. No new project-specific gameplay bindings.

Reference checked 21 October 2026. These are the official published Xbox guides;
the exact installed Xbox build, advanced/default setting differences and full
wheel layouts still need direct comparison. Do not claim version-locked or
hardware-verified parity from these pages or Node tests.

## Official references

- [Default Controller Layouts, updated 8 May 2026](https://support.ageofempires.com/hc/en-us/articles/37041870568468-Age-of-Empires-II-Definitive-Edition-Default-Controller-Layouts): the Xbox General Gameplay and LT Held diagrams are the current binding authority. The General Gameplay card assigns left-stick movement to camera pan, right-stick movement to zoom, L3 to snap to selection, and R3 to villager priorities. The LT card assigns right-stick movement to navigation waypoints, not zoom.
- [Xbox General Gameplay diagram](https://support.ageofempires.com/hc/article_attachments/37041896814740) and [LT Held diagram](https://support.ageofempires.com/hc/article_attachments/37041870557972).
- [Controls, quick selection, command menu and minimap](https://www.ageofempires.com/learn-to-play/controlling-your-empire-gathering-resources-xbox/)
- [Control groups, Y shortcuts and site-based commands](https://www.ageofempires.com/learn-to-play/match-goals-advanced-controls-xbox/)
- [Villager priorities](https://www.ageofempires.com/learn-to-play/military-economy-xbox/)

## Runtime radial and First Hearth guidance — 1 November 2026

[Code `69cc36d`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/69cc36d4f6803f4152aac3d9b6b5a536cff76046) preserves radial menu page indices while representing malformed commands as non-executable entries. [Code `039221d`](https://github.com/johnstacey16-ui/crown-and-kingdoms/commit/039221d5c51b2a766b189890d23246008ec87174) adds a runtime VM check showing First Hearth says **A** (not X) to select and gather, matching the production A-release handler. [Hosted 928/928](https://github.com/johnstacey16-ui/crown-and-kingdoms/actions/runs/41363920325) confirms the software checks; the previously reported radial crash still requires a physical Xbox Series S Edge retest.

## Verified reference and implementation audit

| Context | Xbox reference behaviour | Current implementation / remaining gap |
|---|---|---|
| A | Select; contextual orders; building rally point | Preview supports A on a visible foreign Market or Dock to start a route for selected matching traders. Solo and preview support A on an owned Dock to shelter selected Fishing Ships. The Dock wheel unloads them. Solo supports contextual repair of damaged owned and allied siege with a Villager selected. The authenticated battlefield now selects owned units and completed buildings, supports sight-checked contextual attack/gather, construction and group rally for selected completed production buildings. The host validates every group member before applying a ground rally; invalid groups change nothing. Solo retains resource rallies and now starts new merchants on a selected friendly foreign Market/Dock route; ground merchant rallies finish and pause. Costs and A press/release are unchanged. Physical Xbox comparison remains open. |
| Hold / double A | Box selection / select visible entities of same type | Solo tap, double-A and box selection now filter living owned world entities, exclude garrisoned units and deduplicate LT additions. Menus, quick selection, B, focus loss and controller changes cancel unfinished A gestures and double-tap history; B takes priority over simultaneous A release. Preview now draws a hold-A box using the left stick and selects enclosed owned, living, ungarrisoned units on release; LT adds boxes. Ordinary A selection/orders wait for release, so beginning a box never sends an order. B, menus, focus changes, other controller contexts and pointer selection cancel unfinished gestures. The solo 14-pixel drag threshold is provisional. Unmodified double-A selects visible eligible units of the same type; its 350 ms window is provisional. LT/double-A remains unverified and does not expand a type. Double-A also selects visible completed owned town centres; completed production buildings are now selectable in the battlefield; non-production grouping still needs comparison. Timing and entity eligibility require Xbox comparison. |
| LT modifier | Add selection; repeat placement; train five with A | Solo LT+A selection works. Preview LT+A adds distinct owned units through individual taps and selection boxes; normal A replaces selection or orders the group. In the town-centre training wheel, RT+LT+A submits one five-villager batch; RT+A requests one. Each unit uses the existing simulation's costs, population reservations and queue capacity, stopping at the first rejection as in solo. Partial-batch limits still need Xbox comparison. Double-A selects town-centre groups for training distributed across their compatible shortest queues. LT repeat building placement is now available in the authenticated battlefield; LT addition of individual buildings remains unavailable. LT is not town selection. |
| Hold RT | Contextual radial commands; A confirms | Solo radial exists. Solo Guard/Follow accepts completed owned/allied Docks for warships, while unit targets retain land/naval compatibility; Guard measures building threats from the footprint and respects No Attack. This is software coverage, not physical Xbox acceptance. The authenticated battlefield has villager construction pages and contextual standard building training/research; the left stick chooses, A confirms, LT+A requests five trained units. RT alone never trains. Rams support contextual boarding in solo, plus targeted Garrison in Ram and Unload Ram commands through the existing wheels. A loaded Siege Tower can target a hostile wall in solo, and the authenticated wheel offers Cross Wall. The authenticated RT menu now also offers eligible garrison/boarding, repair, building unload and transport shore-landing actions. Military selections offer Patrol/Attack Move for ground points and Follow/Guard for friendly units or completed buildings. Escorts require compatible routes for the whole group. Five existing stances are available; No Attack retains Guard/Patrol intent. B cancels targeting; Patrol repeats the outbound/return legs and Attack Move stops at arrival. Targeted actions wait for release then A on a target; B, focus loss, selection changes and menus cancel targeting. Loaded selection and passenger counts follow ownership. Exact new sectors, entries, page layouts and release behaviour require comparison; this is implementation coverage, not verified Xbox layout or physical acceptance. |
| RT + Y, villager | Switch economic/military building page | Solo implements pages; the authenticated battlefield has economic/military build pages and LT repeat placement. Exact sector layout pending. |
| D-pad Up / Right / Down / Left | Idle villager / support / town centre / military | Solo selection and HUD counts share current eligibility: owned living ungarrisoned units, idle workers, support monks and completed living town centres. Trade carts/ships, transports and kings are excluded from military selection. Empty categories preserve the current selection and camera. Preview uses the same button roles instead of cursor movement but currently cycles individual entities. Livestock are not implemented. Group/count/camera parity still needs Xbox comparison. |
| Hold LB | Control-group radial; stick chooses; X assigns; Y focuses | Solo assignment, recall, camera focus and HUD counts now share eligibility rules: distinct living, ungarrisoned, currently owned world entities only. Recall filters availability without rewriting assigned groups, so unloading restores availability. Training from a selected building group distributes single orders and LT five-unit batches across compatible owned buildings; the HUD totals production queues. Manual saves and autosaves now restore all eight group slots, including garrisoned members. Preview now has an eight-slot LB wheel: left stick chooses, X assigns eligible owned selection, and release recalls. Counts/recall filter current eligibility while retaining stored cargo IDs. Assignment and recall are local and preserve checkpoints; later orders remain authenticated. B, blur, pointer changes, suspension and conflicting RT/RB contexts cancel the wheel. LB+Y selects eligible group members and focuses a clamped local camera on its first member, following the solo anchor choice. World rendering and pointer input share/invert the viewport transform; the camera never alters sight or simulation. Focus preserves the chosen zoom; framing, edge-follow settings and exact Xbox focus semantics remain provisional. Multiplayer groups are room-UI-local and are separate from saved solo groups. Full gesture/layout comparison and physical Xbox verification remain pending. |
| RB | Expanded minimap | Solo supports it. Preview RB now opens/closes an expanded full-map view with team-relative terrain/sight and a viewport outline. Selection and the prior camera/cursor are preserved; A does not issue orders. The preview supports the Y and D-pad actions in the row below. Physical Xbox acceptance remains open. |
| Expanded minimap: Y, D-pad | Y focuses view; Up flare, Right detail, Left mode; hold Down clears waypoints | Solo has Y and the first three D-pad functions. Removed the unverified A focus alias; overlay and help now say Y. Focusing consumes Y release so it cannot trigger a gameplay shortcut. D-pad actions stay in minimap context. Preview now has Y view focus and consumes its release; B/RB/blur/suspension cancel and restore the previous view/cursor. Holding D-pad Down in the preview clears local navigation waypoints after 0.75 seconds. A short press or closing the minimap cancels the hold. Right cycles Full, Simple and No Terrain. Left cycles All, Economy and Military. Preview filters affect only the expanded map and respect team-relative vision. D-pad Up signals a three-second flare at the overview cursor. The sender and allies see it. The public two-player preview is head-to-head, so each player sees their own flares there. Physical Xbox checks remain pending. |
| Y shortcut | Context-specific build/train; hold Y + Left changes shortcut; military toggles Line/Split | Solo Y shortcuts require a fresh gameplay press: menus, quick selection, cancellation, focus/controller changes and successful loading clear pending Y input. Orphan releases cannot build/train, while hold-Y cycling consumes release and fresh LT+Y retains five-unit training. Farm shortcuts and the RT build menu now require a living completed owned Mill; menu locks update from current prerequisites and placement rechecks them before charging. Only living ungarrisoned owned world villagers can receive the build order, including automatic fallback selection. The villager shortcut cycle now exposes the four documented Xbox choices House, Palisade Wall, Stone Wall and Farm; obsolete choices reset to House before use. Palisade Wall is available in the Founding Age for wood and appears on the economic build page. It has original pointed-timber procedural art, ordinary construction/repair/destruction and blocking, LT repeat placement, stable entity IDs and current-version save/load support. Its balance values are project values; exact Xbox wheel sectors and hardware acceptance remain pending. Military Y now switches between Line and Split for selections containing at least two distinct living owned ungarrisoned military world units; other formations remain in the command menu. Hold-Y + Left does not change the military formation. Y now issues immediate formation movement around the selected units' centre, using production pathfinding and blocked-slot fallbacks; land and naval groups use separate centres. Orders go only to eligible current-world units and leave the player's selection intact. Centre-targeted formations have a deterministic facing instead of collapsing all slots to zero. Reformation replaces the affected units' previous movement/combat orders. Split spacing, orientation, order-resumption semantics and actual projectile-dodging effectiveness still require Xbox comparison. The battlefield does not treat Y as Stop. RT+Y switches construction pages; military Y press/release now submits an authenticated Line/Split order for at least two selected military units. The host rechecks every member and route before any mutation; both replicas use separate land/naval centres and include formation choice in their checksums. Menus, selection/pointer changes, cancellation, modifiers, focus/controller resets and pending commands cancel unfinished Y gestures. The authenticated preview now also opens a construction preview with Y on villagers and trains the assigned unit with Y on production buildings. Hold Y and tap D-pad Left to cycle House, Palisade Wall, Stone Wall and Farm or the building’s available training choices. Releasing Y after cycling submits no command. LT+Y requests up to five units through the host queue. Full formation wheels, persistent group movement and physical Xbox comparison remain open. |
| R3 | Villager-priorities radial; Y manual ratios; stick resource, A adds, B removes | **PARTIAL** on solo/campaign at `d8b0401`: R3 opens a seven-preset canvas radial, left stick chooses, A applies, Y switches to a four-resource manual wheel, A/B adjust the selected resource weight and R3 closes. X currently toggles existing automation. Worker reassignment and save persistence reuse the existing `S.vp` system. **Population-scaled ratios** (`f0bc48c`), **reference-reported seven presets and an eighth Auto Farms toggle** (`f3519cc`), and **opt-in solo Farm creation with validated placement and wood fallback** (`083864a`) now exist. Exact official radial sectors, default Auto Farms option, multiplayer R3, independent WAN tests and physical controller acceptance remain open. Exact sectors, button nuances and real Xbox hardware remain unverified. |
| Menu | Pause/options; multiplayer simulation keeps running | Solo pauses. Running preview now opens a local menu without leaving or pausing either player. Menu/B/Resume returns focus; explicit Leave match exits. Objectives now shows the verified shared victory rule and game clock without stopping play. B/Escape returns to the parent menu; Menu resumes. Current skirmish objectives are covered; scenario secondary objectives, diplomacy and options pages remain pending. Exact Xbox menu layout and hardware parity remain unverified. |
| Menu → Technology Tree | Inspect the current civilization | The multiplayer preview displays the local kingdom’s units and research by building, with costs and unlock status. The match continues while the tree is open. |
| Camera pan / zoom | General Gameplay card: LS pans, RS zooms. LT Held card: RS navigates waypoints. | Solo/campaign and multiplayer now have direct RS vertical zoom and LS camera pan. Solo A boxes retain their world anchor during camera movement. RS horizontal input no longer pans. LT, command/group wheels, expanded minimap and pause cannot leak gameplay zoom. Multiplayer receives all four axes; camera changes are local and send no commands. Focus preserves the chosen zoom instead of forcing 2×. The optional solo menu slider remains. Current range is 0.8×–3.0×; the official Update 78174 console note gives maximum 3. Minimum, sensitivity, axis-direction convention, reticle options and initial framing still need physical Xbox comparison. LT with the right stick now handles local navigation waypoints in the preview. |
| L3 | Snap to selection | Preview focuses the first selected owned unit or building at the current zoom. An empty selection focuses a completed owned Town Centre when available. Camera focus is local and preserves selection. |
| LT+RT | Find menu | Hold LT before opening RT to locate owned units or buildings. A selects the chosen category and X focuses the next match. Open RT first for commands and LT+A for batch training. Physical Xbox menu comparison remains open. |
| LT+B | Remove from selection | Preview removes the selected unit or building at the reticle. Menus and cancellation retain priority. Physical Xbox comparison remains open. |
| LT+X | Set Rally Point | Preview submits the existing rally order for selected completed production buildings at the reticle. It supports ground and compatible visible resources, preserves selection and defers the change to host execution. |
| LT + D-pad | Up selects melee, Right ranged, Down cavalry, Left siege | Preview selects living owned land units in the chosen category, up to the order limit. It uses modeled weapon roles, so ranged cavalry use Right and melee cavalry use Down. Siege takes priority for siege weapons. Empty categories preserve selection. Physical Xbox framing and category comparison remain open. |
| LT + right stick | Click adds or removes a navigation waypoint. Move the stick to snap to a waypoint. | Preview stores up to 16 camera markers at the reticle. A left or right flick cycles the saved markers without changing selection, zoom or match state. Physical Xbox acceptance remains open. |
| X, B, View and stick gestures | Context-sensitive functions | Preview X no longer clears selection, B deselects/closes its wheel, and left stick moves cursor. Removed solo generic-X-order alias and unsupported LT economy/zoom chords. Remaining contexts and gesture timings require direct reference capture; do not invent replacements. |

## Control-group save/load checks

Control groups use validated references to the saved unit/building arrays and
restore references to the loaded world, preserving slot positions and garrisoned
members. Saving removes duplicates, dead/foreign entities and stale references
from the serialized groups without changing the in-memory assignments. Existing
current-version saves without this optional field restore eight empty slots.
Malformed group arrays or forged references are rejected before replacing the
current world. Loading also clears the old radial menu, selection gesture and pending Y shortcut so
unfinished input cannot act on the restored world.

The Node regressions cover manual/autosave round trips, entity compaction,
loaded cargo, legacy field absence and invalid-reference rejection. These checks
do not establish physical Xbox parity or multiplayer group support.

## Work order and acceptance

1. Correct conflicting bindings before extending the multiplayer controls.
2. Complete the shared input model for held buttons, release edges, selection
   gestures and analog navigation. Retain solo remapping support.
3. Compare the complete command, control-group, minimap, shortcut and priorities
   wheels against the same Xbox build. Record every sector and contextual prompt.
4. Implement missing functions, including ratios/presets/farms, Line/Split,
   multi-building production distribution, group selection and waypoint controls.
5. Route supported multiplayer actions through authenticated commands; unsupported
   actions stay unavailable. Never call team-zero local gameplay from preview UI.
6. Test an entire controller-only solo match and two-client multiplayer match on
   Xbox Edge, including disconnection, save/load, menus and all modifier contexts.

This is an audit and acceptance checklist, **not a claim of full parity**.

## Direct camera correction — 21 October 2026

The previous Menu > Zoom workaround and fixed 2× multiplayer focus did not meet
the matching-controls target. Direct RS zoom and LS camera panning are now
implemented in both modes. Zoom is frame-rate independent and uses the existing
right-stick dead zone. Focus retains the selected scale. The published console
maximum is 3 in [Update 78174](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-78174/).
The unchanged 0.8 minimum, response curve, axis-direction convention and reticle
behavior remain project choices pending physical comparison.

Production input tests cover stick separation, dead zones, modifier/menu
isolation, A boxes while panning, rate independence, limits and unchanged world
checkpoints. Multiplayer HTTP tests preserve zoom through group focus and then
verify synchronized subsequent orders. The May 2026 cards also establish
remaining mismatches: general View should snap to notifications, X provides
Attack Move/special actions, and LT provides Find/category/waypoint controls.
These and R3 priorities are still gaps, not implemented or verified parity.


## Monk conversion coverage — 21 October 2026

Solo contextual A now requests conversion for eligible hostile targets when a
Monk is selected, including researched Atonement/Redemption target classes.
Authenticated battlefield contextual A and RT → Convert use the same typed,
host-validated conversion path. RT target mode waits for a hostile target; B,
selection changes, menus and suspension cancel it. Faith recharge and carrying a
relic lock the menu entry. Research uses the existing selected-building RT menu.
No new button binding is introduced. Exact Xbox sector layout and hardware
acceptance remain unverified. Occupied containers and full civilisation-specific
availability/bonuses still require their own acceptance.
