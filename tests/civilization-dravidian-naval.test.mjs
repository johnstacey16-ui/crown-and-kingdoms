import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {researchScenario} from './helpers/ai-research.mjs';
import {blacksmithArmorFixture,headlessGame} from './helpers/headless-game.mjs';

function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.dravEval=code=>eval(code);',sandbox);
 const run=sandbox.dravEval;
 run("seedOv=371126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[37,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.bar=addB(0,'bar',18,12,true);globalThis.range=addB(0,'rng',27,12,true);globalThis.castle=addB(0,'castle',35,12,true);globalThis.dock=addB(0,'dock',45,12,true);globalThis.siege=addB(0,'siege',52,12,true)");
 return run;
}
const copy=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('Dravidian stable ID, Castle Urumi line and Imperial Dock warship',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[36].n'),'Bohemians');
 assert.equal(run('CIV[37].n'),'Dravidians');
 assert.equal(run("trOf(castle).includes('urumi')"),true);
 assert.equal(run("trOf({k:'castle',t:1}).includes('urumi')"),false);
 for(const key of ['ut37','ut37p','eliteUrumi'])
  assert.equal(run("rsOf(castle).includes('"+key+"')"),true);
 assert.equal(run("trOf(dock).includes('thirisadai')"),true);
 assert.equal(run("trOf({k:'dock',t:1}).includes('thirisadai')"),false);
 assert.equal(run("rsOf(dock).includes('eliteThirisadai')"),false);
 assert.equal(run("research(dock,'eliteThirisadai')"),false);
});

test('regional Elephant Archer is Castle-age Dravidian production, not global cavalry access',()=>{
 const run=game();
 assert.equal(run("trOf(range).includes('eled')"),true);
 assert.equal(run("trOf(range).includes('cavarch')"),false);
 assert.equal(run("trOf({k:'rng',t:1}).includes('eled')"),false);
 assert.equal(run("unitEffectiveAge(0,'eled')"),2);
 assert.equal(run("unitEffectiveAge(1,'eled')"),3);
 run('S.age[0]=1');
 assert.equal(run("train(range,'eled')"),false);
 run('S.age[0]=2');
 assert.equal(run("train(range,'eled')"),true);
 assert.equal(run('range.q[0].k'),'eled');
});

test('Dravidian Castle research offers paid Medical Corps, Wootz Steel and Elite Urumi',()=>{
 const run=game();
 run('S.age[0]=2');
 assert.equal(run("research(castle,'eliteUrumi')"),false);
 assert.equal(run("research(castle,'ut37p')"),false);
 assert.equal(run("research(castle,'ut37')"),true);
 assert.equal(run('S.res[0].f'),9700);
 assert.equal(run('S.res[0].g'),9800);
 run('upB(castle,TE.ut37.t+1)');
 assert.equal(run('S.tech[0].ut37'),1);
 assert.equal(run("research(castle,'ut37')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(castle,'ut37p')"),true);
 run('upB(castle,TE.ut37p.t+1)');
 assert.equal(run('S.tech[0].ut37p'),1);
 assert.equal(run("train(castle,'urumi')"),true);
 assert.deepEqual(copy(run,'[castle.q[0].t,castle.q[0].paidCost]'),[9,{f:65,g:20}]);
 run("upB(castle,8)");
 assert.equal(run("S.us.some(u=>u.k==='urumi')"),false);
 run("upB(castle,1);globalThis.trained=S.us.find(u=>u.k==='urumi');trained.hp-=5");
 assert.deepEqual(copy(run,"[trained.hp,unitSpeed(trained),unitSight(trained),U.urumi.cd,trained.urumiReadyAt-S.t]"),[50,1.1,3,2,24]);
 const resources=copy(run,'S.res[0]');
 assert.equal(run("research(castle,'eliteUrumi')"),true);
 assert.deepEqual(copy(run,'[castle.rs.t,S.res[0].f,S.res[0].g]'),[45,resources.f-900,resources.g-450]);
 run('upB(castle,44)');
 assert.equal(run('trained.hp'),50);
 run('upB(castle,1)');
 assert.deepEqual(copy(run,"[trained.hp,unitMaxHealth('urumi',0),combatArmor(trained,'m'),combatArmor(trained,'p')]"),[60,65,1,0]);
});

