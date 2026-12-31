import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n;globalThis.evaluate=code=>eval(code)',sandbox);
 return sandbox.evaluate;
}
test('AoE II base movement, upgrade bonuses and real per-resource continuous gather rates',()=>{
 const run=fixture();run("seedOv=123456;start();mode='title';globalThis.v=addU(0,'vil',20,20)");
 assert.equal(run("U.vil.sp"),.8);
 assert.equal(run("unitSight(v)"),4);
 assert.equal(run("FOG_OFFSETS[4].some(([x,y])=>x===4&&y===0)"),true);
 assert.equal(run("FOG_OFFSETS[4].some(([x,y])=>x===5&&y===0)"),false);
 assert.equal(run("unitSpeed(v)"),.8);
 assert.equal(run("gatherCapacity(v)"),10);
 run("v.tg={k:'f',an:1}");
 assert.equal(run("gatherCapacity(v)"),35);
 run("v.tg=null");
 const rates={w:.39,g:.38,s:.36,berry:.31,farm:.32,hunt:.41,fish:.43};
 for(const [kind,rate] of Object.entries(rates)){
  const n=kind==='berry'?{k:'f'}:kind==='farm'?{k:'f',fm:1}:kind==='hunt'?{k:'f',an:1}:kind==='fish'?{k:'f',fi:1}:{k:kind};
  assert.equal(run('resourceGatherRate('+JSON.stringify(n)+')'),rate,kind);
 }
 run("S.tech[0].wheel=1");
 assert.ok(Math.abs(run("unitSpeed(v)")-.88)<1e-9);
 assert.equal(run("gatherCapacity(v)"),13);
 run("v.tg={k:'f',an:1}");
 assert.equal(run("gatherCapacity(v)"),44);
 run("v.tg=null");
 run("S.tech[0].handcart=1");
 assert.ok(Math.abs(run("unitSpeed(v)")-.96)<1e-9);
 assert.equal(run("gatherCapacity(v)"),20);
 run("v.tg={k:'f',an:1}");
 assert.equal(run("gatherCapacity(v)"),66);
 run("v.tg=null");
});
test('a farm admits one working villager including claimed return trips',()=>{
 const run=fixture();run("seedOv=123456;start();mode='title';globalThis.a=addU(0,'vil',20,20);globalThis.b=addU(0,'vil',20,21);globalThis.f=addN('f',23,20,175,1);f.t=0");
 assert.equal(run("resourceHasWorksite(a,f)"),true);
 run("a.o='g';a.tg=f;a.ct='f'");
 assert.equal(run("resourceHasWorksite(b,f)"),false);
 run("a.ret=1");
 assert.equal(run("resourceHasWorksite(b,f)"),false);
 run("a.o='i';a.tg=null");
 assert.equal(run("resourceHasWorksite(b,f)"),true);
});
test('known resources follow shared explored player tiles, never per-villager private memory',()=>{
 const run=fixture();run("seedOv=123456;start();mode='title';globalThis.a=addU(0,'vil',20,20);globalThis.n={k:'g',x:22,y:20,amt:300}");
 assert.equal(run("knownResource(a,n)"),run("!!S.ex[n.y*W+n.x]"));
 run("S.ex[n.y*W+n.x]=1");
 assert.equal(run("knownResource(a,n)"),true);
 run("globalThis.b=addU(0,'vil',20,21)");
 assert.equal(run("knownResource(b,n)"),true);
});
test('full farm retargeting prefers next known free farm rather than waiting',()=>{
 const run=fixture();run("seedOv=123456;start();mode='title';globalThis.a=addU(0,'vil',20,20);globalThis.b=addU(0,'vil',20,21);for(const [x,y] of [[22,20],[23,20]]){const i=y*W+x;S.nodes=S.nodes.filter(n=>n.x!==x||n.y!==y);S.g[i]=0;S.nd[i]=null;S.wt[i]=0;}globalThis.one=addN('f',22,20,175,1);globalThis.two=addN('f',23,20,175,1);one.t=two.t=0;S.ex[one.y*W+one.x]=S.ex[two.y*W+two.x]=1");
 run("a.o='g';a.tg=one;a.ct='f';b.o='g';b.tg=one;b.ct='f';b.p=[]");
 run("upU(b,1/30)");
 assert.equal(run("b.tg===two"),true);
});

