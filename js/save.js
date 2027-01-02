/* Crown & Kingdoms — serialisation and restoration for local game slots. */
function savedControlGroups(ref){
 const current=new Set([...S.us,...S.bs]);
 return Array.from({length:S.cg?.length>8?10:8},(_,i)=>[...new Set(Array.isArray(S.cg?.[i])?S.cg[i]:[])]
  .filter(e=>e&&current.has(e)&&e.t===0&&e.hp>0).map(ref));
}
function saveG(auto=false,keyOverride=null){if(!S||auto&&typeof perfTestMatch!=='undefined'&&perfTestMatch)return false;
// Capture only when FPS diagnostics are enabled; do not add timings to the save format.
const sample=typeof perfHud!=='undefined'&&!!perfHud&&typeof perfSaveMetrics!=='undefined'&&typeof performance!=='undefined'&&typeof performance.now==='function';
const started=sample?performance.now():0;let serializedAt=started,verifiedAt=started,payloadBytes=0;
try{const ni=new Map(S.nodes.map((n,i)=>[n,'n'+i])),bi=new Map(S.bs.map((n,i)=>[n,'b'+i])),ui=new Map(S.us.map((n,i)=>[n,'u'+i])),ri=new Map(S.rel.map((n,i)=>[n,'r'+i])),rf=t=>t?ni.get(t)||bi.get(t)||ui.get(t)||ri.get(t)||null:null;
const payload=JSON.stringify({v:1,regionalNavalRanks:1,eagleRankProgression:1,mountedBloodlines:1,tarkanBalance:1,portugueseShipRanks:1,maliKoreaMagyarBalance:1,mayanIncaEthiopianBalance:1,gothAztecBalance:1,spanishResearchGold:1,japaneseBalance:1,slavInfantry:1,feudalArson:1,steppeBalance:1,saracenCamelHealth:1,caravelBalance:1,organGunBalance:1,feitoriaDurability:1,vietnameseEliteSkirmHealth:1,vietnameseArcherBalance:1,when:Date.now(),netNext:S.netNext,rngState:typeof S.r?.state==='function'?S.r.state():undefined,konnikDismounts:S.konnikDismounts?.length?S.konnikDismounts:undefined,khitansFire:S.khitansFire?.length?S.khitansFire:undefined,controlGroups:savedControlGroups(rf),sz:W,vm,scoreLimit,aip,pal:S.pal,gameMode:typeof gameMode==='number'?gameMode:0,kh:S.kh,cmp:cmp?{i:cmp.i,t:cmp.t,k:cmp.k||0,d:cmp.d,e:cmp.e}:null,vc:S.vc,px:S.px,civ:S.civ,dip:S.dip,vp:S.vp,diff,aiDifficultyVersion:2,cam,t:S.t,res:S.res,age:S.age,tech:S.tech,pl:S.pl,ai:S.ai.map(a=>({cd:a.cd,wave:a.wave,nx:a.nx,rn:a.rn,lastMarketTrade:a.lastMarketTrade,lastTributeAt:a.lastTributeAt,lastRaidDefense:a.lastRaidDefense,georgianRidgeAt:a.georgianRidgeAt,lastAllyHelp:a.lastAllyHelp,lastBuildingRepair:a.lastBuildingRepair,gu:a.gu,nextWaveObjectiveAt:a.nextWaveObjectiveAt,targetRetryAt:a.targetRetryAt,waveProbeAt:a.waveProbeAt,waveProgressAt:a.waveProgressAt,waveBestDistance:a.waveBestDistance,waveTargetHP:a.waveTargetHP,waveTargetKey:a.waveTargetKey,waveRecoveries:a.waveRecoveries,on:a.on||0,ws:a.ws||0,wu:(a.wu||[]).map(rf).filter(Boolean),kn:[...(a.kn||[])].map(rf).filter(Boolean),stg:a.stg?{t:a.stg.t,tg:rf(a.stg.tg),hill:a.stg.tg?.k==='hill',siegeT:rf(a.stg.siegeT)}:null,rd:a.rd?{t:a.rd.t,u:(a.rd.u||[]).map(rf).filter(Boolean)}:null})),vt:S.vt,wt:Array.from(S.wt).join(''),el:Array.from(S.el||new Uint8Array(S.wt.length)).join(''),ex:Array.from(S.ex).join(''),startingTownCenters:S.startingTownCenters,startingRelics:S.startingRelics,rel:S.rel.map(q=>({x:q.x,y:q.y,c:rf(q.c),m:rf(q.m)})),nodes:S.nodes,pj:(S.pj||[]).filter(p=>p&&!p.dead&&p.a&&(p.ground===true||p.a.k==='orgun'||p.t&&rf(p.t))).map(p=>({x:p.x,y:p.y,tx:p.tx,ty:p.ty,t:rf(p.t),...(p.ground===true?{ground:true}:{}),...(p.speedBonus>0?{speedBonus:p.speedBonus}:{}),a:{k:p.a.k,t:p.a.t,...(Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)?{x:p.a.x,y:p.a.y}:{}),...(p.a.sourceId!==undefined?{sourceId:p.a.sourceId}:{}),...(p.a.galleySecondary===true?{galleySecondary:true}:{}),...(p.a.longshipSecondary===true?{longshipSecondary:true}:{}),...(p.a.thirisadaiSecondary===true?{thirisadaiSecondary:true}:{}),...(p.a.skirmisherSecondary===true?{skirmisherSecondary:true}:{}),...(p.a.doubleCrossbowSecondary===true?{doubleCrossbowSecondary:true}:{}),...(p.a.warwolf===true?{warwolf:true}:{}),...(p.a.svanPiercing===true?{svanPiercing:true}:{}),...(p.a.mercKipchak===true?{mercKipchak:true}:{}),...(p.a.fireLanceShot===true?{fireLanceShot:true}:{}),...(p.a.wuStoneExtra===true?{wuStoneExtra:true}:{}),...(p.a.chariotBarrage!==undefined?{chariotBarrage:p.a.chariotBarrage}:{}),...(p.a.shuBolt===true?{shuBolt:true}:{}),...(p.a.louStone!==undefined?{louStone:p.a.louStone}:{}),...(p.a.gothikonShot===true?{gothikonShot:true}:{}),...(p.a.hearthShot===true?{hearthShot:true}:{}),...(p.a.hamaskExtra!==undefined?{hamaskExtra:p.a.hamaskExtra}:{}),...(p.a.bolasSlow===true?{bolasSlow:true}:{}),...(p.a.malon===true?{malon:true}:{}),...(p.a.kipchakSecondary===true?{kipchakSecondary:true}:{})},aRef:rf(p.a)})),bs:S.bs.map(b=>({...b,rally:b.rally?{x:b.rally.x,y:b.rally.y,t:rf(b.rally.t),...(b.rally.merchantOnly?{merchantOnly:true}:{})}:null,cg:(b.cg||[]).map(rf)})),us:S.us.map(u=>({...u,tg:rf(u.tg),guardTarget:rf(u.guardTarget),rel:null,ld:rf(u.ld),retreatTarget:rf(u.retreatTarget),aiEvac:u.aiEvac?{...u.aiEvac,tg:rf(u.aiEvac.tg),shelter:rf(u.aiEvac.shelter)}:null,cg:u.cg?u.cg.map(rf):undefined,ag:u.o==='ag'?u.ag:undefined}))});
if(sample){payloadBytes=payload.length;serializedAt=performance.now()}
const key=auto?'ck_autosave':skey(slot);
// Commit and verify the primary save before scheduling its optional IndexedDB mirror.
// A quota/security failure must never write a newer backup for a save reported as failed.
if(keyOverride){
 localStorage.setItem(keyOverride,payload);
 if(localStorage.getItem(keyOverride)!==payload)throw 0;
}else{
 localStorage.setItem(key,payload);
 if(localStorage.getItem(key)!==payload)throw 0;
}
if(sample)verifiedAt=performance.now();
try{if(!keyOverride&&window.CK_STORAGE&&typeof window.CK_STORAGE.mirrorSave==='function'){const mirror=window.CK_STORAGE.mirrorSave(key,payload);if(mirror&&typeof mirror.catch==='function')mirror.catch(()=>{})}}catch(e){}
if(!keyOverride){if(window.CK_STORAGE&&typeof window.CK_STORAGE.clearDeletionMarker==='function')window.CK_STORAGE.clearDeletionMarker(key);hs=1;note(auto?'Autosaved at '+(S.t/60|0)+':'+String(S.t%60|0).padStart(2,'0'):'Saved to slot '+(slot+1))}if(sample){const elapsed=performance.now()-started;perfSaveMetrics={kind:auto?'AUTO':'MANUAL',ok:true,total:elapsed,peak:Math.max(perfSaveMetrics.peak,elapsed),serialize:serializedAt-started,storage:verifiedAt-serializedAt,bytes:payloadBytes,count:perfSaveMetrics.count+1,failures:perfSaveMetrics.failures}}
return true}catch(e){if(sample){const elapsed=performance.now()-started;perfSaveMetrics={kind:auto?'AUTO':'MANUAL',ok:false,total:elapsed,peak:Math.max(perfSaveMetrics.peak,elapsed),serialize:serializedAt>started?serializedAt-started:elapsed,storage:serializedAt>started?elapsed-(serializedAt-started):0,bytes:payloadBytes,count:perfSaveMetrics.count+1,failures:perfSaveMetrics.failures+1}}if(!auto)note('Save failed - storage unavailable here');return false}}
function deleteSavedGame(target){if(target!=='auto'&&(!Number.isInteger(target)||target<0||target>2))return false;const key=target==='auto'?'ck_autosave':skey(target);try{if(localStorage.getItem(key)===null)return false;localStorage.removeItem(key);if(localStorage.getItem(key)!==null)throw Error('Save still exists');if(window.CK_STORAGE&&typeof window.CK_STORAGE.deleteSave==='function'){const pending=window.CK_STORAGE.deleteSave(key);if(pending&&typeof pending.catch==='function')pending.catch(()=>{})}hs=[0,1,2].some(n=>!!localStorage.getItem(skey(n)))||!!localStorage.getItem('ck_autosave');note(target==='auto'?'Autosave deleted':'Save slot '+(target+1)+' deleted');return true}catch(e){note('Could not delete save; storage unavailable');return false}}
// Saved queues are checked against the historical building roster as well
// as the current civ tech tree. This is NOT permission to issue new orders:
// train()/research() still reject forbidden research and recruitment.
function validSavedProduction(b,civs,techs,ages){
 if(typeof civilizationRuleset==='function'&&civilizationRuleset(civs?.[b.t])!=='medieval'){
  if((b.q||[]).some(q=>!trOf(b,civs,techs,ages).includes(q.k)))return false;
  if(b.rs?.k&&b.rs.k!=='age'&&!rsOf(b,civs).includes(b.rs.k))return false;
 }
 return validSavedMercenaryClaims(b)&& !(Array.isArray(b.q)&&b.q.length&&b.rs)&& (b.q===undefined||Array.isArray(b.q)&&b.q.length<=5&&b.q.every(q=>q&&typeof q==='object'&&!Array.isArray(q)&&U[q.k]&&B[b.k]&&Array.isArray(B[b.k].tr)&&(trOf(b,civs,techs,ages).includes(q.k)||B[b.k].tr.includes(q.k)||
 b.k==='castle'&&q.k==='kipchak'&&(q.mercKipchak===true||civs?.[b.t]===31)||
 b.k==='castle'&&q.k==='flamecamel'&&civs?.[b.t]===30&&ages?.[b.t]>=3&&!!techs?.[b.t]?.ut30p)&&Number.isFinite(q.t)&&q.t>=0))&&(b.rs===undefined||b.rs===null||b.rs&&typeof b.rs==='object'&&!Array.isArray(b.rs)&&typeof b.rs.k==='string'&&(b.rs.k==='age'?b.k==='tc':TE[b.rs.k]&&B[b.k]&&Array.isArray(B[b.k].rs)&&(rsOf(b,civs).includes(b.rs.k)||B[b.k].rs.includes(b.rs.k)||(b.k==='castle'&&civs?.[b.t]===8&&b.rs.k==='ut8')))&&Number.isFinite(b.rs.t)&&b.rs.t>=0)}
