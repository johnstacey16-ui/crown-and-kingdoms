import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function section(file,start,end){
 const source=readFileSync(new URL('../'+file,import.meta.url),'utf8');
 const from=source.indexOf(start),to=source.indexOf(end,from);
 assert.ok(from>=0&&to>from);
 return source.slice(from,to);
}
function fixture(status,online=false){
 const S={us:[]};
 const ctx={S,mode:'play',perfTestMatch:true,battleBitmaps:{world:S,status,start:0},
  window:{CK_NET:{isRunning:()=>online}},performance:{now:()=>10},perfHud:false,last:0,
  canvasBenchmark:null,sampleAdaptivePicture(){},readPad(){},desktopInput:{frame(){}},
  closeBattleBitmaps(){ctx.battleBitmaps=null},GRAPHICS_RECOVERY:{lost:new Set()},
  checkGraphicsRestoreReadiness:()=>false,graphicsRestorePending:()=>false,
  pad:true,E:[],aInit:()=>false,cancelGameplayGestures(){},cancelShortcutGesture(){},
  pm:0,pmItems:()=>[{}],retryGraphicsRestore:()=>false,uis(){},
  calls:0,playCtl(){ctx.calls++},acc:0,gs:1,DT:1/30,perfStepPeak:0,perfDrawPeak:0,
  WORLD_X:{setTransform(){},fillRect(){}},DPR:1,CW:1280,CH:720,tx(){},draw(){},
  artScope:{pending:false,fetching:false}};
 vm.runInNewContext([
  section('engine.js','function frame2(now)','function sset('),
  section('js/input.js','function ctl(dt)','/* ===== RENDERING'),
  section('js/assets.js','function bitmapWorldActive(','function bitmapSummary(')
 ].join('\n'),ctx);
 return ctx;
}
test('offline bitmap preparation blocks play commands until ready or fallback',()=>{
 for(const status of ['waiting','loading']){
  const c=fixture(status);
  c.frame2(10);
  assert.equal(c.calls,0,status);
  if(status==='loading')c.battleBitmaps.status='ready';
  else assert.equal(c.battleBitmaps.status,'fallback');
  c.frame2(20);
  assert.equal(c.calls,1);
 }
});
test('bitmap loading retains pause, resume, disconnect and network controls',()=>{
 const c=fixture('loading');
 c.E[9]=true;
 c.frame2(10);
 assert.equal(c.mode,'pause');
 c.frame2(20);
 assert.equal(c.mode,'play');
 c.E[9]=false;
 c.pad=false;
 c.frame2(30);
 assert.equal(c.mode,'pause');
 const net=fixture('loading',true);
 net.frame2(10);
 assert.equal(net.calls,1);
});

function bitmapWorld(){
 const S={us:[{k:'a'},{k:'b'}]},atl={},closed=[],requests=[];
 for(const k of ['a','b'])atl['painted-motion-'+k]={ok:true,img:{naturalWidth:8,naturalHeight:4}};
 const ctx={S,ASSET:{atl},mode:'play',perfTestMatch:true,UNIT_READ_MODE:'bitmap',
  artScope:{pending:0,fetching:false},performance:{now:()=>0},
  createImageBitmap:img=>new Promise(resolve=>requests.push(()=>resolve({
   width:8,height:4,close:()=>closed.push(img)
  })))};
 vm.runInNewContext(section('js/assets.js','let battleBitmaps=null','function readTeamFrameSource(')+
  section('js/assets.js','function releaseArt(','function publishArt('),ctx);
 ctx.beginBattleBitmaps(S);
 return {ctx,closed,requests,a:atl['painted-motion-a'],b:atl['painted-motion-b']};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('unloading an atlas retires only its bitmap and keeps the byte count accurate',async()=>{
 const {ctx,closed,requests,a,b}=bitmapWorld(),first=a.img;
 ctx.waitingForBattleBitmaps();
 requests.forEach(resolve=>resolve());
 await settle();
 assert.equal(ctx.bitmapSummary().status,'ready');
 ctx.releaseArt(a);
 assert.deepEqual(closed,[first]);
 assert.equal(ctx.bitmapSummary().bytes,128);
 assert.equal(ctx.bitmapSummary().count,1);
 assert.equal(ctx.bitmapSummary().status,'fallback');
 ctx.closeBattleBitmaps();
 assert.deepEqual(closed,[first,b.img]);
});

test('one shared sheet creates and closes one bitmap',async()=>{
 const {ctx,closed,requests,a,b}=bitmapWorld();
 b.img=a.img;
 ctx.waitingForBattleBitmaps();
 assert.equal(requests.length,1);
 requests[0]();
 await settle();
 assert.equal(ctx.bitmapSummary().total,1);
 assert.equal(ctx.bitmapSummary().status,'ready');
 ctx.closeBattleBitmaps();
 assert.deepEqual(closed,[a.img]);
});

test('unload during preparation rejects late images and retains unrelated results',async()=>{
 const {ctx,closed,requests,a,b}=bitmapWorld(),first=a.img;
 ctx.waitingForBattleBitmaps();
 ctx.releaseArt(a);
 requests.forEach(resolve=>resolve());
 await settle();
 assert.deepEqual(closed,[first]);
 assert.equal(ctx.bitmapSummary().bytes,128);
 assert.equal(ctx.bitmapSummary().status,'fallback');
 ctx.closeBattleBitmaps();
 assert.deepEqual(closed,[first,b.img]);
});

test('retiring an early result does not cancel another pending conversion',async()=>{
 const {ctx,closed,requests,a,b}=bitmapWorld(),first=a.img;
 ctx.waitingForBattleBitmaps();
 requests[0]();
 await settle();
 ctx.releaseArt(a);
 assert.equal(ctx.bitmapSummary().status,'loading');
 assert.equal(ctx.bitmapSummary().bytes,0);
 requests[1]();
 await settle();
 assert.equal(ctx.bitmapSummary().status,'fallback');
 assert.equal(ctx.bitmapSummary().bytes,128);
 ctx.closeBattleBitmaps();
 assert.deepEqual(closed,[first,b.img]);
});

test('timeout and battle exit close late conversions exactly once',async()=>{
 for(const timeout of [true,false]){
  const {ctx,closed,requests,a,b}=bitmapWorld();
  ctx.waitingForBattleBitmaps();
  if(timeout){
   ctx.performance.now=()=>15001;
   assert.equal(ctx.waitingForBattleBitmaps(),false);
   assert.equal(ctx.bitmapSummary().status,'fallback');
  }else ctx.closeBattleBitmaps();
  requests.forEach(resolve=>resolve());
  await settle();
  ctx.closeBattleBitmaps();
  assert.deepEqual(closed,[a.img,b.img]);
 }
});