test('gold deposits reserve only actual open approach spaces, never arbitrary per-resource caps',()=>{
 const run=fixture();
 run("seedOv=123456;start();mode='title';globalThis.a=addU(0,'vil',30,30);globalThis.b=addU(0,'vil',29,30);globalThis.gold={k:'g',x:30,y:30,amt:200};S.g.fill(1);S.wt.fill(0);S.g[30*W+31]=0;S.ex[30*W+30]=1");
 assert.equal(run('resourceApproachCapacity(gold,a)'),1,'one free adjacent tile creates one work slot');
 assert.equal(run('resourceHasWorksite(a,gold)'),true);
 run("a.o='g';a.tg=gold;a.ct='g'");
 assert.equal(run('resourceHasWorksite(b,gold)'),false,'the one approach is reserved by its current worker');
 run("a.o='i';a.tg=null");
 assert.equal(run('resourceHasWorksite(b,gold)'),true,'worker leaving frees the deposit approach');
});

test('Mongol hunting multiplies actual wild game harvest once and excludes sheep',()=>{
 const run=fixture();
 run(`seedOv=546;kingdoms=2;civ=2;aiCiv=0;start();S.us=[];S.bs=[];S.nodes=[];
  S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.tech=[{},{}];
  globalThis.deer=addN('f',24,24,100);deer.an=1;
  globalThis.hunter=addU(0,'vil',23.5,24.5);
  Object.assign(hunter,{o:'g',tg:deer,ct:'f',ret:0,car:0,autoWorker:0});
  upU(hunter,1)`);
 assert.ok(Math.abs(run('hunter.car')-.41*1.4)<1e-8);
 assert.ok(Math.abs(run('deer.amt+hunter.car')-100)<1e-8);
 assert.equal(run('gm({...hunter,t:1},deer)'),1);
 run('S.tech[0].hunt=1;S.tech[0].gath=1');
 assert.equal(run('gm(hunter,deer)'),1.4*1.25);
 run('deer.herdable=1;hunter.car=0;upU(hunter,1)');
 assert.ok(Math.abs(run('hunter.car')-.33*1.25)<1e-8);
 assert.equal(run("gm(hunter,{k:'f',fm:1})"),1.25);
});

test('Goth hunters carry 15 extra food and stretch only their share of wild game by 20%',()=>{
 const run=fixture();
 run(`seedOv=546;kingdoms=2;civ=18;aiCiv=0;start();S.us=[];S.bs=[];S.nodes=[];
  S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.tech=[{},{}];
  globalThis.deer=addN('f',24,24,100);deer.an=1;
  globalThis.hunters=[0,1].map(t=>Object.assign(addU(t,'vil',23.5,24.5),
   {o:'g',tg:deer,ct:'f',ret:0,car:0,autoWorker:0}));`);
 assert.equal(run('hunters.map(gatherCapacity).join()'),'50,35');
 run('upU(hunters[0],1);upU(hunters[1],1)');
 assert.ok(Math.abs(run('deer.amt')-(100-.41/1.2-.41))<1e-8);
 for(const t of [0,1])assert.ok(Math.abs(run('hunters['+t+'].car')-.41)<1e-8);
 run('deer.herdable=1;deer.amt=100;upU(hunters[0],1)');
 assert.equal(run('gatherCapacity(hunters[0])'),10);
 assert.ok(Math.abs(run('deer.amt')-99.67)<1e-8);
 run('deer.herdable=0;S.tech[0].wheel=S.tech[0].handcart=1');
 assert.equal(run('gatherCapacity(hunters[0])'),81);
 run('deer.amt=.1;hunters[0].car=0;upU(hunters[0],1)');
 assert.ok(Math.abs(run('hunters[0].car')-.12)<1e-8);
 assert.equal(run('S.nodes.includes(deer)'),false);
});

