/* Pooled collision separation and shared terrain-safe movement.
 * Invoked after all classic scripts have loaded. Ordinary movement retains
 * its endpoint tolerance; precise trade approaches opt out at the final tile. */
/* Unit speed upgrades and terrain-safe movement share one owner. */
function unitSpeed(u){return baseUnitSpeed(u)*(typeof romeKindFactor==='function'?romeKindFactor(u.t,'speed',u.k):1)*(u.k==='mon'&&S.tech?.[u.t]?.rorPolytheism?1.2:1)*(u.k==='cart'&&typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(u.t,'cartSpeed'):1)*(u.k==='companion'&&S.civ?.[u.t]===59&&S.tech?.[u.t]?.chronSarissophoroi&&u.o==='a'&&S.t>=(u.companionChargeAt||0)?1.2:1)*(S.civ?.[u.t]===60&&S.tech?.[u.t]?.chronBattleDrills&&INFARM.has(u.k)?1.1:1)*((S.civ?.[u.t]===57&&u.k==='hoplite')?1.1:1)*((S.civ?.[u.t]===57&&S.tech?.[u.t]?.chronDelian&&['arc','xbow'].includes(u.k))?1.15:1)*sunJianRate(u)*(u.k==='jian'&&u.hp<45?1.1:1)*(S.civ?.[u.t]===53&&S.age?.[u.t]>=2&&(LAND_SIEGE_WEAPONS.has(u.k)||['louChuan','catapultGalleon','dromon','cgal'].includes(u.k))?(S.age[u.t]===3?1.15:1.1):1)*(S.civ?.[u.t]===48&&['varangian','longship'].includes(u.k)?1.1:1)*(S.civ?.[u.t]===46&&S.tech?.[u.t]?.ut46&&['arc','xbow','champi'].includes(u.k)?1.15:1)*(Number.isFinite(u.bolasSlowedUntil)&&u.bolasSlowedUntil>S.t?0.65:Number.isFinite(u.whiteSlowUntil)&&u.whiteSlowUntil>S.t?.85:1)}
function sunJianRate(u){
 if(!S.civ?.includes(55)||!u||!Number.isFinite(u.x)||!Number.isFinite(u.y)||!(U[u.k]?.dmg>0)||['vil','tw','cs','tca','dka','bta'].includes(u.k))return 1;
 return S.us.some(h=>h!==u&&h.k==='sunJian'&&h.hp>0&&!h.ld&&S.civ?.[h.t]===55&&(h.t===u.t||diplomacyRelation(h.t,u.t)==='ally')&&Math.hypot(h.x-u.x,h.y-u.y)<=10)?1.15:1;
}
function baseUnitSpeed(u){
 const tech=S.tech[u.t]||{};
 const caravan=tech.caravan&&(u.k==='cart'||u.k==='cog')?(S.civ?.[u.t]===50?1.3:1.2):1;
 if(U[u.k]?.sh&&typeof navalOverhaulActive==='function'&&navalOverhaulActive(S.civ?.[u.t])){
  const base=u.k==='hulk'?HULK_TIERS[hulkTier(u.t)].speed:
   burmeseWarshipProfile(u.k,u.t)?.speed??U[u.k].sp;
  const clinker=tech.clinkerConstruction?1.1:1;
  return base*caravan*clinker*(tech.clinkerConstruction&&tech.carvelHull?1.1:1)*(S.civ?.[u.t]===43?1.1:1);
 }
 const berberSpeed=S.civ?.[u.t]!==43?1:
  u.k==='vil'?(S.age?.[u.t]>=1?1.1:1.05):U[u.k]?.sh?1.1:1;
 const cuman=S.civ?.[u.t]===31;
 const mountedSpeed=cuman?(isMountedUnit(u.k)?1+(S.age?.[u.t]||0)*.05:1):
  tech.husb&&isMountedUnit(u.k)?1.1:1;
 // The Celtic age bonus replaces Squires even if an older save has both.
 const infantrySpeed=S.civ?.[u.t]===6&&INFARM.has(u.k)?(105+5*(S.age?.[u.t]??0))/100:
  tech.squires&&INFARM.has(u.k)?1.1:1;
 const dryDock=u.k==='thirisadai'&&tech.dryDock?1.15:1;
 const baseSpeed=u.k==='missionary'&&u.rel?U.missionary.sp*(.9/1.1):u.k==='scout'&&S.age?.[u.t]===0?1.2:u.k==='bolas'&&tech.eliteBolas?1.5:u.k==='eagle'&&tech.eliteEagle?1.3:u.k==='champi'?CHAMPI_RANKS[champiTier(u.t)].speed:u.k==='camelscout'?(camelScoutFeudalProfile(u.k,u.t)?.speed??U[u.k].sp):u.k==='demo'?(burmeseWarshipProfile(u.k,u.t)?.speed??U[u.k].sp):U[u.k].sp;
 return berberSpeed*dryDock*(u.k==='scout'&&tech.lcav?1.5:baseSpeed+(u.k==='ghulam'?eliteUniqueUnitUpgrade(u.k,u.t)?.speedBonus||0:0))*mountedSpeed*infantrySpeed*((u.k==='mil'&&tech.man)?(.96/.9):1)*(u.k==='vil'?1+(tech.wheel?.1:0)+(tech.handcart?.1:0):1)*((tech.fervor&&(u.k==='mon'||u.k==='missionary'||u.k==='warpriest'))?1.15:1)*((tech.drill&&B.siege.tr.includes(u.k))?1.5:1)*
 caravan*(u.k==='cart'&&caravanseraiAuraActive(u)?B.caravanserai.tradeAura.speed:1)*
 (S.civ?.[u.t]===12&&u.k==='batele'?1.1:1)*
 (S.civ?.[u.t]===16&&u.k==='mon'?1.2:1)*
 (S.civ?.[u.t]===32&&(u.k==='spear'||u.k==='skirm')?1.1:1)*
 (S.civ?.[u.t]===36&&tech.ut36&&wagenburgUnit(u.k)?1.1:1)*
 (S.civ?.[u.t]===36&&u.k==='vil'&&tech.fervor?1.15:1)*
 (typeof romanCenturionAura==='function'?romanCenturionAura(u)?.movementRate??1:1)+
 (u.k==='ram'&&u.cg?.length?ramInfantryCount(u)*.05:0)}

