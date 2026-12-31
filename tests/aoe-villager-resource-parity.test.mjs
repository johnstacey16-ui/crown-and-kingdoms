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

test('standard maps contain live 140-food deer and two distinct 340-food boars each',()=>{
 const run=fixture();
 for(let layout=1;layout<=13;layout++){
  run('mapLayout='+layout+';applyMapLayout();civ=0;aiCiv=6;kingdoms=2;start()');
  assert.equal(run("S.nodes.filter(n=>n.huntKind==='boar').length"),4,'layout '+layout);
  assert.equal(run("S.nodes.filter(n=>n.huntKind==='boar').every(n=>n.amt===340&&n.huntHp===75&&S.nd[n.y*W+n.x]===n&&!S.wt[n.y*W+n.x])"),true);
  assert.equal(run("S.nodes.filter(n=>n.huntKind==='deer').every(n=>n.amt===140&&n.huntHp===5)"),true);
 }
 for(const n of [3,4])for(const layout of [1,4,8,11,12,13]){
  run('mapLayout='+layout+';applyMapLayout();civ=0;aiCiv=6;kingdoms='+n+';start()');
  assert.equal(run("S.nodes.filter(n=>n.huntKind==='boar').length"),2*n,'layout '+layout+' kingdoms '+n);
 }
});
test('a live boar needs actual hunter shots, pursues and harms its lure, then decays only as meat',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(1);S.vt=1;globalThis.boar=addWildHunt('boar',24,24);globalThis.hunter=addU(0,'vil',21.5,24.5);orderResourceWork(hunter,boar)");
 run('upU(hunter,1)');
 assert.equal(run('boar.huntHp'),69);
 assert.equal(run('boar.amt'),340);assert.equal(run('hunter.car'),0);
 assert.equal(run('boar.huntTarget===hunter.netId'),true);
 run('S.sel=[hunter];orderSel(null,18.5,24.5);WL(1)');
 assert.equal(run('boar.x'),23);
 assert.equal(run('S.nd[24*W+23]===boar'),true);
 assert.equal(run('boar.amt'),340,'living boar food does not decay');
 const routeState=run('JSON.stringify([boar.huntHp,boar.huntTarget,boar.huntMoveLeft,boar.huntAttackLeft])');
 assert.equal(run("saveG(false,'live-boar')&&loadG(false,'live-boar')"),true);
 run("globalThis.boar=S.nodes.find(n=>n.huntKind==='boar');globalThis.hunter=S.us.find(u=>u.k==='vil'&&u.t===0);S.vt=1");
 assert.equal(run('JSON.stringify([boar.huntHp,boar.huntTarget,boar.huntMoveLeft,boar.huntAttackLeft])'),routeState);
 run('hunter.x=22.5;hunter.y=24.5;globalThis.beforeHp=hunter.hp;WL(2)');
 assert.ok(run('hunter.hp<beforeHp'),'retaliation harms the villager without crediting resources');
 run("globalThis.fleet=Array.from({length:6},(_,i)=>addU(0,'vil',22.5+(i%3),23.5+(i/3|0)));for(const v of fleet)orderResourceWork(v,boar);for(let k=0;k<3&&boar.huntHp>0;k++)for(const v of fleet)upU(v,2)");
 assert.equal(run('boar.huntHp'),0);
 assert.equal(run('boar.carcass'),1);
 assert.equal(run('boar.huntTarget'),undefined);
 const food=run('boar.amt');
 run('WL(1)');
 assert.ok(Math.abs(run('boar.amt')-(food-.4))<1e-8);
 assert.equal(run("validSavedWildHunt({...boar,huntHp:75})"),false);
});
test('deer are hunted in two real shots, and Jurchen automatic hunters avoid live aggressive boars',()=>{
 const run=fixture();
 run("seedOv=546;civ=51;aiCiv=0;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(1);S.vt=1;globalThis.boar=addWildHunt('boar',24,24);globalThis.deer=addWildHunt('deer',26,24);globalThis.hunter=addU(0,'vil',23.5,24.5)");
 assert.equal(run("findNode(hunter,'f',18)===deer"),true);
 run('orderResourceWork(hunter,deer);upU(hunter,1)');
 assert.equal(run('deer.huntHp'),2);assert.equal(run('hunter.car'),0);
 run('upU(hunter,2)');
 assert.equal(run('deer.huntHp'),0);assert.equal(run('deer.carcass'),1);assert.equal(run('deer.amt'),140);
 run('hunter.x=25.5;upU(hunter,1)');
 assert.equal(run('deer.preservedBy'),0);
 const left=run('deer.amt');run('WL(2)');assert.equal(run('deer.amt'),left);
});

