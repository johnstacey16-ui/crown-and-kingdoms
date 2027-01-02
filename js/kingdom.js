const DIPLOMACY_STATES=['enemy','neutral','ally'];
function createDiplomacy(n,source=null){
 const d=Array.from({length:n},(_,a)=>Array.from({length:n},(_,b)=>a===b?'self':'enemy'));
 if(Array.isArray(source))for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
  const ab=source[a]&&source[a][b],ba=source[b]&&source[b][a];
  const rel=DIPLOMACY_STATES.includes(ab)?ab:DIPLOMACY_STATES.includes(ba)?ba:'enemy';
  d[a][b]=d[b][a]=rel;
 }
 return d;
}
function diplomacyRelation(a,b){if(a===b)return 'self';return S&&S.dip&&S.dip[a]&&S.dip[a][b]||'enemy'}
/* Team bonuses follow current alliances, apply to the owner and never
 * duplicate when multiple allies choose the same civilization. */
function alliedCivilizationIds(team,world=S){
 if(!Number.isInteger(team)||team<0||!Array.isArray(world?.civ)||team>=world.civ.length)return [];
 const found=new Set();
 for(let other=0;other<world.civ.length;other++){
  if(other!==team&&world.dip?.[team]?.[other]!=='ally')continue;
  const id=world.civ[other];
  if(Number.isInteger(id)&&CIV[id])found.add(id);
 }
 return [...found];
}
function civilizationTeamBonusFactor(team,kind,world=S){
 let factor=1;
 for(const id of alliedCivilizationIds(team,world)){
  const value=CIV[id].teamEconomic?.[kind];
  if(Number.isFinite(value)&&value>0)factor*=value;
 }
 return factor;
}

/* Additive bonuses, such as food from trade, cannot use a multiplier
 * defaulting to one. Civilizations are deduplicated across live allies. */
function civilizationTeamBonusAdd(team,kind,world=S){
 let bonus=0;
 for(const id of alliedCivilizationIds(team,world)){
  const value=CIV[id].teamEconomic?.[kind];
  if(Number.isFinite(value)&&value>0)bonus+=value;
 }
 return bonus;
}
function orderChariotMode(units,mode,team){
 if(!['focus','barrage'].includes(mode)||S.civ?.[team]!==53||!units?.length||units.some(u=>!u||u.t!==team||u.k!=='warChariot'||u.hp<=0||u.ld||!S.us.includes(u)))return false;
 for(const u of units){if(u.chariotMode!==mode){u.chariotMode=mode;u.wind=0;u.windTarget=null;}}return true;
}
// Immortals can change weapons without spawning a second unit or healing damage.
function orderImmortalMode(units,weapon,team){
 if(!['spear','bow'].includes(weapon)||S.civ?.[team]!==56||!units?.length||units.some(u=>!u||u.t!==team||u.hp<=0||u.ld||!S.us.includes(u)||!['immortal','immortalBow'].includes(u.k)))return false;
 const kind=weapon==='bow'?'immortalBow':'immortal';
 for(const u of units){if(u.k===kind)continue;u.k=kind;u.wind=0;u.windTarget=null;u.o='i';u.tg=null;u.p=[];u.rp=0;u.cd=Math.max(0,u.cd||0)}
 return true;
}
/* Ratha stance is an authoritative kind swap, not a client-controlled stat. */
function setRathaMode(u,mode){
 if(!u||!S?.us?.includes(u)||u.hp<=0||u.ld||S.civ?.[u.t]!==38||
   !['ratha','rathaM'].includes(u.k)||!['ranged','melee'].includes(mode))return false;
 const kind=mode==='melee'?'rathaM':'ratha';
 if(u.k===kind)return false;
 u.k=kind;u.wind=0;u.windTarget=null;u.cd=Math.max(0,u.cd||0);
 u.o='i';u.tg=null;u.p=[];u.rp=0;
 return true;
}
function isHostile(a,b){return a!==b&&diplomacyRelation(a,b)==='enemy'}
// Completed Hunnic doctrine pressures enemies only; multiple sources do not stack.
function hunnicAtheismAgainst(team){
 return !!S.civ?.some((id,other)=>id===17&&S.tech?.[other]?.ut17p===1&&isHostile(other,team));
}
function relationLabel(r){return r==='ally'?'Ally':r==='neutral'?'Neutral':r==='self'?'Self':'Enemy'}
function setDiplomacy(a,b,rel){
 if(!S||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=S.teamN||b>=S.teamN||a===b||!DIPLOMACY_STATES.includes(rel))return false;
 const before=[a,b].map(team=>civilizationTeamBonusAdd(team,'palisadeHealth'));
 S.dip[a][b]=S.dip[b][a]=rel;
 for(const [i,team] of [a,b].entries()){
  const prior=before[i],current=civilizationTeamBonusAdd(team,'palisadeHealth');
  if(prior===current)continue;
  for(const wall of S.bs)if(wall.t===team&&wall.k==='palisade'&&wall.hp>0){
   const previousMax=wall.mh;
   wall.mh=Math.round(Math.round(previousMax/(1+prior))*(1+current));
   wall.hp=Math.max(1,Math.min(wall.mh,wall.done?wall.hp+wall.mh-previousMax:wall.hp*wall.mh/previousMax));
  }
 }
 if(rel!=='enemy')for(const u of S.us)if((u.o==='a'||u.o==='v')&&u.tg&&Number.isInteger(u.tg.t)&&((u.t===a&&u.tg.t===b)||(u.t===b&&u.tg.t===a))){const guard=u.guardTarget&&u.guardTarget.hp>0?u.guardTarget:null;u.o=guard?'G':'i';u.tg=guard;u.guardTarget=null;u.p=[]}
 if(a===0||b===0)note('Diplomacy: Kingdom '+((a===0?b:a)+1)+' is now '+relationLabel(rel)+(rel==='ally'?' — shared vision enabled':rel==='neutral'?' — shared vision ended':' — shared vision ended'));
 return true;
}
function rotateDiplomacy(a,b,dir){
 const i=DIPLOMACY_STATES.indexOf(diplomacyRelation(a,b)),step=dir<0?2:1;
 return setDiplomacy(a,b,DIPLOMACY_STATES[(Math.max(0,i)+step)%DIPLOMACY_STATES.length]);
}
function diplomacyMenuItems(){
 if(!S||cmp)return [];
 const items=[];
 for(let t=1;t<S.teamN;t++)if(S.bs.some(b=>b.t===t&&b.hp>0)||S.us.some(u=>u.t===t&&u.hp>0))
  items.push({n:'Diplomacy: Kingdom '+(t+1),v:()=>relationLabel(diplomacyRelation(0,t)),l:()=>rotateDiplomacy(0,t,-1),r:()=>rotateDiplomacy(0,t,1),a:()=>rotateDiplomacy(0,t,1)});
 return items;
}
const TRIBUTE_RESOURCES=[{k:'f',n:'Food'},{k:'w',n:'Wood'},{k:'g',n:'Gold'},{k:'s',n:'Stone'}];
const TRIBUTE_AMOUNT_STEP=50,TRIBUTE_AMOUNT_MAX=5000;
let tributeResource=0,tributeAmount=100;
// Market tribute uses the received amount plus the research-dependent fee.
function tributeQuote(from,amount,world=S){
 if(!Number.isSafeInteger(amount)||amount<=0||amount>TRIBUTE_AMOUNT_MAX)return null;
 const tech=world?.tech?.[from]||{},percent=tech.banking&&tech.coinage?0:tech.coinage?20:30;
 const fee=Math.ceil(amount*percent/100);
 return {amount,fee,total:amount+fee};
}
function canTributeFrom(from,world=S){
 return !!world?.bs?.some(b=>b.t===from&&b.k==='market'&&b.done&&b.hp>0);
}
function sendTribute(from,to,resourceIndex,amount=100){
 if(!S||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=S.teamN||to>=S.teamN||from===to)return false;
 const resource=Number.isInteger(resourceIndex)?TRIBUTE_RESOURCES[resourceIndex]:null,q=tributeQuote(from,amount);
 if(!resource||!q)return false;
 if(!canTributeFrom(from)){if(from===0)note('Tribute requires a completed Market');return false}
 if(diplomacyRelation(from,to)!=='ally'){if(from===0)note('Tribute requires an alliance');return false}
 const sender=S.res[from],recipient=S.res[to],r=resource.k;
 if(!Number.isFinite(sender?.[r])||!Number.isFinite(recipient?.[r])||sender[r]<q.total||sender[r]>Number.MAX_SAFE_INTEGER||recipient[r]<0||recipient[r]>Number.MAX_SAFE_INTEGER-q.amount){
  if(from===0)note('Not enough '+resource.n+' for tribute and fee');return false;
 }
 sender[r]-=q.total;recipient[r]+=q.amount;
 if(from===0)note('Sent '+q.amount+' '+resource.n+' to Kingdom '+(to+1)+(q.fee?' (fee '+q.fee+')':''));
 return true;
}
function tributeMenuItems(){
 if(!S||cmp||!canTributeFrom(0))return [];
 const allies=[];
 for(let t=1;t<S.teamN;t++)if(diplomacyRelation(0,t)==='ally'&&(S.bs.some(b=>b.t===t&&b.hp>0)||S.us.some(u=>u.t===t&&u.hp>0)))allies.push(t);
 if(!allies.length)return [];
 const items=[
  {n:'Tribute resource',v:()=>TRIBUTE_RESOURCES[tributeResource].n,l:()=>{tributeResource=(tributeResource+TRIBUTE_RESOURCES.length-1)%TRIBUTE_RESOURCES.length},r:()=>{tributeResource=(tributeResource+1)%TRIBUTE_RESOURCES.length},a:()=>{tributeResource=(tributeResource+1)%TRIBUTE_RESOURCES.length}},
  {n:'Tribute amount',v:()=>tributeAmount,l:()=>{tributeAmount=Math.max(TRIBUTE_AMOUNT_STEP,tributeAmount-TRIBUTE_AMOUNT_STEP)},r:()=>{tributeAmount=Math.min(TRIBUTE_AMOUNT_MAX,tributeAmount+TRIBUTE_AMOUNT_STEP)},a:()=>{tributeAmount=Math.min(TRIBUTE_AMOUNT_MAX,tributeAmount+TRIBUTE_AMOUNT_STEP)}}
 ];
 for(const t of allies)items.push({n:'Send tribute: Kingdom '+(t+1),v:()=>{const q=tributeQuote(0,tributeAmount);return TRIBUTE_RESOURCES[tributeResource].n+' / '+tributeAmount+(q.fee?' (fee '+q.fee+')':'')},a:()=>sendTribute(0,t,tributeResource,tributeAmount)});
 return items;
}

