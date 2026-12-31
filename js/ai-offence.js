/* Crown & Kingdoms — offensive formation, raid and assault policies.
 * Loaded after ai-policy.js and before ai.js; shares existing global helpers.
 */
function aiPetardWall(team,building){
 return building?.hp>0&&PETARD_FORTIFICATION_BONUS[building.k]===900&&isHostile(team,building.t);
}
function aiPetardTarget(unit,known,fallback){
 const walls=[...(known||[])].filter(b=>aiPetardWall(unit.t,b))
  .sort((a,b)=>d2(unit.x,unit.y,a)-d2(unit.x,unit.y,b));
 return walls.slice(0,8).find(b=>path(unit,goalNear(b,U.petard.rng)))||fallback;
}
// Siege should neutralise reachable fortifications before ordinary town centres.
function aiSiegeTarget(leader,buildings,fallback){
 if(!leader)return fallback;
 const priority={castle:0,tower:1,tc:2};
 const choices=buildings.filter(b=>b&&b.done&&b.hp>0&&isHostile(leader.t,b.t)&&Object.prototype.hasOwnProperty.call(priority,b.k))
  .map(b=>{const dx=b.x+b.s/2-leader.x,dy=b.y+b.s/2-leader.y;return {b,d:dx*dx+dy*dy}})
  .sort((a,b)=>priority[a.b.k]-priority[b.b.k]||a.d-b.d);
 for(let i=0;i<Math.min(12,choices.length);i++)if(path(leader,goalNear(choices[i].b,2)))return choices[i].b;
 return fallback;
}
// The first Feudal push can be a smaller skirmish. Using the full
// late-game difficulty wave size before the first raid stalls real AI games
// when villagers gather at DE reference speeds. Later waves are unchanged.
function aiOpeningWaveNeed(base,age,wave){return age===1&&wave===0?Math.max(6,Math.ceil(base*.7)):base}
// After an opening attack breaks off to fight enemy villagers, survivors must
// resume attacking a live objective rather than idling with A.on still true.
// One bounded route check per reachable objective and soldier every ten seconds.
function aiResumeIdleWave(t,A){
 if(!A?.on||A.stg||!Array.isArray(A.wu)||S.t<(A.nextWaveObjectiveAt||0))return 0;
 A.nextWaveObjectiveAt=S.t+10;
 const candidates=S.bs.filter(b=>b&&b.hp>0&&isHostile(t,b.t)).sort((a,b)=>Number(b.k==='tc')-Number(a.k==='tc'));
 if(!candidates.length)return 0;
 let retasked=0;
 for(const u of A.wu){
  if(!u||u.hp<=0||u.ld||u.retreating||u.o!=='i'||!U[u.k]||U[u.k].dmg<=0)continue;
  const breaching=u.k==='petard'?aiPetardTarget(u,A.kn,null):null;
  for(const target of breaching?[breaching,...candidates.slice(0,3)]:candidates.slice(0,3)){
   const route=path(u,goalNear(target,1));
   if(!route||!route.length&&u.k!=='petard')continue;
   u.o='a';u.tg=target;u.p=route;u.rp=1;retasked++;break;
  }
 }
 return retasked;
}

/* Load nearby escorts while a wave stages for an attack on a fortification. */
function aiBoardRamEscorts(A){
 const target=A.stg?.siegeT;
 if(!target||target.hp<=0||!['palisade','wall','gate','tower','castle','krepost'].includes(target.k)||
  (A.wu?.length||0)<8)return;
 const ram=A.wu.find(u=>u.k==='ram'&&u.hp>0&&!u.ld&&!u.retreating&&
  (u.o==='i'||u.o==='m')&&!(u.cg?.length)&&!A.wu.some(escort=>escort.o==='B'&&escort.tg===u));
 if(!ram)return;
 const crew=A.wu.filter(u=>INFARM.has(u.k)&&siegeCanBoard(ram,u)&&!u.retreating&&
  (u.o==='i'||u.o==='m')&&d2(u.x,u.y,ram)<=1.5).slice(0,2);
 if(crew.length)orderSiegeBoarding(ram,crew);
}

