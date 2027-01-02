import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
// Context-loss diagnostics are the only new persistent writes permitted.
const gameStorage=storage=>JSON.stringify([...storage].filter(([key])=>!/^ck_graphics_loss_(latest|[0-3])$/.test(key)));

const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8');
const picture=readFileSync(new URL('../js/engine-picture.js',import.meta.url),'utf8');
const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
function game(sharpHud=false,userAgent,search,adapter){
 const {source,sandbox,storage,listeners}=headlessGame();
 if(userAgent)sandbox.navigator.userAgent=userAgent;
 if(search)Object.assign(sandbox,{location:{search},URLSearchParams});
 const adapterStats={probes:0,releases:0};
 const events=new Map();sandbox.document.getElementById('c').addEventListener=(name,fn)=>events.set(name,fn);
 const create=sandbox.document.createElement;sandbox.document.createElement=tag=>{
  if(tag==='div')return {style:{},setAttribute(){},remove(){}};
  const element=create(tag);
  if(tag==='canvas'){
   element.addEventListener=()=>{};
   if(adapter!==undefined){
    const get=element.getContext.bind(element);
    element.getContext=(type,options)=>{
     if(type!=='webgl2'&&type!=='webgl')return get(type,options);
     adapterStats.probes++;
     if(adapter===null)return null;
     return {getExtension(name){
      if(name==='WEBGL_debug_renderer_info')return {UNMASKED_RENDERER_WEBGL:1};
      if(name==='WEBGL_lose_context')return {loseContext(){adapterStats.releases++}};
     },getParameter(){return adapter}};
    };
   }
  }
  return element;
 };
 const hud=sharpHud?sandbox.document.createElement('canvas'):null;
 if(hud){const get=sandbox.document.getElementById;sandbox.document.getElementById=id=>id==='ck-hud'?hud:get(id)}
 sandbox.document.body={appendChild(){}};
 sandbox.diplomacyMenuItems=()=>[];
 sandbox.tributeMenuItems=()=>[];
 sandbox.villagerPriorityMenuItems=()=>[];
 vm.createContext(sandbox);
 vm.runInContext(readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+'\n'+source+'\n'+ui+'\nglobalThis.evalGame=code=>eval(code);',sandbox);
 // This synchronous fixture supplies its own scene before fetch microtasks run.
 vm.runInContext('artScope.fetching=false;ui=1;rs()',sandbox); // Measure pixel ratios at native UI scale.
 return {run:sandbox.evalGame,storage,events,hud,listeners,adapterStats};
}
const snap=run=>JSON.parse(run('JSON.stringify({scale:perfRenderScale,sharp:perfSharpHud,dpr:DPR,canvas:[cv.width,cv.height],logical:[CW,CH],mode,selected:currentXboxPicturePreset()})'));
function nativeRecoveryScene(run){
 run(`start();S.us=[{k:'mil',t:0,hp:10},{k:'mil',t:1,hp:10}];
  const frames=Array.from({length:8},(_,i)=>({x:i*2,y:0,w:2,h:2,ax:1,ay:1}));
  const anims={};for(const t of[0,1])for(const state of['idle','walk','attack','work'])anims['mil/'+state+'/'+t]={frames:state==='idle'?[frames[0]]:frames};
  regAtlas('recovery',{width:16,height:2},{painted:true,motion:true,anims});performance.now=()=>0;`);
}
test('offline tint interruption blocks cold draws until manual bounded retry and never auto-resumes',()=>{
 const {run,storage}=game();nativeRecoveryScene(run);
 run(`mode='pause';setXboxPicturePreset(2);globalThis.healthy=assetFrame('mil',0,0,0,0).img;queueRosterTintWarmup(S);mode='play';
  globalThis.worldDraws=0;drawWorld=()=>worldDraws++;drawXboxHudOverlays=()=>{throw Error('cold HUD')};readPad=()=>{};ctl=()=>{mode='play'};`);
 const before=run('JSON.stringify(S)'),saved=gameStorage(storage),quality=snap(run);
 assert.equal(run(`handleGraphicsTintFailure(paintedTintFailure(Error('allocation'))) `),true);
 run('for(let i=1;i<=5;i++)frame2(i*16)');
 assert.equal(run('mode'),'pause');assert.equal(run('worldDraws'),0);assert.equal(run('TINT_WARMUP.status'),'cancelled');
 assert.equal(run('GRAPHICS_RECOVERY.losses'),0);assert.equal(run('GRAPHICS_RECOVERY.tintFailures'),1);assert.equal(run('CK_ERR'),null);
 assert.equal(run('healthy.width'),2);assert.equal(run('JSON.stringify(S)'),before);assert.equal(gameStorage(storage),saved);
 assert.equal(snap(run).selected,quality.selected);assert.deepEqual(snap(run).canvas,quality.canvas);
 run(`pmItems()[0].a();globalThis.maxRetry=0;for(let i=0;TINT_WARMUP.status==='pending'&&i<30;i++){
  const prior=TEAM_FRAME_CACHE.creations;warm();maxRetry=Math.max(maxRetry,TEAM_FRAME_CACHE.creations-prior)}`);
 assert.ok(run('maxRetry')<=4);assert.equal(run('TINT_WARMUP.failed'),0);assert.equal(run('checkGraphicsRestoreReadiness()'),false);
 assert.equal(run('mode'),'pause');assert.equal(run('GRAPHICS_RECOVERY.tintFailure'),null);
 assert.equal(run('JSON.stringify(S)'),before);assert.equal(gameStorage(storage),saved);
 run('pmItems()[0].a()');assert.equal(run('mode'),'play','only a later explicit Resume action starts play');
});
test('failed manual tint preparation stays blocked without retry loops',()=>{
 const {run}=game();nativeRecoveryScene(run);
 run(`mode='play';handleGraphicsTintFailure(paintedTintFailure());paintedTeamFrame=()=>{throw paintedTintFailure()};pmItems()[0].a();
  advanceRosterTintWarmup();checkGraphicsRestoreReadiness();globalThis.attempts=TINT_WARMUP.processed;
  for(let i=0;i<8;i++){warm();checkGraphicsRestoreReadiness()}`);
 assert.equal(run('mode'),'pause');assert.equal(run('TINT_WARMUP.failed'),2);assert.equal(run('TINT_WARMUP.processed'),run('attempts'));
 assert.equal(run('graphicsRestorePending()'),true);assert.equal(run('GRAPHICS_RECOVERY.readiness.reason'),'failed');assert.equal(run('CK_ERR'),null);
});
test('a failure outside the roster plan makes one draw attempt per explicit retry',()=>{
 const {run}=game();run(`start();S.us=[];mode='play';handleGraphicsTintFailure(paintedTintFailure());
  readPad=()=>{};ctl=()=>{};globalThis.drawAttempts=0;drawWorld=()=>{drawAttempts++;throw paintedTintFailure()};`);
 const before=run('JSON.stringify(S)');run('for(let i=1;i<=4;i++)frame(i*16)');assert.equal(run('drawAttempts'),0);
 run('pmItems()[0].a();frame(80)');assert.equal(run('drawAttempts'),1);assert.equal(run('mode'),'pause');
 run('for(let i=6;i<=10;i++)frame(i*16)');assert.equal(run('drawAttempts'),1);assert.equal(run('CK_ERR'),null);
 assert.equal(run('JSON.stringify(S)'),before);assert.equal(run('GRAPHICS_RECOVERY.tintFailures'),2);
});
test('tint recovery rejects online and unrelated errors and releases stale-world gates',()=>{
 const {run}=game();run(`start();mode='play';window.CK_NET={isRunning:()=>true}`);
 assert.equal(run('handleGraphicsTintFailure(paintedTintFailure())'),false);assert.equal(run('mode'),'play');
 run('window.CK_NET=null');assert.equal(run(`handleGraphicsTintFailure(Error('bug'))`),false);
 run('handleGraphicsTintFailure(paintedTintFailure());globalThis.oldWorld=S;S={...S}');
 assert.equal(run('graphicsRestorePending()'),false);assert.equal(run('GRAPHICS_RECOVERY.tintFailure'),null);
 run('mode="title"');assert.equal(run('handleGraphicsTintFailure(paintedTintFailure())'),false);assert.equal(run('mode'),'title');
});
test('A, B and Menu all request bounded recovery and resume only after readiness',()=>{
 for(const button of[0,1,9]){
  const {run}=game();nativeRecoveryScene(run);run('mode="play";handleGraphicsTintFailure(paintedTintFailure())');
  const state=run('JSON.stringify(S)');run('E.fill(false);E['+button+']=true;ctl(0);E.fill(false)');
  assert.equal(run('mode'),'pause');assert.equal(run('GRAPHICS_RECOVERY.tintFailure'),null);assert.equal(run('TINT_WARMUP.status'),'pending');
  run('advanceRosterTintWarmup();globalThis.retryIndex=TINT_WARMUP.index;globalThis.retryJobs=TINT_WARMUP.jobs');
  assert.ok(run('TINT_WARMUP.creations')<=4);
  run('E['+button+']=true;ctl(0);E.fill(false)');
  assert.equal(run('TINT_WARMUP.index'),run('retryIndex'));assert.equal(run('TINT_WARMUP.jobs===retryJobs'),true,'repeated resume does not restart pending preparation');
  run("while(TINT_WARMUP.status==='pending')advanceRosterTintWarmup();checkGraphicsRestoreReadiness()");
  assert.equal(run('mode'),'pause');run('E['+button+']=true;ctl(0);E.fill(false)');assert.equal(run('mode'),'play');
  assert.equal(run('JSON.stringify(S)'),state);
  run('mode="pause";E['+button+']=true;ctl(0);E.fill(false)');assert.equal(run('mode'),'play','ordinary pause controls retain their existing action');
 }
});
test('back from Objectives and Technology Tree keeps the fault blocked until a separate resume press',()=>{
 for(const screen of['Objectives','Technology Tree']){
  const {run}=game();nativeRecoveryScene(run);run('mode="play";handleGraphicsTintFailure(paintedTintFailure())');
  run('pmItems().find(x=>x.n==='+JSON.stringify(screen)+').a();E.fill(false);E[1]=true;ctl(0);E.fill(false)');
  assert.equal(run('mode'),'pause');assert.equal(run('TINT_WARMUP.status'),'cancelled');assert.equal(run('graphicsRestorePending()'),true);
  run('E[1]=true;ctl(0);E.fill(false)');assert.equal(run('TINT_WARMUP.status'),'pending');assert.equal(run('mode'),'pause');
 }
});
test('leaving an active gate cancels only its old preparation source and predictions',()=>{
 for(const exit of['title','end','multiplayer','setup','camp','brief','error','online']){
  const {run}=game();nativeRecoveryScene(run);
  run(`mode='play';handleGraphicsTintFailure(paintedTintFailure());retryGraphicsRestore();advanceRosterTintWarmup(3,1);
   TINT_PREDICTION.world=S;TINT_PREDICTION.jobs.set('old',{});`);
  assert.ok(run('graphicsSurfaceEstimate().tintWarmSourceBytes')>0);
  if(exit==='online')run('window.CK_NET={isRunning:()=>true}');else run('mode='+JSON.stringify(exit));
  assert.equal(run('graphicsRestorePending()'),false);assert.equal(run('TINT_WARMUP.status'),'cancelled');assert.equal(run('TINT_WARMUP.jobs.length'),0);
  assert.equal(run('TINT_WARMUP.required.length'),0);assert.equal(run('TINT_PREDICTION.jobs.size'),0);assert.equal(run('graphicsSurfaceEstimate().tintWarmSourceBytes'),0);
 }
});
test('stale gate cleanup preserves newly planned jobs for the replacement world',()=>{
 const {run}=game();nativeRecoveryScene(run);
 run(`mode='play';handleGraphicsTintFailure(paintedTintFailure());retryGraphicsRestore();
  S={...S};queueRosterTintWarmup(S);globalThis.newJobs=TINT_WARMUP.jobs;
  TINT_PREDICTION.world=S;TINT_PREDICTION.jobs.set('new',{});`);
 const state=run('JSON.stringify(S)');assert.equal(run('graphicsRestorePending()'),false);
 assert.equal(run('TINT_WARMUP.world===S'),true);assert.equal(run('TINT_WARMUP.jobs===newJobs'),true);assert.equal(run('TINT_WARMUP.status'),'pending');
 assert.equal(run('TINT_PREDICTION.jobs.has("new")'),true);run('advanceRosterTintWarmup()');assert.equal(run('TINT_WARMUP.creations'),4);
 assert.equal(run('JSON.stringify(S)'),state);
});

