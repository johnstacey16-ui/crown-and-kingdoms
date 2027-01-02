import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {researchScenario} from './helpers/ai-research.mjs';
import {blacksmithArmorFixture,headlessGame} from './helpers/headless-game.mjs';

// Teuton Castle Age Ironclad: 400 wood, 350 gold, 60s; +4 melee armour
// for siege weapons. Reference: https://liquipedia.net/ageofempires/Ironclad
function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.evaluate=code=>eval(code);',sandbox);
 const run=sandbox.evaluate;
 run('kingdoms=2;startAge=3;startRes=3;start();S.civ=[5,1];S.age=[2,2];S.tech=[{},{}];S.res[0]={f:10000,w:10000,g:10000,s:10000};S.bs=[];S.us=[];S.pj=[]');
 return run;
}

test('Ironclad appears only in Teuton Castle research and is correctly costed',()=>{
 const run=game();
 const tech=JSON.parse(run('JSON.stringify(TE.ut5p)'));
 assert.equal(tech.n,'Ironclad');
 assert.equal(tech.age,2);
 assert.equal(tech.t,60);
 assert.deepEqual(tech.cost,{w:400,g:350});
 assert.equal(run("rsOf({k:'castle',t:0}).includes('ut5p')"),true);
 assert.equal(run("rsOf({k:'castle',t:1}).includes('ut5p')"),false);
 assert.equal(run("rsOf({k:'siege',t:0}).includes('ut5p')"),false);
 const tree=JSON.parse(run('JSON.stringify(technologyTreeModel(0,S))'));
 const option=tree.buildings.find(b=>b.id==='castle').research.find(t=>t.id==='ut5p');
 assert.equal(option.state,'available');
 assert.deepEqual(option.cost,{w:400,g:350});
 run('S.age[0]=1');
 assert.equal(JSON.parse(run('JSON.stringify(technologyTreeModel(0,S))')).buildings.find(b=>b.id==='castle').research.find(t=>t.id==='ut5p').state,'locked');
});

test('actual Castle research charges resources, completes on timer and upgrades existing and future siege',()=>{
 const run=game();
 run("globalThis.castle={k:'castle',t:0,x:8,y:8,s:4,hp:1400,mh:1400,done:true,pr:60,q:[],rs:null,cd:999};S.bs.push(castle)");
 const cavalryBefore=run("combatArmor({k:'knight',t:0},'m')");
 const keys=['ram','mang','scor','bomb','treb'];
 const before=JSON.parse(run("JSON.stringify(Object.fromEntries(['ram','mang','scor','bomb','treb'].map(k=>[k,combatArmor({k,t:0},'m')])))"));
 assert.equal(run("research(castle,'ut5p')"),true);
 assert.equal(run('S.res[0].w'),9600);
 assert.equal(run('S.res[0].g'),9650);
 assert.equal(run('S.tech[0].ut5p'),undefined,'research does not apply before completion');
 assert.equal(run('castle.rs.t'),60);
 run('upB(castle,60.1)');
 assert.equal(run('S.tech[0].ut5p'),1);
 assert.equal(run('S.tech[0].ironclad'),1);
 for(const k of keys){
  assert.equal(run("combatArmor({k:'"+k+"',t:0},'m')"),before[k]+4,k+' gets the melee bonus');
  assert.equal(run("combatArmor({k:'"+k+"',t:0},'s')"),before[k]+4,k+' resists siege hits in the current damage model');
  assert.equal(run("combatArmor({k:'"+k+"',t:0},'p')"),run("combatArmor({k:'"+k+"',t:1},'p')"),'no pierce bonus for '+k);
 }
 assert.equal(run("combatArmor({k:'cgal',t:0},'m')"),run("combatArmor({k:'cgal',t:1},'m')"),'cannon ships are not land siege');
 assert.equal(run("combatArmor({k:'knight',t:0},'m')"),cavalryBefore,'ordinary cavalry receive no additional Ironclad armour');
 assert.equal(run("research(castle,'ut5p')"),false,'completed technology is not charged twice');
});

test('Ironclad changes actual melee damage while resisting spoofed foreign research flags',()=>{
 const run=game();
 run("globalThis.attacker={k:'tk',t:1,x:20,y:20};globalThis.target={k:'ram',t:0,x:21,y:20,hp:150}");
 const normal=run('(()=>{target.hp=150;dmgT(attacker,target);return 150-target.hp})()');
 run('S.tech[0].ut5p=1;S.tech[0].ironclad=1');
 const armoured=run('(()=>{target.hp=150;dmgT(attacker,target);return 150-target.hp})()');
 assert.equal(normal-armoured,4,'same live attack loses exactly four damage');
 assert.equal(run("combatArmor({k:'ram',t:1},'m')"),run("combatArmor({k:'ram',t:0},'m')")-4);
 run('S.tech[1].ut5p=1;S.tech[1].ironclad=1');
 assert.equal(run("combatArmor({k:'ram',t:1},'m')"),run("combatArmor({k:'ram',t:0},'m')")-4,'another civilization cannot forge Ironclad');
 run('S.civ[0]=1');
 assert.equal(run("combatArmor({k:'ram',t:0},'m')"),run("combatArmor({k:'ram',t:1},'m')"),'changing civilization invalidates the old bonus');
});

