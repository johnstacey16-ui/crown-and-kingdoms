/* Crown & Kingdoms — military armour-class and research damage bonuses.
 * Loaded after configuration/state and before the live simulation. The
 * original declarations remain global to preserve classic script semantics.
 */

/* Shared max-unit-health lookup, relocated unchanged from simulation.js. */
const mhp=u=>unitMaxHealth(u.k,u.t,S,u.mercKipchak)+(u.coiledHp||0)+(u.k==='tigerCav'?(u.tigerKills||0)*10:0);

// The spear-line's cavalry/camel/elephant bonuses increase at each upgrade.
// These return raw counter attacks; factionCounterBonus resolves class armour.
// These are armor-class approximations for the currently modelled unit kinds.
// Other class interactions (ships, shock infantry and regional bonuses) stay
// tracked separately in the AoE2 DE parity roadmap.
const SPEAR_CAVALRY=new Set(['genitour','mountedXbow','scout','knight','cata','boyar','tarkan','huszar','mgd','conq','wagon','cavarch','arambai','konnik','keshik','steppe','kipchak','flamecamel','leitis','coust','monaspa']);
const SPEAR_CAMELS=new Set(['camelArcher','camel','mamel']);
function spearLineBonus(a,t){
 const key=t.k,alias=U[key]?.lk,tech=S.tech[a.t]||{};
 const tier=tech.halb?2:tech.pike?1:0;
 const bohemian=value=>S.civ?.[a.t]===36?Math.round(value*1.25):value;
 if(ELEPHANT_UNITS.has(key)||ELEPHANT_UNITS.has(alias))return bohemian([15,25,28][tier]);
 if(SPEAR_CAMELS.has(key)||SPEAR_CAMELS.has(alias))return bohemian([12,18,26][tier]);
 if(SPEAR_CAVALRY.has(key)||SPEAR_CAVALRY.has(alias))return bohemian([15,22,32][tier]);
 return bohemian(U.spear.bn?.[key]||U.spear.bn?.[alias]||0);
}
// Counter bonuses are attached to AoE2 armour classes, not broadly to
// villagers, siege and all ranged units. The compact roster still needs a
// complete class table (especially regional unique units) in a later audit.
const SKIRM_ARCHER_KINDS=new Set(['fireArcher','arc','xbow','lbow','skirm','genoa','plumed','chuko','rattan','composite']);
const SKIRM_CAV_ARCHER_KINDS=new Set(['xianbei','genitour','camelArcher','mountedXbow','mgd','eled','wagon','cavarch','arambai','kipchak','ratha','rathaM']);
// Pinned Camel and Heavy Camel combat bonuses share the existing cavalry classes.
const CAMEL_CAVALRY=new Set(['missionary','genitour','mountedXbow','scout','knight','cata','boyar','tarkan','huszar','mgd','conq','wagon','ele','eled','cavarch','arambai','batele','konnik','keshik','steppe','kipchak','flamecamel','leitis','coust']);
const CAMEL_CLASS=new Set(['camelArcher','camel','mamel','camelscout']);
function camelLineBonus(a,t){
 const key=t.k,alias=U[key]?.lk,heavy=!!S.tech[a.t]?.hcamel;
 if(a.k==='camel'&&imperialCamelActive(a.t)){
  if(U[key]?.sh)return 9;
  if(key==='mamel')return 16;
 }
 if(a.k==='camelscout'){
  if((S.age?.[a.t]||0)<1)return CAMEL_CAVALRY.has(key)||CAMEL_CAVALRY.has(alias)?-3:0;
  if(U[key]?.sh||CAMEL_CLASS.has(key)||CAMEL_CLASS.has(alias))return 2;
  return CAMEL_CAVALRY.has(key)||CAMEL_CAVALRY.has(alias)?4:0;
 }
 if(CAMEL_CLASS.has(key)||CAMEL_CLASS.has(alias))return heavy?9:5;
 if(CAMEL_CAVALRY.has(key)||CAMEL_CAVALRY.has(alias))return heavy?18:9;
 return U.camel.bn?.[key]||U.camel.bn?.[alias]||0;
}
// Live roster entries with Gunpowder armour (23) in the pinned unit data.
const GUNPOWDER_UNITS=new Set(['grenadier','fireLancer','rocketCart','hcan','bomb','jan','cgal','conq','turtle','orgun','husswagon','houfnice']);
function wagenburgUnit(kind){return GUNPOWDER_UNITS.has(kind)&&!U[kind]?.sh}
function slingerCounter(target){
 const kind=target.k;
 return (INFARM.has(kind)&&kind!=='warpriest'?4:0)+(kind==='spear'?1:0)+
  (kind==='mon'||kind==='missionary'||kind==='warpriest'?4:0)+(LAND_SIEGE_WEAPONS.has(kind)?3:0);
}
function scoutLineBonus(a,t){
 if(a.k==='winged')return t.k==='mon'||t.k==='missionary'||t.k==='warpriest'?14:GUNPOWDER_UNITS.has(t.k)?4:0;
 return (t.k==='mon'||t.k==='missionary')?(S.tech[a.t]?.huss?12:S.tech[a.t]?.lcav?10:6):0;
}
function genitourMountedResistance(t){
 return t.k==='genitour'&&S.tech?.[t.t]?.eliteGenitour?1:0;
}
function genitourBonus(a,t){
 const elite=!!S.tech[a.t]?.eliteGenitour;
 if(t.k==='spear'||t.k==='slinger')return 3;
 if(t.k==='mamel')return 2;
 const mounted=SKIRM_CAV_ARCHER_KINDS.has(t.k);
 if(mounted||SKIRM_ARCHER_KINDS.has(t.k)||t.k==='jan')
  return (elite?5:4)+(elite&&mounted?2-genitourMountedResistance(t):0);
 return 0;
}
function skirmisherBonus(a,t){
 const tech=S.tech[a.t]||{},elite=!!tech.elsk,imperial=!!tech.imperialSkirmisher,k=t.k;
 if(k==='spear'||k==='slinger')return elite?4:3;
 if(k==='jan'||SKIRM_ARCHER_KINDS.has(k))return imperial?5:elite?4:3;
 if(SKIRM_CAV_ARCHER_KINDS.has(k))return Math.max(0,(imperial?3:elite?2:0)-genitourMountedResistance(t));
 if(k==='mamel')return imperial?3:2;
 return 0;
}
// Source-backed Blacksmith melee bonuses: Forging +1, Iron Casting +1,
// Blast Furnace +2. Saved games from the current rules keep these flags.
function meleeResearchAttackBonus(tech,kind,team){
 if(kind==='petard'||kind==='vil'&&!incaVillagerBlacksmith(team))return 0;
 return ((tech.forging?1:0)+(tech.ironCasting?1:0))*(typeof S!=='undefined'&&S.civ?.[team]===52?2:1)+(tech.blastFurnace?2:0);
}

// Villagers inherit the Blacksmith tiers without becoming infantry for counters.
function incaVillagerBlacksmith(team){
 return S.civ?.[team]===21&&S.age?.[team]>=2;
}

const MOUNTED_ARCHER_KINDS=new Set(['xianbei','bolas','genitour','camelArcher','mountedXbow','cavarch','eled','kipchak','mgd','ratha','rathaM','wagon']);
function parthianTacticsApplies(kind,tech){
 return !!tech?.parthianTactics&&TE.parthianTactics.recipients.includes(kind);
}

// Shared Blacksmith tier values; the final tier grants two pierce armour
// and one melee/siege armour. Eligibility remains with combatArmor.
function blacksmithArmorTierBonus(first,second,third,cls){
 return (first?1:0)+(second?1:0)+(third?(cls==='p'?2:1):0);
}

// One read-only armour calculation for damage resolution and unit inspection.
// Siege damage retains its existing melee-armour treatment.
function combatArmor(t,cls){
 // Combat helpers are also run in isolated deterministic damage tests.
 const elite=typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade(t.k,t.t):null;
 const ta=S.tech[t.t]||{};
 const infantry=(INFARM.has(t.k)||t.k==='vil'&&incaVillagerBlacksmith(t.t))?blacksmithArmorTierBonus(ta.armI,ta.armI2,ta.armI3,cls):0;
 const archer=ARCHARM.has(t.k)?blacksmithArmorTierBonus(ta.armR,ta.armR2,ta.armR3,cls):0;
 const cavalry=CAVARM.has(t.k)&&t.k!=='ratha'&&t.k!=='rathaM'?
  S.civ?.[t.t]===59?blacksmithArmorTierBonus(ta.armI,ta.armI2,ta.armI3,cls):blacksmithArmorTierBonus(ta.armC,ta.armC2,ta.armC3,cls):0;
 const ib=infantry+archer+cavalry;
 // Ironclad grants the Teutons' siege weapons +4 melee armour. This combat
 // model resolves siege-class hits against melee armour as well; pierce armour
 // is unchanged. Gate on the researched technology and real civilization,
 // never on a unit-supplied flag or a forged foreign team's research ledger.
 const bengaliMonk=S.civ?.[t.t]===38&&t.k==='mon'?3:0;
 const gurjaraGuard=S.civ?.[t.t]===39&&ta.ut39p&&cls==='m'&&
  ['camel','camelscout','eled'].includes(t.k)?4:0;
 const incaShield=S.civ?.[t.t]===21&&ta.ut21p&&(t.k==='kamayuk'||t.k==='slinger'||t.k==='champi')?1:0;
 const lastKhansArmor=(S.civ?.[t.t]===29&&ta.ut29p&&t.k==='mil'&&cls!=='p'?5:0)+
  (S.civ?.[t.t]===30&&ta.ut30&&(['scout','winged','steppe'].includes(t.k)||t.k!=='rathaM'&&MOUNTED_ARCHER_KINDS.has(t.k))?1:0);
 const regionalArmor=
  (S.civ?.[t.t]===27&&t.k==='batele'?(ta.ut27p?2:1):0);
 const lithShields=S.civ?.[t.t]===32&&ta.ut32p&&(t.k==='spear'||t.k==='skirm')&&cls==='p'?2:0;
 const sicilianHauberk=S.civ?.[t.t]===34&&ta.ut34p&&t.k==='knight'?(cls==='p'?2:1):0;
 const ironclad=cls!=='p'&&S.civ?.[t.t]===5&&ta.ut5p&&
  (t.k==='siegeTower'||t.k==='ram'||t.k==='mang'||t.k==='scor'||t.k==='bomb'||t.k==='treb')?4:0;
 // The former Pavise effect is now an Italian passive, excluding Skirmishers.
 const italianArmor=S.civ?.[t.t]===15&&(t.k==='condottiero'||SKIRM_ARCHER_KINDS.has(t.k)&&t.k!=='skirm')?1:0;
 const romanInfantryArmor=S.civ?.[t.t]===40&&INFARM.has(t.k)?ib:0;
 const romanNavalArmor=S.civ?.[t.t]===40?CIV[40].navalArmor[t.k]||0:0;
 const teutonArmor=!t.s&&cls!=='p'&&S.civ?.[t.t]===5&&(INFARM.has(t.k)||CAVARM.has(t.k)||t.k==='mountedXbow')?Math.max(0,Math.min(2,(S.age?.[t.t]||0)-1)):0;
 // Packing retains the last completed form until the transition finishes.
 const trebuchet=t.k==='treb',deployed=trebuchet&&t.trebPacked===false;
 const warship=typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(t.k,t.t):null;
 const baseArmor=t.k==='conq'?(cls==='p'?1:2):t.k==='jian'?(cls==='p'?(t.hp<45?2:5):0):t.k==='sunJian'?4:t.k==='fireArcher'?0:t.k==='tigerCav'?(cls==='p'?4:0):t.k==='xianbei'?0:t.k==='caoCao'?3:t.k==='whiteFeather'?(cls==='p'?2:0):t.k==='liuBei'?3:t.k==='heiGuang'?(cls==='p'?3:4):t.k==='warChariot'?(cls==='p'?5:0):t.k==='tractionTreb'?(cls==='p'?8:1):t.k==='liaoDao'?(cls==='p'?1:3):t.k==='mountedTreb'?(cls==='p'?4:2):t.k==='ironPagoda'?(cls==='p'?3:1):t.k==='grenadier'?1:t.k==='louChuan'?(cls==='p'?9:0):t.k==='guecha'?(cls==='p'?3:0):t.k==='templeGuard'?1:t.k==='ibirapema'?(cls==='p'?1:2):t.k==='jomsviking'?2:t.k==='jarl'?(cls==='p'?1:2):t.k==='hearth'?(cls==='p'?4:1):t.k==='catapultGalleon'?(cls==='p'?6:0):t.k==='kona'?(cls==='p'?3:0):t.k==='bolas'?(cls==='p'?1:0):t.k==='eagleScout'?(cls==='p'?2:0):t.k==='eagle'?(cls==='p'?(ta.eliteEagle?4:3):0):t.k==='champi'?(cls==='p'?CHAMPI_RANKS[champiTier(t.t)].pierce:0):warship?(cls==='p'?warship.pierceArmor:warship.meleeArmor):t.k==='hulk'?(cls==='p'?1:HULK_TIERS[hulkTier(t.t)].meleeArmor):cls==='p'?(trebuchet?(deployed?150:8):(PRA[t.k]||0)):(trebuchet?(deployed?1:2):(MA[t.k]||0));
 const building=t.s&&typeof B!=='undefined'?B[t.k]:null;
 const armorUpgrade=building?.structureTechArmor?Number(!!ta.mas)+Number(!!ta.arch):ta.arch?(cls==='s'?3:1):0;
 const weiArmor=!t.s&&cls!=='p'&&S.civ?.[t.t]===54&&ta.ut54p&&isMountedUnit(t.k)?4:0;
 const armor=t.s?((building?.armor?.[cls==='p'?'p':'m']??(cls==='p'?8:2))+armorUpgrade):cls==='p'?baseArmor+ib+(t.k==='knight'&&S.civ?.[t.t]===4&&ta.savar?2:t.k==='knight'&&ta.pala?1:0)+(t.k==='skirm'?(ta.imperialSkirmisher?2:ta.elsk?1:0):0)+(elite?.armor?.p||0)+incaShield+regionalArmor+lastKhansArmor+lithShields+sicilianHauberk+(t.k==='turtle'&&eliteTurtleActive(t.t)?5:0)+(t.k==='caravel'&&eliteCaravelActive(t.t)?1:0)+(t.k==='batele'&&ta.heavyBatele?1:0):baseArmor+ib+teutonArmor+(t.k==='knight'&&S.civ?.[t.t]===4&&ta.savar?1:0)+(t.k==='mil'&&ta.longs?1:0)+(elite?.armor?.m||0)+ironclad+incaShield+regionalArmor+lastKhansArmor+lithShields+sicilianHauberk+gurjaraGuard+(t.k==='turtle'&&eliteTurtleActive(t.t)?1:0);
 const parthianArmor=!t.s&&parthianTacticsApplies(t.k,ta)?(cls==='p'?2:1):0;
 const longshipArmor=!t.s&&t.k==='longship'&&eliteLongshipActive(t.t)?(cls==='p'?3:1):0;
 const strip=!t.s&&Number.isInteger(t.obuchArmorShred)?Math.max(0,Math.min(10,t.obuchArmorShred)):0;
 const supremacyArmor=t.k==='vil'&&S.civ?.[t.t]===14&&ta.ut14?TE.ut14.armor[cls==='p'?'p':'m']:0;
 const gunpowderArmor=!t.s&&S.civ?.[t.t]===13&&GUNPOWDER_UNITS.has(t.k)?1:0;
 const turkishScoutArmor=cls==='p'&&!t.s&&t.k==='scout'&&S.civ?.[t.t]===9?1:0;
 const navalArmor=cls==='p'&&!t.s&&U[t.k]?.sh&&ta.careening?
  ((typeof navalOverhaulActive==='function'?navalOverhaulActive(S.civ?.[t.t]):S.civ?.[t.t]===27)?1+Number(!!ta.dryDock):Number(t.k==='thirisadai')):0;
 const gambesons=cls==='p'&&ta.gambesons&&TE.gambesons.recipients.includes(t.k)?1:0;
 const malian=cls==='p'&&!t.s&&S.civ?.[t.t]===23&&B.bar.tr.includes(t.k)?S.age[t.t]:0;
 const muiscaArmor=!t.s&&cls!=='p'&&S.civ?.[t.t]===46&&(t.k==='champi'||B.rng.tr.includes(t.k))?Math.max(0,Math.min(3,S.age?.[t.t]||0)):0;
 const ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t.t]);
 const romeArmour=ancient&&!t.s&&cls==='p'?romeKindAdd(t.t,'pierce',t.k)+(t.k==='rorScout'||t.k==='rorClub'&&ta.rorAxeman?1:0)+(t.k==='mon'?civilizationTeamBonusAdd(t.t,'romePriestArmour'):t.k==='rorFireShip'?civilizationTeamBonusAdd(t.t,'romeFireArmour'):0):0;
 const total=armor+romeArmour+classicalArmorBonus(t,cls)+(cls==='m'||cls==='p'?saxonShieldWallArmor(t):0)+muiscaArmor+malian+gambesons+bengaliMonk+navalArmor+romanInfantryArmor+romanNavalArmor+italianArmor+longshipArmor+parthianArmor+gunpowderArmor+turkishScoutArmor+supremacyArmor+weiArmor;
 return t.s?armor:total-Math.min(Math.max(0,total),strip);
}

// Damage resolution and destruction; armour is shared with the HUD.
// A non-serializable private marker prevents saved/network-provided attacker
// properties from pretending their ordinary hits are armour-piercing trample.
const CK_TRAMPLE_DAMAGE=Symbol('ck.trample');
const CK_URUMI_BLAST=Symbol('ck.urumi.blast');
const CK_MELEE_TRAMPLE=Symbol('ck.melee-trample');
const CK_PROJECTILE_SPLASH=Symbol('ck.projectile-splash');
const CK_FRIENDLY_SPLASH=Symbol('ck.friendly-splash');
// Only the explicitly modelled game siege families can produce collateral damage.
const FRIENDLY_FIRE_SIEGE=new Set(['mang','bomb','houfnice','rocketCart']);
function friendlyFireWeapon(a,world=S){return FRIENDLY_FIRE_SIEGE.has(a?.k)||a?.k==='treb'&&(a.warwolf===true||warwolfActive(a,world))}
function alliedSplashTarget(a,t){return t.t===a.t||diplomacyRelation(a.t,t.t)==='ally'}
function friendlyFireSource(a){return friendlyFireWeapon(a)&&typeof a.netId==='string'?{sourceId:a.netId}:{}}
function friendlySplashAllowed(a,t){
 return a[CK_FRIENDLY_SPLASH]===true&&a[CK_PROJECTILE_SPLASH]===true&&friendlyFireWeapon(a)&&alliedSplashTarget(a,t)&&
  (!a.sourceId||a.sourceId!==t.netId);
}
const SHRIVAMSHA_FULL_RECHARGE=20;
function shrivamshaDodgeCapacity(team){
 return eliteUniqueUnitUpgrade('shrivamsha',team)?.dodgeCapacity??U.shrivamsha.dodgeCapacity;
}
function refreshShrivamshaShield(unit){
 const capacity=shrivamshaDodgeCapacity(unit.t),period=SHRIVAMSHA_FULL_RECHARGE/capacity;
 if(!Number.isInteger(unit.dodgeCharges))unit.dodgeCharges=capacity;
 if(unit.dodgeCharges>=capacity)return;
 if(!Number.isFinite(unit.dodgeRechargeAt)||unit.dodgeRechargeAt<=0)unit.dodgeRechargeAt=S.t+period;
 if(S.t+1e-8<unit.dodgeRechargeAt)return;
 const regained=1+Math.floor((Math.max(0,S.t-unit.dodgeRechargeAt)+1e-8)/period);
 unit.dodgeCharges=Math.min(capacity,unit.dodgeCharges+regained);
 unit.dodgeRechargeAt=unit.dodgeCharges===capacity?0:unit.dodgeRechargeAt+regained*period;
}
function upgradeShrivamshaShields(team){
 for(const unit of S.us){
  if(unit.t!==team||unit.k!=='shrivamsha'||unit.hp<=0)continue;
  refreshShrivamshaShield(unit);
  unit.dodgeCharges+=TE.eliteShrivamsha.dodgeCapacity-U.shrivamsha.dodgeCapacity;
 }
}
const MELEE_TRAMPLE=Object.freeze({
 batele:{radius:.4,fraction:.25},
 rathaM:{radius:.5,fraction:.2}
});
const CK_GHULAM_SECONDARY=Symbol('ck.ghulamSecondary');
function romanChargeDamage(a){
 if(!a||S.civ?.[a.t]!==40||!S.tech?.[a.t]?.ut40p||
  !COMITATENSES_UNITS.has(a.k)||!S.us.includes(a)||a.hp<=0||a.ld||
  !Number.isFinite(a.romanChargeReadyAt)||!Number.isFinite(S.t)||S.t<a.romanChargeReadyAt)
  return 0;
 return TE.ut40p.chargeDamage;
}
// Both types of relic deposit share one attack cap, including captured churches.
function lithuanianRelicAttack(a){
 if(S.civ?.[a.t]!==32||!['knight','leitis'].includes(a.k))return 0;
 return Math.min(4,S.rel.filter(r=>r.m&&r.m.t===a.t&&(r.m.k==='monastery'||r.m.k==='fchurch')&&
  r.m.hp>0&&r.m.done).length);
}
function burgundianChargeDamage(a){
 if(a.k!=='coust'||S.civ?.[a.t]!==33||!S.us.includes(a))return 0;
 return Number.isFinite(a.chargeReadyAt)&&S.t>=a.chargeReadyAt?
  (S.tech[a.t]?.eliteCoustillier?30:25):0;
}
/* A wagon must actually stand between a ranged attacker and its protected
 * ally. Proximity alone is not enough, and enemy/foreign wagons do not help.
 * This is a land-unit screen against direct hits, not area damage. */
