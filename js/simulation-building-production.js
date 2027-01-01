/* Building spawn positions and training-rate policy; unchanged classic-script declarations extracted from simulation.js. */
function spawnPos(b,excluded=null){const occupied=new Set();if(excluded)occupied.add(Math.floor(excluded[1])*W+Math.floor(excluded[0]));for(const u of S.us)if(u.hp>0&&!u.ld&&Number.isFinite(u.x)&&Number.isFinite(u.y)){const x=Math.floor(u.x),y=Math.floor(u.y);if(Math.abs(u.x-(x+.5))<.35&&Math.abs(u.y-(y+.5))<.35)occupied.add(y*W+x)}for(let i=-1;i<=b.s;i++)for(const[x,y]of[[b.x+i,b.y-1],[b.x+i,b.y+b.s],[b.x-1,b.y+i],[b.x+b.s,b.y+i]]){if(x<0||y<0||x>=W||y>=H)continue;const ix=y*W+x;if(!(b.k==='dock'?(S.wt[ix]===1||S.wt[ix]===2)&&!S.nd[ix]:!S.g[ix]&&S.wt[ix]!==1&&!S.nd[ix]))continue;if(occupied.has(ix))continue;return[x+.5,y+.5]}return null}
const MILITARY_PRODUCTION_BUILDINGS=new Set(['bar','rng','stable','siege','castle','krepost','monastery','fchurch','dock']);
/* Faction team bonuses are defined with CIV, not duplicated in the simulation.
 * Apply each allied civilization once, even when several allies choose it.
 * Resolve on every queue tick so diplomacy changes and restored saves agree. */
function civilizationTeamWorkRate(b,kind='train',researchKey=null,world=S){
 if(!world||!Array.isArray(world.civ)||!Number.isInteger(b?.t)||b.t<0||b.t>=world.civ.length||typeof alliedCivilizationIds!=='function')return 1;
 let rate=1;
 for(const id of alliedCivilizationIds(b.t,world)){
  const civ=CIV[id];
  if(!civ)continue;
  // One researched Kasbah suffices, even when multiple allies are Berbers.
  if(id===43&&b.k==='castle'&&world.civ.some((source,t)=>source===43&&
    (t===b.t||world.dip?.[b.t]?.[t]==='ally')&&world.tech?.[t]?.ut43))
   rate*=TE.ut43.castleWorkRate;
  const buildingRate=civ.teamWork?.[b.k];
  if(Number.isFinite(buildingRate)&&buildingRate>0)rate*=buildingRate;
  if(kind==='research'&&b.k==='dock'&&id===57)rate*=civ.teamEconomic.navalResearch;
  if(kind==='research'&&researchKey!=='age'&&Number.isFinite(civ.teamResearch)&&civ.teamResearch>0)
   rate*=civ.teamResearch;
 }
 return rate;
}
// Own research affects both training and research, without leaking to allies.
function civilizationOwnWorkRate(b,world=S){
 if(world.civ?.[b?.t]===4&&(b.k==='tc'||b.k==='dock')){
  const age=world.age?.[b.t];
  return Number.isInteger(age)&&age>=0&&age<=3?[1.05,1.10,1.15,1.20][age]:1;
 }
 return b?.k==='stable'&&world.civ?.[b.t]===0&&world.tech?.[b.t]?.ut0?1.4:1;
}
// Preview and live queues use the same modifiers, including changes in diplomacy.
function buildingResearchRate(b,key,world=S){
 const personal=(typeof civilizationResearchRate==='function'?civilizationResearchRate(b,key,world.civ):1)*civilizationOwnWorkRate(b,world);
 const barracks=b.k==='bar'&&world.tech[b.t]?.perfusion?2:1;
 return personal*barracks*civilizationTeamWorkRate(b,'research',key,world);
}
function trainRate(b,k,world=S){
 const tech=world.tech[b.t]||{};
 const military=(MILITARY_PRODUCTION_BUILDINGS.has(b.k)||b.k==='monastery'&&k==='templeGuard')&&!['vil','cart','fish','trn','cog'].includes(k);
 const conscription=tech.cons&&military?4/3:1;
 const aztec=world.civ?.[b.t]===19&&military&&k!=='mon'?1.15:1;
 const cuman=world.civ?.[b.t]===31&&tech.ut31&&['scout','cavarch','steppe'].includes(k)?2:1;
 const allyGurjara=typeof alliedCivilizationIds==='function'&&alliedCivilizationIds(b.t,world).includes(39);
 const gurjara=allyGurjara?(CAMEL_HEALTH_KINDS.has(k)?CIV[39].teamTraining.camel:ELEPHANT_UNITS.has(k)?CIV[39].teamTraining.elephant:1):1;
 const roman=world.civ?.[b.t]===40&&tech.ut40p&&COMITATENSES_UNITS.has(k)?TE.ut40p.trainingRate:1;
 const shipwright=tech.shipwright&&b.k==='dock'&&typeof navalUniversityTechActive==='function'&&U[k]?.sh&&navalUniversityTechActive(b.t,'shipwright',world)?1.5:1;
 const circumnavigation=tech.circumnavigation&&hasCircumnavigation(b.t,world)&&U[k]?.sh?4/3:1;
 const mountedArcher=typeof MOUNTED_ARCHER_KINDS!=='undefined'&&MOUNTED_ARCHER_KINDS.has(k)&&typeof civilizationTeamBonusFactor==='function'?
  civilizationTeamBonusFactor(b.t,'mountedArcherTraining',world):1;
 const gunpowder=typeof GUNPOWDER_UNITS!=='undefined'&&GUNPOWDER_UNITS.has(k)&&typeof civilizationTeamBonusFactor==='function'?
  civilizationTeamBonusFactor(b.t,'gunpowderTraining',world):1;
 const policy=world.civ?.[b.t]===57&&typeof classicalPolicy==='function'?classicalPolicy(b.t,world):null,classicalRate=policy==='naval'&&U[k]?.sh?1.2:policy==='military'&&U[k]?.dmg>3&&U[k]?.rng<2&&!U[k]?.sh?1.2:world.civ?.[b.t]===58&&tech.chronHelot&&['spear','skirm','vil'].includes(k)?1.2:world.civ?.[b.t]===58&&tech.chronPelLeague&&U[k]?.sh&&U[k]?.dmg>0?1.2:1;
 return (typeof isRomeCivilization==='function'&&isRomeCivilization(world.civ?.[b.t])&&U[k]?.dmg>3?romeFactor(b.t,'train',world):1)*classicalRate*(world.civ?.[b.t]===59&&b.classicalDoctrine?(tech.chronVeteranChiliarchs?1.2:1.15):1)*(military&&world.civ?.[b.t]===56&&typeof classicalTownAura==='function'&&classicalTownAura(b.t,b.x+b.s/2,b.y+b.s/2,'military',world)?1.2:1)*civilizationOwnWorkRate(b,world)*(world.civ?.[b.t]===52&&['scout','spear','skirm'].includes(k)?1.15:1)*(world.civ?.[b.t]===49&&tech.ut49&&k==='mon'?4/3:1)*(world.civ?.[b.t]===46&&tech.ut46p&&k==='slinger'?1.5:1)*shipwright*circumnavigation*roman*conscription*aztec*cuman*mountedArcher*gunpowder*(b.k==='bar'&&tech.perfusion?2:1)*
   gurjara*civilizationTeamWorkRate(b,'train',k,world)}

