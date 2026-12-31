import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 const network=['network-sync','network-commands']
  .map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInContext(source+'\n'+network+'\nglobalThis.runSicilian=code=>eval(code);',sandbox);
 const run=sandbox.runSicilian;
 run("seedOv=341126;kingdoms=2;msz=0;startAge=3;startRes=3;startArmy=0;start();S.civ=[34,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.bar=addB(0,'bar',18,12,true);globalThis.castle=addB(0,'castle',30,12,true);globalThis.serj=addU(0,'serjeant',23.5,21.5);globalThis.vill=addU(0,'vil',26.5,21.5);");
 return run;
}
const asObject=(run,expression)=>JSON.parse(run('JSON.stringify('+expression+')'));

test('Sicilians append stable civilization ID 34 with Serjeant, Donjon, and three Castle upgrades',()=>{
 const run=fixture();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[34].n'),'Sicilians');
 assert.equal(run('CIV[33].n'),'Burgundians');
 assert.equal(run("civilizationBuildingAllowed('donjon',0)"),true);
 assert.equal(run("civilizationBuildingAllowed('donjon',1)"),false);
 assert.equal(run("trOf({k:'donjon',t:0}).includes('serjeant')"),true);
 assert.equal(run("trOf({k:'donjon',t:1}).includes('serjeant')"),false);
 assert.equal(run("trOf(castle).includes('serjeant')"),true);
 assert.equal(run("rsOf(castle).includes('ut34')"),true);
 assert.equal(run("rsOf(castle).includes('ut34p')"),true);
 assert.equal(run("rsOf(castle).includes('eliteSerjeant')"),true);
 assert.equal(run("rsOf({k:'castle',t:1}).includes('ut34p')"),false);
 const tree=asObject(run,'technologyTreeModel(0,S)');
 assert.equal(tree.buildings.find(b=>b.id==='donjon').units.find(u=>u.id==='serjeant').state,'available');
 assert.equal(asObject(run,'technologyTreeModel(1,S)').buildings.some(b=>b.id==='donjon'),false);
});

test('Donjon training obeys Feudal age, paid queue, completion and foreign-civilization restrictions',()=>{
 const run=fixture();
 run("globalThis.don=addB(0,'donjon',46,28,true)");
 run('S.age[0]=0');
 assert.equal(run("train(don,'serjeant')"),false);
 run('S.age[0]=1');
 const before=run('JSON.stringify(S.res[0])');
 assert.equal(run("train(don,'serjeant')"),true);
 assert.equal(run('S.res[0].f'),9940);
 assert.equal(run('S.res[0].g'),9965);
 assert.equal(run("cancelQ(don)"),true);
 assert.equal(run('JSON.stringify(S.res[0])'),before);
 assert.equal(run("train(don,'serjeant')"),true);
 const prior=run('S.us.length');
 run('upB(don,U.serjeant.t+0.1)');
 assert.equal(run('S.us.length'),prior+1);
 assert.equal(run('S.us.at(-1).k'),'serjeant');
 run("S.civ[0]=0;don.q=[]");
 assert.equal(run("train(don,'serjeant')"),false);
});

test('Serjeant build wheel allows Donjons only; villagers retain the complete build menu',()=>{
 const run=fixture();
 run('S.sel=[serj];openMenu()');
 assert.deepEqual(asObject(run,'menu.items.map(i=>i.l)'),['Donjon','Stop (go idle)']);
 assert.equal(run("selectedBuilders('donjon').length"),1);
 assert.equal(run('selectedBuilders().length'),0);
 assert.equal(run("bLock('donjon')"),'');
 run('S.sel=[vill];openMenu()');
 const names=asObject(run,'menu.items.map(i=>i.l)');
 assert.ok(names.includes('Donjon'));
 assert.ok(names.includes('House'));
 run('S.civ[0]=0');
 assert.equal(run("bLock('donjon')"),'Only Sicilians can construct a Donjon');
});