function hussiteWagonCover(a,t){
 if(!a||!t||t.s||U[t.k]?.sh||!(t.hp>0)||t.ld||a[CK_PROJECTILE_SPLASH]||!S.us.includes(t)||!Number.isFinite(a.x)||!Number.isFinite(a.y)||
   !Number.isFinite(t.x)||!Number.isFinite(t.y)||!(U[a.k]?.rng>2))return false;
 const dx=t.x-a.x,dy=t.y-a.y,dist2=dx*dx+dy*dy;
 if(dist2<=0)return false;
 for(const wagon of S.us)if(wagon&&wagon!==t&&wagon.k==='husswagon'&&
    wagon.t===t.t&&S.civ?.[wagon.t]===36&&wagon.hp>0&&!wagon.ld){
  const wx=wagon.x-a.x,wy=wagon.y-a.y,projection=(wx*dx+wy*dy)/dist2;
  const sideways=Math.abs(wx*dy-wy*dx)/Math.sqrt(dist2);
  if(projection>.1&&projection<.95&&sideways<=1.2&&
     Math.hypot(wagon.x-t.x,wagon.y-t.y)<=4)return true;
 }
 return false;
}
function urumiChargeDamage(a,target,profile){
 if(target.s||a.ld||!(a.hp>0)||!S.us.includes(a)||
   !Number.isFinite(a.urumiReadyAt)||S.t<a.urumiReadyAt)return 0;
 return profile.chargeDamage;
}
/* Counter damage is evaluated after each civ's live age and alliances.
 * Only the bonus component is changed; ordinary attacks remain unchanged. */
