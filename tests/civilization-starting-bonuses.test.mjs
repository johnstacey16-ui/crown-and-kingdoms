import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

function match(player,opponent,seed=123456){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+`
  seedOv=${seed};msz=0;mt=0;kingdoms=2;cmp=null;
  startAge=0;startRes=0;startArmy=0;startVillagers=1;
  civ=${player};aiCiv=${opponent};start();snd=0;
 `,sandbox);
 return expr=>vm.runInContext(expr,sandbox);
}

test('initial Hindustani Villagers have standard health and a discounted price from game start',()=>{
 const run=match(13,3);
 assert.equal(run('S.civ[0]'),13);
 assert.equal(run('S.civ[1]'),3);
 assert.ok(run("S.us.filter(u=>u.t===0&&u.k==='vil').length")>=3);
 assert.equal(run("unitTrainingCost(0,'vil').f"),46);
 assert.equal(run("unitTrainingCost(1,'vil').f"),50);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').mh"),Math.round(run('B.tc.hp')*1.10));
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').hp"),Math.round(run('B.tc.hp')*1.10));
 assert.equal(run("S.bs.find(b=>b.t===0&&b.k==='tc').hp"),run('B.tc.hp'));
});

test('new production inherits bonuses once; initial entities are not doubled',()=>{
 const run=match(13,3);
 const before=run("S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp).join(',')");
 assert.equal(run("addU(0,'vil',12,12).hp"),run('U.vil.hp'));
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').slice(0,-1).map(u=>u.hp).join(',')"),before);
 assert.equal(run("addB(1,'house',40,40,true).hp"),Math.round(run('B.house.hp')*1.10));
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').mh"),Math.round(run('B.tc.hp')*1.10));
});

