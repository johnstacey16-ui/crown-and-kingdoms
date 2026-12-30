import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const commands=readFileSync(new URL('../js/network-commands.js',import.meta.url),'utf8');
import {headlessGame} from './helpers/headless-game.mjs';
function game(civ=13){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.runTest=code=>eval(code);',sandbox);
 const run=sandbox.runTest;
 run("kingdoms=2;startAge=3;startRes=3;start();S.age=[3,3];S.civ=["+civ+",0];S.tech=[{},{}];S.res[0]={f:10000,w:10000,g:10000,s:10000};S.us=[];S.bs=[];S.pj=[];S.rel=[];globalThis.castle={k:'castle',t:0,x:20,y:20,s:4,hp:1400,mh:1400,done:true,pr:60,q:[],rs:null,cd:999};S.bs.push(castle)");
 return run;
}
test('three civilization unique techs have paid research, age gates and foreign-command exclusion',()=>{
 const run=game();
 for(const [id,key,age] of [[13,'ut13p',2],[15,'ut15p',3],[17,'ut17p',3]]){
  run('S.civ[0]='+id+';S.age[0]=1;S.tech[0]={};S.res[0]={f:10000,w:10000,g:10000,s:10000};castle.rs=null');
  const d=JSON.parse(run('JSON.stringify(TE['+JSON.stringify(key)+'])'));
  assert.equal(d.age,age);
  assert.equal(run('rsOf(castle).includes('+JSON.stringify(key)+')'),true);
  assert.equal(run("rsOf({k:'castle',t:1}).includes("+JSON.stringify(key)+")"),false);
  assert.equal(run('research(castle,'+JSON.stringify(key)+')'),false);
  run('S.age[0]='+age);
  assert.equal(run('research(castle,'+JSON.stringify(key)+')'),true);
  for(const [k,v] of Object.entries(d.cost))assert.equal(run('S.res[0]['+JSON.stringify(k)+']'),10000-v);
  run('upB(castle,'+(d.t+.1)+')');
  assert.equal(run('S.tech[0]['+JSON.stringify(key)+']'),1);
 }
});
test('Indian Grand Trunk Road actually boosts trade trip cargo while leaving enemies unchanged',()=>{
 const run=game(13);
 assert.equal(run('tradeTripGold({t:0},100)'),35);
 assert.equal(run('tradeTripGold({t:0},NaN)'),0);
 run('S.tech[0].ut13p=1');
 assert.equal(run('tradeTripGold({t:0},100)'),39);
 assert.equal(run('tradeTripGold({t:1},100)'),35);
 run('S.civ[0]=0');
 assert.equal(run('tradeTripGold({t:0},100)'),35);
});
test('Shatagni is paid Imperial research with an isolated +2 Hand Cannoneer range effect',()=>{
 const run=game(13),tech=JSON.parse(run('JSON.stringify(TE.ut13)'));
 assert.equal(tech.age,3);assert.deepEqual(tech.cost,{f:500,g:650});
 run('S.age[0]=2');assert.equal(run("research(castle,'ut13')"),false);
 const row=JSON.parse(run("JSON.stringify(technologyTreeModel(0).buildings.find(b=>b.id==='castle').research.find(r=>r.id==='ut13'))"));
 assert.equal(row.state,'locked');assert.equal(row.age,3);assert.deepEqual(row.cost,tech.cost);
 assert.equal(run('S.res[0].g'),10000);
 run('S.age[0]=3;S.res[0].g=649');assert.equal(run("research(castle,'ut13')"),false);
 run('S.res[0].g=10000');
 const kinds=['hcan','eled','jan','bomb','arc'],before=Object.fromEntries(kinds.map(k=>[k,run(`attackRange({k:'${k}',t:0})`)]));
 assert.equal(run("rsOf({k:'castle',t:1}).includes('ut13')"),false);
 assert.equal(run("research(castle,'ut13')"),true);
 assert.equal(run('S.res[0].f'),9500);assert.equal(run('S.res[0].g'),9350);
 assert.equal(run("attackRange({k:'hcan',t:0})"),before.hcan,'queued research cannot grant range');
 run('upB(castle,TE.ut13.t+.1)');
 for(const kind of kinds)assert.equal(run(`attackRange({k:'${kind}',t:0})`),before[kind]+(kind==='hcan'?2:0),kind);
 assert.equal(run("attackRange({k:'hcan',t:1})"),before.hcan);
 assert.equal(run('S.tech[0].atkb?.hcan||0'),0);assert.equal(run('S.tech[0].atkb?.eled||0'),0);
 assert.equal(run("research(castle,'ut13')"),false);
 run('S.civ[0]=1');assert.equal(run("attackRange({k:'hcan',t:0})"),before.hcan,'foreign civ cannot forge the range upgrade');
});
test('existing and future Hand Cannoneers can hold their ground and shoot at Shatagni range after reload',()=>{
 const run=game(13);
 run("S.g.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(1);S.vs.fill(1);globalThis.gunner=addU(0,'hcan',24,24);globalThis.victim=addU(1,'mil',24+U.hcan.rng+1,24);gunner.st=2;gunner.o='a';gunner.tg=victim;globalThis.oldRange=attackRange(gunner)");
 run('for(let i=0;i<40;i++)upU(gunner,DT)');assert.equal(run('S.pj.length'),0);
 assert.equal(run('gunner.x'),24,'stand-ground units do not approach the old out-of-range target');
 assert.equal(run("research(castle,'ut13')"),true);run('upB(castle,TE.ut13.t+.1);gunner.o="a";gunner.tg=victim;S.pj=[]');
 run('for(let i=0;i<80&&S.pj.length===0;i++)upU(gunner,DT)');assert.equal(run('S.pj.length'),1);
 assert.equal(run('gunner.x'),24);assert.equal(run('attackRange(gunner)'),run('oldRange')+2);
 assert.equal(run("saveG(false,'shatagni-range')"),true);assert.equal(run("loadG(false,'shatagni-range')"),true);
 assert.equal(run("attackRange(S.us.find(u=>u.k==='hcan'))"),run('oldRange')+2);
 assert.equal(run("attackRange(addU(0,'hcan',25,25))"),run('oldRange')+2);
});
test('unique range modifiers read their supplied world and reject foreign or unresearched state',()=>{
 const run=game(13);
 run('globalThis.preview={civ:[13,0],tech:[{ut13:1},{}]};S.civ[0]=0;S.tech[0]={ut13:1}');
 assert.equal(run("uniqueTechnologyRangeBonus('hcan',0,preview)"),2);
 assert.equal(run("uniqueTechnologyRangeBonus('hcan',0)"),0);
 for(const kind of['eled','constructor','__proto__',null])assert.equal(run(`uniqueTechnologyRangeBonus(${JSON.stringify(kind)},0,preview)`),0);
 for(const id of['13','constructor','__proto__',-1,run('CIV.length')]){
  run(`preview.civ[0]=${JSON.stringify(id)}`);assert.equal(run("uniqueTechnologyRangeBonus('hcan',0,preview)"),0);
 }
 run('preview.civ[0]=0');assert.equal(run("uniqueTechnologyRangeBonus('hcan',0,preview)"),0);
 run('preview.civ[0]=13;preview.tech[0]={}');assert.equal(run("uniqueTechnologyRangeBonus('hcan',0,preview)"),0);
});
test('Italian Pirotechnia pierces a second hostile target but not friendlies or nearby flanks',()=>{
 const run=game(15);
 run("globalThis.first={k:'mil',t:1,x:12,y:12,hp:150,p:[]};globalThis.second={k:'mil',t:1,x:13,y:12,hp:150,p:[]};globalThis.friendly={k:'mil',t:0,x:13,y:12.2,hp:150,p:[]};globalThis.side={k:'mil',t:1,x:13,y:14,hp:150,p:[]};S.us=[first,second,friendly,side]");
 const fire=()=>run("(()=>{S.pj=[];first.hp=150;second.hp=150;friendly.hp=150;side.hp=150;launchProjectile({k:'hcan',t:0,x:9,y:12},first);pjs(1);return 150-second.hp})()");
 assert.equal(fire(),0);
 run('S.tech[0].ut15p=1');
 assert.equal(fire(),3);
 assert.equal(run('friendly.hp'),150);
 assert.equal(run('side.hp'),150);
 run('S.civ[0]=0');
 assert.equal(fire(),0);
});
test('Hunnic Atheism halves enemy relic gold from live Monastery updates',()=>{
 const run=game(17);
 run("globalThis.own={k:'monastery',t:0,x:24,y:22,s:3,hp:500,mh:500,done:true,pr:30,q:[],rs:null};globalThis.foe={k:'monastery',t:1,x:30,y:22,s:3,hp:500,mh:500,done:true,pr:30,q:[],rs:null};S.bs.push(own,foe);S.rel=[{m:own},{m:foe}];S.res[0].g=0;S.res[1].g=0");
 run('upB(own,1);upB(foe,1)');
 assert.equal(run('S.res[0].g'),.5);
 assert.equal(run('S.res[1].g'),.5);
 run('S.tech[0].ut17p=1;upB(own,1);upB(foe,1)');
 assert.equal(run('S.res[0].g'),1);
 assert.equal(run('S.res[1].g'),.75);
 run('S.civ[0]=0;upB(foe,1)');
 assert.equal(run('S.res[1].g'),1.25);
});
test('Pirotechnia flags persist in same-build save files',()=>{
 const run=game(15);
 run('S.tech[0].ut15p=1;S.tech[0].pirotechnia=1');
 assert.equal(run("saveG(false,'ck_civ_economy_batch')"),true);
 run('S.civ[0]=0;S.tech[0]={}');
 assert.equal(run("loadG(false,'ck_civ_economy_batch')"),true);
 assert.equal(run('S.tech[0].ut15p'),1);
 assert.equal(run('S.civ[0]'),15);
});

