import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { pair, attachDOM, eventually } from './helpers/authenticated-game.mjs';

async function livePair(t, defaults = true, extraTown = false) {
  // Advance the relay's rate-limit window with simulated time, so fast CI
  // cannot compress several seconds of valid traffic into one wall-clock second.
  const epoch=Date.now();
  let clock=0;
  const fixture=await pair(t,{now:()=>epoch+clock});
  const {host,guest,hostGame,guestGame}=fixture;
  if(defaults)hostGame.testPreviewDefaults();
  const hp=hostGame.CK_AUTH_LOBBY.preparation(),gp=guestGame.CK_AUTH_LOBBY.preparation();
  const prepare=(game,preparation)=>config=>{
    const initial=preparation.prepare(config);
    if(extraTown==='byzantine-range'){
      vm.runInContext(`S.civ[1]=3;S.age[1]=1;S.us=[];
        globalThis.range=addB(1,'rng',20,20,true);
        S.res[1].f=19;S.res[1].w=26;
        globalThis.rangeState=()=>[range.q.length,S.res[1].f,S.res[1].w];`,game);
      return game.CK_SIM_SYNC.checksum({initial,expanded:game.testHash()});
    }
    if(extraTown==='merchant-rally'){
      vm.runInContext(`S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.age.fill(3);S.res.forEach(r=>{r.f=r.w=r.g=r.s=1000});U.cart.t=.1;
       for(const team of [0,1]){const x=team?W-24:20;addB(team,'tc',x,10,true);addB(team,'market',x,20,true)}
       globalThis.merchantMarket=team=>S.bs.find(b=>b.t===team&&b.k==='market').netId;
       globalThis.merchantPoint=team=>({x:(team?W-24:20)+7.5,y:27.5});
       globalThis.merchantState=team=>JSON.stringify(S.us.filter(u=>u.t===team&&u.k==='cart').map(u=>({id:u.netId,x:u.x,y:u.y,order:u.o,paused:u.tradePaused,destination:u.tradeDestKey||null})));`,game);
      return game.CK_SIM_SYNC.checksum({initial,expanded:game.testHash()});
    }
    if(!extraTown)return initial;
    game.testAddTown(1);
    if(extraTown==='both'){game.testAddTown(0);vm.runInContext(`S.res.forEach(r=>r.f=1000);
      // A standard opening has five villagers and a scout. A second TC
      // does not supply generic housing, so reserve a real House for each
      // side before demanding five accepted units.
      for(const team of [0,1]){let built=false;for(let y=2;y<H-4&&!built;y++)for(let x=2;x<W-4&&!built;x++)if(S.bs.filter(b=>b.t===team&&b.k==='tc').every(b=>Math.hypot(x-b.x,y-b.y)>6)&&okPlace(team,'house',x,y)){addB(team,'house',x,y,true);built=true;}if(!built||capOf(team)-popOf(team)<5)throw Error('Both batch fixtures need five genuine free slots');}`,game);}
    return game.CK_SIM_SYNC.checksum({initial,expanded:game.testHash()});
  };
  const hs=hostGame.CK_MATCH_STARTUP.create({transport:host,validateConfig:hostGame.CK_AUTH_LOBBY.validConfig,prepare:prepare(hostGame,hp)});
  const gs=guestGame.CK_MATCH_STARTUP.create({transport:guest,validateConfig:guestGame.CK_AUTH_LOBBY.validConfig,prepare:prepare(guestGame,gp)});
  await hs.begin(hostGame.CK_AUTH_LOBBY.settings(123456));
  await gs.pump();await hs.pump();await gs.pump();await hs.pump();
  hostGame.performance.now=guestGame.performance.now=()=>clock;
  let lastFrame;
  const hostTransport={...host,send:async(kind,payload)=>{
    if(kind==='frame')lastFrame=JSON.parse(JSON.stringify(payload));
    return host.send(kind,payload);
  }};
  const hostLive=hp.live(hostTransport,hs.snapshot()),guestLive=gp.live(guest,gs.snapshot());
  t.after(()=>{hostLive.close();guestLive.close();hp.restore();gp.restore();});
  async function cycle() {
    clock+=40;
    await hostLive.pump();await guestLive.pump();
    assert.equal(hostLive.snapshot().frame,guestLive.snapshot().frame);
    assert.equal(hostGame.testHash(),guestGame.testHash());
  }
  return {...fixture,hostLive,guestLive,cycle,openingHash:hs.snapshot().hash,lastFrame:()=>lastFrame,elapse:ms=>{clock+=ms;}};
}

