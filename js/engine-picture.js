/* Xbox picture presets, frame-pacing governor and crisp HUD policy.
 * Loaded after engine-graphics-benchmark.js, before engine.js. */
// User-selectable, session-local Xbox Edge picture presets. Backing pixels
// change, but the HUD keeps native DPR for legible Xbox menus and controls.
// Neither the original graphics tier nor the save/command format is changed.
let selectedXboxPicturePreset=-1,adaptivePictureScale=.5;
const ADAPTIVE_WINDOW_MS=8000,ADAPTIVE_WARMUP_MS=1500;
let adaptiveRetryAt=0;
let adaptiveWindowStart=null,adaptiveSamples=[],adaptiveFastWindows=0;
function outsideGameLoopMs(frameInterval,previousLoop){return Number.isFinite(frameInterval)&&Number.isFinite(previousLoop)?Math.max(0,frameInterval-previousLoop):0}
function resetAdaptivePictureSampling(){adaptiveWindowStart=null;if(adaptiveSamples.length)adaptiveSamples=[];adaptiveFastWindows=0}
// Conservative frame-pacing governor for the Adaptive preset.
// Warm up for 1.5s after each window, and resize at most once every 8s.
function sampleAdaptivePicture(now,rafMs){
 if(selectedXboxPicturePreset!==3||mode!=='play'||!S||canvasBenchmark||perfFlatField||perfLayerMode||document.hidden){
  resetAdaptivePictureSampling();return;
 }
 if(!Number.isFinite(rafMs)||rafMs<1||rafMs>1000){resetAdaptivePictureSampling();return}
 if(adaptiveWindowStart===null){adaptiveWindowStart=now;return}
 const elapsed=now-adaptiveWindowStart;
 if(elapsed>=ADAPTIVE_WINDOW_MS){
  const median=canvasBenchmarkMedian(adaptiveSamples);
  if(median!==null&&adaptiveSamples.length>=16){
   const levels=[.5,.75],index=levels.indexOf(adaptivePictureScale);
   // A fast median can hide repeated missed refreshes. Use separate
   // thresholds and delay retries after a failed higher-resolution window.
   let late=0;
   for(const ms of adaptiveSamples)if(ms>25)late++;
   const fraction=late/adaptiveSamples.length;
   if(fraction>=.10&&index>0){
    adaptivePictureScale=levels[index-1];adaptiveFastWindows=0;
    adaptiveRetryAt=now+4*ADAPTIVE_WINDOW_MS;
   }
   else if(median<24&&fraction<=.02&&now>=adaptiveRetryAt&&index<levels.length-1){
    if(++adaptiveFastWindows>=2){adaptivePictureScale=levels[index+1];adaptiveFastWindows=0}
   }else adaptiveFastWindows=0;
   if(perfRenderScale!==adaptivePictureScale){perfRenderScale=adaptivePictureScale;perfFps=0;rs()}
  }else adaptiveFastWindows=0;
  adaptiveWindowStart=now;adaptiveSamples=[];return;
 }
 if(elapsed>=ADAPTIVE_WARMUP_MS&&adaptiveSamples.length<1000)adaptiveSamples.push(rafMs);
}

const CK_XBOX_PICTURE_PRESETS=[
 {name:'Original 100%',scale:1,sharp:0},
 {name:'Balanced 75%',scale:.75,sharp:1},
 {name:'Smooth 50%',scale:.5,sharp:1},
 {name:'Adaptive (experimental)',scale:.5,sharp:1,adaptive:true}
];
function currentXboxPicturePreset(){
 if(selectedXboxPicturePreset===3&&perfSharpHud&&[.5,.75].includes(perfRenderScale))return 3;
 return CK_XBOX_PICTURE_PRESETS.findIndex(p=>!p.adaptive&&p.scale===perfRenderScale&&p.sharp===perfSharpHud);
}
function setXboxPicturePreset(index){
 if(canvasBenchmark||mode!=='play'&&mode!=='pause')return false;
 const p=CK_XBOX_PICTURE_PRESETS[index];
 if(!p)return false;
 selectedXboxPicturePreset=index;
 adaptiveRetryAt=0;adaptivePictureScale=p.scale;resetAdaptivePictureSampling();
 perfRenderScale=p.scale;perfSharpHud=p.sharp;
 perfFlatField=0;perfLayerMode=0;
 perfFps=0;rs();return true;
}
function cycleXboxPicturePreset(step){
 const current=currentXboxPicturePreset();
 return setXboxPicturePreset(current<0?(step<0?0:1):(current+step+CK_XBOX_PICTURE_PRESETS.length)%CK_XBOX_PICTURE_PRESETS.length);
}

