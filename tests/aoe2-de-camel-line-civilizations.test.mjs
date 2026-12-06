import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
import {readBrowserSubset} from '../scripts/runtime-sources.mjs';

const config=readFileSync(new URL('../js/config.js',import.meta.url),'utf8');
const {U,TE,B}=vm.runInNewContext(config+'\n;({U,TE,B})');
const clean=x=>JSON.parse(JSON.stringify(x));
// Data source: SiegeEngineers/aoe2techtree data/data.json
// at c4f7da961e82a8231b1ba49459949c4d6e479bc8; base Camel 329,
// Heavy Camel 330, upgrade 236. Hindustanis = game's historical "Indians".
const CAMEL_CIVS=['Mongols','Byzantines','Persians','Saracens','Turks','Indians','Ethiopians','Malians'];
const CIV_NAMES=['Franks','Britons','Mongols','Byzantines','Persians','Teutons','Celts',
 'Vikings','Saracens','Turks','Chinese','Japanese','Khmer','Indians','Spanish',
 'Italians','Slavs','Huns','Goths','Aztecs','Mayans','Incas','Ethiopians','Malians',
 'Koreans','Magyars'];

function game(){
 const {source,sandbox}=headlessGame();
 const network=readBrowserSubset(['./js/network-sync.js','./js/network-commands.js'])
  .map(({source})=>source).join('\n');
 vm.runInNewContext(source+'\n'+network+`
 seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;startArmy=0;start();snd=0;
 S.civ=[2,0];S.us=[];S.bs=[];S.nodes=[];S.rel=[];
 S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);
 S.age=[3,3];S.tech=[{},{}];
 S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));
 globalThis.our=addB(0,'stable',13,13,true);
 globalThis.enemyStable=addB(1,'stable',33,13,true);
 globalThis.evalCamel=code=>eval(code);
 `,sandbox,{timeout:15000});
 return code=>sandbox.evalCamel(code);
}

test('Camel Rider and Heavy Camel source values are reflected in real unit and tech tables',()=>{
 for(const [key,value] of Object.entries({
  hp:100,sp:1.45,dmg:6,rng:.9,cd:2,arm:0,t:22,age:2,cost:{f:55,g:60}
 }))assert.deepEqual(clean(U.camel[key]),value,'camel '+key);
 assert.deepEqual(clean(TE.hcamel.cost),{f:325,g:360});
 assert.equal(TE.hcamel.t,105);
 assert.equal(TE.hcamel.age,3);
 assert.deepEqual(clean(TE.hcamel.hpb),{camel:20});
 assert.deepEqual(clean(TE.hcamel.atkb),{camel:1});
 assert.ok(B.stable.tr.includes('camel'));
 assert.ok(B.stable.rs.includes('hcamel'));
});

test('all 26 factions source-gate Camel production and Imperial Heavy Camel research',()=>{
 const c=game();
 assert.deepEqual(JSON.parse(c('JSON.stringify(CIV.slice(0,26).map(x=>x.n))')),CIV_NAMES);
 assert.deepEqual(JSON.parse(c('JSON.stringify(REGIONAL_UNIT_ACCESS.find(r=>r.unit==="camel").civilizations.filter(i=>i<26).map(i=>CIV[i].n))')),CAMEL_CIVS,
  'Stable Camel and Heavy Camel research share the one regional availability catalogue');
 for(const [i,name] of CIV_NAMES.entries()){
  const yes=CAMEL_CIVS.includes(name);
  c(`S.civ[0]=${i};S.tech[0]={};our.q=[];our.rs=null;S.res[0]={f:10000,w:10000,g:10000,s:10000}`);
  assert.equal(c("trOf(our).includes('camel')"),yes,name+' trainable');
  assert.equal(c("rsOf(our).includes('hcamel')"),yes,name+' research');
  const items=JSON.parse(c('JSON.stringify(CK_GAME_COMMANDS.buildingOptions(S,0,our))'));
  assert.equal(items.some(x=>x.type==='train'&&x.value==='camel'),yes,name+' multiplayer training menu');
  assert.equal(items.some(x=>x.type==='research'&&x.value==='hcamel'),yes,name+' multiplayer research menu');
  const resources=c('JSON.stringify(S.res[0])');
  assert.equal(c("train(our,'camel')"),yes,name+' direct training');
  if(yes){assert.notEqual(c('JSON.stringify(S.res[0])'),resources);c('our.q=[]')}
  else{assert.equal(c('JSON.stringify(S.res[0])'),resources);assert.equal(c('our.q.length'),0)}
  const budget=c('JSON.stringify(S.res[0])');
  assert.equal(c("research(our,'hcamel')"),yes,name+' direct research');
  if(yes){assert.equal(c('our.rs.k'),'hcamel');assert.notEqual(c('JSON.stringify(S.res[0])'),budget)}
  else{assert.equal(c('our.rs===null'),true);assert.equal(c('JSON.stringify(S.res[0])'),budget)}
 }
});

