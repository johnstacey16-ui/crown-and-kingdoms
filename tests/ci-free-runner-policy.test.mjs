import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {MISSION_OPT_INS,missionOptInPlan,runCampaignOptIns} from '../scripts/verify-campaign-opt-ins.mjs';
const read=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
test('hosted expensive workflows remain manually dispatchable and weekly, not triggered by every commit',()=>{
 for(const name of ['game-regression','battlefield-browser']){
  const source=read(name);
  const triggers=source.slice(source.indexOf('\non:')+1,source.indexOf('\npermissions:'));
  assert.match(triggers,/workflow_dispatch:/);
  assert.match(triggers,/schedule:/);
  assert.match(triggers,/cron: '0 7 \* \* 0'/);
  assert.doesNotMatch(triggers,/\n  push:|\n  pull_request:/);
 }
 const regression=read('game-regression');
 assert.match(regression,/node scripts\/run-checks\.mjs --regression-files/);
 assert.match(regression,/node scripts\/run-checks\.mjs --skirmishes/);
 // The three AI simulations must execute even when any standalone regression fails.
 const regressionJob=regression.match(/\n  node-checks:\n([\s\S]*?)(?=\n  [a-z][a-z-]*:\n|$)/)?.[1];
 const aiJob=regression.match(/\n  seeded-skirmishes:\n([\s\S]*?)(?=\n  [a-z][a-z-]*:\n|$)/)?.[1];
 assert.ok(regressionJob&&aiJob,'standalone regressions and AI skirmishes require separate jobs');
 assert.match(regressionJob,/run: node scripts\/run-checks\.mjs --regression-files/);
 assert.doesNotMatch(regressionJob,/--skirmishes/);
 assert.match(aiJob,/run: node scripts\/run-checks\.mjs --skirmishes/);
 assert.doesNotMatch(aiJob,/--regression-files|\n    needs:/);
 assert.match(aiJob,/timeout-minutes: 45/);
 assert.match(regression,/node scripts\/run-checks\.mjs --campaigns/);
 assert.match(read('battlefield-browser'),/node scripts\/run-checks\.mjs --browser/);
 assert.doesNotMatch(regression,/for mission in|for test_file in|tests=\(/);
});
test('fast hosted validation uses one shared focused plan',()=>{
 const source=read('game-validation');
 assert.match(source,/node scripts\/run-checks\.mjs --focused/);
 assert.match(source,/node scripts\/run-checks\.mjs --quick/);
 assert.doesNotMatch(source,/run: node scripts\/check-game\.mjs/);
 assert.doesNotMatch(source,/node --test \\/);
});
test('trusted manual Windows self-hosted workflow offers full Node, AI and Chromium acceptance',()=>{
 const source=read('free-self-hosted-acceptance');
 assert.match(source,/workflow_dispatch:/);
 assert.match(source,/runs-on: \[self-hosted, Windows, X64\]/);
 assert.match(source,/github\.ref == 'refs\/heads\/main'/);
 assert.match(source,/node scripts\/run-checks\.mjs --full/);
 assert.match(source,/node scripts\/run-checks\.mjs --browser/);
 assert.doesNotMatch(source,/\n  push:|\n  pull_request:/);
});

test('unsupported Docker and Railway deployments stay retired without losing local HTTP tests',()=>{
 assert.equal(existsSync(new URL('../Dockerfile',import.meta.url)),false,
  'Dockerfile is not needed by the Vercel site or the local Node tests');
 assert.equal(existsSync(new URL('../.dockerignore',import.meta.url)),false,
  'the retired container build context should not be recreated');
 const workflows=new URL('../.github/workflows/',import.meta.url);
 for(const name of readdirSync(workflows).filter(name=>/\.ya?ml$/.test(name))){
  const source=readFileSync(new URL(name,workflows),'utf8');
  assert.doesNotMatch(source,/\bDockerfile\b|docker\s+(?:build|push)|railway\.app|railway\s+(?:up|deploy|run)/i,
   name+' must not reactivate an unsupported container or Railway deployment');
 }
 const localServer=readFileSync(new URL('../server/README.md',import.meta.url),'utf8');
 assert.match(localServer,/node server\/app\.mjs/,'local HTTP test harness remains available');
 assert.doesNotMatch(localServer,/up\.railway\.app/i,
  'local test documentation must not direct users to the retired external host');
});

test('new game HUD screenshots run in Chromium only weekly, manually, or on explicit commit opt-in',()=>{
 const full=read('battlefield-browser'),fast=read('game-validation');
 const script=readFileSync(new URL('../tests/browser/hud-layout.mjs',import.meta.url),'utf8');
 assert.match(full,/node scripts\/run-checks\.mjs --browser/);
 assert.match(full,/run: node tests\/browser\/hud-layout\.mjs/);
 const job=fast.slice(fast.indexOf('\n  hud-browser:'));
 assert.ok(job,'expected dedicated opt-in browser job');
 assert.match(job,/if: github\.event_name == 'push' && contains\(github\.event\.head_commit\.message, '\[verify-hud-browser\]'\)/);
 assert.match(job,/timeout-minutes: 10/);
 assert.match(job,/node tests\/browser\/hud-layout\.mjs/);
 assert.match(job,/if: always\(\)/);
 assert.doesNotMatch(fast.slice(0,fast.indexOf('\n  hud-browser:')),/playwright install|--browser/);
 for(const size of ['1920,height:1080','1280,height:720','480,height:720','390,height:844']){
  assert.ok(script.includes(size),'missing visual evidence viewport '+size);
 }
 assert.match(script,/hud\(\)/);
 assert.match(script,/drawRadial\(\)/);
 assert.match(script,/before,hud/);
 assert.match(script,/simulation-read-only/);
 assert.match(script,/\.screenshot\(/);
});

test('real battlefield + HUD screenshots remain opt-in and use the true large-army game fixture',()=>{
 const fast=read('game-validation'),weekly=read('battlefield-browser');
 const script=readFileSync(new URL('../tests/browser/hud-battlefield.mjs',import.meta.url),'utf8');
 assert.match(fast,/run: node tests\/browser\/hud-battlefield\.mjs/);
 assert.match(fast,/if: github\.event_name == 'push' && contains\(github\.event\.head_commit\.message, '\[verify-hud-browser\]'\)/);
 assert.match(weekly,/workflow_dispatch:/);
 assert.match(weekly,/run: node tests\/browser\/hud-battlefield\.mjs/);
 assert.doesNotMatch(weekly,/\n  push:|\n  pull_request:/);
 for(const requirement of ['draw(0)','loadSeriesSLargeBattleSave()',
  'S.us.length!==372||S.bs.length!==238','CK_SIM_SYNC.worldCheckpoint(S,1)',
  "page.locator('#ck-world-evidence').screenshot",'figma-world-ui-evidence.json']){
  assert.ok(script.includes(requirement),'world UI evidence contract absent: '+requirement);
 }
 assert.ok(script.includes('perfFlatField=0'),
  'world acceptance cannot quietly substitute flat-field visual isolation');
 assert.ok(script.includes('.drawImage(cv,0,0,CW,CH)'),
  'Chromium world evidence must be copied before the paused-menu RAF can replace it');
});

test('all original individual mission opt-ins retain their exact indices and victory gates',()=>{
 assert.deepEqual(MISSION_OPT_INS,[["verify-causeway",16,false],["verify-crossing",17,false],["verify-golden-coast",12,false],["verify-redwater",7,true],["verify-kings-road",10,true],["verify-relic-road",3,true],["verify-reliquary",11,true],["verify-ashford",8,true],["verify-northern",6,true],["verify-raiders-ford",1,true],["verify-kronburg",4,true],["verify-greywatch",9,true],["verify-iron-pass",18,true],["verify-blackwood",15,true],["verify-frontier",2,true]]);
 assert.deepEqual(missionOptInPlan('ordinary commit'),[]);
 assert.deepEqual(missionOptInPlan('[verify-campaign-matrix] [verify-hud-browser]'),[]);
 assert.deepEqual(missionOptInPlan('[verify-frontier] [verify-causeway] [verify-greywatch]')
  .map(x=>x.mission),[16,9,2]);
});
test('one runner isolates selected mission environment, passes failures through, and avoids shell input',()=>{
 const calls=[],errors=[];
 const result=runCampaignOptIns({
  message:'[verify-redwater] [verify-causeway] [verify-frontier]',
  root:'/fixture',env:{TEST_FLAG:'yes',CK_REQUIRE_CAMPAIGN_VICTORY:'inherited'},
  spawn:(exe,args,options)=>{calls.push({exe,args,options});return{status:calls.length===2?1:0};},
  log:{log(){},error:s=>errors.push(s)}
 });
 assert.equal(result.selected.length,3);
 assert.deepEqual(result.failed,['verify-redwater']);
 assert.deepEqual(calls.map(x=>x.options.env.CK_MISSION),['16','7','2']);
 assert.equal(calls[0].options.env.CK_REQUIRE_CAMPAIGN_VICTORY,undefined);
 assert.equal(calls[1].options.env.CK_REQUIRE_CAMPAIGN_VICTORY,'1');
 assert.equal(calls[2].options.env.CK_REQUIRE_CAMPAIGN_VICTORY,'1');
 assert.ok(calls.every(x=>x.options.cwd==='/fixture'&&x.options.stdio==='inherit'&&
  x.options.env.TEST_FLAG==='yes'&&
  x.args.length===1&&x.args[0]==='tests/simulation-smoke.test.mjs'));
 assert.equal(errors.length,1);
});
test('GitHub keeps opt-in campaign diagnostics separate from fast and full gates',()=>{
 const workflow=read('game-validation');
 assert.ok(workflow.includes('run: node scripts/verify-campaign-opt-ins.mjs'));
 assert.ok(workflow.includes('run: node scripts/run-checks.mjs --campaigns'));
 assert.ok(workflow.includes('CK_COMMIT_MESSAGE:'));
 assert.ok(workflow.includes("contains(github.event.head_commit.message, '[verify-')"));
 assert.ok(workflow.includes("contains(github.event.head_commit.message, '[verify-campaign-matrix]')"));
 assert.doesNotMatch(workflow,/CK_MISSION: '[0-9]+'/);
});

import {runIsolated,changedSelection,changedPaths,scopedJobs,checkPlan} from '../scripts/run-checks.mjs';
test('CI scope keeps core, unions areas, includes new tests and fails closed on uncertainty',()=>{
 const files=readdirSync(new URL('../tests/',import.meta.url)).filter(f=>f.endsWith('.test.mjs')).map(f=>'tests/'+f).sort();
 const core=changedSelection(['README.md'],files);
 assert.ok(core.length>=30&&core.length<files.length/2);
 for(const {file} of checkPlan('xbox-contracts'))assert.ok(core.includes(file));
 for(const file of checkPlan('focused')[0].args)assert.ok(files.includes(file));
 const added='tests/new-feature.test.mjs';
 const subset=changedSelection(['js/audio.js','js/network-sync.js',added],[...files,added]);
 for(const f of [...core,added,'tests/audio-suspension.test.mjs','tests/network-frame-replay.test.mjs'])
  assert.ok(subset.includes(f),f);
 assert.ok(subset.length<files.length);
 for(const paths of [[],['engine.js'],['tests/deleted.test.mjs'],['js/input.js','unknown'],['tests/helpers/shared.mjs'],['sw.js'],['scripts/run-checks.mjs']])
  assert.deepEqual(changedSelection(paths,files),files);
 const jobs=scopedJobs([],files);
 assert.deepEqual(jobs.flatMap(j=>j.file==='--test'?j.args:[j.label]).sort(),files);
 assert.equal(jobs.filter(j=>j.file==='tests/helpers/simulation-groups.mjs').length,1);
 assert.ok(jobs.every(j=>j.env.CK_SKIP_CAMPAIGN==='1'));
 const base='a'.repeat(40);
 assert.deepEqual(changedPaths('.',base,()=>({status:1,stdout:'partial'})),[]);
 assert.deepEqual(changedPaths('.',base,()=>({status:0,stdout:'truncated'})),[]);
 assert.deepEqual(changedPaths('.','unknown'),[]);
 assert.deepEqual(changedPaths('.',base,(_,args)=>{
  assert.ok(args.includes('--no-renames'));
  return {status:0,stdout:'old.js\0new.js\0'};
 }),['old.js','new.js']);
});
test('release gates are independent and standalone coverage replaces duplicate Node batches',()=>{
 const source=read('game-validation');
 const gate=source.match(/  full-standalone-regressions:\n    if: ([^\n]+)/)[1];
 assert.equal(source.split('if: ${{ !('+gate+') }}').length-1,2);
 assert.equal(source.match(/run: node scripts\/run-checks.mjs --regression-files/g).length,1);
 for(const name of ['campaign-acceptance','full-standalone-regressions','seeded-ai-acceptance','release-browser-xbox']){
  const job=source.split('\n  '+name+':\n')[1]?.split(/\n  [a-z-]+:\n/)[0];
  assert.ok(job&&!job.includes('needs:'),name);
 }
 assert.ok(source.includes('github.event.pull_request.base.sha || github.event.before'));
});

test('isolated queue caps concurrency, drains failures and reserves smoke workers',async()=>{
 const files=['a','b','c','d','simulation-smoke'].map(n=>'tests/'+n+'.test.mjs');
 let active=0,peak=0;
 const started=[];
 const result=await runIsolated(files,async job=>{
  if(job.file!==job.label){
   assert.equal(active,0);
   assert.equal(job.file,'tests/helpers/simulation-groups.mjs');
  }
  started.push(job.label);
  peak=Math.max(peak,++active);
  await new Promise(resolve=>setImmediate(resolve));
  active--;
  if(job.label===files[1])throw Error('fixture failure');
 },{log(){},error(){}});
 assert.equal(peak,2);
 assert.deepEqual(started.sort(),files);
 assert.equal(result.total,files.length);
 assert.deepEqual(result.failed,[files[1]]);
 await assert.rejects(runIsolated([]),/No standalone/);
});