function chakramPierceTargets(a,t){
 if(a?.k!=='chakram'||S.civ?.[a.t]!==39||!t||t.s||!S.us.includes(t))return [];
 const origin=S.us.includes(a)?a:S.us.find(u=>u&&u.netId===a.sourceNetId&&
    u.k==='chakram'&&u.t===a.t&&u.hp>0);
 if(!origin)return [];
 const x=Number.isFinite(a.sx)?a.sx:origin.x,y=Number.isFinite(a.sy)?a.sy:origin.y,
  dx=t.x-x,dy=t.y-y,dist=dx*dx+dy*dy;
 if(dist<.1||!Number.isFinite(dist))return [];
 return S.us.filter(u=>u&&u!==origin&&u!==t&&u.hp>0&&!u.ld&&
   isHostile(a.t,u.t)&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&
   ((u.x-x)*dx+(u.y-y)*dy)/dist>=.1&&
   ((u.x-x)*dx+(u.y-y)*dy)/dist<=1.35&&
   Math.abs((u.x-x)*dy-(u.y-y)*dx)/Math.sqrt(dist)<=.65).slice(0,3);
}
// Chieftains changes only infantry counter damage, including ranged infantry
// projectile snapshots. Camel targets use their separate armour-class amount.
function chieftainsBonus(a,t){
 if(t.s||S.civ?.[a.t]!==7||!S.tech?.[a.t]?.ut7||!INFARM.has(a.k))return 0;
 const kind=t.k,alias=U[kind]?.lk;
 if(CAMEL_CLASS.has(kind)||CAMEL_CLASS.has(alias)||kind==='flamecamel')return 4;
 return U[kind]?.mt||CAVARM.has(kind)?5:0;
}
// Raw unit/research counters combine before the defender's class armour.
// Keep it separate from ordinary melee/pierce armour and minimum hit damage.
function cavalryCounterArmor(t){
 if(!t||t.s||!U[t.k])return 0;
 const base=U[t.k].cavalryArmor,
  elite=typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade(t.k,t.t):null,
  extra=elite?.cavalryArmor;
 return (Number.isFinite(base)&&base>0?base:0)+(Number.isFinite(extra)&&extra>0?extra:0);
}
function fireLancerBonus(a,t){
 const elite=S.tech[a.t]?.eliteFireLancer;
 if(U[t.k]?.sh||CAMEL_CLASS.has(t.k)||t.k==='flamecamel')return elite?12:4;
 return U[t.k]?.mt||CAVARM.has(t.k)||ELEPHANT_UNITS.has(t.k)?(elite?15:5):0;
}
function factionCounterBonus(a,t,base){
 const bengaliCavalry=S.civ?.[a.t]===38&&t.k==='skirm'&&!t.s&&
  CAVARM.has(a.k)&&U[a.k]?.rng<=2?2:0;
 const bonus=(Number.isFinite(base)?base:0)+chieftainsBonus(a,t)+bengaliCavalry;
 const archerTarget=a.k==='knight'&&!t.s&&(ARCHARM.has(t.k)||SKIRM_ARCHER_KINDS.has(t.k)||SKIRM_CAV_ARCHER_KINDS.has(t.k));
 const savar=a.k==='knight'&&archerTarget&&S.civ?.[a.t]===4&&S.tech?.[a.t]?.savar?2:0;
 const persianTeam=a.k==='knight'&&archerTarget&&(S.civ?.[a.t]===4||typeof alliedCivilizationIds==='function'&&alliedCivilizationIds(a.t).includes(4))?2:0;
 const age=Math.max(0,Math.min(3,S.age?.[a.t]||0));
 const mounted=S.civ?.[a.t]===39&&(U[a.k]?.mt||CAVARM.has(a.k))&&age>=1;
 const boosted=mounted?Math.round(bonus*(1+.1*(age+1))):bonus;
 const defended=a.k==='camelscout'&&boosted<0?boosted:Math.max(0,boosted-cavalryCounterArmor(t));
 const bengali=S.civ?.[t.t]===38&&ELEPHANT_UNITS.has(t.k);
 return bengali?Math.round((defended+savar+persianTeam)*.75):defended+savar+persianTeam;
}
function georgianMonaspaFormationBonus(a){
 if(!a||a.k!=='monaspa'||!S.us.includes(a)||a.hp<=0||a.ld)return 0;
 let nearby=0;
 for(const u of S.us)if(u&&u!==a&&u.t===a.t&&u.hp>0&&!u.ld&&
  (u.k==='monaspa'||u.k==='knight')&&(u.x-a.x)**2+(u.y-a.y)**2<=15**2){
  if(++nearby===28)return 4;
 }
 return Math.floor(nearby/7);
}
function terrainElevation(e){
 if(!S?.el||!e||!Number.isFinite(e.x)||!Number.isFinite(e.y))return 0;
 const x=Math.floor(e.x+(e.s||0)/2),y=Math.floor(e.y+(e.s||0)/2);
 return x>=0&&y>=0&&x<W&&y<H?S.el[y*W+x]||0:0;
}
/* Ranged shots retain the attacker's launch position in their snapshot. */
function civilizationElevationDamageFactor(a,t){
 const tatar=S?.civ?.[a.t]===30&&a.k!=='tca';
 const georgian=S?.civ?.[t.t]===42;
 const macedonian=S?.civ?.[t.t]===59;if(!tatar&&!georgian&&!macedonian)return 1;
 const difference=terrainElevation(a)-terrainElevation(t);
 if(tatar&&difference>0)return 1.25*(macedonian?.9:1);
 return georgian&&difference<0?.85:macedonian&&difference>0?.9:1;
}
const SIEGE_ENGINEER_RANGED=new Set(['tractionTreb','warChariot','mountedTreb','louChuan','catapultGalleon','rocketCart',
 'mang','scor','treb','bomb','houfnice','ballistaEle','orgun','husswagon','cgal','turtle','dromon'
]);
function siegeEngineersActive(team){
 return !!S.tech?.[team]?.siegeEngineers&&SIEGE_ENGINEERS_CIVS.has(CIV[S.civ?.[team]]?.n);
}
// Petard counters stack with the ordinary building class where applicable.
const PETARD_FORTIFICATION_BONUS=Object.freeze({palisade:900,wall:900,gate:900,castle:100,krepost:100});
// Longship class counters are independent of baseline pierce armour.
const LONG_RANGE_WARSHIPS=new Set(['louChuan','catapultGalleon','gal','longship','cgal','turtle','caravel','thirisadai','dromon']);
const HIGH_PIERCE_SIEGE=new Set(['ram','treb','siegeTower']);
function longRangeWarshipBonus(target,bonus){
 return Math.max(0,bonus-(target.k==='thirisadai'?5:0));
}
const STONE_DEFENSE_TARGETS=new Set(['wall','gate','tower','donjon','fchurch','bombardTower']);
// Tarkans stack fortification counters with their ordinary building attack.
function tarkanFortificationBonus(attacker,kind){
 const stone=STONE_DEFENSE_TARGETS.has(kind)?12:0;
 if(kind==='castle'||kind==='krepost')return 10;
 if(kind==='wall'||kind==='gate'||kind==='palisade')
  return stone+U.tarkan.bb+(eliteUniqueUnitUpgrade('tarkan',attacker.t)?.bonus?.building||0);
 return stone;
}
const DROMON_FORTIFICATION_BONUS=Object.freeze({palisade:15,wall:15,gate:15,castle:9,krepost:9});
const CAVALRY_BUILDING_ATTACK_KINDS=new Set(['scout','winged','camel','camelscout','mamel','flamecamel']);
const CAVALRY_BUILDING_ATTACK_RESISTANCE=new Set(['castle','krepost','wall','gate']);
function cavalryTeamBuildingAttack(attacker,target){
 if(!CAVALRY_BUILDING_ATTACK_KINDS.has(attacker.k)||
    CAVALRY_BUILDING_ATTACK_RESISTANCE.has(target.k))return 0;
 return civilizationTeamBonusAdd(attacker.t,'lightCavalryBuildingAttack');
}
// Select at most one living hostile soldier directly behind the primary target.
function ghulamThrustTarget(attacker,primary){
 if(primary.s||!S.us.includes(attacker))return null;
 const dx=primary.x-attacker.x,dy=primary.y-attacker.y,length=Math.hypot(dx,dy);
 if(!Number.isFinite(length)||length<.1)return null;
 let nearest=null,nearestDistance=Infinity;
 for(const unit of S.us){
  if(!unit||unit===primary||unit.hp<=0||unit.ld||!isHostile(attacker.t,unit.t))continue;
  const x=unit.x-primary.x,y=unit.y-primary.y,along=(x*dx+y*dy)/length;
  if(along<=0||along>1||Math.abs(x*dy-y*dx)/length>.45)continue;
  const distance=Math.hypot(x,y);
  if(distance<=1&&distance<nearestDistance){nearest=unit;nearestDistance=distance}
 }
 return nearest;
}
function heatedShotBonus(weapon,tech){
 // Update 188329 tower ship-class attack starts at 5/7/8. Heated Shot
 // adds 125% of that value, rounded to a whole attack point.
 if(weapon==='tw')return tech.keep?10:tech.gtow?9:6;
 return weapon==='cs'||weapon==='dka'?4:0;
}
function researchedUnitAttackBonus(kind,team,tech){
 // For source cannon hulls the reference profile supplies the full base
 // attack. Chemistry unlocks production and Elite switches the profile.
 if(kind==='cgal'&&CANNON_GALLEON_CIVS.includes(S.civ?.[team]))return 0;
 const ballistas=kind==='gal'&&S.civ?.[team]===40&&tech.ut40?TE.ut40.attackBonus.gal:0;
 const researched=(tech.atkb?.[kind]||0)+ballistas;
 if(kind!=='mang'||S.civ?.[team]!==8||!tech.ut8p)return researched;
 // Only Mangonel-line upgrades change the reference attack for this bonus.
 const tierAttack=U.mang.dmg+(tech.onager?TE.onager.atkb.mang:0)+
  (tech.siegeOnager?TE.siegeOnager.atkb.mang:0);
 return researched+Math.round(tierAttack*.15);
}
function wootzSteelAttacker(kind){
 return INFARM.has(kind)||CAVARM.has(kind)&&(U[kind]?.rng<=2||kind==='ballistaEle');
}
function wootzSteelBypassesArmor(attacker,target){
 return S.civ?.[attacker.t]===37&&!!S.tech?.[attacker.t]?.ut37p&&
  !target.s&&!U[target.k]?.sh&&!LAND_SIEGE_WEAPONS.has(target.k)&&wootzSteelAttacker(attacker.k);
}
const KONNIK_DISMOUNT_DELAY=3;
function queueKonnikDismount(unit){
 if(unit.k!=='konnik'||S.civ?.[unit.t]!==29||!S.us.includes(unit))return;
 // Hold the original population slot while the fallen rider gets up.
 (S.konnikDismounts??=[]).push({t:unit.t,x:unit.x,y:unit.y,
  at:S.t+KONNIK_DISMOUNT_DELAY,target:unit.tg?.netId??null});
}
function tickKonnikDismounts(){
 const pending=S.konnikDismounts;
 if(!pending?.length)return;
 let kept=0;
 for(const entry of pending){
  if(entry.at>S.t+1e-9){pending[kept++]=entry;continue}
  const foot=addU(entry.t,'footkonnik',entry.x,entry.y);
  if(!entry.target)continue;
  const group=entry.target[0]==='b'?S.bs:S.us;
  const target=group.find(entity=>entity.netId===entry.target);
  if(target?.hp>0&&!target.ld&&isHostile(foot.t,target.t)){foot.o='a';foot.tg=target}
 }
 pending.length=kept;
}
function dmgT(a,t){if(!a||!t||!U[a.k]||(!t.s&&!U[t.k])||!Number.isFinite(t.hp)||t.hp<=0||t.ld||!S.tech[a.t]||(!isHostile(a.t,t.t)&&!friendlySplashAllowed(a,t)))return;const friendly=!isHostile(a.t,t.t),ak=U[a.k],tk=S.tech[a.t],warship=typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(a.k,a.t):null;
 if(a.k==='siegeTower'||warship?.damage===0)return;
 // A Jurchen Pagoda blocks one genuine melee strike, not thrown weapons, splash or trample.
 if(t.k==='ironPagoda'&&S.civ?.[t.t]===51&&S.us.includes(t)&&S.us.includes(a)&&ak.rng<2&&!a[CK_TRAMPLE_DAMAGE]&&!a[CK_PROJECTILE_SPLASH]&&!a[CK_GHULAM_SECONDARY]&&(!Number.isFinite(t.pagodaReadyAt)||S.t>=t.pagodaReadyAt)){t.pagodaReadyAt=S.t+(S.tech[t.t]?.eliteIronPagoda?30:40);return;}
 if(t.k==='shrivamsha'&&S.civ?.[t.t]===39&&S.us.includes(t)&&ak.rng>2&&
   !a[CK_PROJECTILE_SPLASH]&&!a[CK_TRAMPLE_DAMAGE]){
  refreshShrivamshaShield(t);
  if(t.dodgeCharges>0){
   const capacity=shrivamshaDodgeCapacity(t.t);
   if(t.dodgeCharges===capacity)t.dodgeRechargeAt=S.t+SHRIVAMSHA_FULL_RECHARGE/capacity;
   t.dodgeCharges--;
   return;
  }
 }
 const rocketBonus=a.k!=='rocketCart'?0:(tk.heavyRocketCart?5:0)+
  (t.k==='castle'||t.k==='krepost'?7:t.k==='wall'||t.k==='gate'?(tk.heavyRocketCart?7:6):0);
 const sappers=a.k==='vil'&&SAPPERS_CIVS.includes(S.civ?.[a.t])&&tk.sappers;
 const baseBuildingCounter=(t.s&&sappers?15:0)+(t.s&&a.k==='liaoDao'&&tk.eliteLiaoDao?1:0)+(t.s&&a.k==='hearth'?(tk.eliteHearth?2:1):0)+(t.s&&a.k==='jomsviking'?(tk.eliteJomsviking?9:6):0)+(t.s&&a.k==='ibirapema'?(tk.eliteIbirapema?2:1):0)+(t.s&&a.k==='templeGuard'&&tk.eliteTempleGuard?2:0)+(t.s&&a.k==='champi'?CHAMPI_RANKS[champiTier(a.t)].building:0)+(t.s?rocketBonus:0)+(t.s&&(a.k==='louChuan'&&!louChuanStone(a,t)?0:warship?(warship.buildingBonus??6):ak.bb)||0)+(t.s&&a.k==='ram'?((tk.siegeRam?65:tk.cappedRam?25:0)+(a.cg?.length?ramInfantryCount(a)*10:0)):0)+(t.s&&a.k==='scor'&&tk.heavyScorp?3:0)+(t.s&&ak.rng<2&&INFARM.has(a.k)&&tk.arson?2:0)
  +(t.s&&S.civ?.[a.t]===18&&INFARM.has(a.k)?S.age?.[a.t]||0:0)
  +(t.s&&a.k==='petard'?(PETARD_FORTIFICATION_BONUS[t.k]||0):0)
  +(t.s&&a.k==='tarkan'?tarkanFortificationBonus(a,t.k):0)
  +(t.s&&a.k==='dromon'?(DROMON_FORTIFICATION_BONUS[t.k]||0):0)
  +(t.s&&a.k==='batele'?(tk.heavyBatele?3:0)+
   (STONE_DEFENSE_TARGETS.has(t.k)?(tk.heavyBatele?7:4):0):0)
  +(t.s&&a.k==='orgun'&&eliteUniqueUnitUpgrade(a.k,a.t)?1:0)
  +(t.s?cavalryTeamBuildingAttack(a,t):0);
 // Masonry and Architecture each block three points of building-class bonus.
 const targetTech=S.tech[t.t];
 const buildingCounterArmor=t.s&&typeof B!=='undefined'&&B[t.k]?.structureTechArmor?
  3*(Number(!!targetTech?.mas)+Number(!!targetTech?.arch)):0;
 const buildingCounter=baseBuildingCounter>0?Math.max(0,baseBuildingCounter-buildingCounterArmor):baseBuildingCounter;
 const uniqueBonus=typeof civilizationUniqueUnitTargetBonus==='function'?civilizationUniqueUnitTargetBonus(a,t):0;
 const eliteUrumi=a.k==='urumi'?eliteUniqueUnitUpgrade(a.k,a.t):null;
 const urumiBlast=a.k==='urumi'?a[CK_URUMI_BLAST]||0:0;
 const urumiProfile=a.k==='urumi'&&S.civ?.[a.t]===37?(eliteUrumi||ak):null;
 const urumiCharge=urumiBlast?(t.s?0:urumiBlast):urumiProfile?urumiChargeDamage(a,t,urumiProfile):0;
 const urumiBuildingBonus=t.s&&urumiProfile?1+Number(!!eliteUrumi):0;
 const parthianCounter=!t.s&&t.k==='spear'&&parthianTacticsApplies(a.k,tk)?2:0;
 // Both Japanese Cavalry Archer tiers share one ranged-soldier counter.
 // Resolve it after pierce armour, separately from Parthian Tactics.
 // Manipur is class damage. A target's pierce armour can absorb the
 // ordinary arrow, but only bonus resistance reduces this counter.
 const manipurCounter=S.civ?.[a.t]===27&&tk.ut27&&!t.s&&ARCHARM.has(t.k)&&(ak.mt||CAVARM.has(a.k))?4:0;
 const rangedCounter=a.k==='cavarch'&&S.civ?.[a.t]===11&&!t.s&&t.k!=='skirm'&&ARCHARM.has(t.k)?2:0;
 const infantryCounter=!t.s&&ak.infantryBonus&&t.k!=='warpriest'&&INFARM.has(t.k)?ak.infantryBonus:0;
 // Citadels' extra pierce attack and target-class damage use different armour.
 const citadelArrow=a.k==='cs'&&S.civ?.[a.t]===4&&tk.ut4p;
 let siegeClassBonus=a.k==='rocketCart'&&!t.s&&LAND_SIEGE_WEAPONS.has(t.k)?(t.k==='ram'?7:2):0;
 if(!t.s){
  if(citadelArrow){
   if(t.k==='ram')siegeClassBonus=3-(targetTech?.siegeRam?2:targetTech?.cappedRam?1:0);
   else if(INFARM.has(t.k))siegeClassBonus=3;
  }
  else if(a.k==='flamecamel'){
   if(ELEPHANT_UNITS.has(t.k))siegeClassBonus+=130;
   else if(CAMEL_CLASS.has(t.k)||t.k==='flamecamel'||CAMEL_CAVALRY.has(t.k)||CAVARM.has(t.k))siegeClassBonus+=50;
   if(LAND_SIEGE_WEAPONS.has(t.k))siegeClassBonus+=25;
  }
  else if(urumiProfile&&['eagle','eagleScout'].includes(t.k))siegeClassBonus=2+Number(!!eliteUrumi);
  else if(a.k==='hulk'&&t.k==='fire')siegeClassBonus=1;
  else if(warship&&a.k==='gal'&&LONG_RANGE_WARSHIPS.has(t.k))siegeClassBonus=longRangeWarshipBonus(t,warship.name==='Galleon'?9:5);
  else if(warship&&a.k==='gal'&&['ram','treb','siegeTower'].includes(t.k))siegeClassBonus=3;
  else if(warship&&a.k==='fire'&&LONG_RANGE_WARSHIPS.has(t.k))siegeClassBonus=longRangeWarshipBonus(t,1);
  else if(a.k==='thirisadai'){
   if(LONG_RANGE_WARSHIPS.has(t.k))siegeClassBonus=longRangeWarshipBonus(t,7);
   else if(HIGH_PIERCE_SIEGE.has(t.k))
    siegeClassBonus=t.k==='ram'?(S.tech[t.t]?.siegeRam?2:S.tech[t.t]?.cappedRam?3:4):4;
  }
  else if(a.k==='mountedTreb'&&LAND_SIEGE_WEAPONS.has(t.k))siegeClassBonus=30;
  else if((a.k==='catapultGalleon'||a.k==='louChuan'&&louChuanStone(a,t))&&LAND_SIEGE_WEAPONS.has(t.k))siegeClassBonus=10;
  else if(warship&&a.k==='cgal'&&LAND_SIEGE_WEAPONS.has(t.k))siegeClassBonus=25;
  else if(!warship&&a.k==='gal'&&(t.k==='hulk'||t.k==='caravel'))siegeClassBonus=tk.galleon?9:5;
  else if(a.k==='fire'&&t.k==='caravel')siegeClassBonus=1;
  else if(a.k==='bomb'&&t.k==='caravel')siegeClassBonus=40;
  else if(a.k==='caravel'){
   if(LONG_RANGE_WARSHIPS.has(t.k))
    siegeClassBonus=longRangeWarshipBonus(t,eliteCaravelActive(a.t)?6:4);
   else if(t.k==='siegeTower')siegeClassBonus=4;
   else if(t.k==='ram')siegeClassBonus=S.tech[t.t]?.siegeRam?2:S.tech[t.t]?.cappedRam?3:4;
  }
  else if(a.k==='orgun'){
   if(t.k==='ram')siegeClassBonus=S.tech[t.t]?.cappedRam||S.tech[t.t]?.siegeRam?0:1;
   else if(t.k==='siegeTower')siegeClassBonus=1;
   else if(t.k==='skirm'||INFARM.has(t.k)&&t.k!=='condottiero')siegeClassBonus=2;
  }
  else if(t.k==='orgun'&&a.k==='ram')siegeClassBonus=tk.siegeRam?65:tk.cappedRam?50:40;
  else if(t.k==='orgun'&&a.k==='cgal')siegeClassBonus=25;
  else if(a.k==='mgd')siegeClassBonus=uniqueBonus;
  else if(a.k==='arambai'&&['ram','treb','siegeTower'].includes(t.k))siegeClassBonus=2;
  else if(a.k==='jan'&&(t.k==='ram'||t.k==='siegeTower')){
   const ramArmor=t.k==='ram'?(S.tech[t.t]?.siegeRam?2:S.tech[t.t]?.cappedRam?1:0):0;
   siegeClassBonus=(S.civ?.[a.t]===9&&tk.eliteJanissary?3:2)-ramArmor;
  }
  else if(a.k==='longship'){
   if(LONG_RANGE_WARSHIPS.has(t.k))siegeClassBonus=longRangeWarshipBonus(t,1);
   else if(HIGH_PIERCE_SIEGE.has(t.k))siegeClassBonus=t.k==='ram'?(S.tech[t.t]?.siegeRam?0:S.tech[t.t]?.cappedRam?1:2):2;
  }
  else if((a.k==='petard'||a.k==='dromon')&&LAND_SIEGE_WEAPONS.has(t.k))siegeClassBonus=a.k==='petard'?60:2;
  if(U[t.k].sh&&tk.heatedShot&&(typeof navalOverhaulActive==='function'?navalOverhaulActive(S.civ?.[a.t]):S.civ?.[a.t]===27))siegeClassBonus+=heatedShotBonus(a.k,tk);
 }
 if(!t.s&&t.k==='ram'&&sappers)siegeClassBonus+=3;
 let siegeBonus=0;
 if(t.s&&tk.siegeEngineers&&siegeEngineersActive(a.t)){
  if(a.k==='demo')siegeBonus=Math.floor(((warship?.damage??ak.dmg)+baseBuildingCounter)*.4);
  else if(a.k==='ram'||(a.k!=='turtle'&&SIEGE_ENGINEER_RANGED.has(a.k)))
   siegeBonus=(baseBuildingCounter+uniqueBonus)*.2;
 }
 // Citadels reduces modeled anti-building counters, not ordinary attack or armour.
 const buildingCounterFactor=t.s&&t.k==='castle'&&S.civ?.[t.t]===4&&S.tech?.[t.t]?.ut4p?0.75:1;
 const counterweightsBuilding=t.s&&a.k==='treb'&&S.civ?.[a.t]===8&&tk.ut8p?Math.round(ak.bb*.15):0;
 // Only positive class counters are reduced. Ordinary attack, charges and armour stay independent.
 const sicilianSoldier=!t.s&&S.civ?.[t.t]===34&&!U[t.k]?.sh&&!LAND_SIEGE_WEAPONS.has(t.k)&&
  (INFARM.has(t.k)||ARCHARM.has(t.k)||CAVARM.has(t.k));
 const counterFactor=sicilianSoldier ? 0.6 : !t.s&&S.civ?.[t.t]===58&&S.tech?.[t.t]?.chronKrypteia&&INFARM.has(t.k)?0.75:1;
 const uniqueOrdinaryBonus=t.s?uniqueBonus*buildingCounterFactor:a.k==='mgd'?0:uniqueBonus;
 const champiRank=a.k==='champi'?CHAMPI_RANKS[champiTier(a.t)]:null;
 const champiCounter=champiRank&&!t.s?(LAND_SIEGE_WEAPONS.has(t.k)?champiRank.siege:
  ['champi','eagle','eagleScout','karambit','templeGuard','ibirapema'].includes(t.k)?champiRank.shock:
  champiTier(a.t)===0&&['scout','winged','camelscout'].includes(t.k)?2:0):0;
 const eagleRank=a.k==='eagleScout'?0:a.k==='eagle'?(tk.eliteEagle?2:1):-1;
 const eagleCounter=eagleRank>=0&&!t.s?(
  ((t.k==='mon'||t.k==='missionary')?[8,8,10][eagleRank]:0)+
  (LAND_SIEGE_WEAPONS.has(t.k)?[3,3,5][eagleRank]:0)+
  (U[t.k]?.sh?[0,1,2][eagleRank]:0)+
  (CAMEL_CLASS.has(t.k)||t.k==='flamecamel'?[0,2,3][eagleRank]:
   CAVARM.has(t.k)||CAMEL_CAVALRY.has(t.k)?[0,3,4][eagleRank]:0)):0;
 const guechaCounter=a.k==='guecha'&&!t.s?((ARCHARM.has(t.k)?(tk.eliteGuecha?4:3):0)+(MOUNTED_ARCHER_KINDS.has(t.k)?2:0)+(t.k==='spear'?2:0)):0;
 const templeCounter=a.k==='templeGuard'&&!t.s?((CAMEL_CLASS.has(t.k)?(tk.eliteTempleGuard?6:4):CAVARM.has(t.k)||CAMEL_CAVALRY.has(t.k)?(tk.eliteTempleGuard?8:5):0)+(ELEPHANT_UNITS.has(t.k)?(tk.eliteTempleGuard?8:5):0)+(U[t.k]?.sh?(tk.eliteTempleGuard?6:4):0)):0;
 const jomsvikingCounter=a.k==='jomsviking'&&!t.s?((CAMEL_CLASS.has(t.k)?(tk.eliteJomsviking?12:8):CAVARM.has(t.k)||CAMEL_CAVALRY.has(t.k)?(tk.eliteJomsviking?15:10):0)+(U[t.k]?.sh?(tk.eliteJomsviking?15:10):0)+(['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian'].includes(t.k)?2:0)):0;
 const hearthCounter=a.k==='hearth'&&!t.s?(['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian'].includes(t.k)?1:0)+(a.hearthShot&&ARCHARM.has(t.k)?3:0):0;
 const jarlCounter=a.k==='jarl'&&!t.s&&INFARM.has(t.k)?(tk.eliteJarl?4:3):0;
 const baseCounter=t.s?0:a.k==='jarl'?jarlCounter:a.k==='hearth'?hearthCounter:a.k==='jomsviking'?jomsvikingCounter:a.k==='blackwood'?(t.k==='spear'?2:0):a.k==='ibirapema'?(['champi','eagle','eagleScout','karambit','templeGuard','ibirapema'].includes(t.k)?(tk.eliteIbirapema?3:2):0):a.k==='guecha'?guechaCounter:a.k==='templeGuard'?templeCounter:a.k==='bolas'&&(CAVARM.has(t.k)||CAMEL_CLASS.has(t.k)||CAMEL_CAVALRY.has(t.k))?(tk.eliteBolas?3:2):a.k==='kona'&&GUNPOWDER_UNITS.has(t.k)?5:eagleRank>=0?eagleCounter:a.k==='champi'?champiCounter:a.k==='fireLancer'?fireLancerBonus(a,t):a.k==='spear'?spearLineBonus(a,t):a.k==='skirm'?skirmisherBonus(a,t):a.k==='genitour'?genitourBonus(a,t):
  ['scout','winged'].includes(a.k)?scoutLineBonus(a,t):
  ['camel','camelscout'].includes(a.k)?camelLineBonus(a,t):
  (!warship&&ak.bn&&(ak.bn[t.k]||t.k==='eagleScout'&&ak.bn.eagle||ak.bn[U[t.k].lk])||0);
 const knightAlly=!t.s&&a.k==='knight'&&INFARM.has(t.k)&&typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(a.t,'knightInfantryAttack'):0;
 const counter=!t.s&&typeof factionCounterBonus==='function'?factionCounterBonus(a,t,baseCounter+knightAlly):baseCounter+knightAlly;
 const cranequinBonus=a.k==='mountedXbow'&&!t.s&&INFARM.has(t.k)&&cranequinsActive(a.t)?TE.cranequins.infantryBonus:0;
 const ancientCounter=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[a.t])&&!t.s?(a.k==='rorScout'&&ARCHARM.has(t.k)?3:a.k==='rorClub'&&tk.rorAxeman&&isMountedUnit(t.k)?4:a.k==='rorBow'&&INFARM.has(t.k)?2:0):0;
 const classAttack=counter+ancientCounter+classicalCounterBonus(a,t)+cranequinBonus+(a.k==='jian'&&!t.s&&ARCHARM.has(t.k)?4:0)+(a.k==='fireArcher'&&!t.s?((t.k==='spear'?2:0)+(['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian','jian'].includes(t.k)?4:0)+(U[t.k]?.sh?(tk.eliteFireArcher?4:3):0)+(LAND_SIEGE_WEAPONS.has(t.k)?1:0)):0)+(!t.s&&CAVARM.has(a.k)&&LAND_SIEGE_WEAPONS.has(t.k)&&typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(a.t,'cavalrySiegeAttack'):0)+(a.k==='tigerCav'&&!t.s&&ARCHARM.has(t.k)?tk.eliteTigerCav?7:6:0)+(a.k==='caoCao'&&!t.s&&ARCHARM.has(t.k)?3:0)+(a.k==='xianbei'&&!t.s?(t.k==='spear'?3:0)+(INFARM.has(t.k)?1:0):0)+(a.k==='whiteFeather'&&!t.s?((CAMEL_CLASS.has(t.k)||CAMEL_CAVALRY.has(t.k))?(tk.eliteWhiteFeather?7:6):isMountedUnit(t.k)||ELEPHANT_UNITS.has(t.k)?8:0)+(['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian'].includes(t.k)?4:0):0)+(a.k==='heiGuang'&&tk.heavyHeiGuang&&!t.s&&INFARM.has(t.k)?1:0)+(a.k==='liuBei'&&!t.s&&['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian'].includes(t.k)?3:0)+(a.k==='louChuan'&&!louChuanStone(a,t)&&!t.s&&U[t.k]?.sh?5:0)+(!t.s&&INFARM.has(a.k)&&ARCHARM.has(t.k)&&typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(a.t,'infantryRangedAttack'):0)+(a.k==='liaoDao'&&!t.s&&['champi','eagle','eagleScout','karambit','templeGuard','ibirapema','varangian'].includes(t.k)?tk.eliteLiaoDao?3:2:0)+(a.k==='grenadier'&&!t.s?(t.k==='spear'?1:U[t.k]?.sh?3:0):0)+(a.k==='mil'&&t.k==='varangian'?2:0)+(a.k==='slinger'&&!t.s?slingerCounter(t):0)+
  (a.k==='condottiero'&&!t.s&&GUNPOWDER_UNITS.has(t.k)?10:0)+uniqueOrdinaryBonus;
 const charge=burgundianChargeDamage(a),romanCharge=romanChargeDamage(a),bd=(ak.rng<2||a.k==='jarl'?meleeResearchAttackBonus(tk,a.k,a.t):arrowBonus(a))+(a.k==='scout'&&(S.age?.[a.t]||0)>=1?2:0)+(classAttack>0?classAttack*counterFactor:classAttack)+(buildingCounter+siegeBonus+counterweightsBuilding)*buildingCounterFactor+researchedUnitAttackBonus(a.k,a.t,tk)+(S.civ?.[a.t]===19&&tk.ut19&&INFARM.has(a.k)?4:0)+(S.civ?.[a.t]===19&&tk.ut19p&&a.k==='skirm'?1:0)+(S.civ?.[a.t]===10&&tk.ut10p?(a.k==='chuko'?2:a.k==='scor'?4:0):0)+(S.civ?.[a.t]===7&&tk.ut7p&&(a.k==='arc'||a.k==='xbow'||a.k==='longship')?1:0)+
 (S.civ?.[a.t]===25&&tk.ut25p&&a.k==='cavarch'?1:0)+
 (S.civ?.[a.t]===27&&INFARM.has(a.k)?Math.max(0,Math.min(3,S.age?.[a.t]||0)):0)+
 (!t.s&&U[t.k]?.sh?(ak.shipBonus||0):0)+lithuanianRelicAttack(a)+charge+urumiCharge+romanCharge+georgianMonaspaFormationBonus(a)+
 (['scout','winged'].includes(a.k)&&!t.s&&
  (SKIRM_ARCHER_KINDS.has(t.k)||SKIRM_CAV_ARCHER_KINDS.has(t.k))&&
  typeof alliedCivilizationIds==='function'&&alliedCivilizationIds(a.t).includes(35)?counterFactor:0)+
 (S.civ?.[a.t]===33&&['hcan','bomb','cgal'].includes(a.k)?Math.round(ak.dmg*.25):0)+
 (citadelArrow?4:0)+
 (S.civ?.[a.t]===23&&tk.ut23p&&['scout','knight','camel'].includes(a.k)?5:0)+
 (S.civ?.[a.t]===1&&tk.ut1&&a.k==='tw'?2:0)+
 (a.k==='tw'?(tk.slit?2:0)+(tk.gtow?3:0)+(tk.keep?3:0):0)+
 (S.civ?.[a.t]===42&&tk.ut42&&(a.k==='tw'||a.k==='cs'||a.k==='tca')?2:0),cls=a.k==='tractionTreb'?'m':a.k==='louChuan'?(louChuanStone(a,t)?'m':'p'):a.hearthShot===true?'p':a.k==='jarl'?'m':a.k==='catapultGalleon'||a.k==='chakram'||warship&&(a.k==='fire'||a.k==='cgal')?'m':ak.sg&&a.k!=='orgun'?'s':ak.rng>2?'p':'m',ar=!t.s&&((a.k==='leitis'&&S.civ?.[a.t]===32)||(a.k==='composite'&&S.civ?.[a.t]===41&&!U[t.k]?.sh&&!LAND_SIEGE_WEAPONS.has(t.k))||wootzSteelBypassesArmor(a,t))?0:combatArmor(t,cls);const hpBeforeHit=t.hp,secondaryDamage=Number.isFinite(a[CK_TRAMPLE_DAMAGE])&&a[CK_TRAMPLE_DAMAGE]>0&&a[CK_TRAMPLE_DAMAGE]<=(a.k==='bta'?31:a.k==='ele'&&S.civ?.[a.t]===4?20:a.k==='fire'?10:8);
 const minorThirisadaiArrow=a.thirisadaiSecondary===true&&a.k==='thirisadai'&&S.civ?.[a.t]===37;
 const minorLongshipArrow=a.longshipSecondary===true&&a.k==='longship';
 const minorGalleyArrow=a.galleySecondary===true&&a.k==='gal'&&S.civ?.[a.t]===41;
 const minorSkirmisherJavelin=a.skirmisherSecondary===true&&a.k==='skirm'&&S.civ?.[a.t]===20&&tk.ut20;
  const eliteMercenaryBonus=a.k==='kipchak'&&a.mercKipchak&&
    !(S.civ?.[a.t]===31&&tk.eliteKipchak)?1:0;
  const baseAttack=(warship?.damage??(a.k==='louChuan'&&!louChuanStone(a,t)?5:['camelscout','jian','heiGuang','lembos'].includes(a.k)?unitBaseAttack(a.k,a.t):ak.dmg))+eliteMercenaryBonus+hamaskBonus(a)+(a.k==='tigerCav'?(a.tigerKills||0):0)+(a.k==='jian'&&a.hp<45?3:0);
  const ancientTower=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[a.t])&&a.k==='tw'?tk.rorBallistaTower?18:tk.rorGuardTower?8:tk.rorSentryTower?6:5:null;
  const attack=((ancientTower??baseAttack)+bd+classicalAttackBonus(a,t)+(typeof romeKindAdd==='function'?romeKindAdd(a.t,'attack',a.k):0))*(!t.s&&ak.du?ak.du:1);
  const boltAttack=a.doubleCrossbowSecondary===true?Math.floor(attack/2):attack;
  // The building class bonus is resolved separately from ordinary pierce attack.
  const archerBuildingBonus=t.s&&typeof civilizationTeamBonusAdd==='function'&&SKIRM_ARCHER_KINDS.has(a.k)?
   civilizationTeamBonusAdd(a.t,'footArcherBuildingAttack')*buildingCounterFactor:0;
  const kipchakMelee=a.k==='kipchak'?Math.max(0,-combatArmor(t,'m')):0;
  const kipchakSecondary=a.k==='kipchak'&&a.kipchakSecondary===true;
  const raw=a.wuStoneExtra===true?Math.max(1,10+(t.s?Math.max(0,40-buildingCounterArmor):0)-combatArmor(t,'m')):a.k==='fireLancer'&&a.fireLanceShot===true?
    Math.max(1,(tk.eliteFireLancer?TE.eliteFireLancer.chargeDamage:ak.chargeDamage)-combatArmor(t,'p')):
    kipchakSecondary?Math.max(1,Math.max(0,3-(!t.s&&isMountedUnit(t.k)?3:0)-ar)+kipchakMelee):minorGalleyArrow||minorSkirmisherJavelin||minorThirisadaiArrow||a.shuBolt===true?Math.max(1,1-combatArmor(t,'p')):
    secondaryDamage?a[CK_TRAMPLE_DAMAGE]:Math.max(1,Math.max(0,boltAttack-ar)+(rangedCounter+manipurCounter+infantryCounter+parthianCounter+siegeClassBonus)*counterFactor+archerBuildingBonus+urumiBuildingBonus*buildingCounterFactor+kipchakMelee);
 // Mounted projectile snapshots retain kind/team after the shooter dies.
 const reduction=!t.s&&(ak.mt||CAVARM.has(a.k))&&typeof uniqueTechnologyUnitBonus==='function'
  ?uniqueTechnologyUnitBonus('mountedDamageReduction',t.k,t.t):0;
 const defended=reduction>0?Math.max(1,raw-reduction):raw;
 const strike=!secondaryDamage&&typeof hussiteWagonCover==='function'&&hussiteWagonCover(a,t)?Math.max(1,Math.ceil(defended/2)):defended;
 const ghulamSecondary=a.k==='ghulam'&&a[CK_GHULAM_SECONDARY]===true;
 const impact=ghulamSecondary?Math.max(1,Math.floor(strike/2)):strike;
 const trample=a.k==='batele'||a.k==='rathaM'&&S.civ?.[a.t]===38?MELEE_TRAMPLE[a.k]:null;
 const splash=trample&&a[CK_MELEE_TRAMPLE]===true;
 const damage=splash?Math.max(1,impact*trample.fraction):urumiBlast?Math.max(1,impact*.5):impact;
 // Provisional original tuning: up to five extra damage in proportion to missing hit points.
 const konaBonus=a.k==='kona'&&!t.s&&S.civ?.[a.t]===45?Math.floor(5*Math.max(0,Math.min(1,1-t.hp/Math.max(1,mhp(t))))):0;
 const northmen=t.s&&S.civ?.[a.t]===48&&tk.ut48p&&(LAND_SIEGE_WEAPONS.has(a.k)||a.k==='catapultGalleon')?1.4:1;
 const actualDamage=minorLongshipArrow?1:(a.gothikonShot===true?Math.max(1,damage*.5):damage+konaBonus)*northmen*civilizationElevationDamageFactor(a,t)*(t.s&&S.civ?.[a.t]===59&&LAND_SIEGE_WEAPONS.has(a.k)?1.3:1)*(a.classicalPeltast===true&&S.civ?.[a.t]===60?.5:1);
 t.hp-=friendly&&!t.s&&S.civ?.[t.t]===51?actualDamage*.5:actualDamage;
 if(!friendly&&t.s&&S.civ?.[a.t]===60&&tk.chronDii){const kind=a.k==='spear'?'w':['mil','hoplite'].includes(a.k)?'f':a.k==='rhomphaia'?'g':null;if(kind)S.res[a.t][kind]+=Math.min(hpBeforeHit,actualDamage)*.1}
 if(friendly){
  // Collateral damage runs normal destruction, but cannot grant hostile-hit
  // rewards, status effects, attack pings, or recursively generate splash.
  fx.push({x:t.x+(t.s||0)/2,y:t.y+(t.s||0)/2,l:.2,k:'h'});
  if(!t.s)t.hit=gt;
  finishCombatDeath(a,t);
  return;
 }
 // Pay ranged combat gold only for a real axe impact, never fake wind-ups.
 if(a.gothikonShot===true&&S.civ?.[a.t]===50&&!t.s)S.res[a.t].g+=.48;
 applyCurare(a,t);
 if(S.civ?.[a.t]===55&&S.tech?.[a.t]?.ut55&&['fireArcher','demo'].includes(a.k)&&(t.s||U[t.k]?.sh)&&t.hp>0&&t.hp<hpBeforeHit){const rate=a.k==='demo'?5:1;if(!t.redCliffs||rate>=t.redCliffs.rate)t.redCliffs={team:a.t,kind:a.k,rate,left:5};}
 const directMelee=ak.rng<2&&S.us.includes(a)&&!a[CK_TRAMPLE_DAMAGE]&&!a[CK_PROJECTILE_SPLASH]&&!a[CK_MELEE_TRAMPLE]&&!a[CK_GHULAM_SECONDARY]&&!a[CK_URUMI_BLAST];
 if(directMelee&&!t.s&&S.us.includes(t)){
  if(S.civ?.[a.t]===60&&tk.chronBessian&&['mil','knight','rhomphaia'].includes(a.k)&&t.hp>0)t.obuchArmorShred=Math.min(3,(t.obuchArmorShred||0)+1);
  if(a.k==='whiteFeather'&&S.civ?.[a.t]===53&&t.hp>0&&!t.ld)t.whiteSlowUntil=Math.max(t.whiteSlowUntil||0,S.t+10);
  if(a.k==='liaoDao'&&S.civ?.[a.t]===52&&t.hp>0&&!t.ld){const wounds=t.liaoWounds||(t.liaoWounds=[]);if(wounds.length<128)wounds.push({team:a.t,left:3});}
  if(S.civ?.[t.t]===52&&S.tech?.[t.t]?.ut52&&(INFARM.has(t.k)||t.k==='skirm')&&a.hp>0){a.hp-=Math.max(0,hpBeforeHit-t.hp)*.25;finishCombatDeath(t,a);}
 }
 // Original provisional tempo: successful strikes build up to four charges,
 // not missed wind-ups or repeated UI reads. The next hit after idle resets.
 if(a.k==='templeGuard'&&S.civ?.[a.t]===46&&S.us.includes(a)&&a.hp>0){
  const recent=Number.isFinite(a.templeLastHit)&&S.t-a.templeLastHit<=4;
  a.templeStacks=Math.min(4,(recent?a.templeStacks||0:0)+1);a.templeLastHit=S.t;
 }
 if(trample&&!splash&&a.hp>0&&S.us.includes(a)){
  const x=t.x+(t.s||0)/2,y=t.y+(t.s||0)/2;
  const secondary={k:a.k,t:a.t,x:a.x,y:a.y,[CK_MELEE_TRAMPLE]:true};
  const groups=a.k==='batele'?[S.us,S.bs]:[S.us];
  for(const group of groups)for(const victim of group)
   if(victim!==t&&victim.hp>0&&!victim.ld&&isHostile(a.t,victim.t)&&d2(x,y,victim)<=trample.radius)
    dmgT(secondary,victim);
 }
 if(a.k==='ghulam'&&!ghulamSecondary){
  const secondary=ghulamThrustTarget(a,t);
  if(secondary)dmgT({k:a.k,t:a.t,x:a.x,y:a.y,[CK_GHULAM_SECONDARY]:true},secondary);
 }
 if(a.k==='chakram'&&!a[CK_TRAMPLE_DAMAGE]&&
   typeof chakramPierceTargets==='function'&&S.civ?.[a.t]===39){
  const nearby=chakramPierceTargets(a,t),
   splash=Math.max(1,Math.min(8,Math.round((hpBeforeHit-t.hp)*.6)));
  for(const other of nearby)
   dmgT({k:'chakram',t:a.t,[CK_TRAMPLE_DAMAGE]:splash},other);
 }
 if(romanCharge)a.romanChargeReadyAt=S.t+TE.ut40p.chargeRecharge;
 if(urumiCharge&&!urumiBlast){
  a.urumiReadyAt=S.t+urumiProfile.chargeRecharge;
  const secondary={k:a.k,t:a.t,x:a.x,y:a.y,[CK_URUMI_BLAST]:urumiCharge};
  for(const group of [S.us,S.bs])for(const victim of group)
   if(victim!==t&&victim.hp>0&&!victim.ld&&isHostile(a.t,victim.t)&&d2(t.x,t.y,victim)<=.75)
    dmgT(secondary,victim);
 }
 // Persian War Elephants splash adjacent hostile targets, including buildings.
 // Use the existing secondary-hit path; never trigger another trample from it.
 if(a.k==='ele'&&S.civ?.[a.t]===4&&!a[CK_TRAMPLE_DAMAGE]&&S.us.includes(a)){
  const attack=ak.dmg+meleeResearchAttackBonus(tk,a.k,a.t)+researchedUnitAttackBonus(a.k,a.t,tk);
  // Strike the nearest point on a building, not its inaccessible centre.
  const x=t.s?Math.max(t.x,Math.min(t.x+t.s,a.x)):t.x;
  const y=t.s?Math.max(t.y,Math.min(t.y+t.s,a.y)):t.y;
  for(const group of [S.us,S.bs])for(const victim of group){
   if(victim===t||victim===a||victim.hp<=0||victim.ld||!isHostile(a.t,victim.t))continue;
   if(projectileImpactDistanceSquared(victim,x,y)>.25)continue;
   const damage=Math.max(1,attack*.5-combatArmor(victim,'m'));
   dmgT({k:'ele',t:a.t,x:a.x,y:a.y,[CK_TRAMPLE_DAMAGE]:damage},victim);
  }
 }
 // Persistent Obuch armour stripping requires a genuine attacker and victim.
 if(a.k==='obuch'&&S.civ?.[a.t]===35&&!t.s&&S.us.includes(a)&&S.us.includes(t))
  t.obuchArmorShred=Math.min(10,Math.max(0,t.obuchArmorShred|0)+1);
 // Lechitic Legacy deals bounded splash once on a genuine Scout-line hit.
 if((a.k==='scout'||a.k==='winged')&&S.civ?.[a.t]===35&&tk.ut35p&&
    !t.s&&S.us.includes(a)&&S.us.includes(t)){
  const splash=Math.max(1,Math.min(8,Math.round(Math.max(1,hpBeforeHit-t.hp)/3)));
  const secondary={k:a.k,t:a.t,x:a.x,y:a.y,[CK_TRAMPLE_DAMAGE]:splash};
  for(const victim of S.us)if(victim!==a&&victim!==t&&victim.hp>0&&!victim.ld&&
    isHostile(a.t,victim.t)&&Math.hypot(victim.x-t.x,victim.y-t.y)<=.75)
    dmgT(secondary,victim);
 }
 if(a.k==='coust'&&S.civ?.[a.t]===33&&S.us.includes(a))a.chargeReadyAt=S.t+35;
 fx.push({x:t.x+(t.s||0)/2,y:t.y+(t.s||0)/2,l:.2,k:'h'});if(!t.s)t.hit=gt;emit('spark',t.x+(t.s||0)/2,t.y+(t.s||0)/2,t.s?3:5,{s:2.2,vz:2.6,l:.35,c:ak.rng>2?'#e8d8a0':'#ffb050',r:1.6});
