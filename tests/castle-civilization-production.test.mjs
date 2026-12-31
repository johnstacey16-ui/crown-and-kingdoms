import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(){
 const {source,sandbox,storage}=headlessGame();vm.createContext(sandbox);
 const network=['network-sync','network-commands'].map(k=>readFileSync(new URL('../js/'+k+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInContext(source+'\n'+network+`\nseedOv=123456;msz=0;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();snd=0;S.civ=[0,1];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));S.tech=[{},{}];globalThis.castles=[addB(0,'castle',20,20,true),addB(1,'castle',30,20,true)];globalThis.run=code=>eval(code);`,sandbox);
 return {run:sandbox.run,storage};
}

test('every implemented civilization can train its own castle unit and research its unique technology',()=>{
 const {run}=fixture();
 for(let c=0;c<run('MEDIEVAL_CIV_COUNT');c++){
  run(`S.civ[0]=${c};S.tech[0]={};S.res[0]={f:10000,w:10000,g:10000,s:10000};castles[0].q=[];castles[0].rs=null;S.us=[]`);
  const budget=run('JSON.stringify(S.res[0])');
  assert.equal(run('train(castles[0],CIV[S.civ[0]].uu)'),true,'unit for civilization '+c);
  assert.equal(run('cancelQ(castles[0])'),true);
  assert.equal(run('JSON.stringify(S.res[0])'),budget,'cancellation refunds the correct unit');
  const before=run('JSON.stringify(S.res[0])');
  assert.equal(run('research(castles[0],CIV[S.civ[0]].ut.k)'),true,'technology for civilization '+c);
  assert.notEqual(run('JSON.stringify(S.res[0])'),before);
  run('upB(castles[0],CIV[S.civ[0]].ut.t)');
  assert.equal(run('S.tech[0][CIV[S.civ[0]].ut.k]'),1);
  assert.equal(run('train(castles[0],CIV[S.civ[0]].uu)'),true);
  run('upB(castles[0],U[CIV[S.civ[0]].uu].t)');
  assert.equal(run('S.us.length'),c===47?2:1);assert.equal(run('S.us[0].k'),run('CIV[S.civ[0]].uu'));
 }
});

test('foreign unique units and technologies are rejected without spending; correct queues survive reload',()=>{
 const {run}=fixture();
 const before=run('JSON.stringify(S.res)');
 assert.equal(run("train(castles[0],'lbow')"),false);
 assert.equal(run("research(castles[0],'ut1')"),false);
 assert.equal(run('JSON.stringify(S.res)'),before);
 assert.equal(run("train(castles[0],'axe')"),true);
 assert.equal(run("research(castles[1],'ut1')"),true);
 run('castles[0].q[0].t=0;castles[1].rs.t=0;slot=0');
 assert.equal(run('saveG()'),true);const saved=run('localStorage.getItem(skey(0))');
 run('S.civ=[1,0]'); // Restoration must use the saved kingdoms, not the current game.
 assert.equal(run('loadG()'),true);
 assert.equal(run("S.bs.find(b=>b.t===0).q[0].k"),'axe');
 assert.equal(run("S.bs.find(b=>b.t===1).rs.k"),'ut1');
 run('upB(S.bs.find(b=>b.t===0),1);upB(S.bs.find(b=>b.t===1),1)');
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='axe').length"),1);
 assert.equal(run('S.tech[1].ut1'),1);
 const bad=JSON.parse(saved);bad.bs[0].q[0].k='lbow';run('localStorage.setItem(skey(0),'+JSON.stringify(JSON.stringify(bad))+')');
 const state=run('S');assert.equal(run('loadG()'),false);assert.equal(run('S'),state,'invalid save leaves live world intact');
 const foreignTech=JSON.parse(saved);foreignTech.bs[1].rs.k='ut0';
 run('localStorage.setItem(skey(0),'+JSON.stringify(JSON.stringify(foreignTech))+')');
 assert.equal(run('loadG()'),false);assert.equal(run('S'),state);
 for(const civ of [null,'Franks',[0],[0,'constructor'],[0,-1],[0,999]]){
  const corrupt=JSON.parse(saved);corrupt.civ=civ;
  run('localStorage.setItem(skey(0),'+JSON.stringify(JSON.stringify(corrupt))+')');
  assert.equal(run('loadG()'),false);assert.equal(run('S'),state);
 }
 const legacy=JSON.parse(saved);delete legacy.civ;
 run('localStorage.setItem(skey(0),'+JSON.stringify(JSON.stringify(legacy))+')');
 assert.equal(run('loadG()'),true,'legacy saves retain their default civilisation mapping');
});

test('authenticated castle menus and commands use the owning kingdom catalogue',()=>{
 const {run}=fixture();
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.type==='train'&&o.value==='axe')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.type==='research'&&o.value==='ut1')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.value==='axe'||o.value==='ut0')"),false);
 run(`globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute});globalThis.request=(seq,value)=>({v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq,frame:6+seq*2,order:{type:'train',entities:[castles[1].netId],value}})`);
 assert.equal(run("host.receive(request(1,'lbow'),'guest',2).ok"),true);
 assert.equal(run('host.applyFrame(8)[0].ok'),true);
 const paid=run('JSON.stringify(S.res)');
 assert.equal(run("host.receive(request(2,'axe'),'guest',2).ok"),true);
 assert.equal(run('host.applyFrame(10)[0].ok'),false);
 assert.equal(run('JSON.stringify(S.res)'),paid);
 assert.equal(run("castles[1].q[0].k"),'lbow');
 run(`globalThis.cancelPacket={v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:3,frame:12,order:{type:'cancel',entities:[castles[1].netId]}};globalThis.techPacket={v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:4,frame:14,order:{type:'research',entities:[castles[1].netId],value:'ut1'}}`);
 assert.equal(run("host.receive(cancelPacket,'guest',2).ok"),true);
 assert.equal(run('host.applyFrame(12)[0].ok'),true);
 assert.equal(run("host.receive(techPacket,'guest',2).ok"),true);
 assert.equal(run('host.applyFrame(14)[0].ok'),true);
 assert.equal(run('castles[1].rs.k'),'ut1');
});

test('Goths research Anarchy and Perfusion as distinct Castle technologies with live Barracks effects',()=>{
 const {run}=fixture();
 run("S.civ=[18,1];S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.barracks=[addB(0,'bar',44,20,true),addB(1,'bar',52,20,true)]");
 assert.equal(run("trOf(barracks[0]).includes('huskarl')"),false);
 assert.equal(run("trOf(barracks[1]).includes('huskarl')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.type==='research'&&o.value==='ut18p')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.value==='ut18p')"),false);
 const otherBudget=run('JSON.stringify(S.res[1])');
 assert.equal(run("research(castles[1],'ut18p')"),false);
 assert.equal(run('JSON.stringify(S.res[1])'),otherBudget);
 run("S.age[0]=2");
 assert.equal(run("research(castles[0],'ut18p')"),false,'Perfusion requires Imperial Age');
 run("S.age[0]=3");
 assert.equal(run("research(castles[0],'ut18')"),true);
 run("upB(castles[0],TE.ut18.t)");
 assert.equal(run('S.tech[0].ut18'),1);
 assert.equal(run("trOf(barracks[0]).includes('huskarl')"),true,'Anarchy unlocks Barracks Huskarls');
 assert.equal(run("train(barracks[0],'huskarl')"),true);
 assert.equal(run("train(barracks[1],'huskarl')"),false);
 const before=run("S.us.filter(u=>u.k==='huskarl'&&u.t===0).length");
 run("upB(barracks[0],U.huskarl.t)");
 assert.equal(run("S.us.filter(u=>u.k==='huskarl'&&u.t===0).length"),before+1);
 assert.equal(run("research(castles[0],'ut18p')"),true);
 run("upB(castles[0],TE.ut18p.t)");
 assert.equal(run('S.tech[0].perfusion'),1);
 assert.equal(run("trainRate(barracks[0],'mil')"),2.4,'Perfusion and Goth Barracks team bonus stack');
 assert.equal(run("trainRate(barracks[1],'mil')"),1,'enemy Barracks remain unchanged');
 run("S.tech[0].cons=1");
 assert.ok(Math.abs(run("trainRate(barracks[0],'mil')")-3.2)<1e-9,'Conscription still stacks');
 run("S.tech[0].cons=0;research(barracks[0],'man');research(barracks[1],'man')");
 assert.equal(run("barracks[0].rs.k"),'man');
 assert.equal(run("barracks[1].rs.k"),'man');
 run("upB(barracks[0],10);upB(barracks[1],10)");
 assert.equal(run("barracks[0].rs.t"),run('TE.man.t')-24,'Goth research includes the Barracks team bonus');
 assert.equal(run("barracks[1].rs.t"),run('TE.man.t')-10,'enemy research has normal speed');
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run('S.tech[0].perfusion'),1,'current-build save restores Perfusion');
 assert.equal(run("trOf(S.bs.find(b=>b.k==='bar'&&b.t===0)).includes('huskarl')"),true);
 assert.equal(run("trainRate(S.bs.find(b=>b.k==='bar'&&b.t===0),'mil')"),2.4);
});

