/* Crown & Kingdoms — canonical per-unit order state machine.
 * Preserved source-identical from simulation.js. Loaded before gameplay ticks;
 * Xbox controls, authenticated multiplayer, AI and replay keep global upU.
 */
const TREBUCHET_SETUP_TIME=11;
function trebuchetPacked(unit){return unit.trebPacked!==false}
function trebuchetReady(unit,packed,dt){
 if(trebuchetPacked(unit)===packed){unit.trebSwitch=null;return true;}
 if(unit.trebSwitch?.packed!==packed)unit.trebSwitch={packed,left:TREBUCHET_SETUP_TIME};
 const speed=S.civ?.[unit.t]===11&&S.tech?.[unit.t]?.ut11p?4:1;
 unit.trebSwitch.left-=dt*speed;
 if(unit.trebSwitch.left>1e-9)return false;
 unit.trebPacked=packed;
 unit.trebSwitch=null;
 return true;
}
function orderTrebuchetMode(units,mode,team){
 if(!['pack','unpack'].includes(mode)||!units.length||units.some(u=>
  !u||u.k!=='treb'||u.t!==team||u.hp<=0||u.ld||!S.us.includes(u)))return false;
 for(const unit of units){
  unit.o=trebuchetReady(unit,mode==='pack',0)?'i':'tm';
  unit.p=[];unit.rp=0;unit.tg=null;unit.pt=null;unit.ag=null;unit.guardTarget=null;
  unit.wind=0;unit.windTarget=null;unit.retreating=false;unit.retreatTarget=null;
  unit.retreatRestUntil=0;unit.retreatRouteRetryAt=0;
 }
 return true;
}
function trebuchetModeLabel(unit){
 return unit.trebSwitch?(unit.trebSwitch.packed?'Packing':'Unpacking'):trebuchetPacked(unit)?'Packed':'Deployed';
}
// Repairable siege and ships cannot receive field healing. Ballista Elephants can.
function canReceiveFieldHealing(unit){
 return unit.hp>0&&!unit.ld&&!U[unit.k]?.sh&&!mechanicalSiege(unit.k);
}
function tickWarriorPriestHealing(priest,dt){
 if(priest.hp<=0||priest.o!=='i'||!(dt>0))return;
 priest.hc=(priest.hc||0)-dt;
 if(priest.hc>1e-8)return;
 priest.hc=1;
 const {healRange,healPerSecond}=U.warpriest;
 let target=null,nearest=healRange*healRange;
 for(const unit of S.us){
  if(unit===priest||!canReceiveFieldHealing(unit)||
    (unit.t!==priest.t&&diplomacyRelation(priest.t,unit.t)!=='ally')||unit.hp>=mhp(unit))continue;
  const distance=(unit.x-priest.x)**2+(unit.y-priest.y)**2;
  if(distance<=nearest&&(!target||distance<nearest)){target=unit;nearest=distance;}
 }
 if(!target)return;
 const rate=S.tech[priest.t]?.ut41p?TE.ut41p.priestHealRate:1;
 target.hp=Math.min(mhp(target),target.hp+healPerSecond*rate);
}
function upU(u,dt){if(u.redCliffs){tickRedCliffs(u,dt);if(u.hp<=0)return}if(u.liaoWounds?.length){tickLiaoWounds(u,dt);if(u.hp<=0)return}if(u.curare?.length){tickCurare(u,dt);if(u.hp<=0)return}const d=U[u.k];
 if(u.hp>0&&!u.ld&&S.civ?.[u.t]===60&&u.k==='skirm'&&S.age?.[u.t]>=1)u.hp=Math.min(mhp(u),u.hp+(S.age[u.t]>=2?10:5)*dt/60);
 if(u.hp>0&&!u.ld&&S.civ?.[u.t]===61&&S.age?.[u.t]>=2&&['scout','knight','sannahya','camel'].includes(u.k)&&u.hp<mhp(u)&&!S.us.some(e=>e.hp>0&&!e.ld&&isHostile(u.t,e.t)&&U[e.k]?.dmg>0&&Math.hypot(e.x-u.x,e.y-u.y)<10))u.hp=Math.min(mhp(u),u.hp+25*dt/60);
 if(u.hp>0&&!u.ld&&typeof isClassicalCivilization==='function'&&isClassicalCivilization(S.civ?.[u.t])&&u.k!=='vil'&&U[u.k]?.dmg>0&&u.hp<mhp(u)){const heal=macedonianOutpostAura(u.t,u.x,u.y);if(heal)u.hp=Math.min(mhp(u),u.hp+heal*dt)}
 if(S.civ?.[u.t]===54&&S.tech?.[u.t]?.ut54&&u.hp>0&&!u.ld&&!d.hero&&!d.sh&&!LAND_SIEGE_WEAPONS.has(u.k)&&(INFARM.has(u.k)||ARCHARM.has(u.k)||isMountedUnit(u.k)))S.res[u.t].f+=.03*dt;
 u.cd-=dt;u.rp-=dt;if(u.o!=='a'&&u.wind>0){u.wind=0;u.windTarget=null}let tg=u.tg;if(u.k==='mon'||u.k==='missionary'){u.faith=Math.min(100,(u.faith??100)+dt*1.6*(S.tech[u.t].illumination?2:1)*(S.civ?.[u.t]===46?1.5:1));if(u.o!=='v')resetConversion(u);}if(u.ld)return;
if(u.hp>0&&S.civ?.[u.t]===55&&INFARM.has(u.k)&&S.age?.[u.t]>0)u.hp=Math.min(mhp(u),u.hp+([0,10,15,30][S.age[u.t]]||0)*dt/60);
// Apply passive regeneration once before orders such as retreat or auto-work can return.
if(S.civ?.[u.t]===43&&S.tech?.[u.t]?.ut43p&&
   (u.k==='camel'||u.k==='camelArcher')&&u.hp>0&&u.hp<mhp(u))
 u.hp=Math.min(mhp(u),u.hp+TE.ut43p.healthPerSecond*dt);
if(u.k==='bers'&&u.hp>0&&u.hp<mhp(u))u.hp=Math.min(mhp(u),u.hp+.5*dt);
if(S.civ?.[u.t]===37&&S.tech?.[u.t]?.ut37&&
   ELEPHANT_UNITS.has(u.k)&&u.hp>0&&u.hp<mhp(u))
 u.hp=Math.min(mhp(u),u.hp+TE.ut37.healthPerSecond*dt);
 // Georgian mounted troops restore health by age.
 if(S.civ?.[u.t]===42&&isMountedUnit(u.k)&&u.hp>0&&u.hp<mhp(u)){
  const age=Math.max(0,Math.min(3,S.age?.[u.t]||0));
  u.hp=Math.min(mhp(u),u.hp+[0,2,8,14][age]*dt/60);
 }
 // Polish Villagers begin regenerating in Feudal Age.
 if(u.k==='vil'&&S.civ?.[u.t]===35&&u.hp>0){
  const age=S.age?.[u.t]||0;
  const perMinute=age>0?5*(1+Math.min(age,3)):0;
  if(perMinute&&u.hp<mhp(u))u.hp=Math.min(mhp(u),u.hp+perMinute*dt/60);
 }
if(d.sh&&S.civ?.[u.t]===38&&u.hp>0&&u.hp<mhp(u))
 u.hp=Math.min(mhp(u),u.hp+dt/4);
if(u.k==='cart'&&u.hp<mhp(u)&&Number.isFinite(dt)&&dt>0&&caravanseraiAuraActive(u))
 u.hp=Math.min(mhp(u),u.hp+dt*B.caravanserai.tradeAura.healPerSecond);
if(u.k==='treb'){
 if(u.o==='tm'){
  if(!u.trebSwitch||trebuchetReady(u,u.trebSwitch.packed,dt))u.o='i';
  return;
 }
 if(u.o==='i'&&!u.retreating)u.trebSwitch=null;
}
if(u.k==='shrivamsha'&&u.hp>0&&S.civ?.[u.t]===39)refreshShrivamshaShield(u);
if(u.t===0&&u.k==='vil'&&u.o==='i'&&u.autoWorker&&S.vp&&S.vp.enabled){if((u.autoTry||0)<=0){u.autoTry=3;if(assignAutoVillager(u))return}else u.autoTry-=dt}if(u.retreating){const shelter=S.bs.find(b=>b===u.retreatTarget&&b.t===u.t&&b.hp>0&&b.done&&(b.k==='tc'||b.k==='castle'))||S.bs.filter(b=>b.t===u.t&&b.done&&b.hp>0&&(b.k==='tc'||b.k==='castle')).sort((a,b)=>d2(u.x,u.y,a)-d2(u.x,u.y,b))[0];if(!shelter){u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.tg=null;u.p=[];u.o='i'}else{u.retreatTarget=shelter;if(d2(u.x,u.y,shelter)<=1.3){u.p=[];u.o='i';// Shelter proximity alone does not heal military units. Monks and unit-specific abilities use their own rules.
if(u.hp>=mhp(u)*.65||S.t>=(u.retreatRestUntil||(u.retreatRestUntil=S.t+8))){u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.tg=null}}else{if((!u.p.length||u.rp<=0)&&S.t>=(u.retreatRouteRetryAt||0)){u.p=path(u,goalNear(shelter,1))||[];u.rp=1;u.retreatRouteRetryAt=S.t+(u.p.length?1:5)}if(u.p.length)walk(u,dt);return}if(u.retreating)return}}if((u.k==='cart'||u.k==='cog')&&u.o!=='B'&&u.o!=='rep'){if(u.tradePaused){u.o='i';u.p=[];u.rp=0;return}if(u.manualTradeMove&&u.o==='m'){if(walk(u,dt)){u.o='i';u.manualTradeMove=false;u.tradePaused=true;u.tradeFromKey=null;u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);}return}u.manualTradeMove=false;tickTrader(u,dt);return}
if(u.k==='warpriest'&&S.civ?.[u.t]===41)tickWarriorPriestHealing(u,dt);
if((u.k==='mon'||u.k==='missionary')&&u.hp>0&&(u.hc=(u.hc||0)-dt)<=0){
 u.hc=1;
 const healing=4*civilizationTeamBonusFactor(u.t,'monkHealing');
 const radiusSquared=S.civ?.[u.t]===5?64:16;
 for(const e of S.us)if(e!==u){
  const dx=e.x-u.x,dy=e.y-u.y;
  if(dx*dx+dy*dy>=radiusSquared||!canReceiveFieldHealing(e))continue;
  if(e.t!==u.t&&diplomacyRelation(u.t,e.t)!=='ally')continue;
  const max=mhp(e);
  if(e.hp<max)e.hp=Math.min(max,e.hp+healing);
 }
}
if((u.k==='mon'||u.k==='missionary')&&u.o==='a'){const target=u.tg;if(!beginConversion([u],target)){u.o='i';u.tg=null;u.p=[];}return;}
// An automatic interception stays local or covers a nearby shooter firing at
// the protected target. Resume Guard when that threat leaves its boundary.
if(u.o==='a'&&u.guardTarget){
 const guard=u.guardTarget,valid=guard.hp>0&&(U[guard.k]||guard.q)&&(!guard.q||guard.done)&&(guard.t===u.t||diplomacyRelation(u.t,guard.t)==='ally')&&guardTargetCompatible(u,guard);
 if(!valid||u.st===4||!tg||tg.hp<=0||tg.t===u.t||!guardThreatensTarget(u,tg,guard)){
  u.o=valid?'G':'i';u.tg=valid?guard:null;u.guardTarget=null;u.p=[];u.rp=0;u.wind=0;u.windTarget=null;return;
 }
}
if(u.o==='F'||u.o==='G'){const target=u.tg;if(!target||target.hp<=0||(!U[target.k]&&!target.q)||(target.q&&!target.done)||(target.t!==u.t&&diplomacyRelation(u.t,target.t)!=='ally')||!guardTargetCompatible(u,target)){u.o='i';u.tg=null;u.guardTarget=null;u.p=[];return}if(u.o==='G'&&u.st!==3&&u.st!==4){const e=foe(u,6);if(e&&e!==target&&guardThreatensTarget(u,e,target)){u.guardTarget=target;u.o='a';u.tg=e;u.p=[];return}}const spacing=u.o==='F'?1.25:2,dist=d2(u.x,u.y,target);if(dist<=spacing){u.p=[];return}if(!u.p.length||u.rp<=0){u.p=path(u,goalNear(target,spacing))||[];u.rp=.6}if(u.p.length)walk(u,dt);return}if(u.o==='i'){if(u.as&&(u.sa=(u.sa||0)-dt)<=0){u.sa=1;const x=2+S.r()*(W-4),y=2+S.r()*(H-4),p=path(u,gp(x,y,2.5));if(p){u.o='m';u.p=p}}if((u.k==='mon'||u.k==='missionary')&&u.t>0&&(u.sc=(u.sc||0)-dt)<=0){u.sc=1;const e=u.st===3||u.st===4?null:S.us.find(e=>canConvert(u,e)&&d2(u.x,u.y,e)<=conversionRange(u,e));if(e){beginConversion([u],e)}else{const rl=S.rel.find(x=>!x.c&&!x.m);if(rl){u.o='r';u.tg=rl;u.p=[]}}}if(u.k!=='vil'&&u.k!=='mon'&&u.k!=='missionary'&&u.k!=='fish'&&u.k!=='trn'&&u.k!=='king'&&u.k!=='cart'&&u.k!=='cog'&&(u.sc=(u.sc||0)-dt)<=0){u.sc=.5;const sr=[Math.max(7,attackRange(u)),4,attackRange(u),0,0][u.st|0],e=sr>0?foe(u,sr):null;if(e){u.o='a';u.tg=e;u.p=[]}}return}
if(u.o==='m'){if(walk(u,dt))u.o='i';return}
if(u.o==='sw'){tickSiegeTowerCrossing(u,dt);return}
if(u.o==='B'&&siegeCarrierCapacity(tg?.k)){
 if(!siegeCanBoard(tg,u)||(tg.cg?.length||0)>=siegeCarrierCapacity(tg.k)){u.o='i';u.tg=null;u.p=[];return}
 if(d2(u.x,u.y,tg)<=2){
  u.ld=tg;(tg.cg||=[]).push(u);u.x=tg.x;u.y=tg.y;u.o='i';u.tg=null;u.p=[];u.rp=0;
  return;
 }
 if(!u.p.length||u.rp<=0){
  const route=path(u,goalNear(tg,1.7));
  if(!route){u.o='i';u.tg=null;u.p=[];return}
  u.p=route;u.rp=.8;
 }
 walk(u,dt);return;
}
if(u.o==='B'){if(!tg||tg.hp<=0||tg.t!==u.t&&diplomacyRelation(u.t,tg.t)!=='ally'||tg.q&&!tg.done||(tg.q?!buildingGarrisonCanBoard(tg,u):!U[tg.k]?.cap||!!u.sh)||(U[tg.k]?.cap&&u.t!==tg.t)||siegeCarrierCapacity(u.k)&&u.cg?.length||(tg.cg||[]).length>=(tg.q?civilizationGarrisonCapacity(tg):transportCapacity(tg))||u===tg||u.ld){u.o='i';u.tg=null;u.p=[];u.rp=0;return}if(tg.q?d2(u.x,u.y,tg)<=1.4:Math.hypot(tg.x-u.x,tg.y-u.y)<=2){if(u.k==='treb'&&!trebuchetReady(u,true,dt))return;u.ld=tg;(tg.cg=tg.cg||[]).push(u);u.ut=null;u.tradeFromKey=null;u.tradeDestKey=null;u.tradeReturning=false;clearTradeCargo(u);u.tradePaused=false;u.manualTradeMove=false;u.x=tg.x+(tg.s||0)/2;u.y=tg.y+(tg.s||0)/2;u.o='i';u.p=[];u.rp=0;return}
if(!u.p.length||u.rp<=0){const p=tg.k==='dock'?dockBoardingRoute(u,tg):path(u,goalNear(tg,tg.q?1.3:1.7));u.rp=.8;if(!p){u.o='i';u.tg=null;u.p=[];u.rp=0;if(u.t===0)note('No route to board that transport');return}u.p=p}walk(u,dt);return}
if(u.o==='U'){
 // Keep manifests consistent with living passengers actually aboard this ship.
 if(!Array.isArray(u.cg))u.cg=[];
 u.cg=u.cg.filter(c=>c&&c.hp>0&&c.ld===u&&c.t===u.t&&U[c.k]&&!U[c.k].sh);
 const q=u.ut;
 const cancel=(message)=>{u.o='i';u.ut=null;u.unloadBeach=null;u.p=[];u.rp=0;u.unloadRouteRetryAt=0;if(message&&u.t===0)note(message)};
 if(u.k!=='trn'||!Number.isFinite(u.x)||!Number.isFinite(u.y)||!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite)||q[0]<0||q[1]<0||q[0]>=W||q[1]>=H||S.wt[(q[1]|0)*W+(q[0]|0)]===1||!u.cg.length){cancel();return}
 if(!Array.isArray(u.p))u.p=[];
 const beach=u.unloadBeach;
 if(!Array.isArray(beach)||beach.length!==2||!beach.every(Number.isFinite)){
  u.unloadBeach=null;u.p=[];u.rp=0;
 }
 if((!u.p.length||u.rp<=0)&&S.t>=(u.unloadRouteRetryAt||0)){
  const landing=transportLandingRoute(u,q[0],q[1]);
  u.unloadRouteRetryAt=S.t+2;
  if(!landing){cancel('Transport cannot reach a free landing beach');return}
  u.unloadBeach=landing.beach;u.p=landing.route;u.rp=1;
 }
 if(!u.p.length)return;
 if(!walk(u,dt))return;
 const cg=u.cg,occupied=new Set(S.us.filter(v=>v&&v.hp>0&&!v.ld&&Number.isFinite(v.x)&&Number.isFinite(v.y)).map(v=>(v.y|0)*W+(v.x|0)));
 const shore=u.unloadBeach,spots=[];
 if(!Array.isArray(shore)||shore.length!==2||!shore.every(Number.isFinite)){u.p=[];u.rp=0;u.unloadRouteRetryAt=0;return}
 // Full-size transports can use connected land immediately behind the beach.
 // Keep any overflow aboard when terrain or other units block the landing.
 if(transportCapacity(u)>U.trn.cap){
  const radius=transportCapacity(u)>25?7:5;
  const nearOrder=(x,y)=>Math.hypot(x+.5-q[0],y+.5-q[1])<=radius;
  for(const [x,y] of connectedLandingTiles(...shore,radius,nearOrder)){
   if(!occupied.has(y*W+x))spots.push({x,y,score:Math.hypot(x+.5-q[0],y+.5-q[1])});
  }
 }else for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  const x=(u.x|0)+dx,y=(u.y|0)+dy;
  if(x<=0||y<=0||x>=W-1||y>=H-1)continue;
  const idx=y*W+x;
  if(S.g[idx]||S.nd[idx]||S.wt[idx]===1||occupied.has(idx))continue;
  if(Math.hypot(x+.5-q[0],y+.5-q[1])>5||Math.hypot(x+.5-u.x,y+.5-u.y)>4||Math.hypot(x-shore[0],y-shore[1])>3)continue;
  if(!D8.some(([ax,ay])=>{const nx=x+ax,ny=y+ay;return nx>=0&&ny>=0&&nx<W&&ny<H&&S.wt[ny*W+nx]===1&&!S.nd[ny*W+nx]}))continue;
  spots.push({x,y,idx,score:Math.hypot(x+.5-q[0],y+.5-q[1])+Math.hypot(x+.5-u.x,y+.5-u.y)*.15});
 }
 spots.sort((a,b)=>a.score-b.score);
 let unloaded=0;
 for(const c of cg){
  const sp=spots[unloaded];
  if(!sp)break;
  c.x=sp.x+.5;c.y=sp.y+.5;c.ld=null;c.o='i';c.tg=null;c.ut=null;c.p=[];c.rp=0;c.pt=null;c.as=0;
  unloaded++;
 }
 u.cg=cg.filter(c=>c.ld===u&&c.hp>0);
 cancel();
 if(u.t===0)note(unloaded?(u.cg.length?'Passengers unloaded: '+unloaded+'; '+u.cg.length+' still aboard':'Passengers unloaded: '+unloaded):'No safe shore to unload; move closer to land');
 return;
}
if(u.o==='rep'){
 const siege=mechanicalSiege(tg?.k);
 const stop=message=>{u.o='i';u.tg=null;u.p=[];u.rp=0;if(u.t===0&&message)note(message)};
 if(siege?!canRepairSiege(u,tg):!tg?.sh||tg.hp<=0||
    (tg.t!==u.t&&diplomacyRelation(u.t,tg.t)!=='ally')||tg.hp>=mhp(tg)){stop();return}
 if(d2(u.x,u.y,tg)<=(siege?SIEGE_REPAIR_RANGE:1.5)){
  u.p=[];
  if(siege){
   if(!repairSiegeWithResources(u,tg,dt)){stop('Not enough resources to repair siege');return}
   if(gt>(u.sn||0)){u.sn=gt+1;sfx('hammer',u.x,u.y)}
  }else tg.hp=Math.min(mhp(tg),tg.hp+mhp(tg)*dt/40);
  if(tg.hp>=mhp(tg))stop(siege?'Siege weapon repaired':'Ship repaired');
 }else{
  if(!u.p.length||u.rp<=0){
   const route=path(u,goalNear(tg,siege?SIEGE_REPAIR_RANGE:1.2));
   if(!route){stop(siege?'No route to repair that siege weapon':null);return}
   u.p=route;u.rp=1;
  }
  walk(u,dt);
 }
 return;
}
if(u.o==='v'){tickConversion(u,dt);return}
if(u.o==='r'){if(!canCarryRelics(u)){u.o='i';u.tg=null;u.p=[];return}if(!u.rel){if(!tg||!tg.rl||tg.c||tg.m){u.o='i';u.tg=null;return}if(Math.hypot(tg.x-u.x,tg.y-u.y)<=1){tg.c=u;u.rel=tg;return}
if(!u.p.length||u.rp<=0){const p=path(u,goalNear(tg,.8));u.rp=1;if(!p){u.o='i';return}u.p=p}walk(u,dt);return}
// A contextual return order honours its selected living home; an ordinary
// relic pickup still chooses the nearest completed owned Monastery.
const requestedHome=relicHomeFor(u,tg)?tg:null;
let mb=null,bd=1e9;for(const q of S.bs)if(relicHomeFor(u,q)&&(!requestedHome||q===requestedHome)){const d=d2(u.x,u.y,q);if(d<bd){bd=d;mb=q}}
if(!mb){u.o='i';return}if(bd<=1.3){u.rel.c=null;u.rel.m=mb;u.rel.x=mb.x+mb.s/2;u.rel.y=mb.y+mb.s/2;u.rel=null;u.o='i';if(u.t===0)note('Relic garrisoned: +0.5 gold/s');return}
if(!u.p.length||u.rp<=0){const p=path(u,goalNear(mb,1));u.rp=1;if(!p){u.o='i';return}u.p=p}walk(u,dt);return}
if(u.o==='ag'){updateGroundAttack(u,dt);return}
if(u.o==='p'){const radius=u.st===3||u.st===4?0:u.st===2?attackRange(u):u.st===1?4:6,e=radius>0?foe(u,radius):null;if(e){u.o='a';u.tg=e;u.p=[];return}const pt=u.pt;if(!pt){u.o='i';return}
if(!u.p.length||u.rp<=0){const g=pt.to?pt.b:pt.a,p=path(u,gp(g[0],g[1],1.2));u.rp=2;if(!p){u.o='i';return}u.p=p}if(walk(u,dt)){if(pt.once){u.o='i';u.pt=null}else{pt.to^=1;u.p=[]}}return}
if(u.k==='siegeTower'&&(u.o==='a'||u.o==='i')){u.o='i';u.tg=null;u.p=[];return}
if(u.o==='a'&&tg?.huntKind==='boar'){scoutBoarAttack(u,tg,dt);return}
if(u.o==='a'){
if((u.k==='trn'||u.k==='fish')&&unitBaseAttack(u.k,u.t)===0){u.o='i';u.tg=null;u.p=[];return}
const liveTarget=tg?.k==='w'?canCutTree(u,S.tech)&&isStandingTree(tg):tg?.hp>0&&tg.t!==u.t;
if(!liveTarget){const guard=u.guardTarget&&u.guardTarget.hp>0?u.guardTarget:null;u.o=guard?'G':u.pt?'p':'i';u.tg=guard;u.guardTarget=null;u.p=[];u.wind=0;u.windTarget=null;return}
// Deliberate siege orders survive nearby pressure, including enemy warships.
if(u.k!=='vil'&&u.k!=='treb'&&u.k!=='petard'&&u.k!=='dromon'&&u.k!=='mountedTreb'&&u.k!=='tractionTreb'&&tg.q&&(u.ac=(u.ac||0)-dt)<=0){u.ac=.6;const e=foe(u,4);if(e&&!e.q)u.tg=tg=e}
const dist=d2(u.x,u.y,tg),minR=attackMinimumRange(u),range=attackRange(u);
if(u.wind>0&&(u.windTarget!==tg.netId||dist>range||minR&&dist<minR)){u.wind=0;u.windTarget=null}
if(minR&&dist<minR){if(u.st===2){u.p=[];return}if(!u.p.length||u.rp<=0){const p=path(u,goalNear(tg,Math.max(minR+.5,range-.4),minR));u.rp=.7;if(!p){u.o='i';return}u.p=p}walk(u,dt);return}
if(dist<=range){u.p=[];
 if(S.civ?.[u.t]===52&&S.tech?.[u.t]?.ut52p&&isMountedUnit(u.k)&&d.rng<2&&!LAND_SIEGE_WEAPONS.has(u.k)&&tg.hp>0&&!tg.ld&&isHostile(u.t,tg.t))u.hp=Math.min(mhp(u),u.hp+mhp(u)*1.5*dt/60);
 if(u.k==='treb'&&!trebuchetReady(u,false,dt))return;
 if(u.k==='petard'){detonatePetard(u);return}
 if(u.k==='demo'){if(u.cd<=0)detonateShip(u);return}
 if(u.k==='flamecamel'){if(u.cd<=0)detonateFlamingCamel(u);return}
 if((u.k==='varangian'||u.k==='keshik'&&S.civ?.[u.t]===30)&&u.hp>0&&tg.hp>0&&!tg.dead&&!tg.s&&!tg.ld&&isHostile(u.t,tg.t)&&S.us.includes(tg))
  if(u.k!=='varangian'||!gothikonTarget(u,tg))S.res[u.t].g+=d.goldPerCombatSecond*dt*(u.k==='varangian'&&S.civ?.[u.t]===50?1.5:1);
 const attackDelay=u.k==='jan'?(eliteUniqueUnitUpgrade(u.k,u.t)?.attackDelay??d.delay):d.delay;
 if(u.wind>0){
  u.wind=Math.max(0,u.wind-dt);
  if(u.wind===0){u.windTarget=null;hit(u,tg);u.cd=Math.max(0,attackReload(u)-(attackDelay||0))}
 }else if(u.cd<=0){
  if(attackDelay&&!(u.k==='cgal'&&CANNON_GALLEON_CIVS.includes(S.civ?.[u.t]))){u.wind=attackDelay;u.windTarget=tg.netId||null}
  else{hit(u,tg);u.cd=attackReload(u)}
 }
}
else if(u.st===2){u.o='i';u.tg=null}else{if(!u.p.length||u.rp<=0){const p=path(u,goalNear(tg,range-(range>2?.4:.1)));u.rp=.7;if(!p){u.o='i';return}u.p=p}walk(u,dt)}return}
if(u.o==='g'){
if(u.ret){
 if(!u.dropKey&&u.dropRetry>0){u.dropRetry-=dt;return}
 const b=u.dropKey?S.bs.find(q=>dropoffCompatible(u,q)&&dropoffKey(q)===u.dropKey):
  S.bs.find(q=>dropoffCompatible(u,q)&&d2(u.x,u.y,q)<=1.1);
 if(b&&d2(u.x,u.y,b)<=1.1){S.res[u.t][u.ct]+=u.car;
 if(u.k==='vil'&&u.ct==='w'&&S.civ?.[u.t]===53)S.res[u.t].f+=u.car*.07;
 if(u.k==='vil'&&u.ct==='w'&&S.civ?.[u.t]===57)S.res[u.t].f+=u.car*.08;
 if(u.ct==='f'&&S.civ?.[u.t]===48&&['vil','fish'].includes(u.k))S.res[u.t].f+=u.car*.05;
 if(u.k==='vil'&&u.ct==='f'&&S.civ?.[u.t]===45)
  S.res[u.t].f+=Math.min(u.car,Math.max(0,u.mapucheBerryCarry||0))*.25;
 if(u.mapucheBerryCarry!==undefined)u.mapucheBerryCarry=0;
 if(S.civ?.[u.t]===50&&u.ct==='f')S.res[u.t].g+=Math.min(u.car*.1,Math.max(0,u.varangianGoldCarry||0));
 if(u.varangianGoldCarry!==undefined)u.varangianGoldCarry=0;
 if(u.k==='vil'&&u.ct==='g'&&S.civ?.[u.t]===23)
  S.res[u.t].g+=u.car*.1;
 if(u.k==='vil'&&u.ct==='f'&&u.tg?.fm&&S.civ?.[u.t]===33&&S.tech[u.t]?.ut33)
  S.res[u.t].g+=u.car*.15;
 if(u.k==='vil'&&u.ct==='s'&&S.civ?.[u.t]===35)
  S.res[u.t].g+=u.car/3;
 if(u.t===0)S.pl.gath+=u.car;u.car=0;if(u.romeFoodKind!==undefined)delete u.romeFoodKind;u.ret=0;u.p=[];u.dropKey='';u.dropRetry=0;
  if(!tg){u.o='i';u.autoTry=0}
  else if(u.ct!==tg.k)u.ct=tg.k;
  return}
 if(!b||!u.p.length||u.rp<=0){
  if((u.dropRetry||0)>0){u.dropRetry-=dt;return}
  const dest=findDropoffRoute(u);
  if(!dest){u.dropKey='';u.p=[];u.dropRetry=3;return}
  u.dropKey=dropoffKey(dest.b);u.p=dest.route;u.rp=1;u.dropRetry=0;
 }
 walk(u,dt);return
}
if(!tg||tg.amt<=0||S.nd[tg.y*W+tg.x]!==tg||!canGatherResource(u.k,tg)||tg.trap&&tg.t!==u.t||!resourceHasWorksite(u,tg)){const a=u.autoWorker&&u.t===0?findReachableAutoNode(u,u.ct,36):null,n=a?a.n:(!u.autoWorker?findNode(u,u.ct):null);if(n){u.tg=n;u.p=a?a.route:[];u.rp=a?1:0}else if(u.car>0){u.ret=1;u.p=[]}else{u.o='i';u.tg=null;u.p=[]}return}
if(u.k==='vil'&&tg.huntKind&&liveWildHunt(tg)&&huntShot(u,tg))return;
if(d2(u.x,u.y,tg)<=1.1){
 u.p=[];u.rp=0;
 const directFarm=u.k==='vil'&&tg.k==='f'&&tg.fm&&(S.civ?.[u.t]===12||tg.pasture&&S.civ?.[u.t]===52);
 if(u.k==='vil'&&S.civ?.[u.t]===30&&tg.k==='f'&&tg.herdable===1&&!tg.tatarFoodBonus){
  tg.amt*=1.5;
  tg.tatarFoodBonus=1;
 }
 const romeFood=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[u.t])&&u.k==='vil'&&tg.k==='f'?romeFoodCategory(tg):null;
 if(romeFood&&u.car>0&&u.romeFoodKind&&u.romeFoodKind!==romeFood){u.ret=1;u.p=[];return;}
 const rate=baseGatherRate(u,tg)*gm(u,tg);
 // Scale depletion per gatherer. Shared sources keep their original stock
 // and other kingdoms still harvest their own share at normal efficiency.
 const yieldFactor=(S.civ?.[u.t]===20?1.15:gothHunter(u,tg)?1.2:1)*(S.civ?.[u.t]===61&&tg.k==='s'?1.3:1)*(tg.k==='g'&&typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(u.t,'goldSourceYield'):1);
 // Leave the unused fraction of the final fishing tick in the source.
 const capacity=gatherCapacity(u);
 const fishing=tg.k==='f'&&(u.k==='fish'||u.k==='vil'&&tg.shoreFish===1);
 const available=fishing?Math.max(0,capacity-u.car)/yieldFactor:Infinity;
 const consumed=Math.min(tg.amt,rate*(directFarm&&!tg.pasture?.95:1)*dt/yieldFactor,available);
 const gathered=consumed*yieldFactor;
 if(consumed>0)beginMeatHarvest(u,tg);
 tg.amt-=consumed;
 if(u.k==='vil'&&S.civ?.[u.t]===60&&tg.an&&tg.k==='f')S.res[u.t].g+=gathered*.05;
 if(u.k==='vil'&&S.civ?.[u.t]===61&&tg.k==='s')S.res[u.t].f+=gathered*.08;
 if(u.k==='vil'&&tg.k==='w'&&S.civ?.[u.t]===28&&S.tech[u.t]?.ut28p)
  S.res[u.t].g+=gathered*TE.ut28p.woodGoldRate;
 if(S.civ?.[u.t]===26&&u.k==='vil'&&tg.k==='f'&&!tg.an&&!tg.fm&&!tg.fi)
  S.res[u.t].w+=gathered*.33;
 if(directFarm){
  S.res[u.t].f+=gathered;
  if(u.t===0)S.pl.gath+=gathered;
  if(!u.car)u.ct='f';
 }else{
  if(u.k==='vil'&&S.civ?.[u.t]===45){
   u.mapucheBerryCarry=u.ct==='f'&&tg.k==='f'?Math.min(u.car,Math.max(0,u.mapucheBerryCarry||0)):0;
   if(tg.k==='f'&&!tg.an&&!tg.fm&&!tg.fi)u.mapucheBerryCarry+=gathered;
  }
  if(S.civ?.[u.t]===50&&['vil','fish'].includes(u.k)){
   u.varangianGoldCarry=u.ct==='f'&&tg.k==='f'?Math.min(u.car*.1,Math.max(0,u.varangianGoldCarry||0)):0;
   if(tg.k==='f'&&!tg.fm){
    // Original provisional food-source gold rates: preserve amount per actual cargo source.
    if(tg.fi||tg.trap||u.k==='fish')u.varangianGoldCarry+=gathered*.05;
    else if(tg.herdable||tg.an)u.varangianGoldCarry+=gathered*.1;
   }
  }
  if(romeFood)u.romeFoodKind=romeFood;
  u.car+=gathered;
  u.ct=tg.k;
 }
 if(gt>(u.sn||0)){
  u.sn=gt+.7+Math.random()*.5;
  if(tg.k==='w')sfx('chop',u.x,u.y);
  else if(tg.k==='g'||tg.k==='s')sfx('mine',u.x,u.y);
  else if(tg.k==='f'||tg.k==='b'||tg.k==='d')sfx('harvest',u.x,u.y);
 }
 if(tg.amt<=0){
  if(tg.trap){tg.amt=900;if(u.t===0)note('Fish trap replenished')}
  else if(tg.fm){tg.amt=0;if(u.t===0)note((tg.pasture?'Pasture':'Farm')+' exhausted. Reseeding costs '+civilizationBuildingCost('farm',u.t).w+' wood.')}
  else{killNode(tg);if(u.t===0)note((tg.whale===1?'Whale':NM[tg.k])+' depleted')}
 }
 if(u.car>=capacity){u.ret=1;u.p=[]}
}
else{if(!u.p.length||u.rp<=0){const p=path(u,goalNear(tg,1));u.rp=1;if(!p){if(u.t===0&&u.autoWorker)skipAutoNode(u,tg);u.o='i';if(u.t===0)note('No route to resource');return}u.p=p}walk(u,dt)}return}
if(u.o==='b'){if(u.k!=='vil'&&!(u.k==='serjeant'&&tg?.k==='donjon'&&tg.t===u.t&&S.civ?.[u.t]===34)&&!(tg?.t===u.t&&champiCanBuildOutpost(u,tg.k))){u.o='i';u.tg=null;u.p=[];return}if(!tg||tg.hp<=0||(tg.t!==u.t&&diplomacyRelation(u.t,tg.t)!=='ally')||(tg.done&&tg.hp>=tg.mh)){u.o='i';u.tg=null;if(tg&&tg.done&&tg.hp>0){
 if(u.k==='vil'&&u.car>0&&['f','w','g','s'].includes(u.ct)){returnVillagerLoad(u);return}
 const ak={lumber:'w',mine:'g',mill:'f',settlement:'f'}[tg.k],n=ak&&findNode(u,ak,16);if(n){u.o='g';u.tg=n;u.ct=n.k;u.p=[];u.ret=0}}return}
if(d2(u.x,u.y,tg)<=1.1){u.p=[];u.rp=0;if(tg.done){
 const restored=repairBuildingWithResources(u,tg,dt);
 if(!restored&&dt>0&&tg.hp<tg.mh&&u.t!==0&&!S.humanTeams?.includes(u.t)){
  u.o='i';u.tg=null;u.rp=0;
 }
}else{const sicilian=S.civ?.[u.t]===34;
 const construction=S.civ?.[u.t]===14&&u.k==='vil'?(tg.k==='wonder'?1.2:1.3):
  sicilian&&tg.k==='tc'?2:
  sicilian&&['castle','donjon','tower','bombardTower','wall','gate','palisade'].includes(tg.k)?1.5:1;
 const buildRate=(S.tech[u.t].crane?1.2:1)*(u.k==='vil'&&S.civ?.[u.t]===40?1.05:1)*(typeof georgianChurchWorkRate==='function'?georgianChurchWorkRate(u):1)*construction*(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[u.t])?civilizationTeamBonusFactor(u.t,'romeBuild'):1)*(tg.k==='house'&&typeof civilizationTeamBonusFactor==='function'?civilizationTeamBonusFactor(tg.t,'houseBuildRate'):1)*(u.k==='champi'?B.outpost.bt/CHAMPI_RANKS[champiTier(u.t)].outpostTime:1);const buildTime=tg.buildTime??B[tg.k].bt;tg.pr+=dt*buildRate;if(gt>(u.sn||0)){u.sn=gt+.8+Math.random()*.4;sfx('hammer',u.x,u.y)}tg.hp=Math.min(tg.mh,tg.mh*tg.pr/buildTime+1);
if(tg.pr>=buildTime){tg.done=true;tg.hp=tg.mh;if(typeof romeFreeSiteResearch==='function')romeFreeSiteResearch(tg);if(typeof grantSaxonDropsite==='function')grantSaxonDropsite(tg);if(typeof grantWuProductionFood==='function')grantWuProductionFood(tg);if(tg.k==='mill'&&S.civ?.[tg.t]===0)grantFrankishMillResearch(tg.t);if(tg.k==='fchurch'&&typeof grantArmenianFirstChurchRelic==='function')grantArmenianFirstChurchRelic(tg);if(tg.k==='tc'&&S.civ?.[tg.t]===30&&S.age[tg.t]>=2)spawnHerdableSheep(tg,2);sfx('built',tg.x+tg.s/2,tg.y+tg.s/2);if(tg.t===0){S.pl.bl++;note(B[tg.k].n+' complete')}}}}
else{if(!u.p.length||u.rp<=0){const p=path(u,goalNear(tg,1));u.rp=1;if(!p){u.o='i';return}u.p=p}walk(u,dt)}}}
