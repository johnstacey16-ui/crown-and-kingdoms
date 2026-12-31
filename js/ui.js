function drawPerfOverlay(dt){
 if(!perfHud||(mode!=='play'&&mode!=='pause')||!S)return;
 const frameMs=perfFrameIntervalMs>0?perfFrameIntervalMs:dt*1000,instant=frameMs>0?1000/frameMs:0;perfFps=perfFps?perfFps*.85+instant*.15:instant;
 const current=Number(instant.toFixed(2));
 if(mode==='pause'){
  const report=typeof currentBattleReport==='function'&&currentBattleReport();
  if(report){
   X.fillStyle='#05080e';X.fillRect(0,48,CW,34);
   tx('Adapter '+report.renderer,10,61,12,'#fff','left',CW-20);
   tx(report.size+' · '+report.memory+' · '+report.status,10,77,12,'#fff','left',CW-20);
  }
  // The test save initially pauses: expose drawing/RAF cost before any ticks,
  // above the pause menu so the diagnostic never covers Resume or its controls.
  const size=Math.min(13,Math.max(8,(CW-20)/75));
  X.fillStyle='rgba(5,8,14,.95)';X.fillRect(0,0,CW,48);
  tx('PAUSED  '+current+' FPS  |  RAF '+frameMs.toFixed(1)+' ms  |  DRAW '+perfDrawMs.toFixed(1)+' ms',10,19,size,'#f8fafc');
  tx('SIM '+perfStepMs.toFixed(1)+' ms / '+perfStepCount+' ticks  |  GAP '+perfGapMs.toFixed(1)+' ms  |  SCALE '+Math.round(perfRenderScale*100)+'%',10,38,size,'#cbd5e1');
  return;
 }
 if(typeof battleTimingActive==='function'&&battleTimingActive()){
  if(battleTiming.last)drawCompletedBattlePanel(battleTiming);
  else tx('PERF  Waiting for a completed frame',21,81,12,'#f8e6b5');
  return;
 }
 const names=['Blue','Red','Purple','Gold'],w=S.teamN>2?520:480,x=12,y=62,h=(perfFlatField||perfLayerMode?226:208)+(canvasBenchmark?23:canvasBenchSummary?(canvasBenchSummary.kind==='layers'||canvasBenchSummary.kind==='pacing'||canvasBenchSummary.kind==='objects'||canvasBenchSummary.kind==='units')?68:46:0);
 X.fillStyle='rgba(5,8,14,.88)';X.fillRect(x,y,w,h);X.strokeStyle='rgba(201,162,74,.7)';X.lineWidth=1;X.strokeRect(x+.5,y+.5,w-1,h-1);
 tx('PERF  '+current+' FPS  '+frameMs.toFixed(1)+' ms | smooth '+perfFps.toFixed(1)+' | '+S.us.length+' units  '+S.bs.length+' buildings',x+9,y+17,12,'#f8fafc');
 const teamCounts=new Array(S.teamN).fill(0);for(const u of S.us)if(Number.isInteger(u.t)&&u.t>=0&&u.t<S.teamN)teamCounts[u.t]++;
 let xx=x+9;for(let t=0;t<S.teamN;t++){const label=names[t]+' '+teamCounts[t];tx(label,xx,y+36,12,teamColor(t));xx+=label.length*7.2+17}
 tx('SIM '+perfStepMs.toFixed(2)+' ms / '+perfStepCount+' ticks (peak '+perfStepPeak.toFixed(2)+')  |  DRAW '+perfDrawMs.toFixed(2)+' ms (peak '+perfDrawPeak.toFixed(2)+')',x+9,y+54,11,'#cbd5e1');
 tx('CHUNK '+perfChunksMs.toFixed(1)+'  TILE '+perfTilesMs.toFixed(1)+'  FOG '+perfFogMs.toFixed(1)+'  WORLD '+perfObjectsMs.toFixed(1)+'  FX '+perfEffectsMs.toFixed(1)+'  UI '+perfUiMs.toFixed(1)+' ms',x+9,y+72,11,'#cbd5e1');
 tx('NODE '+perfNodeMs.toFixed(1)+' ('+perfNodeCount+')  BLD '+perfBuildingMs.toFixed(1)+' ('+perfBuildingCount+')  UNIT '+perfUnitMs.toFixed(1)+' ('+perfUnitCount+') ms',x+9,y+90,11,'#f8e6b5');
 tx('LOOP '+perfLoopMs.toFixed(1)+'  PAD '+perfPadMs.toFixed(1)+'  CTL '+perfControlMs.toFixed(1)+'  GAP '+perfGapMs.toFixed(1)+' ms',x+9,y+108,11,'#cbd5e1');
 const tab=document.visibilityState==='hidden'?'HIDDEN':document.visibilityState==='visible'?'VISIBLE':'UNKNOWN',focus=typeof document.hasFocus==='function'?(document.hasFocus()?'YES':'NO'):'?';
 if(typeof fixtureTickWindow!=='undefined'&&fixtureTickWindow&&perfTestMatch&&!canvasBenchmark)
  tx('TICKS >16ms '+fixtureTickWindow.over+'/'+fixtureTickWindow.n,x+w-9,y+126,10,'#f8e6b5','right');
 tx('RAF '+perfFrameIntervalMs.toFixed(1)+' ms  |  TAB '+tab+'  FOCUS '+focus+'  LOSS '+GRAPHICS_RECOVERY.losses,x+9,y+126,11,'#cbd5e1');
 tx('CANVAS '+cv.width+'x'+cv.height+'  SCALE '+Math.round(perfRenderScale*100)+'%  DPR '+DPR.toFixed(2)+'  ZOOM '+zm.toFixed(2),x+9,y+144,11,'#f8e6b5');
 tx('TINT  HIT '+TEAM_FRAME_CACHE.hits+'  NEW '+TEAM_FRAME_CACHE.creations+'  EVICT '+TEAM_FRAME_CACHE.evictions+'  CACHE '+(TEAM_FRAME_CACHE.pixels*4/1048576).toFixed(1)+' MiB  |  TROOP CROPS '+TROOP_TEXTURE_LRU.size,x+9,y+162,11,'#cbd5e1');
 if(typeof GRAPHICS_TRACE!=='undefined'){
  const t=GRAPHICS_TRACE,f=t.frame,last=t.frames[(t.next+119)%120],mb=n=>(n/1048576).toFixed(1);
  const trial=typeof UNIT_READ_MODE!=='undefined'&&perfTestMatch&&UNIT_READ_MODE;
  X.fillStyle='rgba(5,8,14,.88)';X.fillRect(x,y+h+3,w,trial==='probe'?279:trial==='reuse'?228:211);
  tx('FRAME TINT '+f.tints+' CROP '+f.crops+' READ '+f.readbackPixels+'px EVICT '+f.tintEvictions+'/'+f.cropEvictions,x+9,y+h+17,10,'#cbd5e1');
  tx('ATLAS FIRST DRAW '+f.firstDrawMs.toFixed(2)+'ms (proxy) FREE '+f.surfaceReleases,x+9,y+h+34,10,'#cbd5e1');
  if(last)tx('RETAINED '+last.liveCanvases+' canvases '+mb(last.canvasBytes)+'MiB | EST + ATL '+mb(last.nativeEstimateBytes)+'MiB',x+9,y+h+51,10,'#cbd5e1');
  if(last)tx('TINT POOLS: TROOP '+mb(last.troopTintPixels*4)+'/'+mb(last.troopTintLimit*4)+'MiB BUILD '+mb(last.buildingTintPixels*4)+'/'+mb(last.buildingTintLimit*4)+'MiB',x+9,y+h+68,10,'#cbd5e1');
  if(last)tx('PREP '+last.tintWarmStatus+' '+last.tintWarmRemaining+' left | NEW '+f.warmCreations+'/4 SKIP '+last.tintWarmSkipped,x+9,y+h+85,10,'#cbd5e1');
  if(last)tx('NEXT '+last.tintPredRemaining+' pending | NEW '+f.predictCreations+' SKIP '+f.predictSkipped+' CAP '+last.tintPredCapHits,x+9,y+h+102,10,'#cbd5e1');
  if(last)tx('HINT HELD '+last.tintPredResident+' CLAIM '+f.predictClaims+' RECLAIM '+f.predictDiscards,x+9,y+h+119,10,'#cbd5e1');
  tx('UNIT OVERFLOW '+f.transientTints+' REUSE '+f.transientPixelHits+' CAP '+f.tintCapHits+' SURF '+f.transientSurfaces+' RESIZE '+f.transientResizes,x+9,y+h+136,10,'#cbd5e1');
  const ms=n=>n.toFixed(1),line=(label,offset)=>tx(label,x+9,y+h+offset,10,'#f8e6b5');
  line('UNIT ms  READ '+ms(f.unitReadMs)+'  TINT '+ms(f.unitTintMs)+'  CANVAS '+ms(f.unitCanvasMs)+'  WRITE '+ms(f.unitWriteMs)+'  CROP '+ms(f.unitCropMs)+'  DRAW '+ms(f.unitDrawMs),153);
  line('UNIQUE / FRAME  TINT '+f.tintDemand+' ('+mb(f.tintDemandPixels*4)+' MiB)  CROP '+f.cropDemand+' ('+mb(f.cropDemandPixels*4)+' MiB)',170);
  line('CROP HELD '+TROOP_TEXTURE_LRU.size+'/'+TROOP_TEXTURE_ENTRY_LIMIT+'  '+mb(troopTexturePixels*4)+'/'+mb(TROOP_TEXTURE_PIXEL_LIMIT*4)+' MiB  |  PARENT EVICT '+f.cropParentEvictions,187);
  line('LIMIT HITS  TINT POOL '+f.troopPoolPressure+'  GLOBAL '+f.globalTintPressure+'  |  CROP ENTRIES '+f.cropEntryPressure+'  PIXELS '+f.cropPixelPressure,204);
  if(trial==='probe'){
   const p=f.readProbe;
   for(const [i,group] of UNIT_READ_TEST.windows.entries()){
    const a=group.mean;
    const label=i?'SYNC':'DIRECT';
    line(a?label+' n='+group.samples.length+' '+Math.round(a.pixels/1000)+'k px | avg ms A '+ms(a.drawMs)+' S '+ms(a.syncMs)+' FULL '+ms(a.fullMs)+' REP '+ms(a.repeatMs)+' CPU '+ms(a.controlMs):label+' waiting',255+i*17);
   }
   if(p)line('LOAD decode '+(p.decode?(p.decode.ok?'ready ':'fallback ')+ms(p.decode.ms)+' ms':'unknown')+' | CPU WRITE '+ms(p.writeMs)+' READ '+ms(p.controlMs)+' ms',238);
   line(p?'SAMPLE '+p.pixels+'px  ATLAS '+ms(p.drawMs)+'  SYNC '+(p.sync?ms(p.syncMs):'off')+'  FULL '+ms(p.fullMs)+'  REPEAT '+ms(p.repeatMs)+' ms':'SAMPLE waiting for unit read',221);
  }
  if(trial==='reuse')line('SOURCE REUSE '+f.rawHits+' hits  '+mb(UNIT_READ_TEST.bytes)+'/'+(unitSourceLimit()/1048576)+' MiB',221);
 }
 const saveStat=perfSaveMetrics;
 tx('SAVE '+(saveStat.kind==='NONE'?'waiting for next checkpoint':saveStat.kind+' '+(saveStat.ok?'OK':'FAILED')+' '+saveStat.total.toFixed(1)+'ms  PEAK '+saveStat.peak.toFixed(1)+'ms  N '+saveStat.count+(saveStat.failures?'  ERR '+saveStat.failures:'')),x+9,y+180,11,'#f8e6b5');
 if(saveStat.kind!=='NONE')tx('JSON '+saveStat.serialize.toFixed(1)+'ms  WRITE '+saveStat.storage.toFixed(1)+'ms  SIZE '+Math.round(saveStat.bytes/1024)+'KiB',x+9,y+198,11,'#f8e6b5');
 if(!canvasBenchmark){
  if(perfFlatField)tx('TEST: FLAT FIELD - world graphics temporarily hidden',x+9,y+216,11,'#fbd38d');
  else if(perfLayerMode===1)tx('TEST: TERRAIN ONLY - units/buildings temporarily hidden',x+9,y+216,11,'#fbd38d');
  else if(perfLayerMode===2)tx('TEST: OBJECTS ONLY - terrain temporarily hidden',x+9,y+216,11,'#fbd38d');
 }
 if(canvasBenchmark){
  const b=canvasBenchmark,percent=b.start===null?0:Math.min(100,Math.max(0,(performance.now()-b.start)/CK_CANVAS_BENCH_STAGE_MS*100));
  const step=b.kind==='layers'?CK_LAYER_BENCH_STAGES[b.phase].label:b.kind==='pacing'?CK_PACING_BENCH_STAGES[b.phase].label:b.kind==='objects'?CK_OBJECT_BENCH_STAGES[b.phase].label:b.kind==='units'?CK_UNIT_BENCH_STAGES[b.phase].label:Math.round(CK_CANVAS_BENCH_STAGES[b.phase]*100)+'%';
  tx('AUTO BENCH '+(b.phase+1)+'/'+(b.kind==='layers'||b.kind==='pacing'||b.kind==='objects'||b.kind==='units'?5:4)+'  '+step+'  '+percent.toFixed(0)+'% complete | AI paused',x+9,y+216,11,'#fbd38d');
 }else if(canvasBenchSummary){
  const f=i=>{const r=canvasBenchSummary.results[i];return r&&r.ms?Math.round(1000/r.ms)+' FPS':'N/A'};
  if(canvasBenchSummary.kind==='layers'){
   tx('MEDIAN FPS: FULL '+f(0)+'  TERRAIN '+f(1)+'  OBJECTS '+f(2),x+9,y+216,11,'#fbd38d');
   tx('FLAT '+f(3)+'  FULL REPEAT '+f(4),x+9,y+234,11,'#fbd38d');
   tx('All original graphics restored | AI running',x+9,y+252,11,'#fbd38d');
  }else if(canvasBenchSummary.kind==='objects'){
   tx('MEDIAN FPS: ALL '+f(0)+'  UNITS '+f(1)+'  BUILDINGS '+f(2),x+9,y+216,11,'#fbd38d');
   tx('RESOURCES '+f(3)+'  ALL REPEAT '+f(4),x+9,y+234,11,'#fbd38d');
   tx('Original graphics restored | AI running',x+9,y+252,11,'#fbd38d');
  }else if(canvasBenchSummary.kind==='units'){
   tx('MEDIAN FPS: UNITS '+f(0)+'  SPRITES '+f(1)+'  GROUND '+f(2),x+9,y+216,11,'#fbd38d');
   tx('NONE '+f(3)+'  UNITS REPEAT '+f(4),x+9,y+234,11,'#fbd38d');
   tx('Original unit graphics restored | AI running',x+9,y+252,11,'#fbd38d');
  }else if(canvasBenchSummary.kind==='pacing'){
   tx('MEDIAN FPS: FULL '+f(0)+'  FROZEN FULL '+f(1)+'  FLAT '+f(2),x+9,y+216,11,'#fbd38d');
   tx('FROZEN FLAT '+f(3)+'  FULL REPEAT '+f(4),x+9,y+234,11,'#fbd38d');
   tx('All graphics restored | AI running',x+9,y+252,11,'#fbd38d');
  }else{
   tx('MEDIAN FPS: 100% '+f(0)+'  | 75% '+f(1)+'  | 50% '+f(2),x+9,y+216,11,'#fbd38d');
   tx('100% repeat '+f(3)+'  |  Full graphics restored',x+9,y+234,11,'#fbd38d');
  }
 }

}

