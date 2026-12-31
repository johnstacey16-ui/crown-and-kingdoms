import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {readFileSync} from 'node:fs';

const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8');
const picture=readFileSync(new URL('../js/engine-picture.js',import.meta.url),'utf8');
const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
const state=readFileSync(new URL('../js/state.js',import.meta.url),'utf8');
const start=picture.indexOf('function outsideGameLoopMs('),end=picture.indexOf('function resetAdaptivePictureSampling(',start);
assert.ok(start>=0&&end>start,'the exact production frame budget helper exists');
const outsideGameLoopMs=vm.runInNewContext(picture.slice(start,end)+'\noutsideGameLoopMs');

test('normal 60 Hz draw time is subtracted from RAF interval, never counted twice',()=>{
 assert.equal(outsideGameLoopMs(16.7,3.3),13.399999999999999);
 assert.equal(outsideGameLoopMs(100,3),97,'the slow 100ms screenshot has 97ms unattributed');
 assert.equal(outsideGameLoopMs(100,72),28,'a slow game frame contributes to its own interval');
 assert.equal(outsideGameLoopMs(16,30),0,'negative residual must clamp to zero');
 assert.equal(outsideGameLoopMs(Infinity,1),0);
 assert.equal(outsideGameLoopMs(100,NaN),0);
});
test('frame sampling wraps input, controls, fixed sim and draw without changing 30 Hz tick or RAF schedule',()=>{
 assert.match(engine,/function frame\(now\)\{requestAnimationFrame\(frame\)/);
 assert.match(engine,/const dt=Math\.min\(\.25,\(now-last\)\/1000\);last=now/);
 assert.match(engine,/perfFrameIntervalMs=rafMs;perfGapMs=outsideGameLoopMs\(rafMs,perfLoopMs\)/);
 assert.match(engine,/if\(timing\)perfPadMs=performance\.now\(\)-padStart/);
 assert.match(engine,/if\(timing\)perfControlMs=performance\.now\(\)-controlStart/);
 assert.match(engine,/finally\{\s*if\(timing\)perfLoopMs=performance\.now\(\)-loopStart;\s*if\(typeof GRAPHICS_TRACE!=='undefined'\)captureGraphicsTraceFrame\(now,rafMs\);\s*\}/);
 assert.match(engine,/while\(acc>=DT&&mode==='play'\)/);
 assert.match(engine,/perfDrawMs=performance\.now\(\)-drawStart/);
 assert.match(state,/perfLoopMs=0,perfGapMs=0,perfFrameIntervalMs=0/);
});
test('performance overlay distinguishes input/control CPU work from the non-game RAF gap and browser focus',()=>{
 assert.match(ui,/LOOP '\+perfLoopMs\.toFixed/);
 assert.match(ui,/PAD '\+perfPadMs\.toFixed/);
 assert.match(ui,/CTL '\+perfControlMs\.toFixed/);
 assert.match(ui,/GAP '\+perfGapMs\.toFixed/);
 assert.match(ui,/RAF '\+perfFrameIntervalMs\.toFixed/);
 assert.match(ui,/document\.visibilityState/);
 assert.match(ui,/document\.hasFocus/);
 assert.match(ui,/CHUNK '\+perfChunksMs/);
 assert.match(ui,/WORLD '\+perfObjectsMs/);
});

test('save cost appears separately from simulation and RAF gap in performance diagnostics',()=>{
 assert.ok(state.includes("perfSaveMetrics={kind:'NONE',ok:null"));
 assert.ok(ui.includes('const saveStat=perfSaveMetrics'));
 for(const key of ['saveStat.serialize.toFixed','saveStat.storage.toFixed','saveStat.peak.toFixed'])
  assert.ok(ui.includes(key),key+' appears in the FPS overlay');
});

test('RAF telemetry counts actual completed fixed ticks, including catch-up, without dropping simulation work',()=>{
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.run=code=>eval(code);',sandbox);const run=sandbox.run;
 run('start();perfHud=1;perfTestMatch=1;readPad=()=>{};ctl=()=>{};draw=()=>{};globalThis.actualTicks=0;step=()=>actualTicks++;last=1000;acc=0;gs=1;');
 run('frame2(1016.7)');assert.equal(run('perfStepCount'),0);assert.equal(run('actualTicks'),0);
 run('frame2(1033.4)');assert.equal(run('perfStepCount'),1);assert.equal(run('actualTicks'),1);
 run('frame2(1166.8)');assert.equal(run('perfStepCount'),4);assert.equal(run('actualTicks'),5);
 run('mode="pause";frame2(1266.8)');assert.equal(run('perfStepCount'),0);assert.equal(run('actualTicks'),5);
});
test('save telemetry resets between matches and after successful save restores',()=>{
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.run=code=>eval(code);',sandbox);
 const run=sandbox.run;
 run('start();perfHud=1;saveG(true)');
 assert.equal(run('perfSaveMetrics.kind'),'AUTO');
 assert.equal(run('perfSaveMetrics.count'),1);
 run('start()');
 assert.equal(run('perfSaveMetrics.kind'),'NONE','new games must not inherit previous save timings');
 assert.equal(run('perfSaveMetrics.peak'),0);
 assert.equal(run('perfSaveMetrics.count'),0);
 assert.equal(run('saveG(true)'),true);
 assert.equal(run('loadG(true)'),true,'checkpoint should remain valid and load normally');
 assert.equal(run('perfSaveMetrics.kind'),'NONE','loaded games must begin with fresh timing data');
 assert.equal(run('perfSaveMetrics.count'),0);
});

test('performance HUD keeps both save timing rows within the narrow Xbox overlay',()=>{
 const start=ui.indexOf('function drawPerfOverlay(dt){'),end=ui.indexOf('\nconst ovr=',start);
 assert.ok(start>=0&&end>start);
 const rows=[],rects=[];
 const zeroes=Object.fromEntries([...ui.slice(start,end).matchAll(/\bperf[A-Z]\w*/g)].map(m=>[m[0],0]));
 const context=vm.createContext({
  ...zeroes,perfHud:1,mode:'play',CW:1280,CH:720,
  S:{teamN:2,us:[],bs:[]},cv:{width:1280,height:720},
  DPR:1,zm:1,canvasBenchmark:null,canvasBenchSummary:null,
  GRAPHICS_RECOVERY:{losses:0},TEAM_FRAME_CACHE:{hits:0,creations:0,evictions:0,pixels:0},
  TROOP_TEXTURE_LRU:{size:0},document:{visibilityState:'visible',hasFocus:()=>true},
  X:{fillRect:(...a)=>rects.push(a),strokeRect(){}},
  teamColor:()=>'#eee',tx:(v,x,y,size)=>rows.push({text:String(v),x,y,size}),
  perfSaveMetrics:{kind:'AUTO',ok:true,total:78.9,peak:182.3,serialize:43.2,
    storage:30.6,bytes:486400,count:7,failures:1}
 });
 vm.runInContext(ui.slice(start,end),context);
 context.drawPerfOverlay(1/60);
 const saveRows=rows.filter(r=>r.text.startsWith('SAVE ')||r.text.startsWith('JSON '));
 assert.equal(saveRows.length,2,'summary and breakdown each get a row');
 assert.ok(saveRows[0].text.includes('PEAK 182.3ms'));
 assert.ok(saveRows[1].text.includes('WRITE 30.6ms'));
 assert.ok(saveRows[1].text.includes('SIZE 475KiB'));
 const panel=rects[0],right=panel[0]+panel[2]-8;
 assert.ok(saveRows.every(r=>r.x+r.text.length*r.size*.62<right),
   'both save labels must fit the narrower two-team HUD at ordinary text widths');
 assert.ok(saveRows.every(r=>r.y<panel[1]+panel[3]-8),'both labels remain inside the background');
 rows.length=0;rects.length=0;
 context.canvasBenchSummary={kind:'pacing',results:Array.from({length:5},()=>({ms:30}))};
 context.drawPerfOverlay(1/60);
 const benchmark=rows.filter(r=>r.text.startsWith('MEDIAN FPS')||r.text.startsWith('FROZEN FLAT'));
 assert.equal(benchmark.length,2,'benchmark remains readable below two save rows');
 assert.ok(benchmark.every(r=>r.y<rects[0][1]+rects[0][3]-8),'benchmark stays within its panel');
 context.perfSaveMetrics={kind:'NONE',ok:null,total:0,peak:0,serialize:0,storage:0,bytes:0,count:0,failures:0};
 rows.length=0;rects.length=0;context.canvasBenchSummary=null;context.drawPerfOverlay(1/60);
 assert.equal(rows.filter(r=>r.text.startsWith('JSON ')).length,0,'no stale breakdown before first save');
 assert.ok(rows.some(r=>r.text.includes('waiting for next checkpoint')));
 // The large-battle save starts paused. Its diagnostic must distinguish
 // drawing from simulation before the owner ever presses Resume.
 context.mode='pause';context.perfFrameIntervalMs=200;context.perfFps=0;
 context.perfDrawMs=180;context.perfStepMs=0;context.perfStepCount=0;context.perfGapMs=20;
 for(const width of[390,480,1280]){
  context.CW=width;rows.length=0;rects.length=0;context.drawPerfOverlay(.2);
  assert.equal(rows.length,2);assert.equal(rects.length,1);
  assert.ok(rows[0].text.includes('PAUSED  5 FPS'));
  assert.ok(rows[0].text.includes('DRAW 180.0 ms'));
  assert.ok(rows[1].text.includes('SIM 0.0 ms / 0 ticks'));
  assert.ok(rows[1].text.includes('GAP 20.0 ms'));
  assert.ok(rows.every(r=>r.y<48),'the diagnostic stays above the pause menu');
  assert.ok(rows.every(r=>r.x+r.text.length*r.size*.62<width),'labels fit narrow and Xbox widths');
 }
 for(const mode of['title','end','opts']){
  context.mode=mode;rows.length=0;context.drawPerfOverlay(.2);assert.equal(rows.length,0);
 }
 context.mode='pause';context.perfHud=0;rows.length=0;context.drawPerfOverlay(.2);assert.equal(rows.length,0);
});

test('battle samples pair a completed draw with its following RAF, keep bounded percentiles and reset',()=>{
 const context=vm.createContext({});
 const begin=picture.indexOf('const battleTiming=');
 vm.runInContext(picture.slice(start,end)+picture.slice(begin,picture.indexOf('function stageBattleSample',begin))+
  '\nglobalThis.b=battleTiming;',context);
 const b=context.b;
 function submit(interval,tick,valid=true){
  b.pending={tick,loop:10,traceMs:2,sourceLookups:3,rawHits:1,sourceSaved:64,crops:2,cropEvictions:1,unitReadMs:5,cleanupMs:1};
  context.finishBattleSample(interval,valid);
 }
 submit(1000,180,false);
 assert.equal(b.last,null);
 assert.equal(b.session.n,0);
 submit(50,180);
 assert.equal(b.last.gap,40);
 assert.equal(b.last.untrackedGap,38);
 context.finishBattleSample(200,true);
 assert.equal(b.session.n,1,'one RAF cannot complete the same draw twice');
 submit(10,181);submit(10,360);submit(10,361);
 assert.deepEqual(Array.from(b.stages,g=>g.n),[1,2,1]);
 for(let i=1;i<=60;i++)submit(i,500+i);
 assert.equal(b.window.length,60);
 assert.equal(b.summary.mean,30.5);
 assert.equal(b.summary.median,30.5);
 assert.equal(b.summary.p95,57);
 assert.equal(b.worst.interval,60);
 assert.equal(b.session.lookups,192);
 assert.equal(b.session.hits,64);
 assert.equal(b.session.saved,4096);
 assert.equal(b.session.evictions,64);
 context.resetBattleTiming();
 assert.equal(b.session.n,0);assert.equal(b.window.length,0);assert.equal(b.last,null);
});

test('real fixture loop preserves the previous draw, isolates fog and drops paused or hidden intervals',async()=>{
 const {loadCoreGameSource}=await import('../scripts/runtime-sources.mjs');
 const {sandbox}=headlessGame();
 let clock=0;
 sandbox.performance.now=()=>clock+=.05;
 sandbox.document.getElementById('c').getContext().isContextLost=()=>false;
 vm.createContext(sandbox);
 vm.runInContext(loadCoreGameSource({includeAssets:true,includeUI:true})+'\nglobalThis.run=code=>eval(code);',sandbox);
 const run=sandbox.run;
 run("artScope.fetching=false;loadSeriesSLargeBattleSave();mode='play';last=1000;gs=1;acc=.001;readPad=()=>{};ctl=()=>{};globalThis.labels=[];tx=t=>labels.push(t);frame2(1100)");
 assert.equal(run('battleTiming.session.n'),0);
 const pending=run('battleTiming.pending');
 assert.ok(pending&&pending.visibleUnits>0);
 assert.ok(Math.abs(pending.tile+pending.fog-run('perfTilesMs'))<1e-6);
 run('labels.length=0;frame2(1500)');
 assert.equal(run('battleTiming.last'),pending);
 assert.equal(pending.interval,400);
 assert.equal(pending.ticks,3);
 assert.equal(run('battleTiming.pending.ticks'),7);
 assert.ok(run("labels.some(l=>String(l).includes('2.50 FPS  400.0 ms'))"));
 assert.ok(run("labels.some(l=>String(l).includes(' / 3 ticks'))"));
 run('document.hidden=true;frame2(2400);document.hidden=false;frame2(2500)');
 assert.equal(run('battleTiming.session.n'),1);
 run("mode='pause';frame2(2600);mode='play';frame2(4500)");
 assert.equal(run('battleTiming.session.n'),1);
 run('resetGraphicsDiagnostics()');
 assert.equal(run('battleTiming.pending'),null);
});

test('bitmap UNIT boundaries exclude nested leaves and average only completed frames by phase',()=>{
 let now=0;
 const c=vm.createContext({performance:{now:()=>now}});
 const begin=picture.indexOf('const battleTiming=');
 vm.runInContext(picture.slice(start,end)+picture.slice(begin,picture.indexOf('function stageBattleSample',begin))+
  '\nglobalThis.b=battleTiming;',c);
 function submit(tick,factor){
  const f={tick,loop:100,traceMs:2,unitMs:60*factor,visibleUnits:1,simMs:8,tile:4,fog:3,
   unitParts:c.newUnitParts(),unitReadMs:0,unitTintMs:0,unitCanvasMs:0,unitWriteMs:0,unitCropMs:0,unitDrawMs:0,
   sourceLookups:0,rawHits:0,sourceSaved:0,crops:0,cropEvictions:0,cleanupMs:0};
  now=0;
  function mark(ms,key,nested){now+=ms*factor;c.unitMark(f,key,nested)}
  mark(2,'pose');
  f.unitReadMs=5*factor;f.unitCropMs=2*factor;f.unitWriteMs=f.unitTintMs=f.unitCanvasMs=factor;
  mark(13,'lookup',true);mark(4,'fallbackFx');mark(5,'ground');
  f.unitCropMs+=factor;f.unitCanvasMs+=factor;f.unitDrawMs=6*factor;
  mark(15,'sprite',true);mark(8,'marks');
  c.b.pending=f;c.finishBattleSample(125,true);
 }
 submit(180,1);submit(181,2);submit(360,4);submit(361,5);
 const [a,b,d]=c.b.stages.map(g=>g.parts);
 assert.deepEqual([a.n,b.n,d.n],[1,2,1]);
 assert.deepEqual([a.lookup,a.sprite,a.remainder],[3,7,13]);
 assert.deepEqual([b.unitMs/b.n,b.gap/b.n,b.simMs/b.n,b.tile/b.n,b.fog/b.n],[180,25,8,4,3]);
 assert.equal(d.unitReadMs,25);
 c.resetBattleTiming();assert.equal(c.b.stages[0].parts,undefined);
});

test('bitmap fixture adds phase HUD, timer calibration and rendering cost only for that battle',async()=>{
 const {loadCoreGameSource}=await import('../scripts/runtime-sources.mjs');
 const {sandbox}=headlessGame();
 let clock=0;
 sandbox.performance.now=()=>clock+=.01;
 sandbox.location={search:'?unitRead=bitmap'};sandbox.URLSearchParams=URLSearchParams;
 sandbox.document.getElementById('c').getContext().isContextLost=()=>false;
 vm.createContext(sandbox);
 vm.runInContext(loadCoreGameSource({includeAssets:true,includeUI:true})+'\nglobalThis.run=code=>eval(code);',sandbox);
 const run=sandbox.run;
 run("artScope.fetching=false;loadSeriesSLargeBattleSave();mode='play';last=1000;gs=1;acc=.001;readPad=()=>{};ctl=()=>{};globalThis.labels=[];WORLD_X.fillText=s=>labels.push(s);frame2(1100);frame2(1200);frame2(1300)");
 const a=run('battleTiming.stages[0].parts');
 assert.equal(a.n,2);
 assert.equal(a.samples,1);
 assert.ok(a.clock>0&&a.hud>0&&a.collect>0);
 assert.ok(a.ground>0&&a.marks>0&&a.lookup>0);
 assert.ok(run("labels.some(s=>/EARLY +MID +LATE/.test(s))"));
 run("closeBattleBitmaps();frame2(1400)");
 assert.equal(run('battleTiming.pending.unitParts'),undefined);
});

test('single selection shows one unit bar and the bitmap override stays in its fixture',async()=>{
 const {loadCoreGameSource}=await import('../scripts/runtime-sources.mjs');
 const source=loadCoreGameSource({includeAssets:true,includeUI:true});
 for(const search of ['?unitRead=bitmap','?unitRead=bitmap&hpBars=off','?hpBars=off']){
  const {sandbox}=headlessGame();
  let clock=0;
  sandbox.performance.now=()=>clock+=.01;
  sandbox.delay=ms=>{clock+=ms};
  sandbox.location={search};sandbox.URLSearchParams=URLSearchParams;
  sandbox.document.getElementById('c').getContext().isContextLost=()=>false;
  vm.createContext(sandbox);
  vm.runInContext(source+`
   globalThis.run=code=>eval(code);
   artScope.fetching=false;loadSeriesSLargeBattleSave();mode='play';last=1000;
   gs=1;acc=.001;readPad=()=>{};ctl=()=>{};
   for(const u of S.us)u.hp=1;
   const maxBefore=unitMaxHealth,barBefore=bar;
   globalThis.calls=0;
   unitMaxHealth=(...args)=>{delay(2);return maxBefore(...args)};
   bar=(...args)=>{if(unitTrace){calls++;delay(3)}return barBefore(...args)};
   const paint=drawUnit;
   drawUnit=(u,...args)=>{globalThis.visible??=u;return paint(u,...args)};
   frame2(1001);
   globalThis.unselected=battleTiming.pending.unitParts;
   S.sel=[visible];frame2(1002);
  `,sandbox);
  const run=sandbox.run,f=run('battleTiming.pending'),p=f.unitParts,off=search.includes('off');
  assert.ok(f.bitmap&&p.damaged>0);
  assert.equal(run('unselected.maxHealth'),0);
  assert.equal(run('unselected.bars'),0);
  assert.equal(p.damaged,1);
  assert.equal(p.bars,off?0:p.damaged);
  assert.equal(run('calls'),p.bars);
  assert.ok(Math.abs(p.maxHealth-2.01)<.001);
  assert.ok(Math.abs(p.barMs-3.01*p.bars)<.001);
  assert.ok(Math.abs(p.teardown-.01*f.visibleUnits)<.001);
  run('calls=0;perfTestMatch=0;frame2(1003)');
  assert.ok(run('calls')>0,'the same URL must keep bars outside the fixture');
  assert.equal(run('battleBitmaps'),null);
  run('calls=0;S.sel=[visible,S.us.find(u=>u!==visible)];frame2(1004)');
  assert.equal(run('calls'),0,'group selection hides bars');
  run('S.sel=[visible];visible.hp=mhp(visible);frame2(1005)');
  assert.equal(run('calls'),1,'full health is visible on single selection');
  run('S.sel=[];frame2(1006)');
  assert.equal(run('calls'),1,'clearing selection removes the bar');
 }
});

test('late HUD shows per-frame means, median, nearest rank p95 and max with zero frames',()=>{
 const labels=[];
 const c=vm.createContext({performance:{now:()=>0},GRAPHICS_TRACE:{frame:{unitParts:{}}},
  X:{save(){},restore(){},fillRect(){},fillText(line){labels.push(line)}}});
 vm.runInContext(picture.slice(picture.indexOf('const battleTiming='),picture.indexOf('function stageBattleSample'))+
  ui.slice(ui.indexOf('const unitPhaseRows='))+`
   const late={};
   for(let i=0;i<20;i++){
    const unitParts=newUnitParts();unitParts.barMs=i===19?100:0;
    collectUnitParts(late,{unitParts,tick:361+i,interval:100+i,chunk:i,visibleUnits:1,unitMs:unitParts.barMs,
     unitReadMs:0,unitTintMs:0,unitCanvasMs:0,unitWriteMs:0,unitCropMs:0,unitDrawMs:0});
   }
   drawUnitPhases([{},{},late],0,0,550,700);
   const a={series:{}};
   for(let i=0;i<=LATE_UNIT_LIMIT;i++){a.n=i+1;addLateValue(a,'chunk',i)}
   globalThis.values=a.series.chunk.sorted;
  `,c);
 const row=label=>labels.find(x=>x.startsWith(label)).trim().split(/\s+/).slice(-4).map(Number);
 assert.deepEqual(row('HP bar draw'),[5,0,0,100]);
 assert.deepEqual(row('CHUNK'),[9.5,9.5,18,19]);
 assert.deepEqual(row('Frame'),[109.5,109.5,118,119]);
 assert.deepEqual(row('Remainder'),[0,0,0,0]);
 assert.equal(c.values.length,2048);assert.equal(c.values[0],1);
});
