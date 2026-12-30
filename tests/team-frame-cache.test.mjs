import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {graphicsSurfaceLifetimeSource} from './helpers/headless-game.mjs';
// Frozen pre-extraction arithmetic: independent reference for exact pixel bytes.
function referenceTint(p,color){
 const n=parseInt(color.slice(1),16),target=[n>>16&255,n>>8&255,n&255];
 for(let i=0;i<p.length;i+=4){const r=p[i],g=p[i+1],b=p[i+2];if(p[i+3]>8&&b-r>26&&b-g>8&&b>r*1.25){const light=Math.max(.25,Math.min(1.35,(r*.21+g*.52+b*.27)/110));for(let k=0;k<3;k++)p[i+k]=Math.min(255,target[k]*light)}}
 return p;
}
test('shared tint kernel is byte-identical on seeded RGBA data and every alpha threshold boundary',()=>{
 const f=fixture(),data=new Uint8ClampedArray(2621440);let seed=0x762;
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed>>>24}
 const edges=[];
 for(const alpha of[0,1,7,8,9,10,127,254,255])for(const [r,g,b]of[
  [0,0,0],[255,255,255],[0,0,255],[0,18,27],[0,19,27],
  [40,40,66],[40,40,67],[40,59,67],[40,58,67],
  [80,50,100],[80,50,101],[180,180,255],[0,0,27],
  [255,0,255],[12,10,38],[12,10,39]
 ])edges.push(r,g,b,alpha);
 data.set(edges);
 for(const color of['#2277ee','#ee3322','#9944cc','#eebb33','#000000','#ffffff','#01ff7f','#123456']){
  const actual=data.slice(),expected=referenceTint(data.slice(),color);
  assert.equal(f.tintPaintedPixels(actual,color),actual,'kernel mutates the supplied buffer');
  assert.deepEqual(actual,expected,'every channel matches the original arithmetic for '+color);
  for(let i=3;i<actual.length;i+=4)assert.equal(actual[i],data[i],'alpha is never recoloured');
 }
});
function fixture(){
 let colors=['#2277ee','#ee3322','#9944cc','#eebb33'];const calls=[],canvases=[],clearCalls=[];
 const sandbox={teamColor:t=>colors[t],document:{createElement(){const events={};const canvas={width:0,height:0,events,lost:false,acquisitions:0,addEventListener(name,fn){events[name]=fn},getContext(type,options){canvas.options=options;canvas.acquisitions++;return {isContextLost(){return canvas.lost},drawImage(...args){calls.push(args)},clearRect(...args){clearCalls.push({canvas,args})},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){}}}};canvases.push(canvas);return canvas}}};
 vm.createContext(sandbox);vm.runInContext(graphicsSurfaceLifetimeSource()+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+';globalThis.draw=paintedTeamFrame;globalThis.cache=TEAM_FRAME_CACHE;globalThis.groups=TEAM_FRAME_GROUPS;',sandbox);
 return {...sandbox,calls,colors,canvases,clearCalls};
}
test('failed native tint display construction retires only rejected backings in both pools',()=>{
 for(const kind of['mil','bld_house'])for(const phase of['null','context','before','put','after','register']){
  const f=fixture(),atlas={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:3,ax:1,ay:2},create=f.document.createElement;
  const healthy=f.draw(atlas,0,frame,kind),source=f.readTeamFrameSource(atlas,frame);source.original=source.pixels.data.slice();
  let rejected;
  f.document.createElement=()=>{
   const cv={width:0,height:0,lost:phase==='before',events:{},addEventListener(n,fn){this.events[n]=fn;if(phase==='register')throw Error('listener failed')}};
   const ctx={isContextLost:()=>cv.lost,putImageData(){if(phase==='put')throw Error('write failed');if(phase==='after')cv.lost=true}};
   cv.getContext=()=>{if(phase==='context')throw Error('context failed');return phase==='null'?null:ctx};rejected=cv;return cv;
  };
  f.beginGraphicsSurfaceUse();f.beginGraphicsSurfaceUse();assert.throws(()=>f.draw(atlas,1,frame,kind,()=>source),{code:'CK_TEAM_TINT_UNAVAILABLE'});
  assert.equal(f.cache.entries.size,1);assert.equal(f.cache.pixels,6);
  assert.equal(f.groups.troop.pixels+f.groups.building.pixels,6);assert.equal(rejected.width,2);
  f.endGraphicsSurfaceUse();assert.equal(rejected.width,2);f.endGraphicsSurfaceUse();assert.equal(rejected.width,1);assert.equal(healthy.img.width,2);
  f.document.createElement=create;const next=f.draw(atlas,1,frame,kind,()=>source);assert.notEqual(next.img,atlas.img);
  rejected.events.contextlost?.();assert.equal(f.cache.entries.size,2);assert.equal(f.cache.pixels,12);
 }
});
test('failed scratch context, copy, readback or clear releases ownership and retries with a new context',()=>{
 for(const phase of['null','context','before','copy','read','after','clear','health']){
  const f=fixture(),atlas={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:3,ax:1,ay:2},create=f.document.createElement;
  let rejected,shouldFail=!['clear','health'].includes(phase);
  f.document.createElement=()=>{
   const cv={width:0,height:0,lost:phase==='before'},ctx={isContextLost(){if(shouldFail&&phase==='health')throw Error('health failed');return cv.lost},
    clearRect(){if(shouldFail&&phase==='clear')throw Error('clear failed')},
    drawImage(){if(shouldFail&&phase==='copy')throw Error('copy failed')},
    getImageData(){if(shouldFail&&phase==='read')throw Error('read failed');if(shouldFail&&phase==='after')cv.lost=true;return {data:new Uint8ClampedArray(24)}}};
   cv.getContext=()=>{if(phase==='context')throw Error('context failed');return phase==='null'?null:ctx};rejected=cv;return cv;
  };
  if(['clear','health'].includes(phase)){f.readTeamFrameSource(atlas,frame);shouldFail=true}
  f.beginGraphicsSurfaceUse();f.beginGraphicsSurfaceUse();
  if(['null','before','after'].includes(phase))assert.equal(f.readTeamFrameSource(atlas,frame),null);
  else assert.throws(()=>f.readTeamFrameSource(atlas,frame),/failed/);
  assert.equal(f.cache.scratch,null);assert.equal(f.cache.entries.size,0);assert.equal(f.cache.pixels,0);assert.equal(rejected.width,2);
  f.endGraphicsSurfaceUse();assert.equal(rejected.width,2);f.endGraphicsSurfaceUse();assert.equal(rejected.width,1);
  f.document.createElement=create;const result=f.readTeamFrameSource(atlas,frame);assert.equal(result.pixels.data.length,24);
  assert.notEqual(f.cache.scratch,rejected);const current=f.cache.scratch;f.clearTeamFrameScratch(rejected);assert.equal(f.cache.scratch,current);
 }
});
test('native cropped team frames reuse pixels while preserving per-animation anchors and reload/palette boundaries',()=>{
 const f=fixture(),a={img:{},meta:{painted:true,motion:true}},frame={x:12,y:18,w:20,h:30,ax:9,ay:28};
 const first=f.draw(a,0,frame);assert.equal(first.img.width,20);assert.equal(first.img.height,30);
 assert.deepEqual(f.calls[0],[a.img,12,18,20,30,0,0,20,30]);assert.equal(first.f.x,0);assert.equal(first.f.y,0);assert.equal(first.f.ax,9);assert.equal(first.f.ay,28);assert.equal(frame.x,12);
 const shifted=f.draw(a,0,{...frame,ax:3,ay:25});assert.equal(shifted.img,first.img);assert.equal(shifted.f.ax,3);assert.equal(shifted.f.ay,25);assert.equal(f.cache.creations,1);
 assert.notEqual(f.draw(a,1,frame).img,first.img);f.colors[0]='#77cc22';assert.notEqual(f.draw(a,0,frame).img,first.img);
 assert.notEqual(f.draw({...a,img:{}},0,frame).img,first.img);
});
test('a shared least-recently-used pixel budget evicts old frames without invalidating an outstanding descriptor',()=>{
 const f=fixture(),a={img:{},meta:{painted:true,motion:true}},frame={x:0,y:0,w:2,h:2,ax:1,ay:2};f.cache.limit=8;f.beginGraphicsSurfaceUse();
 const first=f.draw(a,0,frame),second=f.draw(a,1,frame);assert.equal(f.cache.pixels,8);f.draw(a,0,frame);
 const third=f.draw(a,0,{...frame,x:2});assert.equal(f.cache.entries.size,2);assert.equal(f.cache.pixels,8);assert.equal(f.cache.evictions,1);assert.equal(first.img.width,2);assert.equal(third.img.width,2);
 assert.notEqual(f.draw(a,1,frame).img,second.img,'least recently used team/frame was evicted');assert.ok(f.cache.pixels<=8);
 const oversized=f.draw(a,0,{...frame,w:4,h:4});assert.equal(oversized.img.width,4);assert.ok(f.cache.pixels<=8,'oversized frames are usable but not retained');
 f.endGraphicsSurfaceUse();assert.equal(first.img.width,1);assert.equal(second.img.width,1,'retired descriptors release after the draw batch');
});
test('reserved native-tint pools isolate troop and building pressure within the unchanged total cap',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:4,h:4,ax:2,ay:3};
 assert.equal(f.groups.troop.limit+f.groups.building.limit,f.cache.limit);
 assert.equal(f.cache.limit*4,64*1024*1024,'no increase to total retained tint budget');
 f.groups.troop.limit=32;f.groups.building.limit=16;f.cache.limit=48;
 const troop=f.draw(a,0,frame,'mil'),second=f.draw(a,0,{...frame,x:4},'mil');
 const sameFrameBuilding=f.draw(a,0,frame,'bld_house');assert.notEqual(sameFrameBuilding.img,troop.img,'shared atlas rectangles retain separate ownership');
 for(let i=1;i<=20;i++)f.draw(a,0,{...frame,x:i*4},'bld_house');
 assert.equal(f.draw(a,0,frame,'mil').img,troop.img);assert.equal(f.draw(a,0,{...frame,x:4},'mil').img,second.img);
 assert.equal(f.groups.troop.creations,2);assert.equal(f.groups.troop.evictions,0,'buildings cannot evict warmed troop frames');
 const building=f.draw(a,0,{...frame,x:80},'bld_house');
 for(let i=2;i<=25;i++)f.draw(a,0,{...frame,x:i*4},'mil');
 assert.equal(f.draw(a,0,{...frame,x:80},'bld_house').img,building.img,'troop pressure cannot evict warmed buildings');
 assert.equal(f.cache.pixels,f.groups.troop.pixels+f.groups.building.pixels);
 assert.equal(f.cache.entries.size,f.groups.troop.entries.size+f.groups.building.entries.size);
 assert.ok(f.cache.pixels<=48);assert.ok(f.groups.troop.pixels<=32);assert.ok(f.groups.building.pixels<=16);
 assert.equal(sameFrameBuilding.img.width,1,'superseded building frames release promptly');
});
test('quota pressure reclaims an unused prediction before an older demanded frame',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:2,ax:1,ay:1};f.groups.troop.limit=12;
 f.beginGraphicsSurfaceUse();
 const first=f.draw(a,0,frame,'mil'),second=f.draw(a,1,frame,'mil'),hint=f.draw(a,2,frame,'mil');
 const key=f.teamFrameCacheKey(a,2,frame,'troop',f.colors[2]);assert.equal(f.markTeamFramePrediction(key,hint.img),true);
 assert.equal(f.markTeamFramePrediction(key,hint.img),false);assert.equal(f.groups.troop.predictedPixels,4);
 f.draw(a,1,frame,'mil');f.draw(a,3,frame,'mil');
 assert.equal(f.draw(a,0,frame,'mil').img,first.img);assert.equal(f.draw(a,1,frame,'mil').img,second.img);
 assert.equal(f.cache.creations,4);assert.equal(f.cache.evictions,1);assert.equal(f.cache.predictionDiscards,1);
 assert.equal(f.groups.troop.predicted.size,0);assert.equal(f.groups.troop.predictedPixels,0);assert.equal(f.cache.pixels,12);
 assert.equal(hint.img.width,2,'retirement honors the active batch');f.endGraphicsSurfaceUse();
 assert.equal(hint.img.width,1);assert.equal(first.img.width,2);
});
test('a demanded prediction is promoted once and resumes normal LRU ownership',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:2,ax:1,ay:1};f.groups.troop.limit=12;
 const first=f.draw(a,0,frame,'mil');f.draw(a,1,frame,'mil');const hint=f.draw(a,2,frame,'mil');
 f.markTeamFramePrediction(f.teamFrameCacheKey(a,2,frame,'troop',f.colors[2]),hint.img);
 assert.equal(f.draw(a,2,frame,'mil').img,hint.img);f.draw(a,2,frame,'mil');
 assert.equal(f.cache.predictionClaims,1);assert.equal(f.groups.troop.predictedPixels,0);
 f.draw(a,3,frame,'mil');assert.equal(first.img.width,1,'ordinary LRU applies after all frames have been claimed');
 assert.equal(hint.img.width,2);assert.equal(f.cache.predictionDiscards,0);
});
test('multiple unused predictions free only their troop quota and preserve live accounting',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:2,ax:1,ay:1};f.groups.troop.limit=20;
 const first=f.draw(a,0,frame,'mil'),second=f.draw(a,1,frame,'mil'),building=f.draw(a,0,frame,'bld_house');
 const buildingKey=f.teamFrameCacheKey(a,0,frame,'building',f.colors[0]);assert.equal(f.markTeamFramePrediction(buildingKey,building.img),false);
 for(const [team,source]of[[2,{...frame,h:4}],[3,frame]]){
  const hint=f.draw(a,team,source,'mil');f.markTeamFramePrediction(f.teamFrameCacheKey(a,team,source,'troop',f.colors[team]),hint.img);
 }
 assert.equal(f.groups.troop.predictedPixels,12);f.draw(a,0,{...frame,w:3,h:4},'mil');
 assert.equal(f.draw(a,0,frame,'mil').img,first.img);assert.equal(f.draw(a,1,frame,'mil').img,second.img);
 assert.equal(f.draw(a,0,frame,'bld_house').img,building.img);assert.equal(f.groups.building.evictions,0);
 assert.equal(f.groups.troop.pixels,20);assert.equal(f.groups.troop.predictedPixels,0);assert.equal(f.cache.predictionDiscards,2);
 assert.equal(f.cache.pixels,f.groups.troop.pixels+f.groups.building.pixels);
});
test('prediction provenance follows identity-safe loss and clear paths and excludes unretained frames',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:2,h:2,ax:1,ay:1};f.groups.troop.limit=4;
 const key=f.teamFrameCacheKey(a,0,frame,'troop',f.colors[0]),first=f.draw(a,0,frame,'mil');f.markTeamFramePrediction(key,first.img);
 first.img.events.contextlost();assert.equal(f.groups.troop.predictedPixels,0);assert.equal(f.cache.predictionDiscards,0);
 const replacement=f.draw(a,0,frame,'mil');f.markTeamFramePrediction(key,replacement.img);first.img.events.contextlost();
 assert.equal(f.groups.troop.predicted.get(key),replacement.img);assert.equal(f.groups.troop.predictedPixels,4);
 assert.equal(f.markTeamFramePrediction(key,first.img),false);
 const oversized={...frame,w:4,h:4},large=f.draw(a,0,oversized,'mil');
 assert.equal(f.markTeamFramePrediction(f.teamFrameCacheKey(a,0,oversized,'troop',f.colors[0]),large.img),false);
 f.clearTeamFrameCache();assert.equal(f.groups.troop.predicted.size,0);assert.equal(f.groups.troop.predictedPixels,0);
 assert.equal(f.cache.pixels,0);assert.equal(replacement.img.width,1);
});
test('pool loss, clear and oversized admission preserve both accounting and the other class',()=>{
 const f=fixture(),a={img:{},meta:{painted:true}},frame={x:0,y:0,w:4,h:4,ax:2,ay:3};
 f.groups.troop.limit=f.groups.building.limit=16;f.cache.limit=32;
 const troop=f.draw(a,0,frame,'mil'),building=f.draw(a,0,frame,'bld_keep');
 building.img.events.contextlost();assert.equal(f.groups.building.pixels,0);assert.equal(f.cache.pixels,16);
 const next=f.draw(a,0,frame,'bld_keep');building.img.events.contextlost();assert.equal(f.groups.building.entries.size,1);
 assert.equal(f.draw(a,0,frame,'mil').img,troop.img);
 const oversized=f.draw(a,0,{...frame,w:8,h:8},'bld_keep');assert.equal(oversized.img.width,8,'uncached external frames retain native pixels');
 assert.equal(f.groups.building.pixels,16);assert.equal(f.cache.pixels,32);
 f.beginGraphicsSurfaceUse();f.clearTeamFrameCache();
 assert.equal(f.cache.entries.size,0);assert.equal(f.groups.troop.pixels+f.groups.building.pixels,0);
 assert.equal(troop.img.width,4);f.endGraphicsSurfaceUse();assert.equal(troop.img.width,1);assert.equal(next.img.width,1);
});
test('neutral art bypasses tint allocation while failed native preparation raises a colour error',()=>{
 const f=fixture(),frame={x:5,y:7,w:2,h:2,ax:1,ay:2},image={};
 const neutral=f.draw({img:image,meta:{painted:true,neutral:true}},3,frame);assert.equal(neutral.img,image);assert.equal(neutral.f,frame);assert.equal(f.cache.entries.size,0);
 f.document.createElement=()=>{throw Error('unavailable canvas')};assert.throws(()=>f.draw({img:image,meta:{painted:true,motion:true}},0,frame),{code:'CK_TEAM_TINT_UNAVAILABLE'});assert.equal(f.cache.creations,0);
});