function createVillagerPriority(source=null){
 // Only a new match omits the argument. A save from before priorities
 // passes undefined and must not silently start spending the owner's wood.
 if(arguments.length===0)return {enabled:true,autoFarms:true,f:4,w:4,g:1,s:1};
 const p={enabled:true,autoFarms:false,f:2,w:2,g:1,s:0};
 if(source&&typeof source==='object'){
  if(typeof source.enabled==='boolean')p.enabled=source.enabled;
  if(typeof source.autoFarms==='boolean')p.autoFarms=source.autoFarms;
  for(const k of['f','w','g','s']){if(source[k]===null||source[k]===undefined||source[k]==='')continue;const n=Number(source[k]);if(Number.isFinite(n))p[k]=Math.max(0,Math.min(40,Math.round(n)))}
 }
 return p;
}
const WORKER_TARGETS=[{k:'f',n:'Food'},{k:'w',n:'Wood'},{k:'g',n:'Gold'},{k:'s',n:'Stone'}];
// Seven Xbox console preset ratios as transcribed from Age of Empires Series Wiki;
// hardware labels/sector order remain subject to in-console verification.
const VILLAGER_PRIORITY_PRESETS=Object.freeze([
 Object.freeze({name:'Food and Wood',weights:Object.freeze([3,1,0,0])}),
 Object.freeze({name:'Basic',weights:Object.freeze([4,3,2,1])}),
 Object.freeze({name:'Militia Rush',weights:Object.freeze([6,3,1,0])}),
 Object.freeze({name:'Balanced',weights:Object.freeze([4,4,1,1])}),
 Object.freeze({name:'Economic',weights:Object.freeze([13,4,2,1])}),
 Object.freeze({name:'Defensive',weights:Object.freeze([3,6,3,8])}),
 Object.freeze({name:'Naval',weights:Object.freeze([2,4,3,1])}),
]);
/* Solo players can disable automatic plots without changing resource weights. */
function toggleAutomaticFarms(){
 if(!S)return false;
 const p=S.vp||(S.vp=createVillagerPriority());
 p.autoFarms=!p.autoFarms;note('Automatic farms '+(p.autoFarms?'enabled':'disabled'));
 return p.autoFarms;
}
function applyVillagerPriorityPreset(index){
 if(!S||!Number.isInteger(index)||index<0||index>=VILLAGER_PRIORITY_PRESETS.length)return false;
 const preset=VILLAGER_PRIORITY_PRESETS[index],p=S.vp||(S.vp=createVillagerPriority());
 for(let i=0;i<WORKER_TARGETS.length;i++)p[WORKER_TARGETS[i].k]=preset.weights[i];
 p.enabled=true;rebalanceVillagerPriorities(0);
 note('Villager priorities: '+preset.name);return true;
}

function villagerAssignedCount(t,k){return S?S.us.filter(u=>u.t===t&&u.k==='vil'&&u.hp>0&&!u.ld&&!u.retreating&&u.o==='g'&&u.ct===k&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H).length:0}
function autoNodeKey(n){return n.k+':'+n.x+':'+n.y}

/* Xbox priorities are resource ratios, not absolute worker counts. Largest
 * remainders fill the workforce; ties use fixed resource order, never RNG. */
function villagerRatioTargets(priority,total){
 const weights=WORKER_TARGETS.map(r=>Math.max(0,Math.min(40,Number(priority?.[r.k])||0)));
 const result=Object.fromEntries(WORKER_TARGETS.map(r=>[r.k,0]));
 const sum=weights.reduce((a,b)=>a+b,0),n=Math.max(0,Math.floor(Number.isFinite(total)?total:0));
 if(!sum||!n)return result;
 const raw=weights.map(w=>w*n/sum),parts=raw.map(v=>Math.floor(v));
 const left=n-parts.reduce((a,b)=>a+b,0);
 const order=parts.map((_,i)=>i).sort((a,b)=>(raw[b]-parts[b])-(raw[a]-parts[a])||a-b);
 for(let i=0;i<left;i++)parts[order[i]]++;
 WORKER_TARGETS.forEach((r,i)=>{result[r.k]=parts[i]});
 return result;
}
function villagerPriorityTargets(team=0,priority=S?.vp){
 const count=Array.isArray(S?.us)?S.us.filter(u=>u&&u.t===team&&u.k==='vil'&&u.hp>0&&!u.ld&&!u.retreating).length:1;
 return villagerRatioTargets(priority,count);
}

// Temporarily avoid unreachable nodes, but retry after terrain or buildings change.
function skipAutoNode(u,n){
 if(!u||!n)return;
 const key=autoNodeKey(n),until=(Number.isFinite(S?.t)?S.t:0)+30;
 if(!Array.isArray(u.autoSkipNodes))u.autoSkipNodes=[];
 u.autoSkipNodes=u.autoSkipNodes.filter(e=>e&&typeof e==='object'&&e.key!==key&&Number.isFinite(e.until)&&e.until>(Number.isFinite(S?.t)?S.t:0));
 u.autoSkipNodes.push({key,until});
 if(u.autoSkipNodes.length>64)u.autoSkipNodes=u.autoSkipNodes.slice(-64);
}
function findReachableAutoNode(u,k,r=18){
 if(!S||!u||!Number.isFinite(u.x)||!Number.isFinite(u.y)||u.x<0||u.y<0||u.x>=W||u.y>=H||!WORKER_TARGETS.some(t=>t.k===k))return null;
 const now=Number.isFinite(S.t)?S.t:0;
 const all=[],live=new Set();
 for(const n of S.nodes){
  if(!n||n.amt<=0||(n.an||n.herdable)&&!autoHarvestable(u,n)||!canGatherResource('vil',n)||!Number.isInteger(n.x)||!Number.isInteger(n.y)||n.x<0||n.y<0||n.x>=W||n.y>=H||n.shoreFish!==1&&S.wt[n.y*W+n.x]===1)continue;
  if(!WORKER_TARGETS.some(target=>target.k===n.k))continue;
  live.add(autoNodeKey(n));
  // A new automatic order cannot displace an existing farmer, even when
  // this villager comes first in the simulation's duplicate-claim order.
  if(n.k!==k||!knownResource(u,n))continue;
  const distance=Math.hypot(n.x-u.x,n.y-u.y);
  if(distance<r&&resourceHasWorksite(u,n)&&(!n.fm||resourceClaimCount(n,u)<resourceApproachCapacity(n,u)))all.push({n,distance});
 }
 u.autoSkipNodes=(Array.isArray(u.autoSkipNodes)?u.autoSkipNodes:[]).filter(e=>e&&typeof e==='object'&&typeof e.key==='string'&&Number.isFinite(e.until)&&e.until>now&&live.has(e.key)).slice(-64);
 const skipped=new Set(u.autoSkipNodes.map(e=>e.key));
 const candidates=all.filter(({n})=>!skipped.has(autoNodeKey(n))).sort((a,b)=>a.distance-b.distance);
 let failed=0;
 for(const {n} of candidates){
  const route=path(u,goalNear(n,1));
  if(route&&route.length){u.autoSkipNodes=u.autoSkipNodes.filter(e=>e.key!==autoNodeKey(n));return {n,route}}
  skipAutoNode(u,n);
  if(++failed>=12)break;
 }
 return null;
}
/* Optional, solo-only Xbox-style assisted farm creation. Never executes in
 * authenticated peer simulation. This reuses normal placement/path checks and
 * charges only after addN succeeds, so a failed attempt is free. */
function automaticFarmAllowed(){
 return !!(S?.vp?.enabled&&S.vp.autoFarms)&&
  !(typeof window!=='undefined'&&window.CK_NET?.isRunning?.());
}
function tryAutomaticFarm(u){
 if(!automaticFarmAllowed()||!u||u.t!==0||u.k!=='vil'||u.hp<=0||u.ld||u.retreating)return false;
 if(settlementCivilization(S.civ?.[0])&&buildingUnlock('farm',0,S).state!=='available')return false;
 const centres=(S.bs||[]).filter(b=>b&&b.t===0&&b.done&&b.hp>0&&(b.k==='tc'||b.k==='mill'||b.k==='folwark'||b.k==='settlement')&&
  Math.hypot(b.x+b.s/2-u.x,b.y+b.s/2-u.y)<=24)
  .sort((a,b)=>Math.hypot(a.x+a.s/2-u.x,a.y+a.s/2-u.y)-
   Math.hypot(b.x+b.s/2-u.x,b.y+b.s/2-u.y)||a.x-b.x||a.y-b.y);
 if(!centres.length)return false;
 if(!can(0,civilizationBuildingCost('farm',0))){
  let wood=findReachableAutoNode(u,'w',18);
  if(!wood)wood=findReachableAutoNode(u,'w',30);
  if(!wood)return false;
  u.o='g';u.tg=wood.n;u.ct='w';u.p=wood.route;u.pt=null;u.rp=1;u.ret=0;
  u.autoWorker=1;u.autoFarmWaiting=1;return true;
 }
 for(const b of centres){
  const cx=Math.floor(b.x+b.s/2),cy=Math.floor(b.y+b.s/2);
  // Fixed nearest-ring order: deterministic without consuming simulation RNG.
  for(let d=2;d<=6;d++)for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
   const x=cx+dx,y=cy+dy;
   if(!okPlace(0,'farm',x,y))continue;
   const route=path(u,gp(x+.5,y+.5,1.5));
   if(!route||!route.length)continue;
   const farm=plantFarm(0,x,y);
   if(!farm)continue;
   pay(0,civilizationBuildingCost('farm',0));if(typeof grantFolwarkFarmFood==='function')grantFolwarkFarmFood(farm,0);
   u.o='g';u.tg=farm;u.ct='f';u.p=route;u.pt=null;u.rp=1;u.ret=0;
   u.autoWorker=1;u.autoFarmWaiting=0;
   note('Automatic farm built (-'+civilizationBuildingCost('farm',0).w+' wood)');
   return true;
  }
 }
 return false;
}
function retryAutomaticFarmWorkers(){
 if(!automaticFarmAllowed()||!S.res?.[0]||!can(0,civilizationBuildingCost('farm',0)))return false;
 // One placement search per second. Rotate eligible workers in stable unit
 // order so an isolated woodcutter cannot block every reachable farm.
 const waiting=S.us.filter(u=>u&&u.t===0&&u.k==='vil'&&u.hp>0&&!u.ld&&!u.retreating&&
  u.autoFarmWaiting&&u.autoWorker&&u.o==='g'&&u.ct==='w'&&!(u.car>0));
 if(!waiting.length)return false;
 if(villagerAssignedCount(0,'f')>=villagerPriorityTargets(0).f){
  for(const u of waiting)u.autoFarmWaiting=0;
  return false;
 }
 const u=waiting[Math.floor((S.vt||0)/30)%waiting.length];
 u.autoFarmWaiting=0;
 // Orders and explored food may have changed while saving up for a plot.
 const food=findReachableAutoNode(u,'f',30);
 if(food){
  u.tg=food.n;u.ct='f';u.p=food.route;u.pt=null;u.rp=1;u.ret=0;
  return true;
 }
 // Keep the existing assignment unless a fresh farm placement actually works.
 const order=u.o,target=u.tg,route=u.p;
 if(tryAutomaticFarm(u))return true;
 u.o=order;u.tg=target;u.p=route;u.autoFarmWaiting=1;
 return false;
}