function validSavedMercenaryClaims(b){
 const reserved=Array.isArray(b.q)?b.q.filter(q=>q?.mercKipchak!==undefined):[];
 if(b.mercKipchakClaims===undefined)return reserved.length===0;
 return b.k==='castle'&&Number.isInteger(b.mercKipchakClaims)&&
  b.mercKipchakClaims>=reserved.length&&b.mercKipchakClaims<=5&&
  reserved.every(q=>q.k==='kipchak'&&q.mercKipchak===true&&q.paidCost&&typeof q.paidCost==='object'&&!Array.isArray(q.paidCost)&&Object.keys(q.paidCost).length===0);
}
function validSavedRally(b,sz,buildings){
 if(b.rally?.merchantOnly!==undefined){
  if(b.rally.merchantOnly!==true||!['market','dock'].includes(b.k))return false;
  if(b.rally.t!=null){
   if(typeof b.rally.t!=='string'||!/^b\d+$/.test(b.rally.t))return false;
   const target=buildings[+b.rally.t.slice(1)];
   if(!target||target.k!==b.k||target.t===b.t)return false;
  }
 }
 return b.rally===undefined||b.rally===null||b.rally&&typeof b.rally==='object'&&!Array.isArray(b.rally)&&Number.isFinite(b.rally.x)&&Number.isFinite(b.rally.y)&&b.rally.x>=0&&b.rally.y>=0&&b.rally.x<sz&&b.rally.y<sz}
function validSavedPath(u,sz){return u.p===undefined||Array.isArray(u.p)&&u.p.length<=sz*sz&&u.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<sz))}
// rp and cd are elapsed-second countdowns, not path indices: fractional and negative values are valid.
/* Mobile buildings persist discrete, collision-safe routes. Untrusted saves
 * cannot inject fractional tile moves or excessive waypoint arrays. */