test('lost palette surfaces are evicted and rebuilt without retaining blank pixels or corrupting accounting',()=>{
 const f=fixture(),a={img:{},meta:{painted:true,motion:true}},frame={x:0,y:0,w:2,h:3,ax:1,ay:2};
 const first=f.draw(a,0,frame);assert.equal(f.canvases[0].options.willReadFrequently,true,'readback scratch uses software pixels');assert.notEqual(first.img.options?.willReadFrequently,true,'retained display is GPU-eligible');
 first.img.lost=true;first.img.events.contextlost();assert.equal(f.cache.pixels,0);assert.equal(f.cache.entries.size,0);
 const rebuilt=f.draw(a,0,frame);assert.notEqual(rebuilt.img,first.img);assert.equal(f.cache.pixels,6);
 rebuilt.img.lost=true;const early=f.draw(a,0,frame);assert.notEqual(early.img,rebuilt.img,'isContextLost protects the interval before the event is delivered');assert.equal(f.cache.pixels,6);
 first.img.events.contextlost();assert.equal(f.cache.pixels,6,'late repeated event cannot remove the replacement');
 const create=f.document.createElement;f.document.createElement=()=>{const cv=create();cv.lost=true;return cv};
 assert.throws(()=>f.draw(a,1,frame),{code:'CK_TEAM_TINT_UNAVAILABLE'});assert.equal(f.cache.pixels,6);
});
test('full-sheet tint failures release rejected backings and never cache the source as a team image',()=>{
 for(const phase of['null','context','before','copy','read','readLoss','put','after','register']){
  const f=fixture(),atlas={img:{width:20,height:30},meta:{painted:true}},create=f.document.createElement;let rejected;
  const good=f.paintedTeamImage(atlas,0);
  f.document.createElement=()=>{
   const cv={width:0,height:0,lost:phase==='before',events:{},addEventListener(n,fn){this.events[n]=fn;if(phase==='register')throw Error('listener failed')}};
   const ctx={isContextLost:()=>cv.lost,drawImage(){if(phase==='copy')throw Error('copy failed')},
    getImageData(){if(phase==='read')throw Error('read failed');if(phase==='readLoss')cv.lost=true;return {data:new Uint8ClampedArray(2400)}},
    putImageData(){if(phase==='put')throw Error('write failed');if(phase==='after')cv.lost=true}};
   cv.getContext=()=>{if(phase==='context')throw Error('context failed');return phase==='null'?null:ctx};rejected=cv;return cv;
  };
  f.beginGraphicsSurfaceUse();f.beginGraphicsSurfaceUse();assert.throws(()=>f.paintedTeamImage(atlas,1),{code:'CK_TEAM_TINT_UNAVAILABLE'});
  assert.equal(atlas.teams[1],undefined);assert.equal(atlas.teams[0],good);assert.equal(rejected.width,20);
  f.endGraphicsSurfaceUse();assert.equal(rejected.width,20);f.endGraphicsSurfaceUse();assert.equal(rejected.width,1);assert.equal(good.width,20);
  f.document.createElement=create;const retry=f.paintedTeamImage(atlas,1);assert.notEqual(retry,atlas.img);
  rejected.events.contextlost?.();assert.equal(atlas.teams[1],retry);
 }
});
test('full-sheet palette, source identity and health changes cannot reuse stale or poisoned colours',()=>{
 const f=fixture(),atlas={img:{width:20,height:30},meta:{painted:true}};
 atlas.teams={1:atlas.img};const source=atlas.img,first=f.paintedTeamImage(atlas,1);assert.notEqual(first,source);assert.equal(source.width,20);
 assert.equal(f.paintedTeamImage(atlas,1),first);f.colors[1]='#11cc77';const recoloured=f.paintedTeamImage(atlas,1);
 assert.notEqual(recoloured,first);assert.equal(first.width,1);recoloured.lost=true;
 const healthy=f.paintedTeamImage(atlas,1);assert.notEqual(healthy,recoloured);assert.equal(recoloured.width,1);
 recoloured.events.contextlost();assert.equal(atlas.teams[1],healthy);
 atlas.img={width:20,height:30};const replacement=f.paintedTeamImage(atlas,1);assert.notEqual(replacement,healthy);assert.equal(healthy.width,1);
});