test('civilizations without starting HP modifiers keep baseline health and seeded creation is repeatable',()=>{
 const first=match(0,1),second=match(0,1);
 assert.equal(first("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(first("S.bs.filter(b=>b.k==='tc').every(b=>b.hp===B.tc.hp)"),true);
 assert.equal(first("S.r.state()"),second("S.r.state()"));
 assert.equal(first("S.us.map(u=>[u.netId,u.t,u.k,u.hp]).join(';')"),second("S.us.map(u=>[u.netId,u.t,u.k,u.hp]).join(';')"));
});

test('starting reconciliation is idempotent per team and does not alter subsequent production',()=>{
 const run=match(13,3);
 const before=run("JSON.stringify({units:S.us.map(u=>[u.netId,u.t,u.k,u.hp]),buildings:S.bs.map(b=>[b.netId,b.t,b.k,b.hp,b.mh]),rng:S.r.state(),next:S.netNext})");
 run('applyStartingCivilizationBonuses(0);applyStartingCivilizationBonuses(1);applyStartingCivilizationBonuses(0)');
 const after=run("JSON.stringify({units:S.us.map(u=>[u.netId,u.t,u.k,u.hp]),buildings:S.bs.map(b=>[b.netId,b.t,b.k,b.hp,b.mh]),rng:S.r.state(),next:S.netNext})");
 assert.equal(after,before,'retrying startup reconciliation must not double HP or change seeded creation');
 assert.equal(run("addU(0,'vil',14,14).hp"),run("U.vil.hp"));
 assert.equal(run("addB(1,'house',30,30,true).hp"),Math.round(run('B.house.hp')*1.10));
 const afterSpawn=run("JSON.stringify({units:S.us.map(u=>u.hp),buildings:S.bs.map(b=>[b.hp,b.mh])})");
 run("applyStartingCivilizationBonuses(0);applyStartingCivilizationBonuses(1)");
 assert.equal(run("JSON.stringify({units:S.us.map(u=>u.hp),buildings:S.bs.map(b=>[b.hp,b.mh])})"),afterSpawn,
  'later-produced entities must not get a second starting modifier');
});

test('starting reconciliation is independently tracked for successive new worlds',()=>{
 const run=match(13,3,9871);
 const before=run("JSON.stringify({hp:S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp),tc:S.bs.find(b=>b.t===1&&b.k==='tc').hp})");
 run("start()");
 const after=run("JSON.stringify({hp:S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp),tc:S.bs.find(b=>b.t===1&&b.k==='tc').hp})");
 assert.equal(after,before);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').hp"),Math.round(run("B.tc.hp")*1.10));
});

test('civilization stat bonus helpers are kingdom-owned and preserve additive team isolation',()=>{
 const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
 const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8');
 const start=kingdom.indexOf('const hpbF=(t,k,v)=>');
 const end=kingdom.indexOf('/* One trainability boundary for solo',start);
 assert.ok(start>=0&&end>start);
 assert.doesNotMatch(engine,/const hpbF=/);
 assert.doesNotMatch(engine,/atkbF=\(t,k,v\)=>/);
 const S={tech:[{},{}]};
 const helpers=vm.runInNewContext(kingdom.slice(start,end)+';({hpbF,atkbF})',{S});
 helpers.hpbF(0,'vil',10);helpers.hpbF(0,'vil',5);helpers.hpbF(1,'vil',2);
 helpers.atkbF(0,'mil',1);helpers.atkbF(1,'mil',3);
 assert.deepEqual(JSON.parse(JSON.stringify(S.tech[0])),{hpb:{vil:15},atkb:{mil:1}});
 assert.deepEqual(JSON.parse(JSON.stringify(S.tech[1])),{hpb:{vil:2},atkb:{mil:3}});
});

test('Hunnic starting camps grant room without changing seeded starting resources or the match ceiling',()=>{
 const run=match(17,0);
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('capOf(1)'),10);
 assert.equal(run('S.bs.filter(b=>b.k==="house"||b.k==="outpost").length'),0);
 assert.equal(run('S.res[0].f'),run('S.res[1].f+100'));
 assert.equal(run('S.res[0].w'),run('S.res[1].w'));
 run('popLimit=15');
 assert.equal(run('capOf(0)'),15);
});

test('Byzantine age advances preserve damage, construction, allied palisades and destroyed buildings',()=>{
 const run=match(3,31);
 run(`const town=S.bs.find(b=>b.t===0&&b.k==='tc'),other=S.bs.find(b=>b.t===1&&b.k==='tc');
  town.hp-=57;
  const wall=addB(0,'palisade',16,14,true),lost=addB(0,'house',12,12,true),site=addB(0,'house',18,18,false);
  lost.hp=0;site.pr=B.house.bt/2;site.hp=1+site.mh/2;
  setDiplomacy(0,1,'ally')`);
 for(const [age,factor] of [1.1,1.2,1.3,1.4].entries()){
  if(age)run("town.rs={k:'age',t:1};upB(town,1)");
  run('grantCivilizationAgeResearch(0)');
  assert.equal(run('S.age[0]'),age);
  assert.equal(run('town.mh'),Math.round(run('B.tc.hp')*factor));
  assert.equal(run('town.hp'),run('town.mh-57'));
  assert.equal(run('other.hp'),run('B.tc.hp'));
  assert.equal(run('lost.hp'),0);
  assert.equal(run('site.pr'),run('B.house.bt/2'));
  assert.equal(run('site.hp'),run('1+site.mh/2'));
  assert.equal(run('site.mh'),Math.round(run('B.house.hp')*factor));
  assert.equal(run('wall.mh'),Math.round(run('B.palisade.hp')*factor*4/3));
  assert.equal(run("addB(0,'palisade',24+S.age[0],23,true).hp"),run('wall.mh'));
 }
});

test('Byzantine advanced starts and current saves agree with new construction',()=>{
 const run=match(3,1);
 for(const [mode,age] of [[0,2],[1,3]]){
  run(`startAge=${mode?0:age};gameMode=${mode};start()`);
  const expected=Math.round(run('B.tc.hp')*(age===2?1.3:1.4));
  assert.equal(run("S.bs.find(b=>b.t===0&&b.k==='tc').hp"),expected);
  assert.equal(run("saveG(false,'ck_byz_building')"),true);
  assert.equal(run("loadG(false,'ck_byz_building')"),true);
  assert.equal(run("S.bs.find(b=>b.t===0&&b.k==='tc').mh"),expected);
  assert.equal(run("addB(0,'tc',21,21,true).hp"),expected);
 }
});

test('Chinese founders trade opening stock for workers only once and respect fixed modes',()=>{
 const run=match(10,1);
 run("globalThis.workers=t=>S.us.filter(u=>u.t===t&&u.k==='vil').length");
 assert.equal(run('workers(0)'),8);
 assert.equal(run('workers(1)'),5);
 assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{f:0,w:150,g:100,s:100});
 assert.equal(run('applyStartingCivilizationBonuses(0);workers(0)'),8);
 assert.equal(run('S.res[0].w'),150);
 run('civ=1;aiCiv=10;startRes=1;startVillagers=3;start()');
 assert.equal(run('workers(1)-workers(0)'),3);
 assert.equal(run('S.res[1].f'),0);
 assert.equal(run('S.res[1].w'),50);
 for(const mode of [1,2]){
  run('gameMode='+mode+';startVillagers=1;start()');
  assert.equal(run('workers(0)'),run('workers(1)'));
  assert.equal(run('S.res[1].f'),run('S.res[0].f'));
 }
});

