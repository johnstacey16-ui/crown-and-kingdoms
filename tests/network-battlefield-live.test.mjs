import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {pair} from './helpers/authenticated-game.mjs';

async function battlefieldPair(t,terminal=false,shelter=false,formation=false,ballistics=false,conversion=false,siege=false,regional=false,mule=false){
 const p=await pair(t);p.hostGame.testPreviewDefaults();
 const hp=p.hostGame.CK_AUTH_LOBBY.preparation(),gp=p.guestGame.CK_AUTH_LOBBY.preparation();
 const stage=`
  snd=0;S.nodes=S.nodes.filter(n=>!(n.x>=18&&n.x<42&&n.y>=18&&n.y<42));
  for(let y=18;y<42;y++)for(let x=18;x<42;x++){const i=y*W+x;S.g[i]=S.gt[i]=S.wt[i]=0;S.nd[i]=null;S.ex[i]=1;}
  S.us=[];S.age=[1,1];
  // Pin the ordinary training/build order fixture so roster growth cannot select a discounted faction.
  if(!${terminal}&&!${shelter}&&!${formation}&&!${ballistics}&&!${conversion}&&!${siege}&&!${regional}&&!${mule})S.civ=[0,0];
  S.res[0]={f:2000,w:2000,g:2000,s:2000};S.res[1]={f:2000,w:2000,g:2000,s:2000};
  B.bar.bt=.1;U.vil.sp=30;U.mil.t=.1;TE.man.t=.1;
  const worker=addU(0,'vil',21.5,21.5),guestWorker=addU(1,'vil',30.5,21.5);
  globalThis.fixtureWorker=guestWorker.netId;
  if(${formation}){
   globalThis.fixtureRanks=[[addU(0,'mil',22.5,27.5),addU(0,'mil',24.5,27.5)],
    [addU(1,'mil',32.5,27.5),addU(1,'mil',34.5,27.5)]];
   fixtureRanks.flat().forEach(u=>u.st=4);
  }
  if(${conversion}){
   // Saracens have Atonement (tech ID 319) in DE build 185872.
   // Set the reference-eligible civilization on both deterministic peers.
   S.civ[1]=8;
   globalThis.fixtureMonk=addU(1,'mon',27.5,24.5);fixtureMonk.st=2;
   globalThis.fixtureConvertTarget=addU(0,'mon',24.5,24.5);fixtureConvertTarget.st=4;
   globalThis.fixtureMonastery=addB(1,'monastery',33,25,true);TE.atonement.t=.1;S.age[1]=2;
   S.rel=[{rl:1,x:28.5,y:24.5,c:null,m:null}];
  }
  if(${regional}){
   S.civ=[38,39];S.age=[2,2];
   globalThis.fixtureRatha=addU(0,'ratha',23.5,29.5);fixtureRatha.st=4;fixtureRatha.hp-=7;
   globalThis.fixtureMill=addB(1,'mill',31,31,true);
   globalThis.fixtureSheep=addN('f',35,33,100,0);fixtureSheep.herdable=1;
  }
  if(${mule}){
   S.civ[1]=42;
   globalThis.fixtureMule=addB(1,'mule',31,29,true);fixtureMule.muleAuto=false;
   addN('w',38,29,100,0);
  }
  if(${siege}){
   S.civ[1]=11;S.age[1]=3;S.tech[1].ut11p=1;
   globalThis.fixtureTrebuchet=addU(1,'treb',29.5,29.5);fixtureTrebuchet.st=2;
   globalThis.fixtureWall=addB(0,'wall',36,29,true);
  }
  if(${ballistics}){
   // Thumb Ring removes random shot spread so this tests Ballistics leading a moving target.
   S.tech[1].thumb=1;
   globalThis.fixtureBow=addU(1,'arc',25.5,24.5);fixtureBow.st=2;
   globalThis.fixtureMovingTarget=addU(0,'scout',23.5,24.5);fixtureMovingTarget.st=4;fixtureMovingTarget.hp=200;
   globalThis.fixtureUniversity=addB(1,'univ',33,25,true);TE.ballistics.t=.1;S.age[1]=2;
  }
  if(!${terminal}){addB(1,'lumber',27,26,true);const resource=addN('w',32,22,100,0);globalThis.fixtureResource=resource.netId;guestWorker.car=9.99;guestWorker.ct='w';}
  if(${shelter}){
   for(let y=30;y<42;y++)for(let x=18;x<42;x++)S.wt[y*W+x]=1;
   const home=addB(1,'tc',30,25,true),house=addB(1,'house',35,22,true);
   house.hp=house.mh-1;
   const passenger=addU(1,'mil',29.5,24.5);passenger.st=4;U.mil.sp=30;
   const ship=addU(1,'trn',31.5,30.5);U.trn.sp=30;
   globalThis.fixturePassenger=passenger.netId;globalThis.fixtureShelter=home.netId;
   globalThis.fixtureHouse=house.netId;globalThis.fixtureShip=ship.netId;
  }
  if(${terminal}){
   const tc=S.bs.find(b=>b.t===1&&b.k==='tc');
   for(let y=tc.y;y<tc.y+tc.s;y++)for(let x=tc.x;x<tc.x+tc.s;x++)S.g[y*W+x]=0;
   tc.x=33;tc.y=33;tc.hp=5;for(let y=33;y<36;y++)for(let x=33;x<36;x++)S.g[y*W+x]=1;
   const ram=addU(0,'ram',31.5,34.5);U.ram.sp=3;
   globalThis.fixtureAttacker=ram.netId;globalThis.fixtureTarget=tc.netId;
  }
 `;
 const prep=(game,preparation)=>config=>{preparation.prepare(config);vm.runInContext(stage,game);return game.testHash()};
 const hs=p.hostGame.CK_MATCH_STARTUP.create({transport:p.host,validateConfig:p.hostGame.CK_AUTH_LOBBY.validConfig,prepare:prep(p.hostGame,hp)});
 const gs=p.guestGame.CK_MATCH_STARTUP.create({transport:p.guest,validateConfig:p.guestGame.CK_AUTH_LOBBY.validConfig,prepare:prep(p.guestGame,gp)});
 await hs.begin(p.hostGame.CK_AUTH_LOBBY.settings(123456));
 await gs.pump();await hs.pump();await gs.pump();await hs.pump();
 let time=0;p.hostGame.performance.now=p.guestGame.performance.now=()=>time;
 const hostLive=hp.live(p.host,hs.snapshot()),guestLive=gp.live(p.guest,gs.snapshot());
 t.after(()=>{hostLive.close();guestLive.close();hp.restore();gp.restore()});
 async function cycle(){
  // Stay within the real relay's per-session request budget.
  await new Promise(resolve=>setTimeout(resolve,40));time+=40;
  await hostLive.pump();await guestLive.pump();
  assert.equal(hostLive.snapshot().frame,guestLive.snapshot().frame);
  assert.equal(p.hostGame.testHash(),p.guestGame.testHash(),'production hashes agree on every frame');
 }
 await hostLive.begin();await cycle();await cycle();
 return{...p,hostLive,guestLive,cycle,eval:(game,code)=>vm.runInContext(code,game)};
}