test('asset readiness probes complete poses without allocating or tinting and tracks replacements/failures',()=>{
 const f=fixture(),image={},frame={x:0,y:0,w:2,h:2,ax:1,ay:2},key='mil/walk/1';
 assert.equal(f.hasReadyAssetPose('mil',1,1),false);
 f.regAtlas('partial',image,{painted:true,motion:true,anims:{[key]:{dirs:[[frame],[]]}}});
 assert.equal(f.hasReadyAssetPose('mil',1,1),false,'partial directions retain procedural warm-up');
 f.regAtlas('ready',image,{painted:true,motion:true,anims:{[key]:{dirs:[[frame],[frame]]}}});
 assert.equal(f.hasReadyAssetPose('mil',1,1),true);assert.equal(f.hasReadyAssetPose('mil',0,1),false);assert.equal(f.hasReadyAssetPose('mil',1,0),false);
 assert.equal(f.canvases.length,0);assert.equal(f.cache.creations,0,'readiness must not prepare palettes');
 f.loadAtlas('ready','missing.webp',{anims:{[key]:{frames:[frame]}}});
 assert.equal(f.hasReadyAssetPose('mil',1,1),false,'failed replacement loading restores procedural warm-up');
 f.regAtlas('ready',image,{anims:{[key]:{frames:[frame]}}});assert.equal(f.hasReadyAssetPose('mil',1,1),true,'valid flat frame lists can become ready again');
 f.regAtlas('ready',{}, {painted:true,motion:true,anims:{[key]:{frames:[]}}});
 assert.equal(f.hasReadyAssetPose('mil',1,1),false,'replacement metadata invalidates readiness');
 f.regAtlas('ready',{}, {anims:{[key]:{dirs:'invalid'}}});assert.equal(f.hasReadyAssetPose('mil',1,1),false,'malformed external directions cannot interrupt warming');
});