test('Camel anti-cavalry counters, Heavy Camel bonus, HP and display change on research',()=>{
 const c=game();
 c("globalThis.camel=addU(0,'camel',15.5,19.5);globalThis.knight=addU(1,'knight',19.5,19.5);globalThis.enemyCamel=addU(1,'camel',20.5,19.5);globalThis.villager=addU(1,'vil',21.5,19.5)");
 const hit=(t)=>{c(t+'.hp=1000;dmgT(camel,'+t+')');return 1000-c(t+'.hp')};
 assert.equal(c('unitSpeed(camel)'),1.45);
 assert.equal(hit('knight'),13,'6 attack plus 9 cavalry bonus minus 2 Knight melee armor');
 assert.equal(hit('enemyCamel'),11,'6 attack plus 5 against the Camel class');
 assert.equal(hit('villager'),6,'no invented extra damage to villagers');
 c('camel.hp=87');
 const id=c('camel.netId');
 const before=c('JSON.stringify(S.res[0])');
 assert.equal(c("research(our,'hcamel')"),true);
 assert.equal(c('our.rs.t'),105);
 assert.notEqual(c('JSON.stringify(S.res[0])'),before);
 c('upB(our,105)');
 assert.equal(c('S.tech[0].hcamel'),1);
 assert.equal(c('camel.hp'),107,'upgraded unit retains its existing 13 damage');
 assert.equal(c('mhp(camel)'),120);
 assert.equal(c('camel.netId'),id,'upgrade keeps entity/network identity');
 assert.equal(c('unitName("camel",0)'),'Heavy Camel Rider');
 assert.equal(hit('knight'),23,'7 attack plus 18 bonus minus 2 armor');
 assert.equal(hit('enemyCamel'),16,'7 attack plus 9 vs Camel class');
 assert.equal(hit('villager'),7);
 assert.equal(c('unitSpeed(camel)'),1.45,'Heavy Camel does not gain arbitrary movement speed');
 assert.equal(c("train(our,'camel')"),true,'upgraded camels still train from the same Stable');
 assert.equal(c('our.q[0].t'),22,'Heavy Camel shares Camel Rider train time');
});

test('multiplayer host rejects illegal Camel orders without charging Franks while Mongols can train',()=>{
 const c=game();
 c(`S.civ=[0,2];S.tech=[{},{}];
 globalThis.host=CK_SIM_SYNC.createCommandHost({
  roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,
  lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute
 });`);
 const version=c('CK_SIM_SYNC.VERSION');
 const packet=(sid,team,seq,entity,type,value)=>({v:version,sid,team,seq,frame:6,order:{type,entities:[entity],value}});
 const hostStable=c('our.netId'),guestStable=c('enemyStable.netId');
 const before=JSON.parse(c('JSON.stringify(S.res)'));
 const receipts=[];
 for(const p of [
  packet('host',0,1,hostStable,'train','camel'),
  packet('host',0,2,hostStable,'research','hcamel'),
  packet('guest',1,1,guestStable,'train','camel')
 ])receipts.push(JSON.parse(c(`JSON.stringify(host.receive(${JSON.stringify(p)},'${p.sid}',2))`)));
 const result=JSON.parse(c('JSON.stringify(host.applyFrame(6))'));
 // The current protocol may reject before queueing or during authoritative execution.
 assert.ok(receipts.some(r=>r.ok)||result.some(r=>r.ok),'Mongol command reaches an authenticated host');
 assert.equal(c('our.rs==null'),true,'forbidden Heavy Camel research cannot start');
 assert.deepEqual(JSON.parse(c('JSON.stringify(S.res[0])')),before[0],'Franks pay nothing for forbidden commands');
 assert.notDeepEqual(JSON.parse(c('JSON.stringify(S.res[1])')),before[1],'Mongols pay for legal Camel');
 assert.equal(c('our.q.length'),0);
 assert.equal(c('enemyStable.q[0].k'),'camel');
});

