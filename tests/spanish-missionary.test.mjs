import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
function fixture(){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 const network=['network-sync','network-commands','network-unit-projection'].map(n=>readFileSync(new URL('../js/'+n+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInContext(source+'\n'+network+`;civ=14;aiCiv=0;kingdoms=2;startAge=3;startRes=5;seedOv=963;start();S.humanTeams=[0,1];S.ex.fill(1);S.vs.fill(1);
 globalThis.run=code=>eval(code);globalThis.act=(order,t=0)=>CK_GAME_COMMANDS.execute(order,t,1);`,sandbox);return sandbox;
}
test('Spanish mounted religious unit is a real paid Monastery recruit; wrong faction/age rejected',()=>{
 const c=fixture(),r=c.run;
 r("globalThis.home=addB(0,'monastery',20,49,true);globalThis.other=addB(1,'monastery',50,19,true);globalThis.stock={...S.res[0]};addB(0,'house',24,49,true)");
 assert.ok(r("trOf(home).includes('missionary')"));assert.equal(r("trOf(other).includes('missionary')"),false);
 r("S.age[0]=1");assert.equal(r("train(home,'missionary')"),false);r("S.age[0]=2");assert.equal(r("train(home,'missionary')"),true);
 assert.equal(r('stock.f-S.res[0].f'),30);assert.equal(r('stock.g-S.res[0].g'),100);
 r("upB(home,U.missionary.t+1);globalThis.m=aliveUnits(0,'missionary')[0]");
 assert.ok(r('isMountedUnit(m.k)'));assert.equal(r('m.hp'),30);
 assert.ok(r('unitSpeed(m)>U.mon.sp'));assert.equal(r('conversionRange(m,null)'),7);
 r("globalThis.st=addB(0,'stable',26,49,true);globalThis.smith=addB(0,'smith',30,49,true);m.hp-=5");
 assert.equal(r("research(st,'blood')"),true);r('upB(st,TE.blood.t+1)');
 assert.equal(r('m.hp'),45);assert.equal(r("research(home,'sanctity')"),true);r('upB(home,TE.sanctity.t+1)');
 assert.equal(r('m.hp'),60);assert.equal(r("unitMaxHealth('missionary',0)"),65);
 assert.equal(r("research(smith,'armC')"),true);r("upB(smith,TE.armC.t+1)");
 assert.equal(r("combatArmor(m,'m')"),1);
});
test('Missionary converts with faith, heals, and gains real Inquisition range and carriage slowdown',()=>{
 const c=fixture(),r=c.run;
 r("globalThis.m=addU(0,'missionary',20,20);globalThis.e=addU(1,'mil',23,20);globalThis.friend=addU(0,'knight',21,22);friend.hp-=12;globalThis.fhp=friend.hp;globalThis.fort=addB(0,'castle',22,49,true)");
 r('upU(m,DT)');assert.ok(r('friend.hp>fhp'));
 assert.equal(r("research(fort,'ut14p')"),true);r('upB(fort,TE.ut14p.t+1)');
 assert.equal(r('conversionRange(m,e)'),8);
 assert.equal(c.act({type:'convert',entities:[r('m.netId')],target:r('e.netId')}),true);
 r("S.r=()=>0;for(let i=0;i<180;i++)upU(m,DT)");
 assert.equal(r('e.t'),0);assert.ok(r('m.faith<5'));
 r("m.faith=100;globalThis.relic={rl:1,x:20,y:20,c:m,m:null};S.rel.push(relic);m.rel=relic;globalThis.base=U.missionary.sp");
 assert.ok(r('canCarryRelics(m)'));assert.ok(Math.abs(r('unitSpeed(m)')-r('base*.9/1.1'))<1e-8);
 assert.equal(r("beginConversion([m],addU(1,'mil',22,20))"),false);
 assert.equal(r("saveG(false,'missionary-relic')&&loadG(false,'missionary-relic')"),true);
 assert.ok(r("S.us.find(u=>u.k==='missionary').rel"));
});
test('AI and projected authority expose the missionary as religious support, not an ordinary attacker',()=>{
 const c=fixture(),r=c.run;
 r("globalThis.m=addU(0,'missionary',20,20);globalThis.e=addU(1,'mil',23,20)");
 assert.ok(r("CK_GAME_COMMANDS.unitOptions(S,0,m).some(x=>x.type==='convert')"));
 assert.equal(r('CK_GAME_COMMANDS.militaryUnit(m)'),false);
 assert.equal(r('canQueueMarchWaypoint(m)'),false);r('S.sel=[m]');assert.equal(r('patrol(26,26,false)'),false);
 r("globalThis.en=addU(1,'missionary',24,20);globalThis.own=addU(0,'mil',25,20);aiAssignMonkConversions([en],[own])");
 assert.equal(r('en.o'),'v');assert.equal(r('en.tg===own'),true);
 r("en.o='i';en.tg=null;en.sc=0;en.faith=100;upU(en,DT)");assert.equal(r('en.o'),'v');
 assert.equal(c.act({type:'attack',entities:[r('m.netId')],target:r('e.netId')}),false);
});

test('Spanish Conquistador and paid Elite use pinned source combat and training values',()=>{
 const c=fixture(),r=c.run;
 r("globalThis.fort=addB(0,'castle',21,49,true);globalThis.conq=addU(0,'conq',21,20);globalThis.before={...S.res[0]};addB(0,'house',26,49,true)");
 assert.equal(r("train(fort,'conq')"),true);
 assert.equal(r('before.f-S.res[0].f'),75);assert.equal(r('before.g-S.res[0].g'),60);
 assert.equal(r('fort.q[0].t'),26);assert.equal(r('mhp(conq)'),55);
 assert.equal(r('attackRange(conq)'),6);assert.equal(r('attackReload(conq)'),2.9/1.18);
 assert.equal(r('rangedAccuracy(conq)'),.65);assert.equal(r("combatArmor(conq,'m')"),2);assert.equal(r("combatArmor(conq,'p')"),1);
 assert.equal(r('unitSight(conq)'),8);r("upB(fort,27);conq.hp-=5;globalThis.eliteStock={...S.res[0]}");
 assert.equal(r("research(fort,'eliteConquistador')"),true);
 assert.equal(r('eliteStock.f-S.res[0].f'),900);assert.equal(r('eliteStock.g-S.res[0].g'),600);
 r("upB(fort,61)");
 assert.equal(r('conq.hp'),65);assert.equal(r('mhp(conq)'),70);
 assert.equal(r("researchedUnitAttackBonus('conq',0,S.tech[0])"),3);
 assert.equal(r('unitTrainingWork(conq.k,0)'),24);assert.equal(r('rangedAccuracy(conq)'),.7);
 assert.equal(r('unitSight(conq)'),9);assert.equal(r("combatArmor(conq,'p')"),2);
 assert.equal(r("TE.ut14p.t"),40);
});
test('Spanish Cannon Galleons use paid Ballistics predictive aim rather than homing or foreign bonuses',()=>{
 const c=fixture(),r=c.run;
 r("globalThis.gun=addU(0,'cgal',20,20);globalThis.target=addU(1,'gal',28,20);target.p=[[28,30]];globalThis.uni=addB(0,'univ',20,49,true);S.tech[0].ballistics=0");
 assert.equal(r('projectileAim(gun,target).ty'),20);
 assert.equal(r("research(uni,'ballistics')"),true);
 r("upB(uni,TE.ballistics.t+1)");
 assert.ok(r('projectileAim(gun,target).ty>20'));
 r("S.civ[0]=0");assert.equal(r('projectileAim(gun,target).ty'),20);
 r("S.civ[0]=14;target.p=[]");assert.equal(r('projectileAim(gun,target).ty'),20);
});