test('Chinese Town Centre vision and housing follow the owning team and maximum sight stays cached',()=>{
 const run=match(10,1);
 run("globalThis.home=S.bs.find(b=>b.t===0&&b.k==='tc');popLimit=200");
 assert.equal(run('capOf(0)-capOf(1)'),15);
 assert.equal(run('buildingSight(home)'),18);
 assert.equal(run('buildingSight(home,{...S,civ:[1,10]})'),11);
 assert.equal(run('S.tech[0].atkR2=1;fog();buildingSight(home)'),21);
 assert.ok(run('FOG_OFFSETS[21].some(([x,y])=>x===21&&y===0)'));
 run("globalThis.site=addB(0,'tc',33,33,false)");
 assert.equal(run('capOf(0)'),25);
 assert.equal(run('site.done=true;capOf(0)'),40);
 assert.equal(run('site.hp=0;capOf(0)'),25);
 assert.equal(run('popLimit=20;capOf(0)'),20);
});

test('Chinese farm research retains the planted bonus across a save and a broken alliance',()=>{
 const run=match(1,10);
 run("setDiplomacy(0,1,'ally');globalThis.plot=S.g.findIndex((g,i)=>!g&&!S.wt[i]&&i>W*2);plantFarm(0,plot%W,Math.floor(plot/W));S.nd[plot].amt-=25;setDiplomacy(0,1,'enemy')");
 assert.equal(run('S.nd[plot].amt'),168);
 assert.equal(run("saveG(false,'ck_crop')&&loadG(false,'ck_crop')"),true);
 assert.equal(run('S.nd[plot].farmBonus'),true);
 run("S.age[0]=1;S.res[0].w=S.res[0].f=500;globalThis.mill=addB(0,'mill',35,35,true)");
 assert.equal(run("research(mill,'coll')"),true);
 run('upB(mill,mill.rs.t+.1)');
 assert.equal(run('S.nd[plot].amt'),250);
 assert.equal(run('farmFood(0)'),250);
});

test('older saves keep Hindustanis at ID 13 and exchange Japanese attack for ship health once',()=>{
 const run=match(13,11);
 run(`S.tech[1].hpb.fish=0;
  S.tech[1].atkb={mil:2,spear:1,saml:1};
  addU(1,'fish',18,18).hp=BURMESE_FISHING_SHIP.hp-7;
  saveG(false,'legacy-japan');
  const saved=JSON.parse(localStorage.getItem('legacy-japan'));
  delete saved.japaneseBalance;
  localStorage.setItem('legacy-japan',JSON.stringify(saved));`);
 for(const slot of ['legacy-japan','current-japan']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.equal(run("S.civ[0]"),13);
  assert.equal(run("CIV[S.civ[0]].n"),'Hindustanis');
  assert.equal(run("unitTrainingCost(0,'vil').f"),46);
  assert.equal(run("['mil','spear','saml'].map(k=>S.tech[1].atkb[k]).join(',')"),'1,0,0');
  assert.equal(run("S.us.find(u=>u.t===1&&u.k==='fish').hp"),run("2*BURMESE_FISHING_SHIP.hp-7"));
  assert.equal(run("addU(1,'fish',19,19).hp"),run("2*BURMESE_FISHING_SHIP.hp"));
  assert.equal(run("saveG(false,'current-japan')"),true);
 }
});