test('current-build Heavy Camel upgrades and training survive the same-version save roundtrip',()=>{
 const c=game();
 c("seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;startArmy=0;start();slot=0;S.civ[0]=2;globalThis.our=addB(0,'stable',13,13,true)");
 assert.equal(c("research(our,'hcamel')"),true);
 c('upB(our,105)');
 assert.equal(c('S.tech[0].hcamel'),1);
 assert.equal(c('saveG()'),true,'fresh current-build match must save');
 assert.equal(c('loadG()'),true,'the same version must load its own save');
 assert.equal(c('S.tech[0].hcamel'),1,'Heavy Camel researched flag survives');
 assert.equal(c("rsOf(S.bs.find(b=>b.k==='stable'&&b.t===0)).includes('hcamel')"),true,
  'research eligibility follows the restored faction');
});

test('Imperial Camel Rider is an exclusive paid Stable upgrade after Heavy Camel',()=>{
 const c=game();
 c("S.civ=[13,2];S.age[0]=2;S.el.fill(0);globalThis.rider=addU(0,'camel',15.5,19.5);globalThis.foreign=addU(1,'camel',20.5,19.5);rider.hp-=12");
 const initial=c('JSON.stringify(S.res)');
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'research',entities:[our.netId],value:'imperialCamel'},0,1)"),false);
 c('S.age[0]=3');
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'research',entities:[our.netId],value:'imperialCamel'},0,1)"),false);
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'research',entities:[enemyStable.netId],value:'imperialCamel'},1,1)"),false);
 assert.equal(c('JSON.stringify(S.res)'),initial);
 assert.equal(c("CK_GAME_COMMANDS.buildingOptions(S,1,enemyStable).some(x=>x.value==='imperialCamel')"),false);
 assert.equal(c("research(our,'hcamel')"),true);
 c('upB(our,105)');
 const id=c('rider.netId'),food=c('S.res[0].f'),gold=c('S.res[0].g');
 assert.equal(c("CK_GAME_COMMANDS.execute({type:'research',entities:[our.netId],value:'imperialCamel'},0,1)"),true);
 assert.equal(c('S.res[0].f'),food-1000);
 assert.equal(c('S.res[0].g'),gold-500);
 assert.equal(c('our.rs.t'),125);
 c('upB(our,124)');
 assert.equal(c("unitName('camel',0)"),'Heavy Camel Rider');
 c('upB(our,1)');
 assert.equal(c("unitName('camel',0)"),'Imperial Camel Rider');
 assert.equal(c('rider.netId'),id);
 assert.equal(c('rider.hp'),128);
 assert.equal(c('mhp(rider)'),140);
 assert.equal(c('foreign.hp'),100);
 assert.equal(c('attackReload(rider)'),2/1.2);
 assert.equal(c('attackReload(foreign)'),2);
 assert.equal(c("eliteUniqueUnitAppearance('camel',0)"),true);
 assert.equal(c("eliteUniqueUnitAppearance('camel',1)"),false);
 assert.equal(c("technologyTreeModel(0,S).buildings.find(b=>b.id==='stable').units.find(q=>q.id==='camel').name"),'Imperial Camel Rider');
 assert.equal(c("train(our,'camel')"),true);
 assert.equal(c('our.q[0].t'),20);
});