function validSavedMuleCart(b,sz){
 if(b.k!=='mule')return true;
 if(!Number.isInteger(b.x)||!Number.isInteger(b.y)||b.s!==1)return false;
 if(b.muleAuto!==undefined&&typeof b.muleAuto!=='boolean')return false;
 if(b.muleProgress!==undefined&&(!Number.isFinite(b.muleProgress)||b.muleProgress<0||b.muleProgress>8))return false;
 if(b.muleCheck!==undefined&&(!Number.isFinite(b.muleCheck)||b.muleCheck<0||b.muleCheck>30))return false;
 if(b.mulePath===undefined)return true;
 if(!Array.isArray(b.mulePath)||b.mulePath.length>sz*sz)return false;
 let x=b.x,y=b.y;
 for(const q of b.mulePath){
  if(!Array.isArray(q)||q.length!==2||!q.every(n=>Number.isInteger(n)&&n>=1&&n<sz-1)||
    Math.abs(q[0]-x)>1||Math.abs(q[1]-y)>1||q[0]===x&&q[1]===y)return false;
  x=q[0];y=q[1];
 }
 return true;
}
function validSavedTrebuchet(u){
 if(u.k!=='treb')return u.trebPacked===undefined&&u.trebSwitch===undefined&&u.o!=='tm';
 if(u.trebPacked!==undefined&&typeof u.trebPacked!=='boolean')return false;
 const setup=u.trebSwitch;
 if(setup==null)return u.o!=='tm';
 return typeof setup.packed==='boolean'&&setup.packed!==trebuchetPacked(u)&&
  Number.isFinite(setup.left)&&setup.left>0&&setup.left<=TREBUCHET_SETUP_TIME;
}
function validSavedWildHunt(n,size=1024){
 const fields=['huntHp','huntTarget','huntMoveLeft','huntAttackLeft','huntFleeFrom','huntFleeLeft','huntHomeX','huntHomeY','huntReturning'];
 if(n.huntKind===undefined)return fields.every(k=>n[k]===undefined);
 if(typeof n.huntKind!=='string'||!Object.hasOwn(WILD_HUNT_STATS,n.huntKind)||!meatResource(n)||n.an!==1||n.herdable===1)return false;
 const stats=WILD_HUNT_STATS[n.huntKind];
 if(!Number.isInteger(n.huntHp)||n.huntHp<0||n.huntHp>stats.hp||n.amt>stats.food||
  (n.carcass===1)!==(n.huntHp===0))return false;
 if(n.huntKind==='deer'&&n.huntHp>0){
  if(n.huntFleeFrom!==undefined&&(typeof n.huntFleeFrom!=='string'||!/^u[1-9][0-9]{0,11}$/.test(n.huntFleeFrom)))return false;
  if(n.huntFleeLeft!==undefined&&(!Number.isFinite(n.huntFleeLeft)||n.huntFleeLeft<0||n.huntFleeLeft>Math.SQRT2/stats.speed))return false;
 }else if(n.huntFleeFrom!==undefined||n.huntFleeLeft!==undefined)return false;
 const hasHome=n.huntHomeX!==undefined||n.huntHomeY!==undefined;
 if(hasHome&&(n.huntKind!=='boar'||n.huntHp===0||![n.huntHomeX,n.huntHomeY].every(q=>Number.isInteger(q)&&q>0&&q<size-1)))return false;
 if(n.huntReturning!==undefined)return n.huntKind==='boar'&&n.huntHp>0&&hasHome&&n.huntReturning===1&&n.huntTarget===undefined&&n.huntAttackLeft===undefined&&Number.isFinite(n.huntMoveLeft)&&n.huntMoveLeft>=0&&n.huntMoveLeft<=stats.step;
 if(n.huntKind!=='boar'||n.huntHp===0||n.huntTarget===undefined)return ['huntTarget','huntMoveLeft','huntAttackLeft'].every(k=>n[k]===undefined);
 return typeof n.huntTarget==='string'&&/^u[1-9][0-9]{0,11}$/.test(n.huntTarget)&&
  Number.isFinite(n.huntMoveLeft)&&n.huntMoveLeft>=0&&n.huntMoveLeft<=stats.step&&
  Number.isFinite(n.huntAttackLeft)&&n.huntAttackLeft>=0&&n.huntAttackLeft<=stats.reload;
}
function validSavedMeat(n,civs,size){
 if(!validSavedWildHunt(n,size))return false;
 if(n.herdTeam!==undefined&&(!Number.isInteger(n.herdTeam)||n.herdTeam<0||n.herdTeam>=civs?.length||!Number.isInteger(civs?.length)||n.herdable!==1||!meatResource(n)))return false;
 if(n.herdHold!==undefined||n.herdRoute!==undefined||n.herdStep!==undefined){
  if(!liveHerdable(n)||n.herdHold!==1)return false;
  if(n.herdRoute===undefined){if(n.herdStep!==undefined)return false;}
  else{
   if(!Number.isInteger(n.herdTeam)||!Array.isArray(n.herdRoute)||!n.herdRoute.length||n.herdRoute.length>HERD_ROUTE_LIMIT||!Number.isInteger(size)||
     !Number.isFinite(n.herdStep)||n.herdStep<0||n.herdStep>HERD_STEP_TIME)return false;
   let x=n.x,y=n.y;
   for(const point of n.herdRoute){
    if(!Array.isArray(point)||point.length!==2||!point.every(Number.isInteger)||point.some(q=>q<1||q>=size-1)||
      Math.abs(point[0]-x)+Math.abs(point[1]-y)!==1)return false;
    [x,y]=point;
   }
  }
 }
 if(n.carcass===undefined)return n.preservedBy===undefined;
 return n.carcass===1&&meatResource(n)&&
  (n.preservedBy===undefined||Number.isInteger(n.preservedBy)&&civs?.[n.preservedBy]===51);
}
function validSavedIntelligence(j){
 return (j.gameMode===undefined||Number.isInteger(j.gameMode)&&j.gameMode>=0&&j.gameMode<=2)&&
  (!Array.isArray(j.tech)||j.tech.every(q=>q?.treason===undefined&&
   (q?.spies===undefined||q.spies===1&&j.vm!==3&&j.gameMode!==1&&!j.cmp)&&
   (q?.treasonUntil===undefined||j.vm===3&&Number.isFinite(q.treasonUntil)&&q.treasonUntil>=0&&q.treasonUntil<=j.t+TREASON_DURATION)));
}
function validSavedRome(j){
 if(typeof isRomeCivilization!=='function')return true;
 // Converted units may belong to an ancient faction that cannot originally
 // train that type; only rulepack identity, not trainability, is checked here.
 const allowed=new Set([...Object.values(ROME_TRAIN).flat(),'king']);
 if(Array.isArray(j.us)&&j.us.some(u=>u&&typeof u.k==='string'&&(isRomeCivilization(j.civ?.[u.t])?!allowed.has(u.k):u.k.startsWith('ror'))))return false;
 if(Array.isArray(j.us)&&j.us.some(u=>u?.k==='missionary'&&civilizationRuleset(j.civ?.[u.t])!=='medieval'))return false;
 if(Array.isArray(j.us)&&j.us.some(u=>u?.romeFoodKind!==undefined&&(!isRomeCivilization(j.civ?.[u.t])||u.k!=='vil'||!['granary','hunt','fish'].includes(u.romeFoodKind)||u.ct!=='f'||!(u.car>0))))return false;
 if(Array.isArray(j.bs)&&j.bs.some(b=>b&&typeof b.k==='string'&&(isRomeCivilization(j.civ?.[b.t])?!ROME_BUILDINGS.has(b.k):b.k.startsWith('ror'))))return false;
 if(!Array.isArray(j.tech))return true;
 return j.tech.every((q,t)=>!q||Object.keys(ROME_TECHS).every(k=>q[k]===undefined||q[k]===1&&isRomeCivilization(j.civ?.[t])&&Object.keys(B).some(kind=>romeResearchList({k:kind,t},j.civ[t]).includes(k))));
}
function validSavedClassical(j){
 const newKinds=['hoplite','immortal','immortalBow','persChariot','strategos','hippeus','polemarch','phalangite','companion','rhomphaia','sannahya','pattiyodha','lembos'];
 if(Array.isArray(j.us)&&j.us.some(u=>newKinds.includes(u.k)&&!(typeof isClassicalCivilization==='function'&&isClassicalCivilization(j.civ?.[u.t]))||u.classicalChargeAt!==undefined&&(u.k!=='skirm'||j.civ?.[u.t]!==57||!Number.isFinite(u.classicalChargeAt)||u.classicalChargeAt<0)||u.companionChargeAt!==undefined&&(u.k!=='companion'||j.civ?.[u.t]!==59||!Number.isFinite(u.companionChargeAt)||u.companionChargeAt<0)))return false;
 if(Array.isArray(j.pj)&&j.pj.some(p=>p.a?.classicalCharge!==undefined&&(p.a.classicalCharge!==true||p.a.k!=='skirm'||j.civ?.[p.a.t]!==57)||p.a?.classicalPeltast!==undefined&&(p.a.classicalPeltast!==true||p.a.k!=='skirm'||j.civ?.[p.a.t]!==60)))return false;
 if(Array.isArray(j.bs)&&j.bs.some(b=>b?.classicalDoctrine!==undefined&&(b.classicalDoctrine!==1||!['bar','rng','stable'].includes(b.k)||j.civ?.[b.t]!==59)||b?.classicalFortified!==undefined&&(b.classicalFortified!==1||b.k!=='outpost'||!isClassicalCivilization(j.civ?.[b.t]))||b?.classicalEmplacement!==undefined&&(b.classicalEmplacement!==1||b.k!=='castle'||j.civ?.[b.t]!==61)))return false;
 if(Array.isArray(j.bs)&&j.bs.some(b=>b?.classicalTownRole!==undefined&&(b.k!=='tc'||j.civ?.[b.t]!==56||!['economic','military','defensive'].includes(b.classicalTownRole))))return false;
 return !Array.isArray(j.tech)||j.tech.every((q,t)=>{
  if(!q||typeof q!=='object')return true;
  const id=j.civ?.[t],policies=['athEconomicPolicy','athNavalPolicy','athMilitaryPolicy'].filter(k=>q[k]);
  if(policies.length>1||policies.length&&id!==57)return false;
  if(typeof CLASSICAL_ALTERNATIVES!=='undefined')for(const [key,entry] of Object.entries(CLASSICAL_ALTERNATIVES))if(q[key]&&((entry.civ!==undefined&&entry.civ!==id)||(entry.civs&&!entry.civs.includes(id))||(entry.exclusive&&q[entry.exclusive])||entry.townRole||entry.siteDoctrine||entry.fortifiedOutpost||entry.fortEmplacement))return false;
  if(typeof CIV!=='undefined')for(const owner of [56,57,58,59,60,61])if(owner!==id&&CIV[owner]&&[CIV[owner].ut.k,CIV[owner].ut2.k,CIV[owner].elite.k].some(key=>q[key]))return false;
  const due=q.chronPolemarchDue;
  if(due!==undefined&&(id!==58||!Number.isInteger(due)||due<0||due>2))return false;
  for(const key of ['chronPolemarch1','chronPolemarch2'])if(q[key]!==undefined&&(id!==58||q[key]!==1))return false;
  return true;
 });
}
function validSavedWeiRewards(j){return !Array.isArray(j.tech)||j.tech.every((q,t)=>q?.weiVillagersDue===undefined||j.civ?.[t]===54&&Number.isInteger(q.weiVillagersDue)&&q.weiVillagersDue>=0&&q.weiVillagersDue<=64)}
function validSavedRedCliffs(j){
 if(!Array.isArray(j.us)||!Array.isArray(j.bs)||!Array.isArray(j.tech))return false;
 return [...j.us,...j.bs].every(t=>{const e=t?.redCliffs;return e===undefined||e&&typeof e==='object'&&(t.s&&B[t.k]||U[t.k]?.sh)&&Number.isInteger(e.team)&&e.team>=0&&e.team<j.tech.length&&j.civ?.[e.team]===55&&j.tech[e.team]?.ut55&&['demo','fireArcher'].includes(e.kind)&&e.rate===(e.kind==='demo'?5:1)&&Number.isFinite(e.left)&&e.left>0&&e.left<=5})
}
function validSavedHeroCounts(j){
 if(!Array.isArray(j.us)||!Array.isArray(j.bs))return false;const counts=new Map();
 const add=(kind,team)=>{if(U[kind]?.hero!==1)return true;const key=team+":"+kind,n=(counts.get(key)||0)+1;counts.set(key,n);return n<=1};
 for(const u of j.us)if(u?.hp>0&&!add(u.k,u.t))return false;
 for(const b of j.bs)if(b?.hp>0&&Array.isArray(b.q))for(const q of b.q)if(!add(q?.k,b.t))return false;
 return true;
}
function validSavedKhitanFire(j){return j.khitansFire===undefined||Array.isArray(j.khitansFire)&&j.khitansFire.length<=128&&j.khitansFire.every(z=>z&&Number.isInteger(z.team)&&z.team>=0&&z.team<j.res?.length&&j.civ?.[z.team]===52&&Number.isFinite(z.x)&&Number.isFinite(z.y)&&z.x>=0&&z.x<j.sz&&z.y>=0&&z.y<j.sz&&Number.isFinite(z.left)&&z.left>0&&z.left<=8)}
function validSavedUnitOrders(u,sz,techs){return validSavedTrebuchet(u)&&
 (u.tradeMode===undefined||u.k==='cog'&&['gold','wood','split'].includes(u.tradeMode))&&(u.tradeCargoWood===undefined||u.k==='cog'&&Number.isSafeInteger(u.tradeCargoWood)&&u.tradeCargoWood>=0&&Number.isSafeInteger(u.tradeCargo)&&u.tradeCargoWood<=u.tradeCargo)&&
 (u.siphonReadyAt===undefined||u.k==='fire'&&Number.isFinite(u.siphonReadyAt)&&u.siphonReadyAt>=0)&&
 (u.tigerKills===undefined||u.k==='tigerCav'&&Number.isInteger(u.tigerKills)&&u.tigerKills>=0&&u.tigerKills<=4)&&(u.xianbeiReadyAt===undefined||u.k==='xianbei'&&Number.isFinite(u.xianbeiReadyAt)&&u.xianbeiReadyAt>=0)&&
 (u.coiledHp===undefined||['spear','whiteFeather'].includes(u.k)&&Number.isInteger(u.coiledHp)&&u.coiledHp>=0&&u.coiledHp<=100)&&(u.whiteSlowUntil===undefined||Number.isFinite(u.whiteSlowUntil)&&u.whiteSlowUntil>=0)&&(u.chariotMode===undefined||u.k==='warChariot'&&['focus','barrage'].includes(u.chariotMode))&&
 (u.liaoWounds===undefined||Array.isArray(u.liaoWounds)&&u.liaoWounds.length<=128&&u.liaoWounds.every(w=>w&&Number.isInteger(w.team)&&w.team>=0&&w.team<techs.length&&Number.isFinite(w.left)&&w.left>0&&w.left<=3))&&
 (u.pagodaReadyAt===undefined||u.k==='ironPagoda'&&Number.isFinite(u.pagodaReadyAt)&&u.pagodaReadyAt>=0)&&
 (u.gothikonReadyAt===undefined||u.k==='varangian'&&Number.isFinite(u.gothikonReadyAt)&&u.gothikonReadyAt>=0)&&(u.varangianGoldCarry===undefined||Number.isFinite(u.varangianGoldCarry)&&u.varangianGoldCarry>=0)&&
 (u.hearthReadyAt===undefined||u.k==='hearth'&&Number.isFinite(u.hearthReadyAt)&&u.hearthReadyAt>=0)&&
 (u.curare===undefined||Array.isArray(u.curare)&&u.curare.length<=128&&u.curare.every(p=>p&&Number.isInteger(p.team)&&p.team>=0&&p.team<techs.length&&Number.isFinite(p.left)&&p.left>0&&p.left<=15&&(p.total===2||p.total===5)))&&
 (u.tupiPaidCost===undefined||u.tupiPaidCost&&typeof u.tupiPaidCost==='object'&&!Array.isArray(u.tupiPaidCost)&&Object.entries(u.tupiPaidCost).every(([r,n])=>['f','w','g','s'].includes(r)&&Number.isFinite(n)&&n>=0&&n<=Math.max(U[u.k]?.cost?.[r]||0,u.k==='demo'&&r==='g'?80:0)))&&
 (u.templeStacks===undefined||u.k==='templeGuard'&&Number.isInteger(u.templeStacks)&&u.templeStacks>=0&&u.templeStacks<=4)&&(u.templeLastHit===undefined||u.k==='templeGuard'&&Number.isFinite(u.templeLastHit)&&u.templeLastHit>=0)&&(u.bolasReadyAt===undefined||u.k==='bolas'&&Number.isFinite(u.bolasReadyAt)&&u.bolasReadyAt>=0)&&(u.bolasSlowedUntil===undefined||Number.isFinite(u.bolasSlowedUntil)&&u.bolasSlowedUntil>=0)&&(u.mapucheBerryCarry===undefined||Number.isFinite(u.mapucheBerryCarry)&&u.mapucheBerryCarry>=0)&&(u.fireLanceReadyAt===undefined||u.k==='fireLancer'&&Number.isFinite(u.fireLanceReadyAt)&&u.fireLanceReadyAt>=0)&&(u.urumiReadyAt===undefined||u.k==='urumi'&&Number.isFinite(u.urumiReadyAt)&&u.urumiReadyAt>=0)&&(u.o!=='sw'||u.k==='siegeTower'&&Array.isArray(u.ut)&&u.ut.length===2&&u.ut.every(Number.isInteger)&&typeof u.tg==='string'&&/^b\d+$/.test(u.tg))&&(u.o==='ag'?groundAttackUnit(u)&&validGroundAttackPoint(u.ag,sz,sz):u.ag===undefined)&&(u.p===undefined||validSavedPath(u,sz))&&(u.rp===undefined||Number.isFinite(u.rp))&&(u.cd===undefined||Number.isFinite(u.cd))&&(u.wind===undefined||Number.isFinite(u.wind)&&u.wind>=0&&u.wind<=5)&&(u.windTarget===undefined||u.windTarget===null||typeof u.windTarget==='string'&&(/^[ub][1-9][0-9]{0,11}$/.test(u.windTarget)||treeCuttingAttack(u.k,techs?.[u.t])&&/^n[1-9][0-9]{0,11}$/.test(u.windTarget)))&&(u.car===undefined||Number.isFinite(u.car)&&u.car>=0)&&(u.tradeCargo===undefined||Number.isFinite(u.tradeCargo)&&u.tradeCargo>=0&&u.tradeCargo<=10000)&&(u.ut===undefined||u.ut===null||Array.isArray(u.ut)&&u.ut.length===2&&u.ut.every(n=>Number.isFinite(n)&&n>=0&&n<sz))&&(u.unloadBeach===undefined||u.unloadBeach===null||Array.isArray(u.unloadBeach)&&u.unloadBeach.length===2&&u.unloadBeach.every(n=>Number.isInteger(n)&&n>=0&&n<sz))&&(u.faith===undefined||Number.isFinite(u.faith)&&u.faith>=0&&u.faith<=100)&&(u.cv===undefined||Number.isFinite(u.cv)&&u.cv>=0)&&(u.cvNext===undefined||Number.isSafeInteger(u.cvNext)&&u.cvNext>=0)&&(u.cvTargetId===undefined||u.cvTargetId===null||/^[ub][1-9][0-9]{0,11}$/.test(u.cvTargetId))&&(u.cvTeam===undefined||u.cvTeam===null||Number.isInteger(u.cvTeam)&&u.cvTeam>=0&&u.cvTeam<4)&&(u.unloadRouteRetryAt===undefined||Number.isFinite(u.unloadRouteRetryAt)&&u.unloadRouteRetryAt>=0)&&(u.autoSkipNodes===undefined||Array.isArray(u.autoSkipNodes)&&u.autoSkipNodes.length<=128&&u.autoSkipNodes.every(e=>typeof e==='string'&&e.length<=128||e&&typeof e==='object'&&!Array.isArray(e)&&typeof e.key==='string'&&e.key.length<=128&&Number.isFinite(e.until)&&e.until>=0))}