test('multiplayer unit menu exposes only the faction-safe Donjon builder and repair actions',()=>{
 const run=fixture();
 const options=asObject(run,'CK_GAME_COMMANDS.unitOptions(S,0,serj)');
 assert.ok(options.some(o=>o.type==='build'&&o.value==='donjon'&&o.targeted),'Serjeant is offered a real Donjon build command');
 assert.ok(options.some(o=>o.type==='repair'&&o.label.includes('Donjon')),'Serjeant can repair owned Donjons');
 assert.equal(options.some(o=>o.type==='build'&&o.value==='house'),false,'Serjeant cannot build houses');
 run('S.civ[0]=0');
 const foreign=asObject(run,'CK_GAME_COMMANDS.unitOptions(S,0,serj)');
 assert.equal(foreign.some(o=>o.type==='build'||o.type==='repair'),false,'non-Sicilian Serjeant cannot act as a builder');
});

test('authenticated commands allow Serjeant Donjons but reject other construction and foreign faction',()=>{
 const run=fixture();
 run("globalThis.sendBuild=(value,x,y,unit=serj,team=0)=>CK_GAME_COMMANDS.execute({type:'build',entities:[unit.netId],point:{x,y},value},team,2)");
 const funds=run('JSON.stringify(S.res[0])');
 assert.equal(run("sendBuild('house',24,24)"),false,'Serjeant cannot make ordinary houses');
 assert.equal(run('JSON.stringify(S.res[0])'),funds,'failed build does not spend resources');
 assert.equal(run("sendBuild('donjon',24,24)"),true,'Sicilian Serjeant may build a Donjon');
 assert.equal(run("S.bs.some(b=>b.k==='donjon'&&b.t===0&&!b.done)"),true);
 assert.equal(run('S.res[0].s'),9825);
 assert.equal(run("sendBuild('donjon',24,24)"),false,'blocked footprint rejects duplicates');
 run("S.civ[0]=0;serj.o='i';serj.tg=null");
 assert.equal(run("sendBuild('donjon',35,25)"),false,'foreign faction cannot use Serjeant build ability');
});

test('unit simulation advances legal Donjon construction but rejects other Serjeant building work',()=>{
 const run=fixture();
 run("globalThis.don=addB(0,'donjon',24,24,false);serj.x=23.5;serj.y=24.5;serj.o='b';serj.tg=don;serj.p=[]");
 const before=run('don.pr');
 run('upU(serj,2)');
 assert.ok(run('don.pr')>before,'living Serjeant performs actual construction work');
 run("globalThis.house=addB(0,'house',34,24,false);serj.o='b';serj.tg=house;serj.p=[]");
 run('upU(serj,0.5)');
 assert.equal(run('serj.o'),'i','Serjeant cannot use a forged order to construct a House');
 assert.equal(run('house.pr'),0);
});

test('First Crusade spawns real population-limited Serjeants only after Castle research',()=>{
 const run=fixture();
 run('S.age[0]=1');
 assert.equal(run("research(castle,'ut34')"),false);
 run('S.age[0]=2');
 const before=run("S.us.filter(u=>u.k==='serjeant'&&u.t===0).length");
 assert.equal(run("research(castle,'ut34')"),true);
 assert.equal(run("S.us.filter(u=>u.k==='serjeant'&&u.t===0).length"),before);
 run('upB(castle,TE.ut34.t+0.1)');
 assert.equal(run('S.tech[0].ut34'),1);
 assert.equal(run("S.us.filter(u=>u.k==='serjeant'&&u.t===0).length"),before+5);
 assert.equal(run("research(castle,'ut34')"),false);
});