hitSnd(a,t);
if(t.t===0){S.ping={x:t.x+(t.s||0)/2,y:t.y+(t.s||0)/2,t:S.t};if(S.t-S.al>12){S.al=S.t;note('Under attack! L3 with nothing selected jumps there');sfx('horn');rumble(260,.6,.3)}}
finishCombatDeath(a,t);}

// Original provisional wound scaling: Hamask adds up to half base attack.
function saxonShieldWallArmor(u){
 if(u.s||S.civ?.[u.t]!==49||!S.tech?.[u.t]?.ut49p||!INFARM.has(u.k)||!Number.isFinite(u.x)||!Number.isFinite(u.y))return 0;
 // Provisional original formation tuning; radius 2.5, at most five neighbours.
 let count=0;
 for(const mate of S.us)if(mate!==u&&mate.t===u.t&&mate.hp>0&&!mate.ld&&INFARM.has(mate.k)&&Math.hypot(mate.x-u.x,mate.y-u.y)<=2.5){if(++count===5)break}
 return count;
}
function hamaskBonus(a){
 if(S.civ?.[a.t]!==48||!S.tech?.[a.t]?.ut48||!INFARM.has(a.k))return 0;
 if(a.k==='jomsviking'&&Number.isInteger(a.hamaskExtra)&&a.hamaskExtra>=0&&a.hamaskExtra<=4)return a.hamaskExtra;
 if(!Number.isFinite(a.hp)||a.hp<=0)return 0;
 return Math.floor((U[a.k]?.dmg||0)*.5*Math.max(0,Math.min(1,1-a.hp/Math.max(1,mhp(a)))));
}
// Original bounded hostile-only game splash; exact reference blast tuning is unpublished.
function jurchenThunderclap(a){return S.civ?.[a.t]===51&&S.tech?.[a.t]?.ut51p&&['rocketCart','grenadier','louChuan'].includes(a.k)}
function jurchenBlast(a,x,y,r,damage,seen=new Set()){
 for(const group of [S.us,S.bs])for(const target of group)if(target.hp>0&&!target.ld&&!seen.has(target)&&isHostile(a.t,target.t)&&projectileImpactDistanceSquared(target,x,y)<r*r){seen.add(target);dmgT({k:a.k,t:a.t,[CK_TRAMPLE_DAMAGE]:damage,[CK_PROJECTILE_SPLASH]:true},target);}
}
// Source confirms a seven-hit charged burst around the target, approximately every
// 20 seconds. Use the observed half-tile radius; no projectile/visual object owns damage.
function siphonStrike(a,t){
 if(a.k!=='fire'||a.hp<=0||a.ld||!S.us.includes(a)||!t||t.hp<=0||t.ld||!isHostile(a.t,t.t)||
    !navalUniversityTechActive(a.t,'siphons')||Number.isFinite(a.siphonReadyAt)&&S.t<a.siphonReadyAt)return false;
 a.siphonReadyAt=S.t+20;
 const x=t.x+(t.s||0)/2,y=t.y+(t.s||0)/2;
 const targets=[t];
 for(const group of [S.us,S.bs])for(const e of group)
  if(e!==t&&e.hp>0&&!e.ld&&isHostile(a.t,e.t)&&projectileImpactDistanceSquared(e,x,y)<=.25)targets.push(e);
 const extra={k:'fire',t:a.t,x:a.x,y:a.y,[CK_PROJECTILE_SPLASH]:true};
 dmgT(a,t);
 for(const e of targets)for(let i=e===t?1:0;i<7&&e.hp>0;i++)dmgT(extra,e);
 emit('spark',x,y,8,{s:2,vz:2,l:.45,c:'#ffac55',r:2});
 return true;
}
// Drain death bursts in stable world-list order instead of recursing through a fleet.
const incendiaryDeaths=[];
let drainingIncendiaryDeaths=false;
function queueIncendiaryDeath(ship){
 if(ship.k!=='fire'||!navalUniversityTechActive(ship.t,'incendiaries')||!Number.isFinite(ship.x)||!Number.isFinite(ship.y))return;
 incendiaryDeaths.push({k:'fire',t:ship.t,x:ship.x,y:ship.y});
 if(drainingIncendiaryDeaths)return;
 drainingIncendiaryDeaths=true;
 try{
  for(let i=0;i<incendiaryDeaths.length;i++){
   const blast=incendiaryDeaths[i];
   for(const group of [S.us,S.bs])for(const e of group){
    if(e.hp<=0||e.ld||!isHostile(blast.t,e.t))continue;
    const distance=Math.sqrt(projectileImpactDistanceSquared(e,blast.x,blast.y));
    // Community observations: about ten damage at contact and six at one tile.
    const damage=Math.max(0,Math.round(10-4*distance));
    if(distance<=2.5&&damage>0)dmgT({...blast,[CK_TRAMPLE_DAMAGE]:damage,[CK_PROJECTILE_SPLASH]:true},e);
   }
   emit('spark',blast.x,blast.y,12,{s:2.4,vz:3,l:.55,c:'#ff9f42',r:3});
  }
 }finally{incendiaryDeaths.length=0;drainingIncendiaryDeaths=false}
}
function finishCombatDeath(a,t){if(t.hp<=0&&!t.dead){t.dead=1;
 if(!t.s)queueIncendiaryDeath(t);
 if(!t.s)refundTupiDeath(t);
 if(!t.s&&S.civ?.[a.t]===60&&S.tech?.[a.t]?.chronOdomantian&&isHostile(a.t,t.t)&&U[t.k]?.dmg>3&&(INFARM.has(a.k)||isMountedUnit(a.k)))S.res[a.t].g+=3;
 if(!t.s&&a.k==='tigerCav'&&S.civ?.[a.t]===54&&S.us.includes(a)&&a.hp>0&&isHostile(a.t,t.t)&&U[t.k]?.dmg>0&&!['vil','fish','trn','cart','cog','king'].includes(t.k)&&!(a.tigerKills>=4)){a.tigerKills=(a.tigerKills||0)+1;a.hp+=10;}
 if(!t.s&&jurchenThunderclap(t))jurchenBlast(t,t.x,t.y,1.2,6);
 if(t.s&&t.done&&S.civ?.[a.t]===48&&isHostile(a.t,t.t)){
  const cost=civilizationBuildingCost(t.k,t.t);for(const [r,n] of Object.entries(cost))S.res[a.t][r]+=n*.25;
 }
 // Provisional original death-heal radius/amount; only living owned Guechas benefit.
 if(!t.s&&t.k==='guecha'&&S.civ?.[t.t]===46)for(const mate of S.us)
  if(mate!==t&&mate.t===t.t&&mate.k==='guecha'&&mate.hp>0&&!mate.ld&&Math.hypot(mate.x-t.x,mate.y-t.y)<=3)
   mate.hp=Math.min(mhp(mate),mate.hp+15);
 if(!t.s&&S.civ?.[a.t]===57&&typeof classicalPolicy==='function'&&classicalPolicy(a.t)==='military'&&isHostile(a.t,t.t)&&U[a.k]?.rng<2&&U[a.k]?.dmg>3&&U[t.k]?.dmg>3)S.res[a.t].g+=3;
 if(S.civ?.[a.t]===45&&isHostile(a.t,t.t)&&isMountedUnit(a.k)&&!t.s&&!['vil','fish','cart','cog','trn','king'].includes(t.k))S.res[a.t].g+=3;
 if(t.cg?.length&&siegeCarrierCapacity(t.k))unload(t,true,true);
 if(typeof retainNomadHousing==='function')retainNomadHousing(t);
 if(!t.s&&t.k==='konnik')queueKonnikDismount(t);
 if(t.s){for(let j=0;j<t.s;j++)for(let i=0;i<t.s;i++){S.g[(t.y+j)*W+t.x+i]=0;S.gt[(t.y+j)*W+t.x+i]=0}if(t.cg?.length&&t.k==='dock')unload(t,true,true);else if(t.cg)for(const c of t.cg)c.ld=null;rub.push({x:t.x,y:t.y,s:t.s,t:gt});emit('smk',t.x+t.s/2,t.y+t.s/2,18,{s:1.6,vz:1.4,l:2.4,c:'#777',r:5});emit('deb',t.x+t.s/2,t.y+t.s/2,14,{s:3,vz:4,l:1,c:'#8a7a62',r:2.2});sfx('collapse',t.x+t.s/2,t.y+t.s/2);if(t.t===0)rumble(400,.9,.5);if(t.k==='tc'&&tcEnds(t)){if(cmp){if(t.t===0)endGame('lose','Your Town Centre fell');else if(CAMP[cmp.i].tcw)endGame('win','The enemy Town Centre fell')}else if(vm===0){if(t.t===0)endGame('lose','Your Town Centre fell');else if(!S.bs.some(b=>b.k==='tc'&&isHostile(0,b.t)&&b.hp>0))endGame('win','All hostile Town Centres have fallen');else note(diplomacyRelation(0,t.t)==='ally'?'An allied Town Centre has fallen':'A rival Town Centre has fallen')}else if(vm===6){if(t.t===0)endGame('lose','Your Town Centre fell in Sudden Death');else{for(const b of S.bs)if(b.t===t.t)b.hp=0;for(const u of S.us)if(u.t===t.t)u.hp=0;S.pj=S.pj.filter(p=>!p.a||p.a.t!==t.t);if(S.konnikDismounts)S.konnikDismounts=S.konnikDismounts.filter(entry=>entry.t!==t.t);note(CIV[S.civ[t.t]].n+' was eliminated — Town Centre destroyed');if(!S.bs.some(b=>b.k==='tc'&&isHostile(0,b.t)&&b.hp>0))endGame('win','All hostile Town Centres have fallen in Sudden Death')}}}}else{sfx(U[t.k].sh?'sink':'death',t.x,t.y,{k:t.k});corp.push({x:t.x,y:t.y,k:t.k,tm:t.t,fd:t.fd||1,sh:!!U[t.k].sh,t:gt});emit('puff',t.x,t.y,6,{s:1.2,vz:1,l:.8,c:'#c8c0b0',r:3});if(corp.length>60)corp.shift();if(a.t===0&&isHostile(a.t,t.t))S.pl.kills++}}}

