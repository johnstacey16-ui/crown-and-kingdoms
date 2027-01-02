/* Xbox Edge graphics benchmark and opt-in reproducible performance test save.
 * Preserve the sample's separate key and never overwrite the owner's saves. */
const CK_CANVAS_BENCH_STAGES=[1,.75,.5,1],CK_CANVAS_BENCH_WARM_MS=1000,CK_CANVAS_BENCH_STAGE_MS=7000;
const CK_LAYER_BENCH_STAGES=[
 {label:'Normal',layer:0,flat:0},
 {label:'Terrain only',layer:1,flat:0},
 {label:'Objects only',layer:2,flat:0},
 {label:'Flat field',layer:0,flat:1},
 {label:'Normal repeat',layer:0,flat:0}
];
// Session-only object isolation: 0 all, 1 units, 2 buildings, 3 resources.
const CK_OBJECT_BENCH_STAGES=[
 {label:'Objects full',pass:0},
 {label:'Units only',pass:1},
 {label:'Buildings only',pass:2},
 {label:'Resources only',pass:3},
 {label:'Objects repeat',pass:0}
];
let perfObjectPass=0;
// Session-only unit painting isolation (0 normal, 1 sprites, 2 ground, 3 none).
const CK_UNIT_BENCH_STAGES=[
 {label:'Units full',pass:0},
 {label:'Sprites only',pass:1},
 {label:'Ground only',pass:2},
 {label:'No unit paint',pass:3},
 {label:'Units repeat',pass:0}
];
let perfUnitPass=0;
// The diagnostic preserves the last canvas frame during frozen stages: no
// Canvas2D commands, HUD draws or canvas resizes. RAF/input sampling continue.
// Compare full/flat redraw against the same scene without any canvas writes.
const CK_PACING_BENCH_STAGES=[
 {label:'Full',flat:0,skip:false},
 {label:'Frozen full',flat:0,skip:true},
 {label:'Flat field',flat:1,skip:false},
 {label:'Frozen flat',flat:1,skip:true},
 {label:'Full repeat',flat:0,skip:false}
];
function setupCanvasBenchmarkStage(b){
 const mode=b.kind==='layers'?CK_LAYER_BENCH_STAGES[b.phase]:null;
 const pacing=b.kind==='pacing'?CK_PACING_BENCH_STAGES[b.phase]:null;
 const objects=b.kind==='objects'?CK_OBJECT_BENCH_STAGES[b.phase]:null;
 const units=b.kind==='units'?CK_UNIT_BENCH_STAGES[b.phase]:null;
 perfRenderScale=mode||pacing||objects||units?1:CK_CANVAS_BENCH_STAGES[b.phase];
 perfFlatField=mode?mode.flat:pacing?pacing.flat:0;perfLayerMode=mode?mode.layer:objects||units?2:0;
 perfObjectPass=objects?objects.pass:units?1:0;
 perfUnitPass=units?units.pass:0;
 perfFps=0;
 // A resize clears the canvas. Keep the existing image for frozen phases.
 if(!pacing||b.phase===0)rs();
}
let canvasBenchmark=null,canvasBenchSummary=null;
// Offline performance fixtures only. Count individual simulation steps, even
// when a single RAF runs several. One byte per tick, never stored in a save.
let fixtureTickWindow=null;
function sampleFixtureTick(ms){
 if(!Number.isFinite(ms)||ms<0)return;
 const w=fixtureTickWindow||(fixtureTickWindow={flags:new Uint8Array(900),next:0,n:0,over:0});
 w.over-=w.flags[w.next];
 w.flags[w.next]=ms>16?1:0;
 w.over+=w.flags[w.next];
 w.next=(w.next+1)%w.flags.length;
 if(w.n<w.flags.length)w.n++;
}
function canvasBenchmarkMedian(values){
 if(!values.length)return null;
 const v=values.slice().sort((a,b)=>a-b),m=v.length>>1;
 return v.length%2?v[m]:(v[m-1]+v[m])/2;
}
function stopCanvasBenchmark(abort=false){
 const b=canvasBenchmark;if(!b)return false;
 canvasBenchmark=null;gs=b.oldSpeed;acc=0;perfRenderScale=1;perfFlatField=0;perfLayerMode=0;perfObjectPass=0;perfUnitPass=0;perfSharpHud=b.oldSharpHud||0;rs();perfFps=0;
 if(abort)canvasBenchSummary=null;
 return true;
}
function beginCanvasBenchmark(kind='pixels'){
 if(mode!=='pause'||!S||!perfTestMatch||window.CK_NET?.isRunning?.())return false;
 if(kind!=='layers'&&kind!=='pacing'&&kind!=='objects'&&kind!=='units')kind='pixels';
 stopCanvasBenchmark(true);
 canvasBenchSummary=null;selectedXboxPicturePreset=-1;resetAdaptivePictureSampling();canvasBenchmark={phase:0,start:null,intervals:[],results:[],oldSpeed:gs,oldSharpHud:perfSharpHud,kind};
 gs=0;acc=0;perfHud=1;perfSharpHud=0;setupCanvasBenchmarkStage(canvasBenchmark);
 mode='play';return true;
}
function sampleCanvasBenchmark(now,rafMs){
 const b=canvasBenchmark;if(!b)return;
 if(mode!=='play'||!perfTestMatch||window.CK_NET?.isRunning?.()||document.hidden){stopCanvasBenchmark(true);return}
 if(b.start===null){b.start=now;return}
 const elapsed=Math.max(0,now-b.start);
 if(elapsed>=CK_CANVAS_BENCH_STAGE_MS){
  const median=canvasBenchmarkMedian(b.intervals);
  const stage=b.kind==='layers'?CK_LAYER_BENCH_STAGES[b.phase]:
    b.kind==='pacing'?CK_PACING_BENCH_STAGES[b.phase]:
    b.kind==='objects'?CK_OBJECT_BENCH_STAGES[b.phase]:b.kind==='units'?CK_UNIT_BENCH_STAGES[b.phase]:null;
  b.results.push(stage?{label:stage.label,flat:stage.flat,...(b.kind==='layers'?{layer:stage.layer}:b.kind==='objects'?{objectPass:stage.pass}:b.kind==='units'?{unitPass:stage.pass}:{skip:stage.skip}),ms:median,n:b.intervals.length}
    :{scale:CK_CANVAS_BENCH_STAGES[b.phase],ms:median,n:b.intervals.length});
  b.phase++;
  if(b.phase===(b.kind==='layers'?CK_LAYER_BENCH_STAGES.length:
    b.kind==='pacing'?CK_PACING_BENCH_STAGES.length:
    b.kind==='objects'?CK_OBJECT_BENCH_STAGES.length:b.kind==='units'?CK_UNIT_BENCH_STAGES.length:CK_CANVAS_BENCH_STAGES.length)){
   canvasBenchSummary={kind:b.kind,results:b.results.slice()};
   stopCanvasBenchmark(false);
  }else{
   b.start=now;b.intervals=[];setupCanvasBenchmarkStage(b);
  }
  return;
 }
 // Ignore initial canvas reset and GPU texture warmup at each resolution.
 if(elapsed>=CK_CANVAS_BENCH_WARM_MS&&Number.isFinite(rafMs)&&rafMs>=1&&rafMs<=3000)
  b.intervals.push(rafMs);
}