function assignAutoVillager(u,force=false){
 if(!S||!u||u.t!==0||u.k!=='vil'||u.hp<=0||u.ld)return false;
 const p=S.vp||(S.vp=createVillagerPriority());
 if(!p.enabled||!Number.isFinite(u.x)||!Number.isFinite(u.y)||u.x<0||u.y<0||u.x>=W||u.y>=H)return false;
 const keys=WORKER_TARGETS.filter(r=>p[r.k]>0).map(r=>r.k);
 if(!keys.length)return false;
 if(u.car>0&&WORKER_TARGETS.some(r=>r.k===u.ct)){
  returnVillagerLoad(u);u.autoWorker=1;return true;
 }
 const counts=Object.fromEntries(keys.map(k=>[k,villagerAssignedCount(u.t,k)]));
 const targets=villagerPriorityTargets(u.t,p);
 const needs=keys.filter(k=>counts[k]<targets[k]).sort((a,b)=>(targets[b]-counts[b])-(targets[a]-counts[a]));
 const rest=keys.filter(k=>!needs.includes(k)).sort((a,b)=>(counts[a]/p[a])-(counts[b]/p[b])||counts[a]-counts[b]);
 for(const k of needs.concat(rest)){
  let found=findReachableAutoNode(u,k,18);
  if(!found)found=findReachableAutoNode(u,k,30);
  if(!found&&k==='f'&&tryAutomaticFarm(u))return true;
  if(!found)continue;
  u.o='g';u.tg=found.n;u.ct=k;u.p=found.route;u.pt=null;u.ret=0;u.rp=1;u.autoWorker=1;u.autoFarmWaiting=0;return true;
 }
 return false;
}
function applyVillagerPriorities(t=0){
 if(!S||t!==0||S.vp&&!S.vp.enabled)return 0;
 let assigned=0;
 for(const u of S.us)if(u.t===t&&u.k==='vil'&&u.hp>0&&!u.ld&&u.o==='i'){u.autoTry=0;if(assignAutoVillager(u,true))assigned++}
 if(t===0)note('Priority applied to '+assigned+' idle villagers');
 return assigned;
}
function rebalanceVillagerPriorities(t=0){
 if(!S)return 0;
 const p=S.vp||(S.vp=createVillagerPriority());
 if(!p.enabled)return 0;
 const targets=villagerPriorityTargets(t,p);
 for(const {k} of WORKER_TARGETS){
  let excess=villagerAssignedCount(t,k)-(targets[k]||0);
  if(excess<=0)continue;
  const auto=S.us.filter(u=>u.t===t&&u.k==='vil'&&u.hp>0&&!u.ld&&u.autoWorker&&u.o==='g'&&u.ct===k).reverse();
  for(const u of auto){if(excess<=0)break;u.o='i';u.tg=null;u.p=[];u.pt=null;u.autoTry=0;u.autoWorker=0;excess--}
 }
 return p.enabled?applyVillagerPriorities(t):0;
}
function changeVillagerTarget(k,dir){
 if(!S||!WORKER_TARGETS.some(r=>r.k===k))return false;
 const p=S.vp||(S.vp=createVillagerPriority());
 const current=Number.isFinite(p[k])?p[k]:0,step=Number.isFinite(dir)?Math.sign(dir):0;
 p[k]=Math.max(0,Math.min(40,Math.round(current+step)));
 if(p.enabled)rebalanceVillagerPriorities(0);
 const name=WORKER_TARGETS.find(r=>r.k===k).n;
 note(name+' priority weight: '+p[k]);
 return true;
}
function toggleVillagerAutomation(){
 if(!S)return;
 const p=S.vp||(S.vp=createVillagerPriority());
 p.enabled=!p.enabled;
 if(p.enabled)rebalanceVillagerPriorities(0);
 else for(const u of S.us)if(u.t===0&&u.k==='vil'&&u.hp>0){u.autoTry=0}
 note('Villager automation '+(p.enabled?'on':'off'));
}
function villagerPriorityMenuItems(){
 if(!S)return [];
 const p=S.vp||(S.vp=createVillagerPriority());
 return [
  {n:'Villager automation',v:()=>p.enabled?'On':'Off',l:toggleVillagerAutomation,r:toggleVillagerAutomation,a:toggleVillagerAutomation},
  ...WORKER_TARGETS.map(r=>({n:'Worker target: '+r.n,v:()=>p[r.k]+' weight / '+villagerPriorityTargets(0,p)[r.k]+' target / '+villagerAssignedCount(0,r.k)+' assigned',l:()=>changeVillagerTarget(r.k,-1),r:()=>changeVillagerTarget(r.k,1),a:()=>applyVillagerPriorities(0)}))
 ];
}

/* Civilization stat modifiers and regional production are kingdom rules,
 * not responsibilities of the engine frame dispatcher. */
const hpbF=(t,k,v)=>{const T0=S.tech[t];T0.hpb=T0.hpb||{};T0.hpb[k]=(T0.hpb[k]||0)+v},atkbF=(t,k,v)=>{const T0=S.tech[t];T0.atkb=T0.atkb||{};T0.atkb[k]=(T0.atkb[k]||0)+v};
/* Civilization-restricted structures are validated by both local placement
 * and the authoritative host. Never rely on a hidden menu item as legality. */
// Separate classical preview tech tree; no gunpowder or medieval unique-unit leakage.
const CLASSICAL_BUILDINGS=new Set(['tc','house','mill','lumber','mine','farm','bar','rng','stable','smith','siege','market','dock','palisade','wall','gate','tower','castle','monastery','univ','outpost','wonder']);
const CLASSICAL_BASE_TRAIN=Object.freeze({
 tc:['vil'],bar:['mil','spear'],rng:['arc','skirm'],stable:['scout','knight'],siege:['ram','mang','scor'],
 monastery:['mon'],market:['cart'],dock:['fish','gal','fire','hulk','trn','cog','lembos'],castle:[]
});
function classicalTrainables(kind,id,tech={}){
 if(!CLASSICAL_BUILDINGS.has(kind))return [];
 const result=[...(CLASSICAL_BASE_TRAIN[kind]||[])];
 if(kind==='bar'&&[57,58,60].includes(id))result.push('hoplite');
 if(kind==='bar'&&id===59)result.push('phalangite');
 if(kind==='rng'&&tech.xbow){const i=result.indexOf('arc');if(i>=0)result[i]='xbow'}
 if(kind==='rng'&&id===56)result.push('cavarch');
 if(kind==='stable'&&id===56)result.push('camel','persChariot');
 if(kind==='stable'&&id===61)result.push('sannahya');
 if(kind==='stable'&&id===58)return result.filter(k=>k!=='knight');
 if(kind==='castle')result.push(CIV[id].uu);
 return result;
}
const CLASSICAL_RESEARCH_KEYS=new Set(['loom','wheel','handcart','gath','carry','townWatch','townPatrol','coll','plow','crop','axe','saw','gmine','smine','mn','wd','man','longs','twohand','champ','pike','halb','squires','arson','xbow','arb','thumb','lcav','huss','cavl','pala','blood','husb','forging','ironCasting','blastFurnace','atkR','bodkin','atkR2','armI','armI2','armI3','armR','armR2','armR3','armC','armC2','armC3','mas','arch','bal','siegeEngineers','cartography','caravan','guilds','faith','sanctity','fervor','redemption','atonement','heresy','devotion','herbalMedicine','navalAtk','navalHull','galleon','fastFire','cons','hoardings']);
function classicalResearchList(b,id,world={civ:[id]}){
 if(!CLASSICAL_BUILDINGS.has(b.k))return [];
 const list=(B[b.k]?.rs||[]).filter(k=>CLASSICAL_RESEARCH_KEYS.has(k)&&!(id===57&&['pala','huss'].includes(k))&&!(id===58&&['cavl','pala'].includes(k)));
 if(b.k==='castle')list.push(CIV[id].ut.k,CIV[id].ut2.k,CIV[id].elite.k,...Object.keys(CLASSICAL_ALTERNATIVES).filter(k=>CLASSICAL_ALTERNATIVES[k].civ===id&&CLASSICAL_ALTERNATIVES[k].exclusive));
 if(b.k==='bar'&&[57,58,60].includes(id))list.push('eliteHoplite');
 if(b.k==='bar'&&id===59)list.push('elitePhalangite');
 if(b.k==='stable'&&id===61)list.push('eliteSannahya');
 if(b.k==='bar'&&id===60)list.push('chronBattleDrills');
 if(id===59&&['bar','rng','stable'].includes(b.k))list.push('macDoctrine');
 if(b.k==='outpost'&&(id===59||world.civ?.some((c,t)=>c===59&&world.dip?.[b.t]?.[t]==='ally')))list.push('macFortOutpost');
 if(b.k==='castle'&&id===61)list.push('purEmplacement');
 if(b.k==='tc'&&id===56)list.push('persEconomicTown','persMilitaryTown','persDefensiveTown');
 if(b.k==='tc'&&id===57)list.push('athEconomicPolicy','athNavalPolicy','athMilitaryPolicy');
 return [...new Set(list)];
}
// Antiquity has its own roster and advancement chain; the shared engine is not
// permitted to expose the medieval Castle, gunpowder or faction-specific units.
const ROME_BUILDINGS=new Set(['tc','house','mill','lumber','farm','bar','rng','stable','siege','market','dock','palisade','wall','gate','tower','monastery','outpost','wonder','rorAcademy','rorGovernment']);
const ROME_TRAIN=Object.freeze({tc:['vil'],bar:['rorClub','rorSlinger'],rng:['rorBow','rorChariotArcher'],stable:['rorScout','rorCavalry','rorChariot','rorCamel','rorElephant'],siege:['rorStoneThrower','rorBallista'],monastery:['mon'],market:['cart'],dock:['fish','trn','cog','rorScoutShip','rorFireShip','rorCatapultShip'],rorAcademy:['rorHoplite']});
const ROME_RESEARCH=Object.freeze({tc:['loom','townWatch'],bar:['rorAxeman','rorBroadSword','rorLongSword','rorLegion'],rng:['rorImprovedBow','rorCompositeBow'],stable:['rorHeavyCavalry','rorCataphract','rorScythedChariot','rorArmoredElephant'],siege:['rorCatapult','rorHelepolis'],rorAcademy:['rorPhalanx','rorCenturion'],rorGovernment:['rorNobility','rorUrbanization'],monastery:['sanctity','rorAstrology','rorPolytheism','redemption','atonement'],lumber:['forging','ironCasting','blastFurnace','armI','armI2','armI3','armR','armR2','armR3','armC','armC2','armC3'],mill:['rorSmallWalls','rorMediumWalls','rorFortifiedWalls','rorWatchTower','rorSentryTower','rorGuardTower','rorBallistaTower'],market:['wheel','rorWoodworking','rorArtisanship','rorCraftsmanship','rorStoneMining','rorSiegecraft','rorGoldMining','rorCoinage','rorDomestication','rorPlow','rorIrrigation','caravan','guilds'],dock:['rorWarGalley','rorTrireme','rorJuggernaut','navalHull']});
const ROME_RESTRICTED_UNITS=Object.freeze({
 rorChariot:[62,63,64,66,68,69,71,72,73,74,75,76,77],
 rorChariotArcher:[62,63,66,68,69,71,72,73,74,76,77],
 rorCamel:[62,63,64,66,68,72,73,74,77],
 rorElephant:[64,66,68,69,72,73,74,77],
 rorFireShip:[64,66,67,69,71,74,75,78],
 rorCatapultShip:[62,64,66,67,68,70,71,73,74,75,78]
});
const ROME_RANK_ACCESS=Object.freeze({rorBallistaTower:[62,63,67,68,70,74,75,78],rorFortifiedWalls:[62,63,64,65,66,67,70,75,76],rorLegion:[65,67,70,75,76,78],rorCataphract:[62,67,70,72,73,76,78],rorCenturion:[64,67,70,71,75,78],rorJuggernaut:[64,67,71,74,75]});
function romeTrainables(kind,id){if(!ROME_BUILDINGS.has(kind)||kind==='monastery'&&id===70)return [];return (ROME_TRAIN[kind]||[]).filter(k=>!ROME_RESTRICTED_UNITS[k]||ROME_RESTRICTED_UNITS[k].includes(id));}
function romeResearchList(b,id){if(!ROME_BUILDINGS.has(b.k)||b.k==='monastery'&&id===70)return [];
 const units=romeTrainables(b.k,id);return (ROME_RESEARCH[b.k]||[]).filter(k=>(!ROME_RANK_ACCESS[k]||ROME_RANK_ACCESS[k].includes(id))&&(k!=='rorScythedChariot'||units.includes('rorChariot'))&&(k!=='rorArmoredElephant'||units.includes('rorElephant'))&&(k!=='rorJuggernaut'||units.includes('rorCatapultShip')));}
