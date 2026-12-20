import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame,graphicsSurfaceLifetimeSource} from './helpers/headless-game.mjs';

const source=readFileSync(new URL('../js/render.js',import.meta.url),'utf8');
const begin=source.indexOf('function paintFogLayer('),end=source.indexOf('function drawWorld(',begin);
assert.ok(begin>=0&&end>begin,'extract the production fog path painter');

function painter(){
 const ops=[],ctx={beginPath(){ops.push(['begin'])},moveTo(...p){ops.push(['move',...p])},
  lineTo(...p){ops.push(['line',...p])},closePath(){ops.push(['close'])},
  fill(){ops.push(['fill',this.fillStyle])}};
 const f=vm.runInNewContext(source.slice(begin,end)+'\npaintFogLayer', {X:ctx});
 return {f,ops};
}
test('hundreds of unexplored or dimmed tiles each require exactly one canvas fill',()=>{
 const {f,ops}=painter();
 f([],33,17,'#000');assert.equal(ops.length,0);
 const points=[];for(let i=0;i<200;i++)points.push(i*64,100+i*3);
 f(points,33,17,'#000');
 assert.equal(ops.filter(o=>o[0]==='fill').length,1);
 assert.equal(ops.filter(o=>o[0]==='move').length,200);
 assert.equal(ops.filter(o=>o[0]==='close').length,200);
 assert.deepEqual(ops[1],['move',0,83]);
 assert.deepEqual(ops.slice(2,5),[['line',33,100],['line',0,117],['line',-33,100]]);
 ops.length=0;
 f(points,32,16,'rgba(0,0,0,.42)');
 assert.equal(ops.filter(o=>o[0]==='fill').length,1);
 assert.equal(ops.find(o=>o[0]==='fill')[1],'rgba(0,0,0,.42)');
});

