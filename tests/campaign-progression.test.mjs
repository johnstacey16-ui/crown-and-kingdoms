import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

// Assert against the same HTML-ordered browser module graph used by production.
const html=loadCoreGameSource({includeUI:true});

test('timed raids safely stop after the enemy Town Centre is destroyed', () => {
  const raidStart = html.indexOf('function raid(');
  const raidEnd = html.indexOf('\nconst CAMP=', raidStart);
  const raid = html.slice(raidStart, raidEnd);
  assert.ok(raidStart >= 0 && raidEnd > raidStart, 'The campaign raid helper must remain identifiable');
  assert.match(raid, /const e=tcOf\(1\);if\(!e\|\|!Number\.isInteger\(n\)\|\|n<=0\|\|!Array\.isArray\(ks\)\|\|!ks\.length\)return;const tg=/,
    'The raid helper must return before using the enemy Town Centre position');
});

test('campaign arcs define the actual mission progression order', () => {
  const arcOrder = html.match(/const CAMP_ARCS=\[([^;]+)\];/)?.[1];
  assert.ok(arcOrder, 'The named campaign arcs must remain identifiable');
  const ids = [...arcOrder.matchAll(/ids:\[([0-9,]+)\]/g)]
    .flatMap((match) => match[1].split(',').map(Number));
  assert.deepEqual(ids, [0, 1, 2, 3, 4, 5, 8, 6, 7, 9, 10, 11, 12, 13, 14, 15, 18, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
    'Natural mission progression must follow the displayed arc sequence, not raw array order');
  assert.equal(new Set(ids).size, 40, 'Each of the 40 missions must occur once in the progression');
});

test('mission completion follows the next item in the campaign arc', () => {
  assert.match(html,
    /function nextCampaignMission\(i\)\{const arc=CAMP_ARCS\.find\(a=>a\.ids\.includes\(i\)\);if\(!arc\)return null;const p=arc\.ids\.indexOf\(i\);return p>=0&&p<arc\.ids\.length-1\?arc\.ids\[p\+1\]:null\}/,
    'The next mission must come from the declared campaign arc order');
  assert.match(html,
    /function endA\(\)\{if\(!cmp\)\{start\(\);return\}if\(S\.over==='win'\)\{const next=nextCampaignMission\(cmp\.i\);if\(next!==null\)\{bi=next;mode='brief'\}else\{mode='camp';ci=0\}\}else startScenario\(cmp\.i\)\}/,
    'Winning should open the next mission briefing, or return to the campaign list after the final mission');
  const endA = html.slice(html.indexOf('function endA()'), html.indexOf('function endB()'));
  assert.ok(endA.startsWith('function endA()'), 'The mission end handler must remain identifiable');
  assert.doesNotMatch(endA, /CAMP\[cmp\.i\+1\]/,
    'Mission completion must not advance by raw campaign-array index');
});

test('campaign-list lock rules use the filtered previous mission in the same arc', () => {
  assert.match(html,
    /const CAMP_ARCS=\[\{n:'The Crown of Ashford',ids:\[0,1,2,3,4,5,8\]\},\{n:'Frontier Wars',ids:\[6,7\]\},\{n:'The Royal Campaign',ids:\[9,10,11\]\},\{n:'Coastal War',ids:\[12,13,14\]\},\{n:'Northern March',ids:\[15,18\]\},\{n:'The Causeway Campaign',ids:\[16,17\]\},\{n:'The Southern Frontier',ids:\[19,20,21\]\},\{n:'The Northern Seas',ids:\[22,23,24\]\},\{n:'The River Kingdoms',ids:\[25,26,27\]\},\{n:'The Antiquity Roads',ids:\[28,29,30\]\},\{n:'The Classical Charters',ids:\[31,32,33\]\},\{n:'The Classical Frontiers',ids:\[34,35,36\]\},\{n:'The Antiquity Strongholds',ids:\[37,38,39\]\}\]/,
    'Arc groupings must remain explicit and consistent');
  assert.match(html,
    /locked=j>0&&!done\[ids\[j-1\]\]/,
    'Unlocking must use the previous valid mission in the displayed arc');
  assert.match(html,
    /ids=arc\.ids\.filter\(i=>Number\.isInteger\(i\)&&CAMP\[i\]&&typeof CAMP\[i\]\.t==='string'\)/,
    'Invalid or missing mission entries must be filtered before drawing or unlocking');
});

test('destroy-castle objectives ignore destroyed castle records', () => {
  const castleGoals = html.split('\n').filter(line => /t:'(?:Destroy the enemy Castle|Destroy Tidewatch Castle)'/.test(line));
  assert.equal(castleGoals.length, 7, 'All seven castle-destruction objectives must remain covered');
  for (const goal of castleGoals) {
    assert.match(goal, /b\.hp>0/, 'A castle with zero health must count as destroyed even if its record remains in S.bs');
  }
});

test('multi-objective naval campaigns cannot bypass remaining objectives on Town Centre destruction', () => {
  assert.doesNotMatch(html, /tcw:1/,
    'Campaign Town Centre destruction must be evaluated by cmpTick alongside the mission\'s other objectives, not force an immediate win');
  const tickStart = html.indexOf('function cmpTick(');
  const tickEnd = html.indexOf('\nfunction endA()', tickStart);
  const tick = html.slice(tickStart, tickEnd);
  assert.match(tick, /if\(all\)\{S\.over='win';mode='end';campMark\(cmp\.i\)/,
    'Campaign victory must wait until every listed objective has completed');
});

test('destroyed Town Centres no longer block campaign objectives or timed-raid shutdown', () => {
  assert.match(html, /const tcOf=t=>S\.bs\.find\(b=>b\.t===t&&b\.k==='tc'&&b\.hp>0\)/,
    'Campaign Town Centre lookup must ignore retained zero-health building records');
  assert.match(html, /function raid\(n,ks,msg(?:,priority)?\)\{const e=tcOf\(1\);if\(!e\|\|!Number\.isInteger\(n\)\|\|n<=0\|\|!Array\.isArray\(ks\)\|\|!ks\.length\)return;/,
    'Timed raids must stop once the enemy Town Centre has no remaining health');
});


test('leaving campaign restores every pre-campaign setup option', () => {
  assert.match(html,
    /function restoreCampaignPrefs\(\)\{if\(PRF\)\{\(\{civ,msz,mt,mapLayout,diff,aip,vm,scoreLimit\}=PRF\);PRF=null\}\}/,
    'Leaving campaign must restore civilisation, map, difficulty, AI, victory mode and score duration');
  assert.match(html,
    /function leaveCampaign\(\)\{restoreCampaignPrefs\(\);cmp=null;seedOv=null;aiCiv=-1;mode='title'\}/,
    'Campaign exit must clear campaign state and restore normal title-menu mode');
  assert.match(html,
    /\{n:'Back',a:\(\)=>\{leaveCampaign\(\)\}\}/,
    'The campaign list Back action must use the shared exit handler');
  assert.match(html,
    /function campCtl\(\)\{\s*if\(E\[1\]\|\|E\[9\]\)\{leaveCampaign\(\);return\}/,
    'B and Menu/Start must both use the shared campaign exit handler');
  assert.match(html,
    /function endB\(\)\{if\(cmp\)\{if\(S\.over==='win'&&nextCampaignMission\(cmp\.i\)===null\)\{leaveCampaign\(\)\}else\{mode='camp';ci=0\}\}else leaveCampaign\(\)\}/,
    'Leaving the final mission results screen must restore the saved setup');
});


test('Last Crown does not treat a safely garrisoned King as defeated', () => {
  assert.match(html,
    /if\(cmp\.i===5&&!S\.us\.some\(u=>u&&u\.t===0&&u\.k==='king'&&u\.hp>0\)\)\{endGame\('lose','Your King has fallen'\);return\}/,
    'The King remains alive while garrisoned; only a dead or missing King loses the mission');
  const kingCheck = html.slice(html.indexOf('if(cmp.i===5'), html.indexOf('cmp.t+=dt', html.indexOf('if(cmp.i===5')));
  assert.doesNotMatch(kingCheck, /!u\.ld/,
    'Garrison state must not be mistaken for death');
});


test('campaign naval raids use distinct navigable positions and safe targeting', () => {
 assert.match(html,/function raidShipPositions\(e,count,t=1\)/);
 assert.match(html,/occupied\.has\(i\)/);
 assert.match(html,/spots\.slice\(0,count\)/);
 assert.match(html,/if\(!p\|\|!U\[k\]\)continue/);
 assert.match(html,/if\(!u\)continue/);
});
