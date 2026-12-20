import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {coreGameScriptPaths} from '../scripts/runtime-sources.mjs';

const construction=readFileSync(new URL('../js/ai-construction.js',import.meta.url),'utf8');
const ai=readFileSync(new URL('../js/ai.js',import.meta.url),'utf8');
const policy=readFileSync(new URL('../js/ai-policy.js',import.meta.url),'utf8');
const economy=readFileSync(new URL('../js/ai-economy.js',import.meta.url),'utf8');

function makeWorld({reachable=true,unlockState=null,wallCost=null}={}){
 const tc={t:1,k:'tc',hp:100,done:true,x:16,y:16};
 const builder={t:1,k:'vil',hp:40,o:'i',x:18,y:18};
 const S={bs:[tc],nodes:[],wt:new Uint8Array(64*64),nd:Array(64*64).fill(null),
  age:[0,1],r:()=>.8};
 const placed=[],charges=[];
 const B={tc:{age:2,cost:{w:275,s:100},s:3},house:{age:0,cost:{w:50},s:2},
  lcamp:{age:0,cost:{w:100},s:2},
  wall:{age:0,cost:{s:5},s:1},
  dock:{age:0,cost:{w:150},s:2}};
 const ctx=vm.createContext({S,B,W:64,H:64,vm:0,
  aiAvailableBuilder:u=>u===builder&&u.o==='i',
  aiReachableBuilder:(_vs,_target)=>reachable?{builder,route:[[21,21]]}:null,
  aiDockWaterReach:()=>true,can:()=>true,
  okPlace:(_team,k,x,y)=>k==='dock'?x===25&&y===25:true,
  addB:(t,k,x,y,done)=>{const b={t,k,x,y,done,hp:1};placed.push(b);S.bs.push(b);return b},
  pay:(t,cost)=>charges.push({t,cost})});
 if(wallCost!==null){
  ctx.civilizationBuildingCost=(kind,t)=>kind==='wall'&&t===1?{s:wallCost}:B[kind].cost;
  ctx.can=(t,cost)=>cost.s<=wallCost;
 }
 if(unlockState!==null)ctx.buildingUnlock=()=>({state:unlockState});
 vm.runInContext(construction+'\n;globalThis.actions={aiBuild,aiWall,aiDock,aiNear};',ctx);
 return {S,B,tc,builder,placed,charges,setMode:mode=>{ctx.vm=mode},...ctx.actions};
}

