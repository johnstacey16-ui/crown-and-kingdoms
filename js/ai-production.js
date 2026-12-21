/* AI production: paid units, technology and Town Centre growth.
 * Classic browser script with shared game state. Loaded before ai.js.
 * Behaviour and numeric thresholds are carried verbatim from ai.js.
 */
// Only existing units affect counter scores. A building may queue a unit
// during this pass, but it cannot change the field army until a later tick.
function aiLandCounterOrder(civ,composition,powderThreat,owned){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
 const plans=[
  {threat:powderThreat,minimum:2,units:['condottiero']},
  {threat:humanCav,minimum:2,units:['spear','camel']},
  {threat:civ===18?humanRanged:0,minimum:3,units:['huskarl']},
  {threat:humanRanged,minimum:3,units:['ghulam']},
  {threat:humanRanged,minimum:3,units:['skirm','knight','cata']},
  {threat:humanSiege,minimum:1,units:['knight','mil','scout']},
  {threat:civ===17?humanInf:0,minimum:4,units:['cavarch']},
  {threat:humanInf,minimum:4,units:['slinger','mang','scor','arc']}
 ];
 const choices=[];
 for(const {threat,minimum,units} of plans){
  if(!(threat>=minimum))continue;
  const strength=units.reduce((sum,k)=>sum+owned(k),0);
  const score=threat-2*strength;
  for(const k of units)choices.push({k,score,priority:score-4*owned(k)});
 }
 // Preserve the original two stable sorts. Equal adjusted priorities favour
 // the higher group score, then the declaration order above.
 choices.sort((a,b)=>b.priority-a.priority||b.score-a.score);
 return choices.map(choice=>choice.k);
}

function aiDockTrainingChoice(t,options,humanShips,owned,total){
 const escorts=owned('gal')+owned('fire');
 const cannonReady=S.age[t]>=3&&S.tech[t]?.chem&&options.includes('cgal');
 if(escorts&&(options.includes('dromon')||cannonReady)&&aiCoastalSiegeTargets(t).length){
  if(options.includes('dromon')&&total('dromon')<3)return 'dromon';
  if(cannonReady&&total('cgal')<Math.min(4,1+Math.floor(escorts/3)))return 'cgal';
 }
 const enemyShips=humanShips.length;
 if(!enemyShips)return;
 if(enemyShips>=4&&options.includes('demo')&&owned('fire')&&total('demo')<2)return 'demo';
 const enemyFire=humanShips.some(ship=>ship.k==='fire');
 if(enemyFire&&options.includes('hulk'))return 'hulk';
 if(options.includes('fire')&&humanShips.some(ship=>ship.k==='gal')&&
    total('fire')<Math.min(6,enemyShips*2))return 'fire';
 // Unlike land counters, fleet responses have a fixed preference order.
 if(enemyFire&&options.includes('longship'))return 'longship';
 if(options.includes('gal'))return 'gal';
}

