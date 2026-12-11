import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sim=fs.readFileSync(new URL('../js/simulation-production-queues.js',import.meta.url),'utf8');
const runtime=fs.readFileSync(new URL('../js/simulation-unit-behaviour.js',import.meta.url),'utf8');
const ai=fs.readFileSync(new URL('../js/ai.js',import.meta.url),'utf8');
const economy=fs.readFileSync(new URL('../js/economy.js',import.meta.url),'utf8');
const costs=economy.slice(economy.indexOf('const HUNNIC_SETTLEMENT='),economy.indexOf('const capOf='))+
 economy.slice(economy.indexOf('function isMountedUnit('),economy.indexOf('// Training reserves slots.'))+
 economy.slice(economy.indexOf('function unitFitsPopulation('),economy.indexOf('const can='));

test('queued population is counted once when training',()=>{
 const source=sim.slice(sim.indexOf('function unitEffectiveAge('),sim.indexOf('function cancelQ('));
 const B={tc:{tr:['vil']}},U={vil:{age:0,cost:{f:50},t:10}};
 const b={t:0,k:'tc',hp:900,done:true,q:[{k:'vil',t:5}],rs:null};
 const S={tech:[{}],age:[0],res:[{f:1000}]};
 const popOf=()=>10,capOf=()=>11;
 const train=vm.runInNewContext(costs+source+';train',{S,B,U,trOf:b=>B[b.k]?.tr||[],AG:[],popOf,capOf,can:()=>true,pay:()=>{},note:()=>{}});
 assert.equal(train(b,'vil'),true,'one remaining population slot should accept a villager');
 assert.equal(b.q.length,2);
});
test('full population prevents new training',()=>{
 const source=sim.slice(sim.indexOf('function unitEffectiveAge('),sim.indexOf('function cancelQ('));
 const B={tc:{tr:['vil']}},U={vil:{age:0,cost:{f:50},t:10}};
 const b={t:0,k:'tc',hp:900,done:true,q:[],rs:null};
 const S={tech:[{}],age:[0],res:[{f:1000}]};
 const train=vm.runInNewContext(costs+source+';train',{S,B,U,trOf:b=>B[b.k]?.tr||[],AG:[],popOf:()=>11,capOf:()=>11,can:()=>true,pay:()=>{},note:()=>{}});
 assert.equal(train(b,'vil'),false);
 assert.equal(b.q.length,0);
});
test('AI housing forecast uses actual plus queued population only once',()=>{
 assert.match(ai,/if\(popOf\(t\)\+5>capOf\(t\)/);
 assert.doesNotMatch(ai,/popOf\(t\)\+queuedPopulation\(t\)/);
 assert.match(economy,/const popOf=t=>[^;]*livePopulation\(t\)\+queuedPopulation\(t\)/);
});
test('Treadmill Crane increases repair rate as well as build rate',()=>{
 const repair=fs.readFileSync(new URL('../js/simulation-resource-routing.js',import.meta.url),'utf8');
  assert.match(runtime,/if\(tg\.done\)repairBuildingWithResources\(u,tg,dt\)/);
  assert.match(repair,/building\.mh\*dt\/\(S\.tech\[worker\.t\]\?\.crane\?32:40\)/);
 assert.match(runtime,/const buildRate=\(S\.tech\[u\.t\]\.crane\?1\.2:1\)\*\(u\.k==='vil'&&S\.civ\?\.\[u\.t\]===40\?1\.05:1\)/);
});