test('Elite Huskarl upgrades only Gothic units, armor, counters and current-build saves',()=>{
 const {run}=fixture();
 run("S.civ=[18,1];S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.hero=addU(0,'huskarl',42.5,42.5);globalThis.enemyArcher=addU(1,'arc',46.5,42.5)");
 assert.equal(run("rsOf(castles[0]).includes('eliteHuskarl')"),true);
 assert.equal(run("rsOf(castles[1]).includes('eliteHuskarl')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.value==='eliteHuskarl'&&o.type==='research')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.value==='eliteHuskarl')"),false);
 const enemyBudget=run('JSON.stringify(S.res[1])');
 assert.equal(run("research(castles[1],'eliteHuskarl')"),false,'other civilization cannot buy Gothic Elite');
 assert.equal(run('JSON.stringify(S.res[1])'),enemyBudget);
 assert.equal(run("unitName('huskarl',0)"),'Huskarl');
 const armor=run("combatArmor(hero,'p')");
 const hp=run("hero.hp");
 const originalVsArcher=run("enemyArcher.hp=100;dmgT(hero,enemyArcher);100-enemyArcher.hp");
 const originalVsBuilding=run("castles[1].hp=1400;dmgT(hero,castles[1]);1400-castles[1].hp");
 run("S.age[0]=2");
 assert.equal(run("research(castles[0],'eliteHuskarl')"),false,'Elite upgrade requires Imperial Age');
 run("S.age[0]=3");
 assert.equal(run("research(castles[0],'eliteHuskarl')"),true);
 assert.equal(run("castles[0].rs.k"),'eliteHuskarl');
 assert.equal(run("S.res[0].f"),8800,'research costs 1200 food');
 assert.equal(run("S.res[0].g"),9450,'research costs 550 gold');
 run("upB(castles[0],TE.eliteHuskarl.t)");
 assert.equal(run('S.tech[0].eliteHuskarl'),1);
 assert.equal(run("hero.hp"),hp+10,'existing Huskarl gains Elite hit points');
 assert.equal(run("combatArmor(hero,'p')"),armor+2,'Elite adds two pierce armor');
 assert.equal(run("combatArmor(hero,'m')"),run("combatArmor({k:'huskarl',t:0},'m')"),'Elite keeps melee armor consistent');
 assert.equal(run("unitName('huskarl',0)"),'Elite Huskarl');
 assert.equal(run("unitName('huskarl',1)"),'Huskarl','enemy labels are unaffected');
 assert.equal(run("U.huskarl.hp+(S.tech[0].hpb.huskarl||0)"),70);
 assert.equal(run("S.tech[0].atkb.huskarl"),2,'Elite attack bonus persists in tech ledger');
 const eliteVsArcher=run("enemyArcher.hp=100;dmgT(hero,enemyArcher);100-enemyArcher.hp");
 const eliteVsBuilding=run("castles[1].hp=1400;dmgT(hero,castles[1]);1400-castles[1].hp");
 assert.equal(eliteVsArcher-originalVsArcher,6,'Elite adds +2 attack and +4 against archers');
 assert.equal(eliteVsBuilding-originalVsBuilding,4,'Elite adds +2 attack and +2 vs buildings');
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run("unitName('huskarl',0)"),'Elite Huskarl');
 assert.equal(run("combatArmor(S.us.find(u=>u.t===0&&u.k==='huskarl'),'p')"),armor+2);
 assert.equal(run('S.tech[0].atkb.huskarl'),2);
});

test('Elite Longbowman uses shared Imperial upgrade effects, tech tree and current-build saves',()=>{
 const {run}=fixture();
 run("S.civ=[1,0];S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.longbow=addU(0,'lbow',42.5,42.5)");
 assert.equal(run("rsOf(castles[0]).includes('eliteLongbowman')"),true);
 assert.equal(run("rsOf(castles[1]).includes('eliteLongbowman')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.value==='eliteLongbowman'&&o.type==='research')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.value==='eliteLongbowman')"),false);
 const budget=run('JSON.stringify(S.res[1])');
 assert.equal(run("research(castles[1],'eliteLongbowman')"),false);
 assert.equal(run('JSON.stringify(S.res[1])'),budget);
 const range=run('attackRange(longbow)'),armor=run("combatArmor(longbow,'p')"),hp=run('longbow.hp');
 run('S.age[0]=2');
 assert.equal(run("research(castles[0],'eliteLongbowman')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(castles[0],'eliteLongbowman')"),true);
 assert.equal(run('S.res[0].f'),9150);
 assert.equal(run('S.res[0].g'),9150);
 run('upB(castles[0],TE.eliteLongbowman.t)');
 assert.equal(run('S.tech[0].eliteLongbowman'),1);
 assert.equal(run('longbow.hp'),hp+5);
 assert.equal(run("combatArmor(longbow,'p')"),armor+1);
 assert.equal(run('attackRange(longbow)'),range+1);
 assert.equal(run("unitName('lbow',0)"),'Elite Longbowman');
 assert.equal(run("unitName('lbow',1)"),'Longbowman');
 assert.equal(run("S.tech[0].hpb.lbow"),5);
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run("unitName('lbow',0)"),'Elite Longbowman');
 assert.equal(run("attackRange(S.us.find(u=>u.t===0&&u.k==='lbow'))"),range+1);
 assert.equal(run("combatArmor(S.us.find(u=>u.t===0&&u.k==='lbow'),'p')"),armor+1);
});

test('Elite Mangudai has real anti-siege damage, extra attack, armor and faction-only effects',()=>{
 const {run}=fixture();
 run("S.civ=[2,1];S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.mangudai=addU(0,'mgd',42.5,42.5);globalThis.scorpion=addU(1,'scor',46.5,42.5);globalThis.enemyMongol=addU(1,'mgd',48.5,42.5)");
 assert.equal(run("rsOf(castles[0]).includes('eliteMangudai')"),true);
 assert.equal(run("rsOf(castles[1]).includes('eliteMangudai')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.value==='eliteMangudai'&&o.type==='research')"),true);
 const before=run("scorpion.hp=100;dmgT(mangudai,scorpion);100-scorpion.hp");
 assert.equal(run("civilizationUniqueUnitTargetBonus(mangudai,scorpion)"),3,'Castle Mangudai have +3 against siege');
 const armor=run("combatArmor(mangudai,'m')");
 const enemyArmor=run("combatArmor(enemyMongol,'m')");
 const enemyBudget=run('JSON.stringify(S.res[1])');
 assert.equal(run("research(castles[1],'eliteMangudai')"),false);
 assert.equal(run('JSON.stringify(S.res[1])'),enemyBudget);
 run('S.age[0]=2');
 assert.equal(run("research(castles[0],'eliteMangudai')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(castles[0],'eliteMangudai')"),true);
 assert.equal(run('S.res[0].f'),8900);
 assert.equal(run('S.res[0].g'),9325);
 run('upB(castles[0],TE.eliteMangudai.t)');
 assert.equal(run('S.tech[0].eliteMangudai'),1);
 assert.equal(run("S.tech[0].atkb.mgd"),2);
 assert.equal(run("unitName('mgd',0)"),'Elite Mangudai');
 assert.equal(run("unitName('mgd',1)"),'Mangudai');
 assert.equal(run("combatArmor(mangudai,'m')"),armor+1);
 assert.equal(run("combatArmor(enemyMongol,'m')"),enemyArmor);
 assert.equal(run("civilizationUniqueUnitTargetBonus(mangudai,scorpion)"),5);
 const after=run("scorpion.hp=100;dmgT(mangudai,scorpion);100-scorpion.hp");
 assert.equal(after-before,4,'Elite adds +2 direct attack and +2 against siege');
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run("unitName('mgd',0)"),'Elite Mangudai');
 assert.equal(run("S.tech[0].atkb.mgd"),2);
 assert.equal(run("combatArmor(S.us.find(u=>u.t===0&&u.k==='mgd'),'m')"),armor+1);
});

test('AI ranks its own researched unique-unit Elite upgrade without hardcoded civ IDs',()=>{
 const {run}=fixture();
 run("S.civ=[1,0];S.age=[3,3];S.tech=[{},{}];globalThis.aiUnits=[{k:'lbow',t:0,hp:35},{k:'lbow',t:0,hp:35},{k:'lbow',t:0,hp:35}]");
 const context="({arm:aiUnits,vil:[],bl:[],my:aiUnits,humanCav:0,humanRanged:0,humanSiege:0,humanInf:0,humanShips:[]})";
 assert.ok(run("aiTechnologyPriority('eliteLongbowman',"+context+")")>run("aiTechnologyPriority('eliteLongbowman', {..."+context.slice(1,-1)+",my:[]})"));
});

test('Frankish Castle and Imperial upgrades increase axe reach, health, armour and anti-infantry damage',()=>{
 const {run}=fixture();
 run("S.civ=[0,1];S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.frank=addU(0,'axe',42.5,42.5);globalThis.foeInf=addU(1,'mil',46.5,42.5);globalThis.foeCav=addU(1,'knight',49.5,42.5)");
 assert.equal(run("rsOf(castles[0]).includes('ordonnanceCompanies')"),true);
 assert.equal(run("rsOf(castles[0]).includes('eliteAxeman')"),true);
 assert.equal(run("rsOf(castles[1]).includes('ordonnanceCompanies')"),false);
 assert.equal(run("rsOf(castles[1]).includes('eliteAxeman')"),false);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.type==='research'&&o.value==='ordonnanceCompanies')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).some(o=>o.type==='research'&&o.value==='eliteAxeman')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,castles[1]).some(o=>o.value==='ordonnanceCompanies'||o.value==='eliteAxeman')"),false);
 const enemyRes=run('JSON.stringify(S.res[1])');
 assert.equal(run("research(castles[1],'ordonnanceCompanies')"),false);
 assert.equal(run("research(castles[1],'eliteAxeman')"),false);
 assert.equal(run('JSON.stringify(S.res[1])'),enemyRes);
 const range=run('attackRange(frank)'),hp=run('frank.hp'),armor=run("combatArmor(frank,'p')");
 const baseInf=run("foeInf.hp=100;dmgT(frank,foeInf);100-foeInf.hp");
 const baseCav=run("foeCav.hp=100;dmgT(frank,foeCav);100-foeCav.hp");
 assert.equal(run("unitName('axe',0)"),'Throwing Axeman');
 run('S.age[0]=1');
 assert.equal(run("research(castles[0],'ordonnanceCompanies')"),false);
 assert.equal(run("research(castles[0],'eliteAxeman')"),false);
 run('S.age[0]=2');
 assert.equal(run("research(castles[0],'ordonnanceCompanies')"),true);
 assert.equal(run('S.res[0].f'),9600);
 assert.equal(run('S.res[0].g'),9750);
 run('upB(castles[0],TE.ordonnanceCompanies.t)');
 assert.equal(run('S.tech[0].ordonnanceCompanies'),1);
 assert.equal(range,5);
 assert.equal(run('attackRange(frank)'),range);
 assert.equal(run("attackRange({k:'axe',t:1})"),range);
 assert.equal(run("research(castles[0],'eliteAxeman')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(castles[0],'eliteAxeman')"),true);
 assert.equal(run('S.res[0].f'),8650);
 assert.equal(run('S.res[0].g'),9000);
 run('upB(castles[0],TE.eliteAxeman.t)');
 assert.equal(run('attackRange(frank)'),range+1);
 assert.equal(run('S.tech[0].eliteAxeman'),1);
 assert.equal(run('S.tech[0].atkb.axe'),1);
 assert.equal(run('S.tech[0].hpb.axe'),10);
 assert.equal(run('frank.hp'),hp+10);
 assert.equal(run("combatArmor(frank,'p')"),armor+1);
 assert.equal(run("unitName('axe',0)"),'Elite Throwing Axeman');
 assert.equal(run("unitName('axe',1)"),'Throwing Axeman');
 assert.equal(run("civilizationUniqueUnitTargetBonus(frank,foeInf)"),2);
 assert.equal(run("civilizationUniqueUnitTargetBonus(frank,foeCav)"),0);
 assert.equal(run("foeInf.hp=100;dmgT(frank,foeInf);100-foeInf.hp")-baseInf,3);
 assert.equal(run("foeCav.hp=100;dmgT(frank,foeCav);100-foeCav.hp")-baseCav,1);
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run("unitName('axe',0)"),'Elite Throwing Axeman');
 assert.equal(run("S.tech[0].ordonnanceCompanies"),1);
 assert.equal(run("attackRange(S.us.find(u=>u.t===0&&u.k==='axe'))"),range+1);
 assert.equal(run("combatArmor(S.us.find(u=>u.t===0&&u.k==='axe'),'p')"),armor+1);
});
test('AI prioritizes Frankish Elite Axeman after training Throwing Axemen',()=>{
 const {run}=fixture();
 run("S.civ=[0,1];S.age=[3,3];S.tech=[{},{}];globalThis.frankArmy=[{k:'axe',t:0,hp:50},{k:'axe',t:0,hp:50},{k:'axe',t:0,hp:50}]");
 for(const key of ['eliteAxeman']){
  const ctx="({arm:frankArmy,vil:[],bl:[],my:frankArmy,humanCav:0,humanRanged:0,humanSiege:0,humanInf:0,humanShips:[]})";
  const withArmy=run("aiTechnologyPriority('"+key+"',"+ctx+")");
  const noArmy=run("aiTechnologyPriority('"+key+"',{..."+ctx.slice(1,-1)+",my:[],arm:[]})");
  assert.ok(withArmy>noArmy,'AI prefers '+key+' with a real Throwing Axeman army');
 }
});

