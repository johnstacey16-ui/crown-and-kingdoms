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
 for(const kind of ['arc','gal','tw','cs'])assert.equal(c.run(`attackRange({k:'${kind}',t:0})`)-(kind==='gal'?5:c.run('U.'+kind+'.rng')),3,kind);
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
test('stationary hits and impact-centred siege splash survive non-homing flight, including friendly collateral',()=>{
 const c=fixture();c.run("globalThis.attacker=addU(0,'mang',20.5,25.5);globalThis.target=addU(1,'mil',26.5,25.5);globalThis.nearby=addU(1,'mil',26.5,26.5);globalThis.friend=addU(0,'mil',26.5,26.5);globalThis.building=addB(1,'house',25,25,true);launchProjectile(attacker,target);target.x=35.5");
 const friend=c.run('friend.hp'),hp=c.run('nearby.hp'),building=c.run('building.hp');c.run('pjs(1)');assert.ok(c.run('friend.hp')<friend);assert.equal(friend-c.run('friend.hp'),hp-c.run('nearby.hp'));assert.ok(c.run('building.hp')<building);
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
 assert.equal(c.run("addU(1,'ballistaEle',30,30).hp"),300,'enemy elephant retains its Frankish mounted HP only');
});

test('Siege Engineers follows the pinned civilization roster in the host and projected tech tree',()=>{
 const c=fixture();
 const excluded=new Set(['Byzantines','Persians','Turks','Chinese','Spanish','Italians','Huns','Goths','Mayans','Malians','Cumans','Lithuanians','Burgundians','Dravidians','Gurjaras','Armenians','Tupi','Wei','Wu']);
 const availability=JSON.parse(c.run("JSON.stringify(CIV.slice(0,MEDIEVAL_CIV_COUNT).map(({n},i)=>[n,rsOf({k:'univ',t:0},[i]).includes('siegeEngineers')]))"));
 assert.equal(availability.length,56);
 for(const [name,allowed] of availability)assert.equal(allowed,!excluded.has(name),name);
 c.run("S.civ=[12,3];mode='play';S.age[0]=2;globalThis.univ=addB(0,'univ',6,6,true);globalThis.foreign=addB(1,'univ',40,6,true)");
 const tech=JSON.parse(c.run("JSON.stringify(technologyTreeModel(0).buildings.find(b=>b.id==='univ').research.find(r=>r.id==='siegeEngineers'))"));
 assert.equal(tech.state,'locked');
 assert.deepEqual(tech.cost,{f:500,w:600});
 assert.equal(tech.duration,45);
 assert.equal(c.run("research(univ,'siegeEngineers')"),false);
 assert.equal(c.run("research(foreign,'siegeEngineers')"),false);
 c.run("S.age[0]=3;S.res[0]={f:500,w:599,g:0,s:0};globalThis.buy=()=>CK_GAME_COMMANDS.execute({type:'research',value:'siegeEngineers',entities:[univ.netId]},0,2)");
 assert.equal(c.run('buy()'),false);
 c.run('S.res[0].w++');
 assert.equal(c.run('buy()'),true);
 assert.equal(c.run('S.res[0].f+S.res[0].w'),0);
 assert.equal(c.run("attackRange({k:'ballistaEle',t:0})"),5,'queued research does not change range');
 c.run('upB(univ,44.5)');
 assert.equal(c.run('S.tech[0].siegeEngineers'),undefined);
 c.run('upB(univ,.5)');
 assert.equal(c.run("attackRange({k:'ballistaEle',t:0})"),6);
 assert.equal(c.run('buy()'),false);
});