test('verified startup hands off to live HTTP clocks with both teams paid orders and no human-team AI', async t=>{
  const p=await livePair(t);
  const hostAi=p.hostGame.testAi(),guestAi=p.guestGame.testAi();
  assert.equal(p.hostLive.snapshot().frame,0);
  await assert.rejects(p.guestLive.begin(),/host/);
  await p.hostLive.begin();
  await p.cycle(); // Guest accepts run, host still waits for run-ready.
  assert.equal(p.hostLive.snapshot().frame,0);
  await p.cycle();
  assert.equal(p.hostLive.snapshot().frame,1);
  const before=[p.hostGame.testTeam(0),p.hostGame.testTeam(1)];
  assert.equal(p.hostLive.submit({type:'train',entities:[before[0].tc],value:'vil'}).ok,true);
  assert.equal(p.guestLive.submit({type:'train',entities:[before[1].tc],value:'vil'}).ok,true);
  assert.equal(p.guestLive.submit({type:'train',entities:[before[1].tc],value:'vil'}).reason,'pending-command');
  for(let i=0;i<20;i++)await p.cycle();
  for(const team of [0,1]){
    assert.equal(p.hostGame.testTeam(team).queue,1);
    assert.ok(p.hostGame.testTeam(team).food<before[team].food,'training paid for by team '+team);
  }
  assert.equal(p.hostLive.snapshot().lastResult.ok,true);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  assert.equal(p.hostGame.testAi(),hostAi);assert.equal(p.guestGame.testAi(),guestAi);
  assert.equal(p.hostGame.testWorld().mode,'multiplayer');
  assert.equal(p.guestGame.testWorld().mode,'multiplayer');
  assert.equal(p.guestLive.submit({type:'cancel',entities:[before[1].tc]}).ok,true);
  for(let i=0;i<8;i++)await p.cycle();
  assert.equal(p.hostGame.testTeam(1).queue,0);
  assert.equal(p.hostGame.testTeam(0).queue,1);
  assert.equal(p.hostGame.testTeam(1).food,before[1].food);
});

test('population-blocked training reports rejection to the guest without charging or desynchronizing', async t=>{
  const p=await livePair(t,false);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const before=p.hostGame.testTeam(1);
  assert.equal(p.guestLive.submit({type:'train',entities:[before.tc],value:'vil'}).ok,true);
  for(let i=0;i<8;i++)await p.cycle();
  assert.equal(p.guestLive.snapshot().lastResult.ok,false);
  assert.equal(p.guestLive.snapshot().lastResult.reason,'rejected-by-simulation');
  assert.equal(p.hostGame.testTeam(1).queue,0);
  assert.equal(p.hostGame.testTeam(1).food,before.food);
});

for(const version of ['ck-live-preview-4','ck-live-preview-5','ck-live-preview-6','ck-live-preview-7','ck-live-preview-8','ck-live-preview-9','ck-live-preview-10','ck-live-preview-11','ck-live-preview-12','ck-live-preview-13','ck-live-preview-14','ck-live-preview-15','ck-live-preview-16','ck-live-preview-17','ck-live-preview-18','ck-live-preview-19','ck-live-preview-20','ck-live-preview-21','ck-live-preview-22','ck-live-preview-78','ck-live-preview-79','ck-live-preview-80','ck-live-preview-81','ck-live-preview-82','ck-live-preview-83','ck-live-preview-84','ck-live-preview-85','ck-live-preview-86','ck-live-preview-87','ck-live-preview-88','ck-live-preview-89','ck-live-preview-90'])test(version+' run is rejected even with the correct verified opening hash',async t=>{
  const p=await livePair(t);
  await p.host.send('run',{v:version,hash:p.openingHash});
  await assert.rejects(p.guestLive.pump(),/Wrong preview start/);
  assert.equal(p.guestLive.snapshot().phase,'failed');
  assert.equal(p.guestGame.testTeam(1).queue,0);
});

test('guest LT+A training batch uses one HTTP request, replays its count and charges only affordable units once',async t=>{
  const p=await livePair(t);await p.hostLive.begin();await p.cycle();await p.cycle();
  const before=p.guestGame.testTeam(1),hostBefore=p.hostGame.testTeam(0);
  const canvas={style:{},getContext:()=>new Proxy({},{get:()=>()=>{}}),setAttribute(){},addEventListener(){},focus(){}};
  const map=p.guestGame.CK_UNIT_MAP.create({canvas,description:{textContent:''},leave(){},submit:order=>p.guestLive.submit(order)});
  p.guestGame.testRefreshMap(map,1);map.control({13:true});
  const initialHash=p.guestGame.testHash();map.control({7:true},{7:true,6:true});
  assert.equal(p.guestLive.snapshot().commandPending,false);
  map.control({0:true},{0:true,6:true,7:true});
  assert.equal(p.guestLive.snapshot().commandPending,true);
  assert.equal(p.guestGame.testHash(),initialHash,'no optimistic queue or charge');
  let batchFrame;
  for(let i=0;i<8;i++){
    await p.cycle();
    if(p.lastFrame().message.journal.commands.length)batchFrame=p.lastFrame();
  }
  assert.equal(batchFrame.message.journal.commands.length,1);
  assert.equal(batchFrame.message.journal.commands[0].order.count,5);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  const queued=Math.min(5,Math.floor(before.food/50)),food=before.food-queued*50;
  for(const game of [p.hostGame,p.guestGame]){
    assert.equal(game.testTeam(1).queue,queued,'batch respects the opening budget including civilization bonuses');
    assert.equal(game.testTeam(1).food,food);
    assert.equal(game.testTeam(0).food,hostBefore.food);
  }
  const appliedHash=p.guestGame.testHash();
  await p.host.send('frame',batchFrame);await p.guestLive.pump();await p.hostLive.pump();
  assert.equal(p.guestGame.testHash(),appliedHash,'duplicate batch frame does not charge or enqueue again');
  assert.equal(p.hostGame.testHash(),p.guestGame.testHash());
  p.guestGame.testRefreshMap(map,1);map.control({0:true},{0:true,6:true,7:true});
  for(let i=0;i<8;i++)await p.cycle();
  assert.equal(p.guestLive.snapshot().lastResult.ok,false);
  assert.equal(p.guestLive.snapshot().lastResult.reason,'rejected-by-simulation');
  assert.equal(p.guestGame.testTeam(1).queue,queued);assert.equal(p.guestGame.testTeam(1).food,food);
});

