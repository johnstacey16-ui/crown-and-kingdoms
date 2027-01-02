import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
const pack=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url)));
function fixture(){const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source+'\n'+readFileSync(new URL('../js/assets.js',import.meta.url),'utf8')+`\nglobalThis.evaluate=code=>eval(code);`,sandbox);return sandbox.evaluate;}

test('all four kingdoms resolve eight distinct poses for core walking, attacks and villager work',()=>{
 const run=fixture();
 for(const a of pack.atlases){run(`regAtlas(${JSON.stringify(a.id)}, {}, ${JSON.stringify(a.meta)})`)}
 for(const kind of ['mil','knight','vil','arc','xbow','spear','scout','skirm','mon','axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','fire','demo','cgal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon','eagle','cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai'])for(let team=0;team<4;team++)for(const state of [1,2,...(['vil','mon','fish'].includes(kind)?[3]:[])]){
  const frames=new Set();
  for(let i=0;i<8;i++)frames.add(run(`JSON.stringify(assetFrame('${kind}',${team},${state},0,0,0,${i/8}).sourceFrame)`));
  assert.equal(frames.size,8,`${kind}/${state}/${team}`);
 }
});

test('Eagle Warrior keeps infantry scale and starts its cooldown on the authored strike',()=>{
 const a=pack.atlases.find(a=>a.id==='painted-motion-eagle');
 const run=fixture();
 for(const atlas of pack.atlases)run(`regAtlas(${JSON.stringify(atlas.id)}, {}, ${JSON.stringify(atlas.meta)})`);
 for(let team=0;team<4;team++){
  const walk=a.meta.anims['eagle/walk/'+team],attack=a.meta.anims['eagle/attack/'+team];
  assert.ok(Math.abs(walk.scale*walk.referenceHeight-46)<1e-8);
  const f=attack.frames[0];
  assert.equal(Math.floor(f.x/(a.meta.width/4))+4*Math.floor(f.y/(a.meta.height/4)),12);
  assert.equal(run(`JSON.stringify(assetFrame('eagle',${team},2,0,999,0,0).sourceFrame)`),JSON.stringify(f));
 }
 run('ASSET.atl["painted-motion-eagle"].ok=false');
 assert.equal(run("assetFrame('eagle',0,1,0,0,0,.5)"),null,'missing new sheet leaves the existing procedural fallback available');
});

test('regional sheets preserve their own scale, reviewed action and missing-image fallback',()=>{
 const run=fixture();
 for(const atlas of pack.atlases)run(`regAtlas(${JSON.stringify(atlas.id)}, {}, ${JSON.stringify(atlas.meta)})`);
 for(const kind of ['cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel']){
  const a=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
  for(let team=0;team<4;team++){
   const walk=a.meta.anims[kind+'/walk/'+team],attack=a.meta.anims[kind+'/attack/'+team],f=attack.frames[0];
   assert.ok(Math.abs(walk.scale*walk.referenceHeight-(['cavarch','konnik','keshik','leitis','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel'].includes(kind)?60:46))<1e-8);
   assert.equal(Math.floor(f.x/(a.meta.width/4))+4*Math.floor(f.y/(a.meta.height/4)),12);
   assert.equal(run(`JSON.stringify(assetFrame('${kind}',${team},2,0,999,0,0).sourceFrame)`),JSON.stringify(f));
  }
  run(`ASSET.atl['painted-motion-${kind}'].ok=false`);
  assert.equal(run(`assetFrame('${kind}',0,1,0,0,0,.5)`),null,'procedural fallback remains available');
 }
});

test('Ratha mode switches select dedicated chariot art and large regional sheets retain their envelopes',()=>{
 const run=fixture();
 for(const atlas of pack.atlases)run(`regAtlas(${JSON.stringify(atlas.id)}, {}, ${JSON.stringify(atlas.meta)})`);
 for(const kind of ['ratha','rathaM','batele','orgun','husswagon','houfnice'])for(let team=0;team<4;team++){
  const a=pack.atlases.find(a=>a.id==='painted-motion-'+kind),walk=a.meta.anims[kind+'/walk/'+team],attack=a.meta.anims[kind+'/attack/'+team],f=attack.frames[0];
  const elephant=kind==='batele';
  assert.ok(walk.frames.every(f=>f.w*walk.scale<=(elephant?76:86)+1e-8));
  assert.ok(walk.scale*walk.referenceHeight<=(elephant?74:60)+1e-8);
  assert.equal(Math.floor(f.x/(a.meta.width/4))+4*Math.floor(f.y/(a.meta.height/4)),12);
 }
 run("seedOv=123456;start();S.civ[0]=38;globalThis.chariot=addU(0,'ratha',22,29)");
 const identity=run('JSON.stringify([chariot.netId,chariot.hp,chariot.x,chariot.y])');
 for(const [mode,kind]of [['melee','rathaM'],['ranged','ratha']]){
  assert.equal(run(`setRathaMode(chariot,'${mode}')`),true);
  const idle=pack.atlases.find(a=>a.id==='painted-motion-'+kind).meta.anims[kind+'/idle/0'];
  assert.equal(run('chariot.k'),kind);
  assert.equal(run('JSON.stringify(unitAssetFrame(chariot.k,0,unitVisualPose(chariot,S.t)).sourceFrame)'),JSON.stringify(idle.frames[0]));
  assert.equal(run('JSON.stringify([chariot.netId,chariot.hp,chariot.x,chariot.y])'),identity);
 }
 for(const kind of ['ratha','rathaM','batele','orgun','husswagon','houfnice']){
  run(`ASSET.atl['painted-motion-${kind}'].ok=false`);
  assert.equal(run(`assetFrame('${kind}',0,1,0,0,0,.5)`),null,'existing procedural fallback remains available');
 }
});

