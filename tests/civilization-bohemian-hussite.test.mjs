import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.bohemEval=code=>eval(code);',sandbox);
 const run=sandbox.bohemEval;
 run("seedOv=361126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[36,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.siege=addB(0,'siege',18,12,true);globalThis.castle=addB(0,'castle',27,12,true);globalThis.range=addB(0,'rng',36,12,true);globalThis.univ=addB(0,'univ',45,12,true);globalThis.mine=addB(0,'mine',53,12,true);globalThis.mon=addB(0,'monastery',60,12,true)");
 return run;
}
const copy=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('Bohemian ID 36 preserves the 36 prior civilizations and owns its Castle upgrades',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[35].n'),'Poles');
 assert.equal(run('CIV[36].uu'),'husswagon');
 assert.equal(run("trOf(castle).includes('husswagon')"),true);
 for(const key of ['ut36','ut36p','eliteHussiteWagon']){
  assert.equal(run("rsOf(castle).includes('"+key+"')"),true);
  assert.equal(run("rsOf({k:'castle',t:1}).includes('"+key+"')"),false);
 }
 assert.equal(run("rsOf(siege).includes('houfniceUpgrade')"),true);
 assert.equal(run("rsOf({k:'siege',t:1}).includes('houfniceUpgrade')"),false);
});

test('Only Bohemian Blacksmiths and Universities receive the construction discount',()=>{
 const run=game();
 assert.deepEqual(copy(run,"civilizationBuildingCost('monastery',0)"),copy(run,'B.monastery.cost'));
 for(const kind of ['smith','univ']){
  const full=copy(run,'B.'+kind+'.cost'),discount=copy(run,"civilizationBuildingCost('"+kind+"',0)");
  assert.equal(discount.w,full.w-100);
  assert.equal(copy(run,"civilizationBuildingCost('"+kind+"',1)").w,full.w);
 }
 assert.equal(copy(run,"civilizationBuildingCost('house',0)").w,run('B.house.cost.w'));
});

test('Bohemian Castle Age unlocks Hand Cannoneers and Chemistry with ordinary paid queues',()=>{
 const run=game();
 assert.equal(run("unitEffectiveAge(0,'hcan')"),2);
 assert.equal(run("unitEffectiveAge(1,'hcan')"),3);
 assert.equal(run("researchEffectiveAge(univ,'chem')"),2);
 run('S.age[0]=2;S.age[1]=2');
 assert.equal(run("train(range,'hcan')"),true);
 assert.equal(run('range.q[0].k'),'hcan');
 assert.equal(run("research(univ,'chem')"),true);
 assert.equal(run("researchEffectiveAge({k:'univ',t:1},'chem')"),3);
});

test('Feudal advancement grants both Bohemian mining upgrades without payment or queues',()=>{
 const run=game();
 run('S.age=[0,0];tc.rs={k:"age",t:1};grantCivilizationAgeResearch(0)');
 const before=copy(run,'S.res[0]');
 for(const key of ['gmine','smine']){
  assert.equal(run('!!S.tech[0].'+key),false);
  assert.equal(run("researchEffectiveAge(mine,'"+key+"',[33])"),0);
  assert.equal(run("researchEffectiveAge(mine,'"+key+"',[0])"),1);
 }
 run('upB(tc,1)');
 for(const key of ['gmine','smine']){
  assert.equal(run('S.tech[0].'+key),1);
  assert.equal(run("research(mine,'"+key+"')"),false);
  const entry=copy(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='mine').research.find(r=>r.id==='"+key+"')");
  assert.equal(entry.state,'researched');
  assert.equal(entry.duration,0);
  assert.deepEqual(entry.cost,{});
  assert.deepEqual(copy(run,"researchCost({k:'mine',t:1},'"+key+"')"),copy(run,'TE.'+key+'.cost'));
 }
 assert.deepEqual(copy(run,'S.res[0]'),before);
 run('civ=36;startAge=2;start()');
 assert.equal(run('S.tech[0].gmine&&S.tech[0].smine'),1);
});