/* Reapply a session-only Xbox picture preset after full-screen menus, and
 * clear it when leaving the match. Keep drawing mode/resize order unchanged. */
function updateXboxPictureForFrame(){
 // Always start at native resolution. Only reapply an explicit menu choice.
if(mode==='play'||mode==='pause'){
 if(selectedXboxPicturePreset>=0&&!canvasBenchmark&&currentXboxPicturePreset()!==selectedXboxPicturePreset){
  const p=CK_XBOX_PICTURE_PRESETS[selectedXboxPicturePreset];
  perfRenderScale=p.adaptive?adaptivePictureScale:p.scale;perfSharpHud=p.sharp;rs();
 }
}else if(mode==='title'||mode==='end'||mode==='error'||mode==='multiplayer'){
 selectedXboxPicturePreset=-1;resetAdaptivePictureSampling();
}
}

/* World/HUD canvas selection belongs to picture presentation, not the fixed
 * simulation frame loop. Always restore the world context after UI rendering. */
function drawXboxHudOverlays(dt){
if(perfSharpHud&&perfRenderScale<1&&HUD_X&&hudCanvas&&(mode==='play'||mode==='pause')){
 // Full-resolution HUD is transparent on top of the lower-pixel battlefield.
 // Keep the original canvas/control coordinate system and guaranteed context
 // restoration even if an overlay renderer throws.
 X=HUD_X;X.setTransform(hudCanvas.width/CW,0,0,hudCanvas.height/CH,0,0);
 X.clearRect(0,0,CW,CH);
 try{drawGameOverlays(dt)}finally{X=WORLD_X}
}else drawGameOverlays(dt);
}