test('real Konnik dismount and Flemish conversion select their new painted forms',()=>{
 const run=fixture();
 for(const atlas of pack.atlases)run(`regAtlas(${JSON.stringify(atlas.id)}, {}, ${JSON.stringify(atlas.meta)})`);
 run("seedOv=123456;start();S.civ=[29,1];globalThis.mounted=addU(0,'konnik',22,28);globalThis.enemy=addU(1,'knight',22.5,28);mounted.hp=1");
 const mounted=pack.atlases.find(a=>a.id==='painted-motion-konnik').meta.anims['konnik/idle/0'];
 assert.equal(run('JSON.stringify(unitAssetFrame(mounted.k,mounted.t,unitVisualPose(mounted,S.t)).sourceFrame)'),JSON.stringify(mounted.frames[0]));
 run('dmgT(enemy,mounted);S.t+=KONNIK_DISMOUNT_DELAY;tickKonnikDismounts();globalThis.foot=S.us[S.us.length-1]');
 assert.equal(run('foot.k'),'footkonnik');
 const foot=pack.atlases.find(a=>a.id==='painted-motion-footkonnik').meta.anims['footkonnik/idle/0'];
 assert.equal(run('JSON.stringify(unitAssetFrame(foot.k,foot.t,unitVisualPose(foot,S.t)).sourceFrame)'),JSON.stringify(foot.frames[0]));
 run("S.civ[0]=33;S.age[0]=3;S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.converted=addU(0,'vil',20,28);globalThis.castle=addB(0,'castle',20,20,true)");
 assert.equal(run("unitAssetFrame(converted.k,0,unitVisualPose(converted,S.t)).painted"),true);
 assert.equal(run("research(castle,'ut33p')"),true);run('upB(castle,10.1)');
 assert.equal(run('converted.k'),'flemish');
 const flemish=pack.atlases.find(a=>a.id==='painted-motion-flemish').meta.anims['flemish/idle/0'];
 assert.equal(run('JSON.stringify(unitAssetFrame(converted.k,0,unitVisualPose(converted,S.t)).sourceFrame)'),JSON.stringify(flemish.frames[0]));
});

test('cooldown phase controls attack frames and clamps endpoints independently of render time',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-mil');run(`regAtlas('motion',{},${JSON.stringify(a.meta)})`);
 assert.equal(run("assetFrame('mil',0,2,0,0,0,0).sourceFrame.x"),run("assetFrame('mil',0,2,0,999,0,-1).sourceFrame.x"));
 assert.equal(run("JSON.stringify(assetFrame('mil',0,2,0,0,0,1).sourceFrame)"),JSON.stringify(a.meta.anims['mil/attack/0'].frames[7]));
 run("globalThis.actor={k:'mil',netId:'u:1',x:12,y:15,p:[],o:'a',cd:U.mil.cd,tg:{x:10,y:15}}");
 assert.equal(run('unitVisualPose(actor,1).phase'),0);
 run('actor.cd=U.mil.cd/2');assert.equal(run('unitVisualPose(actor,1).phase'),.5);
 assert.equal(run('unitVisualPose(actor,1).heading'),Math.PI);
});

test('render poses freeze with game time, ignore route retry timers and never write simulation entities',()=>{
 const run=fixture();run("globalThis.actor={k:'vil',netId:'u:2',x:12,y:15,p:[[13,16]],o:'m',dr:3,fd:-1,rp:.6}");
 const before=run('JSON.stringify(actor)'),pose=run('JSON.stringify(unitVisualPose(actor,3))');
 for(let i=0;i<20;i++)assert.equal(run('JSON.stringify(unitVisualPose(actor,3))'),pose);
 assert.equal(run('JSON.stringify(actor)'),before);
 run('actor.rp=.1');assert.equal(run('JSON.stringify(unitVisualPose(actor,3))'),pose);
 assert.notEqual(run('unitVisualPose(actor,4).time'),run('unitVisualPose(actor,3).time'));
});