test('Frankish AI demands Ordonnance Companies with a completed range',()=>{
 const {run}=fixture();
 run("S.civ=[0,1];S.age=[2,2];S.tech=[{},{}]");
 for(const done of [false,true]){
  assert.equal(run("aiResearchHasDemand(0,'ordonnanceCompanies',{my:[],arm:[],vil:[],bl:[{k:'rng',done:"+done+",hp:100}],humanShips:[]},S.res[0])"),done);
 }
});

test('Marauders unlocks Hunnic Stable Tarkans only after completed research',()=>{
 const {run}=fixture();
 run("S.civ=[17,1];S.age=[2,2];globalThis.stables=[addB(0,'stable',44,20,true),addB(1,'stable',52,20,true)]");
 const budget=run('JSON.stringify(S.res)');
 assert.equal(run("train(stables[0],'tarkan')"),false);
 assert.equal(run('JSON.stringify(S.res)'),budget);
 run('S.age[0]=1');
 assert.equal(run("research(castles[0],'ut17')"),false);
 run('S.age[0]=2');
 assert.equal(run("research(castles[0],'ut17')"),true);
 assert.equal(run('S.res[0].w'),9700);
 assert.equal(run('S.res[0].g'),9800);
 assert.equal(run("train(stables[0],'tarkan')"),false,'queued research does not unlock production');
 run('upB(castles[0],TE.ut17.t)');
 assert.equal(run("trOf(stables[0]).includes('tarkan')"),true);
 assert.equal(run("trOf(stables[0],S.civ,[{},{}],S.age).includes('tarkan')"),false,'preview does not inherit live research');
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,stables[0]).some(o=>o.type==='train'&&o.value==='tarkan')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,1,stables[1]).some(o=>o.value==='tarkan')"),false);
 assert.equal(run("train(stables[1],'tarkan')"),false);
 assert.equal(run("train(stables[0],'tarkan')"),true);
 assert.equal(run("trainRate(stables[0],'tarkan')"),1.2,'Hunnic team Stable bonus applies');
 assert.equal(run("technologyTreeModel(0).buildings.find(b=>b.id==='stable').units.some(u=>u.id==='tarkan'&&u.state==='available')"),true);
 assert.equal(run("technologyTreeModel(0,{...S,tech:[{},{}]}).buildings.find(b=>b.id==='stable').units.some(u=>u.id==='tarkan')"),false);
 run("globalThis.hunHost=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})");
 assert.equal(run("hunHost.receive({v:CK_SIM_SYNC.VERSION,sid:'host',team:0,seq:1,frame:8,order:{type:'train',entities:[stables[0].netId],value:'tarkan'}},'host',2).ok"),true);
 assert.equal(run('hunHost.applyFrame(8)[0].ok'),true,'authenticated host trains the unlocked unit');
 assert.equal(run('stables[0].q.length'),2);
 assert.equal(run('cancelQ(stables[0])'),true);

 run("upB(stables[0],U.tarkan.t)");
 assert.equal(run("S.us.filter(u=>u.k==='tarkan'&&u.t===0).length"),1);
 assert.equal(run("S.tech[0].hpb?.tarkan||0"),0,'Marauders no longer grants placeholder HP');
 assert.equal(run("S.tech[0].atkb?.tarkan||0"),0,'Marauders no longer grants placeholder attack');
 assert.equal(run("train(stables[0],'tarkan')"),true);
 assert.equal(run('saveG()'),true);
 const saved=run('localStorage.getItem(skey(0))');
 run('S.tech=[{},{}];S.civ=[0,1]');
 assert.equal(run('loadG()'),true,'saved research controls validation independently of live world');
 assert.equal(run("S.bs.find(b=>b.k==='stable'&&b.t===0).q[0].k"),'tarkan');
 run("upB(S.bs.find(b=>b.k==='stable'&&b.t===0),U.tarkan.t)");
 assert.equal(run("S.us.filter(u=>u.k==='tarkan'&&u.t===0).length"),2);
 const bad=JSON.parse(saved);delete bad.tech[0].ut17;
 run('localStorage.setItem(skey(0),'+JSON.stringify(JSON.stringify(bad))+')');
 const state=run('S');
 assert.equal(run('loadG()'),false,'live Marauders cannot authorize an unresearched saved queue');
 assert.equal(run('S'),state);
});

test('Corvinian Army converts Magyar Huszar costs and preserves paid queues, refunds and previews',()=>{
 const {run}=fixture();
 const copy=expr=>JSON.parse(run('JSON.stringify('+expr+')'));
 run("S.civ=[25,1];S.age=[2,2];globalThis.secondCastle=addB(0,'castle',44,20,true)");
 assert.deepEqual(copy("unitTrainingCost(0,'huszar')"),{f:35,g:45});
 assert.equal(run("train(secondCastle,'huszar')"),true);
 const paid=copy('secondCastle.q[0].paidCost');
 run('S.age[0]=1');
 assert.equal(run("research(castles[0],'ut25')"),false);
 run('S.age[0]=2');
 assert.equal(run("research(castles[0],'ut25')"),true);
 assert.deepEqual(copy("unitTrainingCost(0,'huszar')"),paid,'in-progress tech changes no price');
 run('upB(castles[0],TE.ut25.t)');
 assert.deepEqual(copy("unitTrainingCost(0,'huszar')"),{f:80});
 assert.deepEqual(copy("unitTrainingCost(1,'huszar')"),paid);
 assert.deepEqual(copy("unitTrainingCost(0,'huszar',S.civ,[{},{}])"),paid);
 assert.deepEqual(copy('U.huszar.cost'),paid,'base definitions stay immutable');
 const before=copy('S.res[0]');
 assert.equal(run('cancelQ(secondCastle)'),true);
 assert.equal(run('S.res[0].f'),before.f+35);
 assert.equal(run('S.res[0].g'),before.g+45,'pre-research queue refunds original gold');
 assert.deepEqual(copy("technologyTreeModel(0).buildings.find(b=>b.id==='castle').units.find(u=>u.id==='huszar').cost"),{f:80});
 assert.deepEqual(copy("CK_GAME_COMMANDS.buildingOptions(S,0,castles[0]).find(o=>o.type==='train'&&o.value==='huszar').cost"),{f:80});
 run('S.res[0]={f:79,w:0,g:0,s:0}');
 assert.equal(run("train(castles[0],'huszar')"),false);
 run('S.res[0].f=80');
 assert.equal(run("train(castles[0],'huszar')"),true);
 assert.equal(run('S.res[0].f'),0);
 assert.equal(run('saveG()'),true);
 run('S.tech=[{},{}]');
 assert.equal(run('loadG()'),true);
 assert.equal(run("cancelQ(S.bs.find(b=>b.k==='castle'&&b.t===0))"),true);
 assert.deepEqual(copy('S.res[0]'),{f:80,w:0,g:0,s:0},'converted cost refunds after reload');
 assert.equal(run('S.tech[0].hpb?.huszar||0'),0);
 assert.equal(run('S.tech[0].atkb?.huszar||0'),0,'placeholder combat bonuses removed');
});

test('Sipahi adds health to existing and future mounted archers without buffing gunpowder',()=>{
 const {run}=fixture();
 run("S.civ=[9,1];S.age=[2,2];globalThis.ranges=[addB(0,'rng',44,20,true),addB(1,'rng',52,20,true)];globalThis.rider=addU(0,'cavarch',22,35);rider.hp-=10;globalThis.foreignRider=addU(1,'cavarch',28,35);globalThis.gunner=addU(0,'jan',24,35)");
 run(`globalThis.mounted=['mgd','wagon','eled','kipchak','ratha','rathaM'].map((kind,i)=>addU(0,kind,20+i,50));
  globalThis.baseHealth=mounted.map(u=>u.hp);mounted.forEach(u=>u.hp-=5);`);
 const hp=run('rider.hp'),foreign=run('foreignRider.hp'),gunner=run('gunner.hp');
 run('S.age[0]=1');assert.equal(run("research(castles[0],'ut9')"),false);
 run('S.age[0]=2');
 assert.equal(run("research(castles[1],'ut9')"),false);
 assert.equal(run("research(castles[0],'ut9')"),true);
 assert.equal(run('S.res[0].f'),9650);assert.equal(run('S.res[0].g'),9850);
 assert.equal(run('rider.hp'),hp,'queued research has no effect');
 run('upB(castles[0],TE.ut9.t)');
 assert.equal(run('rider.hp'),hp+20);
 assert.equal(run('mounted.every((u,i)=>u.hp===baseHealth[i]+15&&mhp(u)===baseHealth[i]+20)'),true);
 assert.equal(run('foreignRider.hp'),foreign);assert.equal(run('gunner.hp'),gunner);
 assert.equal(run('S.tech[0].atkb?.jan||0'),0);
 assert.equal(run('S.tech[0].atkb?.hcan||0'),0);
 assert.equal(run('S.tech[0].atkb?.bomb||0'),0);
 assert.equal(run("research(castles[0],'ut9')"),false,'no duplicate HP grant');
 assert.equal(run("train(ranges[0],'cavarch')"),true);
 run('upB(ranges[0],U.cavarch.t)');
 assert.equal(run("S.us.filter(u=>u.k==='cavarch'&&u.t===0).at(-1).hp"),run('U.cavarch.hp')+20);
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run('S.tech[0].hpb.cavarch'),20);
 assert.equal(run("S.us.find(u=>u.k==='cavarch'&&u.t===0).hp"),hp+20,'reload does not apply HP twice');
});

