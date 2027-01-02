import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {webpDimensions} from '../scripts/raster-metadata.mjs';
import vm from 'node:vm';
import { headlessGame } from './helpers/headless-game.mjs';

const pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url),'utf8'));
const graphics=JSON.parse(readFileSync(new URL('../docs/graphics-inventory.json',import.meta.url),'utf8'));
const procedural=new Set(graphics.units.filter(x=>!x.paintedBase).map(x=>x.kind));
const proceduralBuildings=new Set(graphics.buildings.filter(x=>!x.paintedBase).map(x=>x.kind));
const {source,sandbox}=headlessGame();
vm.runInNewContext(source+'\n'+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+`
 globalThis.runtimeKinds={units:Object.keys(U),buildings:Object.keys(B)};
 globalThis.artFrame=assetFrame;globalThis.checkMeta=validAtlasMeta;
 globalThis.register=regAtlas;
`,sandbox);

test('every effective unit kind and every sprite-backed building resolves an atlas frame for all teams and states',()=>{
 for(const atlas of pack.atlases){
  const {width,height}=webpDimensions(readFileSync(new URL('../'+atlas.src,import.meta.url)));
  assert.equal(sandbox.checkMeta(atlas.meta,width,height),true,atlas.id);
  sandbox.register(atlas.id,{id:atlas.id},atlas.meta);
 }
 for(const kind of sandbox.runtimeKinds.units)for(let team=0;team<4;team++)for(let state=0;state<4;state++){
  const image=sandbox.artFrame(kind,team,state,0,.21,Math.PI);
  if(kind==='dka'||kind==='bta')assert.equal(image,null,'Defensive shots use the shared projectile renderer');
  else if(procedural.has(kind))assert.equal(image,null,'regional art must use fallback '+kind);
  else assert.ok(image,'Missing painted unit '+kind+'/'+state+'/'+team);
 }
 for(const kind of sandbox.runtimeKinds.buildings)for(let team=0;team<4;team++){
  const image=sandbox.artFrame('bld_'+kind,team,3,0,.21);
  if(proceduralBuildings.has(kind))assert.equal(image,null,'new original buildings use procedural art');
  else assert.ok(image,'Missing building '+kind+'/'+team);
 }
 assert.equal(sandbox.runtimeKinds.units.length,graphics.units.length+5,'all playable kinds plus five defensive attack proxies');
});

