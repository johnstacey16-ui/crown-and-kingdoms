import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
const protocol=readFileSync(new URL('../js/network-sync.js',import.meta.url),'utf8');
const commandUi=readFileSync(new URL('../js/ui-commands.js',import.meta.url),'utf8');
function game(civ=1){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+protocol+'\n'+commandUi+'\nglobalThis.execTest=code=>eval(code);',sandbox);
 const run=sandbox.execTest;
 run("kingdoms=2;startAge=3;startRes=3;start();S.age=[3,3];S.civ=["+civ+",0];S.tech=[{},{}];S.res[0]={f:10000,w:10000,g:10000,s:10000};S.us=[];S.bs=[];S.pj=[];globalThis.castle={k:'castle',t:0,x:20,y:20,s:4,hp:1400,mh:1400,done:true,pr:60,q:[],rs:null,cd:999};S.bs.push(castle)");
 return run;
}
const cases=[[1,'ut1p','Warwolf',3],[4,'ut4p','Citadels',3],[8,'ut8p','Counterweights',3],[9,'ut9p','Artillery',3],[12,'ut12p','Double Crossbow',3],[14,'ut14p','Inquisition',2],[16,'ut16p','Druzhina',3],[21,'ut21p','Fabric Shields',3],[22,'ut22p','Torsion Engines',3],[23,'ut23p','Farimba',3]];
test('ten unique technologies have live Castle selectors, research payments, age gates and no foreign authorization',()=>{
 const run=game();
 for(const [id,key,label,requiredAge] of cases){
  run('S.civ[0]='+id+';S.tech[0]={};S.age[0]=1;castle.rs=null;castle.q=[];S.res[0]={f:10000,w:10000,g:10000,s:10000}');
  const d=JSON.parse(run('JSON.stringify(TE['+JSON.stringify(key)+'])'));
  assert.equal(d.n,label);
  assert.equal(d.age,requiredAge);
  assert.ok(d.t>0&&Object.keys(d.cost).length>0);
  assert.equal(run('rsOf(castle).includes('+JSON.stringify(key)+')'),true);
  assert.equal(run("rsOf({k:'castle',t:1}).includes("+JSON.stringify(key)+")"),false);
  const model=JSON.parse(run('JSON.stringify(technologyTreeModel(0,S))')).buildings.find(b=>b.id==='castle');
  assert.equal(model.research.find(t=>t.id===key)?.state,'locked');
  assert.equal(run('research(castle,'+JSON.stringify(key)+')'),false);
  run('S.age[0]='+requiredAge);
  assert.equal(run('research(castle,'+JSON.stringify(key)+')'),true);
  for(const [k,n] of Object.entries(d.cost))assert.equal(run('S.res[0]['+JSON.stringify(k)+']'),10000-n);
  assert.equal(run('S.tech[0]['+JSON.stringify(key)+']'),undefined,'tech applies at completion');
  run('upB(castle,'+(d.t+.1)+')');
  assert.equal(run('S.tech[0]['+JSON.stringify(key)+']'),1);
  assert.equal(run('research(castle,'+JSON.stringify(key)+')'),false);
 }
});
test('Persian Citadels modifies actual Castle arrow damage vs infantry and only that faction',()=>{
 const run=game(4);
 run("globalThis.enemy={k:'mil',t:1,x:10,y:10,hp:500,p:[]}");
 const fire=()=>run("(()=>{enemy.hp=500;dmgT({k:'cs',t:0},enemy);return 500-enemy.hp})()");
 const old=fire();
 run('S.tech[0].ut4p=1');
 assert.equal(fire(),old+7);
 run('S.civ[0]=1');
 assert.equal(fire(),old);
 run('S.civ[0]=4;enemy.k="knight"');
 assert.equal(fire(),run("U.cs.dmg")+4-run("combatArmor(enemy,'p')"));
});
test('Counterweights follows Mangonel tiers and improves Trebuchet damage against buildings',()=>{
 const run=game(8);
 run(`S.el.fill(0);
  globalThis.workshop=addB(0,'siege',24,23,true);
  globalThis.enemy=addU(1,'mil',31.5,25.5);
  globalThis.enemyHouse=addB(1,'house',32,29,true);
  globalThis.siege=addU(0,'mang',27.5,25.5);
  globalThis.siegeImpact=(attacker,victim)=>{
   victim.hp=500;S.pj=[];launchProjectile(attacker,victim);pjs(5);
   return 500-victim.hp;
  };`);
 const hit=(victim='enemy')=>run(`siegeImpact(siege,${victim})`);
 const mangonel=hit();
 assert.equal(run("research(castle,'ut8p')"),true);
 assert.equal(run('castle.rs.t'),50);
 run('upB(castle,49)');
 assert.equal(hit(),mangonel);
 run('upB(castle,1)');
 assert.equal(hit(),mangonel+2);
 assert.match(run('stt(siege)'),/Atk 14\+2/);
 for(const [key,expected] of [['onager',4],['siegeOnager',7]]){
  assert.equal(run(`research(workshop,'${key}')`),true);
  run(`upB(workshop,TE.${key}.t+1)`);
  const upgraded=hit();
  run('S.tech[0].ut8p=0');
  assert.equal(upgraded-hit(),expected,key);
  run('S.tech[0].ut8p=1');
 }
 assert.equal(run("saveG(false,'ck-counterweights')&&loadG(false,'ck-counterweights')"),true);
 run(`siege=S.us.find(u=>u.k==='mang');enemy=S.us.find(u=>u.k==='mil');
  enemyHouse=S.bs.find(b=>b.k==='house');`);
 assert.match(run('stt(siege)'),/Atk 14\+42/);
 run("siege=addU(0,'treb',27.5,25.5);siege.trebPacked=false;S.r=()=>0");
 const building=hit('enemyHouse'),troop=hit();
 assert.ok(troop>0,'compare direct impacts with the same accuracy roll');
 run('S.tech[0].ut8p=0');
 assert.equal(building-hit('enemyHouse'),6);
 assert.equal(troop,hit(),'Trebuchet damage against troops stays the same');
 run('S.civ[0]=0;S.tech[0].ut8p=1');
 assert.equal(building-hit('enemyHouse'),6,'foreign siege does not gain Counterweights');
});