test('Spanish and Slav openings keep baseline stock and only completed Spanish ages award gold',()=>{
 const run=match(14,16);
 assert.equal(run("S.res[0].g"),run("S.res[1].g"));
 assert.equal(run("S.res[1].w"),run("S.res[0].w"));
 assert.equal(run("gm({t:0,k:'vil'},{k:'g'})"),1);
 assert.equal(run("gm({t:1,k:'vil'},{k:'f',fm:true})"),1.15);
 const before=run('S.res[0].g');
 run(`for(const b of S.bs)if(b.k==='tc'){b.rs={k:'age',t:2};upB(b,1)}`);
 assert.equal(run('S.res[0].g'),before);
 run(`for(const b of S.bs)if(b.k==='tc'){upB(b,1);upB(b,1)}`);
 assert.equal(run('S.res[0].g'),before+20);
 assert.equal(run('S.res[1].g'),before);
});

test('legacy Spanish mines lose the old multiplier without touching Inca miners or saved stock',()=>{
 const run=match(14,21);
 run(`S.tech[0].mn=1;S.tech[1].mn=1;S.res[0].g=321;
  saveG(false,'legacy-iberia');
  const saved=JSON.parse(localStorage.getItem('legacy-iberia'));
  delete saved.spanishResearchGold;
  localStorage.setItem('legacy-iberia',JSON.stringify(saved));`);
 assert.equal(run("loadG(false,'legacy-iberia')"),true);
 assert.equal(run('S.res[0].g'),321);
 for(const kind of ['g','s']){
  assert.equal(run("gm({t:0,k:'vil'},{k:'"+kind+"'})"),1);
  assert.equal(run("gm({t:1,k:'vil'},{k:'"+kind+"'})"),1.15);
 }
});

test('Goth and Aztec starts remove placeholder stock, infantry HP and the free carry technology',()=>{
 const run=match(18,19);
 assert.equal(run('S.res[0].f'),run('S.res[1].f'));
 assert.equal(run('S.res[1].g-S.res[0].g'),50);
 assert.equal(run('!!S.tech[1].carry'),false);
 for(const kind of ['mil','spear','huskarl'])
  assert.equal(run("addU(0,'"+kind+"',18,18).hp"),run("U."+kind+".hp"));
});

test('Aztec Monastery research stacks with Sanctity for existing and future Monks only on completion',()=>{
 const run=match(19,0);
 run(`S.age=[3,3];S.res[0].g=5000;
  globalThis.church=addB(0,'monastery',30,30,true);
  globalThis.monk=addU(0,'mon',21,19);monk.hp-=6;
  globalThis.otherMonk=addU(1,'mon',22,19)`);
 let hp=run('U.mon.hp');
 for(const key of ['fervor','sanctity']){
  assert.equal(run("research(church,'"+key+"')"),true);
  run('upB(church,church.rs.t-1)');
  assert.equal(run('monk.hp'),hp-6);
  run('upB(church,1)');
  hp+=key==='sanctity'?20:5;
  assert.equal(run('monk.hp'),hp-6);
  assert.equal(run('mhp(monk)'),hp);
  assert.equal(run("addU(0,'mon',23,19).hp"),hp);
  assert.equal(run('otherMonk.hp'),run('U.mon.hp'));
  assert.equal(run("research(church,'"+key+"')"),false);
 }
 assert.equal(run("saveG(false,'aztec-current')&&loadG(false,'aztec-current')"),true);
 assert.equal(run("addU(0,'mon',25,19).hp"),hp);
});

test('old Goth and Aztec saves preserve damage, Elite upgrades and stock through repeated loads',()=>{
 const run=match(18,19);
 run(`S.tech[0]={eliteHuskarl:1,hpb:{mil:15,spear:15,huskarl:25}};
  S.tech[1]={carry:1,sanctity:1,fervor:1,hpb:{mon:15}};
  addU(0,'huskarl',18,18).hp-=4;addU(0,'mil',18,19).hp=3;
  addU(1,'mon',19,18).hp-=6;S.res[1].g=111;
  saveG(false,'goth-old');
  const saved=JSON.parse(localStorage.getItem('goth-old'));
  delete saved.gothAztecBalance;
  localStorage.setItem('goth-old',JSON.stringify(saved));`);
 for(const slot of ['goth-old','goth-new']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.equal(run("S.us.find(u=>u.t===0&&u.k==='huskarl').hp"),run('U.huskarl.hp+6'));
  assert.equal(run("S.us.find(u=>u.t===0&&u.k==='mil').hp"),1);
  assert.equal(run("S.us.find(u=>u.t===1&&u.k==='mon').hp"),run('U.mon.hp+19'));
  assert.equal(run("addU(1,'mon',21,21).hp"),run('U.mon.hp+25'));
  assert.equal(run('S.res[1].g'),111);
  assert.equal(run('!!S.tech[1].carry'),false);
  assert.equal(run("saveG(false,'goth-new')"),true);
 }
});