function validSavedProjectileTarget(p,nodes,techs){
 if(p.ground!==undefined)return p.ground===true&&p.t===null&&p.aRef==null&&GROUND_ATTACK_UNITS.has(p.a.k)&&Number.isFinite(p.tx)&&Number.isFinite(p.ty);
 if(p.a.k==='orgun'&&p.t===null)return p.aRef==null&&Number.isFinite(p.tx)&&Number.isFinite(p.ty);
 if(typeof p.t!=='string')return false;
 if(/^[ub]\d+$/.test(p.t))return true;
 if(!/^n\d+$/.test(p.t)||!treeCuttingAttack(p.a.k,techs?.[p.a.t])||p.aRef!=null||p.a.doubleCrossbowSecondary!==undefined)return false;
 const node=nodes[Number(p.t.slice(1))];
 return node?.k==='w'&&node.amt>0&&p.tx===node.x+.5&&p.ty===node.y+.5;
}
function validSavedProjectiles(pj,counts,sz,teams,refOK,civs,techs,nodes){return pj===undefined||Array.isArray(pj)&&pj.every(p=>p&&typeof p==='object'&&!Array.isArray(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.tx===undefined&&p.ty===undefined||Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.tx>=0&&p.ty>=0&&p.tx<sz&&p.ty<sz)&&p.x>=0&&p.y>=0&&p.x<sz&&p.y<sz&&refOK(p.t,counts)&&p.a&&typeof p.a==='object'&&!Array.isArray(p.a)&&U[p.a.k]&&validSavedProjectileTarget(p,nodes,techs)&&Number.isInteger(p.a.t)&&p.a.t>=0&&p.a.t<teams&&
 (p.a.sourceId===undefined||typeof p.a.sourceId==='string'&&/^u[1-9][0-9]{0,11}$/.test(p.a.sourceId)&&(FRIENDLY_FIRE_SIEGE.has(p.a.k)||p.a.k==='treb'&&p.a.warwolf===true))&&
 (p.a.wuStoneExtra===undefined||p.a.wuStoneExtra===true&&(p.a.k==='tractionTreb'||p.a.k==='louChuan'&&p.a.louStone===true)&&civs?.[p.a.t]===55&&techs?.[p.a.t]?.ut55p&&p.aRef==null)&&
 (p.a.chariotBarrage===undefined||p.a.k==='warChariot'&&typeof p.a.chariotBarrage==='boolean'&&p.aRef==null&&p.ground===undefined)&&(p.a.shuBolt===undefined||['arc','xbow'].includes(p.a.k)&&p.a.shuBolt===true&&civs?.[p.a.t]===53&&techs?.[p.a.t]?.ut53p&&p.aRef==null)&&
 (p.a.louStone===undefined||p.a.k==='louChuan'&&typeof p.a.louStone==='boolean'&&p.aRef==null&&p.ground===undefined)&&
 (p.a.gothikonShot===undefined||p.a.k==='varangian'&&p.a.gothikonShot===true&&civs?.[p.a.t]===50&&techs?.[p.a.t]?.ut50p&&p.aRef==null&&p.ground===undefined&&typeof p.t==='string'&&/^u\d+$/.test(p.t))&&
 (p.a.hearthShot===undefined||p.a.k==='hearth'&&p.a.hearthShot===true&&p.aRef==null&&p.ground===undefined)&&
 (p.a.hamaskExtra===undefined||p.a.k==='jomsviking'&&Number.isInteger(p.a.hamaskExtra)&&p.a.hamaskExtra>=0&&p.a.hamaskExtra<=4&&(p.a.hamaskExtra===0||civs?.[p.a.t]===48&&techs?.[p.a.t]?.ut48)&&p.aRef==null)&&
 (p.a.bolasSlow===undefined||p.a.bolasSlow===true&&p.a.k==='bolas'&&civs?.[p.a.t]===45&&p.aRef==null)&&
 (p.a.malon===undefined||p.a.malon===true&&['bolas','skirm','slinger'].includes(p.a.k)&&civs?.[p.a.t]===45&&techs?.[p.a.t]?.ut45&&p.aRef==null)&&
 (p.a.k==='fireLancer'?p.a.fireLanceShot===true&&p.aRef==null&&p.ground===undefined&&
  Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&Number.isFinite(p.a.x)&&Number.isFinite(p.a.y):p.a.fireLanceShot===undefined)&&
 (p.speedBonus===undefined||Number.isFinite(p.speedBonus)&&p.speedBonus>0&&p.aRef==null&&
  p.speedBonus===uniqueTechnologyUnitBonus('projectileSpeedBonus',p.a.k,p.a.t,{civ:civs,tech:techs}))&&
 (p.a.thirisadaiSecondary===undefined||p.a.thirisadaiSecondary===true&&p.a.k==='thirisadai'&&
  civs?.[p.a.t]===37&&p.aRef==null&&p.ground===undefined&&Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&
  Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.a.galleySecondary===undefined&&
  p.a.longshipSecondary===undefined&&p.a.skirmisherSecondary===undefined&&p.a.doubleCrossbowSecondary===undefined)&&
 (p.a.longshipSecondary===undefined||p.a.longshipSecondary===true&&p.a.k==='longship'&&
  p.aRef==null&&p.ground===undefined&&Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&
  Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.a.galleySecondary===undefined&&
  p.a.skirmisherSecondary===undefined&&p.a.doubleCrossbowSecondary===undefined)&&
 (p.a.mercKipchak===undefined||p.a.mercKipchak===true&&p.a.k==='kipchak'&&p.aRef==null)&&
 (p.a.kipchakSecondary===undefined||p.a.kipchakSecondary===true&&p.a.k==='kipchak'&&p.aRef==null&&
  p.ground===undefined&&Number.isFinite(p.tx)&&Number.isFinite(p.ty))&&
 (p.a.galleySecondary===undefined||p.a.galleySecondary===true&&p.a.k==='gal'&&p.aRef==null)&&
 (p.a.skirmisherSecondary===undefined||p.a.skirmisherSecondary===true&&p.a.k==='skirm'&&p.aRef==null&&p.a.galleySecondary===undefined&&
  Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&civs?.[p.a.t]===20&&techs?.[p.a.t]?.ut20===1)&&
 (p.a.warwolf===undefined||p.a.warwolf===true&&p.a.k==='treb'&&p.aRef==null&&
  civs?.[p.a.t]===1&&techs?.[p.a.t]?.ut1p===1&&Number.isFinite(p.tx)&&Number.isFinite(p.ty))&&
 (p.a.svanPiercing===undefined||p.a.svanPiercing===true&&p.a.k==='tw'&&p.aRef==null&&p.ground===undefined&&
  /^[ub]\d+$/.test(p.t)&&Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&
  civs?.[p.a.t]===42&&techs?.[p.a.t]?.ut42===1)&&
 (p.a.doubleCrossbowSecondary===undefined||p.a.doubleCrossbowSecondary===true&&(p.a.k==='scor'||p.a.k==='ballistaEle')&&
  p.aRef==null&&p.a.galleySecondary===undefined&&p.a.skirmisherSecondary===undefined&&
  Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&civs?.[p.a.t]===12&&techs?.[p.a.t]?.ut12p===1)&&
 ((p.a.x===undefined&&p.a.y===undefined)||Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)&&p.a.x>=0&&p.a.y>=0&&p.a.x<sz&&p.a.y<sz)&&
 (p.aRef===null||p.aRef===undefined||typeof p.aRef==='string'&&/^u\d+$/.test(p.aRef)&&refOK(p.aRef,counts)))}