// Reset measurements between fixtures; never carry a prior battle's peak into
// a new 50/100/200-unit comparison. This changes no simulation or saved setting.
function resetGraphicsDiagnostics(){
 resetBattleTiming();
 if(typeof resetUnitReadTest==='function')resetUnitReadTest();
 perfFps=0;perfStepPeak=0;perfDrawPeak=0;perfStepCount=0;perfFogMs=0;
 perfFrameIntervalMs=0;perfGapMs=0;perfLoopMs=0;
 perfFlatField=0;perfLayerMode=0;perfObjectPass=0;perfUnitPass=0;
 if(typeof GRAPHICS_TRACE!=='undefined'){
  resetGraphicsTraceFrame();GRAPHICS_TRACE.frames=[];GRAPHICS_TRACE.next=0;
  GRAPHICS_TRACE.atlases=new WeakSet();GRAPHICS_TRACE.atlasDraws=[];
 }
}
// Known retained surfaces and preparation pixel buffers: excludes stores awaiting GC,
// driver copies and browser compositor allocations. RGBA bytes are estimates.
function graphicsSurfaceEstimate(){
 const surfaces=new Set(),add=c=>{if(c&&Number.isFinite(c.width)&&Number.isFinite(c.height))surfaces.add(c)};
 if(typeof cv!=='undefined')add(cv);
 if(typeof mmc!=='undefined')add(mmc);
 if(typeof hudCanvas!=='undefined')add(hudCanvas);
 if(typeof TEAM_FRAME_CACHE!=='undefined'){
  for(const c of TEAM_FRAME_CACHE.entries.values())add(c);
  add(TEAM_FRAME_CACHE.scratch);
  if(typeof TROOP_GL!=='undefined'&&TROOP_GL.renderer)add(TROOP_GL.renderer.surface);
 }
 if(typeof UNIT_TINT_WORKSPACE!=='undefined')for(const slot of UNIT_TINT_WORKSPACE.slots)if(slot){add(slot.tint);add(slot.crop)}
 if(typeof TROOP_TEXTURE_LRU!=='undefined')for(const c of TROOP_TEXTURE_LRU.values())add(c);
 if(typeof FOG_MASK_CACHE!=='undefined')add(FOG_MASK_CACHE.canvas);
 if(typeof TCH!=='undefined')for(const c of TCH.values())add(c.cv);
 if(typeof TERRAIN_VIEW!=='undefined')add(TERRAIN_VIEW.canvas);
 if(typeof TERRAIN_BLEND!=='undefined')for(const c of TERRAIN_BLEND.values())add(c);
 if(typeof NODE_TEXTURE_RECENCY!=='undefined')for(const c of NODE_TEXTURE_RECENCY.values())add(c.canvas);
 if(typeof BUILDING_DAMAGE_CACHE!=='undefined')for(const c of BUILDING_DAMAGE_CACHE.entries.values())add(c);
 if(typeof BUILDING_LOD_CACHE!=='undefined')for(const c of BUILDING_LOD_CACHE.entries.values())add(c);
 if(typeof SPC!=='undefined')for(const c of SPC.values())add(c);
 if(typeof GRAPHICS_SURFACE_LIFETIME!=='undefined')for(const c of GRAPHICS_SURFACE_LIFETIME.pending.keys())add(c);
 const images=new Set();let atlasBytes=0,touchedAtlasBytes=0;
 if(typeof ASSET!=='undefined')for(const a of Object.values(ASSET.atl)){
  for(const c of Object.values(a.teams||{}))if(c!==a.img)add(c);
  if(!a.ok||!a.img||images.has(a.img))continue;
  images.add(a.img);
  const bytes=(a.img.naturalWidth||a.img.width||a.meta.width||0)*(a.img.naturalHeight||a.img.height||a.meta.height||0)*4;
  atlasBytes+=bytes;
  if(GRAPHICS_TRACE.atlases.has(a.img))touchedAtlasBytes+=bytes;
 }
 const canvasBytes=[...surfaces].reduce((sum,c)=>sum+c.width*c.height*4,0);
 const lifetime=typeof GRAPHICS_SURFACE_LIFETIME!=='undefined'?GRAPHICS_SURFACE_LIFETIME:null;
 const groups=typeof TEAM_FRAME_GROUPS!=='undefined'?TEAM_FRAME_GROUPS:null;
 const warm=typeof TINT_WARMUP!=='undefined'?TINT_WARMUP:null;
 const tintWarmSourceBytes=(warm?.source?.pixels?.data?.byteLength||0)+(warm?.source?.original?.byteLength||0);
 const unitTintPixelBytes=(typeof UNIT_TINT_WORKSPACE!=='undefined'?UNIT_TINT_WORKSPACE.pixelBytes:0)+
  (typeof UNIT_READ_TEST!=='undefined'?UNIT_READ_TEST.bytes:0);
 return {liveCanvases:surfaces.size,canvasBytes,atlasBytes,touchedAtlasBytes,nativeEstimateBytes:canvasBytes+
   (typeof battleBitmaps!=='undefined'&&battleBitmaps?battleBitmaps.bytes:0)+(typeof TROOP_GL!=='undefined'&&TROOP_GL.renderer?737280:0)+atlasBytes+tintWarmSourceBytes+unitTintPixelBytes,
  unitTintPixelBytes,
  retiredCanvases:lifetime?.pending.size||0,retiredBytes:(lifetime?.pixels||0)*4,releaseFailures:lifetime?.failures||0,
  troopTintPixels:groups?.troop.pixels||0,buildingTintPixels:groups?.building.pixels||0,
  troopTintLimit:typeof troopTintCapacity==="function"?troopTintCapacity():groups?.troop.limit||0,buildingTintLimit:groups?.building.limit||0,
  tintWarmStatus:warm?.status||'idle',tintWarmRemaining:warm?warm.jobs.length-warm.index:0,
  tintWarmSkipped:warm?.skipped||0,tintWarmCapHits:warm?.capHits||0,
  tintWarmSourceBytes,tintWarmSourceReads:warm?.sourceReads||0,tintWarmSourceReuses:warm?.sourceReuses||0,
  tintPredRemaining:typeof TINT_PREDICTION!=='undefined'?TINT_PREDICTION.jobs.size:0,
  tintPredCapHits:typeof TINT_PREDICTION!=='undefined'?TINT_PREDICTION.capHits:0,
  tintPredResident:groups?.troop.predicted.size||0,tintPredPixels:groups?.troop.predictedPixels||0,
  unitTintLimitActive:typeof unitTintExperimentAllowed==='function'&&!!unitTintExperimentAllowed(),
  tintFailureBlocked:!!GRAPHICS_RECOVERY.tintFailure,tintFailures:GRAPHICS_RECOVERY.tintFailures,
  restorePreparing:GRAPHICS_RECOVERY.preparing,restoreState:GRAPHICS_RECOVERY.readiness?.state||'idle',
  restoreReason:GRAPHICS_RECOVERY.readiness?.reason||'',restoreRequired:GRAPHICS_RECOVERY.readiness?.required||0,
  restoreResident:GRAPHICS_RECOVERY.readiness?.resident||0};
}
// A callback's RAF interval is only known on the next animation callback.
// Keep these records outside the loss-report ring and game state.
const battleTiming={pending:null,last:null,window:[],stages:[],session:null};
// Only bitmap Large Battle Test frames get this scratch record. Reuse the
// outer UNIT clock and subtract the six nested timers at the two sites that
// can run them. No allocation, array traversal or extra readback per soldier.
function newUnitParts(){
 return {last:0,nested:0,pose:0,lookup:0,fallbackFx:0,ground:0,sprite:0,marks:0,maxHealth:0,barMs:0,teardown:0,damaged:0,bars:0,hud:0};
}
function unitNestedMs(f){
 return f.unitReadMs+f.unitTintMs+f.unitCanvasMs+f.unitWriteMs+f.unitCropMs+f.unitDrawMs;
}
function unitMark(f,key,nested=false){
 const p=f.unitParts,now=performance.now();
 let elapsed=now-p.last;
 if(nested){
  const sum=unitNestedMs(f);
  elapsed-=sum-p.nested;p.nested=sum;
 }
 p[key]+=elapsed;p.last=now;
}
// Replay empty boundaries in a batch to estimate clock + bookkeeping cost.
// This is a CPU estimate, not a correction to UNIT. Charge actual calibration
// time to collection too, including on frames with coarse timer resolution.
function unitClockEstimate(barFraction){
 const f={unitParts:newUnitParts(),unitReadMs:0,unitTintMs:0,unitCanvasMs:0,unitWriteMs:0,unitCropMs:0,unitDrawMs:0};
 const start=performance.now();
 for(let i=0;i<64;i++){
  f.unitParts.last=start;
  unitMark(f,'pose');unitMark(f,'lookup',true);unitMark(f,'fallbackFx');
  unitMark(f,'ground');unitMark(f,'sprite',true);unitMark(f,'marks');
  const hpStart=performance.now();f.unitParts.maxHealth+=performance.now()-hpStart;
  if(i<64*barFraction){
   const barStart=performance.now();f.unitParts.barMs+=performance.now()-barStart;
  }
  const exitStart=performance.now();f.unitParts.teardown+=performance.now()-exitStart;
 }
 return (performance.now()-start)/64;
}
const unitPhaseFields=['interval','loop','drawMs','unitMs','unitReadMs','unitTintMs','unitCanvasMs',
 'unitWriteMs','unitCropMs','unitDrawMs','gap','simMs','chunk','tile','fog'];