// Tupi's combat refund: pair cost is split evenly between the two units.
function refundTupiDeath(u){
 if(S.civ?.[u.t]!==47||!S.res?.[u.t]||!U[u.k])return;
 const cost=u.tupiPaidCost||U[u.k].cost||{},factor=u.k==='blackwood'?.075:.15;
 for(const r of ['f','w','g','s'])if(Number.isFinite(cost[r])&&cost[r]>0)S.res[u.t][r]+=cost[r]*factor;
}
// Curare hits apply their own bounded fifteen-second damage budget. Fortification
// rate is an original provisional tuning; source-verified archers use 2/5 HP.
const CURARE_CAP=128;
function applyCurare(a,t){
 if(t.s||t.hp<=0||t.ld||S.civ?.[a.t]!==47||!S.tech?.[a.t]?.ut47p)return;
 const total=a.k==='blackwood'?2:['arc','xbow','tw','cs'].includes(a.k)?5:0;
 if(!total)return;
 const effects=t.curare||(t.curare=[]);
 if(effects.length<CURARE_CAP)effects.push({team:a.t,left:15,total});
}
function tickRedCliffs(target,dt){
 const e=target.redCliffs;if(!e)return;if(target.hp<=0||!isHostile(e.team,target.t)){delete target.redCliffs;return;}
 const elapsed=Math.min(dt,e.left);e.left-=elapsed;if(!target.ld)target.hp-=e.rate*elapsed;
 if(target.hp<=0)finishCombatDeath({t:e.team,k:e.kind},target);
 if(e.left<=1e-8||target.hp<=0)delete target.redCliffs;
}
function tickLiaoWounds(u,dt){
 const still=[];for(const wound of u.liaoWounds||[]){if(!isHostile(wound.team,u.t))continue;const elapsed=Math.min(dt,wound.left);wound.left-=elapsed;if(!u.ld)u.hp-=3*elapsed;if(u.hp<=0){delete u.liaoWounds;finishCombatDeath({t:wound.team,k:'liaoDao'},u);return}if(wound.left>1e-8)still.push(wound)}
 if(still.length)u.liaoWounds=still;else delete u.liaoWounds;
}
// Bounded lingering game areas, not a physical simulation. Overlaps do not stack; hostile targets entering later take damage.
function addKhitanFire(a,x,y){
 if(a.k!=='mountedTreb'||S.civ?.[a.t]!==52)return;const zones=S.khitansFire||(S.khitansFire=[]);
 const existing=zones.find(z=>z.team===a.t&&Math.hypot(z.x-x,z.y-y)<.3);if(existing){existing.left=8;return}
 if(zones.length>=128)zones.shift();zones.push({team:a.t,x,y,left:8});
}
function tickKhitanFire(dt){
 if(!S.khitansFire?.length)return;const exposure=new Map(),still=[];
 for(const z of S.khitansFire){const elapsed=Math.min(dt,z.left);z.left-=elapsed;
  for(const group of [S.us,S.bs])for(const target of group)if(target.hp>0&&!target.ld&&isHostile(z.team,target.t)&&projectileImpactDistanceSquared(target,z.x,z.y)<.49){
   const damage=elapsed*(target.s?4:2),old=exposure.get(target);if(!old||damage>old.damage)exposure.set(target,{team:z.team,damage});
  }if(z.left>1e-8)still.push(z);
 }
 S.khitansFire=still;for(const [target,effect] of exposure){if(target.hp<=0)continue;target.hp-=effect.damage;finishCombatDeath({t:effect.team,k:'mountedTreb'},target);}
}
function tickCurare(u,dt){
 if(!u.curare?.length||u.hp<=0||!Number.isFinite(dt)||dt<=0)return;
 const still=[];
 for(const effect of u.curare){
  if(!isHostile(effect.team,u.t))continue;
  const elapsed=Math.min(dt,effect.left);effect.left-=elapsed;
  if(!u.ld)u.hp-=effect.total*elapsed/15;
  if(u.hp<=0){delete u.curare;finishCombatDeath({t:effect.team,k:'arc'},u);return}
  if(effect.left>1e-8)still.push(effect);
 }
 if(still.length)u.curare=still;else delete u.curare;
}
// Demolition Ships explode once upon reaching a valid hostile target. All combat
// mutations use the same deterministic tick as ordinary attacks: no timers,
// persistent explosives, or client-only damage. Allied and neutral ships are safe.
function detonateShip(ship){
 if(!ship||ship.k!=='demo'||ship.hp<=0||ship.dead||ship.ld||ship.o!=='a'||ship.cd>0||!S.us.includes(ship))return false;
 const target=ship.tg;
 if(!target||target.hp<=0||target.ld||!isHostile(ship.t,target.t)||!Number.isFinite(target.x)||!Number.isFinite(target.y)||d2(ship.x,ship.y,target)>U.demo.rng)return false;
 const baseBlast=burmeseWarshipProfile(ship.k,ship.t)?.blast??2.75;
 const blast=baseBlast*(S.civ?.[ship.t]===41&&S.tech?.[ship.t]?.ut41?1.2:1),attack={k:'demo',t:ship.t,x:ship.x,y:ship.y};
 // Stable world-list ordering keeps replays and two-human simulation in step.
 for(const enemy of S.us)if(enemy!==ship&&enemy.hp>0&&!enemy.ld&&isHostile(ship.t,enemy.t)&&Number.isFinite(enemy.x)&&Number.isFinite(enemy.y)&&Math.hypot(enemy.x-ship.x,enemy.y-ship.y)<=blast)dmgT(attack,enemy);
 for(const b of S.bs)if(b.hp>0&&isHostile(ship.t,b.t)&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&d2(ship.x,ship.y,b)<=blast)dmgT(attack,b);
 ship.hp=0;ship.dead=1;refundTupiDeath(ship);ship.o='i';ship.tg=null;ship.p=[];
 corp.push({x:ship.x,y:ship.y,k:ship.k,tm:ship.t,fd:ship.fd||1,sh:true,t:gt});if(corp.length>60)corp.shift();
 emit('spark',ship.x,ship.y,22,{s:3,vz:4,l:.6,c:'#f5a64d',r:3});
 sfx('sink',ship.x,ship.y,{k:'demo'});
 return true;
}

/* Tatar Flaming Camels detonate once in real combat. All victims are
 * checked for hostility, and no client-supplied blast radius is trusted. */
function detonateFlamingCamel(u){
 if(!u||u.k!=='flamecamel'||u.hp<=0||u.dead||u.ld||u.o!=='a'||u.cd>0||
    !S.us.includes(u))return false;
 const target=u.tg;
 if(!target||target.hp<=0||target.ld||!isHostile(u.t,target.t)||
    !(target.s?S.bs.includes(target):S.us.includes(target))||
    d2(u.x,u.y,target)>U.flamecamel.rng)return false;
 const hit={k:'flamecamel',t:u.t,x:u.x,y:u.y};
 for(const enemy of S.us)if(enemy!==u&&enemy.hp>0&&!enemy.ld&&isHostile(u.t,enemy.t)&&
   d2(u.x,u.y,enemy)<=U.flamecamel.blastRadius)dmgT(hit,enemy);
 for(const b of S.bs)if(b.hp>0&&isHostile(u.t,b.t)&&
   d2(u.x,u.y,b)<=U.flamecamel.blastRadius)dmgT(hit,b);
 u.hp=0;u.dead=1;u.o='i';u.tg=null;u.p=[];
 corp.push({x:u.x,y:u.y,k:u.k,tm:u.t,fd:u.fd||1,sh:false,t:gt});
 if(corp.length>60)corp.shift();
 emit('spark',u.x,u.y,20,{s:2,vz:4,l:.7,c:'#f5a64d',r:3});
 return true;
}

function detonatePetard(unit){
 const target=unit?.tg;
 if(unit?.k!=='petard'||unit.hp<=0||unit.dead||unit.ld||unit.st===4||unit.o!=='a'||!S.us.includes(unit)||
    !target||target.hp<=0||target.ld||!isHostile(unit.t,target.t)||
    !(target.s?S.bs.includes(target):S.us.includes(target))||d2(unit.x,unit.y,target)>U.petard.rng)return false;
 const size=target.s||0,x=cl(unit.x,target.x,target.x+size),y=cl(unit.y,target.y,target.y+size);
 const attack={k:'petard',t:unit.t,x,y};
 unit.hp=0;unit.dead=1;unit.o='i';unit.tg=null;unit.p=[];
 dmgT(attack,target);
 for(const enemy of S.us)if(enemy!==target&&enemy.hp>0&&!enemy.ld&&isHostile(unit.t,enemy.t)&&
    Math.hypot(enemy.x-x,enemy.y-y)<=.5)dmgT(attack,enemy);
 for(const building of S.bs)if(building!==target&&building.hp>0&&isHostile(unit.t,building.t)&&
    d2(x,y,building)<=.5)dmgT(attack,building);
 emit('spark',x,y,18,{s:2,vz:4,l:.6,c:'#f5a64d',r:3});
 sfx('boom',x,y);
 return true;
}

// Conversion helpers shared by solo input, AI and authenticated orders.
// Unchanged source relocated from simulation.js; retain classic global names.
function resetConversion(u){u.cv=0;u.cvNext=0;u.cvTargetId=null;u.cvTeam=null}
function conversionRange(u,target){return target?.s||['ram','treb','siegeTower'].includes(target?.k)?1:(u.k==='missionary'?7+(S.civ?.[u.t]===14&&S.tech[u.t]?.ut14p?1:0):9)+(S.tech[u.t]?.blockPrinting?3:0)+(S.civ?.[u.t]===49&&S.tech?.[u.t]?.ut49?1:0)}
// Age range excludes Skirmishers. Yeomen still benefits them independently.
function britonArcherRange(u,world){
 if(world.civ?.[u.t]!==1||u.k==='skirm'||!SKIRM_ARCHER_KINDS.has(u.k))return 0;
 const age=world.age?.[u.t];
 return age===3?2:age===2?1:0;
}
function unitSight(u,world=S){
 const powderSight=GUNPOWDER_UNITS.has(u.k)&&typeof civilizationTeamBonusAdd==='function'?
  civilizationTeamBonusAdd(u.t,'gunpowderSight',world):0;
 if(u.k==='rocketCart')return powderSight+(eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight??U.rocketCart.sight)+(typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(u.t,'siegeSight',world):0);
 if(u.k==='centurion'||u.k==='conq')return powderSight+(eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight??U[u.k].sight);
 if(u.k==='shrivamsha')return eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight??U.shrivamsha.sight;
 const base=u.k==='kona'?(eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight??U.kona.sight):u.k==='champi'?CHAMPI_RANKS[champiTier(u.t,world)].sight:u.k==='hulk'?HULK_TIERS[hulkTier(u.t,world)].sight:u.k==='vil'?4:u.k==='scout'?4+2*Math.max(0,Math.min(3,world?.age?.[u.t]??2)):u.k==='wagon'?(eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight??U.wagon.sight)+arrowSightBonus(u,world):u.k==='skirm'&&world?.tech?.[u.t]?.imperialSkirmisher?7+arrowSightBonus(u,world):u.k==='mon'?11+(world?.tech?.[u.t]?.blockPrinting?3:0):(burmeseWarshipProfile(u.k,u.t,world)?.sight??(u.k==='camelscout'?camelScoutFeudalProfile(u.k,u.t,world)?.sight:undefined)??(['fireArcher','whiteFeather','hearth','guecha','templeGuard','tarkan','fireLancer','varangian','genitour'].includes(u.k)?eliteUniqueUnitUpgrade(u.k,u.t,world)?.sight:undefined)??U[u.k]?.sight??8)+arrowSightBonus(u,world);
 // Read the supplied host world so diplomacy also applies to peer visibility.
 const sightBonus=u.k==='vil'?'villagerSight':u.k==='gal'?'galleySight':u.k==='trn'?'transportSight':
  u.k==='scout'||u.k==='winged'?'scoutSight':u.k==='knight'?'knightSight':
  INFARM.has(u.k)?'infantrySight':MOUNTED_ARCHER_KINDS.has(u.k)?'mountedArcherSight':typeof LAND_SIEGE_WEAPONS!=='undefined'&&LAND_SIEGE_WEAPONS.has(u.k)?'siegeSight':null;
 const team=sightBonus&&typeof civilizationTeamBonusAdd==='function'?
  civilizationTeamBonusAdd(u.t,sightBonus,world):0;
 return base+team+(typeof romeIsArcher==='function'&&romeIsArcher(u.k)?civilizationTeamBonusAdd(u.t,'romeArcherSight',world):0)+((SKIRM_ARCHER_KINDS.has(u.k)||u.k==='skirm')&&typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(u.t,'footArcherSight',world):0)+powderSight+(['spear','skirm'].includes(u.k)&&typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(u.t,'counterSight',world):0)+britonArcherRange(u,world)+(u.k==='longship'&&eliteLongshipActive(u.t,world)?1:0)+(u.k==='orgun'&&eliteUniqueUnitUpgrade(u.k,u.t,world)?1:0)+(u.k==='batele'&&world?.tech?.[u.t]?.heavyBatele?1:0);
}
const CONVERSION_SIEGE=new Set(['warChariot','rocketCart','ram','mang','scor','treb','bomb','husswagon','houfnice']);
function canConvert(u,target){
 if(!u||(u.k!=='mon'&&u.k!=='missionary')||u.hp<=0||u.ld||u.rel||u.st===4||!S.us.includes(u)||
    !target||target.hp<=0||target.ld||!isHostile(u.t,target.t)||
    !Number.isFinite(target.x)||!Number.isFinite(target.y))return false;
 const tech=S.tech[u.t]||{};
 // Cargo capture/ejection needs its own ownership model; never transfer a
 // container while its occupants still belong to another kingdom.
 if((target.cg||[]).some(c=>c&&c.hp>0))return false;
 if(target.s)return S.bs.includes(target)&&target.done&&!!tech.redemption&&
   !['tc','castle','monastery','farm','palisade','wall','gate','wonder'].includes(target.k);
 if(!S.us.includes(target)||!U[target.k]||(target.k==='king'||U[target.k].hero===1))return false;
 if((target.k==='mon'||target.k==='missionary')&&!tech.atonement)return false;
 if((U[target.k].sg||CONVERSION_SIEGE.has(target.k))&&!tech.redemption)return false;
 return true;
}
function beginConversion(units,target){
 if(!units.length||units.some(u=>!canConvert(u,target)||(u.faith??100)<100||u.cd>0))return false;
 const routes=units.map(u=>path(u,goalNear(target,conversionRange(u,target)-.1)));
 if(routes.some(route=>!route))return false;
 units.forEach((u,i)=>{resetConversion(u);u.o='v';u.tg=target;u.p=routes[i];u.rp=.7;
  u.pt=null;u.as=0;u.autoWorker=0;u.guardTarget=null;u.retreating=false;u.retreatTarget=null;
  u.ut=null;u.unloadBeach=null;});return true;
}
function conversionWindow(target){
 const tech=S.tech[target.t]||{},resistance=(S.civ?.[target.t]===34&&tech.ut34?4:0)+(tech.devotion?1:0)+(tech.faith?4:0)+(target.k==='slinger'?2:0);
 const scout=target.k==='scout'||target.k==='winged',ship=!!U[target.k]?.sh;
 const bengaliElephant=S.civ?.[target.t]===38&&ELEPHANT_UNITS.has(target.k);
 const teutonResist=S.civ?.[target.t]===5||(typeof alliedCivilizationIds==='function'&&alliedCivilizationIds(target.t).includes(5));
 return {
  min:(target.s?15:5)+resistance+(bengaliElephant?3:0)+(scout?3:ship?2:0)+(teutonResist?3:0),
  max:(target.s?25:9)+resistance+(bengaliElephant?1:0)+(scout?1:ship?2:0)+(teutonResist?1:0)
 };
}
function completeConversion(u,target){
 const team=u.t,oldTeam=target.t;
 const helpers=S.us.filter(m=>(m.k==='mon'||m.k==='missionary')&&m.t===team&&m.hp>0&&!m.ld&&m.o==='v'&&m.tg===target);
 for(const m of helpers){if(m===u||!S.tech[team].theocracy)m.faith=0;resetConversion(m);m.o='i';m.tg=null;m.p=[];}
 if(S.tech[oldTeam]?.heresy&&!target.s){
  if(target.k==='konnik')queueKonnikDismount(target);
  if(target.rel){target.rel.c=null;target.rel=null;}
  target.hp=0;target.dead=1;target.o='i';target.tg=null;target.p=[];target.pt=null;resetConversion(target);
  return true;
 }
 // A transfer changes the entire health profile, including Elite and age bonuses.
 // Keep existing wounds without killing a survivor or rounding fractional HP up.
 if(!target.s){
  const previous=mhp(target),next=unitMaxHealth(target.k,team,S,target.mercKipchak);
  if(next!==previous)target.hp=Math.max(Math.min(1,target.hp),next-Math.max(0,previous-target.hp));
 }
 target.t=team;target.p=[];target.tg=null;target.pt=null;target.o='i';target.autoWorker=0;target.as=0;
 target.guardTarget=null;target.retreating=false;target.retreatTarget=null;target.ut=null;target.unloadBeach=null;
 if(target.rel){target.rel.c=null;target.rel=null;}
 if(target.s){
  if(target.mercKipchakClaims)target.mercKipchakClaims=Math.max(0,target.mercKipchakClaims-(target.q||[]).filter(q=>q.mercKipchak===true).length);
  target.q=[];target.rs=null;target.rally=null;target.cd=0;
  if(target.k==='mill'&&S.civ?.[team]===0)grantFrankishMillResearch(team);}
 else{target.car=0;target.ct=null;target.ret=0;if(target.romeFoodKind!==undefined)delete target.romeFoodKind;resetConversion(target);
  if(target.k==='mon'||target.k==='missionary')target.faith=0;
  if(['cart','cog'].includes(target.k)){target.tradeFromKey=null;target.tradeDestKey=null;clearTradeCargo(target);target.tradePaused=true;target.manualTradeMove=false;}
 }
 // Selection and control groups remain local; stale members are filtered by
 // their existing current-ownership guards instead of being sent to a peer.
 foeGridDirty=true;fx.push({x:target.x,y:target.y,l:.5,k:'p'});return true;
}
function tickConversion(u,dt){
 const target=u.tg;
 if(!canConvert(u,target)){resetConversion(u);u.o='i';u.tg=null;u.p=[];return;}
 if(u.cvTargetId!==target.netId||u.cvTeam!==target.t){resetConversion(u);u.cvTargetId=target.netId;u.cvTeam=target.t;}
 if((u.faith??100)<100||u.cd>0)return;
 const range=conversionRange(u,target),distance=d2(u.x,u.y,target);
 if(distance>range){if(!u.p.length||u.rp<=0){u.p=path(u,goalNear(target,Math.max(.8,range-.1)))||[];u.rp=.7;}if(u.p.length)walk(u,dt);return;}
 u.p=[];u.cv+=dt*(S.tech?.[u.t]?.rorAstrology?1.25:1)*(S.civ?.[u.t]===14&&S.tech[u.t]?.ut14p?1.3:1);
 const window=conversionWindow(target),interval=Math.floor(u.cv+1e-8);
 if(interval<window.min||interval<Math.max(window.min,u.cvNext||0))return;
 u.cvNext=interval+1;
 if(interval>=window.max||S.r()<(target.k==='winged'?.19:.4))completeConversion(u,target);
}

