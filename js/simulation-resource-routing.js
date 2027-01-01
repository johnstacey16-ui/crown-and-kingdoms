/* Crown & Kingdoms — farm occupancy, resource selection, depots and fish traps.
 * Classic browser script declarations, loaded before js/simulation.js.
 * Function bodies are extracted unchanged; current-build economy and AI callers
 * continue using these same global names. */
/* Source-identical baseline resource gather rates and carry capacity. */
function resourceGatherRate(n){
 if(n.whale===1)return .38; // Original marine-gold tuning; source does not publish the rate.
 if(n.fi)return .43;
 if(n.k==='w')return .39;
 if(n.k==='g')return .38;
 if(n.k==='s')return .36;
 if(n.k==='f')return n.pasture?.31:n.fm?.32:n.herdable===1?.33:n.an?.41:.31;
 return GR;
}
function baseGatherRate(u,n){return u.k==='vil'||n.fi?resourceGatherRate(n):GR}
function fishingResearchLevel(team,world=S){
 const id=world.civ?.[team],tech=world.tech?.[team];
 return (id===27||id===28||id===44||typeof navalOverhaulActive==='function'&&navalOverhaulActive(id))&&tech?.fishingLines?(tech.gillnets?2:1):0;
}
function gatherCapacity(u){const tech=S.tech[u.t]||{},hunt=u.k==='vil'&&!!u.tg?.an&&u.tg.herdable!==1;return (hunt?35:CAP)+(tech.carry?5:0)+(u.k==='vil'&&tech.wheel?(hunt?9:3):0)+(u.k==='vil'&&tech.handcart?(hunt?22:7):0)+
 (gothHunter(u,u.tg)?15:0)+
 (S.civ?.[u.t]===19&&u.k==='vil'?3:0)+
 (S.civ?.[u.t]===37&&(u.k==='fish'||u.k==='vil'&&u.tg?.shoreFish===1)?15:0)+
 (u.k==='fish'?5*fishingResearchLevel(u.t):0)+
 (u.k==='vil'&&u.tg?.k==='s'&&tech.quarryHaulage===1&&tech.smine===1?TE.quarryHaulage.carryBonus:0)+(typeof romeGatherCarry==='function'?romeGatherCarry(u,tech):0)}
function romeGatherCarry(u,q){if(typeof isRomeCivilization!=='function'||!isRomeCivilization(S.civ?.[u.t])||u.k!=='vil')return 0;return u.tg?.k==='w'?2*(Number(!!q.rorWoodworking)+Number(!!q.rorArtisanship)+Number(!!q.rorCraftsmanship)):u.tg?.k==='s'?3*(Number(!!q.rorStoneMining)+Number(!!q.rorSiegecraft)):u.tg?.k==='g'?3*(Number(!!q.rorGoldMining)+Number(!!q.rorCoinage)):0;}

function gothHunter(u,n){
 return u.k==='vil'&&S.civ?.[u.t]===18&&n?.k==='f'&&n.an&&!n.herdable;
}

