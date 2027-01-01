import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const browserSource=['network-sync','network-commands','network-unit-projection']
 .map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');

function fixture(civ=29){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+browserSource+'\nglobalThis.lastKhansEval=code=>eval(code)',sandbox);
 const run=sandbox.lastKhansEval;
 run("seedOv=311126;kingdoms=2;startAge=3;startRes=3;start();S.civ=["+civ+",0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.pj=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);S.res[0]={f:10000,w:10000,g:10000,s:10000};S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.castle=addB(0,'castle',10,12,true);globalThis.stable=addB(0,'stable',20,12,true);globalThis.bar=addB(0,'bar',29,12,true);globalThis.range=addB(0,'rng',38,12,true);globalThis.krepost=addB(0,'krepost',46,12,true);globalThis.allyCastle=addB(1,'castle',10,30,true)");
 return run;
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('32 appended factions preserve old IDs, have independent paid Castle lines and Elite upgrades',()=>{
 const run=fixture();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[28].n'),'Vietnamese');
 for(const [id,name,kind] of [[29,'Bulgarians','konnik'],[30,'Tatars','keshik'],[31,'Cumans','kipchak']]){
  assert.equal(run('CIV['+id+'].n'),name);
  assert.equal(run('CIV['+id+'].uu'),kind);
  for(const k of ['ut'+id,'ut'+id+'p', 'elite'+({29:'Konnik',30:'Keshik',31:'Kipchak'}[id])]){
   assert.ok(run('TE['+JSON.stringify(k)+'].t')>0);
   assert.ok(Object.values(json(run,'TE['+JSON.stringify(k)+'].cost')).some(v=>v>0));
  }
  run('S.civ[0]='+id);
  assert.equal(run("trOf(castle).includes("+JSON.stringify(kind)+")"),true);
  assert.equal(run("rsOf(castle).includes('ut"+id+"p')"),true);
 }
 run('S.civ[0]=0');
 assert.equal(run("trOf(castle).includes('konnik')"),false);
 assert.equal(run("rsOf(castle).includes('ut29')"),false);
});

test('Imperial Tatar Siege Workshops train Flaming Camels before Timurid Siegecraft',()=>{
 const run=fixture(29);
 for(const id of [0,2,29,30,31]){
  run('S.civ[0]='+id);
  assert.equal(run("trOf(stable).includes('steppe')"),[2,30,31].includes(id));
 }
 run(`S.civ[0]=30;S.age[0]=2;globalThis.siege=addB(0,'siege',27,24,true);
  globalThis.foreignSiege=addB(1,'siege',32,24,true);
  globalThis.trainCamel=()=>CK_GAME_COMMANDS.execute({type:'train',entities:[siege.netId],value:'flamecamel'},0,2)`);
 assert.equal(run("unitTrainingUnlock(siege,'flamecamel').state"),'locked');
 assert.equal(run('trainCamel()'),false);
 assert.equal(run("research(castle,'ut30p')"),false);
 run('S.age[0]=3');
 assert.equal(run("train(castle,'flamecamel')"),false);
 assert.equal(run("train(foreignSiege,'flamecamel')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,siege).find(o=>o.value==='flamecamel').locked"),'');
 assert.equal(run('trainCamel()'),true);
 assert.equal(run('S.tech[0].ut30p'),undefined);
 assert.deepEqual(json(run,'siege.q[0].paidCost'),{f:75,g:30});
 assert.equal(run('siege.q[0].t'),30);
 run('upB(siege,29)');
 assert.equal(run("S.us.some(u=>u.k==='flamecamel')"),false);
 run('upB(siege,1)');
 assert.equal(run("S.us.find(u=>u.k==='flamecamel').hp"),55);
});

test('A legacy paid Castle queue can finish after reload without opening new Camel orders',()=>{
 const run=fixture(30);
 run(`S.nodes=[];S.tech[0].ut30p=1;castle.q=[{k:'flamecamel',t:1,paidCost:{f:75,g:30}}]`);
 assert.equal(run("saveG(false,'old-camel-queue')&&loadG(false,'old-camel-queue')"),true);
 run("globalThis.reloaded=S.bs.find(b=>b.t===0&&b.k==='castle');upB(reloaded,1)");
 assert.equal(run("S.us.some(u=>u.k==='flamecamel')"),true);
 assert.equal(run("train(reloaded,'flamecamel')"),false);
});

