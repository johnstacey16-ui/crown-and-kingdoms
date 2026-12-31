import {planTraining} from './helpers/ai-training.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const catalogue=vm.runInNewContext(readFileSync(new URL('../js/config.js',import.meta.url),'utf8')+'\n;({U,B,TE})');
const json=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+`
  seedOv=220462;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;start();snd=0;
  S.us=[];S.bs=[];S.pj=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.nd.fill(null);
  S.wt.fill(1);S.ex.fill(1);S.vs.fill(1);S.civ=[0,1];S.age=[2,2];S.tech=[{},{}];
  S.res=S.res.map(()=>({f:8000,w:8000,g:8000,s:8000}));
  globalThis.dock=addB(0,'dock',12,12,true);
  globalThis.enemyDock=addB(1,'dock',24,12,true);
  globalThis.runShip=code=>eval(code);
 `,sandbox,{timeout:15000});
 return code=>sandbox.runShip(code);
}

test('Fire Ships and Demolition Rafts are separately trainable through ordinary paid queues',()=>{
 const {U,B,TE}=catalogue;
 assert.deepEqual(json(B.dock.tr.slice(0,7)),['fish','gal','fire','demo','cgal','trn','cog']);
 assert.ok(B.dock.tr.includes('turtle'),'regional ships extend rather than replace naval roster');
 for(const kind of ['fire','demo']){
  assert.ok(U[kind].sh);
  assert.equal(U[kind].age,2);
  assert.ok(U[kind].cost.w>0&&U[kind].cost.g>0);
 }
 assert.equal(TE.navalHull.hpb.fire,35);
 assert.equal(TE.navalHull.hpb.demo,20);
 assert.equal(TE.navalAtk.atkb.fire,3);
 const c=fixture();
 c('S.age[0]=1');
 assert.equal(c("train(dock,'fire')"),false,'legacy Fire Ship cannot train before Castle Age');
 assert.equal(c("unitTrainingUnlock(dock,'demo').state"),'available','Demolition Raft unlocks in Feudal Age');
 c('S.age[0]=2');
 const wood=c('S.res[0].w'),gold=c('S.res[0].g');
 assert.equal(c("train(dock,'fire')"),true);
 assert.equal(c("train(dock,'demo')"),true);
 assert.equal(c('S.res[0].w'),wood-U.fire.cost.w-45);
 assert.equal(c('S.res[0].g'),gold-U.fire.cost.g-80);
 assert.equal(c("JSON.stringify(dock.q.map(q=>q.k))"),'["fire","demo"]');
 assert.equal(c("train(enemyDock,'demo')"),true,'each kingdom pays from its own resources');
});

test('Fire Ship fights at close range, counters Galleys, and respects ownership',()=>{
 const c=fixture();
 c("globalThis.fire=addU(0,'fire',40.5,40.5);globalThis.galley=addU(1,'gal',41.6,40.5);globalThis.friendly=addU(0,'gal',40.8,40.5)");
 assert.equal(c('attackRange(fire)'),1.75);
 assert.ok(c('attackReload(fire)')<c('attackReload(galley)'));
 const hit=()=>{c('galley.hp=1000;dmgT(fire,galley)');return 1000-c('galley.hp')};
 assert.equal(hit(),9,'Fire Ship counters Galleys after their 1 melee armour');
 c("fire.o='a';fire.tg=galley;fire.cd=0;upU(fire,.1)");
 assert.equal(c('S.pj.length'),0,'fire attack does not create artillery projectiles');
 assert.ok(c('galley.hp')<1000,'attack orders deal damage immediately');
 assert.equal(c('friendly.hp'),90,'friends are not hit');
 c("S.tech[0].atkb={fire:3}");
 assert.equal(hit(),12,'naval weapons research improves fire damage');
});

test('Demolition Ship explodes once against hostile ships without friendly fire',()=>{
 const c=fixture();
 c("globalThis.bomber=addU(0,'demo',40.5,40.5);globalThis.victim=addU(1,'gal',41.5,40.5);globalThis.extra=addU(1,'gal',42,41);globalThis.ally=addU(0,'gal',41,41);globalThis.distant=addU(1,'gal',47,40)");
 c("bomber.o='a';bomber.tg=victim;bomber.cd=0");
 const friendly=c('ally.hp'),distant=c('distant.hp'),victim=c('victim.hp');
 assert.equal(c('detonateShip(bomber)'),true);
 assert.equal(c('bomber.hp'),0);
 assert.equal(c('bomber.dead'),1);
 assert.equal(c('bomber.tg'),null);
 assert.ok(c('victim.hp')<victim);
 assert.ok(c('extra.hp')<90);
 assert.equal(c('ally.hp'),friendly);
 assert.equal(c('distant.hp'),distant);
 assert.equal(c('detonateShip(bomber)'),false,'dead demolition ship cannot explode twice');
 assert.equal(c('S.pj.length'),0,'blast uses immediate deterministic damage');
});