test('Malian Farimba changes deterministic Stable attacks',()=>{
 const run=game(23);
 run("globalThis.enemy={k:'mil',t:1,x:10,y:10,hp:500,p:[]};globalThis.attacker={k:'knight',t:0,x:11,y:10}");
 const hit=()=>run("(()=>{enemy.hp=500;dmgT(attacker,enemy);return 500-enemy.hp})()");
 const knight=hit();
 run('S.tech[0].ut23p=1');
 assert.equal(hit(),knight+5);
 run('S.civ[0]=0');
 assert.equal(hit(),knight);
});
test('Turkish Artillery boosts live cannon ranges but not normal bows or foreign cannons',()=>{
 const run=game(9);
 const bomb=run("attackRange({k:'bomb',t:0})"),naval=run("attackRange({k:'cgal',t:0})");
 run('S.tech[0].ut9p=1');
 assert.equal(run("attackRange({k:'bomb',t:0})"),bomb+2);
 assert.equal(run("attackRange({k:'cgal',t:0})"),naval+2);
 assert.equal(run("attackRange({k:'bomb',t:1})"),bomb);
 assert.equal(run("attackRange({k:'arc',t:0})"),run("attackRange({k:'arc',t:1})"));
 run('S.civ[0]=1');
 assert.equal(run("attackRange({k:'bomb',t:0})"),bomb);
});
test('paid Double Crossbow gives Khmer Scorpions and Ballista Elephants a weaker second bolt',()=>{
 const run=game(12);
 run(`S.el.fill(0);globalThis.target=addU(1,'vil',28,24);
  globalThis.elephant=addU(0,'ballistaEle',24,24);
  globalThis.scorpion=addU(0,'scor',24,24);
  globalThis.targetHit=shooter=>{S.pj=[];target.hp=500;launchProjectile(shooter,target);pjs(1);return 500-target.hp}`);
 assert.equal(run('TE.ut12p.t'),40);
 const base={elephant:run('targetHit(elephant)'),scorpion:run('targetHit(scorpion)')};
 run('S.age[0]=2');assert.equal(run("research(castle,'ut12p')"),false);
 run('S.age[0]=3');assert.equal(run("research(castle,'ut12p')"),true);
 assert.equal(run('S.res[0].f'),9300);
 assert.equal(run('S.res[0].g'),9600);
 run('upB(castle,39.5);launchProjectile(elephant,target)');
 assert.equal(run('S.pj.length'),1,'the second bolt requires completed research');
 run('upB(castle,.5)');
 for(const unit of ['elephant','scorpion']){
  run(`S.pj=[];launchProjectile(${unit},target)`);
  assert.equal(run('S.pj.length'),2);
  assert.equal(run('S.pj[1].a.doubleCrossbowSecondary'),true);
  assert.notEqual(run('S.pj[0].ty'),run('S.pj[1].ty'));
  assert.equal(run(`targetHit(${unit})`),base[unit]+Math.floor(base[unit]/2));
 }
 run("S.pj=[];S.tech[1].ut12p=1;launchProjectile(addU(1,'scor',24,24),elephant)");
 assert.equal(run('S.pj.length'),1,'foreign research flags do not grant the secondary bolt');
 run('S.pj=[];target.hp=500;target.y=24;launchProjectile(elephant,target);S.pj=S.pj.slice(1);target.y=26;pjs(1)');
 assert.equal(run('target.hp'),500,'the fixed secondary bolt can miss');
});

