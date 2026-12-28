import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../js/config.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/state.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/save.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/input.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/input-selection.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/render.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/simulation-resource-routing.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/simulation.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/simulation-unit-behaviour.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../js/pathfinding.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../engine.js', import.meta.url), 'utf8');
const contains = (needle, message) => assert.ok(html.includes(needle), message);

contains("function dropoffKey(q){return [q.t,q.k,q.x,q.y].join(':')}",
  'Drop-off targets must use a stable serializable key instead of storing a building object reference on a villager');
contains("function dropoffCompatible(u,q){return q.t===u.t&&q.hp>0&&q.done&&",
  'Drop-off selection must only consider completed, living, compatible friendly drop-off buildings');
contains("function skipDropoff(u,q){",
  'Unreachable drop-off locations must be remembered between retries');
contains("function findDropoffRoute(u){",
  'Carrying villagers must use a route-aware drop-off selector');
contains("const route=path(u,goalNear(q,1));",
  'Drop-off selection must verify a route before choosing a building');
contains("if(route&&route.length)return {b:q,route};",
  'The chosen drop-off result must return its already verified route');
contains("if(++failed>=6)break;",
  'Drop-off selection must bound unreachable route checks to six candidates');
contains("candidates.sort((a,b)=>Number(info.get(b).key===u.dropKey)-Number(info.get(a).key===u.dropKey)||info.get(a).dist2-info.get(b).dist2);",
  'The selected drop-off stays preferred using precomputed keys and squared distances');
contains("if(!dest){u.dropKey='';u.p=[];u.dropRetry=3;return}",
  'When no destination is reachable, a short retry delay must prevent pathfinding every simulation tick');
contains("us:S.us.map(u=>({...u,tg:rf(u.tg),guardTarget:rf(u.guardTarget),rel:null,ld:rf(u.ld),retreatTarget:",
  'Saved unit records must retain their own drop-off retry fields while serialising unit references');
const retry={dropKey:'0:lumber:12:12',dropSkipKeys:['0:lumber:15:12'],dropRetry:3};
const restored=JSON.parse(JSON.stringify({...retry,tg:null,ld:null}));
assert.deepEqual({dropKey:restored.dropKey,dropSkipKeys:restored.dropSkipKeys,dropRetry:restored.dropRetry},retry,
  'the transient drop-off retry state must remain JSON-serialisable');

const resource=readFileSync(new URL('../js/simulation-resource-routing.js',import.meta.url),'utf8');
const routeStart=resource.indexOf('function dropoffKey(');
const routeEnd=resource.indexOf('\nfunction deployFishTrap(',routeStart);
assert.ok(routeStart>=0&&routeEnd>routeStart,'drop-off route selector must exist');
const sites=Array.from({length:10},(_,i)=>({k:'lumber',t:0,x:i*3+12,y:12,s:2,done:true,hp:100}));
const actor={k:'vil',t:0,ct:'w',sh:false,x:10,y:10,dropSkipKeys:[],dropKey:''};
let pathChecks=0;
const sandbox={S:{bs:sites},W:100,H:100,path:()=>{pathChecks++;return null},goalNear:()=>()=>false};
const find=vm.runInNewContext(resource.slice(routeStart,routeEnd)+'\nfindDropoffRoute;',sandbox);
assert.equal(find(actor),null,'no fabricated route must be returned if all checked depots are blocked');
assert.equal(pathChecks,6,'no more than six blocked depots may be path-tested in a retry');
assert.equal(actor.dropSkipKeys.length,6,'blocked depot keys must be saved for the next retry');