test('repeated troop renders reuse pose history and only rehash changed identities',()=>{
 const run=fixture();
 run("globalThis.actor={k:'mil',netId:'u:stable',x:12,y:15,p:[[13,15]],o:'m',cd:0}");
 const original=run('JSON.stringify(actor)');
 const first=run('JSON.stringify(unitVisualPose(actor,10))');
 run('globalThis.history=PAINT.motion.get(actor)');
 for(let i=0;i<25;i++)assert.equal(run('JSON.stringify(unitVisualPose(actor,10))'),first,
  'a paused frame keeps exactly the same animation and direction');
 assert.equal(run('PAINT.motion.get(actor)===history'),true,'hot-path pose history object is reused');
 assert.equal(run('JSON.stringify(actor)'),original,'presentation does not modify saved unit data');
 run('actor.x+=.2');
 assert.equal(run('unitVisualPose(actor,10.1).state'),1,'real movement still advances the walking pose');
 run('actor.p=[]');
 assert.equal(run('unitVisualPose(actor,10.2).state'),0,'clearing the path returns to the idle pose');
 const previousTime=run('unitVisualPose(actor,10.2).time');
 run("actor.netId='u:changed'");
 assert.notEqual(run('unitVisualPose(actor,10.2).time'),previousTime,
  'network identity replacement invalidates its old presentation phase');
 assert.equal(run('PAINT.motion.get(actor)===history'),true,'identity change does not allocate history');
});

test('missing motion sheets fall through to the original painted poses',()=>{
 const run=fixture(),base=pack.atlases.find(a=>a.id==='painted-forces');run(`regAtlas('base',{},${JSON.stringify(base.meta)})`);
 assert.equal(run("assetFrame('knight',1,1,0,0).animated"),false);
 assert.equal(run("assetFrame('knight',1,1,0,0).painted"),true);
 for(const kind of ['jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','fire','demo','cgal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon'])assert.equal(run(`assetFrame('${kind}',0,1,0,0).animated`),false);
});

test('stopping retains visual facing while solo rendering leaves the entity untouched',()=>{
 const run=fixture();run("seedOv=123456;start();mode='title';globalThis.actor=addU(0,'mil',20,20);actor.p=[[19,20]];globalThis.facing=unitVisualPose(actor,S.t).heading;actor.p=[]");
 assert.equal(run('unitVisualPose(actor,S.t).heading'),run('facing'));
 run('actor.p=[[19,20]];globalThis.beforeActor=JSON.stringify(actor);drawUnit(actor,new Set())');
 assert.equal(run('JSON.stringify(actor)'),run('beforeActor'));
});

test('every motion kind has a single ready pose at the same body scale as its walk cycle',()=>{
 const kinds=['mil','knight','vil','arc','xbow','spear','scout','skirm','mon','axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon','eagle','cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai','ballistaEle','hulk','petard','siegeTower','slinger','ghulam','condottiero','longship','dromon','rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry','missionary','rorScout','rorCamel','warChariot','persChariot','rorChariot','rorChariotArcher','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip'];
 assert.equal(pack.atlases.filter(a=>a.meta.motion&&!a.meta.elite).length,kinds.length);
 assert.equal(pack.atlases.filter(a=>a.meta.elite).length,45,'Elite sheets are inventoried separately from base units');
 for(const kind of kinds){const a=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
  for(let team=0;team<4;team++){const idle=a.meta.anims[kind+'/idle/'+team],walk=a.meta.anims[kind+'/walk/'+team];assert.equal(idle.frames.length,1);assert.equal(idle.scale,walk.scale);assert.equal(idle.referenceHeight,walk.referenceHeight)}
 }
});

