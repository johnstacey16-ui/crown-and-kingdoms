import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {browserScriptPaths,coreGameScriptPaths} from '../scripts/runtime-sources.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const policy=read('js/ai-policy.js'),economy=read('js/ai-economy.js'),defence=read('js/ai-defence.js'),maritime=read('js/ai-maritime.js'),offence=read('js/ai-offence.js'),construction=read('js/ai-construction.js'),production=read('js/ai-production.js'),ai=read('js/ai.js');

test('AI decision helpers have exactly one dedicated owner',()=>{
 for(const fn of ['aiCanResearchWhileSaving','aiQueuedUnits',
  'aiAvailableBuilder','aiBuilderCandidates','aiReachableBuilder',
  'aiSavingAgeFood','aiTownTechReady','aiDockWaterReach',
  'aiScoutIdleUnits','aiClassifyHostileForces','aiTechnologyPriority']){
  assert.match(policy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 for(const fn of ["aiRebal","aiShareResources","aiRepairImportantBuildings","aiAssignIdleVillagers","aiManageMarketTrade"]){
  assert.match(economy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(policy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(defence,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 for(const fn of ["aiBaseDefenceThreat","aiRetreat","aiEvacuateVillagers","aiDefendTownCentre","aiRelieveAlliedBases","aiDefendEconomicSites"]){
  assert.match(defence,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(policy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(maritime,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 for(const fn of ["aiTradeEscorts","aiManageFishingShips","aiManageFleetRepairs","aiDisengageDamagedWarships","aiAssignWarshipTargets"]){
  assert.match(maritime,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(policy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(offence,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 for(const fn of ['aiSiegeTarget','aiOpeningWaveNeed','aiResumeIdleWave','aiAdvanceStagedWave','aiManageEconomicRaids','aiLaunchOffensiveWave','aiRememberEnemySites','aiMaintainAttackWave']){
  assert.match(offence,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(policy,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 assert.match(construction,/function aiBuild\(/);
 assert.match(production,/aiCanResearchWhileSaving\(/);
 assert.match(production,/aiQueuedUnits\(/);
 assert.match(construction,/aiDockWaterReach\(/);
 assert.match(ai,/aiRebal\(/);
 assert.match(offence,/aiOpeningWaveNeed\(/);
 assert.match(ai,/aiResumeIdleWave\(/);
 assert.match(ai,/aiShareResources\(t,A,R\)/);
 assert.match(ai,/aiTradeEscorts\(A,my,arm,galleys,hostileFleet,humanArmy\)/);
 assert.match(ai,/aiManageFishingShips\(fish,hostileFleet,R\)/);
 assert.match(ai,/aiManageFleetRepairs\(t,my\)/);
 assert.match(ai,/aiDisengageDamagedWarships\(my,hostileFleet\)/);
 assert.match(ai,/aiScoutIdleUnits\(scouts\)/);
 assert.match(ai,/aiAssignWarshipTargets\(t,tc,galleys,hostileShips\)/);
 assert.match(ai,/aiClassifyHostileForces\(t\)/);
 assert.match(production,/aiTechnologyPriority\(k,techContext\)/);
 assert.match(ai,/aiRepairImportantBuildings\(t,A,bl,vil\)/);
 assert.match(ai,/aiAssignIdleVillagers\(t,vil,bl,arm,tc,R,cnt\)/);
 assert.match(ai,/aiEvacuateVillagers\(vil,bl,nearbyRaiders\)/);
 assert.match(ai,/aiDefendTownCentre\(A,tc,arm,vil,my,nearbyRaiders\)/);
 assert.match(ai,/aiRelieveAlliedBases\(t,A,arm,nearbyRaiders\)/);
 assert.match(ai,/aiDefendEconomicSites\(t,A,arm,bl,nearbyRaiders\)/);
 assert.match(ai,/aiRememberEnemySites\(t,A,my\)/);
 assert.match(ai,/aiMaintainAttackWave\(A,tc,diff\)/);
 assert.match(ai,/aiManageMarketTrade\(t,A,bl,R\)/);
 assert.match(ai,/aiAdvanceStagedWave\(t,A,tc\)/);
 assert.match(ai,/aiManageEconomicRaids\(t,A,arm,tc,diff,aip\)/);
 assert.match(ai,/aiLaunchOffensiveWave\(t,A,arm,tc,diff,aip,vm\)/);
 assert.doesNotMatch(ai,/function aiResumeIdleWave\(/);
 assert.doesNotThrow(()=>new vm.Script(policy));
 assert.doesNotThrow(()=>new vm.Script(economy));
 assert.doesNotThrow(()=>new vm.Script(defence));
 assert.doesNotThrow(()=>new vm.Script(maritime));
 assert.doesNotThrow(()=>new vm.Script(offence));
 assert.doesNotThrow(()=>new vm.Script(construction));
 assert.doesNotThrow(()=>new vm.Script(production));
 for(const fn of ['aiPlanMilitaryTraining','aiPlanResearch','aiTownCentreLimit','aiTrainTownVillagers']){
  assert.match(production,new RegExp('function '+fn+'\\('));
  assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 }
 for(const fn of ['aiBuild','aiWall','aiDock','aiNear'])assert.doesNotMatch(ai,new RegExp('function '+fn+'\\('));
 assert.doesNotThrow(()=>new vm.Script(ai));
});
test('AI policy precedes AI loop after simulation across production and offline bundles',()=>{
 const html=read('index.html'),sw=read('sw.js');
 for(const scripts of [browserScriptPaths(html),coreGameScriptPaths(html),
  coreGameScriptPaths(html,{includeUI:false,includeAssets:false})]){
  const i=scripts.indexOf('./js/simulation.js');
  assert.deepEqual(scripts.slice(i,i+11),['./js/simulation.js','./js/simulation-unit-behaviour.js','./js/simulation-separation.js','./js/ai-policy.js','./js/ai-economy.js','./js/ai-defence.js','./js/ai-maritime.js','./js/ai-offence.js','./js/ai-construction.js','./js/ai-production.js','./js/ai.js']);
 }
 assert.ok(sw.includes("'./js/ai-policy.js'"));
 assert.ok(sw.includes("'./js/ai-economy.js'"));
 assert.ok(sw.includes("'./js/ai-defence.js'"));
 assert.ok(sw.includes("'./js/ai-maritime.js'"));
 assert.ok(sw.includes("'./js/ai-offence.js'"));
 assert.ok(sw.includes("'./js/ai-construction.js'"));
 assert.ok(sw.includes("'./js/ai-production.js'"));
 const browser=browserScriptPaths(html),core=coreGameScriptPaths(html);
 assert.deepEqual(core,browser.slice(browser.indexOf('./js/config.js'),browser.indexOf('./engine.js')+1),
  'AI must participate in the same ordered browser/core script span');
});
test('AI queue and age-saving helpers execute without game state',()=>{
 const ctx={};vm.createContext(ctx);
 vm.runInContext(policy+'\n;globalThis.units=aiQueuedUnits;globalThis.canSave=aiCanResearchWhileSaving;',ctx);
 assert.equal(ctx.units([{hp:100,q:[{k:'gal'},{k:'fish'},{k:'gal'}]},{hp:0,q:[{k:'gal'}]}],'gal'),2);
 assert.equal(ctx.canSave({f:850,g:250},{f:30,g:20},{f:800,g:200}),true);
 assert.equal(ctx.canSave({f:810,g:250},{f:30,g:20},{f:800,g:200}),false);
});

function escortFixture(){
 const S={t:100};
 const U={mil:{dmg:4},knight:{dmg:9},cart:{dmg:0},cog:{sh:1,dmg:0},gal:{sh:1,dmg:8},fish:{sh:1,dmg:0}};
 let pathAllowed=true;
 const ctx=vm.createContext({
  S,U,
  mhp:()=>100,
  goalNear:(target)=>target,
  path:()=>pathAllowed?[{x:5,y:5}]:null,
 });
 vm.runInContext(policy+'\n'+maritime+"\n;globalThis.assign=aiTradeEscorts;",ctx);
 const merchant=(k,x=10,y=10)=>({k,x,y,t:1,hp:100,o:'m',p:[],rp:0,tradeEscortUntil:0});
 const guard=(k,x=12,y=12)=>({k,x,y,t:1,hp:85,o:'i',p:[],rp:0,tradeEscortUntil:0});
 const enemy=(k,x=13,y=12)=>({k,x,y,t:0,hp:100});
 return {S,assign:(A,my,arm,galleys,naval,land)=>ctx.assign(A,my,arm,galleys,naval,land),
  merchant,guard,enemy,disablePath:()=>{pathAllowed=false}};
}

test('trade-cart escort policy assigns one nearby healthy infantry guard and releases it when safe',()=>{
 const f=escortFixture(),A={wu:[]},cart=f.merchant('cart'),soldier=f.guard('mil');
 const raider=f.enemy('knight');
 f.assign(A,[cart,soldier],[soldier],[],[],[raider]);
 assert.equal(soldier.o,'G');
 assert.equal(soldier.tg,cart);
 assert.equal(soldier.tradeEscortUntil,120);
 assert.equal(soldier.p.length,1);
 assert.equal(soldier.rp,1);
 f.S.t=119;
 f.assign(A,[cart,soldier],[soldier],[],[],[raider]);
 assert.equal(soldier.o,'G','guard stays close when threat is present');
 f.S.t=121;
 f.assign(A,[cart,soldier],[soldier],[],[],[raider]);
 assert.equal(soldier.o,'G','guard stays past timer if raiders remain close');
 f.assign(A,[cart,soldier],[soldier],[],[],[]);
 assert.equal(soldier.o,'i');
 assert.equal(soldier.tg,null);
 assert.equal(soldier.p.length,0,'released guard clears its route');
 assert.equal(soldier.tradeEscortUntil,0);
});

test('merchant protection refuses distant enemies, unavailable paths and reserved or damaged guards',()=>{
 const f=escortFixture(),cart=f.merchant('cart'),soldier=f.guard('mil'),raider=f.enemy('knight',42,42);
 f.assign({},[cart,soldier],[soldier],[],[],[raider]);
 assert.equal(soldier.o,'i');
 raider.x=13;raider.y=12;
 f.disablePath();
 f.assign({},[cart,soldier],[soldier],[],[],[raider]);
 assert.equal(soldier.o,'i','a missing path must not assign a bogus escort');
 const g=escortFixture(),cart2=g.merchant('cart'),reserved=g.guard('mil'),enemy=g.enemy('knight');
 g.assign({wu:[reserved]},[cart2,reserved],[reserved],[],[],[enemy]);
 assert.equal(reserved.o,'i','units reserved for AI attacks stay available to the attack plan');
 reserved.hp=35;
 g.assign({wu:[]},[cart2,reserved],[reserved],[],[],[enemy]);
 assert.equal(reserved.o,'i','damaged troops are not committed to escorting');
});

test('trade cogs use idle war galleys for escort, never land units or fishing ships',()=>{
 const f=escortFixture(),A={wu:[]},cog=f.merchant('cog'),gal=f.guard('gal'),fish=f.guard('fish');
 const enemy=f.enemy('gal');
 f.assign(A,[cog,gal,fish],[],[gal], [enemy],[]);
 assert.equal(gal.o,'G');
 assert.equal(gal.tg,cog);
 assert.equal(gal.tradeEscortUntil,120);
 assert.equal(fish.o,'i');
 f.S.t=125;
 f.assign(A,[cog,gal,fish],[],[gal],[],[]);
 assert.equal(gal.o,'i');
 assert.equal(gal.tg,null);
});

function fishFixture({trap=false}={}){
 const W=48,H=48,S={t:100,wt:new Uint8Array(W*H).fill(1),
  nd:Array(W*H).fill(null),ex:new Uint8Array(W*H),nodes:[]};
 let trapDeployments=0,canPath=true;
 const context=vm.createContext({W,H,S,
  gp:(x,y)=>({x,y}),goalNear:n=>n,
  path:()=>canPath?[{x:18,y:18}]:null,
  fishTrapCost:()=>100,
  deployFishTrap:()=>{
   trapDeployments++;
   if(trap)S.nodes.push({k:'f',fi:1,amt:100,x:23,y:20});
  }});
 const resource=read('js/simulation-resource-routing.js');
 const gatherRule=resource.slice(resource.indexOf('function canGatherResource('),resource.indexOf('// A farm has one owner'));
 const routeRule=resource.slice(resource.indexOf('function returnVillagerLoad('),resource.indexOf('// Stay near the selected patch'));
 vm.runInContext(policy+'\n'+gatherRule+'\n'+routeRule+'\n'+maritime+"\n;globalThis.fishing=aiManageFishingShips;",context);
 const fish={k:'fish',t:1,x:20,y:20,hp:40,o:'i',p:[],rp:0};
 return {S,fish,run:(ships,enemy,resources)=>context.fishing(ships,enemy,resources),
  deployments:()=>trapDeployments,blockPath:()=>{canPath=false}};
}

test('AI fishing ships flee a nearby hostile warship to reachable deep water',()=>{
 const f=fishFixture(),enemy={k:'gal',x:21,y:20,hp:100};
 f.run([f.fish],[enemy],{w:0});
 assert.equal(f.fish.o,'m');
 assert.equal(f.fish.tg,null);
 assert.equal(f.fish.p.length,1);
 assert.equal(f.fish.fleeUntil,110,'flee route has the original ten-second cooldown');
 f.S.t=101;f.run([f.fish],[],{w:0});
 assert.equal(f.fish.fleeUntil,0,'safe fishing ships can resume normal routes');
 const g=fishFixture();g.blockPath();
 g.run([g.fish],[enemy],{w:0});
 assert.equal(g.fish.o,'i','no path must not assign a bogus escape');
});

test('AI fishing ships find living fish nodes without paying for a trap',()=>{
 const f=fishFixture(),node={k:'f',fi:1,amt:80,x:25,y:21};
 f.S.nodes.push(node);
 f.run([f.fish],[],{w:200});
 assert.equal(f.fish.o,'g');
 assert.equal(f.fish.tg,node);
 assert.equal(f.fish.ct,'f');
 assert.equal(f.fish.p.length,1);
 assert.equal(f.fish.rp,1);
 assert.equal(f.fish.nextFishingRoute,108);
 assert.equal(f.deployments(),0);
});

test('fishing trap construction is resource gated and selected only if accessible',()=>{
 const f=fishFixture({trap:true});
 f.run([f.fish],[],{w:99});
 assert.equal(f.deployments(),0,'insufficient wood cannot buy a fish trap');
 f.S.t=110;f.fish.nextFishingRoute=0;
 f.run([f.fish],[],{w:100});
 assert.equal(f.deployments(),1);
 assert.equal(f.fish.nextFishTrapAt,155);
 assert.equal(f.fish.o,'g');
});

function fleetRepairFixture(){
 const S={us:[]},U={gal:{sh:1},fish:{sh:1},cog:{sh:1},trn:{sh:1}};
 const ctx=vm.createContext({S,U,mhp:()=>100,isHostile:(a,b)=>a!==b});
 vm.runInContext(policy+'\n'+maritime+'\n;globalThis.repair=aiManageFleetRepairs;',ctx);
 const ship=(k,hp,o='i',x=10,y=10)=>({k,sh:1,hp,o,x,y,t:1,p:[{x:1,y:1}],tg:null});
 return {S,ship,run:my=>ctx.repair(1,my)};
}

test('fleet repair prioritizes the most damaged warship before utility ships, using one healthy idle escort',()=>{
 const f=fleetRepairFixture(),repairer=f.ship('gal',95),warship=f.ship('gal',20,'a'),
  second=f.ship('gal',45,'a'),fish=f.ship('fish',8,'g');
 f.run([fish,second,repairer,warship]);
 assert.equal(repairer.o,'rep');
 assert.equal(repairer.tg,warship,'combat vessels take priority even when utility ships have less health');
 assert.equal(repairer.p.length,0,'repair orders clear the prior movement path');
 const spare=f.ship('gal',98);
 f.run([fish,second,repairer,warship,spare]);
 assert.equal(spare.o,'i','an existing repair order prevents a duplicate');
});

test('fleet repairs defer under enemy naval fire or when no eligible warship is idle',()=>{
 const f=fleetRepairFixture(),target=f.ship('gal',30,'a'),repairer=f.ship('gal',90);
 f.S.us.push({k:'gal',t:0,hp:100,x:11,y:10});
 f.run([target,repairer]);
 assert.equal(repairer.o,'i','enemy warship nearby prevents exposed repair');
 f.S.us[0].x=50;
 repairer.o='m';f.run([target,repairer]);
 assert.equal(repairer.o,'m','busy warships cannot be diverted into repair');
 repairer.o='i';repairer.hp=70;f.run([target,repairer]);
 assert.equal(repairer.o,'i','only vessels above seventy percent health repair');
 repairer.hp=90;f.run([target,repairer]);
 assert.equal(repairer.o,'rep','repair resumes once the enemy is distant and the escort is ready');
});

function damagedWarshipFixture({water=true,canPath=true}={}){
 const W=48,H=48,S={t:100,wt:new Uint8Array(W*H).fill(water?1:0),nd:new Uint8Array(W*H)};
 const U={gal:{sh:1,dmg:8},bomb:{sh:1,dmg:6},fish:{sh:1,dmg:0},
  trn:{sh:1,dmg:0},cog:{sh:1,dmg:0},vil:{dmg:0}};
 let attempts=0;
 const ctx=vm.createContext({S,U,W,H,mhp:()=>100,gp:(x,y)=>({x,y}),
  path:()=>{attempts++;return canPath?[{x:33,y:34}]:null}});
 vm.runInContext(policy+'\n'+maritime+'\n;globalThis.disengage=aiDisengageDamagedWarships;',ctx);
 const ship=(k,hp=25,o='a')=>({k,t:1,x:24,y:24,hp,o,ld:0,tg:{k:'gal'},p:[],rp:0});
 const enemy={k:'gal',t:0,x:25,y:24,hp:100};
 return {S,U,ship,enemy,run:(my,hostile=[enemy])=>ctx.disengage(my,hostile),attempts:()=>attempts};
}

test('damaged combat warships disengage to reachable open water with original twenty-second cooldown',()=>{
 const f=damagedWarshipFixture(),gal=f.ship('gal');
 f.run([gal]);
 assert.equal(gal.o,'m');
 assert.equal(gal.tg,null);
 assert.equal(gal.rp,1);
 assert.deepEqual(Array.from(gal.p),[{x:33,y:34}]);
 assert.equal(gal.navalFallbackUntil,120);
 const first=f.attempts();
 gal.o='a';f.S.t=119;f.run([gal]);
 assert.equal(gal.o,'a','cooldown prevents a repeated emergency order');
 assert.equal(f.attempts(),first);
 f.S.t=120;f.run([gal]);
 assert.equal(gal.o,'m','after cooldown a still-threatened low-health ship may disengage again');
});

test('damaged naval escape skips utility, healthy, loaded and unthreatened ships',()=>{
 const f=damagedWarshipFixture();
 const healthy=f.ship('gal',45),fish=f.ship('fish',10),trade=f.ship('cog',10),
  transport=f.ship('trn',10),loaded=f.ship('gal',10),other=f.ship('bomb',25);
 loaded.ld=1;
 f.run([healthy,fish,trade,transport,loaded,other],[]);
 assert.equal(f.attempts(),0,'no hostile fleet means no attempted escape routes');
 f.run([healthy,fish,trade,transport,loaded]);
 assert.equal(f.attempts(),0,'only damaged, active combat ships can flee');
 assert.equal(fish.o,'a');
 assert.equal(trade.o,'a');
 assert.equal(transport.o,'a');
 f.run([other]);
 assert.equal(other.o,'m','all damage-dealing ship classes, not just galleys, may flee');
});

test('blocked water and unreachable routes leave damaged combat ship orders unchanged',()=>{
 const blocked=damagedWarshipFixture({water:false}),gal=blocked.ship('gal');
 blocked.run([gal]);
 assert.equal(gal.o,'a');
 assert.equal(blocked.attempts(),0,'impassable water rejects all destinations before pathfinding');
 const unreachable=damagedWarshipFixture({canPath:false}),ship=unreachable.ship('gal');
 unreachable.run([ship]);
 assert.equal(ship.o,'a');
 assert.equal(ship.tg!==null,true,'failed retreat must keep original target');
 assert.ok(unreachable.attempts()>0,'reachable candidates are actually tested');
 assert.equal(ship.navalFallbackUntil,undefined,'failed retreat should not start cooldown');
});

function scoutRouteFixture({draws=[.8,.8],reachable=true}={}){
 const W=48,H=48;
 let index=0,calls=0;
 const S={t:100,r:()=>draws[Math.min(index++,draws.length-1)]};
 const ctx=vm.createContext({S,W,H,gp:(x,y)=>({x,y}),path:()=>{calls++;return reachable?[{x:32,y:32}]:null}});
 vm.runInContext(policy+'\n;globalThis.scout=aiScoutIdleUnits;',ctx);
 const unit=(o='i')=>({k:'scout',x:10,y:10,o,p:[],rp:0});
 return {S,unit,run:scouts=>ctx.scout(scouts),calls:()=>calls,draws:()=>index};
}

test('idle scout policy assigns a reachable random route and preserves eight-second cooldown',()=>{
 const f=scoutRouteFixture(),scout=f.unit();
 f.run([scout]);
 assert.equal(scout.o,'m');
 assert.equal(scout.rp,1);
 assert.equal(scout.nextScoutRoute,108);
 assert.deepEqual(Array.from(scout.p),[{x:32,y:32}]);
 assert.ok(scout.lastScoutX>30&&scout.lastScoutY>30);
 scout.o='i';f.S.t=107;
 f.run([scout]);
 assert.equal(f.calls(),1,'scout cooldown prevents immediate replanning');
 f.S.t=108;f.run([scout]);
 assert.equal(scout.nextScoutRoute,116);
 assert.equal(f.calls(),1,'the previously visited destination is not picked again');
 assert.equal(scout.o,'i','without a new waypoint the scout stays idle');
});

test('scout routing skips nearby destinations and tries another candidate',()=>{
 const f=scoutRouteFixture({draws:[.2,.2,.9,.9]}),scout=f.unit();
 f.run([scout]);
 assert.equal(scout.o,'m');
 assert.equal(f.calls(),1,'only the far waypoint reaches pathfinding');
 assert.equal(f.draws(),4,'a rejected close point consumes one random attempt');
});

test('scouts remain idle if every route is blocked; busy units do not receive scout orders',()=>{
 const f=scoutRouteFixture({reachable:false}),idle=f.unit(),busy=f.unit('g');
 f.run([idle,busy]);
 assert.equal(f.calls(),4,'scouting keeps its four route-attempt budget');
 assert.equal(idle.o,'i');
 assert.equal(busy.o,'g');
 assert.equal(idle.nextScoutRoute,108,'even unsuccessful scouting attempts have a cooldown');
 assert.equal(busy.nextScoutRoute,undefined);
 f.S.t=101;f.run([idle,busy]);
 assert.equal(f.calls(),4,'blocked destinations are not retried every AI tick');
});

function navalTargetFixture({shipsReachable=true,patrolReachable=true}={}){
 const S={t:100,bs:[]},U={gal:{dmg:8},cog:{dmg:0},fish:{dmg:0}};
 let shipChecks=0,patrolChecks=0;
 const ctx=vm.createContext({S,U,mhp:()=>100,
  isHostile:(a,b)=>a!==b,attackRange:()=>4,
  goalNear:target=>({kind:'ship',target}),gp:(x,y,r)=>({kind:'patrol',x,y,r}),
  path:(_ship,goal)=>{
   if(goal.kind==='ship'){shipChecks++;return shipsReachable?[{x:1,y:1}]:null}
   patrolChecks++;return patrolReachable?[{x:1,y:1},{x:2,y:2}]:null;
  }});
 vm.runInContext(policy+'\n'+maritime+'\n;globalThis.assignWarships=aiAssignWarshipTargets;',ctx);
 const ship=(o='i',x=12,y=10,hp=100)=>({k:'gal',t:1,x,y,hp,o,tg:null,ld:0,p:[{x:0,y:0}],rp:0});
 const enemy=(k='gal',x=17,y=10)=>({k,t:0,x,y,hp:100,ld:0});
 const base={k:'tc',t:0,x:34,y:34,s:4,hp:500};
 S.bs.push(base);
 return {S,ship,enemy,base,run:(fleet,hostiles)=>ctx.assignWarships(1,base,fleet,hostiles),
  shipChecks:()=>shipChecks,patrolChecks:()=>patrolChecks};
}

test('warship target selection coordinates focus fire and prioritizes hostile combat ships',()=>{
 const f=navalTargetFixture(),target=f.enemy('gal'),merchant=f.enemy('cog',13,10);
 const first=f.ship('a'),second=f.ship('i',13,10);
 first.tg=target;
 f.run([first,second],[merchant,target]);
 assert.equal(second.o,'a');
 assert.equal(second.tg,target,'galley priority and existing focus outweigh a nearby merchant');
 assert.equal(second.p.length,0,'new attack target clears the old patrol route');
 assert.equal(first.tg,target,'existing valid attack orders remain untouched');
 assert.equal(f.shipChecks(),1,'only the highest ranked reachable target is probed');
});

test('warships retarget obsolete enemies, while retreat cooldown protects injured vessels',()=>{
 const f=navalTargetFixture(),target=f.enemy('gal'),former=f.enemy('gal',12,11);
 former.hp=0;
 const ship=f.ship('a');ship.tg=former;
 const recovering=f.ship('i',13,10,20);recovering.navalFallbackUntil=125;
 f.run([ship,recovering],[target]);
 assert.equal(ship.tg,target,'expired attack target is replaced');
 assert.equal(recovering.o,'i','recovering ship waits for escape cooldown');
 f.S.t=125;f.run([ship,recovering],[target]);
 assert.equal(recovering.o,'a','damaged ship can reacquire targets after escape cooldown');
 assert.equal(recovering.tg,target);
});

test('unreachable naval opponents back off and patrol only when the cooldown expires',()=>{
 const f=navalTargetFixture({shipsReachable:false}),ship=f.ship(),target=f.enemy();
 f.run([ship],[target]);
 assert.equal(ship.o,'m','fleet patrols toward an enemy Town Centre when naval targets are unreachable');
 assert.equal(ship.nextNavalTargetAt,108);
 assert.equal(ship.nextNavalPatrol,112);
 assert.equal(f.shipChecks(),1);
 assert.equal(f.patrolChecks(),1);
 ship.o='i';f.S.t=104;f.run([ship],[target]);
 assert.equal(ship.o,'i','both target and patrol cooldowns prevent duplicate orders');
 assert.equal(f.shipChecks(),1);
 assert.equal(f.patrolChecks(),1);
 f.S.t=108;f.run([ship],[target]);
 assert.equal(f.shipChecks(),2,'target retry resumes after eight seconds');
 assert.equal(f.patrolChecks(),1,'patrol remains throttled to twelve seconds');
});

test('warships without reachable hostiles or an enemy Town Centre preserve idle orders',()=>{
 const f=navalTargetFixture(),ship=f.ship();
 f.S.bs.length=0;
 f.run([ship],[]);
 assert.equal(ship.o,'i');
 assert.equal(f.shipChecks(),0);
 assert.equal(f.patrolChecks(),0);
});

function hostileRosterFixture(){
 const S={us:[]};
 const U={mil:{dmg:6,sh:0},gal:{dmg:7,sh:1},bomb:{dmg:5,sh:1},
  fish:{dmg:0,sh:1},trn:{dmg:0,sh:1},cog:{dmg:0,sh:1}};
 const ctx=vm.createContext({S,U,isHostile:(_team,enemyTeam)=>enemyTeam===0});
 vm.runInContext(policy+'\n;globalThis.classify=aiClassifyHostileForces;',ctx);
 const unit=(k,t=0,hp=100,ld=false)=>({k,t,hp,ld,x:10,y:10});
 return {S,unit,run:()=>ctx.classify(1)};
}
test('hostile roster policy counts active military, excludes loaded ships, and preserves trade target distinctions',()=>{
 const f=hostileRosterFixture();
 const infantry=f.unit('mil'),galley=f.unit('gal'),bombard=f.unit('bomb'),
  merchant=f.unit('cog'),transport=f.unit('trn'),fish=f.unit('fish');
 f.S.us=[infantry,galley,bombard,merchant,transport,fish,
  f.unit('gal',0,100,true),f.unit('mil',0,100,true)];
 const found=f.run();
 assert.deepEqual(Array.from(found.humanArmy),[infantry]);
 assert.deepEqual(Array.from(found.humanShips),[galley,bombard]);
 assert.deepEqual(Array.from(found.hostileFleet),[galley,bombard]);
 assert.deepEqual(Array.from(found.hostileShips),[galley,bombard,merchant,transport]);
 assert.equal(found.navalThreatCount,2);
});
test('hostile roster policy ignores dead, allied, malformed and unknown records',()=>{
 const f=hostileRosterFixture(),enemy=f.unit('gal');
 f.S.us=[null,undefined,{k:'gal',t:NaN,hp:100},
  f.unit('gal',0,0),f.unit('gal',1),f.unit('gal',2),
  f.unit('ghost'),enemy];
 const found=f.run();
 assert.deepEqual(Array.from(found.hostileFleet),[enemy]);
 assert.deepEqual(Array.from(found.hostileShips),[enemy]);
 assert.equal(found.navalThreatCount,1);
 assert.equal(found.humanArmy.length,0);
});

function researchScoreFixture(TE){
 const ctx=vm.createContext({INFARM:new Set(['mil','spear']),ARCHARM:new Set(['arc','xbow']),
  CAVARM:new Set(['knight','camel']),TE});
 vm.runInContext(policy+'\n;globalThis.scoreTech=aiTechnologyPriority;',ctx);
 const rosters=()=>({arm:[],vil:[],bl:[],my:[],humanCav:0,humanRanged:0,humanSiege:0,humanInf:0,humanShips:[]});
 return {score:(k,r)=>ctx.scoreTech(k,r),rosters};
}

test('technology scoring preserves naval research urgency only against real hostile combat ships',()=>{
 const f=researchScoreFixture(),r=f.rosters();
 assert.equal(f.score('navalHull',r),57);
 assert.equal(f.score('navalAtk',r),55);
 r.humanShips.push({k:'gal'});
 assert.equal(f.score('navalHull',r),152);
 assert.equal(f.score('navalAtk',r),160);
 assert.equal(f.score('unknownTech',r),20,'unknown research keys keep the original fallback');
});

test('technology scoring preserves infantry, cavalry and archery armour investment thresholds',()=>{
 const f=researchScoreFixture(),r=f.rosters();
 assert.equal(f.score('armI',r),32,'unfielded infantry takes the original armour penalty');
 assert.equal(f.score('armR',r),32,'unfielded archers take the original armour penalty');
 assert.equal(f.score('armC',r),32,'unfielded cavalry takes the original armour penalty');
 r.arm.push({k:'mil'},{k:'spear'},{k:'mil'},{k:'arc'},{k:'xbow'},{k:'arc'},{k:'knight'},{k:'knight'},{k:'camel'});
 assert.equal(f.score('armI',r),90);
 assert.equal(f.score('armR',r),92);
 assert.equal(f.score('armC',r),92);
 r.humanCav=2;
 assert.equal(f.score('pike',r),153);
 assert.equal(f.score('halb',r),151);
});

test('technology scoring retains villager, monk and damaged town-centre priorities',()=>{
 const f=researchScoreFixture(),r=f.rosters();
 assert.equal(f.score('loom',r),76);
 assert.equal(f.score('wheel',r),79);
 assert.equal(f.score('sanctity',r),20,'monk research is deprioritised without monks');
 r.vil.push(...Array.from({length:12},()=>({k:'vil'})));
 assert.equal(f.score('loom',r),92);
 assert.equal(f.score('wheel',r),97);
 assert.equal(f.score('handcart',r),95);
 r.my.push({k:'mon',hp:30},{k:'mon',hp:30});
 assert.equal(f.score('sanctity',r),55);
 r.bl.push({k:'tc',hp:60,mh:100});
 assert.equal(f.score('mas',r),67,'masonry gets the original damaged town-centre boost');
});
for(const [key,kind,irrelevant]of [['ut20','skirm','plumed'],['ut13','hcan','eled']])test(`${key} research priority follows its living fielded beneficiaries`,()=>{
 const f=researchScoreFixture(),r=f.rosters();
 const empty=f.score(key,r);
 r.my.push({k:irrelevant,hp:50},{k:kind,hp:0},{k:kind,hp:30,ld:{}});
 assert.equal(f.score(key,r),empty);
 r.my.push({k:kind,hp:30});const one=f.score(key,r);
 assert.ok(one>empty);
 r.my.push({k:kind,hp:30},{k:kind,hp:30});assert.ok(f.score(key,r)>one);
});

test('Royal Heirs AI values eligible living fielded units and mounted threats from canonical effect data',()=>{
 const f=researchScoreFixture({ut22:{mountedDamageReduction:{shotel:3,camel:3}}}),r=f.rosters(),empty=f.score('ut22',r);
 r.my.push({k:'knight',hp:50},{k:'shotel',hp:0},{k:'camel',hp:50,ld:{}});
 r.humanCav=3;assert.equal(f.score('ut22',r),empty,'no speculative benefit without protected troops');
 r.humanCav=0;r.my.push({k:'camel',hp:50});const one=f.score('ut22',r);assert.ok(one>empty);
 r.humanCav=3;assert.ok(f.score('ut22',r)>one);
 r.humanCav=0;r.my.push({k:'shotel',hp:40},{k:'camel',hp:50});assert.ok(f.score('ut22',r)>one);
});

test('Andean Sling AI values living fielded Skirmishers rather than Kamayuk count',()=>{
 const f=researchScoreFixture({ut21:{minimumRangeReduction:{skirm:1}}}),r=f.rosters(),empty=f.score('ut21',r);
 r.my.push({k:'kamayuk',hp:60},{k:'skirm',hp:0},{k:'skirm',hp:30,ld:{}});
 assert.equal(f.score('ut21',r),empty);
 r.my.push({k:'skirm',hp:30});const one=f.score('ut21',r);assert.ok(one>empty);
 r.humanCav=3;assert.equal(f.score('ut21',r),one,'mounted-defence threat weighting does not leak into minimum-range upgrades');
 r.my.push({k:'skirm',hp:30},{k:'skirm',hp:30});assert.ok(f.score('ut21',r)>one);
});

test('Silk Road AI values living fielded traders rather than Genoese combat units',()=>{
 const f=researchScoreFixture(),r=f.rosters(),empty=f.score('ut15',r);
 r.my.push({k:'genoa',hp:50},{k:'cart',hp:0},{k:'cog',hp:50,ld:{}});assert.equal(f.score('ut15',r),empty);
 r.my.push({k:'cart',hp:40});const one=f.score('ut15',r);assert.ok(one>empty);
 r.my.push({k:'cog',hp:50},{k:'cart',hp:40});assert.ok(f.score('ut15',r)>one);
});

test('Chieftains AI values fielded infantry and mounted pressure without counting dead or loaded troops',()=>{
 const f=researchScoreFixture(),r=f.rosters(),empty=f.score('ut7',r);
 r.my.push({k:'knight',hp:100},{k:'mil',hp:0},{k:'spear',hp:40,ld:{}});r.humanCav=3;
 assert.equal(f.score('ut7',r),empty);
 r.humanCav=0;r.my.push({k:'mil',hp:40});const one=f.score('ut7',r);assert.ok(one>empty);
 r.humanCav=3;assert.ok(f.score('ut7',r)>one);
 r.humanCav=0;r.my.push({k:'spear',hp:40},{k:'mil',hp:40});assert.ok(f.score('ut7',r)>one);
});

test('Tigui research priority follows completed Town Centres and defensive need rather than Gbeto count',()=>{
 const f=researchScoreFixture(),r=f.rosters(),empty=f.score('ut23',r);
 r.my.push({k:'gbeto',hp:40},{k:'gbeto',hp:40});
 r.bl.push({k:'tc',done:false,hp:100,mh:100},{k:'tc',done:true,hp:0,mh:100});
 assert.equal(f.score('ut23',r),empty);
 r.bl.push({k:'tc',done:true,hp:100,mh:100});const one=f.score('ut23',r);assert.ok(one>empty);
 r.bl.at(-1).hp=60;assert.ok(f.score('ut23',r)>one);
 r.bl.at(-1).hp=100;r.bl.push({k:'tc',done:true,hp:100,mh:100},{k:'tc',done:true,hp:100,mh:100});
 assert.ok(f.score('ut23',r)>one);
});

function buildingRepairFixture({reachable=()=>true}={}){
 const W=64,H=64,U={mil:{dmg:6},spear:{dmg:3}},S={t:100,bs:[],us:[],res:[{},{w:100,s:100}]};
 let attempts=0;
 const ctx=vm.createContext({W,H,U,S,
  civilizationBuildingCost:k=>k==='castle'?{s:350}:k==='tc'?{w:275,s:100}:{w:30},
  diplomacyRelation:(a,b)=>b===2?'ally':'enemy',
  isHostile:(a,b)=>a!==b&&b===0,
  goalNear:b=>b,
  path:(v,b)=>{attempts++;return reachable(v,b)?[{x:b.x,y:b.y}]:null}});
 vm.runInContext(policy+'\n'+economy+'\n;globalThis.buildingRepair=aiRepairImportantBuildings;',ctx);
 const site=(k='tc',t=1,hp=30,mh=100,x=20,y=20,s=4)=>({k,t,hp,mh,x,y,s,done:true});
 const worker=(x=20,y=20,o='i')=>({k:'vil',t:1,x,y,hp:100,ld:0,o,tg:null,p:[],rp:0});
 const A={lastBuildingRepair:0};
 return {S,A,site,worker,attempts:()=>attempts,run:(bl,vil)=>ctx.buildingRepair(1,A,bl,vil)};
}
test('building repair chooses high-priority Town Centre and assigns at most two idle workers',()=>{
 const f=buildingRepairFixture(),tc=f.site('tc'),house=f.site('house',1,1,100,21,21,2);
 const v1=f.worker(19,20),v2=f.worker(21,20),v3=f.worker(10,10);
 f.run([house,tc],[v1,v2,v3]);
 assert.equal(v1.o,'b');assert.equal(v2.o,'b');assert.equal(v3.o,'i');
 assert.equal(v1.tg,tc);assert.equal(v2.tg,tc);assert.equal(v1.rp,1);
 assert.equal(f.A.lastBuildingRepair,100);
 f.S.t=103;f.run([house,tc],[v1,v2,v3]);
 assert.equal(v3.o,'i','four-second cooldown prevents repeated assignments');
 f.S.t=104;f.run([house,tc],[v1,v2,v3]);
 assert.equal(v3.tg,house,'new repair site is chosen when another site has builders');
});
test('building repairs wait for construction and allow qualifying allied buildings',()=>{
 const f=buildingRepairFixture(),unfinished=f.site('house'),own=f.site('tc'),ally=f.site('castle',2);
 unfinished.done=false;
 const v=f.worker();f.S.bs=[ally];
 f.run([unfinished,own],[v]);assert.equal(v.o,'i');
 unfinished.hp=0;f.run([unfinished],[v]);
 assert.equal(v.o,'b');assert.equal(v.tg,ally);
});
test('hostile raiders block repair and unreachable paths do not start a cooldown',()=>{
 const f=buildingRepairFixture({reachable:()=>false}),tc=f.site('tc'),v=f.worker();
 f.S.us=[null,{k:'mil',t:0,hp:100,x:21,y:21,ld:0}];
 f.run([tc],[v]);
 assert.equal(v.o,'i');assert.equal(f.attempts(),0);
 f.S.us[1].ld=1;f.run([tc],[v]);
 assert.ok(f.attempts()>0);assert.equal(v.o,'i');
 assert.equal(f.A.lastBuildingRepair,0);
});
test('building repairs reject invalid or distant workers and completed healthy buildings',()=>{
 const f=buildingRepairFixture(),tc=f.site('tc'),far=f.worker(60,60),
  invalid=f.worker(NaN,20),healthy=f.site('castle',1,100,100,24,24);
 f.run([tc,healthy],[far,invalid]);
 assert.equal(f.attempts(),0);
 assert.equal(far.o,'i');assert.equal(invalid.o,'i');
 assert.equal(f.A.lastBuildingRepair,0);
});

function idleVillagerFixture({canFarm=false,route=()=>true,nodes=[]}={}){
 const W=48,H=48,paid=[],built=[],checked=[];
 const S={age:[0,1],nodes,wt:new Uint8Array(W*H),r:()=>.75};
 const B={farm:{cost:{w:60}}};
 const ctx=vm.createContext({S,B,W,H,resourceHasWorksite:()=>true,findNode:(v,k)=>nodes.find(n=>n.k===k&&n.amt>0)||null,
  can:()=>canFarm,cor:()=>false,okPlace:()=>true,
  gp:(x,y,r)=>({x,y,r,kind:'place'}),goalNear:(target,r)=>target,
  path:(v,target)=>{checked.push(target);return route(v,target)?[{x:target.x,y:target.y}]:null},
  plantFarm:(t,x,y)=>{const n={k:'f',t,x,y,amt:175,fm:true};built.push(n);return n},
  pay:(team,cost)=>paid.push({team,cost})});
 const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
 const start=kingdom.indexOf('function civilizationBuildingCost('),end=kingdom.indexOf('\n}',start)+2;
 vm.runInContext(kingdom.slice(start,end)+'\n'+policy+'\n'+economy+'\n;globalThis.assignIdle=aiAssignIdleVillagers;',ctx);
 const villager=(o='i',x=10,y=10)=>({k:'vil',t:1,o,x,y,hp:100,ld:0,aiEvac:false,
  ct:null,tg:null,p:[],rp:0,ret:5});
 const site=(k='house',done=false)=>({k,done,hp:100,x:11,y:10,s:2});
 return {S,B,villager,site,paid,built,checked,
  run:(vil,bl=[],arm=[],R={w:0},tc={x:20,y:20})=>
   ctx.assignIdle(1,vil,bl,arm,tc,R,()=>0)};
}

test('idle economy workers complete reachable unfinished construction before gathering',()=>{
 const f=idleVillagerFixture({nodes:[{k:'f',x:13,y:10,amt:20}]}),v=f.villager(),
  house=f.site(),other=f.site('bar');
 f.run([v],[house,other]);
 assert.equal(v.o,'b');assert.equal(v.tg,house);assert.equal(v.rp,1);
 assert.equal(v.ct,null,'construction does not also queue gathering');
 const assigned=f.villager('b'),idle=f.villager();
 assigned.tg=house;
 f.run([assigned,idle],[house,other]);
 assert.equal(idle.tg,other,'sites already being built are skipped');
});

test('idle economy workers gather food first, then rebalance to wood with enough food workers',()=>{
 const food={k:'f',x:13,y:10,amt:50},wood={k:'w',x:15,y:10,amt:50};
 const f=idleVillagerFixture({nodes:[food,wood]}),v=f.villager();
 f.run([v]);
 assert.equal(v.o,'g');assert.equal(v.ct,'f');assert.equal(v.tg,food);
 assert.equal(v.ret,0);
 const foodWorkers=Array.from({length:8},()=>({...f.villager('g'),ct:'f'}));
 const extra=f.villager();
 f.run([...foodWorkers,extra]);
 assert.equal(extra.o,'g');assert.equal(extra.ct,'w');
 assert.equal(extra.tg,wood);
});

test('idle economy worker falls back to reachable alternative resource nodes',()=>{
 const food={k:'f',x:12,y:10,amt:50},wood={k:'w',x:16,y:11,amt:50};
 const f=idleVillagerFixture({nodes:[food,wood],route:(_v,n)=>n===wood});
 const v=f.villager();
 f.run([v]);
 assert.equal(v.o,'g');assert.equal(v.tg,wood);
 assert.equal(v.ct,'w');
 assert.equal(f.checked[0],food,'first preferred resource was tested before fallback');
});

test('idle villagers can place and pay for an accessible farm when food sites are absent',()=>{
 const f=idleVillagerFixture({canFarm:true}),v=f.villager();
 f.run([v],[],[],{w:150});
 assert.equal(f.built.length,1);
 assert.equal(f.paid.length,1,'new farm construction charges resources once');
 assert.equal(f.paid[0].team,1);
 assert.equal(f.paid[0].cost.w,60);
 assert.equal(f.built[0].t,1);
 assert.equal(v.o,'g');assert.equal(v.tg,f.built[0]);
});

test('idle economy selection ignores garrisoned, evacuating and out-of-bounds villagers',()=>{
 const f=idleVillagerFixture({nodes:[{k:'f',x:15,y:12,amt:20}]}),
  garrison=f.villager(),evac=f.villager(),outside=f.villager('i',NaN,10);
 garrison.ld=1;evac.aiEvac=true;
 f.run([garrison,evac,outside]);
 assert.equal(f.checked.length,0);
 assert.ok([garrison,evac,outside].every(v=>v.o==='i'));
});

function evacuationFixture({canPath=()=>true}={}){
 const W=48,H=48,S={t:100},attempts=[];
 const ctx=vm.createContext({S,W,H,
  goalNear:(target)=>target,gp:(x,y,r)=>({x,y,r,k:'escape'}),
  path:(unit,target)=>{attempts.push(target);return canPath(unit,target)?[{x:target.x,y:target.y}]:null}});
 vm.runInContext(policy+'\n'+defence+'\n;globalThis.evac=aiEvacuateVillagers;',ctx);
 const worker=(o='g')=>({k:'vil',x:11,y:10,hp:100,ld:0,o,
  tg:{k:'f',x:5,y:5,amt:50},ct:'f',p:[],rp:0,aiEvac:null});
 const shelter=(k='tc',x=20,y=20)=>({k,x,y,s:4,hp:400,done:true});
 const raider=(x=12,y=10)=>({k:'mil',x,y,hp:100});
 return {S,worker,shelter,raider,attempts,run:(villagers,buildings=[],raiders=[])=>ctx.evac(villagers,buildings,raiders)};
}

test('villagers evacuate to reachable Town Centre and resume prior gathering on safety',()=>{
 const f=evacuationFixture(),v=f.worker(),tc=f.shelter(),enemy=f.raider();
 const food=v.tg;
 f.run([v],[tc],[enemy]);
 assert.equal(v.o,'m');assert.equal(v.tg,tc);
 assert.equal(v.aiEvac.o,'g');assert.equal(v.aiEvac.tg,food);
 assert.equal(v.aiEvac.until,118);
 v.x=22;v.y=22;
 f.run([v],[tc],[]);
 assert.equal(v.o,'g');assert.equal(v.tg,food);
 assert.equal(v.aiEvac,null);assert.equal(v.rp,1);
});

test('villagers fall back to open-field retreat and become idle if prior work expires',()=>{
 const f=evacuationFixture(),v=f.worker();
 f.run([v],[],[f.raider()]);
 assert.equal(v.o,'m');assert.equal(v.tg,null);
 assert.equal(v.aiEvac.shelter,null);assert.equal(v.aiEvac.until,108);
 v.aiEvac.tg.amt=0;
 f.S.t=108;f.run([v],[],[]);
 assert.equal(v.o,'i');assert.equal(v.tg,null);
 assert.equal(v.aiEvac,null);
});

test('evacuation tries reachable shelters in order and ignores invalid or garrisoned workers',()=>{
 const f=evacuationFixture({canPath:(_v,goal)=>goal.k==='castle'}),v=f.worker(),
  tc=f.shelter(),castle=f.shelter('castle',24,24);
 const loaded=f.worker(),outside=f.worker(),dead=f.worker();
 loaded.ld=1;outside.x=NaN;dead.hp=0;
 f.run([v,loaded,outside,dead],[tc,castle],[f.raider()]);
 assert.equal(v.tg,castle);
 assert.equal(f.attempts[0],tc);assert.equal(f.attempts[1],castle);
 assert.equal(loaded.aiEvac,null);assert.equal(outside.aiEvac,null);assert.equal(dead.aiEvac,null);
});

test('villagers already fleeing can repath toward shelter while threat persists',()=>{
 const f=evacuationFixture(),v=f.worker(),tc=f.shelter();
 v.aiEvac={o:'g',tg:v.tg,ct:'f',shelter:tc,until:118};
 v.o='m';v.p=[];
 f.run([v],[tc],[f.raider()]);
 assert.equal(v.o,'m');assert.equal(v.tg,tc);
 assert.equal(v.p.length,1);
 assert.equal(v.rp,1);
 assert.ok(v.aiEvac,'escape state stays active while hostile units remain nearby');
});

function townCentreDefenceFixture(){
 const S={t:100},unloads=[];
 const U={mil:{dmg:5},ram:{dmg:10},mon:{dmg:0},king:{dmg:0}};
 const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
 const capacity=kingdom.slice(kingdom.indexOf('function civilizationGarrisonCapacity('),kingdom.indexOf('/* Shared faction-adjusted construction prices'));
 const ctx=vm.createContext({S,U,GAR:{tc:15},unload:b=>unloads.push(b)});
 vm.runInContext(capacity,ctx);
 vm.runInContext(policy+'\n'+defence+'\n;globalThis.defendTown=aiDefendTownCentre;',ctx);
 const tc={k:'tc',x:20,y:20,hp:500,cg:[]};
 const soldier=(k='mil',o='i',x=21,y=20)=>({k,o,x,y,ld:false,tg:null,p:[{x:1,y:1}]});
 return {S,tc,U,unloads,soldier,A:{gu:0},
  run:(arm,vil=[],my=[],raiders=[])=>
    ctx.defendTown({gu:0},tc,arm,vil,my,raiders),
  call:(A,arm,vil=[],my=[],raiders=[])=>ctx.defendTown(A,tc,arm,vil,my,raiders)};
}
test('Town Centre defence prioritises siege, orders nearby idle soldiers, and shelters workers and king',()=>{
 const f=townCentreDefenceFixture(),A={gu:0},mil=f.soldier(),reserve=f.soldier('mil','i',50,50),
   monk=f.soldier('mon'),villager=f.soldier('vil','g',22,21),king=f.soldier('king','i',22,22);
 const ordinary={k:'mil',x:29,y:20},ram={k:'ram',x:32,y:20};
 f.call(A,[mil,reserve,monk],[villager],[king],[ordinary,ram]);
 assert.equal(mil.o,'a');assert.equal(mil.tg,ram,'reachable siege is prioritised');
 assert.equal(reserve.o,'i');assert.equal(monk.o,'i');
 assert.equal(villager.o,'B');assert.equal(villager.tg,f.tc);
 assert.equal(king.o,'B');assert.equal(king.tg,f.tc);
 assert.equal(A.gu,100);
});
test('Town Centre defence waits fifteen seconds before unloading after a raid',()=>{
 const f=townCentreDefenceFixture(),A={gu:100};
 f.tc.cg=[{k:'vil'}];f.S.t=114;
 f.call(A,[]);
 assert.equal(f.unloads.length,0,'sheltered troops remain until the safe interval');
 f.S.t=116;
 f.call(A,[]);
 assert.equal(f.unloads.length,1);
 assert.equal(f.unloads[0],f.tc);
});
test('Town Centre defence ignores remote raids and does not exceed the shelter capacity',()=>{
 const f=townCentreDefenceFixture(),A={gu:0};
 const far={k:'mil',x:32,y:20},soldier=f.soldier(),worker=f.soldier('vil','g',22,20);
 f.call(A,[soldier],[worker],[],[far]);
 assert.equal(soldier.o,'i','a unit thirteen tiles from the Centre is not a nearby raid');
 assert.equal(worker.o,'g');
 f.tc.cg=Array.from({length:15},()=>({k:'vil'}));
 f.call(A,[soldier],[worker],[],[{k:'mil',x:21,y:20}]);
 assert.equal(worker.o,'g','a full shelter must not receive further boarding orders');
 assert.equal(soldier.o,'a');
});

function localDefenceFixture(){
 const S={t:100,bs:[],nodes:[]},U={mil:{dmg:6},ram:{dmg:12},mon:{dmg:0}},ctx=vm.createContext({S,U,diplomacyRelation:(t,b)=>b===2?'ally':'enemy'});
 vm.runInContext(policy+'\n'+defence+'\n;globalThis.relieve=aiRelieveAlliedBases;globalThis.protect=aiDefendEconomicSites;',ctx);
 const defender=(k='mil',o='i',x=20,y=20)=>({k,o,x,y,ld:0,retreating:false,tg:null,p:[{x:0,y:0}]});
 const base=(k='tc',t=2,x=20,y=20)=>({k,t,x,y,s:2,done:true,hp:100});
 const raider=(x=22,y=21,k='mil')=>({k,x,y,hp:100});
 const A={lastAllyHelp:0,lastRaidDefense:0};
 return {S,U,A,base,defender,raider,
  relieve:(arm,raiders)=>ctx.relieve(1,A,arm,raiders),
  protect:(arm,buildings,raiders)=>ctx.protect(1,A,arm,buildings,raiders)};
}

test('allied relief sends only eight closest eligible idle soldiers toward actual allied threats',()=>{
 const f=localDefenceFixture(),allied=f.base(),enemy=f.raider();
 f.S.bs=[f.base('tc',0,2,2),allied];
 const soldiers=Array.from({length:10},()=>f.defender()),monk=f.defender('mon'),busy=f.defender('mil','a');
 f.relieve([...soldiers,monk,busy],[enemy]);
 assert.equal(soldiers.filter(u=>u.o==='a').length,8);
 assert.ok(soldiers.slice(0,8).every(u=>u.tg===enemy&&u.p.length===0));
 assert.ok(soldiers.slice(8).every(u=>u.o==='i'));
 assert.equal(monk.o,'i');assert.equal(busy.o,'a');
 assert.equal(f.A.lastAllyHelp,100);
});
test('allied relief respects diplomacy, active defenders and its six-second retry cooldown',()=>{
 const f=localDefenceFixture(),base=f.base(),enemy=f.raider(),d=f.defender();
 f.S.bs=[base];
 f.relieve([d],[enemy]);assert.equal(d.o,'a');
 d.o='i';f.S.t=105;f.relieve([d],[enemy]);
 assert.equal(d.o,'i','cooldown prevents repeat relief orders');
 f.S.t=106;f.relieve([d],[enemy]);assert.equal(d.o,'a');
 d.o='i';f.S.bs=[f.base('tc',0)];f.S.t=120;f.relieve([d],[enemy]);
 assert.equal(d.o,'i','hostile buildings are not aided');
});
test('economic-site defence protects farm nodes with no more than four available soldiers',()=>{
 const f=localDefenceFixture(),farm={k:'f',x:20,y:20,t:1,amt:80,fm:true},enemy=f.raider();
 f.S.nodes=[farm];
 const defenders=Array.from({length:6},()=>f.defender()),monk=f.defender('mon');
 f.protect([...defenders,monk],[],[enemy]);
 assert.equal(defenders.filter(d=>d.o==='a').length,4);
 assert.ok(defenders.slice(0,4).every(d=>d.tg===enemy&&d.p.length===0));
 assert.equal(defenders[4].o,'i');assert.equal(monk.o,'i');
 assert.equal(f.A.lastRaidDefense,100);
});
test('economic-site defence ignores destroyed sites and observes eight-second cooldown',()=>{
 const f=localDefenceFixture(),site=f.base('mill',1),enemy=f.raider(),d=f.defender();
 site.hp=0;f.protect([d],[site],[enemy]);assert.equal(d.o,'i');
 site.hp=100;f.protect([d],[site],[enemy]);assert.equal(d.o,'a');
 d.o='i';f.S.t=107;f.protect([d],[site],[enemy]);assert.equal(d.o,'i');
 f.S.t=108;f.protect([d],[site],[enemy]);assert.equal(d.o,'a');
});
test('economic-site defence leaves its cooldown untouched when only busy or damaged defenders exist',()=>{
 const f=localDefenceFixture(),site=f.base('mill',1),enemy=f.raider(),busy=f.defender('mil','m');
 const wounded=f.defender();wounded.retreating=true;
 f.protect([busy,wounded],[site],[enemy]);
 assert.equal(f.A.lastRaidDefense,0);
 assert.equal(busy.o,'m');assert.equal(wounded.o,'i');
});


function stagedWaveFixture({route=()=>true}={}){
 const S={t:100,bs:[]},W=64,H=64;
 const ctx=vm.createContext({S,W,H,isHostile:(t,other)=>other===0,
  d2:(x,y,b)=>Math.hypot(b.x-x,b.y-y),goalNear:b=>b,
  path:(u,target)=>route(u,target)?[{x:target.x,y:target.y}]:null});
 vm.runInContext(policy+'\n'+offence+'\n;globalThis.advance=aiAdvanceStagedWave;',ctx);
 const enemy=(k='tc',x=30,y=30,hp=100)=>({k,x,y,t:0,hp});
 const unit=(k='mil',o='i')=>({k,o,t:1,x:10,y:10,hp:100,ld:0,
  retreating:false,tg:null,p:[{x:1,y:1}],rp:1});
 const tc={x:10,y:10};
 return {S,tc,enemy,unit,run:A=>ctx.advance(1,A,tc)};
}

test('staged waves preserve marching orders before the timeout and attack when formation arrives',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),soldier=f.unit(),ram=f.unit('ram'),marcher=f.unit('mil','m');
 const A={on:1,stg:{tg:target,siegeT:target,t:70},wu:[soldier,ram,marcher]};
 f.run(A);
 assert.equal(soldier.o,'i','a marching wave should not begin its assault early');
 assert.ok(A.stg);
 marcher.o='i';f.run(A);
 assert.equal(soldier.o,'a');
 assert.equal(soldier.tg,target);
 assert.equal(ram.o,'a');
 assert.equal(ram.tg,target);
 assert.equal(A.stg,null);
});

test('staged waves honour independent siege targets after 50-second staging timeout',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),siege=f.enemy('castle',32,32),ram=f.unit('ram'),
  marcher=f.unit('mil','m');
 const A={on:1,stg:{tg:target,siegeT:siege,t:49},wu:[ram,marcher]};
 f.run(A);
 assert.equal(ram.tg,siege,'siege units keep their selected priority target');
 assert.equal(ram.o,'a');
 assert.equal(marcher.o,'a','the staging timeout orders remaining marchers to attack');
 assert.equal(A.stg,null);
});

test('staged waves replace destroyed targets only with reachable enemy structures',()=>{
 const fallback= {k:'tc',x:25,y:20,t:0,hp:100};
 const inaccessible={k:'castle',x:11,y:11,t:0,hp:100};
 const f=stagedWaveFixture({route:(_u,b)=>b!==inaccessible});
 f.S.bs=[inaccessible,fallback];
 const dead=f.enemy('tc',32,32,0),soldier=f.unit(),A={on:1,stg:{tg:dead,siegeT:dead,t:10},wu:[soldier]};
 f.run(A);
 assert.equal(soldier.o,'a');
 assert.equal(soldier.tg,fallback);
 assert.equal(A.stg,null);
});

test('staged waves cancel without a reachable target and apply their original 90-second retry',()=>{
 const f=stagedWaveFixture({route:()=>false}),soldier=f.unit('mil','m'),dead=f.enemy('tc',20,20,0);
 f.S.bs=[f.enemy('tc')];
 const A={on:1,stg:{tg:dead,t:20},wu:[soldier]};
 f.run(A);
 assert.equal(A.on,0);
 assert.equal(A.nx,190);
 assert.equal(A.stg,null);
 assert.equal(soldier.o,'i');
 assert.equal(soldier.rp,0);
});


function economicRaidFixture({reachable=()=>true}={}){
 const S={t:1000,age:[1,2]},W=64,H=64,U={mil:{dmg:5},knight:{dmg:10}},PERS=[{r:1}],paths=[];
 const ctx=vm.createContext({S,W,H,U,PERS,isHostile:(t,enemy)=>enemy===0,
  goalNear:b=>b,gp:(x,y,r)=>({x,y,r}),
  path:(u,target)=>{paths.push({u,target});return reachable(u,target)?[{x:target.x,y:target.y}]:null}});
 vm.runInContext(policy+'\n'+offence+'\n;globalThis.economicRaid=aiManageEconomicRaids;',ctx);
 const unit=(o='i')=>({k:'knight',t:1,x:10,y:10,hp:90,ld:0,retreating:false,o,tg:null,p:[],rp:0});
 const site=(k='mill',x=26,y=26,hp=100)=>({k,t:0,x,y,s:2,hp,done:true});
 const tc={x:10,y:10};
 const A={on:0,stg:null,kn:new Set()};
 return {S,A,unit,site,tc,paths,run:(arm=[],difficulty=5)=>ctx.economicRaid(1,A,arm,tc,difficulty,0)};
}

test('economic raids send only reachable idle soldiers toward a known enemy economy site',()=>{
 const f=economicRaidFixture(),target=f.site();
 f.A.kn.add(target);
 const units=Array.from({length:5},()=>f.unit()),busy=f.unit('m');
 f.run([...units,busy]);
 assert.equal(f.A.rd.u.length,5);
 assert.equal(f.A.rd.t,1000);
 assert.equal(f.A.rn,1140,'highest-difficulty raid recurrence is preserved');
 assert.ok(units.every(u=>u.o==='a'&&u.tg===target&&u.p.length===0));
 assert.equal(busy.o,'m');
});

test('economic raids defer until sufficient units and available age/cooldown gates',()=>{
 const f=economicRaidFixture(),target=f.site(),units=Array.from({length:4},()=>f.unit());
 f.A.kn.add(target);
 f.S.age[1]=0;f.run(units);
 assert.equal(f.A.rd,undefined);
 f.S.age[1]=2;f.A.rn=1200;f.run(units);
 assert.equal(f.A.rd,undefined,'the next planned raid has not become due');
 f.A.rn=0;f.run(units.slice(0,3));
 assert.equal(f.A.rd,undefined,'three soldiers are below the minimum raid group');
});

test('economic raids retry a reachable alternative building and postpone fully blocked targets',()=>{
 const closest={k:'mill',t:0,x:19,y:19,s:2,hp:90};
 const alternate={k:'mine',t:0,x:34,y:34,s:2,hp:90};
 const f=economicRaidFixture({reachable:(_u,b)=>b!==closest});
 const units=Array.from({length:4},()=>f.unit());
 f.A.kn=new Set([closest,alternate]);f.run(units);
 assert.ok(f.A.rd);
 assert.ok(units.every(u=>u.tg===alternate));
 const g=economicRaidFixture({reachable:()=>false});
 g.A.kn.add(g.site());const other=Array.from({length:4},()=>g.unit());
 g.run(other);
 assert.equal(g.A.rd,undefined);
 assert.equal(g.A.rn,1045);
 assert.ok(other.every(u=>u.o==='i'));
});

test('economic raiders retire once their target is destroyed or the raid times out',()=>{
 const f=economicRaidFixture(),target=f.site(),units=Array.from({length:3},()=>f.unit('a'));
 units.forEach(u=>u.tg=target);
 f.A.rd={u:units,t:849};
 f.run([]);
 assert.equal(f.A.rd,null,'a raid older than 150 seconds is cancelled');
 assert.ok(units.every(u=>u.o==='m'&&u.tg===null&&u.p.length===1));
 const g=economicRaidFixture(),enemy=g.site(),group=Array.from({length:2},()=>g.unit('a'));
 group.forEach(u=>u.tg=enemy);
 g.A.rd={u:group,t:995};g.run([]);
 assert.ok(g.A.rd,'a live current raid remains active');
 enemy.hp=0;g.run([]);
 assert.equal(g.A.rd,null,'destroyed objectives cannot hold raiders indefinitely');
});

test('economic raids exclude retreating or invalid units from alive raid members',()=>{
 const f=economicRaidFixture(),target=f.site(),healthy=f.unit('a'),retreat=f.unit('a'),invalid=f.unit('a');
 healthy.tg=target;retreat.tg=target;invalid.tg=target;
 retreat.retreating=true;invalid.x=NaN;
 f.A.rd={u:[healthy,retreat,invalid],t:999};f.run([]);
 assert.equal(f.A.rd,null,'understrength surviving raid disbands');
 assert.equal(healthy.o,'m');
 assert.equal(retreat.o,'a');
 assert.equal(invalid.o,'a');
});

function offensiveLifecycleFixture({reachable=true}={}){
 const W=64,H=64,S={t:100,bs:[]},notifications=[],attempts=[];
 const ctx=vm.createContext({
  W,H,S,isHostile:(our,other)=>our!==other,
  gp:(x,y,r)=>({x,y,r}),
  path:(unit,destination)=>{attempts.push({unit,destination});return reachable?[destination]:null},
  note:message=>notifications.push(message)
 });
 vm.runInContext(offence+'\n;globalThis.remember=aiRememberEnemySites;globalThis.maintain=aiMaintainAttackWave;',ctx);
 const soldier=(o='a')=>({o,k:'mil',t:1,x:10,y:10,hp:100,ld:false,retreating:false,p:[],rp:0,tg:{hp:200}});
 const enemy=(x=12,y=12,t=0,hp=200)=>({k:'tc',x,y,t,hp});
 const tc={x:8,y:8};
 return {S,tc,soldier,enemy,notifications,attempts,
  remember:(A,my)=>ctx.remember(1,A,my),maintain:(A,diff=2)=>ctx.maintain(A,tc,diff)};
}
test('AI remembers only observed hostile structures and discards destroyed or allied sites',()=>{
 const f=offensiveLifecycleFixture(),near=f.enemy(),far=f.enemy(40,40),lost=f.enemy(17,17,0,0),ally=f.enemy(11,11,1);
 f.S.bs=[near,far,lost,ally];const scout=f.soldier('i'),A={kn:new Set([lost,ally])};
 f.remember(A,[scout]);
 assert.equal(A.kn.has(near),true);
 assert.equal(A.kn.has(far),false);
 assert.equal(A.kn.has(lost),false);
 assert.equal(A.kn.has(ally),false);
 far.x=11;far.y=12;f.remember(A,[scout]);assert.equal(A.kn.has(far),true);
 near.hp=0;f.remember(A,[scout]);assert.equal(A.kn.has(near),false);
});
test('AI pulls survivors home when wave strength drops below forty percent',()=>{
 const f=offensiveLifecycleFixture(),alive=f.soldier(),retreating=f.soldier(),dead=f.soldier();
 retreating.retreating=true;dead.hp=0;
 const A={on:1,stg:{t:80},wu:[alive,retreating,dead],ws:6,nx:0};
 f.maintain(A,2);
 assert.equal(A.on,0);assert.equal(A.stg,null);assert.equal(A.wu.length,1);
 assert.equal(A.nx,310,'difficulty 2 waits 210 seconds after retreat');
 assert.equal(alive.o,'m');assert.equal(alive.rp,1);assert.equal(alive.tg,null);
 assert.equal(alive.p.length,1);
 assert.equal(retreating.o,'a','already-retreating fighters stay under defensive control');
 assert.deepEqual(f.notifications,['The enemy army is retreating!']);
});
test('AI cancels an idle wave quietly and does not invent return paths',()=>{
 const f=offensiveLifecycleFixture(),idle=f.soldier('i'),other=f.soldier('i');
 const A={on:1,stg:{t:50},wu:[idle,other],ws:2,nx:0};
 f.maintain(A);
 assert.equal(A.on,0);assert.equal(A.stg,null);assert.equal(A.nx,0);
 assert.equal(f.attempts.length,0);
 assert.equal(f.notifications.length,0);
 const g=offensiveLifecycleFixture({reachable:false}),soldier=g.soldier();
 const B={on:1,stg:{t:60},wu:[soldier],ws:4,nx:0};g.maintain(B);
 assert.equal(B.on,0);assert.equal(soldier.o,'a');
 assert.equal(soldier.p.length,0,'unreachable home route leaves current orders untouched');
 assert.equal(B.nx,310);
});
test('AI keeps a healthy active wave on mission without spurious retreat orders',()=>{
 const f=offensiveLifecycleFixture(),roster=[f.soldier('a'),f.soldier('m'),f.soldier('a')];
 const A={on:1,stg:null,wu:roster,ws:3,nx:17};
 f.maintain(A,4);
 assert.equal(A.on,1);assert.equal(A.nx,17);
 assert.equal(f.notifications.length,0);assert.equal(f.attempts.length,0);
});
test('AI market balancing obeys live market, fifteen-second cooldown and sell/buy priorities',()=>{
 const actions=[],S={t:100},ctx=vm.createContext({S,trade:(team,resource,action)=>{actions.push([team,resource,action]);return true}});
 vm.runInContext(economy+'\n;globalThis.market=aiManageMarketTrade;',ctx);
 const market={k:'market',hp:100,done:true},A={},R={f:1200,w:1200,s:1200,g:100};
 ctx.market(1,A,[market],R);
 assert.deepEqual(actions,[[1,'f','sell']]);assert.equal(A.lastMarketTrade,100);
 S.t=114;ctx.market(1,A,[market],R);assert.equal(actions.length,1);
 S.t=115;R.f=20;R.w=30;R.s=25;R.g=700;
 ctx.market(1,A,[market],R);assert.deepEqual(actions[1],[1,'f','buy']);
 S.t=130;market.done=false;ctx.market(1,A,[market],R);assert.equal(actions.length,2);
});
test('AI market does not trade stone on buy, or start cooldown after failed orders',()=>{
 const actions=[],S={t:200},ctx=vm.createContext({S,trade:(t,k,action)=>{actions.push([k,action]);return false}});
 vm.runInContext(economy+'\n;globalThis.market=aiManageMarketTrade;',ctx);
 const A={},R={f:500,w:500,s:20,g:1000},market={k:'market',hp:100,done:true};
 ctx.market(1,A,[market],R);
 assert.equal(actions.length,0,'stone cannot be purchased automatically');
 R.f=50;ctx.market(1,A,[market],R);assert.deepEqual(actions,[['f','buy']]);
 assert.equal(A.lastMarketTrade,undefined,'failed trade does not throttle retries');
});

test('AI personality metadata and seeded army picker are policy-owned without gameplay changes',()=>{
 const engine=read('engine.js');
 for(const name of ['PERS','AIPN','AIPD','CATU','PW']){
  assert.match(policy,new RegExp(name+'='));
  assert.doesNotMatch(engine,new RegExp('(?:const |,)'+name+'='));
 }
 assert.match(policy,/function pickW\(/);
 assert.doesNotMatch(engine,/function pickW\(/);
 const start=policy.indexOf('const PERS=[');
 assert.ok(start>=0);
 const S={r:()=>.5};
 const result=vm.runInNewContext(policy.slice(start)+';({PERS,AIPN,AIPD,CATU,PW,pickW})',{S,aip:1});
 assert.equal(result.PERS.length,7);
 assert.equal(result.AIPN.length,7);
 assert.equal(result.AIPD.length,7);
 assert.equal(result.CATU.knight,'cav');
 assert.equal(result.PW[1].cav,1.6);
 assert.equal(result.pickW(['knight','arc']),'knight');
 assert.equal(result.pickW(['arc','knight']),'knight');
});

test('AI route fallback skips foreign farms, occupied farms and full resource worksites',async()=>{
 const {headlessGame}=await import('./helpers/headless-game.mjs');
 for(const occupied of ['foreign','farm','mine']){
  const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source+`;globalThis.run=code=>eval(code);
   kingdoms=2;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.age[1]=1;S.res[1].w=0;
   globalThis.blocked=addN('f',12,10,100);globalThis.bad=addN('${occupied==='mine'?'g':'f'}',13,10,100,${occupied==='mine'?0:1});bad.t=${occupied==='foreign'?0:1};
   globalThis.wood=addN('w',17,10,100);
   ${occupied==='foreign'?'':"globalThis.claimant=addU(1,'vil',13.5,11.5);claimant.o='g';claimant.tg=bad;claimant.ct=bad.k;"}
   ${occupied==='mine'?"for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&!(dx===0&&dy===1))S.g[(bad.y+dy)*W+bad.x+dx]=1;":''}
   globalThis.actor=addU(1,'vil',10.5,10.5);addB(1,'tc',20,20,true);
   const ordinaryPath=path;path=(u,goal)=>goal.hx===blocked.x+.5&&goal.hy===blocked.y+.5?null:ordinaryPath(u,goal);
   aiAssignIdleVillagers(1,[actor],[],[],{x:20,y:20},S.res[1],()=>0);
  `,sandbox);
  assert.equal(sandbox.run('actor.tg===wood'),true,occupied+' must not be assigned as a fallback');
  assert.equal(sandbox.run("actor.o==='g'&&actor.ct==='w'&&actor.p.length>0"),true);
  sandbox.run('for(let i=0;i<2400;i++)upU(actor,1/30)');
  assert.ok(sandbox.run('S.res[1].w')>=10,'the selected legal resource produces a real delivery');
 }
});


test('AI rebalancing routes a miner past a full worksite to an available deposit',async()=>{
 const {headlessGame}=await import('./helpers/headless-game.mjs');
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+`;globalThis.run=code=>eval(code);
 kingdoms=2;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.age[1]=1;
 globalThis.full=addN('g',13,10,100);globalThis.free=addN('g',20,10,100);
 globalThis.claimant=addU(1,'vil',13.5,11.5);claimant.o='g';claimant.tg=full;claimant.ct='g';
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&!(dx===0&&dy===1))S.g[(full.y+dy)*W+full.x+dx]=1;
 globalThis.actor=addU(1,'vil',10.5,10.5);actor.o='g';actor.ct='w';actor.car=actor.ret=0;
 aiRebal([actor],{f:600,w:900,g:0,s:400},1);
 `,sandbox);
 assert.equal(sandbox.run('actor.tg===free'),true);
 assert.equal(sandbox.run("actor.ct==='g'&&actor.p.length>0&&claimant.tg===full"),true);
});

test('interrupted workers deliver the original cargo before automated reassignment',()=>{
 const ctx=vm.createContext({W:32,H:32,U:{vil:{}},d2:(x,y,b)=>Math.hypot(x-b.x,y-b.y),
  path:()=>assert.fail('adjacent deliveries require no route'),mhp:()=>50});
 const files=['kingdom','simulation-resource-routing','simulation-unit-behaviour','ai-economy'];
 vm.runInContext(files.map(k=>read('js/'+k+'.js')).join('\n'),ctx);
 for(const t of [0,1]){
  const u={t,k:'vil',hp:40,x:4,y:5,car:7,ct:'w',o:'i',p:[],rp:0,cd:0};
  const home={t,k:'lumber',done:true,hp:100,x:5,y:5};
  ctx.S={vp:{enabled:true,g:1},civ:[0,0],us:[u],bs:[home],tech:[{},{}],pl:{gath:0},res:[{w:0,g:0},{w:0,g:0}]};
  if(t)ctx.aiAssignIdleVillagers(t,[u],[home],[],home,{},()=>0);
  else assert.ok(ctx.assignAutoVillager(u));
  assert.equal(u.ret,1);
  ctx.upU(u,.1);
  assert.deepEqual(ctx.S.res[t],{w:7,g:0});
  assert.equal(u.car,0);
  assert.equal(u.o,'i');
 }
});
test('an earlier idle worker cannot claim a farm during the farmer’s delivery',()=>{
 const field={t:1,k:'f',fm:true,amt:50,x:4,y:4};
 const u={k:'vil',t:1,hp:30,x:3,y:4,o:'i'};
 const farmer={...u,o:'g',tg:field,ret:1};
 const S={us:[u,farmer],nodes:[field],wt:[]};
 const find=vm.runInNewContext(read('js/simulation-resource-routing.js')+'\nfindNode',{S,W:32,H:32});
 assert.equal(find(u,'f'),null);
 farmer.hp=0;
 assert.equal(find(u,'f'),field);
});
test('a builder finishing a mine delivers wood before switching jobs',()=>{
 const u={k:'vil',t:0,x:5,y:4,hp:30,ct:'w',car:6,o:'b',tg:{k:'mine',t:0,hp:80,mh:80,done:true},p:[],rp:0,cd:0};
 const home={k:'tc',t:0,x:6,y:4,hp:100,done:true};
 const S={bs:[u.tg,home],us:[u],res:[{g:0,w:0}],pl:{gath:0},civ:[0],tech:[{}]};
 const tick=vm.runInNewContext(read('js/simulation-resource-routing.js')+'\n'+read('js/simulation-unit-behaviour.js')+'\nupU',
  {S,W:32,H:32,U:{vil:{}},d2:(x,y,b)=>Math.hypot(x-b.x,y-b.y)});
 tick(u,.1);
 assert.equal(u.ct,'w');
 tick(u,.1);
 assert.deepEqual(S.res[0],{g:0,w:6});
 assert.equal(S.pl.gath,6);
});

test('repair crews fall back to reachable, funded sites and skip evacuating workers',()=>{
 const f=buildingRepairFixture({reachable:(v,b)=>b.k!=='tc'});
 const tc=f.site(),castle=f.site('castle'),mill=f.site('mill');
 f.S.res[1].s=0;
 const idle=f.worker(),evac=f.worker(),retreat=f.worker();
 evac.aiEvac=true;retreat.retreating=true;
 f.run([tc,castle,mill],[idle,evac,retreat]);
 assert.equal(idle.tg,mill);
 assert.equal(f.attempts(),2,'Town Centre repair needs no stone, castle does');
 assert.equal(evac.o,'i');assert.equal(retreat.o,'i');
});
test('builders select nearby unstaffed foundations and ignore dead assignments',()=>{
 const f=idleVillagerFixture(),near=f.site('mill'),far=f.site('house');
 far.x=26;
 const a=f.villager(),b=f.villager(),dead={...f.villager('b'),tg:near,hp:0};
 f.run([a,b,dead],[far,near]);
 assert.equal(a.tg,near);
 assert.equal(b.tg,far);
});
test('siege repairs prioritise damage and bypass unaffordable or blocked machines',()=>{
 const unit=(k,hp)=>({k,t:1,hp,o:'i',x:5,y:5});
 const worker=unit('vil',40),blocked=unit('ram',15),target=unit('scor',25);
 const attempts=[];
 const repair=vm.runInNewContext(economy+'\naiRepairSiege',{
  S:{res:[{},{w:100,g:0}]},mhp:()=>100,mechanicalSiege:()=>true,canRepairSiege:()=>true,
  unitTrainingCost:(t,k)=>k==='bomb'?{g:100}:{w:100},d2:()=>2,SIEGE_REPAIR_RANGE:2,
  goalNear:b=>b,path:(v,b)=>{attempts.push(b.k);return b===blocked?null:[[5,5]]}
 });
 repair([worker],[unit('mang',50),target,blocked,unit('bomb',10)],[],{},[]);
 assert.deepEqual(attempts,['ram','scor']);
 assert.equal(worker.tg,target);
});

test('Town Centre reserves inbound places and protects the king before workers',()=>{
 const f=townCentreDefenceFixture(),king=f.soldier('king'),worker=f.soldier('vil','g'),incoming=f.soldier('vil','B');
 incoming.tg=f.tc;
 f.tc.cg=Array.from({length:13},()=>({k:'vil'}));
 const roster=[worker,king,incoming],raid=[{x:22,y:20,k:'mil'}];
 f.run([], [worker,incoming],roster,raid);
 assert.equal(king.o,'B');
 assert.equal(worker.o,'g');
 f.run([], [worker,incoming],roster,raid);
 assert.equal(worker.o,'g','repeated decisions do not overbook');
 f.tc.cg.pop();
 worker.tg={k:'w',amt:100,x:7,y:5};worker.ct='w';
 f.run([], [worker,incoming],roster,raid);
 assert.equal(worker.o,'B');
 assert.equal(worker.aiEvac.ct,'w');
 assert.equal(worker.aiEvac.tg.k,'w');
});
test('workers wait for the worksite to clear, then resume without losing the target',()=>{
 const f=evacuationFixture(),v=f.worker(),tc=f.shelter(),food=v.tg;
 f.run([v],[tc],[f.raider()]);
 v.x=22;v.y=22;
 f.S.t=125;
 f.run([v],[tc],[f.raider(5,6)]);
 assert.equal(v.o,'i');assert.equal(v.aiEvac.tg,food);
 f.run([v],[tc],[]);
 assert.equal(v.o,'g');assert.equal(v.tg,food);
});
test('returning villagers resume delivery before trying a depleted worksite',()=>{
 const f=evacuationFixture(),v=f.worker(),tc=f.shelter();
 v.ret=1;v.car=8;v.dropKey='lost';v.dropRetry=3;
 f.run([v],[tc],[f.raider()]);
 v.x=22;v.y=22;v.aiEvac.tg.amt=0;
 f.run([v],[tc],[]);
 assert.equal(v.o,'g');assert.equal(v.car,8);assert.equal(v.ret,1);
 assert.equal(v.dropKey,'');assert.equal(v.dropRetry,0);
 assert.equal(f.attempts.length,1,'no path back to the depleted target');
});
test('open-field escape finds a sideways exit and renews it under pursuit',()=>{
 const f=evacuationFixture({canPath:(v,goal)=>goal.y!==v.y}),v=f.worker();
 f.run([v],[],[f.raider()]);
 assert.equal(v.o,'m');assert.equal(f.attempts.length,2);
 v.p=[];f.S.t=109;
 f.run([v],[],[f.raider()]);
 assert.equal(v.aiEvac.until,117);assert.equal(v.p.length,1);
});
test('a distant raid cannot suppress a second raid with nearby defenders',()=>{
 const f=localDefenceFixture(),remote=f.base('mine',1,51,51),mill=f.base('mill',1);
 const enemy=f.raider(),guard=f.defender();
 f.protect([guard],[remote,mill],[f.raider(52,52),enemy]);
 assert.equal(guard.tg,enemy);
 assert.equal(f.A.lastRaidDefense,100);
});

test('raid planning weighs observed defences and brings idle survivors back to the shared target',()=>{
 const f=economicRaidFixture(),near=f.site('mill',18,18),far=f.site('mine',30,30);
 f.A.kn=new Set([near,far,f.site('tower',19,18)]);
 const squad=Array.from({length:5},()=>f.unit());
 f.run(squad);
 assert.ok(squad.every(u=>u.tg===far));
 squad[0].tg=null;squad[0].o='i';
 squad[1].tg=null;squad[1].o='G';
 squad[2].t=0;
 f.run();
 assert.equal(squad[0].tg,far);
 assert.equal(squad[1].o,'G');
 assert.ok(!f.A.rd.u.includes(squad[2]));
});

test('dead, embarked, converted and off-map observers cannot reveal economic targets',()=>{
 const f=offensiveLifecycleFixture(),A={},site=f.enemy(2,2);
 f.S.bs=[site];
 f.remember(A,[{hp:0},{ld:true},{t:0},{x:-1}].map(p=>({...f.soldier(),x:2,y:2,...p})));
 assert.equal(A.kn.size,0);
 f.remember(A,[{...f.soldier(),x:2,y:2}]);
 assert.ok(A.kn.has(site));
});

test('staged waves tolerate one late escort in five only after twenty seconds',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),wu=Array.from({length:5},()=>f.unit());
 const A={on:1,stg:{tg:target,t:81},wu};
 wu[0].o='m';
 f.run(A);assert.ok(A.stg);
 f.S.t++;
 wu[1].o='m';
 f.run(A);assert.ok(A.stg);
 wu[1].o='i';
 f.run(A);assert.equal(A.stg,null);
 assert.ok(wu.every(u=>u.o==='a'&&u.tg===target));
});

test('a late ram holds the formation and ignores a siege objective that changed sides',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),siege=f.enemy('castle'),ram=f.unit('ram','m');
 const A={on:1,stg:{tg:target,siegeT:siege,t:60},wu:[ram,...Array.from({length:4},()=>f.unit())]};
 f.run(A);assert.ok(A.stg);
 siege.t=1;ram.o='i';
 f.run(A);assert.equal(ram.tg,target);
});

test('staging replaces a converted target without commandeering converted or guarding soldiers',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),next=f.enemy('tower'),converted=f.unit(),guard=f.unit('mil','G'),soldier=f.unit();
 target.t=1;converted.t=0;f.S.bs=[target,next];
 const A={on:1,stg:{tg:target,t:60},wu:[converted,guard,soldier]};
 f.run(A);
 assert.equal(converted.o,'i');assert.equal(guard.o,'G');assert.equal(soldier.tg,next);
});

test('the neutral hill remains a valid staging objective',()=>{
 const f=stagedWaveFixture(),hill={k:'hill',t:-1,hp:1},soldier=f.unit();
 f.run({on:1,stg:{tg:hill,t:90},wu:[soldier]});
 assert.equal(soldier.tg,hill);
});

test('staged release leaves unavailable soldiers and support orders untouched',()=>{
 const f=stagedWaveFixture(),target=f.enemy(),ready=f.unit();
 const excluded=[{retreating:true},{ld:true},{t:0},{hp:0},{k:'mon'},{x:NaN},{o:'B'}]
  .map(change=>({...f.unit('mil','m'),...change}));
 const before=structuredClone(excluded);
 f.run({on:1,stg:{tg:target,t:0},wu:[ready,...excluded]});
 assert.equal(ready.tg,target);
 assert.deepEqual(excluded,before);
});
