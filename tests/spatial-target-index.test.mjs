import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const simulation = readFileSync(new URL('../js/simulation-combat-bonuses.js', import.meta.url), 'utf8');
const unitTick = readFileSync(new URL('../js/simulation.js', import.meta.url), 'utf8');

test('hostile-unit target search uses a per-step spatial index rather than scanning the full army per query', () => {
  assert.match(simulation, /const FOE_CELL=8,FOE_BUCKETS=new Map\(\)/);
  assert.match(simulation, /function rebuildFoeGrid\(\)\{[\s\S]*?FOE_BUCKETS\.set\(key,bin\)/);
  assert.match(simulation, /function nearestFoeUnit\(u,r\)\{[\s\S]*?FOE_BUCKETS\.get\(foeCellKey\(cx,cy\)\)/);
  const start = simulation.indexOf('function foe(u,r,building){');
  const end = simulation.length;
  assert.ok(start >= 0 && end > start);
  const foe = simulation.slice(start, end);
  assert.match(foe, /b=nearestFoeUnit\(u,r\);if\(b\)return b/);
  assert.doesNotMatch(foe, /for\(const e of S\.us\)/);
  assert.match(unitTick, /function step\(dt\)\{\s*foeGridDirty=true;\s*S\.t\+=dt;/);
});

test('indexed targeting preserves hostility, death/load filters, strict range and stable ties', () => {
  const S = { us: [
    {t:1,x:8.5,y:8,hp:10}, // lower array index, but later spatial bucket
    {t:1,x:7.5,y:8,hp:10},
    {t:0,x:8,y:8,hp:10},
    {t:1,x:8,y:8,hp:0},
    {t:1,x:8,y:8,hp:10,ld:{}},
    {t:1,x:NaN,y:8,hp:10},
  ] };
  const source = simulation.slice(simulation.indexOf('const FOE_CELL='), simulation.indexOf('function foe('));
  const ctx = vm.createContext({S,W:24,H:24,isHostile:(a,b)=>a!==b});
  const nearest = vm.runInContext(source + ';nearestFoeUnit', ctx);
  const probe = {t:0,x:8,y:8};
  assert.equal(nearest(probe,1),S.us[0]);
  assert.equal(nearest(probe,.5),null,'range boundary is exclusive');
  S.us[0].hp=0;
  assert.equal(nearest(probe,1),S.us[1],'death after indexing is respected');
  S.us[1].ld={};
  assert.equal(nearest(probe,1),null,'garrison after indexing is respected');
});


test('target grid uses distinct integer keys across map edges without wrapping outliers', () => {
  const source = simulation.slice(simulation.indexOf('const FOE_CELL='), simulation.indexOf('function foe('));
  const key = vm.runInNewContext(source + ';foeCellKey');
  const keys = new Set();
  for (let y=-4; y<=64; y++) for (let x=-4; x<=64; x++) {
    const k = key(x,y);
    assert.ok(Number.isInteger(k));
    assert.ok(!keys.has(k));
    keys.add(k);
  }
  assert.notEqual(key(65535,0),key(-1,0));
  assert.notEqual(key(0,65536),key(0,0));
});

test('tower skips distant diplomacy checks and preserves dead zone and first tie', () => {
  const tower={k:'tower',t:0,x:9,y:9,s:2}, shooter={x:10,y:10};
  const unit=(x,t=1)=>({x,y:10,hp:10,t});
  const S={tech:[{}],us:[unit(15),unit(11),unit(12,0),unit(13),unit(7),unit(14)]};
  const source=simulation.slice(simulation.indexOf('function defenceTarget'),simulation.indexOf('function nearestFoeUnit'));
  let checks=0;
  const select=vm.runInNewContext(source+';defenceTarget',{S,isHostile:(a,b)=>{checks++;return a!==b}});
  assert.equal(select(tower,shooter,5),S.us[3]);
  assert.equal(checks,3);
  assert.equal(select(tower,shooter,3),null);
  S.tech[0].murderHoles=true;
  assert.equal(select(tower,shooter,3),S.us[1]);
});