test('monk conversion gestures follow active progress, yield to walking and never mutate orders',()=>{
 const run=fixture();
 run("globalThis.actor={k:'mon',netId:'u:mon',x:12,y:15,p:[],o:'v',cd:0,cv:2,tg:{x:10,y:15}}");
 const before=run('JSON.stringify(actor)'),pose=run('JSON.stringify(unitVisualPose(actor,4))');
 assert.equal(run('unitVisualPose(actor,4).state'),3);
 assert.equal(run('unitVisualPose(actor,4).phase'),undefined);
 assert.equal(run('unitVisualPose(actor,4).heading'),Math.PI);
 assert.equal(run('JSON.stringify(unitVisualPose(actor,4))'),pose,'paused game time freezes the gesture');
 assert.equal(run('JSON.stringify(actor)'),before);
 run('actor.cv=0');assert.equal(run('unitVisualPose(actor,4).state'),0,'an unstarted conversion has no casting gesture');
 run('actor.cv=2;actor.p=[[11,15]]');assert.equal(run('unitVisualPose(actor,4).state'),1);
 run("actor.p=[];actor.o='i'");assert.equal(run('unitVisualPose(actor,4).state'),0);
 run("actor.o='v';actor.k='mil'");assert.equal(run('unitVisualPose(actor,4).state'),0);
 for(const name of ['network-sync','network-commands','network-unit-projection','network-unit-render','network-unit-map'])run(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'));
 run("seedOv=123456;start();mode='title';actor=addU(0,'mon',20,20);actor.o='v';actor.cv=2;actor.tg=addU(1,'mil',22,20);globalThis.beforePose=CK_SIM_SYNC.worldCheckpoint(S,1).hash");
 assert.equal(run('CK_UNIT_MAP.project(S,0,W,H).units.find(u=>u.id===actor.netId).pose.state'),3);
 assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),run('beforePose'),'multiplayer projection leaves conversion and simulation untouched');
});


test('painted Missionary uses native casting work frames without mutating real orders',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-missionary');
 run(`regAtlas(${JSON.stringify(a.id)}, {}, ${JSON.stringify(a.meta)})`);
 run("globalThis.actor={k:'missionary',netId:'u:missionary',x:12,y:15,p:[],o:'v',cd:0,cv:2,tg:{x:10,y:15}}");
 const before=run('JSON.stringify(actor)');
 for(let team=0;team<4;team++){
  const work=a.meta.anims['missionary/work/'+team],frames=new Set();
  assert.equal(work.frames.length,8);
  for(let i=0;i<8;i++)frames.add(run(`JSON.stringify(unitAssetFrame('missionary',${team},{...unitVisualPose(actor,4),time:${(i+.1)*work.dur}}).sourceFrame)`));
  assert.equal(frames.size,8);
  assert.ok([...frames].every(f=>work.frames.some(v=>JSON.stringify(v)===f)));
 }
 assert.equal(run('unitVisualPose(actor,4).state'),3);
 assert.equal(run('JSON.stringify(actor)'),before);
 run('actor.cv=0');assert.equal(run('unitVisualPose(actor,4).state'),0);
 run('ASSET.atl["painted-motion-missionary"].ok=false');
 assert.equal(run("assetFrame('missionary',0,3,0,0,0)"),null);
});

test('camel and horse motion retain the shared cavalry body scale and one ready pose for all four teams',()=>{
 for(const kind of ['camel','mamel','mgd','cata','conq','boyar','tarkan','huszar'])for(let team=0;team<4;team++){
  const a=pack.atlases.find(a=>a.id==='painted-motion-'+kind);assert.ok(a);
  for(const state of ['idle','walk','attack']){const pose=a.meta.anims[kind+'/'+state+'/'+team];assert.ok(Math.abs(pose.scale*pose.referenceHeight-60)<.000001)}
  assert.equal(a.meta.anims[kind+'/idle/'+team].frames.length,1);
 }
});


test('fishing uses actual gathering state and leaves orders, returning cargo and pause state intact',()=>{
 const run=fixture();
 run("globalThis.actor={k:'fish',netId:'fisher',x:12,y:15,p:[],o:'g',cd:0,ret:0,tg:{x:12.5,y:15,fi:1,amt:100,k:'f'}}");
 const before=run('JSON.stringify(actor)'),pose=run('JSON.stringify(unitVisualPose(actor,4))');
 assert.equal(run('unitVisualPose(actor,4).state'),3);
 assert.equal(run('JSON.stringify(unitVisualPose(actor,4))'),pose);
 assert.equal(run('JSON.stringify(actor)'),before);
 run('actor.ret=1');assert.equal(run('unitVisualPose(actor,4).state'),0);
 run('actor.ret=0;actor.tg.x=18;actor.p=[[13,15]]');assert.equal(run('unitVisualPose(actor,4).state'),1);
});

