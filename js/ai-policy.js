/* Shared AI threat classification, research and builder-selection policies. Loaded before ai.js; global function declarations retained. */
/* Protect the complete next-age budget when deciding on optional research. */
function aiCanResearchWhileSaving(resources,researchCost,ageCost){
 return Object.keys(ageCost).every(res=>(resources[res]||0)-(researchCost[res]||0)>=ageCost[res]);
}
/* Count only valid orders in living production buildings; all AI unit caps use this. */
function aiQueuedUnits(buildings,k){
 if(!Array.isArray(buildings))return 0;
 return buildings.reduce((count,b)=>count+(b&&b.hp>0&&Array.isArray(b.q)?
   b.q.filter(q=>q&&q.k===k).length:0),0);
}
// Silk Road discounts only future orders. Use the same route and capacity
// checks as training so an isolated Market or full merchant fleet cannot trigger it.
function aiCanExpandTrade(t,b,my,bl){
 const kind=b.k==='market'?'cart':b.k==='dock'?'cog':null;
 return kind&&b.done&&b.hp>0&&my.filter(u=>u.k===kind).length+aiQueuedUnits(bl,kind)<2&&
  S.bs.some(other=>other.t!==t&&other.k===b.k&&other.done&&other.hp>0&&!isHostile(t,other.t)&&
   Math.hypot(other.x-b.x,other.y-b.y)>=10);
}
/* Relic orders use only the kingdom's current sight and ordinary Monk paths.
 * The existing order target doubles as a reservation and survives saving. */
function aiCollectRelics(team,my,buildings,wave=[]){
 const homes=buildings.filter(b=>b.done&&b.hp>0&&(b.k==='monastery'||b.k==='fchurch'));
 if(!homes.length)return;
 const monks=my.filter(u=>u.k==='mon'||u.k==='missionary');
 const active=my.filter(u=>!u.ld&&(u.k==='mon'||u.k==='missionary'||u.k==='warpriest'&&canCarryRelics(u)));
 const assign=(monk,target,route)=>{
  monk.o='r';monk.tg=target;monk.p=route;monk.rp=1;
 };
 for(const monk of active){
  if(!monk.rel||(monk.o!=='i'&&monk.o!=='r')||monk.o==='r'&&homes.includes(monk.tg))continue;
  const nearest=homes.slice().sort((a,b)=>d2(monk.x,monk.y,a)-d2(monk.x,monk.y,b));
  for(const home of nearest.slice(0,3)){
   const route=path(monk,goalNear(home,1));
   if(route){assign(monk,home,route);break;}
  }
 }
 const reserved=new Set(active.filter(u=>u.o==='r'&&!u.rel).map(u=>u.tg));
 const visible=(relic,observer,radius)=>{
  const half=(observer.s||0)/2;
  const dx=Math.floor(relic.x)-Math.floor(observer.x+half);
  const dy=Math.floor(relic.y)-Math.floor(observer.y+half);
  return dx*dx+dy*dy<=radius*radius;
 };
 const targets=S.rel.filter(r=>r.rl&&!r.c&&!r.m&&!reserved.has(r)&&(
  my.some(u=>!u.ld&&visible(r,u,unitSight(u)))||
  buildings.some(b=>b.hp>0&&visible(r,b,buildingSight(b)))
 ));
 if(!targets.length)return;
 const nearestRelics=origin=>targets.filter(r=>!reserved.has(r))
  .sort((a,b)=>d2(origin.x,origin.y,a)-d2(origin.x,origin.y,b)).slice(0,3);
 let idle=0;
 for(const monk of active){
  if(monk.o!=='i'||monk.rel||wave.includes(monk))continue;
  for(const relic of nearestRelics(monk)){
   const route=path(monk,goalNear(relic,.8));
   if(route){assign(monk,relic,route);reserved.add(relic);break;}
  }
  if(monk.o==='i')idle++;
 }
 const recruit=S.civ?.[team]===14&&can(team,unitTrainingCost(team,'missionary'))?'missionary':'mon';
 if(idle||monks.length>=2||aiQueuedUnits(homes,'mon')||aiQueuedUnits(homes,'missionary')||!can(team,unitTrainingCost(team,recruit)))return;
 for(const home of homes){
  if(home.rs||home.q.length||unitTrainingUnlock(home,recruit,S).state!=='available')continue;
  const spawn=spawnPos(home);
  if(!spawn)continue;
  const origin={x:spawn[0],y:spawn[1],t:team};
  if(nearestRelics(origin).some(relic=>path(origin,goalNear(relic,.8)))&&train(home,recruit))return;
 }
}
/* Give idle Monks one nearby combat target each, using normal conversion orders. */
function aiAssignMonkConversions(units,enemies,wave=[]){
 if(!enemies.length)return;
 const assigned=new Set(units.filter(u=>(u.k==='mon'||u.k==='missionary')&&u.o==='v').map(u=>u.tg));
 for(const monk of units){
  if((monk.k!=='mon'&&monk.k!=='missionary')||monk.o!=='i'||monk.ld||monk.rel||monk.st===4||
     (monk.faith??100)<100||monk.cd>0||wave.includes(monk))continue;
  // Protect the caster first, then interrupt conversions of our other units.
  const threat=e=>e.tg===monk?2:(e.k==='mon'||e.k==='missionary')&&e.o==='v'&&e.tg?.t===monk.t?1:0;
  const targets=enemies
   .filter(target=>!assigned.has(target)&&target.k!=='vil'&&U[target.k]?.dmg>0&&
    d2(monk.x,monk.y,target)<=conversionRange(monk,target)&&canConvert(monk,target))
   .sort((a,b)=>threat(b)-threat(a)||d2(monk.x,monk.y,a)-d2(monk.x,monk.y,b));
  for(const target of targets.slice(0,3)){
   if(beginConversion([monk],target)){assigned.add(target);break;}
  }
 }
}
function aiAvailableBuilder(u){return u&&u.k==='vil'&&u.hp>0&&!u.ld&&!u.aiEvac&&!u.retreating&&!['b','B','a','m','rep'].includes(u.o)}
function aiBuilderCandidates(vs){return vs.filter(u=>aiAvailableBuilder(u)&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H).sort((a,b)=>(a.o==='i'?0:a.o==='g'?1:2)-(b.o==='i'?0:b.o==='g'?1:2))}
function aiReachableBuilder(vs,target){
 if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y)||target.x<0||target.y<0||target.x>=W||target.y>=H)return null;
 const candidates=vs.filter(u=>aiAvailableBuilder(u)&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H);
 if(!candidates.length)return null;
 const priority=u=>u.o==='i'?0:u.o==='g'?5:12;
 /* Cache candidate scores once; building assignment should not repeatedly compute distances during sorting. */
 const ranked=candidates.map(u=>{const dx=u.x-target.x,dy=u.y-target.y;return {u,score:Math.sqrt(dx*dx+dy*dy)+priority(u)}}).sort((a,b)=>a.score-b.score);
 candidates.length=0;for(const entry of ranked)candidates.push(entry.u);
 const goal=goalNear(target,1);
 // A blocked group of nearby builders must not prevent a distant reachable worker from building.
 const tried=new Set();
 const attempt=u=>{
  if(!u||tried.has(u)||!S||!S.g)return null;
  tried.add(u);
  const route=path(u,goal);
  return route&&route.length?{builder:u,route}:null;
 };
 for(let i=0,limit=Math.min(12,candidates.length);i<limit;i++){const choice=attempt(candidates[i]);if(choice)return choice}
 /* Retain ranked candidates in place; blocked nearby builders can fall through to distant workers. */
 /* Check several idle and gathering workers, not just one blocked candidate of each kind. */
 for(const order of ['i','g']){
  let checked=0;
  for(let i=12;i<candidates.length;i++){const u=candidates[i];if(u.o!==order)continue;const choice=attempt(u);if(choice)return choice;if(++checked>=6)break}
 }
 // Bounded fallback explores more options without unbounded pathfinding on crowded maps.
 for(let i=12;i<Math.min(36,candidates.length);i++){const choice=attempt(candidates[i]);if(choice)return choice}
 return null;
}