test('the gallery and tree use one compact sheet without loading combat poses',()=>{
 const sheet=pack.atlases.find(a=>a.id==='menu-portraits');
 assert.ok(sheet&&sheet.meta.width<=2048&&sheet.meta.height<=2048);
 assert.ok(Object.keys(sheet.meta.anims).every(key=>key.startsWith('menu_')));
 const requests=[],portraits=[],buildingPortraits=[];
 const ctx=vm.createContext({
  X:{drawImage(){},save(){},restore(){},translate(){},scale(){}},
  teamColor:()=> '#467ccd',
  paintUnit:(_,kind)=>portraits.push(kind),
  paintBld:(_,kind)=>buildingPortraits.push(kind),
  drawEliteUniqueUnitMark:(_,kind)=>portraits.push(kind+'_elite'),
  paintedBuildingFrame:()=>null,
  SHIP_ART_FALLBACK:vm.runInContext('SHIP_ART_FALLBACK',sandbox),
  assetFrame(key){
   const clip=sheet.meta.anims[key+'/idle/0'];
   if(!clip)return null;
   requests.push(key);
   return {img:{},f:clip.frames[0]};
  }
 });
 vm.runInContext(readFileSync(new URL('../js/ui-civilizations.js',import.meta.url),'utf8'),ctx);
 for(const u of graphics.units)assert.ok(ctx.menuPortrait(u.kind,0,0,100,100),u.kind);
 assert.deepEqual(portraits.sort(),[],'all base unit portraits resolve from painted assets');
 for(const kind of ['rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry','missionary','rorScout','rorCamel','warChariot','persChariot','rorChariot','rorChariotArcher','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'])assert.ok(requests.includes('menu_'+kind),'dedicated painted portrait '+kind);
 for(const u of graphics.eliteUnits){
  assert.ok(ctx.menuPortrait(u.kind,0,0,100,100,false,true),u.kind);
  assert.equal(requests.at(-1),'menu_'+u.kind+'_elite');
 }
 assert.ok(ctx.menuPortrait('varangian',0,0,100,100,false,true));
 assert.equal(requests.at(-1),'menu_varangian');
 assert.equal(portraits.at(-1),'varangian_elite');
 for(const kind of ['ghulam','caravel','turtle','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus']){
  const before=portraits.length;
  assert.ok(ctx.menuPortrait(kind,0,0,64,64));
  assert.equal(portraits.length,before);
  assert.ok(ctx.menuPortrait(kind,0,0,64,64,false,true));
  assert.equal(requests.at(-1),'menu_'+kind);
  assert.equal(portraits.at(-1),kind+'_elite');
 }
 for(const b of graphics.buildings)assert.ok(ctx.menuPortrait(b.kind,0,0,100,100,true),b.kind);
 assert.deepEqual(buildingPortraits,[],'all building portraits resolve from the compact painted sheet without full atlas loading');
 for(const kind of ['settlement','rorAcademy','rorGovernment'])assert.ok(requests.includes('menu_bld_'+kind));
 // Newly imported art must supersede the special procedural equipment branches.
 for(const kind of procedural){
  const before=portraits.length, loadedAsset=ctx.assetFrame;
  ctx.assetFrame=key=>key==='menu_'+kind?{img:{},f:{x:0,y:0,w:80,h:80}}:null;
  assert.ok(ctx.menuPortrait(kind,0,0,100,100),kind);
  assert.equal(portraits.length,before,'loaded portrait wins '+kind);
  ctx.assetFrame=()=>null;
  assert.ok(ctx.menuPortrait(kind,0,0,100,100),kind);
  assert.equal(portraits.at(-1),kind,'missing portrait keeps original art '+kind);
  ctx.assetFrame=loadedAsset;
 }
 const originalAsset=ctx.assetFrame;ctx.assetFrame=()=>null;
 for(const kind of ['rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry','missionary','rorScout','rorCamel','warChariot','persChariot','rorChariot','rorChariotArcher','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'])assert.equal(ctx.menuPortrait(kind,0,0,100,100),true);
 assert.deepEqual(portraits.slice(-67),['rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry','missionary','rorScout','rorCamel','warChariot','persChariot','rorChariot','rorChariotArcher','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'],'native portraits retain original procedural failure fallback');
 for(const kind of ['settlement','rorAcademy','rorGovernment'])assert.equal(ctx.menuPortrait(kind,0,0,100,100,true),true);
 assert.deepEqual(buildingPortraits,['settlement','rorAcademy','rorGovernment'],'the original fallback remains available while the native sheets are missing');ctx.assetFrame=originalAsset;
 for(const b of ['house','tc'])for(let age=0;age<4;age++){
  assert.ok(ctx.menuPortrait(b,0,0,100,100,true,false,age));
  assert.equal(requests.at(-1),'menu_bld_'+b+'_age_'+age);
 }
});

