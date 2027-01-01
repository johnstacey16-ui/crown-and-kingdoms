/* Crown & Kingdoms — villager economic balancing, allies' resource support,
 * repair assignments and idle-worker farm/construction routing. Loaded after
 * ai-policy.js and before defensive/maritime/offensive AI modules.
 */
function aiRebal(vil,R,t=1){
 const active=vil.filter(u=>u&&u.k==='vil'&&u.hp>0&&!u.ld&&!u.aiEvac&&!u.retreating&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H);
 const nv=active.length;
 const assigned={f:0,w:0,g:0,s:0};
 for(const u of active)if(u.o==='g'&&Object.prototype.hasOwnProperty.call(assigned,u.ct))assigned[u.ct]++;
 const move=(kind,sources)=>{
  const workers=active.filter(u=>u.o==='g'&&sources.includes(u.ct)&&!u.car&&!u.ret&&!(u.tg?.huntKind==='boar'&&liveWildHunt(u.tg))&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H).sort((a,b)=>sources.indexOf(a.ct)-sources.indexOf(b.ct));
  if(!workers.length)return false;
  const nodes=S.nodes.filter(n=>n&&n.k===kind&&n.amt>0&&!n.an&&!n.fi&&Number.isInteger(n.x)&&Number.isInteger(n.y)&&n.x>=0&&n.y>=0&&n.x<W&&n.y<H&&!S.wt[n.y*W+n.x]);
  if(!nodes.length)return false;
  for(const w of workers){
   const near=nodes.filter(n=>resourceHasWorksite(w,n)&&Math.hypot(n.x-w.x,n.y-w.y)<=36)
    .sort((a,b)=>Math.hypot(a.x-w.x,a.y-w.y)-Math.hypot(b.x-w.x,b.y-w.y));
   for(const n of near.slice(0,12)){
    const route=path(w,goalNear(n,1));
    if(!route||!route.length)continue;
    const old=w.ct;
    w.o='g';w.tg=n;w.ct=kind;w.p=route;w.pt=null;w.rp=1;w.ret=0;
    assigned[old]--;assigned[kind]++;
    return true;
   }
  }
  return false;
 };
 // Rebuild a timber economy after aging: Feudal military buildings cost
 // wood even when the food/gold stockpiles were spent on advancement.
 if(R.w<150&&assigned.w<nv*.4&&(Math.max(R.f,R.g)>250||S.age[t]>=1))move('w',R.f>R.g?['f','g']:['g','f']);
 else if(S.age[t]>=1&&R.s<150&&assigned.s<Math.max(2,nv*.1|0)&&(PERS[aip].tw>0||PERS[aip].wl>0)&&R.f>200&&R.g>100)move('s',R.f>R.g?['f','g']:['g','f']);
 // As the Dark Age closes, redirect excess loggers/miners into food
 // instead of spending the Feudal-age budget on additional villagers.
 // Keep enough workers on other resources to maintain construction.
 if(S.age[t]===0&&nv>=12&&ageRequirements(t).ready&&R.f<ageAdvanceOffer(t).cost.f&&assigned.f<Math.ceil(nv*.7)){
  if(move('f',['g','w']))return;
 }
 // Fund Castle and Imperial advancement with sufficient food gatherers. Only
 // one reachable, empty-handed worker changes jobs per AI decision tick.
 if((S.age[t]===1||S.age[t]===2)&&nv>=(S.age[t]===1?22:24)&&ageRequirements(t).ready&&R.f<ageAdvanceOffer(t).cost.f&&assigned.f<Math.ceil(nv*.55)){
  if(move('f',['g','w']))return;
 }
 if(R.w>800){
  if(R.f<400&&assigned.f<nv*.45){if(!move('f',['w','g'])&&S.age[t]>=1&&R.s<300&&assigned.s<Math.max(3,nv*.12|0))move('s',['w'])}
  else if(R.s<300&&S.age[t]>=1&&assigned.s<Math.max(3,nv*.12|0)){if(!move('s',['w'])&&R.g<300&&assigned.g<nv*.3)move('g',['w'])}
  else if(R.g<300&&assigned.g<nv*.3)move('g',['w']);
 }
}

