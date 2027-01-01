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
