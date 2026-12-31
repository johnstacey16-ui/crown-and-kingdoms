import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const ALLOWED=new Set([2,3,4,8,9,13,22,23,39,43,52]);
function fixture(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 const network=['network-sync','network-commands'].map(k=>
  readFileSync(new URL('../js/'+k+'.js',import.meta.url),'utf8')).join('\n');
 const setup=[
  "seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;startArmy=0;start();snd=0;",
  "S.civ=[8,0];S.us=[];S.bs=[];S.nodes=[];S.rel=[];",
  "S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);",
  "S.age=[3,3];S.tech=[{},{}];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));",
  "globalThis.stables=[addB(0,'stable',16,16,true),addB(1,'stable',28,16,true)];",
  "globalThis.runRegion=code=>eval(code);"
 ].join('\n');
 vm.runInContext(source+'\n'+network+'\n'+setup,sandbox,{timeout:15000});
 return code=>sandbox.runRegion(code);
}

test('regional Camel Stable training enforces all civilization IDs without billing rejection',()=>{
 const run=fixture();
 for(let i=0;i<run('MEDIEVAL_CIV_COUNT');i++){
  run("S.civ[0]="+i+";stables[0].q=[];S.res[0]={f:10000,w:10000,g:10000,s:10000}");
  const expected=ALLOWED.has(i);
  assert.equal(run("trOf(stables[0]).includes('camel')"),expected,'civilization '+i);
  assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,stables[0]).some(x=>x.type==='train'&&x.value==='camel')"),expected);
  const before=run('JSON.stringify(S.res[0])');
  assert.equal(run("train(stables[0],'camel')"),expected,'direct training civilization '+i);
  if(expected)assert.notEqual(run('JSON.stringify(S.res[0])'),before);
  else{
   assert.equal(run('JSON.stringify(S.res[0])'),before);
   assert.equal(run('stables[0].q.length'),0);
  }
 }
});

test('authenticated host refuses out-of-region Camel commands but accepts eligible host',()=>{
 const run=fixture();
 run("globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})");
 const packet=(team,seq,id)=>({v:run('CK_SIM_SYNC.VERSION'),sid:team?'guest':'host',team,seq,frame:6,
  order:{type:'train',entities:[id],value:'camel'}});
 const hostId=run('stables[0].netId'),guestId=run('stables[1].netId');
 const before=JSON.parse(run('JSON.stringify(S.res)'));
 for(const p of [packet(0,1,hostId),packet(1,1,guestId)]){
  assert.equal(run('host.receive('+JSON.stringify(p)+','+JSON.stringify(p.sid)+',2).ok'),true);
 }
 const outcomes=JSON.parse(run('JSON.stringify(host.applyFrame(6))'));
 assert.equal(outcomes.length,2);
 assert.equal(outcomes.filter(x=>x.ok).length,1);
 assert.equal(run("stables[0].q[0].k"),'camel');
 assert.equal(run('stables[1].q.length'),0);
 const after=JSON.parse(run('JSON.stringify(S.res)'));
 assert.notDeepEqual(after[0],before[0]);
 assert.deepEqual(after[1],before[1]);
});

test('historical saved Camel queues survive eligibility changes; new disallowed queues do not',()=>{
 const run=fixture();
 run("S.civ=[0,8];stables[0].q=[{k:'camel',t:12}];slot=0");
 assert.equal(run('saveG()'),true);
 assert.equal(run('loadG()'),true);
 assert.equal(run("S.bs.some(b=>b.t===0&&b.k==='stable'&&b.q.some(q=>q.k==='camel'))"),true);
 assert.equal(run("train(S.bs.find(b=>b.t===0&&b.k==='stable'),'camel')"),false);
});

