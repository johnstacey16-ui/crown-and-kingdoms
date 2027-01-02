/* AI production: paid units, technology and Town Centre growth.
 * Classic browser script with shared game state. Loaded before ai.js.
 * Behaviour and numeric thresholds are carried verbatim from ai.js.
 */
// Only existing units affect counter scores. A building may queue a unit
// during this pass, but it cannot change the field army until a later tick.
function aiLandCounterOrder(civ,composition,powderThreat,owned){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
 const meso=civ===19||civ===20;
 const antiCavalry=['spear','camel'];
 if(civ===3||civ===7)antiCavalry.push('varangian');
 if([10,24,28].includes(civ))antiCavalry.push('fireLancer');
 const antiInfantry=['mountedXbow','slinger','mang','scor','arc'];
 if(civ===10||civ===24)antiInfantry.unshift('rocketCart');
 const plans=[
  {threat:powderThreat,minimum:2,units:['condottiero']},
  {threat:humanCav,minimum:2,units:civ===48?['jomsviking',...antiCavalry]:civ===46?['templeGuard',...antiCavalry]:civ===45?['bolas',...antiCavalry]:antiCavalry},
  {threat:meso?humanRanged:0,minimum:3,units:['eagleScout','eagle']},
  {threat:civ===50?humanInf:0,minimum:2,units:['jarl']},
  {threat:civ===49?humanRanged:0,minimum:2,units:['hearth']},
  {threat:civ===47?humanInf:0,minimum:2,units:['ibirapema','blackwood']},
  {threat:civ===46?humanRanged:0,minimum:2,units:['guecha','champi']},
  {threat:civ===21||civ===45?humanRanged:0,minimum:3,units:['champi']},
  {threat:civ===18?humanRanged:0,minimum:3,units:['huskarl']},
  {threat:humanRanged,minimum:3,units:['ghulam']},
  {threat:humanRanged,minimum:3,units:['genitour','skirm','knight','cata']},
  {threat:humanSiege,minimum:1,units:meso?['eagleScout','eagle']:civ===45?['kona','champi']:civ===21?['champi']:civ===40?['knight','mil','legionary','scout']:['knight','mil','scout']},
  {threat:civ===17?humanInf:0,minimum:4,units:['cavarch']},
  {threat:humanInf,minimum:4,units:antiInfantry}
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
 const escorts=['gal','fire','longship','hulk','turtle','caravel','thirisadai']
  .reduce((n,k)=>n+owned(k),0);
 const cannonReady=S.age[t]>=3&&S.tech[t]?.chem&&options.includes('cgal');
 const artillery=options.includes('louChuan')?'louChuan':'catapultGalleon';
 const catapultReady=S.age[t]>=3&&options.includes(artillery);
 if(escorts&&(options.includes('dromon')||cannonReady||catapultReady)&&aiCoastalSiegeTargets(t).length){
  if(catapultReady&&total(artillery)<Math.min(4,1+Math.floor(escorts/3)))return artillery;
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
 // Add one regional escort per three standard escorts against larger fleets.
 if(enemyShips>=3){
  const quota=1+Math.floor((total('gal')+total('fire'))/3);
  const regional=['caravel','thirisadai','turtle','longship','hulk'].find(k=>options.includes(k)&&total(k)<quota);
  if(regional)return regional;
 }
 if(options.includes('gal'))return 'gal';
}

function aiPlanMilitaryTraining(t,{my,vil,arm,bl,tc,R,humanArmy,humanShips,navalThreatCount,composition,relicHunt,ageSiteReserve}){
 const counts=new Map();
 for(const unit of my)counts.set(unit.k,(counts.get(unit.k)||0)+1);
 const owned=k=>counts.get(k)||0;
 // Read live queues so each site sees only orders accepted by train().
 const queuedUnits=k=>aiQueuedUnits(bl,k);
 const total=k=>owned(k)+queuedUnits(k);
 const known=S.ai?.[t]?.kn;
 // Commit a small raiding group only against an economy already scouted.
 const raidTarget=S.civ?.[t]===17&&known&&[...known].some(b=>b&&b.hp>0&&b.done&&
  ['mill','mine','lumber','settlement','market','house','dock'].includes(b.k)&&isHostile(t,b.t));
 const breaching=arm.length>=8&&known&&[...known].some(b=>aiPetardWall(t,b));
 const needSiegeTower=breaching&&arm.filter(u=>INFARM.has(u.k)).length>=8&&
  !total('siegeTower')&&[...known].some(b=>siegeTowerEligibleWall(t,b));

 // Keep the Castle Age reserve unless a home attack needs immediate defence.
 // An unlaunched first offensive needs its actual difficulty-scaled force.
 // Otherwise hard AI can stop buying soldiers at eight, never launch,
 // and spend the next age waiting for gold instead of mounting a push.
 const standardSkirmish=S.age[t]===1&&typeof cmp!=='undefined'&&!cmp;
 const firstPush=standardSkirmish&&!(S.ai?.[t]?.wave>0);
 // A visibly damaged capital is the next real objective, not a reason
 // to freeze reinforcements while the surviving first wave is weakened.
 const exposedCapital=standardSkirmish&&vm===0&&S.ai?.[t]?.wave>0&&known&&[...known].find(b=>b&&b.k==='tc'&&b.done&&b.hp>0&&b.hp<b.mh&&isHostile(t,b.t));
 const critical=exposedCapital&&exposedCapital.hp<=exposedCapital.mh*.4;
 // An attacked, scouted capital with no visible defending combat units
 // is worth a full paid follow-up; hidden defenders never grant savings.
 const undefended=exposedCapital&&!humanArmy.some(e=>U[e.k]?.dmg>3&&d2(e.x,e.y,exposedCapital)<12&&
  my.some(u=>u.hp>0&&!u.ld&&Math.hypot(u.x-e.x,u.y-e.y)<=unitSight(u)));
 const finishPush=critical||undefended;
 const baseWave=firstPush||finishPush?Math.round([12,14,18,22,26,30][diff]*PERS[aip].n):8;
 const followupNeed=finishPush&&!critical?Math.min(60,Math.round(([12,14,18,22,26,30][diff]+Math.min(S.ai[t].wave,8)*[2,3,3,4,5,5][diff])*PERS[aip].n)):baseWave;
 const minimumReserveArmy=firstPush?aiOpeningWaveNeed(baseWave,1,0):finishPush?followupNeed:8;
 // The Town Centre reserves age food from 16 workers. Smaller economies
 // can never reach 22 while saving. Fund two attacks first, then apply
 // the usual reserve and keep the scouted-capital and defence exceptions.
 const stalledEconomy=standardSkirmish&&vil.length>=16&&vil.length<22&&S.ai[t].wave>=2;
 const fightingArmy=firstPush||finishPush||stalledEconomy?arm.filter(u=>U[u.k]?.dmg>0&&!u.ld&&!u.retreating).length:arm.length;
 const savingCastleAge=S.age[t]===1&&(vil.length>=22||stalledEconomy)&&fightingArmy>=minimumReserveArmy&&ageRequirements(t).ready&&
  !humanArmy.some(u=>d2(u.x,u.y,tc)<15);
 const ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t]);
 const ancientSaving=ancient&&S.age[t]<3&&vil.length>=(S.age[t]===0?12:16)&&(S.age[t]===0||arm.length>=8)&&ageRequirements(t).ready&&!humanArmy.some(u=>d2(u.x,u.y,tc)<15);
 const ageReserve=(savingCastleAge||ancientSaving)&&ageAdvanceOffer(t).cost;
 const affordable=k=>{
  const cost=unitTrainingCost(t,k);
  if(!can(t,cost)||ageSiteReserve&&cost.w&&R.w-cost.w<(ageSiteReserve.cost.w||0))return false;
  return !ageReserve||k==='mercKipchak'||(!cost.f&&!cost.g)||
   Object.keys(ageReserve).every(r=>R[r]-(cost[r]||0)>=ageReserve[r]);
 };

 function withinLimit(b,k){
  switch(k){
   case 'trn': return false;
   case 'mon': return !relicHunt;
   case 'missionary': return total(k)<2&&!relicHunt;
   case 'champi':
   case 'mil':
   case 'rorClub': return S.age[t]>0||total(k)<3;
   case 'rorSlinger': return total(k)<10;
   case 'rorScoutShip': return total(k)<Math.min(12,Math.max(4,2+2*navalThreatCount));
   case 'rorFireShip': return total(k)<6;
   case 'rorCatapultShip': return total(k)<4;
   case 'rorScout': return total(k)<2;
   case 'fish':
   case 'demo': return total(k)<3;
   case 'gal': return total(k)<Math.min(12,Math.max(4,2+2*navalThreatCount));
   case 'fire':
   case 'caravel':
   case 'thirisadai':
   case 'longship':
   case 'hulk':
   case 'turtle': return total(k)<Math.min(8,Math.max(3,2+navalThreatCount));
   case 'louChuan':
   case 'catapultGalleon':
   case 'dromon':
   case 'cgal': return total(k)<4;
   case 'siegeTower': return needSiegeTower&&!queuedUnits(k);
   case 'petard': return breaching&&total(k)<2;
   case 'mountedTreb':
   case 'tractionTreb':
   case 'warChariot': return total(k)<3;
   case 'sunJian':
   case 'caoCao':
   case 'liuBei': return total(k)<1;
   case 'scout': return total(k)<2;
   case 'cart':
   case 'cog': return aiCanExpandTrade(t,b,my,bl);
   default: return true;
  }
 }

 if(S.civ?.[t]===56&&typeof orderImmortalMode==='function'&&(composition.humanCav||composition.humanInf)){
  const weapon=(composition.humanCav||0)>=(composition.humanInf||0)?'spear':'bow';
  for(const u of my.filter(u=>u.hp>0&&!u.ld&&['immortal','immortalBow'].includes(u.k)&&S.t>=(u.classicalSwitchAt||0))){
   if((weapon==='spear')===(u.k==='immortal'))continue;
   if(orderImmortalMode([u],weapon,t))u.classicalSwitchAt=S.t+12;
  }
 }
 let landCounters;
 for(const b of bl){
  if(!b.done||!(b.hp>0)||!B[b.k]?.tr||b.k==='tc'||b.rs||!Array.isArray(b.q)||b.q.length>=2)continue;
  const options=trOf(b).filter(k=>unitTrainingUnlock(b,k,S).state==='available'&&
   affordable(k)&&withinLimit(b,k));
  if(!options.length)continue;

  let choice=['mercKipchak','siegeTower','petard'].find(k=>options.includes(k));
  if(!choice&&(typeof isClassicalCivilization==='function'&&isClassicalCivilization(S.civ?.[t]))){const unique=CIV[S.civ[t]].uu;if(options.includes(unique)&&total(unique)<4)choice=unique;else if(options.includes('hoplite')&&total('hoplite')<8)choice='hoplite';else if(options.includes('phalangite')&&total('phalangite')<8)choice='phalangite';else if(options.includes('sannahya')&&total('sannahya')<4)choice='sannahya';else if(options.includes('persChariot')&&total('persChariot')<4)choice='persChariot';}
  if(!choice&&typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])){const preferred=b.k==='dock'?['rorScoutShip','rorFireShip','rorCatapultShip']:b.k==='stable'?(composition.humanCav>=2?['rorCamel','rorCavalry','rorChariot']:['rorCavalry','rorChariot','rorElephant','rorScout']):b.k==='rng'?['rorBow','rorChariotArcher']:b.k==='siege'?['rorStoneThrower','rorBallista']:['rorHoplite','rorClub','rorSlinger'];choice=preferred.filter(k=>options.includes(k)).sort((a,b)=>total(a)-total(b))[0];}
  if(!choice&&raidTarget&&total('tarkan')<3&&options.includes('tarkan'))choice='tarkan';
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
// These early investments can proceed while the AI saves for the next age.
const AI_AGE_SAVING_EXCEPTIONS=new Set(['loom','gath','wheel','axe','saw']);
// A zero score for these technologies means there is no current beneficiary.
const AI_CONDITIONAL_RESEARCH=new Set(['ut0','ut39','ut42','ut38p','hoardings','theocracy','ut2','eliteSteppe','ut17','ut18','ut18p','ut26']);