test('The Krepost is built for stone and shares Bulgarian Konnik production and Elite research',()=>{
 const run=fixture(29);
 run(`S.nodes=[];popLimit=200;S.age[0]=1;globalThis.worker=addU(0,'vil',33.5,32.5);
  globalThis.buildKrepost=()=>CK_GAME_COMMANDS.execute({type:'build',value:'krepost',
   entities:[worker.netId],point:{x:34,y:31}},0,2)`);
 assert.equal(run("civilizationBuildingAllowed('krepost',1)"),false);
 assert.equal(run('buildKrepost()'),false);
 run('S.age[0]=2;S.res[0].s=350');
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildOptions(S,0).flat().find(option=>option.value==='krepost').cost"),{s:350});
 assert.equal(run('buildKrepost()'),true);
 assert.equal(run('S.res[0].s'),0);
 assert.equal(run('S.res[0].w'),10000);
 assert.equal(run('worker.tg.mh'),2600);
 const capacity=run('capOf(0)');
 run(`worker.tg.pr=B.krepost.bt-.5;upU(worker,1)`);
 assert.equal(run('worker.tg.done'),true);
 assert.equal(run('capOf(0)'),capacity+20);
 assert.equal(run('civilizationGarrisonCapacity(krepost)'),20);
 assert.equal(run("research(krepost,'eliteKonnik')"),false);
 assert.equal(run("train(krepost,'konnik')"),true);
 assert.equal(run('krepost.q[0].t'),16);
 assert.equal(run('S.res[0].f'),9940);
 assert.equal(run('S.res[0].g'),9930);
 run('upB(krepost,16)');
 assert.equal(run("S.us.find(u=>u.k==='konnik').hp"),100);
 run(`globalThis.mounted=S.us.find(u=>u.k==='konnik');mounted.hp=90;
  globalThis.foot=addU(0,'footkonnik',45,27);foot.hp=40;
  S.age[0]=3`);
 assert.equal(run("research(krepost,'eliteKonnik')"),true);
 assert.equal(run('krepost.rs.t'),70);
 assert.equal(run("research(castle,'eliteKonnik')"),false);
 run('upB(krepost,70)');
 assert.equal(run('mounted.hp'),110);
 assert.equal(run('mhp(mounted)'),120);
 assert.equal(run('foot.hp'),45);
 assert.equal(run('mhp(foot)'),50);
 assert.equal(run('U.konnik.dmg+S.tech[0].atkb.konnik'),14);
 assert.equal(run('U.footkonnik.dmg+S.tech[0].atkb.footkonnik'),13);
 assert.deepEqual(json(run,"[combatArmor(mounted,'m'),combatArmor(mounted,'p'),combatArmor(foot,'m'),combatArmor(foot,'p')]"),[2,2,2,2]);
 assert.equal(run("train(krepost,'konnik')"),true);
 assert.equal(run('krepost.q[0].t'),16);
 run('S.tech[0].cons=1;upB(krepost,12)');
 assert.equal(run("S.us.filter(u=>u.k==='konnik').at(-1).hp"),120);
 run('S.civ[0]=30');
 assert.equal(run("trOf(krepost).includes('konnik')"),false);
 assert.equal(run("rsOf(krepost).includes('eliteKonnik')"),false);
 assert.equal(run("technologyTreeModel(0,S).buildings.some(b=>b.id==='krepost')"),false);
});

test('Bulgarians research Stirrups and Bagains for actual cavalry speed and infantry protection',()=>{
 const run=fixture(29);
 const before=run("attackReload({k:'konnik',t:0})");
 const enemy=run("attackReload({k:'konnik',t:1})");
 assert.equal(before,enemy);
 const unaffected=json(run,"['footkonnik','cavarch'].map(k=>attackReload({k,t:0}))");
 assert.equal(run("research(castle,'ut29')"),true);
 assert.equal(run('S.res[0].f'),9600);
 assert.equal(run('S.res[0].g'),9800);
 run('upB(castle,34)');
 assert.equal(run("attackReload({k:'konnik',t:0})"),before);
 run('upB(castle,1)');
 assert.ok(Math.abs(run("attackReload({k:'konnik',t:0})")-1.8)<1e-9);
 for(const k of ['scout','knight'])
  assert.equal(run(`attackReload({k:'${k}',t:0})`),run(`attackReload({k:'${k}',t:1})`)*.75);
 assert.deepEqual(json(run,"['footkonnik','cavarch'].map(k=>attackReload({k,t:0}))"),unaffected);
 assert.equal(run("attackReload({k:'konnik',t:1})"),enemy);
 run(`globalThis.target=addU(0,'mil',23,26);globalThis.attacker=addU(1,'knight',24,26);
  globalThis.meleeDamage=()=>{target.hp=40;dmgT(attacker,target);return 40-target.hp}`);
 const armor=run("combatArmor({k:'mil',t:0},'m')");
 const baseDamage=run('meleeDamage()');
 assert.equal(run("research(castle,'ut29p')"),true);
 run('upB(castle,39)');
 assert.equal(run("combatArmor({k:'mil',t:0},'m')"),armor);
 run('upB(castle,1)');
 assert.equal(run("combatArmor({k:'mil',t:0},'m')"),armor+5);
 assert.equal(run('meleeDamage()'),baseDamage-5);
 assert.equal(run("combatArmor({k:'spear',t:0},'m')"),run("combatArmor({k:'spear',t:1},'m')"));
 assert.equal(run("combatArmor({k:'mil',t:1},'m')"),armor);
 assert.equal(run("combatArmor({k:'mil',t:0},'p')"),run("combatArmor({k:'mil',t:1},'p')"));
});

