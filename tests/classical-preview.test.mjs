import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(civId=56,enemy=57,age=3){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+`;civ=${civId};aiCiv=${enemy};kingdoms=2;startAge=${age};startRes=5;seedOv=963;start();globalThis.run=code=>eval(code)`,sandbox);
 return sandbox.run;
}

test('Classical preview is a separate six-faction solo pool with unchanged medieval IDs and no mixed rivals',()=>{
 const run=fixture(57,0);
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV.length'),79);
 assert.equal(run('CIV.slice(56,62).map(c=>c.n).join()'),'Achaemenids,Athenians,Spartans,Macedonians,Thracians,Puru');
 assert.equal(run("civilizationMatchPool(0).length"),56);
 assert.equal(run("civilizationMatchPool(56).join()"),'56,57,58,59,60,61');
 assert.equal(run("S.civ.every(id=>isClassicalCivilization(id))"),true);
 run("mode='setup';openCivilizations(true)");
 assert.equal(run("civilizationPicker.ids.every(id=>id===-1||isClassicalCivilization(id))"),true);
 run("chooseCivilization(false,0);openCivilizations(true)");
 assert.equal(run("civilizationPicker.ids.every(id=>id===-1||id<MEDIEVAL_CIV_COUNT)"),true);
 assert.equal(run("rulesetAgeName(57,2)"),'Classical Age');
});

test('Achaemenid Immortals, War Chariots and mutually exclusive paid reforms follow live training rules',()=>{
 const run=fixture(56,57);
 run("globalThis.home=tcOf(0);globalThis.castle=addB(0,'castle',12,55,true);globalThis.bar=addB(0,'bar',14,51,true);globalThis.stable=addB(0,'stable',16,55,true);globalThis.siege=addB(0,'siege',19,55,true);globalThis.gold=S.res[0].g");
 assert.ok(run("trOf(castle).includes('immortal')&&trOf(stable).includes('persChariot')"));
 assert.equal(run("trOf(castle).includes('immortalBow')||trOf(siege).includes('bomb')"),false);
 assert.equal(run("train(castle,'immortal')"),true);
 run("upB(castle,U.immortal.t+1);globalThis.immortal=aliveUnits(0,'immortal')[0];immortal.hp-=9");
 const health=run('immortal.hp');
 assert.equal(run("orderImmortalMode([immortal],'bow',0)"),true);
 assert.equal(run('immortal.k'),'immortalBow');assert.equal(run('immortal.hp'),health);
 assert.equal(run("orderImmortalMode([immortal],'spear',1)"),false);
 assert.equal(run("research(castle,'chronSparabaras')"),true);assert.ok(run('S.res[0].g<gold'));
 run("upB(castle,TE.chronSparabaras.t+1);globalThis.stock=JSON.stringify(S.res[0])");
 assert.equal(run("researchProgress(castle,'chronReed').state"),'locked');
 assert.equal(run("research(castle,'chronReed')"),false);
 assert.equal(run('JSON.stringify(S.res[0])'),run('stock'));
 assert.equal(run("train(stable,'persChariot')"),true);
});

test('Achaemenid Town Centres each pay for an independent permanent role and alter actual work',()=>{
 const run=fixture(56,57);
 run("globalThis.one=tcOf(0);globalThis.two=addB(0,'tc',22,55,true);globalThis.v=addU(0,'vil',one.x+2,one.y+3);globalThis.bar=addB(0,'bar',two.x+2,two.y+4,true);globalThis.node={k:'w'};globalThis.base=gm(v,node);globalThis.rate=trainRate(bar,'spear');globalThis.wood=S.res[0].w");
 assert.equal(run("research(one,'persEconomicTown')&&research(two,'persMilitaryTown')"),true);
 assert.ok(run('S.res[0].w<wood'));
 run("upB(one,TE.persEconomicTown.t+1);upB(two,TE.persMilitaryTown.t+1)");
 assert.equal(run('one.classicalTownRole'),'economic');assert.equal(run('two.classicalTownRole'),'military');
 assert.equal(run('gm(v,node)/base'),1.15);assert.equal(run("trainRate(bar,'spear')/rate"),1.2);
 assert.equal(run("research(one,'persDefensiveTown')"),false);
 assert.equal(run("saveG(false,'classical-towns')&&loadG(false,'classical-towns')"),true);
 assert.equal(run("S.bs.filter(b=>b.t===0&&b.k==='tc').map(b=>b.classicalTownRole).sort().join()"),'economic,military');
});

