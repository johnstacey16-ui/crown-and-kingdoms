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