/* Classic combat projectiles, ranged upgrades and deterministic hit resolution.
 * Function bodies are relocated unchanged from simulation.js. */
const ARROW_WEAPONS=new Set(['fireArcher','xianbei','blackwood','guecha','bolas','genitour','camelArcher','mountedXbow','thirisadai','longship','slinger','ratha','arc','xbow','skirm','lbow','chuko','mgd','eled','genoa','plumed','wagon','cavarch','rattan','composite','caravel','gal','tw','cs','tca','dka','bta','kipchak']);
// AoE2:DE Thumb Ring: +100% nominal accuracy against non-moving targets.
// Skirmishers gain accuracy but no faster reload; mounted archers gain a
// smaller firing-speed increase; Chu Ko Nu gains a larger one.
const THUMB_FOOT_ARCHERS=new Set(['arc','xbow','lbow','genoa','plumed','eled','rattan','composite']);
const THUMB_MOUNTED_ARCHERS=new Set(['camelArcher','mgd','wagon','cavarch','kipchak']);
function warwolfActive(a,world=S){
 return a.k==='treb'&&world.civ?.[a.t]===1&&world.tech?.[a.t]?.ut1p===1;
}
function rangedAccuracy(a){
 if(warwolfActive(a))return 1;
 const d=U[a.k];if(!d)return 1;
 if(a.k==='treb'&&S.civ?.[a.t]===17)return d.acc+.35;
 if(S.tech[a.t]?.thumb&&TE.thumb.recipients.includes(a.k))return 1;
 if(a.k==='fireArcher'||a.k==='blackwood'||a.k==='bolas'||a.k==='arambai'||a.k==='jan'||a.k==='conq')return eliteUniqueUnitUpgrade(a.k,a.t)?.accuracy??d.acc;
 if(a.k==='rattan'||a.k==='ratha')return eliteUniqueUnitUpgrade(a.k,a.t)?.accuracy??d.acc;
 if(a.k==='skirm'&&S.tech[a.t]?.imperialSkirmisher)return .95;
 return a.k==='xbow'&&S.tech[a.t]?.arb?.9:(d.acc??1);
}
// One live minimum-range rule drives both wind-up legality and retreat.
function attackMinimumRange(u){
 let base=U[u.k]?.minR||0;
 if(u.k==='phalangite'&&S.civ?.[u.t]===59&&S.tech?.[u.t]?.chronPezhetairoi)base*=.5;
 if(u.k==='mang'&&S.tech?.[u.t]?.onager)base=3;
 else if(u.k==='scor')base=romanScorpionMinimumRange(u);
 const reduction=typeof uniqueTechnologyUnitBonus==='function'
  ?uniqueTechnologyUnitBonus('minimumRangeReduction',u.k,u.t):0;
 return Math.max(0,base-reduction);
}
function romanScorpionMinimumRange(u){
 if(u?.k!=='scor')return 0;
 const base=U.scor.minR;
 if(typeof alliedCivilizationIds!=='function')return base;
 let minimum=base;
 for(const id of alliedCivilizationIds(u.t))
  minimum=Math.min(minimum,CIV[id].teamScorpionMinimumRange??base);
 return minimum;
}
function romanCenturionAura(u){
 if(!u||S?.civ?.[u.t]!==40||!ROMAN_INFANTRY_LINE.has(u.k)||!Array.isArray(S.us))return null;
 const aura=eliteUniqueUnitUpgrade('centurion',u.t)?.aura??U.centurion.aura;
 const radiusSquared=aura.radius*aura.radius;
 for(const c of S.us)if(c?.k==='centurion'&&c.t===u.t&&c.hp>0&&!c.ld&&
   (c.x-u.x)**2+(c.y-u.y)**2<=radiusSquared)return aura;
 return null;
}
function caoCaoRate(u){
 if(!S.civ?.includes(54)||!u||!Number.isFinite(u.x)||!Number.isFinite(u.y)||!(U[u.k]?.dmg>0)||['vil','tw','cs','tca','dka','bta'].includes(u.k))return 1;
 return S.us.some(h=>h!==u&&h.k==='caoCao'&&h.hp>0&&!h.ld&&S.civ?.[h.t]===54&&(h.t===u.t||diplomacyRelation(h.t,u.t)==='ally')&&Math.hypot(h.x-u.x,h.y-u.y)<=10)?1.1:1;
}
// These prototype auras are bounded, non-stacking, same-team, and only
// queried for the separate classical civilization roster.
function classicalNear(u,kind,radius){return S.us.some(v=>v!==u&&v.t===u.t&&v.k===kind&&v.hp>0&&!v.ld&&Math.hypot(u.x-v.x,u.y-v.y)<=radius)}
function classicalArmorBonus(u,cls){
 const id=S.civ?.[u.t],tech=S.tech?.[u.t]||{};if(u.s||!(typeof isClassicalCivilization==='function'&&isClassicalCivilization(id)))return 0;
 if(u.k==='hoplite'&&classicalNear(u,'hoplite',2.4))return 1;
 if(id===59&&cls==='p'&&LAND_SIEGE_WEAPONS.has(u.k))return 1;
 if(id===56&&cls==='p'&&tech.chronSparabaras&&classicalNear(u,'spear',3))return 1;
 return 0;
}
function classicalCounterBonus(a,target){const id=S.civ?.[a.t];if(target.s)return 0;if(id===59&&a.k==='phalangite'&&isMountedUnit(target.k))return 6;if(id===60&&a.k==='rhomphaia'&&INFARM.has(target.k))return 3;return INFARM.has(target.k)&&(id===56&&a.k==='persChariot'||id===57&&a.k==='strategos')?4:0;}
function classicalAttackBonus(a,target){
 const id=S.civ?.[a.t],tech=S.tech?.[a.t]||{};if(!(typeof isClassicalCivilization==='function'&&isClassicalCivilization(id)))return 0;
 let bonus=0;
 if(id===59&&a.k==='companion'&&tech.chronSarissophoroi&&S.us.includes(a)&&S.t>=(a.companionChargeAt||0)&&!target.s){bonus+=5;a.companionChargeAt=S.t+12}
 if(id===61&&a.k==='pattiyodha'&&!target.s&&Math.hypot(a.x-target.x,a.y-target.y)<2.2)bonus+=tech.chronLeafShafts?6:3;
  if(id===57&&U[a.k]?.dmg>3&&a.k!=='vil'&&classicalNear(a,'strategos',tech.chronTaxiarchs?6:4))bonus+=tech.chronTaxiarchs&&U[a.k].rng<2?2:1;
 if(id===57&&a.k==='skirm'&&a.classicalCharge===true&&tech.chronIphicratean)bonus+=3;
 if(id===58&&tech.chronXyphos&&['hoplite','gal'].includes(a.k)){
  let nearby=0;for(const enemy of S.us)if(enemy.hp>0&&!enemy.ld&&isHostile(a.t,enemy.t)&&U[enemy.k]?.dmg>3&&Math.hypot(a.x-enemy.x,a.y-enemy.y)<=4&&++nearby>=4)break;
  bonus+=nearby;
 }
 return bonus;
}
function classicalAttackRate(u){
 const id=S.civ?.[u.t],tech=S.tech?.[u.t]||{};if(!(typeof isClassicalCivilization==='function'&&isClassicalCivilization(id)))return 1;
 if(id===56&&tech.chronReed&&['arc','xbow','immortalBow','gal'].includes(u.k))return 1.2;
 if(id===58&&U[u.k]?.dmg>3&&classicalNear(u,'polemarch',5))return 1.15;
 return 1;
}
function attackReload(u){
 const tempo=u.k==='templeGuard'&&S.civ?.[u.t]===46&&Number.isFinite(u.templeLastHit)&&S.t-u.templeLastHit<=4?
  1+Math.max(0,Math.min(4,u.templeStacks||0))*.1:1;
 const varangianRate=S.civ?.[u.t]===50?(u.k==='varangian'?1.25:['longship','catapultGalleon'].includes(u.k)?1.15:1):1;
 const jurchenRate=S.civ?.[u.t]===51&&S.age?.[u.t]>=1&&(isMountedUnit(u.k)||u.k==='fireLancer')?1.25:1;
 const p=typeof romeProfile==='function'?romeProfile(u.t):null,age=S.age?.[u.t]??0,romeRate=p?(p.attackRate?.[u.k]||1)*(romeIsArcher(u.k)?p.archerRate?.[age]||1:romeIsWarship(u.k)?p.shipRate?.[age]||1:1):1;
 return baseAttackReload(u)/romeRate/classicalAttackRate(u)/tempo/varangianRate/jurchenRate/caoCaoRate(u)/(S.civ?.[u.t]===47&&S.tech?.[u.t]?.ut47&&['champi','slinger'].includes(u.k)?1.25:1);
}
function baseAttackReload(u){
 if(u.k==='hulk')return HULK_TIERS[hulkTier(u.t)].reload;
 if(u.k==='rocketCart')return eliteUniqueUnitUpgrade(u.k,u.t)?.cd??U.rocketCart.cd;
 if(u.k==='shrivamsha')return eliteUniqueUnitUpgrade(u.k,u.t)?.reload??U.shrivamsha.cd;
 const warship=typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(u.k,u.t):null;if(warship?.reload!==undefined)return warship.reload/((u.k==='gal'&&S.civ?.[u.t]===8||u.k==='fire'&&S.civ?.[u.t]===3)?1.25:1)/(S.civ?.[u.t]===14&&GUNPOWDER_UNITS.has(u.k)?1.18:1);
 if(u.k==='camel'&&S.civ?.[u.t]===13)return U.camel.cd/1.2;
 const base=u.k==='skirm'&&S.tech[u.t]?.imperialSkirmisher?3.05:(u.k==='knight'&&S.tech[u.t]?.pala)||(u.k==='scout'&&S.tech[u.t]?.huss)?1.9:u.k==='fire'&&S.tech[u.t]?.fastFire?.25:U[u.k]?.cd||2;
 // Celtic cadence is inherent and independent from the paid health technology.
 if(S.civ?.[u.t]===6&&CELTIC_SIEGE_KINDS.includes(u.k))return base/1.25;
 if(u.k==='gal'&&S.civ?.[u.t]===8)return base/1.25;
 if(u.k==='scor'&&S.civ?.[u.t]===40&&S.tech?.[u.t]?.ut40)return base/TE.ut40.attackRate.scor;
 const aura=romanCenturionAura(u);
 if(aura)return base/aura.attackRate;

 if(S.civ?.[u.t]===11){
  if(S.age?.[u.t]>=1&&INFARM.has(u.k))return base*.75;
  if(u.k==='treb'&&S.tech[u.t]?.ut11p)return base*.75;
 }
 if(S.civ?.[u.t]===29&&S.tech?.[u.t]?.ut29&&['scout','knight','konnik'].includes(u.k))return base*.75;
 // Byzantines fire their Fire Ships 25% more often even before Greek Fire.
 // 25% faster attack rate means a cooldown of 1 / 1.25 (not -25%).
 if((u.k==='fire'||u.k==='dromon')&&S.civ?.[u.t]===3)return base/1.25;
 // Apply rate bonuses before Thumb Ring. Melee Ratha retain their normal cadence.
 const rate=S.civ?.[u.t]===37&&(u.k==='skirm'||u.k==='eled')?1.25:
  S.civ?.[u.t]===14&&GUNPOWDER_UNITS.has(u.k)?1.18:
  S.civ?.[u.t]===22&&(u.k==='arc'||u.k==='xbow')?1.18:
  S.civ?.[u.t]===2&&u.k!=='rathaM'&&MOUNTED_ARCHER_KINDS.has(u.k)?1.25:
  S.civ?.[u.t]===38&&S.tech?.[u.t]?.ut38&&PAIKS_UNITS.has(u.k)?1.2:1;
 const cooldown=base/rate;
 if(!S.tech[u.t]?.thumb)return cooldown;
 if(u.k==='chuko')return cooldown*.8;
 if(THUMB_MOUNTED_ARCHERS.has(u.k))return cooldown*.9;
 if(THUMB_FOOT_ARCHERS.has(u.k))return cooldown*.85;
 return cooldown;
}
function arrowBonus(a,world=S){const t=world?.tech?.[a.t]||{};return ARROW_WEAPONS.has(a.k)?(t.atkR2?3:t.bodkin?2:t.atkR?1:0):0}
function arrowSightBonus(e,world=S){return arrowBonus({k:B[e.k]?.atk||e.k,t:e.t},world)}
function buildingSight(b,world=S){
 const base=B[b?.k]?.sight??(b?.k==='tc'?11:b?.k==='outpost'?14:8);
 const teamSight=b?.k==='outpost'?civilizationTeamBonusAdd(b.t,'outpostSight',world):
  b?.k==='dock'?civilizationTeamBonusAdd(b.t,'dockSight',world):0;
 const tech=world?.tech?.[b?.t]||{};
 return base+teamSight+(b&&typeof romeKindAdd==='function'?romeKindAdd(b.t,'buildingSight',b.k,world)+(['wall','gate','palisade'].includes(b.k)?civilizationTeamBonusAdd(b.t,'romeWallSight',world):0):0)+(b?civilizationTeamBonusAdd(b.t,'buildingSight',world):0)+(b?.classicalFortified?3:0)+(b?.k==='tc'&&world?.civ?.[b.t]===10?7:0)+(b?arrowSightBonus(b,world):0)+(tech.townWatch?4:0)+(tech.townPatrol&&tech.townWatch?4:0);
}
function fireLanceReady(a){
 return a.k==='fireLancer'&&(a.fireLanceReadyAt===undefined||S.t>=a.fireLanceReadyAt);
}
function gothikonReady(a){return a.k==='varangian'&&S.civ?.[a.t]===50&&S.tech?.[a.t]?.ut50p&&(!Number.isFinite(a.gothikonReadyAt)||S.t>=a.gothikonReadyAt)}
function gothikonTarget(a,t){return gothikonReady(a)&&t&&!t.s&&t.hp>0&&!t.ld&&isHostile(a.t,t.t)}
function hearthReady(a){return a.k==='hearth'&&(!Number.isFinite(a.hearthReadyAt)||S.t>=a.hearthReadyAt)}
function hearthJavelinTarget(a,t){return hearthReady(a)&&t&&!t.s&&t.hp>0&&!t.ld&&isHostile(a.t,t.t)}
function jomsvikingTorchTarget(a,t){return a.k==='jomsviking'&&t&&t.hp>0&&!t.ld&&(t.s||U[t.k]?.sh)&&isHostile(a.t,t.t)}
function louChuanStone(a,t){return a.louStone!==undefined?a.louStone:!!(t&&(t.s||LAND_SIEGE_WEAPONS.has(t.k)))}
function fireArcherLong(a,t){return !!(t&&(t.s||U[t.k]?.sh))}
function attackRange(a){if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[a.t])&&a.k==='tw'){const q=S.tech[a.t];return (U.tw.rng||0)+(q.rorBallistaTower?3:q.rorGuardTower?2:q.rorSentryTower?1:0);}if(typeof romeProfile==='function'&&romeProfile(a.t)&&a.k.startsWith('ror')){const q=S.tech?.[a.t]||{},p=romeProfile(a.t);return (U[a.k]?.rng||0)+(p.range?.[a.k]||0)+(a.k==='rorBow'&&q.rorCompositeBow?1+(p.compositeRange||0):a.k==='rorScoutShip'&&q.rorTrireme?1:a.k==='rorSlinger'&&q.rorSiegecraft?1:0);}if(a.k==='phalangite')return 2.5;if(a.k==='fireArcher'&&fireArcherLong(a,a.tg))return 9+(eliteUniqueUnitUpgrade(a.k,a.t)?.range||0)+arrowBonus(a);if(a.k==='louChuan')return a.tg&&!louChuanStone(a,a.tg)?10:10+(S.tech?.[a.t]?.siegeEngineers&&siegeEngineersActive(a.t)?1:0);if(gothikonTarget(a,a.tg))return 4;
 if(hearthJavelinTarget(a,a.tg))return 9;
 if(jomsvikingTorchTarget(a,a.tg))return 3;
 if(fireLanceReady(a))return eliteUniqueUnitUpgrade(a.k,a.t)?.chargeRange??U.fireLancer.chargeRange;
 const warship=typeof burmeseWarshipProfile==='function'?burmeseWarshipProfile(a.k,a.t):null;if(warship?.range!==undefined)return warship.range+arrowBonus(a)+(a.k==='fire'&&S.civ?.[a.t]===3&&S.tech[a.t]?.gf?1:0)+(a.k==='gal'&&S.civ?.[a.t]===41&&S.tech[a.t]?.ut41?1:0)+(S.tech[a.t]?.siegeEngineers&&SIEGE_ENGINEER_RANGED.has(a.k)&&siegeEngineersActive(a.t)?1:0)+(typeof uniqueTechnologyRangeBonus==='function'?uniqueTechnologyRangeBonus(a.k,a.t):0);return (U[a.k]?.rng||0)+(a.k==='tca'||a.k==='dka'?0:arrowBonus(a))+(a.k==='cs'&&S.civ?.[a.t]===5&&S.tech[a.t]?.ut5?3:0)+(a.k==='skirm'&&S.civ?.[a.t]===19&&S.tech[a.t]?.ut19p?1:0)+(a.k==='skirm'&&S.tech[a.t]?.elsk?1:0)+(a.k==='mang'&&S.tech[a.t]?.onager?1:0)+(a.k==='cgal'&&S.tech[a.t]?.eliteCgal?1:0)+(a.k==='longship'&&eliteLongshipActive(a.t)?1:0)+(a.k==='caravel'&&eliteCaravelActive(a.t)?1:0)+(a.k==='gal'&&S.tech[a.t]?.galleon?1:0)+(a.k==='fire'&&S.tech[a.t]?.fastFire?.5:0)+(a.k==='fire'&&S.civ?.[a.t]===3&&S.tech[a.t]?.gf?1:0)
 +(a.k==='mountedXbow'&&cranequinsActive(a.t)?TE.cranequins.rangeBonus.mountedXbow:0)
 +(a.k==='bolas'&&S.tech?.[a.t]?.eliteBolas?1:0)+(a.k==='guecha'&&S.tech?.[a.t]?.eliteGuecha?1:0)
 +britonArcherRange(a,S)
 +(S.civ?.[a.t]===1&&S.tech?.[a.t]?.ut1&&SKIRM_ARCHER_KINDS.has(a.k)?1:0)
 +(typeof uniqueTechnologyRangeBonus==='function'?uniqueTechnologyRangeBonus(a.k,a.t):0)
 +(S.tech[a.t]?.siegeEngineers&&SIEGE_ENGINEER_RANGED.has(a.k)&&siegeEngineersActive(a.t)?1:0)
 +(a.k==='scor'&&typeof alliedCivilizationIds==='function'&&alliedCivilizationIds(a.t).includes(12)?1:0)
 +(a.k==='tca'&&S.civ?.[a.t]===32&&S.tech[a.t]?.ut32?3:0)
 +(a.k==='tw'&&S.civ?.[a.t]===24&&S.tech[a.t]?.ut24p?2:0)
 +(a.k==='turtle'&&S.civ?.[a.t]===24&&S.tech[a.t]?.ut24?1:0)
 +(a.k==='cavarch'&&S.civ?.[a.t]===25&&S.tech[a.t]?.ut25p?1:0)+(a.k==='treb'&&S.civ?.[a.t]===30&&S.tech[a.t]?.ut30p?2:0)+(S.civ?.[a.t]===41&&S.tech[a.t]?.ut41&&(a.k==='gal'||a.k==='dromon')?1:0)+(typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade(a.k,a.t)?.range||0:0)}
