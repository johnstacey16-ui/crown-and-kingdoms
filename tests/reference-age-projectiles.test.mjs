import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
function fixture(){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 const network=['network-sync','network-commands'].map(n=>readFileSync(new URL('../js/'+n+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInContext(source+'\n'+network+`\nseedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;vm=0;startAge=3;startRes=3;start();snd=0;S.humanTeams=[0,1];S.us=[];S.bs=[];S.pj=[];S.rel=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.res.forEach(r=>{r.f=r.w=r.g=r.s=10000});globalThis.run=code=>eval(code);`,sandbox);return sandbox;
}
for(const team of [0,1])test('age prerequisites share any-two distinct eligibility for team '+team,()=>{
 const c=fixture();
 const lists=[['lumber','mill','mine','bar','dock'],['rng','stable','smith','market'],['siege','univ','monastery']];
 for(let age=0;age<3;age++)for(let i=0;i<lists[age].length;i++)for(let j=i+1;j<lists[age].length;j++){
  const [a,b]=[lists[age][i],lists[age][j]];
  assert.equal(c.run(`S.bs=[];S.res[${team}].f=S.res[${team}].g=10000;S.age[${team}]=${age};globalThis.tc=addB(${team},'tc',3,3,true);addB(${team},'${a}',15,15,true);addB(${team},'${b}',25,25,true);research(tc,'age')`),true,`${age}: ${a} + ${b}`);
  assert.equal(c.run('tc.rs.t'),[130,160,190][age]);
 }
});
test('duplicates, destroyed, foreign and unfinished structures never bypass the gate; a single Castle does',()=>{
 const c=fixture();
 for(const setup of ["addB(0,'smith',15,15,true);addB(0,'smith',25,25,true)","addB(0,'smith',15,15,true);addB(1,'market',25,25,true)","addB(0,'smith',15,15,true);addB(0,'market',25,25,false)","addB(0,'smith',15,15,true);addB(0,'market',25,25,true).hp=0", "addB(0,'bar',15,15,true);addB(0,'dock',25,25,true)"]){
  c.run(`S.bs=[];S.age[0]=1;globalThis.tc=addB(0,'tc',3,3,true);${setup}`);const food=c.run('S.res[0].f');
  assert.equal(c.run("research(tc,'age')"),false);assert.equal(c.run('S.res[0].f'),food);
 }
 c.run("S.bs=[];S.age[0]=2;globalThis.tc=addB(0,'tc',3,3,true);globalThis.castle=addB(0,'castle',20,20,false)");
 assert.equal(c.run("research(tc,'age')"),false);c.run('castle.done=true');assert.equal(c.run("research(tc,'age')"),true);
 assert.equal(c.run('B.bar.age===0&&B.dock.age===0&&U.mil.age===0&&U.fish.age===0'),true);
});

test('Fletching, Bodkin and Bracer research in sequence, charge once and affect arrow attack/range per owner',()=>{
 const c=fixture();c.run("S.civ[0]=2;globalThis.smith=addB(0,'smith',12,12,true);globalThis.archer=addU(0,'arc',22.5,22.5);globalThis.victim=addU(1,'mil',28.5,22.5);victim.hp=1000;victim.st=4");
 const base=c.run('attackRange(archer)');
 for(const [key,bonus] of [['atkR',1],['bodkin',2],['atkR2',3]]){
  assert.equal(c.run(`research(smith,'${key}')`),true);c.run(`upB(smith,TE.${key}.t)`);
  assert.equal(c.run('attackRange(archer)'),base+bonus);assert.equal(c.run('arrowBonus(archer)'),bonus);
  const gold=c.run('S.res[0].g');assert.equal(c.run(`research(smith,'${key}')`),false);assert.equal(c.run('S.res[0].g'),gold);
 }
 assert.equal(c.run("arrowBonus({k:'arc',t:1})"),0);
 for(const kind of ['jan','hcan','conq','bomb','mang','axe','gbeto','scor','ballistaEle'])assert.equal(c.run(`arrowBonus({k:'${kind}',t:0})`),0,kind);
 for(const kind of ['arc','gal','tw','cs'])assert.equal(c.run(`attackRange({k:'${kind}',t:0})-U.${kind}.rng`),3,kind);
 assert.equal(c.run("attackRange({k:'tca',t:0})"),c.run('U.tca.rng'),'town centre gains attack/sight, not range');
 assert.equal(c.run("arrowSightBonus({k:'tc',t:0})"),3);
 c.run('archer.o=\'a\';archer.tg=victim;archer.cd=0;for(let i=0;i<12;i++)upU(archer,DT)');assert.equal(c.run('S.pj.length'),1,'combat uses upgraded range after Archer windup');
 const upgraded=c.run('victim.hp');c.run('dmgT(archer,victim)');const damage=c.run('victim.hp');
 c.run('S.tech[0].atkR=S.tech[0].bodkin=S.tech[0].atkR2=0;victim.hp=1000;dmgT(archer,victim)');assert.equal(upgraded-damage,1000-c.run('victim.hp')+3);
 c.run('S.tech[0]={};smith.rs=null');assert.equal(c.run("research(smith,'bodkin')"),false);assert.equal(c.run("research(smith,'atkR2')"),false);
 c.run('S.age[0]=0');assert.equal(c.run("research(smith,'atkR')"),false);
});
function flight(ballistics,turn=false){
 const c=fixture();c.run(`S.tech[0].ballistics=${ballistics?1:0};S.tech[0].thumb=1;globalThis.archer=addU(0,'arc',20.5,30.5);globalThis.target=addU(1,'scout',26.5,30.5);target.hp=100;target.o='m';target.p=[[26.5,60.5]];launchProjectile(archer,target);globalThis.shot=S.pj[0];`);
 const aim=c.run('JSON.stringify([shot.tx,shot.ty])');
 for(let i=0;i<30&&c.run('S.pj.length');i++)c.run(`target.y+=unitSpeed(target)*DT*${turn?-1:1};pjs(DT)`);
 assert.equal(c.run('JSON.stringify([shot.tx,shot.ty])'),aim,'aim never follows later target motion');
 return c;
}
test('ordinary shots miss lateral movement; Ballistics leads constant movement; a turn dodges the predicted shot',()=>{
 assert.equal(flight(false).run('target.hp'),100);
 assert.ok(flight(true).run('target.hp')<100);
 assert.equal(flight(true,true).run('target.hp'),100);
});
test('Ballistics is paid University research and applies to scorpions and Ballista Elephants without affecting gunpowder or stone siege',()=>{
 const c=fixture();c.run("globalThis.university=addB(1,'univ',5,5,true);globalThis.target=addU(0,'scout',26.5,30.5);target.p=[[26.5,60.5]];");
 assert.equal(c.run("research(university,'ballistics')"),true);c.run('upB(university,60)');assert.equal(c.run('S.tech[1].ballistics'),1);assert.equal(c.run('S.tech[0].ballistics||0'),0);
 for(const kind of ['arc','scor','ballistaEle'])assert.ok(c.run(`projectileAim({k:'${kind}',t:1,x:20.5,y:30.5},target).ty`)>30.5);
 for(const kind of ['bomb','mang','treb','hcan'])assert.equal(c.run(`projectileAim({k:'${kind}',t:1,x:20.5,y:30.5},target).ty`),30.5);
});
test('stationary hits and impact-centred hostile-only siege splash survive the non-homing flight',()=>{
 const c=fixture();c.run("globalThis.attacker=addU(0,'mang',20.5,25.5);globalThis.target=addU(1,'mil',26.5,25.5);globalThis.nearby=addU(1,'mil',26.5,26.5);globalThis.friend=addU(0,'mil',26.5,26.5);globalThis.building=addB(1,'house',25,25,true);launchProjectile(attacker,target);target.x=35.5");
 const friend=c.run('friend.hp'),hp=c.run('nearby.hp'),building=c.run('building.hp');c.run('pjs(1)');assert.equal(c.run('friend.hp'),friend);assert.ok(c.run('nearby.hp')<hp);assert.ok(c.run('building.hp')<building);
 c.run("S.pj=[];target.x=26.5;target.hp=100;launchProjectile(attacker,target);pjs(1)");assert.ok(c.run('target.hp')<100);
});
test('save/load preserves fixed aim, validates corrupt aims and upgrades legacy shots only once',()=>{
 const c=fixture();c.run("globalThis.archer=addU(0,'arc',20.5,30.5);globalThis.target=addU(1,'scout',26.5,30.5);target.p=[[26.5,60.5]];S.tech[0].ballistics=1;launchProjectile(archer,target);pjs(DT)");
 const aim=c.run('JSON.stringify([S.pj[0].tx,S.pj[0].ty])'),hash=c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 c.run('S.pj[0].ty+=.1');assert.notEqual(c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);c.run('S.pj[0].ty-=.1');
 assert.equal(c.run('saveG()'),true);assert.equal(c.run('loadG()'),true);assert.equal(c.run('JSON.stringify([S.pj[0].tx,S.pj[0].ty])'),aim);
 assert.equal(c.run('saveG()'),true);c.run("globalThis.raw=JSON.parse(localStorage.getItem(skey(slot)));raw.pj[0].tx=-1;localStorage.setItem(skey(slot),JSON.stringify(raw))");assert.equal(c.run('loadG()'),false);
 c.run('delete S.pj[0].tx;delete S.pj[0].ty;pjs(DT)');const migrated=c.run('S.pj[0].ty');c.run('S.pj[0].t.y+=2;pjs(DT)');assert.equal(c.run('S.pj[0].ty'),migrated);
});

test('paid Khmer Ballistics leads with both Ballista Elephant bolts and preserves aim on reload',()=>{
 const c=fixture();
 c.run(`S.civ=[12,0];S.el.fill(0);
  globalThis.university=addB(0,'univ',6,6,true);
  globalThis.castle=addB(0,'castle',11,11,true);
  globalThis.elephant=addU(0,'ballistaEle',21,30);
  globalThis.target=addU(1,'scout',25.75,30);
  globalThis.launch=()=>{
   S.pj=[];target.x=25.75;target.y=30;target.hp=100;target.o='m';target.p=[[25.75,55]];
   launchProjectile(elephant,target);
  };
  globalThis.resolve=()=>{for(let tick=0;tick<30&&S.pj.length;tick++){upU(target,DT);pjs(DT)}};
  launch();resolve()`);
 assert.equal(c.run('target.hp'),100,'unresearched bolt misses lateral movement');
 assert.equal(c.run("research(university,'ballistics')"),true);
 c.run('launch();resolve()');
 assert.equal(c.run('target.hp'),100,'queued Ballistics does not lead');
 c.run('upB(university,TE.ballistics.t);launch();resolve()');
 const primaryDamage=100-c.run('target.hp');
 assert.ok(primaryDamage>0);
 for(const key of ['eliteBallistaElephant','ut12p']){
  assert.equal(c.run(`research(castle,'${key}')`),true);
  c.run(`upB(castle,TE.${key}.t)`);
 }
 c.run('launch()');
 assert.equal(c.run('S.pj.length'),2);
 assert.ok(c.run('S.pj.every(p=>p.ty>30)'),'the primary and the spread bolt both lead');
 const aims=c.run('JSON.stringify(S.pj.map(p=>[p.tx,p.ty]))');
 assert.equal(c.run("saveG(false,'khmer-ballistics')"),true);
 assert.equal(c.run("loadG(false,'khmer-ballistics')"),true);
 assert.equal(c.run('JSON.stringify(S.pj.map(p=>[p.tx,p.ty]))'),aims);
 c.run('target=S.pj[0].t;elephant=S.us.find(u=>u.k==="ballistaEle");resolve()');
 assert.ok(100-c.run('target.hp')>primaryDamage+1,'both Elite bolts hit the moving target');
 c.run('launch();target.p=[[25.75,5]];resolve()');
 assert.equal(c.run('target.hp'),100,'the target can still dodge by changing direction');
});

test('Khmer Castles train and promote Ballista Elephants at the corrected price and time',()=>{
 const c=fixture();
 c.run(`S.civ=[12,0];S.age[0]=2;mode='play';
  addB(0,'tc',4,4,true);
  globalThis.castle=addB(0,'castle',12,12,true);
  globalThis.rivalCastle=addB(1,'castle',36,12,true);
  globalThis.queue=(type,value)=>CK_GAME_COMMANDS.execute({type,value,entities:[castle.netId]},0,2);
  S.res[0]={f:99,w:1000,g:80,s:0}`);
 assert.equal(c.run("queue('train','ballistaEle')"),false);
 c.run('S.res[0].f=100;S.res[0].w=0');
 assert.equal(c.run("queue('train','ballistaEle')"),true);
 assert.equal(c.run('S.res[0].f+S.res[0].w+S.res[0].g'),0);
 assert.equal(c.run("train(rivalCastle,'ballistaEle')"),false);
 c.run('upB(castle,24.5)');
 assert.equal(c.run('S.us.length'),0);
 c.run("upB(castle,.5);globalThis.elephant=S.us[0]");
 assert.equal(c.run('elephant.hp'),250);
 c.run('S.res[0]={f:1000,w:0,g:500,s:0}');
 assert.equal(c.run("queue('research','eliteBallistaElephant')"),false,'requires the Imperial Age');
 c.run('S.age[0]=3');
 assert.equal(c.run("queue('research','eliteBallistaElephant')"),true);
 assert.equal(c.run('S.res[0].f+S.res[0].g'),0);
 c.run('upB(castle,69.5)');
 assert.equal(c.run('elephant.hp'),250);
 c.run('upB(castle,.5)');
 assert.equal(c.run('elephant.hp'),280);
 assert.equal(c.run("unitName('ballistaEle',0)"),'Elite Ballista Elephant');
 assert.equal(c.run("addU(0,'ballistaEle',25,25).hp"),280);
 assert.equal(c.run("saveG(false,'khmer-elite-stats')"),true);
 assert.equal(c.run("loadG(false,'khmer-elite-stats')"),true);
 c.run(`elephant=S.us.find(u=>u.k==='ballistaEle'&&u.t===0);
  rivalCastle=S.bs.find(b=>b.k==='castle'&&b.t===1);rivalCastle.hp=1000;
  dmgT(elephant,rivalCastle)`);
 assert.equal(c.run('elephant.hp'),280);
 assert.equal(c.run("1000-rivalCastle.hp+combatArmor(rivalCastle,'p')"),14,
  'the Elite base attack and Elite building bonus survive the save');
});

test('Ballista Elephant armour, Stable and Chemistry research change actual combat stats',()=>{
 const c=fixture();
 c.run(`S.civ=[12,0];S.tech=[{},{}];S.el.fill(0);
  globalThis.stable=addB(0,'stable',8,8,true);
  globalThis.smith=addB(0,'smith',14,8,true);
  globalThis.university=addB(0,'univ',20,8,true);
  globalThis.elephant=addU(0,'ballistaEle',22,25);
  globalThis.enemy=addU(1,'vil',26,25);
  globalThis.ship=addU(1,'gal',27,28);
  globalThis.house=addB(1,'house',29,24,true);
  globalThis.damage=target=>{target.hp=500;dmgT(elephant,target);return 500-target.hp};
  globalThis.shotAt=dt=>{upU(elephant,dt);return S.pj.length}`);
 assert.equal(c.run('unitSpeed(elephant)'),.8);
 assert.equal(c.run('unitSight(elephant)'),7);
 assert.equal(c.run("combatArmor(elephant,'p')"),3);
 assert.equal(c.run("combatArmor(elephant,'m')"),0);
 assert.equal(c.run('damage(enemy)'),9);
 assert.equal(c.run("damage(ship)+combatArmor(ship,'p')"),17);
 assert.equal(c.run("damage(house)+combatArmor(house,'p')"),12);
 c.run("elephant.o='a';elephant.tg=enemy;elephant.cd=0");
 assert.equal(c.run('shotAt(DT)'),0);
 assert.equal(c.run('shotAt(.39)'),0);
 assert.equal(c.run('shotAt(.01)'),1);
 for(const [building,key] of [['stable','blood'],['stable','husb'],['smith','armC'],['smith','armC2'],['smith','armC3'],['university','chem']]){
  assert.equal(c.run(`research(${building},'${key}')`),true,key);
  c.run(`upB(${building},TE.${key}.t)`);
 }
 assert.equal(c.run('elephant.hp'),270);
 assert.ok(Math.abs(c.run('unitSpeed(elephant)')-.88)<1e-9);
 assert.equal(c.run("combatArmor(elephant,'p')"),7);
 assert.equal(c.run("combatArmor(elephant,'m')"),3);
 assert.equal(c.run('damage(enemy)'),10);
 assert.equal(c.run("addU(1,'ballistaEle',30,30).hp"),250,'enemy elephant remains at base HP');
});