function andeanGame(){
 const run=game(21);
 run("S.el.fill(0);S.g.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(1);S.vs.fill(1);globalThis.skirm=addU(0,'skirm',30,30);globalThis.victim=addU(1,'mil',30.5,30);victim.hp=1000;skirm.o='a';skirm.tg=victim;skirm.st=2;S.tech[0].thumb=1;globalThis.kamayuk=addU(0,'kamayuk',25,25)");
 return run;
}
function closeShot(run){
 return run('(()=>{S.pj=[];skirm.cd=0;skirm.wind=0;skirm.o="a";skirm.tg=victim;for(let i=0;i<80&&S.pj.length===0;i++)upU(skirm,DT);return S.pj.length})()');
}
test('paid completed Andean Sling removes the Skirmisher dead zone without buffing Kamayuks',()=>{
 const run=andeanGame(),hp=run('mhp(kamayuk)');
 assert.equal(closeShot(run),0,'stand-ground Skirmishers cannot shoot a target inside their base dead zone');
 run('S.age[0]=1');assert.equal(run("research(castle,'ut21')"),false);
 run('S.age[0]=2;S.res[0].g=0');assert.equal(run("research(castle,'ut21')"),false);
 run('S.res[0].g=10000');assert.equal(run("research(castle,'ut21')"),true);
 assert.equal(run('S.res[0].f'),9800);assert.equal(run('S.res[0].g'),9700);
 assert.equal(closeShot(run),0,'queued technology has no premature effect');
 run('upB(castle,TE.ut21.t+.1)');assert.equal(closeShot(run),1);
 assert.equal(run('skirm.x'),30);assert.equal(run('skirm.y'),30);
 const before=run('victim.hp');run('pjs(.2)');assert.ok(run('victim.hp')<before,'the real close shot damages its target');
 assert.equal(run('mhp(kamayuk)'),hp);assert.equal(run('kamayuk.hp'),hp);
 assert.equal(run('S.tech[0].hpb?.kamayuk||0'),0);assert.equal(run('S.tech[0].atkb?.kamayuk||0'),0);
 assert.equal(run("research(castle,'ut21')"),false);
 assert.equal(run("rsOf({k:'castle',t:1}).includes('ut21')"),false);
 assert.equal(run('U.skirm.minR'),1,'the canonical unit and opponent dead zone remain intact');
});
test('Andean Sling is owner-bound and preserves other siege minimum ranges and maximum reach',()=>{
 const run=andeanGame();const range=run('attackRange(skirm)');
 run('S.tech[0].ut21=1');assert.equal(run('attackMinimumRange(skirm)'),0);assert.equal(run('attackRange(skirm)'),range);
 assert.equal(run("attackMinimumRange({k:'skirm',t:1})"),1);
 run('S.civ[0]=0');assert.equal(run('attackMinimumRange(skirm)'),1);assert.equal(closeShot(run),0);
 run('S.civ[0]=21;S.tech[0].ut21=0');assert.equal(closeShot(run),0);
 run('S.tech[0].ut21=1');
 for(const kind of ['treb','cgal','houfnice'])assert.equal(run(`attackMinimumRange({k:'${kind}',t:0})`),run(`U.${kind}.minR`));
 run('S.tech[0].onager=1');assert.equal(run("attackMinimumRange({k:'mang',t:0})"),3);
 assert.equal(run("attackMinimumRange({k:'scor',t:0})"),2);
 run('S.civ[0]=40');assert.equal(run("attackMinimumRange({k:'scor',t:0})"),1,'Roman Scorpion minimum-range rule is retained');
 assert.equal(run("uniqueTechnologyUnitBonus('minimumRangeReduction','skirm',0,{civ:[21],tech:[{ut21:1}]})"),1);
 assert.equal(run("uniqueTechnologyUnitBonus('minimumRangeReduction','skirm',0,{civ:[0],tech:[{ut21:1}]})"),0);
});