test('native painted building crops preserve anchors, reuse a small image and avoid a full tinted atlas',()=>{
 const f=fixture(),img={width:1536,height:1024},frame={x:120,y:240,w:243,h:248,ax:121,ay:238};
 f.regAtlas('architecture',img,{painted:true,anims:{
  'bld_keep/idle/1':{dur:1,scale:1,frames:[frame]}
 }});
 const first=f.assetFrame('bld_keep',1,0,0,0),again=f.assetFrame('bld_keep',1,0,0,2);
 assert.equal(first.painted,true);assert.equal(first.img.width,243);assert.equal(first.img.height,248);
 assert.equal(first.f.x,0);assert.equal(first.f.y,0);
 assert.equal(first.f.ax,121);assert.equal(first.f.ay,238);
 assert.equal(first.sourceFrame,frame);
 assert.equal(first.img,again.img,'the next frame reuses the same native crop');
 assert.equal(f.canvases.length,2,'one scratch and one native display, no full-team tint');
 assert.equal(f.cache.creations,1);assert.equal(f.cache.pixels,243*248);
 assert.deepEqual(f.calls[0],[img,120,240,243,248,0,0,243,248]);
 assert.equal(f.cache.entries.size,1,'only the native sprite region is retained');
});
test('building crop context loss replaces a damaged derived surface without changing artwork or age frame metadata',()=>{
 const f=fixture(),atlas={img:{},meta:{painted:true}},frame={x:3,y:5,w:80,h:90,ax:32,ay:86};
 const first=f.draw(atlas,0,frame,'bld_house_age_3');
 first.img.lost=true;first.img.events.contextlost();
 assert.equal(f.cache.pixels,0);assert.equal(f.cache.entries.size,0);
 const next=f.draw(atlas,0,frame,'bld_house_age_3');
 assert.notEqual(first.img,next.img);assert.equal(f.cache.pixels,80*90);
 assert.equal(next.f.ax,frame.ax);assert.equal(next.f.ay,frame.ay);
 assert.equal(frame.x,3,'source atlas coordinates remain unmodified');
});