const ovr=()=>{const w=Math.min(CW-80,(CH-190)*2)|0;return{x:(CW-w)/2,y:(CH-w/2)/2+12,w,h:w/2}};
function drawOv(){const o=ovr();X.fillStyle='rgba(0,0,0,.85)';X.fillRect(0,0,CW,CH);minimapDraw(o,2);tx('OVERVIEW'+(S.teamN>2?'    Blue: You  Red/Purple/Gold: rivals':'')+buttonHint('    LS: cursor   Y: focus   B / RB / View: close'),CW/2,o.y-16,S.teamN>2?17:22,'#f2c14e','center')}

/* Technology tree, objectives and controller help screens. Shared engine state is read when called. */
/* Display the real civilization-eligible lines, not raw generic building data.
 * The same trOf / rsOf gates protect solo and authenticated multiplayer. */
function treeLines(){return treeRows(technologyTreeModel(0,S))}
function treeRows(model){
 const c=CIV[model.civilizationId];
 if(!c)return [['Civilization unavailable','No technology data for this kingdom']];
 const rows=[['Civilization: '+c.n,c.d]];
 for(const entry of model.buildings){
  const tr=entry.units.map(u=>u.name);
  const research=entry.research.map(t=>t.name);
  rows.push([entry.name+' ('+(typeof rulesetAgeName==='function'?rulesetAgeName(model.civilizationId,entry.age):AG[entry.age].n)+')',
   (entry.reason?'Unlock: '+entry.reason+'. ':'')+
   (tr.length?'Units: '+tr.join(', ')+'. ':'')+
   (research.length?'Tech: '+research.join(', '):'')]);
 }
 return rows;
}
function treePageRows(height){
 return Math.max(4,Math.min(9,Math.floor((height-280)/44)));
}
function treeCostLabel(cost){
 return Object.entries(cost||{}).filter(([_,n])=>Number.isFinite(n)&&n>0)
  .map(([k,n])=>n+({f:'F',w:'W',g:'G',s:'S'}[k]||k)).join(' ')||'Free';
}
function treeFit(value,width,size){
 const str=String(value??''),cap=Math.max(1,Math.floor(width/(size*.58)));
 return str.length>cap?str.slice(0,Math.max(0,cap-1))+'…':str;
}
// The opening row uses the same left/right controls to page through bonuses.
function treeLayout(){
 const margin=Math.min(40,Math.max(10,CW*.04),Math.max(10,(CH-330)/2)),left=margin+18;
 return {margin,left,width:CW-2*left};
}
function treeBonuses(model){
 const {width}=treeLayout(),size=CW>=850?17:14;
 const lines=infoWrap(CIV[model.civilizationId]?.d||'',width,size);
 const perPage=Math.floor(100/(size+3));
 return {lines,perPage,size,count:Math.max(1,Math.ceil(lines.length/perPage))};
}
// Slot zero shows the building. Further slots follow its eligible roster.
let treeSlot=0;
function treeCtl(){
 if(E[1]||E[0]||E[9]){
  if(civilizationPicker?.tree){civilizationPicker.tree=null;mode='civilizations'}
  else mode='pause';
  return;
 }
 if(!E[12]&&!E[13]&&!E[14]&&!E[15])return;
 const model=currentTreeModel(),buildings=model.buildings;
 if(E[12]||E[13]){
  tsc=(tsc+(E[13]?1:-1)+buildings.length+1)%(buildings.length+1);
  treeSlot=0;return;
 }
 const b=buildings[tsc-1];
 const delta=E[15]?1:-1;
 if(b){
  const order=treeBranches(b,model.civilizationId).order;
  const index=Math.max(0,order.indexOf(treeSlot));
  treeSlot=order[(index+delta+order.length)%order.length];
 }else{
  const count=treeBonuses(model).count;
  treeSlot=(treeSlot+delta+count)%count;
 }
}
// Supplement command tooltips for effects applied by simulation rules.
const TREE_EFFECTS={
 rorWoodworking:'Wood gathering +10%, carry +2, missile attack +1.',rorArtisanship:'Another +10% wood work, +2 carry and +1 missile attack.',rorCraftsmanship:'Another +10% wood work, +2 carry and +1 missile attack.',rorStoneMining:'Stone work +15%, carry +3; Slingers +1 attack.',rorSiegecraft:'Stone work and carry increase again; stronger Slingers and stone throwers.',rorGoldMining:'Gold gathering +15% and carry +3.',rorCoinage:'Gold gathering and carry increase again; trade gold +15%.',rorDomestication:'Farms hold 50 additional food.',rorPlow:'Farms hold 75 additional food.',rorIrrigation:'Farms hold 100 additional food.',rorSmallWalls:'Unlocks stone Walls and Gates.',rorMediumWalls:'Walls and Gates gain 50% base health.',rorFortifiedWalls:'Walls and Gates have twice base health.',rorWatchTower:'Unlocks Watch Towers with 5 attack.',rorSentryTower:'6 attack; improved tower health and range.',rorGuardTower:'8 attack; improved tower health and range.',rorBallistaTower:'18 attack; improved tower health and range.',
 chronVeteranChiliarchs:'Recruitment Doctrines give 33% more training speed.',chronEnds:'Fortified Outposts gain larger healing auras.',
 chronPezhetairoi:'Phalangite minimum range is halved.',chronSarissophoroi:'Companion Cavalry gain a speed and damage charge.',
 chronOdomantian:'Infantry and cavalry earn gold from hostile military kills.',chronDii:'Spearmen, infantry and Rhomphaia Warriors gain resources from building damage.',
 chronBessian:'Melee infantry and cavalry strip armour from enemy troops.',chronPeltasts:'Skirmisher javelins pierce to a target behind the first.',
 chronVadhavadha:'Sannahya elephant trample is stronger and wider.',chronLeafShafts:'Pattiyodha Longbowmen deal extra damage at close range.',
 chronVedic:'Each paid Academy technology adds 2% villager work rate, up to 20%.',chronSkandhavaras:'Unlock Emplacements at individual Forts.',
 macDoctrine:'This production building recruits military 15% faster.',macFortOutpost:'Upgrade this Outpost into a defensive healing position.',purEmplacement:'Upgrade this Fort to gain another arrow and extra range.',
 elitePhalangite:'Phalangites gain health and attack.',eliteSannahya:'Sannahyas gain health and attack.',eliteCompanion:'Companions gain health and attack.',eliteRhomphaia:'Rhomphaia Warriors gain health and attack.',elitePattiyodha:'Pattiyodha Longbowmen gain health and attack.',chronBattleDrills:'Infantry move 10% faster.',
 chronSparabaras:'Nearby Spearmen grant pierce armour. Excludes Reed Arrows.',
 chronScythed:'Persian Chariots trample a wider radius. Excludes Karda.',
 chronReed:'Bowmen, ranged Immortals and Galleys attack faster. Excludes Sparabaras.',
 chronKarda:'Infantry and archers gain health. Excludes Scythed Chariots.',
 chronTaxiarchs:'Larger, stronger Strategos aura. Excludes Iphicratean Tactics.',
 chronEisphora:'Half of Hoplite gold cost moves to food. Excludes Delian League.',
 chronIphicratean:'Skirmishers periodically fire a stronger shot. Excludes Taxiarchs.',
 chronDelian:'Bowmen move faster. Excludes Eisphora.',
 chronHelot:'Villagers, Spearmen and Skirmishers train faster. Excludes Xyphos.',
 chronKrypteia:'Infantry receive less counter damage. Excludes Peloponnesian League.',
 chronXyphos:'Hoplites and Monoremes gain attack near enemies. Excludes Helot Levies.',
 chronPelLeague:'Warships recruit faster; Forts generate gold. Excludes Krypteia.',
 athEconomicPolicy:'Villagers work 15% faster. Replaces the prior policy.',
 athNavalPolicy:'Ships cost 15% less and train 20% faster. Replaces prior policy.',
 athMilitaryPolicy:'Melee troops train faster and earn gold on military kills.',
 persEconomicTown:'This Town Centre improves nearby villager gathering.',
 persMilitaryTown:'This Town Centre accelerates nearby military production.',
 persDefensiveTown:'This Town Centre gains 25% health and two arrows.',
 eliteImmortal:'Both Immortal weapons gain health and attack.',
 eliteStrategos:'Strategoi gain health and attack.',
 eliteHippeus:'Hippeis gain health and attack.',
 eliteHoplite:'Hoplites gain health and attack.',

 gambesons:'+1 pierce armour for the Militia line, Varangian Guards and Fire Lancers.',
 eliteTarkan:'+50 HP, +3 attack, +1 pierce armour, +2 sight and stronger building attacks.',
 eliteFireLancer:'+20 HP, +1 attack, +1 armour and stronger cavalry counters.',
 heavyRocketCart:'+20 HP, +2 pierce armour, +1 range and 10 rockets. Can fell trees.',
 eliteGenitour:'+5 HP, +1 attack and +1 sight. Trains in 23s and counters mounted archers.',
 heavyMountedXbow:'+10 HP, +1 attack. Trains in 30s before bonuses.',
 cranequins:'Mounted Crossbowmen gain +1 range and +2 attack against infantry.',
 eliteVarangian:'+10 HP, +4 attack, +1 pierce armour and +1 sight. Guards earn gold in combat.',
 eliteSteppe:'+15 base HP, +3 attack, +1 pierce armour. Trains in 20s before bonuses.',
 eliteLongbowman:'+5 HP, +1 attack, +1 range and +1 pierce armour.',
 sanctity:'Monks and Warrior Priests gain 15 HP.',gath:'Workers gather 25% faster.',carry:'Workers carry 5 more resources.',
 demolitionShip:'Demolition Rafts become stronger Demolition Ships.',heavyDemolition:'Demolition Ships gain HP, attack, hull armour and blast radius.',ordonnanceCompanies:'Mounted Crossbowmen cost 40% less gold.',ut2p:'Siege Workshop units move 50% faster.',
 ut13p:'Reduces the market fee to 10%.',ut15p:'Hand Cannoneer shots hit units behind the target.',
 ut24:'Turtle Ships gain 1 range and fire extra rockets.',eliteKonnik:'Mounted and dismounted Konniks gain HP and attack.',
 ut38p:'Villagers and Monks use 10% less population.',eliteRatha:'Both Ratha modes gain HP and attack.',
 ut39p:'Camels and Elephant Archers gain 4 melee armour.',
 wheel:'Villagers move faster and carry more.',handcart:'Villagers move faster and carry more.',
 axe:'Lumberjacks gather wood faster.',saw:'Lumberjacks gather wood faster.',
 gmine:'Miners gather gold faster.',smine:'Miners gather stone faster.',
 guilds:'Cuts the standard Market fee from 30% to 15%. Lower civilisation fees still apply.',
 caravan:'Trade Carts and Trade Cogs travel 20% faster.',
 coll:'New farms hold more food.',plow:'New farms hold more food.',crop:'New farms hold more food.',
 crane:'Builders work 20% faster.',mas:'Increases building health and armour.',arch:'Increases building health and armour.',
 hoardings:'Castles gain '+HOARDINGS_HEALTH+' HP.',fw:'Walls and gates gain 80% more HP.',
 gtow:'Tower weapons gain 3 attack.',keep:'Tower weapons gain 3 attack.',slit:'Towers gain 2 attack.',
 warHulk:'Upgrades Galleys, Fire Galleys and Hulks to their Castle Age hulls.',carrack:'Upgrades all available third-rank main warships together.',
 townWatch:'Buildings gain 4 line of sight.',townPatrol:'Buildings gain 4 additional line of sight.',sappers:'Villagers gain 15 anti-building attack and 3 attack against Rams.',coinage:'Tribute fees fall from 30% to 20%.',banking:'Tribute fees are removed.',
 spies:'Share rival line of sight. Gold cost scales with the foreign workforce.',treason:'Pay 400 gold to mark enemy Kings on your team’s minimap for five seconds.',
 siphons:'Fire Ships discharge a short-range explosive volley when charged.',incendiaries:'Fire Ships produce a small blast when sunk.',shipwright:'Ships cost 20% less wood and build 50% faster.',
 heatedShot:'Tower weapons, castles and docks deal extra damage to ships.',
 murderHoles:'Towers, castles and bombard towers can fire at point-blank range.',ballistics:'Ranged attacks lead moving targets.',
 devotion:'Increases conversion resistance.',faith:'Further increases conversion resistance.',
 heresy:'Converted units die instead of joining the enemy.',redemption:'Monks can convert eligible buildings and siege.',
 atonement:'Monks and Missionaries can convert enemy religious units.',fervor:'Monks, Missionaries and Warrior Priests move 15% faster.',
 blockPrinting:'Adds 3 conversion range.',illumination:'Monks recover faith faster.',
 theocracy:'Only one monk spends faith on a group conversion.',herbalMedicine:'Garrisoned units heal faster.',
 atkR:'Arrow weapons gain 1 attack and sight. Most also gain 1 range.',
 bodkin:'Arrow weapons reach +2 attack and sight. Most reach +2 range.',
 atkR2:'Arrow weapons reach +3 attack and sight. Most reach +3 range.',
 forging:'Melee attack +1.',ironCasting:'Melee attack bonus rises to +2.',blastFurnace:'Melee attack bonus rises to +4.',
 armI3:'Infantry armour totals +3 melee and +4 pierce before civilization bonuses.',
 armR3:'Archer armour totals +3 melee and +4 pierce.',
 armC3:'Cavalry armour totals +3 melee and +4 pierce.',
 thumb:'Perfect aim at stationary targets. Most archers reload faster.',parthianTactics:'Mounted archers gain +1 melee and +2 pierce armour, +2 vs spears.',
 lcav:'Scout Cavalry gain 15 HP and 2 attack.',cavl:'Knights gain 20 HP and 2 attack.',
 hcamel:'Camel Riders gain 20 HP and 1 attack.',imperialCamel:'Heavy Camel Riders gain 20 HP and 1 attack.',
 heavyBatele:'Battle Elephants gain 50 HP and 2 attack.',eliteShrivamsha:'Shrivamsha Riders gain 15 HP, 3 attack and a dodge capacity of 7.',
 husb:'Mounted units move 10% faster.',cons:'Military training takes 25% less time.',
 ut0:'Stables train and research 40% faster.',ut42:'Town Centres, castles and tower weapons gain 2 attack.',
 siegeEngineers:'Improves siege range and damage against buildings.',siegeup:'More attack for rams, mangonels, scorpions, trebuchets and bombard cannons. Rams, trebuchets and cannons also gain HP.',
 cappedRam:'Rams gain 25 HP and 1 attack.',siegeRam:'Capped Rams gain 70 HP and 1 attack.',
 onager:'Mangonels gain 10 HP and 10 attack.',siegeOnager:'Onagers gain 10 HP and 25 attack.',
 heavyScorp:'Scorpions gain 10 HP and 4 attack.',houfniceUpgrade:'Upgrades deployed and queued Bombard Cannons to Houfnice.',
 navalAtk:'Galleys, fire ships, demolition ships and turtle ships gain 3 attack.',
 navalHull:'Fishing and demolition ships +20 HP, trade cogs +25, transports +30, galleys, fire ships, cannon galleons and turtle ships +35.',
 blood:'Eligible mounted units gain 20 HP.',chem:'Unlocks gunpowder units and boosts attack.',
 ut3:'Fire Ships +1 range. Wider Dromon blast. Bombard Towers gain splash.',ut3p:'Cataphracts and Varangian Guards deal 5 damage to enemies near the target.',
 ut4p:'Castles +4 attack, +3 vs infantry and basic rams. Take 25% less bonus damage.',ut5:'Castles gain 3 range. Garrisoned infantry fire extra arrows.',ut5p:'Siege gains melee armour.',
 ut6:'Siege units gain 40% of their current maximum health.',ut6p:'Castles and towers fire faster. Castles heal nearby allied infantry.',ut7p:'Archers, Crossbowmen and Longships gain 1 attack.',
 ut8:'Camels and Mamelukes gain 20 HP.',ut10:'Stone Walls, Gates and Watch Towers gain 50% HP.',ut10p:'Chu Ko Nu gain 2 attack and Scorpions gain 4.',
 ut11:'Watch Towers fire two extra arrows.',ut11p:'Trebuchets pack and deploy 4x faster. Reload time falls 25%.',ut12:'Battle Elephants gain 3 attack.',
 ut12p:'Ballista Elephants fire a second bolt.',ut14p:'Monks and Missionaries convert faster; Missionaries gain 1 conversion range.',ut16p:'Infantry deal area damage.',
 ut18:'Train Huskarls at Barracks.',ut18p:'Barracks work twice as fast.',ut19:'Infantry gain 4 attack.',
 ut19p:'Skirmishers gain 1 attack and 1 range.',ut50:'Knight-line attacks trample adjacent enemies.',ut50p:'Varangian Guards periodically throw two axes.',ut51:'Completed fortifications regenerate 500 HP per minute.',ut51p:'Rocket Carts, Grenadiers and Lou Chuans deal extra hostile splash and explode when defeated.',ut52:'Infantry and Skirmishers return 25% of incoming melee damage.',ut52p:'Melee cavalry regenerate health while in close combat.',ut53:'Spearmen and White Feather Guards gain hit points in groups.',ut53p:'Archer-line, War Chariots and Lou Chuans fire more projectiles.',ut54:'Soldiers passively generate food.',ut54p:'Mounted units gain 4 melee armour.',ut55:'Demolition Ships and Fire Archers burn enemy ships and buildings.',ut55p:'Traction Trebuchets and Lou Chuan stone volleys fire two extra shots.',domestication:'New Pastures gain one animal; existing Pastures gain a smaller food supply.',pastoralism:'New Pastures gain two more animals; existing Pastures gain a smaller supply.',transhumance:'New Pastures gain three more animals; existing Pastures gain a smaller supply.',ut49:'Monks gain 1 conversion range and train 33% faster.',ut49p:'Infantry gain armour while massed with nearby infantry.',ut48:'Infantry attack rises as health falls.',ut48p:'Siege and Catapult Galleons attack buildings 40% harder; Mangonels and Catapult Galleons gain 1 range.',ut47:'Champi and Slingers attack 25% faster.',ut47p:'Foot archers and fortifications apply poison damage.',ut46:'Archers, Crossbowmen and Champi move 15% faster.',ut46p:'Slingers gain +1 range and train 50% faster.',ut45:'Bolas Riders, Slingers and Skirmishers deal 30% pass-through damage.',ut45p:'Allied Castle unique units and Bolas Riders cost 15% less.',ut20p:'Eagle Scouts and Warriors gain 40 HP.',ut21p:'Kamayuks, Slingers and Champi gain armour.',
 eagleWarrior:'Promotes Eagle Scouts: +5 HP, +3 attack and +1 pierce armour.',eliteEagle:'Eagle Warriors gain +5 HP, +2 attack, +1 pierce armour and faster training.',
 ut22p:'Siege attacks cover a wider area.',ut23p:'Scouts, Knights and Camels gain 5 attack.',
 ut24p:'Towers gain 2 range.',ut25p:'Cavalry Archers gain 1 attack and 1 range.',ut26:'Chart terrain under fog. Ship training is 33% faster.',
 ut26p:'Gunpowder shots travel faster and lead moving targets.',
 ut27:'Mounted troops gain +4 damage against archers.',
 ut27p:'Battle Elephants gain +1 melee and +1 pierce armour.',
 ut28p:'Lumberjacks earn 3.8 gold per 100 wood gathered.',
 ut29:'Scouts, Knights and Konniks attack faster.',ut29p:'Militia gain 5 melee armour.',
 ut30:'Light cavalry and mounted archers gain armour.',ut30p:'Trebuchets gain 2 range.',ut31:'Scouts, Cavalry Archers and Steppe Lancers train faster.',
 ut31p:'Allies can claim Kipchaks at Castles.',ut32:'Town Centres gain 3 range.',ut32p:'Spearmen and Skirmishers gain 2 pierce armour.',
 ut33:'Farmers generate gold as they gather food.',ut33p:'Turns villagers into militia when research completes.',
 ut34:'Grants Serjeants at Town Centres.',ut34p:'Knights gain 1 melee and 2 pierce armour.',
 ut38:'Rathas and elephants attack 20% faster.',ut39:'Reduces food costs for troops.'
};
function treeEffect(item){
 const data=TE[item.id];
 if(!data)return '';
 if(TREE_EFFECTS[item.id])return TREE_EFFECTS[item.id];
 const kinds=Object.keys({...data.hpb,...data.atkb});
 if(kinds.length===1){
  const key=kinds[0],hp=data.hpb?.[key],attack=data.atkb?.[key];
  return [hp&&'+'+hp+' HP',attack&&'+'+attack+' attack'].filter(Boolean).join(' · ')+' for '+(U[key]?.n||item.name)+'.';
 }
 return DS[item.name]||item.name.match(/\(([^)]+)\)$/)?.[1]||'';
}
function treeDetail(b,slot,civId=typeof S!=='undefined'?S?.civ?.[0]:undefined){
 const count=1+b.units.length+b.research.length;
 if(slot<0||slot>=count)slot=0;
 const item=slot===0?b:slot<=b.units.length?b.units[slot-1]:b.research[slot-1-b.units.length];
 const kind=slot===0?'Building':slot<=b.units.length?'Unit':'Research';
 const time=treeTimeLabel(item),timing=time?' · '+time:'';
 const status=item.reason||(slot&&b.reason)||'Unlocked';
 return [
  (slot+1)+'/'+count+'  '+item.name,
  kind+' · '+(typeof rulesetAgeName==='function'?rulesetAgeName(civId,item.age):AG[item.age].n)+' · '+treeCostLabel(item.cost)+timing,
  status,kind==='Research'?treeEffect(item):''
 ];
}
function currentTreeModel(){
 return civilizationPicker?.tree||technologyTreeModel(0,S);
}
function drawTree(){
 const model=currentTreeModel(),chosen=Math.min(Math.max(0,tsc),model.buildings.length);
 const {margin,left,width}=treeLayout();
 drawTreeBranches(model,chosen);
 const selected=model.buildings[chosen-1],boxY=CH-margin-172;
 menuBox(left-9,boxY,CW-2*left+18,134,'#142435','#816639');
 if(selected){
  drawTreeInspector(selected,treeSlot,left,boxY,width,model);
 }else{
  const {lines,perPage,size,count:pages}=treeBonuses(model),page=treeSlot%pages;
  const pageHint=pages>1?'  ← '+(page+1)+'/'+pages+' →':'';
  tx(menuFit(model.civilization||'No civilization',width-menuMeasure(pageHint,18),18)+pageHint,left,boxY+24,18,'#f5d27b');
  lines.slice(page*perPage,(page+1)*perPage).forEach((line,i)=>
   tx(line,left,boxY+46+i*(size+3),size,'#f1f5f9'));
 }
 drawTreeFooter(model,chosen,margin);
}
let objectivePage=0;
function openObjectives(returnMode){
 objectivePage=0;
 omr=returnMode;
 mode='obj';
}
function objectiveRows(){
 const {teamN,pl,civ,age,t}=S;
 const rival=teamN>2?(teamN-1)+' rival kingdoms':'Enemy: '+CIV[civ[1]].n;
 const rows=[];
 if(cmp){
  rows.push(...cmpObj());
 }else{
  const rules=[
   teamN>2?'Destroy every rival Town Centre.':'Destroy the enemy Town Centre.',
   'Build a Wonder and hold it for 5 minutes. Any rival kingdom can win the same way.',
   'Hold every relic in your Monasteries for 4 minutes. Any rival kingdom can win the same way.',
   teamN>2?'Keep your King alive and defeat every rival King.':'Keep your King alive and kill the enemy King.',
   'Have the highest kingdom score when the '+Math.round(scoreLimit/60)+'-minute time limit expires.',
   'Control the central hill with military units for 5 minutes; hostile units contest control.',
   'Protect your starting Town Centre and destroy every hostile Town Centre. You cannot build additional Town Centres.'
  ];
  rows.push(['Primary: '+rules[vm],'#f5d27b']);
 }
 rows.push(
  ['Match status','#f5d27b'],
  ['You: '+CIV[civ[0]].n+'  ·  '+rival+'  ·  Difficulty: '+difficultyName(diff)],
  ['Age: '+(typeof rulesetAgeName==='function'?rulesetAgeName(S?.civ?.[0],age[0]):AG[age[0]].n)+'  ·  Population '+popOf(0)+'/'+capOf(0)+'  ·  Time '+Math.floor(t/60)+' min'],
  ['Units trained '+pl.tr+'  ·  Enemies defeated '+pl.kills+'  ·  Resources gathered '+Math.floor(pl.gath)]
 );
 if(teamN>2){
  const alive=Array.from({length:teamN},(_,team)=>kingdomAlive(team)).filter(Boolean).length;
  rows.push(['Kingdoms alive: '+alive]);
 }
 return rows;
}
function objectiveLayout(){
 const w=Math.min(1040,CW-32),x=(CW-w)/2;
 const size=Math.max(14,Math.min(22,Math.floor(CW/38)));
 const line=size+7,textWidth=w-48;
 const groups=objectiveRows().map(([text,color])=>
  infoWrap(text,textWidth,size).map(value=>({value,color})));
 const lineCount=groups.reduce((total,group)=>total+group.length,0);
 const h=Math.min(CH-24,154+Math.max(0,lineCount-1)*line),y=(CH-h)/2;
 const pageLines=Math.max(1,Math.floor((h-154)/line)+1);
 const pages=[[]];
 for(const group of groups){
  for(let start=0;start<group.length;start+=pageLines){
   const chunk=group.slice(start,start+pageLines),current=pages.at(-1);
   if(current.length+chunk.length>pageLines)pages.push(chunk);
   else current.push(...chunk);
  }
 }
 const count=pages.length,page=Math.max(0,Math.min(objectivePage,count-1));
 return {w,h,x,y,size,line,textWidth,count,page,rows:pages[page]};
}
function drawObj(){
 const l=objectiveLayout();
 X.fillStyle='#10131c';X.fillRect(0,0,CW,CH);
 panel(l.x,l.y,l.w,l.h);
 tx('OBJECTIVES',l.x+24,l.y+44,Math.min(32,l.size+8),'#f5d27b');
 if(l.count>1)tx((l.page+1)+' / '+l.count,l.x+l.w-24,l.y+44,l.size,'#cbd5e1','right');
 X.fillStyle='rgba(219,184,114,.4)';X.fillRect(l.x+24,l.y+56,l.textWidth,1);
 l.rows.forEach(({value,color},i)=>tx(value,l.x+24,l.y+86+i*l.line,l.size,color||'#e2e8f0'));
 const footerSize=Math.min(16,l.size);
 if(l.count>1)tx(buttonHint('D-pad Left/Right: pages','Left / Right to change pages'),CW/2,l.y+l.h-48,footerSize,'#9ae6b4','center');
 tx(buttonHint('A / B / View / RB / Menu: back','Enter or Esc to return'),CW/2,l.y+l.h-28,footerSize,'#9ae6b4','center');
}
function objectiveCtl(){
 if(E[0]||E[1]||E[8]||E[9]||E[5]){mode=omr;return}
 if(!E[14]&&!E[15])return;
 const {page,count}=objectiveLayout();
 objectivePage=E[14]?Math.max(0,page-1):Math.min(count-1,page+1);
}
function drawInfo2(){
 titleBg();
 const controls=inf==='c',l=infoLayout(CW,CH,controls),pages=infoPages(controls,l);
 const page=Math.max(0,Math.min(infoPage,pages.length-1));
 panel(l.x,l.y,l.w,l.h);
 tx(controls?'CONTROLS':'ABOUT',l.x+18,l.y+34,l.titleSize,'#f5d27b');
 tx((page+1)+' / '+pages.length,l.x+l.w-18,l.y+33,14,'#cbd5e1','right');
 X.fillStyle='rgba(219,184,114,.4)';X.fillRect(l.x+18,l.y+46,l.w-36,1);
 guideTargets.length=0;
 if(controls)drawGuideNavigation(l,page,pages.length);
 let y=l.y+l.top;
 for(const item of pages[page]){
  const h=item.height;
  X.fillStyle='rgba(7,15,20,.52)';X.fillRect(l.x+14,y,l.w-28,h-5);
  X.fillStyle='rgba(219,184,114,.58)';X.fillRect(l.x+14,y+5,2,h-15);
  tx(item.label,l.x+25,y+l.line,l.labelSize,'#f5d27b');
  item.lines.forEach((line,i)=>tx(line,l.x+25+l.column,y+l.line*(i+(l.column?1:2)),l.size,'#e3e8eb'));
  y+=h;
 }
 if(!controls)tx(menuFit(buttonHint('D-pad Left/Right: pages   •   A / B / Menu: back','Arrows or wheel to turn pages    •    Esc to return'),l.w-36,l.footerSize),
  CW/2,l.y+l.h-20,l.footerSize,'#9ae6b4','center');
}