test('painted raster pack uses bounded base poses and multi-frame motion, valid materials and castle proxies',()=>{
 for(const atlas of pack.atlases){
  assert.equal(atlas.meta.painted,true);assert.match(atlas.src,/\.webp$/);
  for(const [key,animation]of Object.entries(atlas.meta.anims)){
   if(atlas.meta.muleMotion)assert.equal(animation.dirs.length,2,key);
   for(const frames of animation.dirs||[animation.frames])assert.equal(frames.length,(atlas.meta.muleMotion||atlas.meta.environmentMotion||atlas.meta.motion&&!key.includes('/idle/'))?8:1,key);assert.ok(animation.scale>0,key);if(atlas.meta.motion||atlas.meta.environmentMotion)assert.ok(animation.referenceHeight>0,key);if(atlas.meta.environmentMotion){assert.ok(animation.referenceWidth>0,key);assert.equal(atlas.meta.neutral,true)}
  }
 }
 const castle=pack.atlases.find(a=>a.id==='painted-architecture');
 assert.deepEqual(castle.meta.anims['cs/idle/0'].frames,castle.meta.anims['bld_castle/idle/0'].frames);
 assert.deepEqual(webpDimensions(readFileSync(new URL('../'+pack.terrain.src,import.meta.url))),{width:1536,height:1024});
});


test('animated frame lookup indexes registered atlases without rescanning loaded sheets per soldier',()=>{
 const source=readFileSync(new URL('../js/assets.js',import.meta.url),'utf8');
 const ctx=vm.createContext({teamColor:()=> '#2255ee'});
 vm.runInContext(source+`
  globalThis.inspect={register:regAtlas,frame:assetFrame,index:ASSET_ANIM_INDEX,atlas:ASSET.atl};
  let scans=0;
  ASSET.atl=new Proxy(ASSET.atl,{ownKeys(target){scans++;return Reflect.ownKeys(target)}});
  globalThis.scanCount=()=>scans;
 `,ctx);
 const f=(x,ax=2)=>({x,y:2,w:8,h:12,ax,ay:11});
 const m=(x,ax=2)=>({painted:false,anims:{'mil/idle/0':{frames:[f(x,ax)],scale:1}}});
 ctx.inspect.register('first',{name:'first'},m(10));
 ctx.inspect.register('later',{name:'later'},m(20));
 assert.equal(ctx.inspect.index.get('mil/idle/0').length,2);
 const scans=ctx.scanCount();
 for(let i=0;i<500;i++){
  const frame=ctx.inspect.frame('mil',0,0,0,1);
  assert.equal(frame.f.x,10,'first registered matching frame wins');
  assert.equal(frame.img.name,'first');
 }
 assert.equal(ctx.scanCount(),scans,'hot sprite lookups do not enumerate all loaded atlases');
 ctx.inspect.register('first',{name:'new-first'},m(30,7));
 assert.equal(ctx.inspect.frame('mil',0,0,0,1).f.x,30,'reload updates cached frame source and anchor');
 assert.equal(ctx.inspect.frame('mil',0,0,0,1).f.ax,7);
 ctx.inspect.register('first',{name:'unrelated'}, {painted:false,anims:{'arc/idle/0':{frames:[f(4)]}}});
 assert.equal(ctx.inspect.frame('mil',0,0,0,1).f.x,20,'next matching atlas survives replacement');
 assert.equal(ctx.inspect.frame('unknown',0,0,0,1),null,'missing animations retain procedural fallback');
});
test('animation index follows async atlas success, failure, validation and replacement',()=>{
 const source=readFileSync(new URL('../js/assets.js',import.meta.url),'utf8'),images=[];
 class FakeImage{
  constructor(){this.width=this.height=64;images.push(this)}
  set src(value){this.url=value}
 }
 const ctx=vm.createContext({Image:FakeImage,teamColor:()=> '#2255ee'});
 vm.runInContext(source+';globalThis.inspect={load:loadAtlas,frame:assetFrame,index:ASSET_ANIM_INDEX};',ctx);
 const anim=(x)=>({painted:false,anims:{'arc/idle/0':{frames:[{x,y:2,w:8,h:12,ax:4,ay:10}],dur:.1}}});
 ctx.inspect.load('late','first.webp',anim(4));
 assert.equal(ctx.inspect.frame('arc',0,0,0,0),null,'unloaded sprites do not show placeholder pixels');
 images[0].onload();
 assert.equal(ctx.inspect.frame('arc',0,0,0,0).img,images[0]);
 ctx.inspect.load('late','reload.webp',anim(12));
 assert.equal(ctx.inspect.frame('arc',0,0,0,0),null,'old atlas is removed while replacement is pending');
 images[1].onload();
 assert.equal(ctx.inspect.frame('arc',0,0,0,0).img,images[1]);
 ctx.inspect.load('late','missing.webp',anim(25));images[2].onerror();
 assert.equal(ctx.inspect.frame('arc',0,0,0,0),null,'failed replacement never reuses previous image');
 ctx.inspect.load('late','invalid.webp',anim(60));
 images[3].onload();
 assert.equal(ctx.inspect.frame('arc',0,0,0,0),null,'invalid atlas dimensions do not get indexed');
 ctx.inspect.load('late','working.webp',anim(2));images[4].onload();
 assert.equal(ctx.inspect.frame('arc',0,0,0,0).img,images[4],'new valid atlas restores art');
});