test('shared readback canvas creates GPU-eligible native crops for static architecture',()=>{
 const f=fixture(),a={img:{width:1536,height:1024},meta:{painted:true}};
 const one=f.draw(a,0,{x:0,y:0,w:20,h:30,ax:10,ay:29},'bld_mill');
 const two=f.draw(a,1,{x:40,y:60,w:25,h:35,ax:12,ay:33},'bld_house');
 assert.equal(f.canvases.length,3,'one scratch reused for two display canvases');
 assert.equal(f.canvases[0].options.willReadFrequently,true);
 assert.notEqual(one.img.options?.willReadFrequently,true);
 assert.notEqual(two.img.options?.willReadFrequently,true);
 assert.equal(f.cache.pixels,20*30+25*35);
 assert.equal(f.cache.scratch.width,25);assert.equal(f.cache.scratch.height,35);
 assert.equal(one.f.ax,10);assert.equal(two.f.ay,33);
});

test('lost shared CPU readback canvas is replaced on the next tinted miss',()=>{
 const f=fixture(),atlas={img:{},meta:{painted:true}},fr={x:0,y:0,w:20,h:30,ax:11,ay:29};
 const one=f.draw(atlas,0,fr,'bld_house');
 const scratch=f.cache.scratch;scratch.lost=true;
 const two=f.draw(atlas,0,{...fr,x:40},'bld_house');
 assert.notEqual(f.cache.scratch,scratch);
 assert.notEqual(one.img,two.img);
 assert.notEqual(two.img,atlas.img,'never permanently fall back to the untinted atlas');
 assert.equal(f.cache.entries.size,2);
});