test('Imperial Camel combat and queued production survive a current-build reload',()=>{
 const c=game();
 c("S.civ[0]=13;S.el.fill(0);research(our,'hcamel');upB(our,105);globalThis.rider=addU(0,'camel',15.5,19.5);globalThis.riderId=rider.netId;research(our,'imperialCamel');upB(our,125);train(our,'camel');slot=0");
 assert.equal(c('saveG()'),true);
 assert.equal(c('loadG()'),true);
 c("globalThis.rider=S.us.find(u=>u.netId===riderId);globalThis.our=S.bs.find(b=>b.t===0&&b.k==='stable')");
 assert.equal(c('mhp(rider)'),140);
 assert.equal(c('our.q[0].t'),20);
 c('upB(our,20)');
 assert.ok(c("S.us.some(u=>u.k==='camel'&&u.netId!==riderId&&u.hp===140)"));
 c("globalThis.knight=addU(1,'knight',20.5,19.5);globalThis.ship=addU(1,'gal',21.5,19.5);globalThis.mameluke=addU(1,'mamel',22.5,19.5);globalThis.worker=addU(1,'vil',23.5,19.5)");
 for(const [target,damage] of [['knight',24],['ship',16],['mameluke',24],['worker',8]]){
  c(target+'.hp=1000;dmgT(rider,'+target+')');
  assert.equal(1000-c(target+'.hp'),damage,target);
 }
 const policy="{arm:S.us.filter(u=>u.t===0),vil:[],bl:[our],my:[],humanCav:3,humanRanged:0,humanSiege:0,humanInf:0,humanShips:[]}";
 assert.ok(c("aiTechnologyPriority('imperialCamel',"+policy+")")>
  c("aiTechnologyPriority('imperialCamel',"+policy.replace('S.us.filter(u=>u.t===0)','[]')+")"));
});

test('Indian Villagers use age-specific prices in the menu, host queue, AI and refunds',()=>{
 const c=game();
 c("S.civ=[13,0];globalThis.tc=addB(0,'tc',18,23,true);S.tech[0]={};S.age[0]=0");
 const id=c('tc.netId');
 for(const [age,cost] of [46,44,41,39].entries()){
  c('S.age[0]='+age+';S.res[0].f='+cost);
  assert.equal(c("technologyTreeModel(0).buildings.find(b=>b.id==='tc').units.find(u=>u.id==='vil').cost.f"),cost);
  assert.equal(c("CK_GAME_COMMANDS.buildingOptions(S,0,tc).find(o=>o.value==='vil').cost.f"),cost);
  assert.equal(c("CK_GAME_COMMANDS.execute({type:'train',entities:['"+id+"'],value:'vil'},0,1)"),true);
  assert.equal(c('S.res[0].f'),0);
  assert.equal(c('tc.q[0].paidCost.f'),cost);
  c('S.age[0]=3');
  assert.equal(c('cancelQ(tc)'),true);
  assert.equal(c('S.res[0].f'),cost,'refund follows the original queue price');
 }
 c('S.age[0]=0;S.res[0].f=46');
 assert.equal(c('aiTrainTownVillagers(0,[],[tc],null)'),1);
 assert.equal(c('S.res[0].f'),0);
 assert.equal(c("unitTrainingCost(1,'vil').f"),50);
 assert.equal(c("unitTrainingCost(0,'vil',[0],[{}],[0]).f"),50);
 assert.ok(c('saveG(false,"indian-villager-discount")&&loadG(false,"indian-villager-discount")'));
 assert.equal(c("S.bs.find(b=>b.netId==='"+
  id+"').q[0].paidCost.f"),46);
});

test('the Indian faction starts with standard Villagers and grants armour only to its gunpowder units',()=>{
 const c=game();
 c("S.civ=[13,0];S.res[0].f=300;CIV[13].fx(0);globalThis.worker=addU(0,'vil',19,20)");
 assert.equal(c('worker.hp'),25);
 assert.equal(c('S.res[0].f'),300);
 for(const kind of ['hcan','bomb','cgal','arc','dromon','camel']){
  c("globalThis.own=addU(0,'"+kind+"',24,24);globalThis.foreign=addU(1,'"+kind+"',28,24)");
  const eligible=['hcan','bomb','cgal'].includes(kind);
  for(const armour of ['m','p'])
   assert.equal(c("combatArmor(own,'"+armour+"')-combatArmor(foreign,'"+armour+"')"),eligible?1:0,kind);
 }
 assert.equal(c('TE.ut13.t'),40);
});

