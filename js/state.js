/* Crown & Kingdoms — shared runtime state, canvas minimap buffers and core helpers. */
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];const TEAM_COLORS=['#3b82f6','#d9423a','#a855f7','#eab308'];const teamColor=t=>TEAM_COLORS[t]||'#64748b';
let S,pad=null,P=[],E=[],prev=[],mode='title',ca=0,diff=1,kingdoms=2,startAge=0,startRes=0,startArmy=0,startVillagers=1,workerQuick=0,popLimit=200,mapLayout=0,gameMode=0,perfHud=0,perfFps=0,perfStepMs=0,perfStepCount=0,perfFogMs=0,perfDrawMs=0,perfStepPeak=0,perfDrawPeak=0,perfChunksMs=0,perfTilesMs=0,perfObjectsMs=0,perfNodeMs=0,perfBuildingMs=0,perfUnitMs=0,perfOtherWorldMs=0,perfNodeCount=0,perfBuildingCount=0,perfUnitCount=0,perfEffectsMs=0,perfUiMs=0,perfPadMs=0,perfControlMs=0,perfLoopMs=0,perfGapMs=0,perfFrameIntervalMs=0,perfSaveMetrics={kind:'NONE',ok:null,total:0,peak:0,serialize:0,storage:0,bytes:0,count:0,failures:0},perfFlatField=0,perfLayerMode=0,perfRenderScale=1,perfSharpHud=0,perfTestMatch=0,menu=null,place=null,fx=[],notes=[],cur={x:600,y:400},cam={x:0,y:0},idleI=0,gpErr='',aip=0,ti=0,si=0,oi=0,rbk='pause',seedOv=null,aiCiv=-1,cmp=null,bi=0,ci=0,PRF=null,VOL={m:.8,mu:.4,sf:.8,am:.5},rmb=1,RE=[],civ=0,fm=0,vm=0,scoreLimit=1200,mt=0,mus=1,corp=[],rub=[],pm=0,gs=1,gt=0,ov=0,snd=1,dz=.18,dzr=.18,AC=null,ER=[],BM={},hs=0,ri=0,rw=0,msz=1,inf='c',pat=0,cspd=1,camspd=1,last=performance.now(),acc=0;
function resetSavePerformanceMetrics(){perfSaveMetrics={kind:'NONE',ok:null,total:0,peak:0,serialize:0,storage:0,bytes:0,count:0,failures:0}}
const mmc=document.createElement('canvas');mmc.width=W;mmc.height=H;const mmx=mmc.getContext('2d');let mmd=mmx.createImageData(W,H);let PA;function setSize(n){W=H=n;if(typeof clearTerrainChunks==='function')clearTerrainChunks();PA={pr:new Int32Array(n*n),g:new Float32Array(n*n),cl:new Int32Array(n*n),st:new Int32Array(n*n),v:0};mmc.width=n;mmc.height=n;mmd=mmx.createImageData(n,n)}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),note=s=>{uis('note');notes.push({s,t:3.5});if(notes.length>4)notes.shift()};
const mk=s=>{s|=0;const next=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};next.state=()=>s>>>0;return next};

