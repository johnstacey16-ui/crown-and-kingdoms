/* Transport landing, explicit trade route admission and trade simulation.
 * Loaded before simulation.js; classic scripts share the same runtime. */
// Find accessible water staging beside a free beach with one multi-goal A* search.
function transportLandingRoute(u,x,y){
 if(!S||!u||u.k!=='trn'||!Number.isFinite(u.x)||!Number.isFinite(u.y)||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=W||y>=H)return null;
 /* Only units in the landing search square can block a candidate beach tile. */
 const occupied=new Set(),minX=Math.max(0,(x|0)-5),maxX=Math.min(W-1,(x|0)+5),minY=Math.max(0,(y|0)-5),maxY=Math.min(H-1,(y|0)+5);
 for(const v of S.us)if(v&&v.hp>0&&!v.ld&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=minX&&v.x<maxX+1&&v.y>=minY&&v.y<maxY+1)occupied.add((v.y|0)*W+(v.x|0));
 const staging=new Map();
 for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
  const bx=(x|0)+dx,by=(y|0)+dy;
  if(bx<=0||by<=0||bx>=W-1||by>=H-1)continue;
  const offsetX=bx+.5-x,offsetY=by+.5-y,idx=by*W+bx,dist2=offsetX*offsetX+offsetY*offsetY;
  if(dist2>25||S.g[idx]||S.nd[idx]||S.wt[idx]===1||occupied.has(idx))continue;
  for(let dir=0;dir<8;dir++){
   const direction=D8[dir],ox=direction[0],oy=direction[1],sx=bx+ox,sy=by+oy;
   if(sx<0||sy<0||sx>=W||sy>=H)continue;
   const si=sy*W+sx;
   if(S.wt[si]!==1||S.nd[si])continue;
   if(ox&&oy&&(S.wt[by*W+sx]!==1||S.wt[sy*W+bx]!==1||S.nd[by*W+sx]||S.nd[sy*W+bx]))continue;
   const prev=staging.get(si);
   if(!prev||dist2<prev.dist2)staging.set(si,{bx,by,dist2});
  }
 }
 if(!staging.size)return null;
 const goal=(a,b)=>staging.has(b*W+a);
 goal.hx=x;goal.hy=y;goal.hr=7;
 const route=path(u,goal);
 if(!route||!route.length)return null;
 const end=route[route.length-1],tile=staging.get((end[1]|0)*W+(end[0]|0));
 return tile?{route,beach:[tile.bx,tile.by]}:null;
}
/* Check current position and diplomacy on the host, including after loading a save. */
function caravanseraiAuraActive(u){
 if(u.k!=='cart'||u.ld||u.hp<=0)return false;
 const radius=B.caravanserai.tradeAura.radius;
 // Moving, damaged carts can query coverage twice per tick. Check range
 // before diplomacy and stop at the first eligible inn, even in overlaps.
 for(const b of S.bs){
  if(b?.k!=='caravanserai'||!b.done||!(b.hp>0))continue;
  const dx=u.x-b.x-b.s/2,dy=u.y-b.y-b.s/2;
  if(dx*dx+dy*dy<=radius*radius&&(b.t===u.t||diplomacyRelation(u.t,b.t)==='ally'))return true;
 }
 return false;
}
/* Direct orders and production rallies share route admission and initialization. */
function validTradePartner(team,target,endpoint=null){
 return !!(target&&S.bs.includes(target)&&Array.isArray(target.q)&&target.done&&target.hp>0&&
  (target.k==='market'||target.k==='dock')&&(!endpoint||target.k===endpoint)&&
  Number.isInteger(target.t)&&target.t>=0&&target.t<S.teamN&&target.t!==team&&(S.humanTeams?.includes(team)||!isHostile(team,target.t)));
}
function planTradeRoute(u,target,producer=null){
 if(!u||u.hp<=0||u.ld||!['cart','cog'].includes(u.k))return false;
 const endpoint=u.k==='cart'?'market':'dock';
 if(!validTradePartner(u.t,target,endpoint))return false;
 const dist2=b=>{const sz=b.s||0,dx=Math.max(b.x-u.x,0,u.x-b.x-sz),dy=Math.max(b.y-u.y,0,u.y-b.y-sz);return dx*dx+dy*dy};
 const sources=producer?(S.bs.includes(producer)?[producer]:[]):S.bs;
 const homes=sources.filter(b=>b.t===u.t&&b.k===endpoint&&b.done&&b.hp>0).map(b=>({b,d:dist2(b)})).sort((a,b)=>a.d-b.d);
 let home=null;for(let j=0;j<Math.min(24,homes.length);j++){const candidate=homes[j].b;if(path(u,goalNear(candidate,1))){home=candidate;break}}
 const route=home?path(u,goalNear(target,1)):null;
 return route?{home,target,route}:null;
}
function applyTradeRoute(u,{home,target,route}){
 const key=b=>[b.t,b.k,b.x,b.y].join(':');
 u.tradeFromKey=key(home);u.tradeDestKey=key(target);u.tradeReturning=false;clearTradeCargo(u);
 u.tradePaused=false;u.manualTradeMove=false;u.tradeSourceWait=0;u.trWait=0;u.tg=null;u.o='m';u.p=route;u.rp=1;
 u.pt=null;u.as=0;u.guardTarget=null;
 return true;
}
function assignTradeRoute(u,target,producer=null){
 const plan=planTradeRoute(u,target,producer);
 return !!plan&&applyTradeRoute(u,plan);
}
function clearTradeCargo(u){u.tradeCargo=0;if(u.k==='cog'||u.tradeCargoWood!==undefined)u.tradeCargoWood=0}
function orderCogTradeMode(units,mode,team){
 if(!['gold','wood','split'].includes(mode)||!units?.length||units.some(u=>!u||u.t!==team||u.k!=='cog'||u.hp<=0||u.ld||!S.us.includes(u)))return false;
 for(const u of units)u.tradeMode=mode;
 return true;
}
// The resource split is chosen when the ship loads, not when it delivers.
// Integer rounding leaves an odd extra base unit in gold. Gold bonuses never
// turn into wood; an already earned load does not change when mode changes.
function tradeBaseCargo(u,distance){
 if(!Number.isFinite(distance)||distance<0)return 0;
 const base=Math.max(2,Math.round(distance*.35));
 return grandTrunkRoadActive(u.t)?Math.round(base*1.1):base;
}
function tradeCargoGoldMultiplier(team){
 return (typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(team,'tradeGold'):1)*(S.tech?.[team]?.rorCoinage?1.15:1);
}
function loadTradeCargo(u,distance){
 const base=tradeBaseCargo(u,distance),mode=u.k==='cog'?u.tradeMode:'gold';
 const wood=mode==='wood'?base:mode==='split'?Math.floor(base/2):0;
 u.tradeCargo=wood+Math.round((base-wood)*tradeCargoGoldMultiplier(u.t));
 if(u.k==='cog')u.tradeCargoWood=wood;
}
function deliverTradeCargo(u){
 const total=Number.isSafeInteger(u.tradeCargo)&&u.tradeCargo>0?u.tradeCargo:0;
 if(u.tradeCargoWood!==undefined&&(u.k!=='cog'||!Number.isSafeInteger(u.tradeCargoWood)||u.tradeCargoWood<0||u.tradeCargoWood>total)){clearTradeCargo(u);return}
 const wood=u.k==='cog'?u.tradeCargoWood||0:0;
 const gold=total-wood,bank=S.res[u.t],canAdd=(r,n)=>!n||Number.isFinite(bank?.[r])&&bank[r]>=0&&bank[r]<=Number.MAX_SAFE_INTEGER-n;
 if(total&&bank&&canAdd('g',gold)&&canAdd('w',wood)){
  if(gold)bank.g+=gold;if(wood)bank.w+=wood;
  const fraction=typeof civilizationTeamBonusAdd==='function'?civilizationTeamBonusAdd(u.t,'tradeFood'):0;
  const food=gold>0&&fraction>0?Math.round(gold*fraction):0;if(food&&canAdd('f',food))bank.f+=food;
  if(u.t===0)note(U[u.k].n+' delivered '+[gold?'+'+gold+' gold':'',wood?'+'+wood+' wood':''].filter(Boolean).join(' and '));
 }
 clearTradeCargo(u);
}
// Trade income for a completed trip is computed when cargo is earned.
function tradeTripGold(u,distance){
 return Math.round(tradeBaseCargo(u,distance)*tradeCargoGoldMultiplier(u.t));
}
function tickTrader(u,dt){
 const player=u.t===0||S.humanTeams?.includes(u.t);
 const endpoint=u.k==='cog'?'dock':'market',keyOf=b=>[b.t,b.k,b.x,b.y].join(':');
 // AoE2 DE Xbox fidelity: trade units follow their assigned routes; they do not
 // autonomously flee enemy forces or choose a new escape destination.
 let src=u.tradeFromKey?S.bs.find(b=>keyOf(b)===u.tradeFromKey&&b.t===u.t&&b.k===endpoint&&b.done&&b.hp>0):null;
 if(!src){
  // A lost home depot must not silently reassign the player's trade route.
  if(player){u.tradePaused=true;u.tradeFromKey=null;u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);u.o='i';u.p=[];u.rp=0;return}
  if((u.tradeSourceWait||0)>0){u.tradeSourceWait=Math.max(0,u.tradeSourceWait-dt);u.o='i';u.p=[];u.rp=0;return}
  const footprintSq=b=>{const sz=b.s||0,dx=Math.max(b.x-u.x,0,u.x-(b.x+sz)),dy=Math.max(b.y-u.y,0,u.y-(b.y+sz));return dx*dx+dy*dy};
  const sources=S.bs.filter(b=>b.t===u.t&&b.k===endpoint&&b.done&&b.hp>0).map(b=>({b,dist2:footprintSq(b)})).sort((a,b)=>a.dist2-b.dist2);
  src=null;
  for(let i=0;i<Math.min(24,sources.length);i++){const depot=sources[i].b;if(path(u,goalNear(depot,1))){src=depot;break}}
  u.tradeFromKey=src?keyOf(src):null;u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);u.p=[];u.rp=0;
 }
 if(!src){if(player&&u.tradeDestKey){u.tradePaused=true;u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u)}u.tradeSourceWait=4;u.o='i';u.p=[];u.rp=0;return}
 u.tradeSourceWait=0;
 let dest=u.tradeDestKey?S.bs.find(b=>keyOf(b)===u.tradeDestKey&&validTradePartner(u.t,b,endpoint)):null;
 if(!dest){
  // Player trade routes require an explicit foreign market/dock order.
  // Do not silently pick a replacement destination on the player's behalf.
  if(player){u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);u.p=[];u.rp=0;u.o='i';u.tradePaused=true;return}
  u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);u.p=[];u.trWait=(u.trWait||0)-dt;
  if(u.trWait>0){u.o='i';u.p=[];u.rp=0;return}
  /* Filter threats once per trade route selection, and use squared corridor checks. */
  const threats=S.us.filter(e=>e&&e.hp>0&&!e.ld&&isHostile(u.t,e.t)&&U[e.k]?.dmg>0&&!!U[e.k].sh===!!U[u.k].sh);
  const candidates=S.bs.filter(b=>{const dx=b.x-src.x,dy=b.y-src.y;return b.done&&b.hp>0&&b.k===endpoint&&Number.isInteger(b.t)&&b.t>=0&&b.t<S.teamN&&b.t!==u.t&&!isHostile(u.t,b.t)&&dx*dx+dy*dy>=36}).map(b=>{
   const dx=b.x-src.x,dy=b.y-src.y,denom=dx*dx+dy*dy,distance=Math.sqrt(denom);
   let danger=0;
   for(const e of threats){
    const fraction=Math.max(0,Math.min(1,((e.x-src.x)*dx+(e.y-src.y)*dy)/denom));
    const ox=e.x-(src.x+fraction*dx),oy=e.y-(src.y+fraction*dy);
    if(ox*ox+oy*oy<49)danger++;
   }
   return {b,score:distance-danger*12}
  }).sort((a,b)=>b.score-a.score);
  dest=null;
  for(const {b} of candidates.slice(0,24)){
   if(!validTradePartner(u.t,b,endpoint))continue;
   const route=path(u,goalNear(b,1));
   if(!route)continue;
   dest=b;
   u.p=route;
   u.rp=1;
   break;
  }
  if(!dest){u.trWait=6;u.o='i';u.p=[];u.rp=0;return}
  u.tradeDestKey=keyOf(dest);u.trWait=0;
 }
 const goal=u.tradeReturning?src:dest;
 if(d2(u.x,u.y,goal)<=1.1){
  u.p=[];u.rp=0;
  if(u.tradeReturning){deliverTradeCargo(u);u.tradeReturning=false;u.tradeSourceWait=0;}
  else{
   const distance=Math.hypot((src.x+src.s/2)-(dest.x+dest.s/2),(src.y+src.s/2)-(dest.y+dest.s/2));
   loadTradeCargo(u,distance);
   u.tradeReturning=true;u.rp=0;
  }
  u.o='i';return;
 }
 if(!u.p.length||u.rp<=0){
  const p=path(u,goalNear(goal,1));u.rp=1;
  if(!p){if(u.tradeReturning){u.tradeFromKey=null;clearTradeCargo(u);u.tradeReturning=false}else u.tradeDestKey=null;u.p=[];u.rp=0;u.trWait=5;u.o='i';return}
  u.p=p;
 }
 // Trade delivery uses a tighter footprint range than ordinary ground moves.
 u.o='m';walk(u,dt,true)
}

