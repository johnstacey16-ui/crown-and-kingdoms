import {planTraining} from './helpers/ai-training.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ai = readFileSync(new URL('../js/ai-production.js', import.meta.url), 'utf8');
const sites=[{hp:0},{done:false},{k:'tc'},{rs:{k:'loom'}},{q:null},{q:{}},
 {q:[{k:'mil'},{k:'mil'}]},{q:[{k:'mil'}]}];
assert.deepEqual(planTraining({options:['mil'],sites}),{orders:['mil'],draws:1},
 'only the live, complete, non-researching site with a free slot trains');
assert.match(ai, /for\(const b of bl\)if\(b\.done&&b\.hp>0&&rsOf\(b\)\.length&&!b\.rs&&\(!Array\.isArray\(b\.q\)\|\|!b\.q\.length\)\)/,
  'AI must research only in living completed buildings with no active production');
console.log('ai-live-production-sites: production and research decisions ignore destroyed buildings and malformed queues');