test('Mayan longevity stretches only the owner’s share and caps the last harvest at remaining stock',()=>{
 const run=fixture();
 run(`seedOv=546;kingdoms=2;civ=20;aiCiv=0;start();S.us=[];S.bs=[];S.nodes=[];
  S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.tech=[{},{}];
  globalThis.ore=addN('g',24,24,100);
  globalThis.miners=[0,1].map(t=>Object.assign(addU(t,'vil',23.5,24.5),
   {o:'g',tg:ore,ct:'g',ret:0,car:0,autoWorker:0}));
  upU(miners[0],1);upU(miners[1],1)`);
 const rate=run('baseGatherRate(miners[0],ore)');
 assert.ok(Math.abs(run('ore.amt')-(100-rate/1.15-rate))<1e-8);
 for(const t of [0,1])assert.ok(Math.abs(run('miners['+t+'].car')-rate)<1e-8);
 run('ore.amt=.1;miners[0].car=0;upU(miners[0],1)');
 assert.ok(Math.abs(run('miners[0].car')-.115)<1e-8);
 assert.equal(run('S.nodes.includes(ore)'),false);
});

test('Actual meat gathering freezes wildlife, loses 0.25 food/sec and releases expired tiles',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=51;kingdoms=2;start();S.us=[];S.bs=[];S.nodes=[];S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.tech=[{},{}];globalThis.deer=addN('f',24,24,100);deer.an=1;deer.w=100;globalThis.sheep=addN('f',26,24,100);sheep.an=1;sheep.herdable=1;sheep.w=100;globalThis.berries=addN('f',28,24,100);globalThis.worker=addU(0,'vil',23.5,24.5);Object.assign(worker,{o:'g',tg:deer,ct:'f',ret:0,car:0,autoWorker:0})");
 run('WL(8)');assert.equal(run('deer.amt'),100);assert.equal(run('sheep.amt'),100);
 run('upU(worker,1)');assert.equal(run('deer.carcass'),1);assert.equal(run('deer.w'),undefined);
 assert.ok(Math.abs(run('deer.amt+worker.car')-100)<1e-8);
 const remaining=run('deer.amt');run("worker.o='i';WL(20)");
 assert.equal(run('deer.amt'),remaining-5);assert.equal(run('deer.x'),24);assert.equal(run('deer.y'),24);
 assert.equal(run('berries.amt'),100);assert.equal(run('sheep.amt'),100);
 run('deer.amt=1;WL(4)');assert.equal(run('S.nodes.includes(deer)'),false);
 assert.equal(run('S.nd[24*W+24]'),null);assert.equal(run('S.g[24*W+24]'),0);
});
test('Jurchen hunters preserve only actually gathered meat and the bonus persists on reload',()=>{
 const run=fixture();
 run("seedOv=546;civ=51;aiCiv=0;start();S.us=[];S.bs=[];S.nodes=[];S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.tech=[{},{}];globalThis.sheep=addN('f',24,24,100);sheep.an=1;sheep.herdable=1;globalThis.workers=[0,1].map(t=>Object.assign(addU(t,'vil',23.5,24.5),{o:'g',tg:sheep,ct:'f',ret:0,car:0,autoWorker:0}));upU(workers[1],1)");
 assert.equal(run('sheep.preservedBy'),undefined);const initial=run('sheep.amt');run('WL(10)');assert.equal(run('sheep.amt'),initial-2.5);
 run('upU(workers[0],1)');assert.equal(run('sheep.preservedBy'),0);
 const preserved=run('sheep.amt');run('WL(100)');assert.equal(run('sheep.amt'),preserved);
 assert.equal(run("saveG(false,'preserved-meat')&&loadG(false,'preserved-meat')"),true);
 run("globalThis.loaded=S.nodes.find(n=>n.carcass===1);WL(100)");
 assert.equal(run('loaded.preservedBy'),0);assert.equal(run('loaded.amt'),preserved);
 assert.equal(run("validSavedMeat({...loaded,preservedBy:1},S.civ)"),false);
 assert.equal(run("validSavedMeat({k:'w',carcass:1},S.civ)"),false);
});
test('Gurjara Mill cannot shelter a carcass instead of a live herdable',()=>{
 const run=fixture();
 run("civ=39;aiCiv=0;seedOv=546;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);globalThis.mill=addB(0,'mill',20,20,true);globalThis.sheep=addN('f',24,24,80);sheep.an=1;sheep.herdable=1;sheep.carcass=1;globalThis.live=addN('f',26,24,100);live.an=1;live.herdable=1");
 assert.equal(run('garrisonLivestockMill(mill)'),true);
 assert.equal(run('S.nodes.includes(sheep)'),true);assert.equal(run('S.nodes.includes(live)'),false);
 assert.equal(run('garrisonLivestockMill(mill)'),false);
 assert.equal(run('mill.livestockFood'),100);
});

