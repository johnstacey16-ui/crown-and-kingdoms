import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame,graphicsSurfaceLifetimeSource} from './helpers/headless-game.mjs';

const code=readFileSync(new URL('../js/render-troops.js',import.meta.url),'utf8');
const beg=code.indexOf('const TROOP_TEXTURE_PIXEL_LIMIT='),end=code.indexOf('function drawPaintedTroop(',beg);
assert.ok(beg>=0&&end>beg,'the original production cache and troop painter are present');
const production=code.slice(beg,end);

function scene(){
 const crops=[],contexts=[],calls=[],prepares=[];let fail=false;
 const X={save(){calls.push(['save'])},restore(){calls.push(['restore'])},
  translate(...a){calls.push(['translate',...a])},
  scale(...a){calls.push(['scale',...a])},
  rotate(...a){calls.push(['rotate',...a])},
  drawImage(...a){calls.push(['draw',...a])}};
 const context={document:{createElement(kind){
  assert.equal(kind,'canvas');
  const canvas={width:0,height:0,events:{},addEventListener(name,fn){this.events[name]=fn},getContext(type){
   assert.equal(type,'2d');
   if(fail)return null;
   const context={translate(...a){prepares.push(['translate',...a])},scale(...a){prepares.push(['scale',...a])},drawImage(...a){crops.push(a);prepares.push(['crop',...a])}};contexts.push(context);return context;
  }};
  return canvas;
 }}};
 const fn=vm.runInNewContext(graphicsSurfaceLifetimeSource()+production+'\n({troopFrameTexture,TROOP_TEXTURE_LRU,TROOP_TEXTURE_PIXEL_LIMIT,beginGraphicsSurfaceUse,endGraphicsSurfaceUse,pixels:()=>troopTexturePixels,lifetime:GRAPHICS_SURFACE_LIFETIME})',context);
 return {...fn,X,calls,crops,contexts,prepares,sandbox:context,setFail(v){fail=v}};
}
test('failed native and existing half-resolution crop creation rolls back cache ownership and pixels',()=>{
 for(const ratio of[1,.5])for(const phase of['null','context','before','draw','after','register']){
  const s=scene(),create=s.sandbox.document.createElement,art={img:{},f:{x:2,y:3,w:120,h:130,ax:60,ay:125}};
  const healthy=s.troopFrameTexture(art,false,ratio),pixels=s.pixels(),bad={...art,img:{}};let rejected;
  s.sandbox.document.createElement=()=>{
   const cv={width:0,height:0,lost:phase==='before',events:{},addEventListener(n,fn){this.events[n]=fn;if(phase==='register')throw Error('listener failed')}};
   const ctx={isContextLost:()=>cv.lost,drawImage(){if(phase==='draw')throw Error('copy failed');if(phase==='after')cv.lost=true}};
   cv.getContext=()=>{if(phase==='context')throw Error('context failed');return phase==='null'?null:ctx};rejected=cv;return cv;
  };
  s.beginGraphicsSurfaceUse();s.beginGraphicsSurfaceUse();assert.equal(s.troopFrameTexture(bad,false,ratio),null);
  assert.equal(s.TROOP_TEXTURE_LRU.size,1);assert.equal(s.pixels(),pixels);assert.equal(rejected.width,120*ratio);
  s.endGraphicsSurfaceUse();assert.equal(rejected.width,120*ratio);s.endGraphicsSurfaceUse();assert.equal(rejected.width,1);assert.equal(healthy.width,120*ratio);
  s.sandbox.document.createElement=create;const next=s.troopFrameTexture(bad,false,ratio);assert.ok(next);
  rejected.events.contextlost?.();assert.equal(s.TROOP_TEXTURE_LRU.size,2);assert.equal(s.pixels(),pixels*2);
 }
});
test('unit animated frames use one exact 1:1 crop each and reuse it for identical soldiers',()=>{
 const s=scene(),img={},f={x:15,y:26,w:230,h:246,ax:75,ay:240},art={img,f};
 const first=s.troopFrameTexture(art);
 assert.equal(first.width,230);assert.equal(first.height,246);
 assert.equal(s.troopFrameTexture(art),first);
 assert.equal(s.crops.length,1,'one atlas sample rather than one sample per soldier');
 assert.deepEqual(s.crops[0].slice(1),[15,26,230,246,0,0,230,246]);
 assert.equal(s.TROOP_TEXTURE_LRU.size,1);
 assert.notEqual(s.troopFrameTexture({img,f:{...f,x:50}}),first,'next movement frame receives its own crop');
 assert.notEqual(s.troopFrameTexture({img:{},f}),first,'team image or new atlas invalidates old cache');
});
test('lost troop crops retire at the batch boundary and late events cannot remove their replacement',()=>{
 const s=scene(),art={img:{},f:{x:1,y:2,w:120,h:130,ax:60,ay:125}};
 s.beginGraphicsSurfaceUse();const first=s.troopFrameTexture(art);first.events.contextlost();
 assert.equal(first.width,120);assert.equal(s.TROOP_TEXTURE_LRU.size,0);
 const next=s.troopFrameTexture(art);first.events.contextlost();assert.equal(s.TROOP_TEXTURE_LRU.size,1);
 assert.notEqual(next,first);s.endGraphicsSurfaceUse();assert.equal(first.width,1);assert.equal(next.width,120);
 assert.equal(s.lifetime.pending.size,0);
});

