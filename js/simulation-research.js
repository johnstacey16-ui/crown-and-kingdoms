/* Crown & Kingdoms — age requirements, per-team research costs and research orders.
 * Original classic-script declarations, unchanged; loaded before simulation.js.
 * Building completion/research effects remain with upB in simulation.js. */
function ageRequirements(t,world=S){
 const g=ageAdvanceOffer(t,world);if(!g)return {ready:false,count:0};
 const completed=world.bs.filter(b=>b.t===t&&b.done&&b.hp>0);
 const needs=agePrerequisiteKinds(t,world);
 const count=new Set(completed.filter(b=>needs.includes(b.k)).map(b=>b.k)).size;
 return {ready:world.civ?.[t]===12||count>=2||!!(g.single&&completed.some(b=>b.k===g.single)),count};
}
function agePrerequisiteKinds(t,world=S){
 const age=world.age[t],needs=AG[age+1]?.needs||[];
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(world.civ?.[t]))return [['lumber','mill','bar','dock'],['rng','stable','market','tower'],['rorAcademy','rorGovernment','siege','monastery']][age]||[];
 if(age===0&&settlementCivilization(world.civ?.[t]))return ['settlement','bar','dock'];
 return age===1&&world.civ?.[t]===31?[...needs,'siege']:needs;
}
// Use the requesting team's world for both projected menus and actual payment.
function ageAdvanceOffer(team,world=S){
 const target=world.age[team]+1,entry=AG[target];
 if(entry&&typeof isRomeCivilization==='function'&&isRomeCivilization(world.civ?.[team]))return {...entry,n:rulesetAgeName(world.civ[team],target),cost:[null,{f:500},{f:800},{f:1000,g:800}][target],needs:agePrerequisiteKinds(team,world),single:null};
 if(entry?.cost&&world.civ?.[team]===46)return {...entry,...(target===1?{single:'settlement'}:{}),cost:Object.fromEntries(Object.entries(entry.cost).map(([r,n])=>[r,r==='g'?Math.round(n*.5):n]))};
 if(target===1&&settlementCivilization(world.civ?.[team]))return {...entry,single:'settlement'};
 if(entry?.cost&&world.civ?.[team]===15)
  return {...entry,cost:Object.fromEntries(Object.entries(entry.cost).map(([r,n])=>[r,Math.round(n*.85)]))};
 if(target!==3||world.civ?.[team]!==3)return entry;
 const {f,g}=entry.cost;
 return {...entry,cost:{f:Math.round(f*2/3),g:Math.round(g*2/3)}};
}
/* Spanish civilization bonus (DE): Blacksmith technologies cost no gold.
 * Keep the base TE catalogue immutable and calculate costs separately for each
 * owning team, so player, AI, synchronized command menus and payment agree.
 */
// Source-current Burgundian discounts and earlier economic research apply
// to actual payment AND the read-only tech tree. Keep TE costs immutable.
const BURGUNDIAN_ECONOMIC_TECHS=new Set(['loom','wheel','handcart','gath','carry','axe','saw','gmine','smine','veinSurvey','quarryHaulage','coll','plow','crop','guilds']);
const VIETNAMESE_ECONOMIC_TECHS=new Set(['wheel','handcart','gath','carry','axe','saw','twoManSaw',
 'gmine','smine','veinSurvey','quarryHaulage','coll','plow','crop','caravan','guilds','fishingLines','gillnets']);
