import {planTraining} from './helpers/ai-training.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ai = readFileSync(new URL('../js/ai-production.js', import.meta.url), 'utf8')+'\n'+
 readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8');
const policy = readFileSync(new URL('../js/ai-policy.js', import.meta.url), 'utf8');
const maritime = readFileSync(new URL('../js/ai-maritime.js', import.meta.url), 'utf8');
assert.match(maritime, /underFire=S\.us\.some\(e=>e&&Number\.isInteger\(e\.t\)&&isHostile\(t,e\.t\)&&e\.hp>0&&U\[e\.k\]\?\.sh&&Math\.hypot\(e\.x-target\.x,e\.y-target\.y\)<10\)/,
  'the extracted fleet-repair policy must skip null or malformed hostile unit records');
assert.match(ai, /aiManageFleetRepairs\(t,my\)/,
  'the main AI orchestration must call the dedicated fleet-repair policy');
assert.match(policy, /if\(!e\.ld&&e\.k!=='fish'\)hostileShips\.push\(e\)/,
  'Naval target selection must ignore garrisoned hostile ships');
assert.match(policy, /if\(!e\.ld&&e\.k!=='fish'&&e\.k!=='trn'&&e\.k!=='cog'&&U\[e\.k\]\.dmg>=4\)humanShips\.push\(e\)/,
  'AI naval threat assessment must ignore fishing ships, transports and trade cogs');
assert.match(policy, /if\(k==='navalHull'&&humanShips\.length\)score\+=95/);
assert.match(maritime, /for\(const ship of my\.filter\(u=>u&&U\[u\.k\]\?\.sh&&!\['fish','trn','cog','demo'\]\.includes\(u\.k\)&&U\[u\.k\]\.dmg>=4&&!u\.ld&&u\.hp>0&&u\.hp\/mhp\(u\)<\.32&&\(u\.o==='a'\|\|u\.o==='i'\|\|\(u\.o==='m'&&u\.tg\)\)\)\)/,
  'wounded non-suicide combat warships must retreat while Demolition Ships retain their attack runs');
assert.match(ai, /aiDisengageDamagedWarships\(my,hostileFleet\)/,
  'AI calls the shared damaged-warship escape policy');
assert.match(ai, /aiAssignWarshipTargets\(t,tc,galleys,hostileShips\)/,
  'the orchestration invokes the dedicated target selection policy');
assert.match(maritime, /focusCounts=new Map\(\);for\(const u of galleys\)if\(u\.o==='a'&&u\.tg\)focusCounts\.set\(u\.tg,\(focusCounts\.get\(u\.tg\)\|\|0\)\+1\);for\(const ship of galleys\.filter\(u=>\(u\.o==='i'\|\|\(u\.o==='m'&&!u\.tg\)\|\|\(u\.o==='a'&&\(!u\.tg\|\|u\.tg\.hp<=0\|\|u\.tg\.ld\|\|!isHostile\(t,u\.tg\.t\)\)\)\)/,
  'naval focus-fire counts must be built once before ship target scoring');
assert.match(maritime, /focusCounts\.set\(enemy,\(focusCounts\.get\(enemy\)\|\|0\)\+1\);continue/,
  'each ship assignment must update focus-fire counts for following ships');
assert.match(policy, /if\(k==='navalAtk'&&humanShips\.length\)score\+=105/,
  'AI must value naval attack research against any confirmed enemy combat-ship class');
const dock={site:'dock',options:['gal','longship'],ships:['fire']};
assert.deepEqual(planTraining(dock),{orders:['longship'],draws:0});
assert.deepEqual(planTraining({...dock,ships:['gal']}),{orders:['gal'],draws:0});

for(const [threat,minimum,units] of [
 ['humanCav',2,['spear','camel']],['humanRanged',3,['skirm','knight','cata']],
 ['humanSiege',1,['knight','mil','scout']],['humanInf',4,['slinger','mang','scor','arc']]
]){
 for(const unit of units){
  const options=['vil',unit];
  assert.deepEqual(planTraining({options,composition:{[threat]:minimum}}),
   {orders:[unit],draws:0},unit);
  assert.deepEqual(planTraining({options,composition:{[threat]:minimum-1}}),
   {orders:['vil'],draws:1},unit+' below threshold');
 }
}
const mixed={options:['skirm','spear'],composition:{humanCav:5,humanRanged:4}};
assert.deepEqual(planTraining(mixed).orders,['spear']);
assert.deepEqual(planTraining({...mixed,owned:['camel']}).orders,['skirm'],
 'existing counters reduce the score of the whole group');

console.log('ai-naval-threats: economic and transport ships do not trigger combat counter-priorities');