test('Inca Slingers use their regional queue, retain paid prices, and gain their two technology effects',()=>{
 const run=andeanGame();
 run("globalThis.range=addB(0,'rng',24,24,true);globalThis.enemyRange=addB(1,'rng',35,35,true)");
 assert.equal(run("trOf(range).includes('slinger')&&!trOf(enemyRange).includes('slinger')"),true);
 run('S.age[0]=1');assert.equal(run("train(range,'slinger')"),false);
 run('S.age[0]=2');assert.equal(run("train(range,'slinger')"),true);
 assert.equal(run('range.q[0].t'),25);
 assert.equal(run('range.q[0].paidCost.f'),38);assert.equal(run('range.q[0].paidCost.w'),25);
 run('S.age[0]=3;cancelQ(range)');assert.equal(run('S.res[0].f'),10000);
 assert.equal(run("train(range,'slinger')&&range.q[0].paidCost.f===35"),true);
 run('upB(range,25.1);globalThis.sling=S.us.find(u=>u.k===\'slinger\');sling.x=30;sling.y=30;sling.st=2');
 assert.equal(run('sling.hp'),35);
 assert.equal(run('attackMinimumRange(sling)'),1);
 assert.equal(run('slingerCounter({k:"spear"})'),5);
 assert.equal(run('slingerCounter({k:"mon"})'),4);
 assert.equal(run('slingerCounter({k:"ram"})'),3);
 assert.equal(run('slingerCounter({k:"knight"})'),0);
 run("globalThis.fireSlinger=()=>{S.pj=[];sling.cd=0;sling.wind=0;sling.o='a';sling.tg=victim;for(let i=0;i<80&&!S.pj.length;i++)upU(sling,DT);return S.pj.length}");
 assert.equal(run('fireSlinger()'),0);
 assert.equal(run("research(castle,'ut21')"),true);
 run('upB(castle,TE.ut21.t+.1)');
 assert.equal(run('S.tech[0].atkb.slinger'),1);
 assert.equal(run('fireSlinger()'),1);
 const hp=run('victim.hp');run('pjs(.2)');assert.ok(run('victim.hp')<hp);
 assert.equal(run("research(castle,'ut21p')"),true);
 run('upB(castle,TE.ut21p.t+.1)');
 assert.equal(run("combatArmor(sling,'p')===1&&combatArmor(sling,'m')===1"),true);
 assert.equal(run("saveG(false,'ck-slinger')&&loadG(false,'ck-slinger')"),true);
 assert.equal(run("S.us.some(u=>u.k==='slinger'&&attackMinimumRange(u)===0&&combatArmor(u,'p')===1)"),true);
});
test('existing and future Incan Skirmishers retain close-range firing after current-build reload',()=>{
 const run=andeanGame();run('S.tech[0].ut21=1');
 assert.equal(run("saveG(false,'andean-close-shot')"),true);assert.equal(run("loadG(false,'andean-close-shot')"),true);
 run("skirm=S.us.find(u=>u.k==='skirm');victim=S.us.find(u=>u.t===1&&u.k==='mil')");
 assert.equal(closeShot(run),1);run('pjs(.2)');
 run("skirm=addU(0,'skirm',30,30);skirm.st=0");assert.equal(closeShot(run),1);
 assert.equal(run('skirm.x'),30,'a mobile-stance Skirmisher does not retreat from the removed dead zone');
 assert.equal(run('skirm.y'),30);
 const hp=run('victim.hp');run('victim.t=0;pjs(.2)');assert.equal(run('victim.hp'),hp,'a target that becomes friendly cannot be hit');
});

