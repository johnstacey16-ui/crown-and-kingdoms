/* Crown & Kingdoms — economic, defensive, and naval AI. Loaded after simulation.js. */
/* ===== ENEMY AI (same rules as player; no resource or damage bonuses) ===== */
function ai(dt){if(!Number.isFinite(dt)||dt<=0)return;for(let t=1;t<S.teamN;t++)if(!Array.isArray(S.humanTeams)||!S.humanTeams.includes(t))aiTeam(t,dt)}
// Build the strategic roster once per AI decision. Keep garrisoned units in
// total ownership counts, but exclude them from active worker/army/fleet groups.
// A completed, living Town Centre takes priority over an unfinished fallback.
function aiTeamRoster(t){
 const my=[],vil=[],arm=[],fish=[],scouts=[],galleys=[],bl=[];let tc=null;
 for(const u of S.us)if(u&&u.t===t&&u.hp>0&&U[u.k]){
  my.push(u);
  if(u.k==='vil'&&!u.ld)vil.push(u);
  else if(!u.ld&&!U[u.k].sh&&u.k!=='scout'&&u.k!=='rorScout'&&u.k!=='king'&&u.k!=='cart'&&!u.retreating)arm.push(u);
  if(u.k==='fish'&&!u.ld)fish.push(u);
  if((['scout','camelscout','rorScout'].includes(u.k)||['champi','eagleScout'].includes(u.k)&&S.age[t]===0&&!scouts.length)&&!u.ld)scouts.push(u);
  if(['gal','fire','demo','cgal','turtle','caravel','thirisadai','dromon','longship','hulk'].includes(u.k)&&!u.ld)galleys.push(u);
  else if(['louChuan','catapultGalleon','lembos','rorScoutShip','rorFireShip','rorCatapultShip'].includes(u.k)&&!u.ld)galleys.push(u)
 }
 for(const b of S.bs)if(b&&b.t===t&&b.hp>0){
  bl.push(b);
  if(b.k==='tc'&&b.hp>0&&(!tc||(!tc.done&&b.done)))tc=b
 }
 return {my,vil,arm,fish,scouts,galleys,bl,tc}
}
// Counts deliberately use the same live hostile roster supplied by ai-policy;
// classification thresholds are kept unchanged for formation counters.
function aiHostileComposition(humanArmy){
 return {
  humanCav:humanArmy.filter(u=>CAVARM.has(u.k)||u.k==='cavarch'||u.k==='genitour'||u.k==='camelArcher'||u.k==='mountedXbow'||u.k==='kipchak').length,
  humanRanged:humanArmy.filter(u=>ARCHARM.has(u.k)&&u.k!=='rathaM').length,
  humanSiege:humanArmy.filter(u=>LAND_SIEGE_WEAPONS.has(u.k)).length,
  humanInf:humanArmy.filter(u=>INFARM.has(u.k)).length
 }
}

// Re-evaluate at the strategy cadence. Leave a gap between thresholds to
// avoid oscillating as two units jostle at the edge of melee range.
function aiRathaStances(army){
 for(const u of army){
  if((u.k!=='ratha'&&u.k!=='rathaM')||u.o!=='a'||u.wind>0||u.retreating)continue;
  const target=u.tg;
  if(!(target?.hp>0)||target.ld||!isHostile(u.t,target.t))continue;
  const distance=d2(u.x,u.y,target);
  const mode=u.k==='ratha'&&distance<=U.rathaM.rng?'melee':
   u.k==='rathaM'&&distance>1.5?'ranged':null;
  // The player command clears the route. Retain the strategic target and
  // let the combat simulation recalculate a route for the new reach.
  if(mode&&setRathaMode(u,mode)){u.o='a';u.tg=target}
 }
}