function farmAvailableTo(u,n){
 if(!n?.fm)return true;
 if(!u||u.k!=='vil'||!Number.isInteger(n.t)||n.t!==u.t)return false;
 const workers=Array.isArray(S?.us)?S.us:[],at=u.o==='g'&&u.tg===n?workers.indexOf(u):-1;
 let occupied=0;for(let i=0;i<workers.length;i++){const v=workers[i];if(v&&v!==u&&v.k==='vil'&&v.hp>0&&!v.ld&&!v.retreating&&v.o==='g'&&v.tg===n&&(at<0||i<at))occupied++;}
 return occupied<(n.pasture?2:1);
}
function liveHerdable(n){return n?.k==='f'&&n.herdable===1&&n.carcass!==1&&n.amt>0&&!n.fm&&!n.fi}
function livestockGatherAllowed(team,n,world=S){
 if(!liveHerdable(n)||!Number.isInteger(n.herdTeam))return true;
 return n.herdTeam===team||world.dip?.[team]?.[n.herdTeam]==='ally';
}
// Automatic workers may harvest their own livestock or an already butchered
// animal, but never slaughter an ally's flock without an explicit order.
function autoHarvestable(u,n){
 if(!(n.an||n.herdable)||n.carcass===1)return true;
 if(n.huntKind==='boar')return false;
 if(n.herdable===1)return n.herdTeam===u.t&&S.civ?.[u.t]!==39;
 return S.civ?.[u.t]===51;
}
// A sheep is still a food node, not a soldier. Keep its integer map occupancy
// stable while moving along a bounded, four-neighbour land-only route.
const HERD_STEP_TIME=1/.7,HERD_ROUTE_LIMIT=256;
function clearHerdOrder(n,hold=false){
 delete n.herdRoute;delete n.herdStep;
 if(hold)n.herdHold=1;else delete n.herdHold;
}
function herdRoute(n,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x>=W-1||y>=H-1)return null;
 const start=n.y*W+n.x,end=y*W+x;
 if(S.nd[start]!==n)return null;
 if(start===end)return [];
 if(S.g[end]||S.wt[end]||S.nd[end])return null;
 const prev=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H);
 prev[start]=start;queue[0]=start;let head=0,tail=1;
 while(head<tail&&prev[end]===-1){
  const i=queue[head++],px=i%W,py=i/W|0;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=px+dx,ny=py+dy,j=ny*W+nx;
   if(nx<1||ny<1||nx>=W-1||ny>=H-1||prev[j]!==-1||S.g[j]||S.wt[j]||S.nd[j])continue;
   prev[j]=i;queue[tail++]=j;
  }
 }
 if(prev[end]===-1)return null;
 const route=[];
 for(let i=end;i!==start;i=prev[i]){
  if(route.length>=HERD_ROUTE_LIMIT)return null;
  route.push([i%W,i/W|0]);
 }
 return route.reverse();
}
function orderHerdable(n,team,wx,wy){
 if(!liveHerdable(n)||n.herdTeam!==team||!Number.isFinite(wx)||!Number.isFinite(wy)||!S.nodes.includes(n))return false;
 const route=herdRoute(n,Math.floor(wx),Math.floor(wy));
 if(!route)return false;
 clearHerdOrder(n,true);
 if(route.length){n.herdRoute=route;n.herdStep=HERD_STEP_TIME}
 return true;
}
function stopHerdable(n,team){
 if(!liveHerdable(n)||n.herdTeam!==team||!S.nodes.includes(n))return false;
 clearHerdOrder(n,true);return true;
}
function advanceHerdOrder(n,dt){
 if(!n.herdRoute?.length)return;
 n.herdStep=Math.max(0,n.herdStep-dt);
 if(n.herdStep>0)return;
 const [x,y]=n.herdRoute[0],i=y*W+x,old=n.y*W+n.x;
 if(x<1||y<1||x>=W-1||y>=H-1||Math.abs(n.x-x)+Math.abs(n.y-y)!==1||S.nd[old]!==n||S.g[i]||S.wt[i]||S.nd[i]){
  clearHerdOrder(n,true);return;
 }
 S.g[old]=0;S.nd[old]=null;n.x=x;n.y=y;S.g[i]=1;S.nd[i]=n;
 n.herdRoute.shift();
 if(n.herdRoute.length)n.herdStep=HERD_STEP_TIME;else clearHerdOrder(n,true);
}
// New map hunt nodes are distinct from the legacy generic animal model.
const WILD_HUNT_STATS=Object.freeze({deer:Object.freeze({hp:5,food:140,shot:3,speed:.737,fright:2.4}),boar:Object.freeze({hp:75,food:340,shot:6,damage:7,step:1/.96,reload:2,decay:.4})});
function liveWildHunt(n){return n?.an===1&&n.carcass!==1&&n.amt>0&&Object.hasOwn(WILD_HUNT_STATS,n.huntKind)&&n.huntHp>0}
function addWildHunt(kind,x,y){
 if(!Object.hasOwn(WILD_HUNT_STATS,kind))return null;const stats=WILD_HUNT_STATS[kind];
 const n=addN('f',x,y,stats.food);
 if(n){n.an=1;n.huntKind=kind;n.huntHp=stats.hp;if(kind==='boar'){n.huntHomeX=n.x;n.huntHomeY=n.y}}return n;
}
function clearBoarPursuit(n){delete n.huntTarget;delete n.huntMoveLeft;delete n.huntAttackLeft;delete n.huntReturning}
function provokeBoar(n,u){
 if(n.huntTarget)return;
 if(!Number.isInteger(n.huntHomeX)||!Number.isInteger(n.huntHomeY)){n.huntHomeX=n.x;n.huntHomeY=n.y}
 delete n.huntReturning;n.huntTarget=u.netId;n.huntMoveLeft=0;n.huntAttackLeft=0;
}
function returnWildBoar(n){clearBoarPursuit(n);if(Number.isInteger(n.huntHomeX)&&Number.isInteger(n.huntHomeY)&&(n.x!==n.huntHomeX||n.y!==n.huntHomeY)){n.huntReturning=1;n.huntMoveLeft=0}}
function huntShot(u,n){
 if(!u||u.k!=='vil'||!(u.hp>0)||u.ld||!liveWildHunt(n)||d2(u.x,u.y,n)>3)return false;
 u.p=[];u.rp=0;
 if(u.cd>0)return true;
 u.cd=2;
 n.huntHp=Math.max(0,n.huntHp-WILD_HUNT_STATS[n.huntKind].shot);
 if(n.huntHp===0){n.carcass=1;delete n.w;delete n.huntFleeFrom;delete n.huntFleeLeft;delete n.huntHomeX;delete n.huntHomeY;clearBoarPursuit(n);return true}
 if(n.huntKind==='deer'){n.huntFleeFrom=u.netId;n.huntFleeLeft=0}
 if(n.huntKind==='boar')provokeBoar(n,u)
 return true;
}
// Scouting units can push a frightened deer toward a drop-off point.
// Sample nearby land units twice a second, then respect the animal's
// movement duration instead of running a resource scan on every frame.
function advanceWildDeer(n,dt){
 if(!Number.isFinite(dt)||dt<=0)return false;
 const stats=WILD_HUNT_STATS.deer;
 if(n.huntFleeLeft!==undefined){
  n.huntFleeLeft=Math.max(0,n.huntFleeLeft-dt);
  if(n.huntFleeLeft>0)return true;
  delete n.huntFleeLeft;
 }
 if(S.vt%15!==0&&!n.huntFleeFrom)return false;
 const from=n.huntFleeFrom;delete n.huntFleeFrom;
 let threat=null,bestSquared=Infinity;
 for(const u of S.us){
  if(!u||u.hp<=0||u.ld||u.sh||!Number.isFinite(u.x)||!Number.isFinite(u.y))continue;
  const dx=n.x+.5-u.x,dy=n.y+.5-u.y,d=dx*dx+dy*dy,limit=u.netId===from?4:stats.fright;
  if(d<bestSquared&&d<=limit*limit){threat=u;bestSquared=d}
 }
 if(!threat)return false;
 const best=Math.sqrt(bestSquared);
 const empty=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1&&!S.g[y*W+x]&&!S.nd[y*W+x]&&!S.wt[y*W+x];
 let move=null,distance=best,alignment=-Infinity;
 for(const [dx,dy] of D8){
  const x=n.x+dx,y=n.y+dy;
  if(!empty(x,y)||dx&&dy&&(!empty(n.x+dx,n.y)||!empty(n.x,n.y+dy)))continue;
  const d=Math.hypot(x+.5-threat.x,y+.5-threat.y);
  const length=Math.hypot(dx,dy),away=(dx*(n.x+.5-threat.x)+dy*(n.y+.5-threat.y))/(length*Math.max(best,.001));
  if(d>best+1e-6&&(away>alignment+1e-6||Math.abs(away-alignment)<1e-6&&d>distance)){move={x,y,length};distance=d;alignment=away}
 }
 if(move&&S.nd[n.y*W+n.x]===n){
  const old=n.y*W+n.x,i=move.y*W+move.x;
  S.g[old]=0;S.nd[old]=null;n.x=move.x;n.y=move.y;S.g[i]=1;S.nd[i]=n;
  n.huntFleeLeft=move.length/stats.speed;n.w=Math.max(n.w||0,1);
 }else n.huntFleeLeft=.5;
 return true;
}
function canLureWildBoar(u){
 return !!u&&u.hp>0&&!u.ld&&!u.sh&&u.st!==4&&['scout','winged','eagleScout','eagle','champi','camelscout','camel'].includes(u.k);
}
function scoutBoarAttack(u,n,dt){
 if(!canLureWildBoar(u)||!liveWildHunt(n)||n.huntKind!=='boar'||!S.nodes.includes(n)){
  u.o='i';u.tg=null;u.p=[];return;
 }
 if(d2(u.x,u.y,n)<=1.1){
  u.p=[];u.rp=0;
  if(u.cd>0)return;
  u.cd=attackReload(u);
  const atk=Math.max(1,unitBaseAttack(u.k,u.t)+(u.k==='scout'&&S.age[u.t]>=1?2:0));
  n.huntHp=Math.max(0,n.huntHp-atk);
  // A scout can bait the animal, but a military killing blow loses the meal.
  if(n.huntHp===0){clearBoarPursuit(n);killNode(n);u.o='i';u.tg=null;return}
  provokeBoar(n,u);
  return;
 }
 if(!u.p.length||u.rp<=0){const route=path(u,goalNear(n,1));u.rp=.7;if(!route){u.o='i';u.tg=null;u.p=[];return}u.p=route}
 walk(u,dt);
}
function moveWildBoarStep(n,x,y){
 const route=herdRoute(n,x,y);
 if(!route?.length)return false;
 const [nx,ny]=route[0],old=n.y*W+n.x,i=ny*W+nx;
 if(S.nd[old]!==n||S.g[i]||S.wt[i]||S.nd[i])return false;
 S.g[old]=0;S.nd[old]=null;n.x=nx;n.y=ny;S.g[i]=1;S.nd[i]=n;n.huntMoveLeft=WILD_HUNT_STATS.boar.step;
 return true;
}
function advanceWildBoar(n,dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 if(n.huntReturning===1&&!n.huntTarget){
  if(n.x===n.huntHomeX&&n.y===n.huntHomeY){clearBoarPursuit(n);return}
  n.huntMoveLeft=Math.max(0,n.huntMoveLeft-dt);
  if(n.huntMoveLeft<=0&&!moveWildBoarStep(n,n.huntHomeX,n.huntHomeY))clearBoarPursuit(n);
  return;
 }
 if(!n.huntTarget)return;
 const target=S.us.find(u=>u.netId===n.huntTarget&&u.hp>0&&!u.ld&&(u.k==='vil'||['scout','winged','eagleScout','eagle','champi','camelscout','camel'].includes(u.k)));
 if(!target||d2(target.x,target.y,n)>12){returnWildBoar(n);return}
 const stats=WILD_HUNT_STATS.boar;
 n.huntAttackLeft=Math.max(0,n.huntAttackLeft-dt);
 n.huntMoveLeft=Math.max(0,n.huntMoveLeft-dt);
 if(d2(target.x,target.y,n)<=1.1){
  if(n.huntAttackLeft<=0){target.hp=Math.max(0,target.hp-Math.max(1,stats.damage-combatArmor(target,'m')));n.huntAttackLeft=stats.reload}
  return;
 }
 if(n.huntMoveLeft>0)return;
 if(!moveWildBoarStep(n,Math.floor(target.x),Math.floor(target.y)))returnWildBoar(n);
}
function canGatherResource(kind,node){
 return kind==='vil'?(!node.fi||node.shoreFish===1):kind==='fish'&&!!node.fi&&(node.k==='f'||node.k==='g'&&node.whale===1);
}
// A farm has one owner, including on a return trip; other sites have
// capacity based on genuinely reachable adjacent approach spaces.
function resourceApproachCapacity(n,u){
 if(n.fm)return n.pasture?2:1;
 let slots=0;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dy)continue;
  const x=n.x+dx,y=n.y+dy;
  if(x<0||y<0||x>=W||y>=H)continue;
  const i=y*W+x;
  if(u.sh?S.wt[i]>0&&!S.nd?.[i]:S.wt[i]!==1&&!S.g?.[i])slots++;
 }
 return Math.max(1,slots);
}
function resourceClaimCount(n,u){
 let count=0;
 for(const v of S.us||[])if(v&&v!==u&&v.hp>0&&!v.ld&&!v.retreating&&v.o==='g'&&v.tg===n&&!!v.sh===!!u.sh)count++;
 return count;
}
function resourceHasWorksite(u,n){
 return !!(u&&n&&n.amt>0&&(n.herdable!==1||livestockGatherAllowed(u.t,n))&&(n.fm?farmAvailableTo(u,n):resourceClaimCount(n,u)<resourceApproachCapacity(n,u)));
}
function knownResource(u,n){
 return !!(u&&n&&(u.t!==0||S.ex?.[n.y*W+n.x]));
}
function findNode(u,k,r=16){
 if(!S||!u||!Number.isFinite(u.x)||!Number.isFinite(u.y)||!Number.isFinite(r)||r<=0)return null;
 let best=null,nearest=r*r;
 for(const n of S.nodes){
  if(!n||n.k!==k||!(n.amt>0)||!autoHarvestable(u,n)||!Number.isInteger(n.x)||!Number.isInteger(n.y)||
     n.x<0||n.y<0||n.x>=W||n.y>=H)continue;
  const dx=n.x-u.x,dy=n.y-u.y,distance=dx*dx+dy*dy;
  // Avoid a full worker scan for nodes that cannot improve this choice.
  if(distance>=nearest||!canGatherResource(u.k,n)||n.trap&&n.t!==u.t||
     !knownResource(u,n)||!u.sh&&n.shoreFish!==1&&S.wt[n.y*W+n.x]===1||
     !resourceHasWorksite(u,n))continue;
  best=n;nearest=distance;
 }
 return best;
}
// An interrupted load must reach the original resource ledger before reassignment.
function returnVillagerLoad(u){
 u.o='g';u.ret=1;u.tg=null;u.pt=null;u.p=[];u.rp=0;
 u.dropKey='';u.dropRetry=0;u.dropSkipKeys=[];
}
// Keep the requested worksite in the normal target slot during a delivery.
// The carried resource stays unchanged until the depot credits it.
function orderResourceWork(u,node,route=null){
 u.autoWorker=0;u.pt=null;u.as=0;u.guardTarget=null;
 if(['vil','fish'].includes(u.k)&&u.car>0&&(u.ct!==node?.k||typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[u.t])&&u.k==='vil'&&u.ct==='f'&&u.romeFoodKind&&u.romeFoodKind!==romeFoodCategory(node))&&['f','w','g','s'].includes(u.ct)){
  returnVillagerLoad(u);
  u.tg=node||null;
  return;
 }
 u.tg=node||null;u.o=node?'g':'i';u.ret=0;
 if(node)u.ct=node.k;
 u.p=route||[];u.rp=route?1:0;
 u.dropKey='';u.dropRetry=0;u.dropSkipKeys=[];
}
// Stay near the selected patch. Never send a miner to food or a ship to berries.
function nearbyResourceOrder(u,target,sight){
 const choices=[];
 for(const n of S.nodes){
  if(!n||n===target||n.k!==target.k||!(n.amt>0)||!autoHarvestable(u,n)||!canGatherResource(u.k,n))continue;
  const distance=(n.x-target.x)**2+(n.y-target.y)**2,index=n.y*W+n.x;
  if(distance>144||S.nd[index]!==n||!sight?.[index]||
     (n.fm||n.trap)&&n.t!==u.t||!resourceHasWorksite(u,n))continue;
  choices.push({n,distance});
 }
 choices.sort((a,b)=>a.distance-b.distance);
 for(const {n} of choices.slice(0,12)){
  const route=path(u,goalNear(n,1));
  if(route?.length)return {n,route};
 }
 return null;
}
function dropoffKey(q){return [q.t,q.k,q.x,q.y].join(':')}
function romeFoodCategory(n){return !n||n.k!=='f'?null:n.fm?'granary':n.fi||n.shoreFish?'fish':n.an||n.herdable?'hunt':'granary';}
function romeDropoffCompatible(u,q){if(u.sh)return q.k==='dock';if(q.k==='tc')return true;if(u.ct==='f'){const source=u.romeFoodKind||romeFoodCategory(u.tg);return q.k==='mill'&&source==='granary'||q.k==='lumber'&&['hunt','fish'].includes(source)||q.k==='dock'&&source==='fish';}return q.k==='lumber'&&['w','g','s'].includes(u.ct);}
function dropoffCompatible(u,q){return q.t===u.t&&q.hp>0&&q.done&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.y>=0&&q.x<W&&q.y<H&&(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[u.t])?romeDropoffCompatible(u,q):u.sh?q.k==='dock':q.k==='tc'||S.civ?.[u.t]===60&&['castle','tower'].includes(q.k)&&['w','g','s'].includes(u.ct)||q.k==='settlement'&&['f','w','g','s'].includes(u.ct)||(q.k==='mule'&&(u.ct==='w'||u.ct==='g'||u.ct==='s'||
 (u.ct==='f'&&!!u.tg?.an)))||(q.k==='dock'&&u.ct==='f'&&u.tg?.shoreFish===1)||(q.k==='lumber'&&u.ct==='w')||(q.k==='mine'&&(u.ct==='g'||u.ct==='s'))||((q.k==='mill'||q.k==='folwark')&&u.ct==='f'))}
