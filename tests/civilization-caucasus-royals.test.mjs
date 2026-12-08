import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function game(civ){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.caucasusEval=code=>eval(code);',sandbox);
 const run=sandbox.caucasusEval;
 run("seedOv=411126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=["+civ+",0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.bar=addB(0,'bar',12,12,true);globalThis.castle=addB(0,'castle',23,12,true);globalThis.monastery=addB(0,'fchurch',35,12,true);globalThis.dock=addB(0,'dock',46,12,true)");
 return run;
}
test('Caucasus factions append stable IDs and faction-lock units and unique research',()=>{
 const a=game(41),g=game(42);
 assert.equal(a('CIV.length'),43);
 assert.equal(a('CIV[40].n'),'Romans');
 assert.equal(a('CIV[41].uu'),'composite');
 assert.equal(g('CIV[42].uu'),'monaspa');
 assert.equal(a("trOf(castle).includes('composite')"),true);
 assert.equal(a("trOf(monastery).includes('warpriest')"),true);
 assert.equal(a("trOf({k:'monastery',t:1}).includes('warpriest')"),false);
 assert.equal(g("trOf(castle).includes('monaspa')"),true);
 for(const [run,n] of [[a,41],[g,42]])for(const k of ['ut'+n,'ut'+n+'p',n===41?'eliteComposite':'eliteMonaspa']){
  assert.equal(run("rsOf(castle).includes('"+k+"')"),true);
  assert.equal(run("rsOf({k:'castle',t:1}).includes('"+k+"')"),false);
 }
});
test('Armenian infantry researches an age earlier, except Man-at-Arms',()=>{
 const run=game(41);
 assert.equal(run("researchEffectiveAge(bar,'longs')"),1);
 assert.equal(run("researchEffectiveAge(bar,'pike')"),1);
 assert.equal(run("researchEffectiveAge(bar,'champ')"),2);
 assert.equal(run("researchEffectiveAge(bar,'man')"),1);
 assert.equal(run("researchEffectiveAge({k:'bar',t:1},'longs')"),2);
});
test('Composite Bowman arrows pierce land-unit armour and respect siege and naval armour',()=>{
 const run=game(41);
 run("globalThis.enemy=addU(1,'knight',28,30);S.tech[1].armC=1;S.tech[1].armC2=1;S.tech[1].armC3=1;globalThis.bow=addU(0,'composite',23,30);globalThis.ram=addU(1,'ram',29,30);globalThis.ship=addU(1,'gal',29,32);globalThis.spear=addU(1,'spear',27,30)");
 const hit=unit=>run(`(()=>{${unit}.hp=500;dmgT(bow,${unit});return 500-${unit}.hp})()`);
 assert.equal(hit('enemy'),4);
 assert.equal(hit('spear'),6);
 assert.equal(hit('ram'),1);
 assert.equal(hit('ship'),Math.max(1,4-run("combatArmor(ship,'p')")));
 run('S.civ[0]=0');
 assert.equal(hit('enemy'),1);
});

