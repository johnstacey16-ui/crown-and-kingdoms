/* Building ticks: garrison healing, defensive fire, research and training.
 * Rally dispatch is owned by simulation-building-production.js. */
// Fixed firing positions separate Tigui and Crenellations arrows without additional RNG.
const VOLLEY_OFFSETS=[[-.2,0],[.2,0],[0,-.2],[0,.2],[-.2,-.2],[-.2,.2],[.2,-.2],[.2,.2]];
// Start applies the full bonus through the existing spawn ledger. Age-up
// applies only the difference, preserving damage on already fielded ships.
const PORTUGUESE_SHIP_HP_FRACTIONS=[0,.10,.15,.20];
// Age bonuses scale with the current hull rank. Reinforced Hulls stays additive.
const PORTUGUESE_SHIP_RANKS=Object.freeze({gal:'galleon',fire:'fastFire',cgal:'eliteCgal',caravel:'eliteCaravel'});
function portugueseShipHealthBonus(kind,age,tech){
 const key=PORTUGUESE_SHIP_RANKS[kind],world={civ:[26],tech:[tech]};
 const rankHealth=key&&tech[key]?TE[key].hpb[kind]:0;
 // Older ledger flags still describe their former hull, but live paid shared
 // ranks use the authoritative profile and preserve the percentage on each tier.
 const base=(kind==='gal'||kind==='fire')&&tech[key]&&!tech.warHulk?U[kind].hp+rankHealth:
  kind==='hulk'&&typeof hulkTier==='function'?U.hulk.hp+25*hulkTier(0,world):
  (typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(kind,0,world)?.hp:undefined)??U[kind].hp+rankHealth;
 return Math.round(base*PORTUGUESE_SHIP_HP_FRACTIONS[age]);
}
function applyPortugueseShipHitPoints(team,previousAge,updateExisting=false){
 const current=PORTUGUESE_SHIP_HP_FRACTIONS[S.age[team]],previous=PORTUGUESE_SHIP_HP_FRACTIONS[previousAge];
 if(!(current>previous))return;
 const increases={};
 for(const [kind,unit] of Object.entries(U)){
  if(!unit.sh)continue;
  const extra=portugueseShipHealthBonus(kind,S.age[team],S.tech[team])-
   portugueseShipHealthBonus(kind,previousAge,S.tech[team]);
  hpbF(team,kind,extra);increases[kind]=extra;
 }
 if(updateExisting)for(const ship of S.us)
  if(ship.t===team&&ship.hp>0&&increases[ship.k])ship.hp+=increases[ship.k];
}
function tickLivestockMills(dt){
 if(!S.civ?.includes(39)||!Number.isFinite(dt)||dt<=0)return;
 const foodByTeam=new Map();
 for(const mill of S.bs){
  if(!mill||mill.k!=='mill'||!mill.done||mill.hp<=0||S.civ[mill.t]!==39)continue;
  const stored=storedLivestockFood(mill);
  if(stored>0)foodByTeam.set(mill.t,(foodByTeam.get(mill.t)||0)+stored);
 }
 // The 15 food/minute coefficient applies to total livestock across the kingdom.
 for(const [team,food] of foodByTeam)S.res[team].f+=Math.log1p(food/200)*dt/4;
}
const WEI_ECONOMIC_RESEARCH=new Set(['wheel','handcart','coll','plow','crop','axe','saw','twoManSaw','gmine','smine','veinSurvey','quarryHaulage','fishingLines','gillnets','caravan','guilds']);
function tickWeiVillagers(team){
 const q=S.tech?.[team];if(S.civ?.[team]!==54||!q?.weiVillagersDue)return;
 for(const tc of S.bs){if(tc.t!==team||tc.k!=='tc'||!tc.done||tc.hp<=0)continue;
  while(q.weiVillagersDue>0&&unitFitsPopulation(team,'vil',popOf(team),capOf(team))){const pos=spawnPos(tc);if(!pos)break;const villager=addU(team,'vil',pos[0],pos[1]);if(!villager)break;q.weiVillagersDue--;if(tc.rally)applyProductionRally(villager,tc.rally,tc);}
  if(!q.weiVillagersDue)break;
 }
 if(!q.weiVillagersDue)delete q.weiVillagersDue;
}
function tickClassicalPolemarchs(team){
 const q=S.tech?.[team];if(S.civ?.[team]!==58||!Number.isInteger(q?.chronPolemarchDue)||q.chronPolemarchDue<=0)return;
 for(const tc of S.bs.filter(b=>b.t===team&&b.k==='tc'&&b.done&&b.hp>0)){
  while(q.chronPolemarchDue>0&&unitFitsPopulation(team,'polemarch',popOf(team),capOf(team))){const pos=spawnPos(tc);if(!pos)break;const unit=addU(team,'polemarch',pos[0],pos[1]);if(!unit)break;q.chronPolemarchDue--;if(tc.rally)applyProductionRally(unit,tc.rally,tc)}
  if(!q.chronPolemarchDue)break;
 }
 if(!q.chronPolemarchDue)delete q.chronPolemarchDue;
}
function upB(b,dt){if(!b||!Number.isFinite(dt)||dt<=0)return;if(b.redCliffs){tickRedCliffs(b,dt);if(b.hp<=0)return}if(!b.done)return;
 if(b.k==='castle'&&S.civ?.[b.t]===58&&S.tech?.[b.t]?.chronPelLeague)S.res[b.t].g+=.2*dt;
 // One bounded one-second healing check per completed Muisca Settlement.
 // The exact reference radius/rate is not published in the pinned data.
 if(b.k==='settlement'&&S.civ?.[b.t]===46&&b.hp>0){
  b.muiscaHealClock=(b.muiscaHealClock||0)+dt;
  const ticks=Math.floor(b.muiscaHealClock+1e-9);
  if(ticks>0){
   b.muiscaHealClock=Math.max(0,b.muiscaHealClock-ticks);
   const x=b.x+b.s/2,y=b.y+b.s/2;
   for(const u of S.us)if(u.t===b.t&&canReceiveFieldHealing(u)&&Math.hypot(u.x-x,u.y-y)<=4)
    u.hp=Math.min(mhp(u),u.hp+1.5*ticks);
  }
 }
if(b.hp<=0){
 if(b.k==='dock'&&b.cg?.length)unload(b,true,true);
 return;
}
if(S.civ?.[b.t]===51&&S.tech?.[b.t]?.ut51&&['tower','castle','wall','gate','palisade','outpost','bombardTower','donjon','krepost'].includes(b.k)&&b.hp<b.mh)b.hp=Math.min(b.mh,b.hp+500*dt/60);
if(b.cg?.length){
 if(b.k==='house'&&khmerHouseNeedsEvacuation(b)){
  // Retry blocked exits on a fixed simulation cadence without a new saved timer.
  if(S.vt%15===0&&unload(b,true)&&b.t===0)note('Occupants leaving a badly damaged House');
 }else healGarrison(b,dt);
}
 if(b.k==='tc'&&S.civ?.[b.t]===32&&!b.lithFoodGranted)grantLithuanianTownFood(b);
if(b.k==='feitoria'&&S.civ?.[b.t]===26){
 S.res[b.t].f+=1.6*dt;S.res[b.t].w+=.7*dt;
 S.res[b.t].g+=dt;S.res[b.t].s+=.3*dt;
}
if(b.k==='monastery'||b.k==='fchurch'){
 // Hunnic Atheism halves relic income of hostile kingdoms, not allies.
 const atheist=hunnicAtheismAgainst(b.t);
 const relics=S.rel.filter(q=>q.m===b).length;
 const goldRate=grandTrunkRoadActive(b.t)?1.1:1;
 S.res[b.t].g+=relics*.5*goldRate*(atheist?.5:1)*(typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(b.t,'relicGold'):1)*dt;
 const burgTeam=S.civ?.some((id,t)=>id===33&&(t===b.t||diplomacyRelation(t,b.t)==='ally'));
 if(burgTeam)S.res[b.t].f+=relics*.5*dt;
}// Celtic Stronghold heals allied infantry near a living Castle at 30 HP/min.
// Scan once per second per Castle, not at the full simulation tick rate.
if(b.k==='castle'&&S.civ?.[b.t]===6&&S.tech[b.t]?.ut6p){
 b.strongholdHealCd=(b.strongholdHealCd||0)-dt;
 if(b.strongholdHealCd<=0){
  b.strongholdHealCd=1;
  const cx=b.x+b.s/2,cy=b.y+b.s/2;
  for(const u of S.us)if(u&&u.hp>0&&!u.ld&&INFARM.has(u.k)&&
   (u.t===b.t||diplomacyRelation(u.t,b.t)==='ally')&&
   Math.hypot(u.x-cx,u.y-cy)<=7)u.hp=Math.min(mhp(u),u.hp+.5);
 }
}
const ak=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[b.t])&&['tc','dock'].includes(b.k)?null:b.classicalFortified&&b.k==='outpost'?'tw':b.k==='donjon'&&S.age[b.t]<1?null:B[b.k].atk;
 const dockShips=b.k==='dock'?(b.cg||[]).filter(u=>u?.hp>0&&u.ld===b&&buildingGarrisonAccepts(b,u)).length:0;
 const dockArrows=dockShips+Number(b.k==='dock'&&S.civ?.[b.t]===44&&!!S.tech[b.t]?.ut44);
 const churchVillagers=b.k==='fchurch'?(b.cg||[]).filter(u=>u?.hp>0&&u.k==='vil'&&u.ld===b).length:0;
 const churchRelics=b.k==='fchurch'?(S.rel||[]).filter(q=>q?.m===b).length:0;
 if(ak&&(b.k!=='dock'||dockArrows>0)&&(b.k!=='fchurch'||churchVillagers+churchRelics>0)){b.cd=(b.cd||0)-dt;if(b.cd<=0){const o={k:ak,t:b.t,x:b.x+b.s/2,y:b.y+b.s/2},e=foe(o,attackRange(o)+(b.classicalEmplacement?1:0),b);if(e&&!e.q){const teutonInfantry=b.k==='castle'&&S.civ?.[b.t]===5&&S.tech[b.t]?.ut5;
 const yasama=b.k==='tower'&&S.civ?.[b.t]===11&&S.tech[b.t]?.ut11;
 const na=ak==='bta'?1:b.k==='dock'?dockArrows:b.k==='fchurch'?(churchVillagers?1:0)+Math.min(5,churchRelics):
  1+(b.classicalEmplacement?1:0)+(S.civ?.[b.t]===56&&b.k==='tc'&&b.classicalTownRole==='defensive'?2:0)+(S.civ?.[b.t]===49&&S.age?.[b.t]>=2&&['tower','castle'].includes(b.k)?1:0)+(yasama?2:0)+Math.min(8,(b.cg||[]).filter(c=>c&&c.hp>0&&c.ld===b&&c.t===b.t&&U[c.k]&&((U[c.k].rng>2&&U[c.k].dmg>3)||(teutonInfantry&&INFARM.has(c.k)))).length);
 if(b.k==='tower'&&S.civ?.[b.t]===42&&S.tech[b.t].ut42)o.svanPiercing=true;
 for(let q=0;q<na;q++){
  // Fan the bonus arrows out from the battlements. Target selection and
  // the shared garrison cap stay the same for archers and infantry.
  if((teutonInfantry||yasama)&&q>0&&q<=VOLLEY_OFFSETS.length){
   const [dx,dy]=VOLLEY_OFFSETS[q-1];
   launchProjectile({...o,x:o.x+dx,y:o.y+dy},e);
  }else launchProjectile(o,e);
 }
 if(b.k==='tc'&&S.civ?.[b.t]===23&&S.tech[b.t]?.ut23)
  for(const [dx,dy]of VOLLEY_OFFSETS)launchProjectile({k:ak,t:b.t,x:o.x+dx,y:o.y+dy},e);
 sfx(ak==='bta'?'launch':'bow',o.x,o.y);b.cd=U[ak].cd/(S.civ?.[b.t]===6&&S.tech[b.t]?.ut6p&&(b.k==='castle'||b.k==='tower')?1.33:1)}}}
