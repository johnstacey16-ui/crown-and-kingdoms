/* Crown & Kingdoms — world entity factories. Loaded after shared state and kingdom helpers. */
'use strict';
/* Stable IDs are never list indexes: S.us/S.bs compact dead objects and resource lists can be reordered. The
 * counter is seeded by newGame or recovered from validated current saves. */
function nextNetworkEntityId(kind){
  if(!Number.isSafeInteger(S.netNext)||S.netNext<1)S.netNext=1;
  if(S.netNext>=1000000000000)throw Error('Network entity ID capacity exhausted');
  return kind+(S.netNext++);
}
function addN(k,x,y,amt,fm){x|=0;y|=0;if(x<1||y<1||x>=W-1||y>=H-1||S.g[y*W+x]||S.wt[y*W+x])return null;const n={netId:nextNetworkEntityId('n'),k,x,y,s:1,amt,fm};S.nodes.push(n);S.nd[y*W+x]=n;S.g[y*W+x]=1;return n}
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
    if(animal){animal.an=1;animal.herdable=1;placed++}
   }
 return placed;
}
// The completed Town Centre owns the grant so repairs, ticks and reloads
// cannot pay it twice.
function grantLithuanianTownCentreFood(b){
 if(b.k!=='tc'||!b.done||b.hp<=0||b.lithFoodGranted||S.civ?.[b.t]!==32||!S.res?.[b.t])return false;
 S.res[b.t].f+=100;
 b.lithFoodGranted=true;
 return true;
}
function addB(t,k,x,y,done){const d=B[k],mh0=Math.round(d.hp*(S.civ?.[t]===4&&(k==='tc'||k==='dock')?2:1)*(S.tech[t].mas?buildingMasonryMultiplier(k):1)*(S.tech[t].bz?1.15:1)*(S.tech[t].fw&&(k==='wall'||k==='gate')?1.8:1)*(S.tech[t].arch?1.1:1))+(S.tech[t].hoardings&&k==='castle'?1000:0),mh=k==='palisade'?Math.round(mh0*(1+civilizationTeamBonusAdd(t,'palisadeHealth'))):mh0,
 b={netId:nextNetworkEntityId('b'),t,k,x,y,s:d.s,hp:done?mh:1,mh,pr:done?d.bt:0,done:!!done,q:[]};
 if(!done&&k==='tc'&&S.civ?.[t]===31&&S.age[t]===1)b.buildTime=CUMAN_FEUDAL_TOWN_CENTRE_TIME;
 S.bs.push(b);
 if(k==='tc'&&done)grantLithuanianTownCentreFood(b);
 for(let j=0;j<b.s;j++)for(let i=0;i<b.s;i++)S.g[(y+j)*W+x+i]=1;if(k==='gate')S.gt[y*W+x]=t+1;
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