const mv=(u,dx,dy)=>{if(u.k==='treb'&&(!trebuchetPacked(u)||u.trebSwitch))return;const x=u.x+dx,y=u.y+dy;if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=W||y>=H)return;const i=(y|0)*W+(x|0);if(u.sh?S.wt[i]&&!S.nd[i]:(!S.g[i]||S.gt[i]===u.t+1)&&S.wt[i]!==1){u.x=x;u.y=y}};
/* A* waypoints are tile-centred, but separation can nudge a soldier off the
 * centreline beside a wall. Prefer a terrain-checked axis slide to falsely
 * completing a move just because the direct diagonal crosses a solid corner. */
function walkAxisSlide(u,dx,dy){
 // Tiny floating-point noise is not genuine motion; otherwise soldiers can
 // remain forever on a blocked waypoint without triggering route repair.
 if(Math.abs(dx)<1e-5||Math.abs(dy)<1e-5)return false;
 const ox=u.x,oy=u.y;mv(u,0,dy);
 if(Math.abs(u.y-oy)>1e-5)return true;
 mv(u,dx,0);return Math.abs(u.x-ox)>1e-5;
}
function recoverMoveRoute(u,p){
 // Formation separation may push a soldier across a choke while its next
 // saved waypoint remains behind the wall. Replan only normal move orders
 // toward their original final destination, never arbitrary gather/attack paths.
 if(u.o!=='m'||p.length<2)return false;
 const destination=p[p.length-1],route=path(u,gp(destination[0],destination[1],.8));
 if(!route?.length)return false;
 if(route.length===p.length&&route.every((q,i)=>q[0]===p[i][0]&&q[1]===p[i][1]))return false;
 u.p=route;
 return true;
}
function walk(u,dt,precise=false){const p=u.p;if(!p.length)return true;if(!Number.isFinite(dt)||dt<=0)return false;if(!Array.isArray(p[0])||p[0].length!==2){u.p=[];u.rp=0;return true}const[tx,ty]=p[0];if(!Number.isFinite(tx)||!Number.isFinite(ty)||tx<0||ty<0||tx>=W||ty>=H){u.p=[];u.rp=0;return true}if(u.k==='treb'&&!trebuchetReady(u,true,dt))return false;if((u.sh?!(S.wt[(ty|0)*W+(tx|0)]&&!S.nd[(ty|0)*W+(tx|0)]):(S.wt[(ty|0)*W+(tx|0)]===1||S.g[(ty|0)*W+(tx|0)]&&S.gt[(ty|0)*W+(tx|0)]!==u.t+1))&&p.length>1){u.p=[];u.rp=0;return true}
const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy),st=Math.max(0,unitSpeed(u)*dt),tl=p.length>1?.45:u.o==='m'&&!precise?.6:0;if(d<=st){const ox=u.x,oy=u.y;mv(u,dx,dy);if(u.x===ox&&u.y===oy&&d>0){if(walkAxisSlide(u,dx,dy))return false;if(recoverMoveRoute(u,p))return false;u.p=[];u.rp=0;return true}p.shift()}else if(d<=tl)p.shift();else{const ox=u.x,oy=u.y;mv(u,dx/d*st,dy/d*st);if(u.x===ox&&u.y===oy){if(walkAxisSlide(u,dx/d*st,dy/d*st))return false;if(recoverMoveRoute(u,p))return false;u.p=[];u.rp=0;return true}}return!p.length}