test('ship and trade cart sheets fit the existing vehicle envelopes without changing simulation scale',()=>{
 const run=fixture();
 for(const atlas of pack.atlases)run(`regAtlas(${JSON.stringify(atlas.id)}, {}, ${JSON.stringify(atlas.meta)})`);
 for(const kind of ['fish','gal','fire','demo','cgal','trn','cog','cart','turtle','caravel','thirisadai']){
  const base=['fire','demo','cgal'].includes(kind)?'gal':kind;
   const a=pack.atlases.find(a=>a.id==='painted-motion-'+base).meta.anims[base+'/walk/0'];
  const width=kind==='cart'?86:104,height=kind==='cart'?60:48;
  assert.ok(a.frames.every(f=>f.w*a.scale<=width+1e-8));
  assert.ok(a.scale*a.referenceHeight<=height+1e-8);
  if(['turtle','caravel','thirisadai'].includes(kind)){
   const atlas=pack.atlases.find(a=>a.id==='painted-motion-'+kind),f=atlas.meta.anims[kind+'/attack/0'].frames[0];
   assert.equal(Math.floor(f.x/(atlas.meta.width/4))+4*Math.floor(f.y/(atlas.meta.height/4)),12);
   assert.equal(run(`JSON.stringify(assetFrame('${kind}',0,2,0,999,0,0).sourceFrame)`),JSON.stringify(f));
   run(`ASSET.atl['painted-motion-${kind}'].ok=false`);
   assert.equal(run(`assetFrame('${kind}',0,1,0,0,0,.5)`),null,'new ship sheet failure leaves procedural fallback available');
  }
 }
});


test('elephant and siege sheets retain vehicle envelopes and reviewed impact source cells',()=>{
 for(const kind of ['eled','ele','ram','bomb','treb','mang','scor','wagon','rorElephant','sannahya']){
  const a=pack.atlases.find(a=>a.id==='painted-motion-'+kind),walk=a.meta.anims[kind+'/walk/0'],attack=a.meta.anims[kind+'/attack/0'];
  const elephant=['ele','eled','rorElephant','sannahya'].includes(kind),f=attack.frames[0];
  assert.ok(walk.frames.every(f=>f.w*walk.scale<=(elephant?76:86)+1e-8));
  assert.ok(walk.scale*walk.referenceHeight<=(elephant?74:60)+1e-8);
  assert.equal(Math.floor(f.x/(a.meta.width/4))+4*Math.floor(f.y/(a.meta.height/4)),a.meta.sourceActionFrame);
  assert.equal(a.meta.sourceActionFrame,['rorElephant','sannahya'].includes(kind)?12:kind==='ele'?10:11);
 }
});

test('villager cargo has distinct silhouettes, mirrors and simplifies at strategic zoom',()=>{
 const source=readFileSync(new URL('../js/render-troops.js',import.meta.url),'utf8');
 const draw=vm.runInNewContext(source.slice(source.indexOf('const cargoColours='),source.indexOf('function drawUnit('))+'\ndrawWorkerCargo');
 function paint(kind,z=1,mirror=false,detail=true){
  const calls=[],g=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])});
  draw(g,kind,10,20,z,detail,mirror,0);
  return calls;
 }
 const shapes=['f','w','g','s'].map(k=>paint(k));
 assert.equal(new Set(shapes.map(s=>JSON.stringify(s))).size,4);
 for(const s of shapes){assert.equal(s[0][0],'save');assert.equal(s.at(-1)[0],'restore')}
 assert.deepEqual(paint('w',1,true)[2],['scale',-1,1]);
 assert.deepEqual(paint('g',.5),[['fillRect',8,20,4,3]]);
 assert.deepEqual(paint('f',1,false,false),[['fillRect',6,20,8,6]]);
});

test('work impacts follow the painted stroke, pause, resource, facing and quality limits',()=>{
 const s=readFileSync(new URL('../js/render-troops.js',import.meta.url),'utf8');
 const draw=vm.runInNewContext(s.slice(s.indexOf('function drawWorkImpact('),s.indexOf('// Cargo stays'))+'\ndrawWorkImpact');
 const work=pack.atlases.find(a=>a.id==='painted-motion-vil').meta.anims['vil/work/0'];
 assert.equal(work.frames.length,8);assert.equal(work.dur,.13);
 function sample(props={},frame=5,z=1,flip=false){
  const ops=[],g=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...args)=>ops.push([k,...args]),set:(o,k,v)=>{ops.push([k,v]);o[k]=v;return true}});
  draw(g,Object.freeze({o:'g',ct:'w',...props}),0,0,z,flip,frame*work.dur);
  return ops;
 }
 const wood=sample();
 assert.deepEqual(wood,sample());assert.deepEqual(wood,sample({},13));
 assert.equal(wood[1][1],-sample({},5,1,true)[1][1]);
 assert.equal(wood.at(-1)[0],'restore');
 for(const frame of [0,3,7])assert.deepEqual(sample({},frame),[]);
 for(const props of [{ret:1},{o:'i'},{ct:'f'}])assert.deepEqual(sample(props),[]);
 assert.deepEqual(sample({},5,.7),[]);
 assert.deepEqual(sample({o:'b'}),sample({o:'rep'}));
 assert.equal(new Set([wood,sample({ct:'s'}),sample({ct:'g'}),sample({ct:'f',tg:{fm:1}}),sample({o:'b'})].map(a=>JSON.stringify(a))).size,5);
});