// Once Dark Age prerequisite structures are ready, reserve Feudal food early.
// Lower difficulties need earlier Feudal food reservation, but hard AI relies
// on more villagers to sustain a full natural siege and long-match victory.
// Castle/Imperial decisions retain the established larger worker threshold.
function aiSavingAgeFood(t,villagers){
 const next=AG[S.age[t]+1];
 const needed=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&S.age[t]===0?12:S.age[t]===0?(diff>=3?16:12):16;
 return !!(next&&villagers>=needed&&ageRequirements(t).ready);
}
// A peaceful Feudal economy must not pour every log into additional ships,
// towers and production sites while neither Castle prerequisite exists.
function aiCastleSiteReserve(t,vil,bl,tc,humanArmy){
 if(typeof cmp!=='undefined'&&cmp||(S.age[t]!==1&&!(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&S.age[t]===2))||vil.length<12||ageRequirements(t).ready||
  humanArmy.some(u=>d2(u.x,u.y,tc)<15))return null;
 const needs=agePrerequisiteKinds(t),sites=bl.filter(b=>b.hp>0&&needs.includes(b.k));
 // Distinct existing foundations already reserve their own paid construction.
 if(new Set(sites.map(b=>b.k)).size>=2)return null;
 const available=[...new Set(needs)].filter(k=>!sites.some(b=>b.k===k)&&buildingUnlock(k,t,S).state==='available')
  .map(k=>({k,cost:civilizationBuildingCost(k,t)}))
  .sort((a,b)=>Object.values(a.cost).reduce((n,v)=>n+v,0)-Object.values(b.cost).reduce((n,v)=>n+v,0));
 return available[0]||null;
}
function aiTownTechReady(t,tc,villagers){if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t]))return false;if(villagers<8||!tc.done||tc.hp<=0||tc.rs||!Array.isArray(tc.q)||!S.tech[t])return false;for(const k of ['loom','wheel','handcart']){const e=TE[k];if(e&&B.tc.rs&&B.tc.rs.includes(k)&&!S.tech[t][k]&&!S.bs.some(other=>other!==tc&&other.t===t&&other.hp>0&&other.rs&&other.rs.k===k)&&e.age<=S.age[t]&&(!e.pre||S.tech[t][e.pre])&&can(t,e.cost))return true}return false}

/* AI strategy selectors are shared by solo and host-authoritative simulations.
 * Code below was relocated verbatim from ai.js; preserve its dependencies. */
function aiDockWaterReach(x,y,minCells=32){
 // A dock needs one usable connected water body, not the sum of isolated ponds.
 const checked=new Set();
 for(let dy=-1;dy<=2;dy++)for(let dx=-1;dx<=2;dx++){
  const xx=x+dx,yy=y+dy;
  if(xx<0||yy<0||xx>=W||yy>=H)continue;
  const start=yy*W+xx;
  if(checked.has(start)||S.wt[start]!==1||S.nd[start])continue;
  const queue=[start];checked.add(start);
  for(let n=0;n<queue.length&&queue.length<minCells;n++){
   const i=queue[n],cx=i%W,cy=i/W|0;
   for(const j of [cx>0?i-1:-1,cx<W-1?i+1:-1,cy>0?i-W:-1,cy<H-1?i+W:-1]){
    if(j<0||S.wt[j]!==1||S.nd[j]||checked.has(j))continue;
    checked.add(j);queue.push(j);
   }
  }
  if(queue.length>=minCells)return true;
 }
 return false;
}
/* Preserve the scouting cadence and randomized waypoint selection from the AI
 * loop: at most four attempts, eight seconds between attempts and avoidance
 * of the current position and last destination. */
function aiScoutIdleUnits(scouts){
for(const s of scouts.filter(u=>u.o==='i'&&S.t>=(u.nextScoutRoute||0))){s.nextScoutRoute=S.t+8;for(let attempt=0;attempt<4;attempt++){const x=2+S.r()*(W-4),y=2+S.r()*(H-4);if(Math.hypot(x-s.x,y-s.y)<10||Math.hypot(x-(s.lastScoutX??s.x),y-(s.lastScoutY??s.y))<12)continue;const p=path(s,gp(x,y,2.5));if(p){s.o='m';s.p=p;s.rp=1;s.lastScoutX=x;s.lastScoutY=y;break}}}
}

/* Build tactical and economic threat rosters with one guarded pass. Diplomacy,
 * hitpoints, garrison status, and the separate fishing/trade/combat restrictions
 * match the prior aiTeam inline scan exactly. */
function aiClassifyHostileForces(t){
const hostileFleet=[],hostileShips=[],humanArmy=[],humanShips=[];let navalThreatCount=0;for(const e of S.us){if(!e||!Number.isInteger(e.t)||!isHostile(t,e.t)||e.hp<=0||!U[e.k])continue;if(!e.ld&&!U[e.k].sh)humanArmy.push(e);if(U[e.k].sh){if(!e.ld&&e.k!=='fish')hostileShips.push(e);if(!e.ld&&e.k!=='fish'&&e.k!=='trn'&&e.k!=='cog'&&U[e.k].dmg>=4)humanShips.push(e);if(!e.ld&&e.k!=='fish'&&e.k!=='trn'&&e.k!=='cog'&&U[e.k].dmg>=4){navalThreatCount++;hostileFleet.push(e)}}}
return {hostileFleet,hostileShips,humanArmy,humanShips,navalThreatCount};
}

/* Composition-sensitive research scoring. Receives current live rosters rather
 * than closing over aiTeam so production and focused policy checks use one owner.
 * Existing research weights, prerequisites and sorting remain unchanged. */