test('Elite Ballista Elephant secondary bolts retain reduced line damage, identity and aim after reload',()=>{
 const run=game(12);
 run(`S.el.fill(0);globalThis.elephant=addU(0,'ballistaEle',24,24);
  globalThis.target=addU(1,'vil',28,24);target.hp=500;
  globalThis.lineTarget=addU(1,'vil',28.75,24.2);lineTarget.hp=500;
  globalThis.friend=addU(0,'vil',28.5,24.2);friend.hp=500;
  globalThis.offLine=addU(1,'vil',28.5,25);offLine.hp=500;
  research(castle,'eliteBallistaElephant');upB(castle,TE.eliteBallistaElephant.t);
  S.tech[0].ut12p=1;launchProjectile(elephant,target)`);
 assert.equal(run('S.tech[0].eliteBallistaElephant'),1);
 const hash=run('window.CK_SIM_SYNC.worldCheckpoint(S,6).hash');
 const snapshot=run('JSON.stringify(S.pj.map(({x,y,tx,ty,a})=>({x,y,tx,ty,a})))');
 run('delete S.pj[1].a.doubleCrossbowSecondary');
 assert.notEqual(run('window.CK_SIM_SYNC.worldCheckpoint(S,6).hash'),hash);
 run('S.pj[1].a.doubleCrossbowSecondary=true');
 assert.equal(run("saveG(false,'double-crossbow-flight')"),true);
 run("globalThis.original=localStorage.getItem('double-crossbow-flight')");
 for(const mutation of ["j.pj[1].a.doubleCrossbowSecondary='yes'","j.pj[1].a.k='arc'",
  "j.pj[1].aRef='u0'","j.civ[0]=1","j.tech[0].ut12p=0","j.pj[1].a.skirmisherSecondary=true"]){
  run("globalThis.j=JSON.parse(original);"+mutation+";localStorage.setItem('double-crossbow-bad',JSON.stringify(j));globalThis.live=S");
  assert.equal(run("loadG(false,'double-crossbow-bad')"),false,mutation);
  assert.equal(run('S===live'),true);
 }
 assert.equal(run("loadG(false,'double-crossbow-flight')"),true);
 assert.equal(run('JSON.stringify(S.pj.map(({x,y,tx,ty,a})=>({x,y,tx,ty,a})))'),snapshot);
 run('target=S.pj[1].t;lineTarget=S.us[2];friend=S.us[3];offLine=S.us[4];S.pj.shift();pjs(1)');
 assert.equal(run('target.hp'),495,'the restored Elite second bolt has half attack, rounded down');
 assert.equal(run('lineTarget.hp'),498,'the restored line hit has half ordinary line damage');
 assert.equal(run('friend.hp'),500);
 assert.equal(run('offLine.hp'),500);
});
function hulcheGame(){
 const run=game(20);
 run("S.g.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(1);S.vs.fill(1);S.tech[0].thumb=1;globalThis.shooter=addU(0,'skirm',24,24);globalThis.target=addU(1,'arc',27,24);target.hp=500");
 return run;
}
test('paid Hulche research adds a real weak javelin without the old Skirmisher/Plumed attack bonuses',()=>{
 const run=hulcheGame();
 run('launchProjectile(shooter,target)');assert.equal(run('S.pj.length'),1);
 run('S.pj=[];S.age[0]=1');assert.equal(run("research(castle,'ut20')"),false);
 run('S.age[0]=2;S.res[0]={f:0,w:0,g:0,s:0}');assert.equal(run("research(castle,'ut20')"),false);
 run('S.res[0]={f:10000,w:10000,g:10000,s:10000}');
 assert.equal(run("research(castle,'ut20')"),true);
 assert.equal(run('S.res[0].f'),10000-run('TE.ut20.cost.f'));
 run('launchProjectile(shooter,target)');assert.equal(run('S.pj.length'),1,'research must finish first');
 run('S.pj=[];upB(castle,TE.ut20.t+.1);launchProjectile(shooter,target)');
 assert.equal(run('S.pj.length'),2);
 assert.equal(run('S.pj.filter(p=>p.a.skirmisherSecondary===true).length'),1);
 assert.equal(run('S.tech[0].atkb?.skirm||0'),0);assert.equal(run('S.tech[0].atkb?.plumed||0'),0);
 const primary=run("(()=>{const hp=target.hp;dmgT(shooter,target);const dealt=hp-target.hp;target.hp=hp;return dealt})()");
 run('pjs(1)');assert.equal(run('target.hp'),500-primary-1);
 assert.equal(run('S.pj.length'),0);assert.equal(run("research(castle,'ut20')"),false);
});
test('Hulche excludes foreign, dead, loaded and synthetic shooters, and other ranged kinds',()=>{
 const run=hulcheGame();run('S.tech[0].ut20=1');
 for(const setup of["S.civ[0]=1", "shooter.hp=0", "shooter.ld=castle", "shooter.k='plumed'", "shooter.k='arc'"]){
  run("S.civ[0]=20;shooter.k='skirm';shooter.hp=30;shooter.ld=null;S.pj=[];"+setup+';launchProjectile(shooter,target)');
  assert.equal(run('S.pj.length'),1,setup);
 }
 run("S.civ[0]=20;S.pj=[];launchProjectile({k:'skirm',t:0,x:24,y:24},target)");assert.equal(run('S.pj.length'),1);
});
test('the extra javelin is capped against armour, keeps fixed aim, and cannot hit friendly or dead targets',()=>{
 const run=hulcheGame();run('S.tech[0].ut20=1;S.tech[0].atkR2=1;S.tech[0].atkb={skirm:100};S.tech[1].armR3=1;launchProjectile(shooter,target);S.pj=S.pj.filter(p=>p.a.skirmisherSecondary)');
 run('pjs(1)');assert.equal(run('target.hp'),499,'the secondary does not copy main-shot bonuses');
 run('S.pj=[];launchProjectile(shooter,target);S.pj=S.pj.filter(p=>p.a.skirmisherSecondary);target.y+=3;pjs(1)');assert.equal(run('target.hp'),499,'a moved target is missed');
 for(const setup of['target.t=0','target.hp=0']){
  run('target.t=1;target.hp=500;target.y=24;S.pj=[];launchProjectile(shooter,target);S.pj=S.pj.filter(p=>p.a.skirmisherSecondary);'+setup+';globalThis.hp=target.hp;pjs(1)');
  assert.equal(run('target.hp'),run('hp'));assert.equal(run('S.pj.length'),0);
 }
});
test('Hulche projectiles retain weak-shot identity across save/reload and influence peer checksums',()=>{
 const run=hulcheGame();run('S.tech[0].ut20=1;launchProjectile(shooter,target)');
 const hash=run('window.CK_SIM_SYNC.worldCheckpoint(S,6).hash');
 run('S.pj[1].a.skirmisherSecondary=false');assert.notEqual(run('window.CK_SIM_SYNC.worldCheckpoint(S,6).hash'),hash);
 run('S.pj[1].a.skirmisherSecondary=true');
 assert.equal(run("saveG(false,'hulche-flight')"),true);assert.equal(run("loadG(false,'hulche-flight')"),true);
 assert.equal(run('S.pj.filter(p=>p.a.skirmisherSecondary===true).length'),1);
 run('S.pj=S.pj.filter(p=>p.a.skirmisherSecondary);globalThis.restoredTarget=S.pj[0].t;restoredTarget.hp=500;pjs(1)');
 assert.equal(run('restoredTarget.hp'),499);
 run("S.pj=[];globalThis.newSkirm=addU(0,'skirm',24,24);launchProjectile(newSkirm,restoredTarget)");
 assert.equal(run('S.pj.length'),2,'new units retain the researched ability after reload');
});
test('Hulche keeps the ordinary fixed inaccurate aim instead of guaranteeing a bonus hit',()=>{
 const run=hulcheGame();
 run('S.tech[0].thumb=0;S.tech[0].ut20=1;S.r=()=>.99;launchProjectile(shooter,target)');
 assert.equal(run('S.pj.length'),2);
 run('pjs(1)');assert.equal(run('target.hp'),500);assert.equal(run('S.pj.length'),0);
});
test('malformed Hulche projectile save data is rejected without changing the live world',()=>{
 const run=hulcheGame();run("S.tech[0].ut20=1;launchProjectile(shooter,target);saveG(false,'hulche-valid');globalThis.original=localStorage.getItem('hulche-valid')");
 for(const mutation of["j.pj[1].a.skirmisherSecondary='yes'", "j.pj[1].a.skirmisherSecondary=false", "j.pj[1].a.k='arc'", "j.pj[1].aRef='u0'", "j.civ[0]=1", "j.tech[0].ut20=0", "j.pj[1].a.galleySecondary=true", "delete j.pj[1].a.x", "delete j.pj[1].a.y"]){
  run("globalThis.j=JSON.parse(original);"+mutation+";localStorage.setItem('hulche-bad',JSON.stringify(j));globalThis.live=S");
  assert.equal(run("loadG(false,'hulche-bad')"),false,mutation);assert.equal(run('S===live'),true);
 }
});
test('Spanish Inquisition speeds actual monk conversion progress for its owner only',()=>{
 const run=game(14);
 run("globalThis.monk={k:'mon',t:0,x:10,y:10,hp:30,faith:100,cd:0,o:'v',cv:0,p:[]};globalThis.enemy={k:'mil',t:1,x:11,y:10,hp:100,p:[],netId:'enemy-1'};monk.tg=enemy;monk.cvTargetId='enemy-1';monk.cvTeam=1;S.us=[monk,enemy]");
 run('S.tech[0].ut14p=1;tickConversion(monk,1)');
 assert.equal(run('monk.cv'),1.3);
 run('S.civ[0]=0;monk.cv=0;tickConversion(monk,1)');
 assert.equal(run('monk.cv'),1);
});
test('Slavic Druzhina triggers a bounded hostile-only melee splash through live hit()',()=>{
 const run=game(16);
 run("globalThis.attacker={k:'mil',t:0,x:10,y:10,hp:40,ld:null};globalThis.primary={k:'mil',t:1,x:11,y:10,hp:200,p:[]};globalThis.near={k:'mil',t:1,x:11.5,y:10,hp:200,p:[]};globalThis.ally={k:'mil',t:0,x:11.5,y:10.1,hp:200,p:[]};globalThis.far={k:'mil',t:1,x:15,y:10,hp:200,p:[]};S.us=[attacker,primary,near,ally,far]");
 run('hit(attacker,primary)');
 assert.equal(run('near.hp'),200,'Druzhina needs completed research');
 run('primary.hp=200;S.tech[0].ut16p=1;hit(attacker,primary)');
 assert.equal(run('near.hp'),195,'secondary victim takes exactly five splash');
 assert.equal(run('ally.hp'),200);
 assert.equal(run('far.hp'),200);
 run('S.civ[0]=0;near.hp=200;primary.hp=200;hit(attacker,primary)');
 assert.equal(run('near.hp'),200,'foreign team cannot fake technology');
});
test('Inca Fabric Shields adds one armour of each type to Kamayuks and Slingers only',()=>{
 const run=game(21);
 run('S.tech[0].ut21p=S.tech[1].ut21p=1');
 for(const k of ['kamayuk','slinger','mil','eagle','vil','skirm']){
  for(const cls of ['m','p']){
   const delta=run("combatArmor({k:'"+k+"',t:0},'"+cls+"')-combatArmor({k:'"+k+"',t:1},'"+cls+"')");
   assert.equal(delta,['kamayuk','slinger'].includes(k)?1:0,k+' '+cls);
  }
 }
});

