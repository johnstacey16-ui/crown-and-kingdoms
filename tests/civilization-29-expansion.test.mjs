import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const networkSource=['network-sync','network-commands','network-unit-projection']
 .map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');

function game(civ=26){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+networkSource+'\nglobalThis.evalExpansion=code=>eval(code)',sandbox);
 const run=sandbox.evalExpansion;
 run("seedOv=260401;kingdoms=2;startAge=3;startRes=3;start();S.civ=["+civ+",0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.pj=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);S.res[0]={f:10000,w:10000,g:10000,s:10000};S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.castle=addB(0,'castle',10,12,true);globalThis.stable=addB(0,'stable',20,12,true);globalThis.dock=addB(0,'dock',29,12,true);globalThis.market=addB(0,'market',38,12,true)");
 return run;
}
const json=(run,code)=>JSON.parse(run('JSON.stringify('+code+')'));

test('29 ordered civilizations retain earlier IDs and expose three priced Castle lines',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[25].n'),'Magyars');
 for(const [id,name,kind,first,second,elite] of [
  [26,'Portuguese','orgun','ut26','ut26p','eliteOrganGun'],
  [27,'Burmese','arambai','ut27','ut27p','eliteArambai'],
  [28,'Vietnamese','rattan','ut28','ut28p','eliteRattanArcher']
 ]){
  assert.equal(run('CIV['+id+'].n'),name);
  assert.equal(run('CIV['+id+'].uu'),kind);
  assert.ok(run('U['+JSON.stringify(kind)+'].hp')>0);
  for(const key of [first,second,elite]){
   assert.ok(run('TE['+JSON.stringify(key)+'].t')>0);
   assert.ok(Object.values(json(run,'TE['+JSON.stringify(key)+'].cost')).some(x=>x>0));
  }
  run('S.civ[0]='+id);
  assert.equal(run("trOf(castle).includes("+JSON.stringify(kind)+")"),true,name+' Castle unit');
  assert.equal(run('rsOf(castle).includes('+JSON.stringify(first)+')'),true);
  assert.equal(run('rsOf(castle).includes('+JSON.stringify(second)+')'),true);
  assert.equal(run('rsOf(castle).includes('+JSON.stringify(elite)+')'),true);
 }
 run('S.civ[0]=0');
 assert.equal(run("rsOf(castle).includes('ut26')"),false,'legacy faction cannot research new Castle technologies');
 assert.equal(run("trOf(castle).includes('orgun')"),false,'legacy faction cannot train Organ Guns');
});

test('Caravels and Battle Elephants have restricted host-shared production and upgrade rules',()=>{
 const run=game();
 for(const id of [0,12,26,27,28]){
  run('S.civ[0]='+id);
  assert.equal(run("trOf(dock).includes('caravel')"),id===26);
  assert.equal(run("rsOf(dock).includes('eliteCaravel')"),id===26);
  assert.equal(run("trOf(stable).includes('batele')"),[12,27,28].includes(id));
  assert.equal(run("rsOf(stable).includes('heavyBatele')"),[12,27,28].includes(id));
 }
 run('S.civ[0]=26');
 assert.equal(run("research(stable,'heavyBatele')"),false);
 run('S.civ[0]=27');
 assert.equal(run("research(dock,'eliteCaravel')"),false);
 assert.equal(run("trOf({k:'dock',t:1}).includes('caravel')"),false);
 const tree=json(run,'technologyTreeModel(0,S)');
 assert.ok(tree.buildings.find(b=>b.id==='stable').units.some(u=>u.id==='batele'));
 assert.ok(!tree.buildings.find(b=>b.id==='dock').units.some(u=>u.id==='caravel'));
});