// Atheism cannot stack. Only value opponents this research would newly affect.
function aiAtheismPriority(team){
 let relics=0;
 for(let t=0;t<S.teamN;t++){
  if(!isHostile(team,t)||hunnicAtheismAgainst(t))continue;
  if((vm===1||vm===2)&&S.vc?.[t]>0)return 140;
  for(const r of S.rel)if(storedRelicFor(r,t))relics++;
 }
 return relics?55+Math.min(3,relics)*15:0;
}
// Revolution converts every exposed worker. Keep two replacement wages available.
function aiNeedsRevolution(t,tc,vil,arm,food){
 if(!tc?.done||tc.hp<=0||vil.filter(u=>u.hp>0&&!u.ld).length<6||
    food<2*unitTrainingCost(t,'vil').f)return false;
 const nearby=u=>u.hp>0&&!u.ld&&U[u.k]?.dmg>3&&Math.hypot(u.x-tc.x,u.y-tc.y)<12;
 const defenders=arm.filter(nearby).length;
 const attackers=S.us.filter(u=>nearby(u)&&Number.isInteger(u.t)&&isHostile(t,u.t)).length;
 return attackers>=Math.max(5,defenders+3);
}
const AI_CASTLE_RECIPIENTS=new Map([
 ['eliteCompanion',kind=>kind==='companion'],['elitePhalangite',kind=>kind==='phalangite'],['eliteRhomphaia',kind=>kind==='rhomphaia'],['eliteSannahya',kind=>kind==='sannahya'],['elitePattiyodha',kind=>kind==='pattiyodha'],
 ['eliteImmortal',kind=>kind==='immortal'||kind==='immortalBow'],['eliteStrategos',kind=>kind==='strategos'],['eliteHippeus',kind=>kind==='hippeus'],['eliteHoplite',kind=>kind==='hoplite'],
 ['xbow',kind=>kind==='arc'],
 ['arb',kind=>kind==='xbow'],
 ['elsk',kind=>kind==='skirm'],
 ['imperialSkirmisher',kind=>kind==='skirm'],
 ['heavyCavArch',kind=>kind==='cavarch'],
 ['thumb',kind=>TE.thumb.recipients.includes(kind)],
 ['parthianTactics',kind=>TE.parthianTactics.recipients.includes(kind)],
 ['gambesons',kind=>TE.gambesons.recipients.includes(kind)],
 ['eliteAxeman',kind=>kind==='axe'],
 ['eliteLongbowman',kind=>kind==='lbow'],
 ['eliteGenitour',kind=>kind==='genitour'],
 ['eliteKarambit',kind=>kind==='karambit'],
 ['ut44p',kind=>kind==='mil'],
 ['eliteCamelArcher',kind=>kind==='camelArcher'],
 ['ut43p',kind=>kind==='camelArcher'||kind==='camel'],
 ['eliteMangudai',kind=>kind==='mgd'],
 ['ut1',kind=>SKIRM_ARCHER_KINDS.has(kind)],
 ['ut1p',kind=>kind==='treb'],
 ['ut2p',kind=>B.siege.tr.includes(kind)],
 ['ut3',kind=>kind==='fire'||kind==='dromon'],
 ['ut3p',kind=>kind==='cata'||kind==='varangian'],
 ['heavyMountedXbow',kind=>kind==='mountedXbow'],
 ['cranequins',kind=>kind==='mountedXbow'],
 ['eliteFireLancer',kind=>kind==='fireLancer'],
 ['heavyRocketCart',kind=>kind==='rocketCart'],
 ['eliteVarangian',kind=>kind==='varangian'],
 ['champiRunner',kind=>kind==='champi'],['champiWarrior',kind=>kind==='champi'],['eliteChampi',kind=>kind==='champi'],
 ['eliteCataphract',kind=>kind==='cata'],
 ['ut4',kind=>kind==='arc'||kind==='xbow'],
 ['eliteWarElephant',kind=>kind==='ele'],
 ['ut5p',kind=>['siegeTower','ram','mang','scor','bomb','treb'].includes(kind)],
 ['eliteTeutonicKnight',kind=>kind==='tk'],
 ['ut6',kind=>CELTIC_SIEGE_KINDS.includes(kind)],
 ['eliteWoadRaider',kind=>kind==='woad'],
 ['ut7',kind=>INFARM.has(kind)],
 ['ut7p',kind=>kind==='arc'||kind==='xbow'||kind==='longship'],
 ['eliteBerserk',kind=>kind==='bers'],
 ['bimaristan',kind=>kind==='mon'],
 ['ut8p',kind=>kind==='mang'||kind==='treb'],
 ['eliteMameluke',kind=>kind==='mamel'],
 ['ut9',kind=>TE.ut9.hpb[kind]>0],
 ['ut9p',kind=>TE.ut9p.rangeBonus[kind]>0],
 ['eliteJanissary',kind=>kind==='jan'],
 ['ut10p',kind=>kind==='chuko'||kind==='scor'],
 ['eliteChuKoNu',kind=>kind==='chuko'],
 ['ut11p',kind=>kind==='treb'],
 ['eliteSamurai',kind=>kind==='saml'],
 ['ut12',kind=>kind==='batele'],
 ['ut12p',kind=>kind==='scor'||kind==='ballistaEle'],
 ['eliteBallistaElephant',kind=>kind==='ballistaEle'],
 ['ut13',kind=>kind==='hcan'],
 ['eliteGhulam',kind=>kind==='ghulam'],
 ['ut14',kind=>kind==='vil'],
 ['ut14p',(kind,u)=>(kind==='mon'||kind==='missionary')&&!u?.rel&&u?.st!==4],
 ['eliteConquistador',kind=>kind==='conq'],
 ['ut15p',kind=>kind==='hcan'],
 ['eliteGenoeseCrossbowman',kind=>kind==='genoa'],
 ['ut16p',kind=>INFARM.has(kind)],
 ['eliteBoyar',kind=>kind==='boyar'],
 ['eliteTarkan',kind=>kind==='tarkan'],
 ['eliteHuskarl',kind=>kind==='huskarl'],
 ['eliteJaguarWarrior',kind=>kind==='jaguar'],
 ['elitePlumedArcher',kind=>kind==='plumed'],
 ['eliteKamayuk',kind=>kind==='kamayuk'],
 ['eliteShotelWarrior',kind=>kind==='shotel'],
 ['eliteGbeto',kind=>kind==='gbeto'],
 ['eliteWarWagon',kind=>kind==='wagon'],
 ['eliteMagyarHuszar',kind=>kind==='huszar'],
 ['eliteOrganGun',kind=>kind==='orgun'],
 ['eliteArambai',kind=>kind==='arambai'],
 ['eliteRattanArcher',kind=>kind==='rattan'],
 ['eliteKonnik',kind=>kind==='konnik'||kind==='footkonnik'],
 ['eliteKeshik',kind=>kind==='keshik'],
 // Free mercenaries already have Elite stats, including those still in production.
 ['eliteKipchak',(kind,unit)=>kind==='kipchak'&&!unit?.mercKipchak],
 ['ut31',kind=>['scout','cavarch','steppe'].includes(kind)],
 ['eliteLeitis',kind=>kind==='leitis'],
 ['eliteCoustillier',kind=>kind==='coust'],
 ['eliteObuch',kind=>kind==='obuch'],
 ['eliteHussiteWagon',kind=>kind==='husswagon'],
 ['eliteRatha',kind=>kind==='ratha'||kind==='rathaM'],
 ['eliteChakram',kind=>kind==='chakram'],
 ['eliteCenturion',kind=>kind==='centurion'],
 ['eliteComposite',kind=>kind==='composite'],
 ['eliteMonaspa',kind=>kind==='monaspa'],
 ['ut38',kind=>PAIKS_UNITS.has(kind)],
 ['ut39p',kind=>['camel','camelscout','eled'].includes(kind)],
 ['ut40',kind=>kind==='gal'||kind==='scor'],
 ['ut40p',kind=>COMITATENSES_UNITS.has(kind)],
 ['ut41',kind=>['gal','dromon','demo'].includes(kind)],
 ['ut41p',kind=>kind!=='spear'&&INFARM.has(kind)],
 ['ut42p',kind=>isMountedUnit(kind)],
 ['eliteUrumi',kind=>kind==='urumi'],
 ['ut35p',kind=>kind==='scout'||kind==='winged'],
 ['ut36',kind=>wagenburgUnit(kind)],
 ['ut37',kind=>ELEPHANT_UNITS.has(kind)],
 ['ut37p',kind=>wootzSteelAttacker(kind)],
 ['eliteSerjeant',kind=>kind==='serjeant'],
 ['ut34p',kind=>kind==='knight'],
 ['ut32p',kind=>kind==='spear'||kind==='skirm'],
 ['ut19',kind=>INFARM.has(kind)],
 ['ut19p',kind=>kind==='skirm'],
 ['ut20',kind=>kind==='skirm'],
 ['ut20p',kind=>kind==='eagle'||kind==='eagleScout'],
 ['eagleWarrior',kind=>kind==='eagleScout'],['eliteEagle',kind=>kind==='eagle'],
 ['eliteJarl',kind=>kind==='jarl'],['ut50',kind=>kind==='knight'],['ut50p',kind=>kind==='varangian'],
 ['eliteHearth',kind=>kind==='hearth'],['ut49',kind=>kind==='mon'],['ut49p',kind=>INFARM.has(kind)],
 ['eliteFireArcher',kind=>kind==='fireArcher'],['ut55',kind=>kind==='fireArcher'||kind==='demo'],['ut55p',kind=>kind==='tractionTreb'||kind==='louChuan'],
 ['eliteTigerCav',kind=>kind==='tigerCav'],['ut54',kind=>INFARM.has(kind)||ARCHARM.has(kind)||isMountedUnit(kind)],['ut54p',kind=>isMountedUnit(kind)],
 ['eliteWhiteFeather',kind=>kind==='whiteFeather'],['heavyHeiGuang',kind=>kind==='heiGuang'],['ut53',kind=>kind==='whiteFeather'||kind==='spear'],['ut53p',kind=>['arc','xbow','warChariot','louChuan'].includes(kind)],
 ['eliteLiaoDao',kind=>kind==='liaoDao'],['ut52',kind=>INFARM.has(kind)||kind==='skirm'],['ut52p',kind=>isMountedUnit(kind)&&!LAND_SIEGE_WEAPONS.has(kind)],
 ['eliteIronPagoda',kind=>kind==='ironPagoda'],['ut51p',kind=>['grenadier','rocketCart','louChuan'].includes(kind)],
 ['eliteJomsviking',kind=>kind==='jomsviking'],['ut48',kind=>INFARM.has(kind)],['ut48p',kind=>LAND_SIEGE_WEAPONS.has(kind)||kind==='catapultGalleon'],
 ['eliteBlackwood',kind=>kind==='blackwood'],['eliteIbirapema',kind=>kind==='ibirapema'],['ut47',kind=>['champi','slinger'].includes(kind)],['ut47p',kind=>['arc','xbow','blackwood'].includes(kind)],
 ['eliteGuecha',kind=>kind==='guecha'],['eliteTempleGuard',kind=>kind==='templeGuard'],['ut46',kind=>['arc','xbow','champi'].includes(kind)],['ut46p',kind=>kind==='slinger'],
 ['eliteKona',kind=>kind==='kona'],['eliteBolas',kind=>kind==='bolas'],['ut45',kind=>['bolas','skirm','slinger'].includes(kind)],
 ['ut45p',kind=>kind==='bolas'||kind==='kona'],
 ['ut21',kind=>TE?.ut21?.minimumRangeReduction?.[kind]>0],
 ['ut21p',kind=>kind==='kamayuk'||kind==='slinger'||kind==='champi'],
 ['ut22',kind=>TE?.ut22?.mountedDamageReduction?.[kind]>0],
 ['ut22p',kind=>['mang','treb','bomb','scor'].includes(kind)],
 ['ut23p',kind=>['scout','knight','camel'].includes(kind)],
 ['ut24',kind=>kind==='turtle'],
 ['ut25',kind=>kind==='huszar'],
 ['ut25p',kind=>kind==='cavarch'],
 ['ut26p',kind=>TE.ut26p.projectileSpeedBonus?.[kind]>0],
 ['ut27',kind=>U[kind]?.mt||CAVARM.has(kind)||kind==='arambai'],
 ['ut27p',kind=>kind==='batele'],
 ['ut28',kind=>kind==='batele'],
 ['ut29',kind=>['scout','knight','konnik'].includes(kind)],
 ['ut29p',kind=>kind==='mil'],
 ['ut30',kind=>['scout','winged','steppe'].includes(kind)||(kind!=='rathaM'&&MOUNTED_ARCHER_KINDS.has(kind))]
]);
// Heavy Warships only benefits the source-supported third hulls.
const AI_DOCK_LINES=new Map([
 ['demolitionShip',['demo']],['heavyDemolition',['demo']],['fishingLines',['fish']],['gillnets',['fish']],
 ['warHulk',['hulk','gal','fire']],['carrack',['hulk','gal','fire']],
 ['galleon',['gal']],['fastFire',['fire']],['eliteCgal',['cgal']],
 ['eliteTurtle',['turtle']],['eliteCaravel',['caravel']],['eliteLongship',['longship']]
]);
function aiDockRecipients(k,my,bl){
 const docks=bl.filter(b=>b.k==='dock'&&b.done&&b.hp>0);
 const team=docks[0]?.t??my[0]?.t;
 const id=typeof S==='undefined'?27:(S.civ?.[team]??27);
 const kinds=k==='navalAtk'?Object.keys(TE.navalAtk.atkb):
  k==='navalHull'?Object.keys(TE.navalHull.hpb):
  k==='carrack'?AI_DOCK_LINES.get(k).filter(kind=>(kind==='hulk'?!NO_CARRACK_CIVS.includes(id):burmeseMainlineHull(kind,2,id)!==burmeseMainlineHull(kind,1,id))):AI_DOCK_LINES.get(k);
 return my.filter(u=>u.hp>0&&!u.ld&&kinds.includes(u.k)).length+
  kinds.reduce((n,kind)=>n+aiQueuedUnits(docks,kind),0);
}
// Minimum investment before buying a line upgrade. Only paid orders at
// working production sites count toward the next rank.
const AI_WORKSHOP_LINES=new Map([
 ['cappedRam','ram'],['siegeRam','ram'],['onager','mang'],['siegeOnager','mang'],
 ['heavyScorp','scor'],['houfniceUpgrade','bomb'],['siegeup',null]
]);
function aiWorkshopRecipients(k,my,bl){
 const kind=AI_WORKSHOP_LINES.get(k);
 const applies=id=>kind?id===kind:!!TE.siegeup.atkb[id];
 let count=0;
 for(const u of my)if(u.hp>0&&!u.ld&&applies(u.k))count++;
 for(const b of bl){
  if(!b.done||!(b.hp>0)||!Array.isArray(b.q))continue;
  for(const q of b.q)if(q&&applies(q.k)&&b.k===(q.k==='treb'?'castle':'siege'))count++;
 }
 return count;
}
const AI_STABLE_LINES=new Map([
 ['lcav',['scout',1]],['cavl',['knight',2]],['hcamel',['camel',2]],
 ['imperialCamel',['camel',2]],['heavyBatele',['batele',3]],['eliteShrivamsha',['shrivamsha',3]]
]);
function aiStableRecipients(k,arm,bl){
 const [kind]=AI_STABLE_LINES.get(k);
 let n=0;
 for(const u of arm)if(u.k===kind&&u.hp>0&&!u.ld)n++;
 for(const b of bl)if(b.k==='stable'&&b.done&&b.hp>0&&Array.isArray(b.q))
  for(const order of b.q)if(order?.k===kind)n++;
 return n;
}
const AI_DEFENSIVE_TECHS=new Map([
 ['ut4p',kind=>kind==='castle'],
 ['ut5',kind=>kind==='castle'],
 ['ut6p',kind=>kind==='castle'||kind==='tower'],
 ['ut10',kind=>kind==='wall'||kind==='gate'||kind==='tower'],
 ['ut11',kind=>kind==='tower'],
 ['ut23',kind=>kind==='tc'],
 ['ut24p',kind=>kind==='tower']
]);
function aiArmyDependentCastleTech(k){return k==='ut13p'||k==='ut16'||AI_DEFENSIVE_TECHS.has(k)||AI_CASTLE_RECIPIENTS.has(k)}
function aiWorkingBarracks(b){return b.k==='bar'&&b.done&&b.hp>0}
// Match each defensive technology to the weapon or building it changes.
const AI_UNIVERSITY_DEFENCES=new Map([
 ['fw',b=>b.k==='wall'||b.k==='gate'],
 ['murderHoles',b=>['tower','castle','bombardTower'].includes(b.k)],
 ['heatedShot',b=>['tw','cs','dka'].includes(B[b.k]?.atk)],
 ...['slit','gtow','keep'].map(k=>[k,b=>B[b.k]?.atk==='tw'])
]);
function aiUniversityDefences(k,bl,humanShips){
 if(k==='heatedShot'&&!humanShips?.length)return [];
 const benefits=AI_UNIVERSITY_DEFENCES.get(k);
 return bl.filter(b=>b.done&&b.hp>0&&benefits(b));
}
// The production planner checks availability and budget. These rules decide
// whether the army, workforce or buildings can use an available upgrade.
function aiResearchHasDemand(t,k,{my,arm,vil,bl,humanShips},resources){
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&k.startsWith('ror'))return ['rorSmallWalls','rorWatchTower'].includes(k)?vil.length>=8:/^ror(Woodworking|Artisanship|Craftsmanship|StoneMining|Siegecraft|GoldMining|Coinage|Domestication|Plow|Irrigation)$/.test(k)?vil.length>=8:k==='rorUrbanization'?vil.length>=12:k==='rorAstrology'||k==='rorPolytheism'?my.some(u=>u.k==='mon'):Object.keys(TE[k]?.hpb||TE[k]?.atkb||{}).some(kind=>my.some(u=>u.k===kind))||arm.length>=8;
 if(typeof TE!=='undefined'&&TE[k]?.policy)return S.civ?.[t]===57&&!classicalPolicy(t);
 if(TE[k]?.townRole)return S.civ?.[t]===56;
 if(TE[k]?.siteDoctrine||TE[k]?.fortifiedOutpost||TE[k]?.fortEmplacement)return true;
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(S.civ?.[t]))&&(/^chron/.test(k)||k==='eliteHoplite'))return arm.length>=4;
 // AI currently has no intelligence-limited target selection or minimap UI.
 if(k==='spies'||k==='treason')return false;
 const hasWorkerGroup=resource=>vil.filter(u=>
  u.hp>0&&!u.ld&&u.o==='g'&&u.ct===resource).length>=3;
 if(AI_UNIVERSITY_DEFENCES.has(k))return aiUniversityDefences(k,bl,humanShips).length>0;
 if(TE[k].miningResource)return hasWorkerGroup(TE[k].miningResource);
 if(AI_WORKSHOP_LINES.has(k))return aiWorkshopRecipients(k,my,bl)>0;
 if(AI_STABLE_LINES.has(k))return aiStableRecipients(k,arm,bl)>=AI_STABLE_LINES.get(k)[1];
 if(k==='navalAtk'||k==='navalHull'||AI_DOCK_LINES.has(k))return aiDockRecipients(k,my,bl)>0;

 switch(k){
  // Reserve room for at least one full Town Centre contingent, including paid queues.
  case 'ut34': return bl.some(b=>b.k==='tc'&&b.done&&b.hp>0)&&capOf(t)-popOf(t)>=5;
  // Cost changes only benefit future purchases at working sites.
  case 'ordonnanceCompanies': return bl.some(b=>b.k==='rng'&&b.done&&b.hp>0);
  case 'ut35': return bl.some(b=>b.k==='stable'&&b.done&&b.hp>0);
  case 'ut36p': return bl.some(b=>b.done&&b.hp>0&&isMonasteryResearchSite(b));
  case 'pala':
  case 'savar': return arm.filter(u=>u.k==='knight'&&!u.ld).length>=4;
  case 'huss': return arm.filter(u=>u.k==='scout'&&!u.ld).length>=4;
  case 'wingedHussar': return my.filter(u=>u.k==='scout'&&!u.ld).length>=2;
  case 'ut28p': return hasWorkerGroup('w');
  case 'guilds': {
   // A lower existing market fee takes precedence over Guilds.
   const elapsed=S.t-(S.ai?.[t]?.lastMarketTrade??-Infinity);
   return elapsed>=0&&elapsed<=120&&S.civ?.[t]!==8&&!(S.civ?.[t]===13&&S.tech?.[t]?.ut13p);
  }
  case 'ut15': return bl.some(site=>aiCanExpandTrade(t,site,my,bl));
  case 'coinage':
  case 'banking': return bl.some(b=>b.k==='market'&&b.done&&b.hp>0)&&S.res.some((bank,ally)=>ally!==t&&diplomacyRelation(t,ally)==='ally'&&['f','w','g','s'].some(r=>bank[r]<250&&resources[r]>=650));
  case 'sappers': return vil.some(u=>u.hp>0&&!u.ld&&u.o==='a'&&u.tg&&(u.tg.s||u.tg.k==='ram'));
  case 'townWatch':
  case 'townPatrol': return bl.some(b=>b.k==='tc'&&b.done&&b.hp>0);
  case 'caravan':
   return my.some(u=>(u.k==='cart'||u.k==='cog')&&u.hp>0&&!u.ld&&u.tradeDestKey&&!u.tradePaused);

  case 'bombardTower':
   return bl.some(b=>b.done&&b.hp>0&&b.k==='tower')&&
    resources.g>=B.bombardTower.cost.g&&resources.s>=B.bombardTower.cost.s;

  case 'ut26': return bl.some(b=>b.k==='dock'&&b.done&&b.hp>0);
  case 'shipwright': return bl.some(b=>b.k==='dock'&&b.done&&b.hp>0)&&my.filter(u=>!u.ld&&u.hp>0&&U[u.k]?.sh).length>=2;
  case 'siphons':
  case 'incendiaries': return my.some(u=>u.hp>0&&!u.ld&&u.k==='fire');
  case 'careening':
  case 'dryDock': return my.some(u=>u.hp>0&&!u.ld&&U[u.k]?.sh&&U[u.k].dmg>0);
  case 'clinkerConstruction':
  case 'carvelHull': return my.some(u=>u.hp>0&&!u.ld&&U[u.k]?.sh);
  default: return true;
 }
}