test('Hauberk improves Knights only after research, Elite upgrade buffs Serjeants',()=>{
 const run=fixture();
 const melee=run("combatArmor({k:'knight',t:0},'m')");
 const pierce=run("combatArmor({k:'knight',t:0},'p')");
 run('S.age[0]=2');
 assert.equal(run("research(castle,'ut34p')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(castle,'ut34p')"),true);
 assert.equal(run("combatArmor({k:'knight',t:0},'p')"),pierce);
 run('upB(castle,TE.ut34p.t+0.1)');
 assert.equal(run("combatArmor({k:'knight',t:0},'m')"),melee+1);
 assert.equal(run("combatArmor({k:'knight',t:0},'p')"),pierce+2);
 assert.equal(run("combatArmor({k:'serjeant',t:0},'p')"),run("combatArmor({k:'serjeant',t:1},'p')"));
 run('S.civ[0]=0');
 assert.equal(run("combatArmor({k:'knight',t:0},'m')"),melee);
 run("S.civ[0]=34;castle.rs=null;S.res[0]={f:10000,w:10000,g:10000,s:10000}");
 const hp=run('mhp(serj)');
 assert.equal(run("research(castle,'eliteSerjeant')"),true);
 run('upB(castle,TE.eliteSerjeant.t+0.1)');
 assert.equal(run('serj.hp'),hp+15);
 assert.equal(run('mhp(serj)'),hp+15);
 assert.equal(run("S.tech[0].atkb.serjeant"),2);
});

test('same-build save reload retains Sicilian Donjons, Serjeants and research',()=>{
 const run=fixture();
 run("globalThis.don=addB(0,'donjon',44,28,true);S.tech[0].ut34p=1;S.tech[0].hauberk=1");
 assert.equal(run("saveG(false,'sicilian_current_build')"),true);
 run('S.civ[0]=0;S.tech[0]={};S.us=[];S.bs=[]');
 assert.equal(run("loadG(false,'sicilian_current_build')"),true);
 assert.equal(run('S.civ[0]'),34);
 assert.equal(run("S.us.some(u=>u.k==='serjeant'&&u.t===0)"),true);
 assert.equal(run("S.bs.some(b=>b.k==='donjon'&&b.t===0)"),true);
 assert.equal(run("combatArmor({k:'knight',t:0},'p')"),run("combatArmor({k:'knight',t:1},'p')")+2);
});

test('Sicilian construction stacks with Crane and leaves ordinary buildings unchanged',()=>{
 const run=fixture();
 for(const [kind,rate] of [['tc',2],['castle',1.5],['donjon',1.5],['tower',1.5],['wall',1.5],['house',1]]){
  for(const crane of [0,1]){
   const progress=run(`(()=>{
    S.tech[0].crane=${crane};
    const b=addB(0,'${kind}',40,40,false),before=b.pr;
    Object.assign(vill,{x:39.5,y:40.5,o:'b',tg:b,p:[]});
    upU(vill,1);
    S.bs.splice(S.bs.indexOf(b),1);
    return b.pr-before;
   })()`);
   assert.ok(Math.abs(progress-rate*(crane?1.2:1))<1e-8,kind+' '+progress);
  }
 }
});

test('Sicilian farms scale only researched food and round the combined gain once',()=>{
 const run=fixture();
 assert.equal(run('farmFood(0)'),175);
 assert.equal(run('S.tech[0].coll=1;farmFood(0)'),344);
 assert.equal(run('S.tech[0].plow=1;farmFood(0)'),625);
 assert.equal(run('S.tech[0].crop=1;farmFood(0)'),1019);
 assert.equal(run('S.tech[1]={...S.tech[0]};farmFood(1)'),550);
});

test('Sicilian transport price and vision follow the supplied alliances without stacking',()=>{
 const run=fixture();
 assert.equal(run("unitTrainingCost(0,'trn').w"),63);
 const base=run("unitSight({k:'trn',t:1})");
 run("globalThis.preview={...S,civ:[34,0,34],dip:createDiplomacy(3)};preview.dip[1][0]=preview.dip[1][2]='ally'");
 const price=()=>run("unitTrainingCost(1,'trn',preview.civ,preview.tech,preview.age,preview.dip).w");
 const sight=()=>run("unitSight({k:'trn',t:1},preview)");
 assert.equal(price(),63);
 assert.equal(sight(),base+5);
 run('preview.civ[1]=27');
 assert.equal(price(),63);
 run("preview.civ[1]=0;preview.dip[1][0]='enemy';preview.dip[1][2]='neutral'");
 assert.equal(price(),125);
 assert.equal(sight(),base);
});