function isWhalingShip(u){return u?.k==='fish'&&(u.tg?.whale===1||u.ct==='g'&&u.car>0)}
function unitActorName(u,world=S){return isWhalingShip(u)?'Whaling Ship':unitName(u.k,u.t,world,u.mercKipchak)}
/* Resolve the visible name of a researched unit in one shared presentation helper. */
function unitName(k,t,world=S,mercenary=false){
 const tech=world?.tech?.[t]||{};
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(world?.civ?.[t])){
  const names={rorClub:tech.rorLegion?'Legion':tech.rorLongSword?'Long Swordsman':tech.rorBroadSword?'Broad Swordsman':tech.rorAxeman?'Axeman':'Clubman',rorBow:tech.rorCompositeBow?'Composite Bowman':tech.rorImprovedBow?'Improved Bowman':'Bowman',rorCavalry:tech.rorCataphract?'Cataphract':tech.rorHeavyCavalry?'Heavy Cavalry':'Cavalry',rorChariot:tech.rorScythedChariot?'Scythed Chariot':'Chariot',rorHoplite:tech.rorCenturion?'Centurion':tech.rorPhalanx?'Phalanx':'Hoplite',rorElephant:tech.rorArmoredElephant?'Armored Elephant':'War Elephant',rorStoneThrower:tech.rorCatapult?'Catapult':'Stone Thrower',rorBallista:tech.rorHelepolis?'Helepolis':'Ballista',rorScoutShip:tech.rorTrireme?'Trireme':tech.rorWarGalley?'War Galley':'Scout Ship',rorCatapultShip:tech.rorJuggernaut?'Juggernaut':'Catapult Trireme',mon:'Priest',cart:'Trader',cog:'Trade Boat',fish:'Fishing Boat'};if(names[k])return names[k];
 }
 if(typeof isClassicalCivilization==='function'&&isClassicalCivilization(world?.civ?.[t])){const names={mil:tech.champ?'Elite Swordsman':tech.twohand?'Heavy Swordsman':'Swordsman',spear:tech.halb?'Elite Spearman':tech.pike?'Veteran Spearman':'Spearman',arc:'Bowman',xbow:tech.arb?'Elite Gastraphetes':'Gastraphetes',scout:tech.huss?'Elite Light Horseman':'Light Horseman',knight:tech.pala?'Elite Heavy Horseman':'Heavy Horseman',cavarch:'Mounted Bowman',mang:'Stone Thrower',scor:'Ballista',mon:'Priest',gal:tech.galleon?'Trireme':'Monoreme',fire:'Incendiary Ship',hulk:'Boarding Ship'};if(names[k])return names[k];}
 if(k==='immortal'||k==='immortalBow')return (tech.eliteImmortal?'Elite Immortal':'Immortal')+' ('+(k==='immortal'?'Spear':'Bow')+')';
 if(k==='mercKipchak')return 'Elite Kipchak (free)';
 if(k==='kipchak'&&mercenary)return 'Elite Kipchak';
 const warship=burmeseWarshipProfile(k,t,world);
 if(warship)return warship.name;
 if(k==='champi')return CHAMPI_RANKS[champiTier(t,world)].name;
 if(k==='hulk')return HULK_TIERS[hulkTier(t,world)].name;
 if(k==='caravel'&&eliteCaravelActive(t,world))return TE.eliteCaravel.n;
 if(k==='longship'&&eliteLongshipActive(t,world))return 'Elite Longship';
 if(k==='mil')return tech.champ?'Champion':tech.twohand?'Two-Handed Swordsman':tech.longs?'Long Swordsman':tech.man?'Man-at-Arms':U[k].n;
 if(k==='spear'&&tech.halb)return 'Halberdier';
 if(k==='spear'&&tech.pike)return 'Pikeman';
 if(k==='xbow'&&tech.arb)return 'Arbalester';
 if(k==='skirm'&&tech.imperialSkirmisher)return 'Imperial Skirmisher';
 if(k==='skirm'&&tech.elsk)return 'Elite Skirmisher';
 if(k==='scout'&&tech.huss)return 'Hussar';
 if(k==='scout'&&tech.lcav)return 'Light Cavalry';
 if(k==='knight'&&world?.civ?.[t]===4&&tech.savar)return 'Savar';
 if(k==='knight'&&tech.pala)return 'Paladin';
 if(k==='knight'&&tech.cavl)return 'Cavalier';
 if(k==='camel'&&imperialCamelActive(t,world))return TE.imperialCamel.n;
 if(k==='camel'&&tech.hcamel)return 'Heavy Camel Rider';
 if(k==='eagle'&&tech.eliteEagle)return 'Elite Eagle Warrior';
 if(k==='cavarch'&&tech.heavyCavArch)return 'Heavy Cavalry Archer';
 if(k==='turtle'&&eliteTurtleActive(t,world))return TE.eliteTurtle.n;
 if(k==='batele'&&tech.heavyBatele)return 'Elite Battle Elephant';
 if(k==='scor'&&tech.heavyScorp)return TE.heavyScorp.n;
 if(k==='mang'&&tech.siegeOnager)return 'Siege Onager';
 if(k==='mang'&&tech.onager)return 'Onager';
 if(k==='ram'&&tech.siegeRam)return 'Siege Ram';
 if(k==='ram'&&tech.cappedRam)return 'Capped Ram';
 if(k==='cgal'&&tech.eliteCgal)return 'Elite Cannon Galleon';
 if(k==='footkonnik'&&typeof eliteUniqueUnitAppearance==='function'&&eliteUniqueUnitAppearance(k,t,world))return 'Elite Dismounted Konnik';
 const elite=eliteUniqueUnitUpgrade(k,t,world);
 if(elite?.k==='eliteRatha')return 'Elite '+U[k].n;
 if(elite)return elite.n;
 return U[k]?U[k].n:k;
}
