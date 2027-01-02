import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const config=vm.runInNewContext(readFileSync(new URL('../js/config.js',import.meta.url),'utf8')+'\n;({U,B,TE})');
const asJSON=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+`
  seedOv=765432;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;start();snd=0;
  S.us=[];S.bs=[];S.pj=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.nd.fill(null);
  S.wt.fill(1);S.ex.fill(1);S.vs.fill(1);S.civ=[0,1];S.age=[3,3];S.tech=[{},{}];
  S.res=S.res.map(()=>({f:8000,w:8000,g:8000,s:8000}));
  globalThis.dock=addB(0,'dock',12,12,true);
  globalThis.otherDock=addB(0,'dock',18,12,true);
  globalThis.enemyDock=addB(1,'dock',24,12,true);
  globalThis.univ=addB(0,'univ',12,22,true);
  globalThis.evalCannon=code=>eval(code);
 `,sandbox,{timeout:15000});
 return code=>sandbox.evalCannon(code);
}

test('Cannon Galleon is a distinct Imperial artillery ship, locked until paid Chemistry',()=>{
 const {U,B,TE}=config;
 assert.deepEqual(asJSON(B.dock.tr.slice(0,7)),['fish','gal','fire','demo','cgal','trn','cog']);
 assert.ok(B.dock.tr.includes('turtle'),'additional Korean ship must not displace Cannon Galleons');
 assert.equal(U.cgal.age,3);
 assert.equal(U.cgal.sh,1);
 assert.equal(U.cgal.minR,3);
 assert.equal(U.cgal.rng,10);
 assert.equal(U.cgal.sg,1);
 assert.ok(U.cgal.bb>=40,'specializes in shore fortifications');
 assert.ok(U.cgal.cost.w>0&&U.cgal.cost.g>0);
 assert.ok(B.dock.rs.includes('eliteCgal'));
 assert.equal(TE.eliteCgal.pre,'chem');
 assert.equal(TE.eliteCgal.age,3);
 assert.deepEqual(asJSON(TE.eliteCgal.cost),{w:525,g:500});
 const c=fixture();
 c('S.age[0]=2');
 assert.equal(c("trOf(dock).includes('cgal')"),false);
 assert.equal(c("train(dock,'cgal')"),false);
 c('S.age[0]=3');
 assert.equal(c("trOf(dock).includes('cgal')"),false);
 assert.equal(c("train(dock,'cgal')"),false,'Imperial Age alone cannot unlock cannons');
 assert.equal(c("research(dock,'eliteCgal')"),false,'Elite cannot bypass Chemistry');
 const food=c('S.res[0].f'),gold=c('S.res[0].g');
 assert.equal(c("research(univ,'chem')"),true);
 assert.equal(c('S.res[0].f'),food-300);
 assert.equal(c('S.res[0].g'),gold-200);
 assert.equal(c("train(dock,'cgal')"),false,'queued Chemistry is not yet available');
 c('upB(univ,100)');
 assert.equal(c('S.tech[0].chem'),1);
 assert.equal(c("trOf(dock).includes('cgal')"),true);
 assert.equal(c("trOf(enemyDock).includes('cgal')"),false,'other team remains locked');
 assert.equal(c("trOf(dock,S.civ,[{},{}]).includes('cgal')"),false,'peer-provided technology ledger cannot inherit host tech');
 const wood=c('S.res[0].w'),remainingGold=c('S.res[0].g');
 assert.equal(c("train(dock,'cgal')"),true);
 assert.equal(c('S.res[0].w'),wood-200);
 assert.equal(c('S.res[0].g'),remainingGold-150);
 assert.equal(c('dock.q[0].k'),'cgal');
 assert.equal(c("train(enemyDock,'cgal')"),false,'enemy cannot spoof Cannon Galleon command');
});

test('Cannon Galleons fire actual long-range cannonballs for heavy anti-building damage',()=>{
 const c=fixture();
 c("S.tech[0].chem=1;globalThis.gun=addU(0,'cgal',32.5,33.5);globalThis.target=addB(1,'tower',36,35,true);globalThis.ally=addU(0,'gal',37,36)");
 const targetHP=c('target.hp'),allyHP=c('ally.hp');
 assert.equal(c('attackRange(gun)'),13);
 assert.equal(c('projectileSpeed(gun)'),9);
 c('hit(gun,target)');
 assert.equal(c('S.pj.length'),1);
 assert.equal(c('S.pj[0].a.k'),'cgal');
 assert.equal(c('S.pj[0].tx'),37);
 assert.equal(c('S.pj[0].ty'),36);
 c('pjs(2)');
 assert.equal(c('S.pj.length'),0);
 assert.ok(c('target.hp')<targetHP-60,'artillery deals meaningful siege damage');
 assert.equal(c('ally.hp'),allyHP,'splash must not strike friendly vessels');
});

test('the five Imperial Dromon civilizations train only their own naval artillery line',()=>{
 const c=fixture();
 const owners=c("Array.from(CIV.keys()).filter(i=>trOf(dock,[i],[{}],[3]).includes('dromon')).map(i=>CIV[i].n)");
 assert.deepEqual(Array.from(owners),['Byzantines','Huns','Goths','Romans','Armenians']);
 c('S.civ[0]=3;S.age[0]=2');
 assert.equal(c("train(dock,'dromon')"),false);
 c('S.age[0]=3');
 assert.equal(c("train(dock,'dromon')"),true,'the Imperial Dock needs no Chemistry');
 assert.deepEqual(asJSON(c('dock.q[0].paidCost')),{w:175,g:150});
 assert.equal(c('dock.q[0].t'),65);
 assert.equal(c("trOf(dock,S.civ,[{chem:1},{}],S.age).includes('cgal')||rsOf(dock).includes('eliteCgal')"),false);
 c('upB(dock,65.1)');
 assert.equal(c("S.us.find(u=>u.k==='dromon').hp"),125);
});

test('Dromons respect minimum range and fire a five-stone volley against hostile fortifications',()=>{
 const c=fixture();
 c("S.civ[0]=3;S.el.fill(0);globalThis.ship=addU(0,'dromon',27.5,26.5);globalThis.wall=addB(1,'wall',36,26,true);globalThis.friendly=addU(0,'gal',36.5,26.5);globalThis.close=addU(1,'gal',29.5,26.5);ship.st=2;ship.o='a';ship.tg=close;upU(ship,1/30)");
 assert.equal(c('S.pj.length'),0);
 assert.equal(c('attackMinimumRange(ship)'),3);assert.equal(c('attackRange(ship)'),12);
 assert.equal(c('attackReload(ship)'),6.4,'Byzantine naval cadence applies to Dromons');
 c("ship.o='a';ship.tg=wall;upU(ship,1/30)");
 assert.equal(c('S.pj.length'),5);
 assert.equal(c('new Set(S.pj.map(p=>p.ty)).size'),5);
 c("globalThis.wallId=wall.netId;globalThis.friendId=friendly.netId;globalThis.friendlyHP=friendly.hp;saveG(false,'ck-dromon-volley');loadG(false,'ck-dromon-volley')");
 assert.equal(c('S.pj.length'),5,'all five fixed aims survive a reload');
 c('pjs(2)');
 assert.equal(c('S.bs.find(b=>b.netId===wallId).hp'),25,'every wall hit applies the building and wall counters');
 assert.equal(c('S.us.find(u=>u.netId===friendId).hp'),c('friendlyHP'));
});

test('Dromon bonuses follow the Armenian, Byzantine, and Roman owners',()=>{
 const c=fixture();
 c("S.civ=[41,40];globalThis.ship=addU(0,'dromon',20.5,24.5);globalThis.roman=addU(1,'dromon',23.5,24.5);S.tech[0].ut41=1");
 assert.equal(c('attackRange(ship)'),13);
 assert.equal(c('attackRange(roman)'),12);
 assert.equal(c("combatArmor(roman,'m')===2&&combatArmor(roman,'p')===7"),true);
 assert.equal(c("orderGroundAttack([ship],{x:31.5,y:24.5},0)"),true);
 c('upU(ship,1/30)');
 assert.equal(c('S.pj.length===6&&S.pj.every(p=>p.ground)'),true);
 c("S.civ[0]=3;S.tech[0]={gf:1};S.pj=[];globalThis.edge=addU(1,'gal',30.6,26.5);globalThis.edgeHP=edge.hp;orderGroundAttack([ship],{x:29.7,y:26.5},0);ship.cd=0;upU(ship,1/30);pjs(2)");
 assert.ok(c('edge.hp<edgeHP'),'Greek Fire extends the actual splash radius');
});