test('allied Bohemian Markets accelerate carts and research while previews use their own diplomacy',()=>{
 const run=game();
 run("S.civ=[0,36];S.dip=createDiplomacy(2);globalThis.market=addB(0,'market',42,40,true)");
 const preview=world=>run("technologyTreeModel(0,"+world+").buildings.find(b=>b.id==='market').research.find(r=>r.id==='caravan').duration");
 const base=preview('S');
 run("setDiplomacy(0,1,'ally')");
 assert.equal(preview('S'),base/1.8);
 assert.equal(preview('{...S,dip:createDiplomacy(2)}'),base);
 run("market.q=[{k:'cart',t:20}];upB(market,1)");
 assert.equal(run('market.q[0].t'),18.2);
 run("market.q=[];market.rs={k:'caravan',t:20};upB(market,1)");
 assert.equal(run('market.rs.t'),18.2);
 run("setDiplomacy(0,1,'neutral');upB(market,1)");
 assert.equal(run('market.rs.t'),17.2);
});

test('Wagenburg research speeds Bohemian gunpowder but not ordinary cavalry or foreign units',()=>{
 const run=game();
 const land=['husswagon','houfnice','hcan','bomb','jan','orgun','conq'];
 const excluded=['scout','gal','cgal','turtle','vil'];
 const speed=(kind,t)=>run("unitSpeed({k:'"+kind+"',t:"+t+"})");
 const before=Object.fromEntries([...land,...excluded].map(k=>[k,speed(k,0)]));
 run('S.tech[0].ut36=1');
 for(const kind of land)assert.ok(Math.abs(speed(kind,0)-before[kind]*1.1)<1e-8,kind);
 for(const kind of excluded)assert.equal(speed(kind,0),before[kind],kind);
 for(const kind of [...land,...excluded])assert.equal(speed(kind,1),before[kind],kind+' foreign');
});

test('Hussite Reforms make Monk training and Monastery research gold-funded costs food-funded',()=>{
 const run=game();
 assert.deepEqual(copy(run,"unitTrainingCost(0,'mon')"),{g:100});
 run('S.tech[0].ut36p=1');
 assert.deepEqual(copy(run,"unitTrainingCost(0,'mon')"),{f:100});
 assert.deepEqual(copy(run,"unitTrainingCost(1,'mon')"),{g:100});
 const base=copy(run,'TE.fervor.cost');
 const shifted=copy(run,"researchCost(mon,'fervor')");
 assert.equal(shifted.g,undefined);
 assert.equal(shifted.f,(base.f||0)+(base.g||0));
 assert.equal(run("train(mon,'mon')"),true);
 assert.equal(run('S.res[0].f'),9900);
 assert.equal(run('S.res[0].g'),10000);
 assert.equal(run('cancelQ(mon)'),true);
});

test('Captured Fortified Churches charge the current owner’s Monastery prices',()=>{
 for(const [id,reformed,price] of [[36,false,{g:140}],[36,true,{f:140}],[27,false,{g:70}]]){
  const run=game();
  run(`S.civ=[${id},41];globalThis.church=addB(1,'fchurch',17,30,true);church.t=0`);
  if(reformed)run('S.tech[0].ut36p=1');
  assert.deepEqual(copy(run,"researchCost(church,'fervor')"),price);
  assert.deepEqual(copy(run,"researchCost(mon,'fervor')"),price);
  run(`S.res[0].f=${price.f||0};S.res[0].g=${price.g||0}`);
  assert.equal(run("research(church,'fervor')"),true);
  assert.equal(run('S.res[0].f+S.res[0].g'),0);
  run('upB(church,TE.fervor.t)');
  assert.equal(run('S.tech[0].fervor'),1);
 }
});

test('Fortified Church research preserves Aztec Monk wounds when adding health',()=>{
 const run=game();
 run(`S.civ=[19,41];globalThis.church=addB(1,'fchurch',17,30,true);church.t=0;
  globalThis.monk=addU(0,'mon',22,30);monk.hp-=7`);
 const before=run('monk.hp');
 assert.equal(run("research(church,'fervor')"),true);
 run('upB(church,TE.fervor.t)');
 assert.equal(run('monk.hp'),before+5);
 assert.equal(run('mhp(monk)-monk.hp'),7);
});