function skipDropoff(u,q){if(!u||!q)return;const key=dropoffKey(q);if(!Array.isArray(u.dropSkipKeys))u.dropSkipKeys=[];if(!u.dropSkipKeys.includes(key)){if(u.dropSkipKeys.length>=32)u.dropSkipKeys.shift();u.dropSkipKeys.push(key)}}
function findDropoffRoute(u){
 if(!S||!u||!Number.isFinite(u.x)||!Number.isFinite(u.y)||u.x<0||u.y<0||u.x>=W||u.y>=H)return null;
 const compatible=S.bs.filter(q=>dropoffCompatible(u,q));
 if(!compatible.length)return null;
 /* Cache destination keys and distances once per routing attempt, not per sort comparison. */
 const info=new Map(),live=new Set();
 for(const q of compatible){
  const key=dropoffKey(q),sz=q.s||0,dx=Math.max(q.x-u.x,0,u.x-(q.x+sz)),dy=Math.max(q.y-u.y,0,u.y-(q.y+sz));
  info.set(q,{key,dist2:dx*dx+dy*dy});live.add(key)
 }
 u.dropSkipKeys=(Array.isArray(u.dropSkipKeys)?u.dropSkipKeys:[]).filter(key=>live.has(key)).slice(-32);
 const skipped=new Set(u.dropSkipKeys);
 let candidates=compatible.filter(q=>!skipped.has(info.get(q).key));
 if(!candidates.length){u.dropSkipKeys=[];candidates=compatible.slice()}
 candidates.sort((a,b)=>Number(info.get(b).key===u.dropKey)-Number(info.get(a).key===u.dropKey)||info.get(a).dist2-info.get(b).dist2);
 let failed=0;
 for(const q of candidates){
  const route=path(u,goalNear(q,1));
  if(route&&route.length)return {b:q,route};
  skipDropoff(u,q);
  if(++failed>=6)break;
 }
 return null;
}
function fishTrapCost(team){return S.civ?.[team]===44?67:100}
function deployFishTrap(ships){let made=0,spent=0;for(const u of ships){if(!u||u.k!=='fish'||u.hp<=0||u.ld||!S.res[u.t]||S.res[u.t].w<fishTrapCost(u.t))continue;let spot=null;for(let r=1;r<=4&&!spot;r++)for(let y=Math.max(1,(u.y|0)-r);y<=Math.min(H-2,(u.y|0)+r)&&!spot;y++)for(let x=Math.max(1,(u.x|0)-r);x<=Math.min(W-2,(u.x|0)+r);x++){const i=y*W+x;if(S.wt[i]===1&&!S.nd[i]&&(x+.5-u.x)**2+(y+.5-u.y)**2<=16){spot={x,y,i};break}}if(!spot)continue;const cost=fishTrapCost(u.t);S.res[u.t].w-=cost;spent+=cost;const n={k:'f',x:spot.x,y:spot.y,s:1,amt:900,fi:1,trap:1,t:u.t};S.nodes.push(n);S.nd[spot.i]=n;made++;}if(made)note('Fish trap deployed ('+made+'; -'+spent+' wood)');else note('Need '+fishTrapCost(ships[0]?.t)+' wood per trap and an empty nearby water tile');return made}
function isStandingTree(node){
 return node?.k==='w'&&node.amt>0&&S.nd[node.y*W+node.x]===node;
}
function cutTreesAtImpact(x,y,radius){
 const radiusSquared=radius*radius;
 let cut=null;
 for(let row=Math.max(0,Math.floor(y-radius));row<=Math.min(H-1,Math.floor(y+radius));row++){
  for(let col=Math.max(0,Math.floor(x-radius));col<=Math.min(W-1,Math.floor(x+radius));col++){
   const index=row*W+col,node=S.nd[index];
   if(isStandingTree(node)&&(col+.5-x)**2+(row+.5-y)**2<radiusSquared){
    (cut??=new Set()).add(node);
    clearResourceTile(index);
   }
  }
 }
 if(!cut)return false;
 S.nodes=S.nodes.filter(node=>!cut.has(node));
 return true;
}
function clearResourceTile(index){S.nd[index]=null;S.g[index]=0}
function killNode(n){if(!n||!S.nodes.includes(n))return false;const i=n.y*W+n.x;if(S.nd[i]===n)clearResourceTile(i);S.nodes=S.nodes.filter(m=>m!==n);return true}

