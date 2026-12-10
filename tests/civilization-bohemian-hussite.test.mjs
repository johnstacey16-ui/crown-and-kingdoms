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
 assert.equal(run('CIV.length'),43);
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
 const wagon=run("unitSpeed({k:'husswagon',t:0})");
 const foreign=run("unitSpeed({k:'husswagon',t:1})");
 assert.equal(wagon,foreign);
 run('S.tech[0].ut36=1');
 assert.ok(Math.abs(run("unitSpeed({k:'husswagon',t:0})")-wagon*1.1)<1e-8);
 assert.equal(run("unitSpeed({k:'scout',t:0})"),run("unitSpeed({k:'scout',t:1})"));
 assert.equal(run("unitSpeed({k:'husswagon',t:1})"),foreign);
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