/* Built-in, reproducible Series S render performance SAVE.
 * Uses the production save serializer and loader, under a key reserved for the
 * sample. Never uses a manual slot or ck_autosave and never starts online play.
 * All generated entities are legal free land placements and have stable IDs. */
const CK_SERIES_S_SAMPLE_KEY='ck_series_s_fps_fixture_v1';
const CK_SERIES_S_UNIT_LOADS=[50,100,200];
let selectedXboxPerformanceLoad=50,xboxPerformanceUnitLoad=0;
function cycleXboxPerformanceLoad(direction){
 const i=CK_SERIES_S_UNIT_LOADS.indexOf(selectedXboxPerformanceLoad);
 selectedXboxPerformanceLoad=CK_SERIES_S_UNIT_LOADS[(i+(direction<0?-1:1)+CK_SERIES_S_UNIT_LOADS.length)%CK_SERIES_S_UNIT_LOADS.length];
 return selectedXboxPerformanceLoad;
}
function loadSeriesSPerformanceSave(unitLoad=selectedXboxPerformanceLoad){
 if(mode!=='title'||window.CK_NET?.isRunning?.()||!CK_SERIES_S_UNIT_LOADS.includes(unitLoad))return false;
 const previous={seedOv,mapLayout,mt,msz,kingdoms,startAge,startRes,startVillagers,
  startArmy,gameMode,vm,cmp,civ,aiCiv,diff,aip};
 try{
  cmp=null;seedOv=202697;mapLayout=0;mt=3;msz=1;kingdoms=2;
  startAge=3;startRes=5;startVillagers=2;startArmy=0;gameMode=0;
  vm=0;civ=0;aiCiv=1;diff=0;aip=0;
  start();
  // Two built-out settlements. Use EXACTLY half the requested units per team
  // to compare 50, 100 and 200 across the same deterministic map and art.
  // The screenshot HUD displays total units across the entire map.
  const roster=['house','house','bar','rng','stable','smith',
   'market','tower','house','house','mill','lumber','mine','house','house',
   'bar','rng','stable','house','outpost','house','tower','house',
   'house','castle','house','house'];
  for(let t=0;t<S.teamN;t++){
   const tc=S.bs.find(b=>b.t===t&&b.k==='tc');
   if(!tc)throw Error('Performance fixture needs both Town Centres');
   const cx=tc.x+1,cy=tc.y+1,usedSoldierTiles=new Set();
   function openFootprint(x,y,size){
    if(x<2||y<2||x+size>=W-2||y+size>=H-2)return false;
    for(let yy=y;yy<y+size;yy++)for(let xx=x;xx<x+size;xx++)
     if(S.g[yy*W+xx]||S.wt[yy*W+xx])return false;
    return true;
   }
   function findPlace(size){
    for(let radius=4;radius<31;radius++){
     for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
      const x=cx+dx,y=cy+dy;
      if(openFootprint(x,y,size)&&!(size===1&&usedSoldierTiles.has(y*W+x)))return[x,y];
     }
    }
    return null;
   }
   for(const k of roster){
    const d=B[k],p=d&&findPlace(d.s);
    if(!p)throw Error('No room for test '+k);
    addB(t,k,p[0],p[1],true);
   }
   const existing=S.us.filter(u=>u.t===t&&u.hp>0).length;
   const soldierCount=unitLoad/2-existing;
   if(soldierCount<0)throw Error('Starting units exceed requested Xbox sample load');
   for(let i=0;i<soldierCount;i++){
    const k=['mil','spear','arc','knight'][i%4],p=findPlace(1);
    if(!p)throw Error('No room for test soldier');
    const u=addU(t,k,p[0]+.5,p[1]+.5);
    usedSoldierTiles.add(p[1]*W+p[0]);
    // Soldiers are map-aware but do not need to receive commands to render.
    if(!u)throw Error('Could not create test soldier');
   }
   S.res[t]={f:5000,w:5000,g:5000,s:5000};
  }
  if(S.us.length!==unitLoad)throw Error('Xbox sample count differs from requested unit load');
  // Show the settlement and preserve normal fog-of-war authority.
  fog();mmUp();const home=S.bs.find(b=>b.t===0&&b.k==='tc');
  ctr(home.x+5,home.y+5);S.sel=[];
  perfHud=1;resetGraphicsDiagnostics();fixtureTickWindow=null;
  const saved=saveG(false,CK_SERIES_S_SAMPLE_KEY);
  if(saved){if(!loadG(false,CK_SERIES_S_SAMPLE_KEY))throw Error('Fixture failed save validation')}
  // Xbox browser storage can be blocked; an in-memory sample remains playable.
  perfTestMatch=1;xboxPerformanceUnitLoad=unitLoad;mode='play';lastAutoSaveAt=0;
  note(saved?'Xbox FPS '+unitLoad+'-unit save loaded - Menu: Render layer diagnosis':'Xbox FPS '+unitLoad+'-unit test ready (storage unavailable)');
  return true;
 }catch(error){
  console.warn('[Crown & Kingdoms] Built-in performance test failed',error);
  perfTestMatch=0;mode='title';note('Could not load Xbox FPS test');return false;
 }finally{
  ({seedOv,mapLayout,mt,msz,kingdoms,startAge,startRes,startVillagers,
    startArmy,gameMode,civ,aiCiv,aip}=previous);
  // Runtime victory/difficulty values come from the loaded sample save;
  // the user's stored setup preferences in ck_set remain untouched.
 }
}