test('Battle Elephant access, paid Elite rank and old refunds use the shared Stable rules',()=>{
 const run=game(37);
 run(`globalThis.send=(type,value)=>CK_GAME_COMMANDS.execute({type,entities:[stable.netId],value},0,0);
  globalThis.options=()=>CK_GAME_COMMANDS.buildingOptions(S,0,stable);`);
 assert.deepEqual(json(run,"options().find(o=>o.value==='batele').cost"),{f:100,g:70});
 assert.equal(run("send('research','heavyBatele')"),false);
 assert.equal(run("options().some(o=>o.value==='heavyBatele')"),false);
 assert.equal(run("send('train','batele')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g,stable.q[0].t]'),[9900,9930,24]);
 run("upB(stable,24);globalThis.base=S.us.find(u=>u.k==='batele')");
 assert.deepEqual(json(run,"[base.hp,unitSpeed(base),attackReload(base),unitSight(base),combatArmor(base,'m'),combatArmor(base,'p')]"),[250,.9,2,7,1,2]);
 run(`S.civ[0]=28;base.hp-=19;
  globalThis.baseId=base.netId;globalThis.stableId=stable.netId;`);
 assert.deepEqual(json(run,"options().find(o=>o.value==='heavyBatele').cost"),{f:1100,g:700});
 assert.equal(run("send('research','heavyBatele')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g,stable.rs.t]'),[8800,9230,100]);
 run('upB(stable,99)');
 assert.equal(run("unitName('batele',0)"),'Battle Elephant');
 run('upB(stable,1)');
 assert.deepEqual(json(run,"[unitName('batele',0),base.hp,mhp(base),unitSight(base),combatArmor(base,'p')]"),['Elite Battle Elephant',281,300,8,3]);
 const projected=json(run,"CK_UNIT_PROJECTION.project(S,0,W,H).units.find(u=>u.id===baseId)");
 assert.equal(projected.label,'Elite Battle Elephant');
 assert.equal(projected.pose.elite,true);
 run("stable.q=[{k:'batele',t:20,paidCost:{f:120,g:70}}];S.res[0].f-=120;S.res[0].g-=70");
 assert.equal(run("saveG(false,'ck-elephant-refunds')&&loadG(false,'ck-elephant-refunds')"),true);
 assert.equal(run("cancelQ(S.bs.find(b=>b.netId===stableId))"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g]'),[8800,9230]);
});

test('Battle Elephant trample resolves nearby hostile hits once with each victim’s armour',()=>{
 const run=game(28);
 run(`globalThis.elephant=addU(0,'batele',24,25);
  globalThis.target=addU(1,'mil',24.8,25);
  globalThis.armored=addU(1,'knight',25.1,25);
  globalThis.outside=addU(1,'mil',25.45,25);
  globalThis.friendly=addU(0,'mil',24.8,25.3);
  globalThis.victims=[target,armored,outside,friendly];
  globalThis.damage=()=>{const before=victims.map(u=>u.hp);hit(elephant,target);
   const losses=victims.map((u,i)=>before[i]-u.hp);victims.forEach((u,i)=>u.hp=before[i]);return losses};
  globalThis.buildingDamage=kind=>{const building=addB(1,kind,23,31,true),hp=building.hp;
   hit(elephant,building);return hp-building.hp+combatArmor(building,'m')};`);
 assert.deepEqual(json(run,"damage()"),[12,2.5,0,0]);
 assert.equal(run("buildingDamage('house')"),16);
 assert.equal(run("buildingDamage('tower')"),20);
 assert.equal(run("research(stable,'heavyBatele')"),true);
 run('upB(stable,100)');
 assert.deepEqual(json(run,'damage()'),[14,3,0,0]);
 assert.equal(run("buildingDamage('house')"),21);
 assert.equal(run("buildingDamage('tower')"),28);
});

test('Caravel Dock production, line hits and Elite upgrades stay authoritative through reloads',()=>{
 const run=game(26);
 run(`S.age[0]=2;applyPortugueseShipHitPoints(0,0);
  for(let x=28;x<=32;x++)for(let y=11;y<=15;y++)S.wt[y*W+x]=1;
  globalThis.send=(type,value,team=0)=>CK_GAME_COMMANDS.execute({type,entities:[dock.netId],value},team,0);`);
 const price=json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,dock).find(choice=>choice.value==='caravel').cost");
 assert.deepEqual(price,{w:90,g:34});
 assert.equal(run("send('research','eliteCaravel')"),false);
 assert.equal(run("send('train','caravel',1)"),false);
 assert.equal(run("send('train','caravel')"),true);
 assert.deepEqual(json(run,'[S.res[0].w,S.res[0].g,dock.q[0].t]'),[9910,9966,25]);
 run("upB(dock,25);globalThis.ship=S.us.find(u=>u.k==='caravel');");
 assert.deepEqual(json(run,"[unitName('caravel',0),ship.hp,attackRange(ship),attackReload(ship),combatArmor(ship,'m'),combatArmor(ship,'p')]"),['Caravel',150,6,3,0,5]);
 run(`S.age[0]=3;applyPortugueseShipHitPoints(0,2,true);ship.hp-=11;ship.x=24;ship.y=30;
  globalThis.front=addU(1,'gal',27,30);globalThis.target=addU(1,'gal',28,30);
  globalThis.back=addU(1,'gal',29,30);globalThis.off=addU(1,'gal',29,30.8);
  globalThis.friendly=addU(0,'gal',26,30);globalThis.distant=addU(1,'gal',30,30);
  globalThis.targets=[front,target,back,off,friendly,distant];
  globalThis.before=targets.map(u=>u.hp);launchProjectile(ship,target);pjs(1);`);
 const baseDamage=run("Math.max(0,4-combatArmor(target,'p'))+4");
 assert.deepEqual(json(run,'targets.map((unit,i)=>before[i]-unit.hp)'),[baseDamage,baseDamage,baseDamage,0,0,0]);
 const research=json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,dock).find(choice=>choice.value==='eliteCaravel').cost");
 assert.deepEqual(research,{f:700,g:525});
 assert.equal(run("send('research','eliteCaravel')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g,dock.rs.t]'),[9300,9441,60]);
 run('upB(dock,47.9)');assert.equal(run('S.tech[0].eliteCaravel'),undefined);
 run('upB(dock,.1)');
 assert.deepEqual(json(run,"[unitName('caravel',0),ship.hp,unitMaxHealth('caravel',0),attackRange(ship),combatArmor(ship,'p')]"),['Elite Caravel',169,180,7,6]);
 run(`globalThis.shipId=ship.netId;globalThis.targetId=target.netId;
  launchProjectile(ship,target);`);
 assert.equal(run("saveG(false,'ck-caravel')&&loadG(false,'ck-caravel')"),true);
 assert.equal(run('S.us.find(u=>u.netId===shipId).hp'),169);
 const hpBefore=run('S.us.find(u=>u.netId===targetId).hp');
 run('pjs(1)');
 assert.equal(hpBefore-run('S.us.find(u=>u.netId===targetId).hp'),baseDamage+5);
 assert.equal(run(`const old=JSON.parse(localStorage.getItem('ck-caravel'));delete old.caravelBalance;
  old.tech[0].hpb.caravel=52;old.tech[0].atkb.caravel=2;old.us.find(u=>u.netId===shipId).hp=151;
  localStorage.setItem('ck-caravel-legacy',JSON.stringify(old));loadG(false,'ck-caravel-legacy')`),true);
 assert.deepEqual(json(run,"[S.us.find(u=>u.netId===shipId).hp,S.tech[0].atkb.caravel]"),[169,3]);
});

test('Portuguese paid gold discount and cancellation refund share actual unit costs',()=>{
 const run=game(26);
 const base=run('U.orgun.cost.g'),discount=run("unitTrainingCost(0,'orgun').g");
 assert.equal(base,70);
 assert.equal(discount,56);
 assert.equal(run("train(castle,'orgun')"),true);
 assert.equal(run('S.res[0].g'),10000-discount);
 assert.equal(run('S.res[0].w'),9920);
 assert.equal(run('castle.q[0].k'),'orgun');
 assert.equal(run('cancelQ(castle)'),true);
 assert.equal(run('S.res[0].g'),10000);
 assert.equal(run('S.res[0].w'),10000);
 run('S.civ[0]=0');
 assert.equal(run("unitTrainingCost(0,'orgun').g"),70);
 assert.equal(run("train(castle,'orgun')"),false);
});

test('Feitoria needs Portuguese ownership and free population; its income uses actual building ticks',()=>{
 const run=game(26);
 assert.equal(run("civilizationBuildingAllowed('feitoria',0)"),true);
 assert.equal(run("civilizationBuildingAllowed('feitoria',1)"),false);
 assert.equal(run("okPlace(0,'feitoria',47,24)"),false,'cannot evade Feitoria population footprint');
 run("for(let i=0;i<6;i++)addB(0,'house',4+i*3,39,true)");
 assert.equal(run("capOf(0)"),40);
 assert.equal(run("okPlace(0,'feitoria',47,24)"),true);
 run("globalThis.feitoria=addB(0,'feitoria',47,24,true)");
 assert.equal(run("popOf(0)"),20);
 const before=json(run,'S.res[0]');
 run('upB(feitoria,10)');
 const after=json(run,'S.res[0]');
 assert.deepEqual(json(run,'B.feitoria.cost'),{g:350,s:300});
 assert.equal(run('feitoria.mh'),2700);
 assert.deepEqual(Object.keys(after).map(kind=>after[kind]-before[kind]),[16,7,10,3]);
 run('S.civ[0]=1');
 assert.equal(run("okPlace(0,'feitoria',53,24)"),false,'foreign civilisation cannot place Portuguese building');
 const own=run('popOf(0)');
 run('feitoria.hp=0');
 assert.equal(run('popOf(0)'),own-20,'destroyed Feitoria releases population');
});

test('Feitoria Masonry and Architecture apply to standing buildings, new construction and older saves',()=>{
 const run=game(26);
 run(`globalThis.exchange=addB(0,'feitoria',24,24,true);exchange.hp=2100;
  globalThis.academy=addB(0,'univ',24,18,true);
  globalThis.damage=kind=>{const hp=exchange.hp;dmgT({t:1,k:kind,x:22,y:25},exchange);
   const result=hp-exchange.hp;exchange.hp=hp;return result;};`);
 const stats=()=>json(run,"[exchange.mh,combatArmor(exchange,'m'),combatArmor(exchange,'p'),buildingSight(exchange)]");
 const plain=run("damage('hcan')"),siege=run("damage('treb')");
 assert.deepEqual(stats(),[2700,3,10,6]);
 assert.equal(run("research(academy,'mas')"),true);
 run('upB(academy,100)');
 assert.deepEqual(stats(),[2970,4,11,6]);
 assert.equal(run("damage('hcan')"),plain-1);
 assert.equal(run("damage('treb')"),siege-4);
 assert.equal(run("research(academy,'arch')"),true);
 run('upB(academy,100);globalThis.newExchange=addB(0,"feitoria",28,24,false)');
 assert.deepEqual(stats(),[3267,5,12,6]);
 assert.equal(run('newExchange.mh'),3267);
 assert.equal(run("damage('hcan')"),plain-2);
 assert.equal(run("damage('treb')"),siege-8);
 assert.equal(run(`saveG(false,'ck-feitoria');
  const old=JSON.parse(localStorage.getItem('ck-feitoria'));
  delete old.feitoriaDurability;
  const target=old.bs.find(b=>b.k==='feitoria'&&b.done);
  target.mh=4158;target.hp=3908;
  localStorage.setItem('ck-old-feitoria',JSON.stringify(old));loadG(false,'ck-old-feitoria')`),true);
 assert.deepEqual(json(run,"S.bs.filter(b=>b.k==='feitoria').map(b=>[b.hp,b.mh])"),[[3017,3267],[1,3267]]);
});

test('Portuguese Circumnavigation charts terrain with fog and speeds only their ships',()=>{
 const run=game();
 run(`S.age=[1,3]; S.ex.fill(0); S.vs.fill(0);
  globalThis.enemyCastle=addB(1,'castle',54,54,true);
  globalThis.enemyDock=addB(1,'dock',57,56,true);
  globalThis.hiddenGold=addN('g',56,53,500,0);
  globalThis.sendResearch=(seat,b)=>CK_GAME_COMMANDS.execute({type:'research',entities:[b.netId],value:'ut26'},seat,0);
  globalThis.sendDemo=()=>CK_GAME_COMMANDS.execute({type:'train',entities:[dock.netId],value:'demo'},0,0);
  globalThis.view0=()=>CK_UNIT_PROJECTION.project(S,0,W,H).battlefield;
  globalThis.view1=()=>CK_UNIT_PROJECTION.project(S,1,W,H).battlefield;`);
 const tech=()=>json(run,"technologyTreeModel(0).buildings.find(b=>b.id==='castle').research.find(t=>t.id==='ut26')");
 assert.equal(tech().name,'Circumnavigation');
 assert.deepEqual(tech().cost,{f:250,w:150});assert.equal(run('TE.ut26.t'),40);assert.equal(tech().duration,32,'preview includes the Portuguese research bonus');assert.equal(tech().state,'locked');
 assert.equal(run('sendResearch(0,castle)'),false);
 run('S.age[0]=2');
 assert.equal(run('sendResearch(1,enemyCastle)'),false);
 assert.equal(run('sendDemo()'),false);
 assert.equal(run("trOf(enemyDock).includes('demo')"),true);
 assert.equal(run("technologyTreeModel(0).buildings.find(b=>b.id==='dock').units.some(u=>u.id==='demo')"),false);
 const armor=run("combatArmor({k:'caravel',t:0},'p')");
 const before=json(run,'view0().visible');
 assert.equal(run('sendResearch(0,castle)'),true);
 assert.deepEqual(json(run,'S.res[0]'),{f:9750,w:9850,g:10000,s:10000});
 run('upB(castle,31)');assert.equal(run('hasCircumnavigation(0)'),false);
 run('upB(castle,1)');assert.equal(tech().state,'researched');
 assert.equal(run("combatArmor({k:'caravel',t:0},'p')"),armor);
 assert.equal(run("trainRate(dock,'caravel')"),4/3);
 assert.equal(run("trainRate(dock,'fish')"),4/3);
 assert.equal(run("trainRate(stable,'knight')"),1);
 assert.equal(run("trainRate(enemyDock,'gal')"),1);
 assert.equal(run('view0().tiles.length'),run('W*H'));
 assert.equal(run('view1().terrainCharted'),false);
 assert.deepEqual(json(run,'view0().visible'),before);
 assert.equal(run('view0().enemies.length'),0);
 assert.equal(run('view0().tiles.find(t=>t.index===hiddenGold.y*W+hiddenGold.x).node'),null);
 assert.equal(run('S.ex.some(Boolean)||S.vs.some(Boolean)'),false,'chart leaves solo sight and object discovery unchanged');
 assert.equal(run('chunkHasExploredLand(6,6,hasCircumnavigation(0))'),true);
 const score=mine=>run("aiTechnologyPriority('ut26',{arm:[],vil:[],bl:[],my:"+mine+",humanShips:[]})");
 assert.ok(score("[{k:'gal',hp:10},{k:'fire',hp:10},{k:'fish',hp:10}]")>score('[]'));
});

test('Portuguese ship HP scales on live age advancement and preserves damage',()=>{
 const run=game();
 run("S.age[0]=1;CIV[26].fx(0);globalThis.ship=addU(0,'gal',24,23);ship.hp-=9;globalThis.nextAge=addB(0,'tc',15,25,true)");
 const expected=age=>110+Math.round(110*age);
 assert.equal(run('mhp(ship)'),expected(.10));
 run("nextAge.rs={k:'age',t:.1};upB(nextAge,.1)");
 assert.equal(run('mhp(ship)'),expected(.15));assert.equal(run('ship.hp'),expected(.15)-9);
 run("nextAge.rs={k:'age',t:.1};upB(nextAge,.1);globalThis.newShip=addU(0,'gal',25,23)");
 assert.equal(run('mhp(ship)'),expected(.20));assert.equal(run('ship.hp'),expected(.20)-9);
 assert.equal(run('newShip.hp'),expected(.20));
 assert.equal(run("mhp({t:1,k:'gal'})"),110);
});

test('Portuguese foragers earn wood from berries alone',()=>{
 const run=game();
 run(`globalThis.harvest=(team,x,flags)=>{
  const node=Object.assign(addN('f',x,30,100,0),flags);
  const worker=addU(team,'vil',x+.5,29.5);worker.tg=node;worker.o='g';worker.ct='f';
  const wood=S.res[team].w;upU(worker,1);
  return [100-node.amt,S.res[team].w-wood];
 };`);
 const [food,wood]=json(run,'harvest(0,30,{})');
 assert.ok(food>0);
 assert.ok(Math.abs(wood-food*.33)<1e-10);
 assert.equal(run("harvest(0,33,{an:1})[1]"),0);
 assert.equal(run("harvest(0,36,{fm:1,t:0})[1]"),0);
 assert.equal(run("harvest(1,39,{})[1]"),0);
});

test('Organ Gun Castle ranks fire independent pellets and keep paid upgrades through older saves',()=>{
 const run=game(26);
 run(`S.age[0]=2;
  globalThis.castleOrder=(type,value,team=0)=>CK_GAME_COMMANDS.execute({type,entities:[castle.netId],value},team,0);`);
 assert.equal(run("castleOrder('research','eliteOrganGun')"),false);
 assert.equal(run("castleOrder('train','orgun',1)"),false);
 assert.equal(run("castleOrder('train','orgun')"),true);
 assert.deepEqual(json(run,'[S.res[0].w,S.res[0].g,castle.q[0].t]'),[9920,9944,28]);
 run(`upB(castle,28);globalThis.gun=S.us.find(u=>u.k==='orgun');
  gun.x=24;gun.y=30;
  globalThis.primary=addU(1,'mil',28,30);
  globalThis.flank=addU(1,'skirm',28,30.75);
  globalThis.friendly=addU(0,'mil',28,29.25);
  globalThis.off=addU(1,'mil',28,32);
  primary.hp=flank.hp=friendly.hp=off.hp=100;
  launchProjectile(gun,primary);`);
 assert.deepEqual(json(run,"[gun.hp,unitSight(gun),combatArmor(gun,'m'),combatArmor(gun,'p'),attackMinimumRange(gun),S.pj.length]"),[50,8,2,4,1,6]);
 assert.equal(run('new Set(S.pj.map(p=>p.ty)).size'),6);
 assert.equal(run("saveG(false,'ck-organ-volley')&&loadG(false,'ck-organ-volley')"),true);
 assert.equal(run('S.pj.length'),6);
 run(`globalThis.loadedGun=S.us.find(u=>u.k==='orgun');
  globalThis.loadedTargets=S.us.filter(u=>u!==loadedGun);
  pjs(1);`);
 const infantryHit=run("8-combatArmor(loadedTargets[0],'p')"),skirmisherHit=run("8-combatArmor(loadedTargets[1],'p')");
 assert.deepEqual(json(run,'loadedTargets.map(u=>u.hp)'),[100-2*infantryHit,100-2*skirmisherHit,100,100]);
 run("globalThis.home=S.bs.find(b=>b.k==='castle');S.age[0]=3;loadedGun.hp-=13;");
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'research',entities:[home.netId],value:'ut26p'},0,0)"),true);
 run('upB(home,32)');
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,home).find(c=>c.value==='eliteOrganGun').cost"),{f:1200,g:500});
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'research',entities:[home.netId],value:'eliteOrganGun'},0,0)"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g,home.rs.t]'),[8100,9044,45]);
 run('upB(home,35)');assert.equal(run('S.tech[0].eliteOrganGun'),undefined);
 run('upB(home,1)');
 assert.deepEqual(json(run,"[mhp(loadedGun),loadedGun.hp,unitSight(loadedGun),combatArmor(loadedGun,'p'),unitName('orgun',0)]"),[70,57,9,6,'Elite Organ Gun']);
 run('launchProjectile(loadedGun,loadedTargets[0]);loadedTargets[0].hp=0;');
 assert.equal(run('S.pj.length'),7);
 assert.ok(run('S.pj.every(p=>p.speedBonus===.5)'));
 const flankBefore=run('loadedTargets[1].hp');
 run('S.us=S.us.filter(u=>u!==loadedTargets[0]);globalThis.flankId=loadedTargets[1].netId');
 assert.equal(run("saveG(false,'ck-organ-no-target')&&loadG(false,'ck-organ-no-target')"),true);
 run("pjs(1);globalThis.home=S.bs.find(b=>b.k==='castle')");
 assert.ok(run('S.us.find(u=>u.netId===flankId).hp')<flankBefore,'pellets stay in flight after the intended target is removed and the match is reloaded');
 assert.equal(run("train(home,'orgun')"),true);
 assert.equal(run('home.q[0].t'),21);
 assert.equal(run(`saveG(false,'ck-organ-rank');
  const old=JSON.parse(localStorage.getItem('ck-organ-rank'));delete old.organGunBalance;
  old.tech[0].hpb.orgun=10;old.tech[0].chem=1;
  localStorage.setItem('ck-organ-legacy',JSON.stringify(old));loadG(false,'ck-organ-legacy')`),true);
 assert.deepEqual(json(run,"[mhp(S.us[0]),S.us[0].hp,S.tech[0].atkb.orgun,S.bs.find(b=>b.k==='castle').q[0].t]"),[70,57,3,21]);
});