function aiSiegeTowerOrders(team,known,army){
 const tower=army.find(unit=>unit.k==='siegeTower'&&unit.o==='i');
 if(!tower)return;
 const walls=[...(known||[])].filter(wall=>siegeTowerEligibleWall(team,wall));
 if(!walls.length)return;
 if(tower.cg?.length){
  walls.sort((a,b)=>d2(tower.x,tower.y,a)-d2(tower.x,tower.y,b));
  walls.slice(0,4).some(wall=>orderSiegeTowerCrossing(tower,wall));
  return;
 }
 if(army.some(unit=>unit.o==='B'&&unit.tg===tower))return;
 const crew=army.filter(unit=>unit.o==='i'&&INFARM.has(unit.k)&&siegeCanBoard(tower,unit)&&
  d2(unit.x,unit.y,tower)<=5).slice(0,3);
 if(crew.length>=2)orderSiegeBoarding(tower,crew);
}

/* Finish the existing staged-wave march after formation travel, retarget lost
 * structures when reachable, or cancel safely with the original retry delay. */
function aiAdvanceStagedWave(t,A,tc){
 const stage=A.stg;
 if(!stage)return;
 const troops=(A.wu||[]).filter(u=>u&&u.t===t&&u.hp>0&&!u.ld&&u.k!=='mon'&&!u.retreating&&u.k!=='missionary'&&
  u.x>=0&&u.y>=0&&u.x<W&&u.y<H&&(u.o==='i'||u.o==='m'||u.o==='a'));
 if(!A.on||!troops.length){A.stg=null;return}
 const valid=b=>b&&b.hp>0&&(b.k==='hill'||isHostile(t,b.t));
 if(!valid(stage.tg)){
  const next=S.bs.filter(b=>b&&b.hp>0&&isHostile(t,b.t))
   .sort((a,b)=>d2(tc.x,tc.y,a)-d2(tc.x,tc.y,b)).slice(0,16)
   .find(b=>troops.slice(0,3).some(u=>path(u,goalNear(b,2))));
  if(!next){
   for(const u of troops)if(u.o==='m'||u.o==='i'){u.o='i';u.tg=null;u.p=[];u.rp=0}
   A.on=0;A.nx=S.t+90;A.stg=null;
   return;
  }
  stage.tg=stage.siegeT=next;
 }
 // Give the column time to assemble. A distant escort should not stall a
 // formed line, but keep waiting for siege until the existing hard timeout.
 const elapsed=S.t-stage.t;
 const marching=troops.filter(u=>u.o==='m');
 const formed=elapsed>=20&&marching.length*5<=troops.length&&
  !marching.some(u=>AI_ASSAULT_SIEGE.has(u.k));
 if(marching.length&&!formed&&elapsed<=50)return;
 for(const u of troops){
  if(u.o==='a')continue;
  u.o='a';
  u.tg=u.k==='petard'?aiPetardTarget(u,A.kn,stage.tg):
   AI_ASSAULT_SIEGE.has(u.k)&&valid(stage.siegeT)?stage.siegeT:stage.tg;
  u.p=[];
 }
 A.stg=null;
}

/* Preserve bounded worker-site raid launches and disengagement, reusing only
 * confirmed enemy buildings and route-verified live military responders. */