test('Dromon AI can choose the siege ship and target a reachable shoreline',()=>{
 const c=fixture();
 c("S.civ[0]=3;globalThis.ship=addU(0,'dromon',20.5,18.5);globalThis.escort=addU(0,'gal',20.5,20.5);aiAssignCannonTargets(0,[ship])");
 assert.equal(c('ship.tg===enemyDock'),true);
 c("aiPlanMilitaryTraining(0,{my:[escort],vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})");
 assert.equal(c('dock.q[0]?.k'),'dromon');
});

test('Vikings pay their age-adjusted Longship price and get a matched Elite upgrade',()=>{
 const c=fixture();
 c("S.civ[0]=7;S.age[0]=1");
 assert.equal(c("train(dock,'longship')"),false);
 assert.equal(c("research(dock,'eliteLongship')"),false);
 assert.deepEqual(asJSON(c("unitTrainingCost(0,'gal')")),{w:81,g:27});
 assert.deepEqual(asJSON(c("unitTrainingCost(0,'fish')")),asJSON(config.U.fish.cost));
 c('S.age[0]=2');
 assert.equal(c("train(enemyDock,'longship')"),false);
 assert.equal(c("research(enemyDock,'eliteLongship')"),false);
 assert.equal(c("train(dock,'longship')"),true);
 assert.deepEqual(asJSON(c('dock.q[0].paidCost')),{w:85,g:43});
 assert.equal(c('dock.q[0].t'),25);
 c("upB(dock,25);globalThis.ship=S.us.find(u=>u.k==='longship');ship.hp-=10");
 assert.deepEqual(asJSON(c("[ship.hp,mhp(ship),attackRange(ship),unitSight(ship),combatArmor(ship,'p')]")),[115,125,6,8,3]);
 assert.equal(c("research(dock,'eliteLongship')"),false);
 c('S.age[0]=3');
 assert.deepEqual(asJSON(c("unitTrainingCost(0,'longship')")),{w:80,g:40});
 const funds=asJSON(c('S.res[0]'));
 assert.equal(c("research(dock,'eliteLongship')"),true);
 assert.equal(c("research(otherDock,'eliteLongship')"),false);
 assert.equal(c('S.res[0].f'),funds.f-750);
 assert.equal(c('S.res[0].g'),funds.g-475);
 c('upB(dock,59.9)');
 assert.equal(c("unitName('longship',0)"),'Longship');
 c('upB(dock,.2)');
 assert.equal(c("unitName('longship',0)"),'Elite Longship');
 assert.deepEqual(asJSON(c("[ship.hp,mhp(ship),attackRange(ship),unitSight(ship),combatArmor(ship,'m'),combatArmor(ship,'p')]")),[120,130,7,9,1,6]);
 c("train(dock,'longship');upB(dock,25)");
 assert.ok(c("S.us.some(u=>u!==ship&&u.k==='longship'&&u.hp===130)"));
 assert.equal(c("unitName('longship',0,{civ:[0],tech:[{eliteLongship:1}]})"),'Longship');
});

test('a saved Longship volley preserves its primary attack and three one-damage arrows',()=>{
 const c=fixture();
 c("S.civ[0]=7;S.el.fill(0);globalThis.ship=addU(0,'longship',24.5,25.5);globalThis.foe=addU(1,'gal',28.5,25.5);globalThis.targetId=foe.netId;globalThis.foeHP=foe.hp;hit(ship,foe)");
 assert.equal(c('S.pj.length'),4);
 assert.equal(c('S.pj.filter(p=>p.a.longshipSecondary).length'),3);
 c("saveG(false,'ck-longship-volley');loadG(false,'ck-longship-volley')");
 assert.equal(c('S.pj.length'),4);
 assert.equal(c('S.pj.filter(p=>p.a.longshipSecondary).length'),3);
 assert.equal(c('new Set(S.pj.map(p=>p.ty)).size'),4);
 c("pjs(2);globalThis.foe=S.us.find(u=>u.netId===targetId);globalThis.ship=S.us.find(u=>u.k==='longship')");
 assert.equal(c('foeHP-foe.hp'),6,'5 pierce minus 3 armour, plus 1 class damage and three secondary hits');
 c("S.tech[0].ut7p=1;S.tech[0].bodkin=1;foe.hp=foeHP;hit(ship,foe);pjs(2)");
 assert.equal(c('foeHP-foe.hp'),9,'Bogsveigar and Bodkin improve only the primary arrow');
 c("globalThis.ram=addU(1,'ram',28.5,25.5);globalThis.ramHP=ram.hp;dmgT(ship,ram)");
 assert.equal(c('ramHP-ram.hp'),2,'the siege class counter is independent of pierce armour');
});

test('Viking AI uses Hulks against Fire Ships and Longships against a larger fleet',()=>{
 const c=fixture();
 c("S.civ[0]=7;S.age[0]=2;globalThis.foe=addU(1,'fire',24.5,18.5);aiPlanMilitaryTraining(0,{my:[],vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],humanShips:[foe],navalThreatCount:1,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})");
 assert.equal(c('dock.q[0]?.k'),'hulk');
 c("dock.q=[];globalThis.foes=[addU(1,'hulk',24,19),addU(1,'hulk',25,19),addU(1,'hulk',26,19)];aiPlanMilitaryTraining(0,{my:[],vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],humanShips:foes,navalThreatCount:3,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})");
 assert.equal(c('dock.q[0]?.k'),'longship');
});
test('Hulk tiers retain the same ship, paid queue and missing health through a save',()=>{
 const c=fixture();
 c("S.civ[0]=27;S.age[0]=0;S.el.fill(0)");
 assert.equal(c("train(dock,'hulk')"),false);
 assert.equal(c("unitTrainingUnlock(enemyDock,'hulk').state"),'available');
 assert.equal(c("researchProgress(enemyDock,'warHulk').state"),'available');
 c('S.age[0]=1');
 assert.equal(c("train(dock,'hulk')"),true);
 assert.deepEqual(asJSON(c('dock.q[0].paidCost')),{w:75,g:35});
 assert.equal(c('dock.q[0].t'),42);
 c("upB(dock,42);globalThis.ship=S.us.find(u=>u.k==='hulk');ship.hp-=10;globalThis.shipId=ship.netId;S.age[0]=3");
 assert.deepEqual(asJSON(c("[ship.hp,mhp(ship),combatArmor(ship,'m'),combatArmor(ship,'p'),attackReload(ship),unitSpeed(ship),unitSight(ship)]")),[75,85,3,1,1.75,1.42,5]);
 assert.equal(c("research(dock,'carrack')"),false,'Carrack requires completed War Hulk');
 assert.equal(c("research(dock,'warHulk')"),true);
 assert.equal(c("research(otherDock,'warHulk')"),false,'only one Dock can research the upgrade');
 c('upB(dock,50)');
 assert.equal(c("unitName('hulk',0)"),'War Hulk');
 assert.deepEqual(asJSON(c("[ship.hp,mhp(ship),combatArmor(ship,'m'),attackReload(ship)]")),[100,110,4,1.5]);
 assert.equal(c("research(dock,'carrack')"),true);
 c("upB(dock,65);train(otherDock,'hulk')");
 assert.deepEqual(asJSON(c("[ship.hp,mhp(ship),combatArmor(ship,'m'),unitSpeed(ship),unitSight(ship),otherDock.q[0].t]")),[125,135,6,1.52,6,27]);
 assert.equal(c("saveG(false,'ck-hulk-line')&&loadG(false,'ck-hulk-line')"),true);
 assert.equal(c("S.us.find(u=>u.netId===shipId).hp"),125);
 assert.equal(c("unitName('hulk',0)"),'Carrack');
 assert.equal(c("unitName('hulk',1,{civ:[27,0],tech:[{},{}]})"),'Hulk');
 assert.equal(c("unitName('hulk',1,{civ:[27,1],tech:[{}, {warHulk:1,carrack:1}]})"),'War Hulk');
 c("upB(S.bs.find(b=>b.q?.some(q=>q.k==='hulk')),27)");
 assert.equal(c("S.us.some(u=>u.k==='hulk'&&u.netId!==shipId&&u.hp===135)"),true);
});