test('scouts push live deer away along open land, preserving the occupied tile and flee clock in saves',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.vt=0;globalThis.deer=addWildHunt('deer',24,24);globalThis.scout=addU(0,'scout',23,24.5);WL(1/30)");
 assert.equal(run('deer.x'),25);assert.equal(run('deer.y'),24);
 assert.equal(run('S.nd[24*W+24]'),null);assert.equal(run('S.nd[24*W+25]===deer'),true);
 assert.equal(run('deer.huntHp'),5);assert.equal(run('deer.amt'),140);
 const clock=run('deer.huntFleeLeft');
 assert.equal(run("saveG(false,'pushed-deer')&&loadG(false,'pushed-deer')"),true);
 run("globalThis.deer=S.nodes.find(n=>n.huntKind==='deer');globalThis.scout=S.us.find(u=>u.k==='scout');S.vt=0");
 assert.equal(run('deer.huntFleeLeft'),clock);
 run('scout.x=24.5;WL(.25)');
 assert.equal(run('deer.x'),25,'movement is paced, not teleported by repeated scout approach');
 run("addN('w',26,24,100);S.wt[23*W+25]=1;S.wt[23*W+26]=1;WL(2)");
 assert.equal(run('deer.x'),25);assert.equal(run('deer.y'),25,'blocked forward route takes open side rather than entering water or trees');
 assert.equal(run('S.nd[25*W+25]===deer'),true);
 assert.equal(run("validSavedWildHunt({...deer,huntFleeLeft:9})"),false);
});
test('the first deer arrow triggers flight even outside proximity, and the second kills without stale movement',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.vt=1;globalThis.deer=addWildHunt('deer',24,24);globalThis.hunter=addU(0,'vil',21.5,24.5);orderResourceWork(hunter,deer);upU(hunter,1)");
 assert.equal(run('deer.huntHp'),2);
 assert.equal(run('deer.huntFleeFrom===hunter.netId'),true);
 run('WL(1/30)');
 assert.equal(run('deer.x'),25);
 assert.equal(run('deer.huntFleeFrom'),undefined);
 run('hunter.x=24.5;upU(hunter,2)');
 assert.equal(run('deer.carcass'),1);assert.equal(run('deer.huntFleeLeft'),undefined);assert.equal(run('deer.huntFleeFrom'),undefined);
 assert.equal(run('deer.amt'),140);
});

test('a starting scout can bait a wild boar, retreat while pursued, but loses food if it deals the killing blow',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.vt=1;globalThis.boar=addWildHunt('boar',24,24);globalThis.scout=addU(0,'scout',23.5,24.5);S.sel=[scout];orderSel(boar,24.5,24.5)");
 assert.equal(run('scout.o'),'a');
 run('upU(scout,1)');
 assert.equal(run('boar.huntHp'),72);assert.equal(run('boar.huntTarget===scout.netId'),true);
 run('S.sel=[scout];orderSel(null,19.5,24.5);scout.x=21.5;WL(1)');
 assert.equal(run('boar.x'),23);assert.equal(run('boar.huntTarget===scout.netId'),true);
 assert.equal(run("saveG(false,'scout-lure')&&loadG(false,'scout-lure')"),true);
 run("globalThis.boar=S.nodes.find(n=>n.huntKind==='boar');globalThis.scout=S.us.find(u=>u.k==='scout');scout.x=22.5;scout.y=24.5;scout.cd=0;boar.huntHp=3;S.sel=[scout];orderSel(boar,boar.x+.5,boar.y+.5);globalThis.food=S.res[0].f;upU(scout,1)");
 assert.equal(run('S.nodes.includes(boar)'),false,'a military kill does not leave harvestable meat');
 assert.equal(run('S.res[0].f'),run('food'));
 assert.equal(run('scout.o'),'i');
});

