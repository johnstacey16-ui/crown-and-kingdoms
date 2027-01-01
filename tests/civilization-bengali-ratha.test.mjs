import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const protocol=readFileSync(new URL('../js/network-sync.js',import.meta.url),'utf8');
const commands=readFileSync(new URL('../js/network-commands.js',import.meta.url),'utf8');
function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+protocol+'\n'+commands+'\nglobalThis.bengaliEval=code=>eval(code);',sandbox);
 const run=sandbox.bengaliEval;
 run("seedOv=381126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[38,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.bar=addB(0,'bar',18,12,true);globalThis.stable=addB(0,'stable',27,12,true);globalThis.castle=addB(0,'castle',35,12,true);globalThis.range=addB(0,'rng',45,12,true)");
 return run;
}
const copy=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('Bengalis append ID 38 without moving earlier civilizations; their unique research stays faction locked',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[37].n'),'Dravidians');
 assert.equal(run('CIV[38].uu'),'ratha');
 assert.equal(run('CIV[39].n'),'Gurjaras');
 assert.equal(run("trOf(castle).includes('ratha')"),true);
 assert.equal(run("trOf(castle).includes('rathaM')"),false,'melee stance must never be free to train');
 assert.equal(run("trOf({k:'castle',t:1}).includes('ratha')"),false);
 for(const tech of ['ut38','ut38p','eliteRatha']){
  assert.equal(run("rsOf(castle).includes('"+tech+"')"),true);
  assert.equal(run("rsOf({k:'castle',t:1}).includes('"+tech+"')"),false);
 }
 assert.equal(run("trOf(stable).includes('batele')"),true);
 assert.equal(run("trOf(range).includes('eled')"),true);
 assert.equal(run("unitEffectiveAge(0,'eled')"),2);
 assert.equal(run("trOf(stable).includes('knight')"),false);
});

test('Paid Paiks speeds up both stances and every modelled elephant without changing other units or teams',()=>{
 const run=game();
 const kinds=['ratha','rathaM','batele','eled','ele','ballistaEle'];
 const reloads=copy(run,JSON.stringify(kinds)+'.map(k=>attackReload({k,t:0}))');
 run('S.age[0]=2;S.res[0].w=374');
 assert.equal(run("research(castle,'ut38')"),false);
 run('S.res[0].w=375;S.res[0].g=275');
 const food=run('S.res[0].f');
 assert.equal(run("research(castle,'ut38')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{f:food,w:0,g:0,s:10000});
 run('upB(castle,44)');
 assert.equal(run('attackReload({k:"ratha",t:0})'),2);
 run('upB(castle,1)');
 kinds.forEach((kind,index)=>{
  assert.ok(Math.abs(run("attackReload({k:'"+kind+"',t:0})")-reloads[index]/1.2)<1e-8,kind);
  assert.equal(run("attackReload({k:'"+kind+"',t:1})"),run('U.'+kind+'.cd'));
 });
 assert.equal(run("attackReload({k:'skirm',t:0})"),run('U.skirm.cd'));
 assert.equal(run("research(castle,'ut38')"),false);
});

test('Mahayana changes living and queued Villager/Monk population but not foreign military',()=>{
 const run=game();
 run("globalThis.v=addU(0,'vil',21,25);globalThis.m=addU(0,'mon',23,25);globalThis.enemy=addU(1,'vil',26,25);");
 assert.equal(run('livePopulation(0)'),2);
 assert.equal(run('popOf(0)'),2);
 run("S.tech[0].ut38p=1");
 assert.ok(Math.abs(run('livePopulation(0)')-1.8)<1e-9);
 assert.ok(Math.abs(run('popOf(0)')-1.8)<1e-9);
 assert.equal(run('livePopulation(1)'),1);
 run("tc.q.push({k:'vil',t:25})");
 assert.ok(Math.abs(run('popOf(0)')-2.7)<1e-9,'training slots are discounted too');
 run("globalThis.fighter=addU(0,'ratha',25,25)");
 assert.ok(Math.abs(run('popOf(0)')-3.7)<1e-9);
});

test('Bengali age advancement creates two real Villagers at every living Town Centre exactly once',()=>{
 const run=game();
 run("globalThis.second=addB(0,'tc',42,35,true);globalThis.lumber=addB(0,'lumber',57,30,true);globalThis.mill=addB(0,'mill',63,30,true);S.age[0]=0");
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('S.age[0]'),1);
 assert.equal(run("S.us.filter(u=>u.k==='vil'&&u.t===0&&u.hp>0).length"),4);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run("S.us.filter(u=>u.k==='vil'&&u.t===0).length"),4);
 run('second.hp=0');
 run("S.age[0]=1;globalThis.rng=addB(0,'rng',24,40,true);globalThis.smith=addB(0,'smith',30,40,true)");
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[2].t+1)');
 assert.equal(run("S.us.filter(u=>u.k==='vil'&&u.t===0).length"),6);
});