const guideTargets=[];
const guideNames=['Keyboard & Mouse','Xbox','PlayStation'];
let guideTab=1,guideReturn='title';
function openControls(){
 guideReturn=mode==='pause'?'pause':'title';
 guideTab=padPrompts.desktop()?0:padPrompts.family()==='PlayStation'?2:1;
 guideTargets.length=0;
 infoPage=0;inf='c';mode='info';
}
function chooseGuide(index){
 guideTab=(index+guideNames.length)%guideNames.length;
 infoPage=0;
}
function drawGuideNavigation(l,page,count){
 const edge=l.x+14,inner=l.w-28,gap=5,small=l.w<540;
 const h=Math.min(42,Math.max(30,Math.floor(l.h*.07)));
 const keySize=Math.min(18,Math.max(12,l.w/46));
 function button(x,y,w,label,action,selected=false,disabled=false){
  const ink=disabled?'#8494a1':selected?'#fff0c2':'#e2eaf2';
  X.fillStyle=selected?'#70451f':'#16283a';X.fillRect(x,y,w,h);
  X.fillStyle=disabled?'#30404b':selected?'#ffda86':'#827055';
  X.fillRect(x,y+h-2,w,2);
  const size=Math.min(keySize,Math.max(11,(w-8)/(label.length*.6)));
  tx(menuFit(label,w-6,size),x+w/2,y+h/2+size*.34,size,ink,'center');
  if(!disabled)guideTargets.push({x,y,w,h,action});
 }
 const first=(inner-2*gap)*.4,other=(inner-2*gap-first)/2;
 let left=edge;
 guideNames.forEach((name,i)=>{
  const width=i?other:first;
  button(left,l.y+54,width,small&&i===0?'Keys & Mouse':name,()=>chooseGuide(i),guideTab===i);
  left+=width+gap;
 });
 const y=l.y+l.h-h-14,back=Math.max(74,Math.min(130,inner*.27));
 const arrow=Math.min(82,inner*.18);
 button(edge,y,arrow,'‹',()=>menuPress(14),false,page===0);
 button(edge+arrow+gap,y,arrow,'›',()=>menuPress(15),false,page===count-1);
 const help=small?buttonHint('LB / RB tabs','Tab to switch'):
  buttonHint('LB / RB switch tabs     •     D-pad for pages','Tab to switch     •     Arrows or wheel for pages');
 const available=inner-back-2*arrow-4*gap;
 tx(menuFit(help,available,l.footerSize),edge+2*arrow+2*gap+available/2,y+h*.62,l.footerSize,'#bcd3dc','center');
 button(edge+inner-back,y,back,buttonHint('B  Back','Esc  Back'),()=>menuPress(1));
}
const desktopHelp=[
 ['Mouse','Click or drag to select. Shift adds units. Double-click to select a unit type on screen. Right-click to move, gather, attack, repair or set a rally point.'],
 ['Camera','Scroll at the edges or use arrows. Turn the mouse wheel to zoom. Space centres the selection. Click the minimap to jump.'],
 ['Economy','H finds a Town Centre. Q trains a villager. Shift trains five. A researches Loom and Z advances the age. Period finds an idle villager.'],
 ['Build','With a villager selected, Q opens economy and W opens military. Press the displayed key or click a building, then click the map. Shift repeats placement.'],
 ['Army','Comma finds idle troops. Q patrols, W guards, E follows, R attack-moves and G stops. Shift + right-click queues military waypoints.'],
 ['Groups','Ctrl + digit assigns a group. Shift + digit adds to it. Tap a digit to select, twice to focus.'],
 ['More commands','Tab or middle-click opens all commands. Arrows choose, Enter confirms, Tab changes pages and Esc cancels. O shows objectives. F3 pauses. F5 opens the tree.']
];
let infoPage=0;
function infoEntries(c){return c?[['Left stick','Pan camera to aim the centre reticle; steer wheels and expanded minimap cursor'],['Right stick','Up/down: zoom during gameplay (solo and multiplayer)'],['Minimap cursor speed','Controls expanded minimap pointer only; Camera speed changes normal panning'],['A','Select / command. Hold A and drag for a selection box; double-tap for all of a type on screen'],['Small minimap','A inside the diamond focuses the camera; outside it A selects or commands normally'],['A (rally point)','With production buildings selected, set their gather point'],['LT (hold)','Add to selection, place several buildings, train five at a time'],['RT (hold)','Command menu (radial). With nothing selected: site-based commands'],['Y','Build/train; military: Line/Split. Hold Y + D-pad Left: change shortcut.'],['LB (hold)','Control groups: left stick picks, X assigns, release selects, Y focuses'],['RB','Open minimap; left stick moves its cursor, Y focuses, B/RB/View closes'],['D-pad','Up: idle villager; Right: support; Down: Town Centre; Left: military'],['X / B','X assigns control groups in the LB wheel; B cancels or deselects'],['L3 / R3','L3 focuses camera; R3: villager priorities, Y: manual weights'],['View / Menu','View opens objectives; Menu pauses. B/RB/View exits objectives']]:[['Game','Crown & Kingdoms is an original controller-first medieval RTS built from modular browser scripts.'],['Goal','Win by the victory mode you chose; the enemy follows the same rules and fog.'],['Controls','Target: Age of Empires II: DE Xbox default controls. Full parity is still in progress.'],['Graphics','Painted medieval raster sprites, textured terrain and team-colour heraldry.'],['Audio','Spatial effects and environmental ambience accompany the streamed album; browser audio may require input first.'],['Music credit','The Northerner Diaries – Jeremy Soule. Music volume and playback can be adjusted in Options.'],['Online','Multiplayer reliability and host-authoritative match state are active development goals.'],['Focus','Finish all 19 campaigns, improve AI and technology, fix naval/maps, improve graphics, measure Xbox performance and verify multiplayer.']]}
function infoLayout(width,height,controls=typeof inf!=='undefined'&&inf==='c'){
 const w=Math.min(1040,width-32),h=height-24;
 const size=Math.max(12,Math.min(18,Math.floor(width/62),Math.floor(height/34)));
 const line=size+4,bar=Math.min(42,Math.max(30,Math.floor(h*.07)));
 const top=controls?64+bar:58,bottom=controls?24+bar:42;
 const column=controls&&w>=680?Math.floor(w*.28):0;
 return {w,h,top,column,x:(width-w)/2,y:12,size,line,labelSize:size,titleSize:Math.min(30,Math.max(19,width/22)),footerSize:Math.max(11,Math.min(15,width/45)),body:h-top-bottom,textWidth:w-50-column};
}
function infoWrap(value,width,size){
 const lines=[];let line='';
 for(const word of String(value).split(/\s+/)){
  // Break even a single unusually long token rather than clip it.
  let part=word;
  if(line&&menuMeasure(line+' '+part,size)>width){lines.push(line);line=''}
  while(menuMeasure(part,size)>width&&part.length>1){
   let n=part.length-1;while(n>1&&menuMeasure(part.slice(0,n),size)>width)n--;
   lines.push(part.slice(0,n));part=part.slice(n);
  }
  line=line?line+' '+part:part;
 }
 if(line)lines.push(line);
 return lines;
}
function infoPages(c,l){
 const pages=[[]];let used=0;
 const entries=!c?infoEntries(false):guideTab===0?desktopHelp:guideTab===2?
  infoEntries(true).map(row=>row.map(text=>padPrompts.format(text,'PlayStation'))):infoEntries(true);
 const labelLines=l.column?0:1;
 for(const [label,value] of entries){
  const lines=infoWrap(value,l.textWidth,l.size);
  const maxLines=Math.max(1,Math.floor((l.body-12)/l.line)-labelLines);
  for(let i=0;i<lines.length;i+=maxLines){
   const chunk=lines.slice(i,i+maxLines),height=(chunk.length+labelLines)*l.line+12;
   const row={label:menuFit(label+(i?' (continued)':''),l.column?l.column-8:l.textWidth,l.labelSize),lines:chunk,height};
   if(used&&used+height>l.body){pages.push([]);used=0}
   pages[pages.length-1].push(row);used+=height;
  }
 }
 return pages;
}
function infoCtl(){
 if(E[0]||E[1]||E[9]){mode=inf==='c'?guideReturn:'title';return}
 if(inf==='c'&&(E[4]||E[5])){chooseGuide(guideTab+(E[4]?-1:1));return}
 const count=infoPages(inf==='c',infoLayout(CW,CH)).length;
 const page=Math.max(0,Math.min(infoPage,count-1));
 if(E[14]||E[12])infoPage=Math.max(0,page-1);
 else if(E[15]||E[13])infoPage=Math.min(count-1,page+1);
 else infoPage=page;
}