test('Bulgarian age-ups promote wounded, queued and newly trained Militia without another payment',()=>{
 const run=fixture();
 run(`S.age[0]=0;S.nodes=[];S.vs.fill(1);popLimit=200;
  globalThis.tc=addB(0,'tc',14,30,true);addB(0,'mill',19,30,true);
  addB(0,'siege',23,30,true);addB(0,'univ',28,30,true);
  globalThis.veteran=addU(0,'mil',28,17);veteran.hp=30;
  addU(1,'mil',29,17);train(bar,'mil')`);
 for(const [age,key,name,gain,attack] of [
  [1,'man','Man-at-Arms',5,6],[2,'longs','Long Swordsman',20,9],[3,'twohand','Two-Handed Swordsman',25,12]
 ]){
  const cost=json(run,`AG[${age}].cost`);
  const before=json(run,'S.res[0]');
  assert.equal(run(`research(tc,'age')`),true);
  run(`upB(tc,AG[${age}].t)`);
  assert.equal(run(`S.tech[0].${key}`),1);
  assert.equal(run(`unitName('mil',0)`),name);
  assert.equal(run('veteran.hp'),30+gain);
  assert.equal(run('veteran.hp===mhp(veteran)-10'),true);
  assert.equal(run('U.mil.dmg+researchedUnitAttackBonus(veteran.k,veteran.t,S.tech[0])'),attack);
  for(const resource of Object.keys(before))
   assert.equal(run(`S.res[0].${resource}`),before[resource]-(cost[resource]||0));
 }
 assert.equal(run("rsOf(bar).includes('champ')"),false);
 assert.deepEqual(json(run,"researchCost(bar,'twohand')"),{});
 assert.equal(run("unitName('mil',1)"),'Militia');
 run(`upB(bar,21)`);
 assert.equal(run('S.us.find(u=>u.t===0&&u!==veteran).hp'),65);
 assert.equal(run('CK_UNIT_PROJECTION.project(S,0,W,H).units.find(u=>u.id===veteran.netId).label'),'Two-Handed Swordsman');
 assert.equal(run("saveG(false,'bulgarian-militia')&&loadG(false,'bulgarian-militia')"),true);
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run("unitMaxHealth('mil',0)"),65);
});
test('Bulgarian advanced starts grant the appropriate free Militia rank',()=>{
 const run=fixture();
 for(const [age,expected] of [[0,'Militia'],[1,'Man-at-Arms'],[2,'Long Swordsman'],[3,'Two-Handed Swordsman']]){
  run(`civ=29;aiCiv=0;seedOv=311126;startAge=${age};startRes=0;startArmy=0;start()`);
  assert.equal(run("unitName('mil',0)"),expected);
  assert.equal(run("unitName('mil',1)"),'Militia');
  assert.equal(run('S.res[0].f'),200);
 }
});
test('Bulgarian economy prices match the tech tree and authoritative build and research orders',()=>{
 const run=fixture();
 run(`globalThis.smith=addB(0,'smith',16,24,true);globalThis.siege=addB(0,'siege',24,24,true);
  globalThis.worker=addU(0,'vil',33.5,32.5);S.tech[0].armI2=1;
  globalThis.order=(type,entity,value,point)=>CK_GAME_COMMANDS.execute({type,entities:[entity.netId],value,...(point?{point}:{})},0,2)`);
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,smith).find(o=>o.value==='armI3').cost"),{f:150,g:150});
 assert.deepEqual(json(run,"researchCost({...smith,t:1},'armI3')"),{f:300,g:150});
 assert.deepEqual(json(run,"researchCost(castle,'ut29p')"),{f:900,g:450});
 assert.equal(run("order('research',smith,'armI3')"),true);
 assert.equal(run('S.res[0].f'),9850);
 assert.equal(run('S.res[0].g'),9850);
 run('upB(smith,10)');
 assert.equal(run('smith.rs.t'),52);
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,siege).find(o=>o.value==='cappedRam').cost"),{f:150});
 assert.equal(run("order('research',siege,'cappedRam')"),true);
 assert.equal(run('S.res[0].f'),9700);
 assert.deepEqual(json(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='tc').cost"),{w:275,s:50});
 assert.deepEqual(json(run,"civilizationBuildingCost('tc',1)"),{w:275,s:100});
 run('S.res[0].s=49');
 assert.equal(run("order('build',worker,'tc',{x:34,y:31})"),false);
 assert.equal(run('S.res[0].w'),10000);
 run('S.res[0].s=50');
 assert.equal(run("order('build',worker,'tc',{x:34,y:31})"),true);
 assert.equal(run('S.res[0].s'),0);
 assert.equal(run('S.res[0].w'),9725);
 assert.equal(run("worker.tg?.k"),'tc');
});

test('Konnik dismount reserves its population and survives save, replay and duplicate lethal hits',()=>{
 const run=fixture(29);
 run(`S.nodes=[];popLimit=10;
  for(let i=0;i<9;i++)addU(0,'mil',24+i,37);
  globalThis.mounted=addU(0,'konnik',22,28);globalThis.foeUnit=addU(1,'mil',23,28);
  globalThis.enemy=addU(1,'knight',22.5,28);mounted.tg=foeUnit;mounted.o='a';mounted.hp=1;
  dmgT(enemy,mounted);dmgT(enemy,mounted)`);
 assert.equal(run('mounted.dead'),1);
 assert.equal(run("S.us.some(u=>u.k==='footkonnik')"),false);
 assert.equal(run('S.konnikDismounts.length'),1);
 assert.equal(run('livePopulation(0)'),10);
 assert.equal(run("train(krepost,'konnik')"),false);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run('S.konnikDismounts[0].at-=.1');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('S.konnikDismounts[0].at=S.t+3;compactPositive(S.us,"hp")');
 assert.equal(run("saveG(false,'dismount')&&loadG(false,'dismount')"),true);
 run('S.t+=2.99;tickKonnikDismounts()');
 assert.equal(run("S.us.some(u=>u.k==='footkonnik')"),false);
 run('S.humanTeams=[0,1];step(.01);tickKonnikDismounts()');
 assert.equal(run("S.us.filter(u=>u.k==='footkonnik').length"),1);
 assert.equal(run("S.us.find(u=>u.k==='footkonnik').tg?.k"),'mil');
 assert.equal(run("S.us.find(u=>u.k==='footkonnik').hp"),45);
 assert.equal(run('livePopulation(0)'),10);
 assert.equal(run('S.konnikDismounts.length'),0);
});