test('Portuguese Arquebus charges the Castle price and improves eligible projectile aim and flight',()=>{
 const run=game();
 run(`globalThis.tower=addB(0,'bombardTower',23,30,true);
  globalThis.shooter={k:'bta',t:0,x:23.5,y:30.5};
  globalThis.target=addU(1,'mil',28,30.5);target.hp=500;target.p=[[40,30.5]];
  globalThis.send=team=>CK_GAME_COMMANDS.execute({type:'research',entities:[castle.netId],value:'ut26p'},team,0);
  globalThis.eligible=['hcan','orgun','bomb','cgal','bta'];`);
 const baseline=json(run,'projectileAim(shooter,target)');
 const baseSpeeds=json(run,'eligible.map(k=>projectileSpeed({k,t:0}))');
 const quote=json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,castle).find(choice=>choice.value==='ut26p').cost");
 assert.deepEqual(quote,{f:700,g:400});
 assert.equal(run('send(1)'),false);
 run('S.age[0]=2');assert.equal(run('send(0)'),false);
 run('S.age[0]=3;S.res[0].f=699');assert.equal(run('send(0)'),false);
 run('S.res[0].f=10000;upB(tower,1)');
 assert.equal(run('S.pj[0].tx'),baseline.tx);
 assert.equal(run('send(0)'),true);
 assert.deepEqual(json(run,'S.res[0]'),{f:9300,w:10000,g:9600,s:10000});
 run('upB(castle,31)');assert.equal(run('S.tech[0].ut26p'),undefined);
 run('upB(castle,1)');assert.equal(run('S.tech[0].ut26p'),1);
 assert.deepEqual(json(run,'eligible.map(k=>projectileSpeed({k,t:0}))'),baseSpeeds.map((value,i)=>value+[.5,.5,.2,.5,.2][i]));
 assert.deepEqual(json(run,'eligible.map(k=>projectileSpeed({k,t:1}))'),baseSpeeds);
 assert.equal(run("projectileSpeed({k:'arc',t:0})"),run("projectileSpeed({k:'arc',t:1})"));
 assert.equal(run("projectileSpeed({k:'turtle',t:0})"),run("projectileSpeed({k:'turtle',t:1})"));
 run('tower.cd=0;upB(tower,1);pjs(.1)');
 assert.ok(Math.abs(run('S.pj[0].x')-(23.5+baseSpeeds[4]*.1))<1e-9,'in-flight shot retains its launch speed');
 assert.ok(Math.abs(run('S.pj[1].x')-(23.5+(baseSpeeds[4]+.2)*.1))<1e-9);
 assert.ok(run('S.pj[1].tx')>baseline.tx);
 const before=json(run,'S.pj.map(p=>[p.tx,p.speedBonus])');
 assert.equal(run("saveG(false,'ck-arquebus')&&loadG(false,'ck-arquebus')"),true);
 assert.deepEqual(json(run,'S.pj.map(p=>[p.tx,p.speedBonus])'),before);
 run(`const hash=CK_SIM_SYNC.worldCheckpoint(S,1).hash;delete S.pj[1].speedBonus;
  globalThis.hashChanged=CK_SIM_SYNC.worldCheckpoint(S,1).hash!==hash;S.pj[1].speedBonus=.2;`);
 assert.equal(run('hashChanged'),true);
 assert.equal(run(`const save=JSON.parse(localStorage.getItem('ck-arquebus'));save.pj[1].speedBonus=9;
  localStorage.setItem('ck-arquebus-invalid',JSON.stringify(save));loadG(false,'ck-arquebus-invalid')`),false);
 run(`const shot=S.pj[1],flight=(shot.tx-23.5)/7.2;
  shot.t.x+=unitSpeed(shot.t)*flight;pjs(flight);`);
 assert.ok(run('S.us.find(u=>u.k==="mil").hp')<500,'the led tower shot hits the moving target');
 run(`S.pj=[];globalThis.liveTarget=S.us.find(u=>u.k==='mil');
  launchProjectile({k:'orgun',t:0,x:24,y:30.5},liveTarget);
  const cannon=addU(0,'bomb',24,32);cannon.ag={x:28,y:32};cannon.cd=0;updateGroundAttack(cannon,1);`);
 assert.deepEqual(json(run,'S.pj.map(p=>p.speedBonus)'),[.5,.5,.5,.5,.5,.5,.2]);
 assert.equal(run('S.pj.at(-1).ground'),true);
 run('S.civ[0]=0');
 assert.deepEqual(json(run,'projectileAim(shooter,target)'),baseline);
});

