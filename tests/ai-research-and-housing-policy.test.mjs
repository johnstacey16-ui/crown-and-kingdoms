import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ai = readFileSync(new URL('../js/ai-production.js', import.meta.url), 'utf8')+'\n'+
 readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8');
const policy = readFileSync(new URL('../js/ai-policy.js', import.meta.url), 'utf8');
const buildingUpdates = readFileSync(new URL('../js/simulation-building-updates.js', import.meta.url), 'utf8');
assert.ok(ai.includes("centres.reduce((n,b)=>n+b.q.filter(q=>q&&q.k==='vil').length,0)"),
  'AI worker target counts only queued villagers, not queued military units');
assert.ok(ai.includes("popOf(t)+5>capOf(t)"),
  'AI housing includes all queued units');
assert.ok(policy.includes('blood:68'), 'AI has explicit Bloodlines valuation');
assert.ok(policy.includes("if(k==='blood'&&ownMounted>=3)score+=26"),
  'Bloodlines priority rises when fielding cavalry');
assert.ok(policy.includes("if(k==='blood'&&ownMounted<2)score-=26"),
  'Bloodlines priority falls when cavalry are absent');
assert.ok(buildingUpdates.includes('x.k===q&&x.hp>0)x.hp+=gain'),
  'HP upgrades must not revive dead units');
console.log('ai-research-and-housing-policy: passed');