test('Inca workers gain Blacksmith damage and armour at Castle Age in combat and inspection',()=>{
 const run=game(21);
 run(`S.el.fill(0);S.age=[1,3];S.tech=[{forging:1,armI:1},{forging:1,armI:1}];
  globalThis.workers=[addU(0,'vil',18,18),addU(1,'vil',19,18)];
  globalThis.strike=t=>{
   const victim={k:'vil',t:1-t,x:18,y:18,hp:100};
   dmgT(workers[t],victim);return 100-victim.hp;
  }`);
 const base=run('U.vil.dmg');
 assert.equal(run('strike(0)'),base);
 assert.equal(run('strike(1)'),base);
 run('S.age[0]=2');
 assert.equal(run('strike(0)'),base+1);
 assert.equal(run('strike(1)'),base-1);
 assert.equal(run("combatArmor(workers[0],'p')"),run("combatArmor(workers[1],'p')")+1);
 run('S.age[0]=3;Object.assign(S.tech[0],{ironCasting:1,blastFurnace:1,armI2:1,armI3:1})');
 assert.equal(run('strike(0)'),base+4);
 assert.equal(run('strike(1)'),1);
 assert.equal(run('stt(workers[0])'),'Atk '+base+'+4  Armor 3/4');
 assert.equal(run("stt(addU(0,'vil',20,18))"),run('stt(workers[0])'));
 assert.equal(run('stt(workers[1])'),'Atk '+base+'  Armor 0/0');
 assert.equal(run("INFARM.has('vil')"),false);
});
test('Warwolf and Torsion Engines extend live splash radii with strict faction checks',()=>{
 const run=game(1);
 const exercise=(kind,id,key,spread)=>{
  run('S.civ[0]='+id+';S.tech[0]={};S.pj=[];S.us=[]');
  run("globalThis.target={k:'mil',t:1,x:30,y:30,hp:500,p:[]};globalThis.extra={k:'mil',t:1,x:"+(30+spread)+",y:30,hp:500,p:[]};S.us.push(target,extra)");
  const shot=()=>run("(()=>{S.pj=[];extra.hp=500;target.hp=500;launchProjectile({k:'"+kind+"',t:0,x:25,y:30},target);pjs(1);return 500-extra.hp})()");
  assert.equal(shot(),0,'default radius excludes secondary '+kind);
  run('S.tech[0].'+key+'=1');
  assert.ok(shot()>0,'unique technology expands blast for '+kind);
  run('S.civ[0]=0');
  assert.equal(shot(),0,'wrong civ must not keep blast');
 };
 exercise('treb',1,'ut1p',.4);
 exercise('mang',22,'ut22p',1.95);
});
test('new siege and infantry research flags survive save/reload in the current build',()=>{
 const run=game(21);
 run("S.tech[0].ut21p=1;S.tech[0].fabricShields=1;S.tech[0].eliteKamayuk=1;S.tech[0].hpb={kamayuk:15};S.tech[0].atkb={kamayuk:2}");
 const pierce=run("combatArmor({k:'kamayuk',t:0},'p')");
 assert.equal(run("saveG(false,'ck_second_unique_batch_test')"),true);
 run('S.civ[0]=0;S.tech[0]={}');
 assert.equal(run("loadG(false,'ck_second_unique_batch_test')"),true);
 assert.equal(run("combatArmor({k:'kamayuk',t:0},'p')"),pierce);
 assert.equal(run('S.tech[0].ut21p'),1);
});