function civilizationBuildingAllowed(kind,team,civs=S?.civ){
 const d=B[kind],id=civs?.[team];if(typeof isRomeCivilization==='function'&&isRomeCivilization(id))return !!d&&ROME_BUILDINGS.has(kind)&&!(kind==='monastery'&&id===70);if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(id)))return !!d&&CLASSICAL_BUILDINGS.has(kind)&&!(id===58&&['wall','gate'].includes(kind));return !!d&&
  !(kind==='mill'&&id===35)&&
  !(settlementCivilization(id)&&['mill','mine','lumber'].includes(kind))&&
  !(kind==='house'&&id===17)&&
  !(kind==='stable'&&[19,20,21,45,46,47].includes(id))&&
  !(kind==='monastery'&&(id===41||id===42))&&
  !(('lumber'===kind||'mine'===kind)&&(id===41||id===42))&&
  (!Number.isInteger(d.onlyCiv)||id===d.onlyCiv)&&
  (!Array.isArray(d.onlyCivs)||d.onlyCivs.includes(id));
}
/* Pure construction-unlock policy shared by Xbox wheel, host build orders
 * and the technology-tree preview. Population, world placement and victory
 * mode checks are evaluated by the respective command layer afterward.
 * Never read global S when a projected world is supplied. */
function cumanFeudalTownCentreLimit(team,world=S){
 return world?.civ?.[team]===31&&world.age?.[team]===1&&
  (world.bs||[]).filter(b=>b?.t===team&&b.k==='tc'&&b.hp>0).length>=2;
}
function buildingUnlock(kind,team,world=S){
 const d=B[kind],civs=world?.civ,id=civs?.[team];
 const ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(id);
 const age=ancient&&['farm','market'].includes(kind)?1:(id===17||settlementCivilization(id))&&kind==='outpost'?0:id===31&&(kind==='tc'||kind==='siege')?1:Number.isInteger(d?.age)?d.age:0;
 const donjonAccess=id===34&&['rng','stable'].includes(kind)&&
  world?.bs?.some(b=>b?.t===team&&b.k==='donjon'&&b.done&&b.hp>0);
 const pre=id===12||donjonAccess?null:kind==='market'&&[45,46,47].includes(id)?'settlement':kind==='farm'?(id===35?'folwark':settlementCivilization(id)?'settlement':'mill'):d?.req||null;
 const reason=!d?'Building unavailable':
  !civilizationBuildingAllowed(kind,team,civs)?
   (ancient?'Unavailable in the Antiquity ruleset':kind==='house'&&id===17?'Build Camp Outposts instead of Houses':
    kind==='stable'?'This civilization does not build Stables':
    settlementCivilization(id)&&['mill','mine','lumber'].includes(kind)?'Build a Settlement instead':
    kind==='settlement'?'Only Incas, Mapuche, Muisca and Tupi can construct a Settlement':
    kind==='donjon'?'Only Sicilians can construct a Donjon':
    kind==='folwark'?'Only Poles can construct a Folwark':
    kind==='mill'&&id===35?'Poles build Folwarks instead of Mills':
    kind==='monastery'?'Build a Fortified Church instead':
    kind==='fchurch'?'Only Armenians and Georgians build Fortified Churches':
    kind==='mule'?'Only Armenians and Georgians build Mule Carts':
    (kind==='lumber'||kind==='mine')?'Build a Mule Cart instead':
    kind==='bombardTower'?'This civilization cannot construct Bombard Towers':
    kind==='caravanserai'?'Only Persians and Hindustanis can construct a Caravanserai':
    'Only Portuguese can construct a Feitoria'):
  age>(world?.age?.[team]??0)?'Requires '+(typeof rulesetAgeName==='function'?rulesetAgeName(id,age):AG[age]?.n||'later age'):
  kind==='tc'&&cumanFeudalTownCentreLimit(team,world)?'Feudal Town Centre limit reached':
  ancient&&['wall','gate','tower'].includes(kind)&&!world.tech?.[team]?.[kind==='tower'?'rorWatchTower':'rorSmallWalls']?'Requires Granary research: '+TE[kind==='tower'?'rorWatchTower':'rorSmallWalls'].n:
  d.tech&&!researchIsCompleted(team,d.tech,world)?'Requires University research: '+TE[d.tech].n:
  pre&&!world?.bs?.some(b=>b&&b.t===team&&b.k===pre&&b.done&&b.hp>0)?
   'Requires '+(B[pre]?.n||pre):'';
 return {age,pre,state:reason?'locked':'available',reason};
}
/* Georgian Fortified Church boosts friendly Villager gathering in a 9-tile
 * radius. Reads the host world; destroyed and unfinished Churches do nothing. */
function georgianChurchWorkRate(u){
 if(!u||u.k!=='vil'||S?.civ?.[u.t]!==42||!Array.isArray(S.bs))return 1;
 for(const b of S.bs)if(b&&b.t===u.t&&b.k==='fchurch'&&b.done&&b.hp>0&&
   Number.isFinite(u.x)&&Number.isFinite(u.y)&&
   Math.hypot(u.x-(b.x+b.s/2),u.y-(b.y+b.s/2))<=9)return 1.1;
 return 1;
}
function canCarryRelics(unit,world=S){
 return unit?.k==='mon'||unit?.k==='missionary'||unit?.k==='warpriest'&&world?.civ?.[unit.t]===41;
}
function relicHomeFor(unit,building){
 return building?.t===unit.t&&building.done&&building.hp>0&&
  (building.k==='monastery'||building.k==='fchurch');
}
/* The first completed Armenian Fortified Church houses one granted Relic.
 * State is in the team's research ledger, so construction/reconstruction and
 * future save restores cannot mint repeated Relics. */
function grantArmenianFirstChurchRelic(b){
 if(!b||b.k!=='fchurch'||!b.done||b.hp<=0||S?.civ?.[b.t]!==41||
   !S.tech?.[b.t]||!Array.isArray(S.rel)||S.tech[b.t].armenianFirstChurchRelic)return false;
 S.rel.push({rl:1,x:b.x+b.s/2,y:b.y+b.s/2,c:null,m:b});
 S.tech[b.t].armenianFirstChurchRelic=1;return true;
}
/* Shared building capacity for boarding, shelter reservations and host orders. */
function civilizationGarrisonCapacity(b,world=S){
 if(b.k==='house')return world?.civ?.[b.t]===12?5:0;
 if(b.k==='settlement')return world?.civ?.[b.t]===47?5:0;
 const base=GAR[b.k]||0;
 return base&&world?.civ?.[b.t]===5?base+(b.k==='tc'?10:b.k==='tower'?5:0):base;
}
function buildingGarrisonAccepts(b,u,world=S){
 if(!civilizationGarrisonCapacity(b,world))return false;
 if(b.k==='dock')return u.k==='fish'&&u.t===b.t;
 if(b.k==='settlement')return u.k==='vil'&&u.t===b.t;
 return !U[u.k]?.sh&&(b.k!=='house'||u.t===b.t&&(u.k==='vil'||u.k==='king'));
}
/* This is separate from passenger eligibility so a blocked House can still
 * restore valid occupants from a save until the evacuation finds space. */
function khmerHouseNeedsEvacuation(b,world=S){
 return b.k==='house'&&world?.civ?.[b.t]===12&&b.mh>0&&b.hp<=b.mh*.2;
}
function buildingGarrisonCanBoard(b,u,world=S){
 return buildingGarrisonAccepts(b,u,world)&&!khmerHouseNeedsEvacuation(b,world);
}
/* Shared faction-adjusted construction prices for UI, AI and host commands. */
function civilizationBuildingCost(kind,team,civs=S?.civ,techs=S?.tech,ages=S?.age,dip=S?.dip){
 const cost=B[kind]?.cost||{};
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[team])){
  const world={civ:civs,dip,tech:techs,age:ages},p=romeProfile(team,world);
  const factor=p.buildingCost||1;
  return Object.fromEntries(Object.entries(cost).map(([r,n])=>[r,Math.max(0,Math.round(n*factor*(r==='s'&&['wall','gate'].includes(kind)?p.wallStone||1:1)*(r==='w'&&kind==='market'?civilizationTeamBonusFactor(team,'romeMarketWood',world):r==='w'&&['stable','rng'].includes(kind)?civilizationTeamBonusFactor(team,'romeStableWood',world):r==='w'&&kind==='tc'?civilizationTeamBonusFactor(team,'romeTownWood',world):1)-(r==='w'&&kind==='dock'?civilizationTeamBonusAdd(team,'romeDockWood',world):0)))]));
 }
 if(kind==='farm'&&civs?.[team]===52)return {w:110};
 if(kind==='settlement'&&civs?.[team]===46)return {...cost,w:Math.round(cost.w*2/3)};
 if(kind==='castle'&&civs?.[team]===0&&ages?.[team]>=2){
  const percent=ages[team]>=3?75:85;
  return Object.fromEntries(Object.entries(cost).map(([resource,value])=>[resource,Math.round(value*percent/100)]));
 }
 // Malian construction excludes farms. Combine allied discounts before rounding.
 const wood=civs?.[team]===23&&kind!=='farm'?.85:1;
 if(kind==='dock'){
  const factor=civilizationTeamBonusFactor(team,'dockCost',{civ:civs,dip});
  return {...cost,w:Math.round(cost.w*factor*wood)};
 }
 if(kind==='outpost'&&civs?.[team]===17)return {...HUNNIC_SETTLEMENT.cost};
 if(kind==='market'&&civs?.[team]===8)return {...cost,w:cost.w-100};
 if(civs?.[team]===11&&['mill','lumber','mine'].includes(kind))return {...cost,w:Math.ceil(cost.w/2)};
 const fortification=civs?.[team]===24?CIV[24].fortificationEconomy:null;
 if(kind==='outpost'&&alliedCivilizationIds(team,{civ:civs,dip}).some(id=>CIV[id].teamEconomic?.freeOutpostStone))
  return {w:fortification?Math.ceil(cost.w*fortification.woodFactor):Math.round(cost.w*wood)};
 if(fortification&&['tower','outpost'].includes(kind)&&cost.w)return {...cost,w:Math.ceil(cost.w*fortification.woodFactor)};
 // Apply live wall and personal stone discounts together before rounding.
 const wall=['palisade','wall','gate'].includes(kind)?
  civilizationTeamBonusFactor(team,'wallCost',{civ:civs,dip}):1;
 const stone=civs?.[team]===21?.85:1;
 if(wall!==1||stone!==1&&cost.s||wood!==1&&cost.w)
  return Object.fromEntries(Object.entries(cost).map(([resource,value])=>
   [resource,Math.round(value*wall*(resource==='s'?stone:resource==='w'?wood:1))]));
 if(civs?.[team]===31&&(kind==='rng'||kind==='stable'))return {...cost,w:cost.w-75};
 if(kind==='tc'&&civs?.[team]===1&&ages?.[team]>=2)return {...cost,w:Math.ceil(cost.w/2)};
 if(kind==='tc'&&civs?.[team]===29)return {...cost,s:cost.s*.5};
 if(kind==='farm'&&civs?.[team]===5)return {...cost,w:Math.round(cost.w*.6)};
 if(civs?.[team]===16&&techs?.[team]?.ut16&&['castle','tower'].includes(kind)&&cost.s){
  const replaced=Math.floor(cost.s*.4);
  return {...cost,w:(cost.w||0)+replaced,s:cost.s-replaced};
 }
 return kind==='mule'&&civs?.[team]===41?{f:cost.f*CIV[41].muleCartCostFactor,w:cost.w*CIV[41].muleCartCostFactor}:
  civs?.[team]===36&&['smith','univ'].includes(kind)&&cost.w?
  {...cost,w:Math.max(0,cost.w-100)}:cost;
}
/* One trainability boundary for solo, authenticated peer commands and AI. */
function regionalTrainables(kind,civId){
 const available=(B[kind]?.tr||[]).filter(unit=>{
  const rule=REGIONAL_UNIT_ACCESS.find(r=>r.unit===unit);
  return !rule||(rule.buildings.includes(kind)&&rule.civilizations.includes(civId));
 });
 for(const rule of REGIONAL_UNIT_ACCESS){
  if(rule.buildings.includes(kind)&&rule.civilizations.includes(civId)&&U[rule.unit]&&!available.includes(rule.unit))available.push(rule.unit);
 }
 return available;
}
/* Reservations belong to the Castle. Cancelling returns a slot there, and
 * losing a Castle cannot transfer its spent allowance to another Castle. */