test('both humans recall local LB groups and reform Line/Split through HTTP without optimistic movement or desync',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 const descriptions=[{textContent:''},{textContent:''}];
 const maps=[p.hostGame,p.guestGame].map((game,team)=>{
  const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
  const map=game.CK_UNIT_MAP.create({canvas,description:descriptions[team],submit:o=>(team?p.guestLive:p.hostLive).submit(o),leave(){}});
  game.testRefreshMap(map,team);
  const units=p.eval(game,'fixtureRanks['+team+'].map(u=>({x:u.x,y:u.y,id:u.netId}))');
  const beforeFind=game.testHash();
  map.control({}, {6:true});map.control({7:true},{6:true,7:true});
  map.control({0:true},{0:true,6:true,7:true},[-1,-1]);
  assert.deepEqual(Array.from(map.selection()),Array.from(units,u=>u.id),'Find selects that player’s military');
  map.control({},{});
  assert.equal(game.testHash(),beforeFind);
  assert.equal((team?p.guestLive:p.hostLive).snapshot().commandPending,false);
  map.choose(units[0]);map.choose(units[1],true);
  map.control({1:true},{1:true,6:true});
  assert.deepEqual(Array.from(map.selection()),[units[0].id],'LT+B removes only the aimed member');
  assert.equal((team?p.guestLive:p.hostLive).snapshot().commandPending,false);
  map.choose(units[1],true);
  const before=game.testHash();map.control({}, {}, [0,0,0,-1],.1);const cameraZoom=map.viewport().zoom;
  map.control({4:true},{4:true},[0,-1]);map.control({2:true},{4:true,2:true},[0,-1]);map.control({},{});
  map.control({1:true});assert.equal(map.selection().length,0);
  map.control({4:true},{4:true},[0,-1]);map.control({},{});
  assert.deepEqual(Array.from(map.selection()),Array.from(units,u=>u.id));
  assert.equal(game.testHash(),before,'assignment and recall never mutate the simulation');
  map.control({4:true},{4:true},[0,-1]);map.control({3:true},{4:true,3:true},[0,-1]);map.control({},{});
  assert.equal(map.viewport().zoom,cameraZoom);assert.equal(game.testHash(),before,'group camera focus preserves zoom and stays local');
  map.control({}, {},[1,1],.1);
  const displaced=map.viewport();
  map.control({10:true});map.control({},{});
  const centered=map.viewport();
  assert.notDeepEqual(centered,displaced,'L3 restores the selection camera for either seat');
  assert.equal(centered.zoom,cameraZoom);
  assert.deepEqual(Array.from(map.selection()),Array.from(units,u=>u.id));
  map.control({11:true},{6:true,11:true});
  map.control({}, {},[1,1],.1);
  assert.notDeepEqual(map.viewport(),centered);
  map.control({},{6:true});
  map.control({},{6:true},[0,0,1]);
  assert.deepEqual(map.viewport(),centered,'either seat can return to its local navigation marker');
  map.control({12:true},{6:true,12:true});
  assert.deepEqual(Array.from(map.selection()),Array.from(units,u=>u.id),'either seat can select its melee line');
  map.control({15:true},{6:true,15:true});
  assert.deepEqual(Array.from(map.selection()),Array.from(units,u=>u.id),'empty ranged category preserves the current group');
  assert.equal(game.testHash(),before,'camera and category shortcuts stay local');
  assert.equal((team?p.guestLive:p.hostLive).snapshot().commandPending,false);
  return map;
 });
 const beforeReset=p.hostGame.testHash(),[hostMap,guestMap]=maps;
 const hostCamera=hostMap.viewport(),guestCamera=guestMap.viewport();
 hostMap.control({5:true});
 for(let tick=0;tick<8;tick++)hostMap.control(tick===0?{13:true}:{},{13:true},[],.1);
 hostMap.control({5:true});
 for(const map of maps){
  map.control({}, {},[1,1],.1);
  map.control({},{6:true});map.control({},{6:true},[0,0,1]);
 }
 assert.notDeepEqual(hostMap.viewport(),hostCamera,'host cleared its navigation marker');
 assert.deepEqual(guestMap.viewport(),guestCamera,'guest retains its own marker');
 hostMap.control({5:true});guestMap.control({5:true});
 hostMap.control({15:true});hostMap.control({15:true});
 guestMap.control({14:true});
 assert.match(descriptions[0].textContent,/No Terrain detail, All display/);
 assert.match(descriptions[1].textContent,/Full detail, Economy display/);
 hostMap.control({5:true});guestMap.control({5:true});
 assert.equal(p.hostGame.testHash(),beforeReset);assert.equal(p.guestGame.testHash(),beforeReset);
 assert.equal(p.hostLive.snapshot().commandPending,false);assert.equal(p.guestLive.snapshot().commandPending,false);
 for(const value of ['split','line']){
  const before=p.hostGame.testHash();
  maps.forEach((map,team)=>{
   [p.hostGame,p.guestGame][team].testRefreshMap(map,team);
   map.control({3:true},{3:true});map.control({},{});
  });
  assert.equal(p.hostGame.testHash(),before);assert.equal(p.guestGame.testHash(),before);
  assert.equal(p.hostLive.snapshot().commandPending,true);assert.equal(p.guestLive.snapshot().commandPending,true);
  for(let i=0;i<12;i++)await p.cycle();
  assert.equal(p.hostLive.snapshot().lastResult.ok,true);assert.equal(p.guestLive.snapshot().lastResult.ok,true);
  for(const game of [p.hostGame,p.guestGame])assert.equal(p.eval(game,`fixtureRanks.flat().every(u=>u.netFormation==='${value}')`),true);
 }
});

