import {createHash,webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {loadCoreGameSource,coreGameScriptPaths,readBrowserRuntime} from '../scripts/runtime-sources.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const browserSources=new Map(readBrowserRuntime({html}).map(({path,source})=>[path,source]));
const script=name=>{
 const found=browserSources.get('./'+name);
 if(typeof found!=='string')throw Error('Missing browser script in index.html: '+name);
 return found;
};

const config = script('js/config.js');
const state = script('js/state.js');
const mapgen = script('js/mapgen.js');
const audio = script('js/audio.js');
const save = script('js/save.js');
const engineSource = script('engine.js');
const input = script('js/input.js');
const inputSelection=script('js/input-selection.js');
const render = script('js/render.js');
const troops = script('js/render-troops.js');
const resource = script('js/render-resources.js');
const buildings = script('js/render-buildings.js');
const terrain = script('js/render-terrain.js');
const ui = script('js/ui.js');
const uiCommands=script('js/ui-commands.js');
const uiScreens=script('js/ui-screens.js');
const simulation = script('js/simulation.js');
const ai = script('js/ai.js');
const pathfinding = script('js/pathfinding.js');
const kingdom = script('js/kingdom.js');
const campaign = script('js/campaign.js');
const economy = script('js/economy.js');
const formations = script('js/formations.js');
const menus = script('js/menus.js');
const minimap = script('js/minimap.js');
const engine = loadCoreGameSource({includeUI:true,includeAssets:true});
const multiplayer = script('multiplayer.js');
const persistence = script('persistence.js');

test('the game loads its shared stylesheet from the same-origin root', () => {
  assert.match(html, /<link rel="stylesheet" href="\.\/styles\.css">/);
  assert.doesNotMatch(html, /<style>/);
  assert.match(html, /<canvas id="c" tabindex="0" role="application" aria-label="Crown &amp; Kingdoms real-time strategy game\. Use a keyboard and mouse or a game controller to play\."><\/canvas>/);
});

test('the presentation foundation preserves full-screen controller-first canvas rendering', () => {
  assert.match(css, /html,\s*body\s*\{[\s\S]*?overflow:\s*hidden/);
  assert.match(css, /overscroll-behavior:\s*none/);
  assert.match(css, /touch-action:\s*none/);
  assert.match(css, /canvas\s*\{[\s\S]*?width:\s*100%[\s\S]*?height:\s*100%/);
  assert.match(css, /canvas:focus-visible/);
});


test('the sprite atlas manifest is external JSON and loaded without blocking startup', () => {
  const manifest = readFileSync(new URL('../assets/atlas-manifest.json', import.meta.url), 'utf8');
  assert.doesNotThrow(() => JSON.parse(manifest));
  assert.match(engine, /fetch\('\.\/assets\/atlas-manifest\.json'/);
  assert.match(engine, /\.then\(pack=>\{if\(pack&&typeof pack==='object'\)loadAssetPack\(pack\)\}\)/);
  assert.doesNotMatch(html, /id="ck-assets"/);
});


test('the core engine is external and loads before multiplayer integration', () => {
  assert.ok(html.includes('<script src="./js/render.js"></script>'));
  assert.ok(html.includes('<script src="./js/ui.js"></script>'));
  assert.ok(html.indexOf('./js/render.js') < html.indexOf('./js/ui.js'));
  assert.ok(html.indexOf('./js/ui.js') < html.indexOf('./js/ui-commands.js'));
  assert.ok(html.indexOf('./js/ui-commands.js') < html.indexOf('./js/ui-screens.js'));
  assert.ok(html.indexOf('./js/ui-screens.js') < html.indexOf('./js/simulation.js'));
  assert.match(uiScreens,/function drawTitle\(\)/);
  assert.ok(uiCommands.includes('function drawRadial()'));
  assert.ok(ui.includes('function drawPerfOverlay(dt)'));
  assert.ok(ui.includes('const ovr=()=>'));
  assert.ok(ui.includes('function drawOv()'));
  assert.ok(!engineSource.includes('function drawPerfOverlay(dt)'));
  assert.ok(!engineSource.includes('const ovr=()=>'));
  assert.ok(!engineSource.includes('function drawOv()'));
  assert.ok(ui.includes('function treeLines()'));
  assert.ok(ui.includes('function drawTree()'));
  assert.ok(ui.includes('function drawObj()'));
  assert.ok(ui.includes('function drawInfo2()'));
  assert.ok(!engineSource.includes('function treeLines()'));
  assert.ok(html.indexOf('./js/config.js') < html.indexOf('./js/state.js'));
  assert.ok(html.indexOf('./js/state.js') < html.indexOf('./js/mapgen.js'));
  assert.ok(html.indexOf('./js/mapgen.js') < html.indexOf('./js/audio.js'));
  assert.ok(html.indexOf('./js/audio.js') < html.indexOf('./js/save.js'));
  assert.ok(html.indexOf('./js/save.js') < html.indexOf('./js/input.js'));
  assert.ok(html.indexOf('./js/input.js') < html.indexOf('./js/input-selection.js'));
  assert.ok(html.indexOf('./js/input-selection.js') < html.indexOf('./js/render.js'));
  assert.match(inputSelection,/function operateVillagerPriorityWheel\(\)/);
  assert.ok(html.indexOf('./js/input.js') < html.indexOf('./engine.js'));
  assert.ok(html.indexOf('./engine.js') < html.indexOf('./multiplayer.js'));
  assert.ok(engine.length > 200000);
  assert.ok(render.startsWith('/* ===== PAINTED RASTER GRAPHICS'));
  assert.ok(troops.includes('function drawPaintedTroop'));
  assert.ok(html.indexOf('./js/render-troops.js')<html.indexOf('./js/ui.js'));
  assert.ok(terrain.includes('function paintTerrain('));
  assert.ok(html.indexOf('./js/render.js')<html.indexOf('./js/render-terrain.js'));
  assert.ok(/function drawUnit\(u,selectedUnits(?:,screenPosition)?\)/.test(troops));
  assert.ok(render.includes('function drawRelic(q)'));
  assert.ok(terrain.includes('function paintTile(g,x,y,cx,cy)'));
  assert.ok(terrain.includes('function paintTileDetail(g,x,y,cx,cy)'));
  assert.ok(terrain.includes('function drawHill(o)'));
  assert.match(terrain, /Three overlapping rock planes/);
  assert.match(terrain, /Math\.sin\(gt\*4\)/);
  assert.ok(terrain.includes('function terrainChunkDensity()'));
  assert.ok(terrain.includes('function chunkOf(cx,cy,density=terrainChunkDensity())'));
  assert.ok(terrain.includes('function drawChunks('));
  assert.ok(!engineSource.includes('function drawWorld()'));
  assert.ok(!/function drawUnit\(u,selectedUnits(?:,screenPosition)?\)/.test(engineSource));
  assert.ok(!engineSource.includes('function drawRelic(q)'));
  assert.ok(!engineSource.includes('function paintTile(g,x,y,cx,cy)'));
  assert.ok(!engineSource.includes('function paintTileDetail(g,x,y,cx,cy)'));
  assert.ok(!engineSource.includes('function drawHill(o)'));
  assert.ok(!engineSource.includes('function chunkOf(cx,cy)'));
  assert.ok(!engineSource.includes('function drawChunks('));
  assert.ok(html.indexOf('./js/ui.js') < html.indexOf('./engine.js'));
  assert.ok(html.indexOf('./js/render.js') < html.indexOf('./js/simulation.js'));
  assert.ok(html.indexOf('./js/simulation.js') < html.indexOf('./js/pathfinding.js'));
  assert.ok(html.indexOf('./js/simulation.js') < html.indexOf('./js/ai.js'));
  assert.ok(html.indexOf('./js/ai.js') < html.indexOf('./js/pathfinding.js'));
  assert.ok(ai.includes('function aiTeam(t,dt)'));
  assert.ok(!simulation.includes('function aiTeam(t,dt)'));
  assert.ok(html.indexOf('./js/pathfinding.js') < html.indexOf('./js/kingdom.js'));
  assert.ok(pathfinding.includes('function path(u,goal)'));
  assert.ok(pathfinding.includes('function d2(px,py,t)'));
  assert.ok(!engineSource.includes('function path(u,goal)'));
  assert.ok(html.indexOf('./js/simulation.js') < html.indexOf('./js/kingdom.js'));
  assert.ok(html.indexOf('./js/kingdom.js') < html.indexOf('./js/campaign.js'));
  assert.ok(html.indexOf('./js/campaign.js') < html.indexOf('./js/economy.js'));
  assert.ok(html.indexOf('./js/economy.js') < html.indexOf('./js/formations.js'));
  assert.ok(html.indexOf('./js/formations.js') < html.indexOf('./js/menus.js'));
  assert.ok(html.indexOf('./js/menus.js') < html.indexOf('./js/minimap.js'));
  assert.ok(html.indexOf('./js/minimap.js') < html.indexOf('./engine.js'));
  assert.ok(minimap.includes('function mmUp()'));
  assert.ok(minimap.includes('function minimapDraw(r,big)'));
  assert.ok(!engineSource.includes('function minimapDraw(r,big)'));
  assert.ok(html.indexOf('./js/menus.js') < html.indexOf('./engine.js'));
  assert.ok(menus.includes('const SCORE_LIMITS=[600,900,1200,1500,1800]'));
  assert.ok(menus.includes('function setupCtl()'));
  assert.ok(!engineSource.includes('const SCORE_LIMITS='));
  assert.ok(html.indexOf('./js/economy.js') < html.indexOf('./engine.js'));
  assert.ok(economy.includes('function mkTrades()'));
  assert.ok(economy.includes('function trade(t,k,md)'));
  assert.ok(!engineSource.includes('function mkTrades()'));
  assert.ok(html.indexOf('./js/campaign.js') < html.indexOf('./engine.js'));
  assert.ok(campaign.includes('function startScenario(i)'));
  assert.ok(campaign.includes('function cmpTick(dt)'));
  assert.ok(!engineSource.includes('const CAMP=['));
  assert.ok(html.indexOf('./js/kingdom.js') < html.indexOf('./engine.js'));
  assert.ok(kingdom.includes('function createDiplomacy(n,source=null)'));
  assert.ok(kingdom.includes('function sendTribute(from,to,resourceIndex,amount=100)'));
  assert.ok(kingdom.includes('function createVillagerPriority(source=null)'));
  assert.ok(kingdom.includes('function assignAutoVillager(u,force=false)'));
  assert.ok(!engineSource.includes('function createVillagerPriority(source=null)'));
  assert.ok(!engineSource.includes('const DIPLOMACY_STATES='));
  assert.ok(html.indexOf('./js/simulation.js') < html.indexOf('./engine.js'));
  assert.ok(simulation.includes('function step(dt)'));
  assert.ok(!engineSource.includes('function step(dt)'));
  assert.ok(multiplayer.length > 0);
  assert.doesNotMatch(html, /<script>\s*['"]use strict['"]/);
});


test('IndexedDB backs up saved slots without replacing the localStorage compatibility path', () => {
  assert.ok(html.indexOf('./persistence.js') < html.indexOf('./js/config.js'));
  assert.match(persistence, /indexedDB\.open\(DB_NAME, 1\)/);
  assert.match(persistence, /mirrorSave, deleteSave, restoreMissing, clearDeletionMarker/);
  const write=save.indexOf('localStorage.setItem(key,payload)');
  const confirmed=save.indexOf('if(localStorage.getItem(key)!==payload)throw 0;');
  const mirrored=save.indexOf('window.CK_STORAGE.mirrorSave(key,payload)');
  assert.ok(write>=0&&confirmed>write&&mirrored>confirmed,
    'optional IndexedDB backup must run only after a verified synchronous localStorage save');
  assert.match(save,/if\(mirror&&typeof mirror\.catch==='function'\)mirror\.catch\(\(\)=>\{\}\)/,
    'asynchronous backup failure must not replace or reject a valid local checkpoint');
  assert.match(engine, /restoreMissing\(\)\.then\(\(\)=>refreshSlots\(\)\)/);
  assert.match(save, /localStorage\.setItem\(key,payload\)/);
});


test('audio resume attempts cannot create unhandled autoplay-policy rejections', () => {
  assert.match(engine, /AC\.resume\(\)\.catch\(\(\)=>\{\}\)/);
  assert.doesNotMatch(engine, /AC\.resume\(\)(?!\.catch)/);
});


test('offline shell caching stays same-origin and keeps online code updates fresh', () => {
  const serviceWorker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(engine, /navigator\.serviceWorker\.register\('\.\/sw\.js'/);
  assert.match(serviceWorker, /request\.method !== 'GET'/);
  assert.match(serviceWorker, /url\.origin !== self\.location\.origin/);
  assert.match(serviceWorker, /const networkFirst = request\.mode === 'navigate'/);
  assert.match(serviceWorker, /cache\.addAll\(mutable\.map/);
});


function shellRequest(cache,network,path='/engine.js',options={}){
  const origin='https://game.example', self={location:{origin,href:origin+'/sw.js'},addEventListener(name,fn){if(name==='fetch')this.handle=fn}};
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
    self,URL,Response,fetch:network,caches:{open:async()=>cache()}
  });
  let result;
  self.handle({request:{method:'GET',mode:'cors',headers:new Headers(),url:new URL(path,origin).href,...options},
    respondWith(value){result=value}});
  return result;
}

test('cache failure cannot replace a successful network response with stale code or missing art',async()=>{
  const fail=async()=>{throw new Error('storage unavailable')};
  for(const path of ['/engine.js','/assets/sample.webp']){
    for(const open of [fail,()=>({match:fail,put:fail}),()=>({match:async()=>path.endsWith('.js')?new Response('stale'):undefined,put:fail})]){
      const fresh=new Response('fresh');
      Object.defineProperty(fresh,'type',{value:'basic'});
      let calls=0;
      const response=await shellRequest(open,async()=>{calls++;return fresh},path);
      assert.equal(response,fresh);
      assert.equal(calls,1);
      assert.equal(await response.text(),'fresh');
    }
  }
});

test('offline shell recovers navigation, preserves hosting errors and bypasses private requests',async()=>{
  const offline=async()=>{throw new Error('offline')};
  const shell=new Response('shell'),unavailable=new Response('down',{status:503});
  const cache=()=>({match:async key=>key==='./index.html'?shell:undefined});
  assert.equal(await shellRequest(cache,offline,'/?resume',{mode:'navigate'}),shell);
  assert.equal(await shellRequest(()=>({match:async()=>shell}),async()=>unavailable),shell);
  assert.equal(await shellRequest(()=>({match:offline}),async()=>unavailable),unavailable);
  assert.equal((await shellRequest(offline,offline)).type,'error');
  for(const [path,options] of [['/api/multiplayer/room',{}],['/private',{headers:new Headers({Authorization:'test'})}],['/private',{cache:'no-store'}],['/assets/music/song.mp3',{}],['https://remote.example/file',{}],['/save',{method:'POST'}]])
    assert.equal(shellRequest(offline,offline,path,options),undefined);
});

test('cached art avoids the network and a fresh script updates the offline copy',async()=>{
  const old=new Response('old'),fresh=new Response('new');
  let saved;
  const cache=()=>({match:async()=>old,put:async(_,value)=>{saved=value}});
  assert.equal(await shellRequest(cache,async()=>{throw Error('unexpected network')},'/tile.webp'),old);
  assert.equal(await shellRequest(cache,async()=>fresh),fresh);
  assert.equal(await saved.text(),'new');
  assert.equal(await fresh.text(),'new');
});
test('in-game About copy describes the real asset, audio and verification boundaries', () => {
  assert.match(engine, /Painted medieval raster sprites, textured terrain and team-colour heraldry/);
  assert.match(ui, /Spatial effects and environmental ambience accompany the streamed album/);
  assert.match(ui, /The Northerner Diaries – Jeremy Soule/);
  assert.match(audio, /assets\/music\/playlist\.json/);
  assert.match(audio, /albumTick\(\);AUD\.nt=0/);
  assert.doesNotMatch(ui, /ambience and adaptive music/);
  assert.match(engine, /Multiplayer reliability and host-authoritative match state are active development goals/);
  assert.match(engine, /measure Xbox performance and verify multiplayer/);
  assert.doesNotMatch(engine, /All art is drawn in code\. No external assets or network calls/);
});

test('unit equipment rendering reads technology state and exposes researched armour visually', () => {
  assert.match(troops, /function drawUnit\(u,selectedUnits(?:,screenPosition)?\)\{const k=u\.k,d=U\[k\],T=S\.tech\[u\.t\]\|\|\{\}/);
  assert.match(troops, /T\.armI&&INFARM\.has\(k\)/);
  assert.match(troops, /T\.armR&&ARCHARM\.has\(k\)/);
  assert.match(troops, /Blacksmith armour upgrades receive a small battlefield-visible cue/);
});

test('audio voice classification tolerates entities without unit definitions', () => {
  assert.match(audio, /\(U\[k\]&&U\[k\]\.mt\)\|\|\['scout','knight','camel','mgd','cata','mamel','ele','eled'\]\.includes\(k\)\?'cav'/);
});

test('game balance data is separated from runtime code and resize work is debounced', () => {
  assert.match(config, /const U=\{/);
  assert.match(config, /const B=\{/);
  assert.match(config, /const AG=\[/);
  assert.doesNotMatch(engineSource, /const U=\{|const B=\{|const AG=\[/);
  assert.match(engineSource, /clearTimeout\(resizeTimer\);resizeTimer=setTimeout\(rs,80\)/);
});


test('browser foundation source comes from index.html in actual classic-script order',()=>{
 const paths=coreGameScriptPaths(html);
 const headless=coreGameScriptPaths(html,{includeUI:false,includeAssets:false});
 assert.equal(paths.length,headless.length+6,'full core adds UI dispatch, command overlay, menu screens and atlas manager');
 assert.equal(paths[0],'./js/config.js');
 assert.equal(paths.at(-1),'./engine.js');
 assert.ok(paths.includes('./js/assets.js')&&paths.includes('./js/ui.js')&&paths.includes('./js/render-procedural-units.js'));
 assert.equal(paths.indexOf('./js/render-tint-workspace.js'),paths.indexOf('./js/render.js')+1);
 assert.equal(paths.indexOf('./js/render-terrain.js'),paths.indexOf('./js/render-tint-workspace.js')+1);
 assert.equal(paths.indexOf('./js/render-resources.js'),paths.indexOf('./js/render-terrain.js')+1);
 assert.equal(paths.indexOf('./js/render-buildings.js'),paths.indexOf('./js/render-resources.js')+1);
 assert.equal(paths.indexOf('./js/render-procedural-units.js'),paths.indexOf('./js/render-buildings.js')+1);
 assert.equal(paths.indexOf('./js/simulation-logistics.js')+1,paths.indexOf('./js/simulation-resource-routing.js'));
 assert.equal(paths.indexOf('./js/simulation-resource-routing.js')+1,paths.indexOf('./js/simulation-production-queues.js'));
 assert.equal(paths.indexOf('./js/simulation-production-queues.js')+1,paths.indexOf('./js/simulation-research.js'));
 assert.equal(paths.indexOf('./js/simulation-research.js')+1,paths.indexOf('./js/simulation-building-production.js'));
 assert.equal(paths.indexOf('./js/simulation-building-production.js')+1,paths.indexOf('./js/simulation-building-updates.js'));
  assert.equal(paths.indexOf('./js/simulation-building-updates.js')+1,paths.indexOf('./js/simulation.js'));
  assert.equal(paths.indexOf('./js/simulation.js')+1,paths.indexOf('./js/simulation-unit-behaviour.js'));
  assert.equal(paths.indexOf('./js/simulation-unit-behaviour.js')+1,paths.indexOf('./js/simulation-separation.js'));
 assert.ok(paths.indexOf('./js/pathfinding.js')<paths.indexOf('./js/kingdom.js'));
 assert.equal(engine,paths.map(p=>readFileSync(new URL('../'+p.slice(2),import.meta.url),'utf8')).join('\n'));
});

// Run the actual install, activate and fetch handlers with a small digest-verified
// fixture. A second worker shares storage with the active offline worker.
test('interrupted shell updates preserve offline play and retry only unusable art',async()=>{
 const origin='https://game.example/',source=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const key=req=>new URL(req.url||req,origin).href;
 const stores=new Map(),downloads=[];
 let fault='',skips=0,claims=0;
 const caches={
  keys:async()=>[...stores.keys()],has:async name=>stores.has(name),delete:async name=>stores.delete(name),
  async open(name){
   if(!stores.has(name))stores.set(name,new Map());
   const data=stores.get(name);
   return {
    async addAll(requests){for(const req of requests)data.set(key(req),new Response('code '+fault))},
    async put(req,res){
     if(fault==='quota'&&key(req).endsWith('.json'))throw Error('quota');
     data.set(key(req),res);
    },
    async match(req){
     if(fault.startsWith('read')&&key(req).endsWith('same.webp'))throw Error('cache read');
     return data.get(key(req))?.clone();
    }
   };
  }
 };
 const hash=value=>createHash('sha256').update(value).digest('hex');
 function worker(version){
  const files={'./change.webp':hash(version),'./keep.webp':hash('keep'),'./same.webp':hash('same')};
  const revision=hash(JSON.stringify({version:1,files}));
  const events={},self={location:new URL(origin+'sw.js'),addEventListener:(n,fn)=>events[n]=fn,
   skipWaiting(){skips++},clients:{claim(){claims++}}};
  const fetch=async req=>{
   if(fault==='offline')throw Error('offline');
   const path=new URL(key(req)).pathname;
   if(path.endsWith('.json'))return Response.json({version:1,files,revision});
   downloads.push(path);
   if(path==='/change.webp'&&fault==='interrupt')throw Error('connection lost');
   if(path==='/keep.webp')return new Response('keep');
   return new Response(path==='/same.webp'?(fault==='read-corrupt'?'bad':'same'):fault==='corrupt'?'bad':version);
  };
  const script=source.replace(/const ART_REVISION = '[a-f0-9]+';/,"const ART_REVISION = '"+revision+"';")
   .replace(/const CORE_ASSETS = \[[\s\S]*?\];/,"const CORE_ASSETS = ['./index.html','./engine.js','./change.webp','./keep.webp','./same.webp'];");
  runInNewContext(script,{self,caches,fetch,URL,Request,Response,crypto:webcrypto,TextEncoder});
  return (event,path)=>{
   let result;
   events[event]({waitUntil:p=>result=p,respondWith:p=>result=p,
    request:path&&{method:'GET',mode:path.startsWith('/?')?'navigate':'cors',headers:new Headers(),url:key(path)}});
   return result;
  };
 }
 fault='original';
 const active=worker('old');
 await active('install');await active('activate');
 const previous=await caches.keys();
 const candidate=worker('new');
 assert.equal(previous.length,1);
 for(const [failure,reason] of [['interrupt',/connection lost/],['corrupt',/integrity failure/],['quota',/quota/]]){
  fault=failure;downloads.length=0;
  await assert.rejects(candidate('install'),reason);
  assert.deepEqual(downloads,['/change.webp']);
  assert.deepEqual(await caches.keys(),previous);
  assert.deepEqual([skips,claims],[1,1]);
  fault='offline';
  for(const [path,body] of [['/?resume','code original'],['/engine.js','code original'],['/change.webp','old']])
   assert.equal(await (await active('fetch',path)).text(),body);
 }
 fault='read-corrupt';
 await assert.rejects(candidate('install'),/integrity failure/);
 assert.deepEqual(await caches.keys(),previous);
 assert.deepEqual([skips,claims],[1,1]);
 fault='read';downloads.length=0;
 await candidate('install');
 assert.deepEqual(downloads.sort(),['/change.webp','/same.webp']);
 assert.equal(await caches.has(previous[0]),true);
 await candidate('activate');
 assert.deepEqual([skips,claims],[2,2]);
 assert.equal(await caches.has(previous[0]),false);
 fault='offline';
 for(const [path,body] of [['/?resume','code read'],['/engine.js','code read'],['/change.webp','new'],['/same.webp','same'],['/keep.webp','keep']])
  assert.equal(await (await candidate('fetch',path)).text(),body);
});

test('Xbox Edge setup requires direct, fresh input and consumes the confirmation',()=>{
 for(const detection of ['none','adapter','user-agent','uncertain']){
  for(const hardware of [false,true]){
   const nodes={},dialog={
    appendChild(button){this.desktop=button},
    querySelector(key){return nodes[key]??={}},
    addEventListener(name,fn){this[name]=fn},
    showModal(){this.open=true},close(){this.open=false}
   };
   const buttons=[{},{},{}],controller={connected:true,index:0,id:'test',buttons};
   let connected=false,focused=true,frames=0,probes=0;
   const ctx={unitCachePolicy:{xbox:['adapter','user-agent'].includes(detection),detection,offerSetup:detection==='uncertain'},cv:{focus(){}},
    document:{getElementById:()=>dialog,hasFocus:()=>focused,createElement:()=>({addEventListener(name,fn){this[name]=fn}})},
    navigator:{getGamepads:()=>connected?[controller]:[]},
    battleRenderer(){probes++;return hardware?'hardware · Xbox':'unconfirmed'},
    mode:'title',recordGameFailure(e){throw e},prev:[],BM:{},pad:null,requestAnimationFrame(){},advance(){frames++}};
   runInNewContext([
    input.slice(input.indexOf('let padNeedsNeutral='),input.indexOf('const ax=')),
    input.slice(input.indexOf('function quarantineGamepadInput()'),input.indexOf('// Edge may hide')),
    engineSource.slice(engineSource.indexOf('function frame2(now)'),engineSource.indexOf("if(typeof battleReportView==='function'",engineSource.indexOf('function frame2(now)')))+'advance();}',
    engineSource.slice(engineSource.indexOf('function frame(now)'),engineSource.indexOf('let lastAutoSaveAt=')),
    engineSource.slice(engineSource.indexOf('function openXboxSetup()'),engineSource.indexOf('let xboxSetup=openXboxSetup();')+'let xboxSetup=openXboxSetup();'.length)
   ].join('\n'),ctx);
   ctx.frame(0);
   assert.equal(probes,detection==='user-agent'?1:0);
   if(detection==='none'){assert.equal(frames,1);assert.ok(!dialog.open);continue}
   assert.equal(!!dialog.desktop,detection==='uncertain');
   if(detection==='uncertain'&&hardware){
    assert.equal(dialog.desktop.textContent,'Continue on PC');
    dialog.desktop.click();
    ctx.frame(1);
    assert.equal(dialog.open,false);
    assert.equal(frames,1);
    continue;
   }
   const auto=detection==='adapter'||hardware;
   assert.equal(!!nodes['#ck-setup-graphics']?.hidden,auto);
   let prevented=false;
   dialog.cancel({preventDefault(){prevented=true}});
   assert.ok(prevented);
   connected=true;
   buttons[0].pressed=true;
   ctx.frame(1);
   buttons[0].pressed=false;
   ctx.frame(2);
   connected=false;
   ctx.frame(3);
   connected=true;
   ctx.frame(4);
   focused=false;
   buttons[0].pressed=true;
   ctx.frame(5);
   assert.equal(frames,0);
   assert.ok(dialog.open);
   focused=true;
   ctx.document.hidden=true;
   buttons[2].pressed=true;
   ctx.frame(5.5);
   assert.ok(dialog.open);
   assert.equal(frames,0);
   ctx.document.hidden=false;
   buttons[2].pressed=false;
   buttons[0].pressed=false;
   ctx.frame(6);
   buttons[0].pressed=true;
   ctx.frame(7);
   if(!auto){
    assert.ok(dialog.open);
    assert.match(nodes['#ck-setup-help'].textContent,/Controller input received/);
    buttons[0].pressed=false;
    buttons[2].pressed=true;
    ctx.frame(8);
   }
   assert.equal(dialog.open,false);
   assert.equal(frames,0);
   ctx.readPad();
   assert.ok(!ctx.E.some(Boolean));
   ctx.frame(9);
   assert.equal(frames,1);
  }
 }
 assert.match(engineSource,/addEventListener\('keydown',e=>\{\s*if\(xboxSetup\)return/);
 for(const label of ['Use game controls','Hardware Acceleration','Use graphics acceleration when available','System and performance','Most searched'])
  assert.ok(html.includes(label));
});