test('a busy battlefield reuses tint texture contexts instead of reacquiring per soldier',()=>{
 const f=fixture(),atlas={img:{},meta:{painted:true,motion:true}},frame={x:0,y:0,w:70,h:90,ax:35,ay:86};
 const first=f.draw(atlas,0,frame);
 const display=first.img,originalReadback=f.canvases[0],displayAcquisitions=display.acquisitions;
 for(let i=0;i<1000;i++)assert.equal(f.draw(atlas,0,frame).img,display);
 assert.equal(f.cache.hits,1000);
 assert.equal(display.acquisitions,displayAcquisitions,'each cache hit checks its retained context');
 assert.equal(originalReadback.acquisitions,1,'readback context is not reacquired on a tint cache hit');
 display.lost=true; // Before the async contextlost event is delivered.
 assert.notEqual(f.draw(atlas,0,frame).img,display);
 assert.equal(f.cache.entries.size,1);
 assert.equal(f.cache.pixels,70*90);
});
test('equal-size tint readbacks clear stale alpha without repeated canvas resizing',()=>{
 const f=fixture(),atlas={img:{},meta:{painted:true,motion:true}},first={x:0,y:0,w:60,h:75,ax:25,ay:70};
 f.draw(atlas,0,first);
 const scratch=f.cache.scratch;
 f.draw(atlas,0,{...first,x:65});
 assert.equal(f.cache.scratch,scratch);
 assert.equal(scratch.acquisitions,1,'same-size crops reuse their readback context');
 assert.equal(f.clearCalls.length,1,'transparent pixels from the prior frame must be cleared');
 assert.deepEqual(f.clearCalls[0].args,[0,0,60,75]);
 assert.equal(f.cache.entries.size,2);
 scratch.lost=true;
 f.draw(atlas,0,{...first,x:130});
 assert.notEqual(f.cache.scratch,scratch,'a lost scratch is replaced before its pixels are sampled');
});

test('retired troop tints relinquish mirrored and reduced surfaces at the outer draw boundary',()=>{
 const f=fixture(),create=f.document.createElement;
 f.document.createElement=()=>{
  const cv=create(),get=cv.getContext;
  cv.getContext=(...args)=>Object.assign(get(...args),{translate(){},scale(){}});
  return cv;
 };
 const stage={document:f.document,teamColor:f.teamColor};
 vm.createContext(stage);
 const api=vm.runInContext(graphicsSurfaceLifetimeSource()+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+
  '\n'+readFileSync(new URL('../js/render-troops.js',import.meta.url),'utf8')+
  '\n;({paintedTeamFrame,troopFrameTexture,beginGraphicsSurfaceUse,endGraphicsSurfaceUse,clearTeamFrameCache,group:TEAM_FRAME_GROUPS.troop,pixels:()=>troopTexturePixels})',stage);
 const atlas={img:{},meta:{painted:true}},frame={x:5,y:7,w:8,h:8,ax:4,ay:7};
 const tint=team=>api.paintedTeamFrame(atlas,team,frame,'mil');
 api.group.limit=128;
 const first=tint(0),second=tint(1);
 const copies=[api.troopFrameTexture(first,true),api.troopFrameTexture(first,true,.5),api.troopFrameTexture(first,false,.5)];
 const survivor=api.troopFrameTexture(second,true);
 assert.equal(api.pixels(),160);
 api.beginGraphicsSurfaceUse();api.beginGraphicsSurfaceUse();
 tint(2);
 assert.equal(api.pixels(),64,'only the live team retains its reflected crop');
 assert.equal(api.troopFrameTexture(second,true),survivor);
 assert.equal(api.troopFrameTexture(first,true),null,'old batch descriptors cannot reinsert orphan crops');
 api.endGraphicsSurfaceUse();assert.deepEqual(copies.map(c=>c.width),[8,4,4]);
 api.endGraphicsSurfaceUse();assert.deepEqual(copies.map(c=>c.width),[1,1,1]);
 copies[0].events.contextlost();assert.equal(api.pixels(),64);
 second.img.events.contextlost();assert.equal(api.pixels(),0);assert.equal(survivor.width,1);
 const rebuilt=api.troopFrameTexture(tint(1),true);
 api.clearTeamFrameCache();assert.equal(api.pixels(),0);assert.equal(rebuilt.width,1);
});