test('Demolition attack order is target-gated, and allies cannot trigger explosions',()=>{
 const c=fixture();
 c("globalThis.bomber=addU(0,'demo',40.5,40.5);globalThis.enemy=addU(1,'gal',45.5,40.5);globalThis.ally=addU(0,'gal',41,40.5)");
 c("bomber.o='a';bomber.tg=enemy;bomber.cd=0");
 assert.equal(c('detonateShip(bomber)'),false,'out-of-range attack cannot explode');
 assert.equal(c('bomber.hp'),40);
 c('bomber.tg=ally');
 assert.equal(c('detonateShip(bomber)'),false,'allied target cannot trigger explosion');
 c('bomber.tg=enemy;enemy.x=41.5;enemy.ld={};');
 assert.equal(c('detonateShip(bomber)'),false,'loaded target cannot trigger explosion');
 c('enemy.ld=null;');
 assert.equal(c('detonateShip(bomber)'),true);
});

test('AI classifies new combat ships and uses capped Fire/Demolition naval counters',()=>{
 const c=fixture();
 c("globalThis.fire=addU(1,'fire',40.5,40.5);globalThis.demo=addU(1,'demo',41.5,40.5);globalThis.galley=addU(0,'gal',42.5,40.5)");
 assert.equal(c('aiTeamRoster(1).galleys.length'),2);
 assert.equal(c('aiClassifyHostileForces(1).humanShips.length'),1);
 assert.equal(c('aiClassifyHostileForces(1).hostileFleet.length'),1);
 const dock={site:'dock',options:['gal','fire','demo'],owned:['fire']};
 assert.deepEqual(planTraining({...dock,ships:['gal']}).orders,['fire']);
 assert.deepEqual(planTraining({...dock,ships:['gal'],queued:['fire']}).orders,['gal']);
 assert.deepEqual(planTraining({...dock,ships:Array(3).fill('gal')}).orders,['fire']);
 assert.deepEqual(planTraining({...dock,ships:Array(4).fill('gal')}).orders,['demo']);
 assert.deepEqual(planTraining({...dock,options:['demo'],queued:Array(3).fill('demo')}).orders,[]);
});

test('both new ships resolve all four team-state painted poses through explicit Galley aliases',()=>{
 const assets=readFileSync(new URL('../js/assets.js',import.meta.url),'utf8');
 assert.match(assets,/SHIP_ART_FALLBACK=Object.freeze\(\{fire:'gal',demo:'gal',cgal:'gal'\}\)/);
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+'\n'+assets+'\n'+'globalThis.testAlias=code=>eval(code);',sandbox,{timeout:15000});
 const run=code=>sandbox.testAlias(code);
 const pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url),'utf8'));
 for(const a of pack.atlases)run(`regAtlas(${JSON.stringify(a.id)},{},${JSON.stringify(a.meta)})`);
 for(const kind of ['fire','demo'])for(let team=0;team<4;team++)for(let state=0;state<4;state++){
  assert.equal(run(`hasReadyAssetPose('${kind}',${team},${state})`),true);
  assert.ok(run(`assetFrame('${kind}',${team},${state},0,.1)`));
 }
});

test('Saracen Galleys fire 25% faster in live combat as the Galley line advances',()=>{
 const c=fixture();
 c(`S.civ=[8,0];globalThis.saracen=addU(0,'gal',20.5,20.5);
  globalThis.standard=addU(1,'gal',24.5,20.5);
  globalThis.volleyTicks=(ship,target)=>{
   Object.assign(ship,{o:'a',tg:target,st:2,cd:0,wind:0});
   S.pj=[];
   const shots=[];
   for(let tick=0;tick<120&&shots.length<2;tick++){
    const previous=S.pj.length;
    upU(ship,DT);
    if(S.pj.length>previous)shots.push(tick);
   }
   return shots[1]-shots[0];
  }`);
 assert.equal(c('attackReload(saracen)'),c('attackReload(standard)/1.25'));
 for(const research of ['','S.tech[0].navalAtk=1;S.tech[0].navalHull=1;S.age[0]=3']){
  if(research)c(research);
  const ticks=c('volleyTicks(standard,saracen)');
  assert.ok(Number.isFinite(ticks));
  assert.ok(Math.abs(c('volleyTicks(saracen,standard)')-ticks/1.25)<=1);
 }
 for(const kind of ['fire','cgal','trn'])
  assert.equal(c(`attackReload({k:'${kind}',t:0})`),c(`attackReload({k:'${kind}',t:1})`),kind);
});

