import {planTraining} from './helpers/ai-training.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {researchScenario} from './helpers/ai-research.mjs';
import { readFileSync } from 'node:fs';

const ai = readFileSync(new URL('../js/ai-production.js', import.meta.url), 'utf8')+'\n'+
 readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8');
const aiPolicy = readFileSync(new URL('../js/ai-policy.js', import.meta.url), 'utf8');
const aiDefence = readFileSync(new URL('../js/ai-defence.js', import.meta.url), 'utf8');
assert.match(aiPolicy, /if\(k==='armR'&&ownRanged>=3\)score\+=32/);
assert.match(aiPolicy, /if\(k==='armI'&&ownInf>=3\)score\+=30/);
assert.match(aiPolicy, /if\(k==='armC'&&ownCav>=3\)score\+=32/);
assert.match(aiPolicy, /if\(\['forging','ironCasting','blastFurnace'\]\.includes\(k\)&&melee>=4\)score\+=24/);
assert.match(aiPolicy, /if\(\['atkR','bodkin','atkR2'\]\.includes\(k\)&&ownRanged>=4\)score\+=24/);
assert.match(aiPolicy, /forging:62,ironCasting:69,blastFurnace:72,atkR:62,atkR2:72,bodkin:69,ballistics:73,thumb:67,armI:60/, 'Advanced attack upgrades should be highly valued once their army-class penalties no longer apply');
assert.match(aiPolicy, /if\(k==='blastFurnace'&&melee<2\)score-=28/, 'AI should not waste expensive advanced melee attack research before fielding melee troops');
assert.match(aiPolicy, /if\(k==='atkR2'&&ownRanged<2\)score-=28/, 'AI should not waste expensive advanced ranged attack research before fielding ranged troops');
assert.match(aiPolicy, /if\(k==='armI'&&humanRanged>=3\)score\+=12/,
  'enemy ranged pressure can still influence defensive research without overriding own-unit value');

assert.match(aiPolicy, /if\(!e\.ld&&e\.k!=='fish'&&e\.k!=='trn'&&e\.k!=='cog'&&U\[e\.k\]\.dmg>=4\)\{navalThreatCount\+\+;hostileFleet\.push\(e\)\}/,
  'AI fleet planning must count only active hostile combat ships, excluding loaded, fishing, transport and trade ships');
test('war galley cap scales from four to twelve with the hostile fleet',()=>{
 for(const [threat,cap] of [[0,4],[3,8],[9,12]]){
  const owned=Array(cap-2).fill('gal');
  const result=planTraining({site:'dock',options:['gal'],owned,threat,queued:['gal'],sites:[{},{}]});
  assert.deepEqual(result.orders,['gal'],'threat '+threat);
 }
});
assert.match(ai, /const queuedUnits=k=>aiQueuedUnits\(bl,k\)/,
  'AI galley and other unit caps must use the shared malformed-queue-safe counter');
assert.match(aiPolicy, /if\(!e\.ld&&e\.k!=='fish'&&e\.k!=='trn'&&e\.k!=='cog'&&U\[e\.k\]\.dmg>=4\)\{navalThreatCount\+\+;hostileFleet\.push\(e\)\}/, 'Garrisoned or otherwise loaded ships must not trigger enemy fleet threat responses');
assert.match(ai, /if\(\(navalThreatCount>0\|\|canSpareAgeWood\('dock'\)\)&&S\.age\[t\]>=1&&vil\.length>=9&&!cnt\('dock'\)&&\(arm\.length>=6\|\|navalThreatCount>0\)&&\(navalThreatCount>0\|\|S\.nodes\.some\(n=>n\.fi&&Math\.hypot\(n\.x-tc\.x,n\.y-tc\.y\)<24\)\)\)aiDock\(vil,tc,t\)/,
  'AI must attempt a dock when hostile combat ships threaten it, even without a nearby fish node');
