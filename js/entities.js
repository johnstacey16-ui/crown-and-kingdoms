/* Crown & Kingdoms — world entity factories. Loaded after shared state and kingdom helpers. */
'use strict';
/* Stable IDs are never list indexes: S.us/S.bs compact dead objects and resource lists can be reordered. The
 * counter is seeded by newGame or recovered from validated current saves. */
function nextNetworkEntityId(kind){
  if(!Number.isSafeInteger(S.netNext)||S.netNext<1)S.netNext=1;
  if(S.netNext>=1000000000000)throw Error('Network entity ID capacity exhausted');
  return kind+(S.netNext++);
}
function addN(k,x,y,amt,fm){
 // Preserve the generated resource margin. Farms use exact construction tiles.
 if(fm){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=W||y>=H)return null;
 }else{
  x|=0;y|=0;
  if(x<1||y<1||x>=W-1||y>=H-1)return null;
 }
 if(S.g[y*W+x]||S.wt[y*W+x])return null;
 const n={netId:nextNetworkEntityId('n'),k,x,y,s:1,amt,fm};S.nodes.push(n);S.nd[y*W+x]=n;S.g[y*W+x]=1;return n}
// Deterministic placement keeps all kingdoms' resource IDs and seed streams aligned.
function spawnHerdableSheep(center,count){
 let placed=0;
 for(let radius=3;radius<=7&&placed<count;radius++)
  for(let dy=-radius;dy<=radius&&placed<count;dy++)
   for(let dx=-radius;dx<=radius&&placed<count;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
    const x=center.x+1+dx,y=center.y+1+dy,i=y*W+x;
    if(x<2||y<2||x>=W-2||y>=H-2||S.g[i]||S.wt[i]||S.nd[i]||
     S.us.some(u=>u.hp>0&&!u.ld&&Math.floor(u.x)===x&&Math.floor(u.y)===y))continue;
    const animal=addN('f',x,y,100);
    if(animal){animal.an=1;animal.herdable=1;if(Number.isInteger(center.t))animal.herdTeam=center.t;placed++}
   }
 return placed;
}
// Regular maps reserve two discoverable pairs beyond the opening flock.
// No random draws: map seed, placement and paid opening resources stay stable.
function spawnNeutralHerdPairs(center,centers){
 const cx=Math.floor(center.x+center.s/2),cy=Math.floor(center.y+center.s/2),groups=[];
 const worker=S.us.find(u=>u.t===center.t&&u.k==='vil'&&u.hp>0&&!u.ld);
 const distance=(x,y,c)=>Math.hypot(x+.5-c.x-c.s/2,y+.5-c.y-c.s/2);
 const empty=(x,y)=>x>1&&y>1&&x<W-2&&y<H-2&&!S.g[y*W+x]&&!S.wt[y*W+x]&&!S.nd[y*W+x]&&
  !S.us.some(u=>u.hp>0&&!u.ld&&Math.floor(u.x)===x&&Math.floor(u.y)===y);
 const safe=(x,y)=>empty(x,y)&&centers.every(b=>b===center||distance(x,y,b)>Math.max(8,distance(x,y,center)))&&
  D8.filter(([dx,dy])=>empty(x+dx,y+dy)).length>=4;
 let placed=0;
 for(let group=0;group<2;group++){
  const candidates=[];
  for(let dy=-21;dy<=21;dy++)for(let dx=-21;dx<=21;dx++){
   const x=cx+dx,y=cy+dy,d=Math.hypot(dx,dy);
   if(d<11||d>21||!safe(x,y)||groups.some(g=>Math.hypot(g.x-x,g.y-y)<8))continue;
   const partner=D8.find(([a,b])=>Math.hypot(dx+a,dy+b)>=10&&safe(x+a,y+b));
   if(partner)candidates.push({x,y,partner,d,score:Math.abs(d-16)+((x*37+y*17+center.t*19)%97)/97});
  }
  candidates.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  for(const c of candidates.slice(0,80)){
   if(worker&&!path(worker,gp(c.x+.5,c.y+.5,2)))continue;
   let success=0;
   for(const [x,y] of [[c.x,c.y],[c.x+c.partner[0],c.y+c.partner[1]]]){
    const sheep=addN('f',x,y,100);
    if(sheep){sheep.an=1;sheep.herdable=1;sheep.herdHold=1;success++;placed++}
   }
   if(success){groups.push(c);break}
  }
 }
 return placed;
}
function spawnAggressiveHunt(center,centers){
 const cx=Math.floor(center.x+center.s/2),cy=Math.floor(center.y+center.s/2),placed=[];
 const worker=S.us.find(u=>u.t===center.t&&u.k==='vil'&&u.hp>0&&!u.ld),choices=[];
 for(let dy=-17;dy<=17;dy++)for(let dx=-17;dx<=17;dx++){
  const d=Math.hypot(dx,dy),x=cx+dx,y=cy+dy,i=y*W+x;
  if(d<10||d>17||x<2||y<2||x>=W-2||y>=H-2||S.g[i]||S.nd[i]||S.wt[i]||
   centers.some(b=>b!==center&&Math.hypot(x+.5-b.x-b.s/2,y+.5-b.y-b.s/2)<d))continue;
  if(D8.filter(([a,b])=>!S.g[(y+b)*W+x+a]&&!S.wt[(y+b)*W+x+a]).length<4)continue;
  choices.push({x,y,score:Math.abs(d-14)+((x*23+y*43+center.t*11)%89)/89});
 }
 choices.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
 for(const c of choices){
  if(placed.length>=2)break;
  if(placed.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<7)||worker&&!path(worker,gp(c.x+.5,c.y+.5,2)))continue;
  if(addWildHunt('boar',c.x,c.y))placed.push(c);
 }
 return placed.length;
}
function greatWallApplies(t,k){
 return S.civ?.[t]===10&&S.tech[t].ut10&&(k==='wall'||k==='gate'||k==='tower');
}
// Use the construction formula to round stacked bonuses once in any research order.
function refreshGreatWallHealth(b){
 const previous=b.mh||B[b.k].hp;
 b.mh=buildingBaseMaximum(b.t,b.k);
 b.hp=Math.min(b.mh,Math.round(b.hp*b.mh/previous));
}
function buildingBaseMaximum(t,k){
 const d=B[k];
 return Math.round(d.hp*(S.civ?.[t]===4&&(k==='tc'||k==='dock')?2:1)*(S.tech[t].mas?buildingMasonryMultiplier(k):1)*(S.civ?.[t]===3&&S.tech[t].bz?(11+S.age[t])/10:1)*(S.tech[t].fw&&(k==='wall'||k==='gate')?1.8:1)*(S.tech[t].arch?1.1:1)*(greatWallApplies(t,k)?1.5:1))+(S.tech[t].hoardings&&k==='castle'?HOARDINGS_HEALTH:0);
}
function romeFortificationHealth(t,k,world=S){const q=world.tech?.[t]||{};return k==='tower'?q.rorBallistaTower?1.65:q.rorGuardTower?1.45:q.rorSentryTower?1.2:1:['wall','gate'].includes(k)?q.rorFortifiedWalls?2:q.rorMediumWalls?1.5:1:1;}
function buildingMaximum(t,k){
 const base=buildingBaseMaximum(t,k);
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[t]))return Math.round(base*romeFortificationHealth(t,k))+romeKindAdd(t,'buildingHP',k)+(k==='house'?civilizationTeamBonusAdd(t,'romeHouseHP'):0);
 return k==='palisade'?Math.round(base*(1+civilizationTeamBonusAdd(t,'palisadeHealth'))):base;
}
// Recompute from the catalogue so repeated grants and advanced starts never stack.
// Finished structures keep missing HP. Foundations keep their completion fraction.
function refreshByzantineBuildings(team){
 for(const b of S.bs)if(b.t===team&&b.hp>0){
  const previous=b.mh,next=buildingMaximum(team,b.k);
  if(next===previous)continue;
  b.mh=next;
  b.hp=Math.max(1,Math.min(next,b.done?b.hp+next-previous:1+(b.hp-1)*next/previous));
 }
}
function grantLithuanianTownFood(b){
 if(b.k!=='tc'||!b.done||!(b.hp>0)||b.lithFoodGranted||S.civ?.[b.t]!==32||!S.res?.[b.t])return;
 S.res[b.t].f+=100;
 b.lithFoodGranted=true;
}
function grantWuProductionFood(b){
 if(!b.done||b.hp<=0||b.wuFoodGranted||S.civ?.[b.t]!==55||!['bar','rng','stable','siege','castle','dock'].includes(b.k))return;
 b.wuFoodGranted=true;S.res[b.t].f+=55;
}
function grantSaxonDropsite(b){
 if(!b.done||b.hp<=0||b.saxonDropGranted||S.civ?.[b.t]!==49||!['mill','lumber','mine'].includes(b.k))return;
 S.res[b.t].f+=35;S.res[b.t].s+=10;b.saxonDropGranted=true;
}
function addB(t,k,x,y,done){const d=B[k],mh=buildingMaximum(t,k),
 b={netId:nextNetworkEntityId('b'),t,k,x,y,s:d.s,hp:done?mh:1,mh,pr:done?d.bt:0,done:!!done,q:[]};
 if(!done&&k==='tc'&&S.civ?.[t]===31&&S.age[t]===1)b.buildTime=CUMAN_FEUDAL_TOWN_CENTRE_TIME;
 S.bs.push(b);
 if(done&&typeof romeFreeSiteResearch==='function')romeFreeSiteResearch(b);
 if(k==='tc')grantLithuanianTownFood(b);if(done)grantSaxonDropsite(b);
 for(let j=0;j<b.s;j++)for(let i=0;i<b.s;i++)S.g[(y+j)*W+x+i]=1;if(k==='gate')S.gt[y*W+x]=t+1;
 if(done&&k==='mill'&&S.civ?.[t]===0)grantFrankishMillResearch(t);
 if(done&&k==='fchurch'&&typeof grantArmenianFirstChurchRelic==='function')grantArmenianFirstChurchRelic(b);
 return b}
