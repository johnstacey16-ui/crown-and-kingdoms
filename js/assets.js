/* ===== ASSET MANAGER: optional sprite atlases; the procedural art above is always the fallback =====
Pack format (embed as a script element with id ck-assets and type application/json, or set window.CK_ASSETS before this script runs):
{atlases:[{id,src:'data:image/png;base64,...' or url,meta:{anims:{'<unit>/<state>/<team>':{dur:seconds,scale:1,dirs:[[frame,...] x8]  (or frames:[...] for one direction)}}}}]}
frame={x,y,w,h,ax,ay} (rectangle in the atlas; ax,ay = feet anchor inside the frame). states: idle, walk, attack, work. team: 0 blue, 1 red.
A missing, failed or malformed atlas simply leaves the unit on its procedural sprite. */
const ASSET={atl:{},n:0,hits:0,miss:0},STN=['idle','walk','attack','work'];
// Observation only. First atlas draw time is a synchronous decode/upload proxy,
// not a measurement of browser decode time or GPU memory.
const GRAPHICS_TRACE={frame:{},frames:[],next:0,sequence:0,atlases:new WeakSet(),atlasDraws:[]};
// Only visible unit draws with the performance HUD on. Keep keys outside
// the 120-frame history so it retains neither canvases nor demand sets.
let unitTrace=null;
const unitTintKeys=new Set(),unitCropKeys=new Set();
function unitTraceStart(){return unitTrace?performance.now():0}
function unitTraceEnd(field,start){
 if(unitTrace)unitTrace[field]+=performance.now()-start;
}
function recordUnitDemand(keys,key,pixels,countField,pixelField){
 if(keys.has(key))return;
 keys.add(key);
 unitTrace[countField]++;
 unitTrace[pixelField]+=pixels;
}
function resetGraphicsTraceFrame(){
 unitTintKeys.clear();unitCropKeys.clear();
 GRAPHICS_TRACE.frame={
  sourceLookups:0,sourceSaved:0,cleanupMs:0,warmMs:0,rawHits:0,unitReadMs:0,unitTintMs:0,unitCanvasMs:0,unitCropMs:0,unitDrawMs:0,unitWriteMs:0,
  tintDemand:0,tintDemandPixels:0,cropDemand:0,cropDemandPixels:0,
  troopPoolPressure:0,globalTintPressure:0,cropEntryPressure:0,cropPixelPressure:0,cropParentEvictions:0,
  glFrames:0,glFallbacks:0,glPixels:0,glMs:0,tints:0,crops:0,readbackPixels:0,tintEvictions:0,cropEvictions:0,firstDrawMs:0,surfaceReleases:0,releasePixels:0,warmCreations:0,warmAttempts:0,predictCreations:0,predictAttempts:0,predictSkipped:0,predictClaims:0,predictDiscards:0,transientTints:0,transientSurfaces:0,transientResizes:0,transientPeakPixels:0,transientPixelHits:0,transientPixelPeakBytes:0,tintCapHits:0};
}
resetGraphicsTraceFrame();
function traceAtlasDraw(ctx,img,...args){
 if(GRAPHICS_TRACE.atlases.has(img)){ctx.drawImage(img,...args);return}
 const start=typeof performance!=='undefined'?performance.now():0;
 ctx.drawImage(img,...args);
 const ms=typeof performance!=='undefined'?performance.now()-start:0;
 GRAPHICS_TRACE.atlases.add(img);GRAPHICS_TRACE.frame.firstDrawMs+=ms;
 const atlas=Object.entries(ASSET.atl).find(([,a])=>a.img===img);
 GRAPHICS_TRACE.atlasDraws.push({atlas:atlas?.[0]||'external',ms});
 if(GRAPHICS_TRACE.atlasDraws.length>120)GRAPHICS_TRACE.atlasDraws.shift();
}
// Interim art aliases let new ship roles reuse all Galley poses and team tints.
const SHIP_ART_FALLBACK=Object.freeze({fire:'gal',demo:'gal',cgal:'gal'});
// Indexed on asset registration/replacement, not once for each rendered unit.
// Preserve atlas registration order and allow multiple candidates for a key:
// a malformed/empty animation may still fall through to the next sheet.
const ASSET_ANIM_INDEX=new Map();
function rebuildAssetAnimationIndex(){
 ASSET_ANIM_INDEX.clear();
 for(const id in ASSET.atl){
  const atlas=ASSET.atl[id];
  if(!atlas?.ok||!atlas.img||!atlas.meta?.anims)continue;
  for(const key in atlas.meta.anims){
   let candidates=ASSET_ANIM_INDEX.get(key);
   if(!candidates){candidates=[];ASSET_ANIM_INDEX.set(key,candidates)}
   // A late villager motion pack must supersede the single-frame base art.
   if(atlas.meta.motion&&(key.startsWith('vil/walk/')||key.startsWith('vil/work/')))candidates.unshift(atlas);
   else candidates.push(atlas);
  }
 }
 if(typeof queueRosterTintWarmup==='function'&&typeof S!=='undefined'&&S)queueRosterTintWarmup(S);
}

// Readiness only: probing must never create tints or sample image pixels.
// Require every declared direction/frame so partial external packs remain
// conservatively eligible for procedural warm-up.
function hasReadyAssetPose(kind,team,state){
 const key=(SHIP_ART_FALLBACK[kind]||kind)+'/'+STN[state]+'/'+team;
 return (ASSET_ANIM_INDEX.get(key)||[]).some(atlas=>{
  if(!atlas.ok||!atlas.img)return false;
  const animation=atlas.meta?.anims?.[key],lists=animation?.dirs||(animation?.frames?[animation.frames]:[]);
  return Array.isArray(lists)&&lists.length>0&&lists.every(frames=>Array.isArray(frames)&&frames.length>0&&frames.every(f=>f&&[f.x,f.y,f.w,f.h,f.ax,f.ay].every(Number.isFinite)&&f.w>0&&f.h>0));
 });
}