function aiRaidTargets(t,A,tc){
 // Only scout reports can influence route choice, including the danger penalty.
 const known=[...A.kn].filter(b=>b&&b.hp>0&&isHostile(t,b.t)&&Number.isFinite(b.x)&&Number.isFinite(b.y));
 const guards=known.filter(b=>b.done&&['castle','tower','tc'].includes(b.k));
 return known.filter(b=>['lumber','mine','mill','house','market','dock'].includes(b.k))
  .map(b=>{
   const covered=guards.some(g=>Math.hypot(g.x-b.x,g.y-b.y)<=9);
   const score=Math.hypot(b.x-tc.x,b.y-tc.y)+(covered?24:0)+(b.k==='house'?6:0);
   return {b,score};
  }).sort((a,b)=>a.score-b.score).slice(0,7).map(entry=>entry.b);
}
function aiManageEconomicRaids(t,A,arm,tc,diff,aip){
 const available=u=>u&&u.t===t&&u.hp>0&&!u.ld&&!u.retreating&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H;
 if(A.rd){
  const group=A.rd.u.filter(available);
  A.rd.u=group;
  const target=group.find(u=>u.tg&&u.tg.hp>0&&isHostile(t,u.tg.t))?.tg;
  if(group.length>=2&&S.t-A.rd.t<=150&&target){
   // Regroup idle stragglers without overriding combat or defensive orders.
   if(A.kn.has(target))for(const u of group){
    if(u.o==='i'&&path(u,goalNear(target,2))){u.o='a';u.tg=target;u.p=[]}
   }
   return;
  }
  for(const u of group){
   const p=path(u,gp(tc.x+1,tc.y+5,3));
   if(p){u.o='m';u.p=p;u.rp=1;u.tg=null}
  }
  A.rd=null;
  return;
 }
 if(A.on||A.stg||S.age[t]<1||S.t<=Math.max(A.rn||420*PERS[aip].r,[780,570,420,330,260,210][diff]))return;
 const troops=arm.filter(u=>available(u)&&u.o==='i'&&U[u.k]?.dmg>0&&
  (AI_ASSAULT_SIEGE.has(u.k)||['knight','tarkan','camel','camelArcher','mgd','cata','arc','xbow','skirm','lbow','spear','fireLancer','ele','tk','jan','hcan'].includes(u.k))).slice(0,10);
 if(troops.length<4)return;
 const sites=aiRaidTargets(t,A,tc);
 for(const site of sites){
  const group=troops.filter(u=>path(u,goalNear(site,2)));
  if(group.length<4)continue;
  A.rd={u:group,t:S.t};
  A.rn=S.t+[450,330,260,210,170,140][diff]*PERS[aip].r;
  for(const u of group){u.o='a';u.tg=site;u.p=[]}
  return;
 }
 if(sites.length)A.rn=S.t+45;
}

/* Main offensive wave formation and launch. Preserve attack gates, 16-candidate
 * route limit, siege objective, monk support and path-blocked fallback. */
function aiLaunchOffensiveWave(t,A,arm,tc,diff,aip,vm){
const enemyBs=S.bs.filter(b=>isHostile(t,b.t)&&b.hp>0).sort((x,y)=>Math.hypot(x.x-tc.x,x.y-tc.y)-Math.hypot(y.x-tc.x,y.y-tc.y));
 // Keep pressure on a scouted, badly damaged capital. Retain the full base
 // force, route checks and regroup timer, but skip escalation for this push.
 const capital=enemyBs.find(b=>b.k==='tc');
 const pressing=vm===0&&A.wave>0&&capital?.done&&A.kn?.has(capital)&&capital.hp<=capital.mh*.4;
 const need=Math.min(60,Math.round(([12,14,18,22,26,30][diff]+Math.min(pressing?0:A.wave,8)*[2,3,3,4,5,5][diff])*PERS[aip].n));
 const ancientOpening=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t])&&S.age[t]>=1&&A.wave===0;