if(b.rs){b.rs.t-=dt*(typeof buildingResearchRate==='function'?buildingResearchRate(b,b.rs.k):1);if(b.rs.t<=0){const k=b.rs.k;b.rs=null;
 // Reward only a completed order, never automatic grants or queue refunds.
 if(S.civ?.[b.t]===14)S.res[b.t].g+=20;
 if(k==='age'){S.age[b.t]++;
 if(typeof grantCivilizationAgeResearch==='function')grantCivilizationAgeResearch(b.t);
 if(S.civ?.[b.t]===39&&S.age[b.t]===2)promoteGurjaraCamelScouts(b.t);
 if(S.civ?.[b.t]===0&&S.age[b.t]===1){
  for(const u of S.us)if(u.t===b.t&&u.hp>0)u.hp+=frankMountedHealthBonus(u.k,b.t,S,1,u.mercKipchak);
 }
 if(S.civ?.[b.t]===54)for(const u of S.us)if(u.t===b.t&&u.hp>0)u.hp+=weiHealthBonus(u.k,b.t,S,S.age[b.t])-weiHealthBonus(u.k,b.t,S,S.age[b.t]-1);
 if(S.civ?.[b.t]===45)for(const u of S.us)if(u.t===b.t&&u.hp>0)u.hp+=mapucheInfantryHealthBonus(u.k,b.t)-mapucheInfantryHealthBonus(u.k,b.t,S,S.age[b.t]-1);
 if(S.civ?.[b.t]===7){
  for(const u of S.us)if(u.t===b.t&&u.hp>0&&INFARM.has(u.k))
   u.hp+=vikingInfantryBonus(u.k,b.t)-vikingInfantryBonus(u.k,b.t,S,S.age[b.t]-1);
 }
 if(S.civ?.[b.t]===2&&S.age[b.t]>=2){
  for(const kind of ['scout','steppe'])
   updateMongolCavalryHealth(b.t,kind,mongolCavalryHealthBonus(kind,b.t,S,S.age[b.t]-1));
 }
 if(S.civ?.[b.t]===26)applyPortugueseShipHitPoints(b.t,S.age[b.t]-1,true);
 if(S.civ?.[b.t]===22){S.res[b.t].f+=100;S.res[b.t].g+=100}
 if(S.civ?.[b.t]===37)S.res[b.t].w+=200;
 if(S.civ?.[b.t]===38&&typeof spawnPos==='function'&&typeof addU==='function'&&
   typeof livePopulation==='function'&&typeof capOf==='function'){
  for(const tc of S.bs)if(tc&&tc.t===b.t&&tc.k==='tc'&&tc.done&&tc.hp>0){
   for(let i=0;i<2&&livePopulation(b.t)<capOf(b.t);i++){
    const slot=spawnPos(tc);if(!slot)break;
    addU(b.t,'vil',slot[0],slot[1]);
   }
  }
 }if(b.t===0){note(rulesetAgeName(S.civ[0],S.age[0])+' reached!');rumble(500,.7,.7);{const tc0=S.bs.find(x=>x.t===0&&x.k==='tc');if(tc0)emit('spark',tc0.x+1.5,tc0.y+1.5,40,{s:4,vz:5,l:1.2,c:'#f2c14e',r:2.4})}if(b.t===0)sfx('age')}}else{
 const T0=S.tech[b.t],e=TE[k],weiPaid=S.civ?.[b.t]===54&&!T0[k]&&WEI_ECONOMIC_RESEARCH.has(k);
 if(S.civ?.[b.t]===19&&isMonasteryResearchSite(b)&&!T0[k]&&B.monastery.rs.includes(k))
  applyTechnologyUnitStats(b,{hpb:{mon:5}});
 const camelTier=S.civ?.[b.t]===8?(k==='hcamel'?'camel':k==='eliteMameluke'?'mamel':null):null;
 const mongolTier=S.civ?.[b.t]===2?(k==='lcav'||k==='huss'?'scout':k==='eliteSteppe'?'steppe':null):null;
 const previousMongolBonus=mongolTier?mongolCavalryHealthBonus(mongolTier,b.t):0;
 const previousCamelBonus=camelTier?saracenCamelHealthBonus(camelTier,b.t):0;
 const previousWei=k==='heavyHeiGuang'&&S.civ?.[b.t]===54?weiHealthBonus('heiGuang',b.t):0;
 if(k==='eliteShrivamsha')upgradeShrivamshaShields(b.t);
 if(['coll','plow','crop','rorDomestication','rorPlow','rorIrrigation'].includes(k))completeFarmResearch(b.t,k);else if(['domestication','pastoralism','transhumance'].includes(k))completePastureResearch(b.t,k);else if(e.siteDoctrine&&S.civ?.[b.t]===59&&['bar','rng','stable'].includes(b.k))b.classicalDoctrine=1;else if(e.fortifiedOutpost&&b.k==='outpost'){b.classicalFortified=1;scaleBuildingHealth(b,2)}else if(e.fortEmplacement&&S.civ?.[b.t]===61&&b.k==='castle')b.classicalEmplacement=1;else if(e.townRole&&S.civ?.[b.t]===56&&b.k==='tc'){b.classicalTownRole=e.townRole;if(e.townRole==='defensive')scaleBuildingHealth(b,1.25)}else T0[k]=1;
 if(e.policy&&S.civ?.[b.t]===57)for(const policy of ['athEconomicPolicy','athNavalPolicy','athMilitaryPolicy'])if(policy!==k)delete T0[policy];
 if(k==='chem'&&S.civ?.[b.t]===24)T0.bombardTower=1;
 applyTechnologyUnitStats(b,e);
 if(['rorMediumWalls','rorFortifiedWalls','rorSentryTower','rorGuardTower','rorBallistaTower'].includes(k))refreshByzantineBuildings(b.t);
 if(k==='heavyHeiGuang'&&S.civ?.[b.t]===54){const gain=weiHealthBonus('heiGuang',b.t)-previousWei;for(const u of S.us)if(u.t===b.t&&u.k==='heiGuang'&&u.hp>0)u.hp+=gain;}
 if(weiPaid){T0.weiVillagersDue=(T0.weiVillagersDue||0)+1;tickWeiVillagers(b.t);}
 if(mongolTier)updateMongolCavalryHealth(b.t,mongolTier,previousMongolBonus);
if(camelTier){
 const bonusGain=saracenCamelHealthBonus(camelTier,b.t)-previousCamelBonus;
 for(const unit of S.us)if(unit.t===b.t&&unit.k===camelTier&&unit.hp>0)unit.hp+=bonusGain;
}
if(k==='sanctity'&&S.civ?.[b.t]===36){
 T0.hpb=T0.hpb||{};T0.hpb.vil=(T0.hpb.vil||0)+15;
 for(const villager of S.us)if(villager.t===b.t&&villager.k==='vil'&&villager.hp>0)villager.hp+=15;
}
if(k==='mas')for(const x of S.bs)if(x.t===b.t){
 scaleBuildingHealth(x,buildingMasonryMultiplier(x.k));
}
if(k==='fw')for(const x of S.bs)if(x.t===b.t&&(x.k==='wall'||x.k==='gate')){scaleBuildingHealth(x,1.8)}if(e.fx)e.fx(b.t);if(b.t===0){note(k==='ut33p'?'Flemish Revolution complete. Train villagers at Town Centres.':e.n+' researched');sfx('tech')}}}}
if(!b.q.length)return;const q=b.q[0];if(!q||!U[q.k]||!Number.isFinite(q.t)){b.q.shift();return}if(!Number.isFinite(dt)||dt<=0)return;q.t-=dt*trainRate(b,q.k);if(q.t<=0){if(!unitFitsPopulation(b.t,q.k,livePopulation(b.t))){q.t=0;return}const p=spawnPos(b);const pair=q.k==='blackwood'&&p?spawnPos(b,p):null;if(!p||q.k==='blackwood'&&!pair){q.t=0;return}b.q.shift();if(b.t===0)sfx('train',b.x+b.s/2,b.y+b.s/2);const nu=addU(b.t,q.k,p[0],p[1],q.mercKipchak===true);if(S.civ?.[b.t]===47)nu.tupiPaidCost={...(q.paidCost||unitTrainingCost(b.t,q.k))};if(q.k==='cart'||q.k==='cog')nu.tradeFromKey=[b.t,b.k,b.x,b.y].join(':');if(b.rally)applyProductionRally(nu,b.rally,b);if(pair){const second=addU(b.t,q.k,pair[0],pair[1]);if(nu.tupiPaidCost)second.tupiPaidCost={...nu.tupiPaidCost};if(b.rally)applyProductionRally(second,b.rally,b);if(b.t===0)S.pl.tr++;}if(b.t===0){S.pl.tr++;note(unitName(nu.k,b.t,S,nu.mercKipchak)+' trained')}}}