/* The current wildlife abstraction uses food nodes, rather than combat units.
 * The first real villager harvest turns a living animal into a stationary carcass.
 * Sheep/deer share the source 0.25 food/sec rate; no boar entity exists yet. */
const MEAT_DECAY_RATE=.25;
const HERD_CLAIM_RADIUS=2.25;
// A single deterministic proximity sample per second handles the original
// node-based livestock model. Existing owners win ties. Celtic vision is
// stronger protection: a Celt unit anywhere in sight locks its live flock.
function updateHerdableOwnership(world=S){
 const livestock=world.nodes.filter(liveHerdable);if(!livestock.length)return;
 const units=(world.us||[]).filter(u=>u.hp>0&&!u.ld&&U[u.k]&&Number.isInteger(u.t)&&u.t>=0&&u.t<world.teamN&&Number.isFinite(u.x)&&Number.isFinite(u.y));
 const celticSight=new Map(units.filter(u=>world.civ?.[u.t]===6).map(u=>[u,unitSight(u,world)**2]));
 const claim2=HERD_CLAIM_RADIUS**2;
 for(const n of livestock){
  const x=n.x+.5,y=n.y+.5,owner=n.herdTeam;
  const validOwner=Number.isInteger(owner)&&owner>=0&&owner<world.teamN;
  const distance=u=>(u.x-x)**2+(u.y-y)**2;
  if(validOwner&&units.some(u=>u.t===owner&&distance(u)<=(celticSight.get(u)??claim2)))continue;
  let nearest=null,best=claim2;
  for(const u of units){
   if(U[u.k].sh||validOwner&&world.dip?.[owner]?.[u.t]==='ally')continue;
   const d=distance(u);
   if(d<best||d===best&&(!nearest||u.t<nearest.t)){nearest=u;best=d}
  }
  if(nearest&&nearest.t!==owner){if(n.herdRoute||n.herdHold)clearHerdOrder(n,true);n.herdTeam=nearest.t;}
 }
}