test('Detinets changes actual Slavic construction and repair prices with isolated preview ledgers',()=>{
 const {run}=fixture();const copy=expr=>JSON.parse(run('JSON.stringify('+expr+')'));
 run("S.civ=[16,1];S.age=[2,2];globalThis.worker=addU(0,'vil',45,38);addB(0,'outpost',40,35,true)");
 const base=copy('B.castle.cost'),tower=copy('B.tower.cost');
 assert.deepEqual(copy("civilizationBuildingCost('castle',0)"),base);
 assert.equal(run("research(castles[0],'ut16')"),true);
 assert.deepEqual(copy("civilizationBuildingCost('castle',0)"),base);
 run('upB(castles[0],TE.ut16.t)');
 const cost={w:base.w+base.s*.4,s:base.s*.6};
 assert.deepEqual(copy("civilizationBuildingCost('castle',0)"),cost);
 assert.deepEqual(copy("civilizationBuildingCost('tower',0)"),{w:tower.w+tower.s*.4,s:tower.s*.6});
 assert.deepEqual(copy("civilizationBuildingCost('castle',1)"),base);
 assert.deepEqual(copy("civilizationBuildingCost('wall',0)"),copy('B.wall.cost'));
 assert.deepEqual(copy("civilizationBuildingCost('castle',0,S.civ,[{},{}])"),base);
 assert.deepEqual(copy("technologyTreeModel(0).buildings.find(b=>b.id==='castle').cost"),cost);
 assert.deepEqual(copy("technologyTreeModel(0,{...S,tech:[{},{}]}).buildings.find(b=>b.id==='castle').cost"),base);
 assert.deepEqual(copy("CK_GAME_COMMANDS.buildOptions(S,0).flat().find(o=>o.value==='castle').cost"),cost);
 assert.deepEqual(copy("CK_GAME_COMMANDS.buildOptions({...S,tech:[{},{}]},0).flat().find(o=>o.value==='castle').cost"),base);
 run('S.res[0]={f:0,w:'+cost.w+',g:0,s:'+cost.s+'};mode="play"');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'build',entities:[worker.netId],value:'castle',point:{x:44,y:40}},0,2)"),true);
 assert.deepEqual(copy('S.res[0]'),{f:0,w:0,g:0,s:0});
 run('S.res[0]={f:10000,w:10000,g:10000,s:10000};castles[0].hp=castles[0].mh/2;globalThis.gain=repairBuildingWithResources(worker,castles[0],1)');
 const ratio=run('gain/castles[0].mh*.5');
 assert.ok(Math.abs(run('10000-S.res[0].w')-ratio*cost.w)<1e-8);
 assert.ok(Math.abs(run('10000-S.res[0].s')-ratio*cost.s)<1e-8);
 assert.equal(run('S.tech[0].hpb?.boyar||0'),0,'placeholder cavalry HP removed');
 assert.equal(run('saveG()'),true);run('S.tech=[{},{}]');
 assert.equal(run('loadG()'),true);
 assert.deepEqual(copy("civilizationBuildingCost('castle',0)"),cost);
});

test('Chivalry speeds Frankish Stable training and research, stacking team work without gifting allies',()=>{
 const {run}=fixture();
 run("S.civ=[0,17];S.age=[2,2];globalThis.stables=[addB(0,'stable',44,20,true),addB(1,'stable',52,20,true)]");
 assert.equal(run("research(castles[0],'ut0')"),false,'requires Imperial Age');
 run('S.age=[3,3]');
 assert.equal(run("research(castles[0],'ut0')"),true);
 assert.equal(run("trainRate(stables[0],'knight')"),1);
 run('upB(castles[0],TE.ut0.t)');
 assert.equal(run("trainRate(stables[0],'knight')"),1.4);
 assert.equal(run("trainRate(castles[0],'knight')"),1,'Castle unaffected');
 assert.equal(run("S.tech[0].atkb?.knight||0"),0,'no placeholder attack grant');
 run("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.ok(Math.abs(run("trainRate(stables[0],'knight')")-1.68)<1e-9);
 assert.equal(run("trainRate(stables[1],'knight')"),1.2,'ally receives no Chivalry');
 assert.equal(run("research(stables[0],'husb')"),true);
 const remaining=run('stables[0].rs.t');
 run('upB(stables[0],10)');
 assert.ok(Math.abs(run('stables[0].rs.t')-(remaining-16.8))<1e-9);
 run('upB(stables[0],100)');
 assert.equal(run("train(stables[0],'knight')"),true);
 run('upB(stables[0],U.knight.t/1.68+.01)');
 assert.equal(run("S.us.filter(u=>u.k==='knight'&&u.t===0).length"),1);
 assert.equal(run('saveG()'),true);run('S.tech=[{},{}]');
 assert.equal(run('loadG()'),true);
 assert.ok(Math.abs(run("trainRate(S.bs.find(b=>b.t===0&&b.k==='stable'),'knight')")-1.68)<1e-9);
});

test('Yeomen adds range without archer damage, and adds real Tower damage without buffing Castles',()=>{
 const {run}=fixture();
 run("S.civ=[1,0];S.age=[2,2];globalThis.target=addU(1,'mil',40,40);target.hp=1000");
 const beforeRange=run("attackRange({k:'lbow',t:0})");
 const damage=k=>run("(()=>{target.hp=1000;dmgT({k:'"+k+"',t:0,x:39,y:40},target);return 1000-target.hp})()");
 const archerDamage=damage('lbow'),towerDamage=damage('tw'),castleDamage=damage('cs');
 assert.equal(run("research(castles[0],'ut1')"),true);
 assert.equal(run("attackRange({k:'lbow',t:0})"),beforeRange);
 run('upB(castles[0],TE.ut1.t)');
 for(const kind of ['arc','xbow','lbow','skirm'])
  assert.equal(run("attackRange({k:'"+kind+"',t:0})"),run('U.'+kind+'.rng')+(kind==='skirm'?1:2),kind);
 for(const kind of ['cavarch','hcan','jan','gal','tw','cs','tca'])
  assert.equal(run("attackRange({k:'"+kind+"',t:0})"),kind==='gal'?5:run('U.'+kind+'.rng'),kind+' excluded');
 assert.equal(run("attackRange({k:'lbow',t:1})"),beforeRange-1);
 assert.equal(damage('lbow'),archerDamage);
 assert.equal(damage('tw'),towerDamage+2);
 assert.equal(damage('cs'),castleDamage);
 assert.equal(run('saveG()'),true);run('S.tech=[{},{}]');
 assert.equal(run('loadG()'),true);
 assert.equal(run("attackRange({k:'lbow',t:0})"),beforeRange+1);
});


test('Persian starting resources, building health and work rates are faction scoped',()=>{
 const {run}=fixture();
 run("S.civ=[4,1];S.age=[0,0];S.res[0]={f:200,w:200,g:0,s:0};CIV[4].fx(0)");
 assert.equal(run('S.res[0].f'),250);
 assert.equal(run('S.res[0].w'),250);
 run("globalThis.persianTC=addB(0,'tc',44,20,true);globalThis.enemyTC=addB(1,'tc',54,20,true);globalThis.persianDock=addB(0,'dock',44,32,false);globalThis.enemyDock=addB(1,'dock',54,32,true)");
 assert.equal(run('persianTC.hp'),run('B.tc.hp')*2);
 assert.equal(run('persianTC.mh'),run('B.tc.hp')*2);
 assert.equal(run('enemyTC.mh'),run('B.tc.hp'));
 assert.equal(run('persianDock.mh'),run('B.dock.hp')*2);
 assert.equal(run('persianDock.hp'),1);
 assert.equal(run('enemyDock.mh'),run('B.dock.hp'));
 assert.equal(run('castles[0].mh'),run('B.castle.hp'));
 for(const [age,rate] of [1.05,1.10,1.15,1.20].entries()){
  run('S.age[0]='+age);
  assert.equal(run("trainRate(persianTC,'vil')"),rate);
  assert.equal(run("trainRate(persianDock,'fish')"),rate);
  assert.equal(run("trainRate(enemyTC,'vil')"),1);
  assert.equal(run("civilizationOwnWorkRate(castles[0])"),1);
 }
 run("S.res[0]={f:10000,w:10000,g:10000,s:10000};train(persianTC,'vil')");
 assert.equal(run('persianTC.q.length'),1);
 run('upB(persianTC,U.vil.t/1.2+.01)');
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').length"),1);
});


test('Kamandaran changes only Persian Archer-line costs after completed research',()=>{
 const {run}=fixture();
 const cost=expr=>JSON.parse(run('JSON.stringify('+expr+')'));
 run("S.civ=[4,1];S.age=[2,2];globalThis.range=addB(0,'rng',44,20,true)");
 const base=cost("unitTrainingCost(0,'arc')");
 const crossbow=cost("unitTrainingCost(0,'xbow')");
 const skirm=cost("unitTrainingCost(0,'skirm')");
 assert.equal(run("research(castles[0],'ut4')"),true);
 assert.deepEqual(cost("unitTrainingCost(0,'arc')"),base);
 run("upB(castles[0],TE.ut4.t)");
 assert.deepEqual(cost("unitTrainingCost(0,'arc')"),{w:50});
 assert.deepEqual(cost("unitTrainingCost(0,'xbow')"),{w:50});
 assert.deepEqual(cost("unitTrainingCost(1,'arc')"),base);
 assert.deepEqual(cost("unitTrainingCost(0,'skirm')"),skirm);
 assert.deepEqual(cost("unitTrainingCost(0,'xbow',S.civ,[{},{}])"),crossbow);
 assert.equal(run("S.tech[0].hpb?.ele||0"),0);
 run("S.age[0]=1;S.res[0]={f:0,w:50,g:0,s:0}");
 assert.equal(run("train(range,'arc')"),true);
 assert.equal(run("S.res[0].w"),0);
 assert.equal(run("cancelQ(range)"),true);
 assert.equal(run("S.res[0].w"),50);
 assert.equal(run("S.res[0].g"),0);
});


test('Persian War Elephant trample hits nearby enemies once and excludes friendly units',()=>{
 const {run}=fixture();
 run("S.civ=[4,1];S.dip=createDiplomacy(2);globalThis.ele=addU(0,'ele',39,40);globalThis.primary=addU(1,'mil',40,40);globalThis.near=addU(1,'mil',40.3,40);globalThis.far=addU(1,'mil',40.8,40);globalThis.friend=addU(0,'mil',40,40.3);for(const u of [primary,near,far,friend])u.hp=1000");
 const expected=run("Math.max(1,U.ele.dmg*.5-combatArmor(near,'m'))");
 run('dmgT(ele,primary)');
 assert.equal(run('1000-near.hp'),expected);
 assert.equal(run('far.hp'),1000);
 assert.equal(run('friend.hp'),1000);
 assert.ok(run('primary.hp')<1000);
 run('near.hp=1000;primary.hp=1000;S.civ[0]=0;dmgT(ele,primary)');
 assert.equal(run('near.hp'),1000,'foreign elephant does not gain Persian splash');
});
test('Citadels reduces modeled anti-building bonus damage but not normal attack',()=>{
 const {run}=fixture();
 run("S.civ=[4,1];S.dip=createDiplomacy(2);globalThis.target=castles[0]");
 const hit=kind=>run("(()=>{target.hp=10000;dmgT({k:"+JSON.stringify(kind)+",t:1,x:19,y:20},target);return 10000-target.hp})()");
 const normal=hit('mil'), siege=hit('ram');
 run('S.tech[0].ut4p=1');
 assert.equal(hit('mil'),normal);
 assert.ok(hit('ram')<siege);
 assert.ok(hit('ram')>0);
});


test('Teutonic age-dependent melee armour and farm discount are scoped to their civilization',()=>{
 const {run}=fixture();
 run("S.civ=[5,1];S.tech=[{},{}];globalThis.infantry=addU(0,'mil',40,40);globalThis.cavalry=addU(0,'knight',41,40);globalThis.archer=addU(0,'arc',42,40)");
 const kinds=['infantry','cavalry','archer'];
 run('S.age=[0,0]');
 const base=kinds.map(k=>[run("combatArmor("+k+",'m')"),run("combatArmor("+k+",'p')")]);
 for(let age=0;age<4;age++){
  run('S.age[0]='+age);
  for(let i=0;i<kinds.length;i++){
   assert.equal(run("combatArmor("+kinds[i]+",'m')"),base[i][0]+(i<2?Math.max(0,age-1):0));
   assert.equal(run("combatArmor("+kinds[i]+",'p')"),base[i][1]);
  }
 }
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run('S.tech[0].armI||0'),0);
 assert.equal(run("civilizationBuildingCost('farm',0).w"),Math.round(run('B.farm.cost.w')*.6));
 assert.equal(run("civilizationBuildingCost('farm',1).w"),run('B.farm.cost.w'));
 assert.equal(run("civilizationBuildingCost('house',0).w"),run('B.house.cost.w'));
 run('S.tech[0].armI=1');
 assert.equal(run("combatArmor(infantry,'m')"),base[0][0]+3);
 assert.equal(run("combatArmor(infantry,'p')"),base[0][1]+1);
});