test('Jurchen AI and assisted workers can harvest nearby live animals, other workers can finish any carcass',()=>{
 const run=fixture();
 run("civ=0;aiCiv=51;seedOv=546;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(1);globalThis.deer=addN('f',24,24,100);deer.an=1;globalThis.a=addU(0,'vil',20,24);globalThis.b=addU(1,'vil',20,25);globalThis.enemyTC=addB(1,'tc',18,19,true);S.res[1].w=500");
 assert.equal(run("findNode(a,'f',20)"),null);assert.equal(run("findNode(b,'f',20)===deer"),true);
 assert.equal(run("findReachableAutoNode(a,'f',20)"),null);assert.equal(run("findReachableAutoNode(b,'f',20).n===deer"),true);
 run("aiAssignIdleVillagers(1,[b],[enemyTC],[],enemyTC,S.res[1],()=>0)");
 assert.equal(run("b.tg===deer&&b.o==='g'"),true);
 run("deer.carcass=1");assert.equal(run("findNode(a,'f',20)===deer"),true);
 assert.equal(run("findReachableAutoNode(a,'f',20).n===deer"),true);
});

test('Celtic line of sight protects owned livestock while rival villagers cannot harvest it',()=>{
 const run=fixture();
 run("seedOv=546;civ=6;aiCiv=0;kingdoms=2;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);globalThis.sheep=addN('f',30,30,100);sheep.an=1;sheep.herdable=1;sheep.herdTeam=0;globalThis.celt=addU(0,'scout',27,30.5);globalThis.rival=addU(1,'vil',30.5,31.5);updateHerdableOwnership()");
 assert.equal(run('sheep.herdTeam'),0,'Celt is outside ordinary claim radius but inside its real sight');
 assert.equal(run('livestockGatherAllowed(1,sheep)'),false);
 assert.equal(run('resourceHasWorksite(rival,sheep)'),false);
 run("celt.x=15;updateHerdableOwnership()");
 assert.equal(run('sheep.herdTeam'),1,'loss of Celtic sight permits normal capture');
 assert.equal(run('livestockGatherAllowed(1,sheep)'),true);
 assert.equal(run('livestockGatherAllowed(0,sheep)'),false);
 run('S.vt=1;WL(10)');assert.equal(run('sheep.herdTeam'),1,'live wildlife motion preserves its owner');assert.equal(run('sheep.amt'),100);
 assert.equal(run("saveG(false,'owned-sheep')&&loadG(false,'owned-sheep')"),true);
 assert.equal(run('S.nodes.find(n=>n.herdable===1).herdTeam'),1);
 assert.equal(run("validSavedMeat({k:'f',an:1,herdable:1,herdTeam:8},S.civ)"),false);
});

