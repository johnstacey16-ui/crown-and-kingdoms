
'use strict';
const cv=document.getElementById('c'),WORLD_X=cv.getContext('2d'),
  hudCanvas=document.getElementById('ck-hud'),HUD_X=hudCanvas?.getContext('2d')||null;
let X=WORLD_X,CW=0,CH=0,DPR=1,gq=1,ui=1,br=1,mm={x:0,y:0,w:216};
// Only reallocate Canvas2D backing stores when dimensions change. Reassigning
// the same size destroys GPU contents and can trigger black flashes on Xbox Edge.
const rs=()=>{
 const hudDpr=Math.min(window.devicePixelRatio||1,[1,1.25,1.5][gq]);
 DPR=hudDpr*perfRenderScale;
 CW=innerWidth/ui|0;CH=innerHeight/ui|0;
 const w=Math.max(1,Math.round(CW*DPR)),h=Math.max(1,Math.round(CH*DPR));
 if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
 cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
 cv.style.filter=br===1?'none':'brightness('+br+')';
 if(hudCanvas&&HUD_X){
  // The sharp HUD follows the selected picture preset across restoration;
  // gamepad coordinates, UI scale, simulation and saved preferences stay put.
  const sharp=!!perfSharpHud&&perfRenderScale<1;
  hudCanvas.style.display=sharp?'block':'none';
  const hw=sharp?Math.max(1,Math.round(CW*hudDpr)):1;
  const hh=sharp?Math.max(1,Math.round(CH*hudDpr)):1;
  if(hudCanvas.width!==hw)hudCanvas.width=hw;
  if(hudCanvas.height!==hh)hudCanvas.height=hh;
  if(sharp){
   hudCanvas.style.width=innerWidth+'px';hudCanvas.style.height=innerHeight+'px';
   hudCanvas.style.filter=cv.style.filter;
  }
 }
 const m=Math.max(140,Math.min(300,CH*.45|0,CW*.3|0));
 mm={x:CW-m-14,y:CH-(m>>1)-14,w:m,h:m>>1};
};let resizeTimer=0;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(rs,80)});rs();
/* ===== GAME STATE / MAP ===== */
/* ===== GENERATED MAP CONNECTIVITY AUDIT =====
   Terrain semantics: wt=0 land, wt=1 navigable water, wt=2 shallow ford.
   Buildings/resources are intentionally excluded: this audits the generated terrain
   before placement, not temporary gameplay obstructions. */
/* ===== GENERATED MAP CONNECTIVITY AUDIT =====
   Terrain semantics: wt=0 land, wt=1 navigable water, wt=2 shallow ford.
   Buildings/resources are intentionally excluded: this audits generated terrain
   before placement, not temporary gameplay obstructions. */

