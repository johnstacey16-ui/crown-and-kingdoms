/* AI production: paid units, technology and Town Centre growth.
 * Classic browser script with shared game state. Loaded before ai.js.
 * Behaviour and numeric thresholds are carried verbatim from ai.js.
 */
// The strategic coordinator invokes production after constructing/advancing
// its economy. Keep all queue caps, age-saving and counter-choice decisions
// together; this helper does not own the tick cadence or the entity roster.
function aiPlanMilitaryTraining(t,{my,vil,arm,bl,tc,R,humanArmy,humanShips,navalThreatCount,composition,relicHunt}){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
 const powderThreat=humanArmy?.filter(u=>GUNPOWDER_UNITS.has(u.k)).length||0;
const queuedUnits=k=>aiQueuedUnits(bl,k);
// Breachers are reserved for an escorted push against known walls or gates.
const known=S.ai?.[t]?.kn;
const breaching=arm.length>=8&&known&&[...known].some(b=>aiPetardWall(t,b));
const needSiegeTower=breaching&&arm.filter(u=>INFARM.has(u.k)).length>=8&&
 !my.some(u=>u.k==='siegeTower')&&queuedUnits('siegeTower')===0&&[...known].some(b=>siegeTowerEligibleWall(t,b));
// Feudal→Castle advancement needs 800 food / 200 gold; otherwise
// constant paid soldier training can indefinitely consume the age-up budget.
// Keep normal defense/production while enemies are at the home Town Centre.
const savingCastleAge=S.age[t]===1&&vil.length>=22&&arm.length>=8&&ageRequirements(t).ready&&
 !humanArmy.some(u=>d2(u.x,u.y,tc)<15);
const affordableWhileSaving=k=>!savingCastleAge||k==='mercKipchak'||
 ((U[k].cost.f||0)===0&&(U[k].cost.g||0)===0)||
 (R.f-(U[k].cost.f||0)>=AG[2].cost.f&&R.g-(U[k].cost.g||0)>=AG[2].cost.g);
for(const b of bl)if(b.done&&b.hp>0&&B[b.k]?.tr&&b.k!=='tc'&&!b.rs&&Array.isArray(b.q)&&b.q.length<2){const o=trOf(b).filter(k=>U[trainingUnitKind(k)]&&can(t,typeof unitTrainingCost==='function'?unitTrainingCost(t,k):U[trainingUnitKind(k)].cost)&&(!relicHunt||k!=='mon')&&unitTrainingUnlock(b,k,S).state==='available'&&affordableWhileSaving(k)&&(typeof unitEffectiveAge==='function'?unitEffectiveAge(t,k):U[k].age)<=S.age[t]&&(k!=='mil'||S.age[t]>0||my.filter(u=>u.k==='mil').length+queuedUnits('mil')<3)&&k!=='trn'&&(k!=='fish'||my.filter(u=>u.k==='fish').length+queuedUnits('fish')<3)&&(k!=='gal'||my.filter(u=>u.k==='gal').length+queuedUnits('gal')<Math.min(12,Math.max(4,2+2*navalThreatCount)))&&(k!=='fire'||my.filter(u=>u.k==='fire').length+queuedUnits('fire')<Math.min(8,Math.max(3,2+navalThreatCount)))&&(!['longship','hulk','turtle'].includes(k)||my.filter(u=>u.k===k).length+queuedUnits(k)<Math.min(8,Math.max(3,navalThreatCount+2)))&&(k!=='demo'||my.filter(u=>u.k==='demo').length+queuedUnits('demo')<3)&&(k!=='siegeTower'||needSiegeTower&&queuedUnits('siegeTower')===0)&&(k!=='petard'||breaching&&my.filter(u=>u.k==='petard').length+queuedUnits('petard')<2)&&(!['cgal','dromon'].includes(k)||my.filter(u=>u.k===k).length+queuedUnits(k)<4)&&(k!=='scout'||my.filter(u=>u.k==='scout').length+queuedUnits('scout')<2)&&(k!=='cart'||(my.filter(u=>u.k==='cart').length+queuedUnits('cart')<2&&S.bs.some(b2=>b2.t!==t&&b2.k==='market'&&b2.done&&b2.hp>0&&!isHostile(t,b2.t)&&Math.hypot(b2.x-b.x,b2.y-b.y)>=10)))&&(k!=='cog'||(my.filter(u=>u.k==='cog').length+queuedUnits('cog')<2&&S.bs.some(b2=>b2.t!==t&&b2.k==='dock'&&b2.done&&b2.hp>0&&!isHostile(t,b2.t)&&Math.hypot(b2.x-b.x,b2.y-b.y)>=10))));if(o.length){const isDock=b.k==='dock',enemyShips=humanShips.length,counterPlans=isDock?(enemyShips?[{threat:enemyShips,units:humanShips.some(u=>u.k==='fire')?['longship','gal']:['gal']}]:[]):[{threat:powderThreat,minimum:2,units:['condottiero'],own:['condottiero']},{threat:humanCav,minimum:2,units:['spear','camel'],own:['spear','camel']},{threat:S.civ?.[t]===18?humanRanged:0,minimum:3,units:['huskarl'],own:['huskarl']},{threat:humanRanged,minimum:3,units:['ghulam'],own:['ghulam']},{threat:humanRanged,minimum:3,units:['skirm','knight','cata'],own:['skirm','knight','cata']},{threat:humanSiege,minimum:1,units:['knight','mil','scout'],own:['knight','mil','scout']},{threat:S.civ?.[t]===17?humanInf:0,minimum:4,units:['cavarch'],own:['cavarch']},{threat:humanInf,minimum:4,units:['slinger','mang','scor','arc'],own:['slinger','mang','scor','arc']}].filter(p=>p.threat>=p.minimum).map(p=>({...p,score:p.threat-my.filter(u=>p.own.includes(u.k)).length*2})).sort((a,b)=>b.score-a.score);const counterChoices=counterPlans.flatMap(p=>p.units.map(k=>({k,score:p.score,owned:my.filter(u=>u.k===k).length}))).filter(q=>o.includes(q.k)).sort((a,b)=>(b.score-a.score)+(a.owned-b.owned)*4);const hulkCounter=isDock&&o.includes('hulk')&&humanShips.some(ship=>ship.k==='fire');const fireCounter=isDock&&enemyShips>0&&o.includes('fire')&&humanShips.some(u=>u.k==='gal')&&my.filter(u=>u.k==='fire').length+queuedUnits('fire')<Math.min(6,enemyShips*2);const demoCounter=isDock&&enemyShips>=4&&o.includes('demo')&&my.some(u=>u.k==='fire')&&my.filter(u=>u.k==='demo').length+queuedUnits('demo')<2;const dromonPlan=isDock&&o.includes('dromon')&&aiCoastalSiegeTargets(t).length>0&&my.some(u=>u.k==='gal'||u.k==='fire')&&my.filter(u=>u.k==='dromon').length+queuedUnits('dromon')<3;const cannonPlan=isDock&&S.age[t]>=3&&S.tech[t]?.chem&&o.includes('cgal')&&aiCoastalSiegeTargets(t).length>0&&my.some(u=>u.k==='gal'||u.k==='fire')&&my.filter(u=>u.k==='cgal').length+queuedUnits('cgal')<Math.min(4,1+Math.floor(my.filter(u=>u.k==='gal'||u.k==='fire').length/3));train(b,o.includes('mercKipchak')?'mercKipchak':o.includes('siegeTower')?'siegeTower':o.includes('petard')?'petard':dromonPlan?'dromon':cannonPlan?'cgal':demoCounter?'demo':hulkCounter?'hulk':fireCounter?'fire':counterChoices[0]?.k||pickW(o))}}
}
// Research remains a separate, ordered phase after military queues.
// Preserve the original age-saving gates and technology score comparator.
function aiPlanResearch(t,{my,vil,arm,bl,tc,R,humanShips,composition}){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
const techContext={civId:S.civ?.[t],arm,vil,bl,my,humanCav,humanRanged,humanSiege,humanInf,humanShips};
const techPriority=k=>aiTechnologyPriority(k,techContext);
const nextAge=AG[S.age[t]+1],agePrereqs=nextAge&&ageRequirements(t).ready;
const savingForAge=!!(nextAge&&agePrereqs&&vil.length>=10&&!tc.rs&&S.age[t]<3);
for(const b of bl)if(b.done&&b.hp>0&&rsOf(b).length&&!b.rs&&(!Array.isArray(b.q)||!b.q.length)){
 const choices=rsOf(b).filter(k=>{
  const e=TE[k],cavalryRequirement={pala:['knight',4],savar:['knight',4],huss:['scout',4],wingedHussar:['scout',2]}[k];
  if((aiArmyDependentCastleTech(k)||k==='ut2'||k==='eliteSteppe')&&!techPriority(k))return false;
  if((k==='ut18'||k==='ut18p')&&!bl.some(aiWorkingBarracks))return false;
  if(k==='ut17p'){
   techContext.atheismPriority??=aiAtheismPriority(t);
   if(!techContext.atheismPriority)return false;
  }
  if(cavalryRequirement){
   const [kind,minimum]=cavalryRequirement;
   const candidates=k==='wingedHussar'?my:arm;
   if(candidates.filter(u=>u.k===kind&&!u.ld).length<minimum)return false;
  }
  // Advanced economic investments need a real workforce on that resource.
  if(e?.miningResource&&vil.filter(u=>u.hp>0&&!u.ld&&u.o==='g'&&u.ct===e.miningResource).length<3)return false;
  if((k==='careening'||k==='dryDock')&&!my.some(u=>u.hp>0&&!u.ld&&U[u.k]?.sh&&U[u.k].dmg>0))return false;
  if(k==='guilds'&&S.t-(S.ai?.[t]?.lastMarketTrade??-Infinity)>120)return false;
  if(k==='caravan'&&!my.some(u=>(u.k==='cart'||u.k==='cog')&&u.hp>0&&!u.ld&&u.tradeDestKey&&!u.tradePaused))return false;
  // Match the weapon used in combat, including Donjons and Fortified Churches.
  if((k==='slit'||k==='gtow'||k==='keep')&&!bl.some(d=>d.done&&d.hp>0&&B[d.k]?.atk==='tw'))return false;
  if(k==='heatedShot'&&(!humanShips.length||!bl.some(defence=>defence.done&&defence.hp>0&&(defence.k==='tower'||defence.k==='castle'))))return false;
  if(k==='bombardTower'&&(!bl.some(defence=>defence.done&&defence.hp>0&&defence.k==='tower')||R.g<B.bombardTower.cost.g||R.s<B.bombardTower.cost.s))return false;
  if(AI_DOCK_LINES.has(k)&&!aiDockRecipients(k,my,bl))return false;
  if(k==='demolitionShip'&&!my.some(u=>u.k==='demo'&&u.hp>0&&!u.ld))return false;
  if((k==='fishingLines'||k==='gillnets')&&!my.some(u=>u.k==='fish'&&u.hp>0&&!u.ld))return false;
  if((k==='clinkerConstruction'||k==='carvelHull')&&!my.some(u=>u.hp>0&&!u.ld&&U[u.k]?.sh))return false;
  if(!e||researchAutomaticPrerequisite(S.civ?.[t],k)||S.tech[t][k]||bl.some(other=>other.rs&&other.rs.k===k)||researchEffectiveAge(b,k,S.civ)>S.age[t]||(e.pre&&!S.tech[t][e.pre])||!can(t,researchCost(b,k)))return false;
 if(k==='ut33p'&&!aiNeedsRevolution(t,tc,vil,arm,R.f-researchCost(b,k).f))return false;
 if(savingForAge&&k!=='loom'&&k!=='gath'&&k!=='wheel'&&k!=='axe'&&k!=='saw'){return aiCanResearchWhileSaving(R,researchCost(b,k),nextAge.cost)}
 return true});
 choices.sort((a,b)=>techPriority(b)-techPriority(a));
 if(choices.length)research(b,choices[0])
}
}
// Allow two live centres once the economy supports expansion, and a third in Imperial.
// Town Centres still obey real building costs, available builders and terrain.
function aiTownCentreLimit(age,seconds,workers,mode,civId){
 if(mode===6||age<(civId===31?1:2)||seconds<900||workers<24)return 1;
 return age>=3&&seconds>=1500&&workers>=36?3:2;
}
// Count queued villagers across *all* completed centres before scheduling.
// Secondary centres may grow the economy in parallel while the primary saves
// space for essential Town Centre research and age advancement.
function aiTrainTownVillagers(t,vil,bl,tc){
 if(aiSavingAgeFood(t,vil.length))return 0;
 const centres=bl.filter(b=>b&&b.t===t&&b.k==='tc'&&b.done&&b.hp>0&&Array.isArray(b.q));
 if(!centres.length)return 0;
 const base=([12,18,26,32,38,44][diff]*PERS[aip].v|0);
 const goal=Math.min(60,Math.max(base,S.age[t]>=2?24:0)+
  (centres.length>=2?12:0)+(centres.length>=3?12:0));
 let total=vil.length+centres.reduce((n,b)=>n+b.q.filter(q=>q&&q.k==='vil').length,0);
 let trained=0;
 const cost=unitTrainingCost(t,'vil');
 for(const centre of centres){
  if(total>=goal||!can(t,cost))break;
  if(centre.rs||centre.q.length>=2)continue;
  if(centre===tc&&aiTownTechReady(t,tc,vil.length))continue;
  if(train(centre,'vil')){total++;trained++}
 }
 return trained;
}