test('Burmese teams chart starting relic locations without revealing current objects or enabling blind pickups',()=>{
 const run=game(27);
 run(`civ=27; start(); S.us=[]; S.bs=[]; S.ex.fill(0); S.vs.fill(0);
  S.g.fill(0); S.gt.fill(0); S.wt.fill(0); S.nd.fill(null);
  globalThis.relic=S.rel[0]; globalThis.origin={x:relic.x,y:relic.y};
  globalThis.relicView=team=>CK_UNIT_PROJECTION.project(S,team,W,H).battlefield;`);
 const starting=json(run,'S.startingRelics');
 const originalHash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run('S.startingRelics[0].x+=1');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),originalHash);
 run('S.startingRelics[0].x-=1');
 assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),originalHash);
 assert.ok(starting.length>0);
 assert.deepEqual(json(run,'relicView(0).startingRelics'),starting);
 assert.deepEqual(json(run,'relicView(1).startingRelics'),[]);
 assert.deepEqual(json(run,'relicView(0).visible'),[]);
 assert.deepEqual(json(run,'relicView(0).tiles'),[]);
 assert.deepEqual(json(run,'relicView(0).relics'),[]);
 assert.equal(run('S.ex.some(Boolean)||S.vs.some(Boolean)'),false);

 run("setDiplomacy(0,1,'ally')");
 assert.deepEqual(json(run,'relicView(1).startingRelics'),starting);
 run("setDiplomacy(0,1,'neutral')");
 assert.deepEqual(json(run,'relicView(1).startingRelics'),[]);

 run(`globalThis.monk=addU(0,'mon',2,2);
  globalThis.collect=()=>CK_GAME_COMMANDS.execute({type:'relic',entities:[monk.netId],target:'r0'},0,0);
  S.rel.push({rl:1,x:4.5,y:4.5,c:null,m:null});`);
 assert.equal(run('collect()'),false,'a map mark is insufficient to authorize collection');
 assert.deepEqual(json(run,'relicView(0).startingRelics'),starting,'new relics are never charted');
 run('monk.x=relic.x-1;monk.y=relic.y;fog()');
 assert.equal(run("relicView(0).relics.some(r=>r.id==='r0')"),true);
 assert.equal(run('relicView(0).startingRelics.some(p=>p.x===origin.x&&p.y===origin.y)'),false);
 assert.deepEqual(json(run,'startingRelicMarkers(S,0,S.vs,W)'),json(run,'relicView(0).startingRelics'));
 assert.equal(run('collect()'),true,'normal pickup works after scouting');

 run("monk.x=2;monk.y=2;relic.x=5.5;relic.y=5.5;fog()");
 assert.deepEqual(json(run,'startingRelicMarkers(S,0,S.vs,W)'),starting,'the annotations never follow relic movement');
 assert.equal(run("saveG(false,'ck_burmese_relics')"),true);
 run('S.startingRelics=[]');
 assert.equal(run("loadG(false,'ck_burmese_relics')"),true);
 assert.deepEqual(json(run,'relicView(0).startingRelics'),starting);
 run(`const save=JSON.parse(localStorage.getItem('ck_burmese_relics'));
  save.startingRelics=[{x:-1,y:3}];localStorage.setItem('ck_bad_relics',JSON.stringify(save));`);
 assert.equal(run("loadG(false,'ck_bad_relics')"),false);
});

test('Burmese lumber upgrades appear automatically by age without a camp, cost or queue',()=>{
 const run=game(27);
 run("S.age[0]=0;CIV[27].fx(0);globalThis.ageCentre=addB(0,'tc',20,26,true)");
 const woodTechs=()=>json(run,"technologyTreeModel(0).buildings.find(b=>b.id==='lumber').research");
 assert.deepEqual(woodTechs().map(o=>[o.id,o.age,o.cost,o.state]),[
  ['axe',1,{},'locked'],['saw',2,{},'locked'],['twoManSaw',3,{},'locked']
 ]);
 assert.deepEqual(woodTechs().map(o=>o.duration),[0,0,0]);
 assert.equal(run("S.tech[0].axe"),undefined);
 const initial=json(run,'S.res[0]');
 for(let age=1;age<=3;age++){
  run("ageCentre.rs={k:'age',t:.1};upB(ageCentre,.1)");
  assert.equal(run('S.age[0]'),age);
  assert.equal(woodTechs().filter(o=>o.state==='researched').length,age);
 }
 const rate=run("gm({t:0,k:'vil'},{k:'w'})");
 assert.ok(Math.abs(rate-1.54)<1e-12,'third tier multiplies the actual wood gathering rate');
 assert.deepEqual(json(run,'S.res[0]'),initial);
 assert.equal(run('S.bs.some(b=>b.k==="lumber")'),false);
 assert.equal(run('S.tech[1].axe'),undefined);
 assert.equal(run("saveG(false,'ck_burmese_forest')"),true);
 run('S.tech[0]={}');
 assert.equal(run("loadG(false,'ck_burmese_forest')"),true);
 assert.equal(run("gm({t:0,k:'vil'},{k:'w'})"),rate);
 assert.equal(run("technologyTreeModel(1).buildings.find(b=>b.id==='lumber').research.some(o=>o.id==='twoManSaw')"),false);
});

test('Burmese Monastery discount flows through the tree and host payment but excludes other factions',()=>{
 const run=game(27);
 run("globalThis.abbey=addB(0,'monastery',22,27,true);globalThis.enemyAbbey=addB(1,'monastery',32,27,true)");
 const cost=json(run,'TE.sanctity.cost');
 const reduced=Object.fromEntries(Object.entries(cost).map(([kind,amount])=>[kind,amount/2]));
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,abbey).find(o=>o.value==='sanctity').cost"),reduced);
 assert.deepEqual(json(run,"technologyTreeModel(0).buildings.find(o=>o.id==='monastery').research.find(o=>o.id==='sanctity').cost"),reduced);
 assert.deepEqual(json(run,"researchCost(enemyAbbey,'sanctity')"),cost);
 run('S.res[0]={f:0,w:0,s:0,g:'+reduced.g+'}');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'research',entities:[abbey.netId],value:'sanctity'},0,0)"),true);
 assert.equal(run('S.res[0].g'),0);
 assert.deepEqual(json(run,'TE.sanctity.cost'),cost);
 run('upB(abbey,TE.sanctity.t)');
 assert.equal(run('S.tech[0].sanctity'),1);
});