test('Houfnice upgrade requires Chemistry, upgrades living Bombards and queued cannons once',()=>{
 const run=game();
 assert.equal(run("trOf(siege).includes('houfnice')"),false);
 assert.equal(run("research(siege,'houfniceUpgrade')"),false);
 run('S.tech[0].chem=1');
 run("globalThis.bombard=addU(0,'bomb',20,26);globalThis.second=addB(0,'siege',44,32,true);second.q=[{k:'bomb',t:500}]");
 assert.equal(run("research(siege,'houfniceUpgrade')"),true);
 run('upB(siege,TE.houfniceUpgrade.t+1)');
 assert.equal(run('S.tech[0].houfniceUpgrade'),1);
 assert.equal(run('bombard.k'),'houfnice');
 assert.equal(run('second.q[0].k'),'houfnice');
 assert.equal(run("trOf(siege).includes('houfnice')"),true);
 assert.equal(run("trOf(siege).includes('bomb')"),false);
 assert.equal(run("trOf({k:'siege',t:1}).includes('houfnice')"),false);
});

test('Bohemian spears receive extra cavalry damage and Sanctity improves living Villagers',()=>{
 const run=game();
 const target="{k:'knight',t:1}";
 const bonus=run("spearLineBonus({k:'spear',t:0},"+target+")");
 const foreign=run("spearLineBonus({k:'spear',t:1},{k:'knight',t:0})");
 assert.equal(bonus,Math.round(foreign*1.25));
 run("globalThis.vill=addU(0,'vil',21,30)");
 const oldHp=run('vill.hp');
 assert.equal(run("research(mon,'sanctity')"),true);
 run('upB(mon,TE.sanctity.t+1)');
 assert.equal(run('vill.hp'),oldHp+15);
 assert.equal(run('S.tech[0].hpb.vil'),15);
});

test('a real intervening Hussite Wagon halves ranged damage to its ally only',()=>{
 const run=game();
 run("globalThis.archer=addU(1,'arc',10.5,26.5);globalThis.wagon=addU(0,'husswagon',12.5,26.5);globalThis.protected=addU(0,'mil',14.5,26.5);protected.hp=700");
 assert.equal(run('hussiteWagonCover(archer,protected)'),true);
 const damaged=()=>run('(()=>{protected.hp=700;dmgT(archer,protected);return 700-protected.hp})()');
 const covered=damaged();
 run('wagon.hp=0');
 const normal=damaged();
 assert.ok(covered<normal,'only the standing wagon grants cover');
 run('wagon.hp=U.husswagon.hp;S.civ[0]=0');
 assert.equal(damaged(),normal,'foreign factions do not inherit wagon cover');
});

test('current-build save retains Bohemian research, upgraded Houfnice and the Hussite Wagon',()=>{
 const run=game();
 run("globalThis.wagon=addU(0,'husswagon',20,28);globalThis.cannon=addU(0,'houfnice',23,28);S.tech[0].houfniceUpgrade=1;S.tech[0].ut36p=1");
 assert.equal(run("saveG(false,'bohemian_current_build')"),true);
 run('S.civ[0]=0;S.us=[];S.bs=[];S.tech[0]={}');
 assert.equal(run("loadG(false,'bohemian_current_build')"),true);
 assert.equal(run('S.civ[0]'),36);
 assert.equal(run("S.us.some(u=>u.k==='husswagon'&&u.t===0)"),true);
 assert.equal(run("S.us.some(u=>u.k==='houfnice'&&u.t===0)"),true);
 assert.equal(run('S.tech[0].houfniceUpgrade'),1);
});