function aiTeam(t,dt){if(!S||!Number.isInteger(t)||t<=0||t>=S.teamN||!Number.isFinite(dt)||dt<=0||!S.res?.[t])return;const A=S.ai[t]||(S.ai[t]={cd:1,wave:0,nx:0,kn:new Set()});A.cd-=dt;if(A.cd>0)return;A.cd=([4.5,3.2,2.4,1.8,1.35,1.05][diff])*(1+(t-1)*.05);const R=S.res[t],{my,vil,arm:fieldArmy,fish,scouts,galleys,bl,tc}=aiTeamRoster(t);if(!tc)return;
const skirmish=!cmp;
const relicHunt=!!(skirmish&&S.rel?.length);
const activeWave=A.on||A.stg?A.wu:undefined;
if(relicHunt)aiCollectRelics(t,my,bl,activeWave);
const {hostileFleet,hostileShips,humanArmy,humanShips,navalThreatCount}=aiClassifyHostileForces(t);
if(skirmish)aiAssignMonkConversions(my,humanArmy,activeWave);
const arm=skirmish?fieldArmy.filter(u=>(u.k!=='mon'&&u.k!=='missionary')||u.o!=='r'&&u.o!=='v'&&!u.rel):fieldArmy;
aiShareResources(t,A,R);
aiRetreat(t,my,tc,bl);
if(S.civ?.[t]===38)aiRathaStances(arm);
aiTradeEscorts(A,my,arm,galleys,hostileFleet,humanArmy);
aiManageFleetRepairs(t,my);
const cnt=k=>bl.filter(b=>b.k===k&&b.hp>0).length;
const support=populationSupportKind(t);
const stableAllowed=civilizationBuildingAllowed('stable',t),ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t]);
if(popOf(t)+5>capOf(t)&&capOf(t)<popLimit&&bl.filter(b=>b.k===support&&b.hp>0&&!b.done).length<1+(vil.length>=18)+(vil.length>=28))aiBuild(vil,support,t);
aiTrainTownVillagers(t,vil,bl,tc);
if(S.age[t]>=1&&vil.length>=6&&!cnt('bar'))aiBuild(vil,'bar',t);
const ageSiteReserve=aiCastleSiteReserve(t,vil,bl,tc,humanArmy);
if(ageSiteReserve&&can(t,ageSiteReserve.cost)){
 const oldCount=S.bs.length;aiBuild(vil,ageSiteReserve.k,t);
 if(S.bs.length>oldCount)bl.push(S.bs.at(-1));
}
const canSpareAgeWood=k=>!ageSiteReserve||agePrerequisiteKinds(t).includes(k)||
 R.w>=((civilizationBuildingCost(k,t).w||0)+(ageSiteReserve.cost.w||0));


if(S.age[t]>=1&&!cnt('market')&&vil.length>=14&&(arm.length>=6||ancient))aiBuild(vil,'market',t);
if(cnt('tc')<aiTownCentreLimit(S.age[t],S.t,vil.length,vm,S.civ?.[t]))aiBuild(vil,'tc',t);
if(S.age[t]>=1&&S.civ?.[t]===34&&cnt('donjon')<2&&vil.length>=12&&can(t,B.donjon.cost))aiBuild(vil,'donjon',t);
// Keep the first Castle for unique research before adding a second Konnik production site.
if(S.civ?.[t]===29&&S.age[t]>=2&&vil.length>=14&&!cnt('krepost')&&bl.some(b=>b.k==='castle'&&b.done))aiBuild(vil,'krepost',t);
if(!ageSiteReserve&&S.age[t]>=1&&vil.length>=12&&bl.filter(b=>b.k==='wall'&&b.hp>0).length<PERS[aip].wl&&(cnt('tower')>=Math.min(PERS[aip].tw,2)||R.s>=130))aiWall(vil,tc,t);
if((navalThreatCount>0||canSpareAgeWood('dock'))&&S.age[t]>=1&&vil.length>=9&&!cnt('dock')&&(arm.length>=6||navalThreatCount>0)&&(navalThreatCount>0||S.nodes.some(n=>n.fi&&Math.hypot(n.x-tc.x,n.y-tc.y)<24)))aiDock(vil,tc,t);
aiManageFishingShips(fish,hostileFleet,R);
aiScoutIdleUnits(scouts);
aiDisengageDamagedWarships(my,hostileFleet);
aiAssignCannonTargets(t,galleys);
aiAssignWarshipTargets(t,tc,galleys,hostileShips);
if(canSpareAgeWood('bar')&&vil.length>=7&&S.bs.filter(b=>b.t===t&&b.k==='bar'&&b.hp>0).length<1+(arm.length>=8)+(arm.length>=16))aiBuild(vil,'bar',t);else if(cnt('bar')&&vil.length>=10&&cnt('rng')<1+(arm.length>=12)&&(arm.length>=4))aiBuild(vil,'rng',t);
 if(settlementCivilization(S.civ?.[t])){
  if(vil.length>=6&&cnt('settlement')<1+(S.t>650)+(S.t>1300))aiNear(vil,'settlement',['w','g','s','f'],t);
 }else if(ancient){
  if(vil.length>=6&&cnt('lumber')<1+(S.t>900)+(S.t>1800))aiNear(vil,'lumber',['w','g','s'],t);
 }else if([41,42].includes(S.civ?.[t])){
  if(vil.length>=6&&cnt('mule')<1+(S.t>650)+(S.t>1300))aiNear(vil,'mule',['w','g','s'],t);
 }else{
  if((!cnt('lumber')||canSpareAgeWood('lumber'))&&vil.length>=6&&cnt('lumber')<1+(S.t>600)+(S.t>1200)+(S.t>1800))aiNear(vil,'lumber',['w'],t);
  else if((!cnt('mine')||canSpareAgeWood('mine'))&&vil.length>=11&&cnt('mine')<1+(S.t>600)+(S.t>1200)+(S.t>1800))aiNear(vil,'mine',['g','s'],t);
 }
 if((!cnt(S.civ?.[t]===35?'folwark':'mill')||canSpareAgeWood(S.civ?.[t]===35?'folwark':'mill'))&&S.civ?.[t]!==21&&vil.length>=8&&cnt(S.civ?.[t]===35?'folwark':'mill')<1+(S.t>900)+(S.t>1800))aiNear(vil,S.civ?.[t]===35?'folwark':'mill',['f'],t);