test('real HTTP battlefield UI gathers resources, builds a barracks, trains military and researches through authenticated replay',async t=>{
 const p=await battlefieldPair(t),game=p.guestGame;
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const description={textContent:''};
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:o=>p.guestLive.submit(o),leave(){}});
 game.testRefreshMap(map,1);map.choose({x:30.5,y:21.5});
 const initial=game.testHash(),openingWood=p.eval(game,'S.res[1].w');map.choose({x:32.5,y:22.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);assert.equal(game.testHash(),initial);
 for(let i=0;i<18;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);assert.ok(p.eval(game,'S.res[1].w')>openingWood,'harvested cargo reaches the real depot');
 game.testRefreshMap(map,1);const worker=game.testUnit(1);map.choose({x:worker.x,y:worker.y});
 // Capture the actual construction debit, separately from resource deliveries
 // that may continue in live frames while the authenticated command propagates.
 p.eval(game,`globalThis.fixtureWoodDebits=[];{const stock=S.res[1];let value=stock.w;
  Object.defineProperty(stock,'w',{enumerable:true,configurable:true,get:()=>value,set:n=>{if(n<value)fixtureWoodDebits.push(value-n);value=n}})}`);
 const before=game.testHash(),wood=p.eval(game,'S.res[1].w');
 map.control({7:true},{7:true});map.control({3:true},{7:true,3:true});
 map.control({0:true},{7:true,0:true});map.control({},{});map.choose({x:31.5,y:26.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);assert.equal(game.testHash(),before,'blueprint and request do not mutate the world');
 for(let i=0;i<18;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 const building=p.eval(game,"S.bs.find(b=>b.t===1&&b.k==='bar')");
 assert.ok(building?.done);
 const debits=Array.from(p.eval(game,'fixtureWoodDebits'));assert.deepEqual(debits.map(n=>Math.round(n*1000)/1000),[150]);
 assert.ok(p.eval(game,'S.res[1].w')>=wood-150);
 const military=p.eval(game,"S.us.filter(u=>u.t===1&&u.k==='mil').length");
 game.testRefreshMap(map,1);map.choose({x:building.x+1.5,y:building.y+1.5});
 assert.equal(map.selected(),building.netId);map.control({7:true},{7:true});map.control({0:true},{7:true});
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 assert.equal(p.eval(game,"S.us.filter(u=>u.t===1&&u.k==='mil').length"),military+1);
 game.testRefreshMap(map,1);map.control({7:true},{7:true});
 const options=game.CK_GAME_COMMANDS.buildingOptions(p.eval(game,'S'),1,building);
 const index=options.findIndex(o=>o.type==='research'&&o.value==='man'),angle=index*Math.PI*2/options.length;
 map.control({}, {7:true}, [Math.sin(angle),-Math.cos(angle)]);map.control({0:true},{7:true});
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);assert.equal(p.eval(game,'S.tech[1].man'),1);
 assert.equal(p.eval(p.hostGame,'S.tech[1].man'),1);
 game.testRefreshMap(map,1);map.control({},{});
 map.control({3:true},{3:true});map.control({14:true},{3:true,14:true});map.control({},{});
 assert.match(description.textContent,/Y: Train Spearman/);
 assert.equal(p.guestLive.snapshot().commandPending,false,'cycling consumes the first Y release');
 map.control({3:true},{3:true});map.control({},{});
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 assert.equal(building.q[0]?.k,'spear');
});

test('Y builds and batch-trains through the host only after a fresh shortcut gesture',async t=>{
 const p=await battlefieldPair(t),game=p.guestGame,description={textContent:''},orders=[];
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:order=>{orders.push(order);return p.guestLive.submit(order);},leave(){}});
 game.testRefreshMap(map,1);
 map.choose({x:30.5,y:21.5});
 const initial=game.testHash(),left={14:true};
 map.control({3:true},{3:true});
 for(const label of [/Palisade/i,/Stone Wall/i,/Farm/i]){
  map.control(left,{3:true,...left});assert.match(description.textContent,label);
  map.control({},{3:true});
 }
 map.control({},{});
 assert.equal(orders.length,0);
 assert.equal(game.testHash(),initial);
 map.control({3:true},{3:true});map.control({},{});
 assert.match(description.textContent,/mill/i,'Farm respects the current building prerequisite');
 map.control({3:true},{3:true});map.control(left,{3:true,...left});map.control({},{});
 assert.match(description.textContent,/Build House/);
 map.control({3:true},{3:true});map.suspend();map.control({},{});
 assert.match(description.textContent,/Build House/,'the orphan release did not open a preview');
 map.control({3:true},{3:true});map.control({},{});
 assert.match(description.textContent,/House preview/);
 assert.equal(game.testHash(),initial);
 map.choose({x:30,y:24});
 assert.equal(orders.length,1);assert.equal(orders[0].type,'build');assert.equal(orders[0].value,'house');
 assert.equal(game.testHash(),initial,'placement waits for authenticated execution');
 for(let i=0;i<12;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 assert.ok(p.eval(game,"S.bs.some(b=>b.t===1&&b.k==='house'&&b.x===29&&b.y===23)"));
 const town=p.eval(game,"S.bs.find(b=>b.t===1&&b.k==='tc')");
 game.testRefreshMap(map,1);map.choose({x:town.x+1.5,y:town.y+1.5});
 assert.equal(map.selected(),town.netId);
 const beforeTraining=game.testHash(),food=p.eval(game,'S.res[1].f');
 map.control({3:true},{3:true,6:true});map.control({},{6:true});
 assert.equal(orders.length,2);assert.equal(orders[1].type,'train');assert.equal(orders[1].value,'vil');assert.equal(orders[1].count,5);
 assert.equal(game.testHash(),beforeTraining,'training waits for authenticated execution');
 for(let i=0;i<12;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 assert.equal(town.q.length,5);
 assert.equal(p.eval(game,'S.res[1].f'),food-250);
});