test('Castle completion applies each faction attack upgrade exactly once through live combat',()=>{
 const run=game();
 for(const [id,tech,unit,expected] of [
  [19,'ut19','mil',4],        // Aztec Garland Wars
  [23,'ut23p','knight',5],    // Malian Farimba
  [25,'ut25p','cavarch',1]    // Magyar Recurve Bow
 ]){
  run('S.civ[0]='+id+';S.tech[0]={};S.age[0]=3;S.res[0]={f:10000,w:10000,g:10000,s:10000};castle.rs=null;castle.q=[]');
  run("globalThis.attacker={k:'"+unit+"',t:0,x:10,y:10,hp:100,p:[]};globalThis.victim={k:'mil',t:1,x:11,y:10,hp:1000,p:[]}");
  const strike=()=>run('(()=>{victim.hp=1000;dmgT(attacker,victim);return 1000-victim.hp})()');
  const baseline=strike();
  assert.equal(run('research(castle,'+JSON.stringify(tech)+')'),true,tech+' is Castle-researchable');
  assert.equal(strike(),baseline,'queued research changes no stats');
  run('upB(castle,TE['+JSON.stringify(tech)+'].t+0.1)');
  assert.equal(run('S.tech[0]['+JSON.stringify(tech)+']'),1,tech+' completes');
  assert.equal(strike(),baseline+expected,tech+' applies the intended bonus once');
  run('S.civ[0]=0');
  assert.equal(strike(),baseline,'foreign civilization cannot inherit '+tech);
 }
});

function warwolfGame(){
 const run=game(1);
 run(`S.nodes=[];S.rel=[];S.el.fill(0);S.g.fill(0);S.nd.fill(null);S.wt.fill(0);S.bs=[];castle=addB(0,'castle',12,12,true);
  globalThis.engine=addU(0,'treb',24,30);engine.trebPacked=false;engine.cd=0;
  globalThis.mark=addU(1,'mil',30,30);globalThis.nearby=addU(1,'mil',30.4,30)`);
 return run;
}