test('other factions and under-age Teutons cannot order Ironclad',()=>{
 const run=game();
 run("globalThis.castle={k:'castle',t:0,x:8,y:8,s:4,hp:1400,mh:1400,done:true,pr:60,q:[],rs:null,cd:999};S.bs.push(castle)");
 const initial=run('JSON.stringify(S.res[0])');
 run('S.age[0]=1');
 assert.equal(run("research(castle,'ut5p')"),false);
 run('S.age[0]=2;S.civ[0]=1');
 assert.equal(run("research(castle,'ut5p')"),false);
 assert.equal(run('JSON.stringify(S.res[0])'),initial);
 assert.equal(run('castle.rs'),null);
});

test('current-build save/load retains the researched melee armour without changing the opposing team',()=>{
 const run=game();
 run('S.tech[0].ut5p=1;S.tech[0].ironclad=1');
 const before=run("combatArmor({k:'mang',t:0},'m')");
 assert.equal(run("saveG(false,'ck_teuton_ironclad_test')"),true);
 run('S.tech[0]={};S.civ[0]=1');
 assert.equal(run("loadG(false,'ck_teuton_ironclad_test')"),true);
 assert.equal(run('S.tech[0].ut5p'),1);
 assert.equal(run('S.tech[0].ironclad'),1);
 assert.equal(run("combatArmor({k:'mang',t:0},'m')"),before);
 assert.equal(run("combatArmor({k:'mang',t:1},'m')"),before-4);
});

const siege=['ram','mang','scor','bomb','treb','siegeTower','tractionTreb','warChariot',
 'mountedTreb','rocketCart','houfnice','ballistaEle','orgun','husswagon'];

test('paid Ironclad follows medieval class 20 ownership, including future conversions',()=>{
 const run=game();
 assert.deepEqual(Array.from(run("[...LAND_SIEGE_WEAPONS].filter(k=>!k.startsWith('ror'))")).sort(),[...siege].sort());
 const kinds=[...siege,'petard','cgal','batele','rorBallista','rorStoneThrower'];
 run(`globalThis.kinds=${JSON.stringify(kinds)};
  globalThis.castle=addB(0,'castle',12,12,true);
  globalThis.live=kinds.map((k,i)=>addU(0,k,20+i,20));
  globalThis.stats=u=>['m','p','s'].map(c=>combatArmor(u,c));
  globalThis.snapshot=()=>JSON.stringify(live.map(stats))`);
 const before=run('snapshot()');
 assert.equal(run("research(castle,'ut5p')"),true);
 run('upB(castle,59)');
 assert.equal(run('snapshot()'),before);
 run('upB(castle,1.1)');
 const expected=JSON.parse(before).map(([m,p,s],i)=>i<siege.length?[m+4,p,s+4]:[m,p,s]);
 assert.deepEqual(JSON.parse(run('snapshot()')),expected);
 assert.deepEqual(JSON.parse(run('JSON.stringify(kinds.map((k,i)=>stats(addU(0,k,20+i,25))))')),expected);
 run("globalThis.cart=addU(1,'rocketCart',25,30);globalThis.monk=addU(0,'mon',24,30)");
 const base=run("combatArmor(cart,'m')");
 run("completeConversion(monk,cart)");
 assert.equal(run("combatArmor(cart,'m')"),base+4);
 run("completeConversion(addU(1,'mon',26,30),cart)");
 assert.equal(run("combatArmor(cart,'m')"),base);
});

