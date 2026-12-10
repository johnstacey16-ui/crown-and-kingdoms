import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reportRepositoryInventory} from '../scripts/report-repository-inventory.mjs';
import {checkPlan} from '../scripts/run-checks.mjs';

test('live repository counts come from files and the canonical browser script graph',()=>{
 const inventory=reportRepositoryInventory();
 assert.ok(inventory.standaloneRegressionFiles>200);
 assert.ok(inventory.productionScripts>30);
 assert.equal(inventory.headlessScripts,inventory.coreScripts-4,
  'headless source omits both browser UI owners and painted atlas loader');
 assert.equal(inventory.focusedFileCount,checkPlan('focused')[0].args.length);
 assert.ok(inventory.focusedFileCount<inventory.standaloneRegressionFiles,
  'focused checks cannot be mistaken for full standalone acceptance');
});

test('README current-tree inventory cannot drift from actual file counts',()=>{
 const inventory=reportRepositoryInventory();
 const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8');
 const expected='**Current tree inventory:** '+inventory.standaloneRegressionFiles+
  ' standalone regression files, '+inventory.productionScripts+
  ' production browser scripts, '+inventory.coreScripts+
  ' core scripts, '+inventory.headlessScripts+
  ' headless scripts and '+inventory.markdownFiles+' Markdown documents.';
 assert.ok(readme.includes(expected),'Update the README current-tree inventory after adding/removing files: '+expected);
});


test('public source counts and per-civilization checklist agree with the live catalogue',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const catalogue=JSON.parse(read('data/civilizations.json'));
 const graphics=JSON.parse(read('docs/graphics-inventory.json'));
 const readme=read('README.md'),checklist=read('docs/FULL_GAME_COMPLETION_CHECKLIST.md');
 const civs=catalogue.civilizations,units=graphics.units;
 assert.ok(readme.includes('**Civilizations:** '+civs.length+' playable factions with partial rules coverage and '+catalogue.regionalUnitAccess.entries.length+' regional-unit access entries.'),
  'Refresh README civilization count from the validated catalogue');
 const motion=units.filter(u=>u.walkFrames>1&&u.attackFrames>1).length;
 assert.ok(readme.includes('**'+motion+' of '+units.length+' playable unit kinds**'),
  'Refresh README painted movement/attack count from the graphics inventory');
 const paintedBuildings=graphics.buildings.filter(b=>b.paintedBase).length;
 assert.ok(readme.includes('**'+paintedBuildings+' of '+graphics.buildings.length+' painted building bases**'),
  'Refresh README painted building count from the graphics inventory');
 const rows=[...checklist.matchAll(/^\| (\d+) \| ([^|]+) \|/gm)];
 assert.equal(rows.length,civs.length,'The active checklist must include exactly one row per civilization');
 for(const [i,civ] of civs.entries()){
  assert.equal(Number(rows[i][1]),civ.id,'Checklist order must match stable civilization IDs');
  assert.ok(rows[i][2].trim()===civ.name||rows[i][2].trim().startsWith(civ.name+' ('),
   'Missing or mislabeled civilization checklist row: '+civ.name);
 }
 const missingSection=checklist.split('### Absent civilizations and separate rulesets')[1]?.split('### Units, buildings and shared systems')[0];
 assert.ok(missingSection,'Missing-roster section must remain discoverable');
 const missingNames=[...missingSection.matchAll(/^\| AUD-(?:022|036) \| ([^|]+) \|/gm)]
  .flatMap(row=>row[1].split(/[,;]/).map(name=>name.trim())).filter(Boolean);
 assert.ok(missingNames.length>0||missingSection.includes('No named medieval roster gaps remain.'),
  'List known missing names or explicitly record that the named roster gaps are closed');
 assert.equal(new Set(missingNames.map(name=>name.toLowerCase())).size,missingNames.length,
  'Missing-roster list must not contain duplicates');
 const playableNames=new Set(civs.map(civ=>civ.name.toLowerCase()));
 for(const name of missingNames)assert.ok(!playableNames.has(name.toLowerCase()),
  'Move implemented roster entry out of the missing list: '+name);
 const skill=read('.github/skills/browser-rts-game-dev/SKILL.md');
 assert.ok(skill.includes('Read current `development`'),'Development skill must not direct source work to main');
 assert.ok(skill.includes('Do not use this reusable skill as a status report.'),'Keep project status out of reusable skills');
 assert.ok(read('ROADMAP.md').includes('Scope and art | See the [validated public source summary]'),
  'Use the live source summary rather than duplicate current inventory counts');
});