const JURCHEN_FORTIFICATION_TECHS=new Set(['mas','arch','fw','gtow','keep','slit','murderHoles','bombardTower','hoardings','siegeEngineers']);
function jurchenUpgrade(b,k){return b?.k==='siege'||JURCHEN_FORTIFICATION_TECHS.has(k)}
function civilizationResearchRate(b,k,civs=S?.civ){
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[b?.t]))return k==='wheel'?romeFactor(b.t,'wheelRate',{civ:civs}):1;
 if(civs?.[b?.t]===52&&['pike','halb','elsk','imperialSkirmisher','lcav','huss'].includes(k))return 1.15;
 if(civs?.[b?.t]===51&&jurchenUpgrade(b,k))return 2;
 if(civs?.[b?.t]===44&&b.k==='tc'&&k==='age')return 1.66;
 return civs?.[b?.t]===28&&VIETNAMESE_ECONOMIC_TECHS.has(k)?2:1;
}
const BURMESE_LUMBER_AGES=Object.freeze({axe:1,saw:2,twoManSaw:3});
const BURMESE_AGE_RESEARCH=Object.freeze(Object.keys(BURMESE_LUMBER_AGES));
const VIETNAMESE_AGE_RESEARCH=Object.freeze(['cons']);
function grantBurmeseLumberResearch(team){
 if(S.civ?.[team]!==27)return;
 for(const [key,age] of Object.entries(BURMESE_LUMBER_AGES))
  if(S.age[team]>=age)S.tech[team][key]=1;
}
function grantFrankishMillResearch(team){
 if(S.civ?.[team]!==0||!S.bs.some(b=>b.t===team&&b.k==='mill'&&b.done&&b.hp>0))return;
 for(const key of FRANK_MILL_RESEARCH)if(S.age[team]>=FRANK_MILL_AGES[key])completeFarmResearch(team,key);
}
const TEUTON_AGE_RESEARCH=Object.freeze(['murderHoles','herbalMedicine']);
const BYZANTINE_AGE_RESEARCH=Object.freeze(['townWatch','townPatrol']);
const VIKING_AGE_RESEARCH=Object.freeze(['wheel','handcart']);
const KOREAN_AGE_RESEARCH=Object.freeze(['armR','armR2','gtow','armR3','keep']);
const MAGYAR_AGE_RESEARCH=Object.freeze(['forging','ironCasting','blastFurnace']);
const ETHIOPIAN_AGE_RESEARCH=Object.freeze(['pike']);
const SLAV_AGE_RESEARCH=Object.freeze(['arson','gambesons']);
const TURKISH_AGE_RESEARCH=Object.freeze(['lcav','huss','chem']);
const BULGARIAN_AGE_RESEARCH=Object.freeze(['man','longs','twohand']);
const TATAR_AGE_RESEARCH=Object.freeze(['thumb','parthianTactics']);
const MALAY_AGE_RESEARCH=Object.freeze(['armI','armI2','armI3']);
const BOHEMIAN_AGE_RESEARCH=Object.freeze(['gmine','smine']);
function grantCivilizationAgeResearch(team){
 const civ=S.civ?.[team];
 if(civ===60&&S.age[team]>=2&&!S.tech[team].elsk){S.tech[team].elsk=1;applyTechnologyUnitStats({t:team},TE.elsk)}
 if(civ===58){const q=S.tech[team];for(const age of [1,2])if(S.age[team]>=age&&!q['chronPolemarch'+age]){q['chronPolemarch'+age]=1;q.chronPolemarchDue=(q.chronPolemarchDue||0)+1;}if(typeof tickClassicalPolemarchs==='function')tickClassicalPolemarchs(team);}
 if(civ===3&&S.tech[team].bz)refreshByzantineBuildings(team);
 // Burmese lumber tiers use their own ages instead of the standard camp unlocks.
 if(civ===27)return grantBurmeseLumberResearch(team);
 if(civ===0)return grantFrankishMillResearch(team);
 const tech=S.tech[team];
 for(const key of automaticAgeResearch(civ)){
  if(tech[key]||S.age[team]<TE[key].age)continue;
  tech[key]=1;
  applyTechnologyUnitStats({t:team},TE[key]);
 }
}
// Promotion keeps the live unit, its references, and its missing health.
function promoteGurjaraCamelScouts(team){
 for(const unit of S.us){
  if(unit.t!==team||unit.k!=='camelscout'||unit.hp<=0)continue;
  const maxHealth=unitMaxHealth('camel',team);
  const healthGained=maxHealth-unitMaxHealth(unit.k,team);
  unit.k='camel';
  unit.hp=Math.min(maxHealth,Math.max(1,unit.hp+healthGained));
 }
}
// Shared upgrade completion adds only the new hull's HP delta.
function upgradeBurmeseWarships(team){
 const tier=burmeseWarshipTier(team);
 if(!tier)return;
 for(const kind of ['gal','fire']){
  const hull=burmeseMainlineHull(kind,tier,S.civ?.[team]),previous=burmeseMainlineHull(kind,tier-1,S.civ?.[team]);
  if(hull===previous)continue;
  const bonus=S.civ?.[team]===26?Math.round(hull.hp*PORTUGUESE_SHIP_HP_FRACTIONS[S.age[team]])-Math.round(previous.hp*PORTUGUESE_SHIP_HP_FRACTIONS[S.age[team]]):0;
  if(bonus)hpbF(team,kind,bonus);
  for(const unit of S.us)if(unit.k===kind&&unit.t===team&&unit.hp>0)unit.hp+=hull.hp-previous.hp+bonus;
 }
}
function upgradeBurmeseDemolition(team){
 const tier=demolitionTier(team);if(!tier)return;
 const healthGain=BURMESE_DEMOLITION[tier].hp-BURMESE_DEMOLITION[tier-1].hp;
 for(const unit of S.us)if(unit.t===team&&unit.k==='demo'&&unit.hp>0)unit.hp+=healthGain;
}
function researchEffectiveAge(b,k,civs=S?.civ){
 if(civs?.[b?.t]===58&&k==='eliteHoplite'||civs?.[b?.t]===60&&k==='chronBattleDrills')return 2;
 const age=TE[k]?.age||0;
 if(civs?.[b?.t]===0&&b.k==='mill'&&Object.hasOwn(FRANK_MILL_AGES,k))return FRANK_MILL_AGES[k];
 if(civs?.[b?.t]===31&&b.k==='siege'&&k==='cappedRam')return 2;
 if(civs?.[b?.t]===4&&k==='parthianTactics')return 2;
 if(civs?.[b?.t]===27&&b.k==='lumber'&&Object.hasOwn(BURMESE_LUMBER_AGES,k))return BURMESE_LUMBER_AGES[k];
 const rule=typeof CIV==='undefined'?null:CIV[civs?.[b?.t]]?.earlyResearch;
 // The live civilization roster owns early-unlock exceptions. Economic
 // groups reuse the same set that controls Burgundian research discounts.
 const early=!!rule&&(rule.techs?.includes(k)||rule.economic===true&&
  BURGUNDIAN_ECONOMIC_TECHS.has(k));
 return early?Math.max(0,age-1):age;
}
// A converted Fortified Church retains the Monastery research line.
function isMonasteryResearchSite(b){
 return b?.k==='monastery'||b?.k==='fchurch';
}
// Source intelligence: Spies belongs to Random Map; Regicide substitutes Treason.
const TREASON_DURATION=5;
const SPIES_WORKFORCE=new Set(['vil','fish','cart','cog','trn']);
function intelligenceCost(team,world=S){
 // C&K diplomacy is dynamic; currently shared vision excludes allies from the price.
 const count=(world?.us||[]).filter(u=>u.hp>0&&u.t!==team&&u.t>=0&&u.t<world.teamN&&
  world.dip?.[team]?.[u.t]!=='ally'&&SPIES_WORKFORCE.has(u.k)).length;
 return Math.max(200,Math.min(30000,200*count));
}
function hasSharedSpies(team,world=S){
 return (world?.tech||[]).some((tech,t)=>tech?.spies===1&&(t===team||world.dip?.[team]?.[t]==='ally'));
}
function activeTreasonKings(team,world=S){
 if(intelligenceResearchMode(world)!=='treason'||!(world?.tech||[]).some((tech,t)=>
  Number.isFinite(tech?.treasonUntil)&&tech.treasonUntil>world.t&&(team===t||world.dip?.[team]?.[t]==='ally')))return [];
 return (world.us||[]).filter(u=>u.hp>0&&u.k==='king'&&u.t!==team&&(world.dip?.[team]?.[u.t]??'enemy')==='enemy')
  .map(u=>{const e=u.ld||u;return {x:e.x+(e.s||0)/2,y:e.y+(e.s||0)/2}});
}
function researchCost(b,k,civs=S?.civ,world=S){
 if(k==='treason')return {g:400}; // repeatable fee, not a civilization-discounted upgrade
 const cost=k==='spies'?{g:intelligenceCost(b.t,world)}:TE[k]?.cost||{},index=civs?.[b?.t];
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(index)){
  const p=romeProfile(b.t,{civ:civs}),factor=k==='wheel'?p.wheelCost||1:b.k==='siege'?p.siegeResearch||1:['stable','rng'].includes(b.k)?p.militaryResearch||1:1;
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*factor)]));
 }
 if(b?.k==='smith'&&Number.isInteger(index)&&CIV[index]?.n==='Spanish'&&cost.g)
  return {...cost,g:0};
 if(automaticAgeResearch(index).includes(k))return {};
 // Use the buyer's current age, even for technologies unlocked in an earlier age.
 // Age advancement is quoted separately by ageAdvanceOffer.
 if(index===10){
  const age=world?.age?.[b.t];
  if(Number.isInteger(age)&&age>=1&&age<=3)
   return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*(100-5*age)/100)]));
 }
 if(index===15&&(b.k==='dock'||b.k==='univ'))
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.75)]));
 if(index===29&&cost.f&&(b.k==='smith'||b.k==='siege'))return {...cost,f:cost.f*.5};
 if(researchAutomaticPrerequisite(index,k))return {};
 if(index===28){
  if(cost.w&&civilizationResearchRate(b,k,civs)===2){
   const {w,...remainder}=cost;
   return remainder;
  }
 }
 if(index===9&&['eliteCgal','bombardTower'].includes(k))return Object.fromEntries(Object.entries(cost).map(([resource,amount])=>[resource,Math.ceil(amount/2)]));
 if(index===27){
  if(isMonasteryResearchSite(b))return Object.fromEntries(Object.entries(cost).map(([resource,amount])=>[resource,amount*.5]));
 }
 if(index===53&&(b?.k==='rng'||b?.k==='smith'&&['atkR','bodkin','atkR2','armR','armR2','armR3'].includes(k)))return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.round(n*.75)]));
 if(index===52&&k==='heavyCavArch')return Object.fromEntries(Object.entries(cost).map(([res,n])=>[res,Math.round(n*.5)]));
 if(index===51&&jurchenUpgrade(b,k)&&cost.w)return {...cost,w:Math.round(cost.w*.25)};
 if(index===48&&['bar','siege'].includes(b?.k)&&cost.g)return {...cost,g:Math.round(cost.g*.34)};
 if(index===47&&['bar','rng'].includes(b?.k)&&cost.f)return {...cost,f:cost.f*.5};
 if(index===37&&b?.k==='bar')return Object.fromEntries(Object.entries(cost).map(([resource,amount])=>[resource,Math.ceil(amount/2)]));
 if(index===35&&['blood','lcav','wingedHussar'].includes(k)&&cost.f)return {...cost,f:Math.ceil(cost.f*.5)};
 if(index===36&&isMonasteryResearchSite(b)&&world?.tech?.[b.t]?.ut36p&&cost.g){
  const {g,...other}=cost;return {...other,f:(other.f||0)+g};
 }
 if(index!==33)return cost;
 if(k==='ut33p'){
  const villagers=(world?.us||[]).filter(u=>u.k==='vil'&&u.t===b.t&&u.hp>0&&!u.ld).length;
  return {f:200+villagers*10,g:150+villagers*5};
 }
 if(b.k==='stable')return Object.fromEntries(Object.entries(cost).map(([x,n])=>[x,Math.ceil(n/2)]));
 if(BURGUNDIAN_ECONOMIC_TECHS.has(k)&&cost.f)return {...cost,f:Math.ceil(cost.f*.6)};
 return cost;
}
function research(b,k){
 if(!b||b.hp<=0||!b.done||!S||!Number.isInteger(b.t)||!S.tech[b.t]||!B[b.k])return false;
 const t=b.t,civ=S.civ?.[t];
 function reject(message){
  if(t===0)note(message);
  return false;
 }
 if(b.q?.length)return reject('Finish or cancel training before researching');
 if(b.rs)return reject('Already researching here');
 if(!TE[k]?.townRole&&!TE[k]?.siteDoctrine&&!TE[k]?.fortifiedOutpost&&!TE[k]?.fortEmplacement&&S.bs.some(x=>x!==b&&x.t===t&&x.hp>0&&x.rs&&x.rs.k===k)){
  return reject(k==='age'?'Age advance already in progress':'Technology already being researched');
 }

 let d;
 if(k==='age'){
  if(b.k!=='tc')return reject('Advance Age requires a Town Centre');
  d=ageAdvanceOffer(t);
  if(!d)return reject('Already Imperial Age');
  const gate=ageRequirements(t);
  if(!gate.ready){
   const alternative=d.single?' or a completed '+B[d.single].n:'';
   return reject('Needs 2 different current-age buildings ('+gate.count+'/2)'+alternative);
  }
 }else{
  // Recheck the live catalogue even if a menu or AI previously offered the key.
  d=TE[k];
  if(!d||!Array.isArray(B[b.k].rs)||!rsOf(b).includes(k)){
   return reject('Research unavailable at this building');
  }
  const trigger=researchAutomaticPrerequisite(civ,k);
  if(trigger)return reject('Granted automatically with '+TE[trigger].n);
  if(automaticAgeResearch(civ).includes(k))return reject(civ===0?'Granted automatically with a completed Mill':'Granted automatically on age advance');
  if(researchProgress(b,k,S).state!=='available')return reject('Locked');
  if(typeof researchCost==='function')d={...d,cost:researchCost(b,k)};
 }

 if(!can(t,d.cost))return reject('Not enough resources');
 pay(t,d.cost);
 if(k==='treason'){
  S.tech[t].treasonUntil=S.t+TREASON_DURATION;
  if(t===0){note('Enemy kings revealed on the minimap');sfx('tech')}
  return true;
 }
 if(instantResearch(civ,k)){
  S.tech[t][k]=1;
  applyTechnologyUnitStats(b,d);
  if(t===0){note(d.n+' researched');sfx('tech')}
 }else{
  b.rs={k,t:d.t};
  if(t===0&&k==='ut33p')note('Flemish Revolution will turn villagers into militia when research finishes');
 }
 return true;
}