const waveReady=arm.filter(u=>u.hp>0&&!u.ld&&!u.retreating&&U[u.k]?.dmg>0&&u.o!=='b'&&u.o!=='B'&&u.o!=='G'&&u.o!=='F'&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H&&(!A.rd||!A.rd.u.includes(u)));const launchReady=!A.on&&!A.stg&&(ancientOpening?waveReady.length>=Math.max(5,Math.ceil(need*.45)):waveReady.length>=aiOpeningWaveNeed(need,S.age[t],A.wave))&&waveReady.filter(u=>u.k!=='mon'&&u.k!=='missionary').length>=4&&S.t>=[720,540,360,260,190,150][diff]&&S.t>=(A.nx||0)&&S.t>=(A.targetRetryAt||0);let tgt=null;if(launchReady){if(vm===5)tgt={x:W/2,y:H/2,t:-1,k:'hill',hp:1};else{const preferred=vm===1?enemyBs.filter(b=>b.k==='wonder'&&b.done):[];const candidates=[...preferred,...enemyBs.filter(b=>b.k==='tc'),...enemyBs.filter(b=>b.done),...enemyBs];const leader=waveReady.find(u=>u.k!=='mon'&&u.k!=='missionary'&&!u.sh)||waveReady.find(u=>u.k!=='mon'&&u.k!=='missionary')||waveReady[0];const checked=new Set();for(const candidate of candidates){if(checked.has(candidate))continue;checked.add(candidate);if(path(leader,goalNear(candidate,2))){tgt=candidate;break}if(checked.size>=16)break}}if(!tgt)A.targetRetryAt=S.t+15}if(launchReady&&tgt){A.wave++;A.nx=S.t+(vm===5?[240,200,170,145,125,105][diff]:[420,340,280,230,190,155][diff])*PERS[aip].g;A.wu=waveReady;A.ws=A.wu.length;A.on=1;const sx=vm===5?W/2:tc.x+(tgt.x-tc.x)*.35,sy=vm===5?H/2:tc.y+(tgt.y-tc.y)*.35,sol=A.wu.filter(u=>u.k!=='mon'&&u.k!=='missionary'),slots=formationSlots(sol,sx,sy,1+((S.r()*3)|0)%3);sol.forEach((u,i)=>{const fo=vm===5?[(i%5-2),((Math.floor(i/5)%5)-2)]:slots(i),p=path(u,gp(sx+fo[0],sy+fo[1],1.2));if(p){u.o='m';u.p=p;u.rp=1}else{u.o='a';u.tg=tgt;u.p=[]}});const siegeLeader=sol.find(u=>AI_ASSAULT_SIEGE.has(u.k));const siegeT=aiSiegeTarget(siegeLeader,enemyBs,tgt);A.stg={t:S.t,tg:tgt,siegeT};A.waveProbeAt=0;A.waveProgressAt=S.t;A.waveBestDistance=-1;A.waveTargetHP=-1;A.waveTargetKey='';A.waveRecoveries=0;for(const u of A.wu)if(u.k==='mon'||u.k==='missionary'){const p=path(u,goalNear(tgt,7));if(p){u.o='m';u.p=p}}}
}


/* A marching army can retain a valid attack order even when no route
 * reaches the target. Sample real progress, try a bounded alternative
 * objective, then release the stuck wave rather than retry indefinitely.
 * This never teleports, damages or grants resources to AI units. */
