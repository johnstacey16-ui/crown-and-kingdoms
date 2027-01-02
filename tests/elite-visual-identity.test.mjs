import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
function create(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);vm.runInContext(source+'\n'+
  readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+
  '\n;globalThis.run=code=>eval(code)',sandbox);
 return sandbox.run;
}
test('distinct Elite equipment requires the owning civilization and researched tier',()=>{
 const run=create();
 run('start();S.civ=[18,1];S.tech=[{},{}]');
 for(const k of ['huskarl','lbow','mgd','axe'])assert.equal(run("drawEliteUniqueUnitMark(X,'"+k+"',0,10,10,1)"),false);
 run('S.tech[0].eliteHuskarl=1');
 assert.equal(run("drawEliteUniqueUnitMark(X,'huskarl',0,10,10,1)"),true);
 assert.equal(run("drawEliteUniqueUnitMark(X,'huskarl',1,10,10,1)"),false);
 run('S.civ[0]=1;S.tech[0]={eliteLongbowman:1}');
 assert.equal(run("drawEliteUniqueUnitMark(X,'lbow',0,10,10,1)"),true);
 assert.equal(run("drawEliteUniqueUnitMark(X,'huskarl',0,10,10,1)"),false);
 run('S.civ[0]=2;S.tech[0]={eliteMangudai:1}');
 assert.equal(run("drawEliteUniqueUnitMark(X,'mgd',0,10,10,1)"),true);
 assert.equal(run("drawEliteUniqueUnitMark(X,'lbow',0,10,10,1)"),false);
 assert.equal(run("drawEliteUniqueUnitMark(X,'mil',0,10,10,1)"),false);
 run('S.civ[0]=0;S.tech[0]={eliteAxeman:1}');
 assert.equal(run("drawEliteUniqueUnitMark(X,'axe',0,10,10,1)"),true);
 assert.equal(run("drawEliteUniqueUnitMark(X,'axe',1,10,10,1)"),false);
 assert.equal(run("drawEliteUniqueUnitMark(X,'mgd',0,10,10,1)"),false);
});
test('Elite paint does not mutate simulation or random state',()=>{
 const run=create();
 run('start();S.civ=[18,1];S.tech=[{eliteHuskarl:1},{}]');
 const before=run('JSON.stringify([S.tech,S.res,S.us,S.bs,S.t,S.r?.state?.()])');
 for(let i=0;i<3;i++)assert.equal(run("drawEliteUniqueUnitMark(X,'huskarl',0,150,150,1)"),true);
 assert.equal(run('JSON.stringify([S.tech,S.res,S.us,S.bs,S.t,S.r?.state?.()])'),before);
});
test('real painted/fallback troop paint invokes Elite accents in regular and sprite-only passes',()=>{
 const run=create();
 run("start();S.civ=[18,1];S.tech=[{eliteHuskarl:1},{}];globalThis.husk=addU(0,'huskarl',20,20);globalThis.marks=[]");
 run("const old=drawEliteUniqueUnitMark;drawEliteUniqueUnitMark=function(...a){marks.push([a[1],a[2]]);return old(...a)}");
 run('drawUnit(husk,new Set())');
 assert.deepEqual(JSON.parse(run('JSON.stringify(marks)')),[['huskarl',0]]);
 run('marks=[];perfUnitPass=1;drawUnit(husk,new Set());perfUnitPass=0');
 assert.deepEqual(JSON.parse(run('JSON.stringify(marks)')),[['huskarl',0]]);
});

test('every current civilization has a visible researched Elite cue with team isolation',()=>{
 const run=create();
 run('start();S.civ=[0,1];S.tech=[{},{}]');
 for(let id=0;id<run('MEDIEVAL_CIV_COUNT');id++){
  run('S.civ[0]='+id+';S.tech[0]={}');
  const [unit,upgrade,name]=JSON.parse(run('JSON.stringify([CIV['+id+'].uu,CIV['+id+'].elite.k,CIV['+id+'].n])'));
  assert.equal(run('drawEliteUniqueUnitMark(X,'+JSON.stringify(unit)+',0,10,10,1)'),false,name+' before Elite');
  run('S.tech[0]['+JSON.stringify(upgrade)+']=1');
  assert.equal(run('drawEliteUniqueUnitMark(X,'+JSON.stringify(unit)+',0,10,10,1)'),true,name+' after Elite');
  assert.equal(run('drawEliteUniqueUnitMark(X,'+JSON.stringify(unit)+',1,10,10,1)'),false,name+' cannot tint enemy');
  assert.equal(run("drawEliteUniqueUnitMark(X,'vil',0,10,10,1)"),false,'normal units remain non-Elite');
 }
});

