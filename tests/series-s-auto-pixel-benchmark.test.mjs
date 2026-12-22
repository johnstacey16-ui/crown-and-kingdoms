import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../js/engine-graphics-benchmark.js',import.meta.url),'utf8');
const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
const render=readFileSync(new URL('../js/render.js',import.meta.url),'utf8');

function fixture(){
 const {source,sandbox,storage}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.evalGame=code=>eval(code);',sandbox);
 vm.runInContext('ui=1;rs()',sandbox); // Measure pixel ratios at native UI scale.
 return {run:sandbox.evalGame,storage};
}
const get=run=>JSON.parse(run('JSON.stringify({mode,scale:perfRenderScale,gs,acc,active:!!canvasBenchmark,results:canvasBenchSummary&&canvasBenchSummary.results,ui:perfHud,units:S.us.length,buildings:S.bs.length})'));

test('the benchmark rejects regular matches and can only start within paused offline sample',()=>{
 const {run}=fixture();
 run('start();mode="pause"');
 assert.equal(run('beginCanvasBenchmark()'),false);
 assert.equal(run('canvasBenchmark'),null);
 run('perfTestMatch=1;mode="play"');
 assert.equal(run('beginCanvasBenchmark()'),false);
 run('mode="pause";gs=1.5;perfFlatField=1;perfLayerMode=2;perfRenderScale=.5;rs()');
 assert.equal(run('beginCanvasBenchmark()'),true);
 const a=get(run);
 assert.equal(a.mode,'play');assert.equal(a.active,true);assert.equal(a.scale,1);
 assert.equal(a.gs,0);assert.equal(a.ui,1);
 assert.equal(run('perfFlatField+perfLayerMode'),0);
});
test('100/75/50/100 median RAF FPS benchmark freezes the exact scene then restores settings',()=>{
 const {run,storage}=fixture();
 run('start();perfTestMatch=1;mode="pause";gs=1.5;acc=.01');
 const before=run('JSON.stringify([S.us.map(u=>[u.id,u.x,u.y]),S.bs.map(b=>[b.id,b.x,b.y])])');
 assert.equal(run('beginCanvasBenchmark()'),true);
 const values=[250,100,16.7,200];let base=100000;
 for(let phase=0;phase<4;phase++){
  const val=values[phase];
  run('sampleCanvasBenchmark('+base+','+val+')');
  for(let i=1;i<7;i++)run('sampleCanvasBenchmark('+(base+i*1000)+','+val+')');
  run('sampleCanvasBenchmark('+(base+7000)+','+val+')');
  if(phase<3){
   assert.equal(run('canvasBenchmark.phase'),phase+1);
   assert.equal(run('perfRenderScale'),[.75,.5,1][phase]);
  }
  base+=7000;
 }
 const b=get(run);
 assert.equal(b.active,false);assert.equal(b.scale,1);assert.equal(b.gs,1.5);
 assert.equal(b.mode,'play');assert.equal(b.acc,0);
 assert.deepEqual(b.results.map(x=>x.scale),[1,.75,.5,1]);
 assert.deepEqual(b.results.map(x=>x.ms),values);
 assert.ok(b.results.every(x=>x.n>=5));
 assert.equal(run('cv.width'),1280);
 assert.equal(run('JSON.stringify([S.us.map(u=>[u.id,u.x,u.y]),S.bs.map(b=>[b.id,b.x,b.y])])'),before);
 assert.equal(storage.has('ck_set'),false,'diagnostics cannot save settings');
});
test('browser-tab interruption restores resolution and speed without partial result',()=>{
 const {run}=fixture();
 run('start();perfTestMatch=1;mode="pause";gs=2');
 run('beginCanvasBenchmark();sampleCanvasBenchmark(5000,200);sampleCanvasBenchmark(7000,200);perfRenderScale=.5;rs()');
 run('mode="pause";sampleCanvasBenchmark(8000,200)');
 assert.equal(run('canvasBenchmark'),null);
 assert.equal(run('canvasBenchSummary'),null);
 assert.equal(run('perfRenderScale'),1);
 assert.equal(run('gs'),2);
 assert.equal(run('cv.width'),1280);
});
test('benchmark visibility in Xbox menu, continuous overlay, stable median and cleanup',()=>{
 assert.match(ui,/n:'Run Xbox FPS comparison'/);
 assert.match(ui,/perfTestMatch\?\[/);
 assert.match(ui,/AUTO BENCH/);
 assert.match(ui,/MEDIAN FPS/);
 assert.match(engine,/CK_CANVAS_BENCH_STAGES=\[1,\.75,\.5,1\]/);
 assert.match(engine,/if\(canvasBenchmark\)sampleCanvasBenchmark\(now,rafMs\)/);
 assert.match(engine,/if\(canvasBenchmark\)stopCanvasBenchmark\(true\)/);
 assert.match(render,/if\(mode!=='play'&&mode!=='pause'\)canvasBenchSummary=null/);
 const {run}=fixture();
 assert.equal(run('canvasBenchmarkMedian([250,16,100,50])'),75);
 assert.equal(run('canvasBenchmarkMedian([100,10,500])'),100);
 assert.equal(run('canvasBenchmarkMedian([])'),null);
});

test('fixture tick diagnostics count only individual visible offline sample ticks and evict old overruns',()=>{
 const {run}=fixture();
 const from=engine.indexOf('const timeFixtureTicks='),to=engine.indexOf('if(S&&!perfTestMatch',from);
 assert.ok(from>=0&&to>from);
 const loop=new vm.Script(engine.slice(from,to));
 function batch(changes){
  let reads=0;
  const stage={timing:true,perfTestMatch:1,canvasBenchmark:null,document:{hidden:false},window:{},
   acc:2,DT:1,perfStepCount:0,mode:'play',performance:{now:()=>[0,16,16,33][reads++]},
   step(){},sampleFixtureTick:ms=>run('sampleFixtureTick('+ms+')'),...changes};
  loop.runInNewContext(stage);
  assert.equal(stage.perfStepCount,2);
  return reads;
 }
 for(const blocked of [{timing:false},{perfTestMatch:0},{canvasBenchmark:{}},{document:{hidden:true}},{window:{CK_NET:{isRunning:()=>true}}}])
  assert.equal(batch(blocked),0);
 assert.equal(run('fixtureTickWindow'),null);
 assert.equal(batch({}),4);
 assert.equal(run('fixtureTickWindow.over'),1);
 run('for(let i=0;i<899;i++)sampleFixtureTick(2)');
 assert.equal(run('fixtureTickWindow.n'),900);
 assert.equal(run('fixtureTickWindow.over'),1);
 run('sampleFixtureTick(3)');
 assert.equal(run('fixtureTickWindow.over'),0);
 assert.match(ui,/TICKS >16ms/);
});