test('Warwolf changes aim only at completion and never homes in on moving targets',()=>{
 const run=warwolfGame();
 assert.equal(run('rangedAccuracy(engine)'),.15);
 run('S.r=()=>.99;launchProjectile(engine,mark)');
 assert.notEqual(run('S.pj[0].ty'),30);
 run('pjs(2)');
 assert.equal(run('mark.hp'),run('U.mil.hp'));
 assert.equal(run("research(castle,'ut1p')"),true);
 run('upB(castle,39);S.r=()=>0;launchProjectile(engine,mark);upB(castle,1);pjs(2)');
 assert.ok(run('mark.hp<U.mil.hp'));
 assert.equal(run('nearby.hp'),run('U.mil.hp'),'old shots keep single impact');
 assert.equal(run('rangedAccuracy(engine)'),1);
 run("S.r=()=>{throw Error('unexpected accuracy roll')};launchProjectile(engine,mark);mark.x+=2;globalThis.before=mark.hp;pjs(2)");
 assert.equal(run('mark.hp'),run('before'));
 assert.ok(run('nearby.hp<U.mil.hp'));
 run('S.civ[0]=0');
 assert.equal(run('rangedAccuracy(engine)'),.15);
});

test('Warwolf impacts cause friendly splash but spare loaded troops and distant targets',()=>{
 const run=warwolfGame();
 run(`S.tech[0].ut1p=1;
  globalThis.friend=addU(0,'mil',30.1,30);
  globalThis.loaded=addU(1,'mil',30.2,30);loaded.ld=castle;
  globalThis.far=addU(1,'mil',30.51,30);
  launchProjectile(engine,mark);pjs(2)`);
 assert.equal(run('mark.hp'),run('nearby.hp'));
 assert.ok(run('mark.hp<U.mil.hp'));
 assert.equal(run('friend.hp'),run('nearby.hp'),'allied troops suffer one impact');
 for(const k of ['loaded','far'])assert.equal(run(k+'.hp'),run('U.mil.hp'));
});

test('ground stones hit one enemy until Warwolf, then clip building edges and survive reload',()=>{
 const run=warwolfGame();
 run(`engine.ag={x:30,y:30};engine.o='ag';updateGroundAttack(engine,.1);pjs(2)`);
 assert.ok(run('mark.hp<U.mil.hp&&nearby.hp===U.mil.hp'));
 run(`S.tech[0].ut1p=1;engine.cd=0;engine.ag.x=30.6;addB(1,'house',31,30,true);
  updateGroundAttack(engine,.1)`);
 assert.equal(run('S.pj[0].a.warwolf'),true);
 assert.equal(run("saveG(false,'warwolf')"),true);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 run("delete S.pj[0].a.warwolf");
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 assert.equal(run("loadG(false,'warwolf')"),true);
 assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('pjs(2)');
 assert.ok(run("S.bs[1].hp<S.bs[1].mh&&S.us[2].hp<U.mil.hp"));
 for(const mutation of ["j.tech[0].ut1p=0","j.civ[0]=0","j.pj[0].a.k='mang'","j.pj[0].a.warwolf=1"]){
  run("(()=>{const j=JSON.parse(localStorage.getItem('warwolf'));"+mutation+";localStorage.setItem('invalid',JSON.stringify(j))})()");
  assert.equal(run("loadG(false,'invalid')"),false,mutation);
 }
});

test('Warwolf AI waits for its own live or queued Trebuchets',()=>{
 const run=warwolfGame();
 run(`globalThis.score=()=>aiTechnologyPriority('ut1p',{civId:1,arm:[],vil:[],my:[engine],bl:[castle],humanShips:[]})`);
 assert.ok(run('score()')>0);
 run('engine.hp=0');
 assert.equal(run('score()'),0);
 run("castle.q=[{k:'treb',t:20}]");
 assert.ok(run('score()')>0);
 run('castle.hp=0');
 assert.equal(run('score()'),0);
});

test('Yeomen AI counts archery orders and finished arrow towers independently of Warwolf',()=>{
 const run=warwolfGame();
 run(`globalThis.score=()=>aiTechnologyPriority('ut1',{civId:1,arm:[],vil:[],my:[engine],bl:[castle],humanShips:[]})`);
 assert.equal(run('score()'),0);
 run("castle.q=[{k:'lbow',t:12}]");
 assert.ok(run('score()')>0);
 run("castle.q=[];castle.k='tower';castle.done=false");
 assert.equal(run('score()'),0);
 run('castle.done=true');
 assert.ok(run('score()')>0);
 run("castle.k='castle';engine.k='cavarch'");
 assert.equal(run('score()'),0);
});

test('ordinary stones use the 15 percent unit roll while building and tree aim stays fixed',()=>{
 const run=warwolfGame();
 run("S.r=()=>.149;launchProjectile(engine,mark)");
 assert.equal(run('S.pj[0].ty'),30);
 run("S.r=()=>.15;launchProjectile(engine,mark)");
 assert.notEqual(run('S.pj[1].ty'),30);
 run(`S.r=()=>{throw Error('unexpected structure roll')};
  launchProjectile(engine,addB(1,'house',31,30,true));
  launchProjectile(engine,addN('w',31,33,100))`);
 assert.equal(run('S.pj[3].ty'),33.5);
});

test('Citadels resolves ram-class counters independently of pierce armour and respects ram upgrades',()=>{
 const run=game(4);
 run(`S.el.fill(0);globalThis.ram=addU(1,'ram',24,20);
  globalThis.shoot=()=>{ram.hp=500;dmgT({k:'cs',t:0,x:20,y:20},ram);return 500-ram.hp}`);
 const arrow=run("Math.max(0,U.cs.dmg+4-combatArmor(ram,'p'))");
 const normal=run('shoot()');
 run('S.tech[0].ut4p=1');
 assert.equal(run('shoot()'),arrow+3);
 assert.equal(run('S.tech[1].cappedRam=1;shoot()'),arrow+2);
 assert.equal(run('S.tech[1].siegeRam=1;shoot()'),arrow+1);
 assert.equal(run('S.civ[0]=1;shoot()'),normal);
});