test('a production combat kill ends both HTTP simulations at the same acknowledged victory frame',async t=>{
 const p=await battlefieldPair(t,true);
 const order={type:'attack',entities:[p.hostGame.fixtureAttacker],target:p.hostGame.fixtureTarget};
 assert.equal(p.hostLive.submit(order).ok,true);
 let confirming=false;
 for(let i=0;i<50&&p.hostLive.snapshot().phase!=='finished';i++){
  await p.cycle();if(p.hostLive.snapshot().phase==='finishing')confirming=true;
 }
 assert.equal(confirming,true,'host waits for the final replay acknowledgment');
 for(const live of [p.hostLive,p.guestLive]){
  assert.equal(live.snapshot().phase,'finished');assert.equal(live.snapshot().failure,'');
  assert.equal(live.snapshot().outcome.winner,0);
  assert.match(live.snapshot().outcome.reason,/Town Centres/);
  assert.equal(live.submit(order).reason,'not-running');
 }
 const frame=p.hostLive.snapshot().frame;
 assert.equal(p.hostLive.snapshot().acknowledgedFrame,frame);
 await p.cycle();await p.cycle();assert.equal(p.hostLive.snapshot().frame,frame);
 assert.equal(p.eval(p.hostGame,"S.bs.some(b=>b.netId===fixtureTarget&&b.hp>0)"),false);
});

test('real HTTP guest UI garrisons, unloads, repairs and lands transport passengers with matching production checkpoints',async t=>{
 const p=await battlefieldPair(t,false,true),game=p.guestGame;
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const description={textContent:''},map=game.CK_UNIT_MAP.create({canvas,description,submit:o=>p.guestLive.submit(o),leave(){}});
 const get=code=>p.eval(game,code);
 const refresh=()=>game.testRefreshMap(map,1);
 const wheel=type=>{
  const unit=get('CK_GAME_COMMANDS.lookup('+JSON.stringify(map.selected())+')');
  const items=unit.q?game.CK_GAME_COMMANDS.buildingOptions(get('S'),1,unit):game.CK_GAME_COMMANDS.unitOptions(get('S'),1,unit);
  const index=items.findIndex(o=>o.type===type);assert.ok(index>=0,type+' available');
  // Villager economic construction entries precede the unit action entries.
  const count=unit.k==='vil'?items.length+11:items.length,sector=unit.k==='vil'?index+11:index;
  const angle=sector*Math.PI*2/count;
  map.control({7:true},{7:true});map.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);
  map.control({0:true},{7:true,0:true});map.control({},{});
 };
 const settle=async(condition,limit=90)=>{
  for(let i=0;i<limit;i++){
   await p.cycle();
   if(!p.guestLive.snapshot().commandPending&&get(condition)){
    assert.equal(p.guestLive.snapshot().lastResult.ok,true);
    refresh();return;
   }
  }
  const state=get("(()=>{const u=CK_GAME_COMMANDS.lookup(fixtureWorker),b=CK_GAME_COMMANDS.lookup(fixtureHouse);return JSON.stringify({worker:u&&{x:u.x,y:u.y,o:u.o,target:u.tg?.netId,route:u.p?.length,rp:u.rp},house:b&&{x:b.x,y:b.y,hp:b.hp,mh:b.mh,done:b.done},resources:S.res[1],lastResult:null})})()");
   assert.fail('Action did not complete within '+limit+' synchronized frames: '+condition+'; guest state: '+state+'; last: '+JSON.stringify(p.guestLive.snapshot().lastResult));
 };
 refresh();map.choose({x:29.5,y:24.5});const before=get('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 wheel('garrison');assert.equal(p.guestLive.snapshot().commandPending,false);
 refresh();map.choose({x:31,y:26});
 assert.equal(get('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),before,'selection and submission do not board optimistically');
 await settle('CK_GAME_COMMANDS.lookup(fixturePassenger).ld?.netId===fixtureShelter');
 assert.equal(get('CK_GAME_COMMANDS.lookup(fixturePassenger).ld?.netId'),game.fixtureShelter);
 assert.equal(map.selection().includes(game.fixturePassenger),false);
 map.choose({x:31,y:26});wheel('unload');await settle('CK_GAME_COMMANDS.lookup(fixturePassenger).ld===null');
 assert.equal(get('CK_GAME_COMMANDS.lookup(fixturePassenger).ld'),null);
 const worker=game.testUnit(1);map.choose({x:worker.x,y:worker.y});wheel('repair');map.choose({x:36,y:23});
 await settle('CK_GAME_COMMANDS.lookup(fixtureHouse).hp===CK_GAME_COMMANDS.lookup(fixtureHouse).mh');assert.equal(get('CK_GAME_COMMANDS.lookup(fixtureHouse).hp===CK_GAME_COMMANDS.lookup(fixtureHouse).mh'),true);
 const pos=get('({x:CK_GAME_COMMANDS.lookup(fixturePassenger).x,y:CK_GAME_COMMANDS.lookup(fixturePassenger).y})');
 map.choose(pos);wheel('garrison');map.choose({x:31.5,y:30.5});
 await settle('CK_GAME_COMMANDS.lookup(fixturePassenger).ld?.netId===fixtureShip');assert.equal(get('CK_GAME_COMMANDS.lookup(fixturePassenger).ld?.netId'),game.fixtureShip);
 map.choose({x:31.5,y:30.5});wheel('disembark');map.choose({x:36.5,y:29.5});
 await settle('CK_GAME_COMMANDS.lookup(fixturePassenger).ld===null&&CK_GAME_COMMANDS.lookup(fixtureShip).cg.length===0');
 assert.equal(get('CK_GAME_COMMANDS.lookup(fixturePassenger).ld'),null);
 assert.equal(get('CK_GAME_COMMANDS.lookup(fixtureShip).cg.length'),0);
 assert.equal(get('S.wt[(CK_GAME_COMMANDS.lookup(fixturePassenger).y|0)*W+(CK_GAME_COMMANDS.lookup(fixturePassenger).x|0)]'),0);
 assert.equal(p.eval(p.hostGame,'CK_GAME_COMMANDS.lookup(fixtureShip).cg.length'),0);
});



test('both humans execute RT Patrol and Attack Move over authenticated HTTP with matching frame hashes',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 for(const [game,live,team,type] of [[p.hostGame,p.hostLive,0,'patrol'],[p.guestGame,p.guestLive,1,'attack-move']]){
  const orders=[],description={textContent:''};
  const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
  const map=game.CK_UNIT_MAP.create({canvas,description,submit:order=>{orders.push(order);return live.submit(order)},leave(){}});
  const unit=p.eval(game,`fixtureRanks[${team}][0]`);
  game.testRefreshMap(map,team);map.choose({x:unit.x,y:unit.y});
  map.control({7:true},{7:true});
  const options=game.CK_GAME_COMMANDS.unitOptions(p.eval(game,'S'),team,unit),index=options.findIndex(o=>o.type===type),angle=index*Math.PI*2/options.length;
  map.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);map.control({0:true},{7:true,0:true});map.control({},{});
  assert.equal(orders.length,0,'menu selection is local');
  const before=p.eval(game,`fixtureRanks[${team}][0].x`);
  map.choose({x:unit.x+3,y:unit.y+2});assert.equal(orders.length,1);assert.equal(orders[0].type,type);
  assert.equal(p.eval(game,`fixtureRanks[${team}][0].x`),before,'waits for the host frame');
  for(let i=0;i<12;i++)await p.cycle();
  assert.equal(live.snapshot().lastResult.ok,true);
  for(const replica of [p.hostGame,p.guestGame]){
   assert.equal(p.eval(replica,`fixtureRanks[${team}][0].pt.once`),type==='attack-move');
   assert.notEqual(p.eval(replica,`fixtureRanks[${team}][0].x`),before,'production movement executes');
  }
 }
});