function addU(t,k,x,y,mercenary=false){
 if(k==='camelscout')k=unitSpawnKind(k,t);
 const profile=U[k];
 const u={netId:nextNetworkEntityId('u'),t,k,x,y,hp:unitMaxHealth(k,t),
  ...(mercenary?{mercKipchak:true}:{}),
  sh:profile.sh,cg:profile.cap?[]:undefined,o:'i',p:[],cd:0,rp:S.r()*.5,
  car:0,ct:null,tg:null,ret:0,autoWorker:0};
 if(mercenary)u.hp=unitMaxHealth(k,t,S,true);
 if(k==='coust')u.chargeReadyAt=S.t+35;
 if(S.civ?.[t]===40&&COMITATENSES_UNITS.has(k))u.romanChargeReadyAt=S.t+TE.ut40p.chargeRecharge;
 if(k==='urumi')u.urumiReadyAt=S.t+(eliteUniqueUnitUpgrade(k,t)||profile).chargeRecharge;
 if(k==='shrivamsha'){
  u.dodgeCharges=shrivamshaDodgeCapacity(t);
  u.dodgeRechargeAt=0;
 }
 S.us.push(u);
 if(k==='vil'&&t===0&&S.vp&&S.vp.enabled)assignAutoVillager(u);
 return u;
}

/* Generated forests/deposits may be created in bulk rather than through addN.
 * Bind them once before a live match; IDs never depend on compacted array indices. */
function ensureResourceIds(){
 if(!Number.isSafeInteger(S.netNext)||S.netNext<1)S.netNext=1;
 const seen=new Set();
 for(const n of S.nodes){
  if(typeof n.netId==='string'&&/^n[1-9][0-9]{0,11}$/.test(n.netId)&&!seen.has(n.netId)){
   seen.add(n.netId);S.netNext=Math.max(S.netNext,Number(n.netId.slice(1))+1);
  }else n.netId=null;
 }
 for(const n of S.nodes)if(!n.netId){n.netId=nextNetworkEntityId('n');seen.add(n.netId)}
}