test('Burmese Dock research respects each line’s last available hull and retains paid queues',()=>{
 const c=fixture();
 c("S.civ[0]=27;S.age[0]=1; globalThis.statusFor=u=>[unitName(u.k,u.t),u.hp,mhp(u),combatArmor(u,'m'),combatArmor(u,'p'),attackRange(u),unitSight(u),attackReload(u)];");
 assert.equal(c("rsOf(dock).includes('galleon')||rsOf(dock).includes('fastFire')"),false);
 assert.equal(c("rsOf(enemyDock).includes('warHulk')&&rsOf(enemyDock).includes('carrack')"),true);
 assert.equal(c("research(dock,'warHulk')"),false);
 assert.equal(c("train(dock,'gal')&&train(otherDock,'fire')"),true);
 assert.deepEqual(asJSON(c("[dock.q[0].paidCost,otherDock.q[0].paidCost,dock.q[0].t,otherDock.q[0].t]")),[{w:90,g:30},{w:75,g:45},45,49]);
 c(`upB(dock,45);upB(otherDock,49);
  globalThis.galley=S.us.find(u=>u.k==='gal');globalThis.fire=S.us.find(u=>u.k==='fire');
  globalThis.foreign=addU(1,'gal',42,42);globalThis.aux=addU(0,'demo',44,44);
  galley.hp-=12;fire.hp-=10;S.age[0]=2;`);
 assert.deepEqual(asJSON(c('statusFor(galley)')),['Galley',98,110,0,3,5,7,3]);
 assert.deepEqual(asJSON(c('statusFor(fire)')),['Fire Galley',100,110,1,4,2.5,5,.25]);
 assert.equal(c("research(dock,'galleon')||research(dock,'fastFire')"),false);
 assert.equal(c("train(otherDock,'gal')&&research(dock,'warHulk')"),true);
 assert.equal(c("research(dock,'carrack')"),false);
 c('upB(dock,50)');
 assert.deepEqual(asJSON(c('statusFor(galley)')),['War Galley',113,125,0,4,6,8,3]);
 assert.deepEqual(asJSON(c('statusFor(fire)')),['Fire Ship',110,120,2,4,2.5,5,.25]);
 assert.deepEqual(asJSON(c('[otherDock.q[0].t,otherDock.q[0].paidCost]')),[45,{w:90,g:30}]);
 c("S.age[0]=3;research(dock,'carrack');upB(dock,65)");
 assert.deepEqual(asJSON(c('statusFor(galley)')),['Galleon',143,155,0,6,7,9,3]);
 assert.deepEqual(asJSON(c('statusFor(fire)')),['Fire Ship',110,120,2,4,2.5,5,.25]);
 assert.equal(c('mhp(foreign)'),110);
 assert.deepEqual(asJSON(c('statusFor(aux)').slice(0,3)),['Demolition Raft',40,40]);
 c(`globalThis.enemyHulk=addU(1,'hulk',27,27);
  globalThis.regularGalley=addU(1,'gal',26,27);
  hit(galley,enemyHulk);pjs(5);hit(fire,regularGalley);`);
 assert.equal(c('mhp(enemyHulk)-enemyHulk.hp'),8,'Galleons deal 9 attack minus one pierce armour; Hulk is not a long-ranged ship');
 assert.equal(c('mhp(regularGalley)-regularGalley.hp'),4,'Fire Ship uses melee armour plus its ranged-ship counter');
 assert.equal(c("research(dock,'warHulk')||research(dock,'carrack')"),false);
 assert.equal(c("train(dock,'fire')"),true);
 assert.equal(c('dock.q[0].t'),27);
 c(`upB(dock,27);
  globalThis.savedGalley=galley.netId;globalThis.savedFire=fire.netId;`);
 assert.deepEqual(asJSON(c("statusFor(S.us.find(u=>u.k==='fire'&&u!==fire))")),['Fire Ship',120,120,2,4,2.5,5,.25]);
 assert.equal(c("saveG(false,'ck-shared-warships')&&loadG(false,'ck-shared-warships')"),true);
 assert.deepEqual(asJSON(c('statusFor(S.us.find(u=>u.netId===savedGalley))')),['Galleon',143,155,0,6,7,9,3]);
 assert.deepEqual(asJSON(c('statusFor(S.us.find(u=>u.netId===savedFire))')),['Fire Ship',110,120,2,4,2.5,5,.25]);
});

test('Hulks take and deal naval counter damage and Burmese AI recruits them against Fire Ships',()=>{
 const c=fixture();
 c(`S.civ[0]=27;S.el.fill(0);globalThis.ship=addU(0,'hulk',20,20);
  globalThis.fireShip=addU(1,'fire',21,20);globalThis.galley=addU(1,'gal',20,21);
  globalThis.damage=(attacker,target)=>{const hp=target.hp;dmgT(attacker,target);return hp-target.hp};`);
 const before=c('damage(ship,fireShip)');
 assert.equal(before,Math.max(0,4-c("combatArmor(fireShip,'m')"))+1);
 c('S.tech[0].forging=1');
 assert.equal(c('damage(ship,fireShip)'),before+1);
 const shot=c('damage(galley,ship)');
 c('S.tech[1].warHulk=1;S.tech[1].carrack=1');
 assert.equal(c('damage(galley,ship)'),shot+3);
 assert.equal(c("damage(fireShip,ship)<=damage(galley,ship)"),true);
 c(`aiPlanMilitaryTraining(0,{my:[ship],vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],
  humanShips:[fireShip],navalThreatCount:1,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})`);
 assert.equal(c('dock.q[0]?.k'),'hulk');
});

test('Minimum range blocks close fire while Stand Ground preserves the ship position',()=>{
 const c=fixture();
 c("S.tech[0].chem=1;globalThis.gun=addU(0,'cgal',31.5,31.5);globalThis.enemy=addU(1,'gal',32.5,31.5);gun.o='a';gun.tg=enemy;gun.st=2;gun.cd=0");
 c('for(let i=0;i<30;i++)upU(gun,1/30)');
 assert.equal(c('S.pj.length'),0);
 assert.equal(c('gun.x'),31.5);
 assert.equal(c('gun.y'),31.5);
 c('enemy.x=38;upU(gun,.2);upU(gun,.65)');
 assert.equal(c('S.pj.length'),1,'ship can fire after a legal target backs away');
 assert.equal(c('gun.tg===enemy'),true);
});

test('Elite Cannon Galleon research costs resources and upgrades fielded/new ships only for its owner',()=>{
 const c=fixture();
 c("S.civ[0]=4;S.tech[0].chem=1;globalThis.gun=addU(0,'cgal',31.5,31.5);globalThis.foe=addU(1,'cgal',33.5,31.5)");
 assert.equal(c("unitName('cgal',0)"),'Cannon Galleon');
 assert.equal(c('mhp(gun)'),120);
 assert.equal(c('attackRange(gun)'),13);
 const w=c('S.res[0].w'),g=c('S.res[0].g');
 assert.equal(c("research(dock,'eliteCgal')"),true);
 assert.equal(c('S.res[0].w'),w-525);
 assert.equal(c('S.res[0].g'),g-500);
 assert.equal(c('dock.rs.t'),30);
 assert.equal(c("research(otherDock,'eliteCgal')"),false,'no parallel duplicate research');
 c('upB(dock,30)');
 assert.equal(c('S.tech[0].eliteCgal'),1);
 assert.equal(c("unitName('cgal',0)"),'Elite Cannon Galleon');
 assert.equal(c("unitName('cgal',1)"),'Cannon Galleon');
 assert.equal(c('mhp(gun)'),150);
 assert.equal(c('gun.hp'),150,'existing ships benefit without changing IDs');
 assert.equal(c('mhp(foe)'),120,'enemy tech remains independent');
 assert.equal(c('attackRange(gun)'),15);
 assert.equal(c('attackRange(foe)'),13);
 assert.equal(c('S.tech[0].atkb.cgal'),10);
 c("globalThis.newGun=addU(0,'cgal',38.5,31.5)");
 assert.equal(c('newGun.hp'),150);
 assert.equal(c('newGun.k'),'cgal','stable unit kind for saves, replay and network IDs');
 assert.equal(c("research(dock,'eliteCgal')"),false,'cannot research same technology twice');
});

test('Elite research increases cannon blast radius without damaging allies',()=>{
 const c=fixture();
 c("S.civ[0]=4;S.tech[0].chem=1;globalThis.gun=addU(0,'cgal',36.5,36.5);globalThis.enemy=addU(1,'gal',41.5,36.5);globalThis.near=addU(1,'gal',41.78,36.5);globalThis.ally=addU(0,'gal',41.78,36.5)");
 const blast=()=>{
  c('enemy.hp=500;near.hp=500;S.pj=[];hit(gun,enemy);pjs(2)');
  return 500-c('near.hp');
 };
 const baseline=blast();
 assert.equal(baseline,0,'base radius cannot reach the outer target');
 c("research(dock,'eliteCgal');upB(dock,30)");
 assert.ok(blast()>0,'Elite Cannon Galleon reaches an additional enemy at the outer splash edge');
 assert.equal(c('ally.hp'),110);
});