function siegeCarrierCapacity(kind){return kind==='ram'?6:kind==='siegeTower'?10:0}
function siegePassengerKind(kind){
 return kind==='vil'||INFARM.has(kind)&&kind!=='warpriest'||
  ARCHARM.has(kind)&&!U[kind]?.mt&&!CAVARM.has(kind);
}
function siegeCanBoard(ram,unit){
 return siegeCarrierCapacity(ram?.k)>0&&ram.hp>0&&!ram.ld&&unit?.hp>0&&!unit.ld&&
  unit.t===ram.t&&siegePassengerKind(unit.k);
}
function ramInfantryCount(ram){
 return (ram.cg||[]).filter(unit=>unit.hp>0&&unit.ld===ram&&unit.t===ram.t&&
  INFARM.has(unit.k)&&unit.k!=='warpriest').length;
}
function siegeBoardingRoutes(ram,units){
 if(!S.us.includes(ram)||!units.length||new Set(units).size!==units.length||
  units.some(unit=>!S.us.includes(unit)||!siegeCanBoard(ram,unit)))return null;
 const cargo=ram.cg||[];
 if(!Array.isArray(cargo)||new Set(cargo).size!==cargo.length||cargo.some(unit=>
  !S.us.includes(unit)||unit.hp<=0||unit.ld!==ram||unit.t!==ram.t||!siegePassengerKind(unit.k)))return null;
 const reserved=S.us.filter(unit=>unit.o==='B'&&unit.tg===ram&&siegeCanBoard(ram,unit)&&!units.includes(unit)).length;
 if(cargo.length+reserved+units.length>siegeCarrierCapacity(ram.k))return null;
 const routes=units.map(unit=>path(unit,goalNear(ram,1.7)));
 return routes.every(Boolean)?routes:null;
}
function orderSiegeBoarding(ram,units){
 const routes=siegeBoardingRoutes(ram,units);
 if(!routes)return false;
 units.forEach((unit,i)=>{
  unit.o='B';unit.tg=ram;unit.p=routes[i];unit.rp=1;
  unit.pt=null;unit.as=0;unit.autoWorker=0;unit.guardTarget=null;unit.ret=0;
  unit.retreating=false;unit.retreatTarget=null;unit.retreatRestUntil=0;unit.retreatRouteRetryAt=0;
  unit.ut=null;unit.unloadBeach=null;unit.unloadRouteRetryAt=0;
 });
 return true;
}