test('original, balanced and smooth presets keep controller and game projection unchanged',()=>{
 const {run,storage}=game();
 run('start();mode="pause"');
 const start=snap(run);
 const controls=run('JSON.stringify([cam,cur,s2w(420,360),w2s(15,25),CW,CH])');
 assert.equal(start.scale,1);assert.equal(start.sharp,0);assert.equal(start.selected,0);
 for(const [i,scale,width,height] of [[1,.75,960,540],[2,.5,640,360],[0,1,1280,720]]){
  assert.equal(run('setXboxPicturePreset('+i+')'),true);
  const t=snap(run);
  assert.equal(t.scale,scale);assert.equal(t.sharp,i===0?0:1);
  assert.equal(t.dpr,scale);
  assert.deepEqual(t.canvas,[width,height]);
  assert.deepEqual(t.logical,[1280,720]);
  assert.equal(t.selected,i);
  assert.equal(run('JSON.stringify([cam,cur,s2w(420,360),w2s(15,25),CW,CH])'),controls);
 }
 assert.equal(storage.has('ck_set'),false,'temporary choice must not affect persistent settings');
});
test('Xbox picture preset appears in ordinary paused games and cycles via controller A and D-pad',()=>{
 const {run}=game();
 run('start();mode="pause"');
 const names=JSON.parse(run('JSON.stringify(pmItems().filter(x=>x.n==="Xbox picture preset").map(x=>x.v()))'));
 assert.deepEqual(names,['Original 100%']);
 run('pmItems().find(x=>x.n==="Xbox picture preset").r()');
 assert.equal(snap(run).selected,1);
 run('pmItems().find(x=>x.n==="Xbox picture preset").a()');
 assert.equal(snap(run).selected,2);
 run('pmItems().find(x=>x.n==="Xbox picture preset").l()');
 assert.equal(snap(run).selected,1);
 run('perfRenderScale=.62;perfSharpHud=1');
 assert.equal(run('currentXboxPicturePreset()'),-1,'diagnostics can create a custom state without a false preset label');
 run('pmItems().find(x=>x.n==="Xbox picture preset").r()');
 assert.equal(snap(run).selected,1,'custom settings cycle to Balanced predictably');
 assert.match(ui,/n:'Xbox picture preset'/);
});
test('preset cannot run outside a match or mutate ongoing benchmark, and new match resets',()=>{
 const {run}=game();
 assert.equal(run('setXboxPicturePreset(2)'),false);
 run('start();mode="pause"');
 assert.equal(run('setXboxPicturePreset(2)'),true);
 run('perfTestMatch=1;beginCanvasBenchmark()');
 assert.equal(run('setXboxPicturePreset(3)'),false);
 run('stopCanvasBenchmark(true)');
 run('mode="pause";setXboxPicturePreset(3)');
 assert.equal(snap(run).selected,3);
 assert.equal(snap(run).scale,.5,'Adaptive replaces the rejected 40% setting');
 run('start()');
 assert.equal(snap(run).selected,0);
 assert.equal(run('currentXboxPicturePreset()'),0);
 run('mode="pause";setXboxPicturePreset(2);mode="title";drawFrontEndScreen=function(){return true};draw(.016)');
 assert.equal(snap(run).selected,0);
});
test('the coloured overflow experiment is off by default, test-save-only, offline and never saved',()=>{
 const {run,storage}=game();run('start();mode="pause"');
 assert.equal(run('UNIT_TINT_WORKSPACE.enabled'),false);assert.equal(run('setUnitTintExperiment(true)'),false);
 assert.equal(run('pmItems().some(x=>x.n==="Unit tint cap test")'),false);
 run('mode="title"');assert.equal(run('loadSeriesSPerformanceSave(50)'),true);run('mode="pause"');
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage),picture=snap(run);
 run('pmItems().find(x=>x.n==="Unit tint cap test").a()');assert.equal(run('UNIT_TINT_WORKSPACE.enabled'),true);
 assert.deepEqual(snap(run),picture);assert.equal(run('JSON.stringify(S)'),state);assert.equal(gameStorage(storage),saved);
 run('canvasBenchmark={}');assert.equal(run('setUnitTintExperiment(false)'),false);run('canvasBenchmark=null');
 run('window.CK_NET={isRunning:()=>true}');assert.equal(run('beginUnitTintScope()'),false);
 run('setUnitTintExperiment(false)');assert.equal(run('setUnitTintExperiment(true)'),false);
 run('window.CK_NET=null;mode="play"');assert.equal(run('setUnitTintExperiment(true)'),false);
 run('mode="pause";perfTestMatch=0');assert.equal(run('unitTintExperimentAllowed()'),false);
});
test('picture preset temporarily yields native resolution in menu views, then restores on returning to game',()=>{
 const {run}=game();
 run('start();mode="pause";setXboxPicturePreset(2)');
 assert.equal(snap(run).selected,2);
 run('mode="tree";drawFrontEndScreen=()=>true;draw(.016)');
 assert.equal(run('perfRenderScale'),1,'full-screen tech tree is drawn at full native resolution');
 assert.equal(run('selectedXboxPicturePreset'),2);
 run('mode="pause";drawFrontEndScreen=()=>false;drawWorld=()=>{};drawGameOverlays=()=>{};draw(.016)');
 assert.equal(snap(run).selected,2,'returning to pause restores previous clear-HUD picture preset');
 run('mode="slots";drawFrontEndScreen=()=>true;draw(.016)');
 assert.equal(run('perfRenderScale'),1);
 run('mode="play";drawFrontEndScreen=()=>false;draw(.016)');
 assert.equal(snap(run).selected,2);
 run('mode="title";drawFrontEndScreen=()=>true;draw(.016)');
 assert.equal(run('selectedXboxPicturePreset'),-1);
 assert.equal(snap(run).selected,0);
});
test('manual graphics diagnostics override a previously selected preset',()=>{
 const {run}=game();
 run('start();mode="pause";setXboxPicturePreset(2)');
 run('pmItems().find(x=>x.n==="Canvas pixel test").r()');
 assert.equal(run('selectedXboxPicturePreset'),-1);
 assert.equal(run('perfRenderScale'),.75);
 run('drawFrontEndScreen=()=>false;drawWorld=()=>{};drawGameOverlays=()=>{};draw(.016)');
 assert.equal(run('perfRenderScale'),.75,'manual 75 percent choice must not be undone automatically');
});
test('no saved state field, source artwork degradation, new controls or hosted services',()=>{
 assert.match(picture,/perfRenderScale=p\.scale;perfSharpHud=p\.sharp/);
 assert.match(picture,/perfFlatField=0;perfLayerMode=0/);
 assert.match(ui,/Original 100%, Balanced 75%, Smooth 50%, or optional Adaptive/);
 assert.doesNotMatch(engine,/Extra smooth 40%/);
 const setting=engine.match(/function sset\(\)\{[\s\S]*?JSON\.stringify\(\{([\s\S]*?)\}\)\)/);
 assert.ok(setting);
 for(const word of ['perfSharpHud','perfRenderScale','xboxPicturePreset'])assert.ok(!setting[1].includes(word));
});