test('Coastal artillery AI acquires enemy Docks, but cannot target allied or destroyed fortifications',()=>{
 const c=fixture();
 c("S.tech[0].chem=1;globalThis.gun=addU(0,'cgal',20.5,18.5);globalThis.enemyGun=addU(1,'cgal',21.5,18.5)");
 assert.equal(c('aiTeamRoster(0).galleys.some(u=>u.k===\'cgal\')'),true);
 assert.equal(c('aiClassifyHostileForces(0).humanShips.some(u=>u.k===\'cgal\')'),true);
 assert.equal(c('aiCoastalSiegeTargets(0).includes(enemyDock)'),true);
 assert.equal(c('aiCoastalSiegeTargets(0).includes(dock)'),false);
 c('aiAssignCannonTargets(0,[gun])');
 assert.equal(c('gun.tg===enemyDock'),true,'the cannon selects a reachable coastal target');
 assert.equal(c('gun.o'),'a');
 c('enemyDock.hp=0;gun.o="i";gun.tg=null');
 assert.equal(c('aiCoastalSiegeTargets(0).includes(enemyDock)'),false);
 c('aiAssignCannonTargets(0,[gun])');
 assert.equal(c('gun.tg'),null,'ruined Docks cannot be targeted');
});

test('Cannon Galleons resolve dedicated painted ship poses and cannonball effects',()=>{
 const assets=readFileSync(new URL('../js/assets.js',import.meta.url),'utf8');
 const effects=readFileSync(new URL('../js/render-effects.js',import.meta.url),'utf8');
 assert.match(effects,/cgal:'cannon'/);
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+'\n'+assets+'\n'+'globalThis.evalArt=code=>eval(code);',sandbox,{timeout:15000});
 const run=code=>sandbox.evalArt(code);
 const pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url),'utf8'));
 for(const a of pack.atlases)run(`regAtlas(${JSON.stringify(a.id)},{},${JSON.stringify(a.meta)})`);
 for(const kind of ['cgal']){
  const atlas=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
  assert.ok(atlas,kind+' owns a dedicated atlas');
  for(let team=0;team<4;team++)for(let state=0;state<4;state++){
   assert.equal(run(`hasReadyAssetPose('${kind}',${team},${state})`),true);
   const action=['idle','walk','attack','work'][state];
   assert.equal(run(`JSON.stringify(assetFrame('${kind}',${team},${state},0,0,0,0).sourceFrame)`),JSON.stringify(atlas.meta.anims[kind+'/'+action+'/'+team].frames[0]));
  }
  run(`ASSET.atl['painted-motion-${kind}'].ok=false`);
  assert.equal(run(`hasReadyAssetPose('${kind}',0,1)`),false,'missing native asset cannot resolve the Galley');
  assert.equal(run(`assetFrame('${kind}',0,1,0,0)`),null);
 }
});

test('Turks retain gunpowder HP after upgrading, pay half for Elite Cannon Galleon and extend its live range',()=>{
 const c=fixture();
 c(`S.civ=[9,1];CIV[9].fx(0);grantCivilizationAgeResearch(0);S.el.fill(0);
  globalThis.gun=addU(0,'cgal',30.5,30.5);
  globalThis.enemy=addU(1,'gal',46.5,30.5);
  globalThis.castle=addB(0,'castle',10,25,true);
  gun.hp-=12;
  globalThis.volley=()=>{
   S.pj=[];Object.assign(gun,{o:'a',tg:enemy,st:2,cd:0,wind:0});
   for(let tick=0;tick<60&&!S.pj.length;tick++)upU(gun,DT);
   return S.pj.length;
  };`);
 assert.deepEqual(asJSON(c("['hcan','bomb','jan','cgal','arc','gal'].map(k=>unitMaxHealth(k,0)-unitMaxHealth(k,1))")),[9,20,9,30,0,0]);
 const cost=()=>asJSON(c("researchCost(dock,'eliteCgal')"));
 assert.deepEqual(cost(),{w:263,g:250});
 assert.deepEqual(asJSON(c("technologyTreeModel(0).buildings.find(b=>b.id==='dock').research.find(r=>r.id==='eliteCgal').cost")),cost());
 assert.equal(c("research(dock,'eliteCgal')"),true);
 assert.deepEqual(asJSON(c('[S.res[0].w,S.res[0].g]')),[7737,7750]);
 c('upB(dock,TE.eliteCgal.t)');
 assert.deepEqual(asJSON(c('[gun.hp,mhp(gun),attackRange(gun)]')),[176,188,15]);
 assert.equal(c('volley()'),0);
 assert.equal(c("research(castle,'ut9p')"),true);
 assert.deepEqual(asJSON(c('[S.res[0].f,S.res[0].g,castle.rs.t]')),[7400,7100,40]);
 c('upB(castle,40)');
 assert.equal(c('attackRange(gun)'),17);
 assert.equal(c('volley()'),1);
 assert.equal(c("saveG(false,'turkish-naval-artillery')&&loadG(false,'turkish-naval-artillery')"),true);
 assert.deepEqual(asJSON(c("S.us.filter(u=>u.k==='cgal').map(u=>[u.hp,mhp(u),attackRange(u)])")),[[176,188,17]]);
 assert.equal(c("addU(0,'cgal',32,25).hp"),188);
 assert.equal(c("research(S.bs.find(b=>b.k==='dock'&&b.t===0),'eliteCgal')"),false);
});

test('Korean land and naval ranks retain paid upgrades and expose the correct names in supplied-world previews',()=>{
 const c=fixture();
 c("S.civ[0]=24;S.wt.fill(0);globalThis.castle=addB(0,'castle',36,30,true);globalThis.stable=addB(0,'stable',45,30,true);globalThis.wagon=addU(0,'wagon',40,40);globalThis.turtle=addU(0,'turtle',50,40);wagon.hp-=15;turtle.hp-=25");
 assert.deepEqual(asJSON(c("[U.wagon.hp,U.wagon.sp,U.wagon.dmg,U.wagon.bb,U.wagon.cd,U.wagon.delay,U.wagon.t,U.wagon.cost]")),[150,1.2,9,2,2.5,.996,21,{w:200,g:60}]);
 assert.deepEqual(asJSON(c("[attackRange(wagon),unitSight(wagon),combatArmor(wagon,'m'),combatArmor(wagon,'p')]")),[4,7,0,2]);
 assert.deepEqual(asJSON(c("TE.eliteWarWagon.cost")),{w:1000,g:800});
 const speeds=asJSON(c("['wagon','cavarch','kipchak','mil','turtle'].map(k=>unitSpeed({k,t:0}))"));
 assert.equal(c("research(stable,'husb')"),true);
 c('upB(stable,TE.husb.t+1)');
 const improved=asJSON(c("['wagon','cavarch','kipchak','mil','turtle'].map(k=>unitSpeed({k,t:0}))"));
 for(let i=0;i<speeds.length;i++)assert.ok(Math.abs(improved[i]-speeds[i]*(i<3?1.1:1))<1e-8);
 assert.equal(c("unitSpeed({k:'wagon',t:1})"),speeds[0]);
 const wagonArmor=c("combatArmor(wagon,'p')"),turtleArmor=c("combatArmor(turtle,'p')");
 assert.equal(c("research(castle,'eliteWarWagon')"),true);
 assert.equal(c("research(dock,'eliteTurtle')"),true);
 assert.equal(c("unitName('wagon',0)"),'War Wagon');
 assert.equal(c("unitName('turtle',0)"),'Turtle Ship');
 c('upB(castle,TE.eliteWarWagon.t+1);upB(dock,TE.eliteTurtle.t+1)');
 assert.equal(c('wagon.hp'),c("mhp(wagon)-15"));
 assert.deepEqual(asJSON(c("[mhp(wagon),attackRange(wagon),unitSight(wagon),combatArmor(wagon,'p'),S.tech[0].atkb?.wagon||0]")),[200,5,8,4,0]);
 assert.equal(c("unitSight(wagon,{...S,tech:[{atkR:1},{}]})"),8);
 assert.equal(c("unitSight(wagon,{...S,tech:[{eliteWarWagon:1,atkR:1},{}]})"),9);
 assert.equal(c('turtle.hp'),c("mhp(turtle)-25"));
 assert.equal(c("combatArmor(wagon,'p')"),wagonArmor+c('TE.eliteWarWagon.armor.p'));
 assert.equal(c("combatArmor(turtle,'p')"),turtleArmor+5);
 assert.equal(c("unitName('wagon',0)"),'Elite War Wagon');
 assert.equal(c("unitName('turtle',0)"),'Elite Turtle Ship');
 assert.equal(c("eliteUniqueUnitAppearance('turtle',0)"),true);
 const preview=(building,kind,world)=>c("technologyTreeModel(0,"+world+").buildings.find(b=>b.id==='"+building+"').units.find(u=>u.id==='"+kind+"').name");
 assert.equal(preview('castle','wagon','S'),'Elite War Wagon');
 assert.equal(preview('dock','turtle','S'),'Elite Turtle Ship');
 assert.equal(preview('dock','turtle','{...S,tech:[{},{}]}'),'Turtle Ship');
 assert.equal(c("eliteUniqueUnitAppearance('turtle',0,{civ:[0],tech:[{eliteTurtle:1}]})"),false);
 assert.equal(c("unitName('turtle',0,{civ:[0],tech:[{eliteTurtle:1}]})"),'Turtle Ship');
 const foreignArmor=c("combatArmor({k:'turtle',t:1},'p')");
 c('S.tech[1].eliteTurtle=1');
 assert.equal(c("combatArmor({k:'turtle',t:1},'p')"),foreignArmor);
 c('delete S.tech[1].eliteTurtle');
 assert.equal(c("saveG(false,'korean_royal_ranks')"),true);
 assert.equal(c("loadG(false,'korean_royal_ranks')"),true);
 assert.equal(c("unitName('wagon',0)"),'Elite War Wagon');
 assert.equal(c("unitName('turtle',0)"),'Elite Turtle Ship');
 assert.equal(c("eliteUniqueUnitAppearance('turtle',0)"),true);
});