test('Dravidian Barracks technology and siege wood discounts flow into real paid queues',()=>{
 const run=game();
 const before=copy(run,"TE.man.cost");
 const reduced=copy(run,"researchCost(bar,'man')");
 assert.equal(reduced.f,Math.ceil(before.f/2));
 assert.equal(reduced.g,Math.ceil(before.g/2));
 assert.equal(copy(run,"researchCost({k:'bar',t:1},'man')").f,before.f);
 for(const key of copy(run,'rsOf(bar)')){
  run("S.tech[0]={}");
  const tech=copy(run,"TE["+JSON.stringify(key)+"]"),bank=copy(run,'S.res[0]');
  if(tech.pre)run("S.tech[0]["+JSON.stringify(tech.pre)+"]=1");
  assert.equal(run("research(bar,"+JSON.stringify(key)+")"),true,key);
  for(const [resource,price] of Object.entries(tech.cost))
   assert.equal(run("S.res[0]["+JSON.stringify(resource)+"]"),bank[resource]-Math.ceil(price/2),key);
  run('upB(bar,TE[bar.rs.k].t)');
  assert.equal(run("S.tech[0]["+JSON.stringify(key)+"]"),1,key);
 }
 const siegeBase=copy(run,'U.ram.cost');
 const siegeCost=copy(run,"unitTrainingCost(0,'ram')");
 assert.equal(siegeCost.w,Math.ceil(siegeBase.w*2/3));
 assert.equal(copy(run,"unitTrainingCost(1,'ram')").w,siegeBase.w);
 const gold=run('S.res[0].g'),wood=run('S.res[0].w');
 assert.equal(run("train(siege,'ram')"),true);
 assert.equal(run('S.res[0].w'),wood-siegeCost.w);
 assert.equal(run('cancelQ(siege)'),true);
 assert.equal(run('S.res[0].w'),wood);
 assert.equal(run('S.res[0].g'),gold);
 assert.deepEqual(copy(run,"unitTrainingCost(0,'batele')"),copy(run,'U.batele.cost'));
 assert.deepEqual(copy(run,"unitTrainingCost(0,'cgal')"),copy(run,'U.cgal.cost'));
 assert.equal(run("train(castle,'treb')"),true);
 assert.deepEqual(copy(run,'castle.q[0].paidCost'),{w:134,g:150});
 assert.deepEqual(copy(run,'[S.res[0].w,S.res[0].g]'),[wood-134,gold-150]);
 assert.equal(run("saveG(false,'dravidian-siege')&&loadG(false,'dravidian-siege')"),true);
 assert.equal(run("cancelQ(S.bs.find(b=>b.k==='castle'))"),true);
 assert.deepEqual(copy(run,'[S.res[0].w,S.res[0].g]'),[wood,gold]);
});

test('Dravidian shore workers and fishing ships carry 25 food on a real trip',()=>{
 const run=game();
 run(`for(let y=13;y<35;y++)for(let x=46;x<65;x++)S.wt[y*W+x]=1;
  globalThis.shoal={netId:nextNetworkEntityId('n'),k:'f',x:46,y:16,s:1,amt:200,fi:1,shoreFish:1};
  globalThis.deep={netId:nextNetworkEntityId('n'),k:'f',x:50,y:21,s:1,amt:200,fi:1};
  for(const n of [shoal,deep]){S.nodes.push(n);S.nd[n.y*W+n.x]=n}
  globalThis.villager=addU(0,'vil',45.5,16.5);
  globalThis.boat=addU(0,'fish',49.5,21.5);
  globalThis.firstTrip=u=>{
   const start=S.res[0].f;
   for(let i=0;i<4500&&S.res[0].f===start;i++)upU(u,1/30);
   return S.res[0].f-start;
  };`);
 run('S.sel=[villager];orderSel(shoal,46.5,16.5);S.sel=[boat];orderSel(deep,50.5,21.5)');
 assert.equal(run('villager.tg===shoal&&boat.tg===deep'),true);
 for(const kind of ['villager','boat']){
  const load=run('firstTrip('+kind+')');
  assert.ok(load>=25&&load<25.02,kind+' first trip: '+load);
 }
 assert.equal(run("saveG(false,'dravidian-fish')&&loadG(false,'dravidian-fish')"),true);
 assert.equal(run("S.us.find(u=>u.k==='vil').tg.shoreFish"),1);
 assert.deepEqual(copy(run,`[{k:'f',fm:1},{k:'f'},{k:'f',an:1}].map(tg=>gatherCapacity({k:'vil',t:0,tg}))`),[10,10,35]);
 assert.equal(run("gatherCapacity({k:'vil',t:1,tg:shoal})"),10);
 assert.equal(run("gatherCapacity({k:'fish',t:1,tg:deep})"),10);
});