function instantResearch(civ,k){return k==='treason'||civ===18&&k==='loom'}

const FRANK_MILL_AGES=Object.freeze({coll:1,plow:2,crop:3});
const FRANK_MILL_RESEARCH=Object.freeze(Object.keys(FRANK_MILL_AGES));
const MUISCA_AUTO_RESEARCH=Object.freeze(['caravan','guilds']);
const WU_AGE_RESEARCH=Object.freeze(['careening','dryDock']);
function automaticAgeResearch(civ){
 if(civ===55)return WU_AGE_RESEARCH;
 if(civ===46)return MUISCA_AUTO_RESEARCH;
 if(civ===0)return FRANK_MILL_RESEARCH;
 if(civ===3)return BYZANTINE_AGE_RESEARCH;
 if(civ===24)return KOREAN_AGE_RESEARCH;
 if(civ===5)return TEUTON_AGE_RESEARCH;
 if(civ===7)return VIKING_AGE_RESEARCH;
 if(civ===9)return TURKISH_AGE_RESEARCH;
 if(civ===16)return SLAV_AGE_RESEARCH;
 if(civ===22)return ETHIOPIAN_AGE_RESEARCH;
 if(civ===25)return MAGYAR_AGE_RESEARCH;
 if(civ===27)return BURMESE_AGE_RESEARCH;
 if(civ===28)return VIETNAMESE_AGE_RESEARCH;
 if(civ===29)return BULGARIAN_AGE_RESEARCH;
 if(civ===30)return TATAR_AGE_RESEARCH;
 if(civ===36)return BOHEMIAN_AGE_RESEARCH;
 if(civ===44)return MALAY_AGE_RESEARCH;
 return [];
}