test('Teutonic defensive bonuses apply to the owner and conversion resistance follows alliances',()=>{
 const {run}=fixture();
 run("S.civ=[5,1];S.dip=createDiplomacy(2);S.age=[1,1];S.tech=[{},{}]");
 const copy=expr=>JSON.parse(run('JSON.stringify('+expr+')'));
 const ordinary=copy("conversionWindow({k:'mil',t:1})");
 assert.deepEqual(copy("conversionWindow({k:'mil',t:0})"),{min:ordinary.min+3,max:ordinary.max+1});
 run("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.deepEqual(copy("conversionWindow({k:'mil',t:1})"),{min:ordinary.min+3,max:ordinary.max+1});
 run("S.dip[0][1]=S.dip[1][0]='neutral'");
 assert.deepEqual(copy("conversionWindow({k:'mil',t:1})"),ordinary);
 for(const kind of ['tc','tower','castle']){
  const extra=kind==='tc'?10:kind==='tower'?5:0;
  assert.equal(run("civilizationGarrisonCapacity({k:'"+kind+"',t:0})"),run("GAR['"+kind+"']")+extra);
  assert.equal(run("civilizationGarrisonCapacity({k:'"+kind+"',t:1})"),run("GAR['"+kind+"']"));
 }
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run('S.tech[0].murderHoles||0'),0);
 assert.equal(run('S.tech[0].herbalMedicine||0'),0);
 run("globalThis.tc=addB(0,'tc',44,20,true);tc.rs={k:'age',t:1};upB(tc,2)");
 assert.equal(run('S.age[0]'),2);
 assert.equal(run('S.tech[0].murderHoles'),1);
 assert.equal(run('S.tech[0].herbalMedicine'),1);
 assert.equal(run('S.tech[1].murderHoles||0'),0);
 run('S.tech[0]={};S.age[0]=3;grantCivilizationAgeResearch(0)');
 assert.equal(run('S.tech[0].murderHoles'),1);
 assert.equal(run('S.tech[0].herbalMedicine'),1);
});


test('Teutonic Knight base and elite melee armour stack with age and blacksmith upgrades',()=>{
 const {run}=fixture();
 run("S.civ=[5,1];S.age=[2,2];S.tech=[{},{}];globalThis.tk=addU(0,'tk',40,40)");
 assert.equal(run('mhp(tk)'),90);
 assert.equal(run("combatArmor(tk,'m')"),8);
 assert.equal(run("combatArmor(tk,'p')"),2);
 run('S.age[0]=3;S.tech[0].eliteTeutonicKnight=1');
 assert.equal(run("combatArmor(tk,'m')"),10);
 assert.equal(run("combatArmor(tk,'p')"),2);
 run('S.tech[0].armI=1');
 assert.equal(run("combatArmor(tk,'m')"),11);
 assert.equal(run("combatArmor(tk,'p')"),3);
});

test('the Hindustanis Castle trains Ghulams and applies paid Elite research to current and future units',()=>{
 const {run}=fixture();
 run("S.civ=[13,0];S.age[0]=1");
 assert.equal(run("train(castles[0],'ghulam')"),false);
 run('S.age[0]=2');
 const home=run('castles[0].netId'),foreign=run('castles[1].netId');
 const execute=(type,id,value,team)=>run("CK_GAME_COMMANDS.execute("+JSON.stringify({type,entities:[id],value})+","+team+",1)");
 assert.equal(execute('train',foreign,'ghulam',1),false);
 assert.equal(execute('train',home,'ghulam',0),true);
 run('cancelQ(castles[0]);S.sel=[castles[0]]');
 assert.equal(run("trainSelection(castles[0],'ghulam')"),1,'solo selection shares the Castle roster');
 assert.equal(run('S.res[0].f'),9970);
 assert.equal(run('S.res[0].g'),9955);
 assert.equal(run('castles[0].q[0].t'),12);
 run("upB(castles[0],12);globalThis.spearman=S.us[0];spearman.hp-=7");
 assert.equal(run('spearman.k'),'ghulam');
 assert.equal(run("trOf(castles[0]).includes('eled')"),false);
 assert.equal(run("combatArmor(spearman,'p')"),3);
 assert.equal(run('unitSpeed(spearman)'),1.15);
 assert.equal(execute('research',home,'eliteGhulam',0),false);
 run('S.age[0]=3');
 assert.equal(execute('research',foreign,'eliteGhulam',1),false);
 assert.equal(execute('research',home,'eliteGhulam',0),true);
 assert.equal(run('S.res[0].f'),9020);
 assert.equal(run('S.res[0].g'),9380);
 assert.equal(run('castles[0].rs.t'),45);
 run('upB(castles[0],45)');
 assert.equal(run("unitName('ghulam',0)"),'Elite Ghulam');
 assert.equal(run('spearman.hp'),63);
 assert.equal(run('mhp(spearman)'),70);
 assert.equal(run('unitSpeed(spearman)'),1.2);
 assert.equal(run("combatArmor(spearman,'p')"),6);
 run("train(castles[0],'ghulam');upB(castles[0],12);saveG(false,'elite-ghulam');loadG(false,'elite-ghulam')");
 assert.equal(run("S.us.some(u=>u.k==='ghulam'&&u.hp===70)"),true);
 assert.equal(run("unitName('ghulam',0)"),'Elite Ghulam');
});

test('Ghulam thrust damages one hostile unit in line behind its target',()=>{
 const {run}=fixture();
 run("S.civ=[13,0];S.el.fill(0);globalThis.spearman=addU(0,'ghulam',25,27);globalThis.front=addU(1,'arc',25.8,27);globalThis.behind=addU(1,'arc',26.5,27);globalThis.farther=addU(1,'arc',26.7,27);globalThis.side=addU(1,'arc',26.2,27.7);globalThis.friendly=addU(0,'arc',26.1,27)");
 run("dmgT(spearman,front)");
 assert.equal(run('U.arc.hp-front.hp'),14);
 assert.equal(run('U.arc.hp-behind.hp'),7);
 for(const other of ['farther','side','friendly'])assert.equal(run(other+'.hp'),run('U.arc.hp'),other);
 assert.equal(run("civilizationUniqueUnitTargetBonus(spearman,{k:'eagle'})"),2);
 assert.equal(run("civilizationUniqueUnitTargetBonus(spearman,{k:'skirm'})"),0);
 run("S.tech[0]={eliteGhulam:1,atkb:{ghulam:2}};front.hp=behind.hp=U.arc.hp;dmgT(spearman,front)");
 assert.equal(run('U.arc.hp-front.hp'),17);
 assert.equal(run('U.arc.hp-behind.hp'),8);
 assert.equal(run('farther.hp'),run('U.arc.hp'),'secondary thrust cannot chain');
});

test('the Hindustanis AI selects the Ghulam from an eligible Castle against ranged units',()=>{
 const {run}=fixture();
 run("S.civ[0]=13;S.age[0]=2;aiPlanMilitaryTraining(0,{my:[],arm:[],vil:[],bl:[castles[0]],tc:castles[0],R:S.res[0],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:4,humanSiege:0,humanInf:0}})");
 assert.equal(run('castles[0].q[0]?.k'),'ghulam');
});