test('Siege Engineers boosts eligible building counters and ranged fire without buffing troop damage',()=>{
 const c=fixture();
 c.run(`S.civ=[12,3];S.tech=[{},{}];S.el.fill(0);
  globalThis.house=addB(1,'house',30,25,true);
  globalThis.worker=addU(1,'vil',27.5,25);
  globalThis.elephant=addU(0,'ballistaEle',22,25);
  globalThis.damage=(kind,target)=>{target.hp=500;dmgT({k:kind,t:0},target);return 500-target.hp};
  globalThis.tryShot=()=>{
   worker.hp=100;S.pj=[];
   Object.assign(elephant,{o:'a',tg:worker,st:2,cd:0,wind:0});
   for(let i=0;i<45&&!S.pj.length;i++)upU(elephant,DT);
   return S.pj.length;
  }`);
 const units=['ballistaEle','scor','ram','treb','cgal','demo','turtle','arc'];
 const damage=(unit,target)=>c.run(`damage('${unit}',${target})`);
 const before=Object.fromEntries(units.map(unit=>[unit,[damage(unit,'house'),damage(unit,'worker'),c.run(`attackRange({k:'${unit}',t:0})`)]]));
 assert.equal(c.run('tryShot()'),0);
 c.run('S.tech[0].siegeEngineers=1;S.tech[1].siegeEngineers=1');
 const extra={ballistaEle:.6,scor:.6,ram:4,treb:8,cgal:40,demo:102,turtle:0,arc:0};
 const moreRange=new Set(['ballistaEle','scor','treb','cgal','turtle']);
 for(const unit of units){
  assert.ok(Math.abs(damage(unit,'house')-before[unit][0]-extra[unit])<1e-8,unit);
  assert.equal(damage(unit,'worker'),before[unit][1],unit);
  assert.equal(c.run(`attackRange({k:'${unit}',t:0})`),before[unit][2]+Number(moreRange.has(unit)),unit);
 }
 assert.equal(c.run('tryShot()'),1,'live Ballista bolt fires beyond its old range');
 assert.equal(c.run('elephant.x'),22,'the defender can be hit without moving');
 assert.equal(c.run("attackRange({k:'ballistaEle',t:1})"),5,'foreign ledger flags grant no bonus');
 assert.equal(c.run("saveG(false,'siege-engineers')"),true);
 assert.equal(c.run("loadG(false,'siege-engineers')"),true);
 assert.equal(c.run("attackRange({k:'ballistaEle',t:0})"),6);
 assert.equal(c.run("attackRange({k:'scor',t:0})"),before.scor[2]+1,'Khmer team range and research stack');
});

test('AI pays for Siege Engineers when it fields eligible siege',()=>{
 const c=fixture();
 c.run(`S.civ[1]=12;
  globalThis.univ=addB(1,'univ',36,20,true);
  globalThis.centre=addB(1,'tc',36,10,true);
  globalThis.arm=[addU(1,'scor',31,16),addU(1,'ballistaEle',32,16)];
  aiPlanResearch(1,{my:arm,vil:[],arm,bl:[univ],tc:centre,R:S.res[1],humanShips:0,
   composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})`);
 assert.equal(c.run('univ.rs?.k'),'siegeEngineers');
 assert.equal(c.run('S.res[1].f'),9500);
 assert.equal(c.run('S.res[1].w'),9400);
});

test('Ballista Elephant context orders cut a single tree on bolt impact and survive saves in windup and flight',()=>{
 const c=fixture();
 c.run(`S.civ[0]=12;S.tech[0].eliteBallistaEle=1;S.tech[0].ut12p=1;
  globalThis.elephant=addU(0,'ballistaEle',20.5,24.5);
  globalThis.tree=addN('w',25,24,100);
  globalThis.neighbour=addN('w',26,24,100);
  globalThis.enemy=addU(1,'vil',23.5,24.5);
  S.sel=[elephant];fog();tapA(25.5,24.5,false);upU(elephant,DT);`);
 assert.equal(c.run("elephant.o==='a'&&elephant.tg===tree&&elephant.windTarget===tree.netId"),true);
 assert.equal(c.run("saveG(false,'tree-windup')&&loadG(false,'tree-windup')"),true);
 assert.equal(c.run("S.us[0].tg===S.nodes[0]&&S.us[0].windTarget===S.nodes[0].netId"),true);
 c.run('for(let i=0;i<20&&!S.pj.length;i++)upU(S.us[0],DT);pjs(DT)');
 assert.equal(c.run("S.pj.length===1&&S.pj[0].t===S.nodes[0]&&S.g[24*W+25]===1"),true);
 assert.equal(c.run("projectileVisualStyle('ballistaEle')"),'heavy-bolt');
 assert.equal(c.run("saveG(false,'tree-flight')&&loadG(false,'tree-flight')"),true);
 assert.equal(c.run('S.pj[0].t===S.nd[24*W+25]'),true);
 c.run('pjs(1);upU(S.us[0],DT)');
 assert.equal(c.run('S.nd[24*W+25]'),null);
 assert.equal(c.run('S.g[24*W+25]'),0);
 assert.equal(c.run('S.nd[24*W+26].amt'),100);
 assert.equal(c.run('S.us[1].hp'),c.run('enemy.hp'));
 assert.equal(c.run('S.us[0].o'),'i');
 assert.ok(c.run('path(S.us[0],gp(25.5,24.5,.2))?.length>0'));
});