test('Athenians can switch paid policies without stacking and gain real Strategos/Hoplite support',()=>{
 const run=fixture(57,58);
 run("globalThis.home=tcOf(0);globalThis.dock=addB(0,'dock',17,55,true);globalThis.bar=addB(0,'bar',21,55,true);globalThis.wood=unitTrainingCost(0,'gal').w;globalThis.rate=trainRate(dock,'gal')");
 assert.equal(run("research(home,'athNavalPolicy')"),true);run("upB(home,TE.athNavalPolicy.t+1)");
 assert.equal(run("classicalPolicy(0)"),'naval');
 assert.ok(run("unitTrainingCost(0,'gal').w<wood"));assert.ok(run("trainRate(dock,'gal')>rate"));
 assert.equal(run("research(home,'athEconomicPolicy')"),true);run("upB(home,TE.athEconomicPolicy.t+1)");
 assert.equal(run("classicalPolicy(0)"),'economic');assert.equal(run("!!S.tech[0].athNavalPolicy"),false);
 assert.equal(run("unitTrainingCost(0,'gal').w"),run('wood'));
 run("globalThis.h=addU(0,'hoplite',20,20);globalThis.enemy=addU(1,'mil',24,20);globalThis.attack=classicalAttackBonus(h,enemy);globalThis.armor=combatArmor(h,'p');globalThis.general=addU(0,'strategos',21,20);globalThis.phalanx=addU(0,'hoplite',20,21)");
 assert.equal(run('classicalAttackBonus(h,enemy)'),run('attack')+1);
 assert.equal(run("combatArmor(h,'p')"),run('armor')+1);
 run('general.hp=0;phalanx.hp=0');
 assert.equal(run('classicalAttackBonus(h,enemy)'),run('attack'));assert.equal(run("combatArmor(h,'p')"),run('armor'));
});

test('Spartan age rewards, early Elite Hoplites, infantry roles and commander aura are actual mechanics',()=>{
 const run=fixture(58,56,2);
 assert.equal(run("aliveUnits(0,'polemarch').length+(S.tech[0].chronPolemarchDue||0)"),2);
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run("aliveUnits(0,'polemarch').length+(S.tech[0].chronPolemarchDue||0)"),2,'age reward is not repeatable');
 assert.equal(run("civilizationBuildingAllowed('wall',0)"),false);
 assert.equal(run("civilizationBuildingAllowed('palisade',0)"),true);
 run("globalThis.bar=addB(0,'bar',15,55,true);globalThis.castle=addB(0,'castle',19,55,true)");
 assert.equal(run("researchProgress(bar,'eliteHoplite').age"),2);
 assert.equal(run("research(bar,'eliteHoplite')"),true);run("upB(bar,TE.eliteHoplite.t+1)");
 assert.equal(run("!!eliteUniqueUnitUpgrade('hoplite',0)"),true);
 assert.equal(run("trOf(castle).includes('hippeus')"),true);
 run("globalThis.h=addU(0,'hoplite',20,20);globalThis.reload=attackReload(h);globalThis.p=addU(0,'polemarch',21,20)");
 assert.ok(run("attackReload(h)<reload"));run("p.hp=0");
 assert.equal(run('attackReload(h)'),run('reload'));
});