function aiRecoverStalledWave(t,A){
 if(!A?.on||A.stg||!Array.isArray(A.wu)||S.t<(A.waveProbeAt||0))return 0;
 A.waveProbeAt=S.t+12;
 const soldiers=A.wu.filter(u=>u&&u.hp>0&&!u.ld&&!u.retreating&&
  U[u.k]?.dmg>0&&!U[u.k]?.sh&&Number.isFinite(u.x)&&Number.isFinite(u.y));
 if(!soldiers.length)return 0;
 const targets=S.bs.filter(b=>b&&b.hp>0&&b.done&&isHostile(t,b.t));
 if(!targets.length)return 0; // King/Hill modes may have no hostile structure.
 const active=soldiers.find(u=>u.tg&&targets.includes(u.tg));
 const target=active?.tg||targets.find(b=>b.k==='tc')||targets[0];
 const leader=soldiers[0],key=target.netId||'b'+S.bs.indexOf(target);
 const range=target.s||1;
 const distance=Math.min(...soldiers.map(u=>Math.max(0,
  Math.hypot(u.x-(target.x+range/2),u.y-(target.y+range/2))-range/2)));
 if(!Number.isFinite(A.waveProgressAt))A.waveProgressAt=0; // Match the save loader's legacy/unset watchdog default.
 // A retargeted order deliberately resets its distance sample, without
 // granting another retry merely for sampling the new destination.
 if(!Number.isFinite(A.waveBestDistance)||A.waveBestDistance<0){
  // Record the newly issued objective, but do not restart the stall clock:
  // oscillating between structures must never create an endless attack.
  A.waveTargetKey=key;A.waveTargetHP=target.hp;A.waveBestDistance=distance;
  return 0;
 }
 const started=A.waveProgressAt;
 const changedTarget=A.waveTargetKey!==key;
 const damaged=!changedTarget&&target.hp<(Number.isFinite(A.waveTargetHP)?A.waveTargetHP:Infinity)-.01;
 const advanced=!changedTarget&&distance<(Number.isFinite(A.waveBestDistance)&&A.waveBestDistance>=0?A.waveBestDistance:Infinity)-1;
 if(changedTarget){
  // Distances and HP of different structures cannot be compared as progress.
  // Preserve previous timeout and retry count across external retargets.
  A.waveTargetKey=key;A.waveTargetHP=target.hp;A.waveBestDistance=distance;
 }else if(damaged||advanced){
  A.waveTargetHP=target.hp;A.waveBestDistance=distance;
  A.waveProgressAt=S.t;A.waveRecoveries=0;
  return 0;
 }
 if(S.t-started<48)return 0;
 // Prefer a different reachable building, then the current objective
 // if the route exists but the previous attack order was ineffective.
 const alternatives=[...targets.filter(b=>b!==target),target];
 let chosen=null,probes=0;
 for(const candidate of alternatives){
  if(probes++>=16)break;
  const route=path(leader,goalNear(candidate,2));
  if(route&&route.length){chosen=candidate;break}
 }
 if(chosen&&(A.waveRecoveries||0)<3){
  for(const u of soldiers){
   u.o='a';u.tg=chosen;u.p=[];u.rp=0;
  }
  A.waveRecoveries=(A.waveRecoveries||0)+1;
  A.waveTargetKey=chosen.netId||'b'+S.bs.indexOf(chosen);
  A.waveTargetHP=chosen.hp;A.waveBestDistance=-1;
  A.waveProgressAt=S.t;return 1;
 }
 // No path or repeated no-progress attempts: stop this wave and let
 // the existing paid-formation and launch cooldown rules rebuild it.
 for(const u of soldiers)if(u.o==='a'||u.o==='m'){
  u.o='i';u.tg=null;u.p=[];u.rp=0;
 }
 A.on=0;A.stg=null;A.nx=Math.max(A.nx||0,S.t+90);
 A.targetRetryAt=Math.max(A.targetRetryAt||0,S.t+30);
 A.waveProgressAt=S.t;A.waveBestDistance=-1;A.waveRecoveries=0;
 return -1;
}

/* Remember only directly observed live hostile structures and forget lost targets. */
function aiRememberEnemySites(t,A,my){
 A.kn=A.kn||new Set();
 for(const known of A.kn)if(!known||known.hp<=0||!isHostile(t,known.t))A.kn.delete(known);
 const observers=my.filter(u=>u&&u.t===t&&u.hp>0&&!u.ld&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H);
 for(const b of S.bs){
  if(!b||b.hp<=0||!isHostile(t,b.t)||A.kn.has(b))continue;
  if(observers.some(u=>(u.x-b.x)**2+(u.y-b.y)**2<81))A.kn.add(b);
 }
}

/* Keep the existing forty-percent wave attrition gate, survivors' home route,
 * difficulty-dependent retry and quiet exit when every member has gone idle. */
function aiMaintainAttackWave(A,tc,diff){
if(A.on){A.wu=(A.wu||[]).filter(u=>u.hp>0&&!u.ld&&!u.retreating&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H);if(!A.wu.length||A.wu.length<A.ws*.4){A.on=0;A.stg=null;for(const u of A.wu){const p=path(u,gp(tc.x+1,tc.y+5,3));if(p){u.o='m';u.p=p;u.rp=1;u.tg=null}}A.nx=S.t+[320,260,210,170,135,110][diff];note('The enemy army is retreating!')}else if(A.wu.length&&A.wu.every(u=>u.o==='i')){A.on=0;A.stg=null}}
}
