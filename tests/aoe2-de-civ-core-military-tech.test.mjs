import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

// Canonical DE unit-line availability from SiegeEngineers/aoe2techtree
// data/data.json, inspected 24 October 2026. This pinning covers only
// C&K's implemented generic military lines, not every regional replacement.
// India is currently the older C&K name for Hindustanis. Incas deliberately
// retain the game's existing militia line until the regional replacement
// (Champi Warriors in the current data) has been implemented and tested.
// Hussar u: unit 441 / upgrade 428 in the same pinned data snapshot.
// Paladin d adds unit 569 / upgrade 265 from e56728e76b7d08301fba7b18d5f16bc8554c109a.
const EXPECTED=Object.freeze({
 Franks:'mltcphvaeskd',Britons:'mltcphvaesk',Mongols:'mltcpvaesku',
 Byzantines:'mltcphvaeskdu',Persians:'mlphvaesku',Teutons:'mltcphaeskd',
 Celts:'mltcphvaeskdu',Vikings:'mltcpvaesk',Saracens:'mltcpvesku',
 Turks:'mltcvasku',Chinese:'mltcphvaesk',Japanese:'mltcphvaesk',
 Khmer:'mltphvaesku',Hindustanis:'mltcpvesu',Spanish:'mltcphvaeskdu',
 Italians:'mltcpvaesku',Slavs:'mltcphvaesku',Huns:'mltphvaeskdu',
 Goths:'mltcphvaesku',Aztecs:'mltcpe',Mayans:'mltphe',
 Incas:'mltcphe',Ethiopians:'mltphvaesku',Malians:'mltcpvaesk',
 Koreans:'mltcphvaesku',Magyars:'mltcphvaeskdu'
});
const TECHS=Object.freeze({
 man:['m','bar'],longs:['l','bar'],twohand:['t','bar'],champ:['c','bar'],
 pike:['p','bar'],halb:['h','bar'],lcav:['v','stable'],
 cavl:['a','stable'],pala:['d','stable'],huss:['u','stable'],elsk:['e','rng']
});
const UNITS=Object.freeze({scout:'s',knight:'k'});