test('regional trainability has one kingdom owner, not an engine duplicate',()=>{
 const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
 const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8');
 assert.match(kingdom,/function regionalTrainables\(/);
 assert.match(kingdom,/const trOf=\(b,civs=S\?\.civ,techs=S\?\.tech,ages=S\?\.age,dip=S\?\.dip\)=>/);
 assert.doesNotMatch(engine,/function regionalTrainables\(/);
 assert.doesNotMatch(engine,/const trOf=/);
});

function berbers(){
 const run=fixture();
 run(`S.civ=[43,0];S.el.fill(0);popLimit=200;
  globalThis.castle=addB(0,'castle',15,30,true);
  globalThis.foreign=addB(1,'castle',40,30,true);
  globalThis.order=(type,value)=>CK_GAME_COMMANDS.execute({type,value,entities:[castle.netId]},0,2)`);
 return run;
}

test('Berber Stable discounts follow age, charge the shown price and preserve refunds',()=>{
 const run=berbers();
 assert.equal(run("CIV[43].n"),'Berbers');
 assert.equal(run("trOf({k:'rng',t:0}).includes('cavarch')"),true);
 assert.equal(run("unitTrainingCost(0,'scout',[43,0],S.tech,[1,1]).f"),80);
 for(const [age,food,gold] of [[2,47,51],[3,44,48]]){
  run('S.age[0]='+age);
  assert.deepEqual(JSON.parse(run("JSON.stringify(CK_GAME_COMMANDS.buildingOptions(S,0,stables[0]).find(o=>o.value==='camel').cost)")),{f:food,g:gold});
  assert.equal(run("train(stables[0],'camel')"),true);
  assert.equal(run('S.res[0].f'),10000-food);
  assert.equal(run('S.res[0].g'),10000-gold);
  run('S.age[0]=3');
  assert.equal(run('cancelQ(stables[0])'),true);
  assert.equal(run('S.res[0].f+S.res[0].g'),20000);
 }
});

test('Camel Archers counter mounted archers and keep the paid Elite rank through reload',()=>{
 const run=berbers();
 assert.equal(run("train(foreign,'camelArcher')"),false);
 run('S.age[0]=2');
 assert.equal(run("order('research','eliteCamelArcher')"),false);
 assert.equal(run("order('train','camelArcher')"),true);
 assert.equal(run('castle.q[0].t'),21);
 assert.equal(run('S.res[0].w'),9950);
 assert.equal(run('S.res[0].g'),9940);
 run(`upB(castle,21);globalThis.rider=S.us.find(u=>u.k==='camelArcher');
  globalThis.target=addU(1,'cavarch',22,32);
  globalThis.shot=()=>{target.hp=500;dmgT(rider,target);return 500-target.hp};
  S.age[0]=3`);
 assert.equal(run('rider.hp'),55);
 assert.equal(run("combatArmor(rider,'m')"),0);
 assert.equal(run("shot()+combatArmor(target,'p')"),11);
 run('rider.hp-=7');
 assert.equal(run("order('research','eliteCamelArcher')"),true);
 assert.equal(run('S.res[0].w'),8950);
 assert.equal(run('S.res[0].g'),9440);
 run('upB(castle,44)');
 assert.equal(run('rider.hp'),48);
 run('upB(castle,1)');
 assert.equal(run("shot()+combatArmor(target,'p')"),14);
 assert.equal(run("saveG(false,'berber-rank')&&loadG(false,'berber-rank')"),true);
 run("rider=S.us.find(u=>u.k==='camelArcher')");
 assert.equal(run('rider.hp'),58);
 assert.equal(run('mhp(rider)'),65);
 assert.equal(run("combatArmor(rider,'m')"),1);
 assert.equal(run("unitName(rider.k,0)"),'Elite Camel Archer');
});

test('Kasbah accelerates own and allied Castle queues only after research and while allied',()=>{
 const run=berbers();
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run("order('research','ut43')"),true);
 run('upB(castle,39)');
 assert.equal(run("trainRate(foreign,'axe')"),1);
 run('upB(castle,1)');
 assert.equal(run("trainRate(castle,'camelArcher')"),1.25);
 assert.equal(run("train(foreign,'axe')"),true);
 const duration=run('foreign.q[0].t');
 run('upB(foreign,4)');
 assert.equal(run('foreign.q[0].t'),duration-5);
 run("setDiplomacy(0,1,'neutral');upB(foreign,4)");
 assert.equal(run('foreign.q[0].t'),duration-9);
 assert.equal(run("trainRate(stables[0],'camel')"),1);
 assert.equal(run("order('research','ut43p')"),true);
 run('upB(castle,4)');
 assert.equal(run('castle.rs.t'),35);
});

test('Maghrebi Camels heals both Berber camel lines but excludes Knights and foreign riders',()=>{
 const run=berbers();
 run(`globalThis.riders=['camel','camelArcher','knight','camel'].map((k,i)=>addU(+(i===3),k,20+5*i,25));
  for(const u of riders)u.hp=20`);
 assert.equal(run("order('research','ut43p')"),true);
 run('upB(castle,39);for(const u of riders)upU(u,1)');
 assert.ok(run('riders.every(u=>u.hp===20)'));
 run('upB(castle,1);for(const u of riders)upU(u,1)');
 assert.deepEqual(JSON.parse(run('JSON.stringify(riders.map(u=>u.hp))')),[20.25,20.25,20,20]);
});

test('Berber Villagers accelerate at Feudal and the naval bonus excludes land troops',()=>{
 const run=berbers();
 run("globalThis.relativeSpeed=(k,t=0)=>unitSpeed({k,t,x:20,y:20})/(burmeseWarshipProfile(k,t)?.speed??U[k].sp)");
 for(const age of [0,1,2,3]){
  run('S.age[0]='+age);
  for(const [kind,expected] of [['vil',age?1.1:1.05],['gal',1.1],['fish',1.1],['knight',1]]){
   assert.ok(Math.abs(run("relativeSpeed('"+kind+"')")-expected)<1e-9,kind+' age '+age);
   assert.equal(run("relativeSpeed('"+kind+"',1)"),1);
  }
 }
});

function genitourGame(){
 const run=fixture();
 run(`S.civ=[0,43];S.el.fill(0);popLimit=200;
  globalThis.range=addB(0,'rng',22,27,true);
  globalThis.berberRange=addB(1,'rng',40,27,true);
  globalThis.send=(value,team=0)=>CK_GAME_COMMANDS.execute({
   type:value==='genitour'?'train':'research',entities:[range.netId],value
  },team,2);
  globalThis.optionFor=(value,world=S)=>CK_GAME_COMMANDS.buildingOptions(world,0,range).find(o=>o.value===value);
  globalThis.preview=rel=>({...S,dip:[['self',rel],[rel,'self']]})`);
 return run;
}

test('Genitour host orders use current alliances, age and resources while previews use supplied diplomacy',()=>{
 const run=genitourGame();
 assert.equal(run("trOf(berberRange).includes('genitour')"),true);
 assert.equal(run("rsOf(berberRange).includes('eliteGenitour')"),true);
 for(const key of ['genitour','eliteGenitour']){
  assert.equal(run(`optionFor('${key}')`),undefined);
  assert.ok(run(`optionFor('${key}',preview('ally'))`));
  assert.equal(run(`send('${key}')`),false);
 }
 run("setDiplomacy(0,1,'ally');S.age[0]=1");
 assert.equal(run("optionFor('genitour',preview('enemy'))"),undefined);
 assert.equal(run("send('genitour')"),false);
 run('S.age[0]=2');
 assert.equal(run("send('eliteGenitour')"),false);
 assert.equal(run("send('genitour',1)"),false);
 assert.deepEqual(JSON.parse(run("JSON.stringify(optionFor('genitour').cost)")),{f:40,w:35});
 run('S.res[0].w=34');
 assert.equal(run("send('genitour')"),false);
 assert.equal(run('S.res[0].f'),10000);
 run('S.res[0].w=35');
 assert.equal(run("send('genitour')"),true);
 assert.equal(run('range.q[0].t'),25);
 assert.equal(run('S.res[0].w'),0);
 assert.equal(run('S.res[0].f'),9960);
 run("setDiplomacy(0,1,'neutral');S.res[0].w=10000;upB(range,25)");
 assert.equal(run("S.us.find(u=>u.k==='genitour').hp"),60);
 assert.equal(run("send('genitour')"),false);
});

test('Paid Genitour research survives a broken alliance and reload without reopening new orders',()=>{
 const run=genitourGame();
 run(`setDiplomacy(0,1,'ally');globalThis.rider=addU(0,'genitour',26,32);rider.hp-=7`);
 assert.equal(run("send('eliteGenitour')"),true);
 assert.equal(run('S.res[0].f'),9500);
 assert.equal(run('S.res[0].w'),9550);
 assert.equal(run('range.rs.t'),60);
 run("setDiplomacy(0,1,'enemy');upB(range,59)");
 assert.equal(run('rider.hp'),53);
 assert.equal(run("saveG(false,'genitour-rank')&&loadG(false,'genitour-rank')"),true);
 run(`range=S.bs.find(b=>b.t===0&&b.k==='rng');rider=S.us.find(u=>u.k==='genitour');upB(range,1)`);
 assert.equal(run('rider.hp'),59);
 assert.equal(run('mhp(rider)'),66);
 assert.equal(run('unitSight(rider)'),6);
 assert.equal(run("unitName('genitour',0)"),'Elite Genitour');
 assert.equal(run("send('genitour')"),false);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run("send('eliteGenitour')"),false);
 assert.equal(run("send('genitour')"),true);
 assert.equal(run('range.q[0].t'),23);
 run('upB(range,23)');
 assert.equal(run("S.us.find(u=>u.k==='genitour'&&u!==rider).hp"),66);
});

