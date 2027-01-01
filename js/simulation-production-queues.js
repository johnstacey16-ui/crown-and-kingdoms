/* Crown & Kingdoms — production queues, training payment and refunds.
 * Classic browser declarations loaded directly before js/simulation.js.
 * Queue rules are moved unchanged and keep current-build save/load contracts. */
/* Canonical discounted unit costs, shared by AI, UI and authoritative host.
 * Unit catalogue remains immutable and cancellation refunds the paid amount. */
function unitEffectiveAge(team,kind,civs=S?.civ){
 if(kind==='mercKipchak')return U.kipchak.age;
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[team])&&['cart','cog'].includes(kind))return 2;
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(civs?.[team]))&&['gal','fire','hulk'].includes(kind))return 1;
 if(civs?.[team]===31&&kind==='ram')return 1;
 if(kind==='trn'&&typeof navalOverhaulActive==='function'&&navalOverhaulActive(civs?.[team]))return 0;
 if(kind==='demo'&&typeof demolitionLineActive==='function'&&demolitionLineActive(civs?.[team]))return 1;
 if(['gal','fire'].includes(kind)&&typeof navalOverhaulActive==='function'&&navalOverhaulActive(civs?.[team]))return 1;
 const age=Number.isInteger(U[kind]?.age)?U[kind].age:0;
 return civs?.[team]===36&&kind==='hcan'?Math.max(0,age-1):([37,38,39].includes(civs?.[team]))&&kind==='eled'?Math.max(0,age-1):age;
}
function trainingUnitKind(option){return option==='mercKipchak'?'kipchak':option}
/* One read-only prerequisite check for player, AI, authenticated peer menus,
 * actual queues and the technology tree. Do not mistake a queued Chemistry
 * upgrade for a completed one. Bohemians explicitly recruit Hand Cannoneers
 * in Castle Age before Chemistry; other gunpowder trainers need that tech. */
