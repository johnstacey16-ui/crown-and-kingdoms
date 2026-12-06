import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../js/save.js', import.meta.url), 'utf8');
const a = src.indexOf('function validSavedRally(');
const b = src.indexOf('\nfunction validSavedPath(', a);
assert.ok(a >= 0 && b > a, 'saved rally validation exists');
const valid = vm.runInNewContext(src.slice(a, b) + '\nvalidSavedRally');
assert.ok(valid({}, 24), 'legacy missing rally is accepted');
assert.ok(valid({ rally: null }, 24), 'unassigned rally is accepted');
assert.ok(valid({ rally: { x: 4.5, y: 7.5 } }, 24), 'valid rally is accepted');
for (const rally of [{ x: -1, y: 4 }, { x: 24, y: 2 }, { x: 1, y: Infinity }, { x: NaN, y: 3 }, { x: 1 }, [], '4,5']) {
  assert.equal(Boolean(valid({ rally }, 24)), false, 'invalid rally rejected: ' + JSON.stringify(rally));
}
const buildings = [{ k: 'dock', t: 1 }, { k: 'market', t: 1 }, { k: 'dock', t: 0 }];
const tradeRally = t => ({ k: 'dock', t: 0, rally: { x: 4.5, y: 7.5, t, merchantOnly: true } });
assert.ok(valid(tradeRally('b0'), 24, buildings), 'matching foreign depot is accepted');
assert.ok(valid(tradeRally(null), 24, buildings), 'destroyed trade target stays a merchant-only rally');
for (const target of ['b1', 'b2', 'b9', 'n0', 'u0']) {
  assert.equal(valid(tradeRally(target), 24, buildings), false, 'invalid trade target rejected: ' + target);
}
assert.ok(src.includes('validSavedRally(b,j.sz,j.bs)'), 'save loader uses rally validator');
assert.ok(src.includes('t:rf(b.rally.t)'), 'save serializes resource rally reference');
assert.ok(src.includes('refOK(b.rally&&b.rally.t,counts)'), 'load validates rally target references');
assert.ok(src.includes('b.rally.t=r2(b.rally.t)'), 'load resolves rally target to live resource or building');
console.log('save-rally-validation: passed');