test('Tatars get two herdable sheep from each completed Castle Age Town Centre',()=>{
 const run=fixture(30);
 run(`civ=30;aiCiv=0;seedOv=311126;startAge=2;start();globalThis.sheepCount=()=>S.nodes.filter(n=>n.herdable===1).length`);
 assert.equal(run('sheepCount()'),16,'ordinary owned and neutral sheep per kingdom, no Castle Age construction bonus for initial centres');
 run(`S.nodes=[];S.bs=[];S.us=[];S.nd.fill(null);S.g.fill(0);S.wt.fill(0);
  globalThis.worker=addU(0,'vil',29.5,31.5);
  globalThis.finish=(team,x,age)=>{
   S.age[team]=age;
   const b=addB(team,'tc',x,30,false);
   b.pr=B.tc.bt-.25;worker.t=team;worker.x=x-.5;worker.o='b';worker.tg=b;
   upU(worker,1);
   return b.done;
  }`);
 assert.equal(run('finish(0,30,1)'),true);
 assert.equal(run('sheepCount()'),0);
 assert.equal(run('finish(1,37,2)'),true);
 assert.equal(run('sheepCount()'),0);
 assert.equal(run('finish(0,44,2)'),true);
 assert.equal(run('sheepCount()'),2);
 assert.equal(run('finish(0,51,3)'),true);
 assert.equal(run('sheepCount()'),4);
 run('upU(worker,1)');
 assert.equal(run('sheepCount()'),4);
});
test('Tatar livestock gains half its remaining food once while gathering and through reload',()=>{
 const run=fixture(30);
 run(`S.nodes=[];globalThis.sheep=addN('f',27,29,100);
  sheep.herdable=1;sheep.an=1;globalThis.deer=addN('f',32,29,100);deer.an=1;
  globalThis.worker=addU(0,'vil',26.5,29.5);
  globalThis.harvest=(worker,node)=>{
   worker.o='g';worker.tg=node;worker.ct='f';worker.ret=0;worker.car=0;
   upU(worker,1);return node.amt+worker.car;
  }`);
 assert.ok(Math.abs(run('harvest(worker,sheep)')-150)<1e-9);
 const left=run('sheep.amt');
 assert.ok(Math.abs(run('harvest(worker,sheep)')-left)<1e-9);
 assert.equal(run('sheep.tatarFoodBonus'),1);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run('delete sheep.tatarFoodBonus');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('sheep.tatarFoodBonus=1;worker.x=31.5');
 assert.ok(Math.abs(run('harvest(worker,deer)')-100)<1e-9);
 assert.equal(run("saveG(false,'tatar-livestock')&&loadG(false,'tatar-livestock')"),true);
 run(`globalThis.savedSheep=S.nodes.find(n=>n.herdable===1);
  globalThis.savedWorker=S.us.find(u=>u.k==='vil'&&u.t===0);savedWorker.x=26.5`);
 assert.equal(run('savedSheep.tatarFoodBonus'),1);
 const savedFood=run('savedSheep.amt');
 assert.ok(Math.abs(run('harvest(savedWorker,savedSheep)')-savedFood)<1e-9);
});
test('Tatar age advances grant Thumb Ring then Parthian Tactics and apply their live effects',()=>{
 const run=fixture(30);
 run(`S.age[0]=1;globalThis.tc=addB(0,'tc',15,23,true);
  addB(0,'siege',20,23,true);addB(0,'univ',25,23,true);
  globalThis.archer=addU(0,'cavarch',22,35);globalThis.pike=addU(1,'spear',25,35);
  globalThis.hitPike=()=>{pike.hp=100;dmgT(archer,pike);return 100-pike.hp};
  S.el.fill(0)`);
 assert.equal(run("research(range,'thumb')"),false);
 const beforeReload=run('attackReload(archer)');
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[2].t)');
 assert.equal(run('S.tech[0].thumb'),1);
 assert.equal(run('S.tech[0].parthianTactics'),undefined);
 assert.equal(run('rangedAccuracy(archer)'),1);
 assert.ok(run('attackReload(archer)')<beforeReload);
 const beforeDamage=run('hitPike()');
 const armour=json(run,"[combatArmor(archer,'m'),combatArmor(archer,'p')]");
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[3].t)');
 assert.equal(run('S.tech[0].parthianTactics'),1);
 assert.equal(run('S.tech[1].parthianTactics'),undefined);
 assert.deepEqual(json(run,"[combatArmor(archer,'m'),combatArmor(archer,'p')]"),[armour[0]+1,armour[1]+2]);
 assert.equal(run('hitPike()'),beforeDamage+2);
 assert.deepEqual(json(run,"researchCost(range,'parthianTactics')"),{});
 assert.deepEqual(json(run,"researchCost(range,'parthianTactics',[31,0])"),{f:200,g:250});
 assert.equal(run("rsOf(range,[31,0]).includes('parthianTactics')"),true);
 assert.equal(run("rsOf(range,[0,0]).includes('parthianTactics')"),false);
 assert.equal(run("researchEffectiveAge(range,'parthianTactics',[4,0])"),2);
});
test('Tatar units deal 25 percent more damage downhill, including from the ranged launch tile',()=>{
 const run=fixture(30);
 run(`S.el.fill(0);S.tech[0].thumb=1;globalThis.archer=addU(0,'cavarch',24,36);
  globalThis.knight=addU(0,'knight',26,36);globalThis.pike=addU(1,'spear',27,36);
  globalThis.hitFrom=(unit,shot)=>{pike.hp=100;
   if(shot){launchProjectile(unit,pike);unit.x=23;pjs(20);unit.x=24}
   else dmgT(unit,pike);
   return 100-pike.hp
  }`);
 const base=run('hitFrom(knight)'),arrow=run('hitFrom(archer,true)');
 run('S.el[36*W+26]=1;S.el[36*W+24]=1');
 assert.ok(Math.abs(run('hitFrom(knight)')-base*1.25)<1e-9);
 assert.ok(Math.abs(run('hitFrom(archer,true)')-arrow*1.25)<1e-9);
 run('S.el[36*W+27]=1');
 assert.equal(run('hitFrom(knight)'),base);
 run('S.el[36*W+27]=2');
 assert.equal(run('hitFrom(knight)'),base);
 run('S.el[36*W+27]=0;S.civ[0]=0');
 assert.equal(run('hitFrom(knight)'),base);
});
test('Tatar mounted-archer sight is shared by allies in the projected world without stacking',()=>{
 const run=fixture(30);
 run(`S.us=[];S.bs=[];globalThis.rider=addU(1,'cavarch',30.5,30.5);
  globalThis.archer=addU(1,'arc',30.5,30.5)`);
 const base=run('unitSight(rider)'),foot=run('unitSight(archer)');
 const cell=run(`30*W+30+unitSight(rider)+1`);
 assert.equal(run(`CK_GAME_COMMANDS.visibility(S,1,W,H)[${cell}]`),0);
 run(`S.dip[0][1]=S.dip[1][0]='ally'`);
 assert.equal(run('unitSight(rider)'),base+2);
 assert.equal(run('unitSight(archer)'),foot);
 assert.equal(run(`CK_GAME_COMMANDS.visibility(S,1,W,H)[${cell}]`),1);
 assert.equal(run('unitSight(rider,{...S,civ:[30,30]})'),base+2);
 assert.equal(run('unitSight(rider,{...S,civ:[0,0]})'),base);
 run(`S.dip[0][1]=S.dip[1][0]='neutral'`);
 assert.equal(run('unitSight(rider)'),base);
});