function validSavedNetworkIds(j){
 if(!j||!Array.isArray(j.us)||!Array.isArray(j.bs)||j.nodes!==undefined&&!Array.isArray(j.nodes))return false;
 if(j.netNext!==undefined&&(!Number.isSafeInteger(j.netNext)||j.netNext<1||j.netNext>=1000000000000))return false;
 const ids=new Set();let max=0;
 for(const [objects,prefix] of [[j.us,'u'],[j.bs,'b'],[j.nodes||[],'n']])for(const obj of objects){
   if(!obj||obj.netId===undefined)continue; // older current-version saves
   if(typeof obj.netId!=='string'||!/^[ubn][1-9][0-9]{0,11}$/.test(obj.netId)||obj.netId[0]!==prefix||ids.has(obj.netId))return false;
   const n=Number(obj.netId.slice(1));if(!Number.isSafeInteger(n)||n>=1000000000000)return false;
   ids.add(obj.netId);max=Math.max(max,n);
 }
 return j.netNext===undefined||j.netNext>max;
}
function validSavedControlGroups(groups,units,buildings){
 if(groups===undefined)return true;
 if(!Array.isArray(groups)||(groups.length>8&&groups.length!==10))return false;
 return groups.every(group=>Array.isArray(group)&&group.length<=units.length+buildings.length&&new Set(group).size===group.length&&group.every(ref=>{
  if(typeof ref!=='string')return false;
  const match=/^([ub])(0|[1-9]\d*)$/.exec(ref);
  if(!match)return false;
  const entity=(match[1]==='u'?units:buildings)[Number(match[2])];
  return !!entity&&entity.t===0&&entity.hp>0;
 }));
}
function validSavedSiegeCargo(units){
 const manifests=new Map();
 for(const [index,ram] of units.entries()){
  const capacity=siegeCarrierCapacity(ram.k);
  if(!capacity||ram.cg===undefined)continue;
  if(!Array.isArray(ram.cg)||ram.cg.length>capacity||new Set(ram.cg).size!==ram.cg.length||
    ram.cg.length&&(ram.ld||ram.hp<=0))return false;
  for(const ref of ram.cg){
   if(typeof ref!=='string'||!/^u(0|[1-9]\d*)$/.test(ref))return false;
   const passenger=units[Number(ref.slice(1))];
   if(!passenger||passenger.hp<=0||passenger.t!==ram.t||!siegePassengerKind(passenger.k)||passenger.ld!=='u'+index)return false;
   manifests.set(ref,'u'+index);
  }
 }
 return units.every((unit,index)=>{
  if(typeof unit.ld!=='string'||!unit.ld.startsWith('u'))return true;
  const carrier=units[Number(unit.ld.slice(1))];
  return !siegeCarrierCapacity(carrier?.k)||manifests.get('u'+index)===unit.ld;
 });
}
function validSavedNomadHousing(j){
 if(!Array.isArray(j?.tech))return true; // General shape guard handles this.
 return j.tech.every((tech,team)=>tech?.nomadHousing===undefined||
  Number.isInteger(tech.nomadHousing)&&tech.nomadHousing>=0&&
  tech.nomadHousing<=1000&&tech.nomadHousing%5===0&&
  j.civ?.[team]===2&&tech.ut2===1);
}
// Replace the old flat Scout grant and apply Bloodlines to previously trained
// Steppe Lancers. Retain existing damage without killing a wounded survivor.
function migrateSteppeBalance(world){
 for(const [team,id] of world.civ.entries()){
  const tech=world.tech[team];
  if(!tech||![2,30,31].includes(id))continue;
  const research=['lcav','huss','blood'].reduce((hp,k)=>hp+(tech[k]?TE[k].hpb.scout:0),0);
  const flat=id===2&&(tech.hpb?.scout||0)>=research+30?30:0;
  if(flat)tech.hpb.scout-=flat;
  const blood=tech.blood&&!tech.hpb?.steppe?TE.blood.hpb.steppe:0;
  if(blood){tech.hpb??={};tech.hpb.steppe=blood}
  for(const u of world.us){
   if(u.t!==team||u.hp<=0||(u.k!=='scout'&&u.k!=='steppe'))continue;
   const delta=mongolCavalryHealthBonus(u.k,team,world)+(u.k==='steppe'?blood:-flat);
   u.hp=Math.max(1,u.hp+delta);
  }
 }
}
function migrateSaracenCamelHealth(world){
 for(const [team,civ] of world.civ.entries()){
  if(civ!==8)continue;
  const tech=world.tech[team];
  // Older skirmishes stored a flat +20 Camel Rider bonus in the research ledger.
  const researchHp=['blood','hcamel','imperialCamel','ut8'].reduce((sum,key)=>
   sum+(tech?.[key]?(TE[key]?.hpb?.camel||0):0),0);
  const legacyBonus=(tech?.hpb?.camel||0)>=researchHp+20?20:0;
  if(legacyBonus)tech.hpb.camel-=legacyBonus;
  for(const unit of world.us){
   if(unit.t!==team||unit.hp<=0||!CAMEL_HEALTH_KINDS.has(unit.k))continue;
   const previousBonus=unit.k==='camel'?legacyBonus:0;
   unit.hp+=saracenCamelHealthBonus(unit.k,team,world)-previousBonus;
  }
 }
}
function migratePortugueseShipRanks(world){
 for(const [team,id] of world.civ.entries()){
  if(id!==26)continue;
  const tech=world.tech[team],age=world.age[team];
  // Elite Caravels already included this increase in the previous save format.
  for(const kind of ['gal','fire','cgal']){
   const delta=portugueseShipHealthBonus(kind,age,tech)-portugueseShipHealthBonus(kind,age,{});
   if(!delta)continue;
   hpbF(team,kind,delta);
   for(const ship of world.us)if(ship.t===team&&ship.k===kind&&ship.hp>0)ship.hp+=delta;
  }
 }
}
// Preserve the old paid Galley/Fire purchases when a civilization enters the
// source naval research bundle. New games pay for Medium and Heavy normally.
function migrateRegionalNavalRanks(world){
 for(const [team,id] of world.civ.entries()){
  if(id===27||!navalOverhaulActive(id))continue;
  const tech=world.tech[team];
  if(!tech)continue;
  const kinds=new Set(['gal','fire','demo','hulk','fish','cog','trn']);
  const ships=world.us.filter(u=>u.t===team&&u.hp>0&&kinds.has(u.k));
  const maxima=new Map(ships.map(u=>[u,U[u.k].hp+(tech.hpb?.[u.k]||0)]));
  tech.hpb??={};tech.atkb??={};
  const previous=['galleon','fastFire'];
  const paid=previous.some(key=>tech[key]);
  for(const key of previous)if(tech[key]){
   for(const field of ['hpb','atkb'])for(const [kind,value] of Object.entries(TE[key][field]||{})){
    const next=Math.max(0,(tech[field][kind]||0)-value);
    if(next)tech[field][kind]=next;else delete tech[field][kind];
   }
   delete tech[key];
  }
  const pending=world.bs.filter(b=>b.t===team&&previous.includes(b.rs?.k));
  if(paid||pending.length){
   if(!tech.warHulk){tech.warHulk=1;tech.hpb.hulk=(tech.hpb.hulk||0)+25;}
   if(paid&&!tech.carrack){tech.carrack=1;tech.hpb.hulk=(tech.hpb.hulk||0)+25;}
   let kept=false;
   for(const b of pending){
    if(!tech.carrack&&!kept){b.rs.k='carrack';kept=true;}
    else{
     // The two old orders are now one bundle; refund the redundant legacy quote.
     for(const [r,n] of Object.entries(TE[b.rs.k].cost||{}))world.res[team][r]+=n;
     b.rs=null;
    }
   }
  }
  // The old hull/attack technologies retain paid ledger benefits in old saves.
  // Only the rank-specific deltas above were removed to avoid double ranks.
  for(const u of ships){
   const newMax=unitMaxHealth(u.k,team,world);
   u.hp=Math.max(1,Math.min(newMax,u.hp+newMax-maxima.get(u)));
  }
 }
}
function migrateCaravelBalance(world){
 for(const [team,id] of world.civ.entries()){
  if(id!==26)continue;
  const tech=world.tech[team],elite=eliteCaravelActive(team,world);
  const upgradedHealth=elite?TE.eliteCaravel.hpb.caravel:0;
  const newBase=U.caravel.hp+upgradedHealth,fraction=PORTUGUESE_SHIP_HP_FRACTIONS[world.age[team]];
  const oldMaxHealth=110+(tech.hpb?.caravel||0);
  const newBonus=upgradedHealth+Math.round(newBase*fraction);
  tech.hpb={...tech.hpb,caravel:newBonus};
  if(elite)tech.atkb={...tech.atkb,caravel:TE.eliteCaravel.atkb.caravel};
  for(const ship of world.us)
   if(ship.t===team&&ship.k==='caravel'&&ship.hp>0)ship.hp=Math.max(1,ship.hp+U.caravel.hp+newBonus-oldMaxHealth);
 }
}
function migrateMountedBloodlines(world){
 for(const [team,tech] of world.tech.entries()){
  if(!tech.blood)continue;
  tech.hpb??={};
  for(const kind of BLOODLINES_ADDITIONS)
   tech.hpb[kind]=(tech.hpb[kind]||0)+TE.blood.hpb[kind];
  for(const u of world.us)if(u.t===team&&u.hp>0&&BLOODLINES_ADDITIONS.includes(u.k))
   u.hp+=TE.blood.hpb[u.k];
 }
}
function migrateTarkanBalance(world){
 for(const [team,tech] of world.tech.entries()){
  // Previous saves used 110 base HP, +20 Elite and no Bloodlines.
  const extra=(eliteUniqueUnitUpgrade('tarkan',team,world)?30:0)+(tech.blood?20:0);
  if(extra)tech.hpb={...tech.hpb,tarkan:(tech.hpb?.tarkan||0)+extra};
  for(const u of world.us)if(u.t===team&&u.k==='tarkan'&&u.hp>0)
   u.hp=Math.max(1,u.hp+U.tarkan.hp-110+extra);
 }
}
function migrateOrganGunBalance(world){
 const oldBase=60;
 for(const [team,tech] of world.tech.entries()){
  const elite=eliteUniqueUnitUpgrade('orgun',team,world);
  const eliteIncrease=elite?elite.hpb.orgun-10:0;
  const oldChemistry=tech.chem?TE.chem.atkb.orgun:0;
  if(eliteIncrease)tech.hpb={...tech.hpb,orgun:(tech.hpb?.orgun||0)+eliteIncrease};
  if(oldChemistry)tech.atkb={...tech.atkb,orgun:(tech.atkb?.orgun||0)+oldChemistry};
  for(const unit of world.us)
   if(unit.t===team&&unit.k==='orgun'&&unit.hp>0)
    unit.hp=Math.max(1,unit.hp+U.orgun.hp-oldBase+eliteIncrease);
 }
}
function migrateFeitoriaDurability(world){
 for(const building of world.bs){
  if(building.k!=='feitoria'||!world.tech[building.t]?.mas)continue;
  const previous=building.mh;
  const maximum=Math.round(B.feitoria.hp*buildingMasonryMultiplier('feitoria')*
   (world.tech[building.t].arch?1.1:1));
  building.mh=maximum;
  if(building.hp>0)
   building.hp=building.done?Math.max(1,Math.min(maximum,building.hp+maximum-previous)):
    Math.max(1,Math.min(maximum,building.hp*maximum/previous));
 }
}
function migrateVietnameseArchers(world){
 for(const [team,tech] of world.tech.entries()){
  const vietnamese=world.civ[team]===28,elite=!!tech.eliteRattanArcher;
  const rattanBonus=vietnamese?Math.round((U.rattan.hp+(elite?TE.eliteRattanArcher.hpb.rattan:0))*.2):0;
  const oldCavalryBonus=Math.round(U.cavarch.hp*.2);
  const removedCavalryBonus=vietnamese&&tech.hpb?.cavarch>=oldCavalryBonus?oldCavalryBonus:0;
  const extraArbalestHp=vietnamese&&tech.arb?1:0;
  if(rattanBonus)hpbF(team,'rattan',rattanBonus);
  if(removedCavalryBonus)hpbF(team,'cavarch',-removedCavalryBonus);
  if(extraArbalestHp)hpbF(team,'xbow',extraArbalestHp);
  if(tech.chem)atkbF(team,'rattan',TE.chem.atkb.rattan);
  if(vietnamese)grantCivilizationAgeResearch(team);
  for(const unit of world.us)if(unit.t===team&&unit.hp>0){
   const delta=unit.k==='rattan'?U.rattan.hp-45+rattanBonus:
    unit.k==='cavarch'?-removedCavalryBonus:unit.k==='xbow'?extraArbalestHp:0;
   if(delta)unit.hp=Math.max(1,unit.hp+delta);
  }
 }
}
function loadG(auto=false,keyOverride=null){let j=null;try{j=JSON.parse(localStorage.getItem(auto?'ck_autosave':skey(slot)))}catch(e){}
if(keyOverride){try{j=JSON.parse(localStorage.getItem(keyOverride))}catch(e){j=null}}
const refOK=(r,counts)=>{if(r===null||r===undefined)return true;if(typeof r!=='string')return false;const m=/^([nbur])(\d+)$/.exec(r);return !!m&&+m[2]<counts[m[1]]};
const counts={n:j&&Array.isArray(j.nodes)?j.nodes.length:0,b:j&&Array.isArray(j.bs)?j.bs.length:0,u:j&&Array.isArray(j.us)?j.us.length:0,r:j&&Array.isArray(j.rel)?j.rel.length:0};
if(j?.civ!==undefined&&(!Array.isArray(j.civ)||j.civ.length!==j.res?.length||!j.civ.every(c=>Number.isInteger(c)&&c>=0&&c<CIV.length)||typeof sameCivilizationRuleset==='function'&&!j.civ.every(c=>sameCivilizationRuleset(c,j.civ[0])))){note('No valid save found');return false}
if(!j||j.v!==1||!validSavedHeroCounts(j)||!validSavedRedCliffs(j)||!validSavedWeiRewards(j)||!validSavedClassical(j)||!validSavedRome(j)||!validSavedIntelligence(j)||!validSavedKhitanFire(j)||!validSavedNomadHousing(j)||(j.rngState!==undefined&&(!Number.isInteger(j.rngState)||j.rngState<0||j.rngState>0xffffffff))||!Number.isFinite(j.t)||j.t<0||!Number.isInteger(j.sz)||!SZ.includes(j.sz)||!Array.isArray(j.res)||!Array.isArray(j.us)||!Array.isArray(j.bs)||!Array.isArray(j.nodes)||!j.us.every(u=>u&&typeof u==='object'&&!Array.isArray(u)&&typeof u.k==='string'&&!!U[u.k]&&(u.mercKipchak===undefined||u.mercKipchak===true&&u.k==='kipchak')&&Number.isInteger(u.t)&&u.t>=0&&u.t<j.res.length&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&Number.isFinite(u.hp)&&u.hp>=0&&u.x>=0&&u.y>=0&&u.x<j.sz&&u.y<j.sz)||!j.bs.every(b=>b&&typeof b==='object'&&!Array.isArray(b)&&typeof b.k==='string'&&!!B[b.k]&&Number.isInteger(b.t)&&b.t>=0&&b.t<j.res.length&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.hp)&&b.hp>=0&&Number.isFinite(b.mh)&&b.mh>0&&(b.wuFoodGranted===undefined||['bar','rng','stable','siege','castle','dock'].includes(b.k)&&b.wuFoodGranted===true)&&(b.saxonDropGranted===undefined||['mill','mine','lumber'].includes(b.k)&&b.saxonDropGranted===true)&&(b.muiscaHealClock===undefined||b.k==='settlement'&&Number.isFinite(b.muiscaHealClock)&&b.muiscaHealClock>=0&&b.muiscaHealClock<1.000001)&&(b.buildTime===undefined||b.k==='tc'&&j.civ?.[b.t]===31&&b.buildTime===CUMAN_FEUDAL_TOWN_CENTRE_TIME)&&Number.isInteger(b.s)&&b.s>0&&b.x>=0&&b.y>=0&&b.x+b.s<=j.sz&&b.y+b.s<=j.sz)||!j.nodes.every(n=>n&&typeof n==='object'&&!Array.isArray(n)&&['f','w','g','s'].includes(n.k)&&validSavedMeat(n,j.civ,j.sz)&&(n.pasture===undefined||n.pasture===true&&n.fm===1&&n.k==='f'&&j.civ?.[n.t]===52)&&(n.shoreFish===undefined||n.shoreFish===1&&n.k==='f'&&n.fi===1&&!n.trap&&!n.fm&&!n.an)&&(n.whale===undefined||n.whale===1&&n.k==='g'&&n.fi===1&&!n.shoreFish&&!n.trap&&!n.fm&&!n.an&&Number(j.wt?.[n.y*j.sz+n.x])===1)&&(n.tatarFoodBonus===undefined||n.tatarFoodBonus===1&&n.k==='f'&&n.herdable===1)&&Number.isInteger(n.x)&&Number.isInteger(n.y)&&n.x>=0&&n.y>=0&&n.x<j.sz&&n.y<j.sz&&Number.isFinite(n.amt)&&n.amt>=0)||!Array.isArray(j.rel)&&j.rel!==undefined||!((j.rel||[]).every(q=>q&&typeof q==='object'&&!Array.isArray(q)&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&refOK(q.c,counts)&&refOK(q.m,counts)))||!j.us.every(u=>validSavedUnitOrders(u,j.sz,j.tech)&&refOK(u.tg,counts)&&refOK(u.guardTarget,counts)&&(!u.guardTarget||/^[bu]/.test(u.guardTarget))&&refOK(u.ld,counts)&&refOK(u.retreatTarget,counts)&&(!u.retreatTarget||u.retreatTarget[0]==='b')&&(u.aiEvac===undefined||u.aiEvac===null||u.aiEvac&&typeof u.aiEvac==='object'&&!Array.isArray(u.aiEvac)&&refOK(u.aiEvac.tg,counts)&&refOK(u.aiEvac.shelter,counts)&&(!u.aiEvac.shelter||u.aiEvac.shelter[0]==='b')&&Number.isFinite(u.aiEvac.until))&&(u.cg===undefined||Array.isArray(u.cg)&&u.cg.every(r=>refOK(r,counts))))||!j.bs.every(b=>validSavedMuleCart(b,j.sz)&&validSavedProduction(b,j.civ||[0,1],j.tech,j.age)&&validSavedRally(b,j.sz,j.bs)&&refOK(b.rally&&b.rally.t,counts)&&(!b.rally||!b.rally.t||b.rally.t[0]==='n'||b.rally.t[0]==='b'&&['market','dock'].includes(j.bs[+b.rally.t.slice(1)]?.k))&&(b.cg===undefined||Array.isArray(b.cg)&&b.cg.every(r=>refOK(r,counts))))||!Array.isArray(j.age)||!Array.isArray(j.tech)||!j.pl||typeof j.pl!=='object'||Array.isArray(j.pl)||!j.cam||typeof j.cam!=='object'||Array.isArray(j.cam)||!Number.isFinite(j.cam.x)||!Number.isFinite(j.cam.y)||j.res.length<2||j.res.length>4||j.age.length!==j.res.length||j.tech.length!==j.res.length||!j.res.every(r=>r&&typeof r==='object'&&!Array.isArray(r))||!j.age.every(a=>Number.isInteger(a)&&a>=0&&a<AG.length)||!j.tech.every(t=>t&&typeof t==='object'&&!Array.isArray(t))||typeof j.wt!=='string'||j.wt.length!==j.sz*j.sz||!/^[012]+$/.test(j.wt)||(j.el!==undefined&&(typeof j.el!=='string'||j.el.length!==j.sz*j.sz||!/^[0-7]+$/.test(j.el)))||typeof j.ex!=='string'||j.ex.length!==j.sz*j.sz||!/^[01]+$/.test(j.ex)||!j.res.every(r=>['f','w','g','s'].every(k=>Number.isFinite(r[k])&&r[k]>=0))||!validSavedProjectiles(j.pj,counts,j.sz,j.res.length,refOK,j.civ,j.tech,j.nodes)||!validSavedNetworkIds(j)||!validSavedControlGroups(j.controlGroups,j.us,j.bs)){note('No valid save found');return false}
if(j.startingTownCenters!==undefined){
 const centers=j.startingTownCenters;
 if(!Array.isArray(centers)||centers.length>j.res.length||
  !centers.every(center=>center&&Number.isInteger(center.t)&&center.t>=0&&center.t<j.res.length&&
   Number.isFinite(center.x)&&Number.isFinite(center.y)&&center.x>=0&&center.y>=0&&center.x<j.sz&&center.y<j.sz)||
  new Set(centers.map(center=>center.t)).size!==centers.length){note('No valid save found');return false}
}
if(j.startingRelics!==undefined&&(!Array.isArray(j.startingRelics)||j.startingRelics.length>2+Math.round(j.sz*j.sz/3000)||
 !j.startingRelics.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<j.sz&&p.y<j.sz))){
 note('No valid save found');return false;
}
if(j.konnikDismounts!==undefined&&(!Array.isArray(j.konnikDismounts)||
 !j.konnikDismounts.every(entry=>entry&&Number.isInteger(entry.t)&&j.civ?.[entry.t]===29&&
  Number.isFinite(entry.x)&&entry.x>=0&&entry.x<j.sz&&Number.isFinite(entry.y)&&entry.y>=0&&entry.y<j.sz&&
  Number.isFinite(entry.at)&&entry.at>=0&&entry.at<=j.t+KONNIK_DISMOUNT_DELAY&&
  (entry.target===null||typeof entry.target==='string'&&/^[ub][0-9]+$/.test(entry.target))))){
 note('No valid save found');return false;
}
if(!validSavedSiegeCargo(j.us)){note('No valid save found');return false}
setSize(j.sz);S={t:j.t,netNext:Number.isSafeInteger(j.netNext)?j.netNext:1,teamN:(j.res||[]).length||2,r:mk(j.rngState===undefined?Date.now()&0xffffff:j.rngState),g:new Uint8Array(W*H),gt:new Uint8Array(W*H),wt:Uint8Array.from(j.wt,c=>+c),el:j.el?Uint8Array.from(j.el,c=>+c):new Uint8Array(W*H),nd:new Array(W*H).fill(null),nodes:j.nodes,us:j.us,bs:j.bs,konnikDismounts:j.konnikDismounts,khitansFire:j.khitansFire,pj:[],ex:Uint8Array.from(j.ex,c=>+c),vs:new Uint8Array(W*H),res:j.res,pl:j.pl,sel:[],vt:j.vt,al:-99,age:j.age,tech:j.tech,ai:Array.from({length:(j.res||[]).length||2},(_,i)=>{const a=Array.isArray(j.ai)?j.ai[i]:(i===1?j.ai:null);return{cd:+(a&&a.cd)||3,wave:(a&&a.wave)|0,nx:(a&&a.nx)||840,rn:a&&a.rn,lastMarketTrade:a&&Number.isFinite(a.lastMarketTrade)?a.lastMarketTrade:-99,lastTributeAt:a&&Number.isFinite(a.lastTributeAt)?a.lastTributeAt:-90,lastRaidDefense:a&&Number.isFinite(a.lastRaidDefense)?a.lastRaidDefense:-99,georgianRidgeAt:a&&Number.isFinite(a.georgianRidgeAt)?Math.max(0,a.georgianRidgeAt):0,lastAllyHelp:a&&Number.isFinite(a.lastAllyHelp)?a.lastAllyHelp:-99,lastBuildingRepair:a&&Number.isFinite(a.lastBuildingRepair)?a.lastBuildingRepair:-99,gu:a&&Number.isFinite(a.gu)?a.gu:0,nextWaveObjectiveAt:a&&Number.isFinite(a.nextWaveObjectiveAt)?a.nextWaveObjectiveAt:0,targetRetryAt:a&&Number.isFinite(a.targetRetryAt)?a.targetRetryAt:0,waveProbeAt:a&&Number.isFinite(a.waveProbeAt)?Math.max(0,a.waveProbeAt):0,waveProgressAt:a&&Number.isFinite(a.waveProgressAt)?Math.max(0,a.waveProgressAt):0,waveBestDistance:a&&Number.isFinite(a.waveBestDistance)?Math.max(-1,a.waveBestDistance):-1,waveTargetHP:a&&Number.isFinite(a.waveTargetHP)?Math.max(-1,a.waveTargetHP):-1,waveTargetKey:a&&typeof a.waveTargetKey==='string'&&/^b(?:0|[1-9][0-9]*)$/.test(a.waveTargetKey)?a.waveTargetKey:'',waveRecoveries:a&&Number.isInteger(a.waveRecoveries)&&a.waveRecoveries>=0&&a.waveRecoveries<=3?a.waveRecoveries:0,kn:new Set()}}),rel:[],px:Array.from({length:j.res.length},(_,i)=>{const raw=Array.isArray(j.px)?j.px[i]:null;return Object.fromEntries(['f','w','g','s'].map(k=>[k,raw&&Number.isFinite(raw[k])?Math.max(25,Math.min(400,raw[k])):100]))}),civ:j.civ||[0,1],dip:createDiplomacy((j.res||[]).length||2,j.dip),vp:createVillagerPriority(j.vp),pal:j.pal|0,over:null};
for(const [team,id] of S.civ.entries())
 if(id===24&&S.tech[team]?.chem)S.tech[team].bombardTower=1;