test('focused hosted selection runs real network authenticity and replay fixtures',()=>{
 const focused=new Set(checkPlan('focused')[0].args);
 for(const path of ['tests/network-sync-protocol.test.mjs',
  'tests/network-frame-replay.test.mjs','tests/network-command-uplink.test.mjs',
  'tests/network-sync-authority.test.mjs']){
  assert.ok(focused.has(path),'missing authenticated network regression in fast CI: '+path);
 }
});

test('active working documents keep one compact status and preserve the 48-task roadmap',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const agents=read('AGENTS.md'),roadmap=read('ROADMAP.md');
 const inventory=read('docs/REFACTORING_INVENTORY.md');
 assert.ok(agents.length<16000,'AGENTS is operating instructions, not a duplicated release journal');
 assert.ok(roadmap.length<40000,'ROADMAP keeps the active task register, not repeated dated logs');
 assert.ok(inventory.length<20000,'Keep the current refactoring inventory concise; restore historical detail from Git history');
 const ids=[...roadmap.matchAll(/^\|\s*(AUD-\d{3})\s*\|/gm)].map(m=>m[1]);
 assert.deepEqual(ids,Array.from({length:48},(_,i)=>'AUD-'+String(i+1).padStart(3,'0')),
  'Historical prose may be consolidated, but none of the audited 48 tasks may disappear or change order');
 for(const text of [agents,roadmap,inventory])
  assert.match(text,/ef2a6356692626bd60900a60c9d3e42db94da694/,
   'Preserve a navigable revision containing the unabridged historical checkpoint log');
});

test('development branch runs GitHub validation without automatic Vercel previews',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const vercel=JSON.parse(read('vercel.json'));
 assert.equal(vercel.git?.deploymentEnabled?.['**'],false,
  'disable automatic Git-based previews for every non-production branch, not just development');
 assert.equal(vercel.git?.deploymentEnabled?.main,true,
  'keep main eligible for intentional production releases');
 assert.equal(vercel.ignoreCommand,'node scripts/vercel-deployment-gate.mjs',
  'retain the existing deliberate production [deploy] gate');
 const workflow=read('.github/workflows/game-validation.yml');
 assert.match(workflow,/push:\s*\n\s*branches: \[main, development\]/,
  'both development and main must keep quick/focused GitHub checks');
 assert.match(workflow,/pull_request:\s*\n\s*branches: \[main, development\]/);
 assert.match(read('AGENTS.md'),/Working branch:\*\* `development`/);
 const directReleaseGuard=workflow.includes("Reject permanent development branch as a production PR head") &&
  workflow.includes("github.base_ref == 'main'") &&
  workflow.includes('if [ "$SOURCE_BRANCH" = development ]; then');
 assert.ok(directReleaseGuard,'production PRs must reject development as their head');
 const hygiene=read('.github/workflows/branch-hygiene.yml');
 assert.match(hygiene,/const kept = \['main', 'development'\]/,
  'routine branch cleanup must never delete permanent integration history');
 assert.match(read('docs/VERCEL_RELEASES.md'),/release\/YYYY-MM-DD/,
  'release instructions must name the disposable branch used instead of development');
 assert.match(read('docs/VERCEL_RELEASES.md'),/merge.*development.*main/i);
});