function rankFixture(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 const modules=['assets','network-sync','network-commands','network-unit-projection','network-unit-render','network-unit-map'];
 vm.runInContext(source+'\n'+modules.map(n=>readFileSync(new URL('../js/'+n+'.js',import.meta.url),'utf8')).join('\n')+`
  seedOv=123456;msz=0;kingdoms=2;start();S.civ=[2,30];S.us=[];S.bs=[];S.tech=[{},{}];
  globalThis.rider=addU(0,'steppe',20,20);
  globalThis.getMap=()=>CK_UNIT_MAP.project(S,0,W,H);
  globalThis.renderPeer=CK_NETWORK_MAP_RENDER.create({context:X,getView:getMap});
  globalThis.calls=[];
  const mark=drawEliteUniqueUnitMark;
  drawEliteUniqueUnitMark=(...args)=>{
   const drawn=mark(...args);
   if(drawn)calls.push([args[1],args[5],args[7],args[8]]);
   return drawn;
  };
  globalThis.run=code=>eval(code);`,sandbox);
 return sandbox.run;
}

test('Elite Steppe helmet follows eligible owners, projected rank, facing and map scale',()=>{
 const run=rankFixture();
 run('drawUnit(rider,new Set());renderPeer.drawEntity(getMap().units[0],8,8,"#fff",false)');
 assert.equal(run('calls.length'),0);
 run('S.tech[0].eliteSteppe=1');
 for(const id of [2,30,31,0]){
  run('S.civ[0]='+id);
  assert.equal(run('!!getMap().units[0].pose.elite'),id!==0);
  assert.equal(run('getMap().units[0].label'),id===0?'Steppe Lancer':'Elite Steppe Lancer');
 }
 run('S.civ[0]=2;drawUnit(rider,new Set());globalThis.peer=getMap().units[0]');
 assert.equal(run('calls.length'),1);
 run('S.tech[0]={};peer.pose.heading=Math.PI;renderPeer.drawEntity(peer,8,8,"#fff",false)');
 assert.equal(run('calls.length'),2,'peer uses projected research even if local team lacks the upgrade');
 assert.equal(run('calls[1][0]'),'steppe');
 assert.equal(run('calls[1][2]'),true);
 assert.equal(run('calls[1][3]'),true);
 assert.equal(run('calls[1][1]'),8*3.4/42);
 run(`unitAssetFrame=()=>({painted:true,f:{w:60,h:60},referenceHeight:60});drawPaintedTroop=()=>{};
  peer.pose.heading=0;renderPeer.drawEntity(peer,12,12,"#fff",false)`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(calls[2])')),['steppe',40/60,false,false]);
});

for(const [kind,civ,upgrade,name,height,paintedHeight=60] of [
 ['cata',3,'eliteCataphract','Cataphract',42],
 ['ele',4,'eliteWarElephant','War Elephant',60],
 ['tk',5,'eliteTeutonicKnight','Teutonic Knight',39,46],
 ['woad',6,'eliteWoadRaider','Woad Raider',39,46],
 ['bers',7,'eliteBerserk','Berserk',39,46],
 ['mamel',8,'eliteMameluke','Mameluke',42],
 ['jan',9,'eliteJanissary','Janissary',39,46],
 ['chuko',10,'eliteChuKoNu','Chu Ko Nu',39,46],
 ['saml',11,'eliteSamurai','Samurai',39,46],
 ['ballistaEle',12,'eliteBallistaElephant','Ballista Elephant',60],
 ['ghulam',13,'eliteGhulam','Ghulam',39,46],
 ['conq',14,'eliteConquistador','Conquistador',42],
 ['genoa',15,'eliteGenoeseCrossbowman','Genoese Crossbowman',39,46],
 ['boyar',16,'eliteBoyar','Boyar',42],
 ['tarkan',17,'eliteTarkan','Tarkan',42],
 ['huskarl',18,'eliteHuskarl','Huskarl',39,46],
 ['jaguar',19,'eliteJaguarWarrior','Jaguar Warrior',39,46],
 ['plumed',20,'elitePlumedArcher','Plumed Archer',39,46],
 ['kamayuk',21,'eliteKamayuk','Kamayuk',39,46],
 ['shotel',22,'eliteShotelWarrior','Shotel Warrior',39,46],
 ['gbeto',23,'eliteGbeto','Gbeto',39,46],
 ['wagon',24,'eliteWarWagon','War Wagon',49],
 ['huszar',25,'eliteMagyarHuszar','Magyar Huszar',42],
 ['orgun',26,'eliteOrganGun','Organ Gun',49],
 ['arambai',27,'eliteArambai','Arambai',42],
 ['rattan',28,'eliteRattanArcher','Rattan Archer',39,46]
])test(name+' fallback follows projected rank and yields to dedicated Elite art',()=>{
 const run=rankFixture();
 run(`S.civ=[${civ},1];S.us=[];rider=addU(0,'${kind}',20,20);
  globalThis.foe=addU(1,'${kind}',21,20);S.tech[1].${upgrade}=1;
  drawUnit(rider,new Set());renderPeer.drawEntity(getMap().units[0],8,8,"#fff",false)`);
 assert.equal(run('calls.length'),0);
 assert.equal(run('getMap().units[0].label'),name);
 assert.equal(run('getMap().battlefield.enemies[0].label'),name,'wrong civilization');
 run(`S.civ[1]=${civ};S.tech[0].${upgrade}=1;globalThis.peer=getMap().units[0]`);
 assert.equal(run('peer.label'),'Elite '+name);
 assert.equal(run('getMap().battlefield.enemies[0].label'),'Elite '+name);
 run(`drawUnit(rider,new Set());S.tech[0]={};peer.pose.heading=Math.PI;
  renderPeer.drawEntity(peer,8,8,"#fff",false)`);
 assert.equal(run('calls[0][3]'),true,'local procedural unit');
 assert.deepEqual(JSON.parse(run('JSON.stringify(calls[1])')),[kind,8*3.4/height,true,true]);
 run(`unitAssetFrame=()=>({painted:true,f:{w:60,h:60},referenceHeight:60});drawPaintedTroop=()=>{};
  peer.pose.heading=0;renderPeer.drawEntity(peer,12,12,"#fff",false)`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(calls[2])')),[kind,40/paintedHeight,false,false]);
 run(`unitAssetFrame=()=>({painted:true,elite:true,f:{w:60,h:60},referenceHeight:60,sc:1});
  renderPeer.drawEntity(peer,8,8,"#fff",false);
  S.tech[0].${upgrade}=1;ASSET.n=1;drawUnit(rider,new Set())`);
 assert.equal(run('calls.length'),3,'no overlay on the dedicated sheet in either renderer');
});

test('procedural Ballista Elephant uses an elephant mount and releases its bolt',()=>{
 const run=create();
 run(`globalThis.shots=[];globalThis.mounts=[];
  globalThis.canvas=new Proxy(X,{get(ctx,key){
   if(key==='scale')return (x,y)=>mounts.push([x,y]);
   if(key==='fillRect')return (...a)=>shots.push(a);
   return ctx[key];
  }});
  paintUnit(canvas,'ballistaEle','#246',0,0)`);
 assert.equal(run("String(USZ('ballistaEle'))===String(USZ('ele'))"),true);
 assert.equal(run('mounts[0][0]'),1.5);
 assert.equal(run('shots.some(rect=>rect[2]===24)'),true);
 run("shots=[];paintUnit(canvas,'ballistaEle','#246',2,1)");
 assert.equal(run('shots.some(rect=>rect[2]===24)'),false);
});


test('procedural Conquistador fires from horseback',()=>{
 const run=create();
 run(`globalThis.riders=[];globalThis.riderPaint=man;
  man=(g,k,tc,st,fr,sit)=>{riders.push([k,st,fr,sit]);riderPaint(g,k,tc,st,fr,sit)};
  paintUnit(X,'conq','#246',2,1)`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(riders)')),[['conq',2,1,true]]);
 assert.equal(run("MP.conq.wpn"),'gun');
});

test('procedural Tarkan swings a mounted torch and Jaguar Warrior uses an obsidian blade',()=>{
 const run=create();
 run(`globalThis.poses=[];globalThis.paintMan=man;
  man=(g,k,tc,st,fr,sit)=>{poses.push([k,!!sit,MP[k].wpn]);paintMan(g,k,tc,st,fr,sit)};
  for(const k of ['tarkan','jaguar'])for(const fr of [0,1])paintUnit(X,k,'#246',2,fr)`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(poses)')),[
  ['tarkan',true,'torch'],['tarkan',true,'torch'],
  ['jaguar',false,'macuahuitl'],['jaguar',false,'macuahuitl']]);
});

test('Shotel Warriors swing a recurved blade in both procedural attack frames',()=>{
 const run=create();
 run(`globalThis.blades=[];globalThis.swings=[];
  globalThis.bladeCanvas=new Proxy(X,{get(ctx,key){
   if(key==='quadraticCurveTo')return (...a)=>blades.push(a);
   if(key==='rotate')return angle=>swings.push(angle);
   return ctx[key];
  }});
  for(const fr of [0,1])paintUnit(bladeCanvas,'shotel','#246',2,fr)`);
 assert.equal(run("blades.filter(a=>a[2]===14&&a[3]===-12).length"),2);
 assert.equal(run("swings.some(a=>a<0)&&swings.some(a=>a>0)"),true);
});

test('procedural War Wagons release their bolt and Gbetos release their blade',()=>{
 const run=create();
 run(`globalThis.parts=[];
  globalThis.canvas=new Proxy(X,{get(ctx,key){
   if(key==='fillRect')return (...args)=>parts.push(args.join(','));
   return ctx[key];
  }})`);
 for(const [kind,part] of [['wagon','16,-21,13,2'],['gbeto','-3,-1,9,2']]){
  for(const frame of [0,1]){
   run("parts=[];paintUnit(canvas,'"+kind+"','#246',2,"+frame+")");
   assert.equal(run("parts.includes('"+part+"')"),frame===0,kind);
  }
 }
});

test('Arambai throws from horseback and Organ Gun recoils within its siege sprite',()=>{
 const run=create();
 run(`globalThis.riders=[];globalThis.paintRider=man;
  man=(g,k,tc,st,fr,sit)=>{riders.push([k,MP[k].wpn,sit]);paintRider(g,k,tc,st,fr,sit)};
  paintUnit(X,'arambai','#246',2,1);
  globalThis.bands=frame=>{
   const xs=[];
   const g=new Proxy(X,{get(ctx,key){
    if(key==='fillRect')return (x,y,w,h)=>{if(w===2&&h===3)xs.push(x)};
    return ctx[key];
   }});
   paintUnit(g,'orgun','#246',2,frame);return xs;
  }`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(riders)')),[['arambai','jav',true]]);
 assert.equal(run("String(USZ('orgun'))===String(USZ('wagon'))"),true);
 assert.equal(run('bands(0).length'),5);
 assert.equal(run('bands(1).every((x,i)=>x===bands(0)[i]-3)'),true);
});

test('all unique troop names follow the owning civilization in peer selection',()=>{
 const run=rankFixture();
 run('S.us=[]');
 for(let id=0;id<run('MEDIEVAL_CIV_COUNT');id++){
  run(`S.us=[];S.civ[0]=${id};S.tech[0]={};addU(0,CIV[${id}].uu,20,20)`);
  assert.equal(run('getMap().units[0].label'),run('U[S.us[0].k].n'),'base '+id);
  run(`S.tech[0][CIV[${id}].elite.k]=1`);
  assert.equal(run('getMap().units[0].label'),run('unitName(S.us[0].k,0,S)'),'Elite '+id);
  assert.equal(run('getMap().units[0].pose.elite'),true,'rank '+id);
 }
});

test('Caravel and Turtle Ship show their own upgrades locally and on the peer map',()=>{
 const run=rankFixture();
 for(const [id,kind,key] of [[26,'caravel','eliteCaravel'],[24,'turtle','eliteTurtle']]){
  run(`S.us=[];S.civ=[0,${id}];S.tech=[{${key}:1},{${key}:1}];calls.length=0;
    globalThis.ship=addU(0,'${kind}',20,20)`);
  assert.equal(run('getMap().units[0].pose.elite'),undefined);
  run(`S.civ=[${id},0];S.tech[0]={}`);
  assert.equal(run('getMap().units[0].pose.elite'),undefined);
  run(`S.tech[0].${key}=1`);
  assert.equal(run('getMap().units[0].label'),run(`TE.${key}.n`));
  run('drawUnit(ship,new Set());renderPeer.drawEntity(getMap().units[0],8,8,"#fff",false)');
  assert.deepEqual(JSON.parse(run('JSON.stringify(calls.map(c=>c[0]))')),[kind,kind]);
 }
});

test('Demolition ranks and wounded Jian use authoritative distinct host and peer procedural poses',()=>{
 const run=rankFixture();
 run("S.civ=[55,54];S.age=[3,3];S.tech=[{},{}];globalThis.ship=addU(0,'demo',20,20);globalThis.jian=addU(0,'jian',21,21);globalThis.archer=addU(0,'fireArcher',23,22);globalThis.sun=addU(0,'sunJian',25,22);globalThis.ranks=[];const actualPaint=paintUnit;paintUnit=(...args)=>{ranks.push([args[1],args[5]]);return actualPaint(...args)}");
 for(let tier=0;tier<3;tier++){
  run(`S.tech[0]=${JSON.stringify(tier===0?{}:tier===1?{demolitionShip:1}:{demolitionShip:1,heavyDemolition:1})};ranks=[];drawUnit(ship,new Set());globalThis.shipView=getMap().units.find(e=>e.kind==='demo');renderPeer.drawEntity(shipView,10,10,'#246',false)`);
  assert.equal(run('shipView.pose.demoTier'),tier);
  assert.deepEqual(JSON.parse(run('JSON.stringify(ranks)')),[['demo',tier+1],['demo',tier+1]]);
 }
 run("jian.hp=44;ranks=[];drawUnit(jian,new Set());for(const k of ['jian','fireArcher','sunJian'])renderPeer.drawEntity(getMap().units.find(e=>e.kind===k),10,10,'#246',false)");
 assert.ok(run("getMap().units.find(e=>e.kind==='jian').pose.broken"));
 assert.deepEqual(JSON.parse(run('JSON.stringify(ranks)')),[['jian',true],['jian',true],['fireArcher',false],['sunJian',false]]);
});

test('Siphon cooldown changes the authoritative world hash and Shipwright updates peer offers',()=>{
 const run=rankFixture();
 run("S.civ=[24,55];S.age=[3,3];S.tech=[{siphons:1,shipwright:1},{}];globalThis.fire=addU(0,'fire',20,20);globalThis.dock=addB(0,'dock',22,20,true);globalThis.uni=addB(0,'univ',40,20,true);globalThis.hash=()=>CK_SIM_SYNC.worldCheckpoint(S,Math.round(S.t/DT)).hash");
 const before=run('hash()');run('fire.siphonReadyAt=S.t+20');assert.notEqual(run('hash()'),before);
 const offer=JSON.parse(run("JSON.stringify(CK_GAME_COMMANDS.buildingOptions(S,0,dock).find(o=>o.type==='train'&&o.value==='fire'))"));
 assert.deepEqual(offer.cost,{w:48,g:45});
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,uni).some(o=>o.type==='research'&&o.value==='incendiaries')"),true);
 assert.ok(Math.abs(run("technologyTreeModel(0).buildings.find(b=>b.id==='dock').units.find(u=>u.id==='fire').duration")-49/1.5)<1e-9);
});

test('Cannon Galleons use distinct authoritative base and Elite procedural hull poses on host and peer',()=>{
 const run=rankFixture();run("S.civ=[4,1];S.tech=[{},{}];globalThis.gun=addU(0,'cgal',20,20);globalThis.hulls=[];const drawShip=paintUnit;paintUnit=(...args)=>{hulls.push([args[1],args[5]]);return drawShip(...args)}");
 for(let tier=0;tier<=1;tier++){
  run(`S.tech[0]=${JSON.stringify(tier?{eliteCgal:1}:{})};hulls=[];drawUnit(gun,new Set());globalThis.projected=getMap().units.find(e=>e.kind==='cgal');renderPeer.drawEntity(projected,10,10,'#246',false)`);
  assert.equal(run('projected.pose.cannonTier'),tier);
  assert.equal(run('projected.label'),tier?'Elite Cannon Galleon':'Cannon Galleon');
  assert.deepEqual(JSON.parse(run('JSON.stringify(hulls)')),[['cgal',tier+1],['cgal',tier+1]]);
 }
});

test('Chinese Dragon Ship rank is visible to host and peer with original procedural hull',()=>{
 const run=rankFixture();
 run("S.civ=[10,0];S.age=[3,3];S.tech=[{warHulk:1,carrack:1},{}];globalThis.dragon=addU(0,'fire',20,20);globalThis.hulls=[];const drawShip=paintUnit;paintUnit=(...args)=>{hulls.push([args[1],args[5]]);return drawShip(...args)}");
 run("drawUnit(dragon,new Set());globalThis.projected=getMap().units.find(e=>e.kind==='fire');renderPeer.drawEntity(projected,10,10,'#246',false)");
 assert.equal(run('projected.pose.dragonShip'),true);assert.equal(run('projected.label'),'Dragon Ship');
 assert.deepEqual(JSON.parse(run('JSON.stringify(hulls)')),[['fire',3],['fire',3]]);
 run("S.tech[0]={warHulk:1};globalThis.unranked=getMap().units.find(e=>e.kind==='fire')");
 assert.equal(run('unranked.pose.dragonShip'),undefined);assert.equal(run('unranked.label'),'Fire Ship');
});

test('distinct naval base sheets render on host and peer, preserving researched and missing-art fallback',()=>{
 const run=rankFixture(),pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url)));
 run("globalThis.painted=[];globalThis.hulls=[];globalThis.marks=[];const drawShip=paintUnit;paintUnit=(...args)=>{hulls.push([args[1],args[5]]);return drawShip(...args)};drawPaintedTroop=(...args)=>painted.push(args[8]);drawNavalClassMark=(...args)=>marks.push(args[1]);");
 for(const [kind,civ,tech,rank] of [['fire',10,{warHulk:1,carrack:1},3],['demo',4,{demolitionShip:1},2],['cgal',4,{eliteCgal:1},2]]){
  const atlas=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
  run(`regAtlas(${JSON.stringify(atlas.id)},{},${JSON.stringify(atlas.meta)});S.civ[0]=${civ};S.tech[0]={};globalThis.ship=addU(0,'${kind}',20,20);globalThis.drawBoth=()=>{drawUnit(ship,new Set());renderPeer.drawEntity(getMap().units.find(e=>e.id===ship.netId),10,10,'#246',false)};painted=[];hulls=[];marks=[];drawBoth()`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(painted)')),[kind,kind],kind+' native base host and peer');
  assert.equal(run('hulls.length'),0);
  assert.equal(run('marks.length'),0,'native silhouette needs no duplicate class marker');
  run(`S.tech[0]=${JSON.stringify(tech)};painted=[];hulls=[];drawBoth()`);
  assert.equal(run('painted.length'),0,kind+' upgraded hull retains separate fallback');
  assert.deepEqual(JSON.parse(run('JSON.stringify(hulls)')),[[kind,rank],[kind,rank]]);
  run(`S.tech[0]={};ASSET.atl['painted-motion-${kind}'].ok=false;painted=[];hulls=[];drawBoth()`);
  assert.equal(run('painted.length'),0);
  assert.equal(run('hulls.length'),2,kind+' missing artwork retains procedural hull');
 }
});