/* World construction is owned by js/mapgen.js. */
// Four native pixels per level. The sum of the four adjacent heights is
// their average in pixels. Neighbouring tiles therefore share every edge.
function groundCorner(x,y){
 const el=S?.el;
 if(!el||x<=0||y<=0||x>=W||y>=H)return 0;
 const i=y*W+x;
 return el[i]+el[i-1]+el[i-W]+el[i-W-1];
}
function groundLift(x,y){
 if(!S?.el||x<0||y<0||x>=W||y>=H)return 0;
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const e=groundCorner(a+1,b),w=groundCorner(a,b+1);
 return u+v<=1?groundCorner(a,b)*(1-u-v)+e*u+w*v:
  groundCorner(a+1,b+1)*(u+v-1)+e*(1-v)+w*(1-u);
}
const w2s=(x,y)=>[(x-y)*TW/2-cam.x,(x+y)*TH/2-groundLift(x,y)*zm-cam.y];
const s2w=(sx,sy)=>{
 const u=(sx+cam.x)/(TW/2),v=(sy+cam.y)/(TH/2),x=(u+v)/2,y=(v-u)/2;
 // A vertical displacement changes both map coordinates equally. Generated
 // slopes contract by at least a factor of four on each inverse iteration.
 let d=0;
 for(let i=0;i<20;i++){
  const next=groundLift(x+d,y+d)/32;
  if(Math.abs(next-d)<1e-11){d=next;break}
  d=next;
 }
 const snap=n=>Math.abs(n-Math.round(n))<1e-9?Math.round(n):n;
 return [snap(x+d),snap(y+d)];
};
function clampCam(){
 const [x,y]=s2w(CW/2,CH/2),cx=cl(x,.5,W-.5),cy=cl(y,.5,H-.5);
 if(x===cx&&y===cy)return;
 cam.x=(cx-cy)*TW/2-CW/2;cam.y=(cx+cy)*TH/2-groundLift(cx,cy)*zm-CH/2;
}
const ctr=(x,y)=>{cam.x=(x-y)*TW/2-CW/2;cam.y=(x+y)*TH/2-groundLift(x,y)*zm-CH/2;clampCam()};
function start(options){if(canvasBenchmark)stopCanvasBenchmark(true);canvasBenchSummary=null;selectedXboxPicturePreset=-1;resetAdaptivePictureSampling();
if(perfRenderScale!==1||perfSharpHud){perfRenderScale=1;perfSharpHud=0;rs()}
perfTestMatch=0;lastAutoSaveAt=-60000;resetSavePerformanceMetrics();newGame(0,options);if(!cmp&&gameMode===1){for(let t=0;t<S.teamN;t++){S.res[t]={f:2000,w:2000,g:2000,s:2000};S.age[t]=3;grantCivilizationAgeResearch(t);if(isRomeCivilization(S.civ[t])){grp(t,'rorCavalry',6);grp(t,'rorBow',8);grp(t,'rorStoneThrower',2)}else{grp(t,S.civ[t]===58?'hoplite':'knight',6);grp(t,'arc',8);grp(t,'ram',2)}}}else if(!cmp&&gameMode===2){for(let t=0;t<S.teamN;t++){S.res[t]={f:500,w:500,g:500,s:500};grp(t,'vil',5)}}
// Founding Town Centres predate civilization assignment and fixed-mode resource presets.
if(!cmp)for(const b of S.bs)if(b.k==='tc')grantLithuanianTownFood(b);
if(!cmp&&startArmy>0){for(let t=0;t<S.teamN;t++){if(isRomeCivilization(S.civ[t])){if(startArmy===1)grp(t,'rorScout',2);else{grp(t,'rorClub',startArmy===2?3:4);grp(t,'rorBow',startArmy===2?2:4);if(startArmy===3)grp(t,'rorStoneThrower',1)}}else if(startArmy===1)grp(t,S.civ[t]===39&&S.age[t]>=2?'camel':startingScoutKind(S.civ[t]),2);else if(startArmy===2){grp(t,settlementCivilization(S.civ[t])?'champi':'mil',3);grp(t,'arc',2)}else if(startArmy===3){grp(t,settlementCivilization(S.civ[t])?'champi':'mil',4);grp(t,'arc',4);grp(t,'ram',1)}}}if(vm===3)for(let t=0;t<S.teamN;t++){const tc=S.bs.find(b=>b.t===t&&b.k==='tc');if(!tc)continue;const p=spawnPos(tc);if(p)addU(t,'king',p[0],p[1])}mode='play';menu=place=null;fx=[];corp=[];rub=[];notes=[];idleI=0;queueWarm();PT.length=0;note(typeof desktopInput!=='undefined'&&desktopInput.active?'Left-click selects • Right-click orders • H finds your Town Centre • Tab opens commands':buttonHint('Left stick moves the cursor, A selects, hold RT for the command menu, D-pad quick-selects'));note('You lead the '+CIV[S.civ[0]].n+(S.teamN>2?' against '+(S.teamN-1)+' rival kingdoms':' vs the '+CIV[S.civ[1]].n)+': '+CIV[S.civ[0]].d);if(vm===6)note('Sudden Death: protect your starting Town Centre; losing it eliminates your kingdom and extra Town Centres are disabled')}
const vis=e=>e.t===0||S.vs[(e.y|0)*W+(e.x|0)];
/* Civilization roster/unique technologies: js/civilizations.js. */
/* Xbox picture presets and adaptive frame sampling: js/engine-picture.js. */
function setQ(v){gq=v;rs();sset()}
function autoPause(){if(typeof desktopInput!=='undefined')desktopInput.reset();if(mode==='play'){if(typeof canvasBenchmark!=='undefined'&&canvasBenchmark)stopCanvasBenchmark(true);cancelGameplayGestures();if((typeof perfTestMatch==='undefined'||!perfTestMatch)&&!(window.CK_NET&&window.CK_NET.isRunning()))saveG(true);mode='pause';pm=0}}
/* ===== CONTROLLER INPUT ===== */
const GAR={dock:5,tc:15,castle:20,krepost:20,tower:5,bombardTower:5,donjon:5,fchurch:10},MT=[{n:'Arabia',l:1,f:1,m:1},{n:'Black Forest',l:.4,f:3,m:.8},{n:'Lakes',l:3,f:.7,m:1},{n:'Open Plains',l:.3,f:.25,m:1.5},{n:'Desert Oasis',l:.5,f:.3,m:1.2,pal:1},{n:'Frozen North',l:1.3,f:1.2,m:1,pal:2},{n:'Coastal',l:.3,f:.6,m:1.2,cs:1},{n:'Mediterranean',l:.2,f:.7,m:1.2,rv:0,sea:1},{n:'Gold Rush',l:.4,f:.5,m:2.6,gd:1,rv:0},{n:'Highland Pass',l:.3,f:.6,m:1.6,rg:1,rv:0,pal:3},{n:'Scattered Lakes',l:.2,f:.7,m:1.5,arch:1,rv:0},{n:'Twin Lakes',l:.6,f:.8,m:1.1,lake:1,rv:0}];
const MA={fireLancer:1,rocketCart:0,karambit:0,genitour:0,camelArcher:0,mountedXbow:2,varangian:2,jan:1,winged:1,dromon:1,condottiero:1,siegeTower:-2,mil:0,spear:0,knight:2,gal:1,cata:2,ele:3,tk:7,saml:1,eled:2,bers:0,fish:1,trn:2,eagle:0,cavarch:0,turtle:2,orgun:2,caravel:0,arambai:0,rattan:0,batele:1,konnik:2,footkonnik:2,keshik:1,kipchak:0,steppe:0,flamecamel:0,leitis:1,coust:2,flemish:1},PRA={fireLancer:0,rocketCart:6,karambit:1,genitour:4,varangian:1,winged:2,ghulam:3,longship:3,dromon:6,siegeTower:100,mil:1,petard:2,scout:2,knight:2,skirm:3,ram:50,gal:3,trn:2,camel:0,cata:3,ele:2,tk:2,saml:1,eled:2,fish:2,eagle:3,cavarch:0,turtle:7,orgun:4,caravel:5,arambai:1,rattan:4,batele:2,ballistaEle:3,konnik:2,footkonnik:2,keshik:2,kipchak:0,steppe:1,flamecamel:0,leitis:1,coust:2,flemish:1};
/* Blacksmith armour applies by unit class, including unique units; keep these sets explicit because the roster is data-driven. */
const INFARM=new Set(['jian','whiteFeather','liuBei','liaoDao','hearth','jomsviking','ibirapema','templeGuard','eagleScout','champi','fireLancer','karambit','varangian','condottiero','mil','spear','tk','woad','bers','saml','huskarl','jaguar','kamayuk','shotel','axe','gbeto','eagle','footkonnik','flemish','serjeant','obuch','urumi','legionary','chakram','warpriest','ghulam']);
const ARCHARM=new Set(['fireArcher','xianbei','grenadier','blackwood','guecha','bolas','genitour','camelArcher','mountedXbow','slinger','arc','xbow','lbow','skirm','genoa','plumed','chuko','jan','hcan','conq','wagon','eled','mgd','cavarch','arambai','rattan','kipchak','ratha','rathaM','composite']);
const CAVARM=new Set(['missionary','sunJian','tigerCav','caoCao','warChariot','heiGuang','ironPagoda','jarl','kona','bolas','scout','knight','camel','mamel','cata','ele','mgd','eled','conq','boyar','tarkan','batele','ballistaEle','konnik','keshik','steppe','flamecamel','leitis','coust','winged','centurion','ratha','rathaM','shrivamsha','camelscout','monaspa']);
Object.assign(MA,{boyar:3,tarkan:1,huskarl:1,kamayuk:1,huszar:1,wagon:0,serjeant:1,obuch:2,husswagon:1,houfnice:0,urumi:1,composite:1,centurion:2,legionary:2,thirisadai:2,ratha:3,rathaM:3,chakram:0,shrivamsha:0,camelscout:0,monaspa:3,warpriest:1});Object.assign(PRA,{boyar:3,tarkan:3,huskarl:6,kamayuk:2,huszar:2,wagon:2,jaguar:1,gbeto:1,serjeant:2,obuch:2,husswagon:6,houfnice:0,urumi:0,centurion:3,legionary:2,thirisadai:11,ratha:1,rathaM:1,chakram:1,shrivamsha:1,camelscout:0,monaspa:2,warpriest:1});