else if(stableAllowed&&cnt('rng')&&S.age[t]>=1&&vil.length>=12&&!cnt('stable')&&(arm.length>=4))aiBuild(vil,'stable',t);else if(!ancient&&cnt('bar')&&S.age[t]>=1&&vil.length>=12&&!cnt('smith')&&(arm.length>=4))aiBuild(vil,'smith',t);else if(S.age[t]>=1&&cnt('tower')<PERS[aip].tw&&vil.length>=12)aiBuild(vil,'tower',t);else if(S.age[t]>=2&&typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&!cnt('rorAcademy')&&vil.length>=14)aiBuild(vil,'rorAcademy',t);else if(S.age[t]>=2&&typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&cnt('market')&&!cnt('rorGovernment')&&vil.length>=14)aiBuild(vil,'rorGovernment',t);else if(S.age[t]>=2&&civilizationBuildingAllowed('castle',t)&&!cnt('castle')&&vil.length>=14)aiBuild(vil,'castle',t);else if(S.age[t]>=2&&civilizationBuildingAllowed([41,42].includes(S.civ?.[t])?'fchurch':'monastery',t)&&!cnt([41,42].includes(S.civ?.[t])?'fchurch':'monastery')&&vil.length>=14)aiBuild(vil,[41,42].includes(S.civ?.[t])?'fchurch':'monastery',t);else if(!cnt('siege')&&buildingUnlock('siege',t,S).state==='available'&&vil.length>=16)aiBuild(vil,'siege',t);else if(S.age[t]>=2&&civilizationBuildingAllowed('univ',t)&&!cnt('univ')&&cnt('smith')&&vil.length>=18)aiBuild(vil,'univ',t);else if(vm===1&&S.age[t]>=3&&!cnt('wonder')&&vil.length>=20)aiBuild(vil,'wonder',t);
 else if(S.age[t]>=3&&S.civ?.[t]===26&&buildingUnlock('feitoria',t).state==='available'&&cnt('feitoria')<2&&vil.length>=18&&popOf(t)+20<=capOf(t)&&can(t,B.feitoria.cost))aiBuild(vil,'feitoria',t);else if(S.age[t]>=1&&!cnt('market')&&vil.length>=14)aiBuild(vil,'market',t);