// Class memberships can overlap. Count each independently in one traversal.
function aiResearchArmyCounts(arm){
 let ownInf=0,ownRanged=0,ownCav=0;
 for(const unit of arm){
  if(INFARM.has(unit.k))ownInf++;
  if(ARCHARM.has(unit.k))ownRanged++;
  if(CAVARM.has(unit.k))ownCav++;
 }
 return {ownInf,ownRanged,ownCav};
}

// Blacksmith weapons and armour have different recipients. Include scouts,
// ships and paid orders that are absent from the land combat roster.
function aiBlacksmithCounts(t,my,bl){
 const counts={ownInf:0,ownCav:0,ownRanged:0,melee:0,arrows:0};
 const workers=incaVillagerBlacksmith(t);
 function count(k){
  if(!U[k])return;
  if(INFARM.has(k)||k==='vil'&&workers)counts.ownInf++;
  if(ARCHARM.has(k))counts.ownRanged++;
  if(CAVARM.has(k)&&k!=='ratha'&&k!=='rathaM')counts.ownCav++;
  if(U[k].rng<2&&U[k].dmg>0&&!['petard','mon','missionary','king','fish','trn','demo','flamecamel'].includes(k)&&(k!=='vil'||workers))counts.melee++;
  if(ARROW_WEAPONS.has(k))counts.arrows++;
 }
 for(const u of my)if(u.hp>0&&!u.ld)count(u.k);
 for(const b of bl)if(b.done&&b.hp>0){
  if(ARROW_WEAPONS.has(B[b.k]?.atk))counts.arrows++;
  if(Array.isArray(b.q))for(const order of b.q)if(order)count(order.k);
 }
 return counts;
}
function aiBlacksmithDemand(k,counts){
 if(k.startsWith('armI'))return counts.ownInf;
 if(k.startsWith('armC'))return counts.ownCav;
 if(k.startsWith('armR'))return counts.ownRanged;
 if(['atkR','bodkin','atkR2'].includes(k))return counts.arrows;
 if(['forging','ironCasting','blastFurnace'].includes(k))return counts.melee;
 return null;
}