test('AI construction routines have exactly one owner in the production runtime order',()=>{
 for(const fn of ['aiBuild','aiWall','aiDock','aiNear']){
  assert.match(construction,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(policy,new RegExp('function '+fn+'\\('));
 }
 assert.doesNotMatch(ai,/const cor=\(/);
 assert.match(construction,/const cor=\(/);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const paths=coreGameScriptPaths(html);
 const i=paths.indexOf('./js/ai-construction.js');
 assert.ok(i>0);
 assert.equal(paths[i-1],'./js/ai-offence.js');
 assert.equal(paths[i-2],'./js/ai-maritime.js');
 assert.equal(paths[i-3],'./js/ai-defence.js');
 assert.equal(paths[i-4],'./js/ai-economy.js');
 assert.equal(paths[i-5],'./js/ai-policy.js');
 assert.equal(paths[i+1],'./js/ai-production.js');
 assert.equal(paths[i+2],'./js/ai.js');
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("'./js/ai-construction.js'"));
 assert.doesNotThrow(()=>new vm.Script(construction));
});

test('unreachable builders do not spend resources or create fake structures',()=>{
 const h=makeWorld({reachable:false});
 h.aiBuild([h.builder],'house',1);
 assert.equal(h.charges.length,0);
 assert.equal(h.placed.length,0);
 assert.equal(h.builder.o,'i');
});

test('a legal reachable AI build spends once and gives a real builder order',()=>{
 const h=makeWorld();
 h.aiBuild([h.builder],'house',1);
 assert.equal(h.placed.length,1);
 assert.equal(h.charges.length,1);
 assert.equal(h.charges[0].t,1);
 assert.equal(h.placed[0].k,'house');
 assert.equal(h.builder.o,'b');
 assert.equal(h.builder.tg,h.placed[0]);
 assert.equal(h.builder.p.length,1);
});

test('resource construction ignores destroyed nearby structures but not living ones',()=>{
 const h=makeWorld();
 h.S.nodes.push({k:'w',x:30,y:25,amt:200});
 h.S.bs.push({t:1,k:'lcamp',x:29,y:25,hp:0});
 h.aiNear([h.builder],'lcamp',['w'],1);
 assert.equal(h.placed.length,1);
 assert.equal(h.charges.length,1);
 const second=makeWorld();
 second.S.nodes.push({k:'w',x:30,y:25,amt:200});
 second.S.bs.push({t:1,k:'lcamp',x:29,y:25,hp:100});
 second.aiNear([second.builder],'lcamp',['w'],1);
 assert.equal(second.placed.length,0);
 assert.equal(second.charges.length,0);
});

test('AI Dock construction requires a usable shoreline and charged worker assignment',()=>{
 const dry=makeWorld();
 dry.aiDock([dry.builder],dry.tc,1);
 assert.equal(dry.placed.length,0);
 assert.equal(dry.charges.length,0);
 const wet=makeWorld();
 wet.S.wt[25*64+25]=1;
 wet.aiDock([wet.builder],wet.tc,1);
 assert.equal(wet.placed.length,1);
 assert.equal(wet.placed[0].k,'dock');
 assert.equal(wet.builder.tg,wet.placed[0]);
 assert.equal(wet.charges.length,1);
});

test('AI Castle-Age Town Centre expansion pays wood and stone, never spawning a free centre',()=>{
 const h=makeWorld();
 h.aiBuild([h.builder],'tc',1);
 assert.equal(h.placed.length,0,'Feudal Age AI cannot add a centre');
 assert.equal(h.charges.length,0);
 h.S.age[1]=2;
 h.aiBuild([h.builder],'tc',1);
 assert.equal(h.placed.length,1);
 assert.equal(h.placed[0].k,'tc');
 assert.deepEqual({...h.charges[0].cost},{w:275,s:100});
 assert.equal(h.charges[0].t,1);
 assert.equal(h.builder.o,'b');
});
test('AI cannot place extra Town Centres in Sudden Death',()=>{
 const h=makeWorld();
 h.S.age[1]=3;h.setMode(6);
 h.aiBuild([h.builder],'tc',1);
 assert.equal(h.placed.length,0);
 assert.equal(h.charges.length,0);
});

test('Imperial AI third Town Centre must pay real cost and have safe settlement spacing',()=>{
 const h=makeWorld();
 h.S.age[1]=3;
 h.S.bs.push({t:1,k:'tc',hp:900,done:true,x:48,y:48});
 h.aiBuild([h.builder],'tc',1);
 assert.equal(h.placed.length,1,'valid third Centre receives a normal foundation');
 assert.equal(h.charges.length,1,'only one paid building is constructed');
 assert.deepEqual({...h.charges[0].cost},{w:275,s:100});
 assert.ok(Math.hypot(h.placed[0].x-h.tc.x,h.placed[0].y-h.tc.y)>=12,
  'expansion is outside the initial Town Centre settlement footprint');
});
test('AI does not spend stone on a crowded Town Centre placement',()=>{
 const h=makeWorld();
 h.S.age[1]=3;
 h.S.r=()=>.72; // All sixty deterministic candidates would be too close.
 h.aiBuild([h.builder],'tc',1);
 assert.equal(h.placed.length,0,'no adjacent duplicate Town Centre is founded');
 assert.equal(h.charges.length,0,'failed placements cost nothing');
});

test('AI construction owners decline every structure blocked by the shared building policy before placement or payment',()=>{
 const h=makeWorld({unlockState:'locked'});
 h.S.nodes.push({k:'w',amt:120,x:25,y:25,an:0,fi:0});
 h.aiBuild([h.builder],'house',1);
 h.aiWall([h.builder],h.tc,1);
 h.aiDock([h.builder],h.tc,1);
 h.aiNear([h.builder],'lcamp',['w'],1);
 assert.equal(h.placed.length,0);
 assert.equal(h.charges.length,0);
 assert.equal(h.builder.o,'i');
});
test('AI structure and farm production both honor the shared per-team unlock policy',()=>{
 for(const call of ["buildingUnlock(k,t,S)","buildingUnlock('wall',t,S)","buildingUnlock('dock',t,S)"])
  assert.ok(construction.includes(call),'AI construction must consult '+call);
 assert.ok(economy.includes("buildingUnlock('farm',t,S).state==='available'"),
  'AI farmers must not place farms without the completed faction-eligible dropoff prerequisite');
});

test('AI can afford and pays the adjusted wall price even below the catalogue cost',()=>{
 const h=makeWorld({wallCost:3});
 h.aiWall([h.builder],h.tc,1);
 assert.equal(h.placed.length,1);
 assert.equal(h.charges.length,1);
 assert.equal(h.charges[0].cost.s,3);
 assert.equal(h.B.wall.cost.s,5);
});