for(const kind of ['rorClub','rorHoplite'])INFARM.add(kind);for(const kind of ['rorBow','rorChariotArcher','rorSlinger'])ARCHARM.add(kind);for(const kind of ['rorScout','rorCavalry','rorChariot','rorCamel','rorElephant'])CAVARM.add(kind);
Object.assign(MA,{rorHoplite:3,rorCavalry:1,rorChariot:1,rorElephant:1,rorFireShip:1});Object.assign(PRA,{rorHoplite:1,rorCavalry:1,rorChariot:1,rorElephant:2,rorStoneThrower:3,rorBallista:2,rorFireShip:2});
for(const kind of ['hoplite','immortal','strategos','hippeus','polemarch','phalangite','rhomphaia'])INFARM.add(kind);for(const kind of ['immortalBow','pattiyodha'])ARCHARM.add(kind);for(const kind of ['persChariot','companion','sannahya'])CAVARM.add(kind);
Object.assign(MA,{hoplite:2,immortal:1,immortalBow:1,persChariot:1,strategos:2,hippeus:2,polemarch:2,phalangite:2,companion:2,rhomphaia:0,sannahya:1,pattiyodha:0,lembos:1});
Object.assign(PRA,{hoplite:2,immortal:1,immortalBow:1,persChariot:1,strategos:2,hippeus:2,polemarch:2,phalangite:2,companion:2,rhomphaia:1,sannahya:3,pattiyodha:1,lembos:1});
/* ===== MAIN LOOP (fixed 30Hz step, clamped delta for tab suspension) ===== */
/* Runtime exceptions used to be painted as a thin red strip while the same failing simulation kept running every frame. Halt immediately and expose useful diagnostics instead of repeatedly executing a broken step. */
let CK_ERR=null;
// Centralize the same snapshot for frame, timer and uncaught browser errors.
// Do not erase the first failure with a secondary canvas/audio exception.
function recordGameFailure(e){
 if(mode==='error')return false;
 CK_ERR={message:String(e&&e.message||e),stack:String(e&&e.stack||''),
  time:typeof S!=='undefined'&&S?S.t:0,
  units:typeof S!=='undefined'&&S&&S.us?S.us.length:0,
  buildings:typeof S!=='undefined'&&S&&S.bs?S.bs.length:0,
  map:typeof W!=='undefined'?W+'x'+H:'unknown',mode};
 mode='error';acc=0;return true
}
function recordAsyncGameFailure(e){
 // Asset, lobby and platform errors outside a live game are not fatal.
 return (mode==='play'||mode==='pause')&&recordGameFailure(e)
}
function frame(now){requestAnimationFrame(frame);try{frame2(now)}catch(e){if(typeof handleGraphicsTintFailure==='function'&&handleGraphicsTintFailure(e))return;recordGameFailure(e);try{drawError()}catch(_){X.fillStyle='#400';X.fillRect(0,0,CW,CH);X.fillStyle='#fff';X.fillText('Runtime error — simulation stopped',20,40)}}}
let lastAutoSaveAt=-60000;
/* Frame delta spans the *previous* game callback and browser time before this
 * callback. The residual is unattributed (vsync, compositor/GPU, throttling,
 * unrelated tasks); it is NOT proof that the browser sat idle. */