const unitExclusiveParts=['pose','lookup','fallbackFx','ground','sprite','marks','maxHealth','barMs','teardown'];
// Exact order statistics without sorting the entire history on each draw.
// Bound memory on long sessions. All late columns use the same window.
const LATE_UNIT_LIMIT=2048;
function addLateValue(a,key,value){
 const series=a.series[key]??={ring:new Float64Array(LATE_UNIT_LIMIT),sorted:[],sum:0};
 const slot=(a.n-1)%LATE_UNIT_LIMIT,sorted=series.sorted;
 if(sorted.length===LATE_UNIT_LIMIT){
  const old=series.ring[slot];
  sorted.splice(sorted.indexOf(old),1);series.sum-=old;
 }
 series.ring[slot]=value;series.sum+=value;
 let lo=0,hi=sorted.length;
 while(lo<hi){
  const mid=(lo+hi)>>>1;
  if(sorted[mid]<value)lo=mid+1;else hi=mid;
 }
 sorted.splice(lo,0,value);
}
function addUnitValue(a,key,value){
 a[key]=(a[key]||0)+value;
 if(a.series)addLateValue(a,key,value);
}
function collectUnitParts(stage,f){
 const start=performance.now(),p=f.unitParts;
 const a=stage.parts??={n:0,clock:0,samples:0,series:f.tick>360?{}:null};
 if(a.n%30===0){a.clock+=unitClockEstimate(p.bars/Math.max(1,f.visibleUnits));a.samples++}
 a.n++;
 for(const key of unitPhaseFields)addUnitValue(a,key,f[key]??0);
 let remainder=f.unitMs-unitNestedMs(f);
 for(const key of unitExclusiveParts){
  addUnitValue(a,key,p[key]);remainder-=p[key];
 }
 // Branches, timing bookkeeping and return between measured spans.
 addUnitValue(a,'remainder',remainder);
 addUnitValue(a,'damaged',p.damaged);addUnitValue(a,'bars',p.bars);
 addUnitValue(a,'clockMs',a.clock/a.samples*f.visibleUnits);
 addUnitValue(a,'hud',p.hud);
 addUnitValue(a,'collect',performance.now()-start);
}
function timingTotals(){
 return {glFrames:0,glFallbacks:0,glPixels:0,glMs:0,n:0,ms:0,max:0,lookups:0,hits:0,saved:0,crops:0,evictions:0,read:0,cleanup:0};
}
function resetBattleTiming(){
 Object.assign(battleTiming,{pending:null,last:null,window:[],worst:null,summary:null,
  stages:[timingTotals(),timingTotals(),timingTotals()],session:timingTotals()});
}
resetBattleTiming();
function battleTimingActive(){
 return typeof GRAPHICS_TRACE!=='undefined'&&perfHud&&perfTestMatch&&mode==='play'&&S&&
  !document.hidden&&!canvasBenchmark&&!canvasBenchSummary&&!perfLayerMode&&!perfFlatField&&
  !perfObjectPass&&!perfUnitPass&&!GRAPHICS_RECOVERY.lost.size&&!window.CK_NET?.isRunning?.();
}
function addBattleSample(total,f){
 total.n++;total.ms+=f.interval;total.max=Math.max(total.max,f.interval);
 total.glFrames+=f.glFrames||0;total.glFallbacks+=f.glFallbacks||0;
 total.glPixels+=f.glPixels||0;total.glMs+=f.glMs||0;
 total.lookups+=f.sourceLookups;total.hits+=f.rawHits;total.saved+=f.sourceSaved;
 total.crops+=f.crops;total.evictions+=f.cropEvictions;
 total.read+=f.unitReadMs;total.cleanup+=f.cleanupMs;
}
function finishBattleSample(interval,valid){
 const b=battleTiming,f=b.pending;
 b.pending=null;b.last=null;
 if(!valid||!f||!Number.isFinite(interval)||interval<=0)return;
 f.interval=interval;
 f.gap=outsideGameLoopMs(interval,f.loop);
 f.untrackedGap=outsideGameLoopMs(f.gap,f.traceMs);
 b.last=f;
 addBattleSample(b.session,f);
 const stage=b.stages[f.tick<=180?0:f.tick<=360?1:2];
 addBattleSample(stage,f);
 if(f.unitParts)collectUnitParts(stage,f);
 b.window.push(f);
 if(b.window.length>60)b.window.shift();
 const sorted=b.window.slice().sort((a,c)=>a.interval-c.interval);
 const n=sorted.length;
 b.worst=sorted[n-1];
 b.summary={n,mean:sorted.reduce((sum,item)=>sum+item.interval,0)/n,
  median:(sorted[(n-1)>>1].interval+sorted[n>>1].interval)/2,p95:sorted[Math.ceil(.95*n)-1].interval};
 if(typeof recordBattleCheckpoint==='function')recordBattleCheckpoint(b);
}
function stageBattleSample(record){
 // TILE in the legacy trace includes FOG. CLEANUP and WARM can overlap
 // draw phases, so show them as nested timers without subtracting twice.
 const worldOther=Math.max(0,perfObjectsMs-perfNodeMs-perfBuildingMs-perfUnitMs);
 const drawOther=Math.max(0,perfDrawMs-perfChunksMs-perfTilesMs-perfObjectsMs-perfEffectsMs-perfUiMs);
 const loopOther=Math.max(0,perfLoopMs-perfPadMs-perfControlMs-perfStepMs-perfDrawMs);
 const teams=new Array(S.teamN).fill(0);
 for(const unit of S.us)if(unit.t>=0&&unit.t<teams.length)teams[unit.t]++;
 battleTiming.pending={...record,teams,tick:Math.round(S.t*30),loop:perfLoopMs,pad:perfPadMs,ctl:perfControlMs,
  chunk:perfChunksMs,tile:Math.max(0,perfTilesMs-perfFogMs),fog:perfFogMs,world:perfObjectsMs,
  fx:perfEffectsMs,ui:perfUiMs,node:perfNodeMs,building:perfBuildingMs,worldOther,drawOther,loopOther,
  nodeCount:perfNodeCount,buildingCount:perfBuildingCount,width:cv.width,height:cv.height,
  tintHits:TEAM_FRAME_CACHE.hits,tintNew:TEAM_FRAME_CACHE.creations,tintEvicted:TEAM_FRAME_CACHE.evictions,
  cropCount:TROOP_TEXTURE_LRU.size,cropPixels:troopTexturePixels,
  bitmap:typeof battleBitmaps!=='undefined'&&battleBitmaps?bitmapSummary():null,
  glStatus:UNIT_READ_MODE==='gpu'?TROOP_GL.state+' '+TROOP_GL.reason:'',
  glSetup:UNIT_READ_MODE==='gpu'?TROOP_GL.setupMs:0,rawBytes:UNIT_READ_TEST.bytes,probeMeans:UNIT_READ_TEST.windows.map(g=>({n:g.samples.length,mean:g.mean}))};
}
function captureGraphicsTraceFrame(now,rafMs){
 const t=GRAPHICS_TRACE,start=performance.now();
 const record={sequence:++t.sequence,now,rafMs,...t.frame,...graphicsSurfaceEstimate(),
  drawMs:perfDrawMs,unitMs:perfUnitMs,visibleUnits:perfUnitCount,simMs:perfStepMs,ticks:perfStepCount,
  zoom:zm,dpr:DPR,scale:perfRenderScale,recoveryScale:GRAPHICS_RECOVERY.scale,
  losses:GRAPHICS_RECOVERY.losses,mode,hidden:!!document.hidden,
  units:S?.us?.length||0,buildings:S?.bs?.length||0};
 // Artwork can finish loading while the fixture is still paused. Reuse
 // the trace inventory without replacing the last completed gameplay frame.
 if(mode==='pause'&&typeof saveBattleReport==='function'&&!GRAPHICS_RECOVERY.lost.size)
  saveBattleReport('paused',null,false,record);
 if(t.frame.battleDrawn)stageBattleSample(record);
 record.traceMs=performance.now()-start;
 if(t.frame.battleDrawn)battleTiming.pending.traceMs=record.traceMs;
 t.frames[t.next]=record;t.next=(t.next+1)%120;
}
function persistGraphicsLoss(canvas){
 if(typeof GRAPHICS_TRACE==='undefined')return;
 try{
  const t=GRAPHICS_TRACE,r=GRAPHICS_RECOVERY;
  const frames=t.frames.length<120?t.frames.slice():t.frames.slice(t.next).concat(t.frames.slice(0,t.next));
  const report={version:1,at:new Date().toISOString(),loss:r.losses,world:canvas===cv,
   estimates:'Retained RGBA surfaces plus loaded-atlas decode estimate; not browser/GPU memory. firstDrawMs includes possible decode/upload.',
   frames,current:{...t.frame,...graphicsSurfaceEstimate()},atlasFirstDraws:t.atlasDraws.slice()};
  const json=JSON.stringify(report);
  // Preserve the latest four individual losses and a stable export key.
  localStorage.setItem('ck_graphics_loss_'+((r.losses-1)%4),json);
  localStorage.setItem('ck_graphics_loss_latest',json);
 }catch(_){} // Storage restrictions/quota must never interfere with recovery.
}
// Discard only derived pixels. Observation/age/damage knowledge, game state,
// saves and source images are deliberately retained across canvas restoration.
function clearGraphicsSurfaces(){
 if(typeof clearUnitTintWorkspaces==='function')clearUnitTintWorkspaces();
 if(typeof cancelTintPredictions==='function')cancelTintPredictions();
 // Promptly release derived graphics backing stores after a world context loss;
 // otherwise Xbox Edge may hold the old GPU surfaces until a later GC pass.
 // Decoded source atlases, simulation state and local saves are never touched.
 const release=c=>retireGraphicsSurface(c);
 clearFogMaskCache();clearTerrainBlend();clearTerrainChunks();discardTerrainViewport();
 TERRAIN_VIEW.pending=null;
 clearTeamFrameCache();
 clearTeamFrameScratch();
 for(const atlas of Object.values(ASSET.atl)){
  for(const image of Object.values(atlas.teams||{}))if(image!==atlas.img)release(image);
  delete atlas.teams;
 }
 for(const image of TROOP_TEXTURE_LRU.values())release(image);
 TROOP_TEXTURE_LRU.clear();troopTexturePixels=0;
 for(const entry of NODE_TEXTURE_RECENCY.values()){
  for(const image of entry.frames.values())release(image);
  entry.frames.clear();
 }
 NODE_TEXTURE_RECENCY.clear();NODE_TEXTURE_PIXELS=0;
 for(const image of BUILDING_DAMAGE_CACHE.entries.values())release(image);
 BUILDING_DAMAGE_CACHE.entries.clear();BUILDING_DAMAGE_CACHE.pixels=0;
  for(const image of BUILDING_LOD_CACHE.entries.values())release(image);
  BUILDING_LOD_CACHE.entries.clear();BUILDING_LOD_CACHE.pixels=0;
 clearProceduralSpriteCache();
}
// World and sharp-HUD losses have separate cache effects. Recovery never
// changes the player's chosen picture quality. Retain scale=1 for trace schema.
const GRAPHICS_RECOVERY={lost:new Set(),losses:0,worldLosses:0,worldLost:false,status:null,scale:1,preparing:false,world:null,readiness:null,tintFailure:null,tintFailures:0};
function handleGraphicsTintFailure(error){
 if(error?.code!=='CK_TEAM_TINT_UNAVAILABLE'||!S||!['play','pause'].includes(mode)||window.CK_NET?.isRunning?.())return false;
 const r=GRAPHICS_RECOVERY;
 cancelGameplayGestures();mode='pause';pm=0;acc=0;
 cancelRosterTintWarmup();cancelTintPredictions();
 r.preparing=true;r.world=S;r.tintFailure=String(error.message||'Team-colour artwork unavailable');r.tintFailures++;
 r.readiness={ready:false,state:'blocked',reason:'tint',required:0,resident:0};
 return true;
}
function graphicsRestorePending(){
 const r=GRAPHICS_RECOVERY;
 if(!r.preparing)return false;
 if(r.world!==S||window.CK_NET?.isRunning?.()||['title','end','error','multiplayer','setup','civilizations','camp','brief'].includes(mode)){
  // Drop only this gate's jobs: start/load may already have planned a new world.
  if(TINT_WARMUP.world===r.world)cancelRosterTintWarmup();
  if(TINT_PREDICTION.world===r.world)cancelTintPredictions();
  r.preparing=false;r.world=null;r.readiness=null;r.tintFailure=null;return false;
 }
 return true;
}
function checkGraphicsRestoreReadiness(){
 if(!graphicsRestorePending())return false;
 const r=GRAPHICS_RECOVERY;
 if(r.tintFailure)return true;
 r.readiness=rosterTintWarmupReadiness(S);
 if(r.readiness.ready){r.preparing=false;r.world=null;return false}
 return true;
}
function retryGraphicsRestore(){
 if(!graphicsRestorePending())return false;
 if(GRAPHICS_RECOVERY.readiness?.state!=='pending'){
  queueRosterTintWarmup(S,true);GRAPHICS_RECOVERY.tintFailure=null;GRAPHICS_RECOVERY.readiness=rosterTintWarmupReadiness(S);
 }
 return true;
}
function graphicsRestoreMessage(){
 if(!graphicsRestorePending())return '';
 const r=GRAPHICS_RECOVERY.readiness;
 if(GRAPHICS_RECOVERY.tintFailure)return 'Team-colour artwork unavailable. Select Resume to retry, or load/restart.';
 if(r?.state==='pending')return 'Rebuilding roster artwork: '+Math.floor(100*TINT_WARMUP.processed/Math.max(1,TINT_WARMUP.total))+'%. Resume unlocks when ready.';
 if(r?.reason==='incomplete')return 'Roster preparation is incomplete. Retry, load or restart from the menu.';
 return 'Artwork rebuild is incomplete. Select Resume to retry, or load/restart.';
}
function drawGraphicsRestorePause(){
 // A healthy sharp HUD may still contain the pre-loss picture. Clear it
 // without invoking the normal HUD, which can itself request sprite pixels.
 if(HUD_X&&hudCanvas){
  HUD_X.save();HUD_X.setTransform(1,0,0,1,0,0);
  HUD_X.clearRect(0,0,hudCanvas.width,hudCanvas.height);HUD_X.restore();
 }
 drawPause();
}
function installCanvasRecovery(canvas){
 if(!canvas)return;
 canvas.addEventListener('contextlost',()=>{
  // Canvas2D restores by default. Do not call preventDefault.
  if(GRAPHICS_RECOVERY.lost.has(canvas))return;
  GRAPHICS_RECOVERY.lost.add(canvas);GRAPHICS_RECOVERY.losses++;
  if(typeof recordBattleContext==='function')recordBattleContext(canvas,'lost');
  persistGraphicsLoss(canvas);
  if(canvas===cv){
   GRAPHICS_RECOVERY.worldLost=true;
   GRAPHICS_RECOVERY.worldLosses++;
   // Release derived GPU surfaces while waiting, so they do not obstruct restore.
   clearGraphicsSurfaces();
   if(!window.CK_NET?.isRunning?.())cancelRosterTintWarmup();
  }
  if(mode==='play'&&!window.CK_NET?.isRunning?.()){
   cancelGameplayGestures();mode='pause';pm=0;acc=0;
  }
  if(!GRAPHICS_RECOVERY.status){
   const status=document.createElement('div');status.setAttribute('role','status');
   status.style.cssText='position:fixed;inset:35% 10% auto;padding:20px;background:#10141f;color:#fff;border:2px solid #c9a24a;z-index:999;text-align:center;font:18px sans-serif';
   status.textContent='Graphics interrupted. Waiting for the browser to restore the picture.';
   document.body.appendChild(status);GRAPHICS_RECOVERY.status=status;
  }
 });
 canvas.addEventListener('contextrestored',()=>{
  if(!GRAPHICS_RECOVERY.lost.has(canvas))return;
  GRAPHICS_RECOVERY.lost.delete(canvas);
  if(typeof recordBattleContext==='function')recordBattleContext(canvas,'restored');
  if(GRAPHICS_RECOVERY.lost.size)return;
  // HUD-only loss must not throw away the entire terrain and atlas cache.
  if(GRAPHICS_RECOVERY.worldLost){
   clearGraphicsSurfaces();
   if(!window.CK_NET?.isRunning?.()){
    queueRosterTintWarmup(S,true);
    GRAPHICS_RECOVERY.tintFailure=null;
    GRAPHICS_RECOVERY.preparing=true;GRAPHICS_RECOVERY.world=S;
    GRAPHICS_RECOVERY.readiness=rosterTintWarmupReadiness(S);
   }
  }
  GRAPHICS_RECOVERY.worldLost=false;
  rs();resetGraphicsDiagnostics();
  checkGraphicsRestoreReadiness();
  GRAPHICS_RECOVERY.status?.remove();GRAPHICS_RECOVERY.status=null;
  note(mode==='pause'?'Picture restored. Resume when ready.':'Picture restored.');
 });
}
