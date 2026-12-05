import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function game(civ=32){
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+`
  seedOv=746;msz=0;kingdoms=2;cmp=null;vm=0;startAge=2;startArmy=0;startRes=0;
  start();snd=0;S.humanTeams=[0];S.civ=[0,${civ}];S.age=[2,2];S.tech=[{},{}];
  S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.ex.fill(0);S.vs.fill(0);
  S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  addB(0,'tc',9,9,true);
  addB(1,'tc',24,13,true);
  globalThis.home=addB(1,${[41,42].includes(civ)?"'fchurch'":"'monastery'"},27,20,true);
  S.res[1]={f:0,w:0,g:100,s:0};
  for(const b of S.bs)if(b.t===1)for(const k of rsOf(b))S.tech[1][k]=1;
  globalThis.addRelic=(x,y)=>{const relic={rl:1,x,y,c:null,m:null};S.rel.push(relic);return relic};
  globalThis.turn=()=>{S.ai[1].cd=0;ai(1/30)};
  globalThis.runCK=code=>eval(code);
 `,sandbox);
 return sandbox.runCK;
}

test('the skirmish AI recruits one paid Monk for a visible relic and deposits it after reload',()=>{
 const run=game();
 run('globalThis.relic=addRelic(36.5,21.5);turn()');
 assert.equal(run("home.q[0].k"),'mon');
 assert.equal(run('home.q[0].paidCost.g'),100);
 assert.equal(run('S.res[1].g'),0);
 run('turn();upB(home,14);turn()');
 assert.equal(run('home.q.length'),0);
 assert.equal(run("S.us.filter(u=>u.k==='mon').length"),1);
 assert.equal(run("S.us[0].tg===relic&&S.us[0].o==='r'"),true);
 assert.equal(run("saveG(false,'ai_relic_in_progress')&&loadG(false,'ai_relic_in_progress')"),true);
 assert.equal(run("S.us[0].tg===S.rel[0]&&S.us[0].o==='r'"),true);
 run("for(let i=0;i<1200&&!S.rel[0].m;i++){if(i%90===0)turn();upU(S.us[0],1/30)}");
 assert.equal(run("S.rel[0].m?.k"),'monastery');
 assert.equal(run("S.rel[0].m?.t"),1);
 run("upB(S.rel[0].m,2)");
 assert.equal(run('S.res[1].g'),1);
 assert.equal(run("lithuanianRelicAttack({t:1,k:'knight'})"),1);
});

test('the AI uses its own vision and will not buy a Monk for an unreachable relic',()=>{
 const run=game();
 run('globalThis.relic=addRelic(47.5,21.5);S.ex.fill(1);S.vs.fill(1);turn()');
 assert.equal(run('home.q.length'),0,'human map discovery does not reveal relics to the AI');
 run("for(let y=0;y<H;y++)S.wt[y*W+39]=1;addU(1,'scout',35.5,21.5);relic.x=42.5;turn()");
 assert.equal(run('home.q.length'),0,'a visible relic across water has no land route');
 assert.equal(run('S.res[1].g'),100);
 run('S.wt[21*W+39]=0;turn()');
 assert.equal(run('home.q.length'),1);
});

test('Monks reserve separate relics and use a reachable Fortified Church after a home is lost',()=>{
 const run=game(42);
 run("globalThis.one=addU(1,'mon',31.5,20.5);globalThis.two=addU(1,'mon',31.5,22.5);addRelic(34.5,20.5);addRelic(34.5,22.5);turn()");
 assert.equal(run("one.o==='r'&&two.o==='r'&&one.tg!==two.tg"),true);
 run("for(let i=0;i<400&&(!one.rel||!two.rel);i++){if(!one.rel)upU(one,1/30);if(!two.rel)upU(two,1/30)}");
 assert.equal(run('!!one.rel&&!!two.rel'),true);
 run("turn();globalThis.backup=addB(1,'fchurch',24,24,true);home.hp=0;turn()");
 assert.equal(run('one.tg===backup&&two.tg===backup'),true);
 run("for(let i=0;i<1200&&S.rel.some(r=>!r.m);i++){upU(one,1/30);upU(two,1/30)}");
 assert.equal(run('S.rel.every(r=>r.m===backup)'),true);
});

test('skirmish Monks prioritize nearby attackers and complete a conversion through the normal order',()=>{
 const run=game();
 run("globalThis.monk=addU(1,'mon',31.5,21.5);globalThis.near=addU(0,'spear',34.5,21.5);globalThis.raider=addU(0,'knight',36.5,21.5);raider.o='a';raider.tg=monk;turn()");
 assert.equal(run("monk.o==='v'&&monk.tg===raider"),true);
 run('for(let i=0;i<100;i++)upU(monk,1/30)');
 assert.equal(run('raider.t'),0);
 assert.equal(run("saveG(false,'ai_conversion')&&loadG(false,'ai_conversion')"),true);
 assert.equal(run("S.us.find(u=>u.k==='mon').tg===S.us.find(u=>u.k==='knight')"),true);
 run("for(let i=0;i<300&&S.us.find(u=>u.k==='knight').t===0;i++)upU(S.us.find(u=>u.k==='mon'),1/30)");
 assert.equal(run("S.us.find(u=>u.k==='knight').t"),1);
 assert.equal(run("S.us.find(u=>u.k==='mon').faith"),0);
 assert.equal(run("S.us.find(u=>u.k==='spear').t"),0);
});

test('Monks reserve different conversion targets and respect faith, range and research',()=>{
 const run=game();
 run("globalThis.one=addU(1,'mon',31.5,20.5);globalThis.two=addU(1,'mon',31.5,22.5);globalThis.ram=addU(0,'ram',32.5,21.5);globalThis.raider=addU(0,'knight',45.5,22.5);delete S.tech[1].redemption;delete S.tech[1].blockPrinting;one.faith=40;turn()");
 assert.equal(run("one.o!=='v'&&two.o!=='v'"),true);
 run("raider.x=37.5;globalThis.spear=addU(0,'spear',38.5,20.5);turn()");
 assert.equal(run("one.o!=='v'&&two.o==='v'&&two.tg===raider"),true);
 run("one.faith=100;turn()");
 assert.equal(run("one.o==='v'&&one.tg===spear&&two.tg===raider"),true);
});

test('a visible relic gets priority over a nearby enemy in the skirmish Monk policy',()=>{
 const run=game();
 run("globalThis.monk=addU(1,'mon',31.5,21.5);globalThis.relic=addRelic(34.5,21.5);addU(0,'knight',35.5,22.5);turn()");
 assert.equal(run("monk.o==='r'&&monk.tg===relic"),true);
});

test('a truce interrupts an AI conversion and prevents a new order against the same unit',()=>{
 const run=game();
 run("globalThis.monk=addU(1,'mon',31.5,21.5);globalThis.raider=addU(0,'knight',36.5,21.5);turn()");
 assert.equal(run("monk.o==='v'&&monk.tg===raider"),true);
 run("setDiplomacy(1,0,'neutral');upU(monk,1/30);turn()");
 assert.equal(run("monk.o==='i'&&monk.tg===null&&raider.t===0"),true);
});