// Allied-resource transfer policy. Preserve its original reserve and cooldown rules.
function aiShareResources(t,A,R){
if(canTributeFrom(t)&&S.t-(A.lastTributeAt??-90)>=90){
 const allies=[];
 for(let ally=0;ally<S.teamN;ally++)if(ally!==t&&diplomacyRelation(t,ally)==='ally'&&(S.bs.some(b=>b.t===ally&&b.hp>0)||S.us.some(u=>u.t===ally&&u.hp>0)))allies.push(ally);
 const reserves={f:900,w:800,g:650,s:500};
 const needs={f:250,w:250,g:200,s:150};
 let transfer=null;
 for(const ally of allies){
  const shortage=['f','w','g','s'].map(k=>({k,deficit:needs[k]-(S.res[ally]?.[k]||0)})).filter(q=>q.deficit>0).sort((a,b)=>b.deficit-a.deficit);
  for(const q of shortage){const amount=Math.min(250,Math.floor(q.deficit/100)*100);if(amount>=100&&R[q.k]>=reserves[q.k]+tributeQuote(t,amount).total){transfer={ally,k:q.k,amount};break}}
  if(transfer)break;
 }
 if(transfer&&sendTribute(t,transfer.ally,TRIBUTE_RESOURCES.findIndex(r=>r.k===transfer.k),transfer.amount))A.lastTributeAt=S.t
}
}

// The owner sets the price, but the repairer's kingdom supplies materials.
// Town Centres use extra wood in place of their stone repair cost.
function aiCanSupplyRepair(t,b){
 const cost=civilizationBuildingCost(b.k,b.t);
 return Object.entries(cost).every(([k,n])=>n<=0||b.k==='tc'&&k==='s'||S.res[t][k]>0);
}
function aiRepairImportantBuildings(t,A,bl,vil){
 if(S.t-(A.lastBuildingRepair??-99)<4||bl.some(b=>!b.done&&b.hp>0))return;
 const idle=vil.filter(v=>v.o==='i'&&v.hp>0&&!v.ld&&!v.aiEvac&&!v.retreating&&
  v.x>=0&&v.y>=0&&v.x<W&&v.y<H);
 if(!idle.length)return;
 const priority={tc:10,castle:9,tower:8,gate:7,palisade:6,wall:6,monastery:5,market:5,feitoria:5,lumber:4,mine:4,mill:4,folwark:4,settlement:6,dock:4,bar:3,rng:3,stable:3,siege:3,house:2};
 const allied=S.bs.filter(b=>b.t!==t&&diplomacyRelation(t,b.t)==='ally'&&
  ['tc','castle','tower','market','feitoria','mill','folwark','settlement','lumber','mine','dock','palisade','wall','gate'].includes(b.k));
 const rank=b=>(priority[b.k]||1)+(1-b.hp/b.mh)*3;
 const targets=bl.concat(allied).filter(b=>b.done&&b.hp>0&&b.hp<b.mh*.65&&
  !vil.some(v=>v.o==='b'&&v.tg===b&&v.hp>0&&!v.ld)&&aiCanSupplyRepair(t,b))
  .sort((a,b)=>rank(b)-rank(a));
 let checks=0;
 for(const target of targets){
  const distance=v=>Math.hypot(v.x-target.x-target.s/2,v.y-target.y-target.s/2);
  const safe=!S.us.some(e=>e&&Number.isInteger(e.t)&&isHostile(t,e.t)&&e.hp>0&&!e.ld&&U[e.k]?.dmg>3&&distance(e)<8);
  if(!safe)continue;
  const builders=idle.filter(v=>distance(v)<=26).sort((a,b)=>distance(a)-distance(b));
  let assigned=0;
  for(const v of builders.slice(0,8)){
   if(++checks>16)break;
   const route=path(v,goalNear(target,1));
   if(!route)continue;
   v.o='b';v.tg=target;v.p=route;v.rp=1;
   if(++assigned===2)break;
  }
  if(assigned){A.lastBuildingRepair=S.t;return}
  if(checks>=16)return;
 }
}

function aiRepairSiege(villagers,army,buildings,home,threats){
 if(buildings.some(b=>!b.done&&b.hp>0)||villagers.some(v=>v.o==='rep'&&v.hp>0&&!v.ld))return;
 const workers=villagers.filter(v=>v.o==='i'&&v.hp>0&&!v.ld&&!v.aiEvac&&!v.retreating);
 if(!workers.length)return;
 const targets=army.filter(u=>u.o==='i'&&u.hp>0&&!u.ld&&mechanicalSiege(u.k)&&u.hp<mhp(u)*.6&&
  d2(u.x,u.y,home)<=12&&!threats.some(enemy=>d2(enemy.x,enemy.y,u)<8))
  .sort((a,b)=>a.hp/mhp(a)-b.hp/mhp(b));
 let checks=0;
 for(const target of targets){
  const price=unitTrainingCost(target.t,target.k),stock=S.res[target.t];
  if(!Object.entries(price).every(([k,amount])=>stock[k]>=50+amount/8))continue;
  workers.sort((a,b)=>d2(a.x,a.y,target)-d2(b.x,b.y,target));
  for(const worker of workers.slice(0,6)){
   if(d2(worker.x,worker.y,target)>12)break;
   if(!canRepairSiege(worker,target))continue;
   if(++checks>12)return;
   const route=path(worker,goalNear(target,SIEGE_REPAIR_RANGE));
   if(!route)continue;
   worker.o='rep';worker.tg=target;worker.p=route;worker.rp=1;
   return;
  }
 }
}

