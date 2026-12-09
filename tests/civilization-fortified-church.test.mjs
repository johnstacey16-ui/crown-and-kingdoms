import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

function game(civ,includeUI=false){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext((includeUI?loadCoreGameSource({includeUI:true}):source)+'\nglobalThis.inspect=code=>eval(code);',sandbox);
 const run=sandbox.inspect;
 run("seedOv=441126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=["+civ+",0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.rel=[];S.nodes=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.bar=addB(0,'bar',12,12,true);globalThis.church=addB(0,'fchurch',23,12,true);globalThis.smith=addB(0,'smith',34,12,true)");
 return run;
}
test('Fortified Church has its own cost, age and restricted construction access',()=>{
 const a=game(41),g=game(42),foreign=game(0);
 assert.equal(a("B.fchurch.cost.w"),200);
 assert.equal(a("B.fchurch.bt"),50);
 assert.equal(a("B.fchurch.hp"),2400);
 assert.equal(a("B.fchurch.age"),2);
 assert.equal(a("civilizationBuildingAllowed('fchurch',0)"),true);
 assert.equal(g("civilizationBuildingAllowed('fchurch',0)"),true);
 assert.equal(foreign("civilizationBuildingAllowed('fchurch',0)"),false);
 assert.equal(a("civilizationBuildingAllowed('monastery',0)"),false);
 assert.equal(g("civilizationBuildingAllowed('monastery',0)"),false);
 assert.equal(foreign("civilizationBuildingAllowed('monastery',0)"),true);
 assert.equal(a("GAR.fchurch"),10);
});
test('Fortified Church trains and researches like an age-locked Monastery',()=>{
 const run=game(41),g=game(42);
 assert.equal(run("trOf(church).includes('mon')"),true);
 assert.equal(run("trOf(church).includes('warpriest')"),true);
 assert.equal(g("trOf(church).includes('warpriest')"),false);
 assert.equal(run("trOf({k:'monastery',t:1}).includes('warpriest')"),false);
 assert.equal(run("rsOf(church).includes('sanctity')"),true);
 assert.equal(run("train(church,'warpriest')"),true);
 assert.equal(run("church.q.at(-1).k"),'warpriest');
 assert.equal(g("train(church,'warpriest')"),false);
});
test('Real church qualifies for Imperial advancement and resource dropoff stays excluded',()=>{
 const run=game(41);
 run("S.age[0]=2;S.bs=S.bs.filter(b=>b===bar||b===church)");
 assert.equal(run("ageRequirements(0).count"),1);
 run("globalThis.siege=addB(0,'siege',40,12,true)");
 assert.equal(run("ageRequirements(0).ready"),true);
 assert.equal(run("dropoffCompatible({t:0,ct:'w',sh:false},church)"),false);
});
test('Relic return orders can target the Church and relic income uses shared building ticks',()=>{
 const run=game(41);
 run("globalThis.monk=addU(0,'mon',22,14);globalThis.relic={rl:1,x:22,y:14,c:monk,m:null};S.rel=[relic];monk.rel=relic;monk.o='r';monk.tg=church");
 run("upU(monk,0.1)");
 assert.equal(run("relic.m===church"),true);
 assert.equal(run("monk.rel===null"),true);
 const before=run('S.res[0].g');
 run("upB(church,2)");
 assert.equal(run('S.res[0].g'),before+1);
});
test('Solo A commands collect and explicitly deposit a Warrior Priest relic',()=>{
 const run=game(41,true);
 run("globalThis.priest=addU(0,'warpriest',37.5,17.5);globalThis.relic={rl:1,x:40,y:17.5,c:null,m:null};globalThis.home=addB(0,'fchurch',38,20,true);S.rel=[relic];S.sel=[priest];tapA(relic.x,relic.y,false)");
 assert.equal(run("priest.o==='r'&&priest.tg===relic"),true);
 run('for(let i=0;i<160&&!relic.c;i++)upU(priest,1/30)');
 assert.equal(run('relic.c===priest'),true);
 run('tapA(home.x+home.s/2,home.y+home.s/2,false)');
 assert.equal(run('S.sel[0]===priest&&priest.tg===home'),true);
 run('for(let i=0;i<300&&!relic.m;i++)upU(priest,1/30)');
 assert.equal(run('relic.m===home&&priest.rel===null'),true);
});

test('Destroying and rebuilding the first Armenian Church drops its relic without granting another',()=>{
 const run=game(41);
 run('globalThis.relic=S.rel[0];church.hp=0;step(1/30)');
 assert.equal(run('relic.m'),null);
 assert.equal(run('relic.x'),run('church.x+church.s/2'));
 assert.equal(run('relic.y'),run('church.y+church.s/2'));
 run("addB(0,'fchurch',48,12,true)");
 assert.equal(run('S.rel.length'),1);
 assert.equal(run('S.tech[0].armenianFirstChurchRelic'),1);
});