test('a real completed age advancement grants 200 wood exactly once and not to other teams',()=>{
 const run=game();
 run("S.age[0]=0;S.age[1]=0;globalThis.lumber=addB(0,'lumber',59,20,true);globalThis.mill=addB(0,'mill',64,20,true)");
 const wood=run('S.res[0].w');
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('S.age[0]'),1);
 assert.equal(run('S.res[0].w'),wood+200);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('S.res[0].w'),wood+200);
});

test('allied Dravidian Docks unlock production only while the Dock is alive and complete',()=>{
 const run=game();
 run("S.civ=[0,37];for(let i=0;i<10;i++)addU(0,'mil',20+i,24)");
 assert.equal(run("train(bar,'mil')"),false);
 run("setDiplomacy(0,1,'ally');dock.done=false");
 assert.equal(run("train(bar,'mil')"),false);
 run('dock.done=true');
 assert.equal(run('capOf(0)'),15);
 assert.equal(run("train(bar,'mil')"),true);
 run("setDiplomacy(0,1,'enemy');upB(bar,99)");
 assert.equal(run('livePopulation(0)'),10);
 assert.equal(run('bar.q[0].t'),0);
 run("setDiplomacy(0,1,'ally');upB(bar,1)");
 assert.equal(run('livePopulation(0)'),11);
 run('dock.hp=0');
 assert.equal(run("train(bar,'mil')"),false);
});

test('Dravidian ranged attack orders sustain the faster reload in real volleys',()=>{
 const run=game();
 run(`globalThis.shots=(kind,team)=>{
  S.us=[];S.pj=[];
  const unit=addU(team,kind,20,29),target=addU(1-team,'mil',22,29);
  unit.o='a';unit.tg=target;unit.st=2;
  const arrivals=[];
  for(let tick=1;arrivals.length<4&&tick<=2400;tick++){
   upU(unit,1/120);
   if(S.pj.length){arrivals.push(tick);S.pj=[]}
  }
  return arrivals.slice(1).map((t,i)=>(t-arrivals[i])/120);
 };`);
 for(const kind of ['skirm','eled']){
  const fast=copy(run,"shots('"+kind+"',0)"),normal=copy(run,"shots('"+kind+"',1)");
  assert.equal(fast.length,3);
  assert.equal(normal.length,3);
  for(let i=0;i<3;i++)assert.ok(Math.abs(fast[i]-normal[i]/1.25)<.03,kind);
 }
 assert.deepEqual(copy(run,"shots('arc',0)"),copy(run,"shots('arc',1)"));
});

test('Paid Medical Corps heals every modelled elephant line and caps health through a reload',()=>{
 const run=game();
 run(`globalThis.herd=['batele','ballistaEle','ele','eled'].map((kind,i)=>addU(0,kind,24+i,27));
  globalThis.foreign=addU(1,'batele',24,29);
  globalThis.infantry=addU(0,'mil',25,29);
  globalThis.dead=addU(0,'batele',30,30);dead.hp=0;
  for(const u of [...herd,foreign,infantry])u.hp=20;`);
 assert.equal(run("research(castle,'ut37')"),true);
 run('upB(castle,44);for(const u of herd)upU(u,2)');
 assert.deepEqual(copy(run,'herd.map(u=>u.hp)'),[20,20,20,20]);
 run('upB(castle,1);for(const u of [...herd,foreign,infantry,dead])upU(u,2)');
 assert.deepEqual(copy(run,'[...herd,foreign,infantry,dead].map(u=>u.hp)'),[21,21,21,21,20,20,0]);
 run("globalThis.ids=herd.map(u=>u.netId);globalThis.newElephant=addU(0,'batele',30,30);newElephant.hp=mhp(newElephant)-.2;upU(newElephant,1)");
 assert.equal(run('newElephant.hp'),run('mhp(newElephant)'));
 assert.equal(run("saveG(false,'ck-medical-corps')&&loadG(false,'ck-medical-corps')"),true);
 run('globalThis.loaded=ids.map(id=>S.us.find(u=>u.netId===id));for(const u of loaded)upU(u,2)');
 assert.deepEqual(copy(run,'loaded.map(u=>u.hp)'),[22,22,22,22]);
});