const AI_BASE_RESEARCH_PRIORITY=Object.freeze({
 loom:76,wheel:79,handcart:75,gath:86,axe:82,saw:78,gmine:74,smine:66,veinSurvey:68,quarryHaulage:64,coll:75,
 plow:70,crop:60,domestication:75,pastoralism:70,transhumance:60,carry:58,
 forging:62,ironCasting:69,blastFurnace:72,atkR:62,atkR2:72,bodkin:69,ballistics:73,thumb:67,armI:60,armI2:64,
 armI3:66,armR:60,armR2:64,armR3:66,armC:60,armC2:64,armC3:66,man:65,longs:66,twohand:65,champ:64,cons:62,pike:63,
 halb:66,husb:64,blood:68,squires:64,arson:56,xbow:70,arb:65,elsk:64,imperialSkirmisher:64,lcav:62,cavl:65,hcamel:63,
 pala:68,savar:68,imperialCamel:55,huss:65,siegeup:54,onager:60,siegeOnager:52,cappedRam:56,siegeRam:52,
 heavyScorp:56,houfniceUpgrade:56,galleon:59,fastFire:59,heavyBatele:62,eliteShrivamsha:52,eliteCaravel:60,
 eliteIbirapema:70,eliteTempleGuard:70,eliteBolas:70,eagleWarrior:70,champiRunner:68,champiWarrior:70,eliteChampi:66,eliteEagle:66,heavyCavArch:57,hoardings:48,arch:54,crane:50,mas:52,slit:45,fw:35,gtow:40,keep:36,navalAtk:55,
 navalHull:57,eliteCgal:54,eliteTurtle:54,eliteLongship:56,chem:58,bombardTower:49,devotion:40,faith:30,heresy:25,
 redemption:45,atonement:40,sanctity:55,fervor:48,blockPrinting:60,illumination:50,theocracy:42,herbalMedicine:36,
 murderHoles:38,
});
function aiTechnologyPriority(k,{civId,atheismPriority=0,arm,armyCounts,smithCounts,vil,bl,my,humanCav,humanRanged,humanSiege,humanInf,humanShips}){
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civId)&&k.startsWith('ror'))return ['rorSmallWalls','rorWatchTower','rorWoodworking','rorGoldMining','rorDomestication'].includes(k)?70:k==='rorUrbanization'?60:65;
 if(civId===59&&TE[k]?.siteDoctrine)return 72;
 if(typeof isClassicalCivilization==='function'&&isClassicalCivilization(civId)&&(TE[k]?.fortifiedOutpost||TE[k]?.fortEmplacement))return 65;
 if(civId===56&&TE[k]?.townRole){const used=(bl||[]).some(b=>b.k==='tc'&&b.classicalTownRole===TE[k].townRole);return (k==='persEconomicTown'?68:k==='persMilitaryTown'?58:48)-(used?30:0)}
 if(civId===57&&TE[k]?.policy)return k==='athEconomicPolicy'?70:k==='athNavalPolicy'&&humanShips?.length?72:35;
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(civId))&&(/^chron/.test(k)||k==='eliteHoplite'))return arm?.length>=4?65:0;
 // Unit policy can also be evaluated without a booted civilization roster.
 const eliteCiv=typeof CIV==='undefined'?null:CIV.find(c=>c.elite?.k===k);
 const secondCiv=typeof CIV==='undefined'?null:CIV.find(c=>c.ut2?.k===k);
 let score=AI_BASE_RESEARCH_PRIORITY[k]||((eliteCiv||secondCiv)?52:20);
 if(k==='townWatch')score+=12;
 if(k==='townPatrol')score+=8;
 if(['coinage','banking'].includes(k))score+=18;
 if(k==='siegeEngineers'&&arm.some(u=>u.k==='ram'||SIEGE_ENGINEER_RANGED.has(u.k)))score+=60;
 if(k==='pike'&&humanCav>=2)score+=90;
 if(k==='halb'&&humanCav>=2)score+=85;
 const smithDemand=smithCounts?aiBlacksmithDemand(k,smithCounts):null;
 if(smithDemand===0)return 0;
 const counts=smithDemand===null?(armyCounts??aiResearchArmyCounts(arm)):smithCounts;
 const {ownInf,ownCav}=counts;
 const ownRanged=smithDemand!==null&&['atkR','bodkin','atkR2'].includes(k)?counts.arrows:counts.ownRanged;
 const melee=smithDemand===null?ownInf+ownCav:counts.melee;
 const ownMounted=k==='husb'||k==='blood'?arm.filter(u=>isMountedUnit(u.k)).length:ownCav;
 if(k==='husb'&&ownMounted>=3)score+=22;
 if(k==='blood'&&ownMounted>=3)score+=26;
 if(k==='squires'&&ownInf>=3)score+=22;
 if(k==='arson'&&ownInf>=4)score+=18;
 if((k==='elsk'||k==='imperialSkirmisher')&&humanRanged>=4)score+=60;
 /* Avoid spending scarce resources on upgrades for unit classes not yet fielded. */
 if(k==='husb'&&ownMounted<2)score-=24;
 if(k==='blood'&&ownMounted<2)score-=26;
 if(k==='squires'&&ownInf<2)score-=24;
 if(k==='arson'&&ownInf<3)score-=24;
 if(k==='armR'&&ownRanged<2)score-=28;
 if((k==='armR2'||k==='armR3')&&ownRanged<2)score-=28;
 if(k==='armI'&&ownInf<2)score-=28;
 if((k==='armI2'||k==='armI3')&&ownInf<2)score-=28;
 if(k==='armC'&&ownCav<2)score-=28;
 if((k==='armC2'||k==='armC3')&&ownCav<2)score-=28;
 if(['forging','ironCasting'].includes(k)&&melee<2)score-=20;
 if(k==='blastFurnace'&&melee<2)score-=28;
 if(['atkR','bodkin','atkR2','ballistics'].includes(k)&&ownRanged<2)score-=20;
 if(k==='atkR2'&&ownRanged<2)score-=28;
 /* Armour research should protect the army we actually field, not just react to the enemy's composition. */
 if(k==='armR'&&ownRanged>=3)score+=32;
 if((k==='armR2'||k==='armR3')&&ownRanged>=3)score+=32;
 if(k==='armI'&&ownInf>=3)score+=30;
 if((k==='armI2'||k==='armI3')&&ownInf>=3)score+=30;
 if(k==='armC'&&ownCav>=3)score+=32;
 if((k==='armC2'||k==='armC3')&&ownCav>=3)score+=32;
 if(k==='armI'&&humanRanged>=3)score+=12;
 if((k==='armI2'||k==='armI3')&&humanRanged>=3)score+=12;
 if(k==='armR'&&humanInf>=4)score+=10;
 if((k==='armR2'||k==='armR3')&&humanInf>=4)score+=10;
 if((k==='twohand'||k==='champ')&&humanInf>=3)score+=22;
 if(k==='hoardings'||k==='ut42'){
  const sites=bl.filter(b=>b.done&&b.hp>0&&(k==='hoardings'?b.k==='castle':['tw','cs','tca'].includes(B[b.k]?.atk)));
  if(!sites.length)return 0;
  const threatened=humanSiege>0||sites.some(b=>b.hp<b.mh);
  return score+Math.min(20,sites.length*5)+(threatened?25:0);
 }
 if(k==='ut38p'){
  // Mahayana affects population across the economy, regardless of Ratha count.
  const users=vil.length+my.filter(u=>u.k==='mon'&&u.hp>0).length;
  return users<10?0:Math.min(110,30+2*users);
 }
 if(k==='cons'&&arm.length>=8)score+=24;
 if(k==='ut0'||k==='ut39'||k==='cons'){
  let sites=0,orders=0;
  for(const b of bl){
   if(!b.done||!(b.hp>0)||!MILITARY_PRODUCTION_BUILDINGS.has(b.k))continue;
   if(k==='ut0'&&b.k!=='stable')continue;
   if(k==='ut39'&&!B[b.k]?.tr?.some(id=>U[id]?.cost?.f))continue;
   sites++;
   if(Array.isArray(b.q))for(const q of b.q){
    if(!q||!U[q.k]||['vil','cart','fish','trn','cog'].includes(q.k))continue;
    if(k!=='ut39'||U[q.k].cost?.f)orders++;
   }
  }
  if(k==='cons')return Math.min(95,score+Math.min(30,orders*10));
  // Orders signal sustained demand. Discounts apply to future purchases only.
  if(!sites)return 0;
  return 35+Math.min(30,sites*10)+Math.min(50,orders*15);
 }
 if(['forging','ironCasting','blastFurnace'].includes(k)&&melee>=4)score+=24;
 if(['atkR','bodkin','atkR2'].includes(k)&&ownRanged>=4)score+=24;
 if((k==='pala'||k==='savar')&&arm.filter(u=>u.k==='knight').length>=4)score+=32;
 if(k==='wingedHussar'||k==='huss'&&arm.filter(u=>u.k==='scout').length>=4)score+=32;
 if(AI_WORKSHOP_LINES.has(k)){
  const n=aiWorkshopRecipients(k,my,bl);
  if(!n)return 0;
  if(k==='houfniceUpgrade')return score+(n>=3?56:18);
  if(k==='siegeup')return score+Math.min(n*6,30)+(humanSiege>=1?42:0);
  if(k==='heavyScorp')return score+Math.min(n*8,40)+(humanInf>=5?25:0);
  const ram=AI_WORKSHOP_LINES.get(k)==='ram';
  return score+(n>=3?(ram?40:45):(ram?12:15))+(humanSiege>=2?15:0);
 }
 // Hunnic cavalry investments are worthwhile once relevant forces or
 // completed production sites exist, rather than from a bare civ ID.
 if(k==='ut17'){
  const stables=bl.filter(b=>b.k==='stable'&&b.done&&b.hp>0).length;
  return stables>=2?95:stables?65:0;
 }
 if(k==='ut26'){
  // Circumnavigation accelerates shipbuilding, including orders already under way.
  let ships=my.filter(u=>!u.ld&&u.hp>0&&U[u.k]?.sh).length;
  for(const b of bl)if(b.k==='dock'&&b.done&&b.hp>0&&Array.isArray(b.q))
   ships+=b.q.filter(order=>U[order?.k]?.sh).length;
  if(!ships)return 0;
  score+=ships>=3?65:28;
 }

 if(k==='caravan')score+=20*my.filter(u=>(u.k==='cart'||u.k==='cog')&&u.hp>0&&!u.ld&&u.tradeDestKey&&!u.tradePaused).length;
 if(AI_UNIVERSITY_DEFENCES.has(k)){
  const sites=aiUniversityDefences(k,bl,humanShips);
  if(!sites.length)return 0;
  const threatened=sites.some(b=>b.hp<b.mh)||humanSiege>0;
  return score+Math.min(30,sites.length*10)+(threatened?30:0)+(k==='heatedShot'?50:0);
 }
 if(['demolitionShip','heavyDemolition'].includes(k)&&humanShips.length)score+=55;
 if(k==='navalHull'&&humanShips.length)score+=95;
 if(['siphons','incendiaries'].includes(k))score+=my.filter(u=>u.hp>0&&!u.ld&&u.k==='fire').length*12+(humanShips.length?45:0);
 if(k==='shipwright')score+=Math.min(60,my.filter(u=>u.hp>0&&!u.ld&&U[u.k]?.sh).length*9);
 if(['careening','dryDock','clinkerConstruction','carvelHull'].includes(k)&&humanShips.length)score+=55;
 if(k==='navalAtk'&&humanShips.length)score+=105;
 if(AI_DOCK_LINES.has(k)){
  const n=aiDockRecipients(k,my,bl);
  if(k==='fishingLines'||k==='gillnets')return score+15*n;
  if(['demolitionShip','heavyDemolition'].includes(k))return score;
  score+=n>=2?60:n?12:-48;
 }
 if(AI_STABLE_LINES.has(k)){
  const [kind,minimum]=AI_STABLE_LINES.get(k);
  const count=aiStableRecipients(k,arm,bl);
  if(count<minimum)return 0;
  const counter=kind==='camel'&&humanCav>=3?20:0;
  return score+Math.min(40,count*8)+counter;
 }
 if(k==='eliteSteppe'){
  // Match the four-rider investment threshold for Paladin and Hussar.
  const riders=my.filter(u=>u.k==='steppe'&&u.hp>0&&!u.ld).length;
  const paid=aiQueuedUnits(bl.filter(b=>b.k==='stable'&&b.done),'steppe');
  return riders+paid>=4?85+5*Math.min(riders+paid-4,5):0;
 }
 if(k==='ut2'){
  // Nomads protects completed Houses against future losses only.
  const houses=bl.filter(b=>b.k==='house'&&b.done&&b.hp>0);
  if(houses.some(b=>b.hp<b.mh))return 95;
  return houses.length>=4?30+5*Math.min(houses.length,10):0;
 }
 if(k==='ut33p')return 160;
 if(k==='ut33')return 15+10*Math.min(10,vil.filter(u=>u.hp>0&&!u.ld&&u.tg?.fm).length);
 if(k==='ut32'){
  const centres=bl.filter(b=>b.k==='tc'&&b.done&&b.hp>0);
  return centres.some(b=>b.hp<b.mh*.8)?95:25+15*centres.length;
 }
 if(k==='ut44')return bl.some(b=>b.k==='dock'&&b.done&&b.hp>0)?75:0;
 if(k==='ut43')return 35+25*bl.filter(b=>b.k==='castle'&&b.done&&b.hp>0).length;
 if(k==='ut31p')return 35+25*bl.filter(b=>b.k==='castle'&&b.done&&b.hp>0&&(b.mercKipchakClaims||0)<5).length;
 if(k==='ut28p'){
  const cutters=vil.filter(u=>u.o==='g'&&u.ct==='w'&&u.hp>0&&!u.ld).length;
  return 15+Math.min(10,cutters)*9;
 }
 if(k==='ut30p'){
  const trebs=my.filter(u=>u.k==='treb'&&u.hp>0&&!u.ld).length+aiQueuedUnits(bl,'treb');
  return trebs?85+Math.min(trebs,3)*10:35;
 }
 // Grand Trunk Road rewards existing gold income and recent market use.
 if(k==='ut13p'){
  const miners=vil.filter(u=>u.hp>0&&!u.ld&&u.o==='g'&&u.ct==='g').length;
  const traders=my.filter(u=>u.hp>0&&!u.ld&&(u.k==='cart'||u.k==='cog')&&u.tradeDestKey&&!u.tradePaused).length;
  const relics=S.rel.filter(r=>r.m?.done&&r.m.hp>0&&bl.includes(r.m)).length;
  const trading=bl.some(b=>b.k==='market'&&b.done&&b.hp>0&&S.t-(S.ai?.[b.t]?.lastMarketTrade??-Infinity)<=120);
  if(miners<3&&!traders&&!relics&&!trading)return 0;
  return 65+Math.min(40,miners*3+(traders+relics)*8+(trading?10:0));
 }
 // Detinets changes repair and future construction bills, not existing HP.
 if(k==='ut16'){
  const forts=bl.filter(b=>b.done&&b.hp>0&&(b.k==='castle'||b.k==='tower'));
  if(!vil.length||!forts.length)return 0;
  if(forts.some(b=>b.hp<b.mh))return 95;
  return vil.length>=12&&bl.filter(b=>b.k==='tower').length<PERS[aip].tw?55:0;
 }
 // A threatened defence takes precedence
 // over field upgrades. Two eligible buildings justify a peacetime investment.
 if(AI_DEFENSIVE_TECHS.has(k)){
  const protects=AI_DEFENSIVE_TECHS.get(k);
  const defences=bl.filter(b=>b.done&&b.hp>0&&protects(b.k));
  if(!defences.length)return 0;
  if(humanSiege>0||defences.some(b=>b.hp<b.mh))return 135;
  // Tigui and Eupseong can protect even a single working site.
  if(k==='ut23'||k==='ut24p')return 45+Math.min(defences.length,3)*15;
  return defences.length>=2?70:0;
 }
 // Count the same unit classes as the combat and health effects, including paid orders.
 if(aiArmyDependentCastleTech(k)){
  const benefits=AI_CASTLE_RECIPIENTS.get(k);
  let count=my.filter(u=>u.hp>0&&!u.ld&&benefits(u.k,u)).length;
  for(const b of bl)if(b.done&&b.hp>0&&Array.isArray(b.q)){
   for(const order of b.q)if(order&&benefits(order.k,order))count++;
  }
  if(k==='eagleWarrior'||k==='eliteEagle')return count?score+Math.min(count*5,25)+(humanRanged>=3?25:0):0;
  if(k==='xbow'||k==='arb')return count?score+(count>=4?26:0):0;
  if(k==='elsk'||k==='imperialSkirmisher')return count?score:0;
  if(k==='thumb')return count>=2?score+Math.min(count*5,25):0;
  if(k==='parthianTactics')return count>=2?65+Math.min(count*5,25)+(humanRanged>=3?20:0):0;
  if(k==='heavyCavArch')return count>=3?score+(civId===17?60:45):0;
  if(k==='gambesons')return count>=2?55+Math.min(25,count*5)+(humanRanged>=3?30:0):0;
  if(k==='ut1')count+=bl.filter(b=>b.done&&b.hp>0&&B[b.k]?.atk==='tw').length;
  if(k==='ut26p'||k==='ut9p')count+=bl.filter(b=>b.done&&b.hp>0&&B[b.k]?.atk&&benefits(B[b.k].atk)).length;
  if(k==='ut3')count+=bl.filter(b=>b.done&&b.hp>0&&B[b.k]?.atk==='bta').length;
  // Commit to heavy cavalry before buying either expensive upgrade.
  // Prefer trample against massed infantry, otherwise improve survivability.
  if(k==='ut3p'||k==='eliteCataphract'){
   if(count<3)return 0;
   const priority=k==='eliteCataphract'?100:humanInf>=4?115:85;
   return priority+5*Math.min(count-3,5);
  }
  // Kamandaran changes future purchases only. Require an active Range and
  // a sustained Archer line before converting its gold expense to wood.
  if(k==='ut4')return count>=4&&bl.some(b=>b.k==='rng'&&b.done&&b.hp>0)?80+Math.min(count,10):0;
  if(k==='ut14')return count>=6?55+Math.min(45,count*2):0;
  if(k==='ut16p'||k==='ut19')return count>=4?70+Math.min(45,count*5):0;
  if(k==='ut19p'&&count&&humanRanged>=3)return 100+Math.min(15,count*5);
  if(k==='cranequins')return count?70+Math.min(count,10)+(humanInf>=4?35:0):0;
  if(eliteCiv||k==='eliteFireLancer'||k==='heavyRocketCart'||k==='eliteGenitour'||k==='eliteVarangian'||k==='heavyMountedXbow')return count>=3?100+Math.min(count,10):0;
  if(k==='ut24')return count>=2?100:count?54:0;
  // Corvinian Army converts the gold cost of future Huszars. Wait for sustained recruitment.
  if(k==='ut25')return count>=3?75+Math.min(count,10):0;
  if(!count)return 0;
  // Prefer counters to the observed army only when someone can use the upgrade.
  const value=45+Math.min(count,5)*15;
  if(k==='ut7'&&humanCav>=2)return value+25;
  if(k==='ut23p'&&humanRanged>=3)return value+25;
  if(k==='ut25p'&&humanInf>=4)return value+25;
  if(k==='ut27'&&humanRanged>=3)return value+35;
  if(k==='ut27p'&&humanRanged>=3)return value+20;
  if(k==='ut28'&&humanCav>=3)return value+20;
  if(k==='ut22'&&humanCav>=2)return value+20;
  if((k==='ut20'||k==='ut21p')&&humanRanged>=3)return value+25;
  if(k==='ut20p'&&humanSiege>=1)return value+25;
  if((k==='ut21'||k==='ut22p')&&humanInf>=4)return value+25;
  return value;
 }
 if(k==='ut15'){
  const n=my.filter(u=>(u.k==='cart'||u.k==='cog')&&!u.ld&&u.hp>0).length;
  score+=n>=3?55:n?18:-35;
 }
 // Anarchy opens a counter to ranged armies. Perfusion speeds every Barracks queue.
 if(k==='ut18'||k==='ut18p'){
  const halls=bl.filter(aiWorkingBarracks);
  if(!halls.length)return 0;
  if(k==='ut18'){
   if(humanRanged>=3)return 115;
   return halls.length>=2||my.some(u=>u.k==='huskarl'&&u.hp>0&&!u.ld)?70:0;
  }
  if(halls.some(b=>Array.isArray(b.q)&&b.q.some(order=>INFARM.has(order?.k))))return 100;
  return halls.length>=2&&ownInf>=4?65:0;
 }
 if(k==='ut17p')return atheismPriority;
 if(secondCiv){const n=my.filter(u=>u.k===secondCiv.uu&&!u.ld&&u.hp>0).length;score+=n>=3?40:n?14:-30;}
 if(k==='chem'&&my.some(u=>['gal','fire','cgal'].includes(u.k)))score+=16;
 if(k==='atkR'&&humanRanged>=4)score+=18;
 if(k==='loom'&&vil.length>=5)score+=16;
 if(k==='wheel'&&vil.length>=8)score+=18;
 if(k==='handcart'&&vil.length>=12)score+=20;
 if(k==='gath'&&vil.length>=8)score+=15;
 if(k==='axe'&&vil.length>=4)score+=12;
 if(k==='carry'&&vil.length>=12)score+=12;
 if(k==='mas'&&bl.some(b=>b.k==='tc'&&b.hp<b.mh*.8))score+=15;
 // These two existing Bohemian researches also benefit workers. An active
 // economy can justify them even without a Monk army; other Monastery
 // research and small economies retain the normal composition penalty.
 const workerResearch=civId===36&&vil.length>=8&&(k==='sanctity'||k==='fervor');
 if(!workerResearch&&['sanctity','fervor','redemption','atonement','blockPrinting','illumination','theocracy'].includes(k)){
  const priests=k==='sanctity'||k==='fervor';
  const sites=bl.filter(b=>b.done&&(b.k==='monastery'||b.k==='fchurch'));
  const monks=my.filter(u=>u.hp>0&&!u.ld&&(u.k==='mon'||u.k==='missionary'||priests&&u.k==='warpriest')).length+
   aiQueuedUnits(sites,'mon')+aiQueuedUnits(sites,'missionary')+(priests?aiQueuedUnits(sites.filter(b=>b.k==='fchurch'),'warpriest'):0);
  if(k==='theocracy'&&monks<2)return 0;
  if(monks<2)score-=35;
  if(monks&&k==='redemption'&&humanSiege>0)score+=40;
 }
 return score
}