test('Silk Road replaces Pavise with paid Castle-age trade discounts and no Genoese stat bonuses',()=>{
 const run=game(15);run("CIV[15].fx(0);globalThis.genoese=addU(0,'genoa',25,25)");
 assert.equal(run('TE.ut15.n'),'Silk Road');assert.equal(run('TE.ut15.age'),2);
 assert.equal(run("technologyTreeModel(0).buildings.find(b=>b.id==='castle').research.find(r=>r.id==='ut15').name"),'Silk Road');
 run('S.age[0]=1');assert.equal(run("research(castle,'ut15')"),false);
 run('S.age[0]=2;S.res[0].g=249');assert.equal(run("research(castle,'ut15')"),false);
 run('S.res[0].g=10000');assert.equal(run("research(castle,'ut15')"),true);
 assert.equal(run('S.res[0].f'),9750);assert.equal(run('S.res[0].g'),9750);
 assert.equal(run("unitTrainingCost(0,'cart').w"),100,'queued research gives no discount');
 run('upB(castle,TE.ut15.t+.1)');
 assert.deepEqual(JSON.parse(run("JSON.stringify(unitTrainingCost(0,'cart'))")),{w:50});
 assert.deepEqual(JSON.parse(run("JSON.stringify(unitTrainingCost(0,'cog'))")),{w:50,g:25});
 assert.equal(run('mhp(genoese)'),run('U.genoa.hp'));assert.equal(run('genoese.hp'),run('U.genoa.hp'));
 assert.equal(run('S.tech[0].atkb?.genoa||0'),0);assert.equal(run('S.tech[0].hpb?.genoa||0'),0);
 assert.equal(run("research(castle,'ut15')"),false);assert.equal(run("rsOf({k:'castle',t:1}).includes('ut15')"),false);
 for(const kind of ['fish','trn','gal','orgun','genoa','vil'])assert.equal(run(`unitTrainingCost(0,'${kind}').w||0`),run(`unitTrainingCost(0,'${kind}',[15],[{}]).w||0`));
 run('S.civ[0]=0');assert.equal(run("unitTrainingCost(0,'cart').w"),100,'foreign flags give no discount');
 assert.equal(run("unitTrainingCost(0,'cart',[15],[{ut15:1}]).w"),50,'supplied-world cost consumers use the same rule');
});