/* Pause-menu model and drawing. Controller navigation remains in js/input.js. */
const GSP=[.5,1,1.5,2,3];
function toggleSound(){
 snd^=1;
 aVol();
 if(!snd)albumPause();
}
function pmItems(){return[{n:'Resume',a:()=>{if(!retryGraphicsRestore())mode='play'}},{n:'Objectives',a:()=>openObjectives('pause')},{n:'Technology Tree',a:()=>{tsc=treeSlot=0;mode='tree'}},
 {n:'Controls',a:openControls},
 {n:'Controller prompts',v:()=>padPrompts.preference,d:()=> 'Choose Auto, Xbox or PlayStation button labels. This leaves button mappings unchanged.',
  l:()=>padPrompts.cycle(-1),r:()=>padPrompts.cycle(1),a:()=>padPrompts.cycle(1)},
 ...diplomacyMenuItems(),...tributeMenuItems(),...villagerPriorityMenuItems(),
{n:'Game speed',v:()=>gs+'x',l:()=>{gs=GSP[Math.max(0,GSP.indexOf(gs)-1)]},r:()=>{gs=GSP[Math.min(4,GSP.indexOf(gs)+1)]}},
{n:'Minimap cursor speed',v:()=>cspd+'x',l:()=>{cspd=Math.max(.5,cspd-.25)},r:()=>{cspd=Math.min(2,cspd+.25)}},
{n:'Brightness',v:()=>br.toFixed(1),l:()=>{br=Math.max(.6,+(br-.1).toFixed(1));rs()},r:()=>{br=Math.min(1.5,+(br+.1).toFixed(1));rs()}},
{n:'UI scale',v:()=>ui+'x',l:()=>{const L=[.8,1,1.25,1.5];ui=L[Math.max(0,L.indexOf(ui)-1)];rs()},r:()=>{const L=[.8,1,1.25,1.5];ui=L[Math.min(3,L.indexOf(ui)+1)];rs()}},
{n:'Zoom',v:()=>zm.toFixed(1)+'x',l:()=>setZoom(Math.max(.8,+(zm-.2).toFixed(1))),r:()=>setZoom(Math.min(3,+(zm+.2).toFixed(1)))},
{n:'Camera speed',v:()=>camspd+'x',l:()=>{camspd=Math.max(.5,camspd-.25)},r:()=>{camspd=Math.min(2,camspd+.25)}},
{n:'Left stick dead zone',v:()=>dz.toFixed(2),l:()=>{dz=Math.max(.05,dz-.05)},r:()=>{dz=Math.min(.4,dz+.05)}},
{n:'Right stick dead zone',v:()=>dzr.toFixed(2),l:()=>{dzr=Math.max(.05,dzr-.05)},r:()=>{dzr=Math.min(.4,dzr+.05)}},
{n:'Sound',v:()=>snd?'On':'Off',l:toggleSound,r:toggleSound,a:toggleSound},{n:'Music',v:()=>mus?'On':'Off',l:()=>{mus^=1},r:()=>{mus^=1},a:()=>{mus^=1}},
{n:'Master volume',v:()=>(VOL.m*100|0)+'%',l:()=>{VOL.m=Math.max(0,+(VOL.m-.1).toFixed(1))},r:()=>{VOL.m=Math.min(1,+(VOL.m+.1).toFixed(1))}},
{n:'Music volume',v:()=>(VOL.mu*100|0)+'%',l:()=>{VOL.mu=Math.max(0,+(VOL.mu-.1).toFixed(1))},r:()=>{VOL.mu=Math.min(1,+(VOL.mu+.1).toFixed(1))}},
{n:'Effects volume',v:()=>(VOL.sf*100|0)+'%',l:()=>{VOL.sf=Math.max(0,+(VOL.sf-.1).toFixed(1))},r:()=>{VOL.sf=Math.min(1,+(VOL.sf+.1).toFixed(1))}},
{n:'Ambient volume',v:()=>(VOL.am*100|0)+'%',l:()=>{VOL.am=Math.max(0,+(VOL.am-.1).toFixed(1))},r:()=>{VOL.am=Math.min(1,+(VOL.am+.1).toFixed(1))}},
{n:'Voice / ambient audio',v:()=>'not available'},
{n:'Vibration',v:()=>rumbleOK()?(rmb?'On':'Off'):'not supported',l:()=>{rmb^=1},r:()=>{rmb^=1},a:()=>{rmb^=1}},
{n:'Graphics quality',v:()=>['Low','Medium','High'][gq],l:()=>setQ((gq+2)%3),r:()=>setQ((gq+1)%3)},
{n:'Reduced cosmetic effects',v:()=>reducedCosmeticEffects?'On':'Off',
 d:()=> 'Hides ambient dust and smoke particles without changing combat projectiles, simulation, camera or scores. Saved locally for this browser.',
 l:()=>toggleReducedCosmeticEffects(),r:()=>toggleReducedCosmeticEffects(),a:()=>toggleReducedCosmeticEffects()},
{n:'Xbox picture preset',v:()=>selectedXboxPicturePreset===3?'Adaptive '+Math.round(adaptivePictureScale*100)+'%':CK_XBOX_PICTURE_PRESETS[currentXboxPicturePreset()]?.name||'Custom',
 d:()=> 'Original 100%, Balanced 75%, Smooth 50%, or optional Adaptive. Adaptive uses only 50%–75% battlefield detail with a sharp Xbox HUD, adjusting after sustained frame-rate measurements. 40% was removed because it looked too blurry on Xbox Series S. Not saved; no change to controls or gameplay.',
 l:()=>cycleXboxPicturePreset(-1),r:()=>cycleXboxPicturePreset(1),a:()=>cycleXboxPicturePreset(1)},
...(perfTestMatch?[
 ...(mode==='pause'?[{n:'Unit tint cap test',v:()=>UNIT_TINT_WORKSPACE.enabled?'On (4)':'Off',
  d:()=> 'Experimental test-save-only cap on new unit tint cache entries. Overflow draws the exact coloured artwork in temporary buffers, but repeated recolouring can be much slower. Other caches are not capped. Off by default and never saved.',
  a:()=>setUnitTintExperiment(!UNIT_TINT_WORKSPACE.enabled),l:()=>setUnitTintExperiment(false),r:()=>setUnitTintExperiment(true)}]:[]),
 {n:'Run Xbox FPS comparison',d:()=> 'One-click comparison of full graphics at 100%, 75%, 50%, then 100% again. Holds the test scene still for ~28 seconds, locks gameplay controls and restores the original resolution. Menu/B cancels. No saves affected.',a:()=>beginCanvasBenchmark()},
 {n:'Run Xbox graphics comparison',d:()=> 'One-click full scene, terrain only, objects only, flat field, and full-scene repeat. Holds the same scene and camera for ~35 seconds, locks gameplay controls and restores all graphics. Menu/B cancels. No saves affected.',a:()=>beginCanvasBenchmark('layers')},
 {n:'Run Xbox object breakdown',d:()=> 'Compare all objects, troops, buildings and resource nodes at 100% original pixel scale, then repeat all. About 35 seconds with frozen AI, scene and camera. Returns all graphics. No saves affected; Menu/B cancels.',a:()=>beginCanvasBenchmark('objects')},
 {n:'Run Xbox unit sprite breakdown',d:()=> 'Test-save-only comparison: full units, sprite frames without ground markings, ground markings without sprite frames, no unit painting, then full again. Same frozen scene at full resolution for about 35 seconds. No saves changed; Menu/B cancels.',a:()=>beginCanvasBenchmark('units')},
 {n:'Run Xbox frame pacing comparison',d:()=> 'Full graphics, frozen full frame, flat field, frozen flat frame, and full repeat over ~35 seconds. Frozen stages deliberately hold the picture without canvas redraw, while Xbox/RAF sampling continues. Restores graphics and game speed afterwards. Menu/B cancels. Test save only.',a:()=>beginCanvasBenchmark('pacing')}
]:[]),
...(perfTestMatch?[{n:'Sharp HUD test',v:()=>perfSharpHud?'On':'Off',d:()=> 'Optional comparison: retain original high-resolution text, buttons and controller HUD while drawing the battlefield at reduced pixel density. For ordinary games use Xbox picture preset. May be slower than a single canvas. Never saved.',a:()=>{selectedXboxPicturePreset=-1;perfSharpHud^=1;perfHud=1;rs()},l:()=>{selectedXboxPicturePreset=-1;perfSharpHud^=1;perfHud=1;rs()},r:()=>{selectedXboxPicturePreset=-1;perfSharpHud^=1;perfHud=1;rs()}}]:[]),
{n:'Canvas pixel test',v:()=>Math.round(perfRenderScale*100)+'%',d:()=> 'Xbox Edge GPU presentation test. Temporarily draw the full original scene at 100, 75 or 50 percent canvas pixels. Text and art may look softer at low settings; use 100 percent to restore. Not saved.',l:()=>{const a=[.5,.75,1],i=a.indexOf(perfRenderScale);selectedXboxPicturePreset=-1;perfRenderScale=a[Math.max(0,i-1)];perfHud=1;perfFps=0;rs()},r:()=>{const a=[.5,.75,1],i=a.indexOf(perfRenderScale);selectedXboxPicturePreset=-1;perfRenderScale=a[Math.min(2,i+1)];perfHud=1;perfFps=0;rs()},a:()=>{const a=[1,.75,.5],i=a.indexOf(perfRenderScale);selectedXboxPicturePreset=-1;perfRenderScale=a[(i+1)%3];perfHud=1;perfFps=0;rs()}},
{n:'Performance overlay',v:()=>perfHud?'On':'Off',d:()=> 'Live frame rate, frame interval and unit counts. Useful for scale testing.',l:()=>{perfHud^=1;perfFps=0},r:()=>{perfHud^=1;perfFps=0},a:()=>{perfHud^=1;perfFps=0}},
{n:'Render isolation test',v:()=>perfFlatField?'Flat field':'Normal',d:()=> 'Xbox Edge diagnostic: temporarily hide the battlefield but keep simulation and the performance HUD active. Toggle again to restore graphics. Not saved.',l:()=>{perfFlatField^=1;perfHud=1;perfFps=0;perfLayerMode=0},r:()=>{perfFlatField^=1;perfHud=1;perfFps=0;perfLayerMode=0},a:()=>{perfFlatField^=1;perfHud=1;perfFps=0;perfLayerMode=0}},
{n:'Render layer diagnosis',v:()=>['Normal','Terrain only','Objects only'][perfLayerMode],d:()=> 'Series S diagnosis: compare just the terrain with just the units/buildings; keep gameplay and HUD running. Normal restores the full scene. Not saved.',l:()=>{perfLayerMode=(perfLayerMode+2)%3;perfFlatField=0;perfHud=1;perfFps=0},r:()=>{perfLayerMode=(perfLayerMode+1)%3;perfFlatField=0;perfHud=1;perfFps=0},a:()=>{perfLayerMode=(perfLayerMode+1)%3;perfFlatField=0;perfHud=1;perfFps=0}},
{n:'Remap buttons',a:()=>{rbk='pause';mode='remap';ri=0;rw=0}},{n:'Save game',a:()=>openSlots('save','pause')},{n:'Load game',a:()=>openSlots('load','pause')},
{n:'Restart match',a:()=>{if(cmp)startScenario(cmp.i);else start()}},{n:window.CK_NET&&window.CK_NET.snapshot().roomCode?'Leave Multiplayer':'Main menu',a:()=>{if(window.CK_NET&&window.CK_NET.snapshot().roomCode)window.CK_NET.leaveToSinglePlayer();else mode='title'}}]}
function pauseLayout(count){
 const w=Math.min(760,CW-36),V=Math.min(12,count,Math.max(5,((CH-210)/43)|0));
 const rh=Math.min(43,(CH-190)/V|0),off=Math.max(0,Math.min(pm-(V>>1),count-V));
 return {w,V,rh,off,y0:(CH-V*rh-128)/2|0,x:(CW-w)/2};
}
function drawPause(){X.fillStyle='rgba(1,4,8,.78)';X.fillRect(0,0,CW,CH);
const rebuilding=graphicsRestoreMessage();if(rebuilding)tx(treeFit(rebuilding,CW-24,14),CW/2,CH-16,14,'#f4d58b','center');
if(!pad&&(typeof desktopInput==='undefined'||!desktopInput.active)){
 tx('PAUSED',CW/2,CH*.4,56,'#f4d58b','center');
 tx('Reconnect your controller or press Esc to resume with keyboard and mouse',CW/2,CH*.5,Math.min(CW/41,24),'#fca5a5','center');return
}
const PI=pmItems(),{w,V,rh,off,y0,x}=pauseLayout(PI.length);
panel(x,y0,w,V*rh+128);tx('PAUSED',CW/2,y0+42,32,'#f4d58b','center');tx('GAME MENU',x+24,y0+42,13,'#9fb2bf');X.fillStyle='rgba(217,181,104,.22)';X.fillRect(x+22,y0+53,w-44,1);
for(let j=off;j<off+V;j++){const it=PI[j],i=j,yy=y0+61+(i-off)*rh;if(i===pm){const hg=X.createLinearGradient(x,yy,x+w,yy+rh);hg.addColorStop(0,'#66502f');hg.addColorStop(.5,'#354750');hg.addColorStop(1,'#27343b');X.fillStyle=hg;X.fillRect(x+12,yy,w-24,rh-3);X.strokeStyle='#f2d28a';X.strokeRect(x+12.5,yy+.5,w-25,rh-4);X.fillStyle='#f2d28a';X.fillRect(x+20,yy+7,3,rh-16)}tx(it.n,x+32,yy+rh*.64,Math.min(21,rh*.52|0),i===pm?'#fff0c2':'#edf2f5');if(it.v)tx('‹  '+it.v()+'  ›',x+w-24,yy+rh*.64,Math.min(19,rh*.46|0),'#f4d58b','right')}
if(off>0)tx('▲ MORE ABOVE',CW/2,y0+56,10,'#c8b17e','center');if(PI[pm]?.n==='Zoom')tx('Gameplay zoom: Right stick Up/Down · Menu adjustment: D-pad Left/Right',CW/2,y0+V*rh+80,12,'#c8b17e','center');else if(off+V<PI.length)tx('▼ MORE BELOW  ·  '+(pm+1)+' / '+PI.length,CW/2,y0+V*rh+80,12,'#c8b17e','center');tx(!pad||desktopInput.active?'ARROWS  NAVIGATE / ADJUST     ENTER  SELECT     ESC  RESUME':buttonHint('D-PAD  NAVIGATE / ADJUST     A  SELECT     B OR MENU  RESUME'),CW/2,y0+V*rh+99,Math.min(14,CW/65),'#c5d3dc','center')}

