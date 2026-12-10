# Living build journal — portable RTS development lessons

This is a **small, reusable engineering-method journal**, not a second roadmap, acceptance ledger or transcript archive. Current tasks and pass/fail status are in [ROADMAP.md](../../../../ROADMAP.md). The [complete original 2026-10-21 through 2026-11-14 journal](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/763caa425a2684f4d79de1b2c21f14639aefb6d8/.github/skills/browser-rts-game-dev/references/journal.md) remains recoverable in Git history; [docs/HISTORY.md](../../../../docs/HISTORY.md) indexes it. Consult the archive only to investigate the original engineering method or exact earlier SHA.

## Lessons retained

- **Canonical gameplay ownership:** describe civilization, unit, research, building, AI and command rules once; ensure authoritative host orders, controller menus, technology tree, production AI and save/load consult that same rule.
- **Cross-system feature slices:** make new civilizations or bonuses fully playable (UI, actual gameplay effects, AI, command validation, saves, tests and original/fallback visuals) before marking any content category complete.
- **Validation:** test on the exact code revision; quick/focused checks do not substitute for full regressions, seeded skirmishes, isolated 19-campaign simulations, Chromium or real Xbox Series S Edge.
- **Visual work:** use original sprites, real play-scale screenshots, explicit atlas/manifest and offline-cache tests; procedural art is fallback, not proof of full direction/work/death or Elite coverage.
- **Controller safety:** keep official default mappings consistent across UI, input, overlays, focus and automated software checks. Only physical hardware establishes Xbox responsiveness and FPS.
- **Security and saves:** validate all untrusted multiplayer commands at the authoritative receiver, preserve current-build save/load and deterministic game state, and avoid treating browser-host validation as full trusted-server security.
- **Free-only releases:** develop on `development`; run appropriate acceptance checks and use the explicit `[deploy]` gate before production `main`; never infer live production from a green commit or preview.

## Entry template for future substantial, verified method improvements

### YYYY-MM-DD — method or reusable lesson
- **Commit and test evidence:** SHA, actual command(s)/CI URL and result; state what was not checked.
- **What changed and what other developers should reuse:** one or two concise sentences describing the working approach, not a detailed feature status log.
- **Remaining limitations:** browser / hardware / network / art / release gates, where relevant.

Only add an entry when the **method or reusable technique changes**. Ordinary feature status belongs in the roadmap, commit and associated verification artifact. Keep the journal short; older detail is available from the frozen snapshot and Git log.