/* One-click four-kingdom stress save just BEFORE an actual clash.
 * Four built towns, 372 genuine production units and 238 legal buildings.
 * The scene is paused so the controller owner decides when combat begins.
 * This uses a separate test slot, never the owner's manual or autosaves.
 */
const CK_SERIES_S_BATTLE_KEY='ck_series_s_prebattle_fixture_v1';
function loadSeriesSLargeBattleSave(){
 if(mode!=='title'||window.CK_NET?.isRunning?.())return false;
 const previous={seedOv,mapLayout,mt,msz,kingdoms,startAge,startRes,startVillagers,
  startArmy,gameMode,vm,cmp,civ,aiCiv,diff,aip};
 try{
  const {size,perTeam,targets}=battlePreset();
  beginBattleReport(size,perTeam,targets);
  cmp=null;seedOv=202692;mapLayout=0;mt=3;msz=2;kingdoms=4;
  startAge=3;startRes=5;startVillagers=2;startArmy=0;gameMode=0;
  vm=0;civ=0;aiCiv=1;diff=1;aip=0;start();
  if(S.teamN!==4)throw Error('Large battle requires four kingdoms');
  // Build around each established Town Centre, preserving unobstructed
  // terrain and never placing a building over any previous footprint.
  const roster=['house','house','bar','rng','stable','smith','market',
   'tower','mill','lumber','mine','outpost','house','house','castle',
   'house','house','bar','rng','stable','house','house','tower','house'];
  for(let t=0;t<4;t++){
   const home=S.bs.find(b=>b.t===t&&b.k==='tc'),seedX=home?.x+1,seedY=home?.y+1;
   if(!home)throw Error('Missing large battle Town Centre');
   let placed=0;
   function available(x,y,size){
    if(x<2||y<2||x+size>=W-2||y+size>=H-2)return false;
    // No structures in the central troop staging arena.
    if(Math.hypot(x+size/2-W/2,y+size/2-H/2)<W*.21)return false;
    for(let yy=y;yy<y+size;yy++)for(let xx=x;xx<x+size;xx++)
     if(S.g[yy*W+xx]||S.wt[yy*W+xx])return false;
    return true;
   }
   function footprint(size){
    for(let radius=5;radius<=48;radius++)for(let dy=-radius;dy<=radius;dy++)
     for(const dx of[-radius,radius]){
      const x=seedX+dx,y=seedY+dy;
      if(available(x,y,size))return [x,y];
     }
    for(let radius=5;radius<=48;radius++)for(let dx=-radius;dx<=radius;dx++)
     for(const dy of[-radius,radius]){
      const x=seedX+dx,y=seedY+dy;
      if(available(x,y,size))return [x,y];
     }
    return null;
   }
   while(S.bs.filter(b=>b.t===t).length<targets[t]){
    const k=roster[placed++%roster.length],p=footprint(B[k].s);
    if(!p)throw Error('No legal large battle building footprint: '+k+' team '+t);
    addB(t,k,p[0],p[1],true);
   }
   S.res[t]={f:10000,w:10000,g:10000,s:10000};
  }
  // Four real armies at the centre; no fake sprites, collision-overlaps,
  // miniature proxies, or stripped-down terrain. Unit locations are shared
  // across the four factions and all land cells are genuine traversable tiles.
  const staging=[[-12,9],[12,-9],[-12,-9],[12,9]];
  const occupied=new Set();
  const kinds=['mil','spear','arc','xbow','knight','scout','skirm','camel','ram','mang'];
  const targetTeams=[2,3,0,1];
  for(let t=0;t<4;t++){
   const [dx,dy]=staging[t],ox=(W/2|0)+dx,oy=(H/2|0)+dy;
   function stagingTile(){
    for(let radius=0;radius<=22;radius++)for(let yy=-radius;yy<=radius;yy++)
     for(let xx=-radius;xx<=radius;xx++){
      if(Math.max(Math.abs(xx),Math.abs(yy))!==radius)continue;
      const x=ox+xx,y=oy+yy,index=y*W+x;
      if(x<2||y<2||x>=W-2||y>=H-2||occupied.has(index)||S.g[index]||S.wt[index])continue;
      occupied.add(index);return [x+.5,y+.5];
     }
    return null;
   }
   const initial=S.us.filter(u=>u.t===t&&u.hp>0).length;
   for(let i=0;i<perTeam-initial;i++){
    const p=stagingTile(),kind=kinds[i%kinds.length];
    if(!p)throw Error('No clear large battle staging tile: '+t);
    addU(t,kind,p[0],p[1]);
   }
  }
  if(S.bs.length!==targets.reduce((a,b)=>a+b,0)||S.us.length!==4*perTeam)throw Error('Wrong large battle scene size');
  // Genuine hostile attack orders survive normal save/reload. After the
  // owner resumes, each army advances to meet its counterpart.
  for(let t=0;t<4;t++){
   const enemies=S.us.filter(u=>u.t===targetTeams[t]&&u.k!=='vil'&&u.hp>0);
   const army=S.us.filter(u=>u.t===t&&u.k!=='vil'&&u.hp>0);
   if(!enemies.length||!army.length)throw Error('Missing large battle opponents');
   for(let i=0;i<army.length;i++){
    const unit=army[i];unit.o='a';unit.tg=enemies[i%enemies.length];
    unit.p=[];unit.rp=0;
   }
  }
  fog();mmUp();ctr(W/2,H/2);S.sel=[];
  perfHud=1;resetGraphicsDiagnostics();fixtureTickWindow=null;
  const saved=saveG(false,CK_SERIES_S_BATTLE_KEY);
  if(saved&&!loadG(false,CK_SERIES_S_BATTLE_KEY))throw Error('Battle test save failed validation');
  // Never resume the combat until the owner presses A/B on Resume.
  perfTestMatch=1;mode='pause';pm=0;lastAutoSaveAt=0;
  if(typeof beginBattleBitmaps==='function')beginBattleBitmaps(S);
  startBattleReport(size);
  note('Large Battle Test '+size+(saved?' saved':' ready in memory')+' · '+S.us.length+' units, '+S.bs.length+' buildings');
  return true;
 }catch(error){
  console.warn('[Crown & Kingdoms] Large battle test failed',error);
  perfTestMatch=0;mode='title';note('Could not prepare Large Battle Test');return false;
 }finally{
  ({seedOv,mapLayout,mt,msz,kingdoms,startAge,startRes,startVillagers,
   startArmy,gameMode,civ,aiCiv,aip}=previous);
 }
}