assert.match(aiDefence, /if\(u\.retreating\)\{const safe=u\.retreatTarget;if\(ratio>=\.65\|\|!safe\|\|safe\.hp<=0\|\|!safe\.done\)\{u\.retreating=false;u\.retreatTarget=null;/,
  'AI retreat releases recovered units at 65 percent HP and refuses destroyed or unfinished shelters');
assert.match(aiDefence, /if\(u\.tg===safe\)\{u\.o='i';u\.tg=null;u\.p=\[\];u\.rp=0\}/,
  'Ending a retreat must clear the obsolete movement order so the unit can receive new commands');
console.log('ai-research-priority: military upgrades respond to own army composition and naval threats');


test('equal scores follow menu order and later sites see both active research and payment',()=>{
 const run=researchScenario('smith',['armI','armR','armC'],0);
 run(`globalThis.second=addB(1,'smith',20,20,true);
  for(const kind of ['mil','arc','knight'])addU(1,kind,30,30);
  globalThis.third=addB(1,'smith',28,20,true);
  S.res[1].f=300;plan()`);
 assert.equal(run('producer.rs.k'),'armI');
 assert.equal(run('second.rs.k'),'armR');
 assert.equal(run('third.rs?.k'),undefined,'only 100 food remains for a 150 food upgrade');
 assert.equal(run('S.res[1].f'),100);
 run('S.res[1].f=150;plan()');
 assert.equal(run('third.rs.k'),'armC');
 assert.equal(run('S.res[1].f'),0);
});

test('each eligible choice is scored once per site and rejected orders leave the next site free',()=>{
 const run=researchScenario('smith',['armI','armR','armC'],0);
 run(`globalThis.second=addB(1,'smith',20,20,true);
  for(const kind of ['mil','arc','knight'])addU(1,kind,30,30);
  const score=aiTechnologyPriority,submit=research;
  globalThis.calls=[];
  aiTechnologyPriority=(key,context)=>{calls.push(key);return score(key,context)};
  research=(site,key)=>site!==producer&&submit(site,key);
  plan()`);
 assert.equal(run('calls.join()'),'armI,armR,armC,armI,armR,armC');
 assert.equal(run('producer.rs?.k'),undefined);
 assert.equal(run('second.rs.k'),'armI');
 assert.equal(run('S.res[1].f'),2900);
});

test('a new research decision reflects changes to the field army',()=>{
 const run=researchScenario('smith',['armI','armR','armC'],0);
 for(const [kind,expected] of [['arc','armR'],['knight','armC'],['mil','armI']]){
  run(`producer.rs=null;S.us=[];
   for(let i=0;i<3;i++)addU(1,'${kind}',30+i,30);
   plan()`);
  assert.equal(run('producer.rs.k'),expected);
 }
});

test('Elite Steppe Lancer AI requires four fielded or paid riders and the whole budget',()=>{
 const run=researchScenario('stable',['eliteSteppe']);
 run(`for(let i=0;i<3;i++)addU(1,'steppe',25+i,20);
  addU(0,'steppe',26,21);addU(1,'steppe',27,21).hp=0;
  addU(1,'steppe',28,21).ld=producer;
  globalThis.second=addB(1,'stable',18,18,true);second.q=[{k:'knight',t:15}];
  plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("second.q=[{k:'steppe',t:15}];second.done=false;plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("second.done=true;S.res[1].f=899;S.res[1].g=550;plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("S.res[1].f++;plan()");
 assert.equal(run('producer.rs?.k'),'eliteSteppe');
 assert.equal(run('S.res[1].f+S.res[1].g'),0);
});

test('Drill AI distinguishes Siege Workshop orders from Trebuchets and dead units',()=>{
 const run=researchScenario('castle',['ut2p']);
 run(`globalThis.shop=addB(1,'siege',18,18,true);
  shop.q=[{k:'ram',t:20}];shop.hp=0;
  addU(1,'treb',25,20);addU(1,'mang',26,20).hp=0;plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run('shop.hp=shop.mh;plan()');
 assert.equal(run('producer.rs?.k'),'ut2p');
 assert.equal(run('S.res[1].w'),2500);
 assert.equal(run('S.res[1].g'),2550);
});

test('Nomads AI protects a threatened House before Drill, ignoring foundations and earlier losses',()=>{
 const run=researchScenario('castle',['ut2','ut2p']);
 run(`globalThis.home=addB(1,'house',18,18,false);
  addB(1,'house',23,18,true).hp=0;addB(0,'house',26,18,true).hp=1;
  plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("home.done=true;home.hp=home.mh;plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("home.hp-=20;addU(1,'scor',28,23);plan()");
 assert.equal(run('producer.rs?.k'),'ut2');
 run('upB(producer,40);plan()');
 assert.equal(run('producer.rs?.k'),'ut2p');
});

test('Nomads becomes worthwhile at four completed Houses without a raid',()=>{
 const run=researchScenario('castle',['ut2']);
 run("for(let i=0;i<3;i++)addB(1,'house',18+3*i,18,true);plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("addB(1,'house',27,18,true);plan()");
 assert.equal(run('producer.rs?.k'),'ut2');
 assert.equal(run('S.res[1].w'),2700);
 assert.equal(run('S.res[1].g'),2850);
});

test('Greek Fire AI invests only in active defences or fielded and paid ships that benefit',()=>{
 for(const recipient of ["addU(1,'fire',20,22)","dock.q=[{k:'dromon',t:20}]","tower.done=true"]){
  const run=researchScenario('castle',['ut3'],3);
  run(`globalThis.dock=addB(1,'dock',18,18,true);dock.q=[{k:'gal',t:20}];
   globalThis.tower=addB(1,'bombardTower',22,18,false);
   addU(0,'dromon',25,20);addU(1,'fire',26,20).hp=0;
   addB(1,'tower',27,18,true);plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(recipient+';plan()');
  assert.equal(run('producer.rs?.k'),'ut3');
  assert.equal(run('S.res[1].f'),2750);
  assert.equal(run('S.res[1].g'),2700);
 }
});

test('Byzantine AI commits to three Cataphracts and chooses trample first against infantry masses',()=>{
 for(const [humanInf,first,second] of [[3,'eliteCataphract','ut3p'],[4,'ut3p','eliteCataphract']]){
  const run=researchScenario('castle',['ut3','ut3p','eliteCataphract'],3);
  run(`addU(1,'cata',25,20);addU(1,'cata',26,20);addU(1,'cata',27,20).ld=producer;
   addU(0,'cata',25,21);addU(1,'cata',26,21).hp=0;
   globalThis.other=addB(1,'castle',18,18,true);other.q=[{k:'treb',t:20}];plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(`other.q=[{k:'cata',t:20}];plan({humanInf:${humanInf}})`);
  assert.equal(run('producer.rs?.k'),first);
  run('upB(producer,50);plan()');
  assert.equal(run('producer.rs?.k'),second);
  assert.equal(run('S.res[1].f'),1000);
  assert.equal(run('S.res[1].g'),1600);
 }
});

test('Kamandaran AI requires a working Range and four fielded or paid archers',()=>{
 const run=researchScenario('castle',['ut4'],4);
 run(`globalThis.range=addB(1,'rng',18,18,false);
  addU(1,'arc',23,20);addU(1,'xbow',24,20);addU(1,'xbow',25,20);
  addU(1,'skirm',26,20);addU(1,'cavarch',27,20);addU(0,'arc',28,21);
  addU(1,'arc',29,20).hp=0;addU(1,'arc',30,20).ld=producer;
  range.q=[{k:'xbow',t:20}];plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run('range.done=true;range.q=[];for(const k of rsOf(range))S.tech[1][k]=1;plan()');
 assert.equal(run('producer.rs?.k'),undefined);
 run("range.q=[{k:'xbow',t:20}];plan()");
 assert.equal(run('producer.rs?.k'),'ut4');
 assert.equal(run('S.res[1].f'),2600);
 assert.equal(run('S.res[1].g'),2700);
});

test('Persian AI weighs three War Elephants against Castle damage and siege pressure',()=>{
 for(const [pressure,first] of [['plan()','eliteWarElephant'],['producer.hp-=50;plan()','ut4p'],['plan({humanSiege:1})','ut4p']]){
  const run=researchScenario('castle',['ut4p','eliteWarElephant'],4);
  run(`addU(1,'ele',25,20);addU(1,'ele',26,20);addU(1,'ele',27,20).ld=producer;
   addU(1,'batele',28,20);addU(1,'ele',29,20).hp=0;
   globalThis.other=addB(1,'castle',18,18,false);plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run("other.done=true;other.hp=other.mh;other.q=[{k:'ele',t:20}];"+pressure);
  assert.equal(run('producer.rs?.k'),first);
  run('upB(producer,75);plan()');
  assert.equal(run('producer.rs?.k'),first==='ut4p'?'eliteWarElephant':'ut4p');
  assert.equal(run('S.res[1].f'),1650);
  assert.equal(run('S.res[1].g'),1900);
  assert.equal(run('S.res[1].w'),2400);
 }
});

test('enemy Cataphracts register as cavalry and only actual siege triggers Citadels',()=>{
 const run=researchScenario('castle',['ut4p'],4);
 run("globalThis.foes=[addU(0,'cata',24,20)];plan(aiHostileComposition(foes))");
 assert.equal(run('aiHostileComposition(foes).humanCav'),1);
 assert.equal(run('aiHostileComposition(foes).humanSiege'),0);
 assert.equal(run('producer.rs?.k'),undefined);
 run("foes.push(addU(0,'ram',26,20));plan(aiHostileComposition(foes))");
 assert.equal(run('producer.rs?.k'),'ut4p');
});

test('Ironclad covers Siege Towers while Furor Celtica requires a health recipient',()=>{
 for(const [civ,key] of [[5,'ut5p'],[6,'ut6']]){
  const run=researchScenario('castle',[key],civ);
  run(`globalThis.shop=addB(1,'siege',22,18,true);
   shop.q=[{k:'siegeTower',t:20}];addU(0,'treb',22,24);addU(1,'ram',22,21).hp=0;plan()`);
  if(civ===6){
   assert.equal(run('producer.rs?.k'),undefined);
   run("addU(1,'treb',26,22);plan()");
  }
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Stronghold counts completed Towers and Crenellations protects Castles only',()=>{
 for(const [civ,key] of [[5,'ut5'],[6,'ut6p']]){
  const run=researchScenario('castle',[key],civ);
  run("globalThis.tower=addB(1,'tower',21,18,false);plan()");
  assert.equal(run('producer.rs?.k'),undefined);
  run('tower.done=true;tower.hp=tower.mh;plan()');
  if(civ===5){
   assert.equal(run('producer.rs?.k'),undefined);
   run('producer.hp-=10;plan()');
  }
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Viking AI weighs Chieftains against Bogsveigar using queued Longships and enemy cavalry',()=>{
 for(const [humanCav,key] of [[0,'ut7p'],[2,'ut7']]){
  const run=researchScenario('castle',['ut7','ut7p'],7);
  run("addU(1,'skirm',26,18);addU(1,'gal',23,18);plan({humanCav:3})");
  assert.equal(run('producer.rs?.k'),undefined);
  run(`addU(1,'mil',23,20);addU(1,'xbow',23,21);
   addB(1,'dock',20,26,true).q=[{k:'longship',t:25}];plan({humanCav:${humanCav}})`);
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Elite orders require three fielded or queued unique units',()=>{
 for(const [civ,kind,key] of [[0,'axe','eliteAxeman'],[1,'lbow','eliteLongbowman'],[2,'mgd','eliteMangudai'],
  [5,'tk','eliteTeutonicKnight'],[6,'woad','eliteWoadRaider'],[7,'bers','eliteBerserk'],
  [8,'mamel','eliteMameluke'],[9,'jan','eliteJanissary'],[10,'chuko','eliteChuKoNu'],
  [11,'saml','eliteSamurai'],[12,'ballistaEle','eliteBallistaElephant'],[13,'ghulam','eliteGhulam'],
  [14,'conq','eliteConquistador'],[15,'genoa','eliteGenoeseCrossbowman'],[16,'boyar','eliteBoyar'],
  [17,'tarkan','eliteTarkan'],[18,'huskarl','eliteHuskarl'],[19,'jaguar','eliteJaguarWarrior'],
  [20,'plumed','elitePlumedArcher'],[21,'kamayuk','eliteKamayuk'],[22,'shotel','eliteShotelWarrior'],
  [23,'gbeto','eliteGbeto'],[24,'wagon','eliteWarWagon'],[25,'huszar','eliteMagyarHuszar'],
  [26,'orgun','eliteOrganGun'],[27,'arambai','eliteArambai'],[28,'rattan','eliteRattanArcher'],
  [29,'konnik','eliteKonnik'],[30,'keshik','eliteKeshik'],[31,'kipchak','eliteKipchak'],
  [32,'leitis','eliteLeitis'],[33,'coust','eliteCoustillier'],[34,'serjeant','eliteSerjeant'],
  [35,'obuch','eliteObuch'],[36,'husswagon','eliteHussiteWagon'],[37,'urumi','eliteUrumi'],
  [38,'ratha','eliteRatha'],[39,'chakram','eliteChakram'],[40,'centurion','eliteCenturion'],
  [41,'composite','eliteComposite'],[42,'monaspa','eliteMonaspa']]){
  const run=researchScenario('castle',[key],civ);
  run(`addU(1,'${kind}',23,20);addU(1,'${kind}',23,21);
   addU(1,'${kind}',24,22).ld=producer;plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(`addB(1,'castle',21,18,true).q=[{k:'${kind}',t:20}];plan()`);
  assert.equal(run('producer.rs?.k'),key);
  for(const resource of ['f','w','g'])assert.equal(run('S.res[1].'+resource),
   run('3000-(researchCost(producer,'+JSON.stringify(key)+').'+resource+'||0)'),key+' '+resource);
 }
});

test('Elite Konnik counts dismounted survivors and paid Krepost orders',()=>{
 const run=researchScenario('castle',['eliteKonnik'],29);
 run(`addU(1,'konnik',23,20);addU(1,'footkonnik',23,21);
  globalThis.krepost=addB(1,'krepost',21,18,true);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 assert.equal(run("train(krepost,'konnik')"),true);
 run('plan()');
 assert.equal(run('producer.rs?.k'),'eliteKonnik');
});

test('Cuman AI excludes already-Elite mercenaries in the field and Castle queue',()=>{
 const run=researchScenario('castle',['eliteKipchak'],31);
 run(`addU(1,'kipchak',23,20);addU(1,'kipchak',23,21);
  addU(1,'kipchak',24,22,true);globalThis.other=addB(1,'castle',21,18,true)`);
 assert.equal(run("train(other,'mercKipchak')"),true);
 run('plan()');
 assert.equal(run('producer.rs?.k'),undefined);
 assert.equal(run("train(other,'kipchak')"),true);
 run('plan()');
 assert.equal(run('producer.rs?.k'),'eliteKipchak');
});

test('Castle research AI requires actual recipients in the field or in working queues',()=>{
 for(const [civ,key,miss,kind,building] of [
  [8,'bimaristan','camel','mon','monastery'],[8,'ut8p','ram','mang','siege'],
  [9,'ut9','scout','cavarch','rng'],[9,'ut9p','jan','cgal','dock'],
  [10,'ut10p','arc','scor','siege'],[11,'ut11p','mang','treb','castle'],
  [12,'ut12','ballistaEle','batele','stable'],[12,'ut12p','batele','ballistaEle','castle'],
  [12,'ut12p','batele','scor','siege'],[13,'ut13','arc','hcan','rng'],
  [14,'ut14p','conq','mon','monastery'],[15,'ut15p','genoa','hcan','rng'],
  [23,'ut23p','gbeto','camel','stable'],[24,'ut24','wagon','turtle','dock'],
  [25,'ut25p','huszar','cavarch','rng'],[26,'ut26p','caravel','orgun','castle'],
  [27,'ut27','mil','arambai','castle'],[27,'ut27p','arambai','batele','stable'],
  [28,'ut28','rattan','batele','stable']
 ]){
  const run=researchScenario('castle',[key],civ);
  run(`addU(1,'${miss}',21,19);addU(1,'${kind}',20,19).hp=0;addU(0,'${kind}',22,20);
   globalThis.shop=addB(1,'${building}',24,21,true);shop.q=[{k:'${kind}',t:20}];shop.hp=0;plan()`);
  assert.equal(run('producer.rs?.k'),undefined,key);
  run('shop.hp=shop.mh;plan()');
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Artillery counts working Bombard Towers and Great Wall protects only eligible defences',()=>{
 const turk=researchScenario('castle',['ut9p'],9);
 turk("globalThis.tower=addB(1,'bombardTower',23,21,false);plan()");
 assert.equal(turk('producer.rs?.k'),undefined);
 turk('tower.done=true;plan()');
 assert.equal(turk('producer.rs?.k'),'ut9p');
 const china=researchScenario('castle',['ut10','ut10p'],10);
 china("addB(1,'palisade',23,21,true);addB(1,'bombardTower',24,20,true);plan({humanSiege:1})");
 assert.equal(china('producer.rs?.k'),undefined);
 china("addB(1,'gate',23,22,true).hp-=10;addU(1,'chuko',20,20);plan()");
 assert.equal(china('producer.rs?.k'),'ut10');
 china('upB(producer,61);plan()');
 assert.equal(china('producer.rs?.k'),'ut10p');
});

test('Yasama waits for working arrow towers and prioritises damaged ones',()=>{
 const run=researchScenario('castle',['ut11'],11);
 run("addB(1,'bombardTower',20,21,true);globalThis.watch=addB(1,'tower',24,21,false);plan({humanSiege:1})");
 assert.equal(run('producer.rs?.k'),undefined);
 run('watch.done=true;watch.hp=watch.mh-10;plan()');
 assert.equal(run('producer.rs?.k'),'ut11');
});

test('Grand Trunk Road requires active gold income or recent market use',()=>{
 for(const source of ["worker.o='g'","cart.tradePaused=false","relic.m=home","S.ai[1].lastMarketTrade=S.t"]){
  const run=researchScenario('castle',['ut13p'],13);
  run(`for(let i=0;i<3;i++)globalThis.worker=Object.assign(addU(1,'vil',20+i,19),{o:'g',ct:'g'});
   worker.o='i';
   globalThis.cart=Object.assign(addU(1,'cart',19,20),{tradeDestKey:'route',tradePaused:true});
   globalThis.home=addB(1,'monastery',19,24,true);
   globalThis.relic={m:addB(0,'monastery',29,22,true)};S.rel=[relic];
   addB(1,'market',25,23,true);S.ai[1].lastMarketTrade=S.t-121;plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(source+';plan()');
  assert.equal(run('producer.rs?.k'),'ut13p',source);
 }
});

test('Spanish research waits for eligible converters or a workforce worth protecting',()=>{
 const run=researchScenario('castle',['ut14','ut14p'],14);
 run(`for(let i=0;i<5;i++)addU(1,'vil',18+i,20);
  globalThis.monk=addU(1,'mon',20,21);monk.rel={};plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run('monk.rel=null;plan()');
 assert.equal(run('producer.rs?.k'),'ut14p');
 run("upB(producer,TE.ut14p.t+1);addU(1,'vil',23,20);plan()");
 assert.equal(run('producer.rs?.k'),'ut14');
});

test('Silk Road requires room for a future merchant and a viable partner',()=>{
 for(const [site,unit] of [['market','cart'],['dock','cog']]){
  const run=researchScenario('castle',['ut15'],15);
  run(`globalThis.home=addB(1,'${site}',19,20,true);
   globalThis.partner=addB(0,'${site}',39,20,true);addU(1,'${unit}',20,22);plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(`S.dip[1][0]=S.dip[0][1]='ally';home.q=[{k:'${unit}',t:5}];plan()`);
  assert.equal(run('producer.rs?.k'),undefined);
  run('home.q=[];plan()');
  assert.equal(run('producer.rs?.k'),'ut15');
 }
});

test('Detinets targets repairable fortifications and Druzhina requires infantry commitment',()=>{
 const run=researchScenario('castle',['ut16','ut16p'],16);
 run(`addU(1,'vil',23,20);addB(1,'wall',18,20,true).hp-=5;
  addU(1,'boyar',23,23);for(let i=0;i<3;i++)addU(1,'mil',18+i,22);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("addB(1,'tower',20,19,true).hp-=10;plan()");
 assert.equal(run('producer.rs?.k'),'ut16');
 run("upB(producer,TE.ut16.t+1);addB(1,'bar',25,20,true).q=[{k:'spear',t:5}];plan()");
 assert.equal(run('producer.rs?.k'),'ut16p');
});

test('Marauders needs an operational Stable and yields to hostile victory progress',()=>{
 const run=researchScenario('castle',['ut17','ut17p'],17);
 run(`S.rel=[];vm=1;S.vc=[0,0];S.dip=createDiplomacy(2);
  addB(0,'stable',19,20,true);addB(1,'stable',23,20,true).hp=0;
  globalThis.site=addB(1,'stable',28,20,false);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("site.done=true;site.hp=site.mh;addB(0,'wonder',34,34,true);vict(5);plan()");
 assert.equal(run('producer.rs?.k'),'ut17p');
 run('upB(producer,TE.ut17p.t);plan()');
 assert.equal(run('producer.rs?.k'),'ut17');
});

test('Anarchy waits for ranged pressure or Huskarl demand and Perfusion for Barracks production',()=>{
 const run=researchScenario('castle',['ut18','ut18p'],18);
 run(`globalThis.hall=addB(1,'bar',24,21,true);
  addB(1,'bar',29,21,true).hp=0;
  addU(1,'huskarl',22,20).ld=producer;plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run('plan({humanRanged:3})');
 assert.equal(run('producer.rs?.k'),'ut18');
 run('upB(producer,TE.ut18.t);hall.q=[null,{}];plan()');
 assert.equal(run('producer.rs?.k'),undefined);
 run("hall.q=[{k:'spear',t:20}];plan()");
 assert.equal(run('producer.rs?.k'),'ut18p');
});

test('Garland Wars waits for four infantry and Atlatl answers ranged pressure first',()=>{
 const run=researchScenario('castle',['ut19','ut19p'],19);
 run(`for(const k of ['mil','jaguar','eagle'])addU(1,k,19,21);
  addU(1,'mil',22,20).hp=0;addU(1,'skirm',24,20).ld=producer;
  addU(0,'skirm',25,20);plan({humanRanged:4})`);
 assert.equal(run('producer.rs?.k'),undefined);
 run(`addB(1,'bar',24,21,true).q=[{k:'mil',t:20}];
  addB(1,'rng',29,21,true).q=[{k:'skirm',t:20}];plan({humanRanged:4})`);
 assert.equal(run('producer.rs?.k'),'ut19p');
 run('upB(producer,TE.ut19p.t);plan()');
 assert.equal(run('producer.rs?.k'),'ut19');
});

test('Mayan, Inca and Ethiopian Castles match counter research to live recipients and hostile composition',()=>{
 for(const [id,first,second,a,b,pressureA,pressureB] of [
  [20,'ut20','ut20p','skirm','eagle',{humanRanged:3},{humanSiege:1}],
  [21,'ut21','ut21p','skirm','kamayuk',{humanInf:4},{humanRanged:3}],
  [22,'ut22','ut22p','shotel','mang',{humanCav:2},{humanInf:4}]
 ]){
  for(const [pressure,key,next] of [[pressureA,first,second],[pressureB,second,first]]){
   const run=researchScenario('castle',[first,second],id);
   run(`addU(1,'${a}',20,18).hp=0;addU(1,'${b}',20,19).ld=producer;
    addU(0,'${a}',22,18);addU(0,'${b}',22,19);
    globalThis.respond=()=>plan(${JSON.stringify(pressure)});respond()`);
   assert.equal(run('producer.rs?.k'),undefined,key);
   run(`addU(1,'${a}',23,18);addU(1,'${b}',23,19);respond()`);
   assert.equal(run('producer.rs?.k'),key);
   run('upB(producer,producer.rs.t+1);respond()');
   assert.equal(run('producer.rs?.k'),next);
  }
 }
});

test('Tigui and Eupseong require working defences and take precedence under siege',()=>{
 for(const [id,defence,site,attack,kind] of [
  [23,'ut23','tc','ut23p','knight'],[24,'ut24p','tower','ut24','turtle']
 ]){
  const run=researchScenario('castle',[defence,attack],id);
  run(`globalThis.site=addB(1,'${site}',20,20,false);
   addB(1,'${site}',27,20,true).hp=0;
   addB(0,'${site}',33,20,true);plan({humanSiege:1})`);
  assert.equal(run('producer.rs?.k'),undefined);
  run(`site.done=true;for(let i=0;i<4;i++)addU(1,'${kind}',25+i,23);plan({humanSiege:1})`);
  assert.equal(run('producer.rs?.k'),defence);
  run('upB(producer,producer.rs.t+1);plan()');
  assert.equal(run('producer.rs?.k'),attack);
 }
});

test('Magyar AI waits for Huszar investment and prefers Recurve Bow against infantry',()=>{
 const run=researchScenario('castle',['ut25','ut25p'],25);
 run(`addU(1,'huszar',20,20);addU(1,'huszar',21,20);
  addU(1,'huszar',22,20).ld=producer;addU(0,'huszar',23,20);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run(`addB(1,'castle',25,25,true).q=[{k:'huszar',t:12}];
  addU(1,'cavarch',24,20);plan({humanInf:4})`);
 assert.equal(run('producer.rs?.k'),'ut25p');
 run('upB(producer,producer.rs.t+1);plan()');
 assert.equal(run('producer.rs?.k'),'ut25');
});

test('Portuguese AI reserves Circumnavigation for active shipbuilding or a fleet with a working Dock',()=>{
 const run=researchScenario('castle',['ut26'],26);
 run(`globalThis.yard=addB(1,'dock',24,22,false);
  yard.q=[{k:'gal',t:10}];addU(0,'gal',26,24);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("yard.done=true;yard.q=[];plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("yard.q=[{k:'fish',t:10}];plan()");
 assert.equal(run('producer.rs?.k'),'ut26');
});

test('Elite Caravel considers a second working Dock queue but ignores lost and unfinished Docks',()=>{
 const run=researchScenario('dock',['eliteCaravel'],26);
 run(`globalThis.yard=addB(1,'dock',24,22,false);
  yard.q=[{k:'caravel',t:10}];addU(1,'gal',26,24);plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run('yard.done=true;yard.hp=0;plan()');
 assert.equal(run('producer.rs?.k'),undefined);
 run('yard.hp=yard.mh;plan()');
 assert.equal(run('producer.rs?.k'),'eliteCaravel');
});

test('Vietnamese Paper Money waits for three active lumberjacks',()=>{
 const run=researchScenario('castle',['ut28p'],28);
 run(`globalThis.cutters=[20,21,22].map(x=>Object.assign(addU(1,'vil',x,20),{o:'g',ct:'w'}));
  cutters[2].ld=producer;plan()`);
 assert.equal(run('producer.rs?.k'),undefined);
 run("cutters[2].ld=null;cutters[2].ct='g';plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("cutters[2].ct='w';plan()");
 assert.equal(run('producer.rs?.k'),'ut28p');
});

test('Burmese and Vietnamese elephant upgrades gain priority under pressure only with Battle Elephants',()=>{
 for(const [id,key,pressure] of [[27,'ut27p','humanRanged'],[28,'ut28','humanCav']]){
  const run=researchScenario('castle',[key],id);
  run(`globalThis.rate=n=>aiTechnologyPriority('${key}',{...aiTeamRoster(1),civId:${id},humanShips:[],${pressure}:n})`);
  assert.equal(run('rate(3)'),0);
  run("addU(1,'batele',21,20)");
  assert.ok(run('rate(3)>rate(0)'));
 }
});

test('Sicilian AI reserves space for First Crusade and researches Hauberk for Knights',()=>{
 const run=researchScenario('castle',['ut34','ut34p'],34);
 run("plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("globalThis.center=addB(1,'tc',23,20,true);for(let i=0;i<5;i++)addU(1,'vil',22+i,24);center.q=[{k:'vil',t:5}];plan()");
 assert.equal(run('producer.rs?.k'),undefined,'queued villagers reserve population');
 run('center.q=[];plan()');
 assert.equal(run('producer.rs?.k'),'ut34');
 const cavalry=researchScenario('castle',['ut34p'],34);
 cavalry("addB(1,'stable',23,20,true).q=[{k:'knight',t:12}];plan()");
 assert.equal(cavalry('producer.rs?.k'),'ut34p');
});

test('Castle research follows eligible queued troops and ignores destroyed sites',()=>{
 for(const [civ,key,site,kind] of [[35,'ut35p','stable','scout'],[36,'ut36','rng','hcan'],
  [37,'ut37','rng','eled'],[37,'ut37p','bar','mil']]){
  const run=researchScenario('castle',[key],civ);
  run(`addU(1,'vil',20,20);globalThis.site=addB(1,'${site}',24,22,true);
   site.q=[{k:'${kind}',t:12}];site.hp=0;plan()`);
  assert.equal(run('producer.rs?.k'),undefined,key);
  run('site.hp=site.mh;plan()');
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Cost conversions need a live building that can use them',()=>{
 for(const [civ,key,kind] of [[35,'ut35','stable'],[36,'ut36p','monastery'],[36,'ut36p','fchurch']]){
  const run=researchScenario('castle',[key],civ);
  run(`globalThis.site=addB(1,'${kind}',23,20,false);plan()`);
  assert.equal(run('producer.rs?.k'),undefined,key);
  run('site.done=true;plan()');
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Counter planning sees regional infantry, mobile archers and siege',()=>{
 const run=researchScenario('castle',[],35);
 run(`globalThis.threat=aiHostileComposition(['obuch','urumi','footkonnik','serjeant','kipchak','cavarch','husswagon','houfnice','rathaM'].map(k=>({k})))`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(threat)')),{humanCav:3,humanRanged:2,humanSiege:2,humanInf:4});
 assert.ok(run("aiLandCounterOrder(35,threat,0,()=>0).includes('arc')"));
});

test('Bengali AI switches Ratha stance at contact without resetting orders or attack timers',()=>{
 const run=researchScenario('castle',[],38);
 run(`globalThis.rider=addU(1,'ratha',20,20);globalThis.foeUnit=addU(0,'arc',20.5,20);
  rider.o='a';rider.tg=foeUnit;rider.cd=1;rider.wind=.2;globalThis.choose=()=>aiRathaStances([rider]);choose()`);
 assert.equal(run('rider.k'),'ratha','finish winding up first');
 run('rider.wind=0;choose()');
 assert.equal(run('rider.k'),'rathaM');
 assert.equal(run("rider.o==='a'&&rider.tg===foeUnit&&rider.cd===1"),true);
 run('foeUnit.x=23;choose()');
 assert.equal(run('rider.k'),'ratha');
 assert.equal(run("rider.o==='a'&&rider.tg===foeUnit&&rider.cd===1"),true);
 run('foeUnit.x=20.5;rider.retreating=true;choose()');
 assert.equal(run('rider.k'),'ratha');
 run('rider.retreating=false;foeUnit.hp=0;choose()');
 assert.equal(run('rider.k'),'ratha');
});

test('Bengali AI counts both Ratha stances and Castle orders toward Elite research',()=>{
 const run=researchScenario('castle',['eliteRatha'],38);
 run("addU(1,'ratha',23,20);addU(1,'rathaM',23,21);plan()");
 assert.equal(run('producer.rs?.k'),undefined);
 run("addB(1,'castle',21,18,true).q=[{k:'ratha',t:15}];plan()");
 assert.equal(run('producer.rs?.k'),'eliteRatha');
});

test('Romans can still counter siege with upgraded Legionaries',()=>{
 const run=researchScenario('castle',[],40);
 assert.ok(run("aiLandCounterOrder(40,{humanSiege:1},0,()=>0).includes('legionary')"));
});

test('Every civilization Elite upgrade has a matching AI recipient',()=>{
 const run=researchScenario('castle',[],38);
 assert.equal(run('CIV.every(c=>AI_CASTLE_RECIPIENTS.get(c.elite.k)?.(c.uu,{}))'),true);
});

test('Five late civilizations prioritize Castle technologies for relevant paid orders',()=>{
 for(const [id,key,kind,site] of [[38,'ut38','ratha','castle'],[39,'ut39p','camel','stable'],
  [40,'ut40','scor','siege'],[40,'ut40p','legionary','bar'],[41,'ut41','gal','dock'],
  [41,'ut41p','warpriest','fchurch'],[42,'ut42p','knight','stable']]){
  const run=researchScenario('castle',[key],id);
  run("addU(1,'vil',24,20);plan()");
  assert.equal(run('producer.rs?.k'),undefined,key);
  run(`addB(1,'${site}',22,21,true).q=[{k:'${kind}',t:5}];plan()`);
  assert.equal(run('producer.rs?.k'),key);
 }
});

test('Byzantines and Vikings plan Varangians and wait for three before paying for Elite',()=>{
 for(const civ of [3,7]){
  const run=researchScenario('bar',['eliteVarangian'],civ);
  assert.ok(run(`aiLandCounterOrder(${civ},{humanCav:4},0,()=>0).includes('varangian')`));
  run("addU(1,'varangian',22,20);addU(1,'varangian',23,20);plan()");
  assert.equal(run('producer.rs?.k'),undefined);
  run("addB(1,'bar',29,21,true).q=[{k:'varangian',t:30}];plan()");
  assert.equal(run('producer.rs?.k'),'eliteVarangian');
 }
});

test('Mounted Crossbowmen counter infantry and paid orders justify Range research',()=>{
 const run=researchScenario('rng',['heavyMountedXbow','cranequins'],0);
 assert.ok(run("aiLandCounterOrder(0,{humanInf:4},0,()=>0).includes('mountedXbow')"));
 run('plan()');
 assert.equal(run('producer.rs?.k'),undefined);
 run("addU(1,'mountedXbow',21,21);addU(1,'mountedXbow',21,22);globalThis.secondRange=addB(1,'rng',25,23,true);secondRange.q=[{k:'mountedXbow',t:25}];plan({humanInf:5})");
 assert.equal(run('producer.rs?.k'),'cranequins');
 run("upB(producer,71);plan()");
 assert.equal(run('producer.rs?.k'),'heavyMountedXbow');
});