test('Korean AI values naval and defensive research according to their actual beneficiaries',()=>{
 const c=fixture();
 c("S.civ=[0,24];globalThis.aiTC=addB(1,'tc',12,42,true);globalThis.aiCastle=addB(1,'castle',24,42,true);globalThis.aiDock=enemyDock;globalThis.score=k=>{const roster=aiTeamRoster(1);return aiTechnologyPriority(k,{...roster,civId:24,humanShips:[],...aiHostileComposition([])})};globalThis.planResearch=b=>{const roster=aiTeamRoster(1);aiPlanResearch(1,{...roster,bl:[b,...roster.bl.filter(x=>x.k==='tower')],R:S.res[1],humanShips:[],composition:aiHostileComposition([])});return b.rs?.k}");
 const empty=[c("score('ut24')"),c("score('ut24p')"),c("score('eliteTurtle')"),c("score('husb')")];
 c("for(let i=0;i<3;i++)addU(1,'wagon',35+i,42)");
 assert.equal(c("score('ut24p')"),empty[1],'a wagon does not benefit from tower research');
 assert.ok(c("score('husb')")>empty[3],'mounted ranged units justify movement research');
 c("for(let i=0;i<3;i++)addU(1,'turtle',35+i,48)");
 assert.ok(c("score('ut24')")>empty[0]);
 assert.ok(c("score('eliteTurtle')")>empty[2]);
 assert.equal(c('planResearch(aiDock)'),'eliteTurtle');
 c("S.us.filter(u=>u.t===1&&u.k==='wagon').forEach(u=>u.hp=0)");
 assert.equal(c('planResearch(aiCastle)'),'ut24');
 c("upB(aiCastle,TE.ut24.t+1);for(let i=0;i<3;i++)addB(1,'tower',40+i*4,48,true)");
 assert.ok(c("score('ut24p')")>empty[1]);
 assert.equal(c('planResearch(aiCastle)'),'ut24p');
});

test('Korean AI bounds expensive naval recruitment using living and paid queued hulls',()=>{
 const c=fixture();
 c("S.civ[0]=24;S.age[0]=2;B.dock.tr=['turtle'];globalThis.planFleet=()=>{const r=aiTeamRoster(0);aiPlanMilitaryTraining(0,{...r,bl:[dock,otherDock],R:S.res[0],humanArmy:[],humanShips:[],navalThreatCount:0,composition:aiHostileComposition([]),relicHunt:false})};for(let i=0;i<3;i++){addU(0,'turtle',30+i,30);addU(0,'hulk',30+i,33)}");
 const before=asJSON(c('S.res[0]'));
 c('planFleet()');
 assert.equal(c('dock.q.length+otherDock.q.length'),0);
 assert.deepEqual(asJSON(c('S.res[0]')),before);
 c("S.us.find(u=>u.k==='turtle').hp=0;planFleet()");
 assert.equal(c('dock.q.length+otherDock.q.length'),1);
 assert.equal(c('dock.q[0].k'),'turtle');
 assert.equal(c('S.res[0].w'),before.w-152);
 c('planFleet()');
 assert.equal(c('dock.q.length+otherDock.q.length'),1,'paid queued ships count against the limit');
});

test('existing Korean naval research upgrades the live fleet, including in-flight volleys across reload',()=>{
 const c=fixture();
 c("S.civ[0]=24;globalThis.castle=addB(0,'castle',12,52,true);globalThis.ship=addU(0,'turtle',30,30);globalThis.target=addU(1,'gal',35,30);target.hp=200;globalThis.ally=addU(0,'gal',35,31);globalThis.shipId=ship.netId;globalThis.targetId=target.netId;globalThis.allyId=ally.netId");
 const baseRange=c('attackRange(ship)'),allyHP=c('ally.hp');
 c('launchProjectile(ship,target)');
 assert.equal(c('S.pj.length'),1);
 c('pjs(10)');
 const baseDamage=200-c('target.hp');
 assert.ok(baseDamage>0);
 assert.equal(c("research(castle,'ut24')"),true);
 c('upB(castle,TE.ut24.t+1);target.hp=200;launchProjectile(ship,target)');
 assert.equal(c('attackRange(ship)'),baseRange+1);
 assert.equal(c('S.pj.length'),3);
 assert.equal(c("saveG(false,'korean_live_volley')"),true);
 assert.equal(c("loadG(false,'korean_live_volley')"),true);
 c('ship=S.us.find(u=>u.netId===shipId);target=S.us.find(u=>u.netId===targetId);ally=S.us.find(u=>u.netId===allyId)');
 assert.equal(c('S.pj.length'),3);
 c('pjs(10)');
 assert.equal(c('target.hp'),200-3*baseDamage);
 assert.equal(c('ally.hp'),allyHP);
 c("S.civ[0]=0;target.hp=200;launchProjectile(ship,target)");
 assert.equal(c('S.pj.length'),1,'the existing effect is restricted to its own faction');
});

test('Burmese AI buys only the warship tiers its live or queued fleet can use',()=>{
 const c=fixture();
 c(`S.civ[0]=27;
 globalThis.plan=()=>aiPlanResearch(0,{my:S.us.filter(u=>u.t===0),vil:[],arm:[],bl:[dock,otherDock],tc:dock,R:S.res[0],humanShips:[],composition:{}});
 for(const key of rsOf(dock))if(!['warHulk','carrack'].includes(key))S.tech[0][key]=1;
 globalThis.fire=addU(0,'fire',28,30);plan()`);
 assert.equal(c('dock.rs?.k'),'warHulk');
 c("upB(dock,50);addU(1,'gal',33,30);globalThis.lost=addU(0,'hulk',37,30);lost.hp=0;plan()");
 assert.equal(c('dock.rs?.k'),undefined,'Fire Ships have no Heavy tier');
 assert.equal(c('S.res[0].w'),7850);
 assert.equal(c("train(otherDock,'gal')"),true);
 c('plan()');
 assert.equal(c('dock.rs?.k'),'carrack');
 assert.equal(c('S.res[0].w'),7850-90-400);
});

test('AI waits for each matching ship before funding single-line Dock research',()=>{
 for(const [civ,key,kind] of [[0,'warHulk','gal'],[0,'carrack','fire'],[4,'eliteCgal','cgal'],
  [24,'eliteTurtle','turtle'],[26,'eliteCaravel','caravel'],[7,'eliteLongship','longship']]){
  const c=fixture();
  c(`S.civ[0]=${civ};S.tech[0].chem=1;
   for(const k of rsOf(dock))if(k!=='${key}'&&('${key}'!=='warHulk'||k!=='carrack'))S.tech[0][k]=1;
   globalThis.plan=()=>aiPlanResearch(0,{my:S.us,vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanShips:[],composition:{}});
   addU(0,'fish',28,30);plan()`);
  assert.equal(c('dock.rs?.k'),undefined,key+' cannot help fishing ships');
  c("addU(0,'"+kind+"',29,30);plan()");
  assert.equal(c('dock.rs?.k'),key);
 }
});