/* Assign idle villagers to outstanding construction, economy nodes and farm
 * placement without changing existing resource ratios, safe-path fallback,
 * bounded node searches or the farm payment/order sequence. */
// Early aggressive hunt is a coordinated economic order, never a lone
// idle worker's fallback. Use only actually seen animals and paid workers.
function aiGroupHunt(t,vil,my,tc,R,humanArmy){
 if(cmp||!tc?.done||tc.hp<=0)return 0;
 const engaged=vil.filter(u=>u.k==='vil'&&u.hp>0&&!u.ld&&!u.ret&&u.o==='g'&&u.tg?.huntKind==='boar'&&liveWildHunt(u.tg));
 if(engaged.length){
  const boar=engaged[0].tg;
  const bait=engaged.find(u=>u.netId===boar.huntTarget&&u.hp<=14);
  if(bait&&engaged.filter(u=>u.tg===boar).length>=4){
   const route=path(bait,goalNear(tc,1));
   if(route?.length){bait.o='m';bait.tg=null;bait.p=route;bait.rp=1;bait.autoWorker=0;return 1}
  }
  return 0;
 }
 if(vil.some(u=>u.o==='g'&&u.tg?.huntKind==='boar'&&u.tg.carcass===1&&u.tg.amt>0))return 0;
 const sees=(x,y,u)=>u.hp>0&&!u.ld&&Math.hypot(u.x-x,u.y-y)<=unitSight(u);
 const combat=e=>e.hp>0&&!e.ld&&!e.sh&&e.k!=='vil'&&U[e.k]?.dmg>0;
 const seenThreat=e=>d2(e.x,e.y,tc)<=buildingSight(tc)||my.some(u=>sees(e.x,e.y,u));
 if(S.age[t]>1||R.f>=220||vil.length<6||humanArmy.some(e=>combat(e)&&d2(e.x,e.y,tc)<15&&seenThreat(e)))return 0;
 const workers=vil.filter(u=>u.k==='vil'&&u.hp>=20&&!u.ld&&!u.retreating&&!u.aiEvac&&!u.car&&!u.ret&&['i','g'].includes(u.o));
 if(workers.length<5)return 0;
 const visible=n=>d2(n.x+.5,n.y+.5,tc)<=buildingSight(tc)||my.some(u=>sees(n.x+.5,n.y+.5,u));
 const boars=S.nodes.filter(n=>n.huntKind==='boar'&&liveWildHunt(n)&&!n.huntTarget&&!n.huntReturning&&
  d2(n.x+.5,n.y+.5,tc)<=22&&visible(n)&&resourceApproachCapacity(n,workers[0])>=5&&
  !humanArmy.some(e=>combat(e)&&d2(e.x,e.y,n)<10&&seenThreat(e)))
 .sort((a,b)=>d2(a.x+.5,a.y+.5,tc)-d2(b.x+.5,b.y+.5,tc));
 for(const boar of boars.slice(0,3)){
  const plans=[];
  const nearby=workers.map(worker=>({worker,d:d2(worker.x,worker.y,boar)}))
   .filter(p=>p.d<=22).sort((a,b)=>a.d-b.d).slice(0,12);
  for(const {worker} of nearby){
   const route=path(worker,goalNear(boar,3));
   if(route?.length)plans.push({worker,route,priority:worker.o==='i'?0:worker.ct==='f'?1:2});
  }
  plans.sort((a,b)=>a.route.length-b.route.length||a.priority-b.priority);
  const group=plans.filter(p=>p.route.length<=(plans[0]?.route.length??0)+4).slice(0,6);
  if(group.length<5)continue;
  for(const {worker,route} of group)orderResourceWork(worker,boar,route);
  return group.length;
 }
 return 0;
}
function aiAssignIdleVillagers(t,vil,bl,arm,tc,R,cnt){
const wk=k=>vil.filter(u=>u.o==='g'&&u.ct===k&&!u.aiEvac&&!u.retreating&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.y>=0&&u.x<W&&u.y<H).length;

const staffed=new Set(vil.filter(u=>u.o==='b'&&u.hp>0&&!u.ld).map(u=>u.tg));
const foundations=bl.filter(b=>!b.done&&b.hp>0&&!staffed.has(b));
for(const v of vil)if(v.o==='i'&&v.hp>0&&!v.ld&&!v.aiEvac&&!v.retreating&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.y>=0&&v.x<W&&v.y<H){
 const distance=b=>(v.x-b.x)**2+(v.y-b.y)**2;
 const nearby=foundations.filter(b=>!staffed.has(b)).sort((a,b)=>distance(a)-distance(b));
 for(const b of nearby.slice(0,8)){
  const route=path(v,goalNear(b,1));
  if(!route)continue;
  v.o='b';v.tg=b;v.p=route;v.rp=1;staffed.add(b);break;
 }
 if(v.o==='b')continue;
if(v.car>0&&['f','w','g','s'].includes(v.ct)){returnVillagerLoad(v);continue}
const nv=vil.length;let k=wk('f')<(S.age[t]>=1&&arm.length<6?Math.max(8,nv*.45|0):Math.max(5,nv*.32|0))?'f':wk('w')<Math.max(6,nv*.3|0)?'w':wk('g')<Math.max(3,nv*.2|0)?'g':wk('s')<Math.max(2,nv*.1|0)&&S.age[t]>=1?'s':'f',n=findNode(v,k,36);
// Keep the AI settlement perimeter open for workers when siting its farms.
if(k==='f'&&!(n&&((n.an||n.herdable)&&autoHarvestable(v,n)))&&(typeof buildingUnlock!=='function'||buildingUnlock('farm',t,S).state==='available')&&can(t,civilizationBuildingCost('farm',t))&&R.w>=civilizationBuildingCost('farm',t).w+((S.age[t]>=1&&cnt('bar')&&arm.length<6)?50:0)&&(!n||S.nodes.filter(m=>m.fm&&m.amt>0&&Math.hypot(m.x-tc.x,m.y-tc.y)<12).length<Math.max(4,nv*.25|0)))for(let i=0,pf=0;i<20&&!pf;i++){const x=(tc.x+1+(S.r()-.5)*14)|0,y=(tc.y+1+(S.r()-.5)*14)|0;if(Math.hypot(x-tc.x,y-tc.y)>3&&!cor(tc,x,y)&&x>0&&y>0&&x+1<W&&y+1<H&&okPlace(t,'farm',x,y)&&path(v,gp(x+.5,y+.5,1.5))){const farm=plantFarm(t,x,y);if(!farm)continue;pay(t,civilizationBuildingCost('farm',t));if(typeof grantFolwarkFarmFood==='function')grantFolwarkFarmFood(farm,t);n=farm;pf=1}}
if(!n){for(const fallback of ['w','f','g','s']){if(fallback===k)continue;const candidate=findNode(v,fallback,30);if(candidate){k=fallback;n=candidate;break}}}if(n){let route=path(v,goalNear(n,1));if(!route){const alternatives=S.nodes.filter(alternative=>alternative&&alternative!==n&&alternative.amt>0&&(!(alternative.an||alternative.herdable)||autoHarvestable(v,alternative))&&!alternative.fi&&['f','w','g','s'].includes(alternative.k)&&Number.isInteger(alternative.x)&&Number.isInteger(alternative.y)&&alternative.x>=0&&alternative.y>=0&&alternative.x<W&&alternative.y<H&&S.wt[alternative.y*W+alternative.x]!==1&&resourceHasWorksite(v,alternative)&&Math.hypot(alternative.x-v.x,alternative.y-v.y)<=36).sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y));for(const alternative of alternatives.slice(0,12)){const candidate=path(v,goalNear(alternative,1));if(candidate){n=alternative;route=candidate;break}}}if(route){v.o='g';v.tg=n;v.ct=n.k;v.p=route;v.rp=1;v.ret=0}}}
}

// One successful trade per interval. Stable ties keep food, wood, stone order.
function aiManageMarketTrade(t,A,bl,R){
 if(S.t-(A.lastMarketTrade??-99)<15||!bl.some(b=>b.k==='market'&&b.done&&b.hp>0))return;
 if(!(R.g<400||R.g>600))return;
 const selling=R.g<400,action=selling?'sell':'buy';
 const choices=['f','w','s'].filter(k=>selling?R[k]>1100:k!=='s'&&R[k]<80);
 const gold=k=>typeof marketQuote==='function'?marketQuote(t,k,action)?.gold??0:0;
 choices.sort((a,b)=>selling?gold(b)-gold(a):R[a]-R[b]||gold(a)-gold(b));
 for(const k of choices)if(trade(t,k,action)){
  A.lastMarketTrade=S.t;
  break;
 }
}