/* Garrison healing, safe unloading and Town Bell shelter reservations. */
function dockBoardingRoute(ship,dock){
 return path(ship,goalNear(dock,1.3,.1));
}
function orderDockShelter(dock,ships){
 if(dock?.k!=='dock'||!dock.done||dock.hp<=0||!S.bs.includes(dock)||!ships.length||
  new Set(ships).size!==ships.length||ships.some(ship=>!S.us.includes(ship)||ship.hp<=0||ship.ld||!buildingGarrisonCanBoard(dock,ship)))return false;
 const cargo=dock.cg??[];
 if(!Array.isArray(cargo)||new Set(cargo).size!==cargo.length||
  cargo.some(ship=>!S.us.includes(ship)||ship.hp<=0||ship.ld!==dock||!buildingGarrisonAccepts(dock,ship)))return false;
 const alreadyOrdered=S.us.filter(ship=>ship.hp>0&&!ship.ld&&ship.o==='B'&&ship.tg===dock&&
  buildingGarrisonAccepts(dock,ship)&&!ships.includes(ship)).length;
 if(cargo.length+alreadyOrdered+ships.length>civilizationGarrisonCapacity(dock))return false;
 const routes=ships.map(ship=>dockBoardingRoute(ship,dock));
 if(routes.some(route=>!route))return false;
 ships.forEach((ship,index)=>{
  ship.o='B';ship.tg=dock;ship.p=routes[index];ship.rp=1;
  ship.pt=null;ship.as=0;ship.ret=0;ship.guardTarget=null;
  ship.ut=null;ship.unloadBeach=null;ship.unloadRouteRetryAt=0;
 });
 return true;
}
function healGarrison(b,dt){if(b.k==='house'||!b.cg?.length)return;const rate=S.tech[b.t]?.herbalMedicine ? .6 : .1;
 for(const u of b.cg)if(u&&S.us.includes(u)&&u.hp>0&&u.ld===b&&u.t===b.t)u.hp=Math.min(mhp(u),u.hp+rate*dt);
}
function unload(b,quiet=false,carrierDestroyed=false){
 const siege=siegeCarrierCapacity(b?.k)>0,dock=b?.k==='dock';
 if(!S||!b||!Number.isInteger(b.t)||!S.tech[b.t]||!Array.isArray(b.cg)||
  (siege?(!carrierDestroyed&&(b.hp<=0||b.ld||!S.us.includes(b))):(b.hp<=0&&!(dock&&carrierDestroyed))||!b.done||!B[b.k]||!civilizationGarrisonCapacity(b))){
  if(!quiet)note('Select a living garrison with units inside');return false;
 }
 const cg=b.cg.filter(c=>c&&c.hp>0&&c.ld===b&&c.t===b.t&&U[c.k]&&(dock?c.k==='fish':!U[c.k].sh));
 if(!cg.length){b.cg=[];if(!quiet)note('No living passengers in this garrison');return false}
 const size=Number.isInteger(b.s)&&b.s>0?b.s:1,baseX=Math.floor(b.x),baseY=Math.floor(b.y),spots=[];
 /* Only units near the garrison can occupy one of its possible unload tiles. */
 const occupied=new Set(),left=baseX-6,right=baseX+size+6,top=baseY-6,bottom=baseY+size+6;
 for(const u of S.us)if(u&&u.hp>0&&!u.ld&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=left&&u.x<right&&u.y>=top&&u.y<bottom)occupied.add((u.y|0)*W+(u.x|0));
 if(siege){
  // Regular release cannot place crew across a barrier. Only the dedicated
  // crossing order can move them to an isolated far side.
  for(const [x,y] of connectedLandingTiles(baseX,baseY,6,undefined,b.t).slice(1))
   if(!occupied.has(y*W+x))spots.push({x,y,score:(x-baseX)**2+(y-baseY)**2});
 }else for(let r=1;r<=(dock?1:6);r++){
  for(let dy=-r;dy<size+r;dy++)for(let dx=-r;dx<size+r;dx++){
   if(dx>=0&&dy>=0&&dx<size&&dy<size)continue;
   if(dx!==-r&&dy!==-r&&dx!==size+r-1&&dy!==size+r-1)continue;
   const x=baseX+dx,y=baseY+dy;
   if(x<=0||y<=0||x>=W-1||y>=H-1)continue;
   const idx=y*W+x;
   if(S.nd[idx]||occupied.has(idx))continue;
   if(dock){
    if(!S.wt[idx]||S.bs.some(other=>other.hp>0&&x>=other.x&&y>=other.y&&x<other.x+other.s&&y<other.y+other.s))continue;
   }else if(S.g[idx]||S.wt[idx]===1)continue;
   const gapX=Math.max(0,-dx,dx-size+1),gapY=Math.max(0,-dy,dy-size+1);
   spots.push({x,y,idx,score:gapX*gapX+gapY*gapY});
  }
  if(spots.length>=cg.length)break;
 }
 spots.sort((a,b)=>a.score-b.score);
 // A destroyed ram vacates its own tile. Survivors can use it if entirely surrounded.
 const center=baseY*W+baseX;
 const emergency=siege&&carrierDestroyed&&baseX>=0&&baseX<W&&baseY>=0&&baseY<H&&
  (!S.g[center]||S.gt[center]===b.t+1)&&S.wt[center]!==1&&!S.nd[center]?{x:baseX,y:baseY}:null;
 let released=0;
 for(const c of cg){
  const sp=spots[released]||emergency;
  if(!sp){if(!carrierDestroyed)break;c.hp=0;c.ld=null;continue}
  releasePassenger(c,sp.x,sp.y);released++;
 }
 b.cg=cg.filter(c=>c.ld===b);
 if(!quiet)note(released?(b.cg.length?'Garrison partially unloaded: '+released+' units':'Garrison unloaded: '+released+' units'):'No clear space to unload this garrison');
 return released>0;
}
function releasePassenger(unit,x,y){
 unit.x=x+.5;unit.y=y+.5;unit.ld=null;unit.o='i';unit.tg=null;unit.ut=null;unit.pt=null;
 unit.as=0;unit.p=[];unit.rp=0;
}

