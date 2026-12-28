import {planTraining} from './helpers/ai-training.mjs';
import assert from 'node:assert/strict';
import {researchScenario} from './helpers/ai-research.mjs';

const sites=[{hp:0},{done:false},{k:'tc'},{rs:{k:'loom'}},{q:null},{q:{}},
 {q:[{k:'mil'},{k:'mil'}]},{q:[{k:'mil'}]}];
assert.deepEqual(planTraining({options:['mil'],sites}),{orders:['mil'],draws:1},
 'only the live, complete, non-researching site with a free slot trains');
const run=researchScenario('smith',['armI'],0);
run(`addU(1,'mil',18,20);globalThis.disabled=[{hp:0},{done:false},{q:[{k:'mil'}]},{rs:{k:'armR'}}];
 for(const state of disabled){
  Object.assign(producer,{done:true,hp:100,q:[],rs:null},state);
  plan();
  if(producer.rs?.k==='armI')throw Error('ineligible site started research');
 }`);
assert.equal(run('S.res[1].f'),3000,'busy, destroyed and unfinished sites spend nothing');
run('producer.rs=null;plan()');
assert.equal(run('producer.rs.k'),'armI');
console.log('ai-live-production-sites: production and research decisions ignore destroyed buildings and malformed queues');