test('guest double-A town selection balances a five-unit batch across two towns over HTTP',async t=>{
  const p=await livePair(t,true,true);await p.hostLive.begin();await p.cycle();await p.cycle();
  const towns=Array.from(p.guestGame.testTowns(1)),before=p.guestGame.testTeam(1);
  assert.equal(towns.length,2);
  let time=1000;
  const canvas={style:{},getContext:()=>new Proxy({},{get:()=>()=>{}}),setAttribute(){},addEventListener(){},focus(){}};
  const map=p.guestGame.CK_UNIT_MAP.create({canvas,description:{textContent:''},now:()=>time,leave(){},submit:order=>p.guestLive.submit(order)});
  p.guestGame.testRefreshMap(map,1);map.control({13:true});
  const hash=p.guestGame.testHash();
  map.control({0:true},{0:true});map.control({},{});time+=100;
  map.control({0:true},{0:true});map.control({},{});
  assert.deepEqual(Array.from(map.selection()),towns.map(b=>b.id));
  map.control({7:true});map.control({0:true},{6:true,7:true});
  assert.equal(p.guestLive.snapshot().commandPending,true);
  assert.equal(p.guestGame.testHash(),hash,'selection and request never change the simulation optimistically');
  for(let i=0;i<8;i++)await p.cycle();
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  const queued=Math.min(5,Math.floor(before.food/50));
  for(const game of [p.hostGame,p.guestGame]){
    assert.deepEqual(Array.from(game.testTowns(1),b=>b.queue),[Math.ceil(queued/2),Math.floor(queued/2)]);
    assert.equal(game.testTeam(1).food,before.food-queued*50);
    assert.equal(game.testTeam(0).queue,0);
  }
});

test('retransmitted frame and duplicate acknowledgments never step either world twice', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const frame=p.lastFrame(),hash=p.hostGame.testHash();
  await p.host.send('frame',frame);
  await p.guestLive.pump();
  assert.equal(p.guestLive.snapshot().frame,1);
  await p.hostLive.pump(); // Original ACK plus duplicate ACK, with no elapsed frame interval.
  assert.equal(p.hostLive.snapshot().phase,'running');
  assert.equal(p.hostLive.snapshot().frame,1);
  assert.equal(p.hostGame.testHash(),hash);assert.equal(p.guestGame.testHash(),hash);
});

test('host and guest move their own villagers over HTTP with identical positions and hashes', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const before=[p.hostGame.testUnit(0),p.guestGame.testUnit(1)];
  for(const [team,session] of [[0,p.hostLive],[1,p.guestLive]]){
    const unit=before[team];
    assert.equal(session.submit({type:'move',entities:[unit.id],point:{x:unit.x+3,y:unit.y+3}}).ok,true);
  }
  for(let i=0;i<20;i++)await p.cycle();
  assert.equal(p.hostLive.snapshot().lastResult.ok,true);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  for(const team of [0,1]){
    const after=p.hostGame.testUnit(team),replica=p.guestGame.testUnit(team);
    assert.ok(Math.hypot(after.x-before[team].x,after.y-before[team].y)>0.1);
    assert.equal(JSON.stringify(after),JSON.stringify(replica));
  }
});

for(const gesture of ['double-A','hold-A box'])test('guest '+gesture+' map selection moves and stops its group over HTTP with matching world hashes',async t=>{
  const p=await livePair(t);await p.hostLive.begin();await p.cycle();await p.cycle();
  const units=Array.from(p.guestGame.testUnits(1));assert.ok(units.length>=2);
  const canvas={style:{},getContext:()=>new Proxy({},{get:()=>()=>{}}),setAttribute(){},addEventListener(){},focus(){}};
  let time=1000;
  const map=p.guestGame.CK_UNIT_MAP.create({canvas,description:{textContent:''},leave(){},now:()=>time,submit:order=>p.guestLive.submit(order)});
  p.guestGame.testRefreshMap(map,1);
  const before=p.guestGame.testHash();
  if(gesture==='double-A'){
    map.choose({x:units[0].x,y:units[0].y});
    map.control({0:true},{0:true});map.control({},{});time+=200;map.control({0:true},{0:true});map.control({},{});
  }else{
    const start={x:Math.min(...units.map(u=>u.x))-1,y:Math.min(...units.map(u=>u.y))-1};
    const end={x:Math.max(...units.map(u=>u.x))+1,y:Math.max(...units.map(u=>u.y))+1};
    const scale=p.guestGame.testWorld().width*.6*.1*10;
    const axes=[(end.x-start.x)/scale,(end.y-start.y)/scale];
    assert.ok(axes.every(axis=>axis>0&&axis<=1));
    map.choose(start);map.control({0:true},{0:true});
    for(let i=0;i<10;i++)map.control({},{0:true},axes,.1);
    assert.equal(p.guestLive.snapshot().commandPending,false,'starting a box sends no order');
    map.control({},{});
  }
  assert.deepEqual(Array.from(map.selection()),units.map(u=>u.id));
  assert.equal(p.guestGame.testHash(),before,'selection is local display state');
  map.choose(p.guestGame.testRallyPoint(1));
  assert.equal(p.guestLive.snapshot().commandPending,true);
  assert.equal(p.guestGame.testHash(),before,'movement waits for host execution');
  for(let i=0;i<20;i++)await p.cycle();
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  for(const unit of units){
    const moved=p.guestGame.testUnits(1).find(u=>u.id===unit.id);
    assert.ok(Math.hypot(moved.x-unit.x,moved.y-unit.y)>.1);
  }
  p.guestGame.testRefreshMap(map,1);
  map.control({7:true});
  const stopAngle=11*Math.PI*2/14;map.control({}, {7:true}, [Math.sin(stopAngle),-Math.cos(stopAngle)]);
  map.control({0:true},{7:true});
  for(let i=0;i<8;i++)await p.cycle();
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  for(const game of [p.hostGame,p.guestGame]){
    for(const unit of units)assert.equal(game.testUnits(1).find(u=>u.id===unit.id).order,'i');
  }
});