test('Korean Villager sight follows allied and projected worlds without stacking',()=>{
 const c=fixture();
 c("S.civ=[0,24,24];S.dip=createDiplomacy(3);globalThis.worker={k:'vil',t:0}");
 assert.equal(c("unitSight(worker)"),4);
 assert.equal(c("unitSight({k:'vil',t:1})"),7);
 const scout=c("unitSight({k:'scout',t:0})");
 c("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.equal(c("unitSight(worker)"),7);
 c("S.dip[0][2]=S.dip[2][0]='ally'");
 assert.equal(c("unitSight(worker)"),7);
 assert.equal(c("unitSight({k:'scout',t:0})"),scout);
 assert.equal(c("unitSight(worker,{...S,dip:createDiplomacy(3)})"),4);
 assert.equal(c("unitSight(worker)"),7);
});

test('Catapult Galleons replace Cannon Galleons for seven source-backed civilizations without Chemistry',()=>{
 const c=fixture();
 const expected=[7,19,20,21,31,45,46,47,48,49,50];
 assert.deepEqual(asJSON(c("Array.from({length:MEDIEVAL_CIV_COUNT},(_,id)=>id).filter(id=>trOf(dock,[id],[{}],[3]).includes('catapultGalleon'))")),expected);
 for(const id of expected){
  c('S.civ[0]='+id+';S.age[0]=2;S.tech[0]={};dock.q=[]');
  assert.equal(c("train(dock,'catapultGalleon')"),false,'Imperial only');
  c('S.age[0]=3');
  assert.equal(c("train(dock,'catapultGalleon')"),true,'no Chemistry requirement');
  assert.deepEqual(asJSON(c('U.catapultGalleon.cost')),{w:225,g:100});
  assert.deepEqual(asJSON(c('dock.q[0].paidCost')),asJSON(c("unitTrainingCost(0,'catapultGalleon')")));
  assert.equal(c('dock.q[0].t'),55);
  assert.equal(c("trOf(dock).includes('cgal')||rsOf(dock).includes('eliteCgal')"),false);
  c('S.tech[0].chem=1');
  assert.equal(c("trOf(dock).includes('cgal')||rsOf(dock).includes('eliteCgal')"),false,'Chemistry cannot unlock replacement');
 }
 c("S.civ[0]=0;S.age[0]=3;S.tech[0]={chem:1};dock.q=[]");
 assert.equal(c("train(dock,'catapultGalleon')"),false);
 assert.equal(c("train(dock,'cgal')"),true);
});

test('Catapult Galleon has the pinned hull profile, real melee-type siege damage and ground targeting',()=>{
 const c=fixture();
 c("S.civ[0]=21;S.age[0]=3;globalThis.ship=addU(0,'catapultGalleon',30,30);globalThis.victim=addU(1,'mil',38,30);globalThis.ram=addU(1,'ram',39,30);globalThis.wall=addB(1,'wall',41,30,true)");
 assert.equal(c('mhp(ship)'),140);
 assert.equal(c('unitName(ship.k,0)'),'Catapult Galleon');
 assert.equal(c('attackRange(ship)'),12);
 assert.equal(c('attackMinimumRange(ship)'),3);
 assert.equal(c('attackReload(ship)'),6);
 assert.equal(c('unitSpeed(ship)'),1);
 assert.equal(c('unitSight(ship)'),14);
 assert.equal(c("combatArmor(ship,'m')"),0);
 assert.equal(c("combatArmor(ship,'p')"),6);
 assert.equal(c("GUNPOWDER_UNITS.has(ship.k)"),false);
 assert.equal(c("groundAttackUnit(ship)"),true);
 c("victim.hp=500;dmgT(ship,victim)");
 assert.equal(c('500-victim.hp'),30);
 c('ram.hp=500;dmgT(ship,ram)');
 assert.ok(c('500-ram.hp')>30);
 c('wall.hp=500;dmgT(ship,wall)');
 const before=c('500-wall.hp');
 assert.ok(before>100);
 c('S.tech[0].siegeEngineers=1');
 assert.equal(c('attackRange(ship)'),13);
 c('wall.hp=500;dmgT(ship,wall)');
 assert.ok(c('500-wall.hp')>before);
 // A live projectile remains a stone-based artillery attack on reload.
 c('victim.hp=500;hit(ship,victim)');
 assert.equal(c('S.pj.at(-1).a.k'),'catapultGalleon');
 assert.equal(c("saveG(false,'catapult_ship')&&loadG(false,'catapult_ship')"),true);
 c("globalThis.ship=S.us.find(u=>u.k==='catapultGalleon');globalThis.victim=S.us.find(u=>u.k==='mil'&&u.t===1);pjs(4)");
 assert.ok(c('victim.hp')<500);
 assert.equal(c("attackRange(ship)"),13);
});

test('Coastal siege AI buys the actual Catapult Galleon without Chemistry',()=>{
 const c=fixture();
 c(`S.civ[0]=45;S.age[0]=3;S.tech[0]={};S.wt.fill(0);
  for(let y=10;y<19;y++)for(let x=10;x<40;x++)S.wt[y*W+x]=1;
  globalThis.escort=addU(0,'gal',13,15);globalThis.coastal=addB(1,'tower',20,19,true);
  S.ai[0].kn=new Set([coastal]);
  aiPlanMilitaryTraining(0,{my:[escort],vil:[],arm:[escort],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})`);
 assert.equal(c('dock.q[0]?.k'),'catapultGalleon');
});

test('Medium and Heavy Warships are shared across all medieval factions, with source exceptions',()=>{
 const c=fixture();
 const cohort=Array.from({length:56},(_,id)=>id),noGal=[19,23,52],noFire=[6,7,8,9,10,13,17,22,26,27,28,29,36,39,41,46,49,51,53],noHulk=[1,2,17,32,40,42,47,48];
 assert.deepEqual(asJSON(c("Array.from({length:MEDIEVAL_CIV_COUNT},(_,id)=>id).filter(id=>trOf(dock,[id],[{}],[3]).includes('hulk'))")),cohort);
 for(const id of cohort){
  const max=(base,age)=>base+(id===26?Math.round(base*[0,.1,.15,.2][age]):0);
  c(`S.civ[0]=${id};S.age[0]=1;S.tech[0]={};S.us=[];if(${id}===26)applyPortugueseShipHitPoints(0,0);S.res[0]={f:10000,w:10000,g:10000,s:10000};dock.q=[];dock.rs=null;otherDock.q=[];otherDock.rs=null;globalThis.h=addU(0,'hulk',30,30);globalThis.g=addU(0,'gal',31,30);globalThis.f=addU(0,'fire',32,30);h.hp-=5;g.hp-=5;f.hp-=5`);
  for(const kind of ['gal','fire','hulk']){
   assert.equal(c("unitTrainingUnlock(dock,'"+kind+"').state"),'available');
   assert.equal(c("unitEffectiveAge(0,'"+kind+"')"),1);
  }
  assert.equal(c("trOf(dock).includes('demo')"),![7,26,48,49,50].includes(id));
  assert.equal(c("rsOf(dock).includes('demolitionShip')"),![7,26,48,49,50].includes(id));
  assert.equal(c("rsOf(dock).includes('galleon')||rsOf(dock).includes('fastFire')||rsOf(dock).includes('navalHull')"),false);
  assert.equal(c('mhp(h)'),max(85,1));assert.equal(c('mhp(g)'),max(110,1));assert.equal(c('mhp(f)'),max(110,1));
  assert.equal(c("unitName(g.k,0)"),'Galley');assert.equal(c("unitName(f.k,0)"),'Fire Galley');
  assert.equal(c("train(otherDock,'hulk')"),true);
  const price=asJSON(c('otherDock.q[0].paidCost'));
  assert.equal(c('otherDock.q[0].t'),42);
  assert.equal(c("research(dock,'warHulk')"),false);
  c('S.age[0]=2;if(S.civ[0]===26)applyPortugueseShipHitPoints(0,1,true)');
  assert.equal(c("research(dock,'warHulk')"),true);
  c('upB(dock,51)');
  assert.equal(c('mhp(h)'),max(110,2));assert.equal(c('h.hp'),max(110,2)-5);
  assert.equal(c('mhp(g)'),max(125,2));assert.equal(c('g.hp'),max(125,2)-5);
  assert.equal(c('mhp(f)'),max(120,2));assert.equal(c('f.hp'),max(120,2)-5);
  assert.equal(c("unitName(h.k,0)"),'War Hulk');
  assert.equal(c("unitName(g.k,0)"),'War Galley');
  assert.equal(c("unitName(f.k,0)"),'Fire Ship');
  assert.deepEqual(asJSON(c('otherDock.q[0].paidCost')),price);
  assert.equal(c('otherDock.q[0].t'),42,'paid work does not change under rank research');
  assert.equal(c("research(dock,'carrack')"),false);
  c('S.age[0]=3;if(S.civ[0]===26)applyPortugueseShipHitPoints(0,2,true)');
  assert.equal(c("research(dock,'carrack')"),true);
  c('upB(dock,66)');
  assert.equal(c('mhp(h)'),max(noHulk.includes(id)?110:135,3));assert.equal(c('h.hp'),max(noHulk.includes(id)?110:135,3)-5);
  assert.equal(c('mhp(g)'),max(noGal.includes(id)?125:155,3));
  assert.equal(c('g.hp'),max(noGal.includes(id)?125:155,3)-5);
  assert.equal(c('mhp(f)'),max(id===10?135:noFire.includes(id)?120:140,3));
  assert.equal(c('f.hp'),max(id===10?135:noFire.includes(id)?120:140,3)-5);
  assert.equal(c("unitName(h.k,0)"),noHulk.includes(id)?'War Hulk':'Carrack');
  assert.equal(c("unitName(g.k,0)"),noGal.includes(id)?'War Galley':'Galleon');
  assert.equal(c("unitName(f.k,0)"),id===10?'Dragon Ship':noFire.includes(id)?'Fire Ship':'Fast Fire Ship');
  assert.equal(c('unitSpeed(h)'),(noHulk.includes(id)?1.42:1.52)*(id===43?1.1:1));
  assert.equal(c("combatArmor(h,'m')"),noHulk.includes(id)?4:6);
  assert.equal(c('attackRange(g)'),noGal.includes(id)?6:7);
  assert.equal(c("combatArmor(f,'p')"),id===10?7:noFire.includes(id)?4:7);
  assert.equal(c('unitTrainingWork(h.k,0)'),27);
  assert.equal(c('unitTrainingWork(f.k,0)'),27);
 }
});

test('Ported naval cohort source support costs and research remain civilization-specific',()=>{
 const c=fixture();
 for(const id of [7,19,20,21,31,45,46,47,48,49,50]){
  c('S.civ[0]='+id+';S.age[0]=3;S.tech[0]={}');
  assert.equal(c("rsOf(univ).includes('careening')"),true);
  assert.equal(c("rsOf(univ).includes('dryDock')"),[7,21,46,47,48,49,50].includes(id));
  assert.equal(c("rsOf(univ).includes('carvelHull')"),[7,45,48,50].includes(id));
  assert.equal(c("rsOf(univ).includes('clinkerConstruction')"),id!==49);
  assert.equal(c("rsOf(univ).includes('heatedShot')"),![45,46].includes(id));
  assert.equal(c("rsOf(dock).includes('fishingLines')&&rsOf(dock).includes('gillnets')"),true);
  const rate=id===7?.8:1;
  assert.deepEqual(asJSON(c("unitTrainingCost(0,'gal')")),{w:Math.ceil(90*rate),g:Math.ceil(30*rate)});
  assert.deepEqual(asJSON(c("unitTrainingCost(0,'hulk')")),{w:Math.ceil(75*rate),g:Math.ceil(35*rate)});
  assert.equal(c("unitEffectiveAge(0,'trn')"),0);
  assert.equal(c("transportCapacity({k:'trn',t:0})"),20);
  assert.equal(c("mhp({k:'trn',t:0})"),70);
  assert.equal(c("mhp({k:'fish',t:0})"),50);
  assert.equal(c("mhp({k:'cog',t:0})"),80);
  c('S.tech[0].careening=1;S.tech[0].clinkerConstruction='+Number(id!==49));
  assert.equal(c("combatArmor({k:'hulk',t:0},'p')"),2);
  assert.ok(Math.abs(c("unitSpeed({k:'hulk',t:0})")-1.42*(id===49?1:1.1))<1e-9);
  c('S.tech[0].fishingLines=1;S.tech[0].gillnets=1');
  assert.equal(c("fishingResearchLevel(0)"),2);
 }
});

test('Legacy paid naval ranks migrate once into the shared cohort without losing wounds or orders',()=>{
 const c=fixture();
 c(`S.civ[0]=20;S.age[0]=3;S.tech[0]={};globalThis.oldGal=addU(0,'gal',30,30);globalThis.oldFire=addU(0,'fire',31,30);
  globalThis.cheap=addU(0,'fish',32,30);oldGal.hp-=7;oldFire.hp-=7;
  S.tech[0]={galleon:1,navalHull:1,hpb:{gal:65,fire:35,fish:20},atkb:{gal:2}};
  oldGal.hp=U.gal.hp+65-7;oldFire.hp=U.fire.hp+35-7;cheap.hp=U.fish.hp+20-3;
  dock.rs={k:'fastFire',t:19};
  otherDock.q=[{k:'gal',t:8,paidCost:{w:90,g:50}}]`);
 const refund=asJSON(c('TE.fastFire.cost')),before=asJSON(c('S.res[0]'));
 assert.equal(c("saveG(false,'old_naval')"),true);
 c("const old=JSON.parse(localStorage.getItem('old_naval'));delete old.regionalNavalRanks;localStorage.setItem('old_naval',JSON.stringify(old))");
 assert.equal(c("loadG(false,'old_naval')"),true);
 c("globalThis.oldGal=S.us.find(u=>u.k==='gal');globalThis.oldFire=S.us.find(u=>u.k==='fire');globalThis.cheap=S.us.find(u=>u.k==='fish');globalThis.dock=S.bs.find(b=>b.k==='dock'&&b.x===12);globalThis.otherDock=S.bs.find(b=>b.k==='dock'&&b.x===18)");
 assert.equal(c('S.tech[0].warHulk'),1);assert.equal(c('S.tech[0].carrack'),1);
 assert.equal(c('S.tech[0].galleon'),undefined);
 assert.equal(c('S.tech[0].hpb.gal'),35);
 assert.equal(c('mhp(oldGal)-oldGal.hp'),7);
 assert.equal(c('mhp(oldFire)-oldFire.hp'),7);
 assert.equal(c('mhp(cheap)-cheap.hp'),3);
 assert.equal(c('dock.rs'),null);
 for(const [r,n] of Object.entries(refund))assert.equal(c('S.res[0].'+r),before[r]+n);
 assert.deepEqual(asJSON(c('otherDock.q[0].paidCost')),{w:90,g:50});
 assert.equal(c('otherDock.q[0].t'),8);
 assert.equal(c("saveG(false,'new_naval')&&loadG(false,'new_naval')"),true);
 assert.equal(c('S.tech[0].hpb.hulk'),50);
 assert.equal(c('S.tech[0].hpb.gal'),35);
});

test('An incomplete old Galleon order keeps its work and completes the new shared heavy rank',()=>{
 const c=fixture();
 c(`S.civ[0]=31;S.age[0]=3;S.tech[0]={};globalThis.ship=addU(0,'gal',30,30);ship.hp=U.gal.hp-8;dock.rs={k:'galleon',t:12}`);
 assert.equal(c("saveG(false,'old_pending_naval')"),true);
 c("const j=JSON.parse(localStorage.getItem('old_pending_naval'));delete j.regionalNavalRanks;localStorage.setItem('old_pending_naval',JSON.stringify(j))");
 assert.equal(c("loadG(false,'old_pending_naval')"),true);
 c("globalThis.ship=S.us.find(u=>u.k==='gal');globalThis.dock=S.bs.find(b=>b.k==='dock'&&b.x===12)");
 assert.equal(c('S.tech[0].warHulk'),1);assert.equal(c('S.tech[0].carrack'),undefined);
 assert.equal(c('dock.rs.k'),'carrack');assert.equal(c('dock.rs.t'),12);
 assert.equal(c('mhp(ship)-ship.hp'),8);
 c('upB(dock,13)');
 assert.equal(c('S.tech[0].carrack'),1);
 assert.equal(c('mhp(ship)'),155);assert.equal(c('ship.hp'),147);
 assert.equal(c('S.tech[0].hpb.hulk'),50);
});

test('AI uses new hulls against hostile Fire Ships and values only available heavy-rank recipients',()=>{
 const c=fixture();
 for(const id of [7,19,20,21,31,45,46,47,48,49,50]){
  c(`S.civ[0]=${id};S.age[0]=1;S.tech[0]={};S.us=[];S.res[0]={f:10000,w:10000,g:10000,s:10000};dock.q=[];dock.rs=null;globalThis.foe=addU(1,'fire',24,19);
   aiPlanMilitaryTraining(0,{my:[],vil:[],arm:[],bl:[dock],tc:dock,R:S.res[0],humanArmy:[],humanShips:[foe],navalThreatCount:1,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})`);
  assert.equal(c('dock.q[0]?.k'),'hulk');
  c("dock.q=[];globalThis.ownFire=addU(0,'fire',21,19);globalThis.ownGal=addU(0,'gal',22,19)");
  assert.equal(c("aiDockRecipients('carrack',[ownFire],[dock])"),[7,46,49].includes(id)?0:1);
  assert.equal(c("aiDockRecipients('carrack',[ownGal],[dock])"),id===19?0:1);
  assert.equal(c("aiDockRecipients('warHulk',[ownFire,ownGal],[dock])"),2);
 }
});

test('All 56 factions receive only their exact source naval armor, speed and defense technologies',()=>{
 const c=fixture();c("globalThis.uni=addB(0,'univ',36,23,true)");
 const dry=[0,1,3,4,6,7,8,9,10,11,12,14,15,16,17,21,22,23,24,25,26,27,28,30,32,34,37,38,41,43,44,46,47,48,49,50,53,55];
 const carvel=[0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,23,24,26,27,28,30,32,33,34,35,37,38,39,40,41,43,44,45,48,50,51,52,53,54,55];
 const heated=[1,4,5,6,7,9,10,12,15,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,34,37,38,39,41,43,44,47,48,49,50,52,53,54,55];
 for(let id=0;id<56;id++){
  c(`S.civ[0]=${id};S.tech[0]={};S.age[0]=3`);
  for(const [k,expected] of [['careening',true],['dryDock',dry.includes(id)],['clinkerConstruction',id!==49],['carvelHull',carvel.includes(id)],['heatedShot',heated.includes(id)]])
   assert.equal(c(`rsOf(uni).includes('${k}')`),expected,`${id} ${k}`);
  assert.ok(c("rsOf(dock).includes('fishingLines')&&rsOf(dock).includes('gillnets')"));
 }
});

test('Mainline class damage and faction passives use source hulls rather than legacy base statistics',()=>{
 const c=fixture();
 c("S.civ=[0,1];S.tech=[{warHulk:1,carrack:1},{}];S.age=[3,3];S.el.fill(0);globalThis.gal=addU(0,'gal',20,20);globalThis.hulk=addU(1,'hulk',21,20);globalThis.enemyGal=addU(1,'gal',22,20);globalThis.enemyFire=addU(1,'fire',23,20);globalThis.deal=(a,b)=>{b.hp=1000;dmgT(a,b);return 1000-b.hp}");
 assert.equal(c('deal(gal,hulk)'),8);
 assert.equal(c('deal(gal,enemyGal)'),15);
 assert.equal(c('deal(gal,enemyFire)'),5);
 c("S.civ=[8,3];S.tech=[{},{gf:1}]");
 assert.equal(c("attackReload({k:'gal',t:0})"),2.4);
 assert.equal(c("attackReload({k:'fire',t:1})"),.2);
 assert.equal(c("attackRange({k:'fire',t:1})"),3.5);
 c("S.civ[0]=41;S.tech[0]={ut41:1}");assert.equal(c("attackRange({k:'gal',t:0})"),6);
 c("S.civ[0]=43;S.tech[0]={}");assert.ok(Math.abs(c("unitSpeed({k:'gal',t:0})")-1.36*1.1)<1e-9);
});

test('Every faction trains exactly its source naval artillery line and only 20 get Elite Cannon Galleon',()=>{
 const c=fixture();
 const cannon=[0,1,2,4,5,6,8,9,11,12,13,14,15,16,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,39,42,43,44,52];
 const elite=[4,8,9,11,12,13,14,15,24,26,27,28,30,32,33,36,37,38,43,44],dromon=[3,17,18,40,41],lou=[10,51,53,54,55];
 for(let id=0;id<56;id++){
  c(`S.civ[0]=${id};S.age[0]=3;S.tech[0]={chem:1}`);
  const expected=cannon.includes(id)?'cgal':dromon.includes(id)?'dromon':lou.includes(id)?'louChuan':'catapultGalleon';
  assert.deepEqual(asJSON(c("trOf(dock).filter(k=>['cgal','dromon','louChuan','catapultGalleon'].includes(k))")),[expected],`civ ${id}`);
  assert.equal(c("rsOf(dock).includes('eliteCgal')"),elite.includes(id),`Elite civ ${id}`);
  if(cannon.includes(id)){
   assert.deepEqual(asJSON(c("(()=>{const s=burmeseWarshipProfile('cgal',0);return [s.name,s.damage,s.range,s.reload,s.speed,s.sight,s.meleeArmor,s.pierceArmor,s.blast,s.trainTime]})()")),['Cannon Galleon',50,13,10,1.05,15,0,5,.25,46]);
   c("S.tech[0].eliteCgal=1");
   assert.equal(c("unitName('cgal',0)"),elite.includes(id)?'Elite Cannon Galleon':'Cannon Galleon');
  }
 }
});

test('Chinese Docks receive Lou Chuan artillery, with no Chemistry or Elite Cannon Galleon loophole',()=>{
 const c=fixture();c("S.civ[0]=10;S.age[0]=2;S.tech[0]={}");
 assert.equal(c("train(dock,'louChuan')"),false);
 c('S.age[0]=3');assert.equal(c("train(dock,'louChuan')"),true);
 assert.equal(c('dock.q[0].t'),60);
 assert.deepEqual(asJSON(c('dock.q[0].paidCost')),{w:250,g:225});
 assert.equal(c("trOf(dock).includes('cgal')"),false);
 c("S.tech[0].chem=1");assert.equal(c("trOf(dock).includes('cgal')"),false);
 assert.equal(c("research(otherDock,'eliteCgal')"),false);
 c("upB(dock,60);globalThis.lou=S.us.find(u=>u.k==='louChuan');globalThis.foe=addU(1,'gal',lou.x+5,lou.y);launchProjectile(lou,foe)");
 assert.equal(c('S.pj.length'),10);
});

test('Chinese Heavy Warships pays for a real Dragon Ship rank, without granting it to other factions',()=>{
 const c=fixture();
 c("S.civ=[10,0];S.age[0]=2;globalThis.dragon=addU(0,'fire',24,24);globalThis.rival=addU(1,'fire',25,24)");
 assert.equal(c("unitName('fire',0)"),'Fire Galley');
 assert.equal(c("research(dock,'warHulk')"),true);c("upB(dock,TE.warHulk.t+1)");
 assert.equal(c("unitName('fire',0)"),'Fire Ship');
 assert.equal(c("research(dock,'carrack')"),false);
 c("S.age[0]=3;dragon.hp-=7;globalThis.stock={...S.res[0]};globalThis.quote=researchCost(dock,'carrack')");
 assert.equal(c("research(dock,'carrack')"),true);
 assert.equal(c("stock.w-S.res[0].w"),c('quote.w'));
 assert.equal(c("stock.g-S.res[0].g"),c('quote.g'));
 c("upB(dock,TE.carrack.t+1)");
 assert.equal(c("unitName('fire',0)"),'Dragon Ship');assert.equal(c('mhp(dragon)'),135);assert.equal(c('dragon.hp'),128);
 assert.equal(c("unitBaseAttack('fire',0)"),5);assert.equal(c('attackRange(dragon)'),3);
 assert.equal(c('attackReload(dragon)'),.25);assert.equal(c('unitSpeed(dragon)'),1.56);
 assert.equal(c("combatArmor(dragon,'m')"),3);assert.equal(c("combatArmor(dragon,'p')"),7);
 assert.equal(c("unitTrainingWork('fire',0)"),27);
 assert.equal(c("mhp(addU(0,'fire',30,24))"),135);
 assert.equal(c("unitName('fire',1)"),'Fire Galley');
 assert.equal(c("burmeseMainlineHull('fire',2,0).name"),'Fast Fire Ship');
 assert.equal(c("unitName('fire',0,{civ:[10],tech:[{warHulk:1}]})"),'Fire Ship');
 assert.equal(c("saveG(false,'dragon-rank')&&loadG(false,'dragon-rank')"),true);
 assert.equal(c("unitName('fire',0)"),'Dragon Ship');
 assert.ok(c("S.us.some(u=>u.k==='fire'&&u.t===0&&u.hp===128)"));
});

for(const [id,kind] of [[10,'louChuan'],[7,'catapultGalleon'],[61,'lembos']]){
 test('AI assigns a trained '+kind+' to the active fleet and issues a reachable order',()=>{
  const run=fixture();
  run(`S.civ[1]=${id};S.tech[1].chem=1`);
  assert.equal(run(`train(enemyDock,'${kind}')`),true);
  run(`upB(enemyDock,enemyDock.q[0].t);
   globalThis.ship=S.us.find(u=>u.t===1&&u.k==='${kind}');
   globalThis.foe=addU(0,'gal',18.5,19.5);
   addU(1,'${kind}',20,19).hp=0;
   addU(1,'${kind}',21,19).ld=enemyDock;
   for(const k of ['fish','trn','cog'])addU(1,k,20,20);
   globalThis.fleet=aiTeamRoster(1).galleys`);
  assert.equal(run('!!ship&&fleet.length===1&&fleet[0]===ship'),true);
  run('aiAssignCannonTargets(1,fleet);aiAssignWarshipTargets(1,enemyDock,fleet,[foe])');
  assert.equal(run("ship.o==='a'"),true);
  assert.equal(run(kind==='lembos'?'ship.tg===foe':'ship.tg===dock||ship.tg===otherDock'),true);
 });
}