if(j.maliKoreaMagyarBalance===undefined){
 for(const [team,id] of S.civ.entries()){
  const tech=S.tech[team];
  if(id===23)delete tech.fa;
  if(id===23||id===25){
   const kinds=id===23?['mil','spear']:['scout','knight'];
   for(const kind of kinds)if(tech.atkb?.[kind]>0)tech.atkb[kind]--;
  }
  if(id===24&&tech.eliteWarWagon){
   if(tech.atkb?.wagon>=4)tech.atkb.wagon-=4;
   applyTechnologyUnitStats({t:team},{hpb:{wagon:20}});
  }
  if(id!==24&&id!==25)continue;
  for(const key of automaticAgeResearch(id)){
   if(tech[key]||S.age[team]<TE[key].age)continue;
   const pending=S.bs.find(b=>b.t===team&&b.done&&b.hp>0&&b.rs?.k===key&&B[b.k]?.rs?.includes(key));
   if(!pending)continue;
   for(const [resource,amount] of Object.entries(TE[key].cost))S.res[team][resource]+=amount;
   pending.rs=null;
  }
  grantCivilizationAgeResearch(team);
 }
}
if(j.mayanIncaEthiopianBalance===undefined){
 for(const [team,id] of S.civ.entries()){
  const tech=S.tech[team];
  if(id===20){
   delete tech.hunt;
   for(const [kind,bonus] of [['arc',15],['xbow',10]]){
    if(!(tech.hpb?.[kind]>=bonus))continue;
    tech.hpb[kind]-=bonus;
    for(const u of S.us)if(u.t===team&&u.k===kind&&u.hp>0)u.hp=Math.max(1,u.hp-bonus);
   }
  }else if(id===21){
   delete tech.mn;
   if(tech.atkb?.spear>0)tech.atkb.spear--;
  }else if(id===22&&S.age[team]>=TE.pike.age){
   const pending=S.bs.find(b=>b.t===team&&b.k==='bar'&&b.done&&b.hp>0&&b.rs?.k==='pike');
   if(pending&&!tech.pike){
    for(const [key,amount] of Object.entries(TE.pike.cost))S.res[team][key]+=amount;
    pending.rs=null;
   }
   grantCivilizationAgeResearch(team);
  }
 }
}
if(j.gothAztecBalance===undefined){
 for(const [team,id] of S.civ.entries()){
  const tech=S.tech[team];
  if(id===18){
   for(const kind of ['mil','spear','huskarl']){
    if(!(tech.hpb?.[kind]>=15))continue;
    tech.hpb[kind]-=15;
    for(const unit of S.us)if(unit.t===team&&unit.k===kind&&unit.hp>0)
     unit.hp=Math.max(1,unit.hp-15);
   }
  }else if(id===19){
   // Old Aztec starts marked the paid carry upgrade complete for free.
   delete tech.carry;
   const count=B.monastery.rs.filter(key=>tech[key]).length;
   if(count)applyTechnologyUnitStats({t:team},{hpb:{mon:5*count}});
  }
 }
}
if(j.spanishResearchGold===undefined){
 for(const [team,id] of S.civ.entries())if(id===14)delete S.tech[team].mn;
}
if(j.japaneseBalance===undefined){
 for(const [team,id] of S.civ.entries())if(id===11){
  for(const key of ['mil','spear','saml'])if(S.tech[team].atkb?.[key]>0)atkbF(team,key,-1);
  hpbF(team,'fish',BURMESE_FISHING_SHIP.hp);
  for(const unit of S.us)if(unit.t===team&&unit.k==='fish'&&unit.hp>0)unit.hp+=BURMESE_FISHING_SHIP.hp;
 }
}
if(j.slavInfantry===undefined||j.feudalArson===undefined){
 for(const [team,id] of S.civ.entries())if(id===16&&S.age[team]>=TE.arson.age){
  // Legacy matches could already have paid for Arson when it became automatic.
  const pending=S.bs.find(b=>b.t===team&&b.k==='bar'&&b.hp>0&&b.done&&b.rs?.k==='arson');
  if(pending&&!S.tech[team].arson){
   // The original paid Castle Age order cost 150 food and 50 gold.
   S.res[team].f+=150;
   S.res[team].g+=50;
   pending.rs=null;
  }
  grantCivilizationAgeResearch(team);
 }
}
// Legacy Castle-age kingdoms could already train the Warrior without a paid
// upgrade. Preserve that entitlement and the Mayan completed health ledger.
if(j.eagleRankProgression===undefined)for(const [team,id] of S.civ.entries())if([19,20].includes(id)){
 const tech=S.tech[team];
 if(S.age[team]>=2||tech.eliteEagle)tech.eagleWarrior=1;
 if(id===20&&tech.ut20p&&!tech.hpb?.eagleScout)hpbF(team,'eagleScout',40);
}
if(j.steppeBalance===undefined)migrateSteppeBalance(S);
if(j.vietnameseArcherBalance===undefined)migrateVietnameseArchers(S);
if(j.feitoriaDurability===undefined)migrateFeitoriaDurability(S);
if(j.vietnameseEliteSkirmHealth===undefined)
 for(const [team,id] of S.civ.entries())if(id===28&&S.tech[team].elsk){
  hpbF(team,'skirm',1);
  for(const unit of S.us)if(unit.k==='skirm'&&unit.t===team&&unit.hp>0)unit.hp++;
 }