test('guest cannot move an opposing unit and malformed destinations never enter the uplink', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const own=p.guestGame.testUnit(1),enemy=p.hostGame.testUnit(0);
  for(const point of [{x:-1,y:1},{x:NaN,y:1},{x:10000,y:1}]){
    assert.equal(p.guestLive.submit({type:'move',entities:[own.id],point}).ok,false);
  }
  assert.equal(p.guestLive.submit({type:'move',entities:[enemy.id],point:{x:enemy.x+3,y:enemy.y+3}}).ok,true);
  await p.guestLive.pump();
  await assert.rejects(p.hostLive.pump(),/Command rejected/);
  assert.equal(JSON.stringify(p.hostGame.testUnit(0)),JSON.stringify(enemy));
});

test('both players can stop moving villagers over HTTP and remain synchronized',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  for(const [team,session] of [[0,p.hostLive],[1,p.guestLive]]){
    const u=p.hostGame.testUnit(team);
    assert.equal(session.submit({type:'move',entities:[u.id],point:{x:u.x+3,y:u.y+3}}).ok,true);
  }
  for(let i=0;i<20;i++)await p.cycle();
  for(const [team,session] of [[0,p.hostLive],[1,p.guestLive]]){
    const u=p.hostGame.testUnit(team);assert.equal(u.order,'m');
    assert.equal(session.submit({type:'stop',entities:[u.id]}).ok,true);
    assert.equal(p.hostGame.testUnit(team).order,'m','no optimistic stop');
  }
  for(let i=0;i<10;i++)await p.cycle();
  const stopped=[p.hostGame.testUnit(0),p.hostGame.testUnit(1)];
  assert.equal(p.hostLive.snapshot().lastResult.ok,true);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  for(let i=0;i<10;i++)await p.cycle();
  for(const team of [0,1]){
    assert.equal(stopped[team].order,'i');
    assert.equal(JSON.stringify(p.hostGame.testUnit(team)),JSON.stringify(stopped[team]));
    assert.equal(JSON.stringify(p.guestGame.testUnit(team)),JSON.stringify(stopped[team]));
  }
});

test('guest cannot stop an opposing unit',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const enemy=p.hostGame.testUnit(0);
  assert.equal(p.guestLive.submit({type:'stop',entities:[enemy.id]}).ok,true);
  await p.guestLive.pump();await assert.rejects(p.hostLive.pump(),/Command rejected/);
  assert.equal(JSON.stringify(p.hostGame.testUnit(0)),JSON.stringify(enemy));
});

test('both town centres accept synchronized rally orders without changing existing unit orders',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const units=[p.hostGame.testUnit(0),p.hostGame.testUnit(1)];
  const points=[p.hostGame.testRallyPoint(0),p.hostGame.testRallyPoint(1)];
  for(const [team,session] of [[0,p.hostLive],[1,p.guestLive]]){
    assert.equal(session.submit({type:'rally',entities:[p.hostGame.testTeam(team).tc],point:points[team]}).ok,true);
  }
  for(let i=0;i<10;i++)await p.cycle();
  for(const team of [0,1]){
    assert.equal(JSON.stringify(p.hostGame.testRally(team)),JSON.stringify({...points[team],t:null}));
    assert.equal(JSON.stringify(p.hostGame.testRally(team)),JSON.stringify(p.guestGame.testRally(team)));
    assert.equal(p.hostGame.testUnit(team).order,units[team].order);
  }
  assert.equal(p.hostLive.snapshot().lastResult.ok,true);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  // Shorten only the fixture's training duration; production payment, spawning,
  // rally pathfinding and frame execution still use the real game code.
  const population=[p.hostGame.testTeam(0).units,p.hostGame.testTeam(1).units];
  p.hostGame.testFastTraining();p.guestGame.testFastTraining();
  for(const [team,session] of [[0,p.hostLive],[1,p.guestLive]]){
    assert.equal(session.submit({type:'train',entities:[p.hostGame.testTeam(team).tc],value:'vil'}).ok,true);
  }
  for(let i=0;i<14;i++)await p.cycle();
  for(const team of [0,1]){
    assert.equal(p.hostGame.testTeam(team).units,population[team]+1);
    const unit=p.hostGame.testNewestUnit(team);
    assert.equal(unit.order,'m');assert.ok(unit.path.length>0);
    assert.equal(unit.autoWorker,0);
    assert.equal(JSON.stringify(unit),JSON.stringify(p.guestGame.testNewestUnit(team)));
  }
});

test('guest rally cannot modify the opposing town centre',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const before=JSON.stringify(p.hostGame.testRally(0));
  assert.equal(p.guestLive.submit({type:'rally',entities:[p.hostGame.testTeam(0).tc],point:{x:20,y:22}}).ok,true);
  await p.guestLive.pump();await assert.rejects(p.hostLive.pump(),/Command rejected/);
  assert.equal(JSON.stringify(p.hostGame.testRally(0)),before);
});

