/* Original troop pose, bounded painted-frame cache and in-match unit drawing.
 * Source relocated without changing animation, team palette or fallback drawing.
 * Loaded after procedural unit art; drawWorld() dispatch remains in js/render.js. */
// Presentation pose shared by solo and team-relative multiplayer views.
// Facing history stays in a weak cache, never on simulation entities.
// Game time freezes stride/work cycles on pause; cooldown drives attack phase.
// Clockwise from screen east. The isometric map rotates the eight grid
// directions by one sector before compressing screen height.
function unitWalkDirection(heading,topDown=false){
 return (Math.round(heading*4/Math.PI)+(topDown?0:1))&7;
}
function unitVisualPose(u,time){
 const now=Number.isFinite(time)?time:0;
 const point=Array.isArray(u.p)&&u.p.length?u.p[0]:null;
 const routed=!!(point&&point.length===2&&point.every(Number.isFinite));
 // A queued path alone does not mean a villager is moving. Stop walking poses
 // once displacement ceases; presentation history never enters saved game state.
 const prev=PAINT.motion.get(u);
 const dx=prev?u.x-prev.x:0,dy=prev?u.y-prev.y:0;
 const moved=!!(prev&&dx*dx+dy*dy>.0001);
 const moveTime=routed&&(moved||!prev?.routed||now<prev.time)?now:(prev?.moveTime??-Infinity);
 // Reuse presentation history rather than allocating one record per visible
 // unit per frame. Refresh the phase seed only if the identity changes (e.g.
 // when a network preview acquires its authoritative ID).
 const phaseKey=u.netId||u.id||u.k||'';
 let phaseHash=prev&&prev.phaseKey===phaseKey?prev.phaseHash:null;
 if(phaseHash===null){
  phaseHash=0;
  for(const c of String(phaseKey))phaseHash=(phaseHash*31+c.charCodeAt(0))%997;
 }
 if(prev){
  prev.x=u.x;prev.y=u.y;prev.time=now;prev.routed=routed;prev.moveTime=moveTime;
  prev.phaseKey=phaseKey;prev.phaseHash=phaseHash;
 }else PAINT.motion.set(u,{x:u.x,y:u.y,time:now,routed,moveTime,phaseKey,phaseHash});
 const target=u.o==='ag'?u.ag:['a','g','b','rep','v'].includes(u.o)&&u.tg&&Number.isFinite(u.tg.x)&&Number.isFinite(u.tg.y)?u.tg:null;
 const work=!!(target&&((((u.o==='g'&&!u.ret)||u.o==='b')&&d2(u.x,u.y,target)<=1.1)||
  (u.o==='rep'&&d2(u.x,u.y,target)<=(target.sh?1.5:SIEGE_REPAIR_RANGE))));
 const casting=(u.k==='mon'||u.k==='missionary')&&u.o==='v'&&Number.isFinite(u.cv)&&u.cv>0;
 const packed=u.k==='treb'&&u.trebPacked!==false,settingUp=u.k==='treb'&&!!u.trebSwitch;
 const attacking=!packed&&!settingUp&&(u.o==='a'||u.o==='ag'&&!routed)&&u.cd>0;
 const walking=routed&&!work&&!attacking&&!settingUp&&now-moveTime<=.25;
 const tx=walking?point[0]:target?target.x+(target.s||0)/2:null,ty=walking?point[1]:target?target.y+(target.s||0)/2:null;
 const heading=tx!==null?Math.atan2(ty-u.y,tx-u.x):PAINT.facing.get(u)??(Number.isFinite(u.dr)?u.dr*Math.PI/4:0);
 if(tx!==null)PAINT.facing.set(u,heading);
 const state=walking?1:casting?3:attacking?2:work?3:0;
 const foodWork=state===3&&u.k==='vil'&&u.o==='g'&&!u.ret&&u.ct==='f'&&target;
 const landFood=foodWork&&target.k==='f'&&!target.fm&&!target.herdable&&!target.fi&&!target.shoreFish&&!target.trap;
 const duration=typeof U!=='undefined'&&U[u.k]?.cd>0?U[u.k].cd:1;
 return {state,heading,time:now+phaseHash/997,
  ...(state===3&&u.k==='vil'&&u.o==='g'&&!u.ret&&u.ct==='w'?{woodcutting:true}:{}),
  ...(foodWork&&target.fm?{harvesting:true}:{}),
  ...(landFood?(target.an?{hunting:true}:{foraging:true}):{}),
  // Isometric screen Y follows world X + Y. Keep horizontal paths stable.
  ...(walking&&(u.k==='vil'||u.k==='mil')?{walkDir:unitWalkDirection(heading),away:Math.cos(heading)+Math.sin(heading)<-1e-6}:{}),
  ...(work&&u.k==='vil'&&(u.o==='b'||u.o==='rep')?{hammering:true}:{}),...(packed?{packed:true}:{}),
  phase:state===2?Math.max(0,Math.min(1,1-u.cd/duration)):undefined};
}
// Base portraits retain light fallback movement/recoil when motion is missing.
// This includes Janissaries/Genoese Crossbowmen if their new sheets fail to load.
// Fallback transforms are distinct from individually painted motion frames.
const PAINT_SECONDARY=Object.freeze({
  composite:'ranged',warpriest:'foot',monaspa:'mounted',centurion:'mounted',legionary:'foot',ratha:'mounted',rathaM:'mounted',chakram:'foot',shrivamsha:'mounted',camelscout:'mounted',urumi:'foot',thirisadai:'ship',obuch:'foot',winged:'mounted',husswagon:'siege',houfnice:'siege',serjeant:'foot',orgun:'siege',caravel:'ship',arambai:'mounted',rattan:'ranged',batele:'elephant',leitis:'mounted',coust:'mounted',flemish:'foot',konnik:'mounted',footkonnik:'foot',keshik:'mounted',kipchak:'mounted',steppe:'mounted',flamecamel:'mounted',eagle:'foot',cavarch:'mounted',turtle:'ship',cart:'siege',fish:'ship',gal:'ship',fire:'ship',demo:'ship',cgal:'ship',trn:'ship',cog:'ship',
  ram:'siege',mamel:'mounted',jan:'ranged',chuko:'ranged',
  eled:'elephant',hcan:'ranged',bomb:'siege',mgd:'mounted',
  cata:'mounted',ele:'elephant',treb:'siege',camel:'mounted',
  king:'foot',mang:'siege',scor:'siege',conq:'mounted',
  genoa:'ranged',boyar:'mounted',tarkan:'mounted',
  plumed:'ranged',gbeto:'foot',wagon:'siege',huszar:'mounted'
});
function paintedSecondaryPose(kind,state,time,phase){
  const family=PAINT_SECONDARY[kind];
  if(!family||(state!==1&&state!==2)||!Number.isFinite(time))return null;
  const speed={foot:10,ranged:9,mounted:12,elephant:5,siege:8,ship:4}[family];
  const wave=Math.sin(time*speed),lift=Math.abs(wave),shift=Math.cos(time*speed);
  if(state===1){
    // Different weight and tempo for feet, horses, elephants, wheels and hulls.
    if(family==='mounted')return {dx:wave*.55,dy:lift*1.45,turn:wave*.021,sx:1+shift*.01,sy:1-shift*.013};
    if(family==='elephant')return {dx:wave*.35,dy:lift*.9,turn:wave*.011,sx:1+shift*.005,sy:1-shift*.008};
    if(family==='ship')return {dx:wave*.35,dy:lift*.35,turn:wave*.027,sx:1,sy:1};
    if(family==='siege')return {dx:wave*.4,dy:lift*.45,turn:wave*.009,sx:1,sy:1};
    if(family==='ranged')return {dx:wave*.3,dy:lift*.82,turn:wave*.026,sx:1+shift*.008,sy:1-shift*.012};
    return {dx:wave*.34,dy:lift*1.05,turn:wave*.035,sx:1+shift*.01,sy:1-shift*.018};
  }
  // The production cooldown phase supplies the impact/recovery timing, including
  // on paused frames. Do not mutate any unit or advance an independent clock.
  const progress=Number.isFinite(phase)?Math.max(0,Math.min(1,phase)):((time*1.6)%1+1)%1;
  const hit=Math.max(0,1-progress*3.5),recover=Math.sin(progress*Math.PI);
  if(family==='ship')return {dx:-hit*1.5,dy:recover*.15,turn:-hit*.028,sx:1,sy:1};
  if(family==='siege')return {dx:-hit*2,dy:hit*.55,turn:-hit*.025,sx:1-hit*.018,sy:1};
  if(family==='mounted')return {dx:hit*1.1,dy:recover*.6,turn:hit*.035,sx:1,sy:1-hit*.012};
  if(family==='elephant')return {dx:hit*.8,dy:recover*.4,turn:hit*.022,sx:1,sy:1};
  if(family==='ranged')return {dx:-hit*1.15,dy:hit*.4,turn:-hit*.043,sx:1,sy:1};
  return {dx:hit*1.1,dy:recover*.65,turn:hit*.075,sx:1,sy:1-hit*.018};
}
// Painted unit sprites are animated as usual, but their atlas textures can be
// >1500px square. Series S Edge spends significant time sampling/reuploading the
// large team-coloured sheet for each soldier. Crop each original-resolution
// motion frame once and reuse the much smaller Canvas2D image every draw.
// At distant zoom, use a smaller copy of the original art, never simplified markers.
// Half-size crops averaged about 54 KiB on Series S. Let small crops fill
// the existing 24 MiB budget while bounding canvas count independently.
// Source and crop storage share 24 MiB. A normal page always gets the full crop budget.
const TROOP_TEXTURE_PIXEL_LIMIT=(24-sourceTrialMiB())*1024*1024/4,TROOP_TEXTURE_ENTRY_LIMIT=480;
function sourceTrialMiB(){
 if(typeof location==='undefined'||typeof URLSearchParams==='undefined')return 0;
 const query=new URLSearchParams(location.search);
 if(query.get('unitRead')==='gpu')return 2; // GL surface, source and lookup textures
 if(query.get('unitRead')!=='reuse')return 0;
 const size=query.get('sourceMiB');
 return ['1','2','3','4'].includes(size)?Number(size):4;
}
const TROOP_TEXTURE_IDS=new WeakMap(),TROOP_TEXTURE_CONTEXTS=new WeakMap(),TROOP_TEXTURE_LRU=new Map();
let troopTextureSeq=0,troopTexturePixels=0;
// A replacement tint gets a new image ID. The old ID's three possible copies
// cannot be reused. Drop ownership now and release at the normal batch boundary.
function retireTroopTintCopies(img,evicted){
 img.paintedTintRetired=true;
 const id=TROOP_TEXTURE_IDS.get(img);
 if(!id)return;
 const prefix=id+'/0/0/'+img.width+'/'+img.height+'/';
 for(const suffix of ['1/true','0.5/true','0.5/false']){
  const key=prefix+suffix,copy=TROOP_TEXTURE_LRU.get(key);
  if(!copy)continue;
  TROOP_TEXTURE_LRU.delete(key);troopTexturePixels-=copy.width*copy.height;
  if(evicted&&typeof GRAPHICS_TRACE!=="undefined"){
   GRAPHICS_TRACE.frame.cropEvictions++;
   GRAPHICS_TRACE.frame.cropParentEvictions++;
  }
  if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(copy);
 }
}
function troopFrameTexture(art,mirror=false,lod=1){
 // Chromium filters reflected transforms differently from a reflected source.
 // Keep baked facing copies inside the existing bounded crop cache.
 const trace=typeof unitTrace!=='undefined'&&unitTrace;
 const img=art?.img,f=art?.f;
 if(!img||!f||typeof img!=='object'||img.paintedTintRetired)return null;
 const {x,y,w,h}=f,ratio=lod===.5?.5:1;
 if(!mirror&&ratio===1&&img.paintedSourceFrame&&x===0&&y===0&&img.width===w&&img.height===h)return img;
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0||w*h>TROOP_TEXTURE_PIXEL_LIMIT)return null;
 const dw=Math.max(1,Math.round(w*ratio)),dh=Math.max(1,Math.round(h*ratio));
 // A leased source changes on the next unit. Preserve the original prefilter,
 // but never key a persistent crop by that mutable image's identity.
 if(art.transient){
  if(trace&&trace.sourceKey)recordUnitDemand(unitCropKeys,unitTrace.sourceKey+'/'+ratio+'/'+mirror,dw*dh,'cropDemand','cropDemandPixels');
  return unitTintCrop(art,dw,dh,mirror);
 }
 let id=TROOP_TEXTURE_IDS.get(img);if(!id){id=++troopTextureSeq;TROOP_TEXTURE_IDS.set(img,id)}
 const key=id+'/'+x+'/'+y+'/'+w+'/'+h+'/'+ratio+'/'+mirror;
 if(trace){
  // Tint canvas identities change on re-creation. Count logical variants.
  const logical=unitTrace.sourceKey?unitTrace.sourceKey+'/'+ratio+'/'+mirror:key;
  recordUnitDemand(unitCropKeys,logical,dw*dh,'cropDemand','cropDemandPixels');
 }
 const hinted=typeof battleCacheHintActive==='function'&&battleCacheHintActive();
 let cv=TROOP_TEXTURE_LRU.get(key),prepared=false,accounted=false;
 if(cv){
  // Context acquisition on each soldier was unnecessary. Keep the original
  // Canvas2D context so an independently lost cached texture is still detected.
  let usable=false;
  try{const ctx=TROOP_TEXTURE_CONTEXTS.get(cv)||cv.getContext('2d');usable=!!ctx&&!ctx.isContextLost?.()}catch(_){}
  if(typeof separateBattleCachePolicy!=='undefined'&&separateBattleCachePolicy&&hintedBattleCaches.has(cv)!==hinted)usable=false;
  if(!usable){TROOP_TEXTURE_LRU.delete(key);troopTexturePixels-=cv.width*cv.height;if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(cv);cv=null}
 }
 if(cv){TROOP_TEXTURE_LRU.delete(key);TROOP_TEXTURE_LRU.set(key,cv);return cv}
 try{
  const canvasStart=trace?performance.now():0;
  cv=document.createElement('canvas');cv.width=dw;cv.height=dh;
  const ctx=hinted?hintedBattleContext(cv,'crop'):cv.getContext('2d');
  if(trace)trace.unitCanvasMs+=performance.now()-canvasStart;if(!ctx||ctx.isContextLost?.())return null;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(mirror){ctx.translate(dw,0);ctx.scale(-1,1)}
  const cropStart=trace?performance.now():0;
  ctx.drawImage(img,x,y,w,h,0,0,dw,dh);
  if(trace)trace.unitCropMs+=performance.now()-cropStart;
  if(ctx.isContextLost?.())return null;
  TROOP_TEXTURE_CONTEXTS.set(cv,ctx);
  if(typeof GRAPHICS_TRACE!=='undefined')GRAPHICS_TRACE.frame.crops++;
  TROOP_TEXTURE_LRU.set(key,cv);troopTexturePixels+=dw*dh;accounted=true;
  cv.addEventListener?.('contextlost',()=>{
   if(TROOP_TEXTURE_LRU.get(key)!==cv)return;
   TROOP_TEXTURE_LRU.delete(key);troopTexturePixels-=dw*dh;
   if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(cv);
  });
  if(typeof GRAPHICS_TRACE!=='undefined'){
   if(troopTexturePixels>TROOP_TEXTURE_PIXEL_LIMIT)GRAPHICS_TRACE.frame.cropPixelPressure++;
   if(TROOP_TEXTURE_LRU.size>TROOP_TEXTURE_ENTRY_LIMIT)GRAPHICS_TRACE.frame.cropEntryPressure++;
  }
  while(troopTexturePixels>TROOP_TEXTURE_PIXEL_LIMIT||TROOP_TEXTURE_LRU.size>TROOP_TEXTURE_ENTRY_LIMIT){
   const oldKey=TROOP_TEXTURE_LRU.keys().next().value,old=TROOP_TEXTURE_LRU.get(oldKey);
   TROOP_TEXTURE_LRU.delete(oldKey);troopTexturePixels-=old.width*old.height;
   if(typeof GRAPHICS_TRACE!=='undefined')GRAPHICS_TRACE.frame.cropEvictions++;
   if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(old);
  }
  prepared=true;return cv;
 }catch(_){return null}finally{
  if(cv&&!prepared){
   if(TROOP_TEXTURE_LRU.get(key)===cv){TROOP_TEXTURE_LRU.delete(key);if(accounted)troopTexturePixels-=dw*dh}
   if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(cv);
  }
 }
}
function drawPaintedTroop(g,art,x,y,scale,state,time,mirror=false,kind='',phase){
  const trace=typeof unitTrace!=='undefined'&&unitTrace;
  const f=art.f,walk=state===1,attack=state===2,work=state===3;
  const motion=art.animated?null:paintedSecondaryPose(kind,state,time,phase);
   // Render at identical size; only the cached *source* is reduced at far zoom.
   const physicalScale=Math.abs(scale)*(typeof DPR==='number'?DPR:1);
   const lod=typeof zm==='number'&&zm<=1&&physicalScale<=.55&&f.w>=48&&f.h>=48?.5:1;
  // Art width/height, feet anchor and image/team palette remain unchanged.
  // Scale the offset with visible body height rather than with the source sheet.
  const unitScale=Math.max(.25,Math.min(2.5,(art.referenceHeight||f.h)*scale/(PAINT_SECONDARY[kind]==='mounted'?60:46)));
  const bob=art.animated?0:motion?motion.dy*unitScale:walk?Math.abs(Math.sin(time*10))*1.1:work?Math.sin(time*6)*.5:Math.sin(time*2)*.2;
  // A baked reflection preserves the original high-quality sampling at
  // fractional positions. Secondary animated poses retain their transforms.
  if(!motion&&(art.animated||(!walk&&!attack))&&g.imageSmoothingEnabled===true&&g.imageSmoothingQuality==='high'){
   const frame=troopFrameTexture(art,mirror,lod);
   if(frame){
    const drawStart=trace?performance.now():0;
    g.drawImage(frame,x-(mirror?f.w-f.ax:f.ax)*scale,y-bob-f.ay*scale,f.w*scale,f.h*scale);
    if(trace)trace.unitDrawMs+=performance.now()-drawStart;
    return;
   }
   if(!mirror){
    const drawStart=trace?performance.now():0;
    g.drawImage(art.img,f.x,f.y,f.w,f.h,x-f.ax*scale,y-bob-f.ay*scale,f.w*scale,f.h*scale);
    if(trace)trace.unitDrawMs+=performance.now()-drawStart;
    return;
   }
  }
    g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.translate(x+(motion?motion.dx*unitScale:0),y-bob);
  if(mirror)g.scale(-1,1);
  if(motion){g.rotate(motion.turn);g.scale(motion.sx,motion.sy)}
  else if(walk&&!art.animated)g.rotate(Math.sin(time*10)*.018);
  else if(attack&&!art.animated)g.rotate(Math.sin(time*12)*.055);
  const frame=troopFrameTexture(art,false,lod);
  const drawStart=trace?performance.now():0;
  if(frame)g.drawImage(frame,-f.ax*scale,-f.ay*scale,f.w*scale,f.h*scale);
  else g.drawImage(art.img,f.x,f.y,f.w,f.h,-f.ax*scale,-f.ay*scale,f.w*scale,f.h*scale);
  if(trace)trace.unitDrawMs+=performance.now()-drawStart;
  g.restore();
}