/* Seven AI personality presets, display labels and seeded army composition.
 * Keep all existing weights and weighted-selection random draws unchanged. */
const PERS=[{v:1,g:1,n:1,r:1,tw:2,wl:56},{v:.85,g:.7,n:.8,r:.8,tw:2,wl:20,cv:1},{v:1,g:1.3,n:1.1,r:1.2,tw:4,wl:80,rg:1},{v:1.3,g:1.5,n:1.2,r:1.4,tw:2,wl:56},{v:.8,g:.45,n:.55,r:1,tw:1,wl:0},{v:1.1,g:1.8,n:1.4,r:1.6,tw:6,wl:110,rg:1},{v:1,g:1.1,n:.9,r:.35,tw:2,wl:12,cv:1}];
const AIPN=['Balanced','Aggressive','Defensive','Economic','Rush','Turtle','Raider'],AIPD=['Even mix of economy and army.','Attacks earlier, favours melee and cavalry.','Builds towers and walls; strong defenders.','Big economy; attacks late with large armies.','Early small attack on a thin economy.','Heavy walls and towers; a very late, big attack.','Frequent cavalry and archer raids.'];
// Direct siege attackers get fortification orders and stay out of mobile escort duty.
const AI_ASSAULT_SIEGE=new Set(['ram','mang','scor','treb','bomb','rocketCart']);
const CATU={fireArcher:'rng',jian:'inf',sunJian:'cav',tigerCav:'cav',caoCao:'cav',xianbei:'rng',whiteFeather:'inf',liuBei:'inf',heiGuang:'cav',warChariot:'sg',tractionTreb:'sg',liaoDao:'inf',mountedTreb:'sg',ironPagoda:'cav',grenadier:'rng',louChuan:'sg',jarl:'cav',hearth:'inf',jomsviking:'inf',blackwood:'rng',ibirapema:'inf',guecha:'rng',templeGuard:'inf',catapultGalleon:'sg',kona:'cav',bolas:'rng',eagleScout:'inf',champi:'inf',fireLancer:'inf',rocketCart:'sg',genitour:'rng',camelArcher:'rng',mountedXbow:'rng',ratha:'rng',rathaM:'cav',shrivamsha:'cav',centurion:'cav',monaspa:'cav',composite:'rng',winged:'cav',dromon:'sg',condottiero:'inf',ghulam:'inf',leitis:'cav',coust:'cav',flemish:'inf',konnik:'cav',footkonnik:'inf',keshik:'cav',kipchak:'rng',steppe:'cav',flamecamel:'cav',petard:'sg',slinger:'rng',orgun:'sg',caravel:'sg',arambai:'rng',rattan:'rng',batele:'cav',eagle:'inf',cavarch:'rng',turtle:'sg',scout:'cav',knight:'cav',camel:'cav',mgd:'cav',cata:'cav',mamel:'cav',ele:'cav',eled:'cav',arc:'rng',xbow:'rng',lbow:'rng',skirm:'rng',hcan:'rng',jan:'rng',chuko:'rng',axe:'rng',boyar:'cav',tarkan:'cav',huszar:'cav',wagon:'cav',conq:'rng',genoa:'rng',plumed:'rng',gbeto:'rng',ram:'sg',mang:'sg',scor:'sg',treb:'sg',bomb:'sg'},PW=[{},{cav:1.6,inf:1.4,rng:.8},{rng:1.5,inf:1.2,cav:.6,sg:.7},{sg:1.2},{inf:1.8,cav:1,rng:.6,sg:.3},{rng:1.6,cav:.5,sg:.8},{cav:2.2,rng:1.2,inf:.5,sg:.6}];
function pickW(o){const w=o.map(k=>PW[aip][CATU[k]||'inf']||1),t=w.reduce((a,b)=>a+b,0);let r=S.r()*t;for(let i=0;i<o.length;i++){r-=w[i];if(r<=0)return o[i]}return o[o.length-1]}