test('only active woodcutters use the axe cycle, with a shared work fallback',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-vil');
 run(`regAtlas('worker',{},${JSON.stringify(a.meta)})`);
 run("globalThis.worker={k:'vil',o:'g',ct:'w',x:1,y:1,tg:{x:1,y:1,s:1},p:[],t:0}");
 assert.equal(run('unitVisualPose(worker,1).woodcutting'),true);
 for(const change of [{ret:1},{ct:'s'},{o:'b'},{tg:{x:7,y:7}}])
  assert.equal(run(`!!unitVisualPose({...worker,...${JSON.stringify(change)}},1).woodcutting`),false);
 for(let team=0;team<4;team++){
  const an=a.meta.anims['vil_wood/work/'+team];
  assert.equal(new Set(an.frames.map(f=>f.x+','+f.y)).size,8);
  for(let i=0;i<8;i++)assert.equal(run(`JSON.stringify(unitAssetFrame('vil',${team},{state:3,time:${(i+.5)*.13},woodcutting:true}).sourceFrame)`),JSON.stringify(an.frames[i]));
 }
 run("delete ASSET.atl.worker.meta.anims['vil_wood/work/0'];rebuildAssetAnimationIndex()");
 assert.equal(run("JSON.stringify(unitAssetFrame('vil',0,{state:3,time:0,woodcutting:true}).sourceFrame)"),JSON.stringify(a.meta.anims['vil/work/0'].frames[0]));
});

test('only active farm workers gather wheat and missing farm art falls back to work',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-vil');
 run(`regAtlas('worker',{},${JSON.stringify(a.meta)})`);
 run("globalThis.farmer={k:'vil',o:'g',ct:'f',x:1,y:1,tg:{x:1,y:1,s:1,fm:1},p:[],t:0}");
 assert.equal(run('unitVisualPose(farmer,1).harvesting'),true);
 for(const change of [{ret:1},{ct:'w'},{o:'b'},{tg:{x:1,y:1,s:1}},{tg:{x:7,y:7,fm:1}}])
  assert.equal(run(`!!unitVisualPose({...farmer,...${JSON.stringify(change)}},1).harvesting`),false);
 for(let team=0;team<4;team++){
  const an=a.meta.anims['vil_farm/work/'+team];
  assert.equal(new Set(an.frames.map(f=>f.x+','+f.y)).size,8);
  for(let i=0;i<8;i++)assert.equal(run(`JSON.stringify(unitAssetFrame('vil',${team},{state:3,time:${(i+.5)*.13},harvesting:true}).sourceFrame)`),JSON.stringify(an.frames[i]));
 }
 run("delete ASSET.atl.worker.meta.anims['vil_farm/work/0'];rebuildAssetAnimationIndex()");
 assert.equal(run("JSON.stringify(unitAssetFrame('vil',0,{state:3,time:0,harvesting:true}).sourceFrame)"),JSON.stringify(a.meta.anims['vil/work/0'].frames[0]));
});

test('builders and repairers use the mallet only in work range and retain fallback art',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-vil');
 run(`regAtlas('worker',{},${JSON.stringify(a.meta)})`);
 run("globalThis.builder={k:'vil',x:1,y:1,tg:{x:1,y:1,s:1},p:[],t:0}");
 for(const o of ['b','rep']){
  assert.equal(run(`unitVisualPose({...builder,o:'${o}'},1).hammering`),true);
  assert.equal(run(`!!unitVisualPose({...builder,o:'${o}',x:8},1).hammering`),false);
 }
 assert.equal(run("unitVisualPose({...builder,o:'rep',tg:{x:1,y:1,sh:true}},1).hammering"),true);
 for(const change of [{o:'i'},{o:'g',ct:'w'},{o:'b',k:'serjeant'}])
  assert.equal(run(`!!unitVisualPose({...builder,...${JSON.stringify(change)}},1).hammering`),false);
 for(let team=0;team<4;team++){
  const an=a.meta.anims['vil_build/work/'+team];
  assert.equal(new Set(an.frames.map(f=>f.x+','+f.y)).size,8);
  for(let i=0;i<8;i++)assert.equal(run(`JSON.stringify(unitAssetFrame('vil',${team},{state:3,time:${(i+.5)*.13},hammering:true}).sourceFrame)`),JSON.stringify(an.frames[i]));
 }
 run("delete ASSET.atl.worker.meta.anims['vil_build/work/0'];rebuildAssetAnimationIndex()");
 assert.equal(run("JSON.stringify(unitAssetFrame('vil',0,{state:3,time:0,hammering:true}).sourceFrame)"),JSON.stringify(a.meta.anims['vil/work/0'].frames[0]));
});