function openLandingTile(x,y,gateTeam){
 const i=y*W+x;
 return x>=0&&x<W&&y>=0&&y<H&&(!S.g[i]||(Number.isInteger(gateTeam)&&S.gt[i]===gateTeam+1))&&S.wt[i]!==1&&!S.nd[i];
}
function connectedLandingTiles(sx,sy,radius,allowed=()=>true,originTeam){
 // A carrier may stand on its own gate. Only open ground can receive passengers or extend the search.
 if(!openLandingTile(sx,sy,originTeam))return [];
 const queue=[[sx,sy]],seen=new Set([sy*W+sx]);
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
   const nx=x+dx,ny=y+dy,key=ny*W+nx;
   if(Math.abs(nx-sx)+Math.abs(ny-sy)>radius||seen.has(key)||
     !allowed(nx,ny)||!openLandingTile(nx,ny))continue;
   seen.add(key);queue.push([nx,ny]);
  }
 }
 return queue;
}
function siegeTowerEligibleWall(team,wall){
 return wall?.hp>0&&wall.done&&wall.s===1&&['wall','palisade'].includes(wall.k)&&isHostile(team,wall.t);
}
function siegeTowerWallTarget(tower,wall){
 return tower?.k==='siegeTower'&&tower.hp>0&&!tower.ld&&tower.cg?.length>0&&
  siegeTowerEligibleWall(tower.t,wall)&&S.bs.includes(wall);
}
function wallLandingSpots(wall,approach){
 if(!Array.isArray(approach)||approach.length!==2||!approach.every(Number.isInteger))return [];
 const dx=wall.x-approach[0],dy=wall.y-approach[1];
 if(Math.abs(dx)+Math.abs(dy)!==1||!openLandingTile(...approach))return [];
 const sx=wall.x+dx,sy=wall.y+dy;
 const queue=connectedLandingTiles(sx,sy,3,(x,y)=>(x-wall.x)*dx+(y-wall.y)*dy>=1);
 const occupied=new Set(S.us.filter(u=>u.hp>0&&!u.ld).map(u=>(u.y|0)*W+(u.x|0)));
 return queue.filter(([x,y])=>!occupied.has(y*W+x));
}
function orderSiegeTowerCrossing(tower,wall){
 if(!siegeTowerWallTarget(tower,wall)||!S.us.includes(tower))return false;
 const dx=tower.x-wall.x-.5,dy=tower.y-wall.y-.5;
 const approach=Math.abs(dx)>=Math.abs(dy)?[wall.x+Math.sign(dx),wall.y]:[wall.x,wall.y+Math.sign(dy)];
 const crew=tower.cg.filter(unit=>unit.hp>0&&unit.ld===tower&&unit.t===tower.t);
 if(!crew.length||wallLandingSpots(wall,approach).length<crew.length)return false;
 const route=path(tower,gp(approach[0]+.5,approach[1]+.5,.4));
 if(!route)return false;
 tower.o='sw';tower.tg=wall;tower.ut=approach;tower.p=route;tower.rp=1;
 tower.pt=null;tower.guardTarget=null;tower.retreating=false;tower.retreatTarget=null;
 return true;
}
function tickSiegeTowerCrossing(tower,dt){
 const wall=tower.tg;
 const stop=message=>{tower.o='i';tower.tg=null;tower.ut=null;tower.p=[];tower.rp=0;if(message&&tower.t===0)note(message)};
 if(!siegeTowerWallTarget(tower,wall)){stop('Wall crossing cancelled');return}
 if(!Array.isArray(tower.ut)||!openLandingTile(...tower.ut)){stop('The approach to the wall is blocked');return}
 const x=tower.ut[0]+.5,y=tower.ut[1]+.5;
 if(Math.hypot(tower.x-x,tower.y-y)>.18){
  if(!tower.p.length||tower.rp<=0){
   const route=path(tower,gp(x,y,.4));
   if(!route){stop('No route to that wall');return}
   tower.p=route;tower.rp=.8;
  }
  walk(tower,dt,true);return;
 }
 const spots=wallLandingSpots(wall,tower.ut),crew=tower.cg.filter(unit=>unit.hp>0&&unit.ld===tower&&unit.t===tower.t);
 if(!crew.length||spots.length<crew.length){stop('The far side of the wall is blocked');return}
 crew.forEach((unit,i)=>releasePassenger(unit,...spots[i]));
 tower.cg=[];stop('Crew crossed the wall');
}
function townBell(t){
 const workers=S.us.filter(u=>u.t===t&&u.k==='vil'&&u.hp>0&&!u.ld);
 const shelters=S.bs.filter(b=>b.t===t&&b.done&&b.hp>0&&b.k!=='dock'&&civilizationGarrisonCapacity(b)&&!khmerHouseNeedsEvacuation(b));
 const occupancy=new Map(),living=new Set(S.us);
 for(const b of shelters){
  const residents=new Set();
  for(const passenger of (Array.isArray(b.cg)?b.cg:[]))
   if(passenger&&living.has(passenger)&&passenger.hp>0&&passenger.t===t&&passenger.ld===b)residents.add(passenger);
  occupancy.set(b,residents.size);
 }
 for(const v of S.us)if(v.hp>0&&v.t===t&&v.o==='B'&&occupancy.has(v.tg))occupancy.set(v.tg,occupancy.get(v.tg)+1);
 let sent=0;
 for(const u of workers){
  let shelter=null,best=Infinity;
  for(const b of shelters){
   const ownReservation=u.o==='B'&&u.tg===b?1:0;
   if((occupancy.get(b)||0)-ownReservation>=civilizationGarrisonCapacity(b))continue;
   const sz=b.s||0,dx=Math.max(b.x-u.x,0,u.x-(b.x+sz)),dy=Math.max(b.y-u.y,0,u.y-(b.y+sz)),distanceSq=dx*dx+dy*dy;
   if(distanceSq<best){best=distanceSq;shelter=b}
  }
  if(!shelter)continue;
  if(u.o==='B'&&occupancy.has(u.tg))occupancy.set(u.tg,Math.max(0,occupancy.get(u.tg)-1));
  u.p=[];u.pt=null;u.as=0;u.o='B';u.tg=shelter;u.ut=null;
  occupancy.set(shelter,(occupancy.get(shelter)||0)+1);sent++;
 }
 if(t===0)note(sent?'Town Bell: '+sent+' villagers sent to shelter':'No available shelter space for villagers');
 return sent;
}

