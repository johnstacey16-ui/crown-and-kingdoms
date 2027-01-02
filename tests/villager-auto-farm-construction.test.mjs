import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(wood=120,networked=false){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 const setup=[
  'seedOv=123456;msz=0;kingdoms=2;cmp=null;start();snd=0;mode="play";',
  'S.bs=[];S.us=[];S.nodes=[];S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.ex.fill(1);',
  'S.vp=createVillagerPriority({enabled:false,autoFarms:true,f:1,w:0,g:0,s:0});',
  'globalThis.tc=addB(0,"tc",15,15,true);',
  'globalThis.worker=addU(0,"vil",20,17);',
  'S.vp.enabled=true;',
  'S.res[0].w='+wood+';',
  'globalThis.readFarm=()=>({count:S.nodes.filter(n=>n.fm&&n.t===0).length,wood:S.res[0].w,',
  'workerTarget:worker.tg?.fm?1:0,workerOrder:worker.o,waiting:!!worker.autoFarmWaiting});',
  'globalThis.work=()=>assignAutoVillager(worker,true);',
  'globalThis.retry=()=>retryAutomaticFarmWorkers();',
  'globalThis.getState=()=>JSON.stringify([S.nodes.map(n=>[n.k,n.x,n.y,n.amt,n.t]),S.res[0]]);'
 ].join('\n');
 vm.runInContext(source+'\n'+setup,sandbox,{timeout:15000});
 if(networked)sandbox.CK_NET={isRunning:()=>true};
 return sandbox;
}
test('opted-in food worker creates one nearby farm and pays exactly 60 wood',()=>{
 const g=fixture();assert.equal(g.work(),true);
 const x=g.readFarm();assert.equal(x.count,1);assert.equal(x.wood,60);
 assert.equal(x.workerOrder,'g');assert.equal(x.workerTarget,1);
 assert.equal(g.work(),true);assert.equal(g.readFarm().count,1,'existing farm reused');
});
test('disabled farm toggle cannot create food nodes or spend wood',()=>{
 const g=fixture();
 vm.runInContext('S.vp.autoFarms=false',g);
 assert.equal(g.work(),false);assert.equal(g.readFarm().count,0);
 assert.equal(g.readFarm().wood,120);
});
test('missing completed TC/Mill prevents farm construction and expenditure',()=>{
 const g=fixture();vm.runInContext('tc.done=false',g);
 assert.equal(g.work(),false);assert.equal(g.readFarm().count,0);
 assert.equal(g.readFarm().wood,120);
});
test('insufficient wood causes auto-worker to collect nearby wood, then retry safely',()=>{
 const g=fixture(30);
 vm.runInContext("globalThis.timber=addN('w',22,17,300)",g);
 assert.equal(g.work(),true);
 let state=g.readFarm();
 assert.equal(state.count,0);assert.equal(state.wood,30);
 assert.equal(state.workerOrder,'g');assert.equal(state.waiting,true);
 vm.runInContext('S.res[0].w=90;worker.car=0',g);
 assert.equal(g.retry(),true);
 state=g.readFarm();assert.equal(state.count,1);assert.equal(state.wood,30);
 assert.equal(state.waiting,false);assert.equal(state.workerTarget,1);
});
test('failed placement and active authenticated matches cannot spend wood',()=>{
 const g=fixture(),before=g.getState();
 vm.runInContext('S.ex.fill(0)',g);
 assert.equal(g.work(),false);
 assert.equal(g.getState(),before,'failed visible-space search must not mutate world');
 const h=fixture(120,true);
 assert.equal(h.work(),false);assert.equal(h.readFarm().wood,120);
});

test('new solo economy finishes nearby food before buying plots, then deposits farm food',()=>{
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n globalThis.run=code=>eval(code)',sandbox);
 const run=sandbox.run;
 run('seedOv=123456;msz=0;kingdoms=2;cmp=null;startVillagers=1;start();snd=0;mode="play"');
 run('globalThis.plots=()=>S.nodes.filter(n=>n.fm&&n.t===0)');
 assert.equal(run('plots().length'),0);
 assert.equal(run("villagerAssignedCount(0,'f')"),2);
 // Accelerate depletion without removing nodes, changing orders or forcing a retry.
 run("for(const n of S.nodes)if(n.k==='f'&&(!n.an||n.herdable===1&&n.herdTeam===0))n.amt=.1");
 run('for(let i=0;i<1800;i++)step(1/30)');
 assert.equal(run('plots().length'),2);
 assert.ok(run('plots().every(n=>n.amt<farmFood(0))'));
 assert.ok(run('S.res[0].f>215'),'both farm workers delivered food to storage');
 run('toggleAutomaticFarms()');
 assert.ok(run('saveG()&&loadG()'));
 assert.equal(run('S.vp.autoFarms'),false);
});