test('Silk Road queues charge and refund their actual price before and after research, including reload',()=>{
 const run=game(15);
 run("addB(0,'house',12,12,true);globalThis.market=addB(0,'market',28,28,true);globalThis.dock=addB(0,'dock',38,38,true)");
 assert.equal(run("train(market,'cart')"),true);assert.equal(run("train(dock,'cog')"),true);
 run('globalThis.oldBudget=JSON.stringify(S.res[0])');
 assert.equal(run("research(castle,'ut15')"),true);run('upB(castle,TE.ut15.t+.1)');
 assert.equal(run('market.q[0].paidCost.w'),100);assert.equal(run('dock.q[0].paidCost.g'),50);
 assert.equal(run('cancelQ(market)'),true);assert.equal(run('cancelQ(dock)'),true);
 assert.equal(run('S.res[0].w'),10000);assert.equal(run('S.res[0].g'),9750);
 run('globalThis.budget=JSON.stringify(S.res[0])');
 assert.equal(run("train(market,'cart')"),true);assert.equal(run("train(dock,'cog')"),true);
 assert.equal(run('S.res[0].w'),9900);assert.equal(run('S.res[0].g'),9725);
 assert.equal(run("saveG(false,'silk-road-prices')"),true);assert.equal(run("loadG(false,'silk-road-prices')"),true);
 run("market=S.bs.find(b=>b.k==='market');dock=S.bs.find(b=>b.k==='dock')");
 assert.equal(run('market.q[0].paidCost.w'),50);assert.equal(run('dock.q[0].paidCost.g'),25);
 run('cancelQ(market);cancelQ(dock)');assert.equal(run('JSON.stringify(S.res[0])'),run('budget'));
 assert.equal(run("unitTrainingCost(0,'cog').g"),25);assert.equal(run('cancelQ(dock)'),false);
 run('S.res[0].w=49');assert.equal(run("train(market,'cart')"),false);assert.equal(run('S.res[0].w'),49);
});

test('Italian foot-archer armour is passive, stacks with research and affects real hits without HP/farm placeholders',()=>{
 const run=game(15);run('CIV[15].fx(0)');
 assert.equal(run('S.tech[0].hpb?.arc||0'),0);assert.equal(run('S.tech[0].hpb?.xbow||0'),0);assert.equal(run('S.tech[0].fa||0'),0);
 for(const kind of ['arc','xbow','genoa','lbow','chuko','plumed','rattan','composite','skirm','hcan','jan','cavarch','eled','mgd','knight','mil']){
  const bonus=['arc','xbow','genoa','lbow','chuko','plumed','rattan','composite'].includes(kind)?1:0;
  for(const cls of ['m','p']){
   const own=run(`combatArmor({k:'${kind}',t:0},'${cls}')`),foreign=run(`combatArmor({k:'${kind}',t:1},'${cls}')`);
   assert.equal(own,foreign+bonus,kind+' / '+cls);
  }
 }
 run("S.tech[0].armR=1;globalThis.defender=addU(0,'genoa',30,30);globalThis.attacker=addU(1,'knight',31,30)");
 assert.equal(run("combatArmor(defender,'m')"),run('MA.genoa||0')+2);
 const hit=()=>run('(()=>{defender.hp=1000;dmgT(attacker,defender);return 1000-defender.hp})()');
 const protectedHit=hit();run('S.civ[0]=0');assert.equal(hit(),protectedHit+1);
 run('S.civ[0]=15;S.tech[0].ut15=1');assert.equal(hit(),protectedHit,'Silk Road cannot add or stack the passive armour');
 assert.equal(run("saveG(false,'italian-armour')"),true);assert.equal(run("loadG(false,'italian-armour')"),true);
 assert.equal(run("combatArmor(addU(0,'arc',25,25),'p')"),run('PRA.arc||0')+2);
});

test('Khmer farmers bank their own farm food immediately and keep the bonus after reload',()=>{
 const run=game(12);
 run(`S.g.fill(0);S.wt.fill(0);S.nd.fill(null);S.nodes=[];S.civ[1]=12;
  S.res[0].f=S.res[1].f=S.pl.gath=0;
  globalThis.setFarm=(team,x,amount)=>{
   const farm=addN('f',x,25,amount,1);farm.t=team;
   const unit=addU(team,'vil',x+.5,25.5);
   Object.assign(unit,{o:'g',tg:farm,ct:'f'});
   return unit;
  };
  globalThis.farmer=setFarm(0,25,10);globalThis.otherFarmer=setFarm(1,30,10);
  upU(farmer,1);upU(otherFarmer,1)`);
 const food=.32*.95;
 assert.equal(run('S.res[0].f'),food);
 assert.equal(run('S.res[1].f'),food);
 assert.equal(run('S.pl.gath'),food,'match statistics count only the player’s farming');
 assert.equal(run('farmer.car+otherFarmer.car+farmer.ret+otherFarmer.ret'),0);
 assert.equal(run('farmer.tg.amt'),10-food);
 assert.equal(run('S.bs.some(b=>b.t===0&&(b.k==="mill"||b.k==="tc"))'),false);
 assert.equal(run("saveG(false,'khmer-current-build')"),true);
 assert.equal(run("loadG(false,'khmer-current-build')"),true);
 run(`globalThis.loadedFarmer=S.us.find(u=>u.k==='vil'&&u.t===0);
  upU(loadedFarmer,1)`);
 assert.ok(Math.abs(run('S.res[0].f')-2*food)<1e-10);
 run('loadedFarmer.tg.amt=.05;upU(loadedFarmer,1)');
 assert.ok(Math.abs(run('S.res[0].f')-(2*food+.05))<1e-10);
 assert.equal(run('loadedFarmer.tg.amt'),0);
});