function fixture(){
 const {source,sandbox}=headlessGame();
 const network=['network-sync','network-commands']
  .map(k=>readFileSync(new URL('../js/'+k+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInNewContext(source+'\n'+network+`
  seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;
  startAge=3;startRes=3;startArmy=0;start();snd=0;
  S.civ=[0,1];S.us=[];S.bs=[];S.nodes=[];S.rel=[];
  S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);
  S.ex.fill(1);S.vs.fill(1);S.age=[3,3];S.tech=[{},{}];
  S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));
  globalThis.structures={
   bar:addB(0,'bar',12,12,true),
   rng:addB(0,'rng',22,12,true),
   stable:addB(0,'stable',32,12,true),
   castle:addB(0,'castle',42,12,true),
   enemyStable:addB(1,'stable',52,12,true),
   enemyBarracks:addB(1,'bar',52,22,true)
  };
  globalThis.runMilitary=code=>eval(code);
 `,sandbox,{timeout:15000});
 return code=>sandbox.runMilitary(code);
}

test('all 26 civilizations have source-pinned infantry, skirmisher and cavalry tier restrictions',()=>{
 const c=fixture();
 const entries=JSON.parse(c('JSON.stringify(CIV.slice(0,26).map(x=>[x.n,CIV_CORE_MILITARY[x.n]]))'));
 assert.deepEqual(entries,Object.entries(EXPECTED),'no civilization silently defaults to all units');
 const flags=Object.values(TECHS).map(([flag])=>flag).concat(Object.values(UNITS));
 assert.equal(new Set(flags).size,flags.length,'unit-line capability flags must be unique');
 for(const [name,tier] of Object.entries(EXPECTED)){
  assert.match(tier,/^[mltcphvaeskdu]*$/,name+' has an undocumented capability flag');
  assert.equal(new Set(tier).size,tier.length,name+' has no duplicate capability');
 }
 assert.ok(!EXPECTED.Aztecs.includes('k')&&!EXPECTED.Mayans.includes('s')&&!EXPECTED.Incas.includes('k'),
  'American civilizations cannot recruit ordinary cavalry');
 assert.ok(!EXPECTED.Hindustanis.includes('k'),'Hindustanis lack Knights');
 assert.ok(!EXPECTED.Teutons.includes('v'),'Teutons have no Light Cavalry upgrade');
 assert.ok(!EXPECTED.Turks.includes('p')&&!EXPECTED.Turks.includes('e'),
  'Turks lack Pikeman and Elite Skirmisher');
 assert.ok(!EXPECTED.Mongols.includes('h'),'Mongols do not research Halberdier');
 assert.ok(EXPECTED.Franks.includes('a'),'Franks retain Cavalier upgrade');
});

test('barracks, archery range and stable technology lists hide forbidden upgrades for each civilization',()=>{
 const c=fixture();
 for(const [i,[civName,flags]] of Object.entries(EXPECTED).entries()){
  c(`S.civ[0]=${i};S.tech[0]={}`);
  assert.equal(c('CIV[S.civ[0]].n'),civName);
  for(const [key,[flag,building]] of Object.entries(TECHS)){
   const ok=flags.includes(flag);
   const listed=c(`rsOf(structures.${building}).includes('${key}')`);
   assert.equal(listed,ok,civName+' '+key+' catalog eligibility');
   const menu=JSON.parse(c(`JSON.stringify(CK_GAME_COMMANDS.buildingOptions(S,0,structures.${building}))`));
   assert.equal(menu.some(x=>x.type==='research'&&x.value===key),ok,civName+' '+key+' authenticated UI');
  }
  assert.equal(c('rsOf(structures.rng).includes("xbow")'),EXPLICIT_ARCHERY(civName).includes('x') /* dynamic shared research unaffected */);
 }
});

function EXPLICIT_ARCHERY(name){
 return {Franks:'x',Britons:'xa',Mongols:'xat',Byzantines:'xat',Persians:'xt',Teutons:'x',Celts:'x',
 Vikings:'xa',Saracens:'xat',Turks:'xt',Chinese:'xat',Japanese:'xat',Khmer:'xa',Hindustanis:'xt',
 Spanish:'t',Italians:'xat',Slavs:'x',Huns:'xt',Goths:'x',Aztecs:'xa',Mayans:'xat',
 Incas:'xat',Ethiopians:'xat',Malians:'xat',Koreans:'xat',Magyars:'xat'}[name];
}

test('research() never charges for forbidden tier; allowed tiers still cost and queue correctly',()=>{
 const c=fixture();
 for(const [i,[civ,flags]] of Object.entries(EXPECTED).entries()){
  c(`S.civ[0]=${i};S.age[0]=3;S.tech[0]={};S.res[0]={f:10000,w:10000,g:10000,s:10000}`);
  for(const [key,[flag,building]] of Object.entries(TECHS)){
   c(`S.tech[0]={};S.bs.forEach(b=>{if(b.t===0){b.rs=null;b.q=[]}});S.res[0]={f:10000,w:10000,g:10000,s:10000}`);
   if(key==='pala')c('S.tech[0].cavl=1');
   if(key==='huss')c('S.tech[0].lcav=1');
   if(key==='longs')c('S.tech[0].man=1');
   if(key==='twohand')c('S.tech[0].longs=1');
   if(key==='champ')c('S.tech[0].twohand=1');
   if(key==='halb')c('S.tech[0].pike=1');
   const balance=c('JSON.stringify(S.res[0])'),ok=flags.includes(flag)&&!(civ==='Turks'&&['lcav','huss'].includes(key))&&!(civ==='Ethiopians'&&key==='pike');
   assert.equal(c(`research(structures.${building},'${key}')`),ok,civ+' '+key+' research');
   if(ok){
    assert.equal(c(`structures.${building}.rs.k`),key,civ+' research queue');
    assert.notEqual(c('JSON.stringify(S.res[0])'),balance,civ+' spends resources');
   }else{
    assert.equal(c(`structures.${building}.rs===null`),true,'research remains unqueued');
    assert.equal(c('JSON.stringify(S.res[0])'),balance,civ+' forbidden research is free of side effects');
   }
  }
 }
});

test('Scout and Knight training respects faction, plus old castle recruit lists and direct calls',()=>{
 const c=fixture();
 for(const [i,[name,flags]] of Object.entries(EXPECTED).entries()){
  c(`S.civ[0]=${i};S.tech[0]={};S.res[0]={f:10000,w:10000,g:10000,s:10000};structures.stable.q=[];structures.castle.q=[]`);
  for(const [key,flag] of Object.entries(UNITS)){
   const allowed=flags.includes(flag);
   const menu=c(`trOf(structures.stable).includes('${key}')`);
   assert.equal(menu,allowed,name+' '+key+' in Stable');
   const castle=c(`trOf(structures.castle).includes('${key}')`);
   if(key==='knight')assert.equal(castle,allowed,name+' must not recruit hidden Knight at Castle');
   const budget=c('JSON.stringify(S.res[0])');
   assert.equal(c(`train(structures.stable,'${key}')`),allowed,name+' '+key+' direct training');
   if(allowed){assert.notEqual(c('JSON.stringify(S.res[0])'),budget);c('structures.stable.q=[]')}
   else{assert.equal(c('JSON.stringify(S.res[0])'),budget);assert.equal(c('structures.stable.q.length'),0)}
  }
 }
});

test('authenticated commands reject prohibited unit training and research without charging either kingdom',()=>{
 const c=fixture();
 c("S.civ=[19,0];S.age=[3,3];S.tech=[{},{}];globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})");
 const packet=(sid,team,seq,entity,type,key)=>({sid,team,seq,frame:6,order:{type,entities:[entity],value:key}});
 const hostStable=c('structures.stable.netId'),guestStable=c('structures.enemyStable.netId');
 const p1=packet('host',0,1,hostStable,'train','knight');
 const p2=packet('host',0,2,hostStable,'research','cavl');
 const p3=packet('guest',1,1,guestStable,'train','knight');
 c(`host.receive({...(${JSON.stringify(p1)}),v:CK_SIM_SYNC.VERSION},'host',2)`);
 c(`host.receive({...(${JSON.stringify(p2)}),v:CK_SIM_SYNC.VERSION},'host',2)`);
 c(`host.receive({...(${JSON.stringify(p3)}),v:CK_SIM_SYNC.VERSION},'guest',2)`);
 const before=c('JSON.stringify(S.res)');
 const applied=JSON.parse(c('JSON.stringify(host.applyFrame(6))'));
 assert.ok(applied.filter(x=>!x.ok).length>=2,'host rejects unaffordable-to-faction commands');
 assert.ok(applied.some(x=>x.ok),'guest Franks have allowed Knight recruitment');
 assert.equal(c('JSON.stringify(S.res[0])'),JSON.stringify(JSON.parse(before)[0]));
 assert.notEqual(c('JSON.stringify(S.res[1])'),JSON.stringify(JSON.parse(before)[1]));
});

test('pre-restriction army and research in old save remain loadable but cannot be newly queued',()=>{
 const c=fixture();
 c("S.civ=[19,0];globalThis.knight=addU(0,'knight',10.5,30.5);structures.stable.q=[{k:'knight',t:10}];structures.bar.rs={k:'halb',t:11}");
 assert.equal(c('saveG()'),true);
 assert.equal(c('loadG()'),true);
 assert.equal(c("S.us.some(u=>u.t===0&&u.k==='knight')"),true,'existing historical soldiers survive');
 assert.equal(c("S.bs.some(b=>b.t===0&&b.k==='stable'&&b.q.some(q=>q.k==='knight'))"),true,'old queue is not silently lost');
 assert.equal(c("S.bs.some(b=>b.t===0&&b.k==='bar'&&b.rs?.k==='halb')"),true,'old research remains in progress');
 assert.equal(c("rsOf(S.bs.find(b=>b.t===0&&b.k==='bar')).includes('halb')"),false);
 assert.equal(c("trOf(S.bs.find(b=>b.t===0&&b.k==='stable')).includes('knight')"),false);
});

test('paid Cavalier to Paladin upgrades existing and newly trained units without affecting other teams',()=>{
 const c=fixture();c("globalThis.rider=addU(0,'knight',16.5,30.5);rider.hp=80;globalThis.dead=addU(0,'knight',18.5,30.5);dead.hp=0;globalThis.foreign=addU(1,'knight',20.5,30.5)");
 assert.equal(c("research(structures.stable,'pala')"),false,'Cavalier is required');
 assert.equal(c("research(structures.stable,'cavl')"),true);c('upB(structures.stable,80)');
 assert.equal(c('rider.hp'),100);assert.equal(c('mhp(rider)'),120);
 assert.equal(c("research(structures.stable,'pala')"),true);c('upB(structures.stable,169)');
 assert.equal(c("unitName('knight',0)"),'Cavalier');c('upB(structures.stable,1)');
 assert.equal(c("unitName('knight',0)"),'Paladin');assert.equal(c('rider.hp'),140);assert.equal(c('mhp(rider)'),160);
 assert.equal(c('dead.hp'),0);assert.equal(c('foreign.hp'),100);assert.equal(c('attackReload(rider)'),1.9);assert.equal(c('unitSpeed(rider)'),1.35);
 c("globalThis.newRider=addU(0,'knight',22.5,30.5)");assert.equal(c('newRider.hp'),160);
 assert.equal(c('S.res[0].f'),8400);assert.equal(c('S.res[0].g'),8950);
 c("globalThis.victim=addU(1,'vil',24.5,30.5);victim.hp=1000;dmgT(rider,victim)");assert.equal(c('1000-victim.hp'),14);
 c("globalThis.bow=addU(1,'arc',26.5,30.5);rider.hp=1000;dmgT(bow,rider)");assert.equal(c('1000-rider.hp'),1,'Paladin has three base pierce armor');
 c('foreign.t=0;S.tech[0].pala=0;foreign.hp=1000;dmgT(bow,foreign)');assert.equal(c('1000-foreign.hp'),2,'Cavalier retains two base pierce armor');
});

test('Paladin research keeps its age, affordability and duplicate-research gates',()=>{
 const c=fixture();c('S.tech[0].cavl=1;S.age[0]=2');const before=c('JSON.stringify(S.res)');
 assert.equal(c("research(structures.stable,'pala')"),false);assert.equal(c('JSON.stringify(S.res)'),before);
 c('S.age[0]=3;S.res[0].f=1299');assert.equal(c("research(structures.stable,'pala')"),false);
 c('S.res[0].f=1300;S.res[0].g=750');assert.equal(c("research(structures.stable,'pala')"),true);
 const paid=c('JSON.stringify(S.res)');assert.equal(c("research(structures.stable,'pala')"),false);assert.equal(c('JSON.stringify(S.res)'),paid);
 c('upB(structures.stable,170)');assert.equal(c("research(structures.stable,'pala')"),false);
});

test('in-progress Paladin research and completed unit stats survive current-build save/load',()=>{
 const c=fixture();c("S.tech[0].cavl=1;S.tech[0].hpb={knight:20};S.tech[0].atkb={knight:2};globalThis.rider=addU(0,'knight',16.5,30.5);globalThis.stableId=structures.stable.netId;globalThis.riderId=rider.netId;research(structures.stable,'pala');upB(structures.stable,60)");
 assert.equal(c('saveG()'),true);assert.equal(c('loadG()'),true);
 c('structures.stable=S.bs.find(b=>b.netId===stableId);rider=S.us.find(u=>u.netId===riderId)');assert.equal(c('structures.stable.rs.t'),110);
 c('upB(structures.stable,110)');assert.equal(c('mhp(rider)'),160);assert.equal(c("unitName('knight',0)"),'Paladin');
 assert.equal(c('saveG()'),true);assert.equal(c('loadG()'),true);assert.equal(c('S.tech[0].hpb.knight'),60);assert.equal(c('S.tech[0].atkb.knight'),4);
});

test('AI waits for four Knights before buying the expensive Paladin upgrade',()=>{
 const c=fixture();c("S.civ[1]=0;S.tech[1]={cavl:1,blood:1,husb:1,lcav:1};S.age[1]=3;globalThis.army=[0,1,2].map(i=>addU(1,'knight',60.5+i,30.5));globalThis.plan=()=>aiPlanResearch(1,{my:army,vil:[],arm:army,bl:[structures.enemyStable],tc:structures.enemyStable,R:S.res[1],humanShips:[],composition:{humanCav:0,humanInf:0,humanRanged:0,humanSiege:0}});plan()");
 assert.equal(c('structures.enemyStable.rs==null'),true);
 c("army.push(addU(1,'knight',63.5,30.5));plan()");assert.equal(c('structures.enemyStable.rs.k'),'pala');
});

test('paid Light Cavalry to Hussar preserves damage, costs and the scout identity for all soldiers',()=>{
 const c=fixture();c("S.civ[0]=2;globalThis.rider=addU(0,'scout',16.5,30.5);rider.hp-=15;globalThis.dead=addU(0,'scout',18.5,30.5);dead.hp=0;globalThis.foreign=addU(1,'scout',20.5,30.5)");
 assert.equal(c("research(structures.stable,'huss')"),false,'Light Cavalry is required');
 assert.equal(c("research(structures.stable,'lcav')"),true);c('upB(structures.stable,45)');
 assert.equal(c('rider.hp'),63);assert.equal(c('mhp(rider)'),78);
 assert.equal(c("research(structures.stable,'huss')"),true);c('upB(structures.stable,49)');
 assert.equal(c("unitName('scout',0)"),'Light Cavalry');c('upB(structures.stable,1)');
 assert.equal(c("unitName('scout',0)"),'Hussar');assert.equal(c('rider.hp'),83);assert.equal(c('mhp(rider)'),98);
 assert.equal(c('dead.hp'),0);assert.equal(c('foreign.hp'),45);assert.equal(c('attackReload(rider)'),1.9);assert.equal(c('attackReload(foreign)'),2);assert.equal(c('unitSpeed(rider)'),1.5);
 assert.equal(c('S.res[0].f'),9350);assert.equal(c('S.res[0].g'),9350);
 c("globalThis.monk=addU(1,'mon',24.5,30.5);monk.hp=1000;dmgT(rider,monk)");assert.equal(c('1000-monk.hp'),19,'seven base attack plus twelve anti-Monk bonus');
 c("globalThis.victim=addU(1,'vil',26.5,30.5);victim.hp=1000;dmgT(rider,victim)");assert.equal(c('1000-victim.hp'),7,'Hussar retains Light Cavalry attack against other units');
 c("globalThis.newRider=addU(0,'scout',28.5,30.5)");assert.equal(c('newRider.hp'),98);
 assert.equal(c("research(structures.stable,'blood')"),true);c('upB(structures.stable,TE.blood.t)');assert.equal(c('mhp(rider)'),118);assert.equal(c("addU(0,'scout',30.5,30.5).hp"),118,'Bloodlines stacks for future Hussars');
 assert.equal(c('rider.k'),'scout');assert.equal(c('foreign.k'),'scout');
});

test('Hussar research enforces Imperial Age, affordability and duplicate-research gates',()=>{
 const c=fixture();c('S.civ[0]=2;S.tech[0].lcav=1;S.age[0]=2');const before=c('JSON.stringify(S.res)');
 assert.equal(c("research(structures.stable,'huss')"),false);assert.equal(c('JSON.stringify(S.res)'),before);
 c('S.age[0]=3;S.res[0].f=499');assert.equal(c("research(structures.stable,'huss')"),false);
 c('S.res[0].f=500;S.res[0].g=599');assert.equal(c("research(structures.stable,'huss')"),false);
 c('S.res[0].g=600');assert.equal(c("research(structures.stable,'huss')"),true);
 const paid=c('JSON.stringify(S.res)');assert.equal(c("research(structures.stable,'huss')"),false);assert.equal(c('JSON.stringify(S.res)'),paid);
 c('upB(structures.stable,50)');assert.equal(c("research(structures.stable,'huss')"),false);
});

test('active Hussar research and completed stats survive current-build save/load',()=>{
 const c=fixture();c("S.civ[0]=2;S.tech[0]={lcav:1,hpb:{scout:15},atkb:{scout:2}};globalThis.rider=addU(0,'scout',16.5,30.5);globalThis.stableId=structures.stable.netId;globalThis.riderId=rider.netId;research(structures.stable,'huss');upB(structures.stable,20)");
 assert.equal(c('saveG()'),true);assert.equal(c('loadG()'),true);
 c('structures.stable=S.bs.find(b=>b.netId===stableId);rider=S.us.find(u=>u.netId===riderId)');assert.equal(c('structures.stable.rs.t'),30);
 c('upB(structures.stable,30)');assert.equal(c('mhp(rider)'),98);assert.equal(c("unitName('scout',0)"),'Hussar');assert.equal(c('attackReload(rider)'),1.9);
 assert.equal(c('saveG()'),true);assert.equal(c('loadG()'),true);assert.equal(c('S.tech[0].hpb.scout'),30);assert.equal(c('S.tech[0].atkb.scout'),2);
});

test('AI waits for four fielded Scouts before buying Hussar',()=>{
 const c=fixture();c("S.civ[1]=2;S.tech[1]={cavl:1,hcamel:1,blood:1,husb:1,lcav:1};S.age[1]=3;globalThis.army=[0,1,2].map(i=>addU(1,'scout',60.5+i,30.5));globalThis.plan=()=>aiPlanResearch(1,{my:army,vil:[],arm:army,bl:[structures.enemyStable],tc:structures.enemyStable,R:S.res[1],humanShips:[],composition:{humanCav:0,humanInf:0,humanRanged:0,humanSiege:0}});plan()");
 assert.equal(c('structures.enemyStable.rs==null'),true);
 c("army.push(addU(1,'scout',63.5,30.5));plan()");assert.equal(c('structures.enemyStable.rs.k'),'huss');
});


test('Persian Savar replaces Paladin and upgrades living and future cavalry',()=>{
 const c=fixture();
 c("S.civ=[4,0];globalThis.rider=addU(0,'knight',16.5,30.5);rider.hp=80;globalThis.foreign=addU(1,'knight',20.5,30.5)");
 assert.equal(c("rsOf(structures.stable).includes('savar')"),true);
 assert.equal(c("rsOf(structures.stable).includes('pala')"),false);
 assert.equal(c("rsOf(structures.enemyStable).includes('savar')"),false);
 assert.equal(c("research(structures.stable,'savar')"),false);
 assert.equal(c("research(structures.stable,'cavl')"),true);
 c("upB(structures.stable,TE.cavl.t);S.age[0]=2");
 assert.equal(c("research(structures.stable,'savar')"),false);
 c("S.age[0]=3");
 assert.equal(c("research(structures.stable,'savar')"),true);
 c("upB(structures.stable,TE.savar.t)");
 assert.equal(c("unitName('knight',0)"),'Savar');
 assert.equal(c('mhp(rider)'),145);
 assert.equal(c('rider.hp'),125);
 assert.equal(c("combatArmor(rider,'m')"),3);
 assert.equal(c("combatArmor(rider,'p')"),4);
 assert.equal(c('attackReload(rider)'),1.8);
 assert.equal(c('foreign.hp'),100);
 assert.equal(c("factionCounterBonus(rider,{k:'arc',t:1},0)"),4);
 assert.equal(c("factionCounterBonus(foreign,{k:'arc',t:0},0)"),0);
 c("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.equal(c("factionCounterBonus(foreign,{k:'arc',t:0},0)"),2);
 c("S.dip[0][1]=S.dip[1][0]='enemy'");
 assert.equal(c("factionCounterBonus(rider,{k:'mil',t:1},0)"),0);
 assert.equal(c("train(structures.stable,'knight')"),true);
 c("upB(structures.stable,U.knight.t)");
 assert.equal(c("S.us.filter(u=>u.k==='knight'&&u.t===0).at(-1).hp"),145);
});


test('authenticated Stable orders use the regional upgrade and current projected research menu',()=>{
 const c=fixture();
 c("S.civ=[0,32];S.tech[1]={lcav:1};globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})");
 const entity=c('structures.enemyStable.netId');
 const order=(seq,frame,type,value)=>c(`host.receive({v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:${seq},frame:${frame},order:{type:'${type}',entities:['${entity}'],value:'${value}'}},'guest',${frame-4})`);
 assert.equal(c("CK_GAME_COMMANDS.buildingOptions(S,1,structures.enemyStable).find(o=>o.value==='wingedHussar').cost.g"),800);
 order(1,6,'research','huss');
 assert.equal(c('host.applyFrame(6)[0].ok'),false);
 order(2,7,'research','wingedHussar');
 assert.equal(c('host.applyFrame(7)[0].ok'),true);
 c('upB(structures.enemyStable,60)');
 order(3,8,'train','winged');
 assert.equal(c('host.applyFrame(8)[0].ok'),true);
 assert.equal(c('structures.enemyStable.q[0].k'),'winged');
});

test('AI researches Winged Hussar with a pair of fielded Light Cavalry',()=>{
 const c=fixture();
 c("S.civ[1]=35;S.tech[1]={cavl:1,hcamel:1,blood:1,husb:1,lcav:1};globalThis.first=addU(1,'scout',60.5,30.5);globalThis.plan=()=>aiPlanResearch(1,{...aiTeamRoster(1),tc:structures.enemyStable,R:S.res[1],humanShips:[],composition:{humanCav:0,humanInf:0,humanRanged:0,humanSiege:0}});plan()");
 assert.equal(c('structures.enemyStable.rs==null'),true);
 c("globalThis.second=addU(1,'scout',61.5,30.5);plan()");
 assert.equal(c('structures.enemyStable.rs.k'),'wingedHussar');
 c('upB(structures.enemyStable,60)');
 assert.equal(c("first.k==='winged'&&second.k==='winged'"),true);
});

test('Turkish age advances grant the Scout line and Chemistry without a Stable or University purchase',()=>{
 const c=fixture();
 c(`S.civ=[9,1];S.age=[1,1];S.bs=[];S.tech=[{},{}];
  globalThis.home=addB(0,'tc',17,19,true);
  globalThis.rider=addU(0,'scout',20,20);
  globalThis.enemy=addU(1,'scout',29,24);
  rider.hp-=8;
  globalThis.baseScout=mhp(rider);
  globalThis.workshop=addB(0,'siege',34,24,true);
  globalThis.advance=()=>{home.rs={k:'age',t:1};upB(home,1);};`);
 const values=()=>JSON.parse(c('JSON.stringify([unitName(rider.k,0),rider.hp,mhp(rider),enemy.hp])'));
 const base=c('baseScout');
 assert.deepEqual(values(),['Scout Cavalry',base-8,base,base]);
 const resources=c('JSON.stringify(S.res)');
 c('advance()');
 assert.deepEqual(values(),['Light Cavalry',base+7,base+15,base]);
 assert.equal(c('S.tech[0].chem'),undefined);
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'train',entities:[workshop.netId],value:'bomb'},0,1)"),false);
 c('advance()');
 assert.deepEqual(values(),['Hussar',base+22,base+30,base]);
 assert.equal(c('S.tech[0].chem'),1);
 assert.equal(c('S.tech[0].atkb.bomb'),1);
 assert.equal(c('S.tech[0].atkb.scout'),2);
 assert.equal(c('S.tech[1].chem'),undefined);
 assert.equal(c('JSON.stringify(S.res)'),resources);
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'train',entities:[workshop.netId],value:'bomb'},0,1)"),true);
 c("globalThis.turkStable=addB(0,'stable',24,28,true)");
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'research',entities:[turkStable.netId],value:'huss'},0,1)"),false);
 assert.equal(c("addU(0,'scout',21,24).hp"),base+30);
 assert.equal(c("saveG(false,'turks-age-research')&&loadG(false,'turks-age-research')"),true);
 c("rider=S.us.find(u=>u.netId===rider.netId);enemy=S.us.find(u=>u.netId===enemy.netId);grantCivilizationAgeResearch(0)");
 assert.deepEqual(values(),['Hussar',base+22,base+30,base]);
 assert.equal(c('S.tech[0].atkb.bomb'),1);
});