test('unreachable rally leaves a newly trained host villager idle instead of retaining automatic gathering',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const unit=p.hostGame.testUnit(0),tc=p.hostGame.testTeam(0).tc;
  // This seeded world's offset is unreachable from the town-centre spawn.
  assert.equal(p.hostLive.submit({type:'rally',entities:[tc],point:{x:unit.x+5,y:unit.y+5}}).ok,true);
  for(let i=0;i<10;i++)await p.cycle();
  p.hostGame.testFastTraining();p.guestGame.testFastTraining();
  assert.equal(p.hostLive.submit({type:'train',entities:[tc],value:'vil'}).ok,true);
  for(let i=0;i<14;i++)await p.cycle();
  const spawned=p.hostGame.testNewestUnit(0);
  assert.notEqual(spawned.id,unit.id);assert.equal(spawned.order,'i');
  assert.equal(spawned.path.length,0);assert.equal(spawned.autoWorker,0);
  assert.equal(JSON.stringify(spawned),JSON.stringify(p.guestGame.testNewestUnit(0)));
});

test('host cannot step past an unacknowledged frame and timeout terminates the room', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();
  p.elapse(40);await p.hostLive.pump();
  assert.equal(p.hostLive.snapshot().frame,1);assert.equal(p.guestLive.snapshot().frame,0);
  const hash=p.hostGame.testHash();
  for(let i=0;i<4;i++){p.elapse(40);await p.hostLive.pump();}
  assert.equal(p.hostLive.snapshot().frame,1);assert.equal(p.hostGame.testHash(),hash);
  p.elapse(8000);
  await assert.rejects(p.hostLive.pump(),/timed out/);
  assert.equal(p.hostLive.snapshot().phase,'failed');
  assert.equal(p.hostGame.testHash(),hash);
});

test('divergent guest state stops before acknowledging and no more host frames advance', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  p.guestGame.testChangeFood();
  p.elapse(40);await p.hostLive.pump();
  await assert.rejects(p.guestLive.pump(),/hash mismatch/);
  assert.equal(p.guestLive.snapshot().phase,'failed');
  const frame=p.hostLive.snapshot().frame;
  // Revocation is asynchronous; the in-flight frame still blocks host stepping.
  await new Promise(resolve=>setTimeout(resolve,10));
  await assert.rejects(p.hostLive.pump());
  assert.equal(p.hostLive.snapshot().frame,frame);
});

test('unknown commands stay unavailable and a guest cannot train in the host kingdom', async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  assert.equal(p.guestLive.submit({type:'teleport',entities:['u1'],target:'b1'}).reason,'unsupported-preview-command');
  const before=p.hostGame.testTeam(0);
  assert.equal(p.guestLive.submit({type:'train',entities:[before.tc],value:'vil'}).ok,true);
  await p.guestLive.pump();
  await assert.rejects(p.hostLive.pump(),/Command rejected/);
  assert.equal(p.hostGame.testTeam(0).queue,0);
  assert.equal(p.hostGame.testTeam(0).food,before.food);
});

test('live driver shares concurrent polls and closing prevents further simulation', async t=>{
  const p=await livePair(t);
  const first=p.hostLive.pump();assert.equal(p.hostLive.pump(),first);await first;
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const frame=p.hostLive.snapshot().frame;
  p.hostLive.close();
  await assert.rejects(p.hostLive.pump(),/ended/);
  assert.equal(p.hostLive.snapshot().frame,frame);
  assert.equal(p.hostLive.snapshot().phase,'closed');
});

async function paidRoom(t,options){
  const {host,guest,hostGame,guestGame}=await pair(t,options);host.close();guest.close();
  hostGame.testPreviewDefaults();
  vm.runInContext('aiCiv=35',hostGame);
  const hd=attachDOM(hostGame),gd=attachDOM(guestGame);
  hostGame.CK_AUTH_LOBBY.open(()=>{});guestGame.CK_AUTH_LOBBY.open(()=>{});
  assert.equal(gd.button('Stop selected unit').style.display,'none');
  t.after(()=>{hostGame.CK_AUTH_LOBBY.close();guestGame.CK_AUTH_LOBBY.close();});
  hd.button('Create private room').click();await eventually(()=>hd.input().value.length===43);
  gd.input().value=hd.input().value;gd.button('Join room').click();
  await eventually(()=>!hd.button('Verify shared map').disabled);
  for(let i=0;i<20&&hd.button('Run live preview').disabled;i++){
    await hd.button('Verify shared map').click();await new Promise(resolve=>setTimeout(resolve,15));
  }
  await eventually(()=>!hd.button('Run live preview').disabled);
  assert.equal(gd.button('Run live preview').disabled,true);
  for(let i=0;i<20&&gd.button('Train villager').disabled;i++){
    await hd.button('Run live preview').click();await new Promise(resolve=>setTimeout(resolve,15));
  }
  await eventually(()=>!gd.button('Train villager').disabled);
  gd.button('Train villager').click();
  await eventually(()=>hostGame.testTeam(1).queue===1&&guestGame.testTeam(1).queue===1);
  return {hd,gd,hostGame,guestGame};
}