test('All modelled Bengali elephants resist counter damage and Monks gain both armour bonuses',()=>{
 const run=game();
 for(const kind of ['batele','ballistaEle','ele','eled']){
  assert.equal(run(`factionCounterBonus({k:'spear',t:1},{k:'${kind}',t:0},20)`),15,kind);
  assert.equal(run(`factionCounterBonus({k:'spear',t:0},{k:'${kind}',t:1},20)`),20,kind);
 }
 assert.equal(run("factionCounterBonus({k:'spear',t:1},{k:'knight',t:0},20)"),20);
 for(const armour of ['m','p']){
  assert.equal(run(`combatArmor({k:'mon',t:0},'${armour}')-combatArmor({k:'mon',t:1},'${armour}')`),3);
 }
 run("globalThis.spear=addU(1,'spear',21,29)");
 for(const kind of ['batele','ballistaEle']){
  run(`S.civ[0]=38;globalThis.elephant=addU(0,'${kind}',22,29);hit(spear,elephant)`);
  const resisted=run('mhp(elephant)-elephant.hp');
  run('S.civ[0]=0;elephant.hp=mhp(elephant);hit(spear,elephant)');
  assert.equal(run('mhp(elephant)-elephant.hp')-resisted,4,kind);
 }
});

test('Bengali elephant conversion windows extend by three seconds at the start and one at the end',()=>{
 const run=game();
 for(const kind of ['batele','ballistaEle','ele','eled']){
  const bengali=copy(run,`conversionWindow({k:'${kind}',t:0})`);
  const other=copy(run,`conversionWindow({k:'${kind}',t:1})`);
  assert.equal(bengali.min-other.min,3,kind);
  assert.equal(bengali.max-other.max,1,kind);
 }
 for(const kind of ['vil','mon']){
  assert.deepEqual(copy(run,`conversionWindow({k:'${kind}',t:0})`),
   copy(run,`conversionWindow({k:'${kind}',t:1})`),kind);
 }
});

test('Bengali ships regenerate 15 HP per minute during their regular simulation ticks',()=>{
 const run=game();
 run("S.wt.fill(1);setDiplomacy(0,1,'ally');globalThis.ships=['gal','fish','trn','cog'].map((kind,i)=>addU(0,kind,20+i*3,30));globalThis.ally=addU(1,'gal',20,39);globalThis.cart=addU(0,'cart',20,48);globalThis.dead=addU(0,'gal',24,39);dead.hp=0;for(const u of [...ships,ally,cart])u.hp=mhp(u)-20;ships[3].tradePaused=true");
 run('for(let tick=0;tick<1800;tick++)for(const u of [...ships,ally,cart,dead])upU(u,1/30)');
 for(let i=0;i<4;i++){
  assert.ok(Math.abs(run(`mhp(ships[${i}])-ships[${i}].hp`)-5)<1e-8);
 }
 assert.equal(run('mhp(ally)-ally.hp'),20);
 assert.equal(run('mhp(cart)-cart.hp'),20);
 assert.equal(run('dead.hp'),0);
 run('ships[0].hp=mhp(ships[0])-.1;upU(ships[0],1)');
 assert.equal(run('ships[0].hp'),run('mhp(ships[0])'));
});

test('Bengali trade grants 10% food on Cart and allied Cog deliveries once per trip',()=>{
 const run=game();
 run("globalThis.home=addB(0,'market',36,35,true);globalThis.destination=addB(1,'market',53,35,true);globalThis.cart=addU(0,'cart',37.5,36.5);setDiplomacy(0,1,'neutral');cart.tradeFromKey='0:market:36:35';cart.tradeDestKey='1:market:53:35';cart.tradeReturning=true;cart.tradeCargo=50");
 const gold=run('S.res[0].g'),food=run('S.res[0].f');
 run('upU(cart,1/30)');
 assert.equal(run('S.res[0].g'),gold+50);
 assert.equal(run('S.res[0].f'),food+5);
 assert.equal(run('cart.tradeCargo'),0);
 run('upU(cart,1/30)');
 assert.equal(run('S.res[0].f'),food+5);
 run("S.civ[0]=0;S.civ[1]=38;setDiplomacy(0,1,'ally');S.wt.fill(1);addB(0,'dock',36,46,true);addB(1,'dock',53,46,true);globalThis.cog=addU(0,'cog',37,47);cog.tradeFromKey='0:dock:36:46';cog.tradeDestKey='1:dock:53:46';cog.tradeReturning=true;cog.tradeCargo=80");
 assert.ok(Math.abs(run("civilizationTeamBonusAdd(0,'tradeFood')")-.1)<1e-10);
 run('upU(cog,1/30)');
 assert.equal(run('S.res[0].g'),gold+130);
 assert.equal(run('S.res[0].f'),food+13);
 assert.equal(run('cog.tradeCargo'),0);
 run('upU(cog,1/30)');
 assert.equal(run('S.res[0].f'),food+13);
 run('setDiplomacy(0,1,"enemy")');
 assert.equal(run("civilizationTeamBonusAdd(0,'tradeFood')"),0);
});