test('Monastery preview prices use supplied Hussite Reforms research ledger',()=>{
 const run=game();
 const get=world=>copy(run,"technologyTreeModel(0,"+world+").buildings.find(b=>b.id==='monastery').units.find(u=>u.id==='mon').cost");
 assert.equal(get('S').g,100);
 const shifted=get("{civ:[36,0],tech:[{ut36p:1},{}],age:[3,3]}");
 assert.deepEqual(shifted,{f:100});
 assert.equal(run('S.tech[0].ut36p'),undefined);
});

test('ordinary miners pay in Feudal while Burgundians can research one age earlier',()=>{
 const run=game();
 run('S.civ[0]=0;S.age[0]=0');
 assert.equal(run("research(mine,'gmine')"),false);
 run('S.age[0]=1;grantCivilizationAgeResearch(0)');
 assert.equal(run('!!S.tech[0].gmine'),false);
 const before=copy(run,'S.res[0]');
 assert.equal(run("research(mine,'gmine')"),true);
 assert.equal(run('S.res[0].f'),before.f-100);
 assert.equal(run('S.res[0].w'),before.w-75);
 run('upB(mine,TE.gmine.t)');
 assert.equal(run('S.tech[0].gmine'),1);
 run('S.civ[0]=33;S.age[0]=0');
 assert.equal(run("research(mine,'smine')"),true);
});


test('AI values existing worker-benefit Monastery research without a standing Monk army',()=>{
 const run=game();
 run("S.civ=[0,36];globalThis.aiTC=addB(1,'tc',10,42,true);globalThis.aiMon=addB(1,'monastery',20,42,true);for(let i=0;i<12;i++)addU(1,'vil',32+i,42)");
 const plan=()=>run("(()=>{const roster=aiTeamRoster(1);aiPlanResearch(1,{...roster,bl:[aiMon],R:S.res[1],humanShips:[],composition:aiHostileComposition([])});return aiMon.rs?.k})()");
 const gold=run('S.res[1].g');
 assert.equal(plan(),'sanctity');
 assert.equal(run('S.res[1].g'),gold-run('TE.sanctity.cost.g'));
 run('upB(aiMon,TE.sanctity.t+1)');
 assert.equal(plan(),'fervor');
 assert.equal(run('S.res[1].g'),gold-run('TE.sanctity.cost.g+TE.fervor.cost.g'));
 run('upB(aiMon,TE.fervor.t+1)');
 assert.equal(run("unitMaxHealth('vil',1)"),run('U.vil.hp+15'));
 assert.equal(run("unitMaxHealth('vil',0)"),run('U.vil.hp'));
 assert.ok(Math.abs(run("unitSpeed({k:'vil',t:1})")-run('U.vil.sp*1.15'))<1e-8);
 assert.equal(run("unitSpeed({k:'vil',t:0})"),run('U.vil.sp'));
 run('S.civ[1]=0;S.tech[1]={}');
 assert.equal(plan(),'devotion','ordinary worker economies do not gain the faction-specific priority');
 run("aiMon.rs=null;S.civ[1]=36;S.us.filter(u=>u.t===1&&u.k==='vil').slice(0,6).forEach(u=>u.hp=0)");
 assert.equal(plan(),'devotion','a small live worker economy retains ordinary research priorities');
});

test('paid worker and Monk upgrades affect existing and future units and survive current-build reload',()=>{
 const run=game();
 run("globalThis.worker=addU(0,'vil',20,35);globalThis.monk=addU(0,'mon',21,35);worker.hp-=5;monk.hp-=7");
 assert.equal(run("research(mon,'sanctity')"),true);
 run('upB(mon,TE.sanctity.t+1)');
 assert.equal(run('worker.hp'),run('U.vil.hp+15-5'));
 assert.equal(run('monk.hp'),run('U.mon.hp+15-7'));
 assert.equal(run("research(mon,'fervor')"),true);
 run('upB(mon,TE.fervor.t+1)');
 assert.equal(run("addU(0,'vil',23,35).hp"),run('U.vil.hp+15'));
 assert.equal(run("addU(0,'mon',24,35).hp"),run('U.mon.hp+15'));
 for(const kind of ['vil','mon']){
  const expected=run("U."+kind+".sp*1.15");
  const speed=()=>run("unitSpeed({k:'"+kind+"',t:0})");
  assert.ok(Math.abs(speed()-expected)<1e-8);
 }
 assert.equal(run("saveG(false,'bohemian_worker_research')"),true);
 assert.equal(run("loadG(false,'bohemian_worker_research')"),true);
 assert.equal(run("unitMaxHealth('vil',0)"),run('U.vil.hp+15'));
 assert.equal(run("unitMaxHealth('mon',0)"),run('U.mon.hp+15'));
 assert.ok(Math.abs(run("unitSpeed({k:'vil',t:0})")-run('U.vil.sp*1.15'))<1e-8);
 assert.ok(Math.abs(run("unitSpeed({k:'mon',t:0})")-run('U.mon.sp*1.15'))<1e-8);
});