test('the multiplayer host clears trees with Ballista Elephants and rejects unrelated resource attacks',()=>{
 const c=fixture();
 c.run(`mode='play';S.civ[1]=12;
  globalThis.elephant=addU(1,'ballistaEle',20.5,24.5);
  globalThis.scorpion=addU(1,'scor',21.5,23.5);
  globalThis.foreign=addU(0,'ballistaEle',19.5,24.5);
  globalThis.tree=addN('w',25,24,100);
  globalThis.gold=addN('g',24,25,100);
  globalThis.hidden=addN('w',40,24,100);
  globalThis.attack=(target,...units)=>CK_GAME_COMMANDS.execute({type:'attack',entities:units.map(u=>u.netId),target:target.netId},1,2);`);
 for(const order of ['attack(hidden,elephant)','attack(gold,elephant)','attack(tree,foreign)','attack(tree,elephant,scorpion)','attack(tree,scorpion)'])
  assert.equal(c.run(order),false,order);
 assert.equal(c.run('elephant.tg'),null);
 c.run('elephant.st=4');
 assert.equal(c.run('attack(tree,elephant)'),false);
 c.run('elephant.st=2');
 assert.equal(c.run('attack(tree,elephant)'),true);
 assert.equal(c.run('elephant.st'),0);
 c.run('for(let i=0;i<20&&!S.pj.length;i++)upU(elephant,DT);killNode(tree);globalThis.replacement=addN("w",25,24,80);pjs(1)');
 assert.equal(c.run('attack(tree,elephant)'),false);
 assert.equal(c.run('replacement.amt'),80,'a stale bolt cannot clear the new tree');
 assert.equal(c.run('attack(replacement,elephant)'),true);
 c.run('elephant.cd=0;for(let i=0;i<20&&!S.pj.length;i++)upU(elephant,DT);pjs(1)');
 assert.equal(c.run('S.nd[24*W+25]'),null);
});

test('researched Onagers clear nearby trees on impact and reject a forged unupgraded projectile save',()=>{
 const c=fixture();
 c.run(`mode='play';S.civ[0]=6;
  globalThis.shop=addB(0,'siege',12,12,true);
  globalThis.mangonel=addU(0,'mang',20.5,25.5);
  globalThis.tree=addN('w',25,25,100);
  globalThis.nearby=addN('w',26,26,75);
  globalThis.far=addN('w',27,25,50);
  globalThis.mine=addN('g',25,26,100);
  globalThis.attackTree=()=>CK_GAME_COMMANDS.execute({type:'attack',entities:[mangonel.netId],target:tree.netId},0,2);`);
 assert.equal(c.run('attackTree()'),false);
 assert.equal(c.run("research(shop,'onager')"),true);
 assert.equal(c.run('attackTree()'),false,'queued research grants no cutting capability');
 c.run('upB(shop,TE.onager.t)');
 assert.equal(c.run('attackTree()'),true);
 c.run('mangonel.cd=0;upU(mangonel,DT);pjs(DT)');
 assert.equal(c.run('S.pj[0].t===tree&&S.g[25*W+25]===1'),true);
 assert.equal(c.run("saveG(false,'onager-tree')"),true);
 c.run(`const raw=JSON.parse(localStorage.getItem('onager-tree'));
  delete raw.tech[0].onager;
  localStorage.setItem('forged-onager-tree',JSON.stringify(raw));`);
 assert.equal(c.run("loadG(false,'forged-onager-tree')"),false);
 assert.equal(c.run("loadG(false,'onager-tree')"),true);
 c.run('pjs(1)');
 assert.equal(c.run('S.nd[25*W+25]===null&&S.nd[26*W+26]===null'),true);
 assert.equal(c.run('S.g[25*W+25]+S.g[26*W+26]'),0);
 assert.equal(c.run('S.nd[25*W+27].amt'),50);
 assert.equal(c.run('S.nd[26*W+25].amt'),100);
});