function mercenaryKipchakAvailable(b,civs,techs,dip){
 return b.k==='castle'&&(b.mercKipchakClaims??0)<5&&
  Array.isArray(civs)&&
  civs.some((id,team)=>id===31&&techs?.[team]?.ut31p&&
   (team===b.t||dip?.[b.t]?.[team]==='ally'));
}
function hasCircumnavigation(team,world=S){
 return world?.civ?.[team]===26&&!!world.tech?.[team]?.circumnavigation;
}

const trOf=(b,civs=S?.civ,techs=S?.tech,ages=S?.age,dip=S?.dip)=>{
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civs?.[b.t]))return romeTrainables(b.k,civs[b.t]);
 if(b.k==='rorAcademy'||b.k==='rorGovernment')return [];
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(civs?.[b.t])))return classicalTrainables(b.k,civs[b.t],techs?.[b.t]);
 if((b.k==='krepost'&&civs?.[b.t]!==29)||(b.k==='donjon'&&civs?.[b.t]!==34))return [];
 const l=regionalTrainables(b.k,civs?.[b.t]).filter(kind=>{
  if(kind==='condottiero')return alliedCivilizationIds(b.t,{civ:civs,dip}).includes(15);
  if(kind==='genitour')return alliedCivilizationIds(b.t,{civ:civs,dip}).includes(43);
  return true;
 }),c=b.k==='castle'&&Number.isInteger(civs?.[b.t])&&CIV[civs[b.t]];
 const civ=Number.isInteger(civs?.[b.t])?CIV[civs[b.t]]:null,core=civ&&CIV_CORE_MILITARY[civ.n];
 const eligible=core==null?l:l.filter(k=>!CORE_MILITARY_UNIT_KEYS[k]||core.includes(CORE_MILITARY_UNIT_KEYS[k]));
 // AoE2 Archery Range recruits Archer until the Crossbowman tech replaces it.
 // Do not expose the legacy standalone Crossbowman before it is researched.
 if(b.k==='rng')return eligible.filter(k=>k!=='arc'&&k!=='xbow'&&(![46,47,48,49,50,51,52,53,54,55].includes(civs?.[b.t])||k!=='hcan')).concat(techs?.[b.t]?.xbow?'xbow':'arc');
 if(b.k==='siege'&&[45,46,47,48,49,50].includes(civs?.[b.t]))return eligible.filter(k=>!['bomb','houfnice'].includes(k));
 if(b.k==='siege'&&civs?.[b.t]===53)return eligible.filter(k=>!['scor','bomb','houfnice'].includes(k));
 if(b.k==='siege'&&[54,55].includes(civs?.[b.t]))return eligible.filter(k=>!['bomb','houfnice'].includes(k));
 if(b.k==='siege'&&[51,52].includes(civs?.[b.t]))return eligible.filter(k=>!['mang','houfnice',...(civs?.[b.t]===52?['bomb']:[])].includes(k));
 if(b.k==='siege')return civs?.[b.t]===36&&techs?.[b.t]?.houfniceUpgrade?
  [...eligible.filter(k=>k!=='bomb'),'houfnice']:eligible.filter(k=>k!=='houfnice');
 if(b.k==='stable'&&civs?.[b.t]===39){
  const age=ages?.[b.t]??0;
  return eligible.filter(k=>!['scout','knight','winged','batele','steppe','camel','camelscout','shrivamsha'].includes(k))
   .concat(age>=2?['camel','shrivamsha']:['camelscout']);
 }
 // Marauders uses the completed research ledger, including projected worlds.
 if(b.k==='stable'&&civ?.n==='Huns'&&techs?.[b.t]?.ut17)
  return [...new Set([...eligible.filter(k=>k!=='winged'),civ.uu])];
 if(b.k==='stable'){
  const wingedUnlocked=eligible.includes('winged')&&techs?.[b.t]?.wingedHussar;
  return eligible.filter(k=>wingedUnlocked?k!=='scout':k!=='winged');
 }
 // Anarchy unlocks the real Huskarl production option in Gothic Barracks.
 // This same trainability policy is shared by AI, solo and network validation.
 if(b.k==='settlement')return civs?.[b.t]===45?eligible:[];
 if([45,46,47].includes(civs?.[b.t])&&b.k==='stable')return [];
 if(b.k==='bar'){
  if([19,20].includes(civs?.[b.t])){
   const upgraded=techs?.[b.t]?.eagleWarrior||techs?.[b.t]?.eliteEagle;
   return eligible.filter(k=>k!=='legionary'&&k!==(upgraded?'eagleScout':'eagle'));
  }
  if(settlementCivilization(civs?.[b.t]))return eligible.filter(k=>k!=='mil'&&k!=='legionary');
  if(civs?.[b.t]===40)return techs?.[b.t]?.legionaryUpgrade?
    [...eligible.filter(k=>k!=='mil'),'legionary']:eligible.filter(k=>k!=='legionary');
  if(civ?.n!=='Goths'||!techs?.[b.t]?.ut18)return eligible.filter(k=>k!=='legionary');
}
 if(b.k==='bar'&&civ?.n==='Goths'&&techs?.[b.t]?.ut18)return [...new Set([...eligible.filter(k=>k!=='legionary'),civ.uu])];
 // Castles cannot independently create foot Crossbowmen; scripted units may still exist.
 if(b.k==='castle')return c?[...new Set([...eligible.filter(k=>k!=='xbow'&&(![53,54,55].includes(civs?.[b.t])||!['treb','knight'].includes(k))&&(![45,46,47].includes(civs?.[b.t])||k!=='knight')),c.uu,
  ...(mercenaryKipchakAvailable(b,civs,techs,dip)?['mercKipchak']:[])])]:eligible.filter(k=>k!=='xbow');
 // Chemistry is a real training prerequisite, also for authenticated peers.
 if(b.k==='dock'){
  const id=civs?.[b.t];
  return eligible.filter(k=>(k!=='cgal'||CANNON_GALLEON_CIVS.includes(id)&&!!techs?.[b.t]?.chem)&&(k!=='demo'||demolitionLineActive(id)));
 }
 return eligible;
};

/* Civilization technology availability and the canonical research selection.
 * Source-backed flags and predicate bodies are relocated without rule changes.
 * These closures resolve the engine's CIV roster only when used after startup. */
/* Archer research availability for our 26 civilizations, source-pinned to
 * SiegeEngineers/aoe2techtree data/data.json @ 3bb43b1439eef88dfe7fe892d7f7dc41ac9dd76f
 * x: Crossbowman unit ID 24; a: Arbalester unit ID 492; t: Thumb Ring tech ID 437.
 * This controls only these three verified techs; other faction parity is open. */
const CIV_ARCHERY_RESEARCH=Object.freeze({
 'Varangians':'x',
 'Jurchens':'x',
 'Khitans':'xt',
 'Shu':'xat',
 'Wei':'xt',
 'Wu':'xa',
 'Saxons':'xat',
 'Danes':'xt',
 'Tupi':'xa',
 'Muisca':'xat',
 'Mapuche':'x',
 'Franks':'x',
 'Britons':'xa',
 'Mongols':'xat',
 'Byzantines':'xat',
 'Persians':'xt',
 'Teutons':'x',
 'Celts':'x',
 'Vikings':'xa',
 'Saracens':'xat',
 'Turks':'xt',
 'Chinese':'xat',
 'Japanese':'xat',
 'Khmer':'xa',
 'Hindustanis':'xt',
 'Spanish':'t',
 'Italians':'xat',
 'Slavs':'x',
 'Huns':'xt',
 'Goths':'x',
 'Aztecs':'xa',
 'Mayans':'xat',
 'Incas':'xat',
 'Ethiopians':'xat',
 'Malians':'xat',
 'Koreans':'xat',
 'Magyars':'xat',
 'Portuguese':'xat','Burmese':'xa','Vietnamese':'xat','Bulgarians':'xat','Tatars':'xat','Cumans':'xt','Lithuanians':'xat','Burgundians':'xa',
 'Sicilians':'xa',
 'Poles':'xa',
 'Bohemians':'xa',
 'Dravidians':'xa',
 'Bengalis':'xa',
 'Gurjaras':'xt',
 'Romans':'x',
 'Armenians':'xat',
 'Georgians':'xa',
 'Berbers':'xt',
 'Malay':'xat'
});
/* Source-backed standard military lines for the 26 implemented factions.
 * SiegeEngineers/aoe2techtree data/data.json inspected 24 October 2026.
 * Research unit IDs: Man-at-Arms 75, Long Swordsman 77, Two-Handed 473,
 * Champion 567, Pikeman 358, Halberdier 359, Light Cavalry 546,
 * Cavalier 283, Elite Skirmisher 6; trained Scout Cavalry 448, Knight 38.
 * Incas field their regional Champi line; existing scripted/saved
 * Militia remain valid actors, but new Barracks production excludes them.
 * This matrix does not cover all cavalry/unique-unit/tech exceptions. */
// Paladin d: unit 569 / upgrade 265, aoe2techtree e56728e76b7d08301fba7b18d5f16bc8554c109a.
// Hussar u: unit 441 / upgrade 428 in the same pinned source.
// Persians use the separately gated Savar upgrade, not the Paladin capability.
const CIV_CORE_MILITARY=Object.freeze({
 'Varangians':'mltphvaesku',
 'Jurchens':'mphvesu',
 'Khitans':'mltcpvesu',
 'Shu':'mltcphves',
 'Wei':'mltphvesu',
 'Wu':'mltcphvesu',
 'Saxons':'mltcphvaesku',
 'Danes':'mltcphvesk',
 'Tupi':'phe',
 'Muisca':'pe',
 'Mapuche':'phe',
 'Franks':'mltcphvaeskd',
 'Britons':'mltcphvaesk',
 'Mongols':'mltcpvaesku',
 'Byzantines':'mltcphvaeskdu',
 'Persians':'mlphvaesku',
 'Teutons':'mltcphaeskd',
 'Celts':'mltcphvaeskdu',
 'Vikings':'mltcpvaesk',
 'Saracens':'mltcpvesku',
 'Turks':'mltcvasku',
 'Chinese':'mltcphvaesk',
 'Japanese':'mltcphvaesk',
 'Khmer':'mltphvaesku',
 'Hindustanis':'mltcpvesu',
 'Spanish':'mltcphvaeskdu',
 'Italians':'mltcpvaesku',
 'Slavs':'mltcphvaesku',
 'Huns':'mltphvaeskdu',
 'Goths':'mltcphvaesku',
 'Aztecs':'mltcpe',
 'Mayans':'mltphe',
 'Incas':'phe',
 'Ethiopians':'mltphvaesku',
 'Malians':'mltcpvaesk',
 'Koreans':'mltcphvaesku',
 'Magyars':'mltcphvaeskdu',
 'Portuguese':'mltcpvaesku','Burmese':'mltphvaesku','Vietnamese':'mltcphvaesk','Bulgarians':'mltpvaesku','Tatars':'mltcpvaesku','Cumans':'mltcpvaesku','Lithuanians':'mltcphvaeskd','Burgundians':'mltcphvaesku',
 'Sicilians':'mltcphvaesku',
 'Poles':'mltcphvaesku',
 'Bohemians':'mltcphvesk',
 'Dravidians':'mltphves',
 'Bengalis':'mltphvesu',
 'Gurjaras':'mltphvesu',
 'Romans':'mlphvaeskd',
 'Armenians':'mltcphvaesk',
 'Georgians':'mltcphvaesku',
 'Berbers':'mltcpvaesku',
 'Malay':'mltphvaesk'
});
/* Bracer / Bloodlines / Husbandry verified from
 * SiegeEngineers/aoe2techtree data/data.json @ c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * Tech IDs: Bracer 201, Bloodlines 435, Husbandry 39.
 * r = Bracer, b = Bloodlines, h = Husbandry. All represented civs have
 * Fletching, Bodkin Arrow and Ballistics in the source snapshot.
 * Existing queued research in old saves
 * completes; newly requested forbidden research is rejected.
 */