test('upgraded artillery keeps paid attack research, damaged health and queued production across reload',()=>{
 const run=game();
 run("globalThis.bombard=addU(0,'bomb',20,26);globalThis.victim=addB(1,'house',28,26,true);globalThis.second=addB(0,'siege',44,32,true);bombard.hp-=23;globalThis.oldId=bombard.netId");
 assert.equal(run("research(univ,'chem')"),true);
 run('upB(univ,TE.chem.t+1)');
 assert.equal(run("researchedUnitAttackBonus('bomb',0,S.tech[0])"),1);
 assert.equal(run("train(second,'bomb')"),true);
 run('upB(second,5);globalThis.remaining=second.q[0].t;globalThis.paid=JSON.stringify(second.q[0].paidCost)');
 assert.equal(run("research(siege,'houfniceUpgrade')"),true);
 run('upB(siege,TE.houfniceUpgrade.t+1)');
 assert.equal(run('bombard.netId'),run('oldId'));
 assert.equal(run('bombard.hp'),run("unitMaxHealth('houfnice',0)-23"));
 assert.equal(run('second.q[0].t'),run('remaining'));
 assert.equal(run('JSON.stringify(second.q[0].paidCost)'),run('paid'));
 assert.equal(run("researchedUnitAttackBonus('houfnice',0,S.tech[0])"),1);
 const damage=()=>run("(()=>{victim.hp=1000;dmgT(bombard,victim);return 1000-victim.hp})()");
 const boosted=damage();
 run('S.tech[0].atkb.houfnice=0');
 assert.equal(boosted-damage(),1,'the retained attack bonus must affect actual damage');
 run('S.tech[0].atkb.houfnice=1;victim.hp=victim.mh');
 assert.equal(run("saveG(false,'bohemian_rank_research')"),true);
 assert.equal(run("loadG(false,'bohemian_rank_research')"),true);
 run("globalThis.loaded=S.us.find(u=>u.netId===oldId);globalThis.loadedSecond=S.bs.find(b=>b.t===0&&b.k==='siege'&&b.x===44)");
 assert.equal(run('loaded.hp'),run("unitMaxHealth('houfnice',0)-23"));
 assert.equal(run("researchedUnitAttackBonus('houfnice',0,S.tech[0])"),1);
 assert.equal(run('loadedSecond.q[0].k'),'houfnice');
 assert.equal(run('loadedSecond.q[0].t'),run('remaining'));
 const gold=run('S.res[0].g'),wood=run('S.res[0].w');
 assert.equal(run('cancelQ(loadedSecond)'),true);
 assert.equal(run('S.res[0].g'),gold+run('JSON.parse(paid).g'));
 assert.equal(run('S.res[0].w'),wood+run('JSON.parse(paid).w'));
 assert.equal(run("train(loadedSecond,'houfnice')"),true);
 run("upB(loadedSecond,U.houfnice.t+1);globalThis.fresh=S.us.filter(u=>u.k==='houfnice'&&u.t===0).at(-1)");
 assert.notEqual(run('fresh.netId'),run('oldId'));
 assert.equal(run('fresh.hp'),run("unitMaxHealth('houfnice',0)"));
 assert.equal(run("researchedUnitAttackBonus(fresh.k,fresh.t,S.tech[0])"),1);
});