test('only upgraded Onagers cut trees around enemy impacts and Siege Onagers have a wider clearing radius',()=>{
 for(const [key,expected] of [[null,[true,true]],['onager',[false,true]],['siegeOnager',[false,false]]]){
  const c=fixture();
  c.run(`S.tech[0]=${JSON.stringify(key?{onager:1,[key]:1}:{})};
   const shooter=addU(0,'mang',20.5,25.5),victim=addU(1,'vil',25.6,25.5);
   addN('w',26,25,80);addN('w',27,25,80);
   launchProjectile(shooter,victim);pjs(1);`);
  assert.deepEqual(Array.from(c.run('[!!S.nd[25*W+26],!!S.nd[25*W+27]]')),expected,key);
 }
});

test('Trebuchet contextual tree orders honor the minimum range and clear only the targeted tree',()=>{
 const c=fixture();
 c.run(`globalThis.treb=addU(0,'treb',23.5,25.5);
  globalThis.tree=addN('w',25,25,100);addN('w',26,25,100);
  S.sel=[treb];fog();tapA(25.5,25.5,false);treb.cd=0;upU(treb,DT);`);
 assert.equal(c.run("treb.o==='a'&&treb.tg===tree&&treb.p.length>0"),true);
 assert.equal(c.run('S.pj.length'),0,'must move out of its minimum range before firing');
 c.run('for(let i=0;i<720&&!S.pj.length;i++)upU(treb,DT);');
 assert.equal(c.run('S.pj.length'),1);
 assert.equal(c.run("saveG(false,'treb-tree')&&loadG(false,'treb-tree')"),true);
 c.run('pjs(1)');
 assert.equal(c.run('S.nd[25*W+25]'),null);
 assert.equal(c.run('S.nd[25*W+26].amt'),100);
});

test('solo siege wheel targets a fixed ground point, fires on reload and stops on command',()=>{
 const c=fixture();
 c.run(`globalThis.siege=addU(0,'mang',20.5,25.5);
  S.tech[0].onager=1;S.sel=[siege];fog();ctr(25.5,25.5);cur={x:CW/2,y:CH/2};
  openRadial(25.5,25.5);menu.items.find(item=>item.l==='Attack Ground').fn();
  E=[];E[1]=true;playCtl(0);`);
 assert.equal(c.run("pat===0&&siege.o==='i'"),true,'B cancels target selection');
 c.run(`openRadial(25.5,25.5);menu.items.find(item=>item.l==='Attack Ground').fn();
  E=[];E[0]=true;playCtl(0);siege.cd=0;upU(siege,DT);`);
 assert.equal(c.run("siege.o==='ag'&&pat===0&&S.pj[0].ground&&S.pj[0].t===null"),true);
 assert.equal(c.run('S.pj[0].tx'),25.5);
 assert.equal(c.run('S.pj[0].ty'),25.5);
 c.run(`globalThis.enemy=addU(1,'vil',25.75,25.5);globalThis.friendly=addU(0,'vil',25.75,25.5);
  globalThis.tree=addN('w',26,25,100);pjs(1);`);
 assert.equal(c.run('S.nd[25*W+26]'),null,'Onager clears trees around an empty aim point');
 assert.equal(c.run('enemy.hp'),c.run('friendly.hp'),'both troops entering the impact area take damage');assert.ok(c.run('friendly.hp<U.vil.hp'));
 c.run('upU(siege,DT)');assert.equal(c.run('S.pj.length'),0);
 c.run('upU(siege,attackReload(siege));');assert.equal(c.run('S.pj[0].tx'),25.5);
 c.run('stopSel();pjs(1);upU(siege,attackReload(siege));');
 assert.equal(c.run("siege.o==='i'&&S.pj.length===0"),true);
});