test('screen changes retire pending images and select all resolved sides and saved forms',()=>{
 const {source,sandbox}=headlessGame();
 const images=[];
 sandbox.Image=class {
  constructor(){images.push(this)}
  removeAttribute(){this.retired=true}
 };
 sandbox.pack=pack;
 vm.runInNewContext(source+'\n'+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+`
  mode='title';loadAssetPack(pack);
  globalThis.scope=artScope;
  globalThis.change=(next,world)=>{mode=next;S=world;syncArtScope()};
  globalThis.allSides=CIV.map((c,i)=>matchArtKinds({civ:[i]}).has(c.uu));
 `,sandbox);
 const {scope,change}=sandbox;
 const wanted=id=>scope.records.get('painted-'+id).wanted;
 assert.ok(sandbox.allSides.every(Boolean));
 assert.equal(scope.pending,6);
 assert.equal(images.length,4);
 const stale=images[0].onload;
 change('civilizations',null);
 assert.equal(scope.pending,1);
 stale();
 assert.equal(scope.pending,1);
 assert.ok(images[0].retired);
 const world={civ:[0,36,29,39],us:[{k:'ratha'},{k:'kipchak'}]};
 change('play',world);
 for(const id of ['motion-houfnice','motion-footkonnik','motion-camelscout','motion-rathaM',
  'elite-ratha','elite-kipchak','elite-konnik','house-ages','town-centre-ages','building-krepost'])assert.ok(wanted(id),id);
 assert.ok(!wanted('elite-mgd'));
 change('title',world);
 assert.equal(scope.pending,6);
 assert.ok(!wanted('elite-konnik'));
 scope.network=world;
 change('multiplayer',null);
 assert.ok(wanted('elite-konnik'));
});

test('roster preload covers every training menu before and after upgrades in all four ages',()=>{
 const {source,sandbox}=headlessGame();
 vm.runInNewContext(source+'\n'+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+`
  const misses=new Set();
  // Include the alliance grants for Condottieri, Kipchaks and Genitours.
  for(let id=0;id<MEDIEVAL_CIV_COUNT;id++)for(const ally of [0,15,31,43]){
   const civs=[id,ally],kinds=matchArtKinds({civ:civs});
   for(const age of [0,1,2,3])for(const done of [0,1]){
    const tech=new Proxy({},{get(){return done}});
    for(const k of Object.keys(B)){
     const units=trOf({k,t:0},civs,[tech,tech],[age,age],[['self','ally'],['ally','self']]);
     for(const kind of units){
      const key=SHIP_ART_FALLBACK[kind]||(kind==='mercKipchak'?'kipchak':kind);
      if(!kinds.has(key))misses.add([id,ally,age,k,key].join('/'));
     }
    }
   }
  }
  globalThis.missingTrainingArt=[...misses];
 `,sandbox);
 assert.deepEqual([...sandbox.missingTrainingArt],[]);
});
