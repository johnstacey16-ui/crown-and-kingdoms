import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
function mission(i){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+`;startScenario(${i});globalThis.run=code=>eval(code)`,sandbox);
 return sandbox.run;
}
test('all twelve original ancient missions start in their exclusive ruleset with live unmet goals and valid raids',()=>{
 for(let i=28;i<40;i++){
  const r=mission(i);
  assert.ok(r('sameCivilizationRuleset(S.civ[0],S.civ[1])'));
  assert.equal(r('civilizationRuleset(S.civ[0])'),i<31||i>=37?'rome':'classical');
  assert.ok(r('CAMP[cmp.i].goals.every(g=>!g.ok())'));
  assert.ok(r('CAMP[cmp.i].ev.length>=4'));
  assert.ok(r("!S.us.some(u=>['hcan','cgal','bomb','houfnice'].includes(u.k))"));
  assert.equal(r("saveG(false,'ancient-opening')&&loadG(false,'ancient-opening')"),true);
  assert.equal(r('cmp.i'),i);
  if([29,30,32,33,35,39].includes(i))assert.ok(r("S.bs.some(b=>b.netId===cmp.d.ancientTargetId&&b.t===1&&b.hp>0)"));
 }
});
test('marked watch post cannot be substituted by another enemy Tower or generic enemy Town Centre defeat',()=>{
 const r=mission(29);
 r("globalThis.mark=S.bs.find(b=>b.netId===cmp.d.ancientTargetId);globalThis.decoy=addB(1,'tower',5,20,true);decoy.hp=0;cmp.t=4");
 assert.equal(r("CAMP[29].goals.find(g=>g.id==='target').ok()"),false);
 r('tcOf(1).hp=0;cmp.k=14;cmpTick(1/30)');
 assert.equal(r('S.over'),null);
 r('mark.hp=0');assert.equal(r("CAMP[29].goals.find(g=>g.id==='target').ok()"),true);
 assert.equal(r('S.over'),null);
 r('tcOf(0).hp=0;cmpTick(1/30)');assert.equal(r('S.over'),'lose');
});
test('Infantry stances and paid local doctrine count genuinely different new objective conditions',()=>{
 const r=mission(31);
 r("globalThis.site=S.bs.find(b=>b.t===0&&b.k==='castle'&&b.done);globalThis.tc=tcOf(0)");
 assert.equal(r("CAMP[31].goals.find(g=>g.id==='tech-persMilitaryTown').ok()"),false);
 assert.equal(r("research(tc,'persMilitaryTown')"),true);r("upB(tc,TE.persMilitaryTown.t+1)");
 assert.equal(r("CAMP[31].goals.find(g=>g.id==='tech-persMilitaryTown').ok()"),true);
 r("globalThis.i1=addU(0,'immortal',20,20);globalThis.i2=addU(0,'immortal',21,20);globalThis.i3=addU(0,'immortal',22,20);globalThis.i4=addU(0,'immortal',23,20)");
 assert.equal(r("CAMP[31].goals.find(g=>g.id==='unit-immortalBow').ok()"),false);
 assert.equal(r("orderImmortalMode([i3,i4],'bow',0)"),true);
 assert.equal(r("CAMP[31].goals.find(g=>g.id==='unit-immortalBow').ok()"),true);
 r("i4.hp=0;cmp.k=14;cmpTick(1/30)");
 assert.equal(r("CAMP[31].goals.find(g=>g.id==='unit-immortalBow').ok()"),false);
});