function aiPlanResearch(t,{my,vil,arm,bl,tc,R,humanShips,composition,ageSiteReserve}){
 const {humanCav,humanRanged,humanSiege,humanInf}=composition;
 const techContext={civId:S.civ?.[t],arm,vil,bl,my,humanCav,humanRanged,humanSiege,humanInf,humanShips};
 const techPriority=k=>aiTechnologyPriority(k,techContext);
 const nextAge=ageAdvanceOffer(t),agePrereqs=nextAge&&ageRequirements(t).ready;
 const savingForAge=!!(nextAge&&agePrereqs&&vil.length>=10&&!tc.rs&&S.age[t]<3);
 const pending=new Set();
 for(const site of bl)if(site.rs)pending.add(site.rs.k);

 for(const b of bl){
  if(!b.done||!(b.hp>0)||b.rs||(Array.isArray(b.q)&&b.q.length))continue;
  let best=null,bestScore=-Infinity;
  for(const k of rsOf(b)){
   if(!TE[k]||pending.has(k)||researchAutomaticPrerequisite(techContext.civId,k))continue;
   if(researchProgress(b,k,S).state!=='available')continue;

   // Quote each option once. Payment and the final legality check stay in research().
   const cost=researchCost(b,k);
   if(!can(t,cost)||ageSiteReserve&&cost.w&&R.w-cost.w<(ageSiteReserve.cost.w||0))continue;
   if(savingForAge&&!AI_AGE_SAVING_EXCEPTIONS.has(k)&&!aiCanResearchWhileSaving(R,cost,nextAge.cost))continue;
   if(k==='ut33p'&&!aiNeedsRevolution(t,tc,vil,arm,R.f-cost.f))continue;
   if(!aiResearchHasDemand(t,k,techContext,R))continue;
   if(k==='ut17p'){
    techContext.atheismPriority??=aiAtheismPriority(t);
    if(!techContext.atheismPriority)continue;
   }

   // The roster is fixed for this pass. Resources and queues change at each site.
   techContext.armyCounts??=aiResearchArmyCounts(arm);
   if(b.k==='smith')techContext.smithCounts??=aiBlacksmithCounts(t,my,bl);
   const score=techPriority(k);
   if(b.k==='smith'&&!score)continue;
   if(!score&&(aiArmyDependentCastleTech(k)||AI_CONDITIONAL_RESEARCH.has(k)))continue;
   // Strict comparison keeps the first menu entry on ties, as in a stable sort.
   if(score>bestScore){
    best=k;
    bestScore=score;
   }
  }
  if(best!==null){
   research(b,best);
   // Rejected and instantaneous orders do not leave a queue reservation.
   if(b.rs)pending.add(b.rs.k);
  }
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
