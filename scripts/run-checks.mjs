/* Release-candidate check: completed #433 snapshot, 40 campaigns and opt-in acceptance gates.
 * No expensive campaign, browser, or seeded checks run for ordinary commits.
 */
/* Single cross-platform acceptance plan for local and GitHub-hosted checks.
 * Keep each regression and campaign in its own process to isolate global game state.
 * Full suites run on request or weekly: never on every hosted push.
 * Usage: node scripts/run-checks.mjs [--focused | --regressions | --regression-files |
 *   --skirmishes | --campaigns | --stability | --browser | --browser-profile | --xbox-contracts | --full]
 */
import {readdirSync,appendFileSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const QUICK=[
 ['Source','scripts/check-game.mjs',[]],
 ['Browser/offline graph','scripts/audit-runtime-graph.mjs',[]],
 ['Civilizations','scripts/check-civilization-catalogue.mjs',[]],
 ['Atlas manifest','tests/validate-atlas.mjs',[]],
 ['Graphics inventory','scripts/audit-graphics.mjs',['--check']]
];
// Centralizes the fast hosted selection; all files run under node --test.
const FOCUSED=[
 // Browser audio unlock, hidden-tab suspension and queued first UI cue.
 'tests/audio-suspension.test.mjs',
 // Standalone AI ally tribute policy, reserves and cooldown regression.
 "tests/ai-ally-resource-policy.test.mjs",
 // AI building placement, reachable builders and resource-site ownership.
 "tests/ai-construction-ownership.test.mjs",
 // Fixed-step simulation update ordering and cadence.
 "tests/simulation-step-cadence.test.mjs",
 // Combat min-range regression follows its canonical extracted simulation owner.
 "tests/audit-critical-balance.test.mjs",
 // Server security, relay limits, Supabase identity and direct-transport lifecycle.
 "tests/server-app.test.mjs",
 "tests/server-transport.test.mjs",
 "tests/supabase-auth.test.mjs",
 "tests/webrtc-transport.test.mjs",
 // Campaign progression, shoreline layout and map/naval AI contracts.
 "tests/campaign-arc-coverage.test.mjs",
 "tests/ancient-campaigns.test.mjs",
 "tests/classical-preview.test.mjs",
 "tests/rome-preview.test.mjs",
 "tests/rome-economy-fortifications.test.mjs",
 "tests/spanish-missionary.test.mjs",
 "tests/campaign-content.test.mjs",
 "tests/campaign-story-events.test.mjs",
 "tests/campaign-tidewatch-harbour.test.mjs",
 "tests/campaign-progression.test.mjs",
 "tests/campaign-scripted-economy.test.mjs",
 "tests/campaign-ui-extraction.test.mjs",
 "tests/causeway-map.test.mjs",
 "tests/map-connectivity.test.mjs",
 "tests/naval-ai-priority.test.mjs",
 "tests/onager-upgrade-line.test.mjs",
 "tests/ram-upgrade-line.test.mjs",
 "tests/naval-fire-demolition.test.mjs",
 "tests/naval-cannon-galleon.test.mjs",
 // Native artwork, fallback rendering, terrain, villager-pathing and menu contracts.
 "tests/building-age-details.test.mjs",
 "tests/building-construction-art.test.mjs",
 "tests/extended-atlas.test.mjs",
 "tests/lazy-procedural-sprite.test.mjs",
 "tests/painted-environment.test.mjs",
 "tests/painted-motion.test.mjs",
 "tests/painted-elite.test.mjs",
 "tests/elite-visual-identity.test.mjs",
 "tests/reduced-cosmetic-effects.test.mjs",
 "tests/professional-readiness.test.mjs",
 "tests/painted-secondary-motion.test.mjs",
 "tests/projectile-art.test.mjs",
 "tests/sprite-grid.test.mjs",
 "tests/terrain-blending.test.mjs",
 "tests/villager-pathing.test.mjs",
 "tests/menu-screen-ui-extraction.test.mjs",
 // Live Canvas menus and responsive multiplayer style must match the Figma token contract.
 "tests/figma-ui-tokens.test.mjs",
 // Civilization technology eligibility, 26-civ identity and regional production.
 "tests/aoe2-de-archer-armor-tiers.test.mjs",
 "tests/aoe2-de-archer-upgrade-line.test.mjs",
 "tests/aoe2-de-cavalry-armor-tiers.test.mjs",
 "tests/aoe2-de-cavalry-skirmisher-parity.test.mjs",
 "tests/aoe2-de-civ-core-military-tech.test.mjs",
 "tests/aoe2-de-civilization-archery-tech.test.mjs",
 "tests/aoe2-de-civilization-blacksmith-research.test.mjs",
 "tests/aoe2-de-civilization-field-research.test.mjs",
 "tests/aoe2-de-civilization-monastery-research.test.mjs",
 "tests/aoe2-de-civilization-university-research.test.mjs",
 "tests/aoe2-de-infantry-armor-tiers.test.mjs",
 "tests/civilization-catalogue-validation.test.mjs",
 "tests/mongol-drill-unique-tech.test.mjs",
 "tests/teuton-ironclad-unique-tech.test.mjs",
 "tests/civilization-castle-content-expansion.test.mjs",
 "tests/civilization-second-castle-content.test.mjs",
 "tests/building-siege-naval-upgrades.test.mjs",
 "tests/civilization-complete-elite-coverage.test.mjs",
 "tests/civilization-expanded-unique-technologies.test.mjs",
 "tests/civilization-team-building-bonuses.test.mjs",
 "tests/civilization-economy-and-projectile-technologies.test.mjs",
 "tests/regional-eagle-cavarch-turtle.test.mjs",
 "tests/civilization-29-expansion.test.mjs",
 "tests/civilization-last-khans.test.mjs",
 "tests/civilization-lithuanian-burgundian.test.mjs",
 "tests/civilization-sicilian-donjon.test.mjs",
 "tests/civilization-polish-folwark.test.mjs",
 "tests/civilization-bohemian-hussite.test.mjs",
 "tests/civilization-dravidian-naval.test.mjs",
 "tests/civilization-roman-legionary.test.mjs",
 "tests/civilization-caucasus-royals.test.mjs",
 "tests/civilization-armenian-infantry-sight.test.mjs",
 "tests/civilization-early-research-consistency.test.mjs",
 "tests/civilization-caucasus-projectiles-repairs.test.mjs",
 "tests/civilization-georgian-elevation.test.mjs",
 "tests/civilization-fortified-church.test.mjs",
 "tests/civilization-mule-cart.test.mjs",
 "tests/graphics-inventory-live-roster.test.mjs",
 "tests/byzantine-logistica-elite.test.mjs",
 "tests/byzantine-greek-fire.test.mjs",
 "tests/castle-civilization-production.test.mjs",
 "tests/regional-camel-production.test.mjs",
 // Visual frame pacing, Xbox terrain/HUD fidelity and canonical rendering ownership.
 "tests/raf-gap-performance.test.mjs",
 "tests/fog-batch-rendering.test.mjs",
 "tests/terrain-chunk-visible-cache.test.mjs",
 "tests/terrain-viewport-cache.test.mjs",
 "tests/team-frame-cache.test.mjs",
 "tests/troop-cache-working-set.test.mjs",
 "tests/painted-resources.test.mjs",
 "tests/building-damage-art.test.mjs",
 "tests/house-ages.test.mjs",
 "tests/town-centre-ages.test.mjs",
 "tests/terrain-palette-renderer.test.mjs",
 "tests/hud-ui-extraction.test.mjs",
 "tests/front-end-screen-routing-ui-extraction.test.mjs",
 "tests/unit-label-ownership.test.mjs",
 "tests/particle-renderer-extraction.test.mjs",
 "tests/world-object-renderer-extraction.test.mjs",
 // Save recovery, multiplayer projection/checkpoints and unit-formation invariants.
 "tests/save-management.test.mjs",
 "tests/save-discovery-ui.test.mjs",
 "tests/save-slot-ui-extraction.test.mjs",
 "tests/autosave-recovery-ui.test.mjs",
 "tests/network-live-checkpoint.test.mjs",
 "tests/network-unit-map.test.mjs",
 "tests/network-startup.test.mjs",
 "tests/network-http-transport.test.mjs",
 "tests/formation-planning.test.mjs",
 "tests/civilization-starting-bonuses.test.mjs",
 // Architecture owners and Xbox formation/resource-wheel controls: keep these in regular fast CI.
 "tests/runtime-graph-inventory.test.mjs",
 "tests/unit-definitions-centralized.test.mjs",
 "tests/minimap-module-ownership.test.mjs",
 "tests/campaign-module-ownership.test.mjs",
 "tests/entity-factory-ownership.test.mjs",
 "tests/new-game-mapgen-ownership.test.mjs",
 "tests/canvas-primitives-ownership.test.mjs",
 "tests/core-ui-primitives-extraction.test.mjs",
 "tests/villager-priority-r3-wheel.test.mjs",
 "tests/formation-shortcut-cycling.test.mjs",
 "tests/simulation-victory-ownership.test.mjs",
 "tests/simulation-logistics-ownership.test.mjs",
 "tests/simulation-resource-routing-ownership.test.mjs",
 "tests/simulation-production-queues-ownership.test.mjs",
 "tests/simulation-research-ownership.test.mjs",
  "tests/simulation-building-production-ownership.test.mjs",
  "tests/simulation-building-updates-ownership.test.mjs",
  "tests/simulation-separation-ownership.test.mjs",
 "tests/simulation-unit-behaviour-ownership.test.mjs",
 // Xbox input, visual diagnostics, deterministic saves, multiplayer and campaign guards.
 "tests/command-overlay-ui-extraction.test.mjs",
 "tests/shared-menu-rendering-ui-extraction.test.mjs",
 "tests/in-match-overlay-ui-extraction.test.mjs",
 "tests/pause-menu-extraction.test.mjs",
 "tests/save-rally-validation.test.mjs",
 "tests/simulation-rng.test.mjs",
 "tests/series-s-adaptive-picture-preset.test.mjs",
 "tests/series-s-canvas-pixel-test.test.mjs",
 "tests/xbox-built-in-performance-save.test.mjs",
 "tests/xbox-render-layer-diagnosis.test.mjs",
 "tests/xbox-villager-preset-ratios.test.mjs",
 "tests/network-patrol.test.mjs",
 // Authenticated host construction: starting centres, paid Castle-Age expansion and Sudden Death.
 "tests/network-battlefield.test.mjs",
 "tests/network-stop.test.mjs",
 "tests/campaign-safety-runtime.test.mjs",
 "tests/campaign-objective-guards.test.mjs",
 "tests/campaign-live-unit-guards.test.mjs",
 "tests/ai-planning-input-guards.test.mjs",
 "tests/ai-town-centre-selection.test.mjs",
 // Previously dormant but important AI, infrastructure and in-match safety contracts.
 "tests/ai-live-active-roster.test.mjs",
 "tests/ai-live-production-sites.test.mjs",
 "tests/ai-naval-threat-classification.test.mjs",
 "tests/ai-research-and-housing-policy.test.mjs",
 "tests/ai-research-priority.test.mjs",
 "tests/ai-retreat.test.mjs",
 "tests/ai-unit-catalogue-integrity.test.mjs",
 "tests/ai-wave-objective-recovery.test.mjs",
 "tests/loom-health.test.mjs",
 "tests/map-connectivity-audit.test.mjs",
 "tests/invalid-building-commands.test.mjs",
 "tests/selected-building-training.test.mjs",
 "tests/campaign-objective-live-counts.test.mjs",
  "tests/large-army-separation-pool.test.mjs",
 "tests/research-duplicate-guard.test.mjs",
 "tests/production-spawn-terrain.test.mjs",
 "tests/building-placement-input-validation.test.mjs",
 "tests/cart-research-integration.test.mjs",
 "tests/military-hitpoint-upgrades.test.mjs",
 "tests/squires-research-integration.test.mjs",
 "tests/production-queue-shape-validation.test.mjs",
 "tests/production-cancellation-validation.test.mjs",
 "tests/production-research-exclusion.test.mjs",
 "tests/training-population-reservation.test.mjs",
 "tests/population-tech.test.mjs",
 "tests/queued-population-strategy.test.mjs",
 "tests/farm-exclusivity.test.mjs",
 "tests/fishing-economy.test.mjs",
 "tests/villager-dropoff.test.mjs",
 "tests/simulation-combat-bonuses-ownership.test.mjs",
 "tests/aoe2-de-infantry-archer-parity.test.mjs",
 "tests/aoe2-de-melee-attack-tiers.test.mjs",
 "tests/aoe2-de-thumb-ring-accuracy.test.mjs",
 "tests/arson-combat.test.mjs",
 "tests/arson-research-integration.test.mjs",
 "tests/direct-damage-target-safety.test.mjs",
 "tests/projectile-target-safety.test.mjs",
 "tests/reference-age-projectiles.test.mjs",
 "tests/aoe2-de-archer-windup-projectile.test.mjs",
 "tests/technology-effects.test.mjs",
 "tests/score-time-limit.test.mjs",
 "tests/sudden-death.test.mjs",
 "tests/king-of-the-hill.test.mjs",
 "tests/diplomacy.test.mjs",
 "tests/browser-foundation.test.mjs",
 "tests/runtime-script-order.test.mjs",
 "tests/procedural-unit-art-module.test.mjs",
 "tests/technology-catalogue.test.mjs",
 "tests/local-check-runner.test.mjs",
 "tests/ci-free-runner-policy.test.mjs",
 "tests/repository-evidence-inventory.test.mjs",
 "tests/network-sync-protocol.test.mjs",
 "tests/network-frame-clock.test.mjs",
 "tests/network-frame-delivery.test.mjs",
 "tests/network-world-checkpoint.test.mjs",
 "tests/network-entity-identity.test.mjs",
 "tests/network-end-to-end-offline.test.mjs",
 "tests/save-validation.test.mjs",
 "tests/save-production-validation.test.mjs",
 "tests/save-path-validation.test.mjs",
 "tests/autosave-policy.test.mjs",
 "tests/control-group-save.test.mjs",
 "tests/gamepad-focus-edges.test.mjs",
 "tests/desktop-controls.test.mjs",
 "tests/xbox-controller-contract.test.mjs",
 "tests/radial-empty-menu-safety.test.mjs",
 "tests/xbox-flat-field-isolation.test.mjs",
 "tests/villager-auto-farm-construction.test.mjs",
 "tests/series-s-resource-sprite-cache.test.mjs",
 "tests/series-s-painted-troop-frame-cache.test.mjs",
 "tests/villager-priority-ratio.test.mjs",
 "tests/technology-tree-civilization-eligibility.test.mjs",
 "tests/network-frame-replay.test.mjs",
 "tests/seeded-world-continuation.test.mjs",
 "tests/economy-invariants.test.mjs",
 "tests/large-army-chokepoint.test.mjs",
 "tests/waypoint-collision-safety.test.mjs",
 "tests/patrol-order-validation.test.mjs",
 "tests/construction-unit-occupancy.test.mjs",
 "tests/palisade-construction.test.mjs",
 "tests/foe-grid-live-units.test.mjs",
 "tests/spatial-target-index.test.mjs",
 "tests/market-trade-validation.test.mjs",
 "tests/transport-landing.test.mjs",
 "tests/trade-routes.test.mjs",
 "tests/pathfinding-start-validation.test.mjs",
 "tests/pathfinding-heap-reuse.test.mjs",
 "tests/save-unit-orders-validation.test.mjs",
 "tests/squires-speed.test.mjs",
 "tests/monk-technologies.test.mjs",
 "tests/campaign-naval-connectivity.test.mjs",
 "tests/causeway-dock-reconnaissance.test.mjs",
 "tests/aoe2-de-spanish-blacksmith-costs.test.mjs",
 "tests/technology-research-integrity.test.mjs",
 "tests/network-production-commands.test.mjs",
 "tests/villager-movement-recovery.test.mjs",
 "tests/movement-terrain-bounds.test.mjs",
 "tests/economy-upgrade-effects.test.mjs",
 "tests/destroyed-building-work.test.mjs",
 "tests/economy-research-completion.test.mjs",
 "tests/population-completion.test.mjs",
 "tests/aoe2-de-reference-economy.test.mjs",
 "tests/handcart-economy.test.mjs",
 "tests/wheelbarrow-economy.test.mjs",
 "tests/network-command-uplink.test.mjs",
 "tests/network-sync-authority.test.mjs",
 "tests/tribute.test.mjs",
 "tests/map-layout-content.test.mjs",
 "tests/map-generation-static.test.mjs",
 "tests/ai-enemy-composition-guards.test.mjs",
 "tests/guard-follow.test.mjs",
 "tests/villager-priority.test.mjs",
 "tests/population-limits.test.mjs",
 "tests/no-attack-stance.test.mjs",
 "tests/town-bell.test.mjs",
 "tests/garrison-unload-validation.test.mjs",
 "tests/training-cap-drop.test.mjs",
 "tests/fish-traps.test.mjs",
 "tests/art-revisions.test.mjs",
 "tests/engine-graphics-benchmark-ownership.test.mjs",
 "tests/series-s-auto-pixel-benchmark.test.mjs",
 "tests/series-s-auto-layer-benchmark.test.mjs",
 "tests/series-s-benchmark-controller-isolation.test.mjs",
 "tests/series-s-sharp-hud-canvas.test.mjs",
 "tests/series-s-xbox-picture-presets.test.mjs",
 "tests/ai-policy-ownership.test.mjs",
 "tests/naval-access.test.mjs",
 "tests/naval-water-grid.test.mjs",
 "tests/ai-opening-wave.test.mjs",
 "tests/ai-age-food-rebalance.test.mjs",
 "tests/ai-module-ownership.test.mjs",
 "tests/ai-defence-priority.test.mjs",
 "tests/ai-georgian-ridge-defence.test.mjs",
 "tests/ai-save-for-age.test.mjs",
 "tests/aoe2-de-camel-line-civilizations.test.mjs",
 "tests/aoe-villager-resource-parity.test.mjs",
 "tests/villager-site-assignment.test.mjs",
 "tests/ai-siege-target-runtime.test.mjs",
 "tests/ai-queued-unit-limits.test.mjs",
 "tests/ai-relic-collection.test.mjs",
 "tests/ai-economy-difficulty.test.mjs",
 "tests/ai-rebuild-destroyed-buildings.test.mjs"
];
const SKIRMISHES=[
 {label:'Seeded AI skirmish',file:'scripts/run-skirmish.mjs',args:[]},
 {label:'Seeded hard-AI reload',file:'scripts/run-skirmish.mjs',args:[],
  env:{CK_DIFFICULTY:'3',CK_RELOAD_AT:'600'}},
 {label:'Active-player AI reload',file:'scripts/run-skirmish.mjs',args:[],
  env:{CK_PLAYER:'active',CK_DIFFICULTY:'3',CK_RELOAD_AT:'900',CK_MAX_SECONDS:'2700'}}
];
const CAMPAIGNS=Array.from({length:40},(_,i)=>({
 label:'Campaign '+i,file:i<28?'tests/simulation-smoke.test.mjs':'scripts/run-ancient-campaign.mjs',args:[],env:{CK_MISSION:String(i),CK_REQUIRE_CAMPAIGN_VICTORY:'1'}
}));
const BROWSER=[
 {label:'Battlefield artwork in Chromium',file:'tests/browser/battlefield-art.mjs',args:[]},
 {label:'Responsive multiplayer room in Chromium',file:'tests/browser/room-layout.mjs',args:[]},
 {label:'PC keyboard and mouse in Chromium',file:'tests/browser/desktop-controls.mjs',args:[]}
];
// Software/controller contracts, not measurements on physical Series S Edge.
const XBOX=[
 'tests/xbox-controller-contract.test.mjs',
 'tests/gamepad-focus-edges.test.mjs',
 'tests/xbox-flat-field-isolation.test.mjs',
 'tests/xbox-built-in-performance-save.test.mjs',
 'tests/series-s-benchmark-controller-isolation.test.mjs',
 'tests/series-s-xbox-picture-presets.test.mjs',
 'tests/series-s-resource-sprite-cache.test.mjs',
 'tests/series-s-painted-troop-frame-cache.test.mjs'
];
const STABILITY=[{label:'Thirty-minute destruction/cache soak (3 seeds/maps)',
 file:'tests/long-match-stability.mjs',args:[],timeoutMs:180000}];
const MODES=['quick','focused','regressions','regression-files','skirmishes','campaigns',
 'browser','browser-profile','xbox-contracts','stability','full'];

export function checkPlan(mode='quick',testFiles=[]){
 if(!MODES.includes(mode))throw Error('Unknown check mode: '+mode);
 const jobs=['quick','regressions','full'].includes(mode)
  ?QUICK.map(([label,file,args])=>({label,file,args})):[];
 if(['regressions','regression-files','full'].includes(mode)){
  if(!Array.isArray(testFiles)||!testFiles.length)
   throw Error('No standalone regression tests were found');
  for(const file of [...testFiles].sort()){
   if(!/^tests\/[A-Za-z0-9._-]+\.test\.mjs$/.test(file)||file.includes('..'))
    throw Error('Unsafe regression file: '+file);
   const runner=file==='tests/simulation-smoke.test.mjs'?'tests/helpers/simulation-groups.mjs':file;
   jobs.push({label:file,file:runner,args:[],env:{CK_SKIP_CAMPAIGN:'1'}});
  }
 }
 if(mode==='focused')jobs.push({label:'Focused game, controller and graphics contracts',
  file:'--test',args:[...FOCUSED],env:{CK_SKIP_CAMPAIGN:'1'}});
 if(mode==='skirmishes'||mode==='full')jobs.push(...SKIRMISHES);
 if(mode==='campaigns'||mode==='full')jobs.push(...CAMPAIGNS);
 if(mode==='stability'||mode==='full')jobs.push(...STABILITY);
 if(mode==='browser')jobs.push(...BROWSER);
 if(mode==='browser-profile')jobs.push({label:'Matched battlefield browser profile (manual)',file:'scripts/profile-battlefield.mjs',args:[],timeoutMs:600000});
 if(mode==='xbox-contracts')jobs.push(...XBOX.map(file=>({label:file,file,args:[],
  env:{CK_SKIP_CAMPAIGN:'1'}})));
 return jobs;
}

// Keep the established critical contracts on every narrow CI run. Unrecognised
// paths, deleted tests and incomplete Git history require the entire inventory.
const CORE=['tests/local-check-runner.test.mjs',
  'tests/ci-free-runner-policy.test.mjs','tests/runtime-script-order.test.mjs',
  'tests/ai-siege-target-runtime.test.mjs','tests/technology-catalogue.test.mjs',
  'tests/town-bell.test.mjs','tests/map-generation-static.test.mjs',
  'tests/ai-enemy-composition-guards.test.mjs',
  'tests/training-cap-drop.test.mjs','tests/ai-save-for-age.test.mjs',
  'tests/repository-evidence-inventory.test.mjs','tests/figma-ui-tokens.test.mjs',
  'tests/network-sync-protocol.test.mjs',
  'tests/network-frame-replay.test.mjs','tests/seeded-world-continuation.test.mjs',
  'tests/economy-invariants.test.mjs',
  'tests/simulation-production-queues-ownership.test.mjs','tests/simulation-research-ownership.test.mjs','tests/large-army-chokepoint.test.mjs',
  'tests/waypoint-collision-safety.test.mjs',
  'tests/network-command-uplink.test.mjs',
  'tests/network-sync-authority.test.mjs'];
const AREAS=[
 [/^js\/audio\.js$/, /audio|sound|music/],
 [/^js\/network-[\w-]+\.js$/, /network|multiplayer|room|webrtc|relay|replay|auth|transport/],
 [/^js\/input(?:-[\w-]+)?\.js$/, /input|controller|gamepad|desktop|xbox|menu|radial|shortcut|selection|waypoint|network|browser/],
 [/^styles\.css$/, /browser|ui-|layout|hud|menu|accessib|desktop|room/],
 [/^assets\/(?:painted-motion-[\w-]+\.webp|menu-portraits\.webp|(?:motion-manifest|atlas-manifest|art-revisions)\.json)$/, /painted|atlas|art-|graphics|motion|sprite|cache|render|browser/]
];
export function changedSelection(paths,files){
 const all=[...new Set(files)].sort();
 const selected=new Set([...CORE,...XBOX,'tests/browser-foundation.test.mjs']);
 if(!paths?.length||[...selected].some(f=>!all.includes(f)))return all;
 for(const path of paths){
  if(all.includes(path)){selected.add(path);continue}
  if(/^(?:README|ROADMAP|AGENTS|docs\/[\w./-]+)\.md$/.test(path))continue;
  const area=AREAS.find(([source])=>source.test(path));
  if(!area)return all;
  const matches=all.filter(f=>area[1].test(f));
  if(!matches.length)return all;
  for(const file of matches)selected.add(file);
 }
 return [...selected].sort();
}

export function changedPaths(root,base,git=spawnSync){
 if(!/^[0-9a-f]{40}$/.test(base)||/^0+$/.test(base))return [];
 const result=git('git',['diff','--no-renames','--name-only','-z',base,'HEAD','--'],{cwd:root,encoding:'utf8'});
 if(result.error||result.status!==0||!result.stdout?.endsWith('\0'))return [];
 return result.stdout.slice(0,-1).split('\0');
}

export function scopedJobs(paths,files){
 const selection=changedSelection(paths,files);
 // Validate names and keep the simulation smoke groups in their own processes.
 const isolated=checkPlan('regression-files',selection);
 const batch=isolated.filter(j=>j.label===j.file).map(j=>j.file);
 const core=new Set(changedSelection(['README.md'],files));
 const groups=[batch.filter(f=>core.has(f)),batch.filter(f=>!core.has(f))];
 return [...groups.filter(args=>args.length).map(args=>({
  label:'CI scope '+selection.length+'/'+files.length+' files, batch of '+args.length,file:'--test',
  args,env:{CK_SKIP_CAMPAIGN:'1'}})),...isolated.filter(j=>j.label!==j.file)];
}

export function checkSummary({mode,total,failed}){
 const rows=['## '+mode+' acceptance','Passed: '+(total-failed.length)+' / '+total,
  'Failed: '+failed.length];
 if(failed.length)rows.push('', '### Failed checks',...failed.map(name=>'- '+name));
 return rows.join('\n')+'\n';
}

export function runChecks({mode='quick',root=ROOT,log=console,spawn=spawnSync,
 summaryPath=process.env.GITHUB_STEP_SUMMARY,appendSummary=appendFileSync,
 grouped=Boolean(process.env.GITHUB_ACTIONS)}={}){
 const scoped=mode==='focused'&&process.env.CK_DIFF_BASE!==undefined;
 const scan=scoped||['regressions','regression-files','full'].includes(mode);
 const names=scan?readdirSync(resolve(root,'tests'))
  .filter(name=>name.endsWith('.test.mjs')).map(name=>'tests/'+name):[];
 const jobs=scoped?scopedJobs(changedPaths(root,process.env.CK_DIFF_BASE),names):checkPlan(mode,names),failures=[];
 for(let i=0;i<jobs.length;i++){
  const job=jobs[i];
  if(grouped)log.log('::group::'+job.label);
  log.log('['+(i+1)+'/'+jobs.length+'] '+job.label);
  const result=spawn(process.execPath,[job.file,...job.args],{
   cwd:root,env:{...process.env,...job.env},stdio:'inherit',
   ...(job.timeoutMs?{timeout:job.timeoutMs}:{})
  });
  if(result.error||result.status!==0){
   failures.push(job.label);
   log.error('FAIL: '+job.label+(result.error?' — '+result.error.message:''));
  }
  if(grouped)log.log('::endgroup::');
 }
 log.log('Completed '+(jobs.length-failures.length)+'/'+jobs.length+' checks.');
 if(failures.length)log.error('Failed: '+failures.join(', '));
 const summary={mode,total:jobs.length,failed:failures};
 if(summaryPath)appendSummary(summaryPath,checkSummary(summary),'utf8');
 return summary;
}


// Bound concurrency on the same hosted runner. Every file still gets a fresh
// Node process. The smoke helper already owns two workers, so run it alone.
function launchStandalone(job){
 return new Promise((resolveJob,reject)=>{
  const child=spawn(process.execPath,[job.file,...job.args],{
   cwd:ROOT,env:{...process.env,...job.env},stdio:'inherit'
  });
  child.once('error',reject);
  child.once('close',(code,signal)=>code===0?resolveJob():reject(Error(signal||'exit '+code)));
 });
}
export async function runIsolated(files,launch=launchStandalone,log=console){
 const jobs=checkPlan('regression-files',files);
 const slow=['network-battlefield-live','network-live-session','campaign-tidewatch-harbour','network-battlefield']
  .map(name=>'tests/'+name+'.test.mjs');
 const priority=j=>slow.includes(j.label)?slow.indexOf(j.label):slow.length;
 const queue=jobs.filter(j=>j.file===j.label).sort((a,b)=>priority(a)-priority(b));
 const failed=[];
 let cursor=0,started=0;
 async function run(job){
  const start=Date.now();
  log.log('['+(++started)+'/'+jobs.length+'] '+job.label);
  try{await launch(job)}
  catch(e){failed.push(job.label);log.error('FAIL: '+job.label+' '+e.message)}
  log.log('Finished '+job.label+' in '+(Date.now()-start)+' ms');
 }
 async function worker(){
  while(cursor<queue.length)await run(queue[cursor++]);
 }
 await Promise.all([worker(),worker()]);
 for(const job of jobs)if(job.file!==job.label)await run(job);
 log.log('Completed '+(jobs.length-failed.length)+'/'+jobs.length+' checks.');
 return {mode:'regression-files',total:jobs.length,failed};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 const requested=args.length===0?'quick':args.length===1&&args[0].startsWith('--')
  ?args[0].slice(2):null;
 const mode=MODES.includes(requested)?requested:null;
 if(!mode){
  console.error('Usage: node scripts/run-checks.mjs [--focused | --regressions | --regression-files | --skirmishes | --campaigns | --stability | --browser | --browser-profile | --xbox-contracts | --full]');
  process.exitCode=2;
 }else{
  try{
   const parallel=mode==='regression-files'&&process.env.CK_ISOLATED_WORKERS==='2';
   const result=parallel?await runIsolated(readdirSync(resolve(ROOT,'tests'))
    .filter(name=>name.endsWith('.test.mjs')).map(name=>'tests/'+name)):runChecks({mode});
   if(parallel&&process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,checkSummary(result),'utf8');
   if(result.failed.length)process.exitCode=1;
  }
  catch(error){console.error('Checks failed to start:',error.message);process.exitCode=1}
 }
}