test('neutral livestock claims deterministically and ordinary ownership is protected at short range',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);globalThis.sheep=addN('f',30,30,100);sheep.an=1;sheep.herdable=1;globalThis.a=addU(0,'vil',29.5,30.5);globalThis.b=addU(1,'scout',31.5,30.5);updateHerdableOwnership()");
 assert.equal(run('sheep.herdTeam'),0,'equal distance breaks toward the lower team');
 run("b.x=30.6;updateHerdableOwnership()");assert.equal(run('sheep.herdTeam'),0,'existing owners in ordinary range retain their flock');
 run("a.x=20;setDiplomacy(0,1,'ally');updateHerdableOwnership()");
 assert.equal(run('sheep.herdTeam'),0);assert.equal(run('livestockGatherAllowed(1,sheep)'),true);
 run("setDiplomacy(0,1,'enemy');updateHerdableOwnership()");assert.equal(run('sheep.herdTeam'),1);
});

test('standard skirmish starts give every kingdom four 100-food sheep before unique bonuses',()=>{
 const run=fixture();
 for(const [civ,opponent,seed] of [[0,6,123456],[1,2,111],[6,18,312],[35,42,546]]){
  run('seedOv='+seed+';kingdoms=2;civ='+civ+';aiCiv='+opponent+';gameMode=0;startAge=0;start()');
  for(const t of [0,1]){
   assert.equal(run('S.nodes.filter(n=>n.herdable===1&&n.herdTeam==='+t+').length'),4);
   assert.equal(run('S.nodes.filter(n=>n.herdable===1&&n.herdTeam==='+t+').every(n=>n.amt===100&&S.nd[n.y*W+n.x]===n)'),true);
  }
 }
 for(let layout=1;layout<=13;layout++){
  run('mapLayout='+layout+';applyMapLayout();civ=0;aiCiv=6;kingdoms=2;start()');
  for(const t of [0,1])assert.equal(run('S.nodes.filter(n=>n.herdable===1&&n.herdTeam==='+t+').length'),4,'layout '+layout+' team '+t);
 }
});
test('automatic shepherds take owned live sheep but do not kill neutral, allied or rival livestock',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(1);globalThis.sheep=addN('f',24,24,100);sheep.an=1;sheep.herdable=1;globalThis.v=addU(0,'vil',22.5,24.5)");
 assert.equal(run("findNode(v,'f',18)"),null);
 run('sheep.herdTeam=1;setDiplomacy(0,1,\'ally\')');
 assert.equal(run("findNode(v,'f',18)"),null);
 assert.equal(run("findReachableAutoNode(v,'f',18)"),null);
 run('sheep.herdTeam=0');
 assert.equal(run("findNode(v,'f',18)===sheep"),true);
 assert.equal(run("findReachableAutoNode(v,'f',18).n===sheep"),true);
 run('S.civ[0]=39');
 assert.equal(run("findNode(v,'f',18)"),null,'Gurjara automatic prioritisation leaves live sheep available for the Mill');
 assert.equal(run("livestockGatherAllowed(0,sheep)"),true,'explicit harvesting remains legal');
 run('sheep.carcass=1');
 assert.equal(run("findNode(v,'f',18)===sheep"),true);
});