test('Mayan standard starts trade 50 food for one extra Villager only once per player',()=>{
 const run=match(20,1);
 run("globalThis.workers=t=>S.us.filter(u=>u.t===t&&u.k==='vil').length");
 for(const team of [0,1]){
  if(team)run('civ=1;aiCiv=20;startVillagers=3;start()');
  run('applyStartingCivilizationBonuses('+team+')');
  assert.equal(run('workers('+team+')-workers('+(1-team)+')'),1);
  assert.deepEqual(JSON.parse(run('JSON.stringify(S.res['+team+'])')),{f:150,w:200,g:100,s:100});
 }
 for(const mode of [1,2]){
  run('gameMode='+mode+';start()');
  assert.equal(run('workers(0)'),run('workers(1)'));
  assert.equal(run('S.res[0].f'),run('S.res[1].f'));
 }
});

test('Inca herdable and military food prices stay separate from civilian and enemy prices',()=>{
 const run=match(21,0);
 assert.equal(run('S.nodes.filter(n=>n.herdable&&n.herdTeam===0).length'),5);
 for(let age=0;age<=3;age++){
  run('S.age[0]='+age);
  for(const k of ['mil','spear','skirm','kamayuk','slinger']){
   assert.equal(run("unitTrainingCost(0,'"+k+"').f"),Math.round(run("U."+k+".cost.f")*(85-5*age)/100));
   assert.equal(run("unitTrainingCost(1,'"+k+"').f"),run("U."+k+".cost.f"));
  }
  assert.equal(run("unitTrainingCost(0,'vil').f"),50);
 }
});

test('Ethiopian Outpost sight tracks alliance and projected world without changing Towers',()=>{
 const run=match(22,0);
 run("globalThis.post={t:1,k:'outpost'};globalThis.watch={t:1,k:'tower'}");
 const before=run('buildingSight(post)'),tower=run('buildingSight(watch)');
 assert.equal(run("buildingSight({...post,t:0})"),before+3);
 run("S.dip[0][1]=S.dip[1][0]='ally'");
 assert.equal(run("buildingSight(post)"),before+3);
 assert.equal(run("buildingSight(watch)"),tower);
 assert.equal(run("buildingSight(post,{...S,dip:createDiplomacy(2)})"),before);
});

test('legacy Ethiopian Pike refund and Mayan Archer wounds survive a second reload',()=>{
 const run=match(20,22);
 run(`S.age=[2,2];S.tech[0]={hunt:1,hpb:{arc:15,xbow:10}};
  addU(0,'arc',18,18).hp-=6;
  addU(1,'spear',19,19).hp-=4;
  addB(1,'bar',30,30,true).rs={k:'pike',t:12};
  S.res[1].f=100;S.res[1].g=120;
  saveG(false,'pre-pike');
  const saved=JSON.parse(localStorage.getItem('pre-pike'));
  delete saved.mayanIncaEthiopianBalance;
  localStorage.setItem('pre-pike',JSON.stringify(saved));`);
 for(const slot of ['pre-pike','post-pike']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.equal(run("S.us.find(u=>u.t===0&&u.k==='arc').hp"),run('U.arc.hp-6'));
  assert.equal(run("S.us.find(u=>u.t===1&&u.k==='spear').hp"),run('U.spear.hp+6'));
  assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='bar').rs"),null);
  assert.equal(run('S.res[1].f'),260);
  assert.equal(run('S.res[1].g'),210);
  assert.equal(run("saveG(false,'post-pike')"),true);
 }
});

test('Malian Barracks armour scales only against pierce damage and Magyar openings keep standard wood',()=>{
 const run=match(23,25);
 assert.equal(run('S.res[0].w'),run('S.res[1].w'));
 assert.equal(run('!!S.tech[0].fa'),false);
 for(let age=0;age<=3;age++){
  run('S.age.fill('+age+')');
  for(const k of ['mil','spear','gbeto','arc'])for(const cls of ['p','m']){
   const armor=t=>run("combatArmor({k:'"+k+"',t:"+t+"},'"+cls+"')");
   assert.equal(armor(0)-armor(1),cls==='p'&&['mil','spear'].includes(k)?age:0,k);
  }
 }
});

