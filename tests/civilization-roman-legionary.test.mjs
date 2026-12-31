import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const protocol=readFileSync(new URL('../js/network-sync.js',import.meta.url),'utf8');
const commandUi=readFileSync(new URL('../js/ui-commands.js',import.meta.url),'utf8');
const unitStats=commandUi.slice(commandUi.indexOf('function stt(a){'),commandUi.indexOf('// The radial renderer'));

function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+protocol+'\n'+unitStats+'\nglobalThis.romanEval=code=>eval(code);',sandbox);
 const run=sandbox.romanEval;
 run("seedOv=401126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[40,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.bar=addB(0,'bar',18,12,true);globalThis.castle=addB(0,'castle',30,12,true);globalThis.siege=addB(0,'siege',42,12,true)");
 return run;
}
const copy=(run,code)=>JSON.parse(run('JSON.stringify('+code+')'));

test('Romans append stable ID 40 with unique technologies and faction-locked Legionary access',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[39].n'),'Gurjaras');
 assert.equal(run('CIV[40].uu'),'centurion');
 assert.equal(run("trOf(castle).includes('centurion')"),true);
 assert.equal(run("trOf({k:'castle',t:1}).includes('centurion')"),false);
 for(const tech of ['ut40','ut40p','eliteCenturion'])
  assert.equal(run("rsOf(castle).includes('"+tech+"')"),true);
 assert.equal(run("rsOf(bar).includes('legionaryUpgrade')"),true);
 assert.equal(run("rsOf({k:'bar',t:1}).includes('legionaryUpgrade')"),false);
 assert.equal(run("rsOf(bar).includes('champ')"),false);
 assert.equal(run("trOf(bar).includes('legionary')"),false);
 assert.equal(run("trOf({k:'bar',t:1}).includes('legionary')"),false);
});