test('Citadels also resists the Elite Tarkan building bonus without reducing its regular attack',()=>{
 const run=game(4);
 run(`S.el.fill(0);S.civ[1]=17;S.tech[1].eliteTarkan=1;
  globalThis.raider=addU(1,'tarkan',24,20);
  globalThis.strike=()=>{castle.hp=1400;dmgT(raider,castle);return 1400-castle.hp}`);
 const normal=run('strike()');
 assert.equal(run('civilizationUniqueUnitTargetBonus(raider,castle)'),2);
 assert.equal(run('S.tech[0].ut4p=1;strike()'),normal-(8+2+10)/4);
 assert.equal(run('S.civ[0]=1;strike()'),normal);
});

test('Stand Ground Cannon Galleons acquire legal Artillery targets past a blocked firing arc',()=>{
 const run=game(9);
 run(`S.wt.fill(1);S.el.fill(0);S.g.fill(0);
  globalThis.ship=addU(0,'cgal',30.5,30.5);ship.st=2;
  globalThis.nearby=addU(1,'gal',31.5,30.5);
  globalThis.fleet=addU(1,'gal',45,30.5);
  globalThis.wall=addB(1,'wall',32,30,true);
  globalThis.findTarget=()=>{rebuildFoeGrid();return foe(ship,attackRange(ship))}`);
 assert.equal(run('findTarget()===null'),true,'neither the wall nor the ship can be shot at this distance');
 run("research(castle,'ut9p');upB(castle,TE.ut9p.t)");
 assert.equal(run('findTarget()===fleet'),true);
 assert.equal(run('nearby.x=33.5;findTarget()===nearby'),true,'minimum range is inclusive');
 run(`nearby.x=31.5;globalThis.harbour=addB(1,'dock',45,30,true);
  ship.o='p';rebuildFoeGrid();upU(ship,DT)`);
 assert.equal(run('ship.tg===harbour'),true,'siege prioritises a legal structure');
 run(`wall.hp=0;for(let i=0;i<60&&!S.pj.length;i++)upU(ship,DT)`);
 assert.equal(run('S.pj.length===1&&S.pj[0].t===harbour'),true,'close ships cannot interrupt the wind-up');
 assert.equal(run('ship.x'),30.5);
 assert.equal(run('ship.st=0;findTarget()===harbour'),true);
 assert.equal(run('harbour.hp=0;findTarget()===nearby'),true,'mobile ships may back away to fire');
});

test('Turkish ground bombardment uses completed Artillery range on Stand Ground',()=>{
 const run=game(9);
 run(`S.el.fill(0);globalThis.cannon=addU(0,'bomb',32,32);cannon.st=2;
  globalThis.aim=x=>orderGroundAttack([cannon],{x,y:32},0)`);
 assert.equal(run("research(castle,'ut9p')"),true);
 assert.equal(run("upB(castle,TE.ut9p.t-1);aim(43)"),false);
 assert.equal(run('upB(castle,1);aim(43.01)'),false);
 assert.equal(run('aim(43)'),true);
 run('upU(cannon,DT)');
 assert.equal(run('S.pj.length===1&&S.pj[0].ground&&S.pj[0].tx===43&&cannon.x===32'),true);
});

test('Slav Monks move 20% faster, stacking with Fervor only for their owner',()=>{
 const run=game(16);
 for(const fervor of [0,1]){
  run('S.tech[0].fervor=S.tech[1].fervor='+fervor);
  for(const k of ['mon','vil','mil']){
   const ratio=run("unitSpeed({k:'"+k+"',t:0})/unitSpeed({k:'"+k+"',t:1})");
   assert.ok(Math.abs(ratio-(k==='mon'?1.2:1))<1e-9,k);
  }
 }
});

test('Slav Feudal and Castle transitions grant Arson and Gambesons once with free, automatic Barracks entries',()=>{
 const run=game(16);
 run(`S.age[0]=1;globalThis.bar=addB(0,'bar',34,34,true);
  globalThis.tc=addB(0,'tc',12,8,true);
  globalThis.stock=JSON.stringify(S.res[0]);
  globalThis.armours=()=>['mil','spear'].flatMap(k=>['p','m'].map(cls=>combatArmor({k,t:0},cls)));
  globalThis.baseArmours=armours();
  grantCivilizationAgeResearch(0)`);
 assert.equal(run('S.tech[0].arson'),1);
 assert.equal(run('!!S.tech[0].gambesons'),false);
 assert.equal(run("rsOf({k:'bar',t:1}).includes('gambesons')"),true);
 for(const key of ['arson','gambesons']){
  const entry=JSON.parse(run("JSON.stringify(technologyTreeModel(0,S).buildings.find(b=>b.id==='bar').research.find(r=>r.id==='"+key+"'))"));
  assert.deepEqual([entry.age,entry.duration,entry.state,entry.cost],key==='arson'?[1,0,'researched',{}]:[2,0,'locked',{}]);
 }
 run("tc.rs={k:'age',t:1};upB(tc,2);grantCivilizationAgeResearch(0)");
 assert.equal(run('S.age[0]'),2);
 for(const key of ['arson','gambesons']){
  assert.equal(run('S.tech[0].'+key),1);
  assert.equal(run("research(bar,'"+key+"')"),false);
  assert.equal(run('S.tech[1].'+key),undefined);
 }
 assert.equal(run('armours().map((n,i)=>n-baseArmours[i]).join()'),'1,0,0,0');
 assert.equal(run('JSON.stringify(S.res[0])===stock'),true);
});