test('ground attacks reposition at minimum range and save the order and in-flight projectile independently of a target',()=>{
 const c=fixture();
 c.run(`globalThis.siege=addU(0,'treb',23.5,25.5);
  globalThis.tree=addN('w',25,25,100);addN('w',26,25,100);`);
 assert.equal(c.run('orderGroundAttack([siege],{x:25.5,y:25.5},0)'),true);
 c.run('siege.cd=0;upU(siege,DT)');assert.equal(c.run('S.pj.length'),0);
 assert.ok(c.run('siege.p.length>0'));
 c.run('for(let frame=0;frame<720&&!S.pj.length;frame++)upU(siege,DT)');
 assert.equal(c.run('S.pj[0].ground'),true);
 assert.equal(c.run("saveG(false,'ground-flight')"),true);
 const hash=c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 c.run(`const raw=JSON.parse(localStorage.getItem('ground-flight'));
  raw.pj[0].a.k='arc';localStorage.setItem('forged-ground-flight',JSON.stringify(raw));
  raw.pj[0].a.k='treb';raw.us[0].ag.y=W;localStorage.setItem('forged-ground-order',JSON.stringify(raw));`);
 assert.equal(c.run("loadG(false,'forged-ground-flight')"),false);
 assert.equal(c.run("loadG(false,'forged-ground-order')"),false);
 assert.equal(c.run("loadG(false,'ground-flight')"),true);
 assert.equal(c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 c.run('pjs(1);');
 assert.equal(c.run('S.nd[25*W+25]'),null);
 assert.equal(c.run('S.nd[25*W+26].amt'),100);
 assert.equal(c.run("S.us[0].o==='ag'&&S.us[0].ag.x===25.5"),true);
 c.run('applyUnitStance(S.us[0],4);upU(S.us[0],20)');
 assert.equal(c.run("S.us[0].o==='i'&&S.pj.length===0"),true);
});

test('Trebuchets unpack before firing and pack before moving while a released shot still lands',()=>{
 const c=fixture();
 c.run(`globalThis.treb=addU(0,'treb',20.5,25.5);globalThis.house=addB(1,'house',26,25,true);
  addU(1,'mil',22.5,25.5);S.sel=[treb];fog();tapA(26.5,25.5,false);upU(treb,.5);`);
 assert.equal(c.run('trebuchetModeLabel(treb)'),'Unpacking');
 assert.equal(c.run('treb.tg===house'),true,'nearby infantry must not interrupt the siege target');
 assert.equal(c.run('S.pj.length'),0);
 c.run('upU(treb,10.49)');assert.equal(c.run('S.pj.length'),0);
 c.run('upU(treb,.02)');assert.equal(c.run("S.pj.length===1&&!trebuchetPacked(treb)"),true);
 const startingHealth=c.run('house.hp');
 c.run(`orderSel(null,19.5,25.5);upU(treb,1);pjs(1)`);
 assert.equal(c.run('treb.x'),20.5);
 assert.equal(c.run('trebuchetModeLabel(treb)'),'Packing');
 assert.ok(c.run('house.hp')<startingHealth);
 c.run('mv(treb,.1,0);upU(treb,9.98)');
 assert.equal(c.run('treb.x'),20.5,'both movement and collision displacement wait for packing');
 c.run('upU(treb,.04)');assert.equal(c.run('trebuchetPacked(treb)'),true);
 assert.ok(c.run('treb.x')<20.5);
});

test('manual Trebuchet setup survives saving and completed Kataparuto advances it four times faster',()=>{
 const c=fixture();
 c.run(`S.civ[0]=11;globalThis.treb=addU(0,'treb',20.5,25.5);
  globalThis.castle=addB(0,'castle',12,12,true);S.sel=[treb];openMenu();
  menu.items.find(item=>item.l==='Unpack Trebuchet').fn();upU(treb,2);`);
 assert.equal(c.run('treb.trebSwitch.left'),9);
 assert.equal(c.run("research(castle,'ut11p')"),true);
 c.run('upU(treb,1)');assert.equal(c.run('treb.trebSwitch.left'),8);
 assert.equal(c.run("saveG(false,'treb-setup')"),true);
 const hash=c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 c.run(`const raw=JSON.parse(localStorage.getItem('treb-setup'));
  raw.us[0].trebSwitch.left=12;localStorage.setItem('bad-treb-setup',JSON.stringify(raw));`);
 assert.equal(c.run("loadG(false,'bad-treb-setup')"),false);
 assert.equal(c.run("loadG(false,'treb-setup')"),true);
 assert.equal(c.run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 c.run('upB(S.bs[0],TE.ut11p.t);upU(S.us[0],1.99)');
 assert.equal(c.run('trebuchetPacked(S.us[0])'),true);
 c.run('upU(S.us[0],.02)');assert.equal(c.run("!trebuchetPacked(S.us[0])&&S.us[0].o==='i'"),true);
 c.run("S.sel=[S.us[0]];orderTrebuchetMode(S.sel,'pack',0);upU(S.us[0],1);stopSel();upU(S.us[0],3)");
 assert.equal(c.run('S.us[0].trebSwitch'),null);
 assert.equal(c.run('trebuchetPacked(S.us[0])'),false,'stopping retains the last completed form');
});

test('Trebuchet form armour follows the completed setup and survives save and reload',()=>{
 const c=fixture();
 const ui=readFileSync(new URL('../js/ui-commands.js',import.meta.url),'utf8');
 vm.runInContext(ui.slice(ui.indexOf('function stt(a){'),ui.indexOf('// The radial renderer')),c);
 c.run(`S.civ=[5,0];S.tech[0].ut5p=1;
  globalThis.treb=addU(0,'treb',24.5,24.5);globalThis.archer=addU(1,'arc',18.5,24.5);
  globalThis.armour=()=>[combatArmor(treb,'m'),combatArmor(treb,'p'),combatArmor(treb,'s')];`);
 assert.deepEqual(Array.from(c.run('armour()')),[6,8,6]);
 assert.match(c.run('stt(treb)'),/Armor 6\/8/);
 c.run("orderTrebuchetMode([treb],'unpack',0);upU(treb,5)");
 assert.deepEqual(Array.from(c.run('armour()')),[6,8,6]);
 assert.equal(c.run("saveG(false,'treb-armour')&&loadG(false,'treb-armour')"),true);
 c.run('treb=S.us[0];archer=S.us[1];upU(treb,6)');
 assert.deepEqual(Array.from(c.run('armour()')),[5,150,5]);
 assert.match(c.run('stt(treb)'),/Armor 5\/150/);
 const hp=c.run('treb.hp');
 c.run('launchProjectile(archer,treb);pjs(1)');
 assert.equal(c.run('treb.hp'),hp-1,'ordinary arrows still deal the global minimum hit damage');
 c.run("orderTrebuchetMode([treb],'pack',0);upU(treb,10)");
 assert.deepEqual(Array.from(c.run('armour()')),[5,150,5]);
 c.run('upU(treb,1)');
 assert.deepEqual(Array.from(c.run('armour()')),[6,8,6]);
});

test('Mangudai and Elite Mangudai apply siege damage outside ordinary pierce armour',()=>{
 const c=fixture();
 c.run(`S.civ=[2,0];S.tech=[{},{}];S.el.fill(0);
  globalThis.castle=addB(0,'castle',12,12,true);
  globalThis.mangudai=addU(0,'mgd',21.5,24.5);
  globalThis.treb=addU(1,'treb',25.5,24.5);
  globalThis.scorpion=addU(1,'scor',25.5,29.5);
  globalThis.worker=addU(1,'vil',25.5,33.5);
  orderTrebuchetMode([treb],'unpack',1);upU(treb,11);
  globalThis.damage=target=>{target.hp=300;dmgT(mangudai,target);return 300-target.hp};`);
 assert.equal(c.run('damage(treb)'),3);
 assert.equal(c.run("damage(scorpion)-Math.max(0,U.mgd.dmg-combatArmor(scorpion,'p'))"),3);
 assert.equal(c.run("damage(worker)"),c.run("U.mgd.dmg-combatArmor(worker,'p')"));
 assert.equal(c.run("research(castle,'eliteMangudai')"),true);
 assert.equal(c.run('damage(treb)'),3);
 c.run('upB(castle,TE.eliteMangudai.t);treb.hp=300;launchProjectile(mangudai,treb);pjs(1)');
 assert.equal(c.run('treb.hp'),295);
 c.run('S.civ[0]=0');
 assert.equal(c.run('damage(treb)'),3,'a foreign research flag cannot grant the Elite bonus');
});

test('every medieval civilization can buy Castle Age Petards through the authoritative Castle queue',()=>{
 const c=fixture();
 const roster=Array.from(c.run("CIV.slice(0,MEDIEVAL_CIV_COUNT).map((_,i)=>trOf({k:'castle',t:0},[i],[{}],[2]).includes('petard'))"));
 assert.equal(roster.length,56);assert.ok(roster.every(Boolean));
 c.run(`mode='play';S.civ=[0,0];S.tech=[{},{}];S.age[0]=1;
  globalThis.castle=addB(0,'castle',12,12,true);
  globalThis.buy=team=>CK_GAME_COMMANDS.execute({type:'train',entities:[castle.netId],value:'petard'},team,2);`);
 assert.equal(c.run('buy(0)'),false);
 c.run('S.age[0]=2;S.res[0].f=64');
 assert.equal(c.run('buy(0)'),false);
 c.run('S.res[0].f=65;S.res[0].g=20');
 assert.equal(c.run('buy(1)'),false);
 assert.equal(c.run('buy(0)'),true);
 assert.equal(c.run('S.res[0].f+S.res[0].g'),0);
 c.run('upB(castle,24.5)');assert.equal(c.run('S.us.length'),0);
 c.run('upB(castle,.5)');assert.equal(c.run('S.us[0].k'),'petard');
 assert.equal(c.run('S.us[0].hp'),50);
 assert.equal(c.run('unitSight(S.us[0])'),4);
 assert.equal(c.run("combatArmor(S.us[0],'p')"),2);
});

test('Petard attack orders survive reload and spend one unit on an ordered hostile target',()=>{
 const c=fixture();
 c.run(`mode='play';S.civ=[0,0];S.tech=[{},{}];
  globalThis.breacher=addU(0,'petard',20.5,26.5);
  globalThis.wall=addB(1,'wall',24,26,true);
  globalThis.friendly=addU(0,'vil',23.9,26.5);
  globalThis.guard=addU(1,'mil',24,26.9);
  globalThis.untouched=addU(1,'mil',24,28);
  globalThis.attack=target=>CK_GAME_COMMANDS.execute({type:'attack',entities:[breacher.netId],target:target.netId},0,2);`);
 assert.equal(c.run('attack(friendly)'),false);
 assert.equal(c.run('attack(wall)'),true);
 c.run('upU(breacher,DT)');
 assert.equal(c.run("breacher.tg===wall&&breacher.hp===50&&wall.hp>0"),true);
 assert.equal(c.run("saveG(false,'petard-approach')&&loadG(false,'petard-approach')"),true);
 c.run('breacher=S.us[0];wall=S.bs[0];for(let i=0;i<360&&breacher.hp>0;i++)upU(breacher,DT)');
 assert.equal(c.run('wall.hp<=0&&breacher.dead&&breacher.hp===0'),true);
 assert.equal(c.run('S.g[26*W+24]'),0);
 assert.equal(c.run('S.us[1].hp'),c.run('friendly.hp'));
 assert.ok(c.run('S.us[2].hp<guard.hp'));
 assert.equal(c.run('S.us[3].hp'),c.run('untouched.hp'));
 assert.equal(c.run('detonatePetard(breacher)'),false);
});

test('Petard class bonuses distinguish walls, castles and siege without Blacksmith melee upgrades',()=>{
 const c=fixture();
 c.run(`S.civ=[0,0];S.tech=[{forging:1,ironCasting:1,blastFurnace:1},{}];
  globalThis.breacher=addU(0,'petard',20.5,26.5);
  globalThis.damage=target=>{target.hp=3000;dmgT(breacher,target);return 3000-target.hp};`);
 for(const [kind,raw] of [['wall',1425],['gate',1425],['palisade',1425],['castle',625],['house',525]])
  assert.equal(c.run(`const target=addB(1,'${kind}',32,24,true);damage(target)+combatArmor(target,'m')`),raw,kind);
 for(const [kind,raw] of [['treb',85],['vil',25]])
  assert.equal(c.run(`const target=addU(1,'${kind}',32,24);damage(target)+combatArmor(target,'m')`),raw,kind);
});

test('AI queues Petards for known hostile walls and targets their reachable breach',()=>{
 const c=fixture();
 c.run(`S.civ=[0,0];S.tech=[{},{}];S.age[1]=2;
  globalThis.castle=addB(1,'castle',18,18,true);globalThis.tc=addB(1,'tc',10,30,true);
  globalThis.arm=Array.from({length:8},(_,i)=>addU(1,'mil',24+i*.4,25));
  globalThis.gate=addB(0,'gate',30,25,true);globalThis.fort=addB(0,'castle',42,30,true);
  S.ai[1].kn=new Set([fort]);
  globalThis.trainArmy=()=>aiPlanMilitaryTraining(1,{my:arm,arm,vil:[],bl:[castle],tc,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}});`);
 c.run('trainArmy()');assert.notEqual(c.run('castle.q[0].k'),'petard');
 c.run('cancelQ(castle);S.ai[1].kn.add(gate);trainArmy();trainArmy()');
 assert.equal(c.run("castle.q.length===2&&castle.q.every(q=>q.k==='petard')"),true);
 assert.equal(c.run("aiPetardTarget(addU(1,'petard',27.5,25.5),S.ai[1].kn,fort)===gate"),true);
});