/* Local spatial grid for unit separation. The old all-pairs pass compared every unit with every other unit (O(n²)); units only need checking against nearby cells. The separation radius and displacement remain unchanged. */
const SEP_GRID=new Map(),SEP_BUCKET_POOL=[];
function sep(){const us=S.us;if(us.length<=64){for(let i=0;i<us.length;i++){const a=us[i];if(a.hp<=0)continue;for(let j=i+1;j<us.length;j++){const b=us[j];if(a.ld||b.ld||a.hp<=0||b.hp<=0||Math.abs(a.x-b.x)>.5||Math.abs(a.y-b.y)>.5)continue;let dx=a.x-b.x,dy=a.y-b.y;const ds=dx*dx+dy*dy;if(ds<.25){const dist=Math.sqrt(ds)||.01,p=(.5-dist)*.25;dx/=dist;dy/=dist;mv(a,dx*p,dy*p);mv(b,-dx*p,-dy*p)}}}return}const grid=SEP_GRID;for(const bucket of grid.values()){bucket.length=0;SEP_BUCKET_POOL.push(bucket)}grid.clear();const gw=W*2+4,key=(x,y)=>y*gw+x;/* Return used buckets to a pool, then reuse their arrays to avoid per-tick garbage. */for(let i=0;i<us.length;i++){const a=us[i];if(a.ld||a.hp<=0)continue;if(!Number.isFinite(a.x)||!Number.isFinite(a.y))continue;const gx=Math.floor(a.x*2),gy=Math.floor(a.y*2);for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const bucket=grid.get(key(gx+ox,gy+oy));if(!bucket)continue;for(const j of bucket){const b=us[j];if(b.ld||b.hp<=0||Math.abs(a.x-b.x)>.5||Math.abs(a.y-b.y)>.5)continue;let dx=a.x-b.x,dy=a.y-b.y;const ds=dx*dx+dy*dy;if(ds<.25){const dist=Math.sqrt(ds)||.01,p=(.5-dist)*.25;dx/=dist;dy/=dist;mv(a,dx*p,dy*p);mv(b,-dx*p,-dy*p)}}}const k=key(gx,gy),bucket=grid.get(k);if(bucket)bucket.push(i);else{const next=SEP_BUCKET_POOL.pop()||[];next.push(i);grid.set(k,next)}}}