test('world canvas loss pauses offline play, clears derived pixels on restoration and preserves game and saves',()=>{
 const {run,storage,events}=game();run('start();perfHud=1;perfStepPeak=208;perfDrawPeak=3427;acc=.1');
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage);let prevented=false;
 events.get('contextlost')({preventDefault(){prevented=true}});
 assert.equal(prevented,false,'Canvas2D restoration must remain enabled');assert.equal(run('mode'),'pause');assert.equal(run('acc'),0);assert.equal(run('GRAPHICS_RECOVERY.lost.size'),1);
 run('frame2(last+1000)');assert.equal(run('JSON.stringify(S)'),state);assert.equal(gameStorage(storage),saved);
 const record=JSON.parse(storage.get('ck_graphics_loss_latest'));
 assert.equal(record.loss,1);assert.equal(record.world,true);assert.ok(storage.has('ck_graphics_loss_0'));
 run('TCH.set(1,{});TEAM_FRAME_CACHE.entries.set("fake",{});TEAM_FRAME_CACHE.pixels=42');
 events.get('contextrestored')();
 assert.equal(run('GRAPHICS_RECOVERY.lost.size'),0);assert.equal(run('GRAPHICS_RECOVERY.status'),null);assert.equal(run('TCH.size+TEAM_FRAME_CACHE.entries.size+TEAM_FRAME_CACHE.pixels'),0);
 assert.equal(run('perfStepPeak+perfDrawPeak'),0);assert.equal(run('mode'),'pause');assert.equal(run('JSON.stringify(S)'),state);assert.equal(gameStorage(storage),saved);
});
test('canvas recovery never pauses or changes multiplayer simulation authority',()=>{
 const {run,events}=game();run('start();window.CK_NET={isRunning:()=>true};TINT_WARMUP.status="sentinel";');
 const state=run('JSON.stringify(S)');events.get('contextlost')({preventDefault(){}});
 assert.equal(run('mode'),'play');events.get('contextrestored')();assert.equal(run('mode'),'play');assert.equal(run('JSON.stringify(S)'),state);
 assert.equal(run('TINT_WARMUP.status'),'sentinel','multiplayer restoration does not schedule solo roster preparation');
});
test('restoration preserves every selected preset and its sharp HUD through repeated losses',()=>{
 const {run,events,hud}=game(true);run('start();mode="pause"');
 for(const preset of[0,1,2,3]){
  run('setXboxPicturePreset('+preset+')');const before=snap(run);
  for(let i=0;i<3;i++){events.get('contextlost')();events.get('contextrestored')()}
  assert.deepEqual(snap(run),before);assert.equal(run('GRAPHICS_RECOVERY.scale'),1);
  assert.deepEqual([hud.width,hud.height,hud.style.display],preset?[1280,720,'block']:[1,1,'none']);
 }
});
test('overlapping world/HUD loss restarts native roster preparation only after the final restore',()=>{
 const {run,events,storage}=game();
 nativeRecoveryScene(run);
 run('globalThis.hudEvents={};installCanvasRecovery({addEventListener:(name,fn)=>hudEvents[name]=fn});advanceRosterTintWarmup(3,1);TINT_PREDICTION.jobs.set("old",{});TINT_PREDICTION.world=S');
 assert.equal(run('TINT_WARMUP.creations'),1);assert.equal(run('!!TINT_WARMUP.source'),true);
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage);
 events.get('contextlost')();run('hudEvents.contextlost()');
 const lossCount=run('GRAPHICS_RECOVERY.losses');events.get('contextlost')();
 assert.equal(run('GRAPHICS_RECOVERY.losses'),lossCount,'duplicate loss events are ignored');
 events.get('contextrestored')();
 assert.equal(run('GRAPHICS_RECOVERY.lost.size'),1);assert.equal(run('TEAM_FRAME_CACHE.entries.size'),0,'world loss releases derived pixels before the browser restores');
 assert.equal(run('!!GRAPHICS_RECOVERY.status'),true);assert.equal(run('TINT_WARMUP.creations'),1);
 run('hudEvents.contextrestored()');
 assert.equal(run('GRAPHICS_RECOVERY.status'),null);assert.equal(run('TEAM_FRAME_CACHE.entries.size'),0);
 assert.equal(run('TINT_WARMUP.total'),2);assert.equal(run('TINT_WARMUP.status'),'pending');
 assert.equal(run('TINT_WARMUP.creations'),0);assert.equal(run('TINT_WARMUP.source'),null);
 assert.equal(run('TINT_PREDICTION.jobs.size'),0);assert.equal(run('TINT_PREDICTION.world'),null);
 events.get('contextrestored')();assert.equal(run('TINT_WARMUP.total'),2,'duplicate restores do not restart the queue');
 let callbacks=0;
 while(run('TINT_WARMUP.status')==='pending'){
  assert.ok(run('advanceRosterTintWarmup().created')<=4);callbacks++;
 }
 assert.equal(callbacks,1);assert.equal(run('TINT_WARMUP.creations'),2);assert.equal(run('TINT_WARMUP.failed'),0);
 assert.equal(run('checkGraphicsRestoreReadiness()'),false);assert.equal(run('GRAPHICS_RECOVERY.preparing'),false);
 assert.equal(run('mode'),'pause');assert.equal(run('JSON.stringify(S)'),state);assert.equal(gameStorage(storage),saved);
});
test('restore callbacks block simulation and cold world/HUD draws until native residency is verified',()=>{
 const {run,events,storage}=game(true);nativeRecoveryScene(run);
 events.get('contextlost')();events.get('contextrestored')();
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage);
 run(`globalThis.worldDraws=0;globalThis.proceduralDraws=0;
  drawWorld=()=>{worldDraws++};hud=()=>{throw Error('cold HUD draw')};drawPause=()=>{};
  readPad=()=>{};ctl=()=>{mode='play'};step=()=>{throw Error('simulation advanced')};
  WQ=[['missing',0,0,0]];spr=()=>{proceduralDraws++};`);
 for(let i=0;i<1;i++){
  run('frame2(last+1000)');assert.equal(run('mode'),'pause');assert.equal(run('acc'),0);
  assert.equal(run('perfStepCount'),0);assert.ok(run('GRAPHICS_TRACE.frame.warmCreations')<=4);
  assert.equal(run('worldDraws+proceduralDraws'),0);assert.equal(run('GRAPHICS_RECOVERY.preparing'),true);
 }
 assert.equal(run('TINT_WARMUP.status'),'drained');assert.equal(run('TINT_WARMUP.creations'),2);
 assert.equal(run('checkGraphicsRestoreReadiness()'),false);assert.equal(run('mode'),'pause','readiness never auto-resumes');
 const creations=run('TEAM_FRAME_CACHE.creations');
 run('for(const j of TINT_WARMUP.required)paintedTeamFrame(j.atlas,j.team,j.frame,j.kind)');
 assert.equal(run('TEAM_FRAME_CACHE.creations'),creations,'all required native frames are resident');
 assert.equal(run('JSON.stringify(S)'),state);assert.equal(gameStorage(storage),saved);
 run('pmItems()[0].a()');assert.equal(run('mode'),'play');
});
test('A, B and Menu cannot bypass preparation; capacity failure stays paused and can be retried',()=>{
 const {run,events}=game();nativeRecoveryScene(run);
 events.get('contextlost')();events.get('contextrestored')();
 run('readPad=()=>{};snd=0;drawWorld=()=>{throw Error("cold world draw")};drawPause=()=>{};WQ=[];globalThis.actualWarm=warm;warm=()=>{}');
 const state=run('JSON.stringify(S)');
 for(const button of[0,1,9]){
  run('E.fill(false);E['+button+']=true;frame2(last+16)');assert.equal(run('mode'),'pause');
 }
 run('warm=actualWarm;E.fill(false);TEAM_FRAME_GROUPS.troop.limit=4;queueRosterTintWarmup(S);frame2(last+16);frame2(last+16)');
 assert.equal(run('GRAPHICS_RECOVERY.readiness.reason'),'incomplete');assert.equal(run('mode'),'pause');
 assert.match(run('graphicsRestoreMessage()'),/incomplete/);
 const count=run('TINT_WARMUP.creations');run('frame2(last+16)');assert.equal(run('TINT_WARMUP.creations'),count,'blocked plans never retry automatically');
 run('TEAM_FRAME_GROUPS.troop.limit=13*1024*1024;pmItems()[0].a()');
 assert.equal(run('mode'),'pause');assert.equal(run('TINT_WARMUP.status'),'pending');
 while(run('TINT_WARMUP.status')==='pending')run('advanceRosterTintWarmup()');
 assert.equal(run('checkGraphicsRestoreReadiness()'),false);assert.equal(run('JSON.stringify(S)'),state);
});
test('leaving or replacing a match releases its restore gate without blocking the next world',()=>{
 const {run,events}=game();nativeRecoveryScene(run);
 events.get('contextlost')();events.get('contextrestored')();
 run('mode="tree";warm()');assert.equal(run('TINT_WARMUP.status'),'drained','safe menus can finish the small recovery plan');
 run('mode="title"');assert.equal(run('graphicsRestorePending()'),false);assert.equal(run('GRAPHICS_RECOVERY.world'),null);
 nativeRecoveryScene(run);events.get('contextlost')();events.get('contextrestored')();
 run('start()');assert.equal(run('graphicsRestorePending()'),false);assert.equal(run('mode'),'play');
});
test('fresh performance fixtures reset prior peaks and all isolation passes',()=>{
 const {run}=game();run('perfStepPeak=208;perfDrawPeak=3427;perfStepCount=5;perfFogMs=11;perfObjectPass=3;perfUnitPass=3;perfFrameIntervalMs=500');
 assert.equal(run('loadSeriesSPerformanceSave(50)'),true);
 assert.equal(run('perfStepPeak+perfDrawPeak+perfStepCount+perfFogMs+perfObjectPass+perfUnitPass+perfFrameIntervalMs'),0);
});