// Travel to the saved depot, lose it, then deliver to the replacement once.
const behaviour=readFileSync(new URL('../js/simulation-unit-behaviour.js',import.meta.url),'utf8');
const world={bs:sites.slice(0,2),us:[actor],res:[{w:0}],pl:{gath:0},tech:[{}],civ:[0]};
Object.assign(actor,{hp:30,o:'g',car:9,ret:1,dropKey:'0:lumber:12:12',dropSkipKeys:[],rp:1,p:[[11,12]]});
const walked=[];
const tick=vm.runInNewContext(resource+'\n'+behaviour+'\nupU',{
 S:world,W:100,H:100,U:{vil:{}},d2:(x,y,b)=>Math.hypot(x-b.x,y-b.y),
 goalNear:b=>b,path:(u,b)=>[[b.x-1,b.y]],walk:u=>walked.push(u.dropKey)
});
tick(actor,.1);
sites[0].hp=0;
tick(actor,.1);
assert.deepEqual(walked,['0:lumber:12:12','0:lumber:15:12']);
assert.equal(world.res[0].w,0);
actor.x=14;actor.y=12;
tick(actor,.1);
assert.equal(world.res[0].w,9);
assert.equal(world.pl.gath,9);
assert.deepEqual([actor.car,actor.ret,actor.p.length,actor.dropKey,actor.dropRetry],[0,0,0,'',0]);
console.log('villager-dropoff: delivery, rerouting and bounded retry checks passed');

{
 const production=readFileSync(new URL('../js/simulation-building-production.js',import.meta.url),'utf8');
 const worker={k:'vil',t:0,hp:30,x:2,y:3,car:8,ct:'w',o:'g',rp:1,p:[]};
 const mine={k:'g',x:8,y:3,amt:100};
 const town={k:'tc',t:0,hp:200,done:true,x:2,y:4};
 const S={us:[worker],bs:[town],nodes:[mine],nd:[],wt:[],ex:[],tech:[{}],civ:[0],pl:{gath:0},res:[{w:0,g:0}]};
 const add=n=>{S.nd[n.y*32+n.x]=n;S.ex[n.y*32+n.x]=1};
 add(mine);
 const api=vm.runInNewContext([resource,behaviour,production,'({orderResourceWork,upU,applyProductionRally})'].join('\n'),{
  S,W:32,H:32,U:{vil:{}},d2:(x,y,b)=>Math.hypot(x-b.x,y-b.y),goalNear:b=>b,
  gp:(x,y)=>({x,y}),path:(u,b)=>b.x===10?null:[[b.x,b.y]]
 });
 api.orderResourceWork(worker,mine,[[8,3]]);
 assert.equal(worker.ct,'w');
 assert.equal(worker.p.length,0);
 api.upU(worker,.1);
 assert.deepEqual(S.res[0],{w:8,g:0});
 assert.equal(worker.ct,'g');
 assert.equal(worker.tg,mine);
 assert.equal(worker.ret,0);
 const replacement={...mine,x:12};
 S.nodes=[{...mine,k:'f',x:7},{...mine,x:9},{...mine,x:10},replacement];
 S.nodes.forEach(add);
 S.ex[3*32+9]=0;
 mine.amt=0;
 api.applyProductionRally(worker,{x:8,y:3,t:mine});
 assert.equal(worker.tg,replacement,'ignore food, hidden gold and blocked gold');
 assert.equal(worker.o,'g');
 assert.equal(worker.p[0][0],12);
 S.ex[3*32+12]=0;
 api.applyProductionRally(worker,{x:8,y:3,t:mine});
 assert.equal(worker.o,'m','retain ground rally when no visible replacement exists');
}
{
 const farm={t:0,k:'f',fm:true,x:5,y:5,amt:100};
 const worker={t:0,k:'vil',hp:40,ct:'s',car:6,autoWorker:1};
 const next={...worker};
 const S={us:[next,worker]};
 const api=vm.runInNewContext(resource+'\n;({orderResourceWork,farmAvailableTo})',{S});
 api.orderResourceWork(worker,farm);
 assert.equal(worker.autoWorker,0);
 assert.equal(worker.ct,'s');
 assert.equal(worker.car,6);
 assert.equal(worker.ret,1);
 assert.equal(worker.tg,farm);
 assert.equal(api.farmAvailableTo(next,farm),false);
}