test('AI pays for Ironclad with a regional siege recipient',()=>{
 const run=researchScenario('castle',['ut5p'],5);
 run("addU(1,'petard',20,20);plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("addU(1,'rocketCart',21,20);plan()");
 assert.equal(run('producer.rs?.k'),'ut5p');
 assert.equal(run('S.res[1].w'),2600);
 assert.equal(run('S.res[1].g'),2650);
});

test('peer orders charge once and preserve regional armour through save and reload',()=>{
 const checkpoints=[];
 for(let i=0;i<2;i++){
  const run=blacksmithArmorFixture(1);
  run(`S.civ[0]=5;globalThis.castle=addB(0,'castle',20,20,true);
   globalThis.cart=addU(0,'rocketCart',25,25);
   globalThis.order=t=>CK_GAME_COMMANDS.execute({type:'research',entities:[castle.netId],value:'ut5p'},t,1)`);
  const base=run("combatArmor(cart,'m')");
  assert.equal(run('order(1)'),false);
  assert.equal(run('order(0)'),true);
  assert.equal(run('order(0)'),false);
  run('upB(castle,60.1)');
  assert.equal(run('S.res[0].w'),9600);
  assert.equal(run('S.res[0].g'),9650);
  checkpoints.push(run('JSON.stringify(CK_SIM_SYNC.worldCheckpoint(S,2))'));
  assert.equal(run("saveG(false,'iron_peer')"),true);
  run('S.tech[0]={}');
  assert.equal(run("loadG(false,'iron_peer')"),true);
  assert.equal(run("combatArmor(S.us.find(u=>u.k==='rocketCart'),'m')"),base+4);
 }
 assert.equal(checkpoints[0],checkpoints[1]);
});

test('packed and deployed armour, paid Workshop production and Mangudai counters stay distinct',()=>{
 const run=blacksmithArmorFixture(2);
 run(`S.civ[0]=5;addB(0,'tc',45,45,true);
  globalThis.shop=addB(0,'siege',20,20,true);
  globalThis.castle=addB(0,'castle',30,30,true);
  globalThis.cart=addU(0,'rocketCart',24,24);
  globalThis.archer=addU(1,'mgd',25,24);
  globalThis.cartDamage=()=>{cart.hp=100;dmgT(archer,cart);return 100-cart.hp};
  globalThis.ram=()=>{if(!train(shop,'ram'))return false;upB(shop,100);return S.us.filter(u=>u.k==='ram').length}`);
 assert.equal(run("train(shop,'rocketCart')"),false);
 assert.equal(run('ram()'),1);
 const damage=run('cartDamage()');
 assert.ok(damage>0);
 assert.equal(run("research(castle,'ut5p')"),true);
 run('upB(castle,61)');
 assert.equal(run('ram()'),2);
 assert.equal(run("S.us.filter(u=>u.k==='ram').every(u=>combatArmor(u,'m')===combatArmor({t:1,k:'ram'},'m')+4)"),true);
 assert.equal(run('cartDamage()'),damage);
 for(const k of siege)assert.equal(run(`civilizationUniqueUnitTargetBonus(archer,{k:'${k}',t:0})`),3,k);
 for(const packed of [true,false]){
  const target=`{k:'treb',t:0,trebPacked:${packed}}`;
  assert.equal(run(`combatArmor(${target},'m')`),packed?6:5);
  assert.equal(run(`combatArmor(${target},'p')`),packed?8:150);
 }
});

// The same medieval class applies to Celtic cadence and paid Furor Celtica.
test('Celtic siege cadence includes Rocket Carts but excludes ordinary Battle Elephants',()=>{
 const run=game();
 run('S.civ=[6,1]');
 for(const k of [...siege,'batele','petard']){
  const reload=t=>run(`baseAttackReload({k:'${k}',t:${t}})`);
  assert.equal(reload(0),reload(1)/(siege.includes(k)?1.25:1),k);
 }
});

test('Celtic Furor applies to Ballista Elephants and carts only among these acquired units',()=>{
 const run=game();
 run(`S.civ[0]=6;S.age[0]=3;globalThis.castle=addB(0,'castle',10,10,true);
  globalThis.kinds=['batele','ballistaEle','rocketCart'];
  globalThis.units=kinds.map((k,i)=>addU(0,k,20+i,20));
  globalThis.health=()=>units.map(u=>u.hp)`);
 const expected=Array.from(run('health()'),(hp,i)=>i?hp+Math.round(hp*.4):hp);
 assert.equal(run("research(castle,'ut6')"),true);
 assert.equal(run('S.res[0].f'),9250);
 assert.equal(run('S.res[0].g'),9550);
 run('upB(castle,51)');
 assert.deepEqual(Array.from(run('health()')),expected);
 assert.deepEqual(Array.from(run('kinds.map((k,i)=>addU(0,k,20+i,24).hp)')),expected);
 run('units[0].hp=350;S.us[3].hp=120');
 assert.equal(run("saveG(false,'celt_hp')"),true);
 assert.equal(run("loadG(false,'celt_hp')"),true);
 assert.deepEqual(Array.from(run("S.us.filter(u=>u.k==='batele').map(u=>u.hp)")),[250,120]);
});

test('Celtic AI distinguishes acquired Battle and Ballista Elephants',()=>{
 const run=researchScenario('castle',['ut6'],6);
 run("addU(1,'batele',20,20);plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("addU(1,'ballistaEle',21,20);plan()");
 assert.equal(run('producer.rs?.k'),'ut6');
});