test('Castle Keshiks use the current production and Elite stat ledger',()=>{
 const run=fixture(30);
 assert.equal(run("train(castle,'keshik')"),true);
 assert.deepEqual(json(run,'castle.q[0].paidCost'),{f:60,g:40});
 assert.equal(run('castle.q[0].t'),17);
 run("upB(castle,17);globalThis.rider=S.us.find(u=>u.k==='keshik');rider.hp=111");
 assert.equal(run('mhp(rider)'),120);
 assert.equal(run('unitSpeed(rider)'),1.4);
 assert.equal(run("research(castle,'eliteKeshik')"),true);
 assert.equal(run('castle.rs.t'),40);
 assert.equal(run('S.res[0].f'),9240);
 assert.equal(run('S.res[0].g'),9360);
 run('upB(castle,40)');
 assert.equal(run('rider.hp'),136);
 assert.equal(run('mhp(rider)'),145);
 assert.equal(run("combatArmor(rider,'p')"),3);
 assert.equal(run('U.keshik.dmg+researchedUnitAttackBonus(rider.k,rider.t,S.tech[0])'),11);
 assert.equal(run("train(castle,'keshik')"),true);
 assert.equal(run('castle.q[0].t'),15);
 run('upB(castle,15)');
 assert.equal(run("S.us.findLast(u=>u.k==='keshik').hp"),145);
});
test('Tatar Keshik gold tracks time fighting live hostile units and persists through reload',()=>{
 const run=fixture(30);
 run(`S.nodes=[];globalThis.rider=addU(0,'keshik',22,28);
  globalThis.target=addU(1,'knight',22.8,28);target.hp=500;
  rider.o='a';rider.tg=target;S.res[0].g=0`);
 run('dmgT(rider,target)');
 assert.equal(run('S.res[0].g'),0);
 run('upU(rider,.5);upU(rider,.5)');
 assert.ok(Math.abs(run('S.res[0].g')-.3625)<1e-9);
 run('S.dip[0][1]=S.dip[1][0]="ally";upU(rider,.5)');
 assert.ok(Math.abs(run('S.res[0].g')-.3625)<1e-9);
 run(`S.dip[0][1]=S.dip[1][0]='enemy';
  globalThis.wall=addB(1,'house',22,29,true);rider.o='a';rider.tg=wall;rider.ac=2;upU(rider,.5);
  rider.o='a';rider.tg=target`);
 assert.ok(Math.abs(run('S.res[0].g')-.3625)<1e-9);
 assert.equal(run("saveG(false,'keshik-rate')&&loadG(false,'keshik-rate')"),true);
 run("globalThis.reloaded=S.us.find(u=>u.k==='keshik');upU(reloaded,1)");
 assert.ok(Math.abs(run('S.res[0].g')-.725)<1e-9);
 run('S.civ[0]=0;upU(reloaded,1)');
 assert.ok(Math.abs(run('S.res[0].g')-.725)<1e-9);
});

test('Silk Armor protects eligible cavalry and Timurid Siegecraft extends deployed Trebuchets',()=>{
 const run=fixture(30);
 const armor=k=>json(run,`[combatArmor({k:'${k}',t:0},'m'),combatArmor({k:'${k}',t:0},'p')]`);
 const eligible=['scout','winged','steppe','cavarch','kipchak','mgd','eled','wagon','ratha'];
 const other=['keshik','knight','conq','rathaM','arc'];
 const before=new Map([...eligible,...other].map(k=>[k,armor(k)]));
 const range=run("attackRange({k:'treb',t:0,trebPacked:false})");
 assert.equal(run("research(castle,'ut30')"),true);
 run('upB(castle,40)');
 for(const k of eligible)assert.deepEqual(armor(k),before.get(k).map(a=>a+1),k);
 for(const k of other)assert.deepEqual(armor(k),before.get(k),k);
 assert.equal(run("combatArmor({k:'steppe',t:1},'p')"),before.get('steppe')[1]);
 assert.equal(run("research(castle,'ut30p')"),true);
 run('upB(castle,49)');
 assert.equal(run("attackRange({k:'treb',t:0,trebPacked:false})"),range);
 run('upB(castle,1)');
 assert.equal(run("attackRange({k:'treb',t:0,trebPacked:false})"),range+2);
 assert.equal(run("attackRange({k:'treb',t:1,trebPacked:false})"),range);
});