test('performance display reports unclamped RAF time through a one-second stall',()=>{
 const {run}=game();run('start();perfHud=1;perfFrameIntervalMs=1000;perfFps=0;globalThis.perfLabels=[];tx=text=>perfLabels.push(text);drawPerfOverlay(.25)');
 assert.match(run('perfLabels[0]'),/1 FPS  1000.0 ms/);
 assert.match(run('perfLabels.find(text=>text.startsWith("RAF"))'),/^RAF 1000.0 ms/,'one overlay draw reports the same frame interval in both rows');
 assert.match(run('perfLabels.find(text=>text.startsWith("SIM"))'),/0 ticks/);
 assert.match(run('perfLabels.find(text=>text.startsWith("CHUNK"))'),/FOG 0.0/);
 assert.match(run('perfLabels.find(text=>text.startsWith("CANVAS"))'),/ZOOM/);
});

test('repeated Xbox world context losses preserve chosen quality, counters, diagnostic records and the match',()=>{
 const {run,storage,events}=game();
 run('start();perfHud=1');
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage);
 const target=[1,1,1,1,1];
 for(let i=0;i<target.length;i++){
  run('mode="play"');
  events.get('contextlost')({preventDefault(){throw Error('must restore naturally')}});
  assert.equal(run('mode'),'pause');
  events.get('contextrestored')();
  assert.equal(run('GRAPHICS_RECOVERY.worldLosses'),i+1);
  assert.equal(run('GRAPHICS_RECOVERY.scale'),target[i]);
  assert.equal(run('DPR'),target[i]);
  assert.equal(snap(run).canvas[0],Math.round(1280*target[i]));
  assert.equal(run('JSON.stringify(S)'),state,'no entity or sim state is modified');
  assert.equal(gameStorage(storage),saved,'no local save or preference is rewritten');
  assert.equal(JSON.parse(storage.get('ck_graphics_loss_latest')).loss,run('GRAPHICS_RECOVERY.losses'));
 }
 run('perfFrameIntervalMs=70;perfFps=0;globalThis.perfLabels=[];tx=x=>perfLabels.push(x);mode="play";drawPerfOverlay(.07)');
 assert.match(run('perfLabels.find(x=>x.startsWith("CANVAS"))'),/SCALE 100%/);
 assert.doesNotMatch(run('perfLabels.find(x=>x.startsWith("CANVAS"))'),/SAFE/);
 for(let i=0;i<4;i++)assert.ok(storage.has('ck_graphics_loss_'+i),'four loss slots remain available');
});
test('repeated canvas resize with the same dimensions does not invalidate the drawing surface',()=>{
 const {run}=game();run('start();mode="pause"');
 run('globalThis.canvasResizeWrites=0;(()=>{let w=cv.width,h=cv.height;Object.defineProperty(cv,"width",{configurable:true,get:()=>w,set:v=>{canvasResizeWrites++;w=v}});Object.defineProperty(cv,"height",{configurable:true,get:()=>h,set:v=>{canvasResizeWrites++;h=v}})})()');
 run('rs();rs();rs()');
 assert.equal(run('canvasResizeWrites'),0,'same-size rs should not destroy the GPU backing store');
 run('perfRenderScale=.75;rs()');
 assert.equal(run('canvasResizeWrites'),2,'new pixel scale reconfigures each dimension once');
 run('rs()');
 assert.equal(run('canvasResizeWrites'),2,'unchanged new size stays allocated');
});
test('HUD-only graphics restoration keeps healthy world caches and does not lower resolution',()=>{
 const {run}=game();run('start();mode="pause"');
 run('globalThis.hudEvents={};installCanvasRecovery({addEventListener:(name,fn)=>hudEvents[name]=fn})');
 run('TCH.set(321,{cv:{width:80,height:90}});TEAM_FRAME_CACHE.entries.set("sprite",{width:40,height:50});TEAM_FRAME_CACHE.pixels=2000;TINT_WARMUP.status="sentinel"');
 run('hudEvents.contextlost();hudEvents.contextrestored()');
 assert.equal(run('GRAPHICS_RECOVERY.losses'),1);
 assert.equal(run('GRAPHICS_RECOVERY.worldLosses'),0);
 assert.equal(run('GRAPHICS_RECOVERY.scale'),1);
 assert.equal(run('TCH.size'),1);
 assert.equal(run('TEAM_FRAME_CACHE.entries.size'),1);
 assert.equal(run('TINT_WARMUP.status'),'sentinel','HUD-only restoration leaves world preparation alone');
});