function meatResource(n){return n?.k==='f'&&(n.an===1||n.herdable===1)&&!n.fm&&!n.fi&&!n.trap}
function beginMeatHarvest(u,n){
 if(u.k!=='vil'||!meatResource(n)||liveWildHunt(n)||n.amt<=0||n.herdable===1&&!livestockGatherAllowed(u.t,n))return;
 if(liveHerdable(n)&&n.herdTeam===undefined)n.herdTeam=u.t;
 if(n.herdable===1)clearHerdOrder(n);
 if(n.carcass!==1){n.carcass=1;delete n.w}
 if(S.civ?.[u.t]===51)n.preservedBy=u.t;
}
function WL(dt){
 if(S.vt%30===0)updateHerdableOwnership(S);
 const expired=[];
 for(const n of S.nodes){
  if(n.carcass===1&&meatResource(n)){
   if(n.amt>0&&S.civ?.[n.preservedBy]!==51)n.amt=Math.max(0,n.amt-(n.huntKind==='boar'?WILD_HUNT_STATS.boar.decay:MEAT_DECAY_RATE)*Math.max(0,dt));
   if(n.amt<=0)expired.push(n);
   continue;
  }
  if(liveWildHunt(n)&&n.huntKind==='boar'){advanceWildBoar(n,dt);continue;}
  if(liveWildHunt(n)&&n.huntKind==='deer'&&advanceWildDeer(n,dt))continue;
  if(liveHerdable(n)&&n.herdHold===1){advanceHerdOrder(n,dt);continue;}
  if(n.an&&(n.w=(n.w||0)-dt)<=0){
   n.w=3+S.r()*4;
   const [dx,dy]=D8[(S.r()*4)|0],x=n.x+dx,y=n.y+dy;
   if(x>0&&y>0&&x<W-1&&y<H-1&&!S.g[y*W+x]&&(n.herdable!==1&&!n.huntKind||!S.wt?.[y*W+x])){
    S.g[n.y*W+n.x]=0;S.nd[n.y*W+n.x]=null;n.x=x;n.y=y;S.g[y*W+x]=1;S.nd[y*W+x]=n;
   }
  }
 }
 for(const n of expired)killNode(n);
}

/* Gurjara Mills hold a finite number of actual sheep resource nodes.
 * The transfer removes a node from the map and persists in the building;
 * no resource is earned simply by issuing a command. */