test('Saracen camel health follows unit tiers, preserves damage and treats flat research separately',()=>{
 const c=game();
 c(`S.civ=[8,2];CIV[8].fx(0);globalThis.castle=addB(0,'castle',23,23,true);
  globalThis.rider=addU(0,'camel',17,18),globalThis.mameluke=addU(0,'mamel',28,27);
  globalThis.foreign=addU(1,'camel',33,31);rider.hp-=12;mameluke.hp-=7;`);
 assert.deepEqual(clean(c('[mhp(rider),mhp(mameluke),mhp(foreign),S.tech[0].hpb?.camel||0]')),[125,125,100,0]);
 assert.equal(c("research(our,'blood')"),true);
 c('upB(our,TE.blood.t+.1)');
 assert.deepEqual(clean(c('[mhp(rider),mhp(mameluke),rider.hp,mameluke.hp]')),[145,145,133,138]);
 assert.equal(c("research(our,'hcamel')&&research(castle,'eliteMameluke')"),true);
 c('upB(our,TE.hcamel.t+.1);upB(castle,TE.eliteMameluke.t+.1)');
 assert.deepEqual(clean(c('[mhp(rider),mhp(mameluke),rider.hp,mameluke.hp]')),[170,164,158,157]);
 assert.deepEqual(clean(c("[addU(0,'camel',18,19).hp,addU(0,'mamel',28,28).hp]")),[170,164]);
 assert.deepEqual(clean(c("['camelscout','flamecamel','knight'].map(k=>unitMaxHealth(k,0)-unitMaxHealth(k,1))")),
  [Math.round(c('U.camelscout.hp')*.25),Math.round(c('U.flamecamel.hp')*.25),20]);
 assert.equal(c("saveG(false,'saracen-camel-health')&&loadG(false,'saracen-camel-health')"),true);
 assert.deepEqual(clean(c("S.us.filter(u=>u.t===0&&['camel','mamel'].includes(u.k)).map(u=>[u.hp,mhp(u)])")),
  [[158,170],[157,164],[170,170],[164,164]]);
});

test('older Saracen saves exchange the flat Camel Rider bonus once and preserve wounds',()=>{
 const c=game();
 c(`S.civ=[8,2];S.tech[0]={blood:1,hcamel:1,ut8:1,eliteMameluke:1,hpb:{camel:80,mamel:55}};
  addU(0,'camel',17,18).hp=168;addU(0,'mamel',28,27).hp=148;
  saveG(false,'legacy-saracen-camels');
  const saved=JSON.parse(localStorage.getItem('legacy-saracen-camels'));
  delete saved.saracenCamelHealth;
  localStorage.setItem('legacy-saracen-camels',JSON.stringify(saved));`);
 assert.equal(c("loadG(false,'legacy-saracen-camels')"),true);
 const status=()=>clean(c("[S.tech[0].hpb.camel,S.us.map(u=>[u.hp,mhp(u)])]"));
 assert.deepEqual(status(),[60,[[178,190],[177,184]]]);
 assert.equal(c("saveG(false,'updated-saracen-camels')&&loadG(false,'updated-saracen-camels')"),true);
 assert.deepEqual(status(),[60,[[178,190],[177,184]]]);
});

test('converted camels gain and lose the owning Saracen bonus while retaining damage',()=>{
 const c=game();
 c(`S.civ=[8,2];globalThis.ours=addU(0,'mon',19,20);
  globalThis.theirs=addU(1,'mon',20,20);globalThis.rider=addU(1,'camel',22,21);rider.hp-=11;`);
 assert.equal(c('completeConversion(ours,rider)'),true);
 assert.deepEqual(clean(c('[rider.t,rider.hp,mhp(rider)]')),[0,114,125]);
 assert.equal(c('completeConversion(theirs,rider)'),true);
 assert.deepEqual(clean(c('[rider.t,rider.hp,mhp(rider)]')),[1,89,100]);
});