test('authenticated Ballistics research and moving-target fire replay fixed aims identically over HTTP',async t=>{
 const p=await battlefieldPair(t,false,false,false,true);
 assert.equal(p.guestLive.submit({type:'research',entities:[p.guestGame.fixtureUniversity.netId],value:'ballistics'}).ok,true);
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.eval(p.hostGame,'S.tech[1].ballistics'),1);assert.equal(p.eval(p.guestGame,'S.tech[1].ballistics'),1);
 const targetId=p.hostGame.fixtureMovingTarget.netId,bowId=p.guestGame.fixtureBow.netId;
 assert.equal(p.hostLive.submit({type:'move',entities:[targetId],point:{x:23.5,y:20.5}}).ok,true);
 for(let i=0;i<4;i++)await p.cycle();
 assert.equal(p.guestLive.submit({type:'attack',entities:[bowId],target:targetId}).ok,true);
 let shot=false,damage=false,led=false;
 for(let i=0;i<40;i++){
  await p.cycle();
  if(p.eval(p.hostGame,'S.pj.some(p=>Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.a.t===1)'))shot=true;
  if(p.eval(p.hostGame,'S.pj.some(p=>p.a.t===1&&p.t===fixtureMovingTarget&&p.ty<fixtureMovingTarget.y)'))led=true;
  if(p.eval(p.hostGame,'fixtureMovingTarget.hp<200'))damage=true;
 }
 if(!shot&&!damage){
  const state=p.eval(p.hostGame,
   "JSON.stringify({frame:S.vt,archer:{x:fixtureBow.x,y:fixtureBow.y,order:fixtureBow.o,stance:fixtureBow.st,cooldown:fixtureBow.cd,target:fixtureBow.tg?.netId,range:attackRange(fixtureBow),route:fixtureBow.p},target:{x:fixtureMovingTarget.x,y:fixtureMovingTarget.y,hp:fixtureMovingTarget.hp,order:fixtureMovingTarget.o,route:fixtureMovingTarget.p},distance:Math.hypot(fixtureBow.x-fixtureMovingTarget.x,fixtureBow.y-fixtureMovingTarget.y),projectiles:S.pj.length,ballistics:S.tech[1].ballistics})");
  console.log('de-ballistics-network-debug: '+JSON.stringify({shot,damage,state:JSON.parse(state)}));
 }
 // A short-lived projectile may launch, hit and disappear between HTTP
 // snapshots. A real ranged hit is stronger proof than sampling it in flight;
 // per-frame host/guest hashes above still enforce deterministic replay.
 assert.ok(shot||damage,'a ranged projectile must be observed in flight or land on the target');
 assert.equal(led,true,'Ballistics aims ahead of the northbound Scout');
 assert.equal(damage,true,'Ballistics must deal actual damage to the moving target');
});