if(S.tech[t]?.bombardTower&&cnt('tower')&&!cnt('bombardTower')&&vil.length>=18)aiBuild(vil,'bombardTower',t);
if(S.age[t]>=3&&civilizationBuildingAllowed('caravanserai',t)&&!cnt('caravanserai')&&can(t,B.caravanserai.cost)){
 const trader=my.find(u=>u.k==='cart'&&!u.ld&&!u.tradePaused&&u.tradeFromKey&&u.tradeDestKey);
 const market=trader&&bl.find(b=>b.k==='market'&&b.done&&b.hp>0&&trader.tradeFromKey===[t,b.k,b.x,b.y].join(':'));
 if(market)aiBuild(vil,'caravanserai',t,market);
}
if(canSpareAgeWood('tower')&&S.age[t]>=1&&S.t>420&&vil.length>=12&&cnt('tower')<PERS[aip].tw&&can(t,civilizationBuildingCost('tower',t)))aiBuild(vil,'tower',t);
const stableCost=civilizationBuildingCost('stable',t),rangeCost=civilizationBuildingCost('rng',t);
if(stableAllowed&&PERS[aip].cv&&S.age[t]>=1&&cnt('bar')&&!cnt('stable')&&vil.length>=10&&(arm.length>=4||R.w>=stableCost.w+100)&&can(t,stableCost))aiBuild(vil,'stable',t);
if(PERS[aip].rg&&cnt('bar')&&cnt('rng')<2&&vil.length>=10&&(arm.length>=4||R.w>=rangeCost.w+100)&&can(t,rangeCost))aiBuild(vil,'rng',t);
{const g=ageAdvanceOffer(t);if(g&&!tc.rs&&vil.length>=8){
 const gate=ageRequirements(t),needs=agePrerequisiteKinds(t);
 if(gate.ready){if(can(t,g.cost))research(tc,'age')}
 else if(vil.length>=10&&!bl.some(x=>!x.done&&x.hp>0&&needs.includes(x.k))){
  // Finish the two distinct current-age buildings needed for advancement.
  // Do not keep adding duplicates while a prerequisite is under construction.
  const totalCost=k=>Object.values(civilizationBuildingCost(k,t)).reduce((n,v)=>n+v,0);
  const options=[...new Set(needs)].filter(k=>buildingUnlock(k,t,S).state==='available'&&!cnt(k)&&can(t,civilizationBuildingCost(k,t))).sort((a,b)=>totalCost(a)-totalCost(b));
  if(options.length)aiBuild(vil,options[0],t)
 }
}}
const composition=aiHostileComposition(humanArmy);
aiPlanMilitaryTraining(t,{my,vil,arm,bl,tc,R,humanArmy,humanShips,navalThreatCount,composition,relicHunt,ageSiteReserve});
aiPlanResearch(t,{my,vil,arm,bl,tc,R,humanShips,composition,ageSiteReserve});
aiRepairImportantBuildings(t,A,bl,vil);
/* Reuse a single live hostile threat roster for villager evacuation, base defence and allied relief. */
const nearbyRaiders=S.us.filter(e=>e&&e.hp>0&&!e.ld&&Number.isInteger(e.t)&&isHostile(t,e.t)&&U[e.k]?.dmg>3&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.x>=0&&e.y>=0&&e.x<W&&e.y<H);
aiRepairSiege(vil,arm,bl,tc,nearbyRaiders);
aiGroupHunt(t,vil,my,tc,R,humanArmy);
aiAssignIdleVillagers(t,vil,bl,arm,tc,R,cnt);
aiEvacuateVillagers(vil,bl,nearbyRaiders);
aiRebal(vil,R,t);
aiDefendTownCentre(A,tc,arm,vil,my,nearbyRaiders);
aiRelieveAlliedBases(t,A,arm,nearbyRaiders);
aiDefendEconomicSites(t,A,arm,bl,nearbyRaiders);
aiGeorgianRidgeDefence(t,A,arm,tc,nearbyRaiders);
aiManageMarketTrade(t,A,bl,R);
if(S.civ?.[t]===39&&typeof garrisonLivestockMill==='function')
 for(const b of bl)if(b.k==='mill'&&garrisonLivestockMill(b))break;
// Conversion can change ownership between decisions. Drop references before
// boarding, staging, recovery and retreat can issue orders to former troops.
if(A.wu?.length)A.wu=A.wu.filter(u=>u&&u.t===t);
aiBoardRamEscorts(A);
aiSiegeTowerOrders(t,A.kn,arm);
aiAdvanceStagedWave(t,A,tc);
aiRememberEnemySites(t,A,my);
aiResumeIdleWave(t,A);
aiRecoverStalledWave(t,A);
aiMaintainAttackWave(A,tc,diff);
aiManageEconomicRaids(t,A,arm,tc,diff,aip);
aiLaunchOffensiveWave(t,A,arm,tc,diff,aip,vm);
}