test('Flaming Camels resolve each hostile blast victim once with the correct target bonus',()=>{
 const run=fixture(30);
 run(`S.el.fill(0);globalThis.bomber=addU(0,'flamecamel',30,30);
  globalThis.target=addB(1,'house',31,30,true);target.hp=500;
  globalThis.cavalry=addU(1,'knight',30.9,30);cavalry.hp=500;
  globalThis.elephant=addU(1,'batele',30,31);elephant.hp=500;
  globalThis.siege=addU(1,'ram',30,31.5);siege.hp=500;
  globalThis.outside=addU(1,'scout',32.1,30);
  globalThis.friend=addU(0,'scout',31,31);bomber.o='a';bomber.tg=target`);
 const expected=json(run,"[target,cavalry,elephant,siege].map((victim,i)=>20-combatArmor(victim,'m')+[200,50,130,25][i])");
 const outside=run('outside.hp'),friendly=run('friend.hp');
 assert.equal(run('detonateFlamingCamel(bomber)'),true);
 assert.equal(run('bomber.dead'),1);
 assert.deepEqual(json(run,'[target,cavalry,elephant,siege].map(victim=>500-victim.hp)'),expected);
 assert.equal(run('outside.hp'),outside);
 assert.equal(run('friend.hp'),friendly);
 assert.equal(run('detonateFlamingCamel(bomber)'),false);
});

test('Cuman Feudal Town Centre foundations reserve the extra slot and preserve their build time',()=>{
 const run=fixture(31);
 run(`S.vp.autoFarms=false;S.nodes=[];S.age[0]=1;S.age[1]=1;
  addB(0,'tc',15,25,true);globalThis.worker=addU(0,'vil',33.5,32.5);
  globalThis.buildAt=(kind,x,y)=>CK_GAME_COMMANDS.execute({type:'build',value:kind,
   entities:[worker.netId],point:{x,y}},0,2)`);
 assert.equal(run("buildingUnlock('tc',1,S).state"),'locked');
 assert.equal(run("buildAt('tc',34,31)"),true);
 assert.equal(run('worker.tg.buildTime'),270);
 assert.equal(run("buildingUnlock('tc',0,S).reason"),'Feudal Town Centre limit reached');
 assert.equal(run("okPlace(0,'tc',39,31)"),false);
 assert.equal(run("buildAt('tc',39,31)"),false);
 assert.equal(run('S.res[0].w'),9725);
 assert.equal(run('S.res[0].s'),9900);
 run('upU(worker,135)');
 assert.equal(run('worker.tg.done'),false);
 assert.equal(run('worker.tg.pr'),135);
 assert.equal(run("saveG(false,'cuman-feudal-centre')&&loadG(false,'cuman-feudal-centre')"),true);
 run("globalThis.builder=S.us.find(u=>u.k==='vil');S.age[0]=2");
 assert.equal(run("buildingUnlock('tc',0,S).state"),'available');
 run('upU(builder,134)');
 assert.equal(run('builder.tg.done'),false);
 run('upU(builder,1)');
 assert.equal(run('builder.tg.done'),true);
});
test('Cuman Feudal siege and discounted military buildings use the same host and production rules',()=>{
 const run=fixture(31);
 run(`S.age=[1,1];globalThis.siege=addB(0,'siege',19,23,true);
  globalThis.foreignSiege=addB(1,'siege',25,23,true)`);
 assert.equal(run("buildingUnlock('siege',0,S).state"),'available');
 assert.equal(run("buildingUnlock('siege',1,S).state"),'locked');
 assert.equal(run("agePrerequisiteKinds(0).includes('siege')"),true);
 assert.equal(run("agePrerequisiteKinds(1).includes('siege')"),false);
 for(const k of ['rng','stable']){
  assert.equal(run(`civilizationBuildingCost('${k}',0).w`),run(`B['${k}'].cost.w`)-75);
  assert.equal(run(`civilizationBuildingCost('${k}',1).w`),run(`B['${k}'].cost.w`));
 }
 const option=kind=>json(run,`CK_GAME_COMMANDS.buildingOptions(S,0,siege).find(o=>o.value==='${kind}')`);
 assert.equal(option('ram').locked,'');
 assert.match(option('mang').locked,/Castle/);
 assert.equal(run("train(foreignSiege,'ram')"),false);
 assert.equal(run("train(siege,'mang')"),false);
 assert.equal(run("train(siege,'ram')"),true);
 run('upB(siege,U.ram.t)');
 assert.equal(run("S.us.filter(u=>u.k==='ram').length"),1);
 assert.equal(run("research(siege,'cappedRam')"),false);
 run('S.age[0]=2');
 assert.equal(run("agePrerequisiteKinds(0).includes('siege')"),true);
 assert.equal(run("research(siege,'cappedRam')"),true);
 run('upB(siege,TE.cappedRam.t)');
 assert.equal(run('S.tech[0].cappedRam'),1);
});
test('Cuman mounted speed rises with age and allied palisade HP follows diplomacy',()=>{
 const run=fixture(31);
 run("globalThis.rider=addU(0,'cavarch',22,31);globalThis.foot=addU(0,'mil',23,31);S.tech[0].husb=1");
 assert.equal(run("rsOf(stable).includes('husb')"),false);
 for(let age=0;age<=3;age++){
  run(`S.age[0]=${age}`);
  assert.ok(Math.abs(run('unitSpeed(rider)')-run('U.cavarch.sp')*(1+age*.05))<1e-9);
  assert.equal(run('unitSpeed(foot)'),run('U.mil.sp'));
 }
 run(`globalThis.own=addB(0,'palisade',21,32,true);
  globalThis.wall=addB(1,'palisade',22,32,true);wall.hp-=10;
  globalThis.foundation=addB(1,'palisade',23,32,false);
  globalThis.stone=addB(1,'wall',24,32,true)`);
 assert.equal(run('own.mh'),200);
 assert.equal(run('wall.mh'),150);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run('wall.mh'),200);
 assert.equal(run('wall.hp'),190);
 assert.equal(run('foundation.mh'),200);
 assert.equal(run('stone.mh'),run('B.wall.hp'));
 assert.equal(run("addB(1,'palisade',25,32,true).mh"),200);
 run("setDiplomacy(0,1,'neutral')");
 assert.equal(run('wall.hp'),140);
 assert.equal(run('own.mh'),200);
});