test('authenticated Atonement and monk conversion revoke old ownership with matching HTTP replay',async t=>{
 const p=await battlefieldPair(t,false,false,false,false,true);
 const target=p.hostGame.fixtureConvertTarget.netId,monk=p.guestGame.fixtureMonk.netId;
 assert.equal(p.guestLive.submit({type:'research',entities:[p.guestGame.fixtureMonastery.netId],value:'atonement'}).ok,true);
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.eval(p.hostGame,'S.tech[1].atonement'),1);
 assert.equal(p.guestLive.submit({type:'convert',entities:[monk],target}).ok,true);
 let progress=false;
 for(let i=0;i<340&&p.eval(p.hostGame,'fixtureConvertTarget.t')===0;i++){
  await p.cycle();if(p.eval(p.hostGame,'fixtureMonk.cv>0'))progress=true;
 }
 assert.equal(progress,true);assert.equal(p.eval(p.hostGame,'fixtureConvertTarget.t'),1);assert.equal(p.eval(p.guestGame,'fixtureConvertTarget.t'),1);
 assert.ok(p.eval(p.hostGame,'fixtureMonk.faith')<1,'successful caster must recharge');
 const oldOwnerOrder={type:'move',entities:[target],point:{x:25,y:25}};
 for(const game of [p.hostGame,p.guestGame]){
  const before=game.testHash();game.oldOwnerOrder=oldOwnerOrder;
  assert.equal(p.eval(game,'CK_GAME_COMMANDS.execute(oldOwnerOrder,0,1)'),false,'former owner cannot command the converted monk');
  assert.equal(game.testHash(),before);
 }
 await p.cycle();

});


test('both human RT menus submit Follow and Guard for owned groups with matching HTTP target tracking',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 const targetFor=(game,team)=>p.eval(game,'S.us.find(u=>u.t==='+team+"&&u.k==='vil')");
 for(const [team,live]of [[0,p.hostLive],[1,p.guestLive]])assert.equal(live.submit({type:'stop',entities:[targetFor(p.hostGame,team).netId]}).ok,true);
 for(let i=0;i<12;i++)await p.cycle();
 for(const type of ['follow','guard']){
  for(const [game,live,team]of [[p.hostGame,p.hostLive,0],[p.guestGame,p.guestLive,1]]){
   const orders=[],canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
   const map=game.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:order=>{orders.push(order);return live.submit(order)}});
   const ranks=p.eval(game,'fixtureRanks['+team+']');game.testRefreshMap(map,team);map.choose(ranks[0]);map.choose(ranks[1],true);assert.equal(map.selection().length,2);
   const before=game.testHash(),items=game.CK_GAME_COMMANDS.unitOptions(p.eval(game,'S'),team,ranks[0]),angle=items.findIndex(o=>o.type===type)*Math.PI*2/items.length;
   map.control({7:true},{7:true});map.control({},{7:true},[Math.sin(angle),-Math.cos(angle)]);map.control({0:true},{7:true,0:true});map.control({},{});
   assert.equal(orders.length,0);map.choose(targetFor(game,team));assert.equal(orders.length,1);assert.equal(orders[0].type,type);assert.equal(game.testHash(),before,'targeting waits for the authoritative frame');
  }
  for(let i=0;i<16;i++)await p.cycle();
  for(const team of [0,1])for(const game of [p.hostGame,p.guestGame])assert.equal(p.eval(game,`fixtureRanks[${team}].every(u=>u.o==='${type==='follow'?'F':'G'}'&&u.tg===S.us.find(v=>v.t===${team}&&v.k==='vil'))`),true);
  const starts=[0,1].map(team=>({x:targetFor(p.hostGame,team).x,y:targetFor(p.hostGame,team).y}));
  for(const [team,live]of [[0,p.hostLive],[1,p.guestLive]])assert.equal(live.submit({type:'move',entities:[targetFor(p.hostGame,team).netId],point:{x:starts[team].x+2,y:starts[team].y+3}}).ok,true);
  for(let i=0;i<36;i++)await p.cycle();
  for(const team of [0,1]){
   const target=targetFor(p.hostGame,team);assert.ok(Math.hypot(target.x-starts[team].x,target.y-starts[team].y)>1);
   assert.equal(p.eval(p.hostGame,`fixtureRanks[${team}].every(u=>u.o==='${type==='follow'?'F':'G'}'&&u.tg.netId==='${target.netId}')`),true);
  }
 }
});

test('both human RT menus apply all five stances only through matching authoritative HTTP frames',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 for(const [stance,value]of ['aggressive','defensive','stand-ground','passive','no-attack'].entries()){
  for(const [game,live,team]of [[p.hostGame,p.hostLive,0],[p.guestGame,p.guestLive,1]]){
   const orders=[],canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
   const map=game.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:o=>{orders.push(o);return live.submit(o)}}),ranks=p.eval(game,'fixtureRanks['+team+']');
   game.testRefreshMap(map,team);map.choose(ranks[0]);map.choose(ranks[1],true);
   const items=game.CK_GAME_COMMANDS.unitOptions(p.eval(game,'S'),team,ranks[0]),angle=items.findIndex(o=>o.type==='stance'&&o.value===value)*Math.PI*2/items.length,before=game.testHash();
   map.control({7:true},{7:true});map.control({},{7:true},[Math.sin(angle),-Math.cos(angle)]);map.control({0:true},{7:true,0:true});map.control({},{});
   assert.equal(orders.length,1);assert.equal(orders[0].value,value);assert.equal(orders[0].entities.length,2);assert.equal(game.testHash(),before);
  }
  for(let i=0;i<12;i++)await p.cycle();
  for(const game of [p.hostGame,p.guestGame])for(const team of [0,1])assert.equal(p.eval(game,`fixtureRanks[${team}].every(u=>u.st===${stance})`),true);
 }
});