The [17–30 November journal entries](https://github.com/johnstacey16-ui/crown-and-kingdoms/blob/8b1cf4bec0a809b3024644a7a6f0eeb736081b51/.github/skills/browser-rts-game-dev/references/journal.md#2026-11-17--graphics-integration-candidate) are archived. Use them for dated methods and evidence as needed.

### 2026-12-01 — Relic orders in the two-player preview

The follow-up to `6e8ebd7` lets either player use A with a single selected Monk to collect a visible relic or deposit it in a completed owned Monastery or Fortified Church. The host checks current sight, ownership, carrier state and path before replacing the order. Collection, return and income use the same simulation as solo play.

### 2026-12-01 — Siege orders in the two-player preview

The follow-up to `a710311` admits the existing Attack Ground and Trebuchet Pack/Unpack wheel orders through the authenticated session. They use the established ownership, stance, path, setup and projectile rules. The local HTTP replay test confirms that both peers agree on unpacking, damage at the chosen ground point and packing again.

### 2026-12-01 — Regional commands in the two-player preview

The follow-up to `f68ecee` enables Bengali Ratha mode changes and Gurjara Mill sheep garrisoning from both live command wheels. The host checks unit and building ownership and the sheep must be visible to the issuing kingdom. Garrisoning clears the sheep tile, and checkpoints account for live sheep and enclosed livestock. The HTTP replay test checks both peers through mode changes, garrisoning and passive food income.

### 2026-12-02 — Mule Cart orders in the two-player preview

The follow-up to `2140e80` lets either player use the building wheel to move, stop, or resume a completed Mule Cart. The host applies the existing solo movement rules and verifies ownership and completion. Automatic relocation checks current sight for the correct kingdom, and peer checkpoints include the cart’s mode, route and movement timers. The authenticated replay test follows a guest cart through manual movement, automatic routing, stop and resume.

### 2026-12-02 — March waypoints in the two-player preview

The follow-up to `48f1148` lets both players add successive ground points through the military RT command wheel. Each point waits for host execution and appends a checked route to the existing movement path. The path remains in the ordinary save and peer checksum formats. B exits the waypoint mode with submitted routes intact.

### 2026-12-02 — Snap to selection in the two-player preview

The follow-up to `55a931d` maps L3 to the first current selection, with a completed owned Town Centre as the empty-selection fallback. It reuses the clamped camera and reticle focus from the group wheel, preserves zoom and avoids submitting commands. Expanded minimap, command wheel and LT input retain their own controls.

### 2026-12-02 — Local navigation waypoints in the two-player preview

The follow-up to `8e6b71e` uses the publisher's LT-held Xbox layout for navigation waypoints. LT and right-stick click toggle a camera marker at the reticle. Horizontal flicks while holding LT cycle through the markers, with a neutral stick required between moves. Each player keeps their own markers during the match, and the camera reuses the zoom-preserving focus from L3.

### 2026-12-02 — LT+X rally points in the two-player preview

The follow-up to `3700865` connects the Xbox rally shortcut to the same production-building order used by A. LT+X can rally to an occupied location without selecting the unit underneath. It preserves the building group and uses the existing visible-resource eligibility and host validation.

### 2026-12-02 — Military categories in the two-player preview

The follow-up to `f2ba18d2` maps LT and the D-pad to melee, ranged, cavalry and siege. The map projects roles from the game's unit definitions and excludes dead, loaded, foreign and naval units. Range distinguishes the Ratha's two forms. Each selection stays within the existing command limit, and the shortcut sends no match order.

### 2026-12-02 — Clear navigation waypoints from the expanded minimap

The follow-up to `4520aee` implements the Xbox minimap's hold-Down reset for the authenticated preview. The hold starts inside the overview, shows progress and clears only that player's camera markers. Releasing Down, closing the overview or losing focus cancels an incomplete hold. The simulation and unit order queues do not receive a command.

### 2026-12-02 — Expanded minimap detail and display in the two-player preview

The follow-up to `286139c` adds the Xbox Right and Left minimap controls. Right cycles painted, simplified and hidden terrain. Left cycles all entities, economic units and buildings with resources, and military units and buildings. Both settings belong to the local overview. Rendering uses the same team-relative projection and clears preferences when the map or team changes.

### 2026-12-02 — Expanded minimap flares in the two-player preview

The follow-up to `5a38732` uses D-pad Up in the expanded minimap to signal at the cursor. A flare goes through the authenticated frame queue, lasts three game seconds, and is drawn for its sender and current allies. Each kingdom has at most one active flare. The shared replay still carries the command, and projection never grants terrain or entity visibility around the signal.

### 2026-12-04 — Remove individual members from the two-player selection

The follow-up to `047a043` implements the Xbox LT+B selection shortcut in the two-player preview. It removes the selected unit or building under the reticle and keeps the remaining selection in order. Reusing the ordinary selection hit tests keeps the two gestures consistent. Active menus and cancelled commands keep their existing B behaviour.

### 2026-12-05 — Two-player Find menu

The follow-up to `9da6d1f` adds the Xbox Find chord to the multiplayer battlefield. Holding LT before opening RT takes the player to Find, where A selects a category and X focuses the next match. The other trigger order still allows five-unit training. Find uses owned and available entities from the battlefield projection and sends no match order.

### 2026-12-05 — Technology Tree in the multiplayer menu

The follow-up to `402cf2d` reads the shared technology model for the player's authenticated kingdom. The overview refreshes on the game clock to reflect age and research changes. Building navigation stays local and B returns to the same menu item without affecting either player's orders.


### 2026-12-05 — Contextual shortcuts in the authenticated battlefield

The multiplayer Y shortcut reuses the same projected construction and training choices as the command wheel. Cycling consumes the release. The host still owns placement, payment, population and batch training. The authenticated battlefield regression checks Barracks shortcut cycling, a locked Farm, an abandoned gesture, House placement and five-villager training. Physical Xbox verification remains open.

### 2026-12-05 — Chart terrain without granting sight

Circumnavigation reuses the paid technology ledger for its ship queue bonus and derives charted terrain independently from visibility. The owner’s map seeds its terrain cache once, then continues receiving only current-sight updates. The regression verifies faction restrictions, paid host research, hidden enemy and resource data, and save/load. Age-up HP increases use additive deltas so existing damage and other researched bonuses persist.

### 2026-12-05 — Automatic faction research uses the existing ledger

Free Burmese lumber upgrades write to the same technology ledger on initialization and age advancement. Tree entries and host research use the same gates and pricing as solo. Regression coverage includes gathering, host payment, mounted-archer bonus damage, and a current-build reload.

### 2026-12-05 — Starting relic locations on Burmese team maps

The follow-up to `ff73bab` records generated ground relic locations once. Burmese kingdoms and allies see them as outlined minimap diamonds through fog in solo and the two-player preview. The annotation survives a current-build reload. Sight, enemy units, relic movement and authenticated pickup still use their ordinary rules. See the [publisher's fog fix](https://www.forgottenempires.net/age-of-empires-ii-definitive-edition/balance-changelog) and [team bonus reference](https://aoe2civs.com/civ/burmese). Physical Xbox verification remains open.

### 2026-12-05 — Arambai combat and production

The follow-up to `de2b0591` pins the base and Elite Arambai to [units 1126/1128 in Update 188329](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json). Missed darts apply [full damage](https://www.ageofempires.com/news/aoeiide-update-44725/) to one enemy at the fixed impact point, using the same saved projectile and damage resolver as a direct hit. Ballistics leads moving targets independently of the Blacksmith bow line. The original short dart uses the shared solo and multiplayer artwork dispatcher. Physical Xbox testing remains open.

### 2026-12-05 — Burmese Hulk line

The follow-up to `69fab704` adds [units 2626–2628](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json) to Burmese Docks. A single stable unit key gains hull stats through paid Castle and Imperial research. Existing ships heal by the maximum-health gain and retain their IDs, while new queues use the researched timing. The procedural hull signals the current rank in both views. The new line uses shared melee combat, and Burmese naval AI recruits it against Fire Ships. Integration with the other shared naval lines and research remains open.

### 2026-12-05 — Burmese shared warship tiers

The follow-up to `9c52b01` uses [shared naval research](https://www.ageofempires.com/news/a-new-naval-warfare-in-age-of-empires-ii-definitive-edition/) for Burmese Docks. Medium and Heavy Warships upgrade the Galley, Fire Galley and Hulk lines together. The existing research keys keep their costs and prerequisites. Tier-specific ship profiles drive live stats, new queues and multiplayer readouts. Health deltas retain missing HP and stack with other hull bonuses. Allied and opposing factions follow their existing Dock catalogues. The University naval technologies and wider faction rollout remain open.

### 2026-12-05 — Burmese naval armour

After `5efb342`, Careening and Dry Dock use the shared University ledger and add +1 ship pierce armour each. The damage resolver reads the owning fleet’s ledger, so the bonus survives save/load and applies to new ships.

### 2026-12-05 — Burmese ship speed

After `b3eb7f1`, Clinker Construction and Carvel Hull multiply current hull speed in the shared movement path. Rank-specific bases and the normal research ledger apply to solo, peers and reloaded games.

### 2026-12-05 — Burmese fishing upgrades

After `410c664`, paid Dock research changes Fishing Ship gathering and carry capacity through the existing research ledger and return-to-Dock path.

### 2026-12-05 — Burmese Demolition Raft line

After `fc10ccd`, a separate Dock technology upgrades the existing demolition unit in place. The same rank drives queue timing, live blast radius, damage and projected labels. [Update 188329 data](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json) provides units 1104 and 527 and upgrade 905.

### 2026-12-05 — Burmese Heated Shot

After `3bfea92`, paid Castle Age University research adds ship-class damage to Burmese Tower and Castle arrows. The amount uses current Tower research. [Update 188329 data](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json) provides technology 380 and the three Tower ship-attack values. Defensive Dock garrisons remain open.

### 2026-12-06 — Defensive Dock garrisons

After `091a6a5`, Docks reserve up to five berths for owned Fishing Ships across solo and preview. Each occupied berth adds one defensive arrow. Unloading uses only free adjacent water, and saves restore the manifest and in-flight volleys. [Naval rules reference](https://www.ageofempires.com/news/a-new-naval-warfare-in-age-of-empires-ii-definitive-edition/).

### 2026-12-06 — Burmese Cannon Galleon line

After `fcbc1f0`, the separate Elite Dock research switches the owning team's artillery profile while preserving ship IDs and missing HP. [Update 188329](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json) provides units 420 and 691 and upgrade 376.

### 2026-12-06 — Burmese warship tier limits

After `484b5d7`, the Burmese fire line ends at Fire Ship. Heavy Warships still upgrades Galleys and Hulks. Both hull stats and health gains use the last eligible tier in the [pinned civilization roster](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json).

### 2026-12-06 — Burmese Transport Ship

After `c602a56`, the Burmese Transport uses the [pinned unit 545 profile](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json). Boarding, saved manifests and the HUD use the 20-seat capacity. Landings use connected shore behind the beach and retain any passengers without space.

### 2026-12-06 — Burmese Trade Cog

After `63fb15d`, Burmese Trade Cogs use the [pinned unit 17 profile](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json). Existing Dock pricing and trade income rules apply, and naval armour and speed research stack on the corrected hull.

### 2026-12-06 — Burmese Fishing Ship

After `d1d6dc0`, Fishing Ships use the unarmed [unit 13 hull](https://github.com/SiegeEngineers/aoe2techtree/blob/e56728e76b7d08301fba7b18d5f16bc8554c109a/data/data.json). Paid production, fishing research and Dock shelter continue through the shared simulation.

### 2026-12-06 — Caravan and Burmese Dock research

After `7df801f`, Castle Age Markets offer [Caravan](https://aoe2civs.com/tech/caravan) for Trade Carts and Trade Cogs. It stacks with naval movement research. The Burmese Dock retires its generic weapon and hull entries through the shared research catalogue.

### 2026-12-06 — Explicit preview trade routes

After `49cbf55`, both human seats can target a visible foreign Market or Dock, including enemy depots with matching traders. The host plans every selected route before changing orders. Human merchants pause when their route is lost.

### 2026-12-06 — Preview trade rallies

After `fc9dcc9`, Markets and Docks in the multiplayer preview can rally newly trained merchants to a visible matching foreign depot. The host checks the target against the rally position. Ships and villagers ignore trade rallies, and merchants stay near their producer if the trade route is lost before dispatch.

### 2026-12-06 — Market Guilds

After `a15d7ca`, eligible Markets offer [Guilds](https://aoe2civs.com/tech/guilds). The shared quote controls menus and transactions, including the Burgundian research bonus and the existing Grand Trunk Road rate.

### 2026-12-06 — Saracen Markets

After `f080dd0`, the Saracen building price and commodity fee use the shared construction and quote rules. [Reference](https://aoe2civs.com/civ/saracens).

### 2026-12-06 — Saracen foot archers

After `a1afcbf`, the shared projectile resolver applies the Saracen team bonus as building-class damage. Tests cover armour, alliance changes and reloads. [Reference](https://www.aoe2insights.com/civilization/saracens/).

### 2026-12-06 — Saracen naval bonuses

After `868e93c`, Galleys use a shorter shared reload and Transports use the same civilization capacity at boarding, save validation and landing. Tests cover blocked landings and wounded ships on reload. [Reference](https://aoe2civs.com/civ/saracens).

### 2026-12-06 — Saracen camel health

After `8aaf529`, the Saracen camel bonus follows the unit tier, with flat research added separately. Upgrades, conversion and older saves preserve damage while adjusting maximum HP. [Reference](https://aoe2civs.com/civ/saracens).

### 2026-12-06 — Saracen Bimaristan

After `0b3cfaa`, Bimaristan heals each eligible unit once per step even when several friendly Monks cover it. Older Zealotry purchases stay valid in saves. [Reference](https://aoe2civs.com/tech/bimaristan).

### 2026-12-06 — Saracen Counterweights

After `8e86e30`, Counterweights scales ordinary Mangonel-line damage by unit tier and Trebuchet damage by the building attack bonus. Projectile and HUD checks cover both branches of the technology. [Reference](https://aoe2civs.com/tech/counter-weights).

### 2026-12-06 — Turkish faction bonuses

After `6b3256b`, Turkish gold mining and Scout armour share the usual gather and combat rules. A single team modifier affects gunpowder training and follows alliance changes. [Reference](https://aoe2civs.com/civ/turks).

### 2026-12-06 — Turkish automatic research

After `373cbf7`, Turkish age grants use the same unit-stat application as paid research. Start modes, age advances and campaign setup call the shared grant with the current age. [Reference](https://aoe2civs.com/civ/turks).

### 2026-12-07 — Turkish gunpowder bonuses

After `cedb2f5`, gunpowder HP follows the existing upgrade ledger. Elite Cannon Galleon prices and Artillery range share the menu and simulation rules. [Reference](https://aoe2civs.com/civ/turks).

### 2026-12-07 — Janissary ranks and Sipahi

After `dc1cd9c`, the Elite Janissary uses the existing ranged wind-up and accuracy paths. Sipahi uses the shared HP ledger for mounted archers and grants the same health in both Ratha forms. [Janissary](https://aoe2civs.com/unit/janissary) · [Sipahi](https://aoe2civs.com/tech/sipahi).

### 2026-12-07 — Bombard Towers

After `1c115e1`, Bombard Towers share one construction unlock across the technology tree, host and AI. The cannon uses the existing projectile save format while owning its volley size and special splash. [Research](https://aoe2civs.com/tech/bombard-tower) · [Building](https://aoe2civs.com/building/bombard-tower).

### 2026-12-07 — Portuguese Arquebus

After `4f0390f`, eligible shots use the same projectile speed for target leading and flight. Capture the modifier at launch and carry it through saves and replay checksums so research cannot change a shot already in the air. [Reference](https://aoe2civs.com/tech/arquebus).

### 2026-12-07 — Portuguese Caravels

After `0c04008`, Caravel bolts reuse saved aim and ordinary damage for each hostile unit on their line. The Elite upgrade applies the Portuguese age bonus to the new base health and migrates existing ships without resetting damage. [Caravel](https://aoe2civs.com/unit/caravel) · [Elite Caravel](https://aoe2civs.com/unit/elite-caravel).

### 2026-12-07 — Portuguese Organ Guns

After `ea20991`, each pellet uses a fixed impact point and resolves one hit. Saving the volley also preserves pellets whose target has been removed, so other units in the spread can still be hit after a reload. [Organ Gun](https://aoe2civs.com/unit/organ-gun) · [Elite Organ Gun](https://aoe2civs.com/unit/elite-organ-gun).

### 2026-12-07 — Feitoria durability

After `4b0675c`, the Feitoria shares its Masonry multiplier across standing and newly built structures. Building-class armour reduces bonus damage separately, and each repair worker spends their own kingdom’s gold and stone. [Feitoria](https://aoe2civs.com/building/feitoria).

### 2026-12-07 — Vietnamese discovery and Imperial Skirmishers

After `166dd43`, the Vietnamese minimap uses saved starting coordinates without granting fog visibility. Allied Imperial Skirmisher access is checked when research is paid, and the resulting upgrade remains after diplomacy changes. [Vietnamese](https://aoe2civs.com/civ/vietnamese).

### 2026-12-07 — Vietnamese economy and Rattan Archers

After `85c2f63`, one economy research list drives the Vietnamese price, work rate and technology tree. Rattan and other native foot-archer upgrades apply the health bonus to the new base, and save migration retains damage already taken. [Patch notes](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-185872/).

### 2026-12-07 — Chatras and Paper Money

After `1d94955`, Paper Money credits wood actually gathered, so drop-offs and save reloads cannot pay twice. Chatras stays in the shared health ledger for both elephant ranks, and both Vietnamese fishing upgrades feed the same work and carry calculations. [Chatras](https://aoe2civs.com/tech/chatras) · [Paper Money](https://aoe2civs.com/tech/paper-money).

### 2026-12-07 — Battle Elephant ranks

After `5361540`, Battle Elephant trample uses the ordinary combat calculation at each victim and applies a single damage multiplier. Base-unit availability and Elite access can differ, and Stable refunds retain the recorded pre-balance price. [Battle Elephant](https://aoe2civs.com/unit/battle-elephant) · [Elite Battle Elephant](https://aoe2civs.com/unit/elite-battle-elephant).

### 2026-12-07 — Dravidian elephant healing and armour bypass

After `98db946`, Medical Corps uses a single elephant roster for healing and AI research. Wootz Steel shares one target rule across direct hits and secondary damage, preserving armour for ships, siege and buildings. [Medical Corps](https://aoe2civs.com/tech/medical-corps) · [Wootz Steel](https://aoe2civs.com/tech/wootz-steel).

### 2026-12-07 — Urumi ranks and siege prices

After `ebf1d47`, each Urumi blast resolves melee damage for each target and saves its cooldown in the simulation state. The shared siege class applies the Dravidian wood discount to Castle Trebuchets and their queue records preserve the paid refund. [Urumi stats](https://aoe2-counterforge.github.io/en/unit/urumi-swordsman) · [Dravidian bonuses](https://aoe2-counterforge.github.io/en/civ/dravidians).

### 2026-12-07 — Thirisadai production and volleys

After `57856e7`, the Thirisadai uses a single Imperial Dock entry. Four light arrows share the normal projectile path with the main arrow. The saved projectile state keeps their damage distinct through reloads and simulation checksums. [Thirisadai reference](https://aoe2civs.com/unit/thirisadai).

### 2026-12-07 — Shore fishing and Dravidian bonuses

After `080ff95`, skirmish shore fish spawn after deep-water schools using the same seeded draws. Authored campaign resource layouts retain their original placement. Villagers and Fishing Ships share one gather rule across orders and rallies, and the Dravidian bonus applies to their fishing trips. Live tests cover attack cadence, Barracks payment and allied Dock capacity. [Dravidian bonuses](https://aoe2-counterforge.github.io/en/civ/dravidians).

### 2026-12-07 — Ratha ranks and Paiks

After `4d62e01c`, both Ratha stances receive Elite health and attack changes through the shared research ledger. The stance switch preserves health and cooldown, while arrows in flight retain their launch profile. Castle queues choose the duration when the order is paid. Paiks and AI research scoring share the same eligible-unit set. [Training patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-185872/) · [Elite stats](https://aoe2civs.com/unit/elite-ratha) · [Paiks](https://age2hub.com/en/techs/paiks).

### 2026-12-07 — Ratha melee trample and Skirmisher counters

After `cdf4a63f`, Ratha and Battle Elephant trample run each secondary victim through normal damage resolution before applying the unit's damage fraction. The internal hit marker prevents another splash from a secondary hit. Bengali melee cavalry add +2 against the Skirmisher line through the shared counter calculation. [Trample patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-99311/) · [Skirmisher counter patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-81058/).

### 2026-12-07 — Bengali naval and elephant bonuses

After `08dd8cdf`, ships recover 15 HP per minute through the normal unit tick, including Trade Cogs before their trade branch returns. Spear counters, Bengali damage resistance and Bengali conversion resistance share the elephant roster. The conversion window shifts by three seconds at the start and one at the end. Allied Cogs use the same one-time food payout as land traders. [Civilization bonuses](https://www.ageofempires.com/news/dynasties_of_india_is_here/) · [Conversion update](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-99311/).

### 2026-12-07 — Gurjara livestock and Camel Scouts

After `5cf0b172`, Mill intake records each animal’s remaining food. The fixed step totals living, completed Mills per kingdom before applying diminishing returns, so splitting the herd cannot increase income. Saves and multiplayer checksums carry the food total. The Feudal Camel Scout profile applies immediately on age-up, and the Stable queue uses the 22-second base. [Gurjara balance patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-153015/) · [Mill income formula](https://ageofempires.fandom.com/wiki/Civilization_(Age_of_Empires_II)).

### 2026-12-07 — Gurjara cavalry promotions and projectile shields

After `adb520c1`, Castle Age changes deployed Camel Scouts in place, and spawn resolves the rank of queued units while their paid refunds stay tied to the order. Shrivamsha shields use the shared research ledger for capacity and recharge on a fixed schedule through incoming hits. Direct impacts and collateral splash follow distinct paths. Save and multiplayer checkpoints keep both shield fields. The existing Elite crest identifies the rank until dedicated art is available. [Camel Scout promotion](https://aoe2ladder.com/civilizations/gurjaras) · [Shrivamsha balance patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-66692/).

### 2026-12-07 — Roman infantry and Centurion ranks

After `6887ddc1`, Legionary research preserves wounds, queue progress and payment. Both Centurion ranks provide the same attack rate, with rank-specific movement and radius. Combat and production share the Comitatenses unit list, and multiplayer checksums include the next charged strike. [Centurion balance update](https://www.ageofempires.com/news/preview-age-of-empires-ii-definitive-edition-update-95810/) · [Legionary data](https://aoe2civs.com/unit/legionary).

### 2026-12-07 — Roman Ballistas and Scorpion bonuses

After `87e605a4`, Galley damage from Ballistas uses the same researched stat in combat and the HUD. Its firing-rate effect applies to Scorpions. The single Roman Galley and Dromon armour grant stays consistent across ranks. Scorpion payment and allied minimum range read the civilization catalogue, and Heavy Scorpions display their researched name. [Roman balance changes](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-87863/) · [Scorpion gold cost patch](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-153015/).

### 2026-12-08 — Armenian Bowman ranks and Warrior Priest healing

After `23c37bff`, Composite Bowmen preserve pierce armour on ships, siege and buildings. Elite research uses the shared health ledger and Castle training duration. Idle Warrior Priests heal one nearby friendly unit per tick of their healing interval. Fereters uses the existing infantry roster for its health grant, and Warrior Priest healing cooldown participates in multiplayer checksums. [Composite Bowman](https://aoe2civs.com/unit/composite-bowman) · [Fereters](https://aoe2civs.com/tech/fereters).

### 2026-12-08 — Armenian relic orders and Mule Cart economy

After `89dbc2fc`, Warrior Priests share the Priest and Monk relic route with solo A commands, the authenticated map and AI objective assignment. The host checks sight and ownership before accepting these orders. The first Church uses a single persistent grant, and demolished monasteries and Churches drop their stored relics at the centre. Mule Cart costs and gather multipliers read the Armenian civilization data. [Current Armenian bonuses](https://aoe2civs.com/civ/armenians).

### 2026-12-08 — Georgian formation, regeneration and tower fire

After `0b2d6020`, Monaspa damage and the unit panel share the same capped formation calculation. Converted Monaspas use their current owner's troops. Mounted healing recognizes both cavalry armour classes and mounted unit profiles. Watch Tower shots capture their piercing effect at launch so a save and reload preserves the line of damage. Fortified Church arrows share the tower attack profile and retain their normal trajectory. [Monaspa formation](https://ageofempires.fandom.com/wiki/Monaspa) · [Svan Towers research](https://aoe2-counterforge.github.io/en/tech/svan-towers).

### 2026-12-09 — Georgian economy and fractional housing

After `4c553191`, paid Aznauri research applies to both mounted profiles and the cavalry armour set. The production queue reserves each unit's actual population and the spawn tick rechecks living capacity. Integer tenths keep exact-cap starts and save/reload checks reproducible. Live cases cover the starting Mule Cart, the nine-tile Church aura, high-ground damage and the worker's price when repairing allied buildings. [Aznauri Cavalry](https://aoe2civs.com/tech/aznauri-cavalry) · [Georgian bonuses](https://aoe2civs.com/civ/georgians).

### 2026-12-09 — Bulgarian promotions, prices and Bagains

After `3b9add7e`, automatic Militia ranks apply the existing health and attack research ledger on each age advance. Wounded units retain missing HP, and queued units arrive at the current rank. Forecasts and authoritative orders use the same discounted prices. Bagains takes 40 seconds and adds five melee armour, verified in actual combat. [Bulgarian tech tree](https://age2hub.com/en/civs/bulgarians/tree) · [Bagains](https://aoe2civs.com/tech/bagains).

### 2026-12-09 — Bulgarian Konnik ranks and Krepost

After `37a347fc`, the Krepost shares the Castle's Konnik rank ledger and offers Elite research. Dismounting reserves one population slot and schedules one infantry unit on the simulation clock. Saving and multiplayer checksums retain the pending record. The base and Elite infantry use their own stats and original artwork. Stirrups uses a three-quarter reload interval on the eligible cavalry lines. [Konnik stats](https://aoe2civs.com/unit/konnik) · [Krepost Elite research](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-153015/).

### 2026-12-09 — Tatar livestock, research and sight

After `00c2b215`, a newly completed Castle Age Town Centre uses the shared deterministic sheep placement rule. A Tatar gatherer applies the 50% bonus once and records the change in saves and multiplayer checksums. Castle and Imperial age grants use the existing research ledger. Downhill attacks read projectile launch elevation, and mounted-archer sight reads the projected world's alliances. [Tatar bonuses](https://aoe2civs.com/civ/tatars) · [Parthian Tactics](https://aoe2civs.com/tech/parthian-tactics).

### 2026-12-10 — Tatar cavalry and siege

After `d25c0468`, Keshik income uses the active combat tick and both ranks share Castle and Elite research ledgers. Imperial Siege Workshops train Flaming Camels through regional availability. Save validation accepts paid legacy Castle queues so they can finish. Silk Armour uses mounted-archer eligibility and Timurid Siegecraft retains its separate Trebuchet range effect. [Keshik](https://aoe2civs.com/unit/keshik) · [Flaming Camel production](https://www.ageofempires.com/news/age-of-empires-ii-definitive-edition-update-107882/).

### 2026-12-10 — Construction duration across age changes

Commit `49d068d9` captures a Cuman Feudal Town Centre's build duration on its foundation. The simulation, construction view, saves and network checksum use that same value. The civilization fixture advances age after a mid-build reload and checks that the original remaining work is still required.

### 2026-12-10 — Building-local recruit allowances

Commit `e547dd4e` separates a limited free recruitment order from the paid unit it produces. The Castle owns the reservation count, and queue cancellation restores a slot only at that Castle. The test checks host ownership, independent Castles, completed recruits and a reload after diplomacy changes.

### 2026-12-10 — One-time resources from completed buildings

Commit `ba6733e2` pays the Lithuanian Town Centre grant after skirmish resource presets and when construction finishes. The completed building owns the recorded grant. Tests cover the opening, a foundation reloaded before completion and a finished Town Centre reloaded afterward.