test('Cuman Kipchak ranks launch distinct volleys and Steppe Husbandry doubles the three training lines',()=>{
 const run=fixture(31);
 run("globalThis.shooter=addU(0,'kipchak',22,28);globalThis.target=addU(1,'mil',25,28);target.hp=100;S.el.fill(0)");
 assert.deepEqual(json(run,'unitTrainingCost(0,"kipchak")'),{w:60,g:35});
 assert.deepEqual(json(run,'researchCost(castle,"ut31")'),{f:200,w:300});
 assert.deepEqual(json(run,'researchCost(castle,"eliteKipchak")'),{f:1100,w:1000});
 assert.equal(run('mhp(shooter)'),40);
 assert.equal(run('unitSight(shooter)'),6);
 run('launchProjectile(shooter,target)');
 assert.equal(run('S.pj.length'),3);
 assert.equal(run('new Set(S.pj.map(p=>p.ty)).size'),3);
 assert.equal(run('S.pj.filter(p=>p.a.kipchakSecondary).length'),2);
 run('S.pj.forEach(p=>dmgT(p.a,target))');
 assert.equal(run("combatArmor(target,'p')"),1);
 assert.equal(run('target.hp'),93);
 assert.equal(run("research(castle,'ut31')"),true);
 run('upB(castle,40)');
 for(const [building,kind] of [['stable','scout'],['stable','steppe'],['range','cavarch']]){
  assert.equal(run(`trainRate(${building},'${kind}')`),2);
 }
 assert.equal(run("trainRate(stable,'knight')"),1);
 assert.equal(run("trainRate(castle,'kipchak')"),1);
 assert.equal(run("trainRate({k:'stable',t:1},'steppe')"),1);
 run("S.pj=[];shooter.hp=32");
 assert.equal(run("research(castle,'eliteKipchak')"),true);
 run('upB(castle,65)');
 assert.equal(run('shooter.hp'),37);
 assert.equal(run('mhp(shooter)'),45);
 assert.equal(run("combatArmor(shooter,'p')"),0);
 run('launchProjectile(shooter,target)');
 assert.equal(run('S.pj.length'),4);
});

test('Cuman Mercenaries grants five free Elite Kipchaks per Castle with save-safe reservations',()=>{
 const run=fixture(31);
 run("S.nodes=[];S.dip[0][1]='ally';S.dip[1][0]='ally';globalThis.second=addB(1,'castle',18,30,true)");
 const allyOption=()=>json(run,"CK_GAME_COMMANDS.buildingOptions(S,1,allyCastle).find(o=>o.value==='mercKipchak')||null");
 assert.equal(allyOption(),null);
 assert.equal(run("research(castle,'ut31p')"),true);
 run('upB(castle,40)');
 assert.deepEqual(allyOption(),{type:'train',value:'mercKipchak',label:'Elite Kipchak (free)',cost:{},locked:''});
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions({...S,dip:[['self','enemy'],['enemy','self']]},1,allyCastle).some(o=>o.value==='mercKipchak')"),false);
 assert.deepEqual(json(run,"trOf(castle).filter(k=>k==='mercKipchak'||k==='kipchak')"),['kipchak','mercKipchak']);
 assert.equal(run("train(castle,'kipchak')"),true);
 assert.deepEqual(json(run,'castle.q[0].paidCost'),{w:60,g:35});
 assert.equal(run('cancelQ(castle)'),true);
 assert.equal(run("train(castle,'mercKipchak')"),true);
 run("upB(castle,20);globalThis.ownMerc=S.us.find(u=>u.t===0&&u.mercKipchak)");
 assert.equal(run('ownMerc.hp'),45);
 assert.equal(run("research(castle,'eliteKipchak')"),true);
 run('upB(castle,65)');
 assert.equal(run('ownMerc.hp'),45);
 assert.equal(run('mhp(ownMerc)'),45);
 assert.equal(run("train(allyCastle,'kipchak')"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',entities:[allyCastle.netId],value:'mercKipchak',count:5},0,2)"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',entities:[allyCastle.netId],value:'mercKipchak',count:5},1,2)"),true);
 assert.equal(run('allyCastle.mercKipchakClaims'),5);
 assert.equal(allyOption(),null);
 assert.equal(run("train(allyCastle,'mercKipchak')"),false);
 assert.equal(run('cancelQ(allyCastle)'),true);
 assert.equal(run('allyCastle.mercKipchakClaims'),4);
 assert.equal(run("train(second,'mercKipchak')"),true);
 assert.equal(run('second.mercKipchakClaims'),1);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run('second.mercKipchakClaims++');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('second.mercKipchakClaims--');
 assert.equal(run('S.res[1].w'),10000);
 assert.equal(run('S.res[1].g'),10000);
 run("setDiplomacy(0,1,'enemy')");
 assert.equal(allyOption(),null);
 assert.equal(run("saveG(false,'cuman-mercenaries')&&loadG(false,'cuman-mercenaries')"),true);
 run("globalThis.restored=S.bs.find(b=>b.k==='castle'&&b.t===1&&b.x===10);upB(restored,20)");
 assert.equal(run('restored.mercKipchakClaims'),4);
 assert.equal(run("S.us.some(u=>u.k==='kipchak'&&u.t===1&&u.mercKipchak&&u.hp===54&&mhp(u)===54)"),true);
 run("globalThis.merc=S.us.find(u=>u.t===1&&u.mercKipchak);globalThis.enemy=addU(0,'mil',merc.x+3,merc.y);S.pj=[];launchProjectile(merc,enemy)");
 assert.equal(run('S.pj.length'),4);
 assert.equal(run('CK_UNIT_PROJECTION.project(S,1,W,H).units.find(u=>u.id===merc.netId).label'),'Elite Kipchak');
 assert.equal(run('CK_UNIT_PROJECTION.project(S,1,W,H).units.find(u=>u.id===merc.netId).pose.elite'),true);
 assert.equal(run("saveG(false,'mercenary-volley')&&loadG(false,'mercenary-volley')"),true);
 assert.equal(run('S.pj.filter(p=>p.a.kipchakSecondary&&p.a.mercKipchak).length'),3);
 assert.equal(run("S.us.find(u=>u.mercKipchak).hp"),45);
});