test('a guest collects and deposits a relic through the HTTP battlefield with matching replay',async t=>{
 const p=await battlefieldPair(t,false,false,false,false,true),game=p.guestGame;
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const map=game.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:o=>p.guestLive.submit(o),leave(){}});
 game.testRefreshMap(map,1);
 map.choose({x:27.5,y:24.5});
 map.choose({x:28.5,y:24.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 for(let i=0;i<40&&!p.eval(game,'fixtureMonk.rel');i++)await p.cycle();
 assert.equal(p.eval(game,'fixtureMonk.rel===S.rel[0]'),true);
 game.testRefreshMap(map,1);
 map.choose({x:34.5,y:26.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 for(let i=0;i<200&&!p.eval(game,'S.rel[0].m');i++)await p.cycle();
 for(const peer of [game,p.hostGame]){
  assert.equal(p.eval(peer,'S.rel[0].m===fixtureMonastery&&!fixtureMonk.rel'),true);
  assert.ok(p.eval(peer,'S.res[1].g')>2000);
 }
});

test('guest siege wheel unpacks, fires at the chosen ground and repacks with matching HTTP replay',async t=>{
 const p=await battlefieldPair(t,false,false,false,false,false,true),game=p.guestGame;
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const description={textContent:''};
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:order=>p.guestLive.submit(order),leave(){}});
 game.testRefreshMap(map,1);
 map.choose({x:29.5,y:29.5});
 const chooseCommand=(kind,value)=>{
  game.testRefreshMap(map,1);
  const options=p.eval(game,'CK_GAME_COMMANDS.unitOptions(S,1,fixtureTrebuchet)');
  const index=options.findIndex(o=>o.type===kind&&o.value===value);
  assert.ok(index>=0);
  const angle=index/options.length*Math.PI*2-Math.PI/2;
  map.control({7:true},{7:true});
  map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
  map.control({},{});
 };
 const advanceUntil=async condition=>{
  for(let i=0;i<160&&!p.eval(game,condition);i++)await p.cycle();
  assert.equal(p.eval(game,condition),true);
 };
 const before=game.testHash();
 chooseCommand('trebuchet-mode','unpack');
 assert.equal(game.testHash(),before,'submission does not alter the guest simulation');
 assert.equal(p.guestLive.snapshot().commandPending,true);
 await advanceUntil('fixtureTrebuchet.trebPacked===false');
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);

 const wallHealth=p.eval(game,'fixtureWall.hp');
 chooseCommand('attack-ground');
 assert.match(description.textContent,/impact point/);
 assert.equal(p.guestLive.snapshot().commandPending,false,'opening target mode does not send an order');
 map.choose({x:36.5,y:29.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 await advanceUntil('fixtureWall.hp<'+wallHealth);
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);

 chooseCommand('trebuchet-mode','pack');
 assert.equal(p.guestLive.snapshot().commandPending,true);
 await advanceUntil("fixtureTrebuchet.trebPacked===true&&fixtureTrebuchet.o==='i'");
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
});

test('host Ratha switching and guest sheep garrisoning agree across authenticated HTTP replay',async t=>{
 const p=await battlefieldPair(t,false,false,false,false,false,false,true);
 const maps=[p.hostGame,p.guestGame].map((game,team)=>{
  const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
  const map=game.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:o=>(team?p.guestLive:p.hostLive).submit(o),leave(){}});
  game.testRefreshMap(map,team);
  return map;
 });
 maps[0].choose({x:23.5,y:29.5});
 maps[1].choose({x:31.5,y:31.5});
 const command=(team,kind)=>{
  const game=team?p.guestGame:p.hostGame,map=maps[team];
  game.testRefreshMap(map,team);
  const options=p.eval(game,team?'CK_GAME_COMMANDS.buildingOptions(S,1,fixtureMill)':'CK_GAME_COMMANDS.unitOptions(S,0,fixtureRatha)');
  const index=options.findIndex(o=>o.type===kind);
  assert.ok(index>=0);
  const angle=index/options.length*Math.PI*2-Math.PI/2;
  map.control({7:true},{7:true});
  map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
  map.control({},{});
 };
 const health=p.eval(p.hostGame,'fixtureRatha.hp'),id=p.eval(p.hostGame,'fixtureRatha.netId');
 command(0,'ratha-mode');command(1,'livestock');
 assert.equal(p.hostLive.snapshot().commandPending,true);
 assert.equal(p.guestLive.snapshot().commandPending,true);
 assert.equal(p.eval(p.hostGame,'fixtureRatha.k'),'ratha');
 assert.equal(p.eval(p.guestGame,'S.nodes.includes(fixtureSheep)'),true);
 for(let i=0;i<14;i++)await p.cycle();
 assert.equal(p.hostLive.snapshot().lastResult.ok,true);
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 for(const game of [p.hostGame,p.guestGame]){
  assert.equal(p.eval(game,'fixtureRatha.k'),'rathaM');
  assert.equal(p.eval(game,'fixtureRatha.hp'),health);
  assert.equal(p.eval(game,'fixtureRatha.netId'),id);
  assert.equal(p.eval(game,'fixtureMill.livestockCount'),1);
  assert.equal(p.eval(game,'S.nodes.includes(fixtureSheep)'),false);
  assert.equal(p.eval(game,'S.g[33*W+35]'),0);
  assert.ok(p.eval(game,'S.res[1].f')>2000);
 }
 command(0,'ratha-mode');
 for(let i=0;i<8;i++)await p.cycle();
 assert.equal(p.hostLive.snapshot().lastResult.ok,true);
 assert.equal(p.eval(p.guestGame,'fixtureRatha.k'),'ratha');
});