test('Turkish advanced starts and Deathmatch receive the appropriate free research once',()=>{
 const c=fixture();
 for(const [age,mode,expected] of [[0,0,[0,0,0]],[2,0,[1,0,0]],[3,0,[1,1,1]],[0,1,[1,1,1]]]){
  c(`seedOv=123456;civ=9;aiCiv=1;startAge=${age};gameMode=${mode};startArmy=1;start()`);
  const status=team=>JSON.parse(c(`JSON.stringify(['lcav','huss','chem'].map(k=>S.tech[${team}][k]||0))`));
  assert.deepEqual(status(0),expected);
  assert.deepEqual(status(1),[0,0,0]);
  assert.equal(c("S.us.filter(u=>u.t===0&&u.k==='scout').every(u=>u.hp===mhp(u))"),true);
 }
});

test('Ethiopian age completions pay once and Castle Age upgrades existing and future Spearmen for free',()=>{
 const c=fixture();
 c(`S.civ=[22,0];S.age=[0,0];
  globalThis.tc=addB(0,'tc',16,26,true);
  globalThis.injured=addU(0,'spear',26,26);injured.hp-=6;
  globalThis.enemy=addU(1,'spear',27,27)`);
 assert.equal(c("research(structures.bar,'pike')"),false);
 for(const age of [1,2,3]){
  c("tc.rs={k:'age',t:2};upB(tc,1)");
  assert.equal(c("S.res[0].g"),10000+100*(age-1));
  c("upB(tc,1);upB(tc,1);grantCivilizationAgeResearch(0)");
  for(const resource of ['f','g']){
   assert.equal(c('S.res[0].'+resource),10000+100*age);
   assert.equal(c('S.res[1].'+resource),10000);
  }
  assert.equal(c('!!S.tech[0].pike'),age>=2);
  assert.equal(c('injured.hp'),c('U.spear.hp')-6+(age>=2?10:0));
  assert.equal(c('enemy.hp'),c('U.spear.hp'));
 }
 assert.equal(c("research(structures.bar,'pike')"),false);
 assert.equal(c("addU(0,'spear',25,25).hp"),c('U.spear.hp+10'));
 assert.equal(c("research(structures.bar,'halb')"),true);
});

test('Ethiopian Archer-line cadence stacks with Thumb Ring and excludes other ranged troops',()=>{
 const c=fixture();
 c('S.civ=[22,0]');
 for(const thumb of [0,1]){
  c('S.tech[0].thumb=S.tech[1].thumb='+thumb);
  for(const k of ['arc','xbow','cavarch','skirm','shotel','scor']){
   const ratio=c("attackReload({t:1,k:'"+k+"'})/attackReload({t:0,k:'"+k+"'})");
   assert.ok(Math.abs(ratio-(['arc','xbow'].includes(k)?1.18:1))<1e-9,k);
  }
 }
});

test('Ethiopian advanced starts grant Pikeman without crediting skipped age advances',()=>{
 const c=fixture();
 for(const [age,mode] of [[0,0],[2,0],[3,0],[0,1]]){
  c(`seedOv=123456;civ=22;aiCiv=1;startAge=${age};gameMode=${mode};startArmy=1;start()`);
  assert.equal(c('!!S.tech[0].pike'),age>=2||mode===1);
  assert.equal(c('!!S.tech[1].pike'),false);
  assert.equal(c('S.res[0].f'),c('S.res[1].f'));
  assert.equal(c('S.res[0].g'),c('S.res[1].g'));
 }
});