test('Arambai training, upgrades and stats share the authenticated Castle rules',()=>{
 const run=game(27);
 run(`S.age[0]=2;S.us=[];S.bs=[];
  globalThis.castle=addB(0,'castle',10,12,true);
  globalThis.otherCastle=addB(1,'castle',42,12,true);
  addB(0,'house',18,12,true);
  globalThis.send=(seat,b,type,value)=>CK_GAME_COMMANDS.execute({type,entities:[b.netId],value},seat,0);
  globalThis.dart=()=>S.us.find(u=>u.k==='arambai');`);
 const order=json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,castle).find(o=>o.value==='arambai')");
 assert.deepEqual(order.cost,{w:75,g:60});
 assert.equal(run("send(1,otherCastle,'train','arambai')"),false);
 assert.equal(run("send(0,castle,'research','eliteArambai')"),false);
 assert.equal(run("send(0,castle,'train','arambai')"),true);
 assert.equal(run("castle.q[0].t"),18);
 assert.deepEqual(json(run,'S.res[0]'),{f:10000,w:9925,g:9940,s:10000});
 run('upB(castle,18)');
 assert.equal(run('dart().hp'),60);
 assert.equal(run("combatArmor(dart(),'p')"),1);
 assert.equal(run('unitSpeed(dart())'),1.3);
 assert.equal(run('unitSight(dart())'),7);
 assert.equal(run('attackReload(dart())'),2);
 assert.equal(run('rangedAccuracy(dart())'),.2);

 run(`S.age[0]=3;dart().hp-=10;
  Object.assign(S.tech[0],{atkR:1,bodkin:1,atkR2:1,husb:1,thumb:1});
  globalThis.university=addB(0,'univ',19,25,true);
  globalThis.stable=addB(0,'stable',26,25,true);`);
 assert.equal(run('attackRange(dart())'),5);
 assert.equal(run('unitSight(dart())'),7);
 assert.ok(Math.abs(run('unitSpeed(dart())')-1.43)<1e-9);
 assert.equal(run('rangedAccuracy(dart())'),.2);
 assert.equal(run('attackReload(dart())'),2);
 assert.equal(run("send(0,stable,'research','blood')"),true);
 assert.equal(run("send(0,university,'research','chem')"),true);
 run('upB(stable,TE.blood.t);upB(university,100)');
 assert.equal(run('dart().hp'),70);
 assert.equal(run('S.tech[0].atkb.arambai'),1);
 assert.equal(run("send(0,castle,'research','eliteArambai')"),true);
 assert.equal(run('castle.rs.t'),65);
 run('upB(castle,64)');
 assert.equal(run('rangedAccuracy(dart())'),.2);
 run('upB(castle,1)');
 assert.equal(run('dart().hp'),75,'paid Elite research preserves missing HP');
 assert.equal(run("mhp(dart())"),85);
 assert.equal(run("combatArmor(dart(),'p')"),2);
 assert.equal(run('rangedAccuracy(dart())'),.3);
 assert.equal(run('rangedAccuracy({k:"arambai",t:1})'),.2);
 assert.equal(run('S.tech[0].atkb.arambai'),3);
 assert.equal(run('CK_UNIT_PROJECTION.project(S,0,W,H).units.find(u=>u.kind==="arambai").pose.elite'),true);
});

test('an Arambai dart misses at fixed aim and hits at most one hostile target for full damage after reload',()=>{
 const run=game(27);
 run(`globalThis.thrower=addU(0,'arambai',20,20);
  globalThis.primary=addU(1,'arc',24,20);
  globalThis.nearby=addU(1,'arc',24,21.25);
  globalThis.second=addU(1,'arc',24,21.5);
  globalThis.friend=addU(0,'arc',24,21.25);
  const rng=S.r;S.r=()=>.75;launchProjectile(thrower,primary);S.r=rng;
  globalThis.dartAim=()=>({x:S.pj[0].tx,y:S.pj[0].ty});`);
 assert.deepEqual(json(run,'dartAim()'),{x:24,y:21.25});
 assert.equal(run("saveG(false,'ck_arambai_dart')"),true);
 assert.equal(run("loadG(false,'ck_arambai_dart')"),true);
 assert.deepEqual(json(run,'dartAim()'),{x:24,y:21.25});
 assert.equal(run("CK_UNIT_PROJECTION.project(S,0,W,H).battlefield.projectiles[0].style"),'dart');
 const health=json(run,"S.us.map(u=>u.hp)");
 run('pjs(1)');
 assert.deepEqual(json(run,"S.us.map(u=>u.hp)"),health.map((hp,index)=>index===2?hp-12:hp));
 assert.equal(run('S.pj.length'),0);

 run(`const arambai=S.us[0],archer=S.us[1];
  archer.p=[[24,25]];S.tech[0].ballistics=1;
  globalThis.aimWithBallistics=projectileAim(arambai,archer);
  S.tech[0].ballistics=0;
  globalThis.aimWithoutBallistics=projectileAim(arambai,archer);
  const ram=addU(1,'ram',23,20),before=ram.hp;
  dmgT(arambai,ram);globalThis.ramDamage=before-ram.hp;`);
 assert.ok(run('aimWithBallistics.ty>aimWithoutBallistics.ty'));
 assert.equal(run('ramDamage'),2);
});

test('Burmese military upgrades modify real cavalry-vs-ranged and Battle Elephant armor',()=>{
 const run=game(27);
 run('CIV[27].fx(0)');
 const infantry={k:'mil',t:0,x:25,y:30},enemy={k:'mil',t:1,x:26,y:30,hp:500,p:[]};
 run("globalThis.melee="+JSON.stringify(infantry)+";globalThis.enemy="+JSON.stringify(enemy));
 const hit=()=>run("(()=>{enemy.hp=500;dmgT(melee,enemy);return 500-enemy.hp})()");
 run('S.age[0]=1');
 const feudal=hit();run('S.age[0]=2');assert.equal(hit(),feudal+1);
 run('S.age[0]=3');assert.equal(hit(),feudal+2);
 const p0=run("combatArmor({k:'batele',t:0},'p')");
 assert.equal(p0,run("combatArmor({k:'batele',t:1},'p')")+1);
 run("globalThis.cavalry={k:'knight',t:0,x:20,y:25};globalThis.ranged={k:'rattan',t:1,x:22,y:25,hp:500,p:[]}");
 const anti=()=>run("(()=>{ranged.hp=500;dmgT(cavalry,ranged);return 500-ranged.hp})()");
 const raw=anti();
 const mountedArcher="(()=>{const archer={...ranged,k:'arc',hp:500};dmgT({k:'cavarch',t:0,x:20,y:25},archer);return 500-archer.hp})()";
 const archerBefore=run(mountedArcher);
 assert.equal(run("research(castle,'ut27')"),true);
 run('upB(castle,40.1)');
 assert.equal(anti(),raw+4,'Manipur Cavalry bonus only versus ranged');
 assert.equal(run(mountedArcher),archerBefore+4,'Manipur also applies to mounted archers');
 assert.deepEqual(json(run,"researchCost(castle,'ut27p')"),{f:400,w:300});
 assert.equal(run("research(castle,'ut27p')"),true);
 run('upB(castle,40.1)');
 assert.equal(run("combatArmor({k:'batele',t:0},'p')"),p0+1);
 assert.equal(run("combatArmor({k:'batele',t:0},'m')"),run("combatArmor({k:'batele',t:1},'m')")+2);
 run('S.civ[0]=0');
 assert.equal(anti(),raw,'changing faction removes the researched Manipur bonus');
});

