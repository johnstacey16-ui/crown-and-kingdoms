import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

const html = loadCoreGameSource({includeUI:true,includeAssets:true});

assert.match(html, /const TRIBUTE_RESOURCES=\[\{k:'f',n:'Food'\},\{k:'w',n:'Wood'\},\{k:'g',n:'Gold'\},\{k:'s',n:'Stone'\}\]/,
  'Tribute must support food, wood, gold and stone');
assert.match(html, /const TRIBUTE_AMOUNT_STEP=50,TRIBUTE_AMOUNT_MAX=5000/,
  'Tribute amount selection must support 50-unit steps up to 5,000');
assert.match(html, /let tributeResource=0,tributeAmount=100;/,
  'Resource and amount selectors must have independent selection state and start at 100');
assert.match(html, /function sendTribute\(from,to,resourceIndex,amount=100\)\{/,
  'Tribute transfers must keep a safe default and validate each amount');
assert.match(html, /if\(diplomacyRelation\(from,to\)!=='ally'\)\{if\(from===0\)note\('Tribute requires an alliance'\);return false\}/,
  'Resource tribute must be restricted to ally relationships');
assert.match(html, /sender\[r\]<q\.total/,
  'Tribute must reject unaffordable transfers before changing either kingdom');
assert.match(html, /sender\[r\]-=q\.total;recipient\[r\]\+=q\.amount/,
  'A successful tribute deducts the source amount plus fee and credits only the intended amount');
assert.ok(html.includes("for(let t=1;t<S.teamN;t++)if(diplomacyRelation(0,t)==='ally'&&(S.bs.some(b=>b.t===t&&b.hp>0)||S.us.some(u=>u.t===t&&u.hp>0)))allies.push(t)"),
  'Allied kingdoms with surviving units or buildings should receive tribute menu entries even after Town Centre loss');
assert.match(html, /if\(!allies\.length\)return \[\]/,
  'Tribute selectors should not appear when no eligible ally exists');
assert.match(html, /n:'Tribute resource',v:\(\)=>TRIBUTE_RESOURCES\[tributeResource\]\.n,l:\(\)=>\{tributeResource=/,
  'The controller must expose a resource selector');
assert.match(html, /n:'Tribute amount',v:\(\)=>tributeAmount,l:\(\)=>\{tributeAmount=Math\.max\(TRIBUTE_AMOUNT_STEP,tributeAmount-TRIBUTE_AMOUNT_STEP\)\},r:\(\)=>\{tributeAmount=Math\.min\(TRIBUTE_AMOUNT_MAX,tributeAmount\+TRIBUTE_AMOUNT_STEP\)\}/,
  'The controller must expose adjustable tribute amounts with lower and upper bounds');
assert.match(html, /a:\(\)=>sendTribute\(0,t,tributeResource,tributeAmount\)/,
  'The send action must use the currently selected resource and exact amount');
assert.match(html, /\.\.\.diplomacyMenuItems\(\),\.\.\.tributeMenuItems\(\)/,
  'Tribute entries must remain integrated into the existing pause-menu controller interface');

console.log('tribute: all 13 source regression assertions passed');

function world(){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run("seedOv=618101;mt=0;msz=0;kingdoms=2;startAge=3;startRes=3;start();S.civ=[0,1];S.tech=[{},{}];S.age=[3,3];S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.gt.fill(0);S.ex.fill(0);S.vs.fill(0);S.res=[{f:10000,w:10000,g:10000,s:10000},{f:10000,w:10000,g:10000,s:10000}];setDiplomacy(0,1,'ally');globalThis.market=addB(0,'market',20,20,true);globalThis.tc=addB(0,'tc',25,25,true);globalThis.castle=addB(0,'castle',25,34,true)");
 return run;
}

test('Tribute needs a live Market and alliance, and paid Coinage/Banking reduce only the fee',()=>{
 const run=world();
 run("market.done=false;S.res[0].w=129;S.res[1].w=100");
 assert.equal(run('sendTribute(0,1,1,100)'),false);
 run('market.done=true');assert.equal(run('sendTribute(0,1,1,100)'),false,'insufficient total including fee');
 run('S.res[0].w=130;S.res[1].w=100.5');
 assert.equal(run('sendTribute(0,1,1,100)'),true);
 assert.equal(run('S.res[0].w'),0);assert.equal(run('S.res[1].w'),200.5);
 assert.equal(run("research(market,'banking')"),false);
 assert.equal(run("research(market,'coinage')"),true);assert.equal(run('market.rs.t'),70);
 run('upB(market,70);S.res[0].w=120');
 assert.equal(run('sendTribute(0,1,1,100)'),true);assert.equal(run('S.res[0].w'),0);
 assert.equal(run("research(market,'banking')"),true);run('upB(market,70);S.res[0].w=100');
 assert.equal(run('sendTribute(0,1,1,100)'),true);assert.equal(run('S.res[0].w'),0);
 assert.equal(run('S.res[1].w'),400.5);
 run("setDiplomacy(0,1,'enemy');S.res[0].w=1000");
 assert.equal(run('sendTribute(0,1,1,100)'),false);
 assert.equal(run('S.res[0].w'),1000);
});

test('Town Watch and Town Patrol are paid age-gated sight upgrades and Byzantines get them free',()=>{
 const run=world();run("S.civ[0]=10;S.age[0]=1;S.tech[0]={}");
 assert.equal(run('buildingSight(tc)'),18);assert.equal(run("research(tc,'townPatrol')"),false);
 assert.equal(run("research(tc,'townWatch')"),true);assert.equal(run('tc.rs.t'),25);
 run('upB(tc,25)');assert.equal(run('buildingSight(tc)'),22);
 run('S.age[0]=2');assert.equal(run("research(tc,'townPatrol')"),true);run('upB(tc,40)');
 assert.equal(run('buildingSight(tc)'),26);run('S.tech[0].atkR2=1');
 assert.equal(run('buildingSight(tc)'),29);run('fog()');assert.ok(run('S.vs[26*W+53]===1'));
 run("S.civ[0]=3;S.tech[0]={bz:1};S.age[0]=0;globalThis.paid=JSON.stringify(S.res[0]);grantCivilizationAgeResearch(0)");
 assert.equal(run('S.tech[0].townWatch'),undefined);
 run('S.age[0]=1;grantCivilizationAgeResearch(0)');assert.equal(run('S.tech[0].townWatch'),1);
 run('S.age[0]=2;grantCivilizationAgeResearch(0)');assert.equal(run('S.tech[0].townPatrol'),1);
 assert.equal(run('JSON.stringify(S.res[0])'),run('paid'));
});

test('Sappers applies only after a paid Imperial Castle research and only to the eligible villagers',()=>{
 const run=world();
 run("S.civ[0]=0;S.age[0]=2;setDiplomacy(0,1,'enemy');globalThis.v=addU(0,'vil',30,30);globalThis.ram=addU(1,'ram',31,30);globalThis.wall=addB(1,'house',32,30,true);globalThis.probeHit=t=>{t.hp=5000;dmgT(v,t);return 5000-t.hp}");
 const base=run('probeHit(wall)'),ramBase=run('probeHit(ram)');
 assert.equal(run("research(castle,'sappers')"),false);
 run('S.age[0]=3');assert.equal(run("research(castle,'sappers')"),true);assert.equal(run('castle.rs.t'),10);
 assert.equal(run('probeHit(wall)'),base);run('upB(castle,10)');
 assert.equal(run('probeHit(wall)'),base+15);assert.equal(run('probeHit(ram)'),ramBase+3);
 run("S.civ[0]=3;S.tech[0]={sappers:1}");assert.equal(run("rsOf(castle).includes('sappers')"),false);
 assert.equal(run('probeHit(wall)'),base);
});

test('The five civic technologies use source availability across all 56 factions',()=>{
 const run=world(),sappers=[0,1,2,4,5,6,7,8,9,10,12,14,16,17,18,19,20,21,22,23,25,26,28,29,30,31,33,34,35,36,40,41,42,44,45,47,49,51,53];
 for(let id=0;id<56;id++){
  run(`S.civ[0]=${id};S.age[0]=3;S.tech[0]={}`);
  assert.equal(run("rsOf(tc).includes('townWatch')&&rsOf(tc).includes('townPatrol')"),true);
  assert.equal(run("rsOf(market).includes('coinage')&&rsOf(market).includes('banking')"),true);
  assert.equal(run("rsOf(castle).includes('sappers')"),sappers.includes(id));
 }
});

test('Completed civic research remains effective through current-build save and load',()=>{
 const run=world();
 run("S.civ[0]=0;S.age[0]=3;S.tech[0]={};for(const [b,k] of [[tc,'townWatch'],[tc,'townPatrol'],[market,'coinage'],[market,'banking'],[castle,'sappers']]){research(b,k);upB(b,TE[k].t)}");
 assert.equal(run("saveG(false,'civic-techs')&&loadG(false,'civic-techs')"),true);
 assert.ok(run("['townWatch','townPatrol','coinage','banking','sappers'].every(k=>S.tech[0][k]===1)"));
 assert.equal(run('tributeQuote(0,100).total'),100);
 assert.equal(run("buildingSight(S.bs.find(b=>b.t===0&&b.k==='tc'))"),19);
});

test('Spies dynamically counts foreign living economic units, respects age and unlocks real sight',()=>{
 const run=world();run("gameMode=0;vm=0;S.civ[0]=0;S.age[0]=2;setDiplomacy(0,1,'enemy');S.us=[];globalThis.hidden=addU(1,'vil',60.5,60.5);addU(1,'fish',61,60);addU(1,'cart',61,61);addU(1,'trn',62,61);addU(1,'cog',61,62);addU(1,'mil',62,62);addU(1,'vil',60,61).hp=0");
 assert.equal(run("researchCost(castle,'spies').g"),1000);
 assert.equal(run("rsOf(castle).includes('spies')&&!rsOf(castle).includes('treason')"),true);
 assert.equal(run("research(castle,'spies')"),false);
 run("S.age[0]=3;S.res[0].g=999;fog()");
 assert.equal(run('S.vs[60*W+60]'),0);
 assert.equal(run("research(castle,'spies')"),false);
 run("S.res[0].g=1000");assert.equal(run("research(castle,'spies')"),true);
 assert.equal(run('castle.rs.t'),1);assert.equal(run('S.res[0].g'),0);
 run('fog()');assert.equal(run('S.vs[60*W+60]'),0);
 run('upB(castle,1);fog()');assert.equal(run('S.vs[60*W+60]'),1);
 assert.equal(run("research(castle,'spies')"),false);
 assert.equal(run("saveG(false,'spies-check')&&loadG(false,'spies-check')"),true);
 assert.equal(run('S.tech[0].spies'),1);assert.equal(run('S.vs[60*W+60]'),1);
 run("setDiplomacy(0,1,'ally')");assert.equal(run("intelligenceCost(0)"),200);
 run("setDiplomacy(0,1,'enemy');S.us=Array.from({length:200},()=>({k:'vil',t:1,hp:25}))");
 assert.equal(run("intelligenceCost(0)"),30000);
});

test('Treason is mode-exclusive, immediately repeatable, expires and never grants sight',()=>{
 const run=world();run("gameMode=0;vm=3;S.civ[0]=10;S.age[0]=3;S.t=100;setDiplomacy(0,1,'enemy');S.us=[];globalThis.hidden=addU(1,'king',60.5,60.5);S.res[0].g=800");
 assert.equal(run("rsOf(castle).includes('treason')&&!rsOf(castle).includes('spies')"),true);
 assert.equal(run("researchCost(castle,'treason').g"),400);
 assert.equal(run("research(castle,'treason')"),true);
 assert.equal(run("!!castle.rs"),false);assert.equal(run('S.res[0].g'),400);
 assert.equal(run("JSON.stringify(activeTreasonKings(0))"),'[{"x":60.5,"y":60.5}]');
 assert.equal(run("activeTreasonKings(1).length"),0);
 run('fog()');assert.equal(run('S.vs[60*W+60]'),0);
 run('S.t=103');assert.equal(run("research(castle,'treason')"),true);
 assert.equal(run('S.res[0].g'),0);assert.equal(run('S.tech[0].treason'),undefined);
 assert.equal(run('S.tech[0].treasonUntil'),108);
 assert.equal(run("research(castle,'treason')"),false);
 assert.equal(run("saveG(false,'treason-check')&&loadG(false,'treason-check')"),true);
 assert.equal(run('activeTreasonKings(0).length'),1);
 run('S.t=108');assert.equal(run('activeTreasonKings(0).length'),0);
 run('gameMode=1;vm=0');assert.equal(run("rsOf(castle).some(k=>k==='spies'||k==='treason')"),false);
});


test('An allied intelligence purchase is shared only while the alliance exists',()=>{
 const run=world();run("gameMode=0;vm=0;S.tech=[{}, {}, {}];S.teamN=3;S.dip=createDiplomacy(3);S.civ=[0,0,0];setDiplomacy(0,1,'ally');S.tech[1].spies=1;S.us=[];addU(2,'vil',60.5,60.5);fog()");
 assert.equal(run('S.vs[60*W+60]'),1);assert.equal(run('hasSharedSpies(2)'),false);
 run("setDiplomacy(0,1,'enemy');fog()");assert.equal(run('S.vs[60*W+60]'),0);
 run("vm=3;S.tech=[{}, {treasonUntil:105}, {}];setDiplomacy(0,1,'ally');S.t=100;globalThis.king=addU(2,'king',60,60)");
 assert.equal(run('activeTreasonKings(0).length'),1);
 run("setDiplomacy(0,1,'enemy')");assert.equal(run('activeTreasonKings(0).length'),0);
 run("setDiplomacy(0,1,'ally');king.hp=0");assert.equal(run('activeTreasonKings(0).length'),0);
 assert.equal(run("validSavedIntelligence({vm:3,t:100,tech:[{treasonUntil:106}]})"),false);
 assert.equal(run("validSavedIntelligence({vm:0,t:100,tech:[{treasonUntil:104}]})"),false);
 assert.equal(run("validSavedIntelligence({vm:3,t:100,tech:[{treason:1}]})"),false);
 assert.equal(run("validSavedIntelligence({vm:0,t:100,tech:[{spies:1}]})"),true);
});