test('ending an alliance restores transport prices and refunds only the wood paid',()=>{
 const run=fixture();
 run("S.civ=[0,34];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');globalThis.port=addB(0,'dock',44,44,true)");
 const wood=run('S.res[0].w');
 assert.equal(run("train(port,'trn')"),true);
 assert.equal(run('S.res[0].w'),wood-63);
 run("setDiplomacy(0,1,'enemy')");
 assert.equal(run("unitTrainingCost(0,'trn').w"),125);
 assert.equal(run('cancelQ(port)'),true);
 assert.equal(run('S.res[0].w'),wood);
});

test('each farm upgrade preserves harvested food and leaves neighbouring enemy farms alone',()=>{
 for(const civ of [34,1]){
  const run=fixture();
  run(`S.civ[0]=${civ};globalThis.mill=addB(0,'mill',40,40,true);
   globalThis.farm=addN('f',44,44,135,1);Object.assign(farm,{fm:true,t:0});
   globalThis.enemyFarm=addN('f',48,44,135,1);Object.assign(enemyFarm,{fm:true,t:1})`);
  for(const [key,normal,sicilian] of [['coll',250,344],['plow',375,625],['crop',550,1019]]){
   assert.equal(run(`research(mill,'${key}')`),true,key);
   run('upB(mill,mill.rs.t+0.1)');
   const total=civ===34?sicilian:normal;
   assert.equal(run('farmFood(0)'),total);
   assert.equal(run('farm.amt'),total-40);
   assert.equal(run('enemyFarm.amt'),135);
  }
 }
});

test('First Crusade adds four conversion intervals only for its owner and stacks with Faith',()=>{
 const run=fixture();
 assert.deepEqual(asObject(run,'conversionWindow(serj)'),{min:5,max:9});
 assert.equal(run("research(castle,'ut34')"),true);
 run('upB(castle,TE.ut34.t+.1)');
 assert.deepEqual(asObject(run,'conversionWindow(serj)'),{min:9,max:13});
 run('S.tech[0].faith=1');
 assert.deepEqual(asObject(run,'conversionWindow(serj)'),{min:13,max:17});
 assert.deepEqual(asObject(run,"conversionWindow({k:'mil',t:1})"),{min:5,max:9});
});

test('Sicilian soldiers resist 40 percent of counters while ordinary attacks stay unchanged',()=>{
 const run=fixture();
 run("globalThis.kn=addU(0,'knight',42,42);globalThis.sp=addU(1,'spear',43,42);globalThis.man=addU(1,'mil',43,42)");
 const hit=(id,attacker)=>run(`S.civ[0]=${id};kn.hp=500;dmgT(${attacker},kn);500-kn.hp`);
 assert.equal(hit(0,'man'),hit(34,'man'));
 const bonus=run("factionCounterBonus(sp,kn,spearLineBonus(sp,kn))");
 assert.ok(bonus>0);
 assert.ok(Math.abs(hit(0,'sp')-hit(34,'sp')-.4*bonus)<1e-8);
});

test('Founding Donjons unlock military buildings and activate arrows only in Feudal',()=>{
 const run=fixture();
 run("S.age[0]=0;bar.hp=0");
 assert.equal(run("buildingUnlock('donjon',0,S).state"),'available');
 assert.equal(run("buildingUnlock('donjon',1,S).state"),'locked');
 assert.deepEqual(asObject(run,'B.donjon.cost'),{w:50,s:175});
 run("globalThis.don=addB(0,'donjon',44,44,true);addU(1,'mil',48,45);don.cd=0;upB(don,1)");
 assert.equal(run('S.pj.length'),0);
 assert.equal(run("buildingUnlock('rng',0,S).state"),'locked');
 run('S.age[0]=1;upB(don,1)');
 assert.equal(run('S.pj.length'),1);
 for(const k of ['rng','stable']){
  assert.equal(run(`buildingUnlock('${k}',0,S).state`),'available');
 }
 run('don.hp=0');
 assert.equal(run("buildingUnlock('stable',0,S).state"),'locked');
});