test('Ratha switches true mounted melee/ranged combat profiles without allowing a foreign or phantom unit',()=>{
 const run=game();
 run("globalThis.r=addU(0,'ratha',22,29);globalThis.foe=addU(1,'mil',24,29)");
 assert.equal(run('attackRange(r)'),4);
 run('r.hp=61;r.cd=1.25;r.wind=.3;r.windTarget=foe.netId');
 assert.equal(run("setRathaMode(r,'melee')"),true);
 assert.equal(run('r.k'),'rathaM');
 assert.equal(run('attackRange(r)'),.9);
 assert.equal(run('r.hp'),61);
 assert.equal(run('r.cd'),1.25);
 assert.equal(run('r.wind'),0);
 assert.equal(run('r.windTarget'),null);
 assert.equal(run('r.netId!==undefined'),true);
 assert.equal(run("setRathaMode(r,'ranged')"),true);
 assert.equal(run('r.k'),'ratha');
 assert.equal(run("setRathaMode(r,'ranged')"),false);
 assert.equal(run("setRathaMode({k:'ratha',t:0},'melee')"),false);
 run('S.civ[0]=0');
 assert.equal(run("setRathaMode(r,'melee')"),false);
});

test('Elite Ratha upgrades both surviving combat forms and future melee switches',()=>{
 const run=game();
 run("globalThis.r=addU(0,'ratha',20,30);globalThis.m=addU(0,'rathaM',23,30);globalThis.foreign=addU(1,'rathaM',26,30)");
 const before=run('m.hp'),foreignBefore=run('foreign.hp');
 assert.equal(foreignBefore,run('mhp(foreign)'), 'foreign unit starts at its own civilization-adjusted maximum');
 assert.equal(run("train(castle,'ratha')"),true);
 assert.equal(run('castle.q[0].t'),24);
 assert.equal(run('cancelQ(castle)'),true);
 const resources=copy(run,'S.res[0]');
 assert.equal(run("research(castle,'eliteRatha')"),true);
 assert.deepEqual(copy(run,'S.res[0]'),{...resources,f:resources.f-800,w:resources.w-800});
 run('upB(castle,44)');
 assert.equal(run('mhp(m)'),100);
 run('upB(castle,1)');
 assert.equal(run('S.tech[0].eliteRatha'),1);
 assert.equal(run('S.tech[0].hpb.rathaM'),15);
 assert.equal(run('S.tech[0].atkb.rathaM'),2);
 assert.equal(run('m.hp'),before+15);
 assert.equal(run('foreign.hp'),foreignBefore);
 assert.equal(run("eliteUniqueUnitUpgrade('rathaM',0).k"),'eliteRatha');
 assert.equal(run("eliteUniqueUnitUpgrade('rathaM',1)"),null);
 assert.equal(run("setRathaMode(r,'melee')"),true);
 assert.equal(run('mhp(r)'),115);
 assert.equal(run('unitName(r.k,0)'),'Elite Ratha (Melee)');
 assert.equal(run('combatArmor(r,"m")'),3);
 assert.equal(run('combatArmor(r,"p")'),3);
 assert.equal(run("train(castle,'ratha')"),true);
 assert.equal(run('castle.q[0].t'),18);
 run('upB(castle,18)');
 assert.equal(run("S.us.find(u=>u.k==='ratha'&&u.t===0).hp"),115);
});

test('Ratha projectiles preserve their ranged stance and both forms use the same armour upgrades',()=>{
 const run=game();
 run("globalThis.r=addU(0,'ratha',22,28);globalThis.foe=addU(1,'spear',25,28);S.r=()=>0");
 assert.equal(run('combatArmor(r,"m")'),3);
 assert.equal(run('combatArmor(r,"p")'),1);
 assert.equal(run('rangedAccuracy(r)'),.8);
 assert.equal(run('unitSpeed(r)'),1.3);
 assert.equal(run('civilizationUniqueUnitTargetBonus(r,foe)'),1);
 run('hit(r,foe)');
 assert.equal(run('S.pj[0].a.k'),'ratha');
 assert.equal(run("setRathaMode(r,'melee')"),true);
 assert.equal(run('mhp(r)'),100);
 assert.equal(run('r.hp'),100);
 assert.equal(run('civilizationUniqueUnitTargetBonus(r,foe)'),0);
 const before=run('foe.hp');
 const pierceArmour=run('combatArmor(foe,"p")');
 run('pjs(1)');
 assert.equal(run('foe.hp'),before-(5+1-pierceArmour));
 run('S.tech[0].armR=1;S.tech[0].armC=1');
 assert.equal(run('combatArmor(r,"p")'),2);
 assert.equal(run("setRathaMode(r,'ranged')"),true);
 assert.equal(run('combatArmor(r,"p")'),2);
 run('S.tech[0].atkR=1;S.tech[0].eliteRatha=1');
 assert.equal(run('attackRange(r)'),5);
 assert.equal(run('rangedAccuracy(r)'),.9);
 assert.equal(run('civilizationUniqueUnitTargetBonus(r,foe)'),2);
});