function readTrial(trial,source=null,output=null){
 let now=0,pending=false;
 const reads=[];
 const sandbox={location:{search:'?unitRead='+trial},URLSearchParams,mode:'play',perfTestMatch:1,
  performance:{now:()=>now},teamColor:t=>t?'#fe2800':'#00ff00',
  ImageData:class{constructor(data){this.data=data}},
  document:{createElement(){return {getContext(){return {
   clearRect(){},drawImage(){now+=2;pending=true},
   getImageData(x,y,w,h){
    now+=pending?40:0;pending=false;now+=w*h/100;
    reads.push(w*h);
    const data=new Uint8ClampedArray(w*h*4);
    data.set(source||[0,10,210,255]);return {data};
   },putImageData(p){if(output)output.push(p.data.slice())}
  }}}}}};
 vm.createContext(sandbox);
 vm.runInContext(readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+
  ';globalThis.next=()=>{resetGraphicsTraceFrame();return unitTrace=GRAPHICS_TRACE.frame};globalThis.trial=UNIT_READ_TEST;',sandbox);
 return {sandbox,reads,atlas:{img:{},meta:{painted:true}},f:{x:0,y:0,w:10,h:10}};
}
test('paired full reads and alternating sync separate simulated pending work from copying',()=>{
 const {sandbox:s,reads,atlas,f}=readTrial('probe');
 const first=s.next();
 s.readTeamFrameSource(atlas,f);
 assert.equal(first.readProbe.drawMs,2);
 assert.equal(first.readProbe.fullMs,41);
 assert.equal(first.readProbe.repeatMs,1);
 const second=s.next();
 s.readTeamFrameSource(atlas,f);
 assert.ok(Math.abs(second.readProbe.syncMs-40.01)<1e-6);
 assert.equal(second.readProbe.fullMs,1);
 s.readTeamFrameSource(atlas,f);
 assert.equal(second.readProbe.controlMs,1);
 assert.deepEqual(reads,[100,100,100,1,100,100,100,100]);
 s.perfTestMatch=0;s.next();s.readTeamFrameSource(atlas,f);
 assert.equal(reads.length,9);
});
test('raw trial retains original uncoloured bytes, isolates replacement atlases and respects 4 MiB',()=>{
 const {sandbox:s,reads,atlas,f}=readTrial('reuse');
 const trace=s.next();
 s.paintedTeamFrame(atlas,0,f,'mil');
 s.paintedTeamFrame(atlas,1,f,'mil');
 assert.equal(trace.rawHits,1);assert.equal(reads.length,1);
 assert.deepEqual([...s.trial.raw.values().next().value.slice(0,4)],[0,10,210,255]);
 atlas.img={};s.paintedTeamFrame(atlas,0,f,'mil');
 assert.equal(reads.length,2);
 for(let x=1;x<=40;x++)s.cachedUnitSource(atlas,{...f,x,w:256,h:256});
 assert.equal(s.trial.bytes,4*1024*1024);
 assert.equal(s.trial.raw.size,16);
 s.clearTeamFrameCache();
 assert.equal(s.trial.bytes,0);assert.equal(s.trial.raw.size,0);
});

test('overlay distinguishes rounded historical FPS from the latest RAF reciprocal',()=>{
 const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
 const head=ui.slice(0,ui.indexOf(' const teamCounts='));
 const labels=[];
 vm.runInNewContext(head+'}\ndrawPerfOverlay(.25)',{
  mode:'play',perfHud:1,perfFrameIntervalMs:1317.9,perfFps:3.4,
  S:{teamN:4,us:[],bs:[]},perfFlatField:0,perfLayerMode:0,canvasBenchmark:null,canvasBenchSummary:null,
  X:{fillRect(){},strokeRect(){}},tx:text=>labels.push(text)
 });
 assert.match(labels[0],/0\.76 FPS  1317\.9 ms .*smooth 3\.0/);
});

test('read windows retain 16 samples per control across frames and reset between matches',()=>{
 const {sandbox:s,atlas,f}=readTrial('probe');
 for(let i=0;i<36;i++){
  s.next();
  s.readTeamFrameSource(atlas,{...f,w:i<4?20:10});
 }
 s.next();
 const [direct,sync]=s.trial.windows;
 assert.equal(direct.samples.length,16);
 assert.equal(sync.samples.length,16);
 assert.equal(direct.mean.pixels,100);
 assert.equal(direct.mean.fullMs,41);
 assert.equal(sync.mean.fullMs,1);
 assert.ok(Math.abs(sync.mean.syncMs-40.01)<1e-6);
 assert.equal(sync.mean.controlMs,1);
 s.resetUnitReadTest();
 assert.ok(s.trial.windows.every(g=>!g.samples.length&&!g.mean));
});

test('opt-in raw source allocations share the crop budget and reject invalid size overrides',()=>{
 const code=['render-troops','assets'].map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');
 for(const [search,expected] of [['',0],['?sourceMiB=1',0],['?unitRead=probe&sourceMiB=2',0],
  ['?unitRead=reuse',4],['?unitRead=reuse&sourceMiB=0',4],['?unitRead=reuse&sourceMiB=999',4],
  ...[1,2,3,4].map(size=>['?unitRead=reuse&sourceMiB='+size,size])]){
  const context={location:{search},URLSearchParams};
  const result=vm.runInNewContext(code+'\n;[unitSourceLimit(),TROOP_TEXTURE_PIXEL_LIMIT*4]',context);
  assert.equal(result[0],expected*1048576,search);
  assert.equal(result[0]+result[1],24*1048576,search);
 }
});

test('source reuse produces identical RGBA and anchors for four teams in mixed draw order',()=>{
 const source=new Uint8ClampedArray(64*64*4);
 let seed=202692;
 for(let i=0;i<source.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  source[i]=seed>>>24;
 }
 const colors=['#2277ee','#ee3322','#9944cc','#eebb33'];
 for(const trial of ['off','reuse']){
  const output=[];
  const {sandbox:s,reads,atlas}=readTrial(trial,source,output);
  s.teamColor=team=>colors[team];
  s.next();
  for(const team of [2,0,3,1]){
   const art=s.paintedTeamFrame(atlas,team,{x:4,y:8,w:64,h:64,ax:27+team,ay:62},'mil');
   assert.equal(art.f.ax,27+team);
   assert.equal(art.f.ay,62);
   assert.deepEqual(output.shift(),referenceTint(source.slice(),colors[team]));
  }
  assert.equal(reads.length,trial==='reuse'?1:4);
 }
});