function aiPlanMilitaryTraining(t,{my,vil,arm,bl,tc,R,humanArmy,humanShips,navalThreatCount,composition,relicHunt}){
 const counts=new Map();
 for(const unit of my)counts.set(unit.k,(counts.get(unit.k)||0)+1);
 const owned=k=>counts.get(k)||0;
 // Read live queues so each site sees only orders accepted by train().
 const queuedUnits=k=>aiQueuedUnits(bl,k);
 const total=k=>owned(k)+queuedUnits(k);
 const known=S.ai?.[t]?.kn;
 const breaching=arm.length>=8&&known&&[...known].some(b=>aiPetardWall(t,b));
 const needSiegeTower=breaching&&arm.filter(u=>INFARM.has(u.k)).length>=8&&
  !total('siegeTower')&&[...known].some(b=>siegeTowerEligibleWall(t,b));

 // Keep the Castle Age reserve unless a home attack needs immediate defence.
 const savingCastleAge=S.age[t]===1&&vil.length>=22&&arm.length>=8&&ageRequirements(t).ready&&
  !humanArmy.some(u=>d2(u.x,u.y,tc)<15);
 const ageReserve=savingCastleAge&&ageAdvanceOffer(t).cost;
 const affordable=k=>{
  const cost=unitTrainingCost(t,k);
  if(!can(t,cost))return false;
  return !savingCastleAge||k==='mercKipchak'||(!cost.f&&!cost.g)||
   (R.f-(cost.f||0)>=ageReserve.f&&R.g-(cost.g||0)>=ageReserve.g);
 };

 function withinLimit(b,k){
  switch(k){
   case 'trn': return false;
   case 'mon': return !relicHunt;
   case 'mil': return S.age[t]>0||total(k)<3;
   case 'fish':
   case 'demo': return total(k)<3;
   case 'gal': return total(k)<Math.min(12,Math.max(4,2+2*navalThreatCount));
   case 'fire':
   case 'longship':
   case 'hulk':
   case 'turtle': return total(k)<Math.min(8,Math.max(3,2+navalThreatCount));
   case 'dromon':
   case 'cgal': return total(k)<4;
   case 'siegeTower': return needSiegeTower&&!queuedUnits(k);
   case 'petard': return breaching&&total(k)<2;
   case 'scout': return total(k)<2;
   case 'cart':
   case 'cog': return aiCanExpandTrade(t,b,my,bl);
   default: return true;
  }
 }

 let landCounters;
 for(const b of bl){
  if(!b.done||!(b.hp>0)||!B[b.k]?.tr||b.k==='tc'||b.rs||!Array.isArray(b.q)||b.q.length>=2)continue;
  const options=trOf(b).filter(k=>unitTrainingUnlock(b,k,S).state==='available'&&
   affordable(k)&&withinLimit(b,k));
  if(!options.length)continue;

  let choice=['mercKipchak','siegeTower','petard'].find(k=>options.includes(k));
  if(!choice&&b.k==='dock'){
   choice=aiDockTrainingChoice(t,options,humanShips,owned,total);
  }else if(!choice){
   if(!landCounters){
    const powderThreat=humanArmy?.filter(u=>GUNPOWDER_UNITS.has(u.k)).length||0;
    landCounters=aiLandCounterOrder(S.civ?.[t],composition,powderThreat,owned);
   }
   choice=landCounters.find(k=>options.includes(k));
  }
  // Consume seeded randomness only when no preferred order was available.
  train(b,choice||pickW(options));
 }
}
// Research remains a separate, ordered phase after military queues.
// Preserve the original age-saving gates and technology score comparator.
function aiPlanResearch(t,{my,vil,arm,bl,tc,R,humanShips,composition}){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
const techContext={civId:S.civ?.[t],arm,vil,bl,my,humanCav,humanRanged,humanSiege,humanInf,humanShips};
const techPriority=k=>aiTechnologyPriority(k,techContext);
const nextAge=ageAdvanceOffer(t),agePrereqs=nextAge&&ageRequirements(t).ready;
const savingForAge=!!(nextAge&&agePrereqs&&vil.length>=10&&!tc.rs&&S.age[t]<3);
for(const b of bl)if(b.done&&b.hp>0&&rsOf(b).length&&!b.rs&&(!Array.isArray(b.q)||!b.q.length)){
 const choices=rsOf(b).filter(k=>{
  const e=TE[k],cavalryRequirement={pala:['knight',4],savar:['knight',4],huss:['scout',4],wingedHussar:['scout',2]}[k];
  if((aiArmyDependentCastleTech(k)||k==='ut2'||k==='eliteSteppe'||k==='ut17'||k==='ut18'||k==='ut18p')&&!techPriority(k))return false;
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
  if(k==='ut26'&&(!bl.some(site=>site.k==='dock'&&site.done&&site.hp>0)||!techPriority(k)))return false;
  if(k==='ut28p'&&vil.filter(u=>u.o==='g'&&u.ct==='w'&&u.hp>0&&!u.ld).length<3)return false;
  if(k==='ut15'&&!bl.some(site=>aiCanExpandTrade(t,site,my,bl)))return false;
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