// Pure in-place RGBA kernel shared by native crops and external full sheets.
// Keep the thresholds, light arithmetic and Uint8ClampedArray rounding exact.
function tintPaintedPixels(p,color){
 const n=parseInt(color.slice(1),16),red=n>>16&255,green=n>>8&255,blue=n&255;
 for(let i=0;i<p.length;i+=4){
  const r=p[i],g=p[i+1],b=p[i+2];
  if(p[i+3]>8&&b-r>26&&b-g>8&&b>r*1.25){
   const light=Math.max(.25,Math.min(1.35,(r*.21+g*.52+b*.27)/110));
   p[i]=Math.min(255,red*light);
   p[i+1]=Math.min(255,green*light);
   p[i+2]=Math.min(255,blue*light);
  }
 }
 return p;
}
// Recolour only the painted blue cloth/heraldry, retaining its light and texture.
// The neutral stone, skin, steel, timber and terrain pixels remain unchanged.
function paintedTintFailure(cause){
 if(cause?.code==='CK_TEAM_TINT_UNAVAILABLE')return cause;
 const error=new Error('Team-colour artwork could not be prepared'+(cause?.message?': '+cause.message:'.'));
 error.code='CK_TEAM_TINT_UNAVAILABLE';return error;
}
function paintedTeamImage(atlas,team){
 if(!atlas.meta.painted||atlas.meta.neutral)return atlas.img;
 atlas.teams=atlas.teams||{};
 const color=teamColor(team),width=atlas.img.naturalWidth||atlas.img.width||atlas.meta.width,height=atlas.img.naturalHeight||atlas.img.height||atlas.meta.height;
 const prior=atlas.teams[team];
 if(prior){
  if(prior!==atlas.img&&prior.paintedTeamColor===color&&prior.paintedSourceImage===atlas.img&&prior.width===width&&prior.height===height&&healthyTeamFrame(prior))return prior;
  delete atlas.teams[team];if(prior!==atlas.img&&typeof retireGraphicsSurface==='function')retireGraphicsSurface(prior);
 }
 let canvas=null,prepared=false;
 try{
  const canvasStart=unitTraceStart();
  canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  unitTraceEnd('unitCanvasMs',canvasStart);if(!ctx||ctx.isContextLost?.())throw paintedTintFailure();
  const cropStart=unitTraceStart();
  traceAtlasDraw(ctx,atlas.img,0,0);
  unitTraceEnd('unitCropMs',cropStart);
  GRAPHICS_TRACE.frame.readbackPixels+=canvas.width*canvas.height;
  const readStart=unitTraceStart();
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  unitTraceEnd('unitReadMs',readStart);
  if(ctx.isContextLost?.())throw paintedTintFailure();
  const tintStart=unitTraceStart();
  tintPaintedPixels(pixels.data,color);
  unitTraceEnd('unitTintMs',tintStart);
  const writeStart=unitTraceStart();
  ctx.putImageData(pixels,0,0);
  unitTraceEnd('unitWriteMs',writeStart);
  if(ctx.isContextLost?.())throw paintedTintFailure();
  canvas.paintedAtlas=true;canvas.paintedTeam=team;canvas.paintedTeamColor=color;canvas.paintedSourceImage=atlas.img;
  GRAPHICS_TRACE.frame.tints++;
  canvas.addEventListener?.('contextlost',()=>{if(atlas.teams?.[team]===canvas){delete atlas.teams[team];if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas)}});
  TEAM_FRAME_CONTEXTS.set(canvas,ctx);atlas.teams[team]=canvas;prepared=true;return canvas;
 }catch(error){throw paintedTintFailure(error)}finally{
  if(canvas&&!prepared){if(atlas.teams[team]===canvas)delete atlas.teams[team];if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas)}
 }
}
// Bound tinted native frames and use a single CPU readback scratch; the cached
// Canvas2D images are GPU-eligible to avoid repeated Xbox software uploads.
const TEAM_FRAME_CACHE={entries:new Map(),ids:new WeakMap(),next:1,pixels:0,limit:16*1024*1024,hits:0,creations:0,evictions:0,predictionClaims:0,predictionDiscards:0,scratch:null};
// Reserve separate native-tint working sets within the existing 64 MiB cap.
// Separate recency orders. Buildings have first claim on their reservation.
const TEAM_FRAME_GROUPS={
 troop:{entries:new Map(),predicted:new Map(),predictedPixels:0,pixels:0,limit:13*1024*1024,hits:0,creations:0,evictions:0},
 building:{entries:new Map(),predicted:new Map(),predictedPixels:0,pixels:0,limit:3*1024*1024,hits:0,creations:0,evictions:0}
};
// Loan only the unused part of a fully partitioned budget. Explicit lower
// quotas and background warmup plans retain their independent hard limits.
function troopTintCapacity(){
 const {troop,building}=TEAM_FRAME_GROUPS;
 const shared=troop.limit+building.limit===TEAM_FRAME_CACHE.limit;
 return Math.max(0,Math.min(shared?TEAM_FRAME_CACHE.limit:troop.limit,TEAM_FRAME_CACHE.limit-building.pixels));
}
function trimTeamFrames(group,limit){
 while(group.pixels>limit&&group.entries.size){
  const oldest=group.predicted.size?group.predicted.keys().next().value:group.entries.keys().next().value;
  removeTeamFrameEntry(oldest,group.entries.get(oldest),group,true);
 }
}
function markTeamFramePrediction(key,canvas){
 // Additional provenance only: the normal pool remains the byte-budget owner.
 // Call only for a newly created, retained prediction result.
 const group=TEAM_FRAME_GROUPS.troop;
 if(!canvas||TEAM_FRAME_CACHE.entries.get(key)!==canvas||group.entries.get(key)!==canvas||group.predicted.has(key))return false;
 group.predicted.set(key,canvas);group.predictedPixels+=canvas.width*canvas.height;return true;
}
function forgetTeamFramePrediction(key,canvas,group){
 if(group.predicted.get(key)!==canvas)return false;
 group.predicted.delete(key);group.predictedPixels-=canvas.width*canvas.height;return true;
}
function removeTeamFrameEntry(key,canvas,group,evicted=false){
 if(TEAM_FRAME_CACHE.entries.get(key)!==canvas)return;
 const predicted=forgetTeamFramePrediction(key,canvas,group);
 TEAM_FRAME_CACHE.entries.delete(key);group.entries.delete(key);
 const pixels=canvas.width*canvas.height;TEAM_FRAME_CACHE.pixels-=pixels;group.pixels-=pixels;
 if(evicted){
  TEAM_FRAME_CACHE.evictions++;group.evictions++;GRAPHICS_TRACE.frame.tintEvictions++;
  if(predicted){TEAM_FRAME_CACHE.predictionDiscards++;GRAPHICS_TRACE.frame.predictDiscards++}
 }
 retireTeamFrame(canvas,evicted);
}
function retireTeamFrame(canvas,evicted=false){
 if(typeof retireTroopTintCopies==='function')retireTroopTintCopies(canvas,evicted);
 if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas);
}
function clearTeamFrameCache(){
 if(UNIT_READ_MODE==='gpu')resetTroopGL();
 resetUnitReadTest();
 if(typeof clearUnitTintPixels==='function')clearUnitTintPixels();
 if(typeof clearTintWarmupSource==='function')clearTintWarmupSource();
 const images=[...TEAM_FRAME_CACHE.entries.values()];
 TEAM_FRAME_CACHE.entries.clear();TEAM_FRAME_CACHE.pixels=0;
 for(const group of Object.values(TEAM_FRAME_GROUPS)){group.entries.clear();group.predicted.clear();group.predictedPixels=0;group.pixels=0}
 for(const image of images)retireTeamFrame(image);
}
function teamFrameCacheKey(atlas,team,f,category,color){
 let id=TEAM_FRAME_CACHE.ids.get(atlas.img);
 if(!id){id=TEAM_FRAME_CACHE.next++;TEAM_FRAME_CACHE.ids.set(atlas.img,id)}
 return [category,id,team,color,f.x,f.y,f.w,f.h].join('/');
}
// Store the context alongside each cached image without retaining evicted
// surfaces. Every painted unit used to call getContext() on the same cached
// tint each frame; on Edge this browser call is avoidable in the hot path.
const TEAM_FRAME_CONTEXTS=new WeakMap();
function healthyTeamFrame(canvas){
 if(!canvas)return false;
 try{
  const ctx=TEAM_FRAME_CONTEXTS.get(canvas)||canvas.getContext('2d');
  if(!ctx||ctx.isContextLost?.())return false;
  TEAM_FRAME_CONTEXTS.set(canvas,ctx);return true;
 }catch(_){return false}
}
let teamFrameScratchContext=null;
function clearTeamFrameScratch(canvas=TEAM_FRAME_CACHE.scratch){
 if(TEAM_FRAME_CACHE.scratch!==canvas)return;
 TEAM_FRAME_CACHE.scratch=null;teamFrameScratchContext=null;
 if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas);
}
// Opt-in local performance fixture only. No setting is saved or networked.
// Probe one real miss per draw. Alternate an untouched first read with a
// one-pixel synchronisation probe, then repeat the same full read on clean
// pixels. Browser deferral, rasterisation and decode cannot be split by
// Canvas2D timers alone. Never use the diagnostic reads as game art.
const UNIT_READ_MODE=typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'
 ?new URLSearchParams(location.search).get('unitRead'):null;