test('Genitour counter damage follows its own rank and keeps the minimum shooting distance',()=>{
 const run=genitourGame();
 run(`globalThis.rider=addU(1,'genitour',25,32);
  globalThis.targets=['arc','spear','cavarch','mamel','mil'].map((k,i)=>addU(0,k,28,30+i));
  globalThis.shots=()=>targets.map(target=>{
   target.hp=500;dmgT(rider,target);return 500-target.hp+combatArmor(target,'p')
  })`);
 assert.equal(run('unitSight(rider)'),5);
 assert.equal(run('attackMinimumRange(rider)'),1);
 assert.equal(run('attackRange(rider)'),4);
 assert.equal(run("combatArmor(rider,'p')"),4);
 run('S.tech[0].elsk=1');
 assert.equal(run("skirmisherBonus({k:'skirm',t:0},rider)"),2);
 // Mounted archers take the archer bonus plus the Elite mounted bonus.
 assert.deepEqual(JSON.parse(run('JSON.stringify(shots())')),[7,6,7,5,3]);
 assert.equal(run("research(berberRange,'eliteGenitour')"),true);
 run('upB(berberRange,60)');
 assert.equal(run('unitSight(rider)'),6);
 assert.equal(run('attackMinimumRange(rider)'),1);
 assert.equal(run("skirmisherBonus({k:'skirm',t:0},rider)"),1);
 assert.deepEqual(JSON.parse(run('JSON.stringify(shots())')),[9,7,11,6,4]);
});