test('sustained low FPS after a graphics loss never changes an unselected picture preset',()=>{
 const {run,storage,events}=game();run('start();mode="play";perfHud=1');
 const state=run('JSON.stringify(S)'),saved=gameStorage(storage);
 events.get('contextlost')({preventDefault(){throw Error('must allow Canvas2D restore')}});
 events.get('contextrestored')();
 assert.equal(run('GRAPHICS_RECOVERY.scale'),1);
 run('mode="play";perfDrawMs=46;perfGapMs=33;perfStepMs=3;for(let i=0;i<=160;i++){sampleAdaptivePicture(i*100,83);updateXboxPictureForFrame()}');
 assert.equal(run('GRAPHICS_RECOVERY.scale'),1);assert.equal(run('perfRenderScale'),1);
 assert.equal(run('DPR'),1);assert.equal(run('cv.width'),1280);
 assert.doesNotMatch(picture,/function sampleGraphicsRecovery|recoveryWindowStart|recoveryIntervals/);
 assert.doesNotMatch(engine,/sampleGraphicsRecovery/);
 assert.equal(run('JSON.stringify(S)'),state);
 assert.equal(gameStorage(storage),saved);
});

test('the real 372-unit Original-picture battle recovers without fitting every animation in the cache',()=>{
 const {run,events,storage}=game();
 const pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url),'utf8'));
 for(const a of pack.atlases)run('regAtlas('+JSON.stringify(a.id)+',{},'+JSON.stringify(a.meta)+')');
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 run('setXboxPicturePreset(0);queueRosterTintWarmup(S);performance.now=()=>0');
 assert.ok(run('TINT_WARMUP.skipped')>0,'full-animation preparation cannot fit the actual battle roster');
 const state=()=>run('JSON.stringify([S.t,S.us.map(u=>[u.netId,u.k,u.t,u.x,u.y,u.hp,u.o,u.tg?.netId]),S.bs.map(b=>[b.netId,b.k,b.t,b.x,b.y,b.hp]),S.res,S.tech])');
 // This fixture also checkpoints diagnostics. Compare every other saved entry.
 const key='ck_large_battle_latest_v1';
 const saves=()=>gameStorage([...storage].filter(([name])=>name!==key));
 const report=()=>JSON.parse(storage.get(key));
 assert.equal(report().reason,'paused');
 assert.equal(report().size,'full');
 const before=state(),saved=saves();
 events.get('contextlost')();
 assert.equal(report().reason,'context lost');
 assert.equal(report().units,372);
 assert.equal(report().buildings,238);
 assert.match(report().loss.memory,/canvases.*MiB/);
 assert.equal(run('TEAM_FRAME_CACHE.entries.size'),0);
 assert.equal(run('TINT_WARMUP.source'),null);
 events.get('contextrestored')();
 assert.equal(run('TINT_WARMUP.skipped'),0);
 assert.ok(run('TINT_WARMUP.total')<=44,'one ready pose for each actual kind/team, not all animation poses');
 // A late image-index refresh must not replace this with the oversized plan.
 run('rebuildAssetAnimationIndex()');assert.equal(run('TINT_WARMUP.skipped'),0);
 let frames=0;while(run('TINT_WARMUP.status')==='pending'&&frames++<50)assert.ok(run('advanceRosterTintWarmup().created')<=4);
 assert.ok(frames<=11);assert.equal(run('checkGraphicsRestoreReadiness()'),false);
 assert.equal(run('mode'),'pause');assert.equal(state(),before);assert.equal(saves(),saved);
 assert.equal(run('currentXboxPicturePreset()'),0);assert.equal(run('perfRenderScale'),1);
 run('pmItems()[0].a()');assert.equal(run('mode'),'play','Resume is usable once the bounded plan is ready');
});