test('Paid Armenian Mule Cart research boosts the matching wood and mining rates',()=>{
 const run=game(41);
 run("globalThis.cart=addB(0,'mule',50,16,true);globalThis.worker=addU(0,'vil',49,15);globalThis.other=addU(1,'vil',48,15)");
 assert.equal(run("civilizationBuildingCost('mule',0).w"),60);
 assert.equal(run("civilizationBuildingCost('mule',0).f"),15);
 assert.equal(run("trOf(cart).length"),0);
 assert.equal(run("rsOf(cart).includes('twoManSaw')"),false);
 const cases=[['axe','w',1.28],['saw','w',1.56],['gmine','g',1.21],['smine','s',1.21]];
 for(const [tech,kind,rate] of cases){
  assert.equal(run(`research(cart,'${tech}')`),true);
  run(`upB(cart,TE.${tech}.t)`);
  assert.ok(Math.abs(run(`gm(worker,{k:'${kind}'})`)-rate)<1e-9);
  assert.equal(run(`gm(other,{k:'${kind}'})`),1);
 }
 run('S.tech[1]={axe:1,saw:1,gmine:1,smine:1}');
 for(const [kind,rate] of [['w',1.4],['g',1.15],['s',1.15]])
  assert.ok(Math.abs(run(`gm(other,{k:'${kind}'})`)-rate)<1e-9);
});

test('Empty Churches cannot fire; villagers and relics produce defensive volleys',()=>{
 const run=game(42);
 run("globalThis.target=addU(1,'mil',27,14);globalThis.shots=0;launchProjectile=()=>shots++;foe=()=>target;church.cd=0");
 run("upB(church,1)");
 assert.equal(run('shots'),0);
 run("globalThis.villager=addU(0,'vil',22,13);villager.ld=church;church.cg=[villager];church.cd=0;upB(church,1)");
 assert.equal(run('shots'),1);
 run("S.rel=[{rl:1,c:null,m:church},{rl:1,c:null,m:church}];church.cd=0;upB(church,1)");
 assert.equal(run('shots'),4);
});
test('Georgian Church work aura reaches nine tiles and overlapping Churches grant it once',()=>{
 const run=game(42);
 run(`globalThis.villager=addU(0,'vil',church.x+church.s/2+9,church.y+church.s/2);
  globalThis.foreign=addU(1,'vil',villager.x,villager.y);
  globalThis.node={k:'w'};globalThis.fast=gm(villager,node)`);
 assert.equal(run('georgianChurchWorkRate(villager)'),1.1);
 run('villager.x+=.01');
 assert.equal(run('georgianChurchWorkRate(villager)'),1);
 assert.ok(Math.abs(run('fast/gm(villager,node)')-1.1)<1e-9);
 run(`villager.x-=.01;globalThis.extra=addB(0,'fchurch',church.x+6,church.y,true);
  S.dip[0][1]=S.dip[1][0]='ally'`);
 assert.equal(run('georgianChurchWorkRate(villager)'),1.1);
 assert.equal(run('georgianChurchWorkRate(foreign)'),1);
 run('church.hp=0;extra.done=false');
 assert.equal(run('georgianChurchWorkRate(villager)'),1);
});

test('first completed Armenian Church grants exactly one persistent owned relic',()=>{
 const a=game(41),g=game(42);
 assert.equal(a('S.rel.length'),1);
 assert.equal(a('S.rel[0].m===church'),true);
 assert.equal(a('S.tech[0].armenianFirstChurchRelic'),1);
 a("globalThis.extra=addB(0,'fchurch',48,12,true)");
 assert.equal(a('S.rel.length'),1,'a second Church must not mint more relics');
 assert.equal(g('S.rel.length'),0,'Georgian Churches do not receive the Armenian bonus');
});
test('normal Villager construction grants the first Armenian relic upon completion',()=>{
 const run=game(41);
 run("S.rel=[];S.tech[0].armenianFirstChurchRelic=0;church.done=false;church.pr=B.fchurch.bt-.5;church.hp=church.mh-4;globalThis.builder=addU(0,'vil',24,14);builder.o='b';builder.tg=church;upU(builder,1)");
 assert.equal(run('church.done'),true);
 assert.equal(run('S.rel.length'),1);
 assert.equal(run('S.rel[0].m===church'),true);
 assert.equal(run("grantArmenianFirstChurchRelic(church)"),false);
});
test('Georgian Church work aura applies to building progress as well as gathering',()=>{
 const run=game(42);
 run("globalThis.worker=addU(0,'vil',28,14);globalThis.house=addB(0,'house',27,13,false);worker.o='b';worker.tg=house;upU(worker,1)");
 assert.ok(Math.abs(run('house.pr')-1.1)<1e-9);
 run("church.hp=0;house.pr=0;upU(worker,1)");
 assert.ok(Math.abs(run('house.pr')-1)<1e-9,'destroyed Church must not boost building');
});
test('Fereters leaves base armour unchanged for Armenian and foreign units',()=>{
 const a=game(41),f=game(0);
 const before=a("combatArmor({t:0,k:'mil'},'m')"),beforePierce=a("combatArmor({t:0,k:'mil'},'p')"),spear=a("combatArmor({t:0,k:'spear'},'m')");
 a("S.tech[0].ut41p=1");
 assert.equal(a("combatArmor({t:0,k:'mil'},'m')"),before);
 assert.equal(a("combatArmor({t:0,k:'mil'},'p')"),beforePierce);
 assert.equal(a("combatArmor({t:0,k:'spear'},'m')"),spear);
 const other=f("combatArmor({t:0,k:'mil'},'m')");f("S.tech[0].ut41p=1");
 assert.equal(f("combatArmor({t:0,k:'mil'},'m')"),other);
});