test('an automatic woodcutter checks for fresh food and changed orders before buying a plot',()=>{
 for(const change of ['new berries','zero food weight','stop']){
  const g=fixture(30);
  vm.runInContext("addN('w',22,17,300)",g);
  assert.equal(g.work(),true);
  assert.ok(g.readFarm().waiting);
  vm.runInContext("S.res[0].w=90;worker.car=0",g);
  if(change==='new berries')vm.runInContext("globalThis.berry=addN('f',21,18,100)",g);
  if(change==='zero food weight')vm.runInContext('S.vp.f=0;S.vp.w=1',g);
  if(change==='stop')vm.runInContext('S.sel=[worker];stopSel()',g);
  assert.equal(g.retry(),change==='new berries');
  assert.equal(g.readFarm().wood,90);
  assert.equal(g.readFarm().count,0);
  if(change==='new berries')assert.equal(g.worker.tg,g.berry);
  if(change==='zero food weight')assert.equal(g.worker.ct,'w');
  if(change==='stop')assert.equal(g.worker.o,'i');
 }
});

test('an older automatic villager leaves a younger manual farmer on their own plot',()=>{
 const g=fixture();
 vm.runInContext(`
  S.vp.enabled=false;
  globalThis.manual=addU(0,'vil',22,17);
  globalThis.plot=addN('f',22,18,175,1);plot.t=0;
  manual.o='g';manual.ct='f';manual.tg=plot;manual.ret=1;
  S.vp.enabled=true;
 `,g);
 assert.equal(g.work(),true);
 assert.equal(g.manual.tg,g.plot);
 assert.notEqual(g.worker.tg,g.plot);
 assert.equal(g.readFarm().count,2);
});

test('Teuton farm discount applies to planting and every reseed for the owner alone',()=>{
 const g=fixture(36);
 const run=code=>vm.runInContext(code,g);
 run('S.civ=[5,0];S.humanTeams=[0,1]');
 assert.ok(g.work());
 assert.equal(g.readFarm().wood,0);
 run(`
  S.sel=[worker];stopSel();
  globalThis.plot=S.nodes.find(n=>n.fm);plot.amt=0;
  globalThis.other=addN('f',24,17,0,1);other.t=1;
  S.res[0].w=35;S.res[1].w=59;step(1/30)
 `);
 assert.deepEqual([g.plot.amt,g.other.amt],[0,0]);
 run('S.res[0].w++;S.tech[0].coll=1;step(1/30)');
 assert.equal(g.plot.amt,250);
 assert.equal(g.readFarm().wood,0);
 assert.equal(g.other.amt,0);
 assert.equal(run('S.res[1].w'),59);
 run('plot.amt=0;S.res[0].w=40;S.res[1].w++;step(1/30);step(1/30)');
 assert.deepEqual([g.plot.amt,g.other.amt],[250,175]);
 assert.equal(g.readFarm().wood,4);
 assert.equal(run('S.res[1].w'),0);
});

test('a stranded farm worker cannot starve a second worker or spend twice',()=>{
 const g=fixture(120);
 vm.runInContext(`
  S.vp.enabled=false;
  globalThis.nearby=addU(0,'vil',21,17);
  worker.x=60;worker.y=60;
  globalThis.tree=addN('w',61,60,300);
  const localTree=addN('w',22,17,300);
  for(const u of [worker,nearby]){
   u.autoWorker=1;u.autoFarmWaiting=1;u.o='g';u.ct='w';
   u.tg=u===worker?tree:localTree;
  }
  S.vp.enabled=true;S.vt=0;
 `,g);
 assert.equal(g.retry(),false,'first retry respects the placement budget');
 assert.equal(g.readFarm().wood,120);
 vm.runInContext('S.vt=30',g);
 assert.equal(g.retry(),true);
 assert.equal(g.readFarm().count,1);
 assert.ok(g.nearby.tg.fm);
 assert.equal(g.worker.tg,g.tree);
 assert.equal(g.readFarm().waiting,true);
 assert.equal(g.readFarm().wood,60);
 vm.runInContext('S.vt=60',g);
 assert.equal(g.retry(),false);
 assert.equal(g.readFarm().wood,60);
 assert.equal(g.readFarm().count,1);
});