test('berry baskets are limited to active foragers and fall back to regular work',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-vil');
 run(`regAtlas('worker',{},${JSON.stringify(a.meta)})`);
 run("globalThis.picker={k:'vil',o:'g',ct:'f',x:1,y:1,tg:{k:'f',x:1,y:1,s:1},p:[],t:0}");
 assert.equal(run('unitVisualPose(picker,1).foraging'),true);
 for(const flag of ['an','herdable','fi','shoreFish','trap','fm'])
  assert.equal(run(`!!unitVisualPose({...picker,tg:{...picker.tg,${flag}:1}},1).foraging`),false);
 for(const change of [{ret:1},{o:'b'},{x:9},{k:'fish'}])
  assert.equal(run(`!!unitVisualPose({...picker,...${JSON.stringify(change)}},1).foraging`),false);
 for(let team=0;team<4;team++){
  const an=a.meta.anims['vil_forage/work/'+team];
  assert.equal(new Set(an.frames.map(f=>f.x+','+f.y)).size,8);
  for(let i=0;i<8;i++)assert.equal(run(`JSON.stringify(unitAssetFrame('vil',${team},{state:3,time:${(i+.5)*.13},foraging:true}).sourceFrame)`),JSON.stringify(an.frames[i]));
 }
 run("delete ASSET.atl.worker.meta.anims['vil_forage/work/0'];rebuildAssetAnimationIndex()");
 assert.equal(run("JSON.stringify(unitAssetFrame('vil',0,{state:3,time:0,foraging:true}).sourceFrame)"),JSON.stringify(a.meta.anims['vil/work/0'].frames[0]));
});

test('wild game excludes livestock, fish and farms and clears on return',()=>{
 const run=fixture();
 run("globalThis.gatherer={k:'vil',o:'g',ct:'f',x:1,y:1,tg:{k:'f',x:1,y:1,s:1,an:1},p:[],t:0}");
 assert.equal(run('unitVisualPose(gatherer,1).hunting'),true);
 for(const flag of ['herdable','fi','shoreFish','trap','fm'])
  assert.equal(run(`!!unitVisualPose({...gatherer,tg:{...gatherer.tg,${flag}:1}},1).hunting`),false);
 for(const change of [{ret:1},{o:'b'},{x:9},{k:'fish'}])
  assert.equal(run(`!!unitVisualPose({...gatherer,...${JSON.stringify(change)}},1).hunting`),false);
});
test('villagers face away uphill on screen and keep the front walk on horizontal paths',()=>{
 const run=fixture();
 for(const [x,y,away] of [[-1,0,true],[0,-1,true],[-1,-1,true],[1,0,false],[0,1,false],[1,-1,false],[-1,1,false]])
  assert.equal(run(`!!unitVisualPose({k:'vil',x:0,y:0,p:[[${x},${y}]]},1).away`),away);
});
test('all teams resolve the new villager poses and retain ordinary walk and work fallbacks',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-vil');
 run(`regAtlas('worker',{},${JSON.stringify(a.meta)})`);
 for(const [kind,state,flag] of [['vil_away',1,'away'],['vil_hunt',3,'hunting'],['vil_fall',3,null]]){
  const key=kind+(state===1?'/walk/':'/work/');
  for(let team=0;team<4;team++){
   const an=a.meta.anims[key+team];
   assert.equal(new Set(an.frames.map(f=>f.x+','+f.y)).size,8);
   for(let i=0;i<8;i++){
    const time=(i+.5)*an.dur;
    const lookup=flag?`unitAssetFrame('vil',${team},{state:${state},time:${time},${flag}:true})`:`assetFrame('vil_fall',${team},3,0,${time})`;
    assert.equal(run(`JSON.stringify(${lookup}.sourceFrame)`),JSON.stringify(an.frames[i]));
   }
  }
  if(flag){
   run(`delete ASSET.atl.worker.meta.anims['${key}0'];rebuildAssetAnimationIndex()`);
   assert.equal(run(`JSON.stringify(unitAssetFrame('vil',0,{state:${state},time:0,${flag}:true}).sourceFrame)`),JSON.stringify(a.meta.anims[state===1?'vil/walk/0':'vil/work/0'].frames[0]));
  }
 }
});

test('top-down villagers face away only on northbound routes without changing simulation state',()=>{
 const run=fixture();
 for(const name of ['network-sync','network-commands','network-unit-projection','network-unit-render','network-unit-map'])run(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'));
 run("seedOv=123456;start();mode='title';globalThis.walker=addU(0,'vil',20,20);walker.o='m'");
 for(const [x,y,north] of [[22,19,true],[18,19,true],[18,21,false],[22,21,false],[18,20,false],[22,20,false]]){
  run(`walker.p=[[${x},${y}]]`);
  const before=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
  const pose=run('CK_UNIT_MAP.project(S,0,W,H).units.find(u=>u.id===walker.netId).pose');
  assert.equal(pose.state,1);
  assert.equal(pose.away,north);
  assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),before);
 }
});