test('Legionary research preserves identity, wounds and paid Barracks queue entries',()=>{
 const run=game();
 run("globalThis.old=addU(0,'mil',21,27);old.hp-=8;globalThis.foreign=addU(1,'mil',25,27);globalThis.secondBar=addB(0,'bar',52,20,true)");
 assert.equal(run("research(bar,'legionaryUpgrade')"),false);
 run("S.tech[0].longs=1;train(secondBar,'mil');upB(secondBar,5)");
 const id=run('old.netId');
 const before=copy(run,'S.res[0]');
 assert.equal(run("research(bar,'legionaryUpgrade')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{...before,f:before.f-800,g:before.g-400});
 assert.equal(run('bar.rs.t'),100);
 run('upB(bar,100)');
 assert.equal(run('S.tech[0].legionaryUpgrade'),1);
 assert.equal(run('old.k'),'legionary');
 assert.equal(run('old.netId'),id);
 assert.equal(run('mhp(old)-old.hp'),8);
 assert.equal(run('foreign.k'),'mil');
 assert.deepEqual(copy(run,'secondBar.q[0]'),{k:'legionary',t:16,paidCost:{f:50,g:20}});
 assert.equal(run('cancelQ(secondBar)'),true);
 assert.equal(run('S.res[0].f'),before.f-800+50);
 assert.equal(run('S.res[0].g'),before.g-400+20);
 assert.equal(run("trOf(bar).includes('legionary')"),true);
 assert.equal(run("trOf(bar).includes('mil')"),false);
 assert.equal(run("train(bar,'legionary')"),true);
 assert.deepEqual(copy(run,'bar.q[0]'),{k:'legionary',t:21,paidCost:{f:50,g:20}});
});

test('Legionaries have standard training stats and apply live infantry, Eagle and building counters',()=>{
 const run=game();
 run("globalThis.leg=addU(0,'legionary',20,28);globalThis.foot=addU(1,'mil',21,28);globalThis.eagle=addU(1,'eagle',22,28);globalThis.horse=addU(1,'knight',23,28);globalThis.house=addB(1,'house',25,28,true)");
 assert.equal(run('leg.hp'),75);
 assert.equal(run('unitSpeed(leg)'),.96);
 assert.equal(run('attackReload(leg)'),2);
 assert.equal(run('unitSight(leg)'),5);
 assert.equal(run("combatArmor(leg,'m')"),2);
 assert.equal(run("combatArmor(leg,'p')"),2);
 for(const [target,counter] of [['foot',4],['eagle',13],['horse',0],['house',4]]){
  const actual=run(`(()=>{const hp=${target}.hp;dmgT(leg,${target});return hp-${target}.hp+combatArmor(${target},'m')})()`);
  assert.equal(actual,12+counter,target);
 }
});

test('Romans pay and recover half gold for Scorpions before and after the Heavy upgrade',()=>{
 const run=game();
 const base=copy(run,'U.scor.cost');
 const discounted={...base,g:Math.ceil(base.g/2)};
 assert.deepEqual(copy(run,"unitTrainingCost(0,'scor')"),discounted);
 assert.deepEqual(copy(run,"unitTrainingCost(1,'scor')"),base);
 for(const rank of ['Scorpion','Heavy Scorpion']){
  const bank=copy(run,'S.res[0]');
  assert.equal(run("train(siege,'scor')"),true);
  assert.deepEqual(copy(run,'siege.q[0].paidCost'),discounted);
  assert.deepEqual(copy(run,'S.res[0]'),{...bank,g:bank.g-discounted.g,w:bank.w-base.w});
  assert.equal(run('cancelQ(siege)'),true);
  assert.deepEqual(copy(run,'S.res[0]'),bank);
  if(rank==='Scorpion'){
   assert.equal(run("research(siege,'heavyScorp')"),true);
   run('upB(siege,TE.heavyScorp.t)');
  }
 }
 assert.equal(run("unitName('scor',0)"),'Heavy Scorpion');
});

test('Romans double infantry Blacksmith armour and add exactly one armour to both warship lines',()=>{
 const run=game();
 run("S.tech[0].armI=1;S.tech[0].armI2=1;S.tech[0].armI3=1");
 assert.equal(run("combatArmor({k:'mil',t:0},'m')-combatArmor({k:'mil',t:1},'m')"),6);
 for(const cls of ['m','p']){
  const difference=kind=>run(`combatArmor({k:'${kind}',t:0},'${cls}')-combatArmor({k:'${kind}',t:1},'${cls}')`);
  assert.equal(difference('gal'),1);
  assert.equal(difference('dromon'),1);
  assert.equal(difference('fire'),0);
  assert.equal(difference('knight'),0);
  run('S.tech[0].galleon=1;S.tech[1].galleon=1');
  assert.equal(difference('gal'),1);
  run('S.tech[0].galleon=0;S.tech[1].galleon=0');
 }
});

test('Roman Centurion and Elite ranks have distinct speed auras and the same attack aura',()=>{
 const run=game();
 run("globalThis.militia=addU(0,'mil',31,27);globalThis.cent=addU(0,'centurion',21,27);globalThis.other=addU(0,'centurion',21,28);globalThis.leg=addU(0,'legionary',33,27);globalThis.foreign=addU(1,'mil',22.5,27);setDiplomacy(0,1,'ally');cent.hp-=12");
 assert.equal(run('mhp(cent)'),110);
 assert.equal(run('unitSpeed(cent)'),1.35);
 assert.equal(run("combatArmor(cent,'m')"),2);
 assert.equal(run("combatArmor(cent,'p')"),3);
 assert.equal(run("unitSight(cent)"),4);
 assert.equal(run('attackReload(militia)'),2/1.2);
 assert.equal(run('unitSpeed(militia)'),.9*1.1);
 assert.equal(run('romanCenturionAura(leg)'),null);
 assert.equal(run('romanCenturionAura(foreign)'),null);
 const bank=copy(run,'S.res[0]');
 assert.equal(run("research(castle,'eliteCenturion')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{...bank,f:bank.f-1100,g:bank.g-900});
 assert.equal(run('castle.rs.t'),60);
 run('upB(castle,60)');
 assert.equal(run('mhp(cent)'),155);
 assert.equal(run('cent.hp'),143);
 assert.equal(run("combatArmor(cent,'m')"),3);
 assert.equal(run("combatArmor(cent,'p')"),3);
 assert.equal(run("unitSight(cent)"),5);
 assert.equal(run("unitName(cent.k,0)"),'Elite Centurion');
 assert.equal(run('attackReload(militia)'),2/1.2);
 assert.equal(run('unitSpeed(militia)'),.9*1.15);
 assert.equal(run('attackReload(leg)'),2/1.2,'the Elite radius reaches a Legionary exactly 12 tiles away');
 assert.equal(run('unitSpeed(leg)'),.96*1.15);
 run('cent.hp=0;other.ld=castle');
 assert.equal(run('romanCenturionAura(militia)'),null);
 assert.equal(run('attackReload(militia)'),2);
});

test('Paid Ballistas improves Scorpion fire rate and Galley attack only, including the HUD',()=>{
 const run=game();
 run("globalThis.gal=addU(0,'gal',14,30);globalThis.dromon=addU(0,'dromon',14,34);globalThis.target=addU(1,'gal',20,30);globalThis.scor=addU(0,'scor',14,29)");
 const hit=kind=>run(`(()=>{target.hp=1000;dmgT(${kind},target);return 1000-target.hp})()`);
 const rates=['scor','gal','dromon'].map(kind=>run(`attackReload(${kind})`));
 const galley=hit('gal'),dromon=hit('dromon');
 run('S.civ[0]=0');
 assert.equal(hit('gal'),galley,'Romans have no passive Galley attack bonus');
 run('S.civ[0]=40;S.age[0]=1');
 assert.equal(run("research(castle,'ut40')"),false);
 run('S.age[0]=2');
 const bank=copy(run,'S.res[0]');
 assert.equal(run("research(castle,'ut40')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{...bank,w:bank.w-400,g:bank.g-300});
 assert.equal(run('castle.rs.t'),45);
 run('upB(castle,45)');
 assert.equal(run('attackReload(scor)'),rates[0]/1.33);
 assert.equal(run('attackReload(gal)'),rates[1]);
 assert.equal(run('attackReload(dromon)'),rates[2]);
 assert.equal(hit('gal'),galley+2);
 assert.equal(hit('dromon'),dromon);
 assert.match(run('stt(gal)'),/^Atk 6\+2 /);
 assert.doesNotMatch(run('stt(dromon)'),/\+2 /);
 run("target.hp=1000;S.pj=[];launchProjectile(dromon,target)");
 assert.equal(run('S.pj.length'),5);
 run("S.tech[1].ut40=1");
 assert.equal(run("attackReload({k:'scor',t:1})"),rates[0]);
});

test('Roman Scorpions use shorter live firing distance and share it through current diplomacy',()=>{
 const run=game();
 run("globalThis.scor=addU(0,'scor',20,30);globalThis.target=addU(1,'vil',21.5,30);scor.st=2;scor.o='a';scor.tg=target;upU(scor,1/30)");
 assert.equal(run('S.pj.length'),1,'a Roman Scorpion fires from 1.5 tiles');
 run('S.civ[0]=0;S.pj=[];scor.cd=0;scor.o="a";upU(scor,1/30)');
 assert.equal(run('S.pj.length'),0,'ordinary Scorpions need two tiles');
 run('S.civ[0]=40');
 assert.equal(run('attackMinimumRange(scor)'),1);
 assert.equal(run("attackMinimumRange({k:'scor',t:1})"),2);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run("attackMinimumRange({k:'scor',t:1})"),1);
 run("setDiplomacy(0,1,'enemy')");
 assert.equal(run("attackMinimumRange({k:'scor',t:1})"),2);
});

test('Comitatenses really improves training and unlocks a bounded on-cooldown charge',()=>{
 const run=game();
 run("globalThis.att=addU(0,'centurion',23,29);globalThis.target=addU(1,'mil',24,29);target.hp=500");
 const normalRate=run("trainRate(castle,'centurion')");
 const hit=()=>run("(()=>{target.hp=500;dmgT(att,target);return 500-target.hp})()");
 const normal=hit();
 const bank=copy(run,'S.res[0]');
 assert.equal(run("research(castle,'ut40p')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{...bank,f:bank.f-700,g:bank.g-800});
 assert.equal(run('castle.rs.t'),60);
 run('upB(castle,60);S.t=att.romanChargeReadyAt');
 for(const kind of ['mil','legionary','knight','centurion'])assert.equal(run(`trainRate(castle,'${kind}')`),1.5,kind);
 for(const kind of ['vil','spear','scor'])assert.equal(run(`trainRate(castle,'${kind}')`),1,kind);
 assert.ok(Math.abs(run("trainRate(castle,'centurion')")-normalRate*1.5)<1e-9);
 assert.equal(hit(),normal+5);
 const first=run('att.romanChargeReadyAt');
 assert.equal(first-run('S.t'),20);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run('att.romanChargeReadyAt+=1');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('att.romanChargeReadyAt-=1');
 assert.equal(hit(),normal,'charge cannot repeat before recharge');
 run('S.civ[0]=0;S.t=att.romanChargeReadyAt');
 assert.equal(hit(),normal,'foreign civilization cannot reuse Roman research');
});

test('Roman Villagers gather and construct faster but ordinary Villagers remain unchanged',()=>{
 const run=game();
 assert.ok(Math.abs(run("gm({k:'vil',t:0},{k:'w'})")/run("gm({k:'vil',t:1},{k:'w'})")-1.05)<1e-8);
 assert.equal(run("gm({k:'scout',t:0},{k:'w'})"),run("gm({k:'scout',t:1},{k:'w'})"));
});

test('current-build save keeps Roman Legionaries, Centurions, charged attack and researched effects',()=>{
 const run=game();
 run("globalThis.cent=addU(0,'centurion',23,29);globalThis.leg=addU(0,'legionary',25,29);leg.romanChargeReadyAt=55;S.tech[0].ut40=1;S.tech[0].ut40p=1;S.tech[0].legionaryUpgrade=1");
 assert.equal(run("saveG(false,'roman_current_build')"),true);
 run('S.civ[0]=0;S.us=[];S.bs=[];S.tech[0]={}');
 assert.equal(run("loadG(false,'roman_current_build')"),true);
 assert.equal(run('S.civ[0]'),40);
 assert.equal(run("S.us.some(u=>u.k==='centurion'&&u.t===0)"),true);
 assert.equal(run("S.us.some(u=>u.k==='legionary'&&u.romanChargeReadyAt===55)"),true);
 assert.equal(run('S.tech[0].ut40p'),1);
 assert.equal(run('S.tech[0].legionaryUpgrade'),1);
});