if(j.mountedBloodlines===undefined)migrateMountedBloodlines(S);
if(j.tarkanBalance===undefined)migrateTarkanBalance(S);
if(j.organGunBalance===undefined)migrateOrganGunBalance(S);
if(j.caravelBalance===undefined&&S.civ.includes(26))migrateCaravelBalance(S);
if(j.portugueseShipRanks===undefined&&S.civ.includes(26))migratePortugueseShipRanks(S);
if(j.saracenCamelHealth===undefined&&S.civ.includes(8))migrateSaracenCamelHealth(S);
if(j.regionalNavalRanks===undefined)migrateRegionalNavalRanks(S);
// Older saves granted Furor Celtica to Battle Elephants. Preserve wounds and legitimate HP upgrades.
if(S.civ.includes(6))for(const u of S.us)if(u.k==='batele'&&S.civ[u.t]===6&&S.tech[u.t]?.ut6)
 u.hp=Math.min(u.hp,unitMaxHealth(u.k,u.t,S));
// Preserve immutable unit/building IDs across save/load and never reuse a
// previously assigned ID, even if its former entity has been destroyed.
for(const e of [...S.us,...S.bs,...S.nodes])if(e.netId)S.netNext=Math.max(S.netNext,Number(e.netId.slice(1))+1);
for(const [objects,prefix] of [[S.us,'u'],[S.bs,'b']])for(const e of objects)if(!e.netId)e.netId=prefix+(S.netNext++);
for(let i=0;i<W*H;i++)S.g[i]=S.wt[i]===1?1:0;for(const n of S.nodes){S.nd[n.y*W+n.x]=n;S.g[n.y*W+n.x]=1}
for(const b of S.bs)for(let y=0;y<b.s;y++)for(let x=0;x<b.s;x++)S.g[(b.y+y)*W+b.x+x]=1;for(const b of S.bs)if(b.k==='gate')S.gt[b.y*W+b.x]=b.t+1;
S.startingTownCenters=(j.startingTownCenters||[]).map(({t,x,y})=>({t,x,y}));
S.startingRelics=(j.startingRelics||[]).map(({x,y})=>({x,y}));
const r2=s=>s?(s[0]==='n'?S.nodes:s[0]==='b'?S.bs:s[0]==='r'?S.rel:S.us)[+s.slice(1)]||null:null;const rj=j.rel||[];S.rel=rj.map(q=>({rl:1,x:q.x,y:q.y,c:null,m:null}));rj.forEach((q,i)=>{S.rel[i].c=r2(q.c);S.rel[i].m=r2(q.m)});for(const u of S.us){if(!Array.isArray(u.p))u.p=[];u.tg=r2(u.tg);u.guardTarget=r2(u.guardTarget);u.ld=r2(u.ld);u.retreatTarget=r2(u.retreatTarget);if(u.aiEvac){u.aiEvac.tg=r2(u.aiEvac.tg);u.aiEvac.shelter=r2(u.aiEvac.shelter)}if(u.cg)u.cg=u.cg.map(r2).filter(Boolean)}for(const b of S.bs)if(Array.isArray(b.cg))b.cg=b.cg.map(r2).filter(Boolean);const unitSet=new Set(S.us);
for(const carrier of [...S.bs,...S.us])if(Array.isArray(carrier.cg)){
 const siege=siegeCarrierCapacity(carrier.k),ship=!!U[carrier.k]?.cap;
 const capacity=carrier.q?civilizationGarrisonCapacity(carrier,S):siege||transportCapacity(carrier,S);
 const accepts=u=>carrier.q?buildingGarrisonAccepts(carrier,u,S):!u.sh&&(siege?siegePassengerKind(u.k):ship);
 carrier.cg=[...new Set(carrier.cg.filter(u=>u&&unitSet.has(u)&&u.hp>0&&carrier.hp>0&&
  accepts(u)&&u.ld===carrier&&u!==carrier&&
  (u.t===carrier.t||!siege&&!ship&&diplomacyRelation(u.t,carrier.t)==='ally')))].slice(0,capacity);
}
const carrierSet=new Set([...S.bs,...S.us]);for(const u of S.us)if(u.ld&&(!carrierSet.has(u.ld)||!Array.isArray(u.ld.cg)||!u.ld.cg.includes(u)))u.ld=null;for(let i=0;i<S.ai.length;i++){const raw=Array.isArray(j.ai)?j.ai[i]:null,a=S.ai[i];if(!raw||typeof raw!=='object')continue;a.kn=new Set((Array.isArray(raw.kn)?raw.kn:[]).filter(ref=>typeof ref==='string'&&/^b\d+$/.test(ref)&&refOK(ref,counts)).map(r2).filter(target=>target&&target.hp>0&&target.t!==i));a.wu=[...new Set((Array.isArray(raw.wu)?raw.wu:[]).filter(ref=>typeof ref==='string'&&/^u\d+$/.test(ref)&&refOK(ref,counts)).map(r2).filter(u=>u&&u.hp>0&&u.t===i&&!u.ld&&!u.retreating))];a.ws=Number.isFinite(raw.ws)&&raw.ws>=a.wu.length?raw.ws:a.wu.length;a.on=raw.on&&a.wu.length?1:0;a.stg=raw.stg&&Number.isFinite(raw.stg.t)&&(raw.stg.hill&&j.vm===5||typeof raw.stg.tg==='string'&&/^b\d+$/.test(raw.stg.tg)&&refOK(raw.stg.tg,counts)&&r2(raw.stg.tg)?.hp>0)?{t:raw.stg.t,tg:raw.stg.hill&&j.vm===5?{x:W/2,y:H/2,t:-1,k:'hill',hp:1}:r2(raw.stg.tg),siegeT:typeof raw.stg.siegeT==='string'&&/^b\d+$/.test(raw.stg.siegeT)&&refOK(raw.stg.siegeT,counts)?r2(raw.stg.siegeT):null}:null;a.rd=raw.rd&&Number.isFinite(raw.rd.t)&&Array.isArray(raw.rd.u)?{t:raw.rd.t,u:[...new Set(raw.rd.u.filter(ref=>typeof ref==='string'&&/^u\d+$/.test(ref)&&refOK(ref,counts)).map(r2).filter(u=>u&&u.hp>0&&u.t===i&&!u.ld&&!u.retreating))]}:null;if(a.rd&&a.rd.u.length<2)a.rd=null;if(!a.on)a.stg=null;}for(const q of S.rel)if(q.c)q.c.rel=q;for(const b of S.bs){if(!Array.isArray(b.cg))b.cg=[];if(!Array.isArray(b.q))b.q=[];if(b.rally&&b.rally.t)b.rally.t=r2(b.rally.t);}
S.cg=Array.from({length:j.controlGroups?.length===10?10:8},(_,i)=>(j.controlGroups?.[i]||[]).map(r2));
S.pj=(j.pj||[]).map(p=>({x:p.x,y:p.y,tx:p.tx,ty:p.ty,t:r2(p.t),...(p.ground===true?{ground:true}:{}),...(p.speedBonus>0?{speedBonus:p.speedBonus}:{}),a:r2(p.aRef)||{k:p.a.k,t:p.a.t,...(Number.isFinite(p.a.x)&&Number.isFinite(p.a.y)?{x:p.a.x,y:p.a.y}:{}),...(p.a.sourceId!==undefined?{sourceId:p.a.sourceId}:{}),...(p.a.galleySecondary===true?{galleySecondary:true}:{}),...(p.a.longshipSecondary===true?{longshipSecondary:true}:{}),...(p.a.thirisadaiSecondary===true?{thirisadaiSecondary:true}:{}),...(p.a.skirmisherSecondary===true?{skirmisherSecondary:true}:{}),...(p.a.doubleCrossbowSecondary===true?{doubleCrossbowSecondary:true}:{}),...(p.a.warwolf===true?{warwolf:true}:{}),...(p.a.svanPiercing===true?{svanPiercing:true}:{}),...(p.a.mercKipchak===true?{mercKipchak:true}:{}),...(p.a.fireLanceShot===true?{fireLanceShot:true}:{}),...(p.a.wuStoneExtra===true?{wuStoneExtra:true}:{}),...(p.a.chariotBarrage!==undefined?{chariotBarrage:p.a.chariotBarrage}:{}),...(p.a.shuBolt===true?{shuBolt:true}:{}),...(p.a.louStone!==undefined?{louStone:p.a.louStone}:{}),...(p.a.gothikonShot===true?{gothikonShot:true}:{}),...(p.a.hearthShot===true?{hearthShot:true}:{}),...(p.a.hamaskExtra!==undefined?{hamaskExtra:p.a.hamaskExtra}:{}),...(p.a.bolasSlow===true?{bolasSlow:true}:{}),...(p.a.malon===true?{malon:true}:{}),...(p.a.kipchakSecondary===true?{kipchakSecondary:true}:{})}}));
diff=cl(j.aiDifficultyVersion===2?(j.diff|0):[1,2,4][cl(j.diff|0,0,2)],0,5);aip=cl(j.aip|0,0,6);vm=cl(j.vm|0,0,6);scoreLimit=SCORE_LIMITS.includes(j.scoreLimit)?j.scoreLimit:1200;gameMode=j.gameMode??0;S.kh=Array.isArray(j.kh)&&j.kh.length===S.teamN?j.kh.map(n=>Number.isFinite(n)?cl(n,0,300):0):Array(S.teamN).fill(0);cmp=j.cmp&&Number.isInteger(j.cmp.i)&&CAMP[j.cmp.i]&&Number.isFinite(j.cmp.t)&&j.cmp.t>=0&&j.cmp.d&&typeof j.cmp.d==='object'&&!Array.isArray(j.cmp.d)&&j.cmp.e&&typeof j.cmp.e==='object'&&!Array.isArray(j.cmp.e)?{i:j.cmp.i,t:j.cmp.t,k:Number.isInteger(j.cmp.k)&&j.cmp.k>=0?j.cmp.k:0,d:j.cmp.d,e:j.cmp.e}:null;S.vc=Array.isArray(j.vc)&&j.vc.length===S.teamN?j.vc.map(n=>Number.isFinite(n)?cl(n,0,300):0):Array(S.teamN).fill(0);cam=j.cam;clampCam();cur={x:CW/2,y:CH/2};menu=place=null;cgo=aDown=boxR=null;cancelShortcutGesture();lastTap=0;lastTapK=null;fx=[];corp=[];rub=[];PT.length=0;queueWarm();ov=0;S.scoreCache=Array.from({length:S.teamN},(_,t)=>kingdomScore(t));foeGridDirty=true;fog();mmUp();if(typeof perfTestMatch!=='undefined')perfTestMatch=!!(keyOverride&&typeof CK_SERIES_S_SAMPLE_KEY!=='undefined'&&keyOverride===CK_SERIES_S_SAMPLE_KEY);resetSavePerformanceMetrics();note('Game loaded');return true}

