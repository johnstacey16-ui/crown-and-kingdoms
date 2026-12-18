import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {coreGameScriptPaths} from '../scripts/runtime-sources.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const checker = readFileSync(new URL('../scripts/check-game.mjs', import.meta.url), 'utf8');
const entities = readFileSync(new URL('../js/entities.js', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../engine.js', import.meta.url), 'utf8');
const simulationSmoke = readFileSync(new URL('./simulation-smoke.test.mjs', import.meta.url), 'utf8');

test('world entity factory functions have one owner outside engine orchestration', () => {
  for (const name of ['addN', 'addB', 'addU']) {
    assert.equal((entities.match(new RegExp('function ' + name + '\\s*\\(', 'g')) || []).length, 1,
      name + ' must be declared exactly once in js/entities.js');
    assert.equal((engine.match(new RegExp('function ' + name + '\\s*\\(', 'g')) || []).length, 0,
      name + ' must not remain in engine.js');
  }
});

test('entity factories retain placement checks, technology-derived health, and villager automation hookup', () => {
  assert.match(entities, /if\(x<1\|\|y<1\|\|x>=W-1\|\|y>=H-1\)return null/);
  assert.match(entities, /if\(S\.g\[y\*W\+x\]\|\|S\.wt\[y\*W\+x\]\)return null/);
  assert.match(entities, /S\.tech\[t\]\.mas\?buildingMasonryMultiplier\(k\):1/);
  assert.match(entities, /S\.tech\[t\]\.bz\?\(11\+S\.age\[t\]\)\/10:1/);
  assert.match(entities, /if\(k==='vil'&&t===0&&S\.vp&&S\.vp\.enabled\)assignAutoVillager\(u\)/);
});

test('entity module dependency order and offline cache are maintained', () => {
  const kingdom = html.indexOf('./js/kingdom.js');
  const entitiesAt = html.indexOf('./js/entities.js');
  const campaign = html.indexOf('./js/campaign.js');
  const engineAt = html.indexOf('./engine.js');
  assert.ok(kingdom >= 0 && entitiesAt > kingdom && campaign > entitiesAt && engineAt > campaign,
    'entities must load after kingdom helpers and before campaign/game startup');
  assert.ok(sw.includes("'./js/entities.js'"), 'offline cache must include entities.js');
  assert.match(checker,/for \(const \{path,source:code\} of scripts\) new vm\.Script\(code/,
    'Syntax checker must parse the actual browser script list');
  const production=coreGameScriptPaths(html);
  assert.ok(production.indexOf('./js/kingdom.js')<production.indexOf('./js/entities.js') &&
    production.indexOf('./js/entities.js')<production.indexOf('./js/campaign.js'),
    'Entity factories must retain their production dependency order');
  assert.ok(simulationSmoke.includes("from './helpers/headless-game.mjs'") &&
    simulationSmoke.includes('headlessGame()') &&
    readFileSync(new URL('./helpers/headless-game.mjs',import.meta.url),'utf8').includes('loadCoreGameSource()'),
    'Simulation smoke tests must use the actual browser game-script roster');

});