test('Bengali melee cavalry deal two extra damage to the Skirmisher line',()=>{
 const run=game();
 run("globalThis.skirm=addU(1,'skirm',25,28);globalThis.vil=addU(1,'vil',25,31);S.tech[1].imperialSkirmisher=1");
 for(const kind of ['scout','rathaM','batele']){
  assert.equal(run("factionCounterBonus({k:'"+kind+"',t:0},skirm,0)"),2,kind);
  assert.equal(run("factionCounterBonus({k:'"+kind+"',t:0},vil,0)"),0,kind);
 }
 for(const kind of ['ratha','eled','mon','mil','ballistaEle'])
  assert.equal(run("factionCounterBonus({k:'"+kind+"',t:0},skirm,0)"),0,kind);
 run("globalThis.r=addU(0,'rathaM',24,28);dmgT(r,skirm)");
 const bengaliDamage=run("mhp(skirm)-skirm.hp");
 run('S.civ[0]=0;skirm.hp=mhp(skirm);dmgT(r,skirm)');
 assert.equal(bengaliDamage,run('mhp(skirm)-skirm.hp')+2);
});

test('Ratha melee trample resolves each hostile neighbour once with its own armour, for both ranks',()=>{
 const run=game();
 run(`globalThis.r=addU(0,'ratha',20,20);
  globalThis.main=addU(1,'mil',21,20);globalThis.near=addU(1,'knight',21.4,20);
  globalThis.edge=addU(1,'mil',21.5,20);globalThis.far=addU(1,'mil',21.65,20);
  globalThis.ally=addU(0,'mil',21.35,20);globalThis.loaded=addU(1,'mil',21.35,20);loaded.ld=castle;
  S.r=()=>0`);
 run('hit(r,main);pjs(1)');
 assert.equal(run('near.hp'),run('mhp(near)'));
 assert.equal(run("setRathaMode(r,'melee')"),true);
 const mainHp=run('main.hp');
 run('hit(r,main)');
 assert.equal(run('main.hp'),mainHp-10);
 assert.ok(Math.abs(run('mhp(near)-near.hp')-1.6)<1e-8);
 assert.equal(run('mhp(edge)-edge.hp'),2);
 for(const target of ['far','ally','loaded'])
  assert.equal(run(target+'.hp'),run('mhp('+target+')'));
 assert.equal(run("research(castle,'eliteRatha')"),true);
 run('upB(castle,45);near.hp=mhp(near);hit(r,main)');
 assert.equal(run('mhp(near)-near.hp'),2);
});

test('host and network protocol authorize Bengali stance changes but reject foreign and invalid values',()=>{
 const run=game();
 run("globalThis.r=addU(0,'ratha',22,28)");
 assert.equal(run("CK_SIM_SYNC.validOrder({type:'ratha-mode',entities:[r.netId],value:'melee'},W)"),true);
 assert.equal(run("CK_SIM_SYNC.validOrder({type:'ratha-mode',entities:[r.netId],value:'bogus'},W)"),false);
 assert.equal(run("CK_GAME_COMMANDS.unitOptions(S,0,r).some(o=>o.type==='ratha-mode')"),true);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'ratha-mode',entities:[r.netId],value:'melee'},0,0)"),true);
 assert.equal(run('r.k'),'rathaM');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'ratha-mode',entities:[r.netId],value:'ranged'},1,0)"),false);
 run('S.civ[0]=0');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'ratha-mode',entities:[r.netId],value:'ranged'},0,0)"),false);
});

test('save and load retain Bengali Mahayana, the Ratha mode and source unit identity',()=>{
 const run=game();
 run("globalThis.r=addU(0,'ratha',20,30);setRathaMode(r,'melee');S.tech[0].ut38p=1");
 assert.equal(run("saveG(false,'bengal_current_build')"),true);
 run("S.civ[0]=0;S.us=[];S.bs=[];S.tech[0]={}");
 assert.equal(run("loadG(false,'bengal_current_build')"),true);
 assert.equal(run('S.civ[0]'),38);
 assert.equal(run("S.us.some(u=>u.k==='rathaM'&&u.t===0)"),true);
 assert.equal(run('S.tech[0].ut38p'),1);
});