test('Janissary training, aim, armour and projectile impacts use the current ranks',()=>{
 const {run}=fixture();
 const values=()=>JSON.parse(run("JSON.stringify([mhp(gunner),combatArmor(gunner,'m'),combatArmor(gunner,'p'),attackRange(gunner),rangedAccuracy(gunner),attackReload(gunner),unitSpeed(gunner),unitSight(gunner)])"));
 run(`S.civ=[9,1];CIV[9].fx(0);
  globalThis.gunner=addU(0,'jan',22,34);
  globalThis.ram=addU(1,'ram',26,34);
  globalThis.fire=()=>{S.pj=[];Object.assign(gunner,{o:'a',tg:ram,st:2,cd:0,wind:0});upU(gunner,DT);return S.pj.length};
  globalThis.impact=()=>{ram.hp=100;dmgT(gunner,ram);return 100-ram.hp};`);
 assert.deepEqual(values(),[44,1,0,7,.5,3.45,.96,10]);
 assert.equal(run('fire()'),0);
 assert.equal(run('gunner.wind'),.4);
 assert.equal(run('impact()'),2);
 run('S.tech[1].cappedRam=1');assert.equal(run('impact()'),1);
 const order=(type,value)=>run(`CK_GAME_COMMANDS.execute({type:'${type}',entities:[castles[0].netId],value:'${value}'},0,1)`);
 assert.equal(order('train','jan'),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify([S.res[0].f,S.res[0].g,castles[0].q[0].t])')),[9940,9945,21]);
 run('upB(castles[0],4)');
 assert.equal(run('castles[0].q[0].t'),16);
 run('cancelQ(castles[0]);gunner.hp-=5');
 assert.equal(order('research','eliteJanissary'),true);
 run('upB(castles[0],TE.eliteJanissary.t)');
 assert.deepEqual(values(),[50,2,0,8,.65,3.45,.96,10]);
 assert.equal(run('gunner.hp'),45);
 assert.equal(run('fire()'),1);
 assert.equal(run('impact()'),2);
 run('S.tech[1].siegeRam=1');assert.equal(run('impact()'),1);
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run("researchedUnitAttackBonus('jan',0,S.tech[0])"),5,'free Chemistry leaves Janissary attack unchanged');
 assert.equal(run("saveG(false,'turkish-elite-janissary')&&loadG(false,'turkish-elite-janissary')"),true);
 run("gunner=S.us.find(u=>u.k==='jan')");
 assert.deepEqual(values(),[50,2,0,8,.65,3.45,.96,10]);
});

test('Gothic AI unlocks and pays for Barracks Huskarls against ranged armies, then accelerates busy queues',()=>{
 const {run}=fixture();
 run(`S.civ[0]=18;S.age[0]=3;
 globalThis.hall=addB(0,'bar',44,20,true);
 globalThis.ctx={my:[],arm:[],vil:[],bl:[castles[0],hall],tc:castles[0],R:S.res[0],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanRanged:6,humanSiege:1,humanCav:0,humanInf:0}};
 aiPlanResearch(0,ctx)`);
 assert.equal(run('castles[0].rs?.k'),'ut18');
 run("upB(castles[0],TE.ut18.t);upB(hall,120);ctx.bl=[hall]");
 const gold=run('S.res[0].g');
 run('aiPlanMilitaryTraining(0,ctx)');
 assert.equal(run('hall.q[0]?.k'),'huskarl');
 assert.equal(run('S.res[0].g'),gold-run("unitTrainingCost(0,'huskarl').g"));
 run("ctx.bl=[castles[0],hall];aiPlanResearch(0,ctx)");
 assert.equal(run('castles[0].rs?.k'),'ut18p');
});

test('Gothic AI skips both Barracks investments without a working site and values ordinary infantry queues',()=>{
 const {run}=fixture();
 run(`S.civ[0]=18;S.age[0]=3;
 globalThis.hall=addB(0,'bar',44,20,true);
 globalThis.plan=()=>aiPlanResearch(0,{my:[],arm:[],vil:[],bl:[castles[0],hall],tc:castles[0],R:S.res[0],humanShips:[],composition:{humanRanged:5}});
 for(const k of rsOf(castles[0]))if(!['ut18','ut18p'].includes(k))S.tech[0][k]=1`);
 for(const state of ['hall.done=false','hall.done=true;hall.hp=0']){
  run(state+';plan()');
  assert.equal(run('castles[0].rs||null'),null);
 }
 run("hall.hp=500;S.tech[0].ut18=1;S.tech[0].cons=0");
 assert.equal(run("train(hall,'mil')"),true);
 run('plan()');
 assert.equal(run('castles[0].rs?.k'),'ut18p');
});

test('Aztec and Mayan Castle research follows the troops receiving each upgrade',()=>{
 const {run}=fixture();
 run(`S.age[1]=3;
 globalThis.chooseUpgrade=(civ,kind)=>{
  S.civ[1]=civ;S.tech[1]={};castles[1].rs=null;
  const my=Array.from({length:4},()=>({t:1,k:kind,hp:20}));
  aiPlanResearch(1,{my,arm:my,vil:[],bl:[castles[1]],tc:castles[1],R:S.res[1],humanShips:[],composition:{}});
  return castles[1].rs?.k;
 }`);
 for(const [civ,kind,key] of [[19,'mil','ut19'],[19,'skirm','ut19p'],[20,'skirm','ut20'],[20,'eagle','ut20p']]){
  assert.equal(run("chooseUpgrade("+civ+",'"+kind+"')"),key);
 }
});

test('El Dorado waits for viable Eagles and counts a paid Barracks queue before the first spawn',()=>{
 const {run}=fixture();
 run(`S.civ[1]=20;S.age[1]=3;S.tech[1].eagleWarrior=1;
 for(const k of rsOf(castles[1]))if(k!=='ut20p')S.tech[1][k]=1;
 globalThis.hall=addB(1,'bar',44,44,true);
 globalThis.plan=()=>aiPlanResearch(1,{my:[{k:'plumed',hp:20},{k:'eagle',hp:0},{k:'eagle',hp:20,ld:hall}],arm:[],vil:[],bl:[castles[1],hall],tc:castles[1],R:S.res[1],humanShips:[],composition:{}});
 hall.q=[{k:'eagle'}];hall.hp=0;plan()`);
 assert.equal(run('castles[1].rs||null'),null);
 run("hall.hp=500;hall.q=[]");
 assert.equal(run("train(hall,'eagle')"),true);
 const gold=run('S.res[1].g');
 run('plan()');
 assert.equal(run('castles[1].rs?.k'),'ut20p');
 assert.equal(run('S.res[1].g'),gold-run('TE.ut20p.cost.g'));
});

test('Incan, Ethiopian and Malian research waits for eligible troops or working production queues',()=>{
 const {run}=fixture();
 run(`S.age[1]=3;
 globalThis.site=addB(1,'bar',44,44,true);
 globalThis.planWith=kind=>aiPlanResearch(1,{my:[{k:kind,hp:30}],arm:[],vil:[],bl:[castles[1],site],tc:castles[1],R:S.res[1],humanShips:[],composition:{}});
 `);
 for(const [civ,key,unrelated,building,kind] of [
  [21,'ut21','kamayuk','rng','skirm'],[21,'ut21p','skirm','rng','slinger'],
  [22,'ut22','knight','castle','shotel'],[22,'ut22p','shotel','siege','mang'],
  [23,'ut23p','gbeto','stable','knight']
 ]){
  run(`S.civ[1]=${civ};S.tech[1]={};castles[1].rs=null;
   for(const k of rsOf(castles[1]))if(k!=='${key}')S.tech[1][k]=1;
   site.k='${building}';site.done=false;site.q=[{k:'${kind}'}];planWith('${unrelated}')`);
  assert.equal(run('castles[1].rs||null'),null,key);
  assert.equal(run("site.done=true;site.q=[];train(site,'"+kind+"')"),true,kind);
  run("planWith('"+unrelated+"')");
  assert.equal(run('castles[1].rs?.k'),key);
 }
});

test('Korean and Magyar AI wait for paid Turtle Ship and Cavalry Archer orders before buying their upgrades',()=>{
 const {run}=fixture();
 run(`S.age[1]=3;globalThis.planFor=(site,kind)=>aiPlanResearch(1,{my:[{k:kind,hp:40}],arm:[],vil:[],bl:[castles[1],site],tc:castles[1],R:S.res[1],humanShips:[],composition:{}})`);
 for(const [civ,key,other,building,unit] of [[24,'ut24','wagon','dock','turtle'],[25,'ut25p','huszar','rng','cavarch']]){
  run(`S.civ[1]=${civ};S.tech[1]={};castles[1].rs=null;
   for(const k of rsOf(castles[1]))if(k!=='${key}')S.tech[1][k]=1;
   globalThis.site=addB(1,'${building}',${(civ-24)*10+50},50,true);
   site.done=false;planFor(site,'${other}')`);
  assert.equal(run('castles[1].rs||null'),null,key);
  run("site.done=true");
  assert.equal(run("train(site,'"+unit+"')"),true,unit);
  run("planFor(site,'"+other+"')");
  assert.equal(run('castles[1].rs?.k'),key);
 }
});

test('Portuguese AI recognises all Arquebus recipients including completed Bombard Towers',()=>{
 const {run}=fixture();
 run(`S.civ[1]=26;S.age[1]=3;
 globalThis.rate=(k,bl=[])=>aiTechnologyPriority('ut26p',{civId:26,my:[{k,hp:30}],arm:[],vil:[],bl,humanShips:[]})`);
 assert.equal(run("rate('gal')"),0);
 for(const kind of ['orgun','hcan','bomb','cgal'])assert.ok(run("rate('"+kind+"')")>0,kind);
 assert.equal(run("rate('gal',[{k:'bombardTower',done:false,hp:10}])"),0);
 assert.ok(run("rate('gal',[{k:'bombardTower',done:true,hp:10}])")>0);
});

test('Burmese, Vietnamese, Bulgarian and Tatar Castle choices track real beneficiaries',()=>{
 const {run}=fixture();
 run(`globalThis.rate=(k,kind,n=1,ranged=0,vil=[])=>aiTechnologyPriority(k,{
  civId:Number(k.slice(2,4)),my:Array.from({length:n},()=>({k:kind,hp:30})),arm:[],vil,bl:[],humanShips:[],humanRanged:ranged})`);
 for(const [key,kind,other] of [['ut27','knight','mil'],['ut27p','batele','arambai'],['ut28','batele','rattan'],['ut29','konnik','footkonnik'],['ut29p','mil','konnik'],['ut30','cavarch','rathaM']]){
  assert.equal(run("rate('"+key+"','"+other+"')"),0,key);
  assert.ok(run("rate('"+key+"','"+kind+"')")>0,key);
 }
 assert.ok(run("rate('ut27','knight',1,3)>rate('ut27','knight')"));
 assert.ok(run("rate('ut28p','vil',1,0,[{o:'g',ct:'w',hp:20}])>rate('ut28p','rattan',5)"));
 assert.ok(run("rate('ut30p','treb')>rate('ut30p','keshik',5)&&rate('ut30p','vil')>0"));
});

