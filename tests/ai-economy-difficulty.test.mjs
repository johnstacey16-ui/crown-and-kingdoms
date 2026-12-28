import {researchScenario} from './helpers/ai-research.mjs';
import {planTraining} from './helpers/ai-training.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ai=fs.readFileSync(new URL('../js/ai-policy.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai-offence.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai-production.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai.js',import.meta.url),'utf8');

test('AI production filters unaffordable units before selecting counters',()=>{
 const request={site:'stable',options:['scout','camel'],composition:{humanCav:5}};
 assert.deepEqual(planTraining(request),{orders:['camel'],draws:0});
 assert.deepEqual(planTraining({...request,resources:{f:100,g:0}}),{orders:['scout'],draws:1});
 const range={site:'rng',options:['hcan']};
 assert.deepEqual(planTraining(range).orders,[],'Chemistry required');
 assert.deepEqual(planTraining({...range,tech:{chem:1}}).orders,['hcan']);
 assert.deepEqual(planTraining({...range,age:2,tech:{chem:1}}).orders,[],'age still required');
});
test('AI protects its full next-age budget from optional research',()=>{
 const canAfford=vm.runInNewContext(ai+'\n;aiCanResearchWhileSaving;');
 const run=researchScenario('smith',['armI'],0);
 run(`S.age[1]=1;S.res[1]={f:899,w:0,g:200,s:0};
  addB(1,'tc',6,20,true);addB(1,'market',18,20,true);addU(1,'mil',15,30);
  for(let i=0;i<10;i++)addU(1,'vil',10+i,30);
  plan()`);
 assert.equal(run('producer.rs?.k'),undefined,'one food short of the Castle Age reserve');
 run('S.res[1].f++;plan()');
 assert.equal(run('producer.rs.k'),'armI');
 assert.equal(run('S.res[1].f'),800);
 assert.equal(canAfford({f:1000,g:400},{f:100,g:150},{f:800,g:200}),true,
   'research may proceed if enough food and gold remain for advancement');
 assert.equal(canAfford({f:850,g:200},{f:100,g:25},{f:800,g:200}),false,
   'research must not spend the next-age budget, even when 75 percent would remain');
 assert.equal(canAfford({f:900,g:200},{f:100,g:0},{f:800,g:200}),true,
   'exact remaining age cost is sufficient');
});
test('six AI tiers have monotonic decision cadence and attack grace',()=>{
 const cd=[4.5,3.2,2.4,1.8,1.35,1.05];
 const grace=[720,540,360,260,190,150];
 const waves=[12,14,18,22,26,30];
 for(let i=1;i<6;i++){assert.ok(cd[i]<cd[i-1]);assert.ok(grace[i]<grace[i-1]);assert.ok(waves[i]>waves[i-1]);}
 for(const table of [cd,grace,waves])assert.ok(ai.includes('['+table.join(',')+'][diff]'));
});