const MILL_LIVESTOCK_CAPACITY=5;
function storedLivestockFood(mill){
 const count=mill.livestockCount;
 if(!Number.isInteger(count)||count<=0||count>MILL_LIVESTOCK_CAPACITY)return 0;
 // Existing pens with only a count contain the original 100-food sheep.
 return Number.isFinite(mill.livestockFood)&&mill.livestockFood>0?mill.livestockFood:count*100;
}
function garrisonLivestockMill(b,sight){
 if(!b||!S?.bs?.includes(b)||b.k!=='mill'||!b.done||b.hp<=0||
   !Number.isInteger(b.t)||S.civ?.[b.t]!==39||
   !Number.isInteger(W)||!Array.isArray(S.nodes)||!Array.isArray(S.nd))return false;
 const held=Number.isInteger(b.livestockCount)?b.livestockCount:0;
 if(held<0||held>=MILL_LIVESTOCK_CAPACITY)return false;
 const eligible=S.nodes.filter(n=>n&&n.herdable===1&&n.carcass!==1&&n.k==='f'&&(n.herdTeam===undefined||n.herdTeam===b.t)&&Number.isFinite(n.amt)&&n.amt>0&&
   Number.isInteger(n.x)&&Number.isInteger(n.y)&&n.x>=0&&n.y>=0&&n.x<W&&n.y<H&&
   S.nd[n.y*W+n.x]===n&&(!sight||sight[n.y*W+n.x])&&
   Math.hypot(n.x+.5-(b.x+b.s/2),n.y+.5-(b.y+b.s/2))<=10)
  .sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y)||
    a.y-c.y||a.x-c.x);
 const animal=eligible[0];
 if(!animal||!killNode(animal))return false;
 b.livestockFood=storedLivestockFood(b)+animal.amt;
 b.livestockCount=held+1;
 return true;
}
/* Transfer part of the current harvest to the owner once per planting. */
function grantFolwarkFarmFood(farm,team){
 if(!farm||farm.k!=='f'||!farm.fm||farm.t!==team||farm.folwarkClaimed||
   S?.civ?.[team]!==35||!S.res?.[team]||S.nd?.[farm.y*W+farm.x]!==farm||
   !Number.isFinite(farm.amt)||farm.amt<=0)return 0;
 const eligible=S.bs?.some(b=>b&&b.t===team&&b.k==='folwark'&&b.done&&b.hp>0&&
  Math.hypot(farm.x+.5-(b.x+b.s/2),farm.y+.5-(b.y+b.s/2))<=6);
 if(!eligible)return 0;
 const food=Math.round(farm.amt*.10);
 farm.folwarkClaimed=1;
 farm.amt-=food;
 S.res[team].f+=food;
 return food;
}
/* Gathering multipliers and upgraded farm capacity, preserved from simulation.js. */
function gm(u,tg){const t=S.tech[u.t];let m=(t.gath?1.25:1)*(typeof georgianChurchWorkRate==='function'?georgianChurchWorkRate(u):1);const k=tg.k,muleTech=S.civ?.[u.t]===41?CIV[41].muleCartTechnologyFactor:1;if(k==='w'){m*=1+.2*muleTech*(Number(!!t.axe)+Number(!!t.saw));if(t.wd)m*=1.15;if(t.twoManSaw)m*=1.1}else if(k==='g')m*=1+.15*muleTech*!!t.gmine+.15*!!t.mn;else if(k==='s')m*=1+.15*muleTech*!!t.smine+.15*!!t.mn;else if(k==='f'&&tg.fm)m*=1+.15*!!t.fa;
 // Sheep use the animal renderer but only wild game benefits from hunting.
 if(u.k==='vil'&&k==='f'&&tg.an&&!tg.herdable&&(S.civ?.[u.t]===2||t.hunt))m*=1.4;
 if(u.k==='vil'&&k==='f'&&tg.herdable===1&&S.civ?.[u.t]===1)m*=1.25;
 if(u.k==='vil'&&k==='f'&&!tg.an&&!tg.fm&&!tg.fi&&!tg.shoreFish&&S.civ?.[u.t]===0)m*=1.15;
 if(u.k==='vil'&&k==='s'&&S.civ?.[u.t]===24)m*=CIV[24].fortificationEconomy.stoneWorkRate;
 if(u.k==='vil'&&k==='g'&&t.veinSurvey===1&&t.gmine===1)m*=TE.veinSurvey.gatherFactor;
 if(u.k==='fish'){
  m*=1.1**fishingResearchLevel(u.t);
  if(S.civ?.[u.t]===11)m*=(105+5*(S.age?.[u.t]??0))/100;
 }
 if(u.k==='vil'&&k==='g'&&grandTrunkRoadActive(u.t))m*=1.1;
 if(u.k==='vil'&&k==='g'&&S.civ?.[u.t]===9)m*=1.25;
 if(u.k==='vil'&&S.civ?.[u.t]===40)m*=1.05;
 if(u.k==='vil'&&S.civ?.[u.t]===57&&typeof classicalPolicy==='function'&&classicalPolicy(u.t)==='economic')m*=1.15;
 if(u.k==='vil'&&S.civ?.[u.t]===60&&['w','g','s'].includes(tg.k)&&S.bs.some(b=>b.t===u.t&&b.hp>0&&b.done&&['castle','tower'].includes(b.k)&&Math.hypot(u.x-b.x-b.s/2,u.y-b.y-b.s/2)<8))m*=1.15;
 if(u.k==='vil'&&S.civ?.[u.t]===61&&S.tech?.[u.t]?.chronVedic)m*=1+.02*Math.min(10,(B.univ.rs||[]).filter(k=>S.tech[u.t][k]).length);
 if(u.k==='vil'&&S.civ?.[u.t]===56&&typeof classicalTownAura==='function'&&classicalTownAura(u.t,u.x,u.y,'economic'))m*=1.15;
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[u.t])){
  const p=romeProfile(u.t);if(u.k==='vil'){m*=p.worker||1;if(k==='w')m*=1+.1*(Number(!!t.rorWoodworking)+Number(!!t.rorArtisanship)+Number(!!t.rorCraftsmanship));else if(k==='s')m*=1+.15*(Number(!!t.rorStoneMining)+Number(!!t.rorSiegecraft));else if(k==='g')m*=1+.15*(Number(!!t.rorGoldMining)+Number(!!t.rorCoinage));m*=p.gather?.[k]||1;if(k==='f'&&tg.fm)m*=p.farm||1;else if(k==='f'&&tg.an&&!tg.herdable)m*=p.hunt||1;else if(k==='f'&&!tg.an&&!tg.fi&&!tg.shoreFish)m*=p.forage||1;}else if(u.k==='fish')m*=p.fish||1;
 }return m}
 /* AoE-style farm capacity upgrades add food, rather than incorrectly increasing the harvest rate. */