test('Khmer direct deposits leave regular cargo, rival farms and neutral food rules intact',()=>{
 const run=game(12);
 run(`S.g.fill(0);S.wt.fill(0);S.nd.fill(null);S.nodes=[];S.res[0].f=S.res[1].f=0;
  globalThis.farm=addN('f',25,25,10,1);farm.t=0;
  globalThis.worker=addU(0,'vil',25.5,25.5);
  globalThis.rival=addU(1,'vil',25.5,25.5);
  Object.assign(worker,{o:'g',tg:farm,ct:'w',car:2});
  Object.assign(rival,{o:'g',tg:farm,ct:'f'});
  upU(worker,1);upU(rival,1)`);
 assert.equal(run('worker.ct'),'w');
 assert.equal(run('worker.car'),2);
 assert.equal(run('rival.car'),0,'a rival cannot farm another kingdom’s plot');
 assert.equal(run('S.res[1].f'),0);
 run(`worker.car=0;globalThis.forage=addN('f',26,25,10,0);
  Object.assign(worker,{o:'g',tg:forage,ct:'f'});
  upU(worker,1)`);
 assert.equal(run('worker.car'),.31,'non-farm food still goes into cargo');
 assert.equal(run('S.res[0].f'),.32*.95);
 run("S.civ[0]=0;Object.assign(worker,{o:'g',tg:farm,ct:'f',car:0});upU(worker,1)");
 assert.equal(run('worker.car'),.32,'other civilizations still carry farm food');
 assert.equal(run('S.res[0].f'),.32*.95);
});

test('Khmer Battle Elephants move 10% faster through normal orders and after reload',()=>{
 const run=game(12);
 run(`S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.nodes=[];
  globalThis.khmerElephant=addU(0,'batele',23,27);
  globalThis.rivalElephant=addU(1,'batele',23,30);
  for(const elephant of [khmerElephant,rivalElephant]){
   elephant.o='m';elephant.p=[[35,elephant.y]];
   upU(elephant,1);
  }`);
 const approx=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);
 const base=run('U.batele.sp');
 approx(run('khmerElephant.x-23'),base*1.1);
 approx(run('rivalElephant.x-23'),base);
 for(const kind of ['ballistaEle','ele','eled','knight'])
  assert.equal(run(`unitSpeed({k:'${kind}',t:0})`),run(`unitSpeed({k:'${kind}',t:1})`),kind);
 run('S.tech[0].husb=1;S.tech[0].heavyBatele=1');
 approx(run('unitSpeed(khmerElephant)'),base*1.1*1.1);
 assert.equal(run("saveG(false,'khmer-elephant-speed')"),true);
 assert.equal(run("loadG(false,'khmer-elephant-speed')"),true);
 run(`globalThis.reloadedElephant=S.us.find(u=>u.k==='batele'&&u.t===0);
  globalThis.beforeX=reloadedElephant.x;upU(reloadedElephant,1)`);
 approx(run('reloadedElephant.x-beforeX'),base*1.1*1.1);
});

test('Tusk Swords charges wood and gold, waits for completion and adds three Battle Elephant damage',()=>{
 const run=game(12);
 run(`globalThis.elephant=addU(0,'batele',24,25);
  globalThis.target=addU(1,'mil',25,25);
  globalThis.damage=unit=>{target.hp=1000;dmgT(unit,target);return 1000-target.hp}`);
 const baseline=run('damage(elephant)');
 assert.equal(run('TE.ut12.t'),40);
 assert.equal(run("rsOf({k:'castle',t:1}).includes('ut12')"),false);
 run('S.age[0]=1');
 assert.equal(run("research(castle,'ut12')"),false);
 run('S.age[0]=2;S.res[0]={f:0,w:299,g:450,s:0}');
 assert.equal(run("research(castle,'ut12')"),false);
 run('S.res[0].w=300;S.res[0].g=449');
 assert.equal(run("research(castle,'ut12')"),false);
 run('S.res[0].g=450');
 assert.equal(run("research(castle,'ut12')"),true);
 assert.equal(run('S.res[0].f+S.res[0].w+S.res[0].g'),0);
 run('upB(castle,39.5)');
 assert.equal(run('damage(elephant)'),baseline);
 run('upB(castle,.5)');
 assert.equal(run('damage(elephant)'),baseline+3);
 assert.equal(run("damage(addU(0,'batele',24,28))"),baseline+3);
 assert.equal(run("S.tech[0].atkb?.ballistaEle||0"),0);
 assert.equal(run("S.tech[1].atkb?.batele||0"),0);
 assert.equal(run("research(castle,'ut12')"),false);
 assert.equal(run("saveG(false,'khmer-tusk-swords')"),true);
 assert.equal(run("loadG(false,'khmer-tusk-swords')"),true);
 assert.equal(run("S.tech[0].atkb.batele"),3);
 run("target=S.us.find(u=>u.k==='mil'&&u.t===1)");
 assert.equal(run("damage(addU(0,'batele',24,28))"),baseline+3);
});