/* Player unit-order helpers, relocated unchanged from the main simulation.
 * Classic globals stay callable from input, controller menus and network orders. */
function stopSel(){for(const u of S.sel)if(!u.q){u.o='i';u.p=[];u.tg=null;u.pt=null;u.autoWorker=0;u.guardTarget=null;if(u.k==='treb')u.trebSwitch=null;if(u.k==='cart'||u.k==='cog'){u.tradePaused=true;u.manualTradeMove=false;}}if(!S.sel.length&&S.herdSelected&&stopHerdable(S.herdSelected,0)){note('Sheep stopped');return}note('Stopped')}
function regroup(){const us=S.sel.filter(u=>!u.q);if(!us.length)return;orderSel(null,us.reduce((a,u)=>a+u.x,0)/us.length,us.reduce((a,u)=>a+u.y,0)/us.length);note('Regrouping')}
// Buildings do not have a unit movement type. Land troops keep their existing
// building targets; ships may protect completed naval buildings such as Docks.
function guardTargetCompatible(u,target){
 if(!u||!target||!U[u.k])return false;
 return target.q?!!B[target.k]&&(!U[u.k].sh||!!B[target.k].wat):!!U[target.k]&&!!U[u.k].sh===!!U[target.k].sh;
}
function orderGuardFollow(wx,wy,kind){
 const target=pick(wx,wy),ship=!!(target&&U[target.k]&&U[target.k].sh);
 if(!target||(!U[target.k]&&!target.q)||target.hp<=0||(target.q&&!target.done)||(target.t!==0&&diplomacyRelation(0,target.t)!=='ally')){
  note('Choose a living friendly unit or completed building');return false;
 }
 const units=S.sel.filter(u=>!u.q&&u.t===0&&u.hp>0&&!u.ld&&u!==target&&u.k!=='vil'&&u.k!=='cart'&&u.k!=='cog'&&guardTargetCompatible(u,target));
 if(!units.length){note(target.q&&B[target.k]?.wat?'Select military units or ships for a friendly Dock':ship?'Select ships to guard/follow a friendly ship':'Select military units to guard/follow a friendly unit or building');return false}
 for(const u of units){u.o=kind;u.tg=target;u.guardTarget=null;u.p=[];u.pt=null;u.as=0;u.autoWorker=0;u.rp=0}
 note((kind==='F'?'Following ':'Guarding ')+(U[target.k]?.n||B[target.k]?.n||'target')+' with '+units.length+' unit'+(units.length===1?'':'s'));
 return true;
}
/* Appending a leg preserves the saved path and leaves it intact on failure. */
function canQueueMarchWaypoint(unit){
 return !!unit&&unit.hp>0&&!unit.ld&&!unit.retreating&&U[unit.k]&&
  !['vil','fish','cart','cog','trn','mon','missionary','king'].includes(unit.k)&&(unit.o==='i'||unit.o==='m');
}
function appendMarchWaypoint(selection,team,wx,wy){
 if(!S||!Number.isFinite(wx)||!Number.isFinite(wy)||wx<0||wy<0||wx>=W||wy>=H)return {eligible:0,queued:0,blocked:0};
 const units=[...new Set(selection)].filter(u=>canQueueMarchWaypoint(u)&&u.t===team&&S.us.includes(u));
 let queued=0,blocked=0;
 for(const u of units){
  const old=u.o==='m'&&Array.isArray(u.p)&&u.p.length?u.p:null;
  const last=old?.[old.length-1];
  const validLast=Array.isArray(last)&&last.length===2&&last.every(Number.isFinite);
  const origin=validLast?{x:last[0],y:last[1],t:u.t,sh:u.sh}:u;
  const route=path(origin,gp(wx,wy,.8))||path(origin,gp(wx,wy,2));
  if(!route?.length){blocked++;continue}
  const append=old&&validLast&&route[0][0]===last[0]&&route[0][1]===last[1]?route.slice(1):route;
  if((old?.length||0)+append.length>Math.min(W*H,512)){blocked++;continue}
  if(!append.length){queued++;continue}
  u.p=old?old.concat(append):append;
  u.o='m';u.tg=null;u.pt=null;u.as=0;u.autoWorker=0;u.guardTarget=null;u.rp=0;
  queued++;
 }
 return {eligible:units.length,queued,blocked};
}
function patrol(wx,wy,once){
 if(!S||!Array.isArray(S.sel)||!Array.isArray(S.us)||!Number.isFinite(wx)||!Number.isFinite(wy)||wx<0||wy<0||wx>=W||wy>=H)return false;
 let n=0;
 // Only current, controlled military entities may receive a solo patrol.
 // A fresh manual order cancels old guard interception/retreat/auto-scout state.
 for(const u of new Set(S.sel))if(u&&u.hp>0&&!u.ld&&u.t===0&&S.us.includes(u)&&U[u.k]&&!u.q&&
  !['vil','fish','cart','cog','trn','mon','missionary','king'].includes(u.k)){
  u.pt={a:[u.x,u.y],b:[wx,wy],to:1,once:!!once};u.o='p';u.tg=null;u.p=[];u.rp=0;
  u.guardTarget=null;u.as=0;u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;
  u.wind=0;u.windTarget=null;n++;
 }
 if(n)note('Patrolling with '+n+' unit'+(n===1?'':'s'));
 else note('Select living, ungarrisoned military units or warships to patrol');
 return n>0;
}
const GROUND_ATTACK_UNITS=new Set(['rorStoneThrower','rorCatapultShip','tractionTreb','mountedTreb','catapultGalleon','rocketCart','mang','treb','bomb','houfnice','dromon']);
function groundAttackUnit(unit){return GROUND_ATTACK_UNITS.has(unit.k)&&unit.st!==4}
function validGroundAttackPoint(point,width,height){
 return Number.isFinite(point?.x)&&Number.isFinite(point.y)&&point.x>=0&&point.x<width&&point.y>=0&&point.y<height;
}
function groundAttackRoute(unit,point){
 const distance=Math.hypot(unit.x-point.x,unit.y-point.y);
 const min=attackMinimumRange(unit),max=attackRange(unit);
 if(distance>=min&&distance<=max)return [];
 return unit.st===2?null:path(unit,goalNear(point,max-.4,min));
}
function orderGroundAttack(units,point,team){
 if(!validGroundAttackPoint(point,W,H)||!units.length||units.some(u=>
  !u||u.t!==team||u.hp<=0||u.ld||!S.us.includes(u)||!groundAttackUnit(u)||!validGroundAttackPoint(u,W,H)))return false;
 const routes=units.map(u=>groundAttackRoute(u,point));
 if(routes.some(route=>!route))return false;
 for(let i=0;i<units.length;i++){
  const u=units[i];
  u.o='ag';u.ag={x:point.x,y:point.y};u.p=routes[i];u.rp=.7;
  u.tg=null;u.pt=null;u.guardTarget=null;u.as=0;u.autoWorker=0;
  u.wind=0;u.windTarget=null;u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.retreatRouteRetryAt=0;
 }
 return true;
}
function updateGroundAttack(unit,dt){
 const point=unit.ag;
 if(!groundAttackUnit(unit)||!validGroundAttackPoint(point,W,H)){
  unit.o='i';unit.ag=null;unit.p=[];return;
 }
 const distance=Math.hypot(unit.x-point.x,unit.y-point.y);
 if(distance>=attackMinimumRange(unit)&&distance<=attackRange(unit)){
  unit.p=[];
  if(unit.k==='treb'&&!trebuchetReady(unit,false,dt))return;
  if(unit.cd<=0){
   sfx('launch',unit.x,unit.y);
   const shot={x:unit.x,y:unit.y,tx:point.x,ty:point.y,t:null,ground:true,a:{k:unit.k,t:unit.t,x:unit.x,y:unit.y,...friendlyFireSource(unit)}};
   if(unit.k==='treb'&&warwolfActive(unit))shot.a.warwolf=true;
   const speedBonus=projectileSpeedBonus(unit);
   if(speedBonus>0)shot.speedBonus=speedBonus;
   if(unit.k==='dromon')launchDromonVolley(shot);else if(unit.k==='rocketCart')launchRocketVolley(shot);else{S.pj.push(shot);if(unit.k==='tractionTreb')launchWuSittingTiger(shot);}
   unit.cd=attackReload(unit);
  }
  return;
 }
 if(!unit.p.length||unit.rp<=0||unit.st===2){
  const route=groundAttackRoute(unit,point);
  if(!route){unit.o='i';unit.ag=null;unit.p=[];return;}
  unit.p=route;unit.rp=.7;
 }
 walk(unit,dt);
}
function subg(d){const fresh=!(S.all&&S.sel.length&&S.sel.every(u=>S.all.includes(u))),base=fresh?S.sel.filter(u=>!u.q):S.all.filter(u=>u.hp>0),ks=[...new Set(base.map(u=>u.k))];if(ks.length<2)return false;if(fresh)S.si=0;S.all=base;S.si=((S.si||0)+d+ks.length+1)%(ks.length+1);S.sel=S.si?base.filter(u=>u.k===ks[S.si-1]):base;note('Group: '+(S.si?U[ks[S.si-1]].n+' x'+S.sel.length:'all '+base.length));return true}
function unitStanceName(v){return ['Aggressive','Defensive','Stand ground','Passive','No Attack'][v]}
function applyUnitStance(u,v){
 if(!u||!Number.isInteger(v)||v<0||v>4)return false;
 u.st=v;
 // Passive ends automatic patrol/Guard interceptions but leaves deliberate
 // player-directed attacks alone. No Attack cancels all attack/conversion orders.
 if((v===4||v===3&&u.o==='a'&&(u.pt||u.guardTarget))&&(u.o==='a'||u.o==='v'||u.o==='ag')){
  const target=u.guardTarget,guard=u.o==='a'&&target&&(S.us.includes(target)||S.bs.includes(target))&&target.hp>0&&!target.ld&&(!target.q||target.done)&&(target.t===u.t||diplomacyRelation(u.t,target.t)==='ally')&&guardTargetCompatible(u,target);
  u.o=guard?'G':u.o==='a'&&u.pt?'p':'i';u.tg=guard?target:null;
  u.guardTarget=null;u.p=[];u.rp=0;u.wind=0;u.windTarget=null;u.ag=null;
 }
 return true;
}
function setStance(v){
 if(!Number.isInteger(v)||v<0||v>4)return false;
 for(const u of controlGroupMembers(S.sel))if(!u.q&&u.k!=='vil')applyUnitStance(u,v);
 note(unitStanceName(v)+' stance');menu=null;return true;
}