// Pastures are the faction-specific resource-field form; original grid uses one cell per food plot.
const PASTURE_UPGRADES=Object.freeze({domestication:1,pastoralism:2,transhumance:3});
function pastureCapacity(t){const q=S.tech[t]||{};return 115*(3+Object.entries(PASTURE_UPGRADES).reduce((animals,[key,count])=>animals+(q[key]?count:0),0))}
function completePastureResearch(team,key){
 if(S.tech[team][key])return;S.tech[team][key]=1;
 // The reference grants less food to existing plots; original bounded 25 food per additional animal.
 for(const n of S.nodes)if(n.pasture&&n.t===team&&n.amt>0&&S.nd[n.y*W+n.x]===n)n.amt+=25*PASTURE_UPGRADES[key];
}
function farmCapacity(t,bonus){
 if(S.civ?.[t]===52)return pastureCapacity(t);
 const q=S.tech[t]||{};
 const extra=(q.coll?75:0)+(q.plow?125:0)+(q.crop?175:0)+(q.rorDomestication?50:0)+(q.rorPlow?75:0)+(q.rorIrrigation?100:0);
 const base=175+Math.round(extra*(S.civ?.[t]===34?2.25:1))+(typeof romeProfile==='function'?romeProfile(t)?.farmFood||0:0);
 return bonus?Math.round(base*CIV[10].teamEconomic.farmFood):base;
}
// Paid and automatic Mill upgrades expand existing crops without restoring harvested food.
function completeFarmResearch(team,key){
 if(S.tech[team][key])return;
 const previous=farmCapacity(team,false);
 S.tech[team][key]=1;
 const current=farmCapacity(team,false),added=current-previous;
 const factor=CIV[10].teamEconomic.farmFood;
 const boosted=Math.round(current*factor)-Math.round(previous*factor);
 for(const n of S.nodes)if(n.k==='f'&&n.fm&&n.t===team&&S.nd[n.y*W+n.x]===n)n.amt+=n.farmBonus===true?boosted:added;
}
// Only planting and paid reseeds consult live diplomacy. Research retains
// the current crop's multiplier even if its owner changes allies.
function farmFood(t,field=null){
 const pasture=S.civ?.[t]===52;
 const bonus=!pasture&&!!S.civ&&civilizationTeamBonusFactor(t,'farmFood')>1;
 if(field&&pasture)field.pasture=true;
 if(field)field.farmBonus=bonus;
 return farmCapacity(t,bonus);
}
function plantFarm(t,x,y){
 const field=addN('f',x,y,0,1);
 if(field){field.t=t;field.amt=farmFood(t,field)}
 return field;
}
/* Mountain Royals Mule Cart: genuine mobile 1×1 building, not Trade Cart.
 * Grid occupancy and deterministic movement travel with the saved building ID.
 * Research pauses movement; manual orders override automatic resource chasing. */
function muleCartTileFree(b,x,y){
 if(!S||!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x>=W-1||y>=H-1)return false;
 const i=y*W+x;
 return S.wt[i]!==1&&!S.g[i]&&!S.nd[i]&&
  !S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.floor(u.x)===x&&Math.floor(u.y)===y);
}
function muleCartRoute(b,x,y){
 if(!b||!Number.isInteger(b.x)||!Number.isInteger(b.y)||!muleCartTileFree(b,x,y))return null;
 const start=b.y*W+b.x,held=S.g[start];S.g[start]=0;
 let route;
 try{route=path({t:b.t,x:b.x+.5,y:b.y+.5,sh:false},gp(x+.5,y+.5,.6))}
 finally{S.g[start]=held}
 if(!Array.isArray(route)||!route.length||route.length>W*H)return null;
 return route.map(p=>[Math.floor(p[0]),Math.floor(p[1])]);
}
function orderMuleCart(b,x,y,automatic=false){
 if(!S?.bs?.includes(b)||b.k!=='mule'||b.hp<=0||!b.done||
  ![41,42].includes(S.civ?.[b.t])||!Number.isInteger(x)||!Number.isInteger(y))return false;
 if(b.x===x&&b.y===y){b.mulePath=[];b.muleProgress=0;b.muleAuto=!!automatic;return true}
 const route=muleCartRoute(b,x,y);
 if(!route)return false;
 b.mulePath=route;b.muleProgress=0;b.muleAuto=!!automatic;
 return true;
}
function tickMuleCarts(dt){
 if(!S||!Number.isFinite(dt)||dt<=0)return;
 for(const b of S.bs){
  if(!b||b.k!=='mule'||!b.done||b.hp<=0)continue;
  const route=b.mulePath;
  if(Array.isArray(route)&&route.length){
   if(b.rs)continue;
   b.muleProgress=Math.min(8,Math.max(0,(b.muleProgress||0)+dt*.8));
   // Max four grid moves per tick after an interrupted browser frame.
   for(let steps=0;steps<4&&route.length;steps++){
    const [nx,ny]=route[0],cost=nx!==b.x&&ny!==b.y?Math.SQRT2:1;
    if(b.muleProgress<cost)break;
    const diagonalBlocked=nx!==b.x&&ny!==b.y&&(
     S.wt[b.y*W+nx]===1||S.g[b.y*W+nx]||
     S.wt[ny*W+b.x]===1||S.g[ny*W+b.x]);
    if(Math.abs(nx-b.x)>1||Math.abs(ny-b.y)>1||
       !muleCartTileFree(b,nx,ny)||diagonalBlocked){
     b.mulePath=[];b.muleProgress=0;break;
    }
    S.g[b.y*W+b.x]=0;b.x=nx;b.y=ny;S.g[b.y*W+b.x]=1;
    route.shift();b.muleProgress-=cost;
   }
   continue;
  }
  if(b.muleAuto===false||b.rs)continue;
  b.muleCheck=(b.muleCheck||0)-dt;
  if(b.muleCheck>0)continue;
  b.muleCheck=7;
  // Live players use their own current sight. Solo retains explored terrain for
  // the player and the existing resource policy for AI kingdoms.
  const sight=S.humanTeams?.length>1?window.CK_GAME_COMMANDS.visibility(S,b.t,W,H):null;
  const known=(x,y)=>sight?!!sight[y*W+x]:b.t!==0||!!S.ex?.[y*W+x];
  // Stay at a viable deposit; relocate only after its nearby resources run out.
  const usable=n=>n&&n.amt>0&&!n.fi&&!n.fm&&
   (n.k==='w'||n.k==='g'||n.k==='s'||n.k==='f'&&n.an)&&
   Number.isInteger(n.x)&&Number.isInteger(n.y)&&
   n.x>=0&&n.y>=0&&n.x<W&&n.y<H&&
   known(n.x,n.y);
  if(S.nodes.some(n=>usable(n)&&Math.hypot(n.x-b.x,n.y-b.y)<=2.5))continue;
  const nearby=S.nodes.filter(n=>usable(n)&&Math.hypot(n.x-b.x,n.y-b.y)<=9)
    .sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y)||a.y-c.y||a.x-c.x);
  let moved=false;
  for(const n of nearby.slice(0,8)){
   const sites=[];
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    if(!dx&&!dy)continue;
    const x=n.x+dx,y=n.y+dy;
    if(muleCartTileFree(b,x,y)&&known(x,y))sites.push([x,y]);
   }
   sites.sort((a,c)=>Math.hypot(a[0]-b.x,a[1]-b.y)-Math.hypot(c[0]-b.x,c[1]-b.y));
   for(const [x,y] of sites.slice(0,8))
    if(orderMuleCart(b,x,y,true)){moved=true;break}
   if(moved)break;
  }
 }
}