// An unlocked-by-research technology has no separate order, even when
// inspecting a projected ledger before its derived flag is materialized.
function researchAutomaticPrerequisite(civ,k){
 return civ===24&&k==='bombardTower'?'chem':null;
}
function researchIsCompleted(team,k,world=S){
 if(k==='treason')return false;
 const tech=world?.tech?.[team],trigger=researchAutomaticPrerequisite(world?.civ?.[team],k);
 return !!(tech?.[k]||k==='eagleWarrior'&&tech?.eliteEagle||trigger&&tech?.[trigger]);
}

// Read-only progression for a technology already listed by rsOf. A preview
// can supply a different world. Site ownership, automatic grants, queues
// and spending are checked separately when the simulation accepts an order.
function romeResearchName(k,team,world=S){return typeof isRomeCivilization==='function'&&isRomeCivilization(world?.civ?.[team])&&k==='wheel'?'Wheel':TE[k]?.n||k;}
function researchProgress(b,k,world=S){
 const team=b.t,entry=TE[k],pre=entry.pre||null;
 const age=typeof researchEffectiveAge==='function'
  ?researchEffectiveAge(b,k,world.civ):entry.age??0;
 if(entry.townRole&&b.classicalTownRole)return {age,pre,state:b.classicalTownRole===entry.townRole?'researched':'locked',requirement:'Town Centre already specialized'};
 if(entry.siteDoctrine&&b.classicalDoctrine||entry.fortifiedOutpost&&b.classicalFortified||entry.fortEmplacement&&b.classicalEmplacement)return {age,pre,state:'researched',requirement:''};
 if(!entry.townRole&&!entry.siteDoctrine&&!entry.fortifiedOutpost&&!entry.fortEmplacement&&researchIsCompleted(team,k,world))return {age,pre,state:'researched',requirement:''};
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(world.civ?.[team]))&&classicalResearchConflict(k,team,world.tech,world.bs))return {age,pre,state:'locked',requirement:'Contrary reform chosen'};
 if(entry.policy&&(world.bs||[]).some(site=>site.t===team&&site.hp>0&&TE[site.rs?.k]?.policy))return {age,pre,state:'locked',requirement:'Policy change in progress'};
 const currentAge=world.age?.[team]??0;
 if(age>currentAge)return {age,pre,state:'locked',requirement:typeof rulesetAgeName==='function'?rulesetAgeName(world.civ?.[team],age):AG[age].n};
 if(world.civ?.[team]===0&&b.k==='mill'&&FRANK_MILL_RESEARCH.includes(k))return {age,pre,state:'locked',requirement:'completed Mill (automatic)'};
 if(pre&&!world.tech?.[team]?.[pre])return {age,pre,state:'locked',requirement:romeResearchName(pre,team,world)};
 return {age,pre,state:'available',requirement:''};
}