const CIV_FIELD_RESEARCH=Object.freeze({
 'Varangians':'rbh',
 'Jurchens':'rbh',
 'Khitans':'rh',
 'Shu':'rh',
 'Wei':'rbh',
 'Wu':'rbh',
 'Saxons':'rbh',
 'Danes':'rbh',
 'Tupi':'r',
 'Muisca':'r',
 'Mapuche':'',
 'Franks':'h','Britons':'rh','Mongols':'rbh','Byzantines':'rh',
 'Persians':'bh','Teutons':'b','Celts':'h','Vikings':'r',
 'Saracens':'rbh','Turks':'rbh','Chinese':'rbh','Japanese':'rbh',
 'Khmer':'rbh','Hindustanis':'rbh','Spanish':'rbh','Italians':'rbh',
 'Slavs':'bh','Huns':'rbh','Goths':'rbh','Aztecs':'r',
 'Mayans':'r','Incas':'r','Ethiopians':'rh','Malians':'bh',
 'Koreans':'rh','Magyars':'rbh',
 'Portuguese':'rbh','Burmese':'rbh','Vietnamese':'rbh','Bulgarians':'rbh','Tatars':'rbh','Cumans':'rb','Lithuanians':'rbh','Burgundians':'rh',
 'Sicilians':'rbh',
 'Poles':'rbh',
 'Bohemians':'rh',
 'Dravidians':'rh',
 'Bengalis':'rbh',
 'Gurjaras':'rbh',
 'Romans':'rbh',
 'Armenians':'rbh',
 'Georgians':'rbh',
 'Berbers':'rbh',
 'Malay':'rh'
});
const FIELD_RESEARCH_KEYS=Object.freeze({atkR2:'r',blood:'b',husb:'h'});
/* Version-pinned AoE2:DE monastery tech eligibility for our 26 civilizations.
 * SiegeEngineers/aoe2techtree data/data.json blob
 * c4f7da961e82a8231b1ba49459949c4d6e479bc8 (build 185872).
 * Tech IDs: Devotion 46, Faith 45, Heresy 439, Redemption 316,
 * Atonement 319, Sanctity 231, Fervor 252, Block Printing 230,
 * Illumination 233, Theocracy 438, Herbal Medicine 441.
 * Only new research is filtered; legacy in-flight work remains loadable.
 */
const CIV_MONASTERY_RESEARCH=Object.freeze({
 'Varangians':'dfavitm',
 'Jurchens':'dasvbitm',
 'Khitans':'dfhasvit',
 'Shu':'dfhavit',
 'Wei':'dfsvbit',
 'Wu':'dfrasvitm',
 'Saxons':'dfhrasbitm',
 'Danes':'drsvbit',
 'Tupi':'dfrhsitm',
 'Muisca':'dfrhasvbitm',
 'Mapuche':'dfhastm',
 'Franks':'dfhsvbitm',
 'Britons':'dfsvbitm',
 'Mongols':'dfhavm',
 'Byzantines':'dfhrasvbit',
 'Persians':'dfvbtm',
 'Teutons':'dfhrasvbitm',
 'Celts':'dfhsvm',
 'Vikings':'dfhavb',
 'Saracens':'dfhrasvbitm',
 'Turks':'dfhrasvt',
 'Chinese':'dfasvbitm',
 'Japanese':'dfrasvbitm',
 'Khmer':'dfrsvitm',
 'Hindustanis':'dfrsvbitm',
 'Spanish':'dfhrasvbitm',
 'Italians':'dfrasvbitm',
 'Slavs':'dfrasbitm',
 'Huns':'dfhasvi',
 'Goths':'dfsvitm',
 'Aztecs':'dfhrasvbitm',
 'Mayans':'dfhasvbtm',
 'Incas':'dfhrsbitm',
 'Ethiopians':'dfhasvitm',
 'Malians':'dfhrasvbtm',
 'Koreans':'dfsvbtm',
 'Magyars':'dhsvbitm',
 'Portuguese':'dfrasvbitm','Burmese':'dfrsvitm','Vietnamese':'dfasvbitm','Bulgarians':'dfrsvitm','Tatars':'dfrasvbitm','Cumans':'dfrsvitm','Lithuanians':'dfrasvbitm','Burgundians':'dfrsvitm',
 'Sicilians':'dfrsvitm',
 'Poles':'dfrsvitm',
 'Bohemians':'dfhrasvbitm',
 'Dravidians':'dfsvbitm',
 'Bengalis':'dfrasvbitm',
 'Gurjaras':'dfrasvbitm',
 'Romans':'dfrsvbitm',
 'Armenians':'dfrasvbitm',
 'Georgians':'dfrasvbitm',
 'Berbers':'dfrhavitm',
 'Malay':'dfrhasbim'
});
const MONASTERY_RESEARCH_KEYS=Object.freeze({devotion:'d',faith:'f',heresy:'h',redemption:'r',atonement:'a',sanctity:'s',fervor:'v',blockPrinting:'b',illumination:'i',theocracy:'t',herbalMedicine:'m'});
/* AoE2:DE update 185872 source-pinned University technology access.
 * SiegeEngineers/aoe2techtree data/data.json blob c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * IDs: Masonry 50, Arrowslits 608, Guard Tower 140, Keep 63,
 * Fortified Wall 194, Chemistry 47, Ballistics 93, Murder Holes 322.
 * Treadmill Crane is intentionally NOT in this mask: its reference metadata
 * needs an independent verification before changing legacy saved research.
 */
const CIV_UNIVERSITY_RESEARCH=Object.freeze({
 'Varangians':'mgfcbh',
 'Jurchens':'msgkfcbh',
 'Khitans':'mgfcbh',
 'Shu':'msgfcbh',
 'Wei':'mgkfcbh',
 'Wu':'mgkcbh',
 'Saxons':'msgkfcbh',
 'Danes':'msgkcbh',
 'Tupi':'sgkcbh',
 'Muisca':'mgkcbh',
 'Mapuche':'mscbh',
 'Franks':'msgfcbh',
 'Britons':'msgkfcbh',
 'Mongols':'mgfcbh',
 'Byzantines':'sgkfcbh',
 'Persians':'mgcbh',
 'Teutons':'msgkfcbh',
 'Celts':'msgkfcbh',
 'Vikings':'msgfcbh',
 'Saracens':'msgkfcbh',
 'Turks':'msgkfcbh',
 'Chinese':'msgkfcbh',
 'Japanese':'msgkfcbh',
 'Khmer':'mgkfcbh',
 'Hindustanis':'mgfcbh',
 'Spanish':'msgkfcbh',
 'Italians':'msgkfcbh',
 'Slavs':'mgfcbh',
 'Huns':'mcbh',
 'Goths':'mcbh',
 'Aztecs':'sgfcbh',
 'Mayans':'mgkfcbh',
 'Incas':'msgkfcbh',
 'Ethiopians':'mgkfcbh',
 'Malians':'mgkfcbh',
 'Koreans':'msgkfcbh',
 'Magyars':'mgcbh',
 'Portuguese':'msgkfcbh','Burmese':'mgkfcbh','Vietnamese':'msgkfcbh','Bulgarians':'msgkfcbh','Tatars':'msgkfcbh','Cumans':'msgkfcbh','Lithuanians':'msgkfcbh','Burgundians':'msgkfcbh',
 'Sicilians':'msgkfcbh',
 'Poles':'msgkfcbh',
 'Bohemians':'msgkfcbh',
 'Dravidians':'msgkfcbh',
 'Bengalis':'msgkfcbh',
 'Gurjaras':'msgkfcbh',
 'Romans':'msgkfcbh',
 'Armenians':'msgfcbh',
 'Georgians':'msgkfcbh',
 'Berbers':'msgfcbh',
 'Malay':'mgkcbh'
});
// Update 188329, University tech 377.
const SIEGE_ENGINEERS_CIVS=new Set([
 'Franks','Britons','Mongols','Teutons','Celts','Vikings','Saracens','Japanese','Khmer',
 'Hindustanis','Slavs','Aztecs','Incas','Ethiopians','Koreans','Magyars','Portuguese','Burmese',
 'Vietnamese','Bulgarians','Tatars','Sicilians','Poles','Bohemians','Bengalis','Romans','Georgians','Berbers','Malay','Mapuche','Muisca','Danes','Saxons','Varangians','Jurchens','Khitans','Shu'
]);
const UNIVERSITY_RESEARCH_KEYS=Object.freeze({mas:'m',slit:'s',gtow:'g',keep:'k',fw:'f',chem:'c',ballistics:'b',murderHoles:'h'});
/* DE build 185872, SiegeEngineers tech tree blob
 * c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * First infantry, archer and cavalry armor tier availability, respectively
 * Scale Mail 74 (i), Padded Archer 211 (r), Scale Barding 81 (c).
 * The three American civs have no cavalry armor. Melee attack research is
 * separately modeled by CIV_MELEE_RESEARCH below.
 */
const CIV_BLACKSMITH_RESEARCH=Object.freeze({
 'Varangians':'irc',
 'Jurchens':'irc',
 'Khitans':'irc',
 'Shu':'irc',
 'Wei':'irc',
 'Wu':'irc',
 'Saxons':'irc',
 'Danes':'irc',
 'Tupi':'ir',
 'Muisca':'ir',
 'Mapuche':'ir',
 'Franks':'irc',
 'Britons':'irc',
 'Mongols':'irc',
 'Byzantines':'irc',
 'Persians':'irc',
 'Teutons':'irc',
 'Celts':'irc',
 'Vikings':'irc',
 'Saracens':'irc',
 'Turks':'irc',
 'Chinese':'irc',
 'Japanese':'irc',
 'Khmer':'irc',
 'Hindustanis':'irc',
 'Spanish':'irc',
 'Italians':'irc',
 'Slavs':'irc',
 'Huns':'irc',
 'Goths':'irc',
 'Aztecs':'ir',
 'Mayans':'ir',
 'Incas':'ir',
 'Ethiopians':'irc',
 'Malians':'irc',
 'Koreans':'irc',
 'Magyars':'irc',
 'Portuguese':'irc','Burmese':'irc','Vietnamese':'irc','Bulgarians':'irc','Tatars':'irc','Cumans':'irc','Lithuanians':'irc','Burgundians':'irc',
 'Sicilians':'irc',
 'Poles':'irc',
 'Bohemians':'irc',
 'Dravidians':'irc',
 'Bengalis':'irc',
 'Gurjaras':'irc',
 'Romans':'irc',
 'Armenians':'irc',
 'Georgians':'irc',
 'Berbers':'irc',
 'Malay':'irc'
});
const BLACKSMITH_RESEARCH_KEYS=Object.freeze({armI:'i',armR:'r',armC:'c'});
/* Infantry armour Tier II/III: SiegeEngineers aoe2techtree build 185872,
 * data/data.json blob c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * Chain Mail 76 (c), Plate Mail 77 (p). Each represented civ has Chain,
 * but Khmer, Hindustanis, Huns, Goths and Magyars lack Plate Mail.
 * This is independent of existing Scale Mail 74 in CIV_BLACKSMITH_RESEARCH.
 * Keep old paid/finished saves loadable; only new requests are gated.
 */