for(const fault of ['expiry','mismatch'])test('both seats visibly stop after '+fault,async t=>{
  let now=Date.now();
  const {hd,gd,hostGame,guestGame}=await paidRoom(t,{now:()=>now});
  if(fault==='expiry')now+=3600000;
  else guestGame.testChangeFood();
  await eventually(()=>[hd,gd].every(d=>/Match ended/.test(d.status().textContent)));
  if(fault==='mismatch')assert.match(gd.status().textContent,/worlds did not match/);
  for(const [d,game] of [[hd,hostGame],[gd,guestGame]]){
    assert.match(d.status().textContent,/cannot resume.*fresh invitation/);
    assert.equal(d.input().value,'');
    assert.equal(d.active(),d.button('Leave setup'));
    assert.equal(d.button('Train villager').disabled,true);
    const hash=game.testHash();
    d.button('Train villager').click();
    await new Promise(resolve=>setTimeout(resolve,75));
    assert.equal(game.testHash(),hash);
    assert.equal(game.testTeam(1).queue,1);
  }
});

test('DOM preview runs after verification and routes the guest training button to team one', async t=>{
  const {hd,gd,hostGame,guestGame}=await paidRoom(t);
  assert.equal(hostGame.testTeam(0).queue,0);assert.equal(guestGame.testTeam(0).queue,0);
  assert.ok(hostGame.testWorld().time>0);
  assert.equal(hostGame.testWorld().mode,'multiplayer');
  await eventually(()=>!gd.button('Train villager').disabled);
  assert.equal(gd.button('Next unit').style.display,'block');
  gd.button('Select town centre').click();
  assert.equal(gd.button('Stop selected unit').disabled,true);
  guestGame.testControl(7); // Hold RT to open the selected town's command menu.
  assert.equal(guestGame.testTeam(1).queue,1,'opening RT must not train');
  guestGame.testControl(0,[false,false,false,false,false,false,false,true]); // A confirms while RT is held.
  await eventually(()=>hostGame.testTeam(1).queue===2&&guestGame.testTeam(1).queue===2);
  assert.equal(hostGame.testTeam(0).queue,0);assert.equal(guestGame.testTeam(0).queue,0);
  await eventually(()=>!gd.button('Train villager').disabled);
  const mapFocus=gd.active(),beforeMenu=guestGame.testWorld().time;
  guestGame.testControl(9);
  assert.equal(gd.menu().hidden,false);assert.equal(gd.dialog().inert,true);
  assert.equal(gd.active(),gd.button('Resume match'));
  assert.equal(guestGame.CK_AUTH_LOBBY.active(),true,'Menu must not leave the room');
  hostGame.testControl(9);assert.equal(hd.menu().hidden,false);
  guestGame.testControl(13);guestGame.testControl(0); // Objectives through the existing menu controls.
  assert.equal(gd.objectives().hidden,false);
  assert.match(gd.objectiveText().textContent,/opposing Town Centre/);
  assert.equal(gd.active(),gd.button('Back to multiplayer menu'));
  const objectivesClock=gd.objectiveClock().textContent;
  assert.match(objectivesClock,/Game time:/);
  gd.button('Train villager').click(); // A background event cannot issue an order.
  await eventually(()=>guestGame.testWorld().time>beforeMenu&&hostGame.testWorld().time>beforeMenu);
  await eventually(()=>hostGame.testHash()===guestGame.testHash());
  assert.equal(guestGame.testTeam(1).queue,2,'menu must not issue a training command');
  const objectivesTime=guestGame.testWorld().time;
  await eventually(()=>guestGame.testWorld().time>objectivesTime+1.1);
  assert.notEqual(gd.objectiveClock().textContent,objectivesClock,'objective clock keeps advancing');
  guestGame.testControl(1); // B returns to the parent menu before resuming.
  assert.equal(gd.objectives().hidden,true);assert.equal(gd.menu().hidden,false);
  assert.equal(gd.active(),gd.button('Objectives'));
  gd.button('Objectives').click();
  let objectiveTab=false;
  gd.menu().dispatch('keydown',{key:'Tab',shiftKey:false,preventDefault(){objectiveTab=true;}});
  assert.equal(objectiveTab,true);assert.equal(gd.active(),gd.button('Back to multiplayer menu'));
  gd.menu().dispatch('keydown',{key:'Escape',preventDefault(){}});
  assert.equal(gd.objectives().hidden,true);assert.equal(gd.menu().hidden,false);
  assert.equal(gd.active(),gd.button('Objectives'));
  guestGame.testControl(13);guestGame.testControl(0);
  assert.equal(gd.tree().hidden,false);assert.equal(gd.active(),gd.button('Next building'));
  const treeText=()=>gd.tree().children.filter(e=>e.tag!=='button').map(e=>e.textContent).join('\n');
  assert.match(treeText(),/Poles/);assert.match(treeText(),/Town Centre/);assert.match(treeText(),/Villager[^\n]* · \d+s/);
  hostGame.testControl(13);hostGame.testControl(13);hostGame.testControl(0);
  assert.equal(hd.tree().hidden,false);
  assert.doesNotMatch(hd.tree().children[0].textContent,/Poles/);
  const treeBefore=guestGame.testWorld().time;
  guestGame.testControl(0);
  assert.doesNotMatch(treeText(),/Town Centre \(1 of/);
  await eventually(()=>guestGame.testWorld().time>treeBefore&&hostGame.testWorld().time>treeBefore);
  await eventually(()=>hostGame.testHash()===guestGame.testHash());
  assert.equal(guestGame.testTeam(1).queue,2);
  guestGame.testControl(1);
  assert.equal(gd.tree().hidden,true);assert.equal(gd.active(),gd.button('Technology Tree'));
  hd.menu().dispatch('keydown',{key:'Escape',preventDefault(){}});
  hd.menu().dispatch('keydown',{key:'Escape',preventDefault(){}});
  assert.equal(hd.menu().hidden,true);assert.equal(hd.dialog().inert,false);
  guestGame.testControl(1); // B resumes and restores map focus/selection.
  assert.equal(gd.menu().hidden,true);assert.equal(gd.dialog().inert,false);
  assert.equal(gd.active(),mapFocus);
  guestGame.testControl(0,[false,false,false,false,false,false,false,true]);
  assert.equal(guestGame.testTeam(1).queue,2,'resuming must not restore the old RT command wheel');
  guestGame.testControl(9);guestGame.testControl(9); // Menu also resumes.
  assert.equal(gd.menu().hidden,true);assert.equal(gd.active(),mapFocus);
  guestGame.testControl(9);
  let prevented=false;
  gd.button('Leave match').focus();
  gd.menu().dispatch('keydown',{key:'Tab',shiftKey:false,preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(gd.active(),gd.button('Resume match'));
  gd.menu().dispatch('keydown',{key:'Tab',shiftKey:true,preventDefault(){}});
  assert.equal(gd.active(),gd.button('Leave match'));
  gd.button('Resume match').focus();
  guestGame.testControl(0); // A resumes; it must not fall through into a map command.
  assert.equal(gd.active(),mapFocus);assert.equal(gd.menu().hidden,true);
  gd.button('Next unit').click();
  assert.equal(gd.button('Stop selected unit').disabled,false);
  gd.button('Stop selected unit').click();
  assert.equal(gd.button('Stop selected unit').disabled,true);
  await eventually(()=>guestGame.testUnit(1).order==='i'&&hostGame.testUnit(1).order==='i');
  hostGame.testControl(9);
  guestGame.testControl(9);guestGame.testControl(13);guestGame.testControl(13);guestGame.testControl(13);guestGame.testControl(0); // Explicit Leave match.
  assert.equal(gd.menu().removed,true);assert.equal(gd.dialog().removed,true);
  await eventually(()=>/Room setup stopped/.test(hd.status().textContent));
  assert.equal(hd.menu().hidden,true,'disconnect dismisses a stale menu');
  assert.equal(hd.active(),hd.button('Leave setup'));assert.equal(hd.dialog().inert,false);
  const frozen=hostGame.testWorld().time;
  await new Promise(resolve=>setTimeout(resolve,60));
  assert.equal(hostGame.testWorld().time,frozen);
});

test('both humans rally and train from complete town-centre groups over HTTP with matching worlds',async t=>{
 const p=await livePair(t,true,'both');await p.hostLive.begin();await p.cycle();await p.cycle();
 const towns=[0,1].map(team=>Array.from(p.hostGame.testTowns(team),b=>b.id));
 const points=[p.hostGame.testRallyPoint(0),p.hostGame.testRallyPoint(1)],oldUnits=[p.hostGame.testUnit(0),p.hostGame.testUnit(1)],before=p.hostGame.testHash();
 const initialIds=[0,1].map(team=>Array.from(p.hostGame.testUnits(team),u=>u.id));
 for(const [team,game,session]of [[0,p.hostGame,p.hostLive],[1,p.guestGame,p.guestLive]]){
  let inputTime=1000;
  const canvas={style:{},getContext:()=>new Proxy({},{get:()=>()=>{}}),setAttribute(){},addEventListener(){},focus(){}};
  const map=game.CK_UNIT_MAP.create({canvas,description:{textContent:''},now:()=>inputTime,leave(){},submit:order=>session.submit(order)});
  game.testRefreshMap(map,team);map.control({13:true});
  const tap=()=>{map.control({0:true},{0:true});map.control({},{});inputTime+=100;};
  tap();tap();assert.deepEqual(Array.from(map.selection()),towns[team]);
  map.choose(points[team],true);
  map.control({2:true},{6:true,2:true});
  assert.deepEqual(Array.from(map.selection()),towns[team]);
  assert.equal(session.snapshot().commandPending,true);
 }
 assert.equal(p.hostGame.testHash(),before,'submitted group requests do not optimistically change the host world');
 const rallies=(game,team)=>vm.runInContext(`JSON.stringify(S.bs.filter(b=>b.t===${team}&&b.k==='tc').map(b=>b.rally))`,game);
 for(let i=0;i<10;i++)await p.cycle();
 for(const team of [0,1]){
  assert.deepEqual(JSON.parse(rallies(p.hostGame,team)),towns[team].map(()=>({...points[team],t:null})));
  assert.equal(rallies(p.hostGame,team),rallies(p.guestGame,team));assert.equal(p.hostGame.testUnit(team).order,oldUnits[team].order);
 }
 p.hostGame.testFastTraining();p.guestGame.testFastTraining();
 for(const [team,session]of [[0,p.hostLive],[1,p.guestLive]])assert.equal(session.submit({type:'train',entities:towns[team],value:'vil',count:5}).ok,true);
 for(let i=0;i<30;i++)await p.cycle();
 for(const team of [0,1]){
  const snapshot=game=>vm.runInContext(`JSON.stringify(S.us.filter(u=>u.t===${team}&&u.k==='vil'&&!${JSON.stringify(initialIds[team])}.includes(u.netId)).map(u=>({id:u.netId,x:u.x,y:u.y,o:u.o,p:u.p,auto:u.autoWorker})))`,game);
  const units=JSON.parse(snapshot(p.hostGame));assert.equal(units.length,5);assert.equal(snapshot(p.hostGame),snapshot(p.guestGame));
  for(const u of units){assert.equal(u.auto,0);assert.ok(u.o==='m'&&u.p.length>0||u.o==='i'&&Math.hypot(u.x-points[team].x,u.y-points[team].y)<2.2)}
 }
});


test('both HTTP humans train carts that finish ground rallies with matching worlds',async t=>{
 const p=await livePair(t,true,'merchant-rally');await p.hostLive.begin();await p.cycle();await p.cycle();
 for(const [team,session]of [[0,p.hostLive],[1,p.guestLive]]){const request=session.submit({type:'rally',entities:[p.hostGame.merchantMarket(team)],point:p.hostGame.merchantPoint(team)});assert.equal(request.ok,true,JSON.stringify({team,reason:request.reason,phase:session.snapshot().phase}));}
 for(let i=0;i<10;i++)await p.cycle();
 for(const [team,session]of [[0,p.hostLive],[1,p.guestLive]])assert.equal(session.submit({type:'train',entities:[p.hostGame.merchantMarket(team)],value:'cart'}).ok,true);
 for(let i=0;i<900;i++)await p.cycle();
 for(const team of [0,1]){
  const units=JSON.parse(p.hostGame.merchantState(team)),point=p.hostGame.merchantPoint(team);assert.equal(units.length,1);
  assert.equal(p.hostGame.merchantState(team),p.guestGame.merchantState(team));assert.equal(units[0].order,'i');assert.equal(units[0].paused,true);assert.equal(units[0].destination,null);
  assert.ok(Math.hypot(units[0].x-point.x,units[0].y-point.y)<2.2);assert.equal(vm.runInContext('S.res['+team+'].g',p.hostGame),1000);
 }
});

test('both peers apply a guest Market purchase over the authenticated live session',async t=>{
 const p=await livePair(t,true,'merchant-rally');
 await p.hostLive.begin();await p.cycle();await p.cycle();
 const id=vm.runInContext('merchantMarket(1)',p.guestGame);
 const before=p.guestGame.testHash();
 assert.equal(p.guestLive.submit({type:'market',entities:[id],value:'buy-w'}).ok,true);
 assert.equal(p.guestGame.testHash(),before);
 for(let i=0;i<12;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 for(const game of [p.hostGame,p.guestGame]){
  assert.equal(vm.runInContext('S.res[1].g',game),870);
  assert.equal(vm.runInContext('S.res[1].w',game),1100);
  assert.equal(vm.runInContext('S.px[1].w',game),103);
  assert.equal(vm.runInContext('S.res[0].g',game),1000);
 }
});

test('Byzantine guest trains one affordable Skirmisher in a batch and gets the exact cost back',async t=>{
 const p=await livePair(t,true,'byzantine-range');
 await p.hostLive.begin();await p.cycle();await p.cycle();
 const entities=[p.guestGame.range.netId];
 for(const [order,expected] of [[{type:'train',value:'skirm',count:5},[1,0,0]],[{type:'cancel'},[0,19,26]]]){
  assert.equal(p.guestLive.submit({...order,entities}).ok,true);
  for(let i=0;i<8;i++)await p.cycle();
  for(const game of [p.hostGame,p.guestGame])assert.deepEqual([...game.rangeState()],expected);
 }
});

test('a valid repeated frame gets an ACK but cannot extend a stalled guest session',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const first=p.lastFrame(),hash=p.guestGame.testHash();
  p.elapse(7999);
  await p.host.send('frame',first);
  await p.guestLive.pump();
  assert.equal(p.guestLive.snapshot().phase,'running');
  assert.equal(p.guestLive.snapshot().frame,1);
  assert.equal(p.guestGame.testHash(),hash);
  p.elapse(1);
  await assert.rejects(p.guestLive.pump(),/Peer response timed out/);
  assert.equal(p.guestLive.snapshot().phase,'failed');
  assert.equal(p.guestLive.snapshot().failure,'Peer response timed out');
  assert.equal(p.guestGame.testHash(),hash);
});

test('lost HTTP inbox response recovers a paid order once and stops on persistent loss',async t=>{
  const p=await livePair(t);
  await p.hostLive.begin();await p.cycle();await p.cycle();
  const game=p.guestGame,original=game.fetch,room=p.guest.snapshot();
  assert.equal(p.guestLive.submit({type:'train',entities:[game.testTeam(1).tc],value:'vil'}).ok,true);
  await p.cycle();
  let reads=0;
  game.fetch=async(url,init)=>{
    const response=await original(url,init);
    if(url.endsWith('/messages')&&init.method==='GET'&&++reads===1){
      await response.arrayBuffer(); // Server delivered the batch, client never saw it.
      return {ok:true,status:200,json:async()=>{throw new TypeError('body reset')}};
    }
    return response;
  };
  await p.cycle();
  assert.equal(reads,2);
  for(let i=0;i<6;i++)await p.cycle();
  assert.deepEqual(p.guest.snapshot(),room);
  assert.equal(game.testTeam(1).queue,1);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  const hash=game.testHash();
  reads=0;
  game.fetch=async(url,init)=>{
    if(url.endsWith('/messages')&&init.method==='GET'){reads++;throw new TypeError('offline')}
    return original(url,init);
  };
  await assert.rejects(p.guestLive.pump(),/offline/);
  assert.equal(reads,3);
  assert.equal(p.guestLive.snapshot().phase,'failed');
  assert.equal(game.testHash(),hash);
});