test('legacy Slav Barracks refund pending Arson once and retain free Castle Age research on reload',()=>{
 const run=game(16);
 run(`globalThis.bar=addB(0,'bar',34,34,true);
  bar.rs={k:'arson',t:5};pay(0,{f:150,g:50});
  saveG(false,'slav-old');
  const old=JSON.parse(localStorage.getItem('slav-old'));
  delete old.slavInfantry;
  localStorage.setItem('slav-old',JSON.stringify(old))`);
 for(const slot of ['slav-old','slav-current']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.equal(run("S.bs.find(b=>b.k==='bar').rs"),null);
  assert.equal(run('S.tech[0].arson&&S.tech[0].gambesons'),1);
  assert.equal(run('S.res[0].f'),10000);
  assert.equal(run('S.res[0].g'),10000);
  assert.equal(run("saveG(false,'slav-current')"),true);
 }
});


test('Hunnic Trebuchets use the higher unit hit threshold without changing building shots or Warwolf',()=>{
 const run=warwolfGame();
 run(`S.civ=[17,1];S.tech[0].ut1p=1;
  globalThis.aimAt=(roll,target)=>{S.r=()=>roll;S.pj=[];launchProjectile(engine,target);return S.pj[0]}`);
 assert.equal(run("rangedAccuracy(engine)"),.5);
 assert.equal(run("rangedAccuracy({k:'treb',t:1})"),.15);
 assert.equal(run("aimAt(.499,mark).ty"),30);
 assert.equal(run("S.pj[0].a.warwolf"),undefined);
 run("pjs(2)");
 assert.ok(run("mark.hp<U.mil.hp"));
 assert.equal(run("nearby.hp"),run("U.mil.hp"));
 assert.notEqual(run("aimAt(.5,mark).ty"),30);
 run("S.r=()=>{throw Error('unexpected building accuracy roll')};launchProjectile(engine,castle)");
 assert.equal(run("S.pj.at(-1).ty"),run("castle.y+castle.s/2"));
});

test('Tarkan melee damage and fortification counters scale independently on Elite completion',()=>{
 const run=game(17);
 run(`S.el.fill(0);globalThis.rider=addU(0,'tarkan',24,20);
  globalThis.tarkanStrike=kind=>{
   const target={k:kind,t:1,hp:1000,mh:1000,x:25,y:20,...(kind==='mil'?{}:{s:2,done:true,q:[]})};
   const armour=combatArmor(target,'m');
   dmgT(rider,target);
   return 1000-target.hp+armour;
  }`);
 assert.equal(run("U.tarkan.cd"),1.9);
 assert.equal(run("research(castle,'eliteTarkan')"),true);
 for(const elite of [false,true]){
  if(elite)run("upB(castle,TE.eliteTarkan.t)");
  const attack=elite?11:8,building=elite?10:8;
  for(const [kind,bonus] of Object.entries({mil:0,house:building,castle:building+10,krepost:building+10,
   tower:building+12,palisade:building*2,wall:building*2+12,gate:building*2+12})){
   assert.equal(run("tarkanStrike('"+kind+"')"),attack+bonus,kind);
  }
 }
});

test('Barracks research follows projected factions, live costs and rank-specific armour',()=>{
 const run=game(3);
 run("globalThis.hall=addB(0,'bar',32,32,true);S.age[0]=1");
 const eligible=[0,1,3,4,5,6,8,11,14,16,19,26,27,29,34,37,38,41,42,48,49,50,51,52,53];
 for(let id=0;id<run('MEDIEVAL_CIV_COUNT');id++){
  const keys=JSON.parse(run("JSON.stringify(rsOf(hall,["+id+"]))"));
  assert.equal(keys.includes('arson'),![18,40].includes(id),'Arson '+id);
  assert.equal(keys.includes('squires'),![6,12,25,26,39].includes(id),'Squires '+id);
  assert.equal(keys.includes('gambesons'),eligible.includes(id),'Gambesons '+id);
 }
 assert.equal(run("research(hall,'gambesons')"),false);
 assert.equal(run("research(hall,'arson')"),true);
 assert.equal(run('S.res[0].f'),9925);
 assert.equal(run('S.res[0].g'),9975);
 run('upB(hall,25);S.age[0]=2');
 assert.equal(run('S.tech[0].arson'),1);
 assert.equal(run("research(hall,'gambesons')"),true);
 run(`globalThis.protection=()=>['mil','varangian','fireLancer','spear','knight'].map(k=>combatArmor({k,t:0},'p'));
 upB(hall,24);globalThis.before=protection();upB(hall,1)`);
 assert.equal(run('protection().map((v,i)=>v-before[i]).join()'),'1,1,1,0,0');
 assert.ok(run("saveG(false,'padding')&&loadG(false,'padding')"));
 assert.equal(run('protection().map((v,i)=>v-before[i]).join()'),'1,1,1,0,0');
});

test('Gambesons AI counts eligible paid orders and responds to enemy archers',()=>{
 const run=game(3);
 run(`globalThis.score=(kind,humanRanged)=>aiTechnologyPriority('gambesons',{
 arm:[],my:[{k:'mil',hp:20}],vil:[],humanRanged,humanShips:[],bl:[{k:'bar',hp:80,done:true,q:[{k:kind}]}]})`);
 assert.equal(run("score('spear',5)"),0);
 assert.ok(run("score('varangian',5)>score('varangian',0)&&score('mil',0)>0"));
});
