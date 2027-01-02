import {EXPECTED_ATLASES,EXPECTED_STATIC_ATLASES} from '../helpers/atlas-count.mjs';
import {checkAudioScheduling} from './audio-scheduling.mjs';
import {checkProjectileArtwork} from './projectile-art.mjs';
import {checkBuildingAgeDetails} from './building-age-details.mjs';
import {checkBuildingDamage} from './building-damage-art.mjs';
import {checkBuildingConstruction} from './building-construction-art.mjs';
import {checkFrameTints, checkTintFailurePolicy, checkSpriteWarmup, checkSurfaceLifetime, checkRosterTintWarmup, checkNextTintPrediction, checkScopedTintOverflow} from './frame-tints.mjs';
import {checkTownCentreAges} from './town-centre-ages.mjs';
import {checkHouseAges} from './house-ages.mjs';
import {checkEliteArtwork} from './elite-art.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { createApplication } from '../../server/app.mjs';
import { checkArtCacheUpgrade } from './art-cache-upgrade.mjs';
import { checkMapTerrainCache, checkNavalTerrainCache } from './map-terrain-cache.mjs';
import { checkSiegeMotion } from './siege-motion.mjs';
import { checkCivicMotion } from './civic-motion.mjs';
import { checkHorseMotion } from './horse-motion.mjs';
import { checkCamelMotion } from './camel-motion.mjs';
import { checkGunMotion } from './gun-motion.mjs';
import { checkLightMotion } from './light-motion.mjs';
import { checkQueuedMotion } from './queued-motion.mjs';
import { checkRangedMotion } from './ranged-motion.mjs';
import { checkPaintedWildlife } from './painted-wildlife.mjs';
import { checkPaintedFishtraps } from './painted-fishtraps.mjs';
import { checkPaintedEnvironment } from './painted-environment.mjs';
import { checkScarceResources } from './scarce-resources.mjs';
import { checkPaintedResources } from './painted-resources.mjs';
import { checkTerrainBlending } from './terrain-blending.mjs';
import { checkTerrainViewport, checkTerrainRetirement, checkGraphicsRecovery, checkFogMask } from './terrain-viewport.mjs';
import { checkCampaignNavies } from './campaign-navies.mjs';