/* Controller-remap presentation; commands remain in js/input.js. */
const RA=[[0,'Select / command'],[1,'Back / cancel'],[2,'Extra order / assign group'],[3,'Shortcut / switch page'],[8,'Objectives'],[10,'Centre camera']];
function drawRemap(){
 titleBg();
 const rows=RA.map(([id,label],i)=>({n:label,v:()=>rw&&i===ri?'Press a button':buttonHint(['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3'][BM[id]??id]||'Button '+BM[id])}));
 drawList('CONTROLLER REMAP',rows,ri,'D-pad choose   A rebind   X reset all   B / Menu back');
}

/* In-match HUD: resource bar, population/idle counts, selection and orders. */
function ico(k,x,y){X.save();X.translate(x,y);if(k==='f'){X.fillStyle='#d9473f';X.beginPath();X.arc(0,2,9,0,7);X.fill();X.fillStyle='rgba(255,255,255,.3)';X.beginPath();X.arc(-3,-1,3,0,7);X.fill();X.fillStyle='#3a7a2a';X.fillRect(-1,-9,3,5)}else if(k==='w'){X.fillStyle='#7a4f24';X.fillRect(-10,-6,20,12);X.fillStyle='#c79a5c';X.beginPath();X.ellipse(10,0,4,6,0,0,7);X.fill()}else if(k==='g'){X.fillStyle='#f2c14e';X.beginPath();X.arc(0,0,9,0,7);X.fill();X.strokeStyle='#a87b12';X.lineWidth=2;X.stroke();X.fillStyle='rgba(255,255,255,.4)';X.fillRect(-2,-5,3,9)}else if(k==='s'){X.fillStyle='#9aa3a8';poly([[-10,6],[-6,-6],[4,-8],[10,4],[6,8]]);X.fill();X.fillStyle='#dfe6ea';poly([[-6,-6],[4,-8],[0,0]]);X.fill()}else{X.fillStyle='#3b82f6';X.beginPath();X.arc(0,-4,5,0,7);X.fill();X.fillRect(-7,2,14,8)}X.restore()}

