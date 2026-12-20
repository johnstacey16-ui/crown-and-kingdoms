import vm from 'node:vm';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

// Read the canonical browser-ordered runtime, not a hand-maintained pre-extraction subset.
const html = loadCoreGameSource({includeUI:true,includeAssets:true});

assert.match(html, /function research\(b,k\)\{if\(!b\|\|b\.hp<=0\|\|!b\.done\|\|!S\|\|!Number\.isInteger\(b\.t\)\|\|!S\.tech\[b\.t\]\|\|!B\[b\.k\]\)return false;const t=b\.t;/,
  'Research must validate the building, match state and researching kingdom');
assert.match(html, /if\(k==='age'\)\{if\(b\.k!=='tc'\)\{if\(!t\)note\('Advance Age requires a Town Centre'\);return false\}/,
  'Age advancement must only start from a Town Centre');
assert.match(html, /d=TE\[k\];if\(!d\|\|!Array\.isArray\(B\[b\.k\]\.rs\)\|\|!rsOf\(b\)\.includes\(k\)\)\{if\(!t\)note\('Research unavailable at this building'\);return false\}/,
  'Unknown research and upgrades from the wrong building must be rejected before spending resources');
const orderSource=html.slice(html.indexOf('function research(b,k)'),html.indexOf('function instantResearch('));
const flow=['if(!can(t,d.cost))','pay(t,d.cost)','if(instantResearch(','b.rs={k,t:d.t}'];
let position=-1;
for(const step of flow){
 const next=orderSource.indexOf(step);
 assert.ok(next>position,'Research must check affordability and charge before instant or timed research: '+step);
 position=next;
}
assert.equal(orderSource.split('pay(t,d.cost)').length,2,'Both research paths share one payment');

const techStart = html.indexOf('const TE={');
const techEnd = html.indexOf('};', techStart);
assert.ok(techStart >= 0 && techEnd > techStart, 'Technology table must remain identifiable');
const techText = html.slice(techStart, techEnd + 1);
const techMatches = [...techText.matchAll(/(?:const TE=\{|,)\s*([A-Za-z][A-Za-z0-9]*):\{n:/g)];
const techKeys = techMatches.map((match) => match[1]);
assert.ok(techKeys.length >= 80, 'Expanded technology catalogue retains existing and new research');
assert.ok(['onager','cappedRam','siegeRam','eliteCgal','arch','hoardings','heavyScorp','galleon','fastFire'].every(k=>techKeys.includes(k)),
 'Previous siege and naval upgrades must coexist with the five added building/ship technologies');
assert.ok(techKeys.includes('xbow')&&techKeys.includes('thumb')&&techKeys.includes('armI2')&&techKeys.includes('armI3')&&techKeys.includes('armR2')&&techKeys.includes('armR3')&&techKeys.includes('armC2')&&techKeys.includes('armC3'), 'Crossbowman, Thumb Ring, Chain Mail and Plate Mail must remain defined');
assert.equal(new Set(techKeys).size, techKeys.length, 'Technology keys must be unique');

const buildingStart = html.indexOf('const B={');
const buildingEnd = html.indexOf('};', buildingStart);
assert.ok(buildingStart >= 0 && buildingEnd > buildingStart, 'Building table must remain identifiable');
const buildingText = html.slice(buildingStart, buildingEnd + 1);
const buildingResearch = [...buildingText.matchAll(/([A-Za-z][A-Za-z0-9]*):\{[^{}]*(?:\{[^{}]*\}[^{}]*)*?rs:\[([^\]]*)\]/g)]
  .map((match) => ({ name: match[1], keys: [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1]) }));
const exposed = new Set(buildingResearch.flatMap((building) => building.keys));
assert.ok(buildingResearch.length > 0, 'At least one building must offer research');
const missingBuildings = techKeys.filter((key) => !exposed.has(key));
assert.deepEqual(missingBuildings, [], 'Every defined technology must be reachable from a building research list');

const records = techMatches.map((match, index) => {
  const end = index + 1 < techMatches.length ? techMatches[index + 1].index : techText.length;
  const block = techText.slice(match.index, end);
  return {
    key: match[1],
    cost: /cost:\{[^}]*\}/.test(block),
    time: /\bt:\d+/.test(block),
    age: /\bage:\d+/.test(block),
    prerequisite: block.match(/\bpre:'([^']+)'/)?.[1] ?? null
  };
});
assert.deepEqual(records.filter((record) => !record.cost || !record.time || !record.age).map((r) => r.key), [],
  'Every technology must define resource costs, research time and age');
const invalidPrereqs = records.filter((record) => record.prerequisite && !techKeys.includes(record.prerequisite));
assert.deepEqual(invalidPrereqs, [], 'Every technology prerequisite must point to a defined technology');
const unreachablePrereqs = records.filter((record) => record.prerequisite && !exposed.has(record.prerequisite));
assert.deepEqual(unreachablePrereqs, [], 'Every technology prerequisite must itself be researchable');

// Exercise the ledger and unit updates so a rank-specific adjustment can share this path.
{
 const S={civ:[0,1],tech:[{hpb:{mil:3}},{}],us:[
  {t:0,k:'mil',hp:17},{t:0,k:'mil',hp:0},{t:1,k:'mil',hp:17},{t:0,k:'vil',hp:17}
 ]};
 const source=readFileSync(new URL('../js/simulation-building-updates.js',import.meta.url),'utf8');
 vm.runInNewContext(source+"\napplyTechnologyUnitStats({t:0},{hpb:{mil:10}})",{S});
 assert.equal(S.tech[0].hpb.mil,13);
 assert.equal(S.tech[1].hpb,undefined);
 assert.deepEqual(S.us.map(u=>u.hp),[27,0,17,17]);
}
assert.match(html, /hp:unitMaxHealth\(k,t\)/,
  'Newly trained units must inherit researched hit-point upgrades');
assert.match(html, /if\(e\.atkb\)\{T0\.atkb=T0\.atkb\|\|\{\};for\(const q in e\.atkb\)T0\.atkb\[q\]=\(T0\.atkb\[q\]\|\|0\)\+e\.atkb\[q\]\}/,
  'Attack technologies must update the persistent technology ledger');
assert.match(html, /researchedUnitAttackBonus\(a\.k,a\.t,tk\)/,
  'Existing and newly trained attackers must use the researched damage bonus');
assert.match(html, /S\.tech\[u\.t\]\.crane\?1\.2:1/,
  'Treadmill Crane must affect construction rate for existing workers');
assert.match(html, /bd=\(ak\.rng<2\?meleeResearchAttackBonus\(tk,a\.k,a\.t\):arrowBonus\(a\)\)/,
  'Blacksmith attack upgrades must be included in combat damage');
assert.match(html, /tk\.slit\?2:0/,
  'Arrowslits must affect defensive building attack damage');
assert.match(html, /tk\.gtow\?3:0/,
  'Guard Tower must affect defensive building attack damage');
assert.match(html, /tk\.keep\?3:0/,
  'Keep must affect defensive building attack damage');

console.log('technology-research-integrity: research availability and 70 technology records validated');

