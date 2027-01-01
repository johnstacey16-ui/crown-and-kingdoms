function grandTrunkRoadActive(team,world=S){
 return world?.civ?.[team]===13&&!!world?.tech?.[team]?.ut13p;
}

function marketQuote(team,resource,direction,world=S){
 if(!['f','w','s'].includes(resource)||!['buy','sell'].includes(direction))return null;
 const price=world?.px?.[team]?.[resource];
 if(!Number.isFinite(price)||price<25||price>400)return null;
 const selling=direction==='sell';
 const fee=world?.civ?.[team]===8 ? .05 :
  grandTrunkRoadActive(team,world) ? .10 : world?.tech?.[team]?.guilds ? .15 : .30;
 const rate=selling?1-fee:1+fee;
 const nextPrice=selling?Math.max(25,price-3):Math.min(400,price+3);
 return {gold:Math.round(price*rate),nextGold:Math.round(nextPrice*rate),nextPrice};
}

function mkTrades(){
 const rows=[];
 const update=()=>rows.forEach(row=>row.up());
 for(const resource of ['f','w','s'])for(const direction of ['sell','buy']){
  const selling=direction==='sell';
  const row={type:'trade',value:direction+'-'+resource,lk:'',c:{},l:'',up:()=>{
   const quote=marketQuote(0,resource,direction);
   row.lk=quote?'':'Market unavailable';
   row.l=(selling?'Sell 100 ':'Buy 100 ')+RN[resource]+
    (quote?' for '+quote.gold+' Gold (next '+quote.nextGold+')':'');
   row.c=selling?{[resource]:100}:quote?{g:quote.gold}:{};
  },fn:()=>{trade(0,resource,direction);update()}};
  rows.push(row);
 }
 update();
 return rows;
}

function trade(t,k,md){
 if(!Number.isInteger(t)||t<0)return false;
 const quote=marketQuote(t,k,md),bank=S?.res?.[t];
 if(!quote||!bank||!Number.isFinite(bank.g)||!Number.isFinite(bank[k])||bank.g<0||bank[k]<0)return false;
 const {gold,nextPrice}=quote;
 if(bank.g>Number.MAX_SAFE_INTEGER||bank[k]>Number.MAX_SAFE_INTEGER)return false;
 if(md==='sell'){
  if(bank[k]<100){if(!t)note('Not enough '+RN[k]);return false}
  if(bank.g>Number.MAX_SAFE_INTEGER-gold)return false;
  bank[k]-=100;bank.g+=gold;
 }else{
  if(bank.g<gold){if(!t)note('Not enough Gold');return false}
  if(bank[k]>Number.MAX_SAFE_INTEGER-100)return false;
  bank.g-=gold;bank[k]+=100;
 }
 S.px[t][k]=nextPrice;
 if(!t)note((md==='sell'?'Sold':'Bought')+' 100 '+RN[k]+' for '+gold+' Gold');
 return true;
}

/* Shared economy ledger and population capacity helpers. Keep the same
 * reserved-population, payment and cost-label semantics as the engine. */