test('All 56 civilizations use the source Demolition line availability and exact Imperial rank cohort',()=>{
 const c=fixture();
 const excluded=[7,26,48,49,50],heavy=[0,1,2,3,4,5,6,8,9,10,14,17,18,20,23,28,34,37,39,41,43,46,51,53,55];
 for(let id=0;id<56;id++){
  c(`S.civ[0]=${id};S.age[0]=3;S.tech[0]={}`);
  assert.equal(c("trOf(dock).includes('demo')"),!excluded.includes(id));
  assert.equal(c("rsOf(dock).includes('demolitionShip')"),!excluded.includes(id));
  assert.equal(c("rsOf(dock).includes('heavyDemolition')"),heavy.includes(id));
 }
});

test('Paid Demolition Ship and Heavy Demolition ranks preserve wounds, paid orders and current saves',()=>{
 const c=fixture();
 c("S.civ=[55,54];S.age=[1,3];globalThis.ship=addU(0,'demo',31.5,30.5);ship.hp-=7;globalThis.foe=addU(1,'demo',37,35);globalThis.second=addB(0,'dock',16,20,true)");
 const profile=()=>json(c("JSON.stringify([unitName('demo',0),ship.hp,mhp(ship),unitBaseAttack('demo',0),combatArmor(ship,'m'),unitSpeed(ship),unitSight(ship),burmeseWarshipProfile('demo',0).blast,unitTrainingWork('demo',0)])"));
 assert.deepEqual(JSON.parse(profile()),['Demolition Raft',33,40,75,0,1.42,6,2.5,45]);
 assert.equal(c("train(second,'demo')"),true);const price=json(c('second.q[0].paidCost'));
 assert.deepEqual(price,{w:45,g:80});
 assert.equal(c("research(dock,'demolitionShip')"),false);
 c('S.age[0]=3');assert.equal(c("research(dock,'heavyDemolition')"),false,'paid Castle prerequisite required');
 c('S.age[0]=2');assert.equal(c("research(dock,'demolitionShip')"),true);c('upB(dock,21)');
 assert.deepEqual(JSON.parse(profile()),['Demolition Ship',43,50,95,1,1.52,6,3,31]);
 assert.equal(c("research(dock,'heavyDemolition')"),false,'Imperial age required');
 c('S.age[0]=3');const wood=c('S.res[0].w'),gold=c('S.res[0].g');
 assert.equal(c("research(dock,'heavyDemolition')"),true);
 assert.equal(c('S.res[0].w'),wood-250);assert.equal(c('S.res[0].g'),gold-300);
 assert.equal(c('dock.rs.t'),50);c('upB(dock,51)');
 assert.deepEqual(JSON.parse(profile()),['Heavy Demolition Ship',63,70,120,2,1.52,6,3.25,31]);
 assert.deepEqual(json(c('second.q[0].paidCost')),price);assert.equal(c('second.q[0].t'),45);
 assert.equal(c("unitName('demo',1)"),'Demolition Raft');
 assert.equal(c("saveG(false,'demoRanks')&&loadG(false,'demoRanks')"),true);
 assert.ok(c("S.us.some(u=>u.k==='demo'&&u.t===0&&u.hp===63&&mhp(u)===70)"));
 assert.ok(c("S.bs.some(b=>b.k==='dock'&&b.t===0&&b.q[0]?.t===45&&b.q[0]?.paidCost.w===45)"));
});

test('Heavy Demolition blast uses upgraded profile and never damages allies or hits twice',()=>{
 const c=fixture();
 c("S.civ=[55,54];S.age=[3,3];S.tech[0]={demolitionShip:1,heavyDemolition:1};globalThis.ship=addU(0,'demo',40.5,40.5);globalThis.target=addU(1,'gal',41.5,40.5);target.hp=1000;globalThis.edge=addU(1,'gal',43.7,40.5);edge.hp=1000;globalThis.outside=addU(1,'gal',43.9,40.5);outside.hp=1000;globalThis.ally=addU(0,'gal',42,40.5);ally.hp=1000;ship.o='a';ship.tg=target;ship.cd=0");
 assert.equal(c('detonateShip(ship)'),true);
 assert.equal(c('1000-target.hp'),120);
 assert.equal(c('1000-edge.hp'),120);
 assert.equal(c('outside.hp'),1000);
 assert.equal(c('ally.hp'),1000);
 assert.equal(c('detonateShip(ship)'),false);
});