// A shot records a fixed impact point at launch. Ballistics predicts constant
// movement along the current path segment; later turns can still dodge it.
function projectileSpeedBonus(a){
 return typeof uniqueTechnologyUnitBonus==='function'?uniqueTechnologyUnitBonus('projectileSpeedBonus',a.k,a.t):0;
}
function projectileSpeed(a,bonus=projectileSpeedBonus(a)){return (U[a.k]?.ps||14)+bonus}
function treeCuttingAttack(kind,tech){
 return kind==='rocketCart'&&!!tech?.heavyRocketCart||kind==='ballistaEle'||kind==='treb'||kind==='mang'&&!!(tech?.onager||tech?.siegeOnager);
}
function canCutTree(unit,techs){return unit.st!==4&&treeCuttingAttack(unit.k,techs?.[unit.t])}
function projectileAim(a,t,speedBonus=projectileSpeedBonus(a)){
 let x=t.x+(t.s||0)/2,y=t.y+(t.s||0)/2;
 const next=t.p?.[0],predict=speedBonus>0||
  S.tech[a.t]?.ballistics&&(ARROW_WEAPONS.has(a.k)||a.k==='arambai'||a.k==='scor'||a.k==='ballistaEle'||a.k==='cgal'&&S.civ?.[a.t]===14);
 if(predict&&!t.s&&!t.ld&&next&&U[t.k]){
  const dx=next[0]-t.x,dy=next[1]-t.y,length=Math.hypot(dx,dy);
  if(length>0&&Number.isFinite(length)){
   const speed=unitSpeed(t),vx=dx/length*speed,vy=dy/length*speed,rx=x-a.x,ry=y-a.y;
   const arrowSpeed=projectileSpeed(a,speedBonus),aa=vx*vx+vy*vy-arrowSpeed*arrowSpeed,bb=2*(rx*vx+ry*vy),cc=rx*rx+ry*ry,disc=bb*bb-4*aa*cc;
   const time=Math.abs(aa)<1e-9?(bb<0?-cc/bb:0):disc>=0?(-bb-Math.sqrt(disc))/(2*aa):0;
   if(Number.isFinite(time)&&time>0){
    // Intermediate waypoints are not stops. Keep leading the current heading
    // without looking ahead at turns, but never extrapolate past a final stop.
    if(t.p.length===1&&speed*time>=length){x=next[0];y=next[1]}
    else{x+=vx*time;y+=vy*time}
   }
  }
 }
 return {tx:Math.max(0,Math.min(W-.001,x)),ty:Math.max(0,Math.min(H-.001,y))};
}
function launchDromonVolley(shot){
 const count=S.civ?.[shot.a.t]===41?6:5;
 const dx=shot.tx-shot.x,dy=shot.ty-shot.y,length=Math.hypot(dx,dy)||1;
 S.pj.push(shot);
 for(let i=1;i<count;i++){
  const spread=Math.ceil(i/2)*.075*(i%2?1:-1);
  S.pj.push({...shot,tx:cl(shot.tx-dy/length*spread,0,W-.001),
   ty:cl(shot.ty+dx/length*spread,0,H-.001)});
 }
}
function launchOrganGunVolley(shot){
 const count=eliteUniqueUnitUpgrade(shot.a.k,shot.a.t)?7:6;
 const dx=shot.tx-shot.x,dy=shot.ty-shot.y,distance=Math.hypot(dx,dy)||1;
 for(let i=0;i<count;i++){
  const spread=(i-(count-1)/2)*.3;
  S.pj.push({...shot,tx:cl(shot.tx-dy/distance*spread,0,W-.001),
   ty:cl(shot.ty+dx/distance*spread,0,H-.001)});
 }
}
function launchRocketVolley(shot){
 // Fan the outer rockets around a central hit, with no extra simulation RNG.
 const count=eliteUniqueUnitUpgrade('rocketCart',shot.a.t)?.projectiles??U.rocketCart.projectiles;
 S.pj.push(shot);
 for(let i=1;i<count;i++){
  const angle=i*2.39996323,radius=1.45*Math.sqrt(i/(count-1));
  S.pj.push({...shot,tx:cl(shot.tx+radius*Math.cos(angle),0,W-.001),
   ty:cl(shot.ty+radius*Math.sin(angle),0,H-.001)});
 }
}
function launchFireLanceVolley(shot){
 S.pj.push(shot);
 const {a,t}=shot,elite=eliteUniqueUnitUpgrade(a.k,a.t);
 if(!elite)return;
 const candidates=[];
 for(const target of S.us){
  if(target===t||target.hp<=0||target.dead||target.ld||!isHostile(a.t,target.t))continue;
  const distance=(target.x-a.x)**2+(target.y-a.y)**2;
  if(distance<=elite.chargeRange**2)candidates.push({target,distance});
 }
 // Stable ties follow simulation order and consume no random draws.
 candidates.sort((left,right)=>left.distance-right.distance);
 for(const {target} of candidates.slice(0,elite.chargeTargets-1))
  S.pj.push({...shot,a:{...a},t:target,...projectileAim(a,target,shot.speedBonus??0)});
}
function launchWuSittingTiger(shot){
 const a=shot.a;if(S.civ?.[a.t]!==55||!S.tech?.[a.t]?.ut55p||!(a.k==='tractionTreb'||a.k==='louChuan'&&a.louStone===true))return;
 const dx=shot.tx-a.x,dy=shot.ty-a.y,len=Math.hypot(dx,dy)||1;
 for(const side of [-1,1]){const offset=side*.25;S.pj.push({...shot,a:{...a,wuStoneExtra:true},tx:cl(shot.tx-dy/len*offset,0,W-.001),ty:cl(shot.ty+dx/len*offset,0,H-.001)});}
}
function launchProjectile(a,t){
 if(a.k==='varangian'){if(!gothikonTarget(a,t))return;a.gothikonReadyAt=S.t+12;}
 if(a.k==='hearth'){if(!hearthJavelinTarget(a,t))return;a.hearthReadyAt=S.t+(S.tech?.[a.t]?.eliteHearth?12:15);}
 if(a.k==='fireLancer'){
  if(!fireLanceReady(a))return;
  a.fireLanceReadyAt=S.t+U.fireLancer.chargeRecharge;
 }
 // Capture the bonus with the aim so research completed during flight does not change it.
 const speedBonus=projectileSpeedBonus(a),aim=projectileAim(a,t,speedBonus);
 // Fixed inaccurate aim is sampled at launch from the saved/replicated RNG.
 // A miss never magically homes back towards its original target.
 // Building targets are fully accurate; projectile collision is still checked
 // at arrival, so Ballistics and target movement remain distinct mechanics.
 const xianbeiCharge=a.k==='xianbei'&&S.civ?.[a.t]===54&&S.us.includes(a)&&(!Number.isFinite(a.xianbeiReadyAt)||S.t>=a.xianbeiReadyAt);
 const accuracy=a.k==='orgun'||t.s?1:xianbeiCharge?.8:rangedAccuracy(a);
 if(accuracy<1&&S.r()>=accuracy){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,distance=Math.hypot(dx,dy)||1;
  const deviation=(.8+S.r()*.6)*(S.r()<.5?-1:1);
  aim.tx=Math.max(0,Math.min(W-.001,aim.tx-dy/distance*deviation));
  aim.ty=Math.max(0,Math.min(H-.001,aim.ty+dx/distance*deviation));
 }
 const shot={x:a.x,y:a.y,t,
  a:{k:a.k,t:a.t,x:a.x,y:a.y,...friendlyFireSource(a),...(a.k==='louChuan'?{louStone:louChuanStone(a,t)}:{}),...(a.k==='varangian'?{gothikonShot:true}:{}),...(a.k==='hearth'?{hearthShot:true}:{}),...(a.k==='jomsviking'?{hamaskExtra:hamaskBonus(a)}:{}),...(a.svanPiercing===true?{svanPiercing:true}:{}),...(a.mercKipchak===true?{mercKipchak:true}:{})},...aim,...(speedBonus>0?{speedBonus}:{})};
 if(a.k==='skirm'&&S.civ?.[a.t]===57&&S.tech?.[a.t]?.chronIphicratean&&S.us.includes(a)&&S.t>=(a.classicalChargeAt||0)){shot.a.classicalCharge=true;a.classicalChargeAt=S.t+12}
 if(a.k==='fireLancer'){
  shot.a.fireLanceShot=true;
  launchFireLanceVolley(shot);
  return;
 }
 if(a.k==='bolas'&&S.civ?.[a.t]===45&&S.t>=(a.bolasReadyAt||0)){
  a.bolasReadyAt=S.t+30;shot.a.bolasSlow=true;
 }
 if(S.civ?.[a.t]===45&&S.tech?.[a.t]?.ut45&&['bolas','skirm','slinger'].includes(a.k))shot.a.malon=true;
 if(warwolfActive(a))shot.a.warwolf=true;
 if(a.k==='fireArcher'&&!fireArcherLong(a,t)){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,len=Math.hypot(dx,dy)||1;
  for(const offset of [-.12,0,.12])S.pj.push({...shot,a:{...shot.a},tx:cl(aim.tx-dy/len*offset,0,W-.001),ty:cl(aim.ty+dx/len*offset,0,H-.001)});return;
 }
 if(xianbeiCharge){
  a.xianbeiReadyAt=S.t+30;S.pj.push(shot);const dx=t.x+(t.s||0)/2-a.x,dy=t.y+(t.s||0)/2-a.y,len=Math.hypot(dx,dy)||1;
  for(let i=0;i<5;i++){const miss=!t.s&&S.r()>=.8?(S.r()<.5?-1:1)*(.8+S.r()*.6):0;S.pj.push({...shot,a:{...shot.a},tx:cl(t.x+(t.s||0)/2-dy/len*miss,0,W-.001),ty:cl(t.y+(t.s||0)/2+dx/len*miss,0,H-.001)});}
  return;
 }
 if(a.k==='warChariot'||a.k==='louChuan'&&!shot.a.louStone){
  const barrage=a.k==='warChariot'&&a.chariotMode==='barrage',extra=S.civ?.[a.t]===53&&S.tech?.[a.t]?.ut53p?(barrage||a.k==='louChuan'?3:2):0;
  const count=(a.k==='louChuan'?10:barrage?9:5)+extra,dx=aim.tx-a.x,dy=aim.ty-a.y,len=Math.hypot(dx,dy)||1;
  for(let i=0;i<count;i++){const spread=(i-(count-1)/2)*(barrage?.36:0);S.pj.push({...shot,a:{...shot.a,...(a.k==='warChariot'?{chariotBarrage:barrage}:{})},tx:cl(aim.tx-dy/len*spread,0,W-.001),ty:cl(aim.ty+dx/len*spread,0,H-.001)});}
  return;
 }
 if(a.k==='rocketCart'){launchRocketVolley(shot);return}
 if(a.k==='dromon'){launchDromonVolley(shot);return}
 if(a.k==='orgun'){launchOrganGunVolley(shot);return}
 if(a.k==='varangian'){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,len=Math.hypot(dx,dy)||1;
  S.pj.push(shot,{...shot,a:{...shot.a},x:cl(a.x-dy/len*.12,0,W-.001),y:cl(a.y+dx/len*.12,0,H-.001),tx:cl(aim.tx-dy/len*.12,0,W-.001),ty:cl(aim.ty+dx/len*.12,0,H-.001)});
  return;
 }
 S.pj.push(shot);if(S.civ?.[a.t]===60&&a.k==='skirm'&&S.tech?.[a.t]?.chronPeltasts&&!t.s){const dx=t.x-a.x,dy=t.y-a.y,len=Math.hypot(dx,dy)||1;const extra=S.us.find(e=>e!==t&&e.hp>0&&!e.ld&&isHostile(a.t,e.t)&&Math.hypot(e.x-t.x,e.y-t.y)<2&&(e.x-t.x)*dx+(e.y-t.y)*dy>0&&Math.abs((e.x-t.x)*dy-(e.y-t.y)*dx)/len<.65);if(extra)S.pj.push({...shot,t:extra,tx:extra.x,ty:extra.y,a:{...shot.a,classicalPeltast:true}})}
 if(S.civ?.[a.t]===55)launchWuSittingTiger(shot);
 if(t.k==='w')return;
 if(S.civ?.[a.t]===53&&S.tech?.[a.t]?.ut53p&&['arc','xbow'].includes(a.k)){
  for(const side of [-1,1]){const dx=aim.tx-a.x,dy=aim.ty-a.y,len=Math.hypot(dx,dy)||1,spread=side*.18;S.pj.push({...shot,a:{...shot.a,shuBolt:true},tx:cl(aim.tx-dy/len*spread,0,W-.001),ty:cl(aim.ty+dx/len*spread,0,H-.001)});}
 }
 const thirisadai=a.k==='thirisadai'&&S.civ?.[a.t]===37;
 if(a.k==='longship'||thirisadai){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,length=Math.hypot(dx,dy)||1;
  const marker=thirisadai?'thirisadaiSecondary':'longshipSecondary';
  const offsets=thirisadai?[-.3,-.15,.15,.3]:[-.18,.12,.24];
  for(const offset of offsets){
   S.pj.push({...shot,a:{...shot.a,[marker]:true},
    x:cl(a.x-dy/length*offset,0,W-.001),y:cl(a.y+dx/length*offset,0,H-.001),
    tx:cl(aim.tx-dy/length*offset,0,W-.001),ty:cl(aim.ty+dx/length*offset,0,H-.001)});
  }
 }
 // Hulche's second javelin is a real, weaker shot. A fixed parallel offset
 // makes both visible without consuming extra RNG or homing after release.
 if(a.k==='skirm'&&S.civ?.[a.t]===20&&S.tech?.[a.t]?.ut20&&S.us?.includes(a)&&a.hp>0&&!a.ld){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,length=Math.hypot(dx,dy)||1;
  const ox=-dy/length*.18,oy=dx/length*.18,bound=(value,limit)=>Math.max(0,Math.min(limit-.001,value));
  S.pj.push({x:bound(a.x+ox,W),y:bound(a.y+oy,H),t,
   a:{k:'skirm',t:a.t,x:a.x,y:a.y,skirmisherSecondary:true},tx:bound(aim.tx+ox,W),ty:bound(aim.ty+oy,H)});
 }
 if(a.k==='gal'&&S.civ?.[a.t]===41&&S.us?.includes(a)&&a.hp>0&&!a.ld)
  S.pj.push({x:a.x,y:a.y,t,a:{k:'gal',t:a.t,x:a.x,y:a.y,galleySecondary:true},...aim});
 if(a.k==='chakram'&&S.civ?.[a.t]===39&&S.us.includes(a)){
  const projectile=S.pj[S.pj.length-1];
  projectile.a.sourceNetId=a.netId;
  projectile.a.sx=a.x;projectile.a.sy=a.y;
 }
 if(a.k==='kipchak'){
  const elite=a.mercKipchak||eliteUniqueUnitUpgrade(a.k,a.t);
  const dx=aim.tx-a.x,dy=aim.ty-a.y,length=Math.hypot(dx,dy)||1;
  for(const spread of elite?[-.22,.12,.24]:[-.16,.16]){
   const ox=-dy/length*spread,oy=dx/length*spread;
   S.pj.push({...shot,x:cl(a.x+ox,0,W-.001),y:cl(a.y+oy,0,H-.001),
    a:{...shot.a,kipchakSecondary:true},tx:cl(aim.tx+ox,0,W-.001),ty:cl(aim.ty+oy,0,H-.001)});
  }
 }
 if(a.k==='hcan'){const shot=S.pj[S.pj.length-1];shot.sx=a.x;shot.sy=a.y;}
 // The second bolt shares the launch's accuracy roll with a fixed sideways spread.
 if((a.k==='scor'||a.k==='ballistaEle')&&S.civ?.[a.t]===12&&S.tech[a.t]?.ut12p){
  const dx=aim.tx-a.x,dy=aim.ty-a.y,length=Math.hypot(dx,dy)||1;
  S.pj.push({x:a.x,y:a.y,t,
   a:{k:a.k,t:a.t,x:a.x,y:a.y,doubleCrossbowSecondary:true},
   tx:Math.max(0,Math.min(W-.001,aim.tx-dy/length*.22)),
   ty:Math.max(0,Math.min(H-.001,aim.ty+dx/length*.22))});
 }
 // Shinkichon adds two more Korean Turtle Ship rockets via the same
 // authoritative projectile simulation and normal damage/death accounting.
 if(a.k==='turtle'&&S.civ?.[a.t]===24&&S.tech[a.t]?.ut24)
  for(let rocket=0;rocket<2;rocket++)S.pj.push({x:a.x,y:a.y,t,a:{k:a.k,t:a.t,x:a.x,y:a.y},...aim});
}
/* Trample is a second, deterministic direct-damage pass after the primary
 * melee strike. It never re-enters hit(), so secondary victims cannot cause
 * chained splash attacks. Reuse dmgT for death, score and corpse accounting.
 * Byzantine Logistica applies to Cataphracts and Varangian Guards. */