/* Controller-friendly Xbox Edge experiment: median RAF intervals over a
 * fixed scene. Run only in the offline bundled test match, never in multiplayer.
 * Freeze simulation during measurements, not the visual renderer. Save and
 * restore prior game speed; comparison is invalidated if the tab is hidden. */
function exitGameError(){
 if(window.CK_NET&&window.CK_NET.snapshot().roomCode)window.CK_NET.leaveToTitle();
 else mode='title';
 menu=place=null;CK_ERR=null;acc=0;
}
function frame2(now){
 if(typeof xboxSetup==='function'&&mode!=='error'){last=now;xboxSetup();return}
 if(typeof battleReportView==='function'){battleReportView(now);last=now;return}
 const timing=!!perfHud,loopStart=timing?performance.now():0,rafMs=Math.max(0,now-last);
 if(typeof finishBattleSample==='function'&&(battleTiming.pending||battleTiming.last))
  finishBattleSample(rafMs,battleTimingActive());
 if(typeof battleReportView==='function'){last=now;return}
 if(typeof resetGraphicsTraceFrame==='function')resetGraphicsTraceFrame();
 if(timing){perfFrameIntervalMs=rafMs;perfGapMs=outsideGameLoopMs(rafMs,perfLoopMs)}
 else perfLoopMs=0;
 try{
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if(canvasBenchmark)sampleCanvasBenchmark(now,rafMs);
  else sampleAdaptivePicture(now,rafMs);
  const padStart=timing?performance.now():0;
  readPad();
  desktopInput.frame(dt);
  if(timing)perfPadMs=performance.now()-padStart;
  if(typeof battleBitmaps!=='undefined'&&battleBitmaps&&!bitmapWorldActive(battleBitmaps))closeBattleBitmaps();
  if(mode==='error'){
   if(E[0]||E[1])exitGameError();
   drawError();return;
  }
  if(GRAPHICS_RECOVERY.lost.size&&!window.CK_NET?.isRunning?.()){acc=0;return}
  if(checkGraphicsRestoreReadiness()&&mode==='play'){mode='pause';acc=0}
  const controlStart=timing?performance.now():0;
  if(typeof syncArtScope==='function')syncArtScope();
  const loading=()=>typeof artScope!=='undefined'&&(artScope.pending||artScope.fetching);
  if(mode!=='play'||!loading()||window.CK_NET?.isRunning?.())ctl(dt);
  if(typeof syncArtScope==='function')syncArtScope();
  const bitmapLoading=typeof battleBitmaps!=='undefined'&&battleBitmaps&&waitingForBattleBitmaps();
  if((loading()||bitmapLoading)&&(mode==='play'||mode==='pause')&&!window.CK_NET?.isRunning?.()){
   acc=0;X=WORLD_X;X.setTransform(DPR,0,0,DPR,0,0);
   X.fillStyle='#0c1723';X.fillRect(0,0,CW,CH);
   tx('Preparing battlefield…',CW*.4,CH*.5,26,'#fff2cf');return;
  }
  // Resume inputs keep their mappings, but cannot advance the simulation
  // until the restored native roster has passed its residency check.
  if(graphicsRestorePending()&&mode==='play'){mode='pause';acc=0}
  if(timing)perfControlMs=performance.now()-controlStart;
  const simStart=performance.now();perfStepCount=0;
  if(mode==='play'){
   acc+=dt*gs;
   const timeFixtureTicks=timing&&perfTestMatch&&!canvasBenchmark&&!document.hidden&&!window.CK_NET?.isRunning?.();
   // Stop a multi-step frame on the requested tick so it actually gets drawn.
   const checkpoint=timeFixtureTicks&&typeof nextBattleCheckpoint==='function'&&battleTimingActive()
    ?nextBattleCheckpoint():0;
   while(acc>=DT&&mode==='play'){
    if(checkpoint&&Math.round(S.t*30)>=checkpoint)break;
    const tickStart=timeFixtureTicks?performance.now():0;
    step(DT);perfStepCount++;
    if(timeFixtureTicks)sampleFixtureTick(performance.now()-tickStart);
    if(window.CK_NET&&typeof window.CK_NET.onSimulationStep==='function')window.CK_NET.onSimulationStep();acc-=DT;
   }
   if(S&&!perfTestMatch&&!(window.CK_NET&&window.CK_NET.isRunning())&&now-lastAutoSaveAt>=60000){lastAutoSaveAt=now;saveG(true)}
  }
  perfStepMs=performance.now()-simStart;perfStepPeak=Math.max(perfStepPeak,perfStepMs);
  // During the opt-in pacing test keep RAF, controller reads and sampling active,
  // but issue absolutely no Canvas2D updates for frozen stages. This reveals
  // whether slow callbacks persist without any game canvas redraw/presentation.
  const frozenCanvas=canvasBenchmark?.kind==='pacing'&&CK_PACING_BENCH_STAGES[canvasBenchmark.phase]?.skip;
  const measureBattle=typeof battleTimingActive==='function'&&battleTimingActive();
  const drawStart=performance.now();
  if(frozenCanvas||GRAPHICS_RECOVERY.lost.size)perfDrawMs=0;
  else{draw(dt);perfDrawMs=performance.now()-drawStart;perfDrawPeak=Math.max(perfDrawPeak,perfDrawMs);
   if(measureBattle&&battleTimingActive()&&GRAPHICS_TRACE.frame.battleRendered)GRAPHICS_TRACE.frame.battleDrawn=true;
  }
 }finally{
  if(timing)perfLoopMs=performance.now()-loopStart;
  if(typeof GRAPHICS_TRACE!=='undefined')captureGraphicsTraceFrame(now,rafMs);
 }
}
function sset(){try{localStorage.setItem('ck_set',JSON.stringify({ui,br,msz,diff,aiDifficultyVersion:2,vm,scoreLimit,mt,mapLayout,civ,zm,gq,aip,kingdoms,startRes,startArmy,startAge,startVillagers,gameMode,perfHud,vol:VOL,rmb,snd,mus,camspd,cspd,dz,dzr,buttonStyle:padPrompts.preference}))}catch(e){}}
try{hs=[0,1,2].some(n=>!!localStorage.getItem(skey(n)))||!!localStorage.getItem('ck_autosave')}catch(e){}
try{BM=JSON.parse(localStorage.getItem('ck_map'))||{}}catch(e){}
try{
 const st=JSON.parse(localStorage.getItem('ck_set')||'null');
 if(st&&typeof st==='object'&&!Array.isArray(st)){
  const setting=(value,min,max,fallback)=>Number.isFinite(value)&&value>=min&&value<=max?value:fallback;
  padPrompts.restore(st.buttonStyle);
  ui=[.8,1,1.25,1.5].includes(st.ui)?st.ui:ui;
  br=setting(st.br,.6,1.5,br);
  msz=Number.isInteger(st.msz)?cl(st.msz,0,3):msz;
  if(Number.isInteger(st.diff))diff=cl(st.aiDifficultyVersion===2?st.diff:[1,2,4][cl(st.diff,0,2)],0,5);
  vm=cl(st.vm|0,0,6);
  scoreLimit=SCORE_LIMITS.includes(st.scoreLimit)?st.scoreLimit:1200;
  mt=cl(st.mt|0,0,MT.length-1);
  mapLayout=cl(st.mapLayout|0,0,13);
  if(mapLayout)applyMapLayout();
  civ=cl(st.civ|0,0,CIV.length-1);
  zm=setting(st.zm,.8,3,zm);
  TW=64*zm;TH=32*zm;
  gq=Number.isInteger(st.gq)?cl(st.gq,0,2):gq;
  for(const key of Object.keys(VOL))VOL[key]=setting(st.vol?.[key],0,1,VOL[key]);
  camspd=setting(st.camspd,.5,2,camspd);
  cspd=setting(st.cspd,.5,2,cspd);
  dz=setting(st.dz,.05,.4,dz);
  dzr=setting(st.dzr,.05,.4,dzr);
  aip=cl(st.aip|0,0,6);
  kingdoms=[2,3,4].includes(st.kingdoms)?st.kingdoms:kingdoms;
  startRes=cl(st.startRes|0,0,5);
  startArmy=cl(st.startArmy|0,0,3);
  startAge=cl(st.startAge|0,0,3);
  startVillagers=st.startVillagers===undefined?1:cl(st.startVillagers|0,0,3);
  gameMode=cl(st.gameMode|0,0,2);
  perfHud=st.perfHud?1:0;
  rmb=st.rmb===0?0:1;
  snd=st.snd===0?0:1;
  mus=st.mus===0?0:1;
 }
}catch(e){}
rs();
if(window.CK_STORAGE)window.CK_STORAGE.restoreMissing().then(()=>refreshSlots()).catch(()=>{});
try{if('serviceWorker' in navigator&&window.location&&window.location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})}catch(e){}
try{const ael=document.getElementById('ck-assets');if(ael&&ael.textContent&&ael.textContent.trim()!=='{}')loadAssetPack(JSON.parse(ael.textContent));if(window.CK_ASSETS)loadAssetPack(window.CK_ASSETS)}catch(e){};
fetch('./assets/atlas-manifest.json',{cache:'no-cache'})
 .then(r=>{if(!r.ok)throw Error('Asset manifest unavailable');return r.json()})
 .then(pack=>{if(pack&&typeof pack==='object')loadAssetPack(pack)})
 .catch(()=>{}) // Preserve procedural fallback when offline installation is incomplete.
 .then(()=>{if(typeof artScope!=='undefined')artScope.fetching=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});addEventListener('blur',autoPause);