test('Each classical preview rival recruits its real unique unit through the shared AI and legal queues',()=>{
 for(const [id,kind,hero] of [[56,'immortal','persChariot'],[57,'strategos','hoplite'],[58,'hippeus','hoplite'],[59,'companion','phalangite'],[60,'rhomphaia','hoplite'],[61,'pattiyodha','sannahya']]){
  const run=fixture(id===56?57:56,id,3);
  run(`globalThis.aiHome=tcOf(1);for(let i=0;i<7;i++)put(1,'house',aiHome.x-4-(i%3)*3,aiHome.y+5+Math.floor(i/3)*3);globalThis.aiCastle=put(1,'castle',aiHome.x-6,aiHome.y+6);globalThis.aiBar=put(1,'bar',aiHome.x-9,aiHome.y+3);globalThis.aiStable=put(1,'stable',aiHome.x-10,aiHome.y+9);S.res[1]={f:4000,w:4000,g:4000,s:1000};`);
  assert.ok(run('!!aiCastle&&!!aiBar&&!!aiStable'),'the seeded rival has real reachable production buildings');
  run('for(let i=0;i<3600&&!S.over;i++)step(1/30)');
  const count=run(`aliveUnits(1,'${kind}').length+S.bs.filter(b=>b.t===1).reduce((n,b)=>n+(b.q||[]).filter(q=>q.k==='${kind}').length,0)`);
  assert.ok(count>=1,`Classical rival ${id} must pay for or field ${kind}`);
  assert.ok(run(`S.us.filter(u=>u.t===1&&u.hp>0).every(u=>!['hcan','bomb','houfnice','cgal'].includes(u.k))`),'no medieval gunpowder leaks into the classical roster');
 }
});

test('Classical combat handles Spartan counter resistance, Persian trample and paid chariot health without leaking into medieval matches',()=>{
 const run=fixture(56,58);
 run("globalThis.a=addU(0,'persChariot',20,20);globalThis.t=addU(1,'hippeus',21,20);globalThis.near=addU(1,'hoplite',21.3,20.2);globalThis.before=t.hp;globalThis.nearBefore=near.hp;hit(a,t)");
 assert.ok(run('t.hp<before&&near.hp<nearBefore'),'actual Chariot hit also damages an adjacent defender');
 run("globalThis.t=addU(1,'hippeus',23,20);globalThis.before=t.hp;dmgT(a,t);globalThis.plainDamage=before-t.hp;globalThis.t=addU(1,'hippeus',26,20);globalThis.before=t.hp;S.tech[1].chronKrypteia=1;dmgT(a,t)");
 assert.ok(run('before-t.hp<plainDamage'),'Spartan infantry resists actual class bonus damage');
 run("globalThis.stable=addB(0,'stable',14,50,true);globalThis.hp=a.hp;research(stable,'blood');upB(stable,TE.blood.t+1)");
 assert.equal(run('a.hp'),run('hp')+20);
 assert.equal(run("saveG(false,'classical-combat')&&loadG(false,'classical-combat')"),true);
 run("globalThis.bad=JSON.parse(localStorage.getItem('classical-combat'));bad.tech[1].chronPelLeague=1;localStorage.setItem('classical-corrupt',JSON.stringify(bad));globalThis.originalWorld=S");
 assert.equal(run("loadG(false,'classical-corrupt')"),false,'conflicting exclusive reforms are invalid even in a save');
 assert.equal(run('S===originalWorld'),true);
});

test('Macedonian recruitment doctrines, fortified outposts and pike/charge mechanics are paid and local',()=>{
 const run=fixture(59,56,3);
 run("globalThis.bar=addB(0,'bar',20,20,true);globalThis.out=addB(0,'outpost',24,24,true);globalThis.castle=addB(0,'castle',18,25,true);globalThis.cavalry=addU(0,'companion',23,24);globalThis.pike=addU(0,'phalangite',20,24);globalThis.rate=trainRate(bar,'phalangite');globalThis.hp=out.hp");
 assert.equal(run("trOf(bar).includes('phalangite')&&trOf(castle).includes('companion')"),true);
 assert.equal(run("research(bar,'macDoctrine')&&research(out,'macFortOutpost')"),true);
 run("upB(bar,TE.macDoctrine.t+1);upB(out,TE.macFortOutpost.t+1)");
 assert.equal(run('bar.classicalDoctrine'),1);assert.equal(run('out.classicalFortified'),1);assert.ok(run('out.hp>hp'));
 assert.ok(run("trainRate(bar,'phalangite')>rate"));assert.ok(run("macedonianOutpostAura(0,cavalry.x,cavalry.y)>0"));
 assert.equal(run("research(bar,'macDoctrine')"),false);
 assert.equal(run("research(castle,'chronSarissophoroi')"),true);run("upB(castle,TE.chronSarissophoroi.t+1)");
 assert.equal(run("research(castle,'chronPezhetairoi')"),false);
 run("globalThis.enemy=addU(1,'mil',25,24);globalThis.before=enemy.hp;dmgT(cavalry,enemy);globalThis.charged=before-enemy.hp;globalThis.enemy=addU(1,'mil',26,24);globalThis.before=enemy.hp;dmgT(cavalry,enemy)");
 assert.ok(run('charged>before-enemy.hp'),'charge applies once, then recharges');
 assert.equal(run('attackRange(pike)'),2.5);assert.ok(run('attackMinimumRange(pike)>0'));
 assert.equal(run("saveG(false,'macedonian-outpost')&&loadG(false,'macedonian-outpost')"),true);
 assert.equal(run("S.bs.find(b=>b.k==='outpost'&&b.t===0).classicalFortified"),1);
});