test('Grand Trunk Road applies its paid Castle effect to mining, relics and Market quotes after completion and reload',()=>{
 const run=game(13);
 run("S.age[0]=2;castle.netId='b501';S.px[0].w=100;globalThis.abbey=addB(0,'monastery',31,22,true);S.rel=[{x:31,y:22,m:abbey}]");
 const quote=(direction)=>run("marketQuote(0,'w','"+direction+"').gold");
 const gather=(team,kind)=>run("gm({k:'vil',t:"+team+"},{k:'"+kind+"'})");
 assert.equal(quote('buy'),130);
 assert.equal(quote('sell'),70);
 assert.equal(gather(0,'g'),1);
 assert.equal(run("research(castle,'ut13p')"),true);
 assert.equal(run('S.res[0].f'),9750);
 assert.equal(run('S.res[0].w'),9800);
 assert.equal(run('S.res[0].g'),10000);
 assert.equal(run('castle.rs.t'),40);
 run('upB(castle,39)');
 assert.equal(quote('buy'),130);
 assert.equal(gather(0,'g'),1);
 run('upB(castle,1)');
 assert.equal(quote('buy'),110);
 assert.equal(quote('sell'),90);
 assert.equal(gather(0,'g'),1.1);
 assert.equal(gather(0,'s'),1);
 assert.equal(gather(1,'g'),1);
 run("S.tech[0].gmine=1;S.res[0].g=0;upB(abbey,1)");
 assert.ok(Math.abs(gather(0,'g')-1.265)<1e-9);
 assert.equal(run('S.res[0].g'),.55);
 assert.ok(run("mkTrades().find(row=>row.l.startsWith('Buy 100 Wood')).l.includes('110 Gold (next 113)')"));
 assert.equal(run("marketQuote(0,'w','buy',{civ:[0],tech:[{ut13p:1}],px:[{w:100}]}).gold"),130);
 assert.equal(run("saveG(false,'grand-trunk-road')"),true);
 assert.equal(run("loadG(false,'grand-trunk-road')"),true);
 assert.equal(quote('buy'),110);
 assert.ok(Math.abs(gather(0,'g')-1.265)<1e-9);
});

test('completed Hunnic Atheism slows only hostile victory progress and preserves the live countdown on reload',()=>{
 const run=game(17);
 run("S.age=[3,3];S.dip=createDiplomacy(2);vm=1;S.vc=[0,0];globalThis.wonder=addB(1,'wonder',35,35,true)");
 run('vict(100)');assert.equal(run('S.vc[1]'),100);
 assert.equal(run("research(castle,'ut17p')"),true);
 run('vict(20)');assert.equal(run('S.vc[1]'),120,'queued research has no effect');
 run('upB(castle,TE.ut17p.t+.1);vict(100)');assert.equal(run('S.vc[1]'),200);
 assert.equal(run('victoryHoldRemaining(1,S.vc[1])'),125);
 assert.equal(run('victoryHoldRate(0)'),1);
 assert.equal(run('victoryHoldLeader([190,200])'),0,'HUD follows shortest ETA rather than greatest raw progress');
 assert.equal(run("saveG(false,'hunnic-vigil')"),true);
 assert.equal(run("loadG(false,'hunnic-vigil')"),true);
 assert.equal(run('S.vc[1]'),200);assert.equal(run('victoryHoldRemaining(1,S.vc[1])'),125);
 run('vict(124)');assert.equal(run('S.over||null'),null);
 run('vict(1)');assert.equal(run('S.over'),'lose');
});

test('Atheism does not stack, respects live diplomacy and does not count destroyed victory buildings',()=>{
 const run=game(17);
 run("S.teamN=3;S.civ=[17,0,17];S.tech=[{ut17p:1},{},{ut17p:1}];S.dip=createDiplomacy(3);vm=2;S.vc=[0,0,0];globalThis.home=addB(1,'monastery',35,35,true);S.rel=[{rl:1,x:35,y:35,m:home,c:null}]");
 run('vict(100)');assert.equal(run('S.vc[1]'),80,'two hostile Huns do not stack');
 run("S.dip[0][1]=S.dip[1][0]='ally'");assert.equal(run('victoryHoldRate(1)'),.8);
 run("S.dip[2][1]=S.dip[1][2]='neutral'");assert.equal(run('victoryHoldRate(1)'),1);
 run("S.dip[0][1]=S.dip[1][0]='enemy';S.tech[0].ut17p=0;vict(20)");assert.equal(run('S.vc[1]'),100);
 run('home.hp=0;vict(100)');assert.equal(run('S.vc[1]'),0);
 run("vm=1;globalThis.wonder=addB(1,'wonder',45,45,true);wonder.hp=0;vict(500)");
 assert.equal(run('S.vc[1]'),0);assert.equal(run('S.over||null'),null);
});

test('Wonder finishes in one step follow the earliest ETA under Hunnic pressure',()=>{
 for(const [progress,result] of [[[299,299.6],'lose'],[[299.125,299.25],'win'],[[295,296],'win']]){
  const run=game(17);
  run("S.dip=createDiplomacy(2);S.tech[0].ut17p=1;vm=1;addB(0,'wonder',35,35,true);addB(1,'wonder',45,45,true);S.vc="+JSON.stringify(progress));
  assert.equal(run('victoryHoldLeader(S.vc)'),result==='win'?0:1);
  run('vict(5)');
  assert.equal(run('S.over'),result);
 }
});