const CIV_INFANTRY_ARMOR_RESEARCH=Object.freeze({
 'Varangians':'cp',
 'Jurchens':'c',
 'Khitans':'cp',
 'Shu':'cp',
 'Wei':'c',
 'Wu':'cp',
 'Saxons':'cp',
 'Danes':'cp',
 'Tupi':'cp',
 'Muisca':'cp',
 'Mapuche':'cp',
 'Franks':'cp',
 'Britons':'cp',
 'Mongols':'cp',
 'Byzantines':'cp',
 'Persians':'cp',
 'Teutons':'cp',
 'Celts':'cp',
 'Vikings':'cp',
 'Saracens':'cp',
 'Turks':'cp',
 'Chinese':'cp',
 'Japanese':'cp',
 'Khmer':'c',
 'Hindustanis':'c',
 'Spanish':'cp',
 'Italians':'cp',
 'Slavs':'cp',
 'Huns':'c',
 'Goths':'c',
 'Aztecs':'cp',
 'Mayans':'cp',
 'Incas':'cp',
 'Ethiopians':'cp',
 'Malians':'cp',
 'Koreans':'cp',
 'Magyars':'c',
 'Portuguese':'cp','Burmese':'c','Vietnamese':'cp','Bulgarians':'cp','Tatars':'cp','Cumans':'c','Lithuanians':'cp','Burgundians':'cp',
 'Sicilians':'cp',
 'Poles':'cp',
 'Bohemians':'cp',
 'Dravidians':'cp',
 'Bengalis':'cp',
 'Gurjaras':'cp',
 'Romans':'cp',
 'Armenians':'cp',
 'Georgians':'cp',
 'Berbers':'cp',
 'Malay':'cp'
});
const INFANTRY_ARMOR_RESEARCH_KEYS=Object.freeze({armI2:'c',armI3:'p'});
/* Ranged armour Tier II/III: AoE2 DE build 185872, SiegeEngineers
 * data/data.json blob c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * Leather Archer Armor 212 (l), Ring Archer Armor 219 (r).
 * All represented civilizations have Leather. Franks, Mongols, Huns and
 * Aztecs lack Ring. Padded Archer Armor 211 is already in BLACKSMITH.
 * Only new purchases are gated; old queued saves remain loadable.
 */
const CIV_ARCHER_ARMOR_RESEARCH=Object.freeze({
 'Varangians':'lr',
 'Jurchens':'lr',
 'Khitans':'lr',
 'Shu':'lr',
 'Wei':'lr',
 'Wu':'l',
 'Saxons':'lr',
 'Danes':'lr',
 'Tupi':'lr',
 'Muisca':'l',
 'Mapuche':'lr',
 'Franks':'l',
 'Britons':'lr',
 'Mongols':'l',
 'Byzantines':'lr',
 'Persians':'lr',
 'Teutons':'lr',
 'Celts':'lr',
 'Vikings':'lr',
 'Saracens':'lr',
 'Turks':'lr',
 'Chinese':'lr',
 'Japanese':'lr',
 'Khmer':'lr',
 'Hindustanis':'lr',
 'Spanish':'lr',
 'Italians':'lr',
 'Slavs':'lr',
 'Huns':'l',
 'Goths':'lr',
 'Aztecs':'l',
 'Mayans':'lr',
 'Incas':'lr',
 'Ethiopians':'lr',
 'Malians':'lr',
 'Koreans':'lr',
 'Magyars':'lr',
 'Portuguese':'lr','Burmese':'lr','Vietnamese':'lr','Bulgarians':'lr','Tatars':'lr','Cumans':'lr','Lithuanians':'lr','Burgundians':'lr',
 'Sicilians':'lr',
 'Poles':'lr',
 'Bohemians':'lr',
 'Dravidians':'lr',
 'Bengalis':'lr',
 'Gurjaras':'lr',
 'Romans':'lr',
 'Armenians':'lr',
 'Georgians':'lr',
 'Berbers':'lr',
 'Malay':'lr'
});
const ARCHER_ARMOR_RESEARCH_KEYS=Object.freeze({armR2:'l',armR3:'r'});
/* Cavalry armour Tier II/III: AoE2 DE build 185872, SiegeEngineers
 * data/data.json blob c4f7da961e82a8231b1ba49459949c4d6e479bc8.
 * Chain Barding Armor 82 (c), Plate Barding Armor 80 (p).
 * Chain is unavailable to Aztecs, Mayans and Incas (no cavalry tech line).
 * Plate is additionally absent for Mongols, Celts, Vikings, Japanese,
 * Goths, Ethiopians and Koreans. Existing Scale Barding Armor 81
 * remains covered by CIV_BLACKSMITH_RESEARCH (armC).
 */
const CIV_CAVALRY_ARMOR_RESEARCH=Object.freeze({
 'Varangians':'cp',
 'Jurchens':'cp',
 'Khitans':'cp',
 'Shu':'cp',
 'Wei':'c',
 'Wu':'cp',
 'Saxons':'c',
 'Danes':'cp',
 'Tupi':'',
 'Muisca':'',
 'Mapuche':'',
 'Franks':'cp',
 'Britons':'cp',
 'Mongols':'c',
 'Byzantines':'cp',
 'Persians':'cp',
 'Teutons':'cp',
 'Celts':'c',
 'Vikings':'c',
 'Saracens':'cp',
 'Turks':'cp',
 'Chinese':'cp',
 'Japanese':'c',
 'Khmer':'cp',
 'Hindustanis':'cp',
 'Spanish':'cp',
 'Italians':'cp',
 'Slavs':'cp',
 'Huns':'cp',
 'Goths':'c',
 'Aztecs':'',
 'Mayans':'',
 'Incas':'',
 'Ethiopians':'c',
 'Malians':'cp',
 'Koreans':'c',
 'Magyars':'cp',
 'Portuguese':'cp','Burmese':'cp','Vietnamese':'cp','Bulgarians':'cp','Tatars':'c','Cumans':'cp','Lithuanians':'cp','Burgundians':'cp',
 'Sicilians':'cp',
 'Poles':'cp',
 'Bohemians':'c',
 'Dravidians':'c',
 'Bengalis':'cp',
 'Gurjaras':'cp',
 'Romans':'cp',
 'Armenians':'c',
 'Georgians':'cp',
 'Berbers':'cp',
 'Malay':''
});
const CAVALRY_ARMOR_RESEARCH_KEYS=Object.freeze({armC2:'c',armC3:'p'});
/* AoE2 DE 185872, SiegeEngineers tech tree blob c4f7da9.
 * Forging 67 (f), Iron Casting 68 (i), Blast Furnace 75 (b).
 * Byzantines, Malians and Koreans lack Blast Furnace.
 */
const CIV_MELEE_RESEARCH=Object.freeze({
 'Varangians':'fib',
 'Jurchens':'fib',
 'Khitans':'fi',
 'Shu':'f',
 'Wei':'fib',
 'Wu':'fib',
 'Saxons':'fi',
 'Danes':'fib',
 'Tupi':'fi',
 'Muisca':'fi',
 'Mapuche':'fib',
 'Franks':'fib',
 'Britons':'fib',
 'Mongols':'fib',
 'Byzantines':'fi',
 'Persians':'fib',
 'Teutons':'fib',
 'Celts':'fib',
 'Vikings':'fib',
 'Saracens':'fib',
 'Turks':'fib',
 'Chinese':'fib',
 'Japanese':'fib',
 'Khmer':'fib',
 'Hindustanis':'fib',
 'Spanish':'fib',
 'Italians':'fib',
 'Slavs':'fib',
 'Huns':'fib',
 'Goths':'fib',
 'Aztecs':'fib',
 'Mayans':'fib',
 'Incas':'fib',
 'Ethiopians':'fib',
 'Malians':'fi',
 'Koreans':'fi',
 'Magyars':'fib',
 'Portuguese':'fib','Burmese':'fib','Vietnamese':'fib','Bulgarians':'fib','Tatars':'fib','Cumans':'fib','Lithuanians':'fib','Burgundians':'fib',
 'Sicilians':'fib',
 'Poles':'fib',
 'Bohemians':'fib',
 'Dravidians':'fi',
 'Bengalis':'fib',
 'Gurjaras':'fib',
 'Romans':'fib',
 'Armenians':'fib',
 'Georgians':'fib',
 'Berbers':'fib',
 'Malay':'fib'
});
const MELEE_RESEARCH_KEYS=Object.freeze({forging:'f',ironCasting:'i',blastFurnace:'b'});
const CORE_MILITARY_RESEARCH_KEYS=Object.freeze({man:'m',longs:'l',twohand:'t',champ:'c',pike:'p',halb:'h',lcav:'v',cavl:'a',pala:'d',huss:'u',elsk:'e'});
const CORE_MILITARY_UNIT_KEYS=Object.freeze({scout:'s',knight:'k'});
const ARCHERY_RESEARCH_KEYS=new Set(['xbow','arb','thumb']);
const PARTHIAN_TACTICS_CIVILIZATIONS=new Set(['Bulgarians','Burmese','Cumans','Georgians','Huns','Japanese',
 'Khmer','Khitans','Magyars','Mongols','Persians','Saracens','Tatars','Turks','Wei']);
// Update 188329 technology 15.
const GUILDS_EXCLUSIONS=new Set(['Aztecs','Chinese','Danes','Jurchens','Franks','Gurjaras','Hindustanis','Khmer',
 'Magyars','Malay','Mongols','Poles','Saracens','Slavs','Tupi','Vikings','Wei']);
// Barracks research access, https://aoe2guide.com/en/techs/
const GAMBESONS_CIVS=new Set(['Danes','Saxons','Varangians','Jurchens','Khitans','Shu','Armenians','Aztecs','Bengalis','Britons','Bulgarians','Burmese',
 'Byzantines','Celts','Dravidians','Franks','Georgians','Japanese','Persians','Portuguese',
 'Saracens','Sicilians','Slavs','Spanish','Teutons']);