/* Manual save-slot model, discovery and Xbox confirmation state.
 * Keep the v1 save format and IndexedDB recovery path unchanged. */
const skey=n=>n?'ck_save'+(n+1):'ck_save';let slot=0,sm='load',sb='title',SI=[],deleteSlotTarget=null,overwriteSlotTarget=null;
function refreshSlots(){SI=[0,1,2].map(n=>{let r=null;try{r=localStorage.getItem(skey(n))}catch(e){}if(!r)return null;try{const j=JSON.parse(r);if(j.v!==1||!Array.isArray(j.us)||!Array.isArray(j.civ))return'bad';return{t:j.t|0,civ:j.civ,w:j.sz,d:cl(j.aiDifficultyVersion===2?(j.diff|0):[1,2,4][cl(j.diff|0,0,2)],0,5),m:j.cmp&&CAMP[j.cmp.i]?CAMP[j.cmp.i].t:null,when:j.when}}catch(e){return'bad'}});try{hs=SI.some(Boolean)||!!localStorage.getItem('ck_autosave')}catch(_){hs=SI.some(Boolean)}}
function openSlots(m,back){sm=m;sb=back;deleteSlotTarget=null;overwriteSlotTarget=null;refreshSlots();ci=slot;mode='slots';if(window.CK_STORAGE&&typeof window.CK_STORAGE.restoreMissing==='function')window.CK_STORAGE.restoreMissing().then(()=>{refreshSlots();hs=SI.some(Boolean)||!!localStorage.getItem('ck_autosave')}).catch(()=>{})}
function slotsCtl(){const it=slotItems(),n=it.length;if(overwriteSlotTarget!==null){if(E[1]||E[9]){overwriteSlotTarget=null;return}if(E[0]){slot=overwriteSlotTarget;overwriteSlotTarget=null;if(saveG()){refreshSlots();mode=sb}}return}if(deleteSlotTarget!==null){if(E[1]||E[9]||E[15]){deleteSlotTarget=null;return}if(E[0]){deleteSavedGame(deleteSlotTarget);deleteSlotTarget=null;refreshSlots();ci=Math.min(ci,slotItems().length-1)}return}if(E[12])ci=(ci+n-1)%n;if(E[13])ci=(ci+1)%n;if(E[0]&&it[ci].a)it[ci].a();if(E[2]&&sm==='load'&&ci<n-1){const target=ci<3?ci:it[ci].deleteTarget;if(target!==undefined&&target!==null&&(target==='auto'||SI[target]))deleteSlotTarget=target}if(E[1]||E[9])mode=sb}