test('Korean free upgrades follow age gates, unit discounts keep gold prices and Magyar Scouts cost 68',()=>{
 const run=match(24,25);
 for(let age=0;age<=3;age++){
  run('S.age[0]='+age+';grantCivilizationAgeResearch(0)');
  for(const key of ['armR','armR2','armR3','gtow','keep'])
   assert.equal(run("!!S.tech[0]."+key),age>=run('TE.'+key+'.age'),key);
 }
 for(const [kind,wood,gold] of [['wagon',100,60],['turtle',152,130],['arc',13,45]]){
  assert.equal(run("unitTrainingCost(0,'"+kind+"').w"),wood);
  assert.equal(run("unitTrainingCost(0,'"+kind+"').g"),gold);
 }
 assert.equal(run("unitTrainingCost(1,'scout').f"),68);
 assert.equal(run("unitTrainingCost(0,'scout').f"),80);
});

test('legacy free upgrades refund pending orders once and Elite War Wagons retain wounds',()=>{
 const run=match(24,25);
 run(`S.age=[3,3];S.tech[0]={eliteWarWagon:1,hpb:{wagon:30},atkb:{wagon:4}};
  S.tech[1]={forging:1,atkb:{knight:1,scout:1}};
  addU(0,'wagon',16,16).hp-=9;
  addB(0,'univ',25,25,true).rs={k:'gtow',t:2};
  addB(1,'smith',35,35,true).rs={k:'ironCasting',t:2};
  S.res[0].w=S.res[1].g=100;
  saveG(false,'old-wagon');
  const saved=JSON.parse(localStorage.getItem('old-wagon'));
  delete saved.maliKoreaMagyarBalance;
  localStorage.setItem('old-wagon',JSON.stringify(saved));`);
 for(const slot of ['old-wagon','new-wagon']){
  assert.equal(run("loadG(false,'"+slot+"')"),true);
  assert.equal(run("S.us.find(u=>u.k==='wagon').hp"),191);
  assert.equal(run('S.tech[0].atkb.wagon'),0);
  assert.equal(run('S.tech[1].atkb.knight'),0);
  assert.equal(run('S.tech[0].keep&&S.tech[1].blastFurnace'),1);
  assert.equal(run('S.res[0].w'),350);
  assert.equal(run('S.res[1].g'),100+run('TE.ironCasting.cost.g'));
  assert.equal(run('S.bs.some(b=>b.rs)'),false);
  assert.equal(run("saveG(false,'new-wagon')"),true);
 }
});

test('all 56 civilizations receive exactly one appropriate starting scout in standard Dark Age openings',()=>{
 const run=match(0,1);
 for(let id=0;id<56;id++){
  run('civ='+id+';aiCiv='+((id+1)%56)+';seedOv=123456;startAge=0;gameMode=0;start()');
  const kind=[19,20].includes(id)?'eagleScout':[21,45,46,47].includes(id)?'champi':id===39?'camelscout':'scout';
  const roster=JSON.parse(run("JSON.stringify(S.us.filter(u=>u.t===0&&['scout','eagleScout','champi','camelscout'].includes(u.k)).map(u=>u.k))"));
  assert.deepEqual(roster,[kind],run('CIV['+id+'].n'));
  run('applyStartingCivilizationBonuses(0)');
  assert.equal(run("S.us.filter(u=>u.t===0&&['scout','eagleScout','champi','camelscout'].includes(u.k)).length"),1);
 }
});

test('custom scout patrols add exactly two scouts of the correct faction and age',()=>{
 const run=match(0,1);
 for(const [id,age,kind] of [[0,0,'scout'],[19,0,'eagleScout'],[21,0,'champi'],[39,0,'camelscout'],[39,2,'camel']]){
  run('civ='+id+';aiCiv=1;seedOv=123456;startAge='+age+';startArmy=1;gameMode=0;start()');
  assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='"+kind+"').length"),3,run('CIV['+id+'].n')+' age '+age);
  assert.equal(run("S.us.filter(u=>u.t===0&&['scout','eagleScout','champi','camelscout','camel'].includes(u.k)).length"),3);
 }
});