// Shared by normal drawing and diagnostic-only ground-paint isolation.
function drawUnitGround(u,selectedUnits,sx,sy,z,r){
 X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(sx,sy+z,(r+3)*z,(r+3)*z/2,0,0,7);X.fill();
 if((selectedUnits?selectedUnits.has(u):S.sel.includes(u))){X.strokeStyle='#8cff3c';X.lineWidth=2.5;X.beginPath();X.ellipse(sx,sy+z,(r+10)*z,(r+10)*z/2,0,0,7);X.stroke();X.lineWidth=1}
}

// Temporary painted ship silhouettes are shared with the Galley. These clearly
// distinguish the two new combat roles without needing additional atlas memory.
// Purely visual; both solo and team-relative multiplayer renderers call this.
function drawNavalClassMark(ctx,kind,x,y,scale,time=0){
 if(kind!=='fire'&&kind!=='demo'&&kind!=='cgal')return;
 const z=Math.max(.3,Math.min(2.5,scale)),wave=Math.sin((Number.isFinite(time)?time:0)*8)*1.5*z;
 ctx.save();ctx.translate(x,y);ctx.lineWidth=Math.max(.8,z);
 if(kind==='fire'){
  ctx.fillStyle='#ff9832';ctx.strokeStyle='#512818';ctx.beginPath();
  ctx.moveTo(-7*z,-19*z);ctx.lineTo(-4*z,-31*z-wave);ctx.lineTo(0,-25*z);ctx.lineTo(3*z,-36*z+wave);ctx.lineTo(8*z,-19*z);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffe089';ctx.beginPath();ctx.moveTo(-2*z,-20*z);ctx.lineTo(2*z,-30*z);ctx.lineTo(4*z,-20*z);ctx.closePath();ctx.fill();
 }else if(kind==='cgal'){
  // Twin artillery barrels and gold accents distinguish the shared hull.
  ctx.fillStyle='#343a40';ctx.strokeStyle='#d8bd80';ctx.lineWidth=1*z;
  for(const x0 of [-6,5]){ctx.save();ctx.translate(x0*z,-22*z);ctx.fillRect(-3*z,-3*z,6*z,13*z);ctx.strokeRect(-3*z,-3*z,6*z,13*z);ctx.fillStyle='#7e8790';ctx.fillRect(-2*z,-4*z,4*z,3*z);ctx.restore()}
  ctx.fillStyle='#e5bf5b';ctx.fillRect(-10*z,-12*z,20*z,3*z);
 }else{
  ctx.fillStyle='#f5d267';ctx.strokeStyle='#612d20';ctx.beginPath();
  ctx.moveTo(0,-31*z);ctx.lineTo(8*z,-21*z);ctx.lineTo(0,-11*z);ctx.lineTo(-8*z,-21*z);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#812b1e';ctx.fillRect(-2*z,-26*z,4*z,9*z);ctx.fillRect(-2*z,-15*z,4*z,3*z);
 }
 ctx.restore();
}