test('Hunnic AI saves resources without a target and prioritises hostile Wonder progress over mounted research',()=>{
 const run=game(17);
 run(`S.dip=createDiplomacy(2);vm=1;S.vc=[0,0];S.tech[0].ut17=1;for(const k of rsOf(castle))if(k!=='ut17p')S.tech[0][k]=1;
 globalThis.plan=()=>aiPlanResearch(0,{my:[],vil:[],arm:[],bl:[castle],tc:castle,R:S.res[0],humanShips:[],composition:{}});
 S.res[0]={f:500,w:300,g:500,s:0};plan()`);
 assert.equal(run('S.tech[0].ut17p||0'),0);
 assert.equal(run('S.res[0].g'),500);
 assert.equal(run('castle.rs'),null);
 assert.equal(run('S.res[0].w'),300);
 run("S.res[0].w=1000;S.res[0].f=2000;S.tech[0].ut17=0;addB(1,'wonder',45,45,true);vict(5);plan()");
 assert.equal(run('castle.rs?.k'),'ut17p');
 assert.deepEqual(Array.from(run('[S.res[0].f,S.res[0].w,S.res[0].g]')),[1500,700,500]);
});

test('Hunnic AI checks live relic holders, diplomacy and existing suppression from its own perspective',()=>{
 const run=game(0);
 run(`S.teamN=3;S.civ=[0,17,17];S.tech=[{},{},{}];S.dip=createDiplomacy(3);vm=0;
 globalThis.site={t:0,done:true,hp:100};S.rel=[{m:site},{m:null}]`);
 assert.ok(run('aiAtheismPriority(1)')>0);
 for(const change of ["site.hp=0","site.hp=100;site.done=false","site.done=true;S.dip[1][0]='ally'","S.dip[1][0]='neutral'","S.dip[1][0]='enemy';S.tech[2].ut17p=1","S.tech[2].ut17p=0;site.t=1"]){
  assert.equal(run(change+';aiAtheismPriority(1)'),0,change);
 }
 run("site.t=0;vm=2;S.rel.pop();vict(10)");
 assert.ok(run('aiAtheismPriority(1)')>run('vm=0;aiAtheismPriority(1)'));
});

test('Italian age offers charge the discounted price once and keep foreign offers independent',()=>{
 const run=game(15);run(commands);
 run("globalThis.tc=addB(0,'tc',40,40,true);addB(0,'mill',30,30,true);addB(0,'lumber',32,32,true);addB(0,'smith',35,35,true);addB(0,'market',38,38,true)");
 for(const [age,f,g] of [[0,425,0],[1,680,170],[2,850,680]]){
  run(`tc.rs=null;S.age[0]=${age};S.res[0].f=${f-1};S.res[0].g=${g}`);
  assert.equal(run("ageAdvanceOffer(0,{age:S.age,civ:[0]}).cost.f"),run('AG[S.age[0]+1].cost.f'));
  assert.equal(run("window.CK_GAME_COMMANDS.buildingOptions(S,0,tc).find(o=>o.value==='age').cost.f"),f);
  assert.equal(run("research(tc,'age')"),false);
  assert.equal(run("S.res[0].f++;research(tc,'age')"),true);
  assert.equal(run("S.res[0].f+S.res[0].g"),0);
 }
 assert.equal(run('S.age[0]=3;ageAdvanceOffer(0)'),undefined);
});

test('Italian Dock and University research and unit queues pay the displayed price and refund trained orders exactly',()=>{
 const run=game(15);run(commands);
 run("addB(0,'house',10,10,true);S.tech[0].chem=1");
 for(const [kind,key,cost] of [['dock','navalAtk',{w:188,g:150}],['univ','ballistics',{w:225,g:131}],
  ['dock','fish',{w:64}],['rng','hcan',{f:36,g:40}],['siege','bomb',{w:180,g:180}],['dock','cgal',{w:160,g:120}]]){
  const action=['navalAtk','ballistics'].includes(key)?'research':'train';
  run(`globalThis.site=addB(0,'${kind}',20+S.bs.length*4,25,true);S.res[0]={f:0,w:0,g:0,s:0,...${JSON.stringify(cost)}}`);
  assert.deepEqual(JSON.parse(run(`JSON.stringify(window.CK_GAME_COMMANDS.buildingOptions(S,0,site).find(o=>o.value==='${key}').cost)`)),cost,key);
  assert.equal(run(`${action}(site,'${key}')`),true,key);
  assert.equal(run("Object.values(S.res[0]).every(n=>n===0)"),true,key);
  if(action==='train'){
   assert.equal(run('cancelQ(site)'),true);
   assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{f:0,w:0,g:0,s:0,...cost});
  }
 }
 assert.equal(run("researchCost({k:'univ',t:0},'ballistics',[0]).w"),300);
 assert.equal(run("unitTrainingCost(0,'fish',[0]).w"),75);
});