test('a boar losing its lure returns along free land to its original site and survives a mid-return reload',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.vt=1;globalThis.boar=addWildHunt('boar',24,24);globalThis.hunter=addU(0,'vil',21.5,24.5);orderResourceWork(hunter,boar);upU(hunter,1);WL(1)");
 assert.equal(run('boar.x'),23);assert.equal(run('boar.huntHomeX'),24);
 run('hunter.x=2;hunter.y=2;WL(1)');
 assert.equal(run('boar.huntReturning'),1);assert.equal(run('boar.huntTarget'),undefined);
 assert.equal(run("saveG(false,'returning-boar')&&loadG(false,'returning-boar')"),true);
 run("globalThis.boar=S.nodes.find(n=>n.huntKind==='boar');S.vt=1;WL(1);WL(1)");
 assert.equal(run('boar.x===24&&boar.y===24&&S.nd[24*W+24]===boar'),true);
 assert.equal(run('boar.huntReturning'),undefined);
 assert.equal(run('boar.amt'),340);
 assert.equal(run("validSavedWildHunt({...boar,huntReturning:1,huntMoveLeft:1,huntHomeX:-2},W)"),false);
});

test('AI groups healthy empty-handed hunters on a seen boar and redirects a wounded lure without free food',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(1);S.vt=1;S.age[1]=0;S.res[1].f=60;globalThis.tc=addB(1,'tc',20,20,true);globalThis.boar=addWildHunt('boar',32,24);globalThis.workers=Array.from({length:7},(_,i)=>addU(1,'vil',28.5+i%3,22.5+(i/3|0)));globalThis.scout=addU(1,'scout',30.5,24.5);workers[6].car=5;workers[6].ct='w';globalThis.raid=addU(0,'mil',23.5,22.5);globalThis.plan=(enemies=[])=>aiGroupHunt(1,workers,[...workers,scout],tc,S.res[1],enemies)");
 assert.equal(run('plan([raid])'),0,'home attack overrides aggressive hunt');
 run('raid.x=5;raid.y=5');
 assert.equal(run('plan()'),6);
 assert.equal(run("workers.filter(u=>u.o==='g'&&u.tg===boar).length"),6);
 assert.equal(run('workers[6].car'),5);
 assert.equal(run('S.res[1].f'),60,'orders do not grant food');
 run("addN('w',27,25,100);S.res[1].f=400;S.res[1].w=0;aiRebal(workers,S.res[1],1);S.res[1].f=60");
 assert.equal(run("workers.filter(u=>u.o==='g'&&u.tg===boar).length"),6,'economic rebalance cannot split a live boar party');
 run("for(let i=0;i<90&&!boar.huntTarget;i++){for(const u of workers)upU(u,1/30);WL(1/30);S.vt++;S.t+=1/30}");
 assert.ok(run('boar.huntHp<75'));
 run("globalThis.bait=workers.find(u=>u.netId===boar.huntTarget);bait.hp=14");
 assert.equal(run('plan()'),1);
 assert.equal(run('bait.o'),'m');
 assert.equal(run('bait.hp'),14,'retreat is not healing');
 run("for(let i=0;i<600&&boar.huntHp>0;i++){for(const u of workers)if(u.hp>0)upU(u,1/30);WL(1/30);S.vt++;S.t+=1/30}");
 assert.equal(run('boar.huntHp'),0);
 assert.equal(run('boar.carcass'),1);
 assert.ok(run('workers.some(u=>u.hp>0)'));
});

test('AI needs actual sight and a viable coordinated party before beginning aggressive hunt',()=>{
 const run=fixture();
 run("seedOv=546;civ=0;aiCiv=6;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.ex.fill(0);S.age[1]=0;S.res[1].f=60;globalThis.tc=addB(1,'tc',20,20,true);globalThis.boar=addWildHunt('boar',39,24);globalThis.workers=Array.from({length:6},(_,i)=>addU(1,'vil',24.5+i%3,24.5+(i/3|0)));globalThis.scout=addU(1,'scout',20.5,24.5);globalThis.plan=()=>aiGroupHunt(1,workers,[...workers,scout],tc,S.res[1],[])");
 assert.equal(run('plan()'),0);
 run('scout.x=38;scout.y=24.5;workers[4].car=4;workers[5].car=4');
 assert.equal(run('plan()'),0,'four available hunters are not a safe group');
 run('workers[4].car=0;workers[5].car=0');
 assert.ok(run('plan()')>=5);
});