test('Xbox defaults to native world pixels, keeps manual control and native diagnostic scenes',()=>{
 const {run}=game(true,'Mozilla/5.0 (Windows NT 10.0; Xbox; Xbox One) Edg/130');
 run('start();updateXboxPictureForFrame()');
 assert.equal(snap(run).selected,0);
 assert.equal(snap(run).scale,1);
 assert.deepEqual(snap(run).canvas,[1280,720]);
 assert.deepEqual(snap(run).logical,[1280,720]);
 assert.equal(snap(run).sharp,0);
 run('setXboxPicturePreset(1);updateXboxPictureForFrame()');
 assert.equal(snap(run).scale,.75);
 run('setXboxPicturePreset(0);updateXboxPictureForFrame()');
 assert.equal(snap(run).scale,1);
 run('start();perfTestMatch=1;updateXboxPictureForFrame()');
 assert.equal(snap(run).scale,1);
 const desktop=game(true,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/130');
 desktop.run('start();updateXboxPictureForFrame()');
 assert.equal(snap(desktop.run).scale,1);
});

test('battle checkpoint precedes world creation and exit preserves the final reason',()=>{
 const {run,storage,listeners}=game(),key='ck_large_battle_latest_v1';
 storage.set(key,'{"reason":"old"}');
 run(`const realStart=start;
  globalThis.atStart=null;
  start=()=>{atStart=localStorage.getItem(battleReportKey);realStart()}`);
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 assert.equal(JSON.parse(run('atStart')).reason,'building');
 for(const reason of ['paused','playing','context lost']){
  run(`saveBattleReport('${reason}',null,true)`);
  const before=JSON.parse(storage.get(key));
  listeners.get('pagehide')();
  const {exitAt,...rest}=JSON.parse(storage.get(key));
  assert.ok(exitAt>=before.savedAt);
  assert.deepEqual(rest,before);
 }
});

test('report owns wheel, keys, mouse and gamepad until close',()=>{
 const {run}=game();
 run(`const capture=new Map(),buttons=Array.from({length:16},()=>({pressed:false}));
  const controller={connected:true,buttons,axes:[0,0,0,0]};
  navigator.getGamepads=()=>[controller];
  window.addEventListener=(name,fn,c)=>{if(c)capture.set(name,fn)};
  window.removeEventListener=name=>capture.delete(name);
  const nodes={};
  document.createElement=tag=>nodes[tag]={style:{},scrollTop:0,scrollHeight:2500,clientHeight:500,
   focus(){},append(){},remove(){}};
  cv.focus=()=>{};
  readPad=()=>{throw Error('game polled controller')};
  const send=(type,key,target)=>{let stopped=false,prevented=false;
   capture.get(type)({type,key,target,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}});
   return +stopped+2*prevented};
  Object.assign(globalThis,{capture,buttons,controller,nodes,send});openBattleReport()`);
 assert.equal(run("send('wheel')"),1,'native scrolling allowed, game handler blocked');
 assert.equal(run("send('pointerdown')"),1);
 assert.equal(run("send('click',null,cv)"),1);
 assert.equal(run("send('keydown','PageDown')"),3);
 assert.equal(run('nodes.pre.scrollTop'),425);
 assert.ok(run('buttons[13].pressed=true;frame2(50);nodes.pre.scrollTop')>425);
 assert.equal(run('buttons[13].pressed=false;controller.axes[3]=-1;frame2(100);nodes.pre.scrollTop'),425);
 assert.equal(run("buttons[1].pressed=true;frame2(150);mode"),'title');
 assert.equal(run('capture.size'),0);
 assert.equal(run('padNeedsNeutral'),true);
 assert.equal(run("openBattleReport();send('keydown','Escape');battleReportView"),null);
 assert.equal(run("openBattleReport();send('click',null,nodes.button);battleReportView"),null);
});

test('report supports browser selection, full copy and clipboard denial',async()=>{
 const {run}=game();
 run(`const handlers={},controls=[],selected=[];
 window.addEventListener=(n,f,c)=>{if(c)handlers[n]=f};
 document.createElement=tag=>{
  const el={style:{},focus(){},append(){}};
  if(tag==='button')controls.push(el);
  if(tag==='pre')el.innerText='180 360 600\\nDetailed results';
  return el;
 };
 document.createRange=()=>({selectNodeContents(el){this.node=el}});
 window.getSelection=()=>({removeAllRanges(){},addRange(r){selected.push(r.node.innerText)}});
 let copied='';
 navigator.clipboard={writeText:async text=>{copied=text}};
 openBattleReport();
 const copyControl=controls.find(el=>el.textContent==='Copy full report');
 const trigger=props=>handlers[props.type]({...props,stopImmediatePropagation(){},preventDefault(){}});
 Object.assign(globalThis,{selected,trigger,copyControl,getCopied:()=>copied});
 trigger({type:'click',target:copyControl})`);
 await Promise.resolve();
 assert.equal(run('getCopied()'),'180 360 600\nDetailed results');
 run("trigger({type:'keydown',key:'a',ctrlKey:true})");
 assert.equal(run('selected[0]'),run('getCopied()'));
 run("navigator.clipboard.writeText=async()=>{throw Error('denied')};trigger({type:'keydown',key:'Enter',target:copyControl})");
 await Promise.resolve();
 assert.equal(run('selected[1]'),run('getCopied()'));
 assert.equal(run('typeof battleReportView'),'function');
});

test('multi-step battle captures 180, 360 and 600 across recovery and stops on the report',()=>{
 const {run,events,storage,listeners}=game();
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 const report=()=>JSON.parse(storage.get('ck_large_battle_latest_v1'));
 run(`globalThis.nodes={};
  const make=document.createElement;
  document.createElement=tag=>['section','button','pre','span'].includes(tag)?
   nodes[tag]={style:{},append(){},focus(){},remove(){}}:make(tag);
  cv.focus=()=>{};
  globalThis.probes=0;
  battleRenderer=()=>{probes++;return 'unconfirmed · adapter unavailable'};
  draw=()=>{GRAPHICS_TRACE.frame.battleRendered=true};
  step=dt=>S.t+=dt;
  ctl=()=>{};syncArtScope=()=>{};mode='play';acc=0`);
 let eventTick;
 for(const tick of [180,360,600]){
  run(`S.t=(${tick}-2)/30;frame2(last+220)`);
  assert.equal(run('Math.round(S.t*30)'),tick);
  run('frame2(last+40)');
  assert.deepEqual(report().checkpoints.map(c=>c.frame.tick),[180,360,600].filter(t=>t<=tick));
  if(tick===180){
   eventTick=run('Math.round(S.t*30)');
   events.get('contextlost')();
   assert.equal(report().lossTicks.length,1);
   assert.equal(report().loss.pendingDraw.tick,eventTick);
   assert.equal(report().loss.pendingDraw.interval,undefined);
   assert.equal(run('probes'),0);
   events.get('contextrestored')();
   run("GRAPHICS_RECOVERY.preparing=false;mode='play'");
  }
 }
 assert.equal(report().reason,'complete');
 assert.deepEqual(report().checkpoints.map(c=>c.losses),[0,1,1]);
 assert.equal(run('probes'),1);
 assert.equal(report().warmupMode,'normal');
 assert.ok(report().warmupStages.every(stage=>stage.frames>0));
 assert.ok(report().gapPeaks.every(p=>p?.frames.length));
 assert.match(run('nodes.span.textContent'),/Largest untracked gap through tick 180/);
 assert.equal(report().endRenderer,'unconfirmed · adapter unavailable');
 assert.deepEqual(report().contextEvents.map(e=>[e.canvas,e.event,e.tick]),[['world','lost',eventTick],['world','restored',eventTick]]);
 assert.ok(report().contextEvents.every(e=>e.elapsedMs>=0));
 assert.match(run('nodes.span.textContent'),/world lost[\s\S]*world restored/);
 assert.equal(run('mode'),'pause');
 assert.match(run('nodes.pre.textContent'),/TICK +180 +360 +600/);
 assert.match(run('nodes.span.textContent'),/FULL RESULTS[\s\S]*Metric +180 +360 +600[\s\S]*native Estimate Bytes[\s\S]*Late totals/);
 run('frame2(last+200)');
 assert.equal(run('Math.round(S.t*30)'),600);
 listeners.get('pagehide')();
 assert.equal(report().reason,'complete');
});

test('fixture records first camera and flags an empty view without changing unit state',()=>{
 const {run}=game();
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 run("mode='play';drawWorld()");
 const view=()=>JSON.parse(run('JSON.stringify(GRAPHICS_TRACE.frame.view)'));
 const first=view();
 assert.ok(first.alive>=first.positioned&&first.positioned>=first.inBounds&&first.inBounds>=first.visible);
 assert.ok(first.visible>=first.onScreen&&first.onScreen>0);
 assert.equal(first.onScreen,first.queuedUnits);
 assert.equal(first.emptyQueue,false);
 assert.equal(first.cameraX,run('cam.x'));
 assert.equal(first.screenWidth,run('CW'));
 const units=run('S.us.length');
 run('S.t=6;cam.x=1e7;drawWorld()');
 assert.equal(view().tick,180);
 assert.equal(view().emptyQueue,true);
 assert.equal(view().inBounds,0);
 assert.equal(run('S.us.length'),units);
 assert.equal(run('currentBattleReport().firstView.cameraX'),first.cameraX);
});

test('paired canvas events survive partial restoration without extra adapter probes',()=>{
 const {run,events,storage}=game();
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 run(`globalThis.hudEvents={};installCanvasRecovery({addEventListener:(name,fn)=>hudEvents[name]=fn});
  battleRenderer=()=>{throw Error('unexpected recovery probe')}`);
 events.get('contextlost')();
 run('hudEvents.contextlost();hudEvents.contextrestored()');
 const report=()=>JSON.parse(storage.get('ck_large_battle_latest_v1'));
 assert.deepEqual(report().contextEvents.map(e=>e.canvas+' '+e.event),['world lost','HUD lost','HUD restored']);
 events.get('contextrestored')();
 assert.equal(report().contextEvents.at(-1).event,'restored');
 assert.equal(report().lossTicks.length,2);
});

test('battle report fixture ignores passive edge scrolling but keeps deliberate camera controls',()=>{
 const {run,listeners}=game();
 run("battlePreset=()=>({size:'medium',perTeam:48,targets:[30,30,30,30]});innerWidth=1600;innerHeight=799;rs()");
 assert.equal(run('loadSeriesSLargeBattleSave()'),true);
 run("mode='play';cur.y=1");
 const y=run('cam.y');
 run('playCtl(0.1)');
 assert.equal(run('cam.y'),y,'idle controller cursor');
 run('pad={axes:[0,-1,0,0],buttons:[]};playCtl(0.1)');
 assert.ok(run('cam.y')<y,'stick still pans');
 run('pad=null;ctr(W/2,H/2);desktopInput.activate()');
 listeners.get('pointermove')({target:run('cv'),pointerType:'mouse',clientX:640,clientY:1});
 assert.ok(run('cur.y')<10);
 run('for(let i=0;i<180;i++)desktopInput.frame(1/30);drawWorld()');
 assert.equal(run('cam.y'),y,'stationary pointer at top edge');
 assert.ok(run('GRAPHICS_TRACE.frame.view.queuedUnits')>0);
 run("desktopInput.keydown({key:'ArrowUp',preventDefault(){}});desktopInput.frame(.1)");
 assert.ok(run('cam.y')<y,'arrow key still pans');
 run("desktopInput.reset();perfTestMatch=0;ctr(W/2,H/2)");
 listeners.get('pointermove')({target:run('cv'),pointerType:'mouse',clientX:640,clientY:1});
 run('desktopInput.frame(.1)');
 assert.ok(run('cam.y')<y,'regular matches still edge scroll');
});

test('deferred battle tint work preserves demand draws, pause work and recovery',()=>{
 const {run,events,storage}=game(false,null,'?battleWarmup=defer');
 nativeRecoveryScene(run);
 run(`perfTestMatch=1;mode='pause';startBattleReport('medium');queueRosterTintWarmup(S);
  mode='play';warm()`);
 assert.equal(JSON.parse(storage.get('ck_large_battle_latest_v1')).warmupMode,'defer');
 assert.equal(run('TINT_WARMUP.processed'),0);
 assert.ok(run('assetFrame("mil",0,0,0,0).img.paintedAtlas'));
 run("mode='pause';warm()");
 assert.ok(run('TINT_WARMUP.processed')>0);
 events.get('contextlost')();events.get('contextrestored')();
 run("for(let i=0;i<10&&graphicsRestorePending();i++){warm();checkGraphicsRestoreReadiness()}");
 assert.equal(run('graphicsRestorePending()'),false);
 run("mode='play';perfTestMatch=0;queueRosterTintWarmup(S);warm()");
 assert.ok(run('TINT_WARMUP.processed')>0);
});

test('peak gaps retain only the preceding samples and measured frame in their own stage',()=>{
 const {run}=game();
 run(`globalThis.sampleReport={gapPeaks:[null,null,null],warmupStages:battleTicks.map(()=>({frames:0,attempts:0,created:0,warmMs:0,readMs:0}))};
  const frames=Array.from({length:7},(_,i)=>({tick:174+i,untrackedGap:i,readbackPixels:100+i}));
  recordBattleGap(sampleReport,{last:frames[6],window:frames});
  frames[6].readbackPixels=0;
  for(const tick of [180,181,360,361,600]){
   const f={tick,untrackedGap:tick===361?9:1};
   recordBattleGap(sampleReport,{last:f,window:[f]});
  }`);
 const peaks=JSON.parse(run('JSON.stringify(sampleReport.gapPeaks)'));
 assert.deepEqual(peaks.map(p=>p.tick),[180,181,361]);
 assert.deepEqual(peaks[0].frames.map(f=>f.tick),[176,177,178,179,180]);
 assert.equal(peaks[0].frames.at(-1).readbackPixels,106);
});

test('battle cache read hint is isolated to new troop tints and crops and leaves ordinary play clean',()=>{
 for(const search of ['','?battleCache=read']){
  const {run}=game(false,null,search);
  nativeRecoveryScene(run);
  run(`perfTestMatch=1;mode='pause';startBattleReport('medium');
   globalThis.cacheReport=currentBattleReport();
   const make=document.createElement;
   document.createElement=tag=>{
    const c=make(tag);
    if(tag==='canvas'){
     const get=c.getContext.bind(c);
     c.getContext=(type,options)=>{
      const ctx=get(type,options);
      ctx.getContextAttributes=()=>({willReadFrequently:options?.willReadFrequently===true});
      return ctx;
     };
    }
    return c;
   };
   globalThis.firstArt=assetFrame('mil',0,0,0,0);
   globalThis.firstCrop=troopFrameTexture(firstArt,false,.5)`);
  const expected=search?1:0;
  assert.equal(run('cacheReport.cacheHints.tint.requested'),expected);
  assert.equal(run('cacheReport.cacheHints.crop.requested'),expected);
  assert.equal(run('cacheReport.cacheHints.tint.reported'),expected);
  assert.equal(run('cacheReport.cacheHints.crop.reported'),expected);
  assert.equal(run('firstCrop.width'),1);
  assert.equal(run("mode='play';troopFrameTexture(assetFrame('mil',0,0,0,0),false,.5)===firstCrop"),true);
  assert.equal(run('cacheReport.cacheHints.crop.requested'),expected);
  assert.match(run('battleDetails(cacheReport)'),/Unit cache read hint/);
  assert.equal(run("perfTestMatch=0;assetFrame('mil',0,0,0,0).img===firstArt.img"),!search);
  assert.equal(run('troopFrameTexture(firstArt,false,.5)===firstCrop'),!search);
 }
});

test('Xbox normal play and battle caches default to read with independent URL controls',()=>{
 for(const [ua,query,ordinary,battle] of [
  ['Xbox','',true,true],['Xbox','?unitCache=default',false,false],
  ['Xbox','?battleCache=default',true,false],['Windows','',false,false],
  ['Windows','?unitCache=read',true,true],['Windows','?battleCache=read',false,true]
 ]){
  const {run}=game(false,'Mozilla/5.0 ('+ua+') Edg/130',query);
  nativeRecoveryScene(run);
  run(`globalThis.optionsSeen=[];
   const make=document.createElement;
   document.createElement=tag=>{
    const c=make(tag);
    if(tag==='canvas'){
     const get=c.getContext.bind(c);
     c.getContext=(type,opts)=>{if(opts?.willReadFrequently)optionsSeen.push(c);return get(type,opts)};
    }
    return c;
   };
   globalThis.checkHint=()=>{
    const art=assetFrame('mil',0,0,0,0),crop=troopFrameTexture(art,false,.5);
    return [optionsSeen.includes(art.img),optionsSeen.includes(crop)];
   };`);
  assert.deepEqual([...run("mode='play';perfTestMatch=0;checkHint()")],[ordinary,ordinary]);
  assert.deepEqual([...run("mode='pause';perfTestMatch=1;startBattleReport('medium');checkHint()")],[battle,battle]);
  assert.deepEqual([...run("perfTestMatch=0;mode='play';checkHint()")],[ordinary,ordinary]);
 }
});

test('masked Xbox Edge selects read caches before normal play and respects diagnostic overrides',()=>{
 const ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/130';
 const adapter='ANGLE (Microsoft, SraKmd_arden (0x0000D000) Direct3D11 vs_5_0 ps_5_0, D3D11)';
 for(const [query,ordinary,battle] of [
  ['',true,true],['?unitCache=default',false,false],
  ['?battleCache=default',true,false],['?unitCache=read&battleCache=default',true,false]
 ]){
  const {run,adapterStats}=game(false,ua,query,adapter);
  assert.deepEqual(adapterStats,{probes:1,releases:1});
  assert.equal(run('unitCachePolicy.detection'),'adapter');
  nativeRecoveryScene(run);
  run(`globalThis.optionsSeen=[];
   const make=document.createElement;
   document.createElement=tag=>{
    const c=make(tag);
    if(tag==='canvas'){
     const get=c.getContext.bind(c);
     c.getContext=(type,opts)=>{if(opts?.willReadFrequently)optionsSeen.push(c);return get(type,opts)};
    }
    return c;
   };
   globalThis.checkHint=()=>{
    const art=assetFrame('mil',0,0,0,0),crop=troopFrameTexture(art,false,.5);
    return [optionsSeen.includes(art.img),optionsSeen.includes(crop)];
   };`);
  assert.deepEqual([...run("mode='play';perfTestMatch=0;checkHint()")],[ordinary,ordinary]);
  assert.deepEqual([...run("mode='pause';perfTestMatch=1;startBattleReport('medium');checkHint()")],[battle,battle]);
  assert.equal(run('currentBattleReport().cacheHints.xbox'),true);
  assert.match(run('battleDetails(currentBattleReport())'),/Xbox detection evidence +adapter/);
  assert.deepEqual([...run("perfTestMatch=0;mode='play';checkHint()")],[ordinary,ordinary]);
 }
});

test('Xbox cache detection does not infer a console from a desktop or unavailable adapter',()=>{
 const edge='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/130';
 for(const adapter of [null,'ANGLE (Microsoft, Microsoft Basic Render Driver)','ANGLE (AMD, Radeon RX 6600)','ANGLE (Microsoft, Direct3D11)']){
  const {run,adapterStats}=game(false,edge,'',adapter);
  assert.equal(run('unitCachePolicy.ordinary'),false);
  assert.equal(run('unitCachePolicy.detection'),'none');
  assert.equal(run('unitCachePolicy.offerSetup'),adapter===null||adapter.includes('Basic Render Driver'));
  assert.deepEqual(adapterStats,adapter===null?{probes:2,releases:0}:{probes:1,releases:1});
 }
 const xbox=game(false,'Mozilla/5.0 (Xbox; Xbox One) Edg/130','',null);
 assert.equal(xbox.run('unitCachePolicy.detection'),'user-agent');
 assert.deepEqual(xbox.adapterStats,{probes:0,releases:0});
 const chrome=game(false,'Mozilla/5.0 Chrome/130','',null);
 assert.equal(chrome.run('unitCachePolicy.ordinary'),false);
 assert.equal(chrome.run('unitCachePolicy.offerSetup'),false);
 assert.equal(game(false,edge,'?xboxSetup=1','ANGLE (AMD, Radeon RX 6600)').run('unitCachePolicy.offerSetup'),true);
 assert.deepEqual(chrome.adapterStats,{probes:0,releases:0});
 assert.equal(chrome.run("xboxCacheDetection({userAgentData:{brands:[{brand:'Microsoft Edge'}]}},()=> 'hardware · ANGLE (Microsoft, SraKmd_arden)')"),'adapter');
});

test('battle source read counts distinguish repeated atlas rectangles across stages and reset per match',()=>{
 const {run}=game();nativeRecoveryScene(run);
 run(`perfTestMatch=1;mode='play';startBattleReport('medium');
  globalThis.report1=currentBattleReport();
  unitTrace=GRAPHICS_TRACE.frame;
  const a=ASSET.atl.recovery,f={x:0,y:0,w:2,h:2};
  readTeamFrameSource(a,f);report1.checkpoints.push({frame:{tick:180},stages:[{},{},{}]});
  readTeamFrameSource(a,f);readTeamFrameSource(a,{...f,x:2});
  recordBattleSourceRead({width:16,height:2},f,5);
  unitTrace=null;`);
 assert.equal(run('report1.sourceReads[0].first'),1);
 assert.equal(run('report1.sourceReads[1].repeatPixels'),4);
 assert.equal(run('report1.sourceReads[1].first'),2);
 assert.equal(run('report1.sourceReads[1].firstMs'),5);
 assert.match(run('battleDetails(report1)'),/Traced source reads/);
 assert.equal(run("startBattleReport('medium');recordBattleSourceRead(ASSET.atl.recovery.img,{x:0,y:0,w:2,h:2},1);currentBattleReport().sourceReads[0].first"),1);
});