const NO_SQUIRES=new Set(['Celts','Gurjaras','Khmer','Magyars','Portuguese']);
function intelligenceResearchMode(world=S){
 const current=typeof S!=='undefined'&&world===S;
 const victory=current?vm:world?.victoryMode??0;
 const variant=current?gameMode:world?.gameMode??0;
 if(current?cmp:world?.campaign)return null;
 if(victory===3)return 'treason';
 return variant===1?null:'spies';
}
const rsOf=(b,civs=S?.civ,world=typeof S!=='undefined'&&civs===S?.civ?S:{civ:civs})=>{
 const index=civs?.[b.t],c=Number.isInteger(index)?CIV[index]:null;
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(index))return romeResearchList(b,index);
 if(b.k==='rorAcademy'||b.k==='rorGovernment')return [];
 if((typeof isClassicalCivilization==='function'&&isClassicalCivilization(index)))return classicalResearchList(b,index,world);
 const naval=typeof navalOverhaulActive==='function'?navalOverhaulActive(index):index===27;
 const l=(B[b.k]?.rs||[]).filter(k=>(index!==51||!['onager','siegeOnager','eliteCgal','parthianTactics'].includes(k))&&(index!==55||!['siegeOnager','eliteCgal','cappedRam','siegeRam','crop','heavyCavArch'].includes(k))&&(index!==54||!['siegeOnager','eliteCgal'].includes(k))&&(index!==53||!['siegeOnager','heavyScorp','eliteCgal'].includes(k))&&(index!==52||!['onager','siegeOnager','eliteCgal','coll','plow','crop','heavyScorp'].includes(k))&&(index===52||!['domestication','pastoralism','transhumance'].includes(k))&&(![45,47,49,50].includes(index)||!['siegeOnager','paladin','eliteCgal'].includes(k))&&(b.k!=='settlement'||index===45||!['pike','halb','elsk'].includes(k))&&(!TE[k]?.miningResource||civilizationBuildingAllowed(b.k,b.t,civs))&&(k!=='guilds'||!GUILDS_EXCLUSIONS.has(c?.n))&&(k!=='eliteCgal'||ELITE_CANNON_GALLEON_CIVS.includes(index))&&
  (k!=='bombardTower'||BOMBARD_TOWER_CIVILIZATIONS.includes(index))&&
  (k!=='squires'||!NO_SQUIRES.has(c?.n))&&
  (k!=='arson'||index!==18&&index!==40)&&
  (k!=='gambesons'||GAMBESONS_CIVS.has(c?.n))&&
  (k!=='parthianTactics'||PARTHIAN_TACTICS_CIVILIZATIONS.has(c?.n))&&
  (index===27||index===28||[47,49,50,51,52,53,55].includes(index)&&k==='twoManSaw'||index===44&&k!=='twoManSaw'||naval&&['fishingLines','gillnets'].includes(k)||!['twoManSaw','fishingLines','gillnets'].includes(k))&&
  (naval||!['careening','dryDock','clinkerConstruction','carvelHull','heatedShot'].includes(k))&&
  (!naval||!['galleon','fastFire','navalAtk','navalHull'].includes(k))&&
  (k!=='dryDock'||DRY_DOCK_CIVS.includes(index))&&
  (k!=='carvelHull'||CARVEL_HULL_CIVS.includes(index))&&
  (k!=='demolitionShip'||demolitionLineActive(index))&&(k!=='heavyDemolition'||HEAVY_DEMOLITION_CIVS.includes(index))&&(k!=='clinkerConstruction'||index!==49)&&
  (k!=='heatedShot'||HEATED_SHOT_CIVS.includes(index))&&
  (k!=='siphons'||SIPHONS_CIVS.includes(index))&&(k!=='incendiaries'||INCENDIARIES_CIVS.includes(index))&&(k!=='shipwright'||SHIPWRIGHT_CIVS.includes(index))&&(k!=='sappers'||SAPPERS_CIVS.includes(index))&&
  (!['spies','treason'].includes(k)||k===intelligenceResearchMode(world)));
 const allowed=c&&CIV_ARCHERY_RESEARCH[c.n];
 const available=b.k==='rng'&&allowed!==undefined
  ?l.filter(k=>!ARCHERY_RESEARCH_KEYS.has(k)||allowed.includes(k==='xbow'?'x':k==='arb'?'a':'t'))
  :l;
 const core=c&&CIV_CORE_MILITARY[c.n];
 const researched=core==null?available:available.filter(k=>!CORE_MILITARY_RESEARCH_KEYS[k]||core.includes(CORE_MILITARY_RESEARCH_KEYS[k]));
 const field=c&&CIV_FIELD_RESEARCH[c.n];
 const permitted=field==null?researched:researched.filter(k=>!FIELD_RESEARCH_KEYS[k]||field.includes(FIELD_RESEARCH_KEYS[k]));
 const monastery=c&&CIV_MONASTERY_RESEARCH[c.n];
 const monastic=monastery==null?permitted:permitted.filter(k=>!MONASTERY_RESEARCH_KEYS[k]||monastery.includes(MONASTERY_RESEARCH_KEYS[k]));
 const siegeEligible=b.k==='univ'&&!SIEGE_ENGINEERS_CIVS.has(c?.n)?monastic.filter(k=>k!=='siegeEngineers'):monastic;
 const university=b.k==='univ'&&c&&CIV_UNIVERSITY_RESEARCH[c.n];
 // Architecture requires Masonry, so factions without Masonry must not
 // receive an unactionable upgrade in menus, tech trees or host validation.
 const academic=university==null?siegeEligible:siegeEligible.filter(k=>
  (!UNIVERSITY_RESEARCH_KEYS[k]||university.includes(UNIVERSITY_RESEARCH_KEYS[k]))&&
  (k!=='arch'||university.includes(UNIVERSITY_RESEARCH_KEYS.mas)));
 const blacksmith=b.k==='smith'&&c&&CIV_BLACKSMITH_RESEARCH[c.n];
 const forged=blacksmith==null?academic:academic.filter(k=>!BLACKSMITH_RESEARCH_KEYS[k]||blacksmith.includes(BLACKSMITH_RESEARCH_KEYS[k]));
 const infantry=b.k==='smith'&&c&&CIV_INFANTRY_ARMOR_RESEARCH[c.n];
 const armored=infantry==null?forged:forged.filter(k=>!INFANTRY_ARMOR_RESEARCH_KEYS[k]||infantry.includes(INFANTRY_ARMOR_RESEARCH_KEYS[k]));
 const archers=b.k==='smith'&&c&&CIV_ARCHER_ARMOR_RESEARCH[c.n];
 const armoredArchers=archers==null?armored:armored.filter(k=>!ARCHER_ARMOR_RESEARCH_KEYS[k]||archers.includes(ARCHER_ARMOR_RESEARCH_KEYS[k]));
 const cavalry=b.k==='smith'&&c&&CIV_CAVALRY_ARMOR_RESEARCH[c.n];
 const barded=cavalry==null?armoredArchers:armoredArchers.filter(k=>!CAVALRY_ARMOR_RESEARCH_KEYS[k]||cavalry.includes(CAVALRY_ARMOR_RESEARCH_KEYS[k]));
 const melee=b.k==='smith'&&c&&CIV_MELEE_RESEARCH[c.n];
 const finalList=melee==null?barded:barded.filter(k=>!MELEE_RESEARCH_KEYS[k]||melee.includes(MELEE_RESEARCH_KEYS[k]));
 // Use the same regional unit catalogue as Stable training and authenticated orders.
 const regional=finalList.filter(k=>k!=='savar'||index===4).filter(k=>(k!=='heavyBatele'||index!==37)&&(k!=='imperialCamel'||index===13)&&(k!=='houfniceUpgrade'||index===36)&&(k!=='legionaryUpgrade'||index===40)&&(index!==40||!['twohand','champ'].includes(k))).filter(k=>{
  // Regional upgrade research and production share the same legal roster for
  // solo commands, host-validated multiplayer, AI and the Xbox technology tree.
  if(k==='eliteGenitour')return !!world?.tech?.[b.t]?.eliteGenitour||alliedCivilizationIds(b.t,world).includes(43);
  if(index===44&&k==='heavyCavArch')return false;
  if((k==='heavyMountedXbow'||k==='cranequins')&&!TE[k].civilizations.includes(index))return false;
  const upgradeUnit={heavyHeiGuang:'heiGuang',eliteIbirapema:'ibirapema',eliteTempleGuard:'templeGuard',eliteBolas:'bolas',eagleWarrior:'eagleScout',champiRunner:'champi',champiWarrior:'champi',eliteChampi:'champi',eliteFireLancer:'fireLancer',heavyRocketCart:'rocketCart',heavyMountedXbow:'mountedXbow',cranequins:'mountedXbow',warHulk:'hulk',carrack:'hulk',wingedHussar:'winged',hcamel:'camel',eliteEagle:'eagle',eliteVarangian:'varangian',heavyCavArch:'cavarch',eliteTurtle:'turtle',eliteCaravel:'caravel',eliteLongship:'longship',heavyBatele:'batele',eliteShrivamsha:'shrivamsha',eliteSteppe:'steppe'}[k];
  return !upgradeUnit||REGIONAL_UNIT_ACCESS.some(rule=>rule.unit===upgradeUnit&&
   rule.buildings.includes(b.k)&&rule.civilizations.includes(index));
 });
 if(regional.includes('imperialSkirmisher')&&
  (!regional.includes('elsk')||!world?.tech?.[b.t]?.imperialSkirmisher&&!alliedCivilizationIds(b.t,world).includes(28)))
  return regional.filter(k=>k!=='imperialSkirmisher');
 if(regional.includes('wingedHussar'))return regional.filter(k=>k!=='huss');
 if(b.k==='krepost'&&index===29)return [...regional,c.elite.k];
 return b.k==='castle'&&c?[...new Set([...regional,c.ut.k,...(c.ut2?[c.ut2.k]:[]),...(c.elite?[c.elite.k]:[])])]:regional;
};

/* Read-only, per-kingdom technology-tree model. Production, AI, Xbox menus
 * and authenticated orders already share rsOf/trOf; this presents those
 * exact allowed options with their current ages, prerequisites and costs.
 * Never infer an unavailable foreign technology by walking raw B.rs.
 * World may be an authoritative peer-projected snapshot rather than global S. */
function technologyTreeModel(team=0,world=S){
 const id=world?.civ?.[team],c=Number.isInteger(id)?CIV[id]:null;
 if(!c||!Number.isInteger(team)||team<0||!world?.tech?.[team])return {civilization:null,age:0,buildings:[]};
 const age=Number.isInteger(world.age?.[team])?world.age[team]:0;
 const buildings=[],active=new Map();
 for(const b of world.bs||[])if(b.t===team&&b.hp>0&&b.done&&b.rs)active.set(b.rs.k,b);
 for(const kind of Object.keys(B)){
  if(!civilizationBuildingAllowed(kind,team,world.civ))continue;
  const building=B[kind],ref={k:kind,t:team},unlock=buildingUnlock(kind,team,world);
  const units=trOf(ref,world.civ,world.tech,world.age,world.dip??null).filter(key=>!!U[trainingUnitKind(key)]).map(key=>{
   const unit=trainingUnitKind(key),d=U[unit],unlock=unitTrainingUnlock(ref,key,world);
   return {id:key,name:unitName(key,team,world),age:unlock.age,pre:unlock.pre,
    duration:typeof unitTrainingWork==='function'&&typeof trainRate==='function'?unitTrainingWork(unit,team,world)/trainRate(ref,unit,world):d.t,
    cost:{...(typeof unitTrainingCost==='function'?unitTrainingCost(team,key,world.civ,world.tech,world.age,world.dip??null,world):d.cost||{})},
    state:unlock.state,reason:unlock.reason.replace(/^Requires /,'Needs ')};
  });
  const researchKeys=rsOf(ref,world.civ,world).filter(key=>!!TE[key]);
  // An allied upgrade already paid for keeps its timer after diplomacy changes.
  // Keep the order catalogue closed to new requests until the alliance returns.
  if(kind==='rng')for(const key of ['imperialSkirmisher','eliteGenitour'])
   if(active.get(key)?.k===kind&&!researchKeys.includes(key))researchKeys.push(key);
  const research=researchKeys.map(key=>{
   const d=TE[key],progress=researchProgress(ref,key,world);
   const producer=active.get(key),completed=progress.state==='researched';
   const reason=progress.requirement?'Needs '+progress.requirement:'';
   const rate=typeof buildingResearchRate==='function'?buildingResearchRate(producer||ref,key,world):1;
   const instant=instantResearch(id,key);
   return {id:key,name:typeof romeResearchName==='function'?romeResearchName(key,team,world):d.n,age:progress.age,pre:progress.pre,instant,
    remaining:producer&&!completed?producer.rs.t/rate:null,
    cost:{...(typeof researchCost==='function'?researchCost(ref,key,world.civ,world):d.cost||{})},
    duration:instant||researchAutomaticPrerequisite(id,key)||typeof automaticAgeResearch==='function'&&automaticAgeResearch(id).includes(key)?0:
     d.t/rate,
    state:producer&&!completed?'researching':progress.state,
    reason:completed?'Completed':producer?'Research in progress':reason};
  });
  buildings.push({id:kind,name:populationSupportLabel(kind,team,world),age:unlock.age,pre:unlock.pre,
   cost:{...civilizationBuildingCost(kind,team,world.civ,world.tech,world.age,world.dip??null)},state:unlock.state,
   reason:unlock.reason,units,research});
 }
 return {civilization:c.n,civilizationId:id,age,buildings};
}


function treeTimeLabel(item){
 if(item.state==='researched')return '';
 if(Number.isFinite(item.remaining))return Math.ceil(item.remaining)+'s left';
 if(item.instant)return 'Instant';
 if(!Number.isFinite(item.duration))return '';
 return item.duration>0?Math.ceil(item.duration)+'s':'Automatic';
}