test('Thracian free Elite Skirmishers, raiding choices, resource dropsites and recovery are active',()=>{
 const run=fixture(60,59,3);
 assert.ok(run('S.tech[0].elsk'));
 run("globalThis.castle=addB(0,'castle',20,20,true);globalThis.tower=addB(0,'tower',15,15,true);globalThis.sk=addU(0,'skirm',23,20);sk.hp-=10;globalThis.hp=sk.hp;globalThis.worker=addU(0,'vil',16,16);worker.ct='w'");
 assert.equal(run('dropoffCompatible(worker,tower)'),true);run('upU(sk,1)');assert.ok(run('sk.hp>hp'));
 assert.equal(run("trOf(castle).includes('rhomphaia')"),true);
 assert.equal(run("research(castle,'chronOdomantian')"),true);run("upB(castle,TE.chronOdomantian.t+1)");
 assert.equal(run("research(castle,'chronDii')"),false);
 run("globalThis.a=addU(0,'rhomphaia',20,24);globalThis.e=addU(1,'mil',21,24);e.hp=1;globalThis.gold=S.res[0].g;dmgT(a,e)");
 assert.ok(run('S.res[0].g>gold'));
 assert.equal(run("research(castle,'chronBessian')"),true);run("upB(castle,TE.chronBessian.t+1);globalThis.e=addU(1,'mil',21,24);dmgT(a,e)");
 assert.equal(run('e.obuchArmorShred'),1);
});

test('Puru elephants, point-blank longbows, Lembos age bonus and Fort emplacements have real effects',()=>{
 const run=fixture(61,59,3);
 run("globalThis.castle=addB(0,'castle',20,20,true);globalThis.stable=addB(0,'stable',17,20,true);globalThis.dock=addB(0,'dock',23,20,true);globalThis.elephant=addU(0,'sannahya',21,24);globalThis.archer=addU(0,'pattiyodha',23,24);elephant.hp-=10;globalThis.before=elephant.hp");
 assert.ok(run("trOf(stable).includes('sannahya')&&trOf(castle).includes('pattiyodha')&&trOf(dock).includes('lembos')"));
 assert.ok(run("unitTrainingCost(0,'lembos').w<U.lembos.cost.w"));assert.equal(run("unitBaseAttack('lembos',0)"),run('U.lembos.dmg')+3);
 run('upU(elephant,1)');assert.ok(run('elephant.hp>before'));
 run("globalThis.enemy=addU(1,'mil',24,24);globalThis.near=classicalAttackBonus(archer,enemy);enemy.x=30");
 assert.ok(run('near>classicalAttackBonus(archer,enemy)'));
 assert.equal(run("research(castle,'chronSkandhavaras')"),true);run("upB(castle,TE.chronSkandhavaras.t+1)");
 assert.equal(run("research(castle,'purEmplacement')"),true);run("upB(castle,TE.purEmplacement.t+1)");
 assert.equal(run('castle.classicalEmplacement'),1);
 assert.equal(run("saveG(false,'puru-fort')&&loadG(false,'puru-fort')"),true);
 assert.equal(run("S.bs.find(b=>b.t===0&&b.k==='castle').classicalEmplacement"),1);
});