const output='artifacts/battlefield-art';
await mkdir(output,{recursive:true});
const application=createApplication();
let staleManifest=false;
const server=createServer((req,res)=>{
 if(staleManifest&&req.url.startsWith('/assets/atlas-manifest.json')){
  staleManifest=false;
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=31536000'});
  res.end('{"atlases":[]}');return;
 }
 application.emit('request',req,res);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CK_BROWSER_EXECUTABLE?{executablePath:process.env.CK_BROWSER_EXECUTABLE,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader']}:{} )});
const errors=[];
async function scene(page,expectArt=true){
 await page.goto(origin,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof CK_UNIT_MAP!=='undefined'&&typeof ASSET!=='undefined');
 if(expectArt){await page.evaluate(()=>{ASSET.auditAll=true;syncArtScope()});
 await page.waitForFunction(count=>ASSET.n===count&&PAINT.terrain,EXPECTED_ATLASES);}
 return page.evaluate(()=>{
  ui=1;rs();setZoom(1.2); // Compare painted detail at the original reference scale.
  seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;vm=0;startAge=2;startArmy=0;startRes=3;
  start();snd=mus=0;mode='title';S.humanTeams=[0,1];S.us=[];S.bs=[];S.nodes=[];S.rel=[];
  S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(0);S.t=.05;
  const tc=addB(0,'tc',20,20,true),mill=addB(0,'mill',26,21,true);
  const barracks=addB(0,'bar',23,27,false);barracks.pr=B.bar.bt*.5;
  const enemy=addB(1,'tc',34,25,true);enemy.hp=enemy.mh*.35;
  addB(0,'outpost',29,26,true);
  const worker=addU(0,'vil',23.5,24.5);worker.o='g';
  const soldier=addU(0,'mil',25.5,25.5);soldier.p=[[26.5,25.5]];
  addU(0,'knight',27.5,24.5);addU(0,'cart',24.5,26.5);addU(0,'conq',28.5,23.5);addB(0,'palisade',25,31,true);
  const foe=addU(1,'arc',31.5,26.5);foe.o='a';foe.cd=.2;
  for(const [i,k]of ['huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar'].entries())for(let team=0;team<2;team++){
   const warrior=addU(team,k,26+i*1.5,28+team*1.5);warrior.o='a';warrior.cd=U[k].cd*.8;warrior.tg={x:team?24:34,y:28};
  }
  const hidden=addU(1,'scout',62.5,62.5);
  for(let x=17;x<23;x++)for(let y=29;y<32;y++)addN('w',x,y,100,0);
  addN('g',26,29,100,0);addN('s',27,30,100,0);addN('f',25,30,100,0);addN('f',28,29,100,0).an=1;addN('f',28,36,100,0).fi=1;S.rel=[{x:29,y:28,rl:1}];
  Object.assign(addN('f',30,36,900,0),{fi:1,trap:1});
  for(let y=34;y<41;y++)for(let x=24;x<43;x++)S.wt[y*W+x]=1;
  addU(0,'trn',29.5,35.5);addU(0,'cog',31.5,35.5);addU(1,'gal',34.5,36.5);
  const host=document.createElement('main');
  host.style.cssText='position:fixed;inset:0;z-index:10000;background:#09141d;color:#eadfc2;font:16px system-ui;display:flex;align-items:center;flex-direction:column;overflow:auto';
  const title=document.createElement('h1');title.textContent='Crown & Kingdoms — painted medieval battlefield';title.style.fontSize='22px';
  const canvas=document.createElement('canvas');canvas.id='battlefield-art';
  const description=document.createElement('p');description.style.maxWidth='680px';
  host.append(title,canvas,description);document.body.append(host);
  const context=canvas.getContext('2d'),original=context.drawImage.bind(context);
  window.artDraws=[];
  context.drawImage=(...args)=>{artDraws.push({painted:args[0].paintedAtlas,team:args[0].paintedTeam,src:args[0].src,frame:args[0].paintedSourceFrame,x:args[1],y:args[2],w:args[3],h:args[4]});return original(...args)};
  window.artOrders=[];
  window.artMap=CK_UNIT_MAP.create({canvas,description,submit:order=>{artOrders.push(order);return{ok:false}},leave(){}});
  window.artFixture={hidden:hidden.netId,soldier:soldier.netId};
  const hash=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  artMap.refresh(S,0,W,H,true);artMap.choose({x:soldier.x,y:soldier.y});
  const view=CK_UNIT_MAP.project(S,0,W,H);
  return {hash,after:CK_SIM_SYNC.worldCheckpoint(S,1).hash,sprites:artDraws.length,
    enemyHidden:!view.battlefield.enemies.some(e=>e.id===hidden.netId),
    foundation:view.buildings.find(b=>b.id===barracks.netId).progress};
 });
}
try{
 if(process.env.CK_PROFILE_200==='1'||process.env.GITHUB_JOB==='release-browser-xbox'){
  const {sampleBattlefield}=await import('./series-s-sample.mjs');
  await sampleBattlefield(browser,origin,EXPECTED_ATLASES);
 }
 // Keep the exhaustive pixel comparison independent of the warmup,
 // context-loss and eviction fixtures. Release its caches before gameplay.
 const tintPage=await browser.newPage({viewport:{width:960,height:850}});
 tintPage.on('pageerror',error=>errors.push(error.message));
 let frameTints;
 try{
  await scene(tintPage);
  frameTints=await checkFrameTints(tintPage,output);
 }finally{await tintPage.close()}
 const musicScheduling=await checkAudioScheduling(browser);
 const page=await browser.newPage({viewport:{width:960,height:850}});
 page.on('pageerror',error=>errors.push(error.message));
 const initial=await scene(page);
 const projectileArtwork=await checkProjectileArtwork(page,output);
 const buildingAgeDetails=await checkBuildingAgeDetails(page,output);
 const buildingDamage=await checkBuildingDamage(page,output);
 const buildingConstruction=await checkBuildingConstruction(page,output);
 const tintWarmup=await checkRosterTintWarmup(page);
 await writeFile(output+'/tint-warmup.json',JSON.stringify(tintWarmup,null,2));
 const tintPrediction=await checkNextTintPrediction(page);
 await writeFile(output+'/tint-prediction.json',JSON.stringify(tintPrediction,null,2));
 const tintOverflow=await checkScopedTintOverflow(page);
 await writeFile(output+'/tint-overflow.json',JSON.stringify(tintOverflow,null,2));
 const spriteWarmup=await checkSpriteWarmup(page);
 const surfaceLifetime=await checkSurfaceLifetime(page);
 await writeFile(output+'/surface-lifetime.json',JSON.stringify(surfaceLifetime,null,2));
 const eliteArtwork=await checkEliteArtwork(page,output);
 await writeFile(output+'/painted-elites.json',JSON.stringify(eliteArtwork,null,2));
 const tintFailurePolicy=await checkTintFailurePolicy(page);
 await writeFile(output+'/tint-failure-policy.json',JSON.stringify(tintFailurePolicy,null,2));
 const siegeMotion=await checkSiegeMotion(page,output);
 const civicMotion=await checkCivicMotion(page,output);
 const horseMotion=await checkHorseMotion(page,output);
 const camelMotion=await checkCamelMotion(page,output);
 const gunMotion=await checkGunMotion(page,output);
 const lightMotion=await checkLightMotion(page,output);
 const queuedMotion=await checkQueuedMotion(page,output);
 const rangedMotion=await checkRangedMotion(page,output);
 const townCentreAges=await checkTownCentreAges(page,output);
 const houseAges=await checkHouseAges(page,output);
 const paintedWildlife=await checkPaintedWildlife(page,output);
 const paintedFishtraps=await checkPaintedFishtraps(page,output);
 const paintedEnvironment=await checkPaintedEnvironment(page,output);
 const scarceResources=await checkScarceResources(page,output);
 const paintedResources=await checkPaintedResources(page,output);
 const terrainBlending=await checkTerrainBlending(page,output);
 const terrainViewport=await checkTerrainViewport(page);
 const terrainRetirement=await checkTerrainRetirement(page);
 await writeFile(output+'/terrain-retirement.json',JSON.stringify(terrainRetirement,null,2));
 const fogMask=await checkFogMask(page);
 const campaignNavies=await checkCampaignNavies(browser,origin,output);
 const artCacheUpgrade=await checkArtCacheUpgrade(browser,output);
 const navalTerrainCache=await checkNavalTerrainCache(browser,origin,output);
 const diagnostics=await page.evaluate(()=>{
  const missingUnits=[],missingBuildings=[],invalidProcedural=[];
  // The original native atlas roster remains mandatory. Later regional/DLC
  // units deliberately use the live paintUnit fallback if no atlas exists.
  const paintedKinds=['mil','knight','vil','arc','xbow','spear','scout','skirm','mon',
   'axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel',
   'jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata',
   'conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king',
   'eled','ele','ram','bomb','treb','mang','scor','wagon','eagle','cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai'];
  const mandatory=new Set(paintedKinds);
  for(const k of mandatory)for(let t=0;t<4;t++)for(let st=0;st<4;st++)
   if(!assetFrame(k,t,st,0,.1))missingUnits.push(k+'/'+t+'/'+st);
  const fallbackKinds=Object.keys(U).filter(k=>!mandatory.has(k));
  for(const k of fallbackKinds){
   const c=document.createElement('canvas');c.width=c.height=180;
   const g=c.getContext('2d');g.translate(90,135);
   try{
    paintUnit(g,k,teamColor(0),0,0);
    const pixels=g.getImageData(0,0,180,180).data;
    let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16)opaque++;
    if(opaque<8)invalidProcedural.push(k+': empty');
   }catch(error){invalidProcedural.push(k+': '+String(error))}
  }
  const hull=document.createElement('canvas');hull.width=hull.height=128;
  const hullContext=hull.getContext('2d');
  const hulls=new Set();
  for(let rank=0;rank<3;rank++){
   hullContext.clearRect(0,0,128,128);hullContext.save();hullContext.translate(64,100);
   paintUnit(hullContext,'hulk',teamColor(0),0,0,rank);hullContext.restore();
   hulls.add(hull.toDataURL());
  }
  if(hulls.size!==3)invalidProcedural.push('hulk: hull ranks are visually identical');
  // The Caravanserai uses original courtyard art in the procedural renderer.
  const court=document.createElement('canvas');court.width=320;court.height=240;
  const courtContext=court.getContext('2d');courtContext.translate(160,215);
  paintBld(courtContext,'caravanserai',B.caravanserai.s,teamColor(0),1,0);
  if(courtContext.getImageData(0,0,320,240).data.filter((a,i)=>i%4===3&&a>16).length<5000)
   invalidProcedural.push('caravanserai: empty');
  const fingerprints=[];
  for(const kind of ['tower','bombardTower']){
   courtContext.clearRect(-160,-215,320,240);paintBld(courtContext,kind,B[kind].s,teamColor(0),1,0);
   fingerprints.push(court.toDataURL());
  }
  if(fingerprints[0]===fingerprints[1])invalidProcedural.push('bombardTower: identical to Watch Tower');
  for(const k of Object.keys(B).filter(kind=>!['caravanserai','bombardTower'].includes(kind)))
   for(let t=0;t<4;t++)if(!assetFrame('bld_'+k,t,0,0,.1))missingBuildings.push(k+'/'+t);
  const a=assetFrame('mil',0,0,0,0),b=assetFrame('mil',1,0,0,0);
  const pixels=a.img.getContext('2d').getImageData(0,0,a.img.width,a.img.height).data;
  const red=b.img.getContext('2d').getImageData(0,0,b.img.width,b.img.height).data;
  let transparent=0,changed=0;
  for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])transparent++;if(pixels[i]!==red[i]||pixels[i+1]!==red[i+1]||pixels[i+2]!==red[i+2])changed++}
  return {missingUnits,missingBuildings,invalidProcedural,fallbackUnitCount:fallbackKinds.length,transparent,changed,terrain:!!PAINT.terrain,atlases:ASSET.n};
 });
 console.log('Painted raster diagnostics: '+JSON.stringify(diagnostics));
 assert.deepEqual(diagnostics.missingUnits,[]);assert.deepEqual(diagnostics.missingBuildings,[]);
 assert.ok(diagnostics.fallbackUnitCount>0,'shared ship aliases and defence proxies retain forced procedural coverage');
 assert.deepEqual(diagnostics.invalidProcedural,[],'forced procedural unit sprites remain non-empty');
 assert.equal(diagnostics.atlases,EXPECTED_ATLASES);assert.equal(diagnostics.terrain,true);
 assert.ok(diagnostics.transparent>1000&&diagnostics.changed>1000,'real transparent art and team cloth recolouring');
 const motion=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash,results=[];
  for(const kind of ['mil','knight','vil','arc','xbow','spear','scout','skirm','mon','axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon'])for(let team=0;team<4;team++)for(const state of [1,2,...(['vil','mon','fish'].includes(kind)?[3]:[])]){
   const a=assetFrame(kind,team,state,0,0,0,state===2?0:undefined),b=assetFrame(kind,team,state,0,.3,0,state===2?.5:undefined);
   results.push({kind,team,state,animated:a.animated,changed:a.sourceFrame.x!==b.sourceFrame.x||a.sourceFrame.y!==b.sourceFrame.y,scale:a.sc===b.sc,bodyHeight:a.referenceHeight===b.referenceHeight});
  }
  return {results,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.equal(motion.results.length,388);assert.ok(motion.results.every(r=>r.animated&&r.changed&&r.scale&&r.bodyHeight));assert.equal(motion.unchanged,true);
 const motionPixels=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash,results=[],canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=144;const ctx=canvas.getContext('2d');
  for(const kind of ['scout','skirm','mon','axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon'])for(let team=0;team<2;team++)for(const state of [1,2,...(['mon','fish'].includes(kind)?[3]:[])]){
   const hashes=new Set();let minimum=Infinity;
   for(let phase=0;phase<8;phase++){
    const a=assetFrame(kind,team,state,0,0,0,phase/8),f=a.f,s=a.sc*1.5;
    ctx.clearRect(0,0,192,144);ctx.drawImage(a.img,f.x,f.y,f.w,f.h,96-f.ax*s,140-f.ay*s,f.w*s,f.h*s);
    const pixels=ctx.getImageData(0,0,192,144).data;let hash=2166136261,opaque=0;
    for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619);if(i%4===3&&pixels[i]>32)opaque++;}
    minimum=Math.min(minimum,opaque);hashes.add(hash>>>0);
   }
   results.push({kind,team,state,distinct:hashes.size,minimum});
  }
  return {results,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.equal(motionPixels.results.length,168);assert.ok(motionPixels.results.every(r=>r.distinct===8&&r.minimum>100),'painted unit actions contain eight visibly different decoded raster poses');assert.equal(motionPixels.unchanged,true);
 const weaponEdge=await page.evaluate(()=>{
  const saved={us:S.us,bs:S.bs,sel:S.sel,zm,TW,TH,x:cam.x,y:cam.y};
  const actor={...S.us.find(u=>u.k==='mil'),k:'spear',netId:'render-probe',x:30,y:30,p:[],o:'a',cd:U.spear.cd,hp:U.spear.hp,car:0,tg:{x:29,y:30}};
  try{
   S.us=[];S.bs=[];S.sel=[];zm=3;TW=64*zm;TH=32*zm;cam.x=-(CW+60);cam.y=60*TH/2-CH/2;
   X.fillStyle='#172321';X.fillRect(0,0,CW,CH);drawWorld();const before=X.getImageData(CW-80,0,80,CH).data;
   S.us=[actor];X.fillStyle='#172321';X.fillRect(0,0,CW,CH);drawWorld();const after=X.getImageData(CW-80,0,80,CH).data;
   let changed=0;for(let i=0;i<before.length;i+=4)if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2])changed++;
   return {changed};
  }finally{S.us=saved.us;S.bs=saved.bs;S.sel=saved.sel;zm=saved.zm;TW=saved.TW;TH=saved.TH;cam.x=saved.x;cam.y=saved.y;}
 });
 assert.ok(weaponEdge.changed>5,'a spear thrust remains visible when its feet are outside the viewport at close zoom');
 const rendering=await page.evaluate(()=>{
  artDraws.length=0;artMap.refresh(S,0,W,H,true);
  const first=JSON.stringify(artDraws),hash=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  const stable=hash===CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  S.t=.21;artDraws.length=0;const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  artMap.refresh(S,0,W,H,true);
  return {changed:first!==JSON.stringify(artDraws),sprites:artDraws.length,
    painted:artDraws.filter(d=>d.painted).length,
    teams:[...new Set(artDraws.filter(d=>d.painted).map(d=>d.team))],
    unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash,stable};
 });
 assert.equal(initial.hash,initial.after);assert.equal(initial.enemyHidden,true);
 assert.equal(initial.foundation,.5);
 assert.ok(rendering.sprites>=8);assert.equal(rendering.changed,true);assert.equal(rendering.unchanged,true);
 assert.ok(rendering.painted>=8);assert.ok(rendering.teams.includes(0)&&rendering.teams.includes(1),'both kingdom palettes are present');
 await page.locator('#battlefield-art').screenshot({path:output+'/team-zero.png'});
 const militaryMenu=await page.evaluate(()=>{
  const context=document.getElementById('battlefield-art').getContext('2d'),original=context.fillText.bind(context),labels=[];
  context.fillText=(text,...args)=>{labels.push(text);return original(text,...args)};
  artMap.control({7:true},{7:true});
  const unit=S.us.find(u=>u.netId===artFixture.soldier),items=CK_GAME_COMMANDS.unitOptions(S,0,unit);
  items.forEach((_,i)=>{const angle=i*Math.PI*2/items.length;artMap.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)])});
  context.fillText=original;
  return {patrol:labels.includes('Patrol'),attackMove:labels.includes('Attack Move')};
 });
 assert.equal(militaryMenu.patrol,true);assert.equal(militaryMenu.attackMove,true);
 await page.locator('#battlefield-art').screenshot({path:output+'/military-command-menu.png'});
 const militaryOrders=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  for(const type of ['patrol','attack-move']){
   artMap.control({7:true},{7:true});
   const soldier=S.us.find(u=>u.netId===artFixture.soldier),items=CK_GAME_COMMANDS.unitOptions(S,0,soldier);
   const angle=items.findIndex(o=>o.type===type)*Math.PI*2/items.length;
   artMap.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);
   artMap.control({0:true},{7:true,0:true});artMap.control({},{});
   artMap.choose({x:30.5,y:29.5});artMap.control({1:true},{1:true});artMap.control({},{});
  }
  return {types:artOrders.map(o=>o.type),points:artOrders.every(o=>o.point&&!o.target),unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.deepEqual(militaryOrders.types,['patrol','attack-move']);assert.equal(militaryOrders.points,true);assert.equal(militaryOrders.unchanged,true);
 const ballisticsMenu=await page.evaluate(()=>{
  artMap.control({1:true},{1:true});artMap.control({},{});
  const university=addB(0,'univ',24,31,true);artMap.refresh(S,0,W,H,true);
  artMap.choose({x:25.5,y:32.5});artMap.control({7:true},{7:true});
  const options=CK_GAME_COMMANDS.buildingOptions(S,0,university),index=options.findIndex(o=>o.value==='ballistics'),entry=options[index];
  const angle=index*Math.PI*2/options.length;
  artMap.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);
  return {present:index>=0,label:entry?.label,locked:entry?.locked,cost:entry?.cost};
 });
 assert.equal(ballisticsMenu.present,true);assert.equal(ballisticsMenu.label,'Ballistics');assert.equal(ballisticsMenu.locked,'');
 assert.deepEqual(ballisticsMenu.cost,{w:300,g:175});
 await page.locator('#battlefield-art').screenshot({path:output+'/ballistics-research-menu.png'});
 await page.evaluate(()=>{artMap.control({1:true},{1:true});artMap.control({},{});const soldier=S.us.find(u=>u.netId===artFixture.soldier);artMap.choose({x:soldier.x,y:soldier.y});});
 const monkResearch=await page.evaluate(()=>{
  // Saracens have Atonement in the pinned DE tech tree; preserve the prior civ.
  const originalCivilization=S.civ[0];S.civ[0]=8;
  const monastery=addB(0,'monastery',31,28,true);artMap.refresh(S,0,W,H,true);artMap.choose({x:32.5,y:29.5});artMap.control({7:true},{7:true});
  const options=CK_GAME_COMMANDS.buildingOptions(S,0,monastery),index=options.findIndex(o=>o.value==='atonement'),entry=options[index];
  const angle=index*Math.PI*2/options.length;artMap.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);
  return {present:index>=0,label:entry?.label,locked:entry?.locked,cost:entry?.cost,originalCivilization};
 });
 assert.equal(monkResearch.label,'Atonement');assert.equal(monkResearch.locked,'');assert.deepEqual(monkResearch.cost,{g:325});
 await page.locator('#battlefield-art').screenshot({path:output+'/monastery-research-menu.png'});
 await page.evaluate(original=>{S.civ[0]=original;},monkResearch.originalCivilization);
 const monkMenu=await page.evaluate(()=>{
  artMap.control({1:true},{1:true});artMap.control({},{});
  window.artMonk=addU(0,'mon',27.5,27.5);window.artConvertTarget=addU(1,'mil',30.5,28.5);artMap.refresh(S,0,W,H,true);artMap.choose({x:artMonk.x,y:artMonk.y});
  artMap.control({7:true},{7:true});const options=CK_GAME_COMMANDS.unitOptions(S,0,artMonk),index=options.findIndex(o=>o.type==='convert'),angle=index*Math.PI*2/options.length;
  artMap.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);return {label:options[index]?.label,locked:options[index]?.locked};
 });
 assert.equal(monkMenu.label,'Convert');assert.equal(monkMenu.locked,'');
 await page.locator('#battlefield-art').screenshot({path:output+'/monk-convert-menu.png'});
 const conversionTargeting=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  artMap.control({0:true},{7:true,0:true});artMap.control({},{});artMap.choose({x:artConvertTarget.x,y:artConvertTarget.y});
  const order=artOrders.at(-1);artMap.control({1:true},{1:true});artMap.control({},{});
  const soldier=S.us.find(u=>u.netId===artFixture.soldier);artMap.choose({x:soldier.x,y:soldier.y});
  return {type:order?.type,target:order?.target===artConvertTarget.netId,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.equal(conversionTargeting.type,'convert');assert.equal(conversionTargeting.target,true);assert.equal(conversionTargeting.unchanged,true);
 const groups=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  artMap.control({4:true},{4:true},[0,-1]);artMap.control({2:true},{4:true,2:true},[0,-1]);artMap.control({},{});
  artMap.control({1:true});artMap.control({4:true},{4:true},[0,-1]);artMap.control({},{});
  const recalled=artMap.selection().includes(artFixture.soldier);
  artMap.control({4:true},{4:true},[0,-1]);
  return {recalled,count:artMap.controlGroups()[0].length,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.equal(groups.recalled,true);assert.equal(groups.count,1);assert.equal(groups.unchanged,true);
 await page.locator('#battlefield-art').screenshot({path:output+'/control-groups.png'});
 await page.evaluate(()=>artMap.control({1:true},{4:true,1:true}));
 const camera=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  for(let i=0;i<8;i++)artMap.control({}, {}, [0,0,0,-1],.1);
  const analogZoom=artMap.viewport().zoom;
  artMap.control({4:true},{4:true},[0,-1]);artMap.control({3:true},{4:true,3:true},[0,-1]);artMap.control({},{});
  const viewport=artMap.viewport();
  const view=CK_UNIT_MAP.project(S,0,W,H);
  return {viewport,analogZoom,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash,
    hidden:!view.battlefield.enemies.some(e=>e.id===artFixture.hidden)};
 });
 assert.ok(camera.analogZoom>1);assert.equal(camera.viewport.zoom,camera.analogZoom);assert.equal(camera.unchanged,true);assert.equal(camera.hidden,true);
 await page.locator('#battlefield-art').screenshot({path:output+'/focused-world.png'});
 await page.evaluate(()=>artMap.control({5:true}));
 assert.equal(await page.evaluate(()=>artMap.viewport().overview),true);
 await page.locator('#battlefield-art').screenshot({path:output+'/expanded-minimap.png'});
 await page.evaluate(()=>artMap.control({1:true}));
 const contact=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  const canvas=document.createElement('canvas');canvas.id='extended-art';
  const names=[...Object.keys(U).filter(k=>!['tca','tw','cs','dka','bta'].includes(k)),...Object.keys(B).map(k=>'bld_'+k)],rows=Math.ceil(names.length/8);
  canvas.width=1280;canvas.height=rows*144;canvas.style.cssText='display:block;width:1280px;max-width:none';
  const ctx=canvas.getContext('2d');ctx.fillStyle='#15232b';ctx.fillRect(0,0,canvas.width,canvas.height);
  let count=0,fallbacks=0;const fallbackKeys=[];
  for(let i=0;i<names.length;i++){
   const x=i%8*160,y=Math.floor(i/8)*144;
   ctx.fillStyle='#f4e6ba';ctx.font='10px system-ui';ctx.fillText(names[i],x+4,y+14);
   for(let team=0;team<2;team++){
    const art=assetFrame(names[i],team,0,0,.1);
    if(art?.f){
     const f=art.f,scale=Math.min(64/f.w,48/f.h);
     ctx.drawImage(art.img,f.x,f.y,f.w,f.h,x+80-f.ax*scale,y+66+team*60-f.ay*scale,f.w*scale,f.h*scale);
    }else{
     // The contact sheet exercises the same procedural fallback used by
     // drawUnit/drawBld for every newly added regional troop or building.
     const kind=names[i].startsWith('bld_')?names[i].slice(4):null;
     ctx.save();ctx.translate(x+80,y+65+team*60);const scale=kind==='caravanserai'?.31:.65;ctx.scale(scale,scale);
     if(kind)paintBld(ctx,kind,B[kind].s,teamColor(team),1,0);
     else paintUnit(ctx,names[i],teamColor(team),0,0);
     ctx.restore();
     // Verify both team renders actually changed pixels in their own cell.
     const pixels=ctx.getImageData(x+8,y+20+team*60,144,54).data;
     let ink=0;
     for(let j=0;j<pixels.length;j+=4)
      if(pixels[j]!==21||pixels[j+1]!==35||pixels[j+2]!==43)ink++;
     if(ink<8)throw Error('Empty procedural sprite '+names[i]+'/'+team);
     fallbacks++;fallbackKeys.push(names[i]+'/'+team);
    }
    count++;
   }
  }
  document.querySelector('main').append(canvas);
  return {icons:names.length,sprites:count,fallbacks,fallbackKeys,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.ok(contact.icons>=69,'the expanded roster includes the original painted units/buildings');
 assert.equal(contact.sprites,contact.icons*2,'every roster member renders for both teams');
 // Require the exact explicitly inventoried original fallback roster, not an
 // outdated seven-kind snapshot. Painted base failures may never fall back
 // silently; every remaining missing sheet must have an authored queue entry.
 const inventory=JSON.parse(await readFile(new URL('../../docs/graphics-inventory.json',import.meta.url),'utf8'));
 const queue=JSON.parse(await readFile(new URL('../../docs/painted-motion-production-queue.json',import.meta.url),'utf8'));
 const missing=inventory.units.filter(u=>!u.paintedBase).map(u=>u.kind).sort();
 const briefs=new Set(queue.items.filter(u=>u.state==='pending-generation'&&u.artStatus.includes('missing')).map(u=>u.kind));
 for(const kind of missing)assert.ok(briefs.has(kind),'untracked missing native motion art: '+kind);
 const missingBuildings=inventory.buildings.filter(b=>!b.paintedBase).map(b=>b.kind).sort();
 assert.deepEqual(missingBuildings,[],'all 33 building bases must have native painted artwork');
 const expected=[...missing,...missingBuildings.map(k=>'bld_'+k)].flatMap(k=>[k+'/0',k+'/1']).sort();
 assert.deepEqual(contact.fallbackKeys.sort(),expected,'unexpected missing atlas art or stale fallback inventory');
 assert.equal(contact.fallbacks,expected.length);
 // Exercise every audited fallback in both facings, all four teams, states,
 // and four poses. Isolated transparent layers rule out background pixels.
 // Keep a meaningful forced procedural check even after every base is painted.
 const fallbackKinds=[...new Set([...missing,'rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'])];
 const fallbackAudit=await page.evaluate(kinds=>{
  const c=document.createElement('canvas');c.width=256;c.height=192;
  const g=c.getContext('2d'),before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  let count=0;
  for(const kind of kinds)for(let team=0;team<4;team++)for(let state=0;state<4;state++)for(let frame=0;frame<4;frame++)for(const facing of [-1,1]){
   g.clearRect(0,0,c.width,c.height);g.save();
   g.translate(128,144);g.scale(1.6*facing,1.6);paintUnit(g,kind,teamColor(team),state,frame);g.restore();
   const data=g.getImageData(0,0,c.width,c.height).data;let ink=0;
   for(let i=3;i<data.length;i+=4)if(data[i]>32)ink++;
   if(ink<100)throw Error('Invisible inventoried fallback: '+[kind,team,state,frame,facing].join('/'));
   count++;
  }
  return {count,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 },fallbackKinds);
 assert.equal(fallbackAudit.count,fallbackKinds.length*4*4*4*2);
 assert.equal(fallbackAudit.unchanged,true);
 console.log('Original procedural fallback audit (including final ships):',JSON.stringify({kinds:fallbackKinds,...fallbackAudit}));
 assert.equal(contact.unchanged,true);
 await page.setViewportSize({width:1320,height:1450});
 await page.locator('#extended-art').screenshot({path:output+'/extended-art.png'});
 await page.setViewportSize({width:960,height:850});
 const teamOne=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;artMap.refresh(S,1,W,H,true);
  const view=CK_UNIT_MAP.project(S,1,W,H);
  return {correct:view.units.every(u=>u.team===1),unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
 });
 assert.equal(teamOne.correct,true);assert.equal(teamOne.unchanged,true);
 await page.locator('#battlefield-art').screenshot({path:output+'/team-one.png'});
 const mapTerrainCache=await checkMapTerrainCache(page,output);
 const timing=await page.evaluate(()=>{
  const begin=performance.now();
  for(let i=0;i<60;i++)artMap.refresh(S,0,W,H,true);
  return {frames:60,averageMs:(performance.now()-begin)/60};
 });
 // Reproduce an existing player with a stale HTTP manifest and an old SVG shell cache.
 staleManifest=true;
 const upgrade=await browser.newPage({viewport:{width:960,height:850}});
 upgrade.on('pageerror',error=>errors.push(error.message));
 await upgrade.goto(origin,{waitUntil:'networkidle'});
 assert.equal(await upgrade.evaluate(()=>ASSET.n),0,'fixture primes an obsolete HTTP-cached manifest');
 const migrated=await upgrade.evaluate(async()=>{
  const cache=await caches.open('ck-shell-v9');
  await cache.put(new URL('/assets/trade-atlas.svg',location.origin),new Response('obsolete artwork'));
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
  return !(await caches.keys()).includes('ck-shell-v9');
 });
 assert.equal(migrated,true,'activation removes old cached SVG artwork');
 const upgradedScene=await scene(upgrade);
 assert.ok(upgradedScene.sprites>=8);assert.equal(upgradedScene.hash,upgradedScene.after);
 const cacheUpgrade={oldShellRemoved:migrated,sprites:upgradedScene.sprites};
 const recovery=await browser.newPage({viewport:{width:1280,height:720}});
 recovery.on('pageerror',error=>errors.push(error.message));
 await recovery.goto(origin,{waitUntil:'networkidle'});await recovery.evaluate(()=>{ASSET.auditAll=true;syncArtScope()});
 await recovery.waitForFunction(count=>ASSET.n===count&&PAINT.terrain,EXPECTED_ATLASES);
 const graphicsRecovery=await checkGraphicsRecovery(recovery);
 console.log('large-battle-recovery-diagnostic:',JSON.stringify(graphicsRecovery));
 await recovery.screenshot({path:output+'/large-battle-recovery.png'});await recovery.close();
 const partial=await browser.newPage({viewport:{width:960,height:850}});
 partial.on('pageerror',error=>errors.push(error.message));
 await partial.route('**/assets/painted-motion-*.webp',route=>route.abort());
 await partial.route('**/assets/painted-elite-*.webp',route=>route.abort());
 await scene(partial,false);await partial.evaluate(()=>{ASSET.auditAll=true;syncArtScope()});await partial.waitForFunction(count=>ASSET.n===count&&PAINT.terrain,EXPECTED_STATIC_ATLASES);
 for(const kind of ['mil','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon'])assert.equal(await partial.evaluate(k=>assetFrame(k,0,1,0,.3).animated,kind),false,'a failed motion sheet retains its painted base pose');
 for(const kind of ['huskarl','lbow','mgd','axe','woad','bers','saml','tk','jaguar','kamayuk','shotel','gbeto','obuch','jan','chuko','genoa','plumed','rattan','composite','urumi','chakram','serjeant','cata','boyar','leitis','tarkan','keshik','monaspa','conq','huszar','coust','mamel','kipchak','centurion','arambai','konnik','ele','ghulam','wagon','orgun','husswagon','ratha','rathaM','footkonnik']){
  const fallback=await partial.evaluate(k=>{
   const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash,saved={civ:S.civ,tech:S.tech};
   const id=CIV.findIndex(c=>c.uu===(k==='rathaM'?'ratha':k==='footkonnik'?'konnik':k)),originalBlit=blit;
   let proceduralDraws=0,proceduralPixels=0;
   const art=unitAssetFrame(k,0,{state:1,time:.3},true);
   try{
    S.civ=[id,id];S.tech=[{[CIV[id].elite.k]:1},{}];
    // Some newer units have no separate static action atlas. Verify the real
    // procedural draw when both motion images fail, rather than dereferencing
    // a null atlas descriptor or accepting an invisible fallback.
    blit=function(image,...args){
     proceduralDraws++;
     const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32)proceduralPixels++;
     return originalBlit(image,...args);
    };
    drawUnit({netId:'failed-elite-'+k,k,t:0,x:24,y:24,hp:U[k].hp,o:'a',cd:U[k].cd*.5,p:[],rp:0,car:0,hit:-99},new Set(),[100,100]);
   }finally{blit=originalBlit;S.civ=saved.civ;S.tech=saved.tech}
   return {elite:!!art?.elite,painted:!!art?.painted,proceduralDraws,proceduralPixels,unchanged:before===CK_SIM_SYNC.worldCheckpoint(S,1).hash};
  },kind);
  assert.equal(fallback.elite,false,'failed Elite sheets cannot retain the Elite descriptor');
  assert.ok(fallback.painted||(fallback.proceduralDraws>0&&fallback.proceduralPixels>100),'missing sheets retain a visible painted or procedural fallback: '+kind);
  assert.equal(fallback.unchanged,true,'fallback drawing leaves simulation state unchanged');
 }
 await partial.close();
 const fallback=await browser.newPage({viewport:{width:960,height:850}});
 fallback.on('pageerror',error=>errors.push(error.message));
 await fallback.route('**/assets/painted-*.webp',route=>route.abort());
 const without=await scene(fallback,false);
 assert.equal(without.sprites,0);assert.equal(without.hash,without.after);assert.equal(without.enemyHidden,true);
 const colours=await fallback.evaluate(()=>{
  const c=document.getElementById('battlefield-art').getContext('2d'),data=c.getImageData(0,0,680,680).data,set=new Set();
  for(let i=0;i<data.length;i+=64)set.add(data[i]+','+data[i+1]+','+data[i+2]);
  return set.size;
 });
 assert.ok(colours>20,'procedural fallback remains visible when painted image requests fail');
 await fallback.locator('#battlefield-art').screenshot({path:output+'/fallback.png'});
 assert.deepEqual(errors,[]);
 await writeFile(output+'/metrics.json',JSON.stringify({spriteWarmup,musicScheduling,fogMask,graphicsRecovery,frameTints,townCentreAges,houseAges,artCacheUpgrade,navalTerrainCache,mapTerrainCache,siegeMotion,civicMotion,horseMotion,camelMotion,gunMotion,lightMotion,queuedMotion,rangedMotion,paintedEnvironment,paintedWildlife,paintedFishtraps,paintedResources,scarceResources,terrainBlending,campaignNavies,terrainViewport,initial,diagnostics,motion,motionPixels,weaponEdge,rendering,teamOne,contact,militaryMenu,militaryOrders,ballisticsMenu,monkResearch,monkMenu,conversionTargeting,groups,camera,cacheUpgrade,timing,fallbackColours:colours},null,2));
 console.log('Real Chromium: transparent painted WebP sprites, team heraldry, both teams, fog, checksum isolation, cache upgrades and external-asset failure passed');
 console.log(JSON.stringify(timing));
}finally{
 await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
