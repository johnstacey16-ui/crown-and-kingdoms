import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
function fixture(id=62,rival=63,age=3){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+`;civ=${id};aiCiv=${rival};kingdoms=2;startAge=${age};startRes=5;seedOv=963;start();globalThis.run=code=>eval(code)`,sandbox);return sandbox.run;
}
test('Ancient Granary and Storage Pit accept different real cargo types, and foreign sites remain unavailable',()=>{
 const r=fixture();
 r("globalThis.v=addU(0,'vil',20,20);globalThis.gr=addB(0,'mill',21,20,true);globalThis.pit=addB(0,'lumber',25,20,true);globalThis.home=tcOf(0);globalThis.dock=addB(0,'dock',28,20,true)");
 assert.equal(r("populationSupportLabel('mill',0)"),'Granary');assert.equal(r("populationSupportLabel('lumber',0)"),'Storage Pit');assert.equal(r("populationSupportLabel('monastery',0)"),'Temple');
 assert.equal(r("civilizationBuildingAllowed('mine',0)||civilizationBuildingAllowed('smith',0)"),false);
 for(const [kind,site,tag] of [['w','pit',null],['s','pit',null],['g','pit',null],['f','gr','granary'],['f','pit','hunt'],['f','dock','fish']]){
  r(`v.ct='${kind}';v.car=7;v.romeFoodKind=${JSON.stringify(tag)};if(v.romeFoodKind===null)delete v.romeFoodKind`);
  assert.ok(r(`dropoffCompatible(v,${site})`));assert.ok(r('dropoffCompatible(v,home)'));
  if(tag==='hunt')assert.equal(r('dropoffCompatible(v,gr)||dropoffCompatible(v,dock)'),false);
  if(tag==='granary')assert.equal(r('dropoffCompatible(v,pit)||dropoffCompatible(v,dock)'),false);
 }
 r("v.ct='f';v.car=7;v.romeFoodKind='hunt';globalThis.berry={k:'f',x:18,y:18,amt:100};orderResourceWork(v,berry)");
 assert.equal(r('v.ret'),1);assert.equal(r('v.romeFoodKind'),'hunt');assert.equal(r('dropoffCompatible(v,gr)'),false);
 // Keep a real saved resource reference, then verify the carried source survives.
 r("v.tg=null;v.p=[];v.dropKey='';v.dropRetry=0");
 assert.equal(r("saveG(false,'rome-cargo')&&loadG(false,'rome-cargo')"),true);
 assert.equal(r("S.us.find(u=>u.netId===v.netId).romeFoodKind"),'hunt');
});
test('Market owns economic research, Storage Pit owns combat stats, and Wheel payments cannot be issued from the wrong site',()=>{
 const r=fixture(68,63);
 r("globalThis.tc=tcOf(0);globalThis.market=addB(0,'market',14,50,true);globalThis.pit=addB(0,'lumber',20,50,true);globalThis.bar=addB(0,'bar',24,50,true);globalThis.worker=addU(0,'vil',22,20);globalThis.sling=addU(0,'rorSlinger',23,20);globalThis.wood={k:'w'};globalThis.stone={k:'s'};globalThis.bow=addU(0,'rorBow',23,21)");
 assert.equal(r("rsOf(tc).includes('wheel')"),false);assert.ok(r("rsOf(market).includes('wheel')&&rsOf(pit).includes('forging')"));
 assert.equal(r("research(tc,'wheel')"),false);assert.equal(r("research(pit,'rorWoodworking')"),false);
 assert.equal(r("research(market,'rorWoodworking')"),true);r("upB(market,TE.rorWoodworking.t+1)");
 assert.equal(r("S.tech[0].atkb.rorBow"),1);assert.ok(r("Math.abs(gm(worker,wood)-1.1)<1e-8"));
 r("worker.tg=wood");assert.equal(r('gatherCapacity(worker)'),12);
 assert.equal(r("research(market,'rorStoneMining')"),true);r("upB(market,TE.rorStoneMining.t+1)");
 assert.equal(r("S.tech[0].atkb.rorSlinger"),1);assert.ok(r("Math.abs(gm(worker,stone)-1.15)<1e-8"));
 assert.equal(r("research(market,'rorSiegecraft')"),true);r("upB(market,TE.rorSiegecraft.t+1)");
 assert.equal(r("S.tech[0].atkb.rorSlinger"),3);assert.equal(r('attackRange(sling)'),5);
 assert.equal(r("research(market,'wheel')"),true);r("upB(market,TE.wheel.t/2+1)");
 assert.equal(r("romeResearchName('wheel',0)"),'Wheel');assert.ok(r("S.tech[0].wheel"));
 assert.equal(r("train(bar,'rorSlinger')"),false,'population reservation still applies');
 r("addB(0,'house',30,50,true);addB(0,'house',33,50,true)");assert.equal(r("train(bar,'rorSlinger')"),true);
});
test('Granary wall and tower research actually gate legal construction, improve existing structures and change tower fire',()=>{
 const r=fixture(62,63);
 r("globalThis.gr=addB(0,'mill',20,50,true)");
 assert.equal(r("buildingUnlock('tower',0).state"),'locked');assert.equal(r("buildingUnlock('wall',0).state"),'locked');
 assert.equal(r("research(gr,'rorSmallWalls')"),true);r("upB(gr,TE.rorSmallWalls.t+1)");
 assert.equal(r("buildingUnlock('wall',0).state"),'available');assert.equal(r("buildingUnlock('gate',0).state"),'available');
 assert.equal(r("research(gr,'rorWatchTower')"),true);r("upB(gr,TE.rorWatchTower.t+1)");
 assert.equal(r("buildingUnlock('tower',0).state"),'available');
 r("globalThis.wall=addB(0,'wall',25,54,true);wall.hp-=30;globalThis.tower=addB(0,'tower',24,50,true);tower.hp-=40");
 const base=r('tower.mh'),wbase=r('wall.mh');
 for(const k of ['rorMediumWalls','rorFortifiedWalls','rorSentryTower','rorGuardTower','rorBallistaTower']){
  assert.equal(r(`research(gr,'${k}')`),true);r(`upB(gr,TE['${k}'].t+1)`);
 }
 assert.equal(r('wall.mh'),wbase*2);assert.equal(r('wall.mh-wall.hp'),30);assert.equal(r('tower.mh'),Math.round(base*1.65));assert.equal(r('tower.mh-tower.hp'),40);
 assert.equal(r("populationSupportLabel('tower',0)"),'Ballista Tower');assert.equal(r("attackRange({k:'tw',t:0})"),10);
 r("globalThis.target=addU(1,'rorCavalry',24,25);globalThis.before=target.hp;dmgT({k:'tw',t:0,x:20,y:25},target)");
 assert.ok(r('before-target.hp>=15'));assert.equal(r("saveG(false,'rome-fort')&&loadG(false,'rome-fort')"),true);
});
test('Ancient farm technologies extend a harvested field instead of replenishing its already eaten food',()=>{
 const r=fixture(71,63);
 r("globalThis.market=addB(0,'market',20,50,true);globalThis.field=plantFarm(0,30,45);globalThis.before=field.amt;field.amt-=20");
 for(const k of ['rorDomestication','rorPlow','rorIrrigation']){assert.equal(r(`research(market,'${k}')`),true);r(`upB(market,TE['${k}'].t+1)`);}
 assert.equal(r('field.amt'),r('before')-20+50+75+100);
});
