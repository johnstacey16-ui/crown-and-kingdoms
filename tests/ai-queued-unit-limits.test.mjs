import {planTraining} from './helpers/ai-training.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ai = readFileSync(new URL('../js/ai-policy.js',import.meta.url),'utf8')+'\n'+
 readFileSync(new URL('../js/ai-production.js', import.meta.url), 'utf8')+'\n'+
 readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8');
const aiQueuedUnits = vm.runInNewContext(ai+'\n;aiQueuedUnits;');
const bl = [
  { k: 'dock', hp: 600, q: [{ k: 'gal', t: 5 }, { k: 'fish', t: 7 }] },
  { k: 'dock', hp: 600, q: [{ k: 'gal', t: 2 }, { k: 'gal', t: 3 }] },
  { k: 'stable', hp: 200, q: [{ k: 'scout', t: 4 }] },
  { k: 'market', hp: 400, q: [{ k: 'cart', t: 2 }] },
  { k: 'dock', hp: 0, q: [{ k: 'gal', t: 2 }, { k: 'cog', t: 1 }] },
  { k: 'dock', hp: 600 },
];
const queuedUnits = k => aiQueuedUnits(bl,k);
assert.equal(queuedUnits('gal'), 3, 'count all active war galley queues');
assert.equal(queuedUnits('fish'), 1, 'count fishing boats');
assert.equal(queuedUnits('scout'), 1, 'count scouts');
assert.equal(queuedUnits('cart'), 1, 'count trade carts');
assert.equal(queuedUnits('cog'), 0, 'ignore destroyed dock queues');
assert.equal(queuedUnits('mil'), 0, 'unknown unit type has zero queue count');
bl[0].q.push({ k: 'cog', t: 2 });
assert.equal(queuedUnits('cog'), 1, 'queue changes are reflected immediately');
test('AI production queues are object records and skirmish upgrade durations remain intact',()=>{
 const sim=readFileSync(new URL('../js/simulation-production-queues.js',import.meta.url),'utf8');
 assert.match(sim,/b\.q\.push\(\{k:kind,t:/,'training queues store objects with a unit key and duration');
 const work=vm.runInNewContext(sim+'\n;unitTrainingWork',{U:{skirm:{t:25}}});
 assert.equal(work('skirm',0,{tech:[{}]}),25);
 assert.equal(work('skirm',0,{tech:[{elsk:1}]}),22);
});
test('AI unit caps use shared queued-unit counter for naval and land orders',()=>{
 assert.match(ai,/const queuedUnits=k=>aiQueuedUnits\(bl,k\)/);
 for(const [site,kind,limit] of [['dock','gal',4],['dock','fish',3],['stable','scout',2]]){
  const result=planTraining({site,options:[kind],queued:Array(limit).fill(kind)});
  assert.deepEqual(result,{orders:[],draws:0},kind);
 }
 assert.ok(!ai.includes("q=>q==='gal'"),'AI must not compare queue records directly to strings');
 const d=[
  {k:'dock',hp:100,q:[{k:'gal',t:10},{k:'fish',t:4}]},
  {k:'dock',hp:100,q:[{k:'gal',t:5},{k:'gal',t:8}]},
  {k:'dock',hp:0,q:[{k:'gal',t:2}]}
 ];
 assert.equal(aiQueuedUnits(d,'gal'),3,'only live buildings contribute queued war galleys');
});
test('malformed queues, destroyed buildings and repeated reads are safely ignored',()=>{
 const dock={k:'dock',hp:250,q:[{k:'gal',t:10},{k:'gal',t:5},{k:'fish',t:3}]};
 assert.equal(aiQueuedUnits([dock],'gal'),2);
 assert.equal(aiQueuedUnits([dock],'fish'),1);
 assert.equal(aiQueuedUnits([dock],'cog'),0);
 assert.equal(aiQueuedUnits([dock,{k:'dock',hp:250,q:null},{k:'dock',hp:250,q:{length:1}},null],'gal'),2);
 assert.equal(aiQueuedUnits([{k:'dock',hp:0,q:[{k:'gal'}]},dock],'gal'),2);
 assert.equal(aiQueuedUnits([dock],'gal'),2,'calling the counter never mutates production queues');
});
console.log('ai-queued-unit-limits: consolidated queue contracts passed');

test('trade production and Silk Road share a two-merchant limit per transport type',()=>{
 assert.ok(ai.includes('aiCanExpandTrade(t,b,my,bl)')&&ai.includes('aiCanExpandTrade(t,site,my,bl)'));
 for(const [site,kind,other] of [['market','cart','cog'],['dock','cog','cart']]){
  const home={k:site,hp:500,done:true,x:3,y:3,t:1,q:[{k:other}]};
  const partner={...home,x:12,t:2,q:[]};
  const canExpand=vm.runInNewContext(ai+'\n;aiCanExpandTrade',{S:{bs:[home,partner]},isHostile:()=>false});
  const merchants=[{k:kind,hp:10}];
  assert.equal(canExpand(1,home,merchants,[home]),false,'short trade');
  partner.x=13;
  assert.equal(canExpand(1,home,merchants,[home]),true,'different queue type');
  home.q.push({k:kind});
  assert.equal(canExpand(1,home,merchants,[home]),false,'one paid and one living');
 }
});


test('each site sees earlier successful orders, while failed training reserves nothing',()=>{
 for(const [site,kind,limit] of [['dock','gal',4],['dock','fish',3],['stable','scout',2],['dock','demo',3]]){
  const owned=Array(limit-2).fill(kind);
  const plan=planTraining({site,options:[kind],owned,queued:[kind],sites:[{reject:true},{},{}]});
  assert.deepEqual(plan.orders,[kind,kind],kind);
  assert.equal(plan.draws,2,'no draw for a capped site');
 }
});

test('land counters rank the field army independently of queued orders and preserve stable ties',()=>{
 const options=['mil','camel','spear','skirm'];
 const composition={humanCav:4,humanRanged:4};
 assert.deepEqual(planTraining({options,composition,sites:[{},{}]}),{orders:['spear','spear'],draws:0});
 assert.deepEqual(planTraining({options,composition,owned:['spear']}).orders,['skirm']);
 // A 4-point lead in group score exactly offsets the penalty for one owned spear.
 assert.deepEqual(planTraining({options:['skirm','spear'],composition:{humanCav:10,humanRanged:4},
  owned:['spear']}).orders,['spear']);
 assert.deepEqual(planTraining({options}),{orders:['mil'],draws:1});
});

test('coastal siege and fleet responses precede fallback in the original order',()=>{
 const request={site:'dock',options:['gal','fire','hulk','demo','cgal','dromon'],
  ships:['gal','fire','gal','gal'],owned:['fire'],tech:{chem:1},coast:true};
 assert.deepEqual(planTraining({...request,sites:Array(6).fill({})}),
  {orders:['dromon','dromon','dromon','cgal','demo','demo'],draws:0});
 assert.deepEqual(planTraining({...request,coast:false,sites:[{},{},{}]}),
  {orders:['demo','demo','hulk'],draws:0});
});