/* Shared rally dispatch for newly trained workers, merchants and military.
 * Resource work and explicit trade keep their normal route/retry policies. */
function applyProductionRally(u,rally,producer=null){
 if(!rally)return;
 if(u.k==='vil')u.autoWorker=0;
 u.o='i';u.p=[];u.tg=null;u.ct=null;u.ret=0;
 const merchant=u.k==='cart'||u.k==='cog';
 if(merchant&&assignTradeRoute(u,rally.t,producer))return;
 if(rally.merchantOnly){
  if(merchant)u.tradePaused=true;
  return;
 }
 const n=rally.t,worker=n&&canGatherResource(u.k,n);
 if(worker&&['w','f','g','s'].includes(n.k)&&knownResource(u,n)&&
   (!n.fm||n.t===u.t)&&(!n.trap||n.t===u.t)){
  if(n.amt>0&&S.nd[n.y*W+n.x]===n&&resourceHasWorksite(u,n)){
   u.o='g';u.tg=n;u.ct=n.k;return;
  }
  const sight=S.humanTeams?.includes(u.t)?globalThis.CK_GAME_COMMANDS?.visibility(S,u.t,W,H):u.t===0?S.ex:null;
  if(sight){
   const alt=nearbyResourceOrder(u,n,sight);
   if(alt){orderResourceWork(u,alt.n,alt.route);return}
  }
 }
 const route=path(u,gp(rally.x,rally.y,1.5));
 if(route){u.o='m';u.p=route;if(merchant){u.tradePaused=false;u.manualTradeMove=true}}
 else if(merchant)u.tradePaused=true;
}

/* Construction placement and occupied-ground protection. */
function okPlace(t,k,x,y){if(!S||!B[k]||!Number.isInteger(t)||!S.tech[t]||!Number.isInteger(x)||!Number.isInteger(y))return false;if(vm===6&&k==='tc')return false;
if(k==='tc'&&typeof cumanFeudalTownCentreLimit==='function'&&cumanFeudalTownCentreLimit(t))return false;
if(B[k].tech&&!S.tech[t][B[k].tech])return false;
if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&['wall','gate','tower'].includes(k)&&!S.tech[t][k==='tower'?'rorWatchTower':'rorSmallWalls'])return false;
if(typeof civilizationBuildingAllowed==='function'&&!civilizationBuildingAllowed(k,t))return false;
if(B[k].pop&&popOf(t)+B[k].pop>capOf(t))return false;
// Footprint ends are exclusive. A wall can close the last tile on any side.
const s=B[k].s;
if(!Number.isInteger(s)||s<1||x<0||y<0||x+s>W||y+s>H)return false;
// A solid foundation or farm would strand any unit already on these tiles:
// pathfinding and movement correctly reject a blocked starting tile.
for(const u of S.us||[])if(u&&u.hp>0&&!u.ld&&u.x>=x&&u.x<x+s&&u.y>=y&&u.y<y+s)return false;
for(let j=0;j<s;j++)for(let i=0;i<s;i++){const n=(y+j)*W+x+i;if(S.g[n]||S.wt[n]||(t===0&&!S.ex[n]))return false}if(B[k].wat){let w=0;for(let j=-1;j<=s;j++)for(let i=-1;i<=s;i++){const X2=x+i,Y2=y+j;if((i<0||j<0||i>=s||j>=s)&&X2>=0&&Y2>=0&&X2<W&&Y2<H&&S.wt[Y2*W+X2]&&!S.nd[Y2*W+X2])w++}if(!w)return false}return true}