/* Figma-inspired top HUD geometry. Keep everything on one row at Xbox sizes;
 * use two rows on narrow browser views rather than overlapping live numbers.
 * This pure layout never changes simulation, controller inputs or saved state. */
const CK_HUD_THEME=Object.freeze({
 surface:'#202b34',text:'#f1f5f9',secondary:'#cbd5e1',gold:'#f5d27b',
 success:'#9ae6b4',accent:'#f2c14e',idle:'#ffd24a',inactive:'#667788'
});
function hudTopLayout(width){
 const w=Number.isFinite(width)?Math.max(320,width):1280,compact=w<1000;
 const edge=w<700?8:16,inner=w-2*edge;
 const resourceWidth=compact?inner*.76:Math.min(610,inner*.47);
 const popWidth=compact?inner-resourceWidth:Math.min(130,Math.max(100,inner*.09));
 const idleWidth=compact?Math.max(76,inner*.18):Math.min(114,Math.max(92,inner*.08));
 const ageWidth=compact?Math.max(96,inner*.28):Math.min(208,Math.max(150,inner*.15));
 const popX=edge+resourceWidth;
 const idleX=compact?edge+ageWidth:popX+popWidth;
 const ageX=compact?edge:idleX+idleWidth;
 const statusX=compact?idleX+idleWidth:ageX+ageWidth;
 return {
  width:w,compact,edge,height:compact?100:60,
  resourceX:edge,resourceWidth,slotWidth:resourceWidth/4,
  popX,popWidth,idleX,idleWidth,ageX,ageWidth,statusX,
  statusWidth:w-edge-statusX,firstY:compact?29:30,
  workerY:compact?45:47,summaryY:compact?84:34,
  summaryTop:compact?58:8
 };
}
function hudTopFit(value,width,font){
 const s=String(value??''),limit=Math.max(1,Math.floor(Math.max(0,width)/(font*.67)));
 return s.length<=limit?s:s.slice(0,Math.max(0,limit-1))+'…';
}
function hudTopStatus(difficulty,speed,clock,width,font){
 const d=String(difficulty??''),pace=speed===1?'':String(speed)+'x';
 const options=[d+(pace?'  '+pace:'')+'  '+clock,
  d.slice(0,6)+(pace?' '+pace:'')+' '+clock,
  (pace?pace+'  ':'')+clock,clock];
 const max=Math.max(1,Math.floor(width/(font*.67)));
 return options.find(s=>s.length<=max)||clock;
}
function topbar(r){
 const l=hudTopLayout(CW);
 panel(0,-4,CW,l.height+4);
 const gc={f:0,w:0,g:0,s:0};
 let idl=0;
 for(const u of S.us){
  if(!u||u.t!==0||u.hp<=0||u.ld)continue;
  if(u.o==='g'&&u.ct&&gc[u.ct]!==undefined)gc[u.ct]++;
  else if(u.o==='i'&&(u.k==='vil'||u.k==='fish'))idl++;
 }
 const resources=[['f',r?.f],['w',r?.w],['g',r?.g],['s',r?.s]];
 for(let i=0;i<resources.length;i++){
  const [kind,value]=resources[i],x=l.resourceX+i*l.slotWidth;
  X.fillStyle=CK_HUD_THEME.surface;
  X.fillRect(x+2,9,Math.max(0,l.slotWidth-5),43);
  ico(kind,x+15,25);
  const amount=String(Number.isFinite(value)?value|0:0);
  const size=Math.max(11,Math.min(l.compact?17:20,(l.slotWidth-38)/(Math.max(1,amount.length)*.61)));
  tx(amount,x+32,l.firstY,size,CK_HUD_THEME.text);
  tx('('+gc[kind]+')',x+32,l.workerY,l.compact?11:13,CK_HUD_THEME.secondary);
 }
 X.fillStyle=CK_HUD_THEME.surface;
 X.fillRect(l.popX+2,9,Math.max(0,l.popWidth-5),43);
 const popLabel=popOf(0)+'/'+capOf(0);
 const tinyPop=l.popWidth<104;
 if(!tinyPop)ico('p',l.popX+15,25);
 tx(hudTopFit(popLabel,l.popWidth-(tinyPop?14:37),tinyPop?14:18),
  l.popX+(tinyPop?9:32),l.firstY,tinyPop?14:18,CK_HUD_THEME.text);
 tx('POPULATION',l.popX+9,l.workerY,l.popWidth<85?10:11,CK_HUD_THEME.secondary);
 const statusTop=l.summaryTop;
 function statusChip(x,w){
  X.fillStyle=CK_HUD_THEME.surface;
  X.fillRect(x+2,statusTop,Math.max(0,w-5),l.compact?34:43);
 }
 statusChip(l.idleX,l.idleWidth);
 const idleLabel='Idle '+idl;
 // The actual worker count must survive two- and three-digit army scenes.
 // Size the label to its chip; never truncate the count to an ellipsis.
 const idleSize=Math.max(9,Math.min(l.compact?12:16,
  (l.idleWidth-27)/(Math.max(1,idleLabel.length)*.62)));
 X.fillStyle=idl?CK_HUD_THEME.idle:CK_HUD_THEME.inactive;
 X.beginPath();X.arc(l.idleX+13,l.summaryY-6,6,0,Math.PI*2);X.fill();
 tx(idleLabel,l.idleX+25,l.summaryY,idleSize,
  idl?CK_HUD_THEME.idle:CK_HUD_THEME.secondary);
 statusChip(l.ageX,l.ageWidth);
 const ageIndex=Array.isArray(S.age)?S.age[0]:0;
 const ageName=typeof rulesetAgeName==='function'?rulesetAgeName(S?.civ?.[0],ageIndex):(typeof AG!=='undefined'&&AG[ageIndex]?.n)||'Age unavailable';
 const ageSize=l.compact?Math.max(10,Math.min(14,(l.ageWidth-18)/(Math.max(1,ageName.length)*.73))):Math.min(19,Math.max(15,l.ageWidth/10));
 tx(hudTopFit(ageName,l.ageWidth-18,ageSize),
  l.ageX+10,l.summaryY,ageSize,CK_HUD_THEME.gold);
 statusChip(l.statusX,l.statusWidth);
 const clock=(S.t/60|0)+':'+String(S.t%60|0).padStart(2,'0');
 const matchFont=l.compact?14:Math.min(18,Math.max(14,l.statusWidth/14));
 const matchText=hudTopStatus(difficultyName(diff),gs,clock,l.statusWidth-18,matchFont);
 tx(matchText,CW-l.edge-9,l.summaryY,matchFont,CK_HUD_THEME.secondary,'right');
}
function researchNameForHud(rs){return rs?.k==='age'?'next age':(typeof romeResearchName==='function'?romeResearchName(rs?.k,0):TE[rs?.k]?.n)||'unknown technology'}
/* Narrow-view HUD docking: keep selected-unit text above the quick-select
 * row, not behind its buttons or the minimap. Wide Xbox presentation retains
 * the existing layout and exact informational strings. */