test('wagon protection is directional and does not shield naval units or area damage',()=>{
 const run=game();
 run("globalThis.archer=addU(1,'arc',10.5,26.5);globalThis.wagon=addU(0,'husswagon',12.5,26.5);globalThis.protected=addU(0,'mil',14.5,26.5);globalThis.ship=addU(0,'gal',14.5,26.5);globalThis.catapult=addU(1,'mang',10.5,26.5);globalThis.primary=addU(0,'mil',14.5,25.5)");
 const direct=()=>run("(()=>{protected.hp=1000;dmgT(archer,protected);return 1000-protected.hp})()");
 const cover=direct();
 run('wagon.x=15.5');
 const normal=direct();
 assert.ok(normal>cover);
 run('wagon.x=12.5;wagon.y=29.5');
 assert.equal(direct(),normal,'a nearby off-axis wagon gives no cover');
 run('wagon.y=26.5;wagon.ld={}');
 assert.equal(direct(),normal,'a loaded wagon gives no cover');
 run('wagon.ld=null;globalThis.extra=addU(0,\'husswagon\',13,26.5)');
 assert.equal(direct(),cover,'overlapping wagons do not stack');
 run('extra.hp=0');
 assert.equal(run('hussiteWagonCover(catapult,ship)'),false);
 const naval=()=>run("(()=>{ship.hp=1000;dmgT(catapult,ship);return 1000-ship.hp})()");
 const withCover=naval();
 run('wagon.hp=0');
 assert.equal(naval(),withCover,'a land wagon must not protect ships');
 run('wagon.hp=U.husswagon.hp');
 const area=()=>run("(()=>{protected.hp=1000;primary.hp=1000;launchProjectile(catapult,primary);pjs(10);return 1000-protected.hp})()");
 const screenedArea=area();
 run('wagon.hp=0');
 const normalArea=area();
 assert.ok(normalArea>0);
 assert.equal(screenedArea,normalArea,'nearby area damage is not an intercepted direct projectile');
});

test('AI values movement research and rank upgrades when its own relevant forces are active',()=>{
 const run=game();
 run("S.civ=[0,36];S.tech[1]={chem:1};globalThis.aiTC=addB(1,'tc',10,42,true);globalThis.aiCastle=addB(1,'castle',20,42,true);globalThis.aiSiege=addB(1,'siege',30,42,true);globalThis.plan=b=>{const roster=aiTeamRoster(1);aiPlanResearch(1,{...roster,bl:[b],R:S.res[1],humanShips:[],composition:aiHostileComposition([])});return b.rs?.k};globalThis.score=k=>{const roster=aiTeamRoster(1);return aiTechnologyPriority(k,{...roster,civId:S.civ[1],humanShips:[],...aiHostileComposition([])})}");
 const emptyMovement=run("score('ut36')"),emptyRank=run("score('houfniceUpgrade')");
 run("for(let i=0;i<3;i++)addU(1,'hcan',35+i,42)");
 assert.ok(run("score('ut36')")>emptyMovement);
 assert.equal(run('plan(aiCastle)'),'ut36');
 run("for(let i=0;i<3;i++)addU(1,'bomb',40+i,42)");
 assert.ok(run("score('houfniceUpgrade')")>emptyRank);
 assert.equal(run('plan(aiSiege)'),'houfniceUpgrade');
 run("S.us.filter(u=>u.t===1&&u.k==='bomb').forEach(u=>u.hp=0)");
 assert.equal(run("score('houfniceUpgrade')"),emptyRank,'dead units do not justify an upgrade');
 run("globalThis.reserve=addB(1,'siege',50,42,true)");
 assert.equal(run("train(reserve,'bomb')"),true);
 assert.ok(run("score('houfniceUpgrade')")>emptyRank,'a paid waiting unit benefits from the upgrade too');
 run("S.civ[1]=0;aiSiege.rs=null");
 assert.notEqual(run('plan(aiSiege)'),'houfniceUpgrade','foreign factions cannot buy the rank');
});
