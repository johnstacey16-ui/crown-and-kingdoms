import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const commandUi=readFileSync(new URL('../js/ui-commands.js',import.meta.url),'utf8');
const unitStats=commandUi.slice(commandUi.indexOf('function stt(a){'),commandUi.indexOf('// The radial renderer'));

function game(civ){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+unitStats+'\nglobalThis.caucasusEval=code=>eval(code);',sandbox);
 const run=sandbox.caucasusEval;
 run("seedOv=411126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=["+civ+",0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.bar=addB(0,'bar',12,12,true);globalThis.castle=addB(0,'castle',23,12,true);globalThis.monastery=addB(0,'fchurch',35,12,true);globalThis.dock=addB(0,'dock',46,12,true)");
 return run;
}
test('Caucasus factions append stable IDs and faction-lock units and unique research',()=>{
 const a=game(41),g=game(42);
 assert.equal(a('MEDIEVAL_CIV_COUNT'),56);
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
test('Monaspa formation counts groups of seven eligible neighbours within fifteen tiles',()=>{
 const run=game(42);
 run(`globalThis.monaspa=addU(0,'monaspa',23,29);
  globalThis.enemy=addU(1,'mil',25,29);enemy.hp=500;
  globalThis.addFormation=(count)=>Array.from({length:count},(_,i)=>addU(0,i%2?'knight':'monaspa',38,29));
  addFormation(6)`);
 const hit=()=>run("(()=>{enemy.hp=500;dmgT(monaspa,enemy);return 500-enemy.hp})()");
 const solo=hit();
 assert.equal(run('georgianMonaspaFormationBonus(monaspa)'),0);
 run(`globalThis.seventh=addU(0,'knight',38.1,29);
  addU(1,'knight',23,29);addU(0,'knight',23,29).hp=0;
  addU(0,'knight',23,29).ld=castle`);
 assert.equal(hit(),solo);
 run('seventh.x=38');
 assert.equal(hit(),solo+1);
 assert.match(run('stt(monaspa)'),/Atk 12\+1 /);
 run('addFormation(21)');
 assert.equal(hit(),solo+4);
 run('addFormation(7);S.tech[0].eliteMonaspa=1;S.tech[0].atkb={monaspa:2}');
 assert.equal(run('georgianMonaspaFormationBonus(monaspa)'),4);
 run('monaspa.t=1');
 assert.equal(run('georgianMonaspaFormationBonus(monaspa)'),0);
 run("for(let i=0;i<13;i++)addU(1,'knight',23,29)");
 assert.equal(run('georgianMonaspaFormationBonus(monaspa)'),2);
});
test('Georgian mounts regenerate by age including regular Scouts, Knights and ranged riders',()=>{
 const run=game(42);
 run(`globalThis.riders=['scout','knight','cavarch','monaspa'].map((k,i)=>addU(0,k,21+i,28));
  globalThis.foot=addU(0,'mil',21,30);globalThis.other=addU(1,'knight',44,30);
  foot.hp=10;other.hp=50`);
 for(const [age,rate] of [0,2,8,14].entries()){
  run(`S.age[0]=${age};for(const rider of riders){rider.hp=25;upU(rider,1)}`);
  assert.ok(run(`riders.every(rider=>Math.abs(rider.hp-(25+${rate}/60))<1e-8)`));
 }
 run(`riders[0].hp=mhp(riders[0])-.1;upU(riders[0],1);upU(foot,1);upU(other,1)`);
 assert.ok(run('riders[0].hp===mhp(riders[0])'));
 assert.equal(run('foot.hp'),10);
 assert.equal(run('other.hp'),50);
});
test('Retreat preserves passive regeneration without granting shelter healing',()=>{
 for(const [civ,kind,rate] of [[42,'knight',14/60],[0,'knight',0],[37,'batele',.5],[7,'bers',.5],[35,'vil',20/60]]){
  const run=game(civ);
  run(`globalThis.tc=addB(0,'tc',20,32,true);
   globalThis.unit=addU(0,'${kind}',19.5,33.5);
   unit.hp=10;unit.retreating=true;unit.retreatTarget=tc`);
  if(civ===37){
   run('upU(unit,1)');
   assert.equal(run('unit.hp'),10);
   run('S.tech[0].ut37=1');
  }
  run('upU(unit,1)');
  assert.ok(run('unit.retreating&&unit.retreatRestUntil>S.t'),kind);
  assert.ok(Math.abs(run('unit.hp')-(10+rate))<1e-8,kind);
 }
});
test('Aznauri research discounts living, garrisoned and queued Georgian mounts',()=>{
 const run=game(42);
 run(`for(const [i,k] of ['scout','knight','cavarch','monaspa','vil'].entries())addU(0,k,21+i,28);
  S.us.find(u=>u.k==='knight').ld=castle;
  addU(1,'scout',45,45);
  S.age[0]=2`);
 assert.equal(run(`research(castle,'ut42p')`),false);
 run('S.age[0]=3');
 const food=run('S.res[0].f'),gold=run('S.res[0].g');
 assert.equal(run(`research(castle,'ut42p')`),true);
 assert.equal(run('S.res[0].f'),food-550);
 assert.equal(run('S.res[0].g'),gold-250);
 run('upB(castle,44)');
 assert.equal(run('livePopulation(0)'),5);
 run('upB(castle,1)');
 assert.equal(run('livePopulation(0)'),4.2);
 assert.equal(run('livePopulation(1)'),1);
 assert.equal(run(`train(castle,'monaspa')`),true);
 assert.equal(run('popOf(0)'),5);
 assert.equal(run('cancelQ(castle)'),true);
 assert.equal(run('popOf(0)'),4.2);
});
test('Fractional housing is checked on queue reservation and again when a unit spawns',()=>{
 const run=game(42);
 run(`globalThis.tc=addB(0,'tc',45,22,true);S.tech[0].ut42p=1;popLimit=10;
  for(let i=0;i<10;i++)addU(0,i<4?'scout':'vil',20+i,34)`);
 assert.equal(run('popOf(0)'),9.2);
 const food=run('S.res[0].f');
 assert.equal(run(`train(tc,'vil')`),false);
 assert.equal(run('S.res[0].f'),food);
 assert.equal(run(`train(castle,'monaspa')`),true);
 assert.equal(run('popOf(0)'),10);
 assert.equal(run(`train(castle,'monaspa')`),false);
 assert.equal(run(`saveG(false,'aznauri-cap')&&loadG(false,'aznauri-cap')`),true);
 run(`globalThis.keep=S.bs.find(b=>b.k==='castle');
  globalThis.replacement=S.us.find(u=>u.k==='scout');replacement.k='vil';
  upB(keep,14)`);
 assert.equal(run('livePopulation(0)'),9.4);
 assert.equal(run('keep.q[0].t'),0);
 assert.equal(run('productionQueueWait(keep)?.label'),'Population limit');
 run(`replacement.k='scout';upB(keep,1)`);
 assert.equal(run('keep.q.length'),0);
 assert.equal(run('livePopulation(0)'),10);
});
test('Georgian starts receive one completed Mule Cart without a food deduction',()=>{
 const run=game(42);
 const start=(player,opponent)=>run(`seedOv=411126;startAge=0;startRes=0;startArmy=0;civ=${player};aiCiv=${opponent};start()`);
 start(42,0);
 assert.equal(run(`S.bs.filter(b=>b.k==='mule'&&b.done&&b.t===0).length`),1);
 assert.equal(run(`S.bs.filter(b=>b.k==='mule'&&b.t===1).length`),0);
 assert.equal(run('S.res[0].f'),200);
 run('applyStartingCivilizationBonuses(0)');
 assert.equal(run(`S.bs.filter(b=>b.k==='mule').length`),1);
 start(0,42);
 assert.equal(run(`S.bs.filter(b=>b.k==='mule'&&b.done&&b.t===1).length`),1);
 assert.equal(run('S.res[1].f'),200);
 assert.equal(run(`saveG(false,'georgian-start')&&loadG(false,'georgian-start')`),true);
 assert.equal(run(`S.bs.filter(b=>b.k==='mule'&&b.done&&b.t===1).length`),1);
});
test('Svan Towers adds defensive attack without leaking to another team',()=>{
 const run=game(42);
 run("globalThis.defender=addU(1,'mil',21,28);defender.hp=500");
 const hit=()=>run("(()=>{defender.hp=500;dmgT({k:'cs',t:0},defender);return 500-defender.hp})()");
 const before=hit();
 assert.equal(run('JSON.stringify(TE.ut42.cost)'),JSON.stringify({f:300,g:200}));
 assert.equal(run('TE.ut42.t'),45);
 assert.equal(run('TE.eliteMonaspa.t'),45);
 run("S.tech[0].ut42=1");
 assert.equal(hit(),before+2);
 run('S.civ[0]=0');
 assert.equal(hit(),before);
});
test('Only researched Georgian Watch Tower shots pierce and the marker survives a reload',()=>{
 const run=game(42);
 run(`globalThis.tower=addB(0,'tower',56,20,true);
  addU(1,'mil',61,21);
  upB(tower,.1)`);
 assert.equal(run('S.pj.length'),1);
 assert.equal(run('S.pj[0].a.svanPiercing'),undefined);
 run('S.tech[0].ut42=1;S.pj=[];tower.cd=0;upB(tower,.1)');
 assert.equal(run('S.pj[0].a.svanPiercing'),true);
 run(`addU(1,'mil',59,21);addU(1,'mil',62,21);addU(1,'mil',64,21);
  addU(1,'mil',62,22);addU(0,'mil',62,21)`);
 assert.equal(run("saveG(false,'svan-flight')&&loadG(false,'svan-flight')"),true);
 assert.equal(run('S.pj[0].a.svanPiercing'),true);
 run('pjs(10)');
 assert.equal(run(`S.us.filter(u=>u.hp<40).map(u=>u.x).join(',')`),'61,59,62');
 run(`S.pj=[];globalThis.church=S.bs.find(b=>b.k==='fchurch');
  S.rel.push({x:church.x,y:church.y,m:church});
  addU(1,'mil',church.x+3,church.y+1);upB(church,.1)`);
 assert.equal(run('S.pj.length'),1);
 assert.equal(run('S.pj[0].a.k'),'tw');
 assert.equal(run('S.pj[0].a.svanPiercing'),undefined);
});