test('owned sheep move along a real land route, hold after arrival and reveal two tiles',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(0);S.vt=1;globalThis.sheep=addN('f',24,24,100);sheep.an=1;sheep.herdable=1;sheep.herdTeam=0;globalThis.barrier=addN('w',25,24,100);S.wt[24*W+26]=1;fog()");
 assert.equal(run('S.vs[24*W+26]'),1);
 assert.equal(run('S.vs[24*W+27]'),0);
 assert.equal(run('orderHerdable(sheep,1,28,24)'),false);
 assert.equal(run('orderHerdable(sheep,0,26,24)'),false,'cannot order into water');
 assert.equal(run('orderHerdable(sheep,0,25,24)'),false,'cannot order into occupied tile');
 run('tapA(24.5,24.5,false,true)');
 assert.equal(run('S.herdSelected===sheep'),true);
 run('orderSel(null,28.5,24.5)');
 assert.equal(run('sheep.herdRoute.length'),6);
 run('WL(HERD_STEP_TIME)');
 assert.equal(run('sheep.x===24&&sheep.y!==24'),true);
 assert.equal(run('S.nd[24*W+24]'),null);
 const mid=run('JSON.stringify(sheep.herdRoute)');
 assert.equal(run("saveG(false,'sheep-march')&&loadG(false,'sheep-march')"),true);
 run("globalThis.sheep=S.nodes.find(n=>n.herdable===1);S.vt=1");
 assert.equal(run('JSON.stringify(sheep.herdRoute)'),mid);
 run('for(let i=0;i<8;i++)WL(HERD_STEP_TIME);fog()');
 assert.equal(run('sheep.x===28&&sheep.y===24&&S.nd[24*W+28]===sheep'),true);
 assert.equal(run('sheep.herdHold'),1);
 assert.equal(run('sheep.herdRoute'),undefined);
 assert.equal(run('sheep.amt'),100);
 assert.equal(run('S.vs[24*W+30]'),1);
 run('WL(20)');
 assert.equal(run('sheep.x===28&&sheep.y===24'),true);
 assert.equal(run("validSavedMeat({...sheep,herdRoute:[[31,24]],herdStep:1},S.civ,W)"),false);
});
test('capture and meat gathering cancel sheep routes without teleportation or lost food',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.vt=1;globalThis.sheep=addN('f',24,24,100);sheep.an=1;sheep.herdable=1;sheep.herdTeam=0;orderHerdable(sheep,0,30,24);globalThis.rival=addU(1,'vil',24.5,25.5);updateHerdableOwnership()");
 assert.equal(run('sheep.herdTeam'),1);
 assert.equal(run('sheep.herdRoute'),undefined);
 assert.equal(run('sheep.x'),24);
 run("orderHerdable(sheep,1,30,24);beginMeatHarvest(rival,sheep)");
 assert.equal(run('sheep.carcass'),1);
 assert.equal(run('sheep.herdRoute'),undefined);
 assert.equal(run('sheep.herdHold'),undefined);
 assert.equal(run('sheep.amt'),100);
});

test('standard maps place two discoverable neutral sheep pairs per kingdom without revealing them at start',()=>{
 const run=fixture();
 for(let layout=1;layout<=13;layout++){
  run('mapLayout='+layout+';applyMapLayout();civ=0;aiCiv=6;kingdoms=2;start();globalThis.neutralHerd=S.nodes.filter(n=>n.herdable===1&&n.herdTeam===undefined)');
  assert.equal(run('neutralHerd.length'),8,'layout '+layout);
  assert.equal(run('neutralHerd.every(n=>n.amt===100&&n.herdHold===1&&S.nd[n.y*W+n.x]===n&&S.wt[n.y*W+n.x]===0)'),true);
  assert.equal(run('neutralHerd.every(n=>!S.vs[n.y*W+n.x])'),true,'layout '+layout+' reveals no distant sheep at start');
 }
 for(const kingdomsCount of [3,4])for(const layout of [1,2,4,8,11,12,13]){
  run('mapLayout='+layout+';applyMapLayout();civ=0;aiCiv=6;kingdoms='+kingdomsCount+';start();globalThis.neutralHerd=S.nodes.filter(n=>n.herdable===1&&n.herdTeam===undefined)');
  assert.equal(run('neutralHerd.length'),4*kingdomsCount,'layout '+layout+' kingdoms '+kingdomsCount);
 }
 run("globalThis.sheep=neutralHerd[0];globalThis.origin=[sheep.x,sheep.y];S.vt=1;WL(20)");
 assert.equal(run('sheep.x===origin[0]&&sheep.y===origin[1]'),true);
 assert.equal(run("saveG(false,'neutral-flock')&&loadG(false,'neutral-flock')"),true);
 run("globalThis.sheep=S.nodes.find(n=>n.herdable===1&&n.herdTeam===undefined);globalThis.scout=addU(0,'scout',sheep.x+.5,sheep.y+.5);updateHerdableOwnership();fog()");
 assert.equal(run('sheep.herdTeam'),0);
 assert.equal(run('S.vs[sheep.y*W+sheep.x]'),1);
 assert.equal(run('sheep.herdHold'),1);
});
