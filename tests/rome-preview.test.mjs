// Verify actual Antiquity rulepack production, paid research, live bonuses and persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';
function fixture(id=62,enemy=63,age=3){
 const {sandbox}=headlessGame(),source=loadCoreGameSource({includeUI:true});vm.createContext(sandbox);
 vm.runInContext(source+`;civ=${id};aiCiv=${enemy};kingdoms=2;startAge=${age};startRes=5;seedOv=963;start();globalThis.run=code=>eval(code)`,sandbox);
 return sandbox.run;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('17 Antiquity factions have distinct playable profiles and clean match pools',()=>{
 const r=fixture(62,0);
 assert.equal(r('CIV.length'),79);assert.equal(r('ROME_CIV_IDS.length'),17);
 assert.equal(r("CIV.slice(62).map(c=>c.n).join()"),'Assyrians,Babylonians,Carthaginians,Choson,Egyptians,Greeks,Hittites,Lac Viet,Macedonians (Antiquity),Minoans,Palmyrans,Persians (Antiquity),Phoenicians,Romans (Antiquity),Shang,Sumerians,Yamato');
 assert.ok(r('S.civ.every(isRomeCivilization)'));assert.equal(r("civilizationMatchPool(0).length"),56);assert.equal(r("civilizationMatchPool(56).length"),6);
 assert.equal(r("Array.from({length:4},(_,a)=>rulesetAgeName(62,a)).join()"),'Stone Age,Tool Age,Bronze Age,Iron Age');
 assert.ok(r("ROME_CIV_IDS.every(id=>{const m=civilizationPreview(id);return m.buildings.some(b=>b.units.some(u=>u.id===CIV[id].uu))&&!m.buildings.some(b=>['castle','univ'].includes(b.id))&&m.buildings.flatMap(b=>b.units).every(u=>u.id.startsWith('ror')||['vil','mon','fish','trn','cog','cart'].includes(u.id))})"));
 assert.equal(r("romeTrainables('monastery',70).length"),0);
 assert.equal(r("civilizationBuildingAllowed('rorAcademy',0,[0])"),false);
 r("mode='setup';openCivilizations(true)");assert.ok(r('civilizationPicker.ids.every(i=>i===-1||isRomeCivilization(i))'));
});
test('Stone age starts without medieval scout; two distinct buildings and paid advancement unlock Tool age',()=>{
 const r=fixture(69,62,0);
 assert.ok(r("S.us.every(u=>u.k==='vil')"));
 r("globalThis.home=tcOf(0);globalThis.bar=addB(0,'bar',15,48,true);globalThis.lumber=addB(0,'lumber',17,60,true);addB(0,'house',22,48,true);globalThis.stock=S.res[0].f");
 assert.equal(r("buildingUnlock('farm',0).state"),'locked');assert.equal(r("ageRequirements(0).ready"),true);
 assert.equal(r("research(home,'age')"),true);assert.equal(r("stock-S.res[0].f"),500);
 r("upB(home,AG[1].t+1)");assert.equal(r('S.age[0]'),1);
 assert.equal(r("unitName('rorClub',0)"),'Clubman');assert.equal(r("research(bar,'rorAxeman')"),true);
 r("upB(bar,TE.rorAxeman.t+1)");assert.equal(r("unitName('rorClub',0)"),'Axeman');assert.equal(r("unitMaxHealth('rorClub',0)"),50);
 assert.equal(r("research(bar,'rorLegion')"),false);
 assert.equal(r("train(bar,'mil')"),false);assert.equal(r("train(bar,'rorClub')"),true);
});
test('Wheel is a genuine prerequisite and Hittite discount affects payment and queue speed',()=>{
 const r=fixture(68,63);
 r("globalThis.tc=addB(0,'market',13,55,true);globalThis.st=addB(0,'stable',16,55,true);globalThis.rng=addB(0,'rng',19,55,true);addB(0,'house',23,40,true);globalThis.stock=JSON.stringify(S.res[0])");
 assert.equal(r("unitTrainingUnlock(st,'rorChariot').pre"),'wheel');
 assert.equal(r("train(st,'rorChariot')"),false);assert.equal(r('JSON.stringify(S.res[0])'),r('stock'));
 assert.equal(r("researchCost(tc,'wheel').f"),r("Math.round(TE.wheel.cost.f/2)"));
 assert.equal(r("buildingResearchRate(tc,'wheel')"),2);
 assert.equal(r("research(tc,'wheel')"),true);r("upB(tc,TE.wheel.t/2+1)");
 assert.equal(r("!!S.tech[0].wheel"),true);assert.equal(r("train(st,'rorChariot')"),true);
});
test('Actual production and construction use every Antiquity-specific economy bonus',()=>{
 const r=fixture(69,70);
 r("globalThis.v=addU(0,'vil',20,20);globalThis.arch=addU(0,'rorBow',21,20);globalThis.bar=addB(0,'bar',16,52,true)");
 near(r("gm(v,{k:'f'})"),1.2);near(r("trainRate(bar,'rorClub')"),1.25);
 assert.equal(r("combatArmor(arch,'p')"),2);
 near(r("civilizationTeamBonusFactor(0,'houseBuildRate')"),1.5);
 r("S.civ[0]=72;S.tech[0]={}");near(r("gm(v,{k:'w'})"),1.25);
 assert.equal(r("unitTrainingCost(0,'vil').f"),75);near(r("tradeCargoGoldMultiplier(0)"),1.2);
 near(r("buildingResearchRate(bar,'rorAxeman')"),1.3);
 r("S.civ[0]=71;S.tech[0]={rorCompositeBow:1}");near(r("gm(v,{k:'f',fm:1})"),1.1);near(r('attackRange(arch)'),7.5);
 r("S.civ[0]=77;S.tech[0]={}");assert.equal(r("unitMaxHealth('vil',0)"),40);assert.equal(r('farmCapacity(0,false)'),275);
 assert.equal(r("civilizationBuildingCost('tc',0).w"),206);
 r("S.civ[0]=78;S.tech[0]={};globalThis.fish=addU(0,'fish',20,22)");
 near(r("gm(fish,{k:'f',fi:1})"),1.2);assert.equal(r("unitTrainingCost(0,'rorCavalry').f"),53);
 assert.equal(r("civilizationBuildingCost('stable',0).w"),101);
 assert.equal(r("researchCost({k:'stable',t:0},'rorHeavyCavalry').f"),140);
});
test('Ancient health, attack cadence, armour, sight, and building discounts apply in combat and economy',()=>{
 const r=fixture(62,63);
 r("globalThis.bow=addU(0,'rorBow',20,20);globalThis.ch=addU(1,'rorChariot',24,20);globalThis.st=addB(0,'siege',18,52,true)");
 near(r('attackReload(bow)'),r('U.rorBow.cd/1.33'));near(r("buildingResearchRate(st,'rorCatapult')"),1.2);
 assert.equal(r("researchCost(st,'rorCatapult').w"),110);
 assert.equal(r("combatArmor(ch,'p')"),2);
 r("S.civ[0]=73;globalThis.ship=addU(0,'rorScoutShip',23,20)");near(r("attackReload(ship)"),r("U.rorScoutShip.cd/1.25"));
 assert.equal(r("civilizationBuildingCost('wall',0).s"),4);
 r("S.civ[0]=74;globalThis.dock=addB(0,'dock',24,40,true)");
 assert.equal(r('dock.hp'),750);assert.equal(r('buildingSight(dock)'),12);assert.equal(r('unitSight(bow)'),10);
 r("S.civ[0]=75;globalThis.ballista=addU(0,'rorBallista',22,20);globalThis.sword=addU(0,'rorClub',21,20)");
 assert.equal(r('attackRange(ballista)'),8);near(r('attackReload(sword)'),r('U.rorClub.cd/1.33'));
 assert.equal(r("civilizationBuildingCost('bar',0).w"),128);
 r("S.civ[0]=76;globalThis.cav=addU(0,'rorCavalry',22,20)");near(r('attackReload(cav)'),r('U.rorCavalry.cd/1.1'));assert.equal(r("unitTrainingCost(0,'vil').f"),40);
});
test('Greek Temple and Carthaginian Government Center grant only their once-paid technology equivalents',()=>{
 const r=fixture(64,67);
 r("globalThis.c=addU(0,'rorChariot',20,20);globalThis.old=c.hp;globalThis.gov=addB(0,'rorGovernment',14,49,true)");
 assert.equal(r("S.tech[0].rorNobility"),1);assert.equal(r("c.hp-old"),15);
 assert.equal(r("research(gov,'rorNobility')"),false);
 r("addB(0,'rorGovernment',19,49,true)");assert.equal(r('c.hp-old'),15);
 r("globalThis.temple=addB(1,'monastery',51,19,true);globalThis.priest=addU(1,'mon',50,20)");
 assert.equal(r("S.tech[1].rorAstrology"),1);assert.equal(r("S.tech[1].rorPolytheism"),1);
 near(r('unitSpeed(priest)'),r('baseUnitSpeed(priest)*1.2'));
 assert.equal(r("research(temple,'rorPolytheism')"),false);
});
test('Native Academy, Government and advanced paid rank survive real save reload; foreign ruleset rejected',()=>{
 const r=fixture(70,75);
 r("globalThis.ac=addB(0,'rorAcademy',14,49,true);globalThis.gov=addB(0,'rorGovernment',19,49,true);globalThis.house=addB(0,'house',23,49,true);globalThis.oldCap=capOf(0)");
 assert.equal(r("train(ac,'rorHoplite')"),true);
 r("upB(ac,U.rorHoplite.t+1);globalThis.h=aliveUnits(0,'rorHoplite')[0];h.hp-=5;globalThis.oldHP=h.hp");
 assert.equal(r("research(ac,'rorPhalanx')"),true);r("upB(ac,TE.rorPhalanx.t+1)");
 assert.equal(r('h.hp-oldHP'),20);assert.equal(r("unitName('rorHoplite',0)"),'Phalanx');
 assert.equal(r("research(gov,'rorUrbanization')"),true);r("upB(gov,TE.rorUrbanization.t+1)");
 assert.equal(r('capOf(0)-oldCap'),4);
 assert.equal(r("saveG(false,'rome-save')&&loadG(false,'rome-save')"),true);
 assert.equal(r("S.tech[0].rorPhalanx"),1);assert.equal(r("aliveUnits(0,'rorHoplite')[0].hp"),r('oldHP+20'));
 r("globalThis.bad=JSON.parse(localStorage.getItem('rome-save'));bad.us.find(u=>u.k==='rorHoplite').k='knight';localStorage.setItem('rome-bad',JSON.stringify(bad))");
 assert.equal(r("loadG(false,'rome-bad')"),false);
});