test('Paid Wootz Steel bypasses troop armour while siege, ships and buildings keep it',()=>{
 const run=game();
 run(`globalThis.urumi=addU(0,'urumi',20,29);
  globalThis.elephant=addU(0,'batele',22,29);
  globalThis.axeman=addU(0,'axe',23,30);
  globalThis.archer=addU(0,'eled',20,31);
  globalThis.enemy=addU(1,'knight',25,30);
  globalThis.treb=addU(1,'treb',29,32);
  globalThis.ship=addU(1,'gal',31,33);
  globalThis.wall=addB(1,'wall',33,34,true);
  globalThis.secondary=addU(1,'knight',25.3,30);
  globalThis.damage=(a,t)=>{t.hp=600;dmgT(a,t);return 600-t.hp};
  globalThis.volley=()=>{enemy.hp=600;launchProjectile(axeman,enemy);pjs(1);return 600-enemy.hp};
  globalThis.results=()=>[damage(urumi,enemy),damage(elephant,enemy),volley(),
   damage(archer,enemy),damage(urumi,treb),damage(elephant,ship),damage(urumi,wall)];`);
 const ordinary=copy(run,'results()');
 assert.equal(run("research(castle,'ut37p')"),true);
 assert.deepEqual(copy(run,'[S.res[0].f,S.res[0].g,castle.rs.t]'),[9350,9450,60]);
 run('upB(castle,59)');
 assert.deepEqual(copy(run,'results()'),ordinary);
 run('upB(castle,1)');
 const steel=copy(run,'results()');
 const meleeArmor=run("combatArmor(enemy,'m')"),pierceArmor=run("combatArmor(enemy,'p')");
 assert.deepEqual(steel,[ordinary[0]+meleeArmor,ordinary[1]+meleeArmor,ordinary[2]+pierceArmor,...ordinary.slice(3)]);
 run('secondary.hp=600;damage(elephant,enemy)');
 assert.equal(run('600-secondary.hp'),3,'trample applies Wootz Steel before reducing damage');
 run('S.civ[0]=0');
 assert.deepEqual(copy(run,'results()'),[...ordinary.slice(0,-1),ordinary.at(-1)-1]);
});

test('Urumi ranks charge against units and resolve one blast per strike',()=>{
 const run=game();
 run(`globalThis.att=addU(0,'urumi',20,29);
  globalThis.primary=addU(1,'eagle',21,29);
  globalThis.close=addU(1,'arc',21.75,29);
  globalThis.far=addU(1,'mil',21.76,29);
  globalThis.friend=addU(0,'mil',21.25,29);
  globalThis.wall=addB(1,'wall',21,30,true);
  globalThis.reset=()=>{for(const v of [primary,close,far,friend,wall])v.hp=600};
  S.t=24;reset();`);
 run('dmgT(att,wall)');
 assert.equal(run('att.urumiReadyAt'),24);
 assert.equal(run('600-wall.hp'),run("Math.max(1,9-combatArmor(wall,'m')+1)"));
 run('primary.y=29.5;reset();dmgT(att,primary)');
 assert.deepEqual(copy(run,'[600-primary.hp,600-close.hp,600-far.hp,600-friend.hp,att.urumiReadyAt]'),[23,0,0,0,48]);
 assert.equal(run('600-wall.hp'),run("Math.max(1,(9-combatArmor(wall,'m')+1)*.5)"));
 run('primary.y=29;reset();dmgT(att,primary)');
 assert.deepEqual(copy(run,'[600-primary.hp,600-close.hp]'),[11,0]);
 run("S.t=48;reset();dmgT({k:'urumi',t:0,x:20,y:29,hp:55,urumiReadyAt:0},primary)");
 assert.deepEqual(copy(run,'[600-primary.hp,600-close.hp,att.urumiReadyAt]'),[11,0,48]);
 run('reset();dmgT(att,primary)');
 assert.deepEqual(copy(run,'[600-primary.hp,600-close.hp,600-far.hp,600-friend.hp,att.urumiReadyAt]'),[23,10.5,0,0,72]);
 assert.equal(run("research(castle,'eliteUrumi')"),true);
 run('upB(castle,45);S.t=72;reset();dmgT(att,primary)');
 assert.deepEqual(copy(run,'[600-primary.hp,600-close.hp,att.urumiReadyAt]'),[29,13,92]);
 assert.equal(run("addU(0,'urumi',20,31).urumiReadyAt-S.t"),20);
});