function unitTrainingUnlock(b,kind,world=S){
 const team=b?.t,civs=world?.civ,techs=world?.tech,age=world?.age?.[team];
 const requiredAge=unitEffectiveAge(team,kind,civs);
 const pre=typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[team])&&['rorChariot','rorChariotArcher','cart'].includes(kind)?'wheel':kind==='bomb'||kind==='hcan'&&civs?.[team]!==36?'chem':null;
 const offered=!!U[trainingUnitKind(kind)]&&!!B[b?.k]&&
  typeof trOf==='function'&&trOf(b,civs,techs,world?.age,world?.dip??null).includes(kind);
 const hero=U[kind]?.hero===1,occupied=hero&&((world.us||[]).some(u=>u.k===kind&&u.t===team&&u.hp>0)||(world.bs||[]).some(site=>site.t===team&&site.hp>0&&site.q?.some(q=>q.k===kind)));
 const reason=!offered?'Unit unavailable at this building':
  occupied?'Only one hero at a time':
  requiredAge>age?'Requires '+(typeof rulesetAgeName==='function'?rulesetAgeName(civs?.[team],requiredAge):AG[requiredAge]?.n||'later age'):
  pre&&!techs?.[team]?.[pre]?'Requires '+(typeof romeResearchName==='function'?romeResearchName(pre,team,world):TE[pre].n):'';
 return {age:requiredAge,pre,state:reason?'locked':'available',reason};
}
function unitTrainingCost(team,kind,civs=S?.civ,techs=S?.tech,ages=S?.age,dip=S?.dip,world=S){
 let cost=baseUnitTrainingCost(team,kind,civs,techs,ages,dip);
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[team])){const factor=romeKindFactor(team,'cost',kind,{civ:civs});return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*factor)]));}
 if(civs?.[team]===61&&kind==='lembos')cost=Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.ceil(n*.9)]));
 if(civs?.[team]===57&&classicalPolicy(team,{civ:civs,tech:techs})==='naval'&&U[kind]?.sh)cost=Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.ceil(n*.85)]));
 if(civs?.[team]===57&&kind==='hoplite'&&techs?.[team]?.chronEisphora){const shifted=Math.floor((cost.g||0)*.5);cost={...cost,g:(cost.g||0)-shifted,f:(cost.f||0)+shifted};}
 if(cost.w&&U[kind]?.sh&&typeof navalUniversityTechActive==='function'&&navalUniversityTechActive(team,'shipwright',{civ:civs,tech:techs}))cost={...cost,w:Math.round(cost.w*.8)};
 if(civs?.[team]===49&&(INFARM.has(kind)||ARCHARM.has(kind)&&!isMountedUnit(kind)&&!U[kind]?.sh)){
  const centres=(world?.bs||[]).filter(b=>b.t===team&&b.done&&b.hp>0&&(b.k==='tc'||b.k==='castle')).length;
  const rate=1-.05*Math.min(4,centres);cost=Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*rate)]));
 }
 const ally=civs?.some((id,i)=>id===45&&techs?.[i]?.ut45p&&(i===team||dip?.[team]?.[i]==='ally'));
 const discount=ally&&(kind==='bolas'||kind===CIV[civs?.[team]]?.uu);
 return discount?Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.85)])):cost;
}
function baseUnitTrainingCost(team,kind,civs=S?.civ,techs=S?.tech,ages=S?.age,dip=S?.dip){
 if(kind==='mercKipchak')return {};
 const cohort=typeof navalOverhaulActive==='function'&&navalOverhaulActive(civs?.[team]);
 const cost=cohort&&kind==='gal'?{w:90,g:30}:kind==='demo'&&typeof demolitionLineActive==='function'&&demolitionLineActive(civs?.[team])?{w:45,g:80}:U[kind]?.cost||{};
 const unit=U[kind],age=ages?.[team];
 if(civs?.[team]===54&&['tractionTreb','louChuan'].includes(kind))return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.75)]));
 if(civs?.[team]===44){
  if(kind==='mil'&&techs?.[team]?.ut44p)return {f:cost.f+15};
  if(kind==='batele'&&(age===2||age===3)){
   const percent=age===2?75:65;
   return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*percent/100)]));
  }
 }
 // Upgrades retain these training keys. Round each resource independently.
 if(civs?.[team]===43&&(age===2||age===3)&&B.stable.tr.includes(kind)){
  const percent=age===2?85:80;
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*percent/100)]));
 }
 if(civs?.[team]===3&&(kind==='spear'||kind==='skirm'||kind==='camel'))
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.75)]));
 if(civs?.[team]===18&&INFARM.has(kind)&&Number.isInteger(age)&&age>=0&&age<=3){
  const percent=85-5*age;
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*percent/100)]));
 }
 if(civs?.[team]===20&&(kind==='arc'||kind==='xbow'||kind==='plumed')&&age>=1&&age<=3){
  const percent=100-10*age;
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*percent/100)]));
 }
 if(civs?.[team]===0&&kind==='mountedXbow'&&techs?.[team]?.ordonnanceCompanies)
  return {...cost,g:Math.round(cost.g*(1-TE.ordonnanceCompanies.goldDiscount))};
 // Hunnic mobile archers retain their wood cost; only gold falls with age.
 if(civs?.[team]===17&&kind==='cavarch'&&age>=2)
  return {...cost,g:Math.ceil(cost.g*(age>=3?.75:.8))};
 if(kind==='trn'){
  const price=cohort?BURMESE_TRANSPORT.cost:cost;
  const factor=civilizationTeamBonusFactor(team,'transportCost',{civ:civs,dip});
  return factor===1?price:Object.fromEntries(Object.entries(price).map(([r,n])=>[r,Math.ceil(n*factor)]));
 }
 if(kind==='vil'&&civs?.[team]===13){
  const discount=[8,13,18,23][age];
  if(discount!==undefined)return {f:Math.round(cost.f*(100-discount)/100)};
 }
 if(civs?.[team]===25&&kind==='scout')return {...cost,f:Math.round(cost.f*.85)};
 if(civs?.[team]===24&&cost.w){
  // Only wood is discounted, including on the two Korean unique unit lines.
  if(unit.sh&&kind!=='fish'&&kind!=='trn'&&kind!=='cog')return {...cost,w:Math.round(cost.w*.8)};
  if(INFARM.has(kind)||ARCHARM.has(kind))return {...cost,w:Math.ceil(cost.w/2)};
 }
 if(civs?.[team]===7&&unit?.sh&&kind!=='fish'&&kind!=='trn'&&kind!=='cog'&&age>=1){
  const rate=age>=3?0.8:age===2?0.85:0.9;
  return Object.fromEntries(Object.entries(cost).map(([resource,amount])=>[resource,Math.ceil(amount*rate)]));
 }
 if(civs?.[team]===21&&cost.f&&Number.isInteger(age)&&age>=0&&age<=3&&
    !['vil','fish','cart','trn','cog','mon','missionary'].includes(kind))
  return {...cost,f:Math.round(cost.f*(85-5*age)/100)};
 if(civs?.[team]===4&&techs?.[team]?.ut4&&(kind==='arc'||kind==='xbow'))return {w:50};
 if(civs?.[team]===15){
  if(kind==='fish')return {...cost,w:Math.round(cost.w*.85)};
  if(kind==='hcan'||kind==='bomb'||kind==='cgal')
   return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.8)]));
 }
 if(civs?.[team]===15&&techs?.[team]?.ut15&&(kind==='cart'||kind==='cog'))
  return Object.fromEntries(Object.entries(cost).map(([resource,amount])=>[resource,Math.ceil(amount/2)]));
 if(civs?.[team]===39&&techs?.[team]?.ut39&&cost.f&&
  kind!=='vil'&&kind!=='cart'&&kind!=='cog'&&kind!=='fish'&&kind!=='trn')
  return {...cost,f:Math.ceil(cost.f*.75)};
 if(civs?.[team]===40&&kind==='scor'&&cost.g)return {...cost,g:Math.ceil(cost.g*CIV[40].scorpionGoldFactor)};
 // Workshop production only. Castle siege such as Trebuchets keeps its full price.
 if(civs?.[team]===16&&B.siege.tr.includes(kind))
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.85)]));
 if(civs?.[team]===37&&LAND_SIEGE_WEAPONS.has(kind)&&cost.w)return {...cost,w:Math.ceil(cost.w*2/3)};
 if((civs?.[team]===36&&kind==='mon'&&techs?.[team]?.ut36p||
     civs?.[team]===25&&kind==='huszar'&&techs?.[team]?.ut25)&&cost.g){
  const {g,...other}=cost;return {...other,f:(other.f||0)+g};
 }
 if(civs?.[team]===35&&kind==='knight'&&techs?.[team]?.ut35&&cost.g)
  return {...cost,g:Math.ceil(cost.g*.4)};
 return civs?.[team]===26&&cost.g?{...cost,g:Math.round(cost.g*.8)}:cost;
}
function queuedPopulation(t){
 let tenths=0;
 for(const b of S.bs)if(b&&b.t===t&&b.hp>0&&Array.isArray(b.q)){
  for(const q of b.q)if(q)tenths+=unitTrainingPopulationTenths(t,q.k);
 }
 return tenths/10;
}
// Queue work stays unscaled so changes to alliances and upgrades affect active orders.
function unitTrainingWork(kind,t,world=S){
 if(kind==='eagle'&&world.tech?.[t]?.eliteEagle)return 20;
 if(kind==='champi')return CHAMPI_RANKS[champiTier(t,world)].trainTime;
 if(kind==='hulk')return HULK_TIERS[hulkTier(t,world)].trainTime;
 const ship=typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(kind,t,world):null;
 const elite=typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade(kind,t,world):null;
 return ship?.trainTime??elite?.trainingTime??(
  kind==='camel'&&imperialCamelActive(t,world)?20:
  kind==='skirm'&&world.tech[t]?.elsk?22:U[kind].t);
}
function train(b,k){if(!b||b.hp<=0||!b.done||!Number.isInteger(b.t)||!S||!S.tech[b.t]||!B[b.k]||!Array.isArray(B[b.k].tr)||!Array.isArray(b.q)||b.rs||!trOf(b).includes(k))return false;
 const kind=trainingUnitKind(k),d=U[kind];
 if(!d)return false;
 const t=b.t,unlock=unitTrainingUnlock(b,k,S);
 if(unlock.state!=='available'){if(!t)note(unlock.reason);return false}
 const cost=unitTrainingCost(t,k);
 if(!can(t,cost)){if(!t)note('Not enough resources');return false}
 const population=popOf(t),capacity=capOf(t);
 if(!unitFitsPopulation(t,kind,population,capacity)){
  if(!t){
   if(typeof popLimit==='number'&&Number.isFinite(popLimit)&&!unitFitsPopulation(t,kind,population,popLimit))
    note('Population limit reached ('+population+'/'+popLimit+')');
   else{
    const room=populationSupportRoom(t),support=populationSupportKind(t);
    const count=Math.ceil((Math.round(population*10)+unitTrainingPopulationTenths(t,kind)-capacity*10)/(room*10));
    const name=support==='outpost'?'Camp Outpost':'House';
    note('Population full ('+population+'/'+capacity+'): build '+count+' '+name+(count===1?'':'s'));
   }
  }
  return false;
 }
 if(b.q.length>=5)return false;
 const merc=k==='mercKipchak';
 pay(t,cost);
 if(merc)b.mercKipchakClaims=(b.mercKipchakClaims||0)+1;
 const duration=unitTrainingWork(kind,t);
 b.q.push({k:kind,t:duration,paidCost:{...cost},...(merc?{mercKipchak:true}:{})});
 return true;
}
function cancelQ(b){if(!b||b.hp<=0||!b.done||!Number.isInteger(b.t)||!S||!S.tech[b.t]||!Array.isArray(b.q)||!b.q.length)return false;const q=b.q[b.q.length-1];if(!q||!U[q.k]){b.q.pop();return false}b.q.pop();
 if(q.mercKipchak===true&&q.k==='kipchak')b.mercKipchakClaims=Math.max(0,(b.mercKipchakClaims||0)-1);
 else{
  // Preserve pre-research payments, and recognize exact legal food-for-gold
  // prices. A converted price can exceed the base food amount without being
  // forged; mixed base+converted overpayments must still be rejected.
  const paid=q.paidCost,base=U[q.k].cost||{};
  const current=unitTrainingCost(b.t,q.k);
  const resources=['f','w','g','s'];
  const finite=paid&&typeof paid==='object'&&!Array.isArray(paid)&&
   Object.entries(paid).every(([resource,amount])=>resources.includes(resource)&&
    Number.isFinite(amount)&&amount>=0);
  const legacyElephant=q.k==='batele'&&paid?.f===120&&paid.g===70&&!paid.w&&!paid.s;
  const legacyPlumed=q.k==='plumed'&&paid?.f===55&&paid.w===40&&!paid.g&&!paid.s;
  const valid=finite&&(legacyElephant||legacyPlumed||resources.every(r=>(paid[r]||0)<=(base[r]||0))||
   resources.every(r=>(paid[r]||0)===(current[r]||0)));
  pay(b.t,valid?paid:typeof unitTrainingCost==='function'?unitTrainingCost(b.t,q.k):base,1);
 }
 note('Cancelled - full refund');return true}

// Presentation-only explanation for a completed queue head. The same live
// capacity and exit checks used by upB are read without advancing the queue.
function productionQueueWait(b){
 const q=b?.q?.[0];
 if(!b?.done||!(b.hp>0)||!Number.isInteger(b.t)||!S?.tech?.[b.t]||!q||!U[q.k]||!Number.isFinite(q.t)||q.t>0)return null;
 const live=livePopulation(b.t);
 if(typeof popLimit==='number'&&Number.isFinite(popLimit)&&!unitFitsPopulation(b.t,q.k,live,popLimit))return {label:'Population limit',hint:'The match population limit has been reached.'};
 if(!unitFitsPopulation(b.t,q.k,live))return populationSupportKind(b.t)==='outpost'?{label:'Camp space needed',hint:'Build Camp Outposts to continue training.'}:{label:'Housing needed',hint:'Build Houses to continue training.'};
 const pos=spawnPos(b);return pos&&(q.k!=='blackwood'||spawnPos(b,pos))?null:{label:'Exit blocked',hint:'Clear space around this building to release trained units.'};
}