for(const kind of ['vil','mil']){
test(kind+' eight headings select the right walk frames on isometric and overhead maps',()=>{
 const run=fixture(),atlas=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
 for(const name of ['network-sync','network-commands','network-unit-projection','network-unit-render','network-unit-map'])
  run(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'));
 run("seedOv=123456;start();mode='title';globalThis.walker=addU(0,'"+kind+"',20,20);walker.o='m'");
 run(`regAtlas('walking',{},${JSON.stringify(atlas.meta)})`);
 const keys=['_east','','_south','','_east','_away','_north','_away'].map(suffix=>kind+suffix);
 const vectors=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 for(const [i,[dx,dy]] of vectors.entries()){
  run(`walker.p=[[walker.x+(${dx}),walker.y+(${dy})]]`);
  const before=run('JSON.stringify(walker)');
  run('globalThis.localWalk=unitVisualPose(walker,S.t);globalThis.mapWalk=CK_UNIT_MAP.project(S,0,W,H).units.find(u=>u.id===walker.netId).pose');
  for(const [pose,dir] of [['localWalk',(i+1)%8],['mapWalk',i]]){
   assert.equal(run(pose+'.state'),1);
   assert.equal(run(pose+'.walkDir'),dir,pose+' heading '+i);
   for(let team=0;team<4;team++){
    const an=atlas.meta.anims[keys[dir]+'/walk/'+team];
    assert.equal(an.frames.length,8);
    for(let n=0;n<8;n++){
     const frame=run(`JSON.stringify(unitAssetFrame('${kind}',${team},{...${pose},time:${(n+.5)*an.dur}}).sourceFrame)`);
     assert.equal(frame,JSON.stringify(an.frames[n]),pose+' '+dir+' team '+team+' frame '+n);
    }
   }
  }
  assert.equal(run('JSON.stringify(walker)'),before);
 }
});

test(kind+' vertical walks stay unreflected and missing directions retain the nearest walk',()=>{
 const run=fixture(),a=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
 run(`regAtlas('walk',{},${JSON.stringify(a.meta)})`);
 for(const [dir,key,fallback] of [[0,'east',kind],[2,'south',kind],[6,'north',kind+'_away']]){
  const pose=`{state:1,walkDir:${dir},away:${dir===6},time:0}`;
  const lookup=`unitAssetFrame('${kind}',0,${pose})`;
  assert.equal(run(`!!${lookup}.cardinalVertical`),dir!==0);
  assert.equal(a.meta.anims[kind+'_'+key+'/walk/0'].dur,a.meta.anims[kind+'/walk/0'].dur);
  run(`delete ASSET.atl.walk.meta.anims['${kind}_${key}/walk/0'];rebuildAssetAnimationIndex()`);
  assert.equal(run(`JSON.stringify(${lookup}.sourceFrame)`),JSON.stringify(a.meta.anims[fallback+'/walk/0'].frames[0]));
 }
});
}

test('villagers keep moving and swinging tools while the motion sheet loads, then use painted frames',()=>{
 const run=fixture();
 run(`seedOv=123456;start();mode='title';globalThis.worker=addU(0,'vil',20,20);
 Object.assign(worker,{o:'g',ct:'w',car:4,ret:1,p:[[24,20]],tg:{x:20,y:21,s:1}});
 globalThis.frames=[];globalThis.loads=0;
 drawWorkerCargo=()=>loads++;
 drawPaintedTroop=(g,a)=>frames.push('painted:'+a.sourceFrame.x+','+a.sourceFrame.y);
 spr=key=>{frames.push(key);return {}};blit=()=>{};drawUnitGround=()=>{};
 globalThis.sample=()=>{
  frames.length=0;loads=0;
  for(let i=0;i<32;i++){
   S.t=i/30;
   if(worker.p.length)worker.x+=.8/30;
   drawUnit(worker,new Set(),[100,100]);
  }
  return new Set(frames).size;
 }`);
 for(const [id,walk,work] of [['painted-forces',4,2],['painted-motion-vil',8,8]]){
  const a=pack.atlases.find(a=>a.id===id);
  run(`regAtlas('${id}',{},${JSON.stringify(a.meta)})`);
  run("Object.assign(worker,{x:20,o:'g',ret:1,p:[[24,20]]})");
  assert.equal(run('sample()'),walk,id+' loaded walk');
  assert.equal(run('loads'),32);
  for(const order of ['g','b','rep']){
   run(`Object.assign(worker,{x:20,o:'${order}',ret:0,p:[]})`);
   assert.equal(run('sample()'),work,id+' '+order);
   assert.equal(run('loads'),0,'cargo stays out of the tool swing');
   assert.equal(run('worker.car'),4);
  }
 }
});