test('Imperial Thirisadai uses the real paid Dock queue and shared naval upgrades',()=>{
 const run=game();
 run('S.wt[(dock.y-1)*W+dock.x-1]=1;S.age[0]=2');
 assert.equal(run("train(dock,'thirisadai')"),false);
 run('S.age[0]=3;S.res[0].g=59');
 assert.equal(run("train(dock,'thirisadai')"),false);
 run('S.res[0].g=10000');
 assert.equal(run("train(dock,'thirisadai')"),true);
 assert.deepEqual(copy(run,'[dock.q[0].t,dock.q[0].paidCost,S.res[0].w,S.res[0].g]'),[40,{w:180,g:60},9820,9940]);
 run('upB(dock,39)');
 assert.equal(run('S.us.length'),0);
 run("upB(dock,1);globalThis.ship=S.us.find(u=>u.k==='thirisadai')");
 assert.deepEqual(copy(run,"[ship.hp,unitSpeed(ship),unitSight(ship),attackRange(ship),combatArmor(ship,'m'),combatArmor(ship,'p'),U.thirisadai.cd]"),[250,1.25,9,7,2,11,3.45]);
 assert.equal(run('attackReload(ship)'),3.45,'pinned Thirisadai 1750 reload');
 run('S.tech[0].atkR2=1;S.tech[0].careening=1;S.tech[0].dryDock=1');
 assert.equal(run('attackReload(ship)'),3.45);
 assert.deepEqual(copy(run,"[attackRange(ship),combatArmor(ship,'p'),unitSpeed(ship)]"),[10,13,1.25]);
 run("globalThis.univ=addB(0,'univ',33,21,true)");
 assert.equal(run("research(univ,'chem')"),true);
 run('upB(univ,TE.chem.t)');
 assert.equal(run('S.tech[0].atkb.thirisadai'),1);
});

test('Thirisadai lands a main arrow and four weaker hits after saving in flight',()=>{
 const run=game();
 run(`globalThis.ship=addU(0,'thirisadai',21,30);
  globalThis.foeShip=addU(1,'gal',26,30);
  globalThis.damageFromVolley=target=>{
   target.hp=600;launchProjectile(ship,target);pjs(1);return 600-target.hp;
  };
  launchProjectile(ship,foeShip);`);
 assert.equal(run('S.pj.length'),5);
 assert.equal(run("S.pj.filter(p=>p.a.thirisadaiSecondary===true).length"),4);
 assert.equal(run("new Set(S.pj.map(p=>p.ty)).size"),5);
 assert.equal(run("saveG(false,'thirisadai-volley')"),true);
 run(`const bad=JSON.parse(localStorage.getItem('thirisadai-volley'));
  bad.pj[1].a.k='gal';
  localStorage.setItem('thirisadai-invalid',JSON.stringify(bad));`);
 assert.equal(run("loadG(false,'thirisadai-invalid')"),false);
 assert.equal(run("loadG(false,'thirisadai-volley')"),true);
 assert.equal(run("S.pj.filter(p=>p.a.thirisadaiSecondary===true).length"),4);
 const damage=run("globalThis.foeShip=S.us.find(u=>u.k==='gal');globalThis.ship=S.us.find(u=>u.k==='thirisadai');foeShip.hp=600;pjs(1);600-foeShip.hp");
 assert.equal(damage,run("Math.max(0,10-combatArmor(foeShip,'p'))+7+4"));
 run("globalThis.foeFire=addU(1,'fire',26,31);globalThis.foeRam=addU(1,'ram',26,32);globalThis.foeWall=addB(1,'wall',26,33,true);globalThis.foeThirisadai=addU(1,'thirisadai',27,30)");
 assert.equal(run('damageFromVolley(foeFire)'),run("Math.max(1,10-combatArmor(foeFire,'p'))+4"));
 assert.equal(run('damageFromVolley(foeRam)'),8);
 run('S.tech[1].siegeRam=1');
 assert.equal(run('damageFromVolley(foeRam)'),6);
 assert.equal(run('damageFromVolley(foeWall)'),run("Math.max(1,17-combatArmor(foeWall,'p'))+4"));
 assert.equal(run('damageFromVolley(foeThirisadai)'),6);
});

test('current-build saves retain Dravidian ships, charged Urumi state and research',()=>{
 const run=game();
 run("globalThis.ship=addU(0,'thirisadai',45,38);globalThis.sword=addU(0,'urumi',24,30);sword.urumiReadyAt=35;S.tech[0].ut37=1;S.tech[0].ut37p=1");
 assert.equal(run("saveG(false,'dravidians_current_build')"),true);
 run('S.civ[0]=0;S.us=[];S.bs=[];S.tech[0]={}');
 assert.equal(run("loadG(false,'dravidians_current_build')"),true);
 assert.equal(run('S.civ[0]'),37);
 assert.equal(run("S.us.some(u=>u.k==='thirisadai'&&u.t===0)"),true);
 assert.equal(run("S.us.some(u=>u.k==='urumi'&&u.urumiReadyAt===35)"),true);
 assert.deepEqual(copy(run,'[S.vs[30*W+27],S.vs[30*W+28]]'),[1,0]);
 assert.equal(run('S.tech[0].ut37p'),1);
});

