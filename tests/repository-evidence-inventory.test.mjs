import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reportRepositoryInventory,readPublicInventory,refreshReadmeInventory} from '../scripts/report-repository-inventory.mjs';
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

test('README source inventory is current and can be regenerated without changing prose',()=>{
 const inventory=readPublicInventory();
 const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8');
 assert.equal(refreshReadmeInventory(readme,inventory),readme,
  'Run node scripts/report-repository-inventory.mjs --write-readme');
 const stale=readme.replace(/(\*\*Current tree inventory:\*\* )\d+/,(_,prefix)=>prefix+'999')
  .replace(/(\*\*Civilizations:\*\* )\d+/,(_,prefix)=>prefix+'999')
  .replace(/(\*\*Campaigns:\*\* )\d+/,(_,prefix)=>prefix+'999')
  .replace(/\*\*\d+ of \d+ playable unit kinds\*\*/,'**1 of 2 playable unit kinds**')
  .replace(/\*\*\d+ of \d+ painted building bases\*\*/,'**1 of 2 painted building bases**');
 assert.notEqual(stale,readme);
 const changed=refreshReadmeInventory(readme,{...inventory,partial:2,pairedTechnologies:3,eliteEntries:4});
 assert.ok(changed.includes('2 of '+inventory.civilizations+' factions are marked partial. 3 register two distinct unique technology IDs and 4 register an Elite upgrade.'));
 assert.equal(refreshReadmeInventory(changed,inventory),readme);
 assert.equal(refreshReadmeInventory(stale,inventory),readme);
 assert.throws(()=>refreshReadmeInventory(readme.replace('**Campaigns:**','**Missions:**'),inventory),/exactly one README campaigns field/);
 assert.throws(()=>refreshReadmeInventory(readme+'\n'+readme,inventory),/exactly one README tree inventory field/);
});


test('public source counts and per-civilization checklist agree with the live catalogue',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const catalogue=JSON.parse(read('data/civilizations.json'));
 const checklist=read('docs/FULL_GAME_COMPLETION_CHECKLIST.md');
 const civs=catalogue.civilizations;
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
 const journal=read('.github/skills/browser-rts-game-dev/references/journal.md');
 assert.ok(journal.length<=12000,'Archive dated journal entries to a pinned commit and retain transferable lessons before the journal grows beyond 12,000 characters');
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

test('audit entry points distinguish archived findings, current work and sampled production',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const roadmap=read('ROADMAP.md');
 assert.match(roadmap,/^## Current audit$/m);
 for(const path of ['README.md','AGENTS.md'])
  assert.ok(read(path).includes('ROADMAP.md#current-audit'),path+' must point to the current audit');
 const archive=read('docs/audits/2026-10-31-consolidated-audit.md').split('## 1.')[0];
 assert.match(archive,/superseded for current status/i);
 assert.ok(archive.includes('/development/ROADMAP.md#current-audit'));
 for(const label of ['Production','Development']){
  const row=roadmap.split('\n').find(line=>line.startsWith('| '+label+' |'));
  assert.match(row||'',/\/commit\/[0-9a-f]{40}\)/,label+' evidence needs a pinned revision');
 }
 assert.equal(roadmap.split('**Next content batch:**').length,2);
 assert.doesNotMatch(roadmap,/Immediate engineering order|26 playable entries|existing 26 partial civilizations/i);
 for(const [,path] of roadmap.matchAll(/\]\((tests\/[^)]+\.mjs)\)/g))
  assert.ok(read(path).length,'Missing regression evidence '+path);
});