test('Bulgarian AI buys Bagains only once a Militia order is paid for',()=>{
 const {run}=fixture();
 run(`S.civ[1]=29;S.age[1]=3;globalThis.bar=addB(1,'bar',44,44,true);
 for(const k of rsOf(castles[1]))if(k!=='ut29p')S.tech[1][k]=1;
 globalThis.plan=()=>aiPlanResearch(1,{my:[],arm:[],vil:[],bl:[castles[1],bar],tc:castles[1],R:S.res[1],humanShips:[],composition:{}});
 bar.done=false;plan()`);
 assert.equal(run('castles[1].rs||null'),null);
 assert.equal(run("bar.done=true;train(bar,'mil')"),true);
 const gold=run('S.res[1].g');
 run('plan()');
 assert.equal(run('castles[1].rs?.k'),'ut29p');
 assert.equal(run('S.res[1].g'),gold-run('TE.ut29p.cost.g'));
});

test('Burgundian AI reserves Flemish Revolution for an outnumbered home defence with recovery food',()=>{
 const {run}=fixture();
 run(`S.civ[1]=33;S.age[1]=3;S.dip=createDiplomacy(2);
 globalThis.home=addB(1,'tc',50,50,true);addB(1,'house',60,60,true);addB(1,'house',65,65,true);
 globalThis.workers=Array.from({length:8},()=>({k:'vil',t:1,hp:25,x:48,y:48}));
 globalThis.raiders=Array.from({length:6},()=>({k:'knight',t:0,hp:90,x:80,y:80}));
 S.us=[...workers,...raiders];
 for(const k of rsOf(castles[1]))if(k!=='ut33p')S.tech[1][k]=1;
 globalThis.plan=(arm=[])=>aiPlanResearch(1,{my:workers,arm,vil:workers,bl:[castles[1],home],tc:home,R:S.res[1],humanShips:[],composition:{}});
 plan()`);
 assert.equal(run('castles[1].rs||null'),null,'distant army');
 run("raiders.forEach(u=>u.x=u.y=51);S.res[1].f=280;plan()");
 assert.equal(run('castles[1].rs||null'),null,'cannot afford replacement workers');
 run("S.res[1].f=380;S.dip[1][0]='ally';plan()");
 assert.equal(run('castles[1].rs||null'),null,'allied army');
 run("S.dip[1][0]='enemy';plan(Array.from({length:5},()=>({t:1,k:'knight',hp:90,x:52,y:52})))");
 assert.equal(run('castles[1].rs||null'),null,'home defenders can handle the raid');
 run('plan()');
 assert.equal(run('castles[1].rs?.k'),'ut33p');
 assert.equal(run('S.res[1].f'),100);
 run("upB(castles[1],TE.ut33p.t);upB(home,120);aiTrainTownVillagers(1,[],[home],home)");
 assert.equal(run("workers.every(u=>u.k==='flemish')"),true);
 assert.equal(run('home.q[0]?.k'),'vil');
});

test('Cuman and Lithuanian AI value eligible queues and Burgundian Vineyards follows farmers',()=>{
 const {run}=fixture();
 run(`globalThis.score=(key,kind,vil=[])=>aiTechnologyPriority(key,{civId:Number(key.slice(2,4)),my:[],arm:[],vil,bl:[{k:key==='ut31'?'stable':'bar',done:true,hp:50,q:[{k:kind}]}],humanShips:[]})`);
 assert.ok(run("score('ut31','steppe')>score('ut31','knight')"));
 assert.ok(run("score('ut32p','spear')>score('ut32p','leitis')"));
 assert.ok(run("score('ut33','vil',[{hp:20,tg:{fm:true}}])>score('ut33','vil',[{hp:20,tg:{fm:false}}])"));
});

test('Briton range follows age and stacks with Elite, Yeomen and blacksmith research',()=>{
 const {run}=fixture();
 run("S.civ=[1,0];CIV[1].fx(0);globalThis.bow=addU(0,'lbow',22,24)");
 assert.equal(run('S.tech[0].atkb'),undefined);
 for(const age of [0,1,2,3]){
  run('S.age[0]='+age);
  for(const k of ['arc','xbow','lbow','skirm','cavarch','hcan','gal']){
   const extra=['arc','xbow','lbow'].includes(k)?Math.max(0,age-1):0;
   assert.equal(run("attackRange({k:'"+k+"',t:0})")-(k==='gal'?5:run('U.'+k+'.rng')),extra,k);
  }
 }
 assert.equal(run("unitSight(bow)-unitSight(bow,{...S,age:[1,3]})"),2);
 run('S.tech[0].atkR2=1;S.tech[0].ut1=1');
 assert.equal(run('attackRange(bow)'),11);
 assert.equal(run("research(castles[0],'eliteLongbowman')"),true);
 run('upB(castles[0],TE.eliteLongbowman.t)');
 assert.equal(run('attackRange(bow)'),12);
 assert.equal(run('U.lbow.dmg+S.tech[0].atkb.lbow'),7);
 assert.equal(run("attackRange(addU(0,'lbow',24,25))"),12);
});

test('Briton Town Centre price agrees across previews and actual host payment',()=>{
 const {run}=fixture();
 run("S.civ=[1,0];S.age=[2,2];globalThis.worker=addU(0,'vil',45,38);addB(0,'outpost',40,35,true);mode='play'");
 for(const age of [1,2,3]){
  run('globalThis.preview={...S,age:['+age+',3]}');
  for(const entry of ["technologyTreeModel(0,preview).buildings.find(b=>b.id==='tc')","CK_GAME_COMMANDS.buildOptions(preview,0).flat().find(o=>o.value==='tc')"])
   assert.deepEqual(JSON.parse(run('JSON.stringify('+entry+'.cost)')),{w:age<2?275:138,s:100});
 }
 assert.equal(run("civilizationBuildingCost('tc',1).w"),275);
 const command="CK_GAME_COMMANDS.execute({type:'build',entities:[worker.netId],value:'tc',point:{x:44,y:40}},0,2)";
 run("S.res[0]={w:137,s:100,f:0,g:0}");
 assert.equal(run(command),false);
 run('S.res[0].w++');
 assert.equal(run(command),true);
 assert.equal(run('S.res[0].w+S.res[0].s'),0);
});

test('Briton shepherds gather faster without adding food or moving resource tiles',()=>{
 const {run}=fixture();
 run("civ=0;aiCiv=3;seedOv=123456;startAge=0;newGame();globalThis.layout=()=>JSON.stringify(S.nodes.map(n=>[n.x,n.y,n.k,n.amt]))");
 const baseline=run('layout()');
 run("civ=1;newGame();globalThis.flock=S.nodes.filter(n=>n.herdable===1&&n.herdTeam===0)");
 assert.equal(run('layout()'),baseline);
 assert.equal(run('flock.length'),4);
 run("globalThis.v={k:'vil',t:0}");
 assert.equal(run('gm(v,flock[0])'),1.25);
 assert.equal(run("gm({...v,t:1},flock[0])"),1);
 for(const resource of ['{an:1}','{fm:1}','{}','{fi:1}'])
  assert.equal(run("gm(v,{k:'f',..."+resource+"})"),1);
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run('S.nodes.filter(n=>n.herdable===1&&n.herdTeam===0).length'),4);
});

test('Byzantine counter prices agree across the tree, peer menu, payment and refunds after upgrades',()=>{
 const {run}=fixture(),copy=code=>JSON.parse(run('JSON.stringify('+code+')'));
 run('S.civ=[0,3];S.tech[1]={pike:1,halb:1,hcamel:1,elsk:1}');
 for(const [building,unit,price,x] of [['bar','spear',{f:26,w:19},10],['rng','skirm',{f:19,w:26},16],['stable','camel',{f:41,g:45},22]]){
  run(`globalThis.trainer=addB(1,'${building}',${x},10,true);globalThis.kind='${unit}'`);
  assert.deepEqual(copy('unitTrainingCost(0,kind)'),copy('U[kind].cost'));
  assert.deepEqual(copy('technologyTreeModel(1).buildings.find(b=>b.id===trainer.k).units.find(u=>u.id===kind).cost'),price);
  assert.deepEqual(copy('CK_GAME_COMMANDS.buildingOptions(S,1,trainer).find(o=>o.value===kind).cost'),price);
  const budget={w:0,g:0,s:0,...price};
  run(`S.res[1]=${JSON.stringify(budget)};S.res[1].f--`);
  assert.equal(run('train(trainer,kind)'),false);
  assert.equal(run('S.res[1].f++;train(trainer,kind)'),true);
  assert.deepEqual(copy('S.res[1]'),{f:0,w:0,g:0,s:0});
  assert.deepEqual(copy('trainer.q[0].paidCost'),price);
  assert.equal(run('cancelQ(trainer)'),true);
  assert.deepEqual(copy('S.res[1]'),budget);
 }
 for(const k of ['knight','cata','camelscout','flamecamel','arc'])
  assert.deepEqual(copy(`unitTrainingCost(1,'${k}')`),copy(`U.${k}.cost`));
});

test('Byzantine AI can spend exactly the discounted spear price above its Castle Age reserve',()=>{
 const {run}=fixture();
 run(`S.civ[1]=3;S.age[1]=1;S.ai[1].wave=1;S.res[1]={f:825,w:19,g:200,s:0};
  addB(1,'rng',10,10,true);addB(1,'stable',16,10,true);
  globalThis.bar=addB(1,'bar',22,10,true);
  globalThis.plan=()=>aiPlanMilitaryTraining(1,{my:[],arm:Array(8).fill({k:'mil'}),vil:Array(22),bl:[bar],tc:castles[1],
   R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:3,humanRanged:0,humanSiege:0,humanInf:0}})`);
 assert.equal(run('ageRequirements(1).ready'),true);
 assert.equal(run('plan();bar.q.length'),0);
 assert.equal(run('S.res[1].f++;plan();bar.q[0]?.k'),'spear');
 assert.equal(run('S.res[1].f===800&&S.res[1].g===200&&S.res[1].w===0'),true);
});

test('War Elephant trample follows the struck Castle edge and respects secondary footprints',()=>{
 const {run}=fixture();
 run(`S.civ=[4,1];S.dip=createDiplomacy(2);
  globalThis.ele=addU(0,'ele',29.3,20.4);
  globalThis.guard=addU(1,'mil',29.5,20.4);
  globalThis.distant=addU(1,'mil',29.49,20.4);
  globalThis.hidden=addU(1,'mil',29.8,20.4);hidden.ld=castles[1];
  globalThis.wall=addB(1,'wall',30,19,true);
  globalThis.farWall=addB(1,'wall',30+castles[1].s,20,true);
  for(const e of [guard,distant,hidden,wall,farWall])e.hp=1000;
  research(castles[0],'eliteWarElephant');upB(castles[0],TE.eliteWarElephant.t);
  S.tech[0].forging=1;dmgT(ele,castles[1])`);
 assert.equal(run("1000-guard.hp"),run("10.5-combatArmor(guard,'m')"));
 assert.equal(run("1000-wall.hp"),run("Math.max(1,10.5-combatArmor(wall,'m'))"));
 for(const k of ['distant','hidden','farWall'])assert.equal(run(k+'.hp'),1000,k);
});