test('fishing stops at exact capacity and leaves the excess in the shoal',()=>{
 for(const [team,kind,limit] of [[0,'vil',25],[0,'fish',25],[1,'vil',10],[1,'fish',10]]){
  const run=game();
  run(`S.wt[21*W+50]=1;S.wt[21*W+49]=${kind==='fish'?1:0};
   globalThis.node={netId:nextNetworkEntityId('n'),k:'f',x:50,y:21,s:1,amt:200,fi:1,shoreFish:1};
   S.nodes.push(node);S.nd[21*W+50]=node;
   globalThis.worker=addU(${team},'${kind}',49.5,21.5);
   worker.o='g';worker.tg=node;worker.ct='f';worker.car=${limit}-.001;upU(worker,1/30)`);
  assert.equal(run('worker.car'),limit,kind+' team '+team);
  assert.equal(run('worker.ret'),1);
  assert.ok(Math.abs(run('node.amt')-199.999)<1e-9);
 }
});

test('peer Dock orders pay for a fishing ship and both capacity tiers without sharing personal bonuses',()=>{
 const run=blacksmithArmorFixture(37);
 run(`S.civ=[0,37];setDiplomacy(0,1,'ally');
  globalThis.dock=addB(1,'dock',25,25,true);addB(0,'dock',40,25,true);
  for(let y=20;y<33;y++)for(let x=19;x<25;x++)S.wt[y*W+x]=1;
  globalThis.issue=(type,value,t=1)=>CK_GAME_COMMANDS.execute({type,value,entities:[dock.netId]},t,1)`);
 assert.equal(run('capOf(0)'),15);
 assert.equal(run("issue('train','fish',0)"),false);
 assert.equal(run("issue('train','fish')"),true);
 run("upB(dock,dock.q[0].t);globalThis.boat=S.us.find(u=>u.k==='fish')");
 assert.equal(run('gatherCapacity(boat)'),25);
 for(const [key,time,cap] of [['fishingLines',20,30],['gillnets',30,35]]){
  assert.equal(run(`issue('research','${key}',0)`),false);
  assert.equal(run(`issue('research','${key}')`),true);
  assert.equal(run('gatherCapacity(boat)'),cap-5);
  run(`upB(dock,${time})`);
  assert.equal(run('gatherCapacity(boat)'),cap);
 }
 run(`globalThis.deep={netId:nextNetworkEntityId('n'),k:'f',x:22,y:21,s:1,amt:200,fi:1};
  S.nodes.push(deep);S.nd[21*W+22]=deep;boat.x=21.5;boat.y=21.5;
  globalThis.fishOrder=t=>CK_GAME_COMMANDS.execute({type:'gather',entities:[boat.netId],target:deep.netId},t,2)`);
 assert.equal(run('fishOrder(0)'),false);
 assert.equal(run('fishOrder(1)'),true);
 run('boat.ct="f";boat.car=34.999;upU(boat,1/30)');
 assert.equal(run('boat.car'),35);
 assert.ok(Math.abs(run('deep.amt')-199.999)<1e-9);
 assert.equal(run('S.res[1].w'),9700);
 assert.equal(run('S.res[1].f'),9850);
 assert.equal(run("gatherCapacity(addU(0,'fish',22,23))"),10);
 run("setDiplomacy(0,1,'enemy')");
 assert.equal(run('capOf(0)'),10);
 assert.ok(run("saveG(false,'netfish')&&loadG(false,'netfish')"));
 assert.equal(run("gatherCapacity(S.us.find(u=>u.t===1&&u.k==='fish'))"),35);
 assert.equal(run('capOf(1)'),15);
 assert.equal(run("S.us.find(u=>u.t===1&&u.k==='fish').car"),35);
});

test('Dravidian AI researches Fishing Lines with working boats',()=>{
 const run=researchScenario('dock',['fishingLines','gillnets'],37);
 run("for(let i=0;i<3;i++)addU(1,'fish',20+i,20);plan()");
 assert.equal(run('producer.rs?.k'),'fishingLines');
});