// Only worlds created by the title fixture participate. Do not retain old saves.
const battleReports=new WeakMap();
const battleReportKey='ck_large_battle_latest_v1';
function battlePreset(){
 const size=typeof location==='undefined'||typeof URLSearchParams==='undefined'?null:new URLSearchParams(location.search).get('battleSize');
 if(size==='small')return {size,perTeam:24,targets:[15,15,15,15]};
 if(size==='medium')return {size,perTeam:48,targets:[30,30,30,30]};
 return {size:'full',perTeam:93,targets:[60,60,59,59]};
}
function battleRenderer(){
 // Probe only at startup and after saving the final checkpoint, never request GL from the game canvas.
 let gl;
 try{
  const probe=document.createElement('canvas');
  probe.width=probe.height=1;
  gl=probe.getContext('webgl2')||probe.getContext('webgl');
  const info=gl?.getExtension('WEBGL_debug_renderer_info');
  const name=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  if(name){
   const kind=/Microsoft Basic Render Driver|SwiftShader|llvmpipe|WARP/i.test(name)?'software':
    /SraKmd_arden/i.test(name)?'hardware':'unconfirmed';
   return kind+' · '+name;
  }
 }catch(_){}
 finally{try{gl?.getExtension('WEBGL_lose_context')?.loseContext()}catch(_){}}
 return 'unconfirmed · adapter unavailable';
}
function currentBattleReport(){
 return typeof S!=='undefined'&&S&&perfTestMatch&&['play','pause'].includes(mode)&&!window.CK_NET?.isRunning?.()&&battleReports.get(S);
}
function saveBattleReport(reason,frame,force=false,surfaces=null){
 const r=currentBattleReport();
 if(!r||r.reason==='complete')return;
 const now=Date.now();
 if(frame)r.frame=frame;
 if(!force&&now-r.savedAt<1000&&r.reason===reason)return;
 try{
  r.units=S.us.length;r.buildings=S.bs.length;
  r.readMode=typeof UNIT_READ_MODE==='undefined'?'default':UNIT_READ_MODE||'default';
  const stats=surfaces||frame||graphicsSurfaceEstimate();
  r.memory=stats.liveCanvases+' canvases · graphics est. '+(stats.nativeEstimateBytes/1048576).toFixed(1)+' MiB';
  delete r.exitAt;r.savedAt=now;r.reason=reason;
  if(reason==='context lost'){
   const tick=Math.round(S.t*30);
   r.lossTicks.push(tick);
   r.loss={at:now,tick,frame:r.frame,memory:r.memory,renderer:r.renderer};
   // The last staged draw may not yet have a measured RAF interval.
   if(typeof battleTiming!=='undefined'&&battleTiming.pending?.tick===tick)
    r.loss.pendingDraw=battleGapFrame(battleTiming.pending);
  }
  r.status='saved';
  localStorage.setItem(battleReportKey,JSON.stringify(r));
 }catch(_){r.status='save failed'}
}
function beginBattleReport(size,perTeam,targets){
 const record={size,reason:'building',savedAt:Date.now(),renderer:'unconfirmed',
  units:4*perTeam,buildings:targets.reduce((a,b)=>a+b,0),memory:'pending'};
 try{localStorage.setItem(battleReportKey,JSON.stringify(record))}
 catch(_){try{localStorage.removeItem(battleReportKey)}catch(_){}}
}
function recordBattleContext(canvas,event){
 const r=currentBattleReport();
 if(!r||r.reason==='complete')return;
 r.contextEvents.push({canvas:canvas===cv?'world':'HUD',event,tick:Math.round(S.t*30),
  elapsedMs:Math.round(performance.now()-r.startedMs)});
 saveBattleReport(event==='lost'?'context lost':'context restored',null,true);
}
// A context attribute is a request, not evidence of GPU or CPU residency.
// Session overrides do not modify saves. Only retained troop tints and crops
// use this policy. Xbox Edge may present an ordinary desktop user agent.
// Probe once before match artwork allocation; only the observed Xbox adapter
// qualifies, not generic AMD/Microsoft graphics or a connected gamepad.
function xboxCacheDetection(nav,probe){
 const ua=nav?.userAgent||'';
 if(/\bXbox\b/i.test(ua))return 'user-agent';
 const edge=/\b(?:Edg|Edge)\//i.test(ua)||nav?.userAgentData?.brands?.some(b=>b.brand==='Microsoft Edge');
 if(!edge)return 'none';
 const renderer=probe();
 return /^hardware · .*\bSraKmd_arden\b/i.test(renderer)?'adapter':'none';
}
const unitCachePolicy=(()=>{
 const q=typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'?new URLSearchParams(location.search):null;
 // Reuse the Edge probe. Missing hardware evidence warrants help, not console cache settings.
 let offerSetup=false;
 const detection=xboxCacheDetection(typeof navigator==='undefined'?null:navigator,()=>{
  const renderer=battleRenderer();
  offerSetup=renderer.startsWith('software · ')||renderer==='unconfirmed · adapter unavailable';
  return renderer;
 });
 const xbox=detection!=='none';
 const override=q?.get('unitCache'),battle=q?.get('battleCache');
 const ordinary=override==='read'||(override!=='default'&&xbox);
 return {ordinary,battle:battle==='read'||(battle!=='default'&&ordinary),xbox,detection,offerSetup:offerSetup||q?.get('xboxSetup')==='1'};
})();
const separateBattleCachePolicy=unitCachePolicy.ordinary!==unitCachePolicy.battle;
const hintedBattleCaches=separateBattleCachePolicy?new WeakSet():null;
function battleCacheHintActive(){
 return separateBattleCachePolicy&&currentBattleReport()?unitCachePolicy.battle:unitCachePolicy.ordinary;
}
function hintedBattleContext(canvas,kind){
 const counts=currentBattleReport()?.cacheHints?.[kind];
 if(counts)counts.requested++;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(ctx){
  hintedBattleCaches?.add(canvas);
  try{if(counts&&ctx.getContextAttributes?.()?.willReadFrequently===true)counts.reported++}catch(_){}
 }
 return ctx;
}
// Count existing traced reads only. Never retain images in the saved report.
const battleReadHistory=new WeakMap();
function recordBattleSourceRead(img,f,ms){
 const r=currentBattleReport();
 if(!r||r.reason==='complete'||!r.sourceReads)return;
 const history=battleReadHistory.get(r);
 let frames=history.images.get(img);
 const key=f.x+'/'+f.y+'/'+f.w+'/'+f.h;
 const repeat=frames?.has(key);
 const stage=r.sourceReads[Math.min(r.checkpoints.length,2)];
 if(!repeat){
  if(history.count>=4096){stage.unclassified++;return}
  if(!frames){frames=new Set();history.images.set(img,frames)}
  frames.add(key);history.count++;
 }
 const type=repeat?'repeat':'first';
 stage[type]++;stage[type+'Ms']+=ms;stage[type+'Pixels']+=f.w*f.h;
}
function startBattleReport(size){
 const r={size,startedMs:performance.now(),contextEvents:[],checkpoints:[],lossTicks:[],renderer:'unconfirmed',memory:'estimating',status:'pending',savedAt:0};
 const defer=typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&
  new URLSearchParams(location.search).get('battleWarmup')==='defer';
 r.warmupMode=defer?'defer':'normal';
 r.cacheHints={mode:unitCachePolicy.battle?'read':'default',xbox:unitCachePolicy.xbox,detection:unitCachePolicy.detection,tint:{requested:0,reported:0},crop:{requested:0,reported:0}};
 r.sourceReads=battleTicks.map(()=>({first:0,firstMs:0,firstPixels:0,repeat:0,repeatMs:0,repeatPixels:0,unclassified:0}));
 battleReadHistory.set(r,{images:new WeakMap(),count:0});
 r.gapPeaks=[null,null,null];
 r.warmupStages=battleTicks.map(()=>({frames:0,attempts:0,created:0,warmMs:0,readMs:0}));
 battleReports.set(S,r);
 saveBattleReport('preparing',null,true);
 r.renderer=battleRenderer();
 saveBattleReport('paused',null,true);
}
const battleTicks=[180,360,600];
function nextBattleCheckpoint(){
 const r=currentBattleReport();
 return r&&battleTicks[r.checkpoints.length]||0;
}
// Reuse the existing rolling window. Keep just five scalar snapshots per
// stage including the frame whose interval ended on the following callback.
function battleGapFrame(f){
 return {tick:f.tick,interval:f.interval,untrackedGap:f.untrackedGap,loop:f.loop,traceMs:f.traceMs,
  warmAttempts:f.warmAttempts,warmCreations:f.warmCreations,warmMs:f.warmMs,
  remaining:f.tintWarmRemaining,tints:f.tints,crops:f.crops,readbackPixels:f.readbackPixels,
  unitReadMs:f.unitReadMs,liveCanvases:f.liveCanvases};
}
function recordBattleGap(r,b){
 const f=b.last,i=f.tick<=180?0:f.tick<=360?1:2;
 const totals=r.warmupStages[i];
 totals.frames++;totals.attempts+=f.warmAttempts||0;totals.created+=f.warmCreations||0;
 totals.warmMs+=f.warmMs||0;totals.readMs+=f.unitReadMs||0;
 if(!Number.isFinite(f.untrackedGap)||r.gapPeaks[i]?.ms>=f.untrackedGap)return;
 r.gapPeaks[i]={ms:f.untrackedGap,tick:f.tick,frames:b.window.slice(-5).map(battleGapFrame)};
}
function recordBattleCheckpoint(b){
 const r=currentBattleReport();
 if(!r||r.reason==='complete')return;
 recordBattleGap(r,b);
 const f=b.last,target=battleTicks[r.checkpoints.length];
 if(f.tick!==target){saveBattleReport('playing',f);return}
 // Copy rolling and cumulative counters before later frames or recovery reset them.
 r.checkpoints.push({frame:f,losses:r.lossTicks.length,summary:{...b.summary,max:b.worst.interval},
  session:{...b.session},stages:JSON.parse(JSON.stringify(b.stages))});
 const done=target===600;
 saveBattleReport(done?'complete':'playing',f,true);
 if(done){
  mode='pause';pm=0;acc=0;
  // Persist the completed run before creating a temporary WebGL context.
  r.endRenderer=battleRenderer();
  try{localStorage.setItem(battleReportKey,JSON.stringify(r))}catch(_){r.status='final probe not saved'}
  openBattleReport(r);
 }
}
function battleScorecard(r){
 const shots=r.checkpoints;
 const last=shots[shots.length-1].frame;
 const adapter=r.renderer.match(/Microsoft Basic Render Driver|SraKmd_arden|SwiftShader|llvmpipe/i);
 const renderer=adapter?r.renderer.split(' · ')[0]+' · '+adapter[0]:r.renderer.slice(0,56);
 const lines=['LARGE BATTLE   /   '+r.size.toUpperCase()+'   /   '+r.reason.toUpperCase()+'   /   '+r.status,
  renderer,last.width+' × '+last.height+'   Zoom '+last.zoom.toFixed(2)+'   '+r.readMode+
  (r.lossTicks.length?'   Loss ticks '+r.lossTicks.slice(-3).join(', '):'')];
 function row(label,get){
  lines.push(label.padEnd(20)+battleTicks.map((_,i)=>String(shots[i]?get(shots[i].frame,shots[i]):'—').padStart(12)).join(''));
 }
 row('TICK',f=>f.tick);
 row('FPS',f=>(1000/f.interval).toFixed(2));
 for(const [label,key] of [['Frame','interval'],['Simulation','simMs'],['Draw','drawMs'],['Units draw','unitMs'],['Chunk','chunk'],['Gap','gap']])
  row(label+' ms',f=>f[key].toFixed(1));
 for(const key of ['mean','median','p95','max'])row('Recent '+key+' ms',(_,s)=>s.summary[key].toFixed(1));
 row('Units / buildings',f=>f.units+' / '+f.buildings);
 row('Visible units',f=>f.visibleUnits);
 row('Canvases',f=>f.liveCanvases);
 row('Graphics est. MiB',f=>(f.nativeEstimateBytes/1048576).toFixed(1));
 row('Interruptions',(_,s)=>s.losses);
 return lines.join('\n');
}
// Use the union of fields so optional bitmap, GPU and phase measurements
// remain comparable when they were present at only one checkpoint.
function battleDetails(report){
 const lines=['FULL RESULTS   /   '+report.size.toUpperCase(),report.renderer,
  'Captured '+new Date(report.savedAt).toISOString(),
  'Canvas loss ticks   '+(report.lossTicks.join(', ')||'none')];
 if(report.warmupStages)table('Stage warmup and unit reads',report.warmupStages);
 if(report.sourceReads)table('Traced source reads by stage (same atlas rectangle across teams)',report.sourceReads);
 if(report.cacheHints){
  lines.push('Xbox browser detected   '+(report.cacheHints.xbox??'unknown'));
  if(report.cacheHints.detection)lines.push('Xbox detection evidence   '+report.cacheHints.detection);
  const {mode,tint,crop}=report.cacheHints;
  lines.push('Unit cache read hint   '+mode+'   requested / reported true   tint '+tint.requested+'/'+tint.reported+'   crop '+crop.requested+'/'+crop.reported);
  lines.push('Estimated RGBA MiB per checkpoint (not GPU residency)');
  for(const {frame:f} of report.checkpoints||[]){
   const mb=n=>Number.isFinite(n)?(n/1048576).toFixed(1):'—';
   lines.push('Tick '+f.tick+'   tint '+mb(f.troopTintPixels*4)+'   crop '+mb(f.cropPixels*4)+'   all canvases '+mb(f.canvasBytes)+'   atlases '+mb(f.atlasBytes));
  }
 }
 if(report.warmupMode)lines.push('Play tint warmup   '+report.warmupMode);
 for(const [i,peak] of (report.gapPeaks||[]).entries()){
  if(!peak)continue;
  lines.push('Largest untracked gap through tick '+battleTicks[i]+' (stage only)   '+peak.ms.toFixed(1)+' ms at tick '+peak.tick);
  for(const frame of peak.frames)lines.push(JSON.stringify(frame,(_,v)=>typeof v==='number'?Math.round(v*100)/100:v));
 }
 if(report.loss?.pendingDraw)lines.push('Last staged draw at loss (interval unknown)   '+JSON.stringify(report.loss.pendingDraw));
 if(report.endRenderer)lines.push('End adapter probe   '+report.endRenderer);
 if(report.firstView)lines.push('First world view   '+JSON.stringify(report.firstView));
 for(const e of report.contextEvents||[])lines.push(e.elapsedMs+' ms · tick '+e.tick+' · '+e.canvas+' '+e.event);
 const values=report.checkpoints;
 function table(name,columns){
  const fields=new Set();
  for(const value of columns)if(value)for(const key of Object.keys(value))fields.add(key);
  if(!fields.size)return;
  const sub=[];
  lines.push('',name,'Metric'.padEnd(29)+battleTicks.map(t=>String(t).padStart(15)).join(''));
  for(const key of fields){
   const cells=battleTicks.map((_,i)=>columns[i]?.[key]);
   if(cells.some(v=>v&&typeof v==='object')){sub.push([key,cells]);continue}
   if(cells.every(v=>v==null||v===''))continue;
   const label=key.replace(/([a-z])([A-Z])/g,'$1 $2');
   const display=cells.map(v=>v==null?'—':typeof v==='number'&&!Number.isInteger(v)?v.toFixed(3):String(v));
   if(label.length>28||display.some(v=>v.length>14)){
    lines.push(label,...display.map((v,i)=>'  '+battleTicks[i]+'   '+v));
   }else lines.push(label.padEnd(29)+display.map(v=>v.padStart(15)).join(''));
  }
  for(const [key,cells] of sub)table(name+' / '+key,cells);
 }
 table('Frame',values.map(s=>s.frame));
 table('Recent frames',values.map(s=>s.summary));
 table('Session totals',values.map(s=>s.session));
 ['Early','Middle','Late'].forEach((label,i)=>table(label+' totals',values.map(s=>s.stages[i])));
 return lines.join('\n');
}
function formatBattleReport(report){
 if(!report)return 'No Large Battle Test saved on this origin.';
 const lines=['Large Battle Test · '+new Date(report.savedAt).toISOString(),
  report.size+' · '+report.units+' units · '+report.buildings+' buildings · '+report.reason,
  'Adapter '+report.renderer,report.memory];
 if(report.loss)lines.push('Context lost · '+new Date(report.loss.at).toISOString()+' · '+report.loss.memory);
 const f=report.frame;
 if(f?.interval>0)lines.push('Last completed frame · tick '+f.tick+' · '+(1000/f.interval).toFixed(2)+' FPS',
  'Frame '+f.interval.toFixed(1)+' ms · draw '+f.drawMs.toFixed(1)+' ms · sim '+f.simMs.toFixed(1)+' ms');
 else lines.push('No completed gameplay frame recorded.');
 return lines.join('\n')+'\n\nDetails\n'+JSON.stringify(report,null,2);
}
let battleReportView=null;
function openBattleReport(completed=null){
 const panel=document.createElement('section'),copy=document.createElement('button'),close=document.createElement('button'),body=document.createElement('pre');
 panel.style.cssText='position:fixed;inset:0;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);background:#111;color:white;z-index:99999;padding:min(2vh,2vw)';
 close.textContent='Back to title (Esc / B)  ·  Scroll with wheel, arrows, D-pad or right stick';
 close.style.cssText='padding:12px;font:18px system-ui;cursor:pointer';
 copy.textContent='Copy full report';
 copy.style.cssText=close.style.cssText+';margin-left:8px';
 body.style.cssText='grid-column:1/-1;user-select:text;-webkit-user-select:text;cursor:text;touch-action:auto;overflow:auto;min-height:0;white-space:pre-wrap;overflow-wrap:anywhere;font:16px monospace;overscroll-behavior:contain';
 try{
  const report=completed||JSON.parse(localStorage.getItem(battleReportKey));
  if(report?.checkpoints?.length){
   body.style.cssText+=';margin:1vh 0 0;white-space:pre;overflow:auto;font:bold min(3.15vh,2.55vw)/1.2 monospace';
   body.textContent=battleScorecard(report);
   const details=document.createElement('span');
   details.style.cssText='display:block;margin-top:8vh;font:normal min(2.75vh,2vw)/1.35 monospace;white-space:pre-wrap;overflow-wrap:anywhere';
   details.textContent=battleDetails(report);
   if(!completed)details.textContent+='\n\n'+formatBattleReport(report);
   body.append(details);
   if(completed)close.textContent='Test complete · Scroll for full results · Back to title (Esc / B)';
  }else body.textContent=formatBattleReport(report);
 }
 catch(_){body.textContent='Battle report unavailable.'}
 panel.append(close,copy,body);document.body.appendChild(panel);close.focus();
 // Capture before game handlers. Leave native wheel and touch scrolling intact.
 const events=['wheel','keydown','keyup','click','pointerdown','pointerup','pointermove','touchstart','touchend','contextmenu'];
 function exit(){
  for(const name of events)window.removeEventListener(name,input,true);
  panel.remove();battleReportView=null;
  if(completed){mode='title';perfTestMatch=0}
  quarantineGamepadInput();cv.focus();
  try{
   const url=new URL(location.href);url.searchParams.delete('battleReport');
   history.replaceState(history.state,'',url);
  }catch(_){}
 }
 function selectReport(){
  const selection=window.getSelection(),range=document.createRange();
  range.selectNodeContents(body);
  selection.removeAllRanges();selection.addRange(range);
 }
 async function copyReport(){
  try{
   await navigator.clipboard.writeText(body.innerText);
   copy.textContent='Copied!';
  }catch(_){
   selectReport();
   copy.textContent='Selected · Use Copy';
  }
 }
 function input(e){
  e.stopImmediatePropagation();
  if(e.type==='click'&&e.target===copy){copyReport();return}
  if(e.type==='keydown'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){
   e.preventDefault();selectReport();return;
  }
  if(e.type==='keydown'&&e.target===copy&&(e.key==='Enter'||e.key===' ')){
   e.preventDefault();if(!e.repeat)copyReport();return;
  }
  if(e.shiftKey&&e.key?.startsWith('Arrow'))return;
  if(e.type==='click'&&e.target===close){exit();return}
  if(e.type!=='keydown')return;
  const page=body.clientHeight*.85;
  const delta={ArrowDown:64,ArrowUp:-64,PageDown:page,PageUp:-page,Home:-body.scrollHeight,End:body.scrollHeight,' ':e.shiftKey?-page:page}[e.key];
  if(typeof delta==='number'){e.preventDefault();body.scrollTop+=delta}
  if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();if(!e.repeat)exit()}
 }
 for(const name of events)window.addEventListener(name,input,true);
 let previous=0;
 battleReportView=now=>{
  const dt=Math.min(50,now-previous);previous=now;
  let controller;
  try{controller=Array.from(navigator.getGamepads()).find(p=>p?.connected)}catch(_){return}
  if(!controller)return;
  const down=i=>!!controller.buttons[i]?.pressed;
  if(down(1)){exit();return}
  const stick=controller.axes[3]||0;
  const direction=Number(down(13))-Number(down(12))||(Math.abs(stick)>.25?stick:0);
  if(direction)body.scrollTop+=direction*dt*.9;
 };
}
if(typeof window!=='undefined'&&window.addEventListener){
 window.addEventListener('pagehide',()=>{
  const report=currentBattleReport();
  if(!report)return;
  report.exitAt=Date.now();
  try{localStorage.setItem(battleReportKey,JSON.stringify(report))}catch(_){}
 });
 if(typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(location.search).get('battleReport')==='1')openBattleReport();
}