function trampleAdjacentEnemies(a,primary,damage=5,radius=.5){
 if(!Array.isArray(S?.us)||!Number.isFinite(primary?.x)||!Number.isFinite(primary?.y))return;
 const limit=radius*radius;
 const splash={k:a.k,t:a.t,x:a.x,y:a.y,[CK_TRAMPLE_DAMAGE]:damage};
 for(const target of S.us){
  if(target===primary||!target||target.hp<=0||target.dead||target.ld||
     !isHostile(a.t,target.t)||!Number.isFinite(target.x)||!Number.isFinite(target.y))continue;
  const dx=target.x-primary.x,dy=target.y-primary.y;
  if(dx*dx+dy*dy<=limit)dmgT(splash,target);
 }
}
function ibirapemaSweep(a,primary){
 if(a.k!=='ibirapema'||a.hp<=0||a.ld||S.civ?.[a.t]!==47||!S.us.includes(a)||!primary||primary.s)return;
 const dx=primary.x-a.x,dy=primary.y-a.y,len=Math.hypot(dx,dy);
 if(!len)return;
 for(const victim of S.us){
  if(victim===primary||victim.hp<=0||victim.ld||!isHostile(a.t,victim.t))continue;
  const x=victim.x-a.x,y=victim.y-a.y,r=Math.hypot(x,y);
  if(r>0&&r<=1.4&&(x*dx+y*dy)>=.5*r*len)dmgT(a,victim);
 }
}
function friendlyFireRisk(a,t){
 if(!friendlyFireWeapon(a)||!t)return false;
 const tech=S.tech[a.t]||{},radius=(U[a.k].spl||0)+(a.k==='mang'?(tech.siegeOnager?.4:tech.onager?.2:0):a.k==='rocketCart'&&tech.heavyRocketCart?.25:0)+
  (a.k==='treb'&&warwolfActive(a)?TE.ut1p.blast:0)+(S.civ?.[a.t]===22&&tech.ut22p&&['mang','bomb','treb'].includes(a.k)?.65:0)+(a.k==='rocketCart'?1.45:0);
 const x=t.x+(t.s||0)/2,y=t.y+(t.s||0)/2;
 for(const group of [S.us,S.bs])for(const e of group)if(e!==a&&e.hp>0&&!e.ld&&alliedSplashTarget(a,e)&&projectileImpactDistanceSquared(e,x,y)<radius*radius)return true;
 return false;
}
const hit=(a,t)=>{
 if(a.t!==0&&!S.humanTeams?.includes(a.t)&&friendlyFireRisk(a,t))return;
 if(siphonStrike(a,t))return;
 if(gothikonTarget(a,t)){sfx('launch',a.x,a.y);launchProjectile(a,t);return}
 if(hearthJavelinTarget(a,t)){sfx('launch',a.x,a.y);launchProjectile(a,t);return}
 if(jomsvikingTorchTarget(a,t)){sfx('launch',a.x,a.y);launchProjectile(a,t);return}
 if(fireLanceReady(a)){sfx('launch',a.x,a.y);launchProjectile(a,t);return}
 if(U[a.k].rng>2){sfx(U[a.k].sg?'launch':'bow',a.x,a.y);launchProjectile(a,t)}
 else{
  const druzhina=INFARM.has(a.k)&&a.hp>0&&!a.ld&&S.us.includes(a)&&S.civ?.[a.t]===16&&S.tech[a.t]?.ut16p&&t&&!t.s&&t.hp>0&&!t.dead&&!t.ld&&isHostile(a.t,t.t);
  const splash=(a.k==='cata'||a.k==='varangian')&&a.hp>0&&!a.ld&&S.us.includes(a)&&
   S.civ?.[a.t]===3&&S.tech[a.t]?.logistica&&t&&!t.s&&t.hp>0&&!t.dead&&!t.ld&&isHostile(a.t,t.t);
  dmgT(a,t);
  ibirapemaSweep(a,t);
  if(splash)trampleAdjacentEnemies(a,t);
  if((a.k==='rorElephant'||a.k==='rorChariot'&&S.tech?.[a.t]?.rorScythedChariot)&&!t.s&&isHostile(a.t,t.t))trampleAdjacentEnemies(a,t,a.k==='rorElephant'?5:4,1);
  if(a.k==='sannahya'&&S.civ?.[a.t]===61&&!t.s&&isHostile(a.t,t.t))trampleAdjacentEnemies(a,t,S.tech?.[a.t]?.chronVadhavadha?6:3,S.tech?.[a.t]?.chronVadhavadha?1.3:.9);
  if(a.k==='persChariot'&&S.civ?.[a.t]===56&&!t.s&&isHostile(a.t,t.t))trampleAdjacentEnemies(a,t,4,S.tech?.[a.t]?.chronScythed?1.5:1);
  if(a.k==='knight'&&S.civ?.[a.t]===50&&S.tech?.[a.t]?.ut50&&!t.s&&isHostile(a.t,t.t))trampleAdjacentEnemies(a,t,5,.75);
   if(druzhina)trampleAdjacentEnemies(a,t,5,.75);
 }
};
function projectileImpactDistanceSquared(target,x,y){
 const size=target.s||0;
 const gapX=Math.max(target.x-x,0,x-target.x-size),gapY=Math.max(target.y-y,0,y-target.y-size);
 return gapX*gapX+gapY*gapY;
}
const PROJECTILE_HIT_DISTANCE_SQUARED=.35*.35;
function strayProjectileTarget(shot){
 let closest=null,distance=PROJECTILE_HIT_DISTANCE_SQUARED;
 // Resolve one collision at the fixed landing point. Iteration order breaks ties.
 for(const group of [S.us,S.bs])for(const target of group){
  if(target===shot.t||!target||target.hp<=0||target.ld||!isHostile(shot.a.t,target.t))continue;
  const gap=projectileImpactDistanceSquared(target,shot.tx,shot.ty);
  if(gap<distance||(!closest&&gap===distance)){closest=target;distance=gap;}
 }
 return closest;
}
function projectilePassThrough(shot,extension){
 const {a,tx,ty,t}=shot,dx=tx-a.x,dy=ty-a.y,length=Math.hypot(dx,dy);
 if(!Number.isFinite(length)||length<=0)return;
 // Keep the post-impact part of the line short. Stop at a targeted building.
 const limit=length+(t.s?0:extension);
 for(const unit of S.us){
  if(unit===t||unit.hp<=0||unit.ld||!isHostile(a.t,unit.t))continue;
  const x=unit.x-a.x,y=unit.y-a.y,along=(x*dx+y*dy)/length;
  if(along>0&&along<=limit&&Math.abs(x*dy-y*dx)/length<.35)dmgT(a,unit);
 }
}
function applyFriendlySiegeSplash(p,radius){
 if(!friendlyFireWeapon(p.a))return;
 const a={...p.a,[CK_PROJECTILE_SPLASH]:true,[CK_FRIENDLY_SPLASH]:true};
 for(const group of [S.us,S.bs])for(const e of group)
  if(e.hp>0&&!e.ld&&friendlySplashAllowed(a,e)&&projectileImpactDistanceSquared(e,p.tx,p.ty)<radius*radius)dmgT(a,e);
}
function pjs(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const p of S.pj){
  if(!p||!p.a||!U[p.a.k]||!Number.isFinite(p.x)||!Number.isFinite(p.y)){if(p)p.dead=1;continue;}
  // A fired shell keeps its landing point when the victim dies or boards.
  // Reuse the saved ground-shot form without resolving a new target or aim.
  if(p.ground===undefined&&p.t&&p.t.k!=='w'&&Number.isFinite(p.t.hp)&&
     (p.t.hp<=0||p.t.ld)&&Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&
     (U[p.a.k].spl>0||p.a.k==='tractionTreb')&&GROUND_ATTACK_UNITS.has(p.a.k)&&isHostile(p.a.t,p.t.t)){
   p.ground=true;p.t=null;
  }
  const ground=p.ground===true;
  const organPellet=p.a.k==='orgun';
  if(ground?!!p.t||!GROUND_ATTACK_UNITS.has(p.a.k):
   (!organPellet||p.t)&&(!Number.isFinite(p.t?.x)||!Number.isFinite(p.t.y))){p.dead=1;continue;}
  const st=S.tech?.[p.a.t]||{};
  const treeShot=p.t?.k==='w';
  const liveTarget=ground||(treeShot?treeCuttingAttack(p.a.k,st)&&isStandingTree(p.t):Number.isFinite(p.t?.hp)&&p.t.hp>0&&!p.t.ld&&isHostile(p.a.t,p.t.t));
  // Old saves lack an aim: migrate once, then retain the same fixed trajectory.
  if(!ground&&p.t&&p.tx===undefined&&p.ty===undefined){p.tx=p.t.x+(p.t.s||0)/2;p.ty=p.t.y+(p.t.s||0)/2;}
  if((!liveTarget&&!organPellet)||!Number.isFinite(p.tx)||!Number.isFinite(p.ty)||p.tx<0||p.ty<0||p.tx>=W||p.ty>=H){p.dead=1;continue;}
  const dx=p.tx-p.x,dy=p.ty-p.y,dist=Math.hypot(dx,dy),travel=projectileSpeed(p.a,p.speedBonus??0)*dt;
  if(dist>travel){p.x+=dx/dist*travel;p.y+=dy/dist*travel;continue;}
  p.x=p.tx;p.y=p.ty;
  if(ground&&S.vs?.[Math.floor(p.ty)*W+Math.floor(p.tx)]){
   fx.push({x:p.tx,y:p.ty,l:.4,k:'h'});
   sfx(p.a.k==='mang'||p.a.k==='treb'?'blunt':'boom',p.tx,p.ty);
  }
  const direct=!ground&&liveTarget&&projectileImpactDistanceSquared(p.t,p.tx,p.ty)<=PROJECTILE_HIT_DISTANCE_SQUARED;
  const onager=(p.a.k==='mang'||p.a.k==='rocketCart')&&treeCuttingAttack(p.a.k,st);
  if(treeShot&&!onager){
   if(direct&&killNode(p.t))sfx('chop',p.tx,p.ty);
   p.dead=1;
   continue;
  }
  if(direct&&!treeShot){
   const before=p.t.hp;
   dmgT(p.a,p.t);
   if(p.a.bolasSlow===true&&!p.t.s&&p.t.hp>0&&p.t.hp<before){
    // Original provisional slow tuning: 35% for three seconds, refresh not stack.
    p.t.bolasSlowedUntil=Math.max(p.t.bolasSlowedUntil||0,S.t+3);
   }
   if(p.a.malon===true&&p.t.hp<before&&!p.t.s){
    const dx=p.tx-p.a.x,dy=p.ty-p.a.y,len=Math.hypot(dx,dy);
    const damage=Math.max(1,Math.floor((before-p.t.hp)*.3));
    if(len>0)for(const victim of S.us){
     if(victim===p.t||victim.hp<=0||victim.ld||!isHostile(p.a.t,victim.t))continue;
     const ex=victim.x-p.tx,ey=victim.y-p.ty,along=(ex*dx+ey*dy)/len;
     if(along>0&&along<=1.5&&Math.abs(ex*dy-ey*dx)/len<.35)
      dmgT({k:p.a.k,t:p.a.t,[CK_TRAMPLE_DAMAGE]:damage},victim);
    }
   }
  }
  else if(p.a.k==='arambai'||p.a.k==='warChariot'&&p.a.chariotBarrage||organPellet){
   const target=strayProjectileTarget(p);
   if(target)dmgT(p.a,target);
  }
  if(p.a.k==='caravel')projectilePassThrough(p,1.5);
  if(p.a.k==='warChariot'&&p.a.chariotBarrage===false)projectilePassThrough(p,1.5);
  if(p.a.svanPiercing===true)projectilePassThrough(p,2);
  // Ballista Elephant bolts deal secondary damage along their firing line.
  // Use the saved shooter coordinates and a bounded extension beyond impact.
  if(p.a.k==='ballistaEle'&&Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)){
   const vx=p.tx-p.a.x,vy=p.ty-p.a.y,length=Math.hypot(vx,vy);
   if(length>0)for(const e of S.us){
    if(!e||e===p.t||e.hp<=0||e.ld||!isHostile(p.a.t,e.t))continue;
    const ex=e.x-p.a.x,ey=e.y-p.a.y,along=(ex*vx+ey*vy)/length;
    const cross=Math.abs(ex*vy-ey*vx)/length;
    if(along>0&&along<=length+1.5&&cross<.35){
     const fraction=p.a.doubleCrossbowSecondary===true?.25:.5;
     const attack=U.ballistaEle.dmg+(S.tech[p.a.t]?.atkb?.ballistaEle||0);
     const armor=wootzSteelBypassesArmor(p.a,e)?0:combatArmor(e,'p');
     const damage=Math.max(1,Math.floor(attack*fraction)-armor);
     dmgT({k:p.a.k,t:p.a.t,[CK_TRAMPLE_DAMAGE]:damage},e);
    }
   }
  }
  // Pirotechnia passes a bounded fraction of the shot into enemies directly
  // behind its first impact. The private marker still uses normal death logic.
  if(direct&&p.a.k==='hcan'&&S.civ?.[p.a.t]===15&&S.tech?.[p.a.t]?.ut15p&&
     Number.isFinite(p.sx)&&Number.isFinite(p.sy)){
   const dx=p.tx-p.sx,dy=p.ty-p.sy,length=Math.hypot(dx,dy);
   if(length>0)for(const e of S.us){
    if(e===p.t||!e||e.hp<=0||e.ld||!isHostile(p.a.t,e.t))continue;
    const ex=e.x-p.tx,ey=e.y-p.ty,along=(ex*dx+ey*dy)/length;
    const cross=Math.abs(ex*dy-ey*dx)/length;
    if(along>0&&along<=1.5&&cross<.5)dmgT({k:'hcan',t:p.a.t,[CK_TRAMPLE_DAMAGE]:3},e);
   }
  }
  // Siege Onager upgrades extend the existing deterministic impact radius;
  // the ordinary Mangonel radius remains unchanged.
  const cannonBlast=p.a.k==='cgal'?burmeseWarshipProfile(p.a.k,p.a.t)?.blast:null;
  const sp=cannonBlast??((p.a.k==='louChuan'&&p.a.louStone===false?0:U[p.a.k].spl||0)+(p.a.k==='rocketCart'&&st.heavyRocketCart?.25:0)+(p.a.k==='dromon'&&S.civ?.[p.a.t]===3&&st.gf?.2:0)+(p.a.k==='mang'?(st.siegeOnager?.4:st.onager?.2:0):p.a.k==='cgal'&&st.eliteCgal?.35:0)+
   (p.a.warwolf&&warwolfActive(p.a)?TE.ut1p.blast:0)+
   (S.civ?.[p.a.t]===22&&st.ut22p&&['mang','treb','bomb','scor'].includes(p.a.k)?.65:0));
  if(p.a.k==='bta'&&S.civ?.[p.a.t]===3&&st.gf){
   const splashDamage=Math.floor((U.bta.dmg+arrowBonus(p.a))/4);
   for(const group of [S.us,S.bs])for(const e of group)
    if((e!==p.t||!direct)&&e.hp>0&&!e.ld&&isHostile(p.a.t,e.t)&&
     projectileImpactDistanceSquared(e,p.tx,p.ty)<.25)
     dmgT({k:'bta',t:p.a.t,[CK_TRAMPLE_DAMAGE]:splashDamage},e);
  }
  if(ground&&p.a.k==='treb'){
   const tree=S.nd[Math.floor(p.ty)*W+Math.floor(p.tx)];
   if(isStandingTree(tree)&&killNode(tree))sfx('chop',p.tx,p.ty);
  }
  // An ordinary stone hits at most one enemy at its landing point.
  if(!sp&&!direct&&['treb','tractionTreb'].includes(p.a.k)){
   const struck=strayProjectileTarget(p);
   if(struck)dmgT(p.a,struck);
  }
  if(sp){const splash2=sp*sp,ix=p.tx,iy=p.ty,splash={...p.a,[CK_PROJECTILE_SPLASH]:true};
   if(onager&&cutTreesAtImpact(ix,iy,sp))sfx('chop',ix,iy);
   for(const e of S.us)if((e!==p.t||!direct)&&isHostile(p.a.t,e.t)&&e.hp>0&&!e.ld&&(e.x-ix)*(e.x-ix)+(e.y-iy)*(e.y-iy)<splash2)dmgT(splash,e);
   for(const e of S.bs)if((e!==p.t||!direct)&&isHostile(p.a.t,e.t)&&e.hp>0&&
    projectileImpactDistanceSquared(e,ix,iy)<splash2)dmgT(p.a,e);
   applyFriendlySiegeSplash(p,sp);
  }
  if(p.a.k==='mountedTreb')addKhitanFire(p.a,p.tx,p.ty);
  if(jurchenThunderclap(p.a)){const seen=new Set();const ang=Math.atan2(p.ty-(p.a.y??p.y),p.tx-(p.a.x??p.x));for(const side of [-1,1])jurchenBlast(p.a,p.tx+side*Math.cos(ang+Math.PI/2)*1.1,p.ty+side*Math.sin(ang+Math.PI/2)*1.1,.6,4,seen);}
  p.dead=1;
 }
 compactNotFlag(S.pj,'dead');
}

/* Combat target index and defensive/siege targeting. Original classic-script
 * bodies extracted from simulation.js; step() still invalidates this index. */
const FOE_CELL=8,FOE_BUCKETS=new Map(),FOE_BUCKET_POOL=[];
let foeGridDirty=true;
// Signed cells include searches across map edges. Keep ordinary keys integer
// and allocation-free without aliasing unusual out-of-bounds coordinates.
function foeCellKey(x,y){
 if(x>=-32768&&x<32768&&y>=-32768&&y<32768)return (y<<16)|(x&65535);
 return x+','+y
}
function rebuildFoeGrid(){
 for(const bin of FOE_BUCKETS.values()){bin.length=0;FOE_BUCKET_POOL.push(bin)}
 FOE_BUCKETS.clear();
 for(let i=0;i<S.us.length;i++){
  const e=S.us[i];if(!e||e.hp<=0||e.ld||!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
  const key=foeCellKey(Math.floor(e.x/FOE_CELL),Math.floor(e.y/FOE_CELL));
  let bin=FOE_BUCKETS.get(key);
  if(!bin){bin=FOE_BUCKET_POOL.pop()||[];FOE_BUCKETS.set(key,bin)}
  bin.push(i)
 }
 foeGridDirty=false
}
// Defensive fire and combat-target selection shared by buildings, AI and simulation.
function defenceTarget(building,shooter,range){
 const baseMinimum=['tower','castle','bombardTower'].includes(building.k)&&!S.tech[building.t]?.murderHoles?1:0;
 const teamReduction=building.k==='tower'&&typeof civilizationTeamBonusAdd==='function'?
  civilizationTeamBonusAdd(building.t,'watchTowerMinimumRangeReduction'):0;
 const minimum=Math.max(0,baseMinimum-teamReduction);
 let best=null,distance=range*range;
 for(const e of S.us){
  if(!e||e.hp<=0||e.ld)continue;
  // Reject distant units and stable ties before diplomacy and footprint checks.
  const dx=e.x-shooter.x,dy=e.y-shooter.y,d=dx*dx+dy*dy;
  if(!(d<distance)||!isHostile(building.t,e.t))continue;
  if(minimum){
   const edgeX=Math.max(building.x-e.x,0,e.x-building.x-building.s);
   const edgeY=Math.max(building.y-e.y,0,e.y-building.y-building.s);
   if(edgeX*edgeX+edgeY*edgeY<minimum*minimum)continue;
  }
  best=e;distance=d;
 }return best;
}
// A stationary weapon cannot back away to fire. Filter automatic choices only,
// leaving explicit attack orders intact until the target returns to range.
function acquisitionMinimumSquared(u){
 if(u.st!==2)return 0;
 const minimum=attackMinimumRange(u);
 return minimum*minimum;
}
function nearestFoeUnit(u,r){
 if(!Number.isFinite(u.x)||!Number.isFinite(u.y)||!Number.isFinite(r)||r<=0)return null;
 if(foeGridDirty)rebuildFoeGrid();
 const minimum2=acquisitionMinimumSquared(u);
 let b=null,bd2=r*r,bestIndex=Infinity;
 /* Compare squared distances: thousands of nearby combat checks need no square roots. */
 const minX=Math.floor((u.x-r)/FOE_CELL),maxX=Math.floor((u.x+r)/FOE_CELL);
 const minY=Math.floor((u.y-r)/FOE_CELL),maxY=Math.floor((u.y+r)/FOE_CELL);
 /* Empty or wholly out-of-map search bounds cannot contain indexed units. */
 if(maxX<0||maxY<0||minX>=Math.ceil(W/FOE_CELL)||minY>=Math.ceil(H/FOE_CELL))return null;
 for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){
  const bin=FOE_BUCKETS.get(foeCellKey(cx,cy));if(!bin)continue;
  for(const i of bin){
   const e=S.us[i];
   if(!e||!isHostile(u.t,e.t)||e.hp<=0||e.ld)continue;
   const dx=e.x-u.x,dy=e.y-u.y,d2=dx*dx+dy*dy;
   if(d2<minimum2)continue;
   if(d2<bd2||(b&&d2===bd2&&i<bestIndex)){bd2=d2;b=e;bestIndex=i}
  }
 }
 return b
}
// Guards retain their local patrol boundary, but also defend against a nearby
// shooter currently firing at the protected target from its own weapon range.
function guardThreatensTarget(u,enemy,target){
 if(!u||!enemy||!target||enemy.hp<=0||enemy.ld||!isHostile(u.t,enemy.t))return false;
 if(u.st===2&&d2(u.x,u.y,enemy)>attackRange(u))return false;
 const distance=d2(enemy.x,enemy.y,target);
 return distance<=5||!!U[enemy.k]&&U[enemy.k].dmg>0&&enemy.o==='a'&&enemy.tg===target&&distance<=attackRange(enemy)+.1;
}
function foe(u,r,building){
 if(building)return defenceTarget(building,u,r);
 const minimum2=acquisitionMinimumSquared(u);
 let b=null,bd2=r*r;
 /* Siege still prioritises hostile buildings before searching for units. */
 if(U[u.k]?.sg){
  for(const q of S.bs)if(isHostile(u.t,q.t)&&q.hp>0){
   const sz=q.s||0,dx=Math.max(q.x-u.x,0,u.x-(q.x+sz)),dy=Math.max(q.y-u.y,0,u.y-(q.y+sz)),d=dx*dx+dy*dy;
   if(d>=minimum2&&d<bd2){bd2=d;b=q}
  }
  if(b)return b
 }
 b=nearestFoeUnit(u,r);if(b)return b;
 for(const q of S.bs)if(isHostile(u.t,q.t)&&q.hp>0){
  const sz=q.s||0,dx=Math.max(q.x-u.x,0,u.x-(q.x+sz)),dy=Math.max(q.y-u.y,0,u.y-(q.y+sz)),d=dx*dx+dy*dy;
  if(d>=minimum2&&d<bd2){bd2=d;b=q}
 }
 return b
}