function game(){
 const {source:gameSource,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(gameSource+'\n'+'globalThis.evaluate=code=>eval(code);globalThis.fogCalls=[];const originalFog=paintFogLayer;paintFogLayer=function(...args){if(args[0].length)fogCalls.push({tiles:args[0].length/2,colour:args[3]});return originalFog(...args)};',sandbox);
 const run=sandbox.evaluate;
 run('start();S.nd.fill(null);S.us=[];S.bs=[];S.rel=[];S.sel=[];perfHud=1');
 return run;
}
test('production world batches unexplored fog and never leaks hidden resource nodes',()=>{
 const run=game();
 run('S.ex.fill(0);S.vs.fill(0);fogCalls=[];drawWorld()');
 const calls=run('JSON.parse(JSON.stringify(fogCalls))');
 assert.equal(calls.length,1,'all unexplored diamonds share a single black pass');
 assert.equal(calls[0].colour,'#000');assert.ok(calls[0].tiles>=20);
 assert.equal(run('Number.isFinite(perfTilesMs)&&Number.isFinite(perfChunksMs)&&perfFogMs>=0&&perfFogMs<=perfTilesMs'),true);
});
test('explored fog and mixed sight retain exactly their intended two visibility layers',()=>{
 const run=game();
 run('S.ex.fill(1);S.vs.fill(0);fogCalls=[];drawWorld()');
 let calls=run('JSON.parse(JSON.stringify(fogCalls))');
 assert.equal(calls.length,1);assert.equal(calls[0].colour,'rgba(0,0,0,.42)');
 run('S.ex.fill(1);S.vs.fill(1);fogCalls=[];drawWorld()');
 assert.equal(run('fogCalls.length'),0,'fully visible map paints no fog');
 run('for(let i=0;i<S.ex.length;i++){S.ex[i]=i%3?1:0;S.vs[i]=i%3===1?0:1;}fogCalls=[];drawWorld()');
 calls=run('JSON.parse(JSON.stringify(fogCalls))');
 assert.deepEqual(calls.map(c=>c.colour),['#000','rgba(0,0,0,.42)']);
 assert.ok(calls.every(c=>c.tiles>5));
});

function maskPainter(){
 const worldOps=[],maskOps=[],events=new Map();let fail=false,lost=false;
 const ctx=ops=>({globalAlpha:1,globalCompositeOperation:'source-over',filter:'none',shadowBlur:0,
  getTransform:()=>({a:1.2,b:0,c:0,d:1.2,e:0,f:0}),isContextLost:()=>lost,
  beginPath(){ops.push('begin')},moveTo(){},lineTo(){},closePath(){ops.push('close')},fill(){ops.push('fill')},
  setTransform(){},clearRect(){},save(){},restore(){},drawImage(){ops.push('blit')}});
 const world=ctx(worldOps);world.canvas={width:640,height:320};const mask=ctx(maskOps);
 const sandbox={X:world,document:{createElement(){return {width:0,height:0,addEventListener(n,f){events.set(n,f)},getContext:()=>fail?null:mask}}}};
 vm.createContext(sandbox);vm.runInContext(graphicsSurfaceLifetimeSource()+source.slice(begin,end)+';globalThis.cache=FOG_MASK_CACHE;',sandbox);
 const points=[];for(let y=0;y<20;y++)for(let x=0;x<20;x++)points.push((x-y)*32,(x+y)*16);
 return {sandbox,world,worldOps,maskOps,events,points,draw:(p=points,w=33.5,h=17.5,c='#000')=>sandbox.drawWorldFog(p,w,h,c),setFail(v){fail=v},setLost(v){lost=v}};
}
test('stationary opaque fog paints native geometry once then reuses one bounded backing surface',()=>{
 const s=maskPainter();s.draw();assert.equal(s.sandbox.cache.canvas,null,'moving/new mask first uses original painter');s.draw();
 assert.equal(s.sandbox.cache.builds,1);assert.equal(s.worldOps.filter(x=>x==='close').length,400);assert.equal(s.maskOps.filter(x=>x==='close').length,400);
 for(let i=0;i<60;i++)s.draw();assert.equal(s.sandbox.cache.builds,1);assert.equal(s.sandbox.cache.hits,60);
 assert.equal(s.maskOps.filter(x=>x==='close').length,400);assert.equal(s.worldOps.filter(x=>x==='close').length,400,'no repeated world path commands');assert.equal(s.worldOps.filter(x=>x==='blit').length,61);
 assert.ok(s.sandbox.cache.canvas.width*s.sandbox.cache.canvas.height<=4000000);
 s.draw(s.points,33,17,'rgba(0,0,0,.42)');assert.equal(s.sandbox.cache.ready,true,'live dim fog does not evict opaque cache');
});
test('camera, zoom, sight and backing size invalidate immediately, with no stale unknown land',()=>{
 const s=maskPainter();s.draw();s.draw();let n=1;
 for(const [p,w,h] of [[s.points.map((v,i)=>i===0?v+.2:v),33,17],[s.points,34,17],[s.points.slice(2),34,17]]){
  s.draw(p,w,h);assert.equal(s.sandbox.cache.ready,false);s.draw(p,w,h);assert.equal(s.sandbox.cache.builds,++n);
 }
 s.world.canvas.width=2000;s.draw();assert.equal(s.sandbox.cache.ready,false);s.draw();assert.equal(s.sandbox.cache.canvas.width,2000);
 s.draw([]);assert.equal(s.sandbox.cache.canvas,null);assert.equal(s.sandbox.cache.points.length,0);
});
test('lost, failed, oversized or unsupported fog-mask surfaces retain the original painter and world context',()=>{
 const s=maskPainter();s.draw();s.draw();const old=s.sandbox.cache.canvas;
 s.events.get('contextlost')();assert.equal(s.sandbox.cache.canvas,null);assert.equal(old.width,1);
 s.draw();s.setFail(true);s.draw();assert.equal(s.sandbox.cache.ready,false);assert.equal(s.sandbox.X,s.world);
 s.setFail(false);s.setLost(true);s.draw();s.draw();assert.equal(s.sandbox.cache.ready,false);assert.equal(s.sandbox.X,s.world);
 s.setLost(false);s.draw();s.draw();s.world.canvas.width=50000;s.draw();assert.equal(s.sandbox.cache.canvas,null);
 s.world.globalAlpha=.5;s.draw();assert.equal(s.sandbox.cache.canvas,null,'unusual alpha uses established path');
 const broken=maskPainter();broken.draw();broken.sandbox.document.createElement=()=>({getContext:()=>({setTransform(){},clearRect(){},beginPath(){throw Error('paint failed')}})});broken.draw();
 assert.equal(broken.sandbox.X,broken.world,'a throwing mask painter always restores the live world context');assert.equal(broken.sandbox.cache.canvas,null);
});
test('fog clear waits for nested draws and late loss cannot clear the replacement',()=>{
 const s=maskPainter();s.draw();s.draw();const old=s.sandbox.cache.canvas,oldLoss=s.events.get('contextlost');
 s.sandbox.beginGraphicsSurfaceUse();s.sandbox.beginGraphicsSurfaceUse();s.sandbox.clearFogMaskCache();
 assert.equal(old.width,640);assert.equal(s.sandbox.cache.context,null);
 s.draw();s.draw();const next=s.sandbox.cache.canvas;assert.notEqual(next,old);
 oldLoss();assert.equal(s.sandbox.cache.canvas,next);s.sandbox.endGraphicsSurfaceUse();assert.equal(old.width,640);
 s.sandbox.endGraphicsSurfaceUse();assert.equal(old.width,1);assert.equal(next.width,640);
});
test('lost or unavailable retained fog contexts repaint directly without a stale cached copy',()=>{
 const s=maskPainter();s.draw();s.draw();const old=s.sandbox.cache.canvas;
 s.setLost(true);s.draw();assert.equal(old.width,1);assert.equal(s.sandbox.cache.canvas,null);assert.equal(s.sandbox.X,s.world);
 s.setLost(false);s.draw();s.draw();const next=s.sandbox.cache.canvas;
 s.sandbox.cache.context=null;s.setFail(true);s.draw();assert.equal(next.width,1);assert.equal(s.sandbox.cache.canvas,null);
});

test('villager defeat holds the last frame through fade and retains missing-art and ship paths',()=>{
 const start=source.indexOf('for(const c of corp)'),end=source.indexOf('X.restore()}X.globalAlpha=1',start);
 assert.ok(start>=0&&end>start);
 const script=new vm.Script(source.slice(start,end)+'X.restore()}');
 function sample(age,k='vil',missing=false){
  const ops=[],calls=[],X={save(){},restore(){},translate(){},scale(...a){ops.push(a)},rotate(a){ops.push(a)},drawImage(img){ops.push(img)}};
  const c=Object.freeze({x:2,y:3,t:1,tm:2,k,fd:-1,sh:k==='gal'});
  script.runInNewContext({X,corp:[c],gt:1+age,x0:0,x1:5,y0:0,y1:5,zm:1,w2s:()=>[1,2],USZ:()=>[1,1],ASSET:{n:1},
   assetFrame(...args){
    calls.push(args);
    if(missing&&args[0]==='vil_fall')return null;
    return {img:args[0],sc:1,f:{x:0,y:0,w:1,h:1,ax:0,ay:1}};
   }});
  return {ops,calls,alpha:X.globalAlpha};
 }
 for(let i=0;i<8;i++){
  const a=sample((i+.5)/10);
  assert.deepEqual(a.ops,[[-1,1],'vil_fall']);
  assert.deepEqual(a.calls[0].slice(0,4),['vil_fall',2,3,0]);
  assert.equal(Math.floor(a.calls[0][4]/.1),i);
 }
 assert.equal(sample(8).calls[0][4],.75);
 assert.equal(sample(8).alpha,.5);
 assert.equal(sample(11).calls.length,0);
 assert.deepEqual(sample(1,'vil',true).ops,[[-1,1],1.45,'vil']);
 assert.deepEqual(sample(1,'mil').ops,[[-1,1],1.45,'mil']);
 assert.deepEqual(sample(2,'gal').ops,[[1,.5],'gal']);
});

test('cached visible ground skips height sampling while fog and fallback retain it with 200 units',()=>{
 const run=game();
 run(`
  CHK=true;drawChunks=()=>true;S.ex.fill(1);S.vs.fill(1);
  globalThis.cornerReads=0;globalThis.unitDraws=[];
  groundCorner=()=>{cornerReads++;return 0};
  const [cx,cy]=s2w(CW/2,CH/2);
  S.us=Array.from({length:200},(_,id)=>({id,t:0,x:cx,y:cy,hp:1}));
  drawUnit=u=>unitDraws.push(u.id);
  cornerReads=0;
  drawWorld()
 `);
 const reads=run('cornerReads');
 assert.equal(run('unitDraws.length'),200);
 assert.ok(run('unitDraws.every((id,i)=>id===i)'));
 run('cornerReads=0;perfLayerMode=2;drawWorld()');
 assert.equal(reads,run('cornerReads'),'cached terrain should cost no more corner reads than objects alone');
 run('cornerReads=0;perfLayerMode=0;S.vs.fill(0);drawWorld()');
 const fogReads=run('cornerReads');
 assert.ok(fogReads>reads);
 run('cornerReads=0;S.vs.fill(1);drawChunks=()=>false;drawWorld()');
 assert.equal(run('cornerReads'),fogReads);
});

test('shared slope samples preserve both fog paths across row boundaries and gaps',()=>{
 const run=game();
 const result=run(`(()=>{
  CHK=true;drawChunks=()=>true;perfLayerMode=1;
  const height=(x,y)=>(3*x+5*y)%17;
  groundCorner=height;
  const expected=[[],[]],actual=[[],[]];
  drawWorldFog=(points,w,h,colour)=>actual[colour==='#000'?0:1]=Array.from(points);
  for(let i=0;i<S.ex.length;i++){
   S.ex[i]=i%5!==0;
   S.vs[i]=i%5===2;
  }
  let reads=0,tiles=0,runs=0;
  groundCorner=(x,y)=>{reads++;return height(x,y)};
  drawWorld();
  // Compute the reference with independent corner reads, excluding inverse projection.
  const tileReads=reads;reads=0;
  const corners=[s2w(0,0),s2w(CW,0),s2w(0,CH),s2w(CW,CH)];
  const bounds=axis=>[Math.max(0,Math.floor(Math.min(...corners.map(p=>p[axis])))-1),
   Math.min((axis?H:W)-1,Math.ceil(Math.max(...corners.map(p=>p[axis])))+1)];
  const [x0,x1]=bounds(0),[y0,y1]=bounds(1),hw=TW/2,hh=TH/2;
  for(let y=y0;y<=y1;y++){
   let last=-2;
   for(let x=x0;x<=x1;x++){
    const i=y*W+x,cx=(x-y)*hw-cam.x,cy=(x+y+1)*hh-cam.y;
    if(cx<-hw||cx>CW+hw||cy<-hh-50||cy>CH+hh+50+28*zm||S.vs[i])continue;
    if(x!==last+1)runs++;
    last=x;tiles++;
    expected[S.ex[i]?1:0].push(cx,cy-height(x,y)*zm,cy-height(x+1,y)*zm,
     cy-height(x+1,y+1)*zm,cy-height(x,y+1)*zm);
   }
  }
  return {actual,expected,tiles,runs,reads:tileReads-reads};
 })()`);
 assert.deepEqual(result.actual,result.expected);
 assert.ok(result.runs>1&&result.tiles>result.runs);
 assert.equal(result.reads,2*(result.tiles+result.runs));
});

test('uncached slopes paint with the exact fog heights without resampling',()=>{
 const run=game();
 const result=run(`(()=>{
  CHK=true;drawChunks=()=>false;S.ex.fill(1);S.vs.fill(0);
  const height=(x,y)=>(x+2*y)%5;
  let reads=0,paintReads=0,tiles=0,wrong=0;
  groundCorner=(x,y)=>{reads++;return height(x,y)};
  const paint=paintGroundTile;
  paintGroundTile=(g,x,y,cx,cy,...corners)=>{
   tiles++;
   const expected=[height(x,y),height(x+1,y),height(x+1,y+1),height(x,y+1)];
   if(corners.length!==4||expected.some((h,i)=>corners[i]!==h))wrong++;
   const before=reads;
   paint(g,x,y,cx,cy,...corners);
   paintReads+=reads-before;
  };
  drawWorld();
  return {tiles,wrong,paintReads};
 })()`);
 assert.ok(result.tiles>20);
 assert.equal(result.wrong,0);
 assert.equal(result.paintReads,0);
});