function hudLowerLayout(width,height){
 const short=height<580,h=short?60:100;
 return {x:8,y:Math.max(106,height-h-224),w:Math.max(240,width-16),h,short};
}
function hudLowerLines(message,width,font,maxLines){
 const limit=Math.max(8,Math.floor(Math.max(0,width)/(Math.max(1,font)*.6)));
 const words=String(message??'').trim().split(/\s+/).filter(Boolean),result=[];
 let current='';
 for(const word of words){
  let remaining=word;
  while(remaining.length>limit){
   if(current){result.push(current);current=''}
   result.push(remaining.slice(0,limit));remaining=remaining.slice(limit);
  }
  if(!remaining)continue;
  const candidate=current?current+' '+remaining:remaining;
  if(candidate.length>limit){if(current)result.push(current);current=remaining}
  else current=candidate;
 }
 if(current)result.push(current);
 if(result.length>maxLines){
  const clipped=result.slice(0,maxLines);
  clipped[maxLines-1]=clipped[maxLines-1].slice(0,limit-1)+'…';
  return clipped;
 }
 return result;
}
function hud(){const r=S.res[0];topbar(r);if(cmp)cmpHud();{const a=vm===5?(S.kh||[]):(S.vc||[]),lead=vm===1||vm===2?victoryHoldLeader(a):a.reduce((best,v,i)=>v>(a[best]||0)?i:best,0),progress=a[lead]||0;if(vm===4)tx('SCORE MODE · '+Math.ceil(Math.max(0,scoreLimit-S.t)/60)+' MIN LEFT · YOUR SCORE '+((S.scoreCache||[])[0]||0),CW/2,CH-134,22,'#f2d28a','center');else if(vm===5)tx(progress>0?(lead===0?'YOUR KINGDOM':'KINGDOM '+(lead+1))+' CONTROLS THE HILL · '+Math.ceil(Math.max(0,300-progress))+'s TO WIN':'KING OF THE HILL · HOLD THE CENTRAL HILL FOR 5 MIN',CW/2,CH-134,20,progress>0?(lead===0?'#9ae6b4':'#ff9a9a'):'#f2d28a','center');else if(vm===6)tx('SUDDEN DEATH · DEFEND YOUR TOWN CENTRE',CW/2,CH-134,20,'#ff9a9a','center');else if(vm&&progress>0)tx((lead===0?'Your ':'Kingdom '+(lead+1)+' ')+(vm===1?'Wonder':'Relic')+' victory in '+Math.ceil(victoryHoldRemaining(lead,progress))+'s'+(victoryHoldRate(lead)<1?' (Atheism)':''),CW/2,CH-134,24,lead===0?'#9ae6b4':'#ff9a9a','center')}/* Age, speed and match clock are now drawn in the responsive topbar. */
const lower=CW<1000?hudLowerLayout(CW,CH):null;
if(lower)panel(lower.x,lower.y,lower.w,lower.h);
else panel(0,CH-120,mm.x-8,120);
quickBar();
const s=Array.isArray(S.sel)?S.sel.filter(a=>a&&a.hp>0):[],queueWait=s.length===1&&Array.isArray(s[0].q)&&s[0].q.every(q=>q&&typeof q.k==='string'&&Number.isFinite(q.t))&&B[s[0].k]?.n?productionQueueWait(s[0]):null;let l=buttonHint('Nothing selected - left stick pans camera; A selects at centre');
// Reuse the idle caption so the opening hint never covers a selected unit or the map.
if(!s.length&&S.vp&&S.t<30&&!menu&&!place&&
 !(typeof window!=='undefined'&&window.CK_NET?.isRunning?.())){
 l=CW<440?'R3 · Villager priorities':
  (lower?.short||CW<640||(!lower&&CW<1120))?'Press R3 to set villager priorities':
  'Press the right stick (R3) to set villager priorities or use Pause → Worker target.';
}
if(s.length){
 const a=s[0],building=a.q!=null,queue=Array.isArray(a.q)?a.q:[],def=building&&typeof B[a.k]?.n==='string'?B[a.k]:null;
 if(building){
  l=`${def&&typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[a.t])?populationSupportLabel(a.k,a.t):def?.n||'Building'}  HP ${a.hp|0}/${a.mh||0}`;
  if(a.k==='dock'&&a.done)l+=`  Sheltered ${Array.isArray(a.cg)?a.cg.filter(u=>u?.hp>0&&u.ld===a).length:0}/${civilizationGarrisonCapacity(a)}`;
  if(a.done&&queue.length){
   const names=queue.map(q=>q&&U[q.k]?(unitName(q.k,a.t,S,q.mercKipchak)?.[0]||'?'):'?').join('');
   const rate=U[queue[0]?.k]&&typeof trainRate==='function'?trainRate(a,queue[0].k):1;
   const remaining=queueWait?.label||(Number.isFinite(queue[0]?.t)?Math.ceil(queue[0].t/rate)+'s':'time unknown');
   l+=`  Training ${names} (${remaining})`;
  }else if(!a.done)l+=def?.bt>0&&Number.isFinite(a.pr)?`  Building ${(a.pr/def.bt*100)|0}%`:'  Building (details unavailable)';
  else if(a.k==='caravanserai')l+=' · Speeds up and heals allied Trade Carts';
  else if(!Array.isArray(a.q))l+='  Queue unavailable';
 }else if(U[a.k]&&S.tech?.[a.t])l=`${unitName(a.k,a.t,S,a.mercKipchak)}${s.length>1?' +'+(s.length-1)+' more':''}  HP ${a.hp|0}/${mhp(a)}  ${stt(a)}  ${a.k==='treb'?trebuchetModeLabel(a)+(a.o==='tm'?'':' · '):''}${a.o==='tm'?'':a.o==='ag'?'Attack Ground':TASK[a.o]||'Idle'}${a.k==='trn'?' - cargo '+(a.cg?.length||0)+'/'+transportCapacity(a):a.cg?.length?' - cargo '+a.cg.length+'/5':''}${a.car>0?' - carrying '+(a.car|0)+' '+(typeof a.ct==='string'?a.ct.toUpperCase():'resource'):''}`;
 else l=buttonHint('Unit stats unavailable — B Deselect','Unit stats unavailable — click empty ground');
}
const production=s.filter(b=>b&&b.t===0&&b.hp>0&&b.done&&Array.isArray(b.q)&&B[b.k]?.tr?.length);
if(Array.isArray(s[0]?.q)&&production.length>1)l=production.length+' production buildings selected · '+production.reduce((n,b)=>n+b.q.length,0)+' units queued';
const desktop=typeof desktopInput!=='undefined'&&desktopInput.active;
if(desktop&&!s.length)l='Click or drag to select   •   Arrows pan   •   Wheel zooms';
const status=l+(s[0]?.rs?'  Researching '+researchNameForHud(s[0].rs)+' '+Math.ceil(s[0].rs.t/(typeof buildingResearchRate==='function'?buildingResearchRate(s[0],s[0].rs.k):1))+'s':'');
if(lower){
 const size=lower.short?15:16,lines=hudLowerLines(status,lower.w-24,size,lower.short?1:2);
 lines.forEach((line,i)=>tx(line,lower.x+12,lower.y+(lower.short?23:27)+i*17,size,CK_HUD_THEME.text));
}else{
 // The four D-pad controls are painted inside the wide lower panel.
 // Wrap unit information to the actual available left-hand space.
 const available=Math.max(220,(typeof quickBarLayout==='function'?
  quickBarLayout(CW,CH,mm.x).x:mm.x-262)-36);
 hudLowerLines(status,available,19,2).forEach((line,i)=>
  tx(line,20,CH-92+i*21,19,CK_HUD_THEME.text));
}
const pcHints=desktop?(place?['Click to build   Shift repeats','Right-click to cancel']:
 menu?.grid?['Choose a building','Esc cancels']:menu?['Click or press Enter','Esc closes   Tab changes page']:
 pat||desktopInput.target?[(desktopInput.target||'Order')+' • Click a target','Esc cancels']:
 s[0]?.k==='vil'?['Q Economy   W Military','Right-click orders   Tab commands']:
 s[0]?.k==='tc'?['Q Villager   A Loom   Z Age up','Right-click rally   Tab commands']:
 s.length?['Right-click orders   Space focus','Tab commands   F3 pause']:
 ['H Town Centre   . Idle villager','Tab commands   Esc pause']):null;
const h=desktop?pcHints.join('   •   '):buttonHint(place?'A Place   LT+A Place more   B Cancel   (green = valid)':menu?'RT radial: left stick choose   A Confirm   Y Switch page   X Cancel last queued   B Close':queueWait?queueWait.hint+'  RT Command menu  LB Groups  RB Minimap  B Deselect':'A Select / command (hold: box)  RT Command menu  Y Shortcut  LB Groups  RB Minimap  D-pad Quick select  LT Modifier  B Deselect  Menu Pause');
if(lower){
 const hintLines=desktop?pcHints:(place?['A Place  LT+A Repeat','B Cancel']:
  menu?['RT Menu  A Confirm','B Close  X Cancel Queue']:
  queueWait?[queueWait.hint,'B Deselect']:
  ['A Select  RT Menu  LB Groups','RB Map  B Back  Menu Pause']).map(line=>buttonHint(line));
 const hintSize=lower.w<430?12:13;
 if(lower.short){
  // Very short landscapes have only room for one concise caption.
  tx(hudTopFit(hintLines.join('  '),lower.w-32,hintSize),lower.x+12,
   lower.y+lower.h-20,hintSize,CK_HUD_THEME.secondary);
 }else hintLines.forEach((line,i)=>tx(line,lower.x+12,lower.y+61+i*17,
  hintSize,CK_HUD_THEME.secondary));
}else{
 const available=Math.max(220,(typeof quickBarLayout==='function'?
  quickBarLayout(CW,CH,mm.x).x:mm.x-262)-36);
 const hintSize=CW>=1440?20:16;
 hudLowerLines(h,available,hintSize,2).forEach((line,i)=>
  tx(line,20,CH-44+i*24,hintSize,CK_HUD_THEME.secondary));
}

minimapDraw(mm,0);
let y=80;for(const n of notes){X.globalAlpha=Math.min(1,n.t);tx(n.s,CW/2,y,24,'#fff','center');y+=32}X.globalAlpha=1;
if(menu&&!menu.rad){
 const {items,N,i}=listMenuPage(menu),V=Math.min(Math.max(N,1),Math.max(5,((CH-200)/44)|0),11),
  off=Math.max(0,Math.min(i-(V>>1),N-V)),w=520,x=CW/2-w/2,
  rh=Math.min(56,(CH-200)/V|0),y0=Math.max(4,(CH-(V*rh+110))/2|0),fs=Math.min(24,rh*.5|0);
 panel(x,y0,w,V*rh+110);
 if(!N)tx(buttonHint('No commands available — A or B to close','No commands available — Esc to close'),x+20,y0+V*rh+92,18,'#cbd5e1');
 else tx(DS[items[i].l]||'',x+20,y0+V*rh+92,18,'#cbd5e1');
 tx((typeof menu.title==='string'?menu.title:'Commands')+(N>V?'  ('+(i+1)+'/'+N+')':''),x+20,y0+40,28,'#f2c14e');
 for(let j=off;j<off+Math.min(V,N);j++){
  const it=items[j],yy=y0+60+(j-off)*rh;
  if(j===i){X.fillStyle='#2f63c4';X.fillRect(x+10,yy,w-20,rh-6)}
  tx(it.l,x+24,yy+rh*.65,fs,it.lk?'#888':'#fff');
  tx(it.lk||cs(it.c),x+w-24,yy+rh*.65,fs-4,it.lk?'#f99':'#cbd5e1','right')
 }
}
}

/* Full-screen menu and campaign views: js/ui-screens.js. */

/* Controller command overlays: js/ui-commands.js. */

/* Shared canvas text primitive used by menus, HUD and engine overlays. */
function tx(s,x,y,sz=20,c='#fff',al='left',maxWidth){X.font=`bold ${sz}px system-ui,sans-serif`;X.fillStyle=c;X.textAlign=al;if(maxWidth)X.fillText(s,x,y,maxWidth);else X.fillText(s,x,y)}

/* Draw only the selected first march, only while adding waypoints.
 * Original A* waypoints stay on the unit and in saves; this read-only preview
 * samples at most 34 points and never reveals a fogged-out tile. B and the
 * original Xbox command mapping remain owned by the input module. */
function drawQueuedMarchPreview(){
 if(pat!==5||!S||!Array.isArray(S.sel)||!Array.isArray(S.us))return;
 const unit=S.sel.find(u=>u&&u.t===0&&u.hp>0&&!u.ld&&u.o==='m'&&
  Array.isArray(u.p)&&u.p.length>0&&S.us.includes(u));
 if(!unit)return;
 const route=unit.p,step=Math.max(1,Math.ceil(route.length/32)),samples=[[unit.x,unit.y]];
 for(let i=0;i<route.length;i+=step)samples.push(route[i]);
 if((route.length-1)%step)samples.push(route[route.length-1]);
 const screenPoint=p=>{
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return null;
  const [x,y]=p;
  if(x<0||y<0||x>=W||y>=H||S.ex&&!S.ex[(y|0)*W+(x|0)])return null;
  const screen=w2s(x,y);
  return Array.isArray(screen)&&screen.length===2&&screen.every(Number.isFinite)?screen:null;
 };
 X.save();
 try{
  X.lineWidth=2;X.strokeStyle='rgba(255,210,74,.85)';X.setLineDash([7,5]);X.beginPath();
  let pen=false,segments=0;
  for(const sample of samples){
   const point=screenPoint(sample);
   if(!point){pen=false;continue}
   if(!pen)X.moveTo(point[0],point[1]);else{X.lineTo(point[0],point[1]);segments++}
   pen=true;
  }
  if(segments)X.stroke();
  X.setLineDash([]);
  const end=screenPoint(route[route.length-1]);
  if(end){
   X.beginPath();X.arc(end[0],end[1],9,0,Math.PI*2);X.stroke();
   tx('MARCH END',end[0]+13,end[1]-10,13,'#ffdb74');
  }
 }finally{X.restore()}
}

// Controller-first in-match presentation. Simulation and controller state remain owned by engine.js/input.js.
function drawGameOverlays(dt){if(mode==='play'){const[wx,wy]=s2w(cur.x,cur.y);hud();if(pat===5)drawQueuedMarchPreview();if(ov)drawOv();if(boxR){X.strokeStyle='#8cff3c';X.lineWidth=2;X.setLineDash([7,5]);X.strokeRect(Math.min(boxR.x0,boxR.x1),Math.min(boxR.y0,boxR.y1),Math.abs(boxR.x1-boxR.x0),Math.abs(boxR.y1-boxR.y0));X.setLineDash([]);X.fillStyle='rgba(140,255,60,.12)';X.fillRect(Math.min(boxR.x0,boxR.x1),Math.min(boxR.y0,boxR.y1),Math.abs(boxR.x1-boxR.x0),Math.abs(boxR.y1-boxR.y0))}if(menu&&menu.rad)drawRadial();if(cgo)drawCg();if(vpWheel)drawVillagerPriorityWheel();const h=pick(wx,wy);
if(typeof desktopInput==='undefined'||!desktopInput.active){
X.strokeStyle='#fff';X.lineWidth=3;X.beginPath();X.arc(cur.x,cur.y,12,0,7);X.moveTo(cur.x-20,cur.y);X.lineTo(cur.x+20,cur.y);X.moveTo(cur.x,cur.y-20);X.lineTo(cur.x,cur.y+20);X.stroke();X.lineWidth=1;}
if(pat&&!(typeof desktopInput!=='undefined'&&desktopInput.active))tx(buttonHint(pat===2?'ATTACK MOVE: A set point, B cancel':pat===3?'FOLLOW: select a friendly target, B cancel':pat===4?'GUARD: select a friendly target, B cancel':pat===5?'WAYPOINT: A add next point, B finish':pat===7?'ATTACK GROUND: A fire, B cancel':pat===8?'GARRISON: A board siege carrier, B cancel':'PATROL: A set point, B cancel'),cur.x+22,cur.y+30,20,'#ffd24a');
if(h&&!(menu&&menu.rad)&&!cgo&&!vpWheel)tx(h.rl?'Relic':h.q?(B[h.k]&&typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ?.[h.t])?populationSupportLabel(h.k,h.t):B[h.k]?.n||'Building')+(h.t?' (enemy)':'')+' '+(h.hp|0)+'/'+h.mh:h.k in NM&&!U[h.k]?(h.whale===1?'Whale':h.fi?'Fish':h.huntKind==='boar'&&h.carcass!==1?'Wild Boar ('+h.huntHp+' HP)':h.huntKind==='deer'&&h.carcass!==1?'Deer ('+h.huntHp+' HP)':h.carcass===1?(S.civ?.[h.preservedBy]===51?'Preserved meat':'Carcass'):h.herdable===1?(h.herdTeam===0?'Your sheep':!S.vs[h.y*W+h.x]?'Sheep':Number.isInteger(h.herdTeam)?(diplomacyRelation(0,h.herdTeam)==='ally'?'Allied sheep':'Rival sheep'):'Wild sheep'):h.an?'Deer':h.pasture?'Pasture':h.fm?'Farm':NM[h.k])+' '+(h.amt|0):(h.t?'Enemy ':'')+unitActorName(h,S)+' '+(h.hp|0)+'/'+mhp(h),cur.x+22,cur.y-14,20,h.t?'#f99':'#fff')}
else hud();
if(mode==='pause')drawPause();if(perfHud)drawPerfOverlay(dt);
if(mode==='end'){const p=S.pl;shade(S.over==='win'?(cmp?'MISSION COMPLETE':'VICTORY'):S.over==='draw'?'DRAW':'DEFEAT',[...(S.why?[S.why]:[]),`Time ${(S.t/60|0)}:${String(S.t%60|0).padStart(2,'0')}   Units trained ${p.tr}   Enemies defeated ${p.kills}`,`Buildings built ${p.bl}   Resources gathered ${p.gath|0}`],cmp?(S.over==='win'?(nextCampaignMission(cmp.i)!==null?'A Next mission    B Mission list':'A Mission list    B Main menu'):'A Retry mission    B Mission list'):(window.CK_NET&&window.CK_NET.snapshot().roomCode?'A or B: leave multiplayer and return to title':'A Play again    B Main menu'),S.over==='win'?'#9ae6b4':S.over==='draw'?'#f2d28a':'#f99')}if(window.CK_NET&&(mode==='play'||mode==='pause'))window.CK_NET.drawMatchStatus()}