test('Paid Composite Bowman Castle training and Elite research apply to living and new units',()=>{
 const run=game(41);
 run("globalThis.bow=addU(0,'composite',23,30);bow.hp-=7");
 assert.equal(run('mhp(bow)'),40);
 assert.equal(run('attackRange(bow)'),4);
 assert.equal(run('unitSight(bow)'),7);
 assert.equal(run('attackReload(bow)'),2);
 assert.equal(run('unitSpeed(bow)'),.96);
 assert.equal(run("train(castle,'composite')"),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(castle.q[0])')),{k:'composite',t:12,paidCost:{w:35,g:45}});
 assert.equal(run('cancelQ(castle)'),true);
 const bank=JSON.parse(run('JSON.stringify(S.res[0])'));
 assert.equal(run("research(castle,'eliteComposite')"),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{...bank,w:bank.w-600,g:bank.g-500});
 assert.equal(run('castle.rs.t'),45);
 run('upB(castle,45)');
 assert.equal(run('mhp(bow)'),50);
 assert.equal(run('bow.hp'),43);
 assert.equal(run("combatArmor(bow,'m')"),2);
 assert.equal(run("combatArmor(bow,'p')"),0);
 assert.equal(run("researchedUnitAttackBonus('composite',0,S.tech[0])"),0);
 assert.equal(run("train(castle,'composite')"),true);
 assert.equal(run('castle.q[0].t'),10);
 run('upB(castle,10)');
 assert.equal(run("S.us.filter(u=>u.k==='composite').at(-1).hp"),50);
});

test('Warrior Priests heal one idle target, and paid Fereters doubles the rate',()=>{
 const run=game(41);
 run("globalThis.priest=addU(0,'warpriest',21,28);priest.st=4;globalThis.near=addU(0,'mil',22,28);globalThis.far=addU(1,'mil',25,28);globalThis.ram=addU(0,'ram',21,29);near.hp=10;far.hp=10;ram.hp=10;setDiplomacy(0,1,'ally')");
 assert.equal(run('unitSpeed(priest)'),.85);
 assert.equal(run('unitSight(priest)'),5,'the team bonus adds two to base sight');
 assert.equal(run("combatArmor(priest,'p')"),1);
 assert.equal(run("research(monastery,'sanctity')"),true);
 run('upB(monastery,TE.sanctity.t)');
 assert.equal(run('priest.hp'),95);
 run('upU(priest,1)');
 assert.equal(run('near.hp'),12);
 assert.equal(run('far.hp'),10);
 assert.equal(run('ram.hp'),10);
 assert.equal(run("research(castle,'ut41p')"),true);
 run("upB(castle,TE.ut41p.t);near.hp=mhp(near);upU(priest,1)");
 assert.equal(run('priest.hp'),125);
 assert.equal(run('far.hp'),14,'allied troops at exactly four tiles can be healed');
 run("priest.o='m';priest.p=[[23,28]];upU(priest,1)");
 assert.equal(run('far.hp'),14);
 run('S.civ[0]=0;priest.o="i";upU(priest,1)');
 assert.equal(run('far.hp'),14);
});

test('Fereters preserves wounds and applies to the full infantry roster, aside from spears',()=>{
 const run=game(41);
 run("globalThis.own=addU(0,'mil',21,28);own.hp-=6;globalThis.condottiero=addU(0,'condottiero',24,28);globalThis.spear=addU(0,'spear',22,28);globalThis.foreign=addU(1,'mil',23,28)");
 const before=run('own.hp'),spear=run('spear.hp'),foreign=run('foreign.hp'),imported=run('condottiero.hp');
 const bank=JSON.parse(run('JSON.stringify(S.res[0])'));
 assert.equal(run("research(castle,'ut41p')"),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{...bank,f:bank.f-550,g:bank.g-400});
 assert.equal(run('castle.rs.t'),45);
 run("upB(castle,45)");
 assert.equal(run('own.hp'),before+30);
 assert.equal(run('mhp(own)-own.hp'),6);
 assert.equal(run('condottiero.hp'),imported+30);
 assert.equal(run('spear.hp'),spear);
 assert.equal(run('foreign.hp'),foreign);
 assert.equal(run("addU(0,'mil',20,30).hp"),run('mhp(own)'));
});

test('Cilician Fleet grants Armenian Galley range only to its researching team',()=>{
 const run=game(41);
 const before=run("attackRange({k:'gal',t:0})");
 run("S.tech[0].ut41=1");
 assert.equal(run("attackRange({k:'gal',t:0})"),before+1);
 assert.equal(run("attackRange({k:'gal',t:1})"),before);
});
test('Monaspa proximity attack bonus requires a living nearby friendly Knight',()=>{
 const run=game(42);
 run("globalThis.monaspa=addU(0,'monaspa',23,29);globalThis.enemy=addU(1,'mil',25,29);enemy.hp=500;globalThis.knight=addU(0,'knight',24,29)");
 const hit=()=>run("(()=>{enemy.hp=500;dmgT(monaspa,enemy);return 500-enemy.hp})()");
 const group=hit();
 run("knight.hp=0");
 assert.equal(group-hit(),1);
 run("S.civ[0]=0;knight.hp=100");
 assert.equal(hit(),group-1);
});
test('Georgian mounted regeneration by Imperial Age does not affect infantry',()=>{
 const run=game(42);
 run("globalThis.rider=addU(0,'monaspa',21,28);globalThis.foot=addU(0,'mil',22,28);rider.hp=50;foot.hp=10;S.age[0]=3");
 run("upU(rider,1)");
 assert.ok(Math.abs(run("rider.hp")-(50+14/60))<1e-8);
 run("upU(foot,1)");
 assert.equal(run("foot.hp"),10);
});
test('Aznauri discounts living and queued Georgian cavalry population by twenty percent',()=>{
 const run=game(42);
 run("globalThis.a=addU(0,'monaspa',21,28);globalThis.b=addU(0,'mil',22,28);castle.q=[{k:'monaspa',t:20,paidCost:{f:65,g:45}}]");
 assert.equal(run('livePopulation(0)'),2);
 assert.equal(run('popOf(0)'),3);
 run("S.tech[0].ut42p=1");
 assert.ok(Math.abs(run('livePopulation(0)')-1.8)<1e-9);
 assert.ok(Math.abs(run('popOf(0)')-2.6)<1e-9);
});
test('Svan Towers adds defensive attack without leaking to another team',()=>{
 const run=game(42);
 run("globalThis.defender=addU(1,'mil',21,28);defender.hp=500");
 const hit=()=>run("(()=>{defender.hp=500;dmgT({k:'cs',t:0},defender);return 500-defender.hp})()");
 const before=hit();
 run("S.tech[0].ut42=1");
 assert.equal(hit(),before+2);
});