test('Vietnamese discovery preserves enemy starting positions without sharing current sight',()=>{
 const run=game(28);
 run(`globalThis.startingCenter=S.startingTownCenters.find(point=>point.t===1);
  globalThis.original=addB(1,'tc',startingCenter.x-1.5,startingCenter.y-1.5,true);
  globalThis.extra=addB(1,'tc',53,47,true);
  globalThis.startTile=Math.floor(startingCenter.y)*W+Math.floor(startingCenter.x);
  S.ex.fill(0);fog();
  globalThis.field=team=>CK_UNIT_PROJECTION.project(S,team,W,H).battlefield;`);
 const point=json(run,'({x:startingCenter.x,y:startingCenter.y})');
 assert.deepEqual(json(run,'field(0).startingEnemyTownCenters'),[point]);
 assert.deepEqual(json(run,'field(1).startingEnemyTownCenters'),[]);
 assert.equal(run('field(0).visible.includes(startTile)'),false);
 assert.equal(run('field(0).enemies.some(e=>e.id===original.netId||e.id===extra.netId)'),false);
 assert.equal(run('S.ex[startTile]'),0);
 run("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.deepEqual(json(run,'field(0).startingEnemyTownCenters'),[]);
 run("S.dip[0][1]=S.dip[1][0]='enemy';original.hp=0");
 assert.equal(run("saveG(false,'ck-vietnamese-start')&&loadG(false,'ck-vietnamese-start')"),true);
 assert.deepEqual(json(run,'field(0).startingEnemyTownCenters'),[point]);
 assert.equal(run(`const old=JSON.parse(localStorage.getItem('ck-vietnamese-start'));delete old.startingTownCenters;
  localStorage.setItem('ck-vietnamese-legacy',JSON.stringify(old));loadG(false,'ck-vietnamese-legacy')`),true);
 assert.deepEqual(json(run,'field(0).startingEnemyTownCenters'),[]);
});

test('Imperial Skirmisher uses paid allied access and retains completed rank after a treaty ends',()=>{
 const run=game(0);
 run(`S.civ=[0,28];S.age=[2,3];
  globalThis.range=addB(0,'rng',25,25,true);
  globalThis.other=addB(1,'rng',32,30,true);
  globalThis.send=(building,team,value)=>CK_GAME_COMMANDS.execute({type:'research',entities:[building.netId],value},team,0);
  globalThis.access=(building,team,world=S)=>CK_GAME_COMMANDS.buildingOptions(world,team,building).find(o=>o.value==='imperialSkirmisher');
  globalThis.skirm=addU(0,'skirm',25,23);
  globalThis.archer=addU(1,'arc',28,23);
  globalThis.viet=addU(1,'skirm',32,27);CIV[28].fx(1);viet.hp+=S.tech[1].hpb.skirm;`);
 assert.equal(run('access(range,0)'),undefined);
 assert.equal(run("send(range,0,'imperialSkirmisher')"),false);
 assert.match(run('access(other,1).locked'),/Elite Skirmisher/);
 run("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.match(run('access(range,0).locked'),/Imperial Age/);
 run('S.age[0]=3');
 assert.equal(run("send(range,0,'imperialSkirmisher')"),false);
 const quote=json(run,'access(range,0).cost');
 assert.deepEqual(quote,{w:300,g:300});
 assert.equal(run("send(range,0,'elsk')"),true);
 assert.equal(run("send(other,1,'elsk')"),true);
 run('upB(range,60);upB(other,60)');
 assert.equal(run('viet.hp'),42);
 assert.equal(run("send(range,0,'imperialSkirmisher')"),true);
 assert.deepEqual(json(run,'[S.res[0].w,S.res[0].g,range.rs.t]'),[9470,9570,50]);
 run(`S.dip[0][1]=S.dip[1][0]='enemy';upB(range,15);
  globalThis.rankEntry=world=>technologyTreeModel(0,world).buildings.find(b=>b.id==='rng').research.find(r=>r.id==='imperialSkirmisher')`);
 assert.deepEqual(json(run,'[rankEntry(S).state,rankEntry(S).remaining]'),['researching',35]);
 assert.equal(run('rankEntry({...S,bs:[]})'),undefined);
 assert.equal(run('access(range,0)'),undefined);
 assert.equal(run("send(range,0,'imperialSkirmisher')"),false);
 run('upB(range,35)');
 assert.equal(run('rankEntry(S).state'),'researched');
 assert.deepEqual(json(run,"[unitName('skirm',0),skirm.hp,attackRange(skirm),attackMinimumRange(skirm),combatArmor(skirm,'p'),skirmisherBonus(skirm,archer)]"),['Imperial Skirmisher',35,5,1,5,5]);
 assert.equal(run("access(range,0).locked"),'Researched');
 assert.equal(run("const hp=archer.hp;dmgT(skirm,archer);hp-archer.hp"),run("9-combatArmor(archer,'p')"));
 assert.equal(run("train(range,'skirm')"),true);
 assert.equal(run("range.q[0].t"),22);
 assert.equal(run("saveG(false,'ck-imperial-skirm')&&loadG(false,'ck-imperial-skirm')"),true);
 assert.equal(run("unitName('skirm',0)"),'Imperial Skirmisher');
 assert.equal(run("mhp(S.us.find(u=>u.t===1&&u.k==='skirm'))"),42);
 assert.equal(run("rsOf({k:'rng',t:0},[9,28],{civ:[9,28],dip:[['self','ally']]}).includes('imperialSkirmisher')"),false);
});

test('Vietnamese Conscription displays an automatic grant and never queues or charges a Castle',()=>{
 const run=game(28);
 run(`S.age[0]=2;
  globalThis.consEntry=world=>technologyTreeModel(0,world).buildings.find(b=>b.id==='castle').research.find(t=>t.id==='cons');
  globalThis.consOrder=()=>CK_GAME_COMMANDS.execute({type:'research',entities:[castle.netId],value:'cons'},0,0);
  globalThis.stock=JSON.stringify(S.res[0]);
  grantCivilizationAgeResearch(0)`);
 assert.deepEqual(json(run,'[consEntry(S).cost,consEntry(S).duration,treeTimeLabel(consEntry(S)),consEntry(S).state]'),[{},0,'Automatic','locked']);
 assert.equal(run('consOrder()'),false);
 assert.equal(run('S.tech[0].cons'),undefined);
 assert.equal(run('consEntry({...S,civ:[0,28]}).duration'),run('TE.cons.t'));
 run('S.age[0]=3;grantCivilizationAgeResearch(0);grantCivilizationAgeResearch(0)');
 assert.equal(run('consEntry(S).state'),'researched');
 assert.equal(run('consOrder()'),false);
 assert.equal(run('castle.rs??null'),null);
 assert.equal(run('JSON.stringify(S.res[0])===stock'),true);
});

test('Vietnamese economic research uses the discounted host quote and twice the work rate',()=>{
 const run=game(28);
 run(`globalThis.home=addB(0,'tc',18,20,true);
  globalThis.comparison=addB(1,'tc',28,22,true);
  globalThis.academy=addB(0,'univ',35,22,true);
  globalThis.camp=addB(0,'lumber',42,23,true);
  globalThis.order=(b,team,k)=>CK_GAME_COMMANDS.execute({type:'research',entities:[b.netId],value:k},team,0);
  globalThis.quote=(b,team,k)=>CK_GAME_COMMANDS.buildingOptions(S,team,b).find(o=>o.value===k)?.cost;`);
 assert.deepEqual(json(run,"quote(home,0,'wheel')"),{f:175});
 assert.deepEqual(json(run,"quote(comparison,1,'wheel')"),{f:175,w:50});
 assert.deepEqual(json(run,"quote(dock,0,'fishingLines')"),{f:50});
 assert.deepEqual(json(run,"quote(camp,0,'twoManSaw')"),{f:300});
 assert.deepEqual(json(run,"quote(academy,0,'crane')"),json(run,'TE.crane.cost'));
 assert.equal(run("technologyTreeModel(0).buildings.find(b=>b.id==='tc').research.find(t=>t.id==='wheel').duration"),run('TE.wheel.t/2'));
 assert.equal(run("order(home,0,'wheel')&&order(comparison,1,'wheel')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].w,S.res[1].f,S.res[1].w]'),[9825,10000,9825,9950]);
 run('upB(home,TE.wheel.t/2-.5);upB(comparison,TE.wheel.t/2-.5)');
 assert.equal(run('S.tech[0].wheel'),undefined);
 run('upB(home,.5);upB(comparison,.5)');
 assert.equal(run('S.tech[0].wheel'),1);
 assert.equal(run('S.tech[1].wheel'),undefined);
 assert.equal(run("order(dock,0,'fishingLines')"),true);
 run('upB(dock,TE.fishingLines.t/2)');
 assert.equal(run('S.tech[0].fishingLines'),1);
 const fishingSpeed=run("gm({t:0,k:'fish'},{k:'f',fi:1})");
 assert.equal(fishingSpeed,1.1);
 assert.equal(run("gatherCapacity({t:0,k:'fish'})"),15);
 assert.equal(run("order(dock,0,'gillnets')"),true);
 run('upB(dock,TE.gillnets.t/2)');
 assert.equal(run("gatherCapacity({t:0,k:'fish'})"),20);
 assert.ok(Math.abs(run("gm({t:0,k:'fish'},{k:'f',fi:1})")-1.21)<1e-9);
 assert.equal(run("order(academy,0,'chem')"),true);
 run('upB(academy,TE.chem.t/2)');
 assert.equal(run('S.tech[0].chem'),undefined);
});

test('Rattan Archer paid ranks use updated stats, free Conscription and preserve damage on older saves',()=>{
 const run=game(28);
 run(`S.age[0]=2;CIV[28].fx(0);
  globalThis.home=addB(0,'tc',17,23,true);
  globalThis.rattan=addU(0,'rattan',24,24);
  globalThis.cavalry=addU(0,'cavarch',25,25);
  globalThis.spear=addU(1,'spear',27,24);
  globalThis.order=(b,k)=>CK_GAME_COMMANDS.execute({type:'research',entities:[b.netId],value:k},0,0);`);
 const stats=()=>json(run,"[unitName('rattan',0),mhp(rattan),attackRange(rattan),combatArmor(rattan,'p'),rangedAccuracy(rattan),unitSpeed(rattan),unitSight(rattan),attackReload(rattan)]");
 assert.deepEqual(stats(),['Rattan Archer',42,4,4,.8,1.1,6,2]);
 assert.equal(run('mhp(cavalry)'),run('U.cavarch.hp'));
 assert.equal(run("train(castle,'rattan')"),true);
 assert.equal(run("castle.q[0].t"),16);
 assert.equal(run("cancelQ(castle)"),true);
 assert.equal(run("order(castle,'eliteRattanArcher')"),false);
 assert.equal(run("order(home,'age')"),true);
 run('upB(home,200)');
 assert.equal(run('S.tech[0].cons'),1);
 assert.equal(run("trainRate(castle,'rattan')"),4/3);
 assert.equal(run("order(castle,'eliteRattanArcher')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].w,S.res[0].g,castle.rs.t]'),[8200,10000,8450,45]);
 run('rattan.hp-=11;upB(castle,45);globalThis.rattanId=rattan.netId');
 assert.deepEqual(stats(),['Elite Rattan Archer',48,5,6,.9,1.1,6,2]);
 assert.equal(run('rattan.hp'),37);
 assert.equal(run('const hp=spear.hp;dmgT(rattan,spear);hp-spear.hp'),run("9-combatArmor(spear,'p')"));
 assert.equal(run(`saveG(false,'ck-rattan-current');
  const old=JSON.parse(localStorage.getItem('ck-rattan-current'));delete old.vietnameseArcherBalance;
  old.tech[0].hpb.rattan=5;old.us.find(u=>u.netId===rattanId).hp=39;delete old.tech[0].cons;
  localStorage.setItem('ck-rattan-legacy',JSON.stringify(old));loadG(false,'ck-rattan-legacy')`),true);
 assert.deepEqual(json(run,"[S.us.find(u=>u.netId===rattanId).hp,unitMaxHealth('rattan',0),S.tech[0].cons]"),[37,48,1]);
});

test('Vietnamese Chatras pays the Castle price and updates both Battle Elephant ranks',()=>{
 const run=game(28);
 run(`S.age[0]=2;
  globalThis.elephant=addU(0,'batele',24,28);elephant.hp-=23;
  globalThis.foreign=addU(1,'batele',35,25);
  globalThis.buy=key=>CK_GAME_COMMANDS.execute({type:'research',entities:[castle.netId],value:key},0,0);`);
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,castle).find(o=>o.value==='ut28').cost"),{f:250,g:250});
 assert.equal(run("buy('ut28p')"),false,'Paper Money requires Imperial Age');
 run('S.res[0].f=249');
 assert.equal(run("buy('ut28')"),false);
 run('S.res[0].f=10000');
 assert.equal(run("buy('ut28')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g,castle.rs.t]'),[9750,9750,40]);
 run('upB(castle,39)');
 assert.equal(run('elephant.hp'),227);
 run('upB(castle,1)');
 assert.deepEqual(json(run,'[elephant.hp,mhp(elephant),foreign.hp]'),[327,350,300]);
 assert.equal(run("buy('ut28')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(stable,'heavyBatele')"),true);
 run("upB(stable,TE.heavyBatele.t);globalThis.next=addU(0,'batele',25,29)");
 assert.deepEqual(json(run,'[elephant.hp,mhp(elephant),next.hp,foreign.hp]'),[377,400,400,300]);
 assert.equal(run("saveG(false,'ck-chatras')&&loadG(false,'ck-chatras')"),true);
 assert.equal(run("S.us.find(u=>u.netId===elephant.netId).hp"),377);
});

test('Vietnamese Paper Money credits actual chopping and persists through a save mid-trip',()=>{
 const run=game(28);
 run(`globalThis.worker=addU(0,'vil',49.5,24.5);
  globalThis.lumber=addB(0,'lumber',48,22,true);
  globalThis.tree=addN('w',49,24,100,0);worker.o='g';worker.ct='w';worker.tg=tree;
  globalThis.buy=()=>CK_GAME_COMMANDS.execute({type:'research',entities:[castle.netId],value:'ut28p'},0,0);`);
 assert.deepEqual(json(run,"CK_GAME_COMMANDS.buildingOptions(S,0,castle).find(o=>o.value==='ut28p').cost"),{f:550,w:200});
 assert.equal(run('buy()'),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].w,S.res[0].g,castle.rs.t]'),[9450,9800,10000,60]);
 run('upB(castle,59);upU(worker,1)');
 assert.equal(run('S.res[0].g'),10000);
 run('upB(castle,1);globalThis.woodBefore=tree.amt;upU(worker,1)');
 assert.ok(Math.abs(run('S.res[0].g-10000-(woodBefore-tree.amt)*.038'))<1e-9);
 assert.ok(run('S.res[0].g')>10000);
 assert.equal(run('S.res[0].w'),9800);
 run('globalThis.workerId=worker.netId;globalThis.goldBefore=S.res[0].g;globalThis.carried=worker.car');
 assert.equal(run("saveG(false,'ck-paper-money')&&loadG(false,'ck-paper-money')"),true);
 assert.equal(run('S.res[0].g'),run('goldBefore'));
 run(`globalThis.loaded=S.us.find(u=>u.netId===workerId);
  loaded.ret=1;loaded.dropKey=dropoffKey(S.bs.find(b=>b.k==='lumber'));upU(loaded,1);`);
 assert.equal(run('S.res[0].g'),run('goldBefore'),'deposit adds only the stored wood');
 assert.equal(run('S.res[0].w'),9800+run('carried'));
 run(`const ally=addU(1,'vil',49.5,24.5);S.dip[0][1]=S.dip[1][0]='ally';S.tech[1].ut28p=1;
  ally.o='g';ally.ct='w';ally.tg=loaded.tg;upU(ally,1);`);
 assert.equal(run('S.res[1].g'),10000);
 run('S.tech[0].axe=1;loaded.tg.amt=.1;upU(loaded,1)');
 assert.ok(Math.abs(run('S.res[0].g-goldBefore')-.1*.038)<1e-9,'credit is capped by wood left in the tree');
});

test('Portuguese unique building, unit rank and paid research survive same-build save/load',()=>{
 const run=game(26);
 run("for(let i=0;i<6;i++)addB(0,'house',4+i*3,39,true);globalThis.feitoria=addB(0,'feitoria',47,24,true)");
 assert.equal(run("research(castle,'eliteOrganGun')"),true);
 run('upB(castle,60.1)');
 assert.equal(run("research(castle,'ut26')"),true);
 run('upB(castle,32.1)');
 const health=run("mhp({k:'orgun',t:0})");
 assert.equal(run("saveG(false,'ck_expansion_29')"),true);
 run('S.civ[0]=0;S.tech[0]={};S.bs=[]');
 assert.equal(run("loadG(false,'ck_expansion_29')"),true);
 assert.equal(run('S.civ[0]'),26);
 assert.equal(run('hasCircumnavigation(0)'),true);
 assert.equal(run("trainRate(S.bs.find(b=>b.k==='dock'),'caravel')"),4/3);
 assert.equal(run("mhp({k:'orgun',t:0})"),health);
 assert.equal(run("S.bs.filter(b=>b.t===0&&b.k==='feitoria'&&b.hp>0).length"),1);
 assert.equal(run("popOf(0)")>=20,true);
});

test('Manipur Cavalry survives high pierce armour, respects bonus resistance and requires completed research',()=>{
 const run=game(27);
 run(`S.tech[1]={armR:1,armR2:1,armR3:1};
  globalThis.volley=(kind='cavarch',target='rattan')=>{
   const victim={k:target,t:1,x:21,y:25,hp:500,p:[]};
   dmgT({k:kind,t:0,x:20,y:25},victim);
   return 500-victim.hp;
  }`);
 assert.ok(run("combatArmor({k:'rattan',t:1},'p')>U.cavarch.dmg"));
 const unchanged=json(run,"[volley('arc'),volley('cavarch','spear')]");
 const dart=run("volley('arambai')");
 assert.equal(run("research(castle,'ut27')"),true);
 run('upB(castle,TE.ut27.t-1)');
 assert.equal(run('volley()'),1);
 run('upB(castle,1)');
 assert.equal(run('volley()'),4);
 assert.equal(run("volley('arambai')"),dart+4);
 assert.deepEqual(json(run,"[volley('arc'),volley('cavarch','spear')]"),unchanged);
 run('S.civ[1]=34');
 assert.ok(Math.abs(run('volley()')-2.4)<1e-8);
 run('S.civ[0]=0');
 assert.equal(run('volley()'),1);
});

test('Burmese infantry benefits follow the current age even with a fresh scenario research ledger',()=>{
 const run=game(27);
 run(`globalThis.strike=kind=>{
  const target={k:'vil',t:1,x:21,y:20,hp:500,p:[]};
  dmgT({k:kind,t:0,x:20,y:20},target);
  return 500-target.hp;
 }`);
 for(const kind of ['mil','spear','knight']){
  const base=run("S.age[0]=0;strike('"+kind+"')");
  for(let age=1;age<=3;age++){
   assert.equal(run("S.age[0]="+age+";strike('"+kind+"')"),base+(kind==='knight'?0:age));
  }
 }
});

test('Portuguese age HP scales with shared naval hull ranks and preserves wounds on conversion',()=>{
 const run=game();
 run(`S.tech[0].chem=1;CIV[26].fx(0);
  globalThis.shipResearch=k=>{if(!research(dock,k))throw Error(k);upB(dock,TE[k].t)};
  globalThis.ours=addU(0,'mon',30,30);globalThis.theirs=addU(1,'mon',32,30);
  globalThis.boats=['gal','fire','hulk'].map(k=>addU(0,k,24,25));boats.forEach(b=>b.hp-=8);
  shipResearch('warHulk');shipResearch('carrack');`);
 for(const [i,kind,base,ranked] of [[0,'gal',110,155],[1,'fire',110,120],[2,'hulk',85,135]]){
  const expected=ranked+Math.round(ranked*.2);
  run('globalThis.boat=boats['+i+']');
  assert.deepEqual(json(run,'[boat.hp,mhp(boat)]'),[expected-8,expected],kind);
  assert.equal(run("addU(0,'"+kind+"',24,26).hp"),expected);
  run('completeConversion(theirs,boat)');
  assert.deepEqual(json(run,'[boat.hp,mhp(boat)]'),[base-8,base]);
  run('completeConversion(ours,boat)');
  assert.deepEqual(json(run,'[boat.hp,mhp(boat)]'),[expected-8,expected]);
 }
 run("globalThis.boat=addU(0,'cgal',24,25);boat.hp-=8;shipResearch('eliteCgal')");
 const ranked=run('U.cgal.hp+TE.eliteCgal.hpb.cgal'),expected=ranked+Math.round(ranked*.2);
 assert.deepEqual(json(run,'[boat.hp,mhp(boat)]'),[expected-8,expected]);
});

test('Portuguese naval promotion migration applies only the missing percentage once',()=>{
 const run=game();
 run(`S.tech[0]={galleon:1,fastFire:1,eliteCgal:1,eliteCaravel:1,hpb:{gal:48,fire:42,cgal:54,caravel:50}};
  for(const k of ['gal','fire','cgal','caravel'])addU(0,k,30,31).hp-=7;
  saveG(false,'old-ships');
  const old=JSON.parse(localStorage.getItem('old-ships'));
  delete old.portugueseShipRanks;localStorage.setItem('old-ships',JSON.stringify(old))`);
 for(const slot of ['old-ships','new-ships']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.deepEqual(json(run,"S.us.map(u=>[u.hp,mhp(u)])"),[[153,160],[149,156],[173,180],[173,180]]);
  assert.equal(run("saveG(false,'new-ships')"),true);
 }
});

function malayGame(){
 const run=game(44);
 run(`S.nodes=[];S.rel=[];S.el.fill(0);S.vs.fill(1);S.ex.fill(1);popLimit=200;
  globalThis.bar=addB(0,'bar',12,30,true);globalThis.tc=addB(0,'tc',21,30,true);
  globalThis.command=(site,type,value)=>CK_GAME_COMMANDS.execute({type,value,entities:[site.netId]},0,2)`);
 return run;
}

test('Malay Castle orders fit two Karambits in one slot and preserve wounds after Elite research and reload',()=>{
 const run=malayGame();
 assert.equal(run("CIV[44].n"),'Malay');
 assert.equal(run("trOf({...castle,t:1}).includes('karambit')"),false);
 run('S.age[0]=2;popLimit=10;for(let i=0;i<9;i++)addU(0,"vil",25+i,28)');
 assert.equal(run("command(castle,'research','eliteKarambit')"),false);
 for(const expected of [9.5,10]){
  assert.equal(run("command(castle,'train','karambit')"),true);
  assert.equal(run('popOf(0)'),expected);
 }
 assert.equal(run("command(castle,'train','karambit')"),false);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g]'),[9950,9970]);
 run(`upB(castle,6);globalThis.blade=S.us.find(u=>u.k==='karambit')`);
 assert.equal(run('blade.hp'),30);
 assert.equal(run('livePopulation(0)'),9.5);
 assert.equal(run('popOf(0)'),10);
 run('upB(castle,6);blade.hp-=6;S.age[0]=3');
 assert.equal(run("command(castle,'research','eliteKarambit')"),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g]'),[9050,9370]);
 run('upB(castle,39)');
 assert.equal(run('blade.hp'),24);
 run('upB(castle,1)');
 assert.equal(run("saveG(false,'karambits')&&loadG(false,'karambits')"),true);
 assert.deepEqual(json(run,"S.us.filter(u=>u.k==='karambit').map(u=>u.hp)"),[34,40]);
 assert.equal(run("unitName('karambit',0)"),'Elite Karambit Warrior');
 assert.equal(run('livePopulation(0)'),10);
});

test('Malay rapid advances grant free infantry armour and improve Battle Elephant prices',()=>{
 const run=malayGame();
 run(`S.age[0]=0;addB(0,'mill',38,32,true);addB(0,'univ',44,32,true);addB(0,'siege',52,32,true)`);
 for(const [age,key] of [[1,'armI'],[2,'armI2'],[3,'armI3']]){
  assert.equal(run("research(tc,'age')"),true);
  run(`upB(tc,AG[${age}].t/1.66-.1)`);
  assert.equal(run('S.age[0]'),age-1);
  run('upB(tc,.2)');
  assert.equal(run('S.age[0]'),age);
  assert.equal(run('S.tech[0].'+key),1);
  assert.equal(run('S.tech[1].'+key),undefined);
  if(age>=2)assert.deepEqual(json(run,"unitTrainingCost(0,'batele')"),age===2?{f:75,g:53}:{f:65,g:46});
 }
});

test('Forced Levy changes only new Militia charges and preserves the former payment on cancellation',()=>{
 const run=malayGame();
 assert.equal(run("train(bar,'mil')"),true);
 const before=json(run,'bar.q[0].paidCost');
 assert.equal(run("command(castle,'research','ut44p')"),true);
 run('upB(castle,39)');
 assert.deepEqual(json(run,"unitTrainingCost(0,'mil')"),before);
 run('upB(castle,1)');
 assert.equal(run('cancelQ(bar)'),true);
 assert.deepEqual(json(run,'[S.res[0].f,S.res[0].g]'),[9150,9500]);
 run('S.res[0].g=0');
 assert.equal(run("command(bar,'train','mil')"),true);
 assert.deepEqual(json(run,'bar.q[0].paidCost'),{f:65});
 assert.equal(run('S.res[0].f'),9085);
 assert.equal(run('cancelQ(bar)'),true);
 assert.equal(run('S.res[0].f'),9150);
 assert.equal(run('S.res[0].g'),0);
});

test('Malay Dock sight follows diplomacy while Thalassocracy arms only its owner’s empty Docks',()=>{
 const run=malayGame();
 run(`globalThis.otherDock=addB(1,'dock',40,30,true);globalThis.victim=addU(1,'mil',34,16)`);
 const base=run('buildingSight(otherDock)');
 assert.equal(run('buildingSight(dock)'),base+6);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run('buildingSight(otherDock)'),base+6);
 run("setDiplomacy(0,1,'enemy')");
 assert.equal(run('buildingSight(otherDock)'),base);
 assert.equal(run("command(castle,'research','ut44')"),true);
 run('upB(castle,39);S.pj=[];dock.cd=0;upB(dock,1)');
 assert.equal(run('S.pj.length'),0);
 run('upB(castle,1);S.pj=[];dock.cd=0;upB(dock,1)');
 assert.equal(run('S.pj.length'),1);
 run("addU(0,'mil',45,31);otherDock.cd=0;upB(otherDock,1)");
 assert.equal(run('S.pj.length'),1);
});

test('Karambit attacks counter Eagles and Varangian Guards at both ranks',()=>{
 const run=malayGame();
 run(`globalThis.blade=addU(0,'karambit',30,30);
  globalThis.targets=['mil','eagle','varangian'].map((k,i)=>addU(1,k,31,29+i));
  globalThis.damage=()=>targets.map(target=>{
   target.hp=500;dmgT(blade,target);return 500-target.hp+combatArmor(target,'m')
  })`);
 assert.deepEqual(json(run,'damage()'),[7,9,9]);
 assert.equal(run("combatArmor(blade,'p')"),1);
 assert.equal(run("research(castle,'eliteKarambit')"),true);
 run('upB(castle,40)');
 assert.deepEqual(json(run,'damage()'),[8,10,10]);
 assert.equal(run("combatArmor(blade,'m')"),1);
});

test('Malay fishing ships spend exactly 67 wood per successful trap',()=>{
 const run=malayGame();
 run("S.wt.fill(1);S.nd.fill(null);S.res[0].w=133;globalThis.boat=addU(0,'fish',30,30)");
 assert.equal(run('deployFishTrap([boat,boat])'),1);
 assert.equal(run('S.res[0].w'),66);
 assert.equal(run('S.nodes.filter(n=>n.trap).length'),1);
 assert.equal(run('fishTrapCost(1)'),100);
});