// Full-screen views are presentation-owned; return true when a view handled this frame.
function drawFrontEndScreen(){if(mode==='title'){drawTitle();return true}if(mode==='multiplayer'){if(window.CK_NET)window.CK_NET.drawLobby();else drawTitle();return true}if(mode==='remap'){drawRemap();return true}if(mode==='info'){drawInfo2();return true}if(mode==='civilizations'){drawCivilizations();return true}if(mode==='setup'){drawSetup();return true}if(mode==='opts'){drawOpts();return true}if(mode==='slots'){drawSlots();return true}if(mode==='camp'){drawCamp();return true}if(mode==='brief'){drawBrief();return true}if(mode==='obj'){drawObj();return true}if(mode==='tree'){drawTree();return true}return false}

// All per-frame values below belong to the same completed draw. Aggregates
// are labelled by their own window and survive a pause, never a new fixture.
function drawCompletedBattlePanel(b){
 const f=b.last,s=b.summary,worst=b.worst,total=b.session;
 const ms=value=>value.toFixed(1),mb=bytes=>(bytes/1048576).toFixed(1);
 const rate=g=>g.lookups?g.hits+'/'+g.lookups+' ('+Math.round(100*g.hits/g.lookups)+'%)':UNIT_READ_MODE==='reuse'?'0/0':'off';
 const rows=[];
 const row=(label,accent=false)=>rows.push([label,accent]);
 row('PERF  '+(1000/f.interval).toFixed(2)+' FPS  '+ms(f.interval)+' ms   |   FRAME '+f.sequence+'   TICK '+f.tick+'   '+f.units+' units   '+f.buildings+' buildings',true);
 const report=typeof currentBattleReport==='function'&&currentBattleReport();
 if(report){
  row('Adapter '+report.renderer,true);
  row(report.size+' · '+f.liveCanvases+' canvases · graphics est. '+mb(f.nativeEstimateBytes)+' MiB · '+report.status);
 }
 row('TEAMS '+f.teams.join(' / ')+'   TINT HIT '+f.tintHits+'   NEW '+f.tintNew+'   EVICT '+f.tintEvicted);
 row('RAF '+ms(f.interval)+'   LOOP '+ms(f.loop)+'   GAP '+ms(f.gap)+'   (trace '+ms(f.traceMs)+', remaining '+ms(f.untrackedGap)+')');
 row('SIM '+ms(f.simMs)+' / '+f.ticks+' ticks   PAD '+ms(f.pad)+'   CTL '+ms(f.ctl)+'   DRAW '+ms(f.drawMs)+'   LOOP OTHER '+ms(f.loopOther));
 row('CHUNK '+ms(f.chunk)+'   TILE '+ms(f.tile)+'   FOG '+ms(f.fog)+'   WORLD '+ms(f.world)+'   FX '+ms(f.fx)+'   UI '+ms(f.ui));
 row('NODE '+ms(f.node)+' ('+f.nodeCount+')   BLD '+ms(f.building)+' ('+f.buildingCount+')   UNIT '+ms(f.unitMs)+' ('+f.visibleUnits+')   WORLD OTHER '+ms(f.worldOther));
 row('DRAW OTHER '+ms(f.drawOther)+'   |   Nested   WARM '+ms(f.warmMs)+'   FREE '+ms(f.cleanupMs)+' ('+f.surfaceReleases+')',true);
 row('UNIT ms   READ '+ms(f.unitReadMs)+'   TINT '+ms(f.unitTintMs)+'   CANVAS '+ms(f.unitCanvasMs)+'   WRITE '+ms(f.unitWriteMs)+'   CROP '+ms(f.unitCropMs)+'   DRAW '+ms(f.unitDrawMs));
 row('FRAME  '+f.readbackPixels+' px   NEW tint/crop '+f.tints+'/'+f.crops+'   EVICT '+f.tintEvictions+'/'+f.cropEvictions+'   PARENT '+f.cropParentEvictions);
 row('UNIQUE  TINT '+f.tintDemand+' ('+mb(f.tintDemandPixels*4)+' MiB)   CROP '+f.cropDemand+' ('+mb(f.cropDemandPixels*4)+' MiB)   BUILD '+mb(f.buildingTintPixels*4)+' MiB');
 row('CROP '+f.cropCount+'/'+TROOP_TEXTURE_ENTRY_LIMIT+'  '+mb(f.cropPixels*4)+'/'+mb(TROOP_TEXTURE_PIXEL_LIMIT*4)+' MiB   TINT '+mb(f.troopTintPixels*4)+'/'+mb(f.troopTintLimit*4)+' MiB');
 row('LIMIT HITS   TINT '+f.troopPoolPressure+'   GLOBAL '+f.globalTintPressure+'   CROP ENTRIES '+f.cropEntryPressure+'   PIXELS '+f.cropPixelPressure);
 row('CANVAS '+f.width+'x'+f.height+'   DPR '+f.dpr.toFixed(2)+'   ZOOM '+f.zoom.toFixed(2)+'   SCALE '+Math.round(f.scale*100)+'%   LOSS '+f.losses);
 row('RETAINED '+f.liveCanvases+' canvases   '+mb(f.canvasBytes)+' MiB   EST + ATL '+mb(f.nativeEstimateBytes)+' MiB');
 row('PREP '+f.tintWarmStatus+'   NEXT '+f.tintPredRemaining+'   HINTS '+f.tintPredResident+'   OVERFLOW '+f.transientTints+'   REUSE '+f.transientPixelHits);
 row('LAST '+s.n+'   AVG '+ms(s.mean)+'   MEDIAN '+ms(s.median)+'   P95 '+ms(s.p95)+'   MAX '+ms(worst.interval)+' ms',true);
 row('WORST #'+worst.sequence+'   SIM '+ms(worst.simMs)+'   DRAW '+ms(worst.drawMs)+'   READ '+ms(worst.unitReadMs)+'   FREE '+ms(worst.cleanupMs)+'   GAP '+ms(worst.gap));
 if(f.bitmap)row('BITMAP '+f.bitmap.status+'   '+f.bitmap.count+'/'+f.bitmap.total+' sheets   est '+mb(f.bitmap.bytes)+' MiB',true);
 if(f.glStatus){
  row('GPU '+f.glStatus+'   setup '+ms(f.glSetup)+' ms   frame '+f.glFrames+'   submit + copy '+ms(f.glMs)+' ms',true);
  row('SESSION GPU '+total.glFrames+'   fallback '+total.glFallbacks+'   pixels '+total.glPixels+'   submit + copy '+ms(total.glMs)+' ms');
 }
 row('SESSION '+total.n+' frames   SOURCE REUSE '+rate(total)+'   avoided '+mb(total.saved)+' MiB');
 row('CROPS '+total.crops+'   EVICT '+total.evictions+'   AVG READ '+ms(total.read/total.n)+'   AVG FREE '+ms(total.cleanup/total.n));
 row('BATTLE TIME   |   frames   avg / max ms   avg read ms   source hits / lookups',true);
 b.stages.forEach((g,i)=>{
  const label=['EARLY 0-6s','MID 6-12s','LATE 12s+'][i];
  row(label+(g.n?'   '+g.n+'   '+ms(g.ms/g.n)+' / '+ms(g.max)+'   READ '+ms(g.read/g.n)+'   '+rate(g):'   waiting'));
 });
 if(UNIT_READ_MODE==='reuse')row('SOURCE REUSE '+f.rawHits+' hits   '+mb(f.rawBytes)+'/'+mb(unitSourceLimit())+' MiB',true);
 if(UNIT_READ_MODE==='probe'){
  const p=f.readProbe;
  row(p?'SAMPLE '+p.pixels+'px   ATLAS '+ms(p.drawMs)+'   SYNC '+(p.sync?ms(p.syncMs):'off')+'   FULL '+ms(p.fullMs)+'   REPEAT '+ms(p.repeatMs):'SAMPLE waiting',true);
  if(p)row('LOAD decode '+(p.decode?(p.decode.ok?'ready ':'fallback ')+ms(p.decode.ms)+' ms':'unknown')+'   CPU WRITE '+ms(p.writeMs)+' READ '+ms(p.controlMs));
  f.probeMeans.forEach(({mean:a,n},i)=>row((i?'SYNC':'DIRECT')+(a?' n='+n+' '+Math.round(a.pixels/1000)+'k px   A '+ms(a.drawMs)+' S '+ms(a.syncMs)+' FULL '+ms(a.fullMs)+' REP '+ms(a.repeatMs)+' CPU '+ms(a.controlMs):' waiting')));
 }
 const detail=f.unitParts&&GRAPHICS_TRACE.frame.unitParts;
 if(detail)row('HP BARS '+(battleBitmaps.barsOff?'OFF':'SINGLE')+'   AVG early/mid/late   LATE stats n='+Math.min(b.stages[2].parts?.n||0,LATE_UNIT_LIMIT),true);
 const stacked=detail&&CW<1080,slots=unitPhaseRows.length+1;
 const width=Math.min(570,CW-24),spacing=Math.min(18,(CH-84)/(rows.length+(stacked?slots:0)));
 if(detail)drawUnitPhases(b.stages,stacked?12:590,stacked?76+rows.length*spacing:62,
  stacked?width:Math.min(550,CW-602),stacked?slots*spacing:CH-74);
 X.fillStyle='rgba(5,8,14,.92)';X.fillRect(12,62,width,rows.length*spacing+12);
 rows.forEach(([label,accent],i)=>tx(label,21,68+(i+.8)*spacing,Math.min(12,spacing*.78,(width-18)/(.64*label.length)),accent?'#f8e6b5':'#e2e8f0','left',width-18));
}

// The first three columns are means. The final three describe late frames
// only, including frames with no damaged troops or no chunk work.
const unitPhaseRows=[
 ['ms/frame'],['Frame','interval'],['LOOP','loop'],['DRAW total','drawMs'],
 ['UNIT','unitMs'],['Pose + setup','pose'],['Atlas + cache','lookup'],
 ['Fallback + FX','fallbackFx'],['Ground','ground'],['Sprite setup','sprite'],
 ['Marks + cargo','marks'],['Max HP lookup','maxHealth'],['HP bar draw','barMs'],
 ['Teardown','teardown'],['Remainder','remainder'],['Read','unitReadMs'],
 ['Tint','unitTintMs'],['Canvas','unitCanvasMs'],['Write','unitWriteMs'],
 ['Crop','unitCropMs'],['Draw','unitDrawMs'],['Selected dmg #','damaged'],['Bars drawn #','bars'],
 ['GAP','gap'],['SIM','simMs'],['CHUNK','chunk'],['TILE','tile'],['FOG','fog'],
 ['Timers est.','clockMs'],['Collect + probe','collect'],['Extra HUD','hud']
];
function drawUnitPhases(stages,left,top,width,available){
 const start=performance.now(),late=stages[2].parts;
 const step=Math.min(18,(available-8)/unitPhaseRows.length),size=Math.min(12,step*.78,width/41);
 X.fillStyle='rgba(5,8,14,.92)';X.fillRect(left,top,width,unitPhaseRows.length*step+8);
 X.save();X.font='bold '+size+'px monospace';X.textAlign='left';
 unitPhaseRows.forEach(([label,key],i)=>{
  const y=top+4+(i+.8)*step;
  const cost=key==='clockMs'||key==='collect'||key==='hud';
  const digits=cost||key==='maxHealth'||key==='barMs'||key==='teardown'||key==='remainder'?2:1;
  let line=label.padEnd(16);
  stages.forEach(({parts:a},j)=>{
   const s=a?.series?.[key];
   const avg=s?s.sum/s.sorted.length:a?.n?a[key]/a.n:null;
   const value=!key?['EARLY','MID','LATE'][j]:avg==null?'-':avg.toFixed(digits);
   line+=value.padStart(8);
  });
  const v=late?.series?.[key]?.sorted,n=v?.length;
  if(!key)line+=' LATE MED     P95     MAX';
  else if(n){
   const median=(v[(n-1)>>1]+v[n>>1])/2;
   for(const x of [median,v[Math.ceil(.95*n)-1],v[n-1]])line+=x.toFixed(digits).padStart(8);
  }else line+='       -       -       -';
  X.fillStyle=!i||key==='unitMs'||key==='gap'||key==='chunk'||cost?'#f8e6b5':'#e2e8f0';
  X.fillText(line,left+6,y,width-12);
 });
 X.restore();
 GRAPHICS_TRACE.frame.unitParts.hud=performance.now()-start;
}