test('GPU trial keeps painter order and cache identity, fails closed on loss',()=>{
 const {sandbox:s,reads,atlas,f}=readTrial('gpu');
 s.TEAM_COLORS=['#00ff00','#fe2800'];s.order=[];
 vm.runInContext("TROOP_GL.renderer={palettes:TEAM_COLORS,paint(src,ctx,t){order.push(t);if(order.length===3)throw Error('loss')},dispose(){}}",s);
 const frame=s.next();
 const draw=(t,x=0)=>s.paintedTeamFrame(atlas,t,{...f,x},'mil').img;
 const a=draw(1);draw(0);assert.equal(draw(1),a);
 assert.deepEqual(s.order,[1,0]);assert.equal(reads.length,0);
 draw(1,10);draw(0,10);
 assert.equal(frame.glFrames,2);assert.equal(frame.glFallbacks,2);assert.equal(reads.length,2);
 s.clearTeamFrameCache();
 assert.equal(vm.runInContext('TROOP_GL.state',s),'idle');
 s.perfTestMatch=0;draw(1);assert.equal(reads.length,3);
 assert.equal(frame.glFallbacks,2);
});

test('GPU half-byte corrections are sorted and reproduce the CPU palette',()=>{
 const {sandbox:s}=readTrial('gpu');
 const colors=['#3b82f6','#d9423a','#a855f7','#eab308'];
 const table=s.troopRoundingTable(colors);
 colors.forEach((color,t)=>{
  let last=-1;
  for(const item of table.slice(t*1024,t*1024+1024)){
   if(item===0xffffffff)break;
   const key=item>>>8,r=key>>>16,g=key>>>8&255,b=key&255;
   assert.ok(key>last);last=key;
   const expected=referenceTint(new Uint8ClampedArray([r,g,b,255]),color);
   s.troopPalette(color).forEach((k,i)=>{
    const p=k*(21*r+52*g+27*b),q=Math.floor(p/11000);
    const correction=[0,1,-1][item>>2*i&3];
    const rounded=q+Number(p%11000>5500||(p%11000===5500&&q%2===1));
    assert.equal(Math.min(255,rounded)+correction,expected[i]);
   });
  }
  if(t===2)assert.ok(last>=0);
 });
});

test('bitmap preparation deduplicates roster, falls back per sheet and closes on exit',async()=>{
 const {sandbox:s,f}=readTrial('bitmap');
 s.S={us:[{k:'mil'},{k:'mil'},{k:'arc'}]};
 const img={naturalWidth:10,naturalHeight:10},other={...img};
 let made=0,closed=0;
 const bitmap={width:10,height:10,close(){closed++}};
 s.createImageBitmap=async source=>{made++;if(source===other)throw Error('decode');return bitmap};
 s.sources=[img,other];
 vm.runInContext("artScope.fetching=false;ASSET.atl['painted-motion-mil']={img:sources[0],ok:true};ASSET.atl['painted-motion-arc']={img:sources[1],ok:true}",s);
 assert.equal(s.waitingForBattleBitmaps(),false);
 s.beginBattleBitmaps(s.S);
 assert.equal(s.waitingForBattleBitmaps(),true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(s.waitingForBattleBitmaps(),false);
 assert.equal(made,2);
 assert.deepEqual({...s.bitmapSummary()},{status:'fallback',count:1,total:2,bytes:400});
 const draws=[],ctx={drawImage(src){draws.push(src)}};
 s.drawBattleSource(ctx,img,f);s.drawBattleSource(ctx,other,f);
 assert.equal(draws[0],bitmap);assert.equal(draws[1],other);
 s.mode='title';s.waitingForBattleBitmaps();
 assert.equal(closed,1);assert.equal(s.bitmapSummary(),null);
 s.mode='pause';s.S.us.length=1;
 s.beginBattleBitmaps(s.S);s.waitingForBattleBitmaps();s.closeBattleBitmaps();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(closed,2);
 s.createImageBitmap=undefined;s.beginBattleBitmaps(s.S);
 assert.equal(s.waitingForBattleBitmaps(),false);assert.equal(s.bitmapSummary().status,'fallback');
});

test('real Chrome compares every troop sheet in four team colours',async t=>{
 if(!process.env.GITHUB_ACTIONS&&!process.env.CK_CHROME)return t.skip('Set CK_CHROME to a Chrome executable');
 const {compareBitmapSheets}=await import('./helpers/bitmap-browser.mjs');
 const result=await compareBitmapSheets();
 assert.equal(result.sheets,11);assert.equal(result.comparisons,44);
 assert.equal(result.mismatches,0);
 t.diagnostic(JSON.stringify(result));
});

test('bitmap gate waits for scoped art, times out and retires a late result',async()=>{
 const {sandbox:s}=readTrial('bitmap');
 s.S={us:[{k:'arc'}]};
 let finish,closed=0;
 s.createImageBitmap=()=>new Promise(resolve=>{finish=resolve});
 vm.runInContext("ASSET.atl['painted-motion-arc']={ok:true,img:{naturalWidth:1,naturalHeight:1}}",s);
 s.beginBattleBitmaps(s.S);
 assert.equal(s.waitingForBattleBitmaps(),true);assert.equal(finish,undefined);
 vm.runInContext('artScope.fetching=false',s);
 assert.equal(s.waitingForBattleBitmaps(),true);
 s.performance.now=()=>16000;
 assert.equal(s.waitingForBattleBitmaps(),false);
 finish({width:1,height:1,close(){closed++}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(closed,1);assert.equal(s.bitmapSummary().status,'fallback');
 s.S={us:[]};s.waitingForBattleBitmaps();assert.equal(s.bitmapSummary(),null);
});