desktopInput.install();
addEventListener('keydown',e=>{
 if(xboxSetup)return;
 if(e.target?.closest?.('.ck-room-overlay,input,textarea,select,[contenteditable]')||e.isComposing)return;
 if(mode==='play'){desktopInput.keydown(e);return}
 if(mode==='multiplayer')return;
 if(mode==='remap'&&e.key==='Escape'){e.preventDefault();rw=0;mode=rbk;return}
 if(mode==='error'&&['Escape','Enter'].includes(e.key)){e.preventDefault();exitGameError();return}
 if(mode==='pause'&&['F3','F10'].includes(e.key)){
  e.preventDefault();if(!e.repeat){desktopInput.activate();menuPress(1)}return;
 }
 if(mode==='tree'&&e.key==='F5'){e.preventDefault();if(!e.repeat)menuPress(1);return}
 menuKey(e);if(e.key&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','Escape','Tab','PageUp','PageDown'].includes(e.key))e.preventDefault()},{passive:false});
addEventListener('click',pointMenu);
addEventListener('wheel',event=>{
 if(mode==='play'){desktopInput.wheel(event);return}
 if(event.target!==cv||!event.deltaY||!['setup','civilizations','tree','title','pause','camp','slots','opts','info','brief'].includes(mode))return;
 desktopInput.activate();
 menuPress(event.deltaY>0?13:12);
},{passive:true});
addEventListener('contextmenu',e=>{if(!e.target?.closest?.('.ck-room-overlay'))e.preventDefault()});addEventListener('wheel',e=>{if(!e.target?.closest?.('.ck-room-overlay'))e.preventDefault()},{passive:false});
// Exceptions in event/microtask and audio callbacks do not enter the RAF
// try/catch. Surface a single diagnostic rather than silently abandoning play.
addEventListener('error',e=>{recordAsyncGameFailure(e?.error||new Error(e?.message||'Uncaught browser error'))});
addEventListener('unhandledrejection',e=>{if(recordAsyncGameFailure(e?.reason||new Error('Unhandled promise rejection')))e.preventDefault?.()});
setInterval(()=>{try{aTick()}catch(e){if(!recordAsyncGameFailure(e))console.error('[Crown & Kingdoms] Audio tick error',e)}},120);
['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{if(aInit()&&AC.state==='suspended')AC.resume().catch(()=>{})},{passive:true}));
// Edge exposes controller events and renderer evidence, not its settings UI.
function openXboxSetup(){
 if(typeof unitCachePolicy==='undefined'||(!unitCachePolicy.xbox&&!unitCachePolicy.offerSetup))return null;
 const dialog=document.getElementById('ck-xbox-setup');
 if(!dialog?.showModal)return null;
 const help=dialog.querySelector('#ck-setup-help');
 const hardware=unitCachePolicy.detection==='adapter'||(unitCachePolicy.xbox&&battleRenderer().startsWith('hardware · '));
 function finish(){
  quarantineGamepadInput();
  xboxSetup=null;
  dialog.close();
  cv.focus();
 }
 if(!unitCachePolicy.xbox){
  dialog.querySelector('#ck-setup-title').textContent='Playing on Xbox?';
  const desktop=document.createElement('button');
  desktop.type='button';
  desktop.textContent='Continue on PC';
  desktop.addEventListener('click',finish);
  dialog.appendChild(desktop);
  // Avoid mapping a browsing-mode Enter directly to the PC button.
  dialog.querySelector('#ck-setup-title').tabIndex=-1;
  dialog.querySelector('#ck-setup-title').autofocus=true;
 }
 if(hardware){
  dialog.querySelector('#ck-setup-graphics').hidden=true;
  dialog.querySelector('#ck-setup-pad').textContent='Game controls';
 }
 const confirm='Edge hides the graphics switch. Once it’s green, press X on your controller to confirm and play.';
 help.textContent=hardware?'Xbox graphics detected. Press A on your controller to play.':confirm;
 dialog.addEventListener('cancel',event=>event.preventDefault());
 dialog.showModal();
 return ()=>{
  if(document.hidden||!document.hasFocus())return;
  readPad();
  if(!pad||gpErr)return;
  if(padNeedsNeutral){
   const hint=hardware?'Release the button, then press A to play.':'Release the button. '+confirm;
   if(help.textContent!==hint)help.textContent=hint;
   return;
  }
  if(!(hardware?ER[0]:ER[2])){
   if(!hardware&&ER[0])help.textContent='Controller input received. '+confirm;
   return;
  }
  finish();
 };
}
let xboxSetup=openXboxSetup();
requestAnimationFrame(frame);

installCanvasRecovery(cv);installCanvasRecovery(hudCanvas);