test('War Elephants retain their building attack at both ranks and respect defensive research',()=>{
 const {run}=fixture();
 run(`S.civ=[4,4];globalThis.attacker=addU(0,'ele',29.4,21);
  globalThis.strike=()=>{const target=castles[1],before=target.hp;
   dmgT(attacker,target);return before-target.hp+combatArmor(target,'m')}`);
 assert.equal(run('strike()'),45);
 run("research(castles[0],'eliteWarElephant');upB(castles[0],TE.eliteWarElephant.t)");
 assert.equal(run('strike()'),50);
 assert.equal(run('S.tech[1].ut4p=1;strike()'),20+30*.75);
 run("castles[1]=addB(1,'feitoria',35,20,true);S.tech[1].mas=1");
 assert.equal(run('strike()'),47);
});

test('Viking allies discount Dock menus and construction once, using the supplied diplomacy',()=>{
 const {run}=fixture();
 run(`S.civ=[0,7];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');
  globalThis.worker=addU(0,'vil',45,38);mode='play';
  for(let y=42;y<48;y++)for(let x=40;x<52;x++)S.wt[y*W+x]=1`);
 assert.equal(run("civilizationBuildingCost('dock',1).w"),128);
 assert.equal(run("civilizationBuildingCost('dock',0,[0,7,7],S.tech,S.age,[['self','ally','ally']]).w"),128);
 for(const expr of ["technologyTreeModel(0,preview).buildings.find(b=>b.id==='dock')","CK_GAME_COMMANDS.buildOptions(preview,0).flat().find(o=>o.value==='dock')"]){
  run('globalThis.preview={...S,dip:createDiplomacy(2)}');
  assert.equal(run(expr+'.cost.w'),150);
  run('preview=S');
  assert.equal(run(expr+'.cost.w'),128);
 }
 const command="CK_GAME_COMMANDS.execute({type:'build',entities:[worker.netId],value:'dock',point:{x:44,y:40}},0,2)";
 run('S.res[0].w=127');
 assert.equal(run(command),false);
 run("S.res[0].w++;setDiplomacy(0,1,'neutral')");
 assert.equal(run(command),false);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run(command),true);
 assert.equal(run('S.res[0].w'),0);
 assert.equal(run('B.dock.cost.w'),150);
});

test('AI Dock selection and payment share the Viking team price',()=>{
 const {run}=fixture();
 run(`S.civ=[7,0];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');
  globalThis.town=addB(1,'tc',40,30,true);globalThis.builder=addU(1,'vil',43,34);
  for(let y=42;y<48;y++)for(let x=40;x<52;x++)S.wt[y*W+x]=1;
  S.res[1].w=127;aiDock([builder],town,1)`);
 assert.equal(run("S.bs.some(b=>b.k==='dock')"),false);
 run('S.res[1].w++;aiDock([builder],town,1)');
 assert.equal(run("builder.tg?.k"),'dock');
 assert.equal(run('S.res[1].w'),0);
});

test('Japanese resource buildings share half-price quotes and payments without discounting allies',()=>{
 for(const kind of ['mill','lumber','mine']){
  const {run}=fixture();
  run(`S.civ=[11,0];S.age=[0,0];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');
   globalThis.kind='${kind}';globalThis.worker=addU(0,'vil',45,38);mode='play';
   globalThis.quote=(world,team)=>CK_GAME_COMMANDS.buildOptions(world,team).flat().find(o=>o.value===kind).cost.w;
   globalThis.placeSite=()=>CK_GAME_COMMANDS.execute({type:'build',entities:[worker.netId],value:kind,point:{x:44,y:40}},0,2)`);
  assert.equal(run('quote(S,0)'),50);
  assert.equal(run('quote(S,1)'),100);
  assert.equal(run('quote({...S,civ:[0,11]},1)'),50);
  assert.equal(run('technologyTreeModel(0,S).buildings.find(b=>b.id===kind).cost.w'),50);
  assert.equal(run("civilizationBuildingCost('farm',0).w"),run('B.farm.cost.w'));
  assert.equal(run('S.res[0].w=49;placeSite()'),false);
  assert.equal(run('S.res[0].w++;placeSite()'),true);
  assert.equal(run('S.res[0].w'),0);
  assert.equal(run('B[kind].cost.w'),100);
 }
});

test('Japanese AI places a reachable camp at exactly the discounted budget',()=>{
 for(const [kind,resource] of [['mill','f'],['lumber','w'],['mine','g']]){
  const {run}=fixture();
  run(`S.civ=[0,11];S.age=[0,0];addB(1,'tc',40,30,true);
   globalThis.builder=addU(1,'vil',43,34);addN('${resource}',53,41,200);
   globalThis.attempt=()=>aiNear([builder],'${kind}',['${resource}'],1);
   S.res[1].w=49;attempt()`);
  assert.equal(run("builder.o==='b'"),false);
  run('S.res[1].w++;attempt()');
  assert.equal(run('builder.tg?.k'),kind);
  assert.equal(run('S.res[1].w'),0);
 }
});

test('Hunnic Tarkans retain wounds through Bloodlines, Elite research and a save round trip',()=>{
 const {run}=fixture();
 run("S.civ[0]=17;globalThis.rider=addU(0,'tarkan',24,24);rider.hp-=9;globalThis.stable=addB(0,'stable',35,35,true)");
 assert.equal(run("train(castles[0],'tarkan')"),true);
 assert.equal(run('castles[0].q[0].t'),14);
 assert.equal(run('S.res[0].g'),9940);
 assert.equal(run('unitSpeed(rider)'),1.4);
 assert.equal(run('unitSight(rider)'),5);
 assert.equal(run("combatArmor(rider,'m')"),1);
 assert.equal(run("combatArmor(rider,'p')"),3);
 run('cancelQ(castles[0])');
 assert.equal(run("research(stable,'blood')"),true);
 run('upB(stable,TE.blood.t)');
 assert.equal(run('rider.hp'),111);
 assert.equal(run("research(castles[0],'eliteTarkan')"),true);
 run('upB(castles[0],TE.eliteTarkan.t)');
 assert.equal(run('rider.hp'),161);
 assert.equal(run('unitSight(rider)'),7);
 assert.equal(run("combatArmor(rider,'p')"),4);
 assert.equal(run('saveG()&&loadG()'),true);
 assert.equal(run("S.us.find(u=>u.k==='tarkan').hp"),161);
 run("globalThis.old={civ:[17],tech:[{blood:1,eliteTarkan:1,hpb:{tarkan:20}}],us:[{k:'tarkan',t:0,hp:121}]};migrateTarkanBalance(old)");
 assert.equal(run('old.us[0].hp'),161);
 assert.equal(run('old.tech[0].hpb.tarkan'),70);
});

test('Hunnic AI pays for a Stable raiding group against scouted enemy economy and counts queues',()=>{
 const {run}=fixture();
 run(`S.civ[1]=17;S.tech[1].ut17=1;popLimit=200;
 globalThis.sites=[0,1,2,3].map(i=>addB(1,'stable',40+4*i,30,true));
 addB(1,'tc',20,40,true);
 globalThis.mill=addB(0,'mill',25,35,true);
 S.ai[1].kn=new Set([mill]);
 pickW=options=>options.find(k=>k==='knight')||options[0];
 aiPlanMilitaryTraining(1,{my:[],vil:[],arm:[],bl:sites,R:S.res[1],humanArmy:[],humanShips:[],composition:{}})`);
 assert.equal(run("sites.flatMap(b=>b.q).filter(q=>q.k==='tarkan').length"),3);
 assert.equal(run("sites[3].q[0].k"),'knight');
});

test('Bloodlines covers the full mounted roster across training, wounds and saved games',()=>{
 const {run,storage}=fixture();
 run(`S.civ=[38,33];S.age=[1,1];globalThis.stable=addB(0,'stable',35,35,true);
 globalThis.riders=Object.keys(U).filter(k=>!k.startsWith('ror')&&isMountedUnit(k));
 globalThis.troops=riders.filter(k=>!['persChariot','companion','sannahya'].includes(k)).map((k,i)=>addU(0,k,12+i,40));
 troops.forEach(u=>u.hp-=5);globalThis.original=troops.map(u=>u.hp);
 globalThis.footsoldier=addU(0,'footkonnik',18,42)`);
 assert.equal(run('JSON.stringify(riders.sort())===JSON.stringify(Object.keys(TE.blood.hpb).sort())'),true);
 assert.equal(run("rsOf({k:'stable',t:1}).includes('blood')"),false);
 assert.equal(run("research(stable,'blood')"),true);
 assert.equal(run('stable.rs.t'),50);
 run('upB(stable,49)');
 assert.ok(run('troops.every((u,i)=>u.hp===original[i])'));
 run('upB(stable,1)');
 assert.ok(run('troops.every((u,i)=>u.hp===original[i]+20&&mhp(u)===u.hp+5)'));
 assert.equal(run('footsoldier.hp'),run('U.footkonnik.hp'));
 assert.equal(run("addU(0,'batele',34,45).hp"),run('U.batele.hp+20'));
 assert.equal(run("saveG(false,'mounted')"),true);
 const old=JSON.parse(storage.get('mounted'));
 delete old.mountedBloodlines;
 const added=JSON.parse(run('JSON.stringify(BLOODLINES_ADDITIONS)'));
 for(const k of added)delete old.tech[0].hpb[k];
 for(const u of old.us)if(added.includes(u.k))u.hp-=20;
 storage.set('mounted',JSON.stringify(old));
 assert.ok(run("loadG(false,'mounted')"));
 assert.ok(run("S.us.filter(u=>u.t===0&&isMountedUnit(u.k)).every(u=>mhp(u)===U[u.k].hp+20&&[0,5].includes(mhp(u)-u.hp))"));
 assert.ok(run("saveG(false,'mounted')&&loadG(false,'mounted')"));
 assert.equal(run("S.tech[0].hpb.rathaM"),20);
});

test('Bloodlines AI values mounted archers without counting them as cavalry armour users',()=>{
 const {run}=fixture();
 run(`globalThis.score=(k,unit)=>aiTechnologyPriority(k,{arm:[1,2,3].map(()=>({k:unit,hp:40})),my:[],vil:[],bl:[],humanShips:[]})`);
 assert.ok(run("score('blood','cavarch')>score('blood','arc')"));
 assert.equal(run("score('armC','cavarch')"),run("score('armC','arc')"));
});