/* Shared unit-like cart actions; the building keeps its occupancy on stop. */
function stopMuleCart(b){
 if(!S?.bs?.includes(b)||b.k!=='mule'||!b.done||b.hp<=0)return false;
 b.mulePath=[];b.muleProgress=0;b.muleAuto=false;return true;
}
function resumeMuleCart(b){
 if(!S?.bs?.includes(b)||b.k!=='mule'||!b.done||b.hp<=0)return false;
 b.mulePath=[];b.muleProgress=0;b.muleAuto=true;b.muleCheck=0;return true;
}

const SIEGE_REPAIR_RANGE=2;
function mechanicalSiege(kind){
 // The Ballista Elephant has siege armour but uses ordinary unit healing.
 return kind!=='ballistaEle'&&LAND_SIEGE_WEAPONS.has(kind);
}

function canRepairSiege(worker,target){
 return worker?.k==='vil'&&worker.hp>0&&!worker.ld&&target?.hp>0&&!target.ld&&
  mechanicalSiege(target.k)&&S.us.includes(target)&&S.tech[target.t]&&
  (worker.t===target.t||diplomacyRelation(worker.t,target.t)==='ally')&&target.hp<mhp(target);
}

function repairSiegeWithResources(worker,target,dt){
 if(!canRepairSiege(worker,target)||!Number.isFinite(dt)||dt<=0||
  d2(worker.x,worker.y,target)>SIEGE_REPAIR_RANGE)return 0;
 const stock=S.res[worker.t];
 if(!stock)return 0;
 const maximum=mhp(target);
 const pricePerHP=Object.entries(unitTrainingCost(target.t,target.k))
  .filter(([,amount])=>amount>0).map(([k,amount])=>[k,amount/(2*maximum)]);
 const lead=S.us.find(unit=>unit.o==='rep'&&unit.tg===target&&unit.hp>0&&!unit.ld&&unit.k==='vil'&&
  (unit.t===target.t||diplomacyRelation(unit.t,target.t)==='ally')&&
  d2(unit.x,unit.y,target)<=SIEGE_REPAIR_RANGE&&pricePerHP.every(([k])=>S.res[unit.t]?.[k]>0));
 // A Villager restores 187.5 HP per minute. Additional workers contribute half.
 let gain=Math.min(maximum-target.hp,(lead===worker?3.125:1.5625)*dt*(typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(worker.t,'repairWorkRate'):1));
 for(const [k,value] of pricePerHP)gain=Math.min(gain,stock[k]/value);
 if(!Number.isFinite(gain)||gain<=0||target.hp+gain===target.hp)return 0;
 for(const [k,value] of pricePerHP)stock[k]=Math.max(0,stock[k]-gain*value);
 target.hp=Math.min(maximum,target.hp+gain);
 if(maximum-target.hp<1e-8)target.hp=maximum;
 return gain;
}

/* Spend 50% of a building's base cost over its entire missing HP. The
 * diplomacy-sensitive Georgian team bonus reduces repair resource prices 25%.
 * The worker pays; never heal a structure beyond what is affordable. */
function repairBuildingWithResources(worker,building,dt){
 if(!S||!worker||!building||!building.done||building.hp<=0||
  building.hp>=building.mh||!Number.isFinite(dt)||dt<=0||
  !Number.isFinite(building.mh)||building.mh<=0||
  !S.res?.[worker.t]||!B[building.k]||
  (building.t!==worker.t&&diplomacyRelation(worker.t,building.t)!=='ally'))return 0;
 // Binary fractions can leave a 200-HP house at 199.99999999999994.
 // Close only machine-scale remainders; ordinary health needs paid repairs.
 if(building.mh-building.hp<1e-8){building.hp=building.mh;return 0}
 const definition=B[building.k];
 const price=typeof civilizationBuildingCost==='function'?
  civilizationBuildingCost(building.k,building.t):definition.cost||{};
 const share=typeof civilizationTeamBonusFactor==='function'?
  civilizationTeamBonusFactor(worker.t,'buildingRepairCost'):1;
 const resource=S.res[worker.t],cost={};
 for(const k of ['f','w','g','s']){
  // Town Centres consume twice their original wood but no stone on repair.
  const base=building.k==='tc'?(k==='w'?(price.w||0)*2: k==='s'?0:(price[k]||0)):(price[k]||0);
  const unit=base*.5*share/building.mh;
  if(unit>0)cost[k]=unit;
 }
 let rate;
 if(definition.repairRate){
  const requiredResources=Object.keys(cost);
  const lead=S.us.find(unit=>unit.k==='vil'&&unit.o==='b'&&unit.tg===building&&unit.hp>0&&!unit.ld&&
   (unit.t===building.t||diplomacyRelation(unit.t,building.t)==='ally')&&d2(unit.x,unit.y,building)<=1.1&&
   requiredResources.every(k=>S.res[unit.t]?.[k]>0));
  rate=definition.repairRate*dt*(lead&&lead!==worker?.5:1);
 }else{
  rate=building.mh*dt/(S.tech[worker.t]?.crane?32:40)*
   (worker.k==='vil'&&S.civ?.[worker.t]===40?1.05:1)*
   (typeof georgianChurchWorkRate==='function'?georgianChurchWorkRate(worker):1);
 }
 rate*=typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(worker.t,'repairWorkRate'):1;
 let gain=Math.min(building.mh-building.hp,Math.max(0,rate));
 for(const [k,unit] of Object.entries(cost))gain=Math.min(gain,Math.max(0,resource[k])/unit);
 if(gain<=1e-9)return 0;
 for(const [k,unit] of Object.entries(cost))resource[k]=Math.max(0,resource[k]-gain*unit);
 building.hp=Math.min(building.mh,building.hp+gain);
 if(building.mh-building.hp<1e-8)building.hp=building.mh;
 return gain;
}