test('left-facing painted frames reuse a bounded baked reflection while forward native frames stay zero-copy',()=>{
 const s=scene(),img={},f={x:15,y:26,w:230,h:246,ax:75,ay:240},art={img,f};
 const normal=s.troopFrameTexture(art),flipped=s.troopFrameTexture(art,true);
 assert.notEqual(normal,flipped);
 assert.equal(s.troopFrameTexture(art,true),flipped);
 assert.equal(s.TROOP_TEXTURE_LRU.size,2);
 assert.equal(s.crops.length,2);
 assert.deepEqual(s.prepares.map(x=>x[0]),['crop','translate','scale','crop']);
 const native={width:230,height:246,paintedSourceFrame:{x:15,y:26,w:230,h:246}},nf={...f,x:0,y:0};
 assert.equal(s.troopFrameTexture({img:native,f:nf}),native,'forward tint remains zero-copy');
 const reflected=s.troopFrameTexture({img:native,f:nf},true);
 assert.notEqual(reflected,native);assert.equal(s.troopFrameTexture({img:native,f:nf},true),reflected);
 assert.equal(s.pixels(),3*230*246,'both facings count against the same crop budget');
});
test('mirrored high-quality motion draws a baked source at the original foot anchor, with a safe fallback',()=>{
 const start=code.indexOf('function drawPaintedTroop('),end=code.indexOf('/* In-match troop drawing and researched equipment cues. */',start);
 assert.ok(start>=0&&end>start);
 const crops=[],frame={width:120,height:170},art={img:{},f:{x:18,y:19,w:120,h:170,ax:38,ay:165},animated:true,referenceHeight:170};
 const stage={troopFrameTexture:(_art,flip)=>flip?frame:frame,PAINT_SECONDARY:{},paintedSecondaryPose:()=>null,Math,Number};
 const painter=vm.runInNewContext(code.slice(start,end)+'\n;drawPaintedTroop;',stage);
 const transforms=[];
 const direct={imageSmoothingEnabled:true,imageSmoothingQuality:'high',drawImage(...a){crops.push(a)},
  save(){transforms.push('save')},restore(){transforms.push('restore')},
  translate(...a){transforms.push(['translate',...a])},scale(...a){transforms.push(['scale',...a])}};
 painter(direct,art,200,320,.5,1,7,true,'mil');
 assert.equal(crops.length,1);
 assert.equal(crops[0][0],frame);
 assert.deepEqual(crops[0].slice(1),[159,237.5,60,85]);
 assert.deepEqual(transforms,[]);
 const ops=[];
 stage.troopFrameTexture=()=>null;
 const fallback=vm.runInNewContext(code.slice(start,end)+'\n;drawPaintedTroop;',stage);
 const canvas={imageSmoothingEnabled:true,imageSmoothingQuality:'high',
  save(){ops.push('save')},restore(){ops.push('restore')},translate(...a){ops.push(['translate',...a])},
  scale(...a){ops.push(['scale',...a])},drawImage(...a){ops.push(['draw',...a])}};
 fallback(canvas,art,200,320,.5,1,7,true,'mil');
 assert.equal(ops[0],'save');assert.equal(ops.at(-1),'restore');
 assert.ok(ops.some(a=>Array.isArray(a)&&a[0]==='scale'&&a[1]===-1));
 assert.deepEqual(ops.find(a=>Array.isArray(a)&&a[0]==='draw').slice(2),[18,19,120,170,-19,-82.5,60,85]);
});
test('cache stays within its global original RGBA pixel budget and evicts least-recent frames',()=>{
 const s=scene(),img={},f={x:0,y:0,w:300,h:300};
 const first=s.troopFrameTexture({img,f});
 for(let i=1;i<110;i++)s.troopFrameTexture({img,f:{...f,x:i*300}});
 assert.ok(s.TROOP_TEXTURE_LRU.size<=160);
 const retained=[...s.TROOP_TEXTURE_LRU.values()].reduce((n,frame)=>n+frame.width*frame.height,0);
 assert.ok(retained<=s.TROOP_TEXTURE_PIXEL_LIMIT);
 assert.ok(![...s.TROOP_TEXTURE_LRU.values()].includes(first),'oldest cached sprite frame is evicted');
 assert.ok(s.troopFrameTexture({img,f}), 'evicted frame is regenerated on demand');
});
test('on canvas allocation failure, the existing atlas source can still render',()=>{
 const s=scene();s.setFail(true);
 assert.equal(s.troopFrameTexture({img:{},f:{x:1,y:2,w:30,h:50}}),null);
 assert.equal(s.TROOP_TEXTURE_LRU.size,0);
});
test('painted troop painter retains original source dimensions, flip, anchor and animation',()=>{
 const painterBeg=code.indexOf('function drawPaintedTroop('),painterEnd=code.indexOf('/* In-match troop drawing and researched equipment cues. */',painterBeg);
 assert.ok(painterEnd>painterBeg);
 const calls=[];const img={},f={x:20,y:30,w:120,h:170,ax:60,ay:166};
 const productionPainter=code.slice(painterBeg,painterEnd);
 const functionSrc=productionPainter+'\ndrawPaintedTroop';
 const stage={troopFrameTexture:()=>({width:120,height:170}),PAINT_SECONDARY:{},paintedSecondaryPose:()=>null,
  Math,Number};
 const draw=vm.runInNewContext(functionSrc,stage);
 const g={save(){calls.push('save')},restore(){calls.push('restore')},
  translate(...a){calls.push(['translate',...a])},
  scale(...a){calls.push(['scale',...a])},
  rotate(...a){calls.push(['rotate',...a])},
  drawImage(...a){calls.push(['draw',...a])}};
 draw(g,{img,f,animated:true,referenceHeight:170},100,200,.5,1,1,false,'mil');
 assert.equal(calls[0],'save');
 assert.deepEqual(calls.filter(x=>Array.isArray(x)&&x[0]==='translate')[0],['translate',100,200]);
 const rect=calls.find(x=>Array.isArray(x)&&x[0]==='draw');
 assert.deepEqual(rect.slice(2),[-30,-83,60,85],'original frame anchor and dimensions retained');
 assert.equal(calls.at(-1),'restore');
 // The first draw opts the mock context into high-quality sampling. Switch it
 // off to exercise the original transform-safe mirrored fallback explicitly.
 calls.length=0;g.imageSmoothingEnabled=false;
 draw(g,{img,f,animated:true,referenceHeight:170},100,200,.5,1,1,true,'mil');
 assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='scale'&&x[1]===-1),'face mirroring preserved');
});
test('production unit renderer remains atlas-first, with procedural fallback and model-free cropping',()=>{
 assert.match(code,/af=ASSET\.n&&!pose\.packed&&!rankedHull&&!jianBroken\?unitAssetFrame\(k,u\.t,pose/);
 assert.match(code,/c=af\?null:spr\(/);
 assert.match(code,/const frame=troopFrameTexture\(art,false,lod\)/);
 assert.match(code,/else g\.drawImage\(art\.img,f\.x,f\.y,f\.w,f\.h/);
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.evalGame=code=>eval(code);',sandbox);
 const run=sandbox.evalGame;
 run('start()');
 const before=run('JSON.stringify({us:S.us.map(u=>[u.id,u.k,u.x,u.y,u.hp]),s:S.t})');
 run('const u=S.us[0];if(u){unitVisualPose(u,S.t);}');
 assert.equal(run('JSON.stringify({us:S.us.map(u=>[u.id,u.k,u.x,u.y,u.hp]),s:S.t})'),before);
});


test('an already prepared native tint frame draws directly without a redundant texture copy',()=>{
 const s=scene(),img={width:230,height:246,paintedSourceFrame:{x:15,y:26,w:230,h:246}},f={x:0,y:0,w:230,h:246,ax:75,ay:240};
 assert.equal(s.troopFrameTexture({img,f}),img);assert.equal(s.crops.length,0);assert.equal(s.TROOP_TEXTURE_LRU.size,0);
 assert.notEqual(s.troopFrameTexture({img,f:{...f,w:229}}),img,'a different source rectangle still follows the ordinary crop path');
});

test('painted troop art, its pixel budget and unit dispatcher have exactly one offline runtime owner',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const render=readFileSync(new URL('../js/render.js',import.meta.url),'utf8');
 assert.ok(html.indexOf('./js/render-procedural-units.js')<html.indexOf('./js/render-troops.js'));
 assert.ok(html.indexOf('./js/render-troops.js')<html.indexOf('./js/ui.js'));
 assert.ok(sw.includes("'./js/render-troops.js'"));
 for(const marker of ['function unitVisualPose(','function paintedSecondaryPose(','function troopFrameTexture(','function drawPaintedTroop(','function drawUnit(','const TROOP_TEXTURE_PIXEL_LIMIT=']){
  assert.ok(code.includes(marker),'troop module owns '+marker);
  assert.ok(!render.includes(marker),'world renderer does not duplicate '+marker);
 }
 assert.ok(render.includes('function drawWorld()'),'original world sort remains in place');
});

test('native high-quality forward-facing motion frames render at identical absolute coordinates without canvas transforms',()=>{
 const start=code.indexOf('function drawPaintedTroop('),end=code.indexOf('/* In-match troop drawing and researched equipment cues. */',start);
 assert.ok(start>=0&&end>start);
 const frame={width:120,height:170},calls=[];
 const g={imageSmoothingEnabled:true,imageSmoothingQuality:'high',
  save(){throw Error('no unnecessary canvas save')},restore(){throw Error('no unnecessary canvas restore')},
  translate(){throw Error('no unnecessary translate')},scale(){throw Error('no unnecessary scale')},
  drawImage(...args){calls.push(args)}};
 const stage={troopFrameTexture:()=>frame,PAINT_SECONDARY:{},paintedSecondaryPose:()=>null,Math,Number};
 const painter=vm.runInNewContext(code.slice(start,end)+'\n;drawPaintedTroop;',stage);
 const f={x:18,y:19,w:120,h:170,ax:60,ay:165};
 painter(g,{img:{},f,animated:true,referenceHeight:170},200,320,.5,1,7,false,'mil');
 assert.equal(calls.length,1);
 assert.equal(calls[0][0],frame);
 assert.deepEqual(calls[0].slice(1),[170,237.5,60,85],
  'cached motion texture retains its original anchor, draw position and rendered dimensions');
 painter(g,{img:{},f,animated:true,referenceHeight:170},200,320,.5,0,7,false,'mil');
 assert.deepEqual(calls[1].slice(1),[170,237.5,60,85]);
});
test('unprepared frames still use exact original atlas crops on the high-quality direct path',()=>{
 const start=code.indexOf('function drawPaintedTroop('),end=code.indexOf('/* In-match troop drawing and researched equipment cues. */',start);
 const calls=[],stage={troopFrameTexture:()=>null,PAINT_SECONDARY:{},paintedSecondaryPose:()=>null,Math,Number};
 const painter=vm.runInNewContext(code.slice(start,end)+'\n;drawPaintedTroop;',stage);
 const g={imageSmoothingEnabled:true,imageSmoothingQuality:'high',drawImage(...args){calls.push(args)},
 save(){throw Error('unexpected transform')},restore(){throw Error('unexpected transform')},
 translate(){throw Error('unexpected transform')},scale(){throw Error('unexpected transform')}};
 const img={},f={x:12,y:26,w:80,h:96,ax:38,ay:93};
 painter(g,{img,f,animated:true,referenceHeight:96},100,200,1,0,0,false,'mil');
 assert.deepEqual(calls[0],[img,12,26,80,96,62,107,80,96]);
});
test('Xbox performance HUD reports bounded team tint and original-size troop frame reuse',()=>{
 const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
 assert.match(ui,/TEAM_FRAME_CACHE\.hits/);
 assert.match(ui,/TEAM_FRAME_CACHE\.creations/);
 assert.match(ui,/TEAM_FRAME_CACHE\.evictions/);
 assert.match(ui,/TEAM_FRAME_CACHE\.pixels\*4\/1048576/);
 assert.match(ui,/TROOP_TEXTURE_LRU\.size/);
 assert.match(code,/g\.imageSmoothingQuality==='high'/);
});

test('Xbox diagnostic unit pass separates original sprites from ground markings',()=>{
 const code=readFileSync(new URL('../js/render-troops.js',import.meta.url),'utf8');
 const from=code.indexOf('function drawUnitGround('),to=code.indexOf('function drawUnit(',from);
 assert.ok(from>=0&&to>from);
 const calls=[],texture={painted:true,animated:true,sc:1,f:{x:0,y:0,w:20,h:30,ax:10,ay:29},img:{}};
 const context=vm.createContext({
  S:{t:0,sel:[],tech:[{}]},U:{mil:{r:6,sh:false}},zm:1,gt:10,gq:0,ASSET:{n:1},
  X:new Proxy({imageSmoothingEnabled:true,imageSmoothingQuality:'high'},{
   get(o,k){if(k in o)return o[k];return (...a)=>{calls.push([k,...a])}},
   set(o,k,v){o[k]=v;return true}}),
  USZ:()=>[20,30],unitVisualPose:()=>({heading:0,state:0,phase:0,time:0}),
  unitAssetFrame:()=>texture,eliteUniqueUnitUpgrade:()=>null,drawPaintedTroop:()=>calls.push(['sprite']),
  mhp:()=>100,bar:()=>calls.push(['bar']),Math,Number
 });
 vm.runInContext('let perfUnitPass=0;'+code.slice(from)+';globalThis.paint=drawUnit;globalThis.setPass=p=>{perfUnitPass=p}',context);
 const unit={k:'mil',t:0,hp:100,x:10,y:12,hit:-99};
 const results=[];
 for(const pass of [0,1,2,3,0]){
  calls.length=0;context.setPass(pass);context.paint(unit,new Set([unit]),[80,100]);
  results.push(calls.map(x=>x[0]));
 }
 assert.ok(results[0].includes('ellipse')&&results[0].includes('sprite'),'full unit has both ground and art');
 assert.ok(results[1].includes('sprite')&&!results[1].includes('ellipse'),'sprite isolation skips ground');
 assert.ok(results[2].includes('ellipse')&&!results[2].includes('sprite'),'ground isolation never paints a sprite');
 assert.deepEqual(results[3],[],'no-paint pass performs no canvas commands');
 assert.deepEqual(results[4],results[0],'the original full draw is unchanged after the diagnostic');
});

test('far-zoom original painted troop frames are cached at half source pixels, native unchanged',()=>{
 const s=scene(),img={width:220,height:240,paintedSourceFrame:{x:10,y:20,w:220,h:240}};
 const art={img,f:{x:0,y:0,w:220,h:240,ax:60,ay:230}};
 assert.equal(s.troopFrameTexture(art),img);
 const half=s.troopFrameTexture(art,false,.5);
 assert.equal(half.width,110);assert.equal(half.height,120);
 assert.equal(s.troopFrameTexture(art,false,.5),half);
 const reverse=s.troopFrameTexture(art,true,.5);assert.notEqual(reverse,half);
 assert.equal(s.troopFrameTexture(art,true,.5),reverse);
 assert.deepEqual(s.crops[0].slice(1),[0,0,220,240,0,0,110,120]);
 assert.deepEqual(s.prepares.map(x=>x[0]),['crop','translate','scale','crop']);
 assert.equal(s.TROOP_TEXTURE_LRU.size,2);
});
test('far-zoom troop source changes but displayed size and foot anchor stay identical',()=>{
 const start=code.indexOf('function drawPaintedTroop('),end=code.indexOf('/* In-match troop drawing and researched equipment cues. */',start);
 const samples=[],calls=[],stage={DPR:1,zm:.8,PAINT_SECONDARY:{},paintedSecondaryPose:()=>null,Math,Number,
 troopFrameTexture:(a,m,l)=>{samples.push(l);return {width:100,height:120}}};
 const painter=vm.runInNewContext(code.slice(start,end)+'\n;drawPaintedTroop;',stage);
 const art={img:{},f:{x:0,y:0,w:200,h:240,ax:60,ay:230},animated:true,referenceHeight:240};
 const g={imageSmoothingEnabled:true,imageSmoothingQuality:'high',drawImage(...x){calls.push(x)}};
 painter(g,art,320,280,.25,1,0,false,'mil');
 assert.equal(samples[0],.5);assert.deepEqual(calls[0].slice(1),[305,222.5,50,60]);
 stage.zm=2;calls.length=0;painter(g,art,320,280,.25,1,0,false,'mil');
 assert.equal(samples[1],1);assert.deepEqual(calls[0].slice(1),[305,222.5,50,60]);
});

test('cached troop frames reuse the acquired context, but recover from individual context loss',()=>{
 const s=scene(),art={img:{},f:{x:20,y:30,w:190,h:210}};
 const first=s.troopFrameTexture(art),acquired=s.contexts.length;
 for(let i=0;i<50;i++)assert.equal(s.troopFrameTexture(art),first);
 assert.equal(s.contexts.length,acquired,'no repeated Canvas2D context acquisitions for each soldier');
 s.contexts[0].isContextLost=()=>true;
 const next=s.troopFrameTexture(art);
 assert.notEqual(next,first,'a lost texture is rebuilt rather than reused as a blank sprite');
 assert.equal(s.TROOP_TEXTURE_LRU.size,1);
 assert.equal(s.contexts.length,acquired+1);
});