function unitReadTestActive(){
 return unitTrace&&typeof perfTestMatch!=='undefined'&&perfTestMatch&&mode==='play'&&
  !(typeof window!=='undefined'&&window.CK_NET?.isRunning?.());
}
const UNIT_READ_TEST={samples:0,raw:new Map(),bytes:0,decode:new WeakMap(),
 windows:[{samples:[]},{samples:[]}]};
function resetUnitReadTest(){
 for(const group of UNIT_READ_TEST.windows){group.samples.length=0;group.mean=null}
 UNIT_READ_TEST.samples=0;UNIT_READ_TEST.raw.clear();UNIT_READ_TEST.bytes=0;
}
// Keep both controls visible between cache misses, even on a paused camera.
// Means describe one sampled miss, never the sum over all visible soldiers.
function recordReadSample(sample){
 const group=UNIT_READ_TEST.windows[Number(sample.sync)],list=group.samples;
 list.push(sample);
 if(list.length>16)list.shift();
 const mean={};
 for(const field of ['pixels','drawMs','syncMs','fullMs','repeatMs','controlMs']){
  mean[field]=list.reduce((sum,item)=>sum+item[field],0)/list.length;
 }
 group.mean=mean;
}
function probeUnitRead(ctx,f,drawMs,img){
 const sync=UNIT_READ_TEST.samples++%2===1;
 const sample={sync,drawMs,pixels:f.w*f.h,syncMs:0,decode:UNIT_READ_TEST.decode.get(img)||null};
 if(sync){
  const start=performance.now();
  ctx.getImageData(f.w>>1,f.h>>1,1,1);
  sample.syncMs=performance.now()-start;
 }
 const start=performance.now();
 const pixels=ctx.getImageData(0,0,f.w,f.h);
 sample.fullMs=performance.now()-start;
 const repeat=performance.now();
 ctx.getImageData(0,0,f.w,f.h);
 sample.repeatMs=performance.now()-repeat;
 // Dirty the same scratch surface without sampling a compressed atlas.
 // The original ImageData is already detached from canvas mutations.
 const write=performance.now();
 ctx.putImageData(pixels,0,0);
 sample.writeMs=performance.now()-write;
 const control=performance.now();
 ctx.getImageData(0,0,f.w,f.h);
 sample.controlMs=performance.now()-control;
 recordReadSample(sample);
 unitTrace.readProbe=sample;
 unitTrace.unitReadMs+=sample.syncMs+sample.fullMs;
 return pixels;
}
// Reuse unmodified source bytes across palettes. Limit the experiment to
// at most 4 MiB and 32 rectangles, keyed by atlas identity and original coordinates.
function unitSourceLimit(){
 if(UNIT_READ_MODE==='gpu')return 0;
 return typeof TROOP_TEXTURE_PIXEL_LIMIT==='number'
  ?24*1024*1024-4*TROOP_TEXTURE_PIXEL_LIMIT:4*1024*1024;
}
function cachedUnitSource(atlas,f){
 const q=UNIT_READ_TEST,key=teamFrameCacheKey(atlas,0,f,'raw','');
 unitTrace.sourceLookups++;
 const data=q.raw.get(key);
 if(data){
  q.raw.delete(key);q.raw.set(key,data);
  let pixels;
  try{pixels=new ImageData(data.slice(),f.w,f.h)}
  catch(_){return readTeamFrameSource(atlas,f)}
  unitTrace.rawHits++;unitTrace.sourceSaved+=data.byteLength;
  return {img:atlas.img,x:f.x,y:f.y,w:f.w,h:f.h,pixels};
 }
 const source=readTeamFrameSource(atlas,f);
 const bytes=source?.pixels.data.byteLength,limit=unitSourceLimit();
 if(bytes&&bytes<=limit){
  let copy;
  try{copy=source.pixels.data.slice()}catch(_){return source}
  while(q.raw.size&&(q.bytes+bytes>limit||q.raw.size>=32)){
   const first=q.raw.keys().next().value;
   q.bytes-=q.raw.get(first).byteLength;q.raw.delete(first);
  }
  q.raw.set(key,copy);q.bytes+=bytes;
 }
 return source;
}
// Scoped by world identity, never serialized or shared with the other FPS fixture.
let battleBitmaps=null;
function closeBattleBitmaps(){
 const q=battleBitmaps;
 battleBitmaps=null;
 if(!q)return;
 for(const bitmap of q.images.values())bitmap.close();
 q.images.clear();
}
function beginBattleBitmaps(world){
 closeBattleBitmaps();
 // A bare ?hpBars=off also selects the bitmap baseline for this fixture.
 const barsOff=typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&
  new URLSearchParams(location.search).get('hpBars')==='off';
 if(UNIT_READ_MODE!=='bitmap'&&(UNIT_READ_MODE||!barsOff))return;
 battleBitmaps={world,barsOff,images:new Map(),bytes:0,status:'waiting',total:0};
}
function bitmapWorldActive(q){
 return q&&q.world===S&&perfTestMatch&&(mode==='pause'||mode==='play'||mode==='tree'||mode==='obj')&&
  !(typeof window!=='undefined'&&window.CK_NET?.isRunning?.());
}
// Called from the existing loading gate after the scoped image requests settle.
function waitingForBattleBitmaps(){
 const q=battleBitmaps;
 if(!q)return false;
 if(!bitmapWorldActive(q)){closeBattleBitmaps();return false}
 if(q.status==='loading'&&performance.now()-q.start>15000)q.status='fallback';
 if(q.status!=='waiting')return q.status==='loading';
 if(artScope.pending||artScope.fetching)return true;
 const kinds=new Set(q.world.us.map(u=>u.k));
 q.total=kinds.size;
 if(typeof createImageBitmap!=='function'){q.status='fallback';return false}
 q.status='loading';q.start=performance.now();
 const requested=new Set();
 Promise.all([...kinds].map(async kind=>{
  const atlas=ASSET.atl['painted-motion-'+kind],img=atlas?.img;
  if(!atlas?.ok||!img)return;
  if(requested.has(img)){q.total--;return}
  requested.add(img);
  let bitmap;
  try{
   bitmap=await createImageBitmap(img);
   if(q!==battleBitmaps||q.status!=='loading'||!bitmapWorldActive(q)||atlas.img!==img||
      bitmap.width!==img.naturalWidth||bitmap.height!==img.naturalHeight)return;
   q.images.set(img,bitmap);q.bytes+=bitmap.width*bitmap.height*4;
   bitmap=null;
  }catch(_){/* The original atlas remains available. */}
  finally{bitmap?.close()}
 })).then(()=>{
  if(q===battleBitmaps&&q.status==='loading')q.status=q.images.size===q.total?'ready':'fallback';
 });
 return true;
}
function bitmapSummary(){
 const q=battleBitmaps;
 return q?{status:q.status,count:q.images.size,total:q.total,bytes:q.bytes}:null;
}
function drawBattleSource(ctx,img,f){
 const q=battleBitmaps,bitmap=q?.images.get(img);
 if(bitmap&&bitmapWorldActive(q)){
  try{
   traceAtlasDraw(ctx,bitmap,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
   return;
  }catch(_){
   q.images.delete(img);q.bytes-=bitmap.width*bitmap.height*4;
   bitmap.close();q.status='fallback';
  }
 }
 traceAtlasDraw(ctx,img,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
}
function readTeamFrameSource(atlas,f,uploadOnly=false){
 let scratch=TEAM_FRAME_CACHE.scratch,complete=false;
 try{
 if(teamFrameScratchContext?.isContextLost?.()){
  clearTeamFrameScratch(scratch);scratch=null;
 }
 const canvasStart=unitTraceStart();
 scratch=scratch||(TEAM_FRAME_CACHE.scratch=document.createElement('canvas'));
 // Assigning the same size destroys canvas contents/state too; resize only
 // when necessary, otherwise clear old alpha before reading the next crop.
 const resized=scratch.width!==f.w||scratch.height!==f.h;
 if(scratch.width!==f.w)scratch.width=f.w;if(scratch.height!==f.h)scratch.height=f.h;
 const read=teamFrameScratchContext||(teamFrameScratchContext=scratch.getContext('2d',{willReadFrequently:true}));
 unitTraceEnd('unitCanvasMs',canvasStart);
 if(!read||read.isContextLost?.())return null;
 if(!resized)read.clearRect(0,0,f.w,f.h);
 const cropStart=unitTraceStart();
 drawBattleSource(read,atlas.img,f);
 const drawMs=unitTrace?performance.now()-cropStart:0;
 if(unitTrace)unitTrace.unitCropMs+=drawMs;
 if(uploadOnly){if(read.isContextLost?.())return null;complete=true;return scratch}
 GRAPHICS_TRACE.frame.readbackPixels+=f.w*f.h;
 let pixels;
 if(UNIT_READ_MODE==='probe'&&unitReadTestActive()&&!unitTrace.readProbe){
  pixels=probeUnitRead(read,f,drawMs,atlas.img);
 }else{
  const readStart=unitTraceStart();
  pixels=read.getImageData(0,0,f.w,f.h);
  if(unitTrace){
   const elapsed=performance.now()-readStart;
   unitTrace.unitReadMs+=elapsed;
   if(typeof perfTestMatch!=='undefined'&&perfTestMatch&&typeof recordBattleSourceRead==='function')
    recordBattleSourceRead(atlas.img,f,elapsed);
  }
 }
 if(read.isContextLost?.())return null;
 complete=true;
 return {img:atlas.img,x:f.x,y:f.y,w:f.w,h:f.h,pixels};
 }finally{if(!complete)clearTeamFrameScratch(scratch)}
}
function paintedTeamFrame(atlas,team,f,kind,sourceProvider,allowTransient=false){
 if(!atlas.meta.painted||atlas.meta.neutral)return {img:atlas.img,f};
 // All integer-coordinate painted frames use a small cached crop, not a full
 // multi-megapixel team-tinted sheet. Fractional external packs keep fallback.
 if(![f.x,f.y,f.w,f.h].every(Number.isInteger))return {img:paintedTeamImage(atlas,team),f};
 const category=typeof kind==='string'&&kind.startsWith('bld_')?'building':'troop',group=TEAM_FRAME_GROUPS[category];
 const color=teamColor(team),key=teamFrameCacheKey(atlas,team,f,category,color),cache=TEAM_FRAME_CACHE.entries;
 if(unitTrace){
  unitTrace.sourceKey=key;
  recordUnitDemand(unitTintKeys,key,f.w*f.h,'tintDemand','tintDemandPixels');
 }
 let canvas=cache.get(key),overflow=false,prepared=false,accounted=false;
 const hinted=category==='troop'&&typeof battleCacheHintActive==='function'&&battleCacheHintActive();
 if(canvas&&(!healthyTeamFrame(canvas)||(typeof separateBattleCachePolicy!=='undefined'&&separateBattleCachePolicy&&hintedBattleCaches.has(canvas)!==hinted))){removeTeamFrameEntry(key,canvas,group);canvas=null}
 if(canvas){
  if(forgetTeamFramePrediction(key,canvas,group)){TEAM_FRAME_CACHE.predictionClaims++;GRAPHICS_TRACE.frame.predictClaims++}
  group.entries.delete(key);group.entries.set(key,canvas);TEAM_FRAME_CACHE.hits++;group.hits++;
 }
 else try{
  overflow=allowTransient&&typeof unitTintOverflow==='function'&&unitTintOverflow();
  if(overflow)GRAPHICS_TRACE.frame.tintCapHits++;
  const held=overflow&&unitTintPixels(key);
  if(held){
   const image=writeUnitTintOverflow(held,f,team);
   if(image)return {img:image,f:{...f,x:0,y:0},transient:true};
   throw unitTintFailure();
  }
  let ctx;
  const gpu=UNIT_READ_MODE==='gpu'&&category==='troop'&&!overflow&&unitReadTestActive()
   ?tryTroopGL(atlas,f,team,color):null;
  if(gpu){canvas=gpu.canvas;ctx=gpu.ctx}
  else{
   const shared=typeof sourceProvider==='function'?sourceProvider(atlas,f):null;
   let source=shared;
   const reusable=source&&source.img===atlas.img&&source.x===f.x&&source.y===f.y&&source.w===f.w&&source.h===f.h&&
    source.original?.length===f.w*f.h*4&&source.pixels?.data?.length===source.original.length&&typeof source.pixels.data.set==='function';
   if(!reusable){
    const experiment=UNIT_READ_MODE==='reuse'&&unitReadTestActive()&&typeof ImageData==='function';
    source=experiment?cachedUnitSource(atlas,f):readTeamFrameSource(atlas,f);
   }
   if(!source)throw paintedTintFailure();
   const pixels=source.pixels;
   // Reset the working ImageData from immutable blue-source bytes before every
   // team. putImageData snapshots it; later palettes cannot contaminate a tint.
   if(reusable)pixels.data.set(source.original);
   const tintStart=unitTraceStart();
   tintPaintedPixels(pixels.data,color);
   unitTraceEnd('unitTintMs',tintStart);
   if(overflow){
    const image=writeUnitTintOverflow(pixels,f,team);
    if(image){
     if(!reusable)rememberUnitTintPixels(key,pixels);
     return {img:image,f:{...f,x:0,y:0},transient:true};
    }
    throw unitTintFailure();
   }
   const canvasStart=unitTraceStart();
   canvas=document.createElement('canvas');canvas.width=f.w;canvas.height=f.h;
   ctx=hinted?hintedBattleContext(canvas,'tint'):canvas.getContext('2d');
   unitTraceEnd('unitCanvasMs',canvasStart);if(!ctx||ctx.isContextLost?.())throw paintedTintFailure();
   const writeStart=unitTraceStart();
   ctx.putImageData(pixels,0,0);
   unitTraceEnd('unitWriteMs',writeStart);
   if(ctx.isContextLost?.())throw paintedTintFailure();
  }
  TEAM_FRAME_CONTEXTS.set(canvas,ctx);
  canvas.paintedAtlas=true;canvas.paintedTeam=team;
  canvas.paintedSourceFrame={x:f.x,y:f.y,w:f.w,h:f.h};TEAM_FRAME_CACHE.creations++;group.creations++;GRAPHICS_TRACE.frame.tints++;
  const count=f.w*f.h;
  canvas.addEventListener?.('contextlost',()=>removeTeamFrameEntry(key,canvas,group));
  const troop=category==='troop';
  const limit=troop?troopTintCapacity():Math.min(group.limit,TEAM_FRAME_CACHE.limit);
  if(troop){
   if(group.pixels+count>limit)GRAPHICS_TRACE.frame.troopPoolPressure++;
   if(TEAM_FRAME_CACHE.pixels+count>TEAM_FRAME_CACHE.limit)GRAPHICS_TRACE.frame.globalTintPressure++;
  }
  if(count<=limit){
   cache.set(key,canvas);group.entries.set(key,canvas);
   TEAM_FRAME_CACHE.pixels+=count;group.pixels+=count;accounted=true;
   // Trim buildings first so replacing one never recalls more than needed.
   trimTeamFrames(group,limit);
   if(!troop&&TEAM_FRAME_CACHE.pixels>TEAM_FRAME_CACHE.limit)
    trimTeamFrames(TEAM_FRAME_GROUPS.troop,troopTintCapacity());
  }
  prepared=true;
 }catch(error){if(overflow)throw unitTintFailure(error);throw paintedTintFailure(error)}finally{
  if(canvas&&!prepared){
   const globalOwner=cache.get(key)===canvas,poolOwner=group.entries.get(key)===canvas;
   if(globalOwner)cache.delete(key);if(poolOwner)group.entries.delete(key);
   forgetTeamFramePrediction(key,canvas,group);
   if(accounted){const count=canvas.width*canvas.height;if(globalOwner)TEAM_FRAME_CACHE.pixels-=count;if(poolOwner)group.pixels-=count}
   if(typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas);
  }
 }
 // Keep each animation's own foot anchor, including shared crops with distinct anchors.
 return {img:canvas,f:{...f,x:0,y:0}};
}
function regAtlas(id,img,meta){ASSET.atl[id]={img,meta,ok:true};ASSET.n=Object.values(ASSET.atl).filter(a=>a.ok).length;rebuildAssetAnimationIndex()}
function validAtlasMeta(meta,w,h){if(!meta||!meta.anims||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return false;let count=0;for(const key of Object.keys(meta.anims)){const an=meta.anims[key];if(!an||typeof an!=='object'||(an.referenceHeight!==undefined&&(!Number.isFinite(an.referenceHeight)||an.referenceHeight<=0))||(an.referenceWidth!==undefined&&(!Number.isFinite(an.referenceWidth)||an.referenceWidth<=0)))return false;const lists=Array.isArray(an.dirs)?an.dirs:[an.frames];if(!lists.length)return false;for(const list of lists){if(!Array.isArray(list)||!list.length)return false;for(const f of list){if(!f||![f.x,f.y,f.w,f.h,f.ax,f.ay].every(Number.isFinite)||f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>w+.01||f.y+f.h>h+.01)return false;count++}}}return count>0}
function loadAtlas(id,src,meta){const a={img:null,meta,ok:false};ASSET.atl[id]=a;rebuildAssetAnimationIndex();try{const im=new Image();im.onload=()=>{if(!validAtlasMeta(meta,im.naturalWidth||im.width,im.naturalHeight||im.height)){a.ok=false;a.img=null}else{a.img=im;a.ok=true}ASSET.n=Object.values(ASSET.atl).filter(q=>q.ok).length;rebuildAssetAnimationIndex()};im.onerror=()=>{a.ok=false;a.img=null;ASSET.n=Object.values(ASSET.atl).filter(q=>q.ok).length;rebuildAssetAnimationIndex()};im.src=src}catch(e){a.ok=false;a.img=null;ASSET.n=Object.values(ASSET.atl).filter(q=>q.ok).length;rebuildAssetAnimationIndex()}}
// Returned f samples img; sourceFrame retains canonical atlas coordinates.
// Both share the original dimensions and foot anchor.
// Research is supplied by the renderer's world, never inferred from the solo
// global while rendering a multiplayer projection. Missing Elite art falls back.
function unitAssetFrame(kind,team,pose,elite=false,predict=false,allowTransient=false){
 const frame=key=>assetFrame(key,team,pose.state||0,0,pose.time,pose.heading,pose.phase,predict,allowTransient);
 if((kind==='vil'||kind==='mil')&&pose.state===1){
  const dir=pose.walkDir;
  if(dir===2||dir===6){
   const vertical=frame(kind+(dir===2?'_south':'_north'));
   if(vertical){vertical.cardinalVertical=true;return vertical}
  }
  if(dir===0||dir===4){
   const side=frame(kind+'_east');
   if(side)return side;
  }
  if(dir===5||dir===7||((dir===undefined||dir===6)&&pose.away)){
   const rear=frame(kind+'_away');
   if(rear)return rear;
  }
 }
 if(kind==='vil'&&pose.state===3&&pose.hunting){
  const game=frame('vil_hunt');
  if(game){game.hunting=true;return game}
 }
 if(kind==='vil'&&pose.state===3&&pose.foraging){
  const basket=frame('vil_forage');
  if(basket){basket.foraging=true;return basket}
 }
 if(kind==='vil'&&pose.state===3&&pose.hammering){
  const hammer=frame('vil_build');
  if(hammer){hammer.hammering=true;return hammer}
 }
 if(kind==='vil'&&pose.state===3&&pose.harvesting){
  const crop=frame('vil_farm');
  if(crop){crop.harvesting=true;return crop}
 }
 if(kind==='vil'&&pose.state===3&&pose.woodcutting){
  const chop=frame('vil_wood');
  if(chop){chop.woodcutting=true;return chop}
 }
 if(elite){const art=frame(kind+'_elite');if(art){art.elite=true;return art}}
 return frame(kind);
}
function assetFrame(k,t,st,dir,time,heading,phase,predict=false,allowTransient=false){const key=(SHIP_ART_FALLBACK[k]||k)+'/'+STN[st]+'/'+t;for(const a of ASSET_ANIM_INDEX.get(key)||[]){if(!a.ok||!a.img||!a.meta?.anims)continue;const an=a.meta.anims[key];if(!an)continue;const index=an.dirs&&Number.isFinite(heading)?((Math.round(heading/(Math.PI*2)*an.dirs.length)%an.dirs.length)+an.dirs.length)%an.dirs.length:an.dirs?((dir%an.dirs.length)+an.dirs.length)%an.dirs.length:0;const dl=an.dirs?an.dirs[index]:an.frames;if(!dl||!dl.length)continue;const frameIndex=Number.isFinite(phase)?Math.min(dl.length-1,Math.floor(Math.max(0,Math.min(1,phase))*dl.length)):Math.floor(Math.max(0,Number.isFinite(time)?time:0)/(an.dur>0?an.dur:.12))%dl.length;const f=dl[frameIndex];if(f&&f.w>0&&f.h>0){
 ASSET.hits++;
 // One descriptor per visible soldier, without spreading two temporary objects.
 const painted=paintedTeamFrame(a,t,f,k,undefined,allowTransient);
 if(predict&&dl.length>1&&typeof queueTintPrediction==='function')queueTintPrediction(a,t,dl[(frameIndex+1)%dl.length],k,key,an);
 const frame={img:painted.img,f:painted.f,sourceFrame:f,sc:an.scale>0?an.scale:1,
  painted:!!a.meta.painted,animated:dl.length>1,referenceHeight:an.referenceHeight||f.h};
 if(an.referenceWidth)frame.referenceWidth=an.referenceWidth;
 if(painted.transient)frame.transient=true;
 return frame;
}}ASSET.miss++;return null}
// Keep the manifest in registration order. The service worker owns compressed
// offline files independently of the images held by the renderer.
const artScope={records:new Map(),fetching:true,world:null,screen:null,pending:0,network:null,active:0};
function matchArtKinds(world){
 const kinds=new Set(['king','vil','mil','scout','xbow','gal']);
 for(const id of world.civ){
  kinds.add(CIV[id]?.uu);
  for(const [building,b] of Object.entries(B)){
   if(b.onlyCiv!=null&&b.onlyCiv!==id||b.onlyCivs&&!b.onlyCivs.includes(id))continue;
   for(const k of regionalTrainables(building,id))kinds.add(k);
  }
  for(const k of ({15:['condottiero'],29:['footkonnik'],31:['kipchak'],36:['houfnice'],
   39:['camelscout','camel','shrivamsha'],40:['legionary']})[id]||[])kinds.add(k);
 }
 if(!world.civ.includes(40))kinds.delete('legionary');
 if(!world.civ.includes(15))kinds.delete('condottiero');
 // Restored, converted and scripted forces may be outside the training tree.
 for(const u of world.us||world.units||[])kinds.add(u.k||u.kind);
 if(world.m||typeof cmp!=='undefined'&&cmp)for(const k of 'knight arc spear skirm mon fish trn cog cart ram bomb treb mang scor'.split(' '))kinds.add(k);
 if(kinds.has('konnik'))kinds.add('footkonnik');
 if(kinds.has('mercKipchak'))kinds.add('kipchak');
 if(kinds.has('ratha')||kinds.has('rathaM')){kinds.add('ratha');kinds.add('rathaM')}
 return kinds;
}
function releaseArt(a){
 // The bitmap map owns a strong reference to both the image and its GPU copy.
 const q=battleBitmaps,bitmap=q?.images.get(a.img);
 if(bitmap){
  q.images.delete(a.img);
  q.bytes-=bitmap.width*bitmap.height*4;
  bitmap.close();
  // Pending conversions for other sheets must still be allowed to finish.
  if(q.status==='ready')q.status='fallback';
 }
 if(a.loading){artScope.pending--;if(a.img)artScope.active--}
 if(a.img){a.img.onload=a.img.onerror=null;a.img.removeAttribute?.('src')}
 a.img=null;a.loading=a.ok=a.wanted=false;
 if(a.terrain)PAINT.terrain=null;
}
function publishArt(){
 ASSET.n=Object.values(ASSET.atl).filter(a=>a.ok).length;
 rebuildAssetAnimationIndex();
}
function pumpArt(){
 for(const a of artScope.records.values()){
  if(artScope.active>=4)break;
  if(a.loading&&!a.img)requestArt(a);
 }
}
function requestArt(a){
 artScope.active++;
 const finish=ok=>{
  if(a.img!==image||!a.loading)return;
  image.onload=image.onerror=null;
  a.loading=false;artScope.pending--;artScope.active--;
  a.ok=ok&&(a.terrain||validAtlasMeta(a.meta,image.naturalWidth,image.naturalHeight));
  if(!a.ok)a.img=null;
  if(a.terrain){
   PAINT.terrain=a.img;clearTerrainChunks();clearTerrainBlend();clearProceduralSpriteCache();
  }
  if(!artScope.pending)publishArt();else pumpArt();
 };
 const image=a.img=new Image();
 image.onerror=()=>finish(false);
 image.onload=()=>{
  // Some browsers decline speculative decode under memory pressure.
  // A complete, validated image is still drawable in that case.
  if(image.decode&&UNIT_READ_MODE==='probe'){
   const start=performance.now();
   const done=ok=>{
    UNIT_READ_TEST.decode.set(image,{ok,ms:performance.now()-start});
    finish(ok||!!(image.complete&&image.naturalWidth>0));
   };
   image.decode().then(()=>done(true),()=>done(false));
  }else if(image.decode)image.decode().then(()=>finish(true),()=>finish(image.complete&&image.naturalWidth>0));
  else finish(true);
 };
 image.src=a.src;
}
function syncArtScope(){
 if(!artScope.records.size)return;
 if(mode==='title')artScope.network=null;
 const world=mode==='multiplayer'?artScope.network:
  ['play','pause','end','obj','tree'].includes(mode)&&S?.civ&&(mode!=='tree'||artScope.world===S)?S:null;
 const screen=ASSET.auditAll?'audit':mode==='title'?'title':
  mode==='civilizations'||mode==='tree'?'portraits':world?'world':'menu';
 if(artScope.world===world&&artScope.screen===screen)return;
 if(artScope.world&&artScope.world!==world)clearGraphicsSurfaces();
 artScope.world=world;artScope.screen=screen;
 if(world&&screen==='world'&&typeof releaseTitleCity==='function')releaseTitleCity();
 const kinds=world?matchArtKinds(world):new Set(['mil','knight','spear','arc','mang','vil']);
 for(const [id,a] of artScope.records){
  const unit=/^painted-(motion|elite)-(.+)$/.exec(id);
  const building=id.startsWith('painted-building-')?id.slice(17):id==='painted-mule-motion'?'mule':null;
  const definition=building&&world&&B[building];
  const permitted=!definition||world.civ.some(id=>
   (definition.onlyCiv==null||definition.onlyCiv===id)&&(!definition.onlyCivs||definition.onlyCivs.includes(id)))||
   world.bs?.some(b=>b.k===building);
  const want=screen==='audit'||(id==='menu-portraits'?screen==='portraits':
   unit?!!(world||screen==='title'&&unit[1]==='motion')&&kinds.has(unit[2]):!!world&&permitted);
  if(!want&&a.wanted)releaseArt(a);
  if(want&&!a.wanted){a.wanted=a.loading=true;artScope.pending++}
 }
 publishArt();pumpArt();
}
function loadAssetPack(p){
 if(!Array.isArray(p?.atlases))return;
 function register(id,a){
  const old=artScope.records.get(id);
  if(old)releaseArt(old);
  artScope.records.set(id,a);
  if(!a.terrain)ASSET.atl[id]=a;
 }
 if(p.terrain?.src)register('terrain',{terrain:true,src:p.terrain.src});
 for(const a of p.atlases)if(a?.id&&a.src&&a.meta)register(a.id,{src:a.src,meta:a.meta,img:null,ok:false});
 artScope.screen=null;
 syncArtScope();
}

// Local Series S experiment only. WebGL fills a native cache entry. The
// existing Canvas2D painter still owns every draw, anchor, filter and layer.
const TROOP_GL={state:'idle',renderer:null,reason:'',setupMs:0};
const TROOP_GL_VERTEX=`#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.0-1.0,0.0,1.0);
}`;
const TROOP_GL_FRAGMENT=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D src;
uniform highp usampler2D straight;
uniform highp usampler2D adjustments;
uniform ivec3 target;
uniform int team;
uniform int height;
out vec4 pixel;

int unpremul(int v,int a){
 return int(texelFetch(straight,ivec2(v,a),0).r);
}
int rounded(int product){
 int q=product/11000;
 int rem=product%11000;
 return min(255,q+int(rem>5500||(rem==5500&&(q&1)==1)));
}
// A few exact halves differ from the JS double-precision expression.
// Sorted sparse overrides contain only those exceptional input colours.
int correction(ivec3 c){
 uint key=uint(c.r*65536+c.g*256+c.b);
 int lo=0,hi=1023;
 for(int i=0;i<10;i++){
  int mid=(lo+hi)/2;
  uint item=texelFetch(adjustments,ivec2(mid,team),0).r;
  if((item>>8u)<key)lo=mid+1;else hi=mid;
 }
 uint item=texelFetch(adjustments,ivec2(lo,team),0).r;
 return (item>>8u)==key ? int(item&255u) : 0;
}
int delta(int bits){return (bits&3)==2 ? -1 : (bits&1);}
void main(){
 ivec2 pos=ivec2(int(gl_FragCoord.x),height-1-int(gl_FragCoord.y));
 ivec4 s=ivec4(texelFetch(src,pos,0)*255.0+0.5);
 if(s.a<=8){pixel=vec4(s)/255.0;return;}
 ivec3 c=ivec3(unpremul(s.r,s.a),unpremul(s.g,s.a),unpremul(s.b,s.a));
 if(c.b-c.r>26&&c.b-c.g>8&&4*c.b>5*c.r){
  int light=clamp(21*c.r+52*c.g+27*c.b,2750,14850);
  ivec3 v=target*light;
  ivec3 rgb=ivec3(rounded(v.r),rounded(v.g),rounded(v.b));
  if(any(equal(v%11000,ivec3(5500)))){
   int bits=correction(c);
   rgb+=ivec3(delta(bits),delta(bits>>2),delta(bits>>4));
  }
  s.rgb=(rgb*s.a+127)/255;
 }
 pixel=vec4(s)/255.0;
}`;

function troopPalette(color){
 const n=parseInt(color.slice(1),16);
 return [n>>16&255,n>>8&255,n&255];
}
function troopRoundingTable(colors){
 const table=new Uint32Array(1024*4).fill(0xffffffff);
 colors.forEach((color,team)=>{
  const channels=troopPalette(color),exceptions=new Map();
  for(const [index,k] of channels.entries()){
   // Only exact half-integers can disagree with integer nearest-even.
   for(let sum=2751;sum<14850&&k*sum<255*11000;sum++){
    if(k*sum%11000!==5500)continue;
    for(let r=0;r<=204&&21*r<=sum;r++){
     // 52*13 = 1 mod 27, so these are all integer solutions for g.
     for(let g=((sum-21*r)*13)%27;g<=246;g+=27){
      const b=(sum-21*r-52*g)/27;
      if(b>255||b-r<=26||b-g<=8||4*b<=5*r)continue;
      const q=Math.floor(k*sum/11000);
      const exact=tintPaintedPixels(new Uint8ClampedArray([r,g,b,255]),color)[index];
      const diff=exact-(q+(q&1));
      if(!diff)continue;
      const key=r*65536+g*256+b;
      exceptions.set(key,(exceptions.get(key)||0)|((diff>0?1:2)<<(2*index)));
     }
    }
   }
  }
  if(exceptions.size>=1024)throw Error('palette');
  let offset=team*1024;
  for(const [key,bits] of [...exceptions].sort((a,b)=>a[0]-b[0]))table[offset++]=key*256+bits;
 });
 return table;
}

function createTroopGL(){
 const surface=document.createElement('canvas');
 surface.width=512;surface.height=320;
 const gl=surface.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
 if(!gl||typeof gl.createProgram!=='function')throw Error('unavailable');
 const program=gl.createProgram(),textures=[];
 function dispose(){
  for(const t of textures)gl.deleteTexture(t);
  gl.deleteProgram(program);
  surface.width=surface.height=1;
 }
 try{
  for(const [type,code] of [[gl.VERTEX_SHADER,TROOP_GL_VERTEX],[gl.FRAGMENT_SHADER,TROOP_GL_FRAGMENT]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
  gl.useProgram(program);gl.disable(gl.DITHER);
  const uniform=name=>gl.getUniformLocation(program,name);
  const teamId=uniform('team'),target=uniform('target'),height=uniform('height');
  function texture(name,width,h,internal,format,type,data){
   const unit=textures.length,t=gl.createTexture();textures.push(t);
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texImage2D(gl.TEXTURE_2D,0,internal,width,h,0,format,type,data);
   gl.uniform1i(uniform(name),unit);
  }
  const palettes=TEAM_COLORS.slice(0,4);
  texture('src',512,320,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null);
  // Learn this browser's alpha conversion on synthetic pixels once. No
  // production atlas is read back by the shader path.
  const test=document.createElement('canvas');test.width=test.height=256;
  const cpu=test.getContext('2d',{willReadFrequently:true});
  const input=cpu.createImageData(256,256);
  for(let i=0;i<65536;i++){
   const x=i&255;
   input.data.set([x,(x*53)&255,(x*17+97)&255,i>>8],i*4);
  }
  cpu.putImageData(input,0,0);
  const original=cpu.getImageData(0,0,256,256);
  const straight=new Uint8Array(65536);
  for(let i=0;i<65536;i++){
   const a=i>>8;
   straight[a*256+Math.round((i&255)*a/255)]=original.data[i*4];
  }
  texture('straight',256,256,gl.R8UI,gl.RED_INTEGER,gl.UNSIGNED_BYTE,straight);
  texture('adjustments',1024,4,gl.R32UI,gl.RED_INTEGER,gl.UNSIGNED_INT,troopRoundingTable(palettes));
  gl.activeTexture(gl.TEXTURE0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  function paint(source,ctx,team){
   const w=source.width,h=source.height;
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.viewport(0,0,w,h);gl.uniform1i(height,h);gl.uniform1i(teamId,team);
   gl.uniform3iv(target,troopPalette(palettes[team]));
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('context');
   ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
  }
  const output=document.createElement('canvas');output.width=output.height=256;
  const out=output.getContext('2d');
  for(let t=0;t<palettes.length;t++){
   cpu.putImageData(input,0,0);out.clearRect(0,0,256,256);
   paint(test,out,t);
   const expected=cpu.createImageData(256,256);
   expected.data.set(original.data);tintPaintedPixels(expected.data,palettes[t]);
   cpu.putImageData(expected,0,0);
   const a=cpu.getImageData(0,0,256,256).data,b=out.getImageData(0,0,256,256).data;
   if(cpu.isContextLost?.()||out.isContextLost?.()||!a.some(Boolean)||!a.every((v,i)=>v===b[i]))throw Error('parity');
  }
  output.width=output.height=test.width=test.height=1;
  return {surface,paint,dispose,palettes};
 }catch(error){dispose();throw error}
}
function resetTroopGL(){
 const q=TROOP_GL;
 q.renderer?.dispose();q.renderer=null;q.state='idle';q.reason='';q.setupMs=0;
}
function tryTroopGL(atlas,f,team,color){
 const q=TROOP_GL,frame=GRAPHICS_TRACE.frame;
 if(q.state==='fallback'||f.w>512||f.h>320||!Number.isInteger(team)||team<0||team>3||
    typeof TEAM_COLORS==='undefined'||color!==TEAM_COLORS[team]){
  frame.glFallbacks++;return null;
 }
 let canvas;
 try{
  if(!q.renderer){
   const start=performance.now();
   try{q.renderer=createTroopGL();q.state='ready'}finally{q.setupMs=performance.now()-start}
  }
  if(color!==q.renderer.palettes[team])throw Error('palette');
  const start=performance.now();
  const source=readTeamFrameSource(atlas,f,true);
  if(!source)throw Error('source');
  canvas=document.createElement('canvas');canvas.width=f.w;canvas.height=f.h;
  const ctx=canvas.getContext('2d');
  if(!ctx||ctx.isContextLost?.())throw Error('target');
  q.renderer.paint(source,ctx,team);
  if(ctx.isContextLost?.())throw Error('target');
  frame.glFrames++;frame.glPixels+=f.w*f.h;frame.glMs+=performance.now()-start;
  return {canvas,ctx};
 }catch(error){
  if(canvas&&typeof retireGraphicsSurface==='function')retireGraphicsSurface(canvas);
  q.state='fallback';q.reason=String(error.message||'error').slice(0,20);
  q.renderer?.dispose();q.renderer=null;frame.glFallbacks++;
  return null;
 }
}
