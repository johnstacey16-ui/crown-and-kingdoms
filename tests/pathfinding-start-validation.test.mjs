import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../js/pathfinding.js', import.meta.url), 'utf8');
const W = 12, H = 12, count = W * H;
const S = { g: new Uint8Array(count), gt: new Uint8Array(count), wt: new Uint8Array(count), nd: new Array(count).fill(null) };
const PA = { v: 0, st: new Uint32Array(count), cl: new Uint32Array(count), g: new Float32Array(count), pr: new Int32Array(count) };
const D8 = [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
const context = { W, H, S, PA, D8, window: {} };
vm.createContext(context);
vm.runInContext(src, context);
const path = vm.runInContext('path', context);
const gp = vm.runInContext('gp', context);
const soldier = { x: 2.5, y: 2.5, t: 0, sh: false };
assert.ok(path(soldier, gp(8.5, 8.5, 0.6)), 'unblocked land route exists');
assert.equal(path(null, gp(8.5, 8.5, 0.6)), null, 'missing unit is rejected');
assert.equal(path(soldier, null), null, 'missing goal is rejected');
const badGoal = gp(8.5, 8.5, 0.6);
badGoal.hx = NaN;
assert.equal(path(soldier, badGoal), null, 'non-finite heuristic coordinates are rejected');
const badRadius = gp(8.5, 8.5, 0.6);
badRadius.hr = -1;
assert.equal(path(soldier, badRadius), null, 'negative heuristic radius is rejected');
const partialGoal = (x, y) => x === 8 && y === 8;
partialGoal.hx = 8.5;
assert.equal(path(soldier, partialGoal), null, 'incomplete heuristic coordinate pairs are rejected');
assert.equal(path({ ...soldier, x: NaN }, gp(8.5, 8.5, 0.6)), null, 'invalid unit position is rejected');
assert.equal(path({ ...soldier, x: -0.2 }, gp(8.5, 8.5, 0.6)), null, 'fractional negative coordinates are rejected');
assert.equal(path({ ...soldier, x: W + 0.1 }, gp(8.5, 8.5, 0.6)), null, 'fractional off-map coordinates are rejected');
S.g[2 * W + 2] = 1;
assert.equal(path(soldier, gp(8.5, 8.5, 0.6)), null, 'land unit cannot start inside blocked terrain');
S.g[2 * W + 2] = 0;
const ship = { ...soldier, sh: true };
assert.equal(path(ship, gp(8.5, 8.5, 0.6)), null, 'ship cannot start on dry land');
for (let y = 1; y <= 9; y++) for (let x = 1; x <= 9; x++) { S.wt[y * W + x] = 1; S.g[y * W + x] = 1; }
assert.ok(path(ship, gp(8.5, 8.5, 0.6)), 'ship can navigate connected water');
assert.equal(path(soldier, gp(8.5, 8.5, 0.6)), null, 'land unit cannot start in flooded terrain when blocked');
S.wt.fill(0); S.g.fill(0);
S.wt[2 * W + 2] = 2;
assert.ok(path(soldier, gp(8.5, 8.5, 0.6)), 'land unit can begin on shallow ford terrain');
assert.ok(path(ship, gp(8.5, 8.5, 0.6)) === null, 'ship on isolated shallow tile has no water route');
// Equal-cost detours must choose the same side across searches for replay stability.
S.wt.fill(0);
S.g[2 * W + 4] = 1;
const near = vm.runInContext('goalNear', context);
const band = near({x:7.5,y:2.5,s:0},1,.5);
assert.equal(band(7,2),false,'minimum range excludes the centre');
assert.equal(band(6,2),true,'outer boundary remains inclusive');
for(let i=0;i<3;i++){
 const route=path(soldier,band);
 assert.deepEqual(Array.from(route,point=>Array.from(point)),[[3.5,3.5],[4.5,3.5],[5.5,3.5],[6.5,2.5]]);
}
console.log('pathfinding-start-validation: passed');