// Preserve damage and leave the research ledger free of age bonuses.
function updateMongolCavalryHealth(team,kind,previous){
 const gain=mongolCavalryHealthBonus(kind,team)-previous;
 if(gain>0)for(const unit of S.us)if(unit.t===team&&unit.k===kind&&unit.hp>0)unit.hp+=gain;
}
// Paid research and automatic age grants share the same stat ledger.
function applyTechnologyUnitStats(b,e){
 const T0=S.tech[b.t];
 if(S.civ?.[b.t]===6&&e===TE.ut6){
  for(const u of S.us)if(u.t===b.t&&u.hp>0)u.hp+=celticSiegeHealthBonus(u.k,b.t);
  return;
 }
 if(S.civ?.[b.t]===9){
  const kind=e===TE.eliteJanissary?'jan':e===TE.eliteCgal?'cgal':null;
  if(kind){
   const base=U[kind].hp,upgrade=e.hpb[kind];
   const bonus=Math.round((base+upgrade)*.25)-Math.round(base*.25);
   e={...e,hpb:{...e.hpb,[kind]:upgrade+bonus}};
  }
 }
 if(S.civ?.[b.t]===28){
  const kind=e===TE.elsk?'skirm':e===TE.arb?'xbow':e===TE.eliteRattanArcher?'rattan':null;
  if(kind){
   const base=U[kind].hp,gain=e.hpb[kind];
   const bonus=Math.round((base+gain)*.2)-Math.round(base*.2);
   e={...e,hpb:{...e.hpb,[kind]:gain+bonus}};
  }
 }
 if(e.hpb){
  T0.hpb=T0.hpb||{};
  for(const q in e.hpb){
   const viking=S.civ?.[b.t]===7;
   const prior=viking?vikingInfantryBonus(q,b.t):0;
   const frank=S.civ?.[b.t]===0&&S.age?.[b.t]>=1&&typeof frankMountedHealthBonus==='function';
   const priorFrank=frank?frankMountedHealthBonus(q,b.t):0;
   const celtic=S.civ?.[b.t]===6,priorCeltic=celtic?celticSiegeHealthBonus(q,b.t):0;
   let amount=q==='hulk'&&NO_CARRACK_CIVS.includes(S.civ?.[b.t])&&e===TE.carrack?0:e.hpb[q];
   if(S.civ?.[b.t]===50&&e===TE.blood)amount*=1.5;
   if(S.civ?.[b.t]===26&&q==='hulk'&&(e===TE.warHulk||e===TE.carrack)){
    const age=S.age[b.t],previous={...T0,[e===TE.warHulk?'warHulk':'carrack']:0};
    amount+=portugueseShipHealthBonus(q,age,T0)-portugueseShipHealthBonus(q,age,previous);
   }else if(S.civ?.[b.t]===26&&PORTUGUESE_SHIP_RANKS[q]&&e===TE[PORTUGUESE_SHIP_RANKS[q]]){
    const age=S.age[b.t];
    amount+=portugueseShipHealthBonus(q,age,T0)-portugueseShipHealthBonus(q,age,{});
   }
   const priorRome=typeof romeProfile==='function'&&romeProfile(b.t)?unitMaxHealth(q,b.t):null;
   T0.hpb[q]=(T0.hpb[q]||0)+amount;
   const gain=(priorRome!==null?unitMaxHealth(q,b.t)-priorRome:amount)+(celtic?celticSiegeHealthBonus(q,b.t)-priorCeltic:0)+(viking?vikingInfantryBonus(q,b.t)-prior:0)+(frank?frankMountedHealthBonus(q,b.t)-priorFrank:0);
   const saxonGain=q==='longship'&&S.civ?.[b.t]===49&&e===TE.eliteLongship?Math.round(amount*.2):0;
   for(const x of S.us){
    if(q==='kipchak'&&x.mercKipchak&&e===TE.eliteKipchak)continue;
    if(x.t===b.t&&x.k===q&&x.hp>0)x.hp+=gain+saxonGain;
   }
  }
 }
 if(e.atkb){T0.atkb=T0.atkb||{};for(const q in e.atkb)T0.atkb[q]=(T0.atkb[q]||0)+e.atkb[q]}
}