test('foreign technology spoofing cannot unlock Mercenaries, Flaming Camels or Kreposts',()=>{
 const run=fixture(0);
 run('S.tech[0].ut29p=1;S.tech[0].ut30p=1;S.tech[0].ut31p=1');
 assert.equal(run("trOf(castle).includes('flamecamel')"),false);
 assert.equal(run("trOf(krepost).includes('konnik')"),false);
 assert.equal(run("combatArmor({k:'mil',t:0},'m')"),run("combatArmor({k:'mil',t:1},'m')"));
 assert.equal(run("trOf(allyCastle).includes('mercKipchak')"),false);
});

test('Stable research and host orders restrict Elite Steppe Lancers to their regional line',()=>{
 const run=fixture(30);
 run(`globalThis.rankOrder=()=>CK_GAME_COMMANDS.execute({type:'research',entities:[stable.netId],value:'eliteSteppe'},0,2);
  globalThis.rankOption=()=>CK_GAME_COMMANDS.buildingOptions(S,0,stable).find(o=>o.value==='eliteSteppe')`);
 for(let id=0;id<run('MEDIEVAL_CIV_COUNT');id++){
  const allowed=[2,30,31,51,52].includes(id);
  run('S.civ[0]='+id);
  assert.equal(run("rsOf(stable).includes('eliteSteppe')"),allowed,'Stable for civ '+id);
  assert.equal(run("!!rankOption()"),allowed,'host for civ '+id);
  assert.equal(run("rsOf(castle).includes('eliteSteppe')"),false);
  if(!allowed)assert.equal(run('rankOrder()'),false);
 }
 run('S.civ[0]=30;S.age[0]=2');
 assert.match(run('rankOption().locked'),/Imperial/);
 assert.equal(run('rankOrder()'),false);
 run('S.age[0]=3;S.res[0].g=549;S.res[0].f=900');
 assert.equal(run('rankOrder()'),false);
 assert.equal(run('S.res[0].f'),900);
 run('S.res[0].g=550');
 assert.deepEqual(json(run,'rankOption().cost'),{f:900,g:550});
 assert.equal(run('rankOrder()'),true);
 assert.equal(run('S.res[0].f+S.res[0].g'),0);
 assert.equal(run('stable.rs.t'),55);
});

test('Elite Steppe Lancers keep wounds, rank, armour and training time through reload',()=>{
 for(const id of [30,31,2]){
  const run=fixture(id),hp=id===2?104:80;
  run(`S.nodes=[];S.rel=[];globalThis.lancer=addU(0,'steppe',22,23);
   lancer.hp-=7;globalThis.armour=combatArmor(lancer,'p');
   globalThis.line=()=>technologyTreeModel(0,S).buildings.find(b=>b.id==='stable').units.find(u=>u.id==='steppe')`);
  assert.equal(run('armour'),1);
  assert.equal(run('line().duration'),24);
  assert.equal(run("research(stable,'eliteSteppe')"),true);
  run('upB(stable,54)');
  assert.equal(run('line().name'),'Steppe Lancer');
  run('upB(stable,1)');
  assert.equal(run('line().name'),'Elite Steppe Lancer');
  assert.equal(run('line().duration'),20);
  assert.equal(run("research(stable,'eliteSteppe')"),false);
  assert.equal(run('mhp(lancer)'),hp);
  assert.equal(run('lancer.hp'),hp-7);
  assert.equal(run("combatArmor(lancer,'p')"),2);
  assert.equal(run('U.steppe.dmg+S.tech[0].atkb.steppe'),11);
  assert.equal(run("train(stable,'steppe')"),true);
  assert.equal(run('stable.q[0].t'),20);
  assert.equal(run("saveG(false,'steppe-rank')&&loadG(false,'steppe-rank')"),true);
  assert.equal(run('S.us[0].hp'),hp-7);
  assert.equal(run("unitName('steppe',0)"),'Elite Steppe Lancer');
  assert.equal(run("addU(0,'steppe',25,22).hp"),hp);
  assert.equal(run("unitName('steppe',1)"),'Steppe Lancer');
 }
});

test('Bulgarian AI builds a single Krepost after completing its Castle',()=>{
 const run=fixture();
 run(`S.civ[1]=29;S.age[1]=2;allyCastle.done=false;
  addB(1,'tc',45,45,true);
  for(let i=0;i<16;i++)addU(1,'vil',41+i%4,40+Math.floor(i/4));
  globalThis.forts=()=>S.bs.filter(b=>b.t===1&&b.k==='krepost');
  aiTeam(1,10)`);
 assert.equal(run('forts().length'),0);
 run('allyCastle.done=true;aiTeam(1,10)');
 assert.equal(run('forts().length'),1);
 assert.ok(run("S.us.some(u=>u.t===1&&u.o==='b'&&u.tg===forts()[0])"));
 run('aiTeam(1,10)');
 assert.equal(run('forts().length'),1,'the foundation already counts');
});