/* Original interim Elite equipment accents for painted/fallback units.
 * Dedicated illustrated Elite sprites remain a separate unfinished art gate.
 * Only the owning team's completed technology enables these visual details. */
function drawEliteUniqueUnitMark(ctx,kind,team,x,y,scale,projectedElite,mirror=false,procedural=false){
 const researched=typeof eliteUniqueUnitAppearance==='function'?eliteUniqueUnitAppearance:typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade:null;
 if(!(projectedElite??researched?.(kind,team)))return false;
 const rankedFoot=kind==='hearth'||kind==='jomsviking'||kind==='blackwood'||kind==='ibirapema'||kind==='guecha'||kind==='templeGuard'||kind==='eagle'||kind==='champi'||kind==='fireLancer'||kind==='karambit'||kind==='varangian'||kind==='tk'||kind==='woad'||kind==='bers'||kind==='jan'||kind==='chuko'||kind==='saml'||kind==='ghulam'||kind==='genoa'||kind==='huskarl'||kind==='jaguar'||kind==='plumed'||kind==='kamayuk'||kind==='shotel'||kind==='gbeto'||kind==='rattan';
 const z=(rankedFoot||kind==='jarl'||kind==='kona'||kind==='bolas'||kind==='caravel'||kind==='turtle'||kind==='rocketCart'||kind==='genitour'||kind==='camelArcher'||kind==='mountedXbow'||kind==='orgun'||kind==='arambai'||kind==='wagon'||kind==='huszar'||kind==='tarkan'||kind==='boyar'||kind==='conq'||kind==='mamel'||kind==='steppe'||kind==='cata'||kind==='ele'||kind==='ballistaEle')?scale:Math.max(.45,Math.min(2.4,scale));
 ctx.save();ctx.translate(x,y);ctx.scale(z,z);
 ctx.lineCap='round';ctx.lineJoin='round';
 if(rankedFoot){
  // Fasten each accent at the near shoulder. Painted figures lean forward
  // while the smaller procedural infantry stand upright.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-5:kind==='woad'?-6:kind==='tk'?1:kind==='jan'||kind==='chuko'?-4:-8,procedural?-24:-30);
  ctx.strokeStyle='#392712';ctx.lineWidth=1;
  if(kind==='fireLancer'){
   pg(ctx,[[0,-7],[6,-14],[5,-19],[10,-15],[9,-9]],'#df3f22','#703519',.7);
   ctx.fillStyle='#ffce70';ctx.fillRect(1,-10,9,2);
  }else if(kind==='hearth'||kind==='jomsviking'||kind==='blackwood'||kind==='ibirapema'||kind==='guecha'||kind==='templeGuard'){
   pg(ctx,[[0,-2],[5,-5],[9,-2],[7,3],[2,4]],'#cba94e','#774d28',.7);
   ctx.strokeStyle='#efd581';ctx.beginPath();ctx.moveTo(2,-1);ctx.lineTo(7,1);ctx.stroke();
  }else if(kind==='eagle'){
   pg(ctx,[[0,0],[4,-9],[6,-14],[9,-8],[5,1]],'#cda546','#754720',.75);
   ctx.strokeStyle='#f0db91';ctx.beginPath();ctx.moveTo(2,-1);ctx.lineTo(6,-10);ctx.stroke();
  }else if(kind==='champi'){
   pg(ctx,[[0,0],[4,-3],[9,0],[5,4],[1,3]],'#d7a83d','#713d21',.7);
   ctx.fillStyle='#f5d586';ctx.fillRect(2,-1,5,1.2);
  }else if(kind==='karambit'){
   pg(ctx,[[0,0],[4,-3],[10,-1],[8,3],[4,1],[1,4]],'#da9432','#603e16',.8);
   pg(ctx,[[1,-9],[9,-9],[11,-12],[5,-11],[2,-14]],'#f3ce72','#713b22',.65);
  }else if(kind==='varangian'){
   // Gilt shield hoop and four folded sun rays around the iron boss.
   ctx.translate(-1.5,4.4);
   ctx.strokeStyle='#fac762';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(0,0,5.6,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<4;i++){
    pg(ctx,[[0,-1.4],[-1.8,-4.3],[1,-3.5],[1.4,-1]],'#ffe798','#613914',.45);
    ctx.rotate(Math.PI/2);
   }
  }else if(kind==='saml'){
   // Flared lacquer shoulder guard with gold lacing.
   for(let i=2;i>=0;i--){
    const w=4+i,y=i*3-3;
    ctx.fillStyle=i===0?teamColor(team):'#ab3027';
    ctx.beginPath();ctx.moveTo(-w+1,y);ctx.lineTo(w-1,y);
    ctx.lineTo(w,y+4);ctx.lineTo(-w,y+4);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffe28c';ctx.fillRect(-3,y+1,1.5,2);ctx.fillRect(1.5,y+1,1.5,2);
   }
  }else if(kind==='huskarl'){
   // Iron-bound round shield with a gilded raven wing on each side of the boss.
   ctx.translate(-1,5);
   ctx.fillStyle=teamColor(team);ctx.strokeStyle='#cedbe4';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.arc(0,0,6.5,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffdc77';ctx.strokeStyle='#412817';ctx.lineWidth=.7;
   ctx.beginPath();ctx.moveTo(-5,-3);ctx.lineTo(0,-1);ctx.lineTo(5,-3);
   ctx.lineTo(3,1);ctx.lineTo(0,4);ctx.lineTo(-3,1);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#eff7fc';ctx.beginPath();ctx.arc(0,0,2,0,Math.PI*2);ctx.fill();ctx.stroke();
  }else if(kind==='plumed'){
   // A fan of long jade feathers tied to the quiver with a gold clasp.
   for(let i=-1;i<=1;i++){
    const tip=-8+5*i,rise=i===0?-19:-13;
    ctx.fillStyle=i===0?'#2ce3b8':'#098f83';
    ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(tip-3,-6,tip,rise);
    ctx.quadraticCurveTo(tip+4,rise+2,0,1);ctx.fill();ctx.stroke();
   }
   ctx.fillStyle='#ffdb68';ctx.beginPath();ctx.arc(-1,1,2.8,0,Math.PI*2);ctx.fill();ctx.stroke();
  }else if(kind==='kamayuk'){
   // Woven checkerboard face and split red fringe under a bronze shield rim.
   ctx.translate(-1,4);
   ctx.fillStyle='#b42723';
   for(const left of [-5,-1,3])ctx.fillRect(left,5,2.5,5);
   ctx.fillStyle='#e2ac54';ctx.fillRect(-6,-7,12,14);ctx.strokeRect(-6,-7,12,14);
   for(let i=0;i<9;i++){
    ctx.fillStyle=i%2?'#372928':'#fff1b7';
    ctx.fillRect(-4.5+i%3*3,-5.25+Math.floor(i/3)*3.5,3,3.5);
   }
  }else if(kind==='rattan'){
   // Split bamboo quiver with a woven gold lattice and coloured fletching.
   ctx.rotate(-.36);
   for(const x of [-3,0,3]){
    ctx.fillStyle='#e8b96a';ctx.fillRect(x,-12,1,10);
    ctx.fillStyle=teamColor(team);ctx.fillRect(x-1,-13,3,4);
   }
   ctx.fillStyle='#714522';ctx.fillRect(-4,-5,9,14);ctx.strokeRect(-4,-5,9,14);
   ctx.strokeStyle='#ffdc84';ctx.beginPath();
   for(const y of [-5,1]){
    ctx.moveTo(-4,y);ctx.lineTo(5,y+6);ctx.moveTo(5,y);ctx.lineTo(-4,y+6);
   }
   ctx.stroke();
   ctx.fillStyle='#ffe193';ctx.fillRect(-5,-6,11,2);ctx.fillRect(-4,7,9,2);
  }else if(kind==='gbeto'){
   // Spare throwing blades strapped behind the near shoulder.
   for(const angle of [-.9,-.3]){
    ctx.save();ctx.rotate(angle);
    ctx.fillStyle='#ffda70';ctx.fillRect(-1,-7,2,13);
    ctx.fillStyle='#e6faff';ctx.beginPath();ctx.moveTo(-1,-6);
    ctx.lineTo(-5,-12);ctx.lineTo(0,-10);ctx.lineTo(3,-16);
    ctx.lineTo(3,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
   }
   ctx.fillStyle=teamColor(team);ctx.fillRect(-4,-1,7,5);ctx.strokeRect(-4,-1,7,5);
  }else if(kind==='shotel'){
   // A raised leather buckler with radiating brass studs and a bright centre.
   ctx.translate(-1,5);
   ctx.fillStyle='#542b21';ctx.strokeStyle='#ffcf62';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(0,0,6.5,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffd879';
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    ctx.fillRect(4.3*Math.cos(a)-.8,4.3*Math.sin(a)-.8,1.6,1.6);
   }
   ctx.fillStyle=teamColor(team);ctx.beginPath();ctx.arc(0,0,2.2,0,Math.PI*2);ctx.fill();ctx.stroke();
  }else if(kind==='jaguar'){
   // Spotted pelt with a jade collar and twin ivory fangs.
   ctx.fillStyle='#f6ae40';ctx.beginPath();ctx.moveTo(-6,1);
   ctx.quadraticCurveTo(-4,-9,4,-4);ctx.lineTo(6,4);ctx.lineTo(-5,6);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#432318';ctx.fillRect(-3,-2,2,2);ctx.fillRect(1,-3,2,2);ctx.fillRect(0,1,2,2);
   ctx.fillStyle='#2bc9ad';ctx.fillRect(-5,3,11,2);
   ctx.fillStyle='#fff5d4';
   for(const i of [-3,2]){
    ctx.beginPath();ctx.moveTo(i,5);ctx.lineTo(i+1,10);ctx.lineTo(i+3,5);
    ctx.closePath();ctx.fill();ctx.stroke();
   }
  }else if(kind==='genoa'){
   // White pavise with a vermilion cross and brass ridge.
   ctx.translate(-1,5);
   ctx.fillStyle='#ffefc2';ctx.beginPath();ctx.moveTo(-5,-7);ctx.lineTo(4,-7);
   ctx.lineTo(5,5);ctx.lineTo(0,8);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#ae2b23';ctx.fillRect(-1.5,-6.5,3,13);ctx.fillRect(-4,-3,8,3);
   ctx.fillStyle='#ffce6a';ctx.fillRect(-.5,-6,1,12);
  }else if(kind==='ghulam'){
   // Gilt rim and raised boss on the near shield.
   ctx.translate(0,5);
   for(const [r,color] of [[6,'#f2ba57'],[4.5,teamColor(team)],[2,'#ffe69b']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
   }
  }else if(kind==='jan'){
   // White cord and gold clasp across the gunner's shoulder.
   ctx.fillStyle='#f8e9cc';ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(0,-3);
   ctx.lineTo(7,9);ctx.lineTo(4,10);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffc852';ctx.beginPath();ctx.arc(-1,0,2.8,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle=teamColor(team);ctx.fillRect(-2,-1,2,2);
  }else if(kind==='chuko'){
   // Staggered lacquered shoulder plates with brass edging.
   for(let i=2;i>=0;i--){
    ctx.fillStyle=i===1?teamColor(team):'#a52620';
    ctx.fillRect(-4-i,i*2.5-2,8,3);
    ctx.fillStyle='#ffda77';ctx.fillRect(-4-i,i*2.5,8,1);
   }
  }else if(kind==='tk'){
   // Fluted gold pauldron with a dark lower rim.
   ctx.fillStyle='#e5ad47';ctx.beginPath();ctx.moveTo(-5,2);
   ctx.quadraticCurveTo(-3,-6,5,-1);ctx.lineTo(4,3);ctx.lineTo(-4,5);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.strokeStyle='#fff3c6';ctx.beginPath();ctx.moveTo(-3,1);ctx.lineTo(3,0);ctx.stroke();
  }else if(kind==='woad'){
   // Two trailing ribbons held by a bronze cloak pin.
   ctx.fillStyle=teamColor(team);ctx.beginPath();ctx.moveTo(2,0);
   ctx.lineTo(-10,8);ctx.lineTo(-8,4);ctx.lineTo(-13,4);ctx.lineTo(-1,-2);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffda76';ctx.beginPath();ctx.arc(0,0,2.7,0,Math.PI*2);ctx.fill();ctx.stroke();
  }else{
   // A fur mantle edged with fang pendants and fastened by a garnet.
   ctx.fillStyle='#fff0cd';ctx.beginPath();ctx.moveTo(-5,-1);
   ctx.lineTo(-3,6);ctx.lineTo(-1,2);ctx.lineTo(1,7);ctx.lineTo(4,-2);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#9f271b';ctx.strokeStyle='#f9c768';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(0,0,2.8,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
 }else if(kind==='lbow'){
  ctx.fillStyle='#ccd6de';ctx.strokeStyle='#474e54';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(-6,-40);ctx.lineTo(0,-47);ctx.lineTo(6,-40);
  ctx.lineTo(5,-37);ctx.lineTo(-5,-37);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#d9b76f';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(15,-52);ctx.lineTo(26,-33);ctx.lineTo(15,-14);ctx.stroke();
  ctx.strokeStyle='#eee6d1';ctx.lineWidth=.8;ctx.beginPath();
  ctx.moveTo(15,-52);ctx.lineTo(15,-14);ctx.stroke();
  ctx.fillStyle='#a43c31';ctx.fillRect(-12,-33,4,15);
 }else if(kind==='mgd'){
  ctx.fillStyle='#dfb45e';ctx.strokeStyle='#583522';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(-7,-50);ctx.lineTo(0,-55);ctx.lineTo(7,-50);
  ctx.lineTo(5,-45);ctx.lineTo(-5,-45);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#a93635';ctx.beginPath();ctx.moveTo(-1,-56);
  ctx.lineTo(7,-65);ctx.lineTo(9,-54);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#dfb45e';ctx.lineWidth=2.5;ctx.beginPath();
  ctx.moveTo(-14,-22);ctx.lineTo(14,-22);ctx.stroke();
  ctx.fillStyle='#a93635';ctx.fillRect(-3,-25,6,6);
 }else if(kind==='mamel'){
  // Gilt saddle pendant on the camel's near flank.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-7:-10,procedural?-17:-24);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#462a17';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(5,-2);
  ctx.lineTo(0,7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#ffdb7f';ctx.lineWidth=1.5;ctx.beginPath();
  ctx.moveTo(-4,-1);ctx.lineTo(0,5);ctx.lineTo(3,0);ctx.stroke();
  ctx.fillStyle='#ffda77';ctx.fillRect(-1,7,2,3);
 }else if(kind==='cata'){
  // Match the painted Elite's team-colour saddlecloth and gilt star when
  // only a base sheet or the smaller procedural mount is available.
  if(mirror)ctx.scale(-1,1);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#412b1a';ctx.lineWidth=.9;
  if(procedural){
   ctx.beginPath();ctx.moveTo(-1,-46);ctx.quadraticCurveTo(-6,-52,-11,-45);
   ctx.quadraticCurveTo(-7,-55,0,-51);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#e2ae48';ctx.fillRect(-5,-47,8,2);
   ctx.fillStyle=teamColor(team);ctx.translate(-7,-15);ctx.scale(.68,.68);
  }else ctx.translate(-17,-21.5);
  ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(6,-3);ctx.lineTo(5,7);
  ctx.lineTo(-7,4);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='rgba(11,9,26,.33)';ctx.fill();
  ctx.lineWidth=1.1;ctx.strokeStyle='#e3b14e';ctx.stroke();
  ctx.fillStyle='#ffea9a';ctx.beginPath();ctx.moveTo(0,-3.5);ctx.lineTo(1,-.5);
  ctx.lineTo(4,.5);ctx.lineTo(1,1.5);ctx.lineTo(0,4.5);ctx.lineTo(-1,1.5);
  ctx.lineTo(-4,.5);ctx.lineTo(-1,-.5);ctx.closePath();ctx.fill();
 }else if(kind==='rocketCart'){
  if(mirror)ctx.scale(-1,1);
  ctx.translate(-2,-21);ctx.rotate(-.37);
  ctx.fillStyle='#edbd54';for(const x of [-8,7])ctx.fillRect(x,-11,2,23);
 }else if(kind==='genitour'){
  if(mirror)ctx.scale(-1,1);
  // Gilt shield rim and a split indigo pennant on the saddle.
  ctx.strokeStyle='#ffda76';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(-6.7,-28.7,5.4,0,Math.PI*2);ctx.stroke();
  pg(ctx,[[-10,-20],[-3,-19],[-5,-9],[-8,-13],[-12,-10]],'#314379','#efc465',.9);
  pg(ctx,[[-5,-41],[2,-42],[-4,-48],[-3,-44],[-9,-46]],'#ebad42','#623627',.6);
 }else if(kind==='camelArcher'){
  if(mirror)ctx.scale(-1,1);
  pg(ctx,[[-10,-20],[4,-20],[3,-13],[-3,-9],[-9,-13]],'#135961','#f2c168',1);
  pg(ctx,[[-6,-16],[-3,-19],[0,-16],[-3,-12]],'#ffe49d','#754321',.6);
  pg(ctx,[[-6,-39],[3,-39],[5,-42],[-5,-42]],'#efb449','#583820',.7);
 }else if(kind==='jarl'||kind==='kona'||kind==='bolas'){
  ctx.translate(-2,-20);ctx.fillStyle='#d9b16d';ctx.fillRect(-7,-3,14,3);
  ctx.fillStyle='#864830';ctx.fillRect(-6,0,12,2);
  ctx.beginPath();ctx.arc(0,-4,2.5,0,7);ctx.fillStyle='#f4d38a';ctx.fill();
 }else if(kind==='mountedXbow'){
  // Brass-bound lamellar barding and a forked red helmet pennant.
  if(mirror)ctx.scale(-1,1);
  pg(ctx,[[-2,-44],[-8,-48],[-14,-47],[-10,-45],[-15,-42],[-8,-43],[-2,-41]],'#cb4231','#452421',.8);
  pg(ctx,[[-6,-42],[4,-42],[2,-45],[-4,-45]],'#f6cb60','#392712',.7);
  for(let i=0;i<3;i++){
   const x=6+i*2;
   pg(ctx,[[x,-20],[x+4,-19],[x+5,-13],[x+2,-10],[x,-13]],i===1?'#536478':'#8397ac','#f2bd54',.8);
  }
 }else if(kind==='steppe'){
  // Gilt helmet and a split horsehair plume, anchored to the rider's head.
  if(mirror)ctx.scale(-1,1);
  if(procedural)ctx.translate(-1,16);
  ctx.strokeStyle='#432814';ctx.lineWidth=.85;
  ctx.fillStyle='#b82c29';
  ctx.beginPath();ctx.moveTo(-1,-58);ctx.lineTo(-4,-61);ctx.lineTo(-9,-61);
  ctx.lineTo(-6,-64);ctx.lineTo(-10,-65);ctx.lineTo(-4,-66);
  ctx.lineTo(0,-63);ctx.lineTo(1,-58);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#dfaa43';
  ctx.beginPath();ctx.moveTo(-4,-54);ctx.lineTo(-3,-57);ctx.lineTo(0,-61);
  ctx.lineTo(3,-57);ctx.lineTo(4,-54);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffe6a1';ctx.fillRect(-1,-59,1.5,4);ctx.fillRect(-3.5,-55.5,7,1);
 }else if(kind==='conq'){
  // A split crimson sash and brass rosette below the rider's gun.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-5:-9,procedural?-28:-34);
  ctx.fillStyle='#c62e27';ctx.strokeStyle='#542316';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(1,-2);ctx.lineTo(-13,3);ctx.lineTo(-8,4);
  ctx.lineTo(-11,9);ctx.lineTo(2,3);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffdb72';ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=teamColor(team);ctx.fillRect(-1,-1,2,2);
 }else if(kind==='tarkan'){
  // Split saddle cloth with a stepped gold border and bronze medallion.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-8:-12,procedural?-21:-26);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#472b18';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(6,-3);ctx.lineTo(5,7);
  ctx.lineTo(0,4);ctx.lineTo(-6,9);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#ffda78';ctx.lineWidth=1.5;ctx.beginPath();
  ctx.moveTo(-5,5);ctx.lineTo(-1,1);ctx.lineTo(4,4);ctx.stroke();
  ctx.fillStyle='#ba6426';ctx.beginPath();ctx.arc(-1,-2,2.5,0,Math.PI*2);ctx.fill();ctx.stroke();
 }else if(kind==='orgun'){
  // Brass shield with a raised boss between the carriage wheels.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(0,procedural?-15:-21);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#ffda70';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(8,-4);ctx.lineTo(7,2);
  ctx.lineTo(0,7);ctx.lineTo(-7,2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff2b4';ctx.beginPath();ctx.arc(0,0,2.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffda70';ctx.fillRect(-15,-5,6,3);ctx.fillRect(9,-5,6,3);
 }else if(kind==='arambai'){
  // Fan of spare feathered darts in a saddle holster.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-10:-13,procedural?-18:-24);
  for(const angle of [-.95,-.62,-.29]){
   ctx.save();ctx.rotate(angle);ctx.fillStyle='#ffd471';ctx.fillRect(-1,-15,2,16);
   ctx.fillStyle='#fff2bc';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-2,-17);
   ctx.lineTo(0,-15);ctx.lineTo(2,-17);ctx.closePath();ctx.fill();ctx.restore();
  }
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#ffd471';ctx.lineWidth=1.5;
  ctx.fillRect(-5,-3,9,8);ctx.strokeRect(-5,-3,9,8);
 }else if(kind==='wagon'){
  // Brass edging, three hinged firing shutters and a team-coloured pennant.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(0,procedural?-23:-30);
  ctx.strokeStyle='#462518';ctx.lineWidth=1;
  ctx.fillStyle='#ffd97a';ctx.fillRect(-15,-6,30,3);
  for(const x of [-10,0,10]){
   ctx.fillRect(x-3,1,6,6);ctx.strokeRect(x-3,1,6,6);
  }
  ctx.fillRect(-13,-21,2,16);ctx.fillStyle=teamColor(team);
  ctx.beginPath();ctx.moveTo(-12,-21);ctx.lineTo(-25,-17);ctx.lineTo(-12,-13);
  ctx.closePath();ctx.fill();ctx.stroke();
 }else if(kind==='huszar'){
  // Scalloped saddle blanket with gold braid and a split tail.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?-8:-10,procedural?-17:-22);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#ffce59';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(-9,-3);ctx.lineTo(7,-3);ctx.lineTo(6,4);
  ctx.lineTo(2,9);ctx.lineTo(-2,5);ctx.lineTo(-6,9);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff5c9';ctx.fillRect(-5,0,9,2);
 }else if(kind==='boyar'){
  // Riveted steel lamellae hanging from the horse's breastplate.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?6:9,procedural?-20:-26);
  ctx.strokeStyle='#352614';ctx.lineWidth=1;
  for(let i=2;i>=0;i--){
   const y=i*3;
   ctx.fillStyle=i===0?teamColor(team):'#afc7d7';
   ctx.beginPath();ctx.moveTo(-6,y);ctx.lineTo(6,y);ctx.lineTo(4,y+4);
   ctx.lineTo(0,y+6);ctx.lineTo(-5,y+4);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffe394';ctx.fillRect(-4,y+1,2,2);ctx.fillRect(2,y+1,2,2);
  }
 }else if(kind==='ballistaEle'){
  // Three gold-edged pennants hang below the bolt thrower.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?0:-11,procedural?-30:-26);
  if(procedural)ctx.scale(1.25,1.25);
  ctx.strokeStyle='#452816';ctx.lineWidth=1.5;
  for(const x of [-7,0,7]){
   const h=x===0?13:9;
   ctx.fillStyle='#f5ca6b';ctx.beginPath();ctx.moveTo(x-3.5,0);ctx.lineTo(x+3.5,0);
   ctx.lineTo(x+3,h-3);ctx.lineTo(x,h);ctx.lineTo(x-3,h-3);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle=teamColor(team);ctx.fillRect(x-2,1,4,h-4);
  }
 }else if(kind==='ele'){
  // Gilt scalloped saddlecloth and lozenge below the howdah.
  if(mirror)ctx.scale(-1,1);
  ctx.translate(procedural?0:-11,procedural?-30:-26);
  if(procedural)ctx.scale(1.25,1.25);
  ctx.fillStyle=teamColor(team);ctx.strokeStyle='#422312';ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(9,0);ctx.lineTo(8,7);
  ctx.lineTo(5,10);ctx.lineTo(3,8);ctx.lineTo(0,12);ctx.lineTo(-3,8);
  ctx.lineTo(-5,10);ctx.lineTo(-8,7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#f7c568';ctx.lineWidth=1.4;ctx.stroke();
  ctx.fillStyle='#ffdf86';ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(4,5);
  ctx.lineTo(0,9);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#812733';ctx.fillRect(-1.5,3.5,3,3);
 }else if(kind==='caravel'||kind==='turtle'){
  // Keep the painted hull and animated sail. Anchor rank fittings to the keel.
  if(mirror)ctx.scale(-1,1);
  ctx.strokeStyle='#3d2617';ctx.lineWidth=1.4;
  if(kind==='caravel'){
   // Swallowtail standard at the stern, with a gilt hoist and diamond.
   ctx.translate(procedural?-15:-19,procedural?-22:-31);
   ctx.fillStyle='#ffdc83';ctx.fillRect(-1,-5,2,18);
   ctx.fillStyle=teamColor(team);ctx.beginPath();ctx.moveTo(0,-5);
   ctx.lineTo(-14,-6);ctx.lineTo(-10,-1);ctx.lineTo(-14,4);
   ctx.lineTo(0,5);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffe18e';ctx.beginPath();ctx.moveTo(-5,-4);ctx.lineTo(-2,0);
   ctx.lineTo(-5,3);ctx.lineTo(-8,0);ctx.closePath();ctx.fill();
  }else{
   // Gilded overlapping plates across the armoured roof.
   ctx.translate(0,procedural?-21:-24);
   for(const dx of [-9,0,9]){
    ctx.fillStyle='#eac16b';ctx.beginPath();ctx.moveTo(dx-5,-4);
    ctx.lineTo(dx+5,-4);ctx.lineTo(dx+4,2);ctx.lineTo(dx,5);
    ctx.lineTo(dx-4,2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=teamColor(team);ctx.fillRect(dx-2,-2,4,4);
   }
  }
 }else if(kind==='batele'){
  ctx.fillStyle='#8d6845';ctx.strokeStyle='#402f22';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(-12,-24);ctx.lineTo(12,-24);ctx.lineTo(9,-15);
  ctx.lineTo(-9,-15);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#e2be75';
  for(const stud of [-7,0,7])ctx.fillRect(stud-1,-22,2,5);
 }else if(kind==='camel'){
  ctx.fillStyle='#caa95d';ctx.strokeStyle='#49301f';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(-15,-21);ctx.lineTo(9,-21);ctx.lineTo(7,-11);
  ctx.lineTo(-9,-9);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#f8dfa0';ctx.beginPath();ctx.moveTo(-12,-17);ctx.lineTo(6,-17);ctx.stroke();
 }else if(kind==='axe'){
  // Temporary original Frankish Elite equipment, not a dedicated painted atlas.
  ctx.fillStyle='#d4d9df';ctx.strokeStyle='#4b5059';ctx.lineWidth=1.35;
  ctx.beginPath();ctx.moveTo(-7,-38);ctx.lineTo(-5,-45);ctx.lineTo(0,-48);
  ctx.lineTo(5,-45);ctx.lineTo(7,-38);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#b33a33';ctx.beginPath();ctx.moveTo(-1,-48);
  ctx.lineTo(4,-56);ctx.lineTo(7,-45);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#9b6d3a';ctx.lineWidth=2.1;
  ctx.beginPath();ctx.moveTo(15,-49);ctx.lineTo(16,-15);ctx.stroke();
  ctx.fillStyle='#e3bf70';ctx.strokeStyle='#57412d';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(15,-52);ctx.lineTo(25,-51);ctx.lineTo(27,-44);
  ctx.lineTo(23,-38);ctx.lineTo(18,-43);ctx.lineTo(15,-40);ctx.lineTo(12,-43);
  ctx.lineTo(7,-38);ctx.lineTo(5,-44);ctx.lineTo(7,-51);ctx.closePath();
  ctx.fill();ctx.stroke();
 }else{
  // Readable original interim Elite crest for every remaining unique-unit
  // tier; not a claim of dedicated hand-painted Elite sprite coverage.
  ctx.fillStyle='#efd087';ctx.strokeStyle='#4c3722';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(0,-54);ctx.lineTo(8,-48);ctx.lineTo(7,-40);
  ctx.lineTo(0,-36);ctx.lineTo(-7,-40);ctx.lineTo(-8,-48);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.fillStyle='#873b3b';ctx.fillRect(-4,-48,8,5);
  ctx.strokeStyle='#fff0bb';ctx.lineWidth=1.2;ctx.beginPath();
  ctx.moveTo(-3,-42);ctx.lineTo(0,-39);ctx.lineTo(3,-42);ctx.stroke();
 }
 ctx.restore();return true;
}

/* In-match troop drawing and researched equipment cues. */
// The painted villager's fifth work frame lands the stroke. Derive all
// fragments from pose time so pause, mirroring and replay need no particle state.
function drawWorkImpact(g,u,x,y,z,mirror,time,art){
 if(z<.8||!Number.isFinite(time))return;
 const hammer=art?.hammering,axe=art?.woodcutting,harvest=art?.harvesting;
 const phase=hammer?(time/.13%8-5)/2:(time/.13%8-4)/3;
 if(phase<0||phase>=1)return;
 const build=u.o==='b'||u.o==='rep',kind=build?'build':u.o==='g'&&!u.ret?u.ct:null;
 if(!build&&kind!=='w'&&kind!=='s'&&kind!=='g'&&!(kind==='f'&&u.tg?.fm))return;
 const wood=kind==='w',crop=kind==='f';
 g.save();
 g.translate(x+(mirror?-1:1)*(hammer?26:harvest?16:axe?31:33)*z,y-(hammer?5:harvest?5+phase*15:axe?Math.max(7,16-phase*24):3)*z);
 g.scale(mirror?-z:z,z);
 g.globalAlpha*=1-phase*phase;
 const lift=4*phase*(1-phase);
 if(build){
  g.fillStyle='#dec7a4';g.globalAlpha*=.6;
  g.beginPath();g.ellipse(3*phase,-5*phase,3+6*phase,2+4*phase,0,0,2*Math.PI);g.fill();
 }else{
  for(let i=-1;i<=1;i++){
   g.save();
   g.translate((i*10+2)*phase,-lift*(i===0?12:7)+phase*2);
   g.rotate(i+phase*(i+2)*2);
   g.fillStyle=wood?'#955023':crop?'#99722e':kind==='g'?'#ae691e':'#59616a';
   const w=wood?5:crop?4:3;
   g.fillRect(-w/2,-1,w,crop?1.5:2.5);
   g.fillStyle=wood?'#ffda95':crop?'#ffe47b':kind==='g'?'#ffde64':'#dce2e9';
   g.fillRect(-w/2,-1,w-1,1);
   g.restore();
  }
 }
 g.restore();
}
// Cargo stays outside team tint and sprite caches. Shapes distinguish resources at normal zoom.
const cargoColours={w:'#9a6b3a',f:'#e0554f',g:'#f2c14e',s:'#b0b8bf'};
function drawWorkerCargo(g,kind,x,y,z,detail,mirror,stride){
 const colour=cargoColours[kind];
 if(!colour)return;
 if(!detail||z<.8){g.fillStyle=colour;g.fillRect(x-4*z,y,8*z,6*z);return}
 g.save();
 g.translate(x+(mirror?5:-5)*z,y+(3-Math.abs(Math.sin(stride))*1.2)*z);
 g.scale(mirror?-z:z,z);
 g.fillStyle='#36261b';
 if(kind==='w'){
  // Bound logs with pale cut ends.
  g.fillRect(-6,-3,12,7);g.fillRect(-4,-5,9,3);
  g.fillStyle=colour;g.fillRect(-5,-2,10,2);g.fillRect(-5,1,10,2);g.fillRect(-3,-4,7,1);
  g.fillStyle='#efd198';g.fillRect(-5,-2,2,2);g.fillRect(-5,1,2,2);g.fillRect(-3,-4,2,1);
  g.fillStyle='#573818';g.fillRect(1,-4,1,8);
 }else if(kind==='f'){
  // Fruit above a woven basket.
  g.fillRect(-5,-2,10,5);g.fillRect(-4,3,8,1);
  g.fillStyle=colour;g.fillRect(-4,-4,3,3);g.fillRect(0,-3,4,2);
  g.fillStyle='#b4d86b';g.fillRect(-1,-5,3,2);
  g.fillStyle='#efbf70';g.fillRect(-5,-1,10,1);g.fillRect(-3,1,6,2);
 }else{
  const gold=kind==='g';
  g.beginPath();g.moveTo(-6,2);g.lineTo(-3,gold?-2:-5);g.lineTo(2,-3);
  g.lineTo(5,gold?0:-1);g.lineTo(5,3);g.lineTo(-3,4);g.closePath();
  g.fillStyle=colour;g.fill();g.strokeStyle=gold?'#684013':'#293140';g.lineWidth=1;g.stroke();
  g.fillStyle=gold?'#fff3a3':'#ecf1f4';g.fillRect(-3,-2,gold?5:2,2);
  g.fillStyle=gold?'#af6914':'#687788';g.fillRect(0,1,4,2);
 }
 g.restore();
}
function drawUnit(u,selectedUnits,screenPosition){const k=u.k,d=U[k],T=S.tech[u.t]||{},P=screenPosition||w2s(u.x,u.y),sx=P[0]+((gt-(u.hit||-9))<.15?Math.sin(gt*90)*1.5*zm:0),sy=P[1];
 if(perfUnitPass===3)return;
 // Ground-only has zero atlas lookup or sprite painting.
 if(perfUnitPass===2){drawUnitGround(u,selectedUnits,sx,sy,zm,d.r);return}
 const pose=unitVisualPose(u,S.t),heading=pose.heading,mirror=pose.walkDir!==2&&pose.walkDir!==6&&Math.cos(heading)-Math.sin(heading)<0;
const st=pose.state,workerMotion=k==='vil'&&(st===1||st===3);
// Use simulation time for fallback strides and swings. Position-based offsets
// can cancel the animation on a return trip, and wall time runs during pause.
const fr=workerMotion?(Math.floor(pose.time*(st===1?8:5))&(st===1?3:1)):
 st===1?((gt*8+u.x*3+u.y*2)|0)&3:st===2?(u.cd<.2?1:0):st===3?((gt*5)|0)&1:0,sz=USZ(k),z=zm;
const jianBroken=k==='jian'&&u.hp<45;
const shipRank=k==='fire'&&dragonShipActive(u.t)?3:k==='hulk'?hulkTier(u.t):k==='demo'&&demolitionLineActive(S.civ?.[u.t])?1+demolitionTier(u.t):k==='cgal'&&CANNON_GALLEON_CIVS.includes(S.civ?.[u.t])?1+cannonGalleonTier(u.t):Number(k==='longship'&&eliteLongshipActive(u.t));
const rankedHull=(k==='demo'||k==='cgal')?shipRank>1:!!shipRank;
const detail=typeof unitTrace!=='undefined'&&unitTrace?.unitParts?unitTrace:null;
let af=null,c=null;const tintScope=typeof beginUnitTintScope==='function'&&beginUnitTintScope();
try{
if(detail)unitMark(detail,'pose');
af=ASSET.n&&!pose.packed&&!rankedHull&&!jianBroken?unitAssetFrame(k,u.t,pose,!!(u.mercKipchak||(typeof eliteUniqueUnitAppearance==='function'?eliteUniqueUnitAppearance(k,u.t):eliteUniqueUnitUpgrade(k,u.t))),true,true):null;
// The base atlas has one still per action while the motion sheet is loading
// or unavailable. Let the procedural legs and tool animate in that case.
if(workerMotion&&!af?.animated)af=null;
if(detail)unitMark(detail,'lookup',true);
c=af?null:spr((pose.packed?'treb-packed':k)+'|'+u.t+'|'+st+'|'+fr+(shipRank?'|rank'+shipRank:'')+(jianBroken?'|broken':''),sz[0],sz[1],g=>{
 if(pose.packed)sgp(g,k,teamColor(u.t),st,fr,true);else paintUnit(g,k,teamColor(u.t),st,fr,shipRank||jianBroken);
});
if(st===1&&gq>0&&Math.random()<.04)emit('dust',u.x,u.y,1,{s:.5,vz:.4,l:.55,c:'#c9b080',r:2});
if(detail)unitMark(detail,'fallbackFx');
if(perfUnitPass!==1)drawUnitGround(u,selectedUnits,sx,sy,z,d.r);
if(detail)unitMark(detail,'ground');
/* Validated motion frames take priority; generate procedural art only if every atlas misses. */if(af?.painted){drawPaintedTroop(X,af,sx,sy,af.sc*z,st,pose.time,mirror,k,pose.phase)}else if(af){const f=af.f,sc=af.sc,yb=sy-(d.sh?Math.sin(gt*2+u.x)*1.5*z:0);const drawStart=unitTraceStart();X.drawImage(af.img,f.x,f.y,f.w,f.h,sx-f.ax*sc*z,yb-f.ay*sc*z,f.w*sc*z,f.h*sc*z);unitTraceEnd('unitDrawMs',drawStart)}else blit(c,sx,sy-(d.sh?Math.sin(gt*2+u.x)*1.5*z:0),sz[0],sz[1],mirror);
}finally{if(tintScope)endUnitTintScope()}
if(detail)unitMark(detail,'sprite',true);
if(!af?.painted)drawNavalClassMark(X,k,sx,sy,z,pose.time);if(u.redCliffs)drawRedCliffsMark(X,sx,sy-12*z,z);
if(!af?.elite)drawEliteUniqueUnitMark(X,k,u.t,sx,sy,z,u.mercKipchak,mirror,!af);
if(perfUnitPass===1)return;
/* At strategic zoom, preserve team readability with a tiny outlined ground marker. */
if(z<.8){const my=sy+z+1;X.fillStyle='#17130f';X.beginPath();X.moveTo(sx,my-3);X.lineTo(sx+3,my);X.lineTo(sx,my+3);X.lineTo(sx-3,my);X.closePath();X.fill();X.fillStyle=teamColor(u.t);X.beginPath();X.moveTo(sx,my-2);X.lineTo(sx+2,my);X.lineTo(sx,my+2);X.lineTo(sx-2,my);X.closePath();X.fill()}
/* Small equipment upgrades make researched elite ranks legible in the actual battlefield, not only in menus. */
if(!af?.painted){
 const T=S.tech[u.t]||{},metal='#d8c49a',gold='#f0c35e',edge='#3b2a17';
 const rank=k==='mil'?(T.champ?'champ':T.twohand?'twohand':T.longs?'long':T.man?'man':''):k==='spear'?(T.halb?'halb':T.pike?'pike':''):k==='xbow'&&T.arb?'arb':k==='skirm'&&T.elsk?'elsk':k==='scout'&&T.lcav?'lcav':k==='knight'&&T.cavl?'cavl':'';
 if(rank){
  X.save();X.translate(sx,sy);X.scale(z,z);X.lineCap='round';X.lineJoin='round';
  if(rank==='man'||rank==='long'||rank==='twohand'||rank==='champ'){
   const y=rank==='champ'?-28:rank==='twohand'?-27:rank==='long'?-25:-24;
   X.fillStyle=rank==='champ'?'#e6d5a3':rank==='twohand'?'#b9c4ce':rank==='long'?'#9da7b2':'#7d8792';X.strokeStyle=edge;X.lineWidth=1;
   X.beginPath();X.moveTo(-4.8,y-2);X.lineTo(-2.7,y-4);X.lineTo(2.7,y-4);X.lineTo(4.8,y-2);X.lineTo(4,y+3);X.lineTo(0,y+5);X.lineTo(-4,y+3);X.closePath();X.fill();X.stroke();
   X.strokeStyle=(rank==='long'||rank==='twohand'||rank==='champ')?gold:metal;X.lineWidth=rank==='champ'?1.8:1.35;X.beginPath();X.moveTo(-2.6,y-2);X.lineTo(2.6,y-2);X.moveTo(-2.3,y+1);X.lineTo(2.3,y+1);X.stroke();
   if(rank==='long'||rank==='twohand'||rank==='champ'){const tip=rank==='champ'?-42:rank==='twohand'?-39:-36;X.strokeStyle=rank==='champ'?'#f6d36c':gold;X.lineWidth=rank==='champ'?2.1:rank==='twohand'?1.8:1.5;X.beginPath();X.moveTo(5,-29);X.lineTo(9,tip);X.stroke();X.fillStyle=gold;X.beginPath();X.moveTo(9,tip);X.lineTo(7.6,tip+3.5);X.lineTo(10.4,tip+2);X.closePath();X.fill()}if(rank==='champ'){X.strokeStyle='#f6d36c';X.lineWidth=1.4;X.beginPath();X.moveTo(-4.5,y-5);X.lineTo(0,y-10);X.lineTo(4.5,y-5);X.stroke()}
  }else if(rank==='pike'||rank==='halb'){
   X.strokeStyle='#ba8d4a';X.lineWidth=1.5;X.beginPath();X.moveTo(6,-23);X.lineTo(7,rank==='halb'?-52:-48);X.stroke();
   X.fillStyle=rank==='halb'?gold:metal;X.strokeStyle=edge;X.lineWidth=.65;X.beginPath();X.moveTo(7,rank==='halb'?-59:-52);X.lineTo(rank==='halb'?2.8:4.8,rank==='halb'?-53:-47);X.lineTo(7,rank==='halb'?-50:-45);X.lineTo(rank==='halb'?11.2:9.2,rank==='halb'?-53:-47);X.closePath();X.fill();X.stroke();
   if(rank==='halb'){X.beginPath();X.moveTo(7,-54);X.lineTo(1.5,-56);X.lineTo(2.5,-51);X.lineTo(7,-52);X.closePath();X.fill();X.stroke();X.strokeStyle=gold;X.lineWidth=1;X.beginPath();X.moveTo(4,-30);X.lineTo(8,-30);X.stroke()}
   X.strokeStyle=gold;X.lineWidth=1.25;X.beginPath();X.moveTo(-4,-22);X.lineTo(0,-20);X.lineTo(4,-22);X.stroke()
  }else if(rank==='arb'){
   X.strokeStyle=metal;X.lineWidth=2;X.beginPath();X.moveTo(-7,-25);X.lineTo(7,-25);X.stroke();
   X.strokeStyle=gold;X.lineWidth=1.25;X.beginPath();X.moveTo(-7,-29);X.quadraticCurveTo(-3,-25,-7,-21);X.moveTo(7,-29);X.quadraticCurveTo(3,-25,7,-21);X.stroke();
   X.strokeStyle=edge;X.lineWidth=.8;X.beginPath();X.moveTo(0,-27);X.lineTo(0,-23);X.stroke()
  }else if(rank==='elsk'){
   X.fillStyle=gold;X.strokeStyle=edge;X.lineWidth=.65;for(const x of[-4.5,4.5]){X.beginPath();X.arc(x,-27,1.5,0,Math.PI*2);X.fill();X.stroke()}
   X.strokeStyle=metal;X.lineWidth=1.2;X.beginPath();X.moveTo(-3.5,-21);X.lineTo(3.5,-21);X.stroke()
  }else if(rank==='lcav'||rank==='cavl'){
   const riderY=-39;
   X.fillStyle=rank==='cavl'?gold:metal;X.strokeStyle=edge;X.lineWidth=.8;
   X.beginPath();X.moveTo(-3.8,riderY+1);X.lineTo(-3,riderY-2);X.lineTo(0,riderY-4);X.lineTo(3,riderY-2);X.lineTo(3.8,riderY+1);X.closePath();X.fill();X.stroke();
   X.strokeStyle=rank==='cavl'?gold:metal;X.lineWidth=rank==='cavl'?2.1:1.3;X.beginPath();X.moveTo(-9,-15);X.lineTo(9,-15);X.stroke();
   if(rank==='cavl'){X.strokeStyle=gold;X.lineWidth=1.6;X.beginPath();X.moveTo(-6,-18);X.lineTo(-3,-20);X.lineTo(3,-20);X.lineTo(6,-18);X.stroke()}
  }
  X.restore()
 }
 /* Blacksmith armour upgrades receive a small battlefield-visible cue. */
 {
  const T=S.tech[u.t]||{},inf=!!(T.armI&&INFARM.has(k)),arch=!!(T.armR&&ARCHARM.has(k)),cav=!!(T.armC&&CAVARM.has(k));
  if(inf||arch||cav){
   X.save();X.translate(sx,sy);X.scale(z,z);X.lineJoin='round';X.lineWidth=.75;
   if(inf){
    X.fillStyle='rgba(183,196,207,.88)';X.strokeStyle='#382d22';
    X.beginPath();X.moveTo(-5,-22);X.lineTo(-3,-25);X.lineTo(3,-25);X.lineTo(5,-22);X.lineTo(4,-15);X.lineTo(0,-13);X.lineTo(-4,-15);X.closePath();X.fill();X.stroke();
    X.strokeStyle='#f0c35e';X.lineWidth=.8;X.beginPath();X.moveTo(-3,-20);X.lineTo(3,-20);X.moveTo(-3,-17);X.lineTo(3,-17);X.stroke();
   }
   if(arch){
    X.fillStyle='rgba(176,190,202,.86)';X.strokeStyle='#382d22';
    for(const side of[-1,1]){X.beginPath();X.moveTo(side*2,-23);X.lineTo(side*6,-22);X.lineTo(side*7,-17);X.lineTo(side*3,-15);X.closePath();X.fill();X.stroke()}
    X.strokeStyle='#f0c35e';X.lineWidth=.8;X.beginPath();X.moveTo(-5,-17);X.lineTo(5,-17);X.stroke();
   }
  if(cav){
   /* Metallic flank plate and gold seam make researched barding visible at normal zoom. */
   X.fillStyle='rgba(198,207,216,.86)';X.strokeStyle='#382d22';X.lineWidth=.85;
   X.beginPath();X.moveTo(-11,-17);X.quadraticCurveTo(-6,-21,0,-19);X.quadraticCurveTo(7,-19,11,-16);X.lineTo(9,-10);X.quadraticCurveTo(0,-7,-9,-10);X.closePath();X.fill();X.stroke();
   X.strokeStyle='#f0c35e';X.lineWidth=.9;X.beginPath();X.moveTo(-7,-14);X.lineTo(-2,-12);X.lineTo(4,-12);X.lineTo(8,-14);X.stroke();
  }

   X.restore()
  }
 }
 if(u.sh&&T.navalHull){
  X.save();X.translate(sx,sy);X.scale(z,z);X.strokeStyle='#f0c35e';X.lineWidth=1.15;X.beginPath();X.moveTo(-9,-7);X.lineTo(-4,-5.5);X.lineTo(4,-5.5);X.lineTo(9,-7);X.stroke();X.fillStyle='#d8c49a';for(const x of[-6,0,6]){X.beginPath();X.arc(x,-7,0.75,0,Math.PI*2);X.fill()}X.restore()
 }
 if(T.siegeup&&['ram','mang','scor','treb','bomb'].includes(k)){
  X.save();X.translate(sx,sy);X.scale(z,z);X.strokeStyle='#f0c35e';X.lineWidth=1.4;X.strokeRect(-8,-15,16,4);X.fillStyle='#d8c49a';X.fillRect(-6,-15,2,2);X.fillRect(4,-15,2,2);X.restore()
 }
}
/* A small original rank crest identifies upgraded painted cavalry. */
if((k==='knight'&&T.pala)||(k==='scout'&&T.huss)){
 X.save();X.translate(sx,sy-(sz[1]-6)*z*.9-7*z);X.scale(z,z);
 X.fillStyle='#f0c35e';X.strokeStyle='#302315';X.lineWidth=1;
 X.beginPath();X.moveTo(0,-4);X.lineTo(3,0);X.lineTo(0,4);X.lineTo(-3,0);X.closePath();X.fill();X.stroke();X.restore();
}
if(k==='vil'&&st===3&&gq>0)drawWorkImpact(X,u,sx,sy,z,mirror,pose.time,af);
if(u.car>0&&u.ct&&(k!=='vil'||st!==3))drawWorkerCargo(X,u.ct,sx,sy-(sz[1]-16)*z*.55,z,k==='vil',mirror,st===1?pose.time*10:0);
if(detail)unitMark(detail,'marks');
// Only a single selection gets a bar. Group orders keep the field clear.
if(selectedUnits?selectedUnits.size!==1||!selectedUnits.has(u):S.sel.length!==1||S.sel[0]!==u)return;
const parts=detail?.unitParts;
const hpStart=parts?performance.now():0;
const mh=mhp(u);
if(parts)parts.maxHealth+=performance.now()-hpStart;
if(parts&&u.hp<mh)parts.damaged++;
if(typeof battleBitmaps!=='undefined'&&battleBitmaps?.barsOff&&bitmapWorldActive(battleBitmaps))return;
const barStart=parts?performance.now():0;
bar(sx-13*z,sy-(sz[1]-6)*z*.9,26*z,u.hp/mh,'#6e6');
if(parts){parts.barMs+=performance.now()-barStart;parts.bars++}
}