test('guest moves, stops and resumes a Mule Cart through authenticated HTTP replay',async t=>{
 const p=await battlefieldPair(t,false,false,false,false,false,false,false,true);
 const game=p.guestGame,description={textContent:''};
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:o=>p.guestLive.submit(o),leave(){}});
 const run=code=>p.eval(game,code);
 game.testRefreshMap(map,1);
 map.choose({x:31.5,y:29.5});
 assert.deepEqual(Array.from(map.selection()),[run('fixtureMule.netId')]);
 const command=type=>{
  game.testRefreshMap(map,1);
  const options=run('CK_GAME_COMMANDS.buildingOptions(S,1,fixtureMule)');
  const index=options.findIndex(o=>o.type===type);
  assert.ok(index>=0);
  const angle=index/options.length*Math.PI*2-Math.PI/2;
  map.control({7:true},{7:true});
  map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
  map.control({},{});
 };
 const advanceUntil=async condition=>{
  for(let i=0;i<80&&!run(condition);i++)await p.cycle();
  assert.equal(run(condition),true);
  assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 };
 command('move');
 assert.match(description.textContent,/ground destination/);
 assert.equal(p.guestLive.snapshot().commandPending,false);
 map.choose({x:32.5,y:29.5});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 assert.equal(run('fixtureMule.mulePath?.length||0'),0);
 await advanceUntil('fixtureMule.x===32&&fixtureMule.y===29');
 assert.equal(run('S.g[29*W+31]'),0);
 assert.equal(run('S.g[29*W+32]'),1);

 command('mule-auto');
 await advanceUntil('fixtureMule.muleAuto&&fixtureMule.mulePath.length>0');
 command('stop');
 assert.equal(p.guestLive.snapshot().commandPending,true);
 await advanceUntil('!fixtureMule.muleAuto&&fixtureMule.mulePath.length===0');
 for(let i=0;i<50;i++)await p.cycle();
 assert.equal(run('fixtureMule.x===32&&fixtureMule.y===29'),true);
 command('mule-auto');
 await advanceUntil('fixtureMule.muleAuto&&fixtureMule.x>32');
});

test('the guest RT march mode appends waypoints through authenticated HTTP without replacing the first leg',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 const game=p.guestGame,description={textContent:''};
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const sent=[];
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:order=>{sent.push(order);return p.guestLive.submit(order)},leave(){}});
 const run=code=>p.eval(game,code);
 const unit='fixtureRanks[1][0]';
 const initialHash=game.testHash();
 for(const entities of ["[fixtureWorker]", "[fixtureRanks[1][0].netId,fixtureRanks[0][0].netId]"])
  assert.equal(run("CK_GAME_COMMANDS.execute({type:'march-waypoint',entities:"+entities+",point:{x:37,y:27}},1)"),false);
 assert.equal(game.testHash(),initialHash,'invalid groups leave the world intact');
 for(const peer of [p.hostGame,p.guestGame])p.eval(peer,'U.mil.sp=8');
 const refresh=()=>game.testRefreshMap(map,1,!p.guestLive.snapshot().commandPending);
 refresh();
 map.choose({x:32.5,y:27.5});
 const options=run('CK_GAME_COMMANDS.unitOptions(S,1,'+unit+')');
 const index=options.findIndex(option=>option.type==='march-waypoint');
 assert.ok(index>=0);
 const angle=index/options.length*Math.PI*2-Math.PI/2;
 const waitFor=async condition=>{
  for(let i=0;i<75&&!condition();i++)await p.cycle();
  assert.ok(condition());
 };
 const path=()=>JSON.parse(run('JSON.stringify('+unit+'.p)'));
 const aim=(x,y)=>{
  const v=map.viewport();
  for(let i=0;i<2;i++)map.control({},{},[x/(v.width*.12),y/(v.height*.12)],.1);
 };
 map.control({7:true},{7:true});
 map.control({0:true},{0:true,7:true},[Math.cos(angle),Math.sin(angle)]);
 assert.match(description.textContent,/add each march waypoint/);
 assert.equal(p.guestLive.snapshot().commandPending,false,'confirming the wheel does not submit a point');
 aim(5,0);
 map.control({0:true},{0:true});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 assert.equal(path().length,0,'guest leaves the route unchanged until host execution');
 await waitFor(()=>p.guestLive.snapshot().lastResult?.seq===1);
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 const first=path().at(-1);
 assert.ok(Math.hypot(first[0]-37.5,first[1]-27.5)<=1.2);
 refresh();
 aim(0,7);
 map.control({0:true},{0:true});
 assert.equal(p.guestLive.snapshot().commandPending,true);
 await waitFor(()=>p.guestLive.snapshot().lastResult?.seq===2);
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 const queued=path();
 const last=queued.at(-1);
 assert.ok(Math.hypot(last[0]-37.5,last[1]-34.5)<=1.2,JSON.stringify({sent,queued}));
 assert.ok(queued.some(p=>p[0]===first[0]&&p[1]===first[1]),'first leg remains before the destination');
 map.control({1:true});
 assert.match(description.textContent,/Finished adding/);
 assert.deepEqual(Array.from(map.selection()),[run(unit+'.netId')]);
 await waitFor(()=>run(unit+".o==='i'"));
 assert.ok(run('Math.hypot('+unit+'.x-37.5,'+unit+'.y-34.5)')<1.2);
});

test('the guest can signal a minimap flare through authenticated HTTP without exposing it in the opponent map',async t=>{
 const p=await battlefieldPair(t,false,false,true);
 const game=p.guestGame,description={textContent:''};
 const canvas={style:{},setAttribute(){},addEventListener(){},focus(){},getContext:()=>new Proxy({},{get:()=>()=>{}})};
 const map=game.CK_UNIT_MAP.create({canvas,description,submit:order=>p.guestLive.submit(order),leave(){}});
 game.testRefreshMap(map,1);
 const before=game.testHash();
 const point={x:52.5,y:49.5};
 map.control({5:true});map.choose(point);map.control({12:true});
 assert.match(description.textContent,/Flare submitted/);
 assert.equal(game.testHash(),before,'the guest waits for authoritative execution');
 assert.equal(p.guestLive.snapshot().commandPending,true);
 for(let i=0;i<12&&!p.guestLive.snapshot().lastResult;i++)await p.cycle();
 assert.equal(p.guestLive.snapshot().lastResult.ok,true);
 const flaresFor=(seat,team)=>JSON.parse(p.eval(seat,'JSON.stringify(CK_UNIT_MAP.project(S,'+team+',W,H).battlefield.flares)'));
 const seen=flaresFor(p.guestGame,1);
 assert.equal(seen.length,1);
 assert.deepEqual({...seen[0],expires:0},{...point,team:1,expires:0});
 assert.deepEqual(flaresFor(p.hostGame,0),[]);
 assert.deepEqual(flaresFor(p.hostGame,1),seen,'both worlds agree about the signal');
 assert.deepEqual(Array.from(map.selection()),[]);
});