// Only a real completed Mongol House lost after Nomads earns retained room.
// The dead-entity marker makes repeated damage/cleanup calls idempotent; the
// team ledger survives removal of the building, current saves and checkpoints.
function retainNomadHousing(b){
 if(!b||!S?.bs?.includes(b)||b.k!=='house'||!b.done||b.hp>0||
    b.nomadHousingRetained||S.civ?.[b.t]!==2||!S.tech?.[b.t]?.ut2)return false;
 const tech=S.tech[b.t],prior=Number.isInteger(tech.nomadHousing)?tech.nomadHousing:0;
 tech.nomadHousing=Math.min(1000,Math.max(0,prior)+5);
 b.nomadHousingRetained=true;
 return true;
}
function retainedNomadCapacity(team){
 const value=S?.tech?.[team]?.nomadHousing;
 return S?.civ?.[team]===2&&S.tech?.[team]?.ut2&&
  Number.isInteger(value)&&value>=0&&value<=1000&&value%5===0?value:0;
}
// Crown's Hunnic field camps replace permanent housing. The match limit
// still applies and only living, completed support buildings provide room.
const HUNNIC_SETTLEMENT=Object.freeze({base:20,kind:'outpost',room:8,cost:Object.freeze({w:35})});
function populationSupportKind(team,world=S){return world?.civ?.[team]===17?HUNNIC_SETTLEMENT.kind:'house'}
function populationSupportRoom(team,world=S){
 const civ=world?.civ?.[team];
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(civ))return world.tech?.[team]?.rorUrbanization?8:4;
 return civ===17?HUNNIC_SETTLEMENT.room:civ===21?10:5;
}
function populationSupportLabel(kind,team,world=S){if(typeof isRomeCivilization==='function'&&isRomeCivilization(world?.civ?.[team])){const names={lumber:'Storage Pit',mill:'Granary',monastery:'Temple',tower:world.tech?.[team]?.rorBallistaTower?'Ballista Tower':world.tech?.[team]?.rorGuardTower?'Guard Tower':world.tech?.[team]?.rorSentryTower?'Sentry Tower':'Watch Tower',wall:world.tech?.[team]?.rorFortifiedWalls?'Fortified Wall':world.tech?.[team]?.rorMediumWalls?'Medium Wall':'Small Wall'};if(names[kind])return names[kind];}return kind==='farm'&&world?.civ?.[team]===52?'Pasture':kind==='settlement'&&world?.civ?.[team]===21?'Settlement (+10 room)':kind==='outpost'&&populationSupportKind(team,world)==='outpost'?'Camp Outpost (+'+populationSupportRoom(team,world)+' room)':B[kind].n;
}
const MILITARY_HOUSING=new Set(['bar','rng','stable','siege']);
const capOf=t=>{
 const support=populationSupportKind(t),room=populationSupportRoom(t);
 const allies=typeof alliedCivilizationIds==='function'&&typeof CIV!=='undefined'?alliedCivilizationIds(t):[];
 let dockRoom=0,militaryRoom=0,fortRoom=0;
 for(const id of allies){
  dockRoom+=CIV[id]?.teamDockPopulation||0;
  militaryRoom+=CIV[id]?.teamEconomic?.militaryPopulation||0;
  fortRoom+=CIV[id]?.teamEconomic?.fortificationPopulation||0;
 }
 let capacity=(S.civ?.[t]===17?HUNNIC_SETTLEMENT.base:10)+retainedNomadCapacity(t);
 const ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t]);if(ancient){capacity=4;fortRoom+=civilizationTeamBonusAdd(t,'romeTowerPop');}
 if(S.civ?.[t]===18&&S.age?.[t]===3)capacity+=10;
 for(const b of S.bs){
  if(!b||b.t!==t||!b.done||!(b.hp>0))continue;
  if(b.k==='tower'||b.k==='castle')capacity+=fortRoom;
  if(ancient&&b.k==='tc')capacity+=civilizationTeamBonusAdd(t,'romeTownPop');
  if(b.k==='krepost')capacity+=20;
  else if(b.k==='tc'&&S.civ?.[t]===10)capacity+=15;
  else if(b.k===support)capacity+=room;
  else if(b.k==='settlement')capacity+=S.civ?.[t]===21?10:5;
  else if(b.k==='folwark'&&S.civ?.[t]===35)capacity+=5;
  else if(b.k==='dock')capacity+=dockRoom;
  else if(militaryRoom&&MILITARY_HOUSING.has(b.k))capacity+=militaryRoom;
 }
 return Math.min(popLimit,capacity);
};
function isMountedUnit(kind){return !!(U[kind]?.mt||CAVARM.has(kind))}
function unitPopulationTenths(team,kind){
 if(kind==='karambit'||kind==='blackwood')return 5;
 const civ=S.civ?.[team],tech=S.tech?.[team];
 if(civ===38&&tech?.ut38p&&(kind==='vil'||kind==='mon'))return 9;
 if(civ===42&&tech?.ut42p&&isMountedUnit(kind))return 8;
 return 10;
}
// Training reserves slots. Spawning checks active units and pending
// dismounts so a queue cannot block its own completion. Use exact tenths.
const livePopulation=t=>S.us.reduce((n,u)=>n+(u&&u.t===t&&u.hp>0?unitPopulationTenths(t,u.k):0),0)/10+
 (S.bs?.reduce((n,b)=>n+(b&&b.t===t&&b.hp>0&&b.k==='feitoria'?20:0),0)||0)+
 (S.konnikDismounts?.reduce((n,u)=>n+Number(u.t===t),0)||0);
const popOf=t=>Math.round((livePopulation(t)+queuedPopulation(t))*10)/10;
function unitTrainingPopulationTenths(team,kind){return unitPopulationTenths(team,kind)*(kind==='blackwood'?2:1)}
function unitFitsPopulation(team,kind,used,capacity=capOf(team)){
 return Math.round(used*10)+unitTrainingPopulationTenths(team,kind)<=capacity*10;
}
const can=(t,c)=>Object.keys(c).every(k=>S.res[t][k]>=c[k]),pay=(t,c,m=-1)=>{for(const k in c)S.res[t][k]+=m*c[k]};
const cs=c=>Object.entries(c).map(([k,v])=>v+k.toUpperCase()).join(' ')||'free';
