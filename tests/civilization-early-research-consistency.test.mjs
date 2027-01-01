import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

const hostCommands=['network-sync','network-commands'].map(name=>
 readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');

function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+hostCommands+'\nglobalThis.earlyEval=code=>eval(code);',sandbox);
 const run=sandbox.earlyEval;
 run("seedOv=261112;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[0,0];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.pj=[];S.rel=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);S.res[0]={f:10000,w:10000,g:10000,s:10000};S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.bar=addB(0,'bar',18,9,true);globalThis.univ=addB(0,'univ',27,9,true);globalThis.stable=addB(0,'stable',36,9,true)");
 return run;
}
const snapshot=(run,expression)=>JSON.parse(run('JSON.stringify('+expression+')'));
const commandOption=(run,building,key)=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions(S,0,"+building+").find(o=>o.type==='research'&&o.value==='"+key+"')");

test('per-civilization early research metadata drives actual research and multiplayer menu unlocks',()=>{
 const run=game();
 const scenarios=[
  {id:36,building:'univ',key:'chem',age:2,regular:3},
  {id:41,building:'bar',key:'longs',age:1,regular:2,pre:'man'},
  {id:33,building:'tc',key:'wheel',age:0,regular:1},
  {id:33,building:'stable',key:'cavl',age:2,regular:3}
 ];
 for(const {id,building,key,age,regular,pre} of scenarios){
  run("S.civ[0]="+id+";S.age[0]="+age+";S.tech[0]={"+(pre?pre+":1":"")+"};for(const b of S.bs)b.rs=null");
  assert.equal(run("researchEffectiveAge("+building+",'"+key+"')"),age);
  assert.equal(commandOption(run,building,key).locked,'',CIVLabel(id)+' early '+key+' must be offered');
  assert.equal(run("research("+building+",'"+key+"')"),true,CIVLabel(id)+' must pay and queue '+key);
  assert.equal(run(building+".rs.k"),key);
  run("for(const b of S.bs)b.rs=null;S.civ[0]=0;S.tech[0]={"+(pre?pre+":1":"")+"}");
  assert.equal(run("researchEffectiveAge("+building+",'"+key+"')"),regular);
  const foreign=commandOption(run,building,key);
  if(foreign)assert.match(foreign.locked,/Requires /,'foreign research must stay age-locked');
  assert.equal(run("research("+building+",'"+key+"')"),false,'foreign civ must not receive early '+key);
 }
});
function CIVLabel(id){return {33:'Burgundians',36:'Bohemians',41:'Armenians'}[id]}

test('host command menu respects prerequisite and copied-world research state',()=>{
 const run=game();
 run("S.civ[0]=41;S.age[0]=1;S.tech[0]={}");
 assert.match(commandOption(run,'bar','longs').locked,/Requires Man-at-Arms/);
 assert.equal(run("research(bar,'longs')"),false);
 run("S.tech[0].man=1");
 assert.equal(commandOption(run,'bar','longs').locked,'');
 const hypothetical= snapshot(run,"CK_GAME_COMMANDS.buildingOptions({...S,civ:[0,0]},0,bar).find(o=>o.value==='longs')");
 assert.match(hypothetical.locked,/Requires Castle Age/);
 assert.equal(run('S.civ[0]'),41,'read-only menu must not change the authoritative civilization');
});

test('AI researches real early Armenian and Bohemian upgrades but not the same unqualified foreign upgrades',()=>{
 const run=game();
 run("globalThis.plan=b=>aiPlanResearch(0,{my:[],vil:[],arm:[],bl:[b],tc:{rs:null},R:S.res[0],humanShips:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})");
 for(const {id,building,key,age,pre} of [
  {id:41,building:'bar',key:'longs',age:1,pre:'man'},
  {id:36,building:'univ',key:'chem',age:2}
 ]){
  run("S.age[0]="+age+";S.civ[0]="+id+";S.tech[0]={"+(pre?pre+":1":"")+"};"+building+".rs=null");
  const prior=run("B."+building+".rs");
  run("B."+building+".rs=['"+key+"'];plan("+building+");B."+building+".rs="+JSON.stringify(prior));
  assert.equal(run(building+'.rs?.k'),key,'AI must queue eligible early research');
  run(building+".rs=null;S.civ[0]=0;S.tech[0]={"+(pre?pre+":1":"")+"}");
  run("B."+building+".rs=['"+key+"'];plan("+building+");B."+building+".rs="+JSON.stringify(prior));
  assert.equal(run(building+'.rs'),null,'foreign AI must keep normal age requirement');
 }
});

function uiGame(){
 const {sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(loadCoreGameSource({includeUI:true})+'\n'+hostCommands+
  '\nglobalThis.earlyEval=code=>eval(code);',sandbox);
 const run=sandbox.earlyEval;
 run("seedOv=261113;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[0,0];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.pj=[];S.rel=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);S.res[0]={f:10000,w:10000,g:10000,s:10000};S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.bar=addB(0,'bar',18,9,true);globalThis.univ=addB(0,'univ',27,9,true);globalThis.stable=addB(0,'stable',36,9,true);globalThis.worker=addU(0,'vil',15.5,23.5);globalThis.range=addB(0,'rng',44,18,true);globalThis.siege=addB(0,'siege',53,18,true);");
 return run;
}

test('solo Xbox building wheel unlocks early research using the exact multiplayer and queue ages',()=>{
 const run=uiGame();
 for(const {id,building,key,age,pre} of [
  {id:41,building:'bar',key:'longs',age:1,pre:'man'},
  {id:36,building:'univ',key:'chem',age:2},
  {id:33,building:'tc',key:'wheel',age:0},
  {id:33,building:'stable',key:'cavl',age:2}
 ]){
  run("S.civ[0]="+id+";S.age[0]="+age+";S.tech[0]={"+(pre?pre+":1":"")+"};S.sel=["+building+"];openMenu()");
  assert.equal(run("menu.items.find(i=>i.l===TE."+key+".n).lk"),'',
   CIVLabel(id)+' Xbox menu must permit its early '+key);
  assert.equal(commandOption(run,building,key).locked,'');
  assert.equal(run("research("+building+",'"+key+"')"),true,
   'Xbox-available tech must also be purchasable');
  run(building+".rs=null;S.civ[0]=0;S.tech[0]={"+(pre?pre+":1":"")+"};openMenu()");
  const locked=run("menu.items.find(i=>i.l===TE."+key+".n)?.lk");
  if(locked!==undefined)assert.match(locked,/Needs /,'foreign Xbox tech should remain age-locked');
  assert.equal(run("research("+building+",'"+key+"')"),false);
 }
});

test('solo build wheel accepts exactly affordable civilization-discounted structures',()=>{
 const run=uiGame();
 run("S.civ[0]=41;S.age[0]=0;S.res[0]={f:15,w:60,g:0,s:0};S.sel=[worker];openMenu()");
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===B.mule.n).c"),{f:15,w:60});
 assert.equal(run("menu.items.find(i=>i.l===B.mule.n).lk"),'');
 run("menu.items.find(i=>i.l===B.mule.n).fn()");
 assert.equal(run("place.k"),'mule','discounted Armenian cart must be placeable without base-cost stockpile');
 run("place=null;S.civ[0]=42;openMenu()");
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===B.mule.n).c"),{f:20,w:80});
 run("menu.items.find(i=>i.l===B.mule.n).fn()");
 assert.equal(run('place'),null,'a different civilization cannot buy its full-priced cart at the discount');

 run("S.civ[0]=36;S.age[0]=1;S.res[0]={f:0,w:50,g:0,s:0};openMenu()");
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===B.smith.n).c"),{w:50});
 run("menu.items.find(i=>i.l===B.smith.n).fn()");
 assert.equal(run('place.k'),'smith','Bohemian discount must use same construction affordability gate');
});

test('projected tech tree uses its own Hussite Reforms ledger for research cost',()=>{
 const run=game();
 run("S.civ[0]=36;S.tech[0]={};S.age[0]=3");
 const research="technologyTreeModel(0,{...S,tech:[{ut36p:1},{}]}).buildings.find(b=>b.id==='monastery').research.find(t=>t.id==='fervor').cost";
 const projected=snapshot(run,research);
 assert.deepEqual(projected,{f:run('TE.fervor.cost.g')},
  'projected upgraded monastery research must convert gold cost to food');
 assert.equal(run('S.tech[0].ut36p'),undefined,
  'viewing a hypothetical research ledger must never grant live technology');
 run("S.tech[0].ut36p=1");
 const unresearched=snapshot(run,"technologyTreeModel(0,{...S,tech:[{},{}]}).buildings.find(b=>b.id==='monastery').research.find(t=>t.id==='fervor').cost");
 assert.deepEqual(unresearched,snapshot(run,'TE.fervor.cost'),
  'unresearched projected tree must not inherit current live effects');
});

test('local and authoritative build menus agree on ages and completed prerequisites',()=>{
 const run=uiGame();
 run("S.civ[0]=0;S.age[0]=1;S.sel=[worker]");
 const option=key=>snapshot(run,"CK_GAME_COMMANDS.buildOptions(S,0).flat().find(o=>o.value==='"+key+"')");
 const compare=(kind,expected)=>{
  const host=option(kind).locked,local=run("bLock('"+kind+"')");
  assert.equal(host,expected,'host building lock for '+kind);
  assert.equal(local,expected.replace(/^Requires /,'Needs '),'Xbox building lock for '+kind);
 };
 compare('rng','');
 compare('univ','Requires Castle Age');
 compare('farm','Requires Mill');
 run("globalThis.mill=addB(0,'mill',44,9,true)");
 compare('farm','');
 run('mill.done=false');
 compare('farm','Requires Mill');
 run("S.civ[0]=35;S.age[0]=0");
 compare('farm','Requires Folwark');
 run("globalThis.folwark=addB(0,'folwark',53,9,true)");
 compare('farm','');
 compare('mill','Poles build Folwarks instead of Mills');
 run("S.civ[0]=41;S.age[0]=2");
 compare('monastery','Build a Fortified Church instead');
 compare('fchurch','');
 compare('lumber','Build a Mule Cart instead');
});

test('Chemistry unlocks paid Hand Cannoneer and Bombard queues across Xbox, host and the tech tree',()=>{
 const run=uiGame();
 run("S.civ[0]=0;S.age[0]=3;S.tech[0]={};S.sel=[range]");
 const host=(building,kind)=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions(S,0,"+building+").find(o=>o.type==='train'&&o.value==='"+kind+"')");
 const tree=(building,kind)=>snapshot(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='"+building+"').units.find(u=>u.id==='"+kind+"')");
 for(const [building,site,unit] of [['range','rng','hcan'],['siege','siege','bomb']]){
  const before=run('JSON.stringify(S.res[0])');
  assert.equal(run("unitTrainingUnlock("+building+",'"+unit+"').reason"),'Requires Chemistry');
  assert.equal(host(building,unit).locked,'Requires Chemistry');
  assert.equal(tree(site,unit).state,'locked');
  assert.equal(tree(site,unit).pre,'chem');
  assert.equal(tree(site,unit).reason,'Needs Chemistry');
  run('S.sel=['+building+'];openMenu()');
  assert.equal(run("menu.items.find(i=>i.l===U."+unit+".n).lk"),'Needs Chemistry');
  assert.equal(run("train("+building+",'"+unit+"')"),false,'unresearched gunpowder must not queue');
  assert.equal(run('JSON.stringify(S.res[0])'),before,'locked gunpowder costs nothing');
  assert.equal(run(building+'.q.length'),0);
 }
 run("S.sel=[range];S.tech[0]={};globalThis.future={...S,tech:[{chem:1},{}]}");
 assert.equal(snapshot(run,"technologyTreeModel(0,future).buildings.find(b=>b.id==='siege').units.find(u=>u.id==='bomb')").state,'available');
 assert.equal(run("technologyTreeModel(0,S).buildings.find(b=>b.id==='siege').units.find(u=>u.id==='bomb').state"),'locked',
  'a projected peer must not grant Chemistry to the live match');
 assert.equal(run("research(univ,'chem')"),true);
 assert.equal(run("train(range,'hcan')"),false,'in-progress Chemistry is not completed research');
 run("upB(univ,TE.chem.t+1)");
 assert.equal(run('S.tech[0].chem'),1);
 for(const [building,site,unit] of [['range','rng','hcan'],['siege','siege','bomb']]){
  assert.equal(host(building,unit).locked,'');
  assert.equal(tree(site,unit).state,'available');
  assert.equal(run("train("+building+",'"+unit+"')"),true);
  assert.equal(run(building+'.q[0].k'),unit);
 }
});
test('Bohemian Hand Cannoneers remain trainable in Castle Age without Chemistry, not Bombards',()=>{
 const run=uiGame();
 run("S.civ=[36,0];S.age=[2,3];S.tech=[{},{}]");
 assert.equal(run("unitTrainingUnlock(range,'hcan',S).state"),'available');
 assert.equal(run("unitTrainingUnlock(siege,'bomb',S).reason"),'Requires Imperial Age');
 assert.equal(run("train(range,'hcan')"),true,'Bohemian Castle Age unit remains independent of Chemistry');
 run("S.age[0]=3");
 assert.equal(run("unitTrainingUnlock(siege,'bomb',S).reason"),'Requires Chemistry');
 assert.equal(run("train(siege,'bomb')"),false);
 run("S.civ[0]=0;S.tech[0]={};range.q=[]");
 assert.equal(run("unitTrainingUnlock(range,'hcan',S).reason"),'Requires Chemistry');
});
test('authenticated options use projected Gurjara age for Camel Scout replacement, not live age',()=>{
 const run=uiGame();
 run("S.civ[0]=39;S.age[0]=3;S.tech[0]={}");
 const options=age=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions({...S,age:["+age+",3]},0,stable).filter(o=>o.type==='train').map(o=>o.value)");
 assert.ok(options(1).includes('camelscout'));
 assert.ok(!options(1).includes('camel'));
 assert.ok(options(2).includes('camel'));
 assert.ok(!options(2).includes('camelscout'));
 assert.ok(options(3).includes('camel'));
 assert.equal(run('S.age[0]'),3,'projected host age cannot change live game');
});

test('Khmer Farms and Feudal military buildings skip prerequisite structures in every build entry point',()=>{
 const run=uiGame();
 run(`S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  S.el.fill(0);S.civ[0]=12;S.age[0]=0;S.sel=[worker];mode='play';
  globalThis.sendBuild=(value,x,y)=>CK_GAME_COMMANDS.execute(
   {type:'build',value,entities:[worker.netId],point:{x,y}},0,2)`);
 const hostLock=kind=>run(`CK_GAME_COMMANDS.buildOptions(S,0).flat().find(o=>o.value==='${kind}').locked`);
 for(const kind of ['stable','rng','smith']){
  assert.equal(run(`bLock('${kind}')`),'Needs Feudal Age');
  assert.equal(hostLock(kind),'Requires Feudal Age');
 }
 assert.equal(run("sendBuild('stable',16,24)"),false);
 assert.equal(run("sendBuild('farm',16,24)"),true,'a live host build can place a farm with no Mill');
 assert.equal(run("worker.tg.fm&&worker.tg.t===0"),true);
 assert.equal(run('S.res[0].w'),9940);
 run('S.age[0]=1');
 for(const kind of ['stable','rng','smith']){
  assert.equal(run(`bLock('${kind}')`),'');
  assert.equal(hostLock(kind),'');
 }
 const tree=world=>snapshot(run,`technologyTreeModel(0,${world}).buildings.find(b=>b.id==='stable')`);
 assert.equal(tree('S').pre,null);
 assert.equal(tree('S').state,'available');
 assert.equal(tree('{...S,civ:[0,0]}').reason,'Requires Barracks');
 run('worker.x=18.5;worker.y=22.5');
 assert.equal(run("sendBuild('stable',17,23)"),true);
 assert.equal(run('S.res[0].w'),9790);
 assert.equal(run("S.bs.some(b=>b.k==='stable'&&b.t===0&&!b.done)"),true);
 assert.equal(run("buildingUnlock('donjon',0,S).state"),'locked','regional ownership still applies');
 assert.equal(run("sendBuild('rng',17,23)"),false,'an occupied site is rejected');
});

test('Khmer can advance all three ages without extra buildings through the live host',()=>{
 const run=game();
 run(`S.bs=[tc];S.civ[0]=12;S.age[0]=0;mode='play';
  globalThis.sendAge=()=>CK_GAME_COMMANDS.execute(
   {type:'research',value:'age',entities:[tc.netId]},0,2)`);
 for(let age=0;age<3;age++){
  const next=snapshot(run,`AG[${age+1}]`);
  assert.deepEqual(snapshot(run,'ageRequirements(0)'),{ready:true,count:0});
  assert.equal(snapshot(run,'ageRequirements(0,{...S,civ:[0,0]})').ready,false);
  assert.equal(commandOption(run,'tc','age').locked,'');
  run(`S.res[0]={f:${next.cost.f-1},g:${next.cost.g||0},w:0,s:0}`);
  assert.equal(run('sendAge()'),false);
  run('S.res[0].f++');
  assert.equal(run('sendAge()'),true);
  assert.equal(run('S.res[0].f+S.res[0].g'),0);
  assert.equal(run('sendAge()'),false,'an advance cannot queue twice');
  run(`upB(tc,${next.t}+1)`);
  assert.equal(run('S.age[0]'),age+1);
  assert.equal(run('S.bs.length'),1);
 }
 assert.equal(run('sendAge()'),false,'Imperial Age remains the cap');
});

test('Khmer AI starts a paid age advance before any prerequisite building finishes',()=>{
 const run=game();
 run(`S.civ[1]=12;S.age[1]=0;diff=2;S.ai[1].cd=0;S.el.fill(0);
  globalThis.aiCentre=addB(1,'tc',32,32,true);
  for(let i=0;i<12;i++)addU(1,'vil',29+i%4,36+Math.floor(i/4));
  S.res[1]={f:500,w:0,g:0,s:0};
  aiTeam(1,1)`);
 assert.equal(run('aiCentre.rs?.k'),'age');
 assert.equal(run('S.res[1].f'),0);
 assert.equal(run('S.bs.filter(b=>b.t===1&&b.done).length'),1);
});

test('Khmer Houses shelter five owned Villagers and Kings through Xbox, host and Town Bell orders',()=>{
 const run=uiGame();
 run(`S.civ=[12,0];S.bs=[];S.us=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);
  S.el.fill(0);S.nd.fill(null);mode='play';
  globalThis.house=addB(0,'house',25,25,true);
  globalThis.worker=addU(0,'vil',24.25,25.5);
  globalThis.king=addU(0,'king',24.25,26);
  globalThis.soldier=addU(0,'mil',24.25,26.5);
  globalThis.board=(unit,team=0)=>CK_GAME_COMMANDS.execute(
   {type:'garrison',target:house.netId,entities:[unit.netId]},team,2);
  S.sel=[worker];orderSel(house,25.5,25.5);upU(worker,DT)`);
 assert.equal(run('worker.ld===house'),true,'Xbox context action enters the House');
 assert.equal(run('board(soldier)'),false,'infantry cannot shelter in Houses');
 run("globalThis.ally=addU(1,'vil',24.25,25.75);setDiplomacy(0,1,'ally')");
 assert.equal(run('board(ally,1)'),false,'only the owning Khmer kingdom can use a House');
 assert.equal(run('board(king)'),true);
 run('upU(king,DT)');
 assert.equal(run('king.ld===house'),true);
 run("globalThis.workers=Array.from({length:4},()=>addU(0,'vil',24.25,25.5))");
 assert.equal(run('townBell(0)'),3,'the Town Bell reserves each available space once');
 run('for(const unit of workers)upU(unit,DT)');
 assert.equal(run('house.cg.length'),5);
 assert.equal(run('board(workers[3])'),false);
 run('worker.hp=20;S.tech[0].herbalMedicine=1;upB(house,10)');
 assert.equal(run('worker.hp'),20,'sheltered villagers do not heal in Houses');
 assert.equal(run('S.pj.length'),0,'houses remain unarmed');
 assert.equal(run("saveG(false,'khmer-house-garrison')"),true);
 assert.equal(run("loadG(false,'khmer-house-garrison')"),true);
 run("house=S.bs.find(b=>b.k==='house');S.sel=[house];openMenu()");
 assert.equal(run('house.cg.length'),5);
 assert.equal(run('house.cg.every(u=>u.ld===house)'),true);
 assert.equal(run("menu.items.some(i=>i.l==='Unload garrison (5)')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,house).some(o=>o.type==='unload')"),true);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'unload',entities:[house.netId]},0,2)"),true);
 assert.equal(run('house.cg.length'),0);
 assert.equal(run('S.us.some(u=>u.ld===house)'),false);
 run(`king=S.us.find(u=>u.k==='king');king.x=24.25;king.y=25.5;
  setDiplomacy(0,1,'enemy');board(king);upU(king,DT)`);
 assert.equal(run('king.ld===house'),true);
 run("house.hp=1;dmgT(addU(1,'mil',24,24),house)");
 assert.equal(run('house.dead&&king.ld===null&&king.hp>0'),true,'a destroyed House releases living occupants');
 run("S.civ[0]=0");
 assert.equal(run('civilizationGarrisonCapacity(house)'),0);
});

test('a Khmer House at 20% health evacuates around blocked exits and rejects new occupants until repaired',()=>{
 const run=uiGame();
 run(`S.civ=[12,0];S.bs=[];S.us=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);
  S.el.fill(0);S.nd.fill(null);mode='play';
  globalThis.house=addB(0,'house',25,25,true);
  globalThis.first=addU(0,'vil',24.25,25.5);
  globalThis.second=addU(0,'king',24.25,26.5);
  globalThis.arrival=addU(0,'vil',24.25,27.5);
  globalThis.board=unit=>CK_GAME_COMMANDS.execute(
   {type:'garrison',target:house.netId,entities:[unit.netId]},0,2);
  for(const unit of [first,second]){board(unit);upU(unit,DT)}
  S.vt=15;house.hp=house.mh*.2+1;upB(house,DT)`);
 assert.equal(run('house.cg.length'),2,'a House above the threshold stays occupied');
 assert.equal(run('board(arrival)'),true);
 run('house.hp=house.mh*.2;S.g.fill(1);upB(house,DT);upU(arrival,DT)');
 assert.equal(run('house.cg.length'),2,'no legal exit leaves occupants sheltered');
 assert.equal(run('arrival.o'),'i','an en-route boarding order is cancelled');
 assert.equal(run('board(arrival)'),false);
 assert.equal(run('townBell(0)'),0,'the bell skips a badly damaged House');
 run('S.g[25*W+24]=0;S.vt=30;upB(house,DT)');
 assert.equal(run('house.cg.length'),1,'the first reopened tile releases one occupant');
 assert.equal(run('first.ld'),null);
 assert.equal(run('second.ld===house'),true);
 assert.equal(run("saveG(false,'khmer-house-evacuation')"),true);
 assert.equal(run("loadG(false,'khmer-house-evacuation')"),true);
 run("house=S.bs.find(b=>b.k==='house');second=S.us.find(u=>u.k==='king');arrival=S.us.filter(u=>u.k==='vil').at(-1)");
 assert.equal(run('second.ld===house'),true,'an occupant waiting for an exit survives a save');
 run('S.vt=45;upB(house,DT)');
 assert.equal(run('house.cg.length'),0);
 assert.equal(run('second.ld'),null);
 assert.equal(run('second.hp'),150);
 assert.equal(run('board(arrival)'),false);
 run('house.hp=house.mh*.2+1');
 assert.equal(run('board(arrival)'),true,'repairs make the shelter usable again');
});


test('advanced mining uses eligible depots, prerequisite research and shared controller/host prices',()=>{
 const run=uiGame();
 run("globalThis.mine=addB(0,'mine',12,31,true);globalThis.cartDepot=addB(0,'mule',25,31,true);globalThis.sDepot=addB(0,'settlement',35,31,true);S.sel=[mine];mode='play'");
 for(const key of ['veinSurvey','quarryHaulage']){
  const pre=run('TE.'+key+'.pre');
  const entry=world=>snapshot(run,"technologyTreeModel(0,"+world+").buildings.find(b=>b.id==='mine').research.find(r=>r.id==='"+key+"')");
  const host=()=>commandOption(run,'mine',key);
  const tryOrder=(team=0,building='mine')=>run("CK_GAME_COMMANDS.execute({type:'research',entities:["+building+".netId],value:'"+key+"'},"+team+",1)");
  run("S.civ[0]=0;S.age[0]=1;S.tech[0]={"+pre+":1};mine.rs=null;openMenu()");
  assert.match(host().locked,/Castle Age/);
  assert.match(entry('S').reason,/Castle Age/);
  assert.equal(tryOrder(),false);
  run("S.age[0]=2;S.tech[0]={};openMenu()");
  assert.match(host().locked,/Requires /);
  assert.match(run("menu.items.find(i=>i.l===TE."+key+".n).lk"),/Needs /);
  assert.equal(tryOrder(),false);
  run("S.tech[0]["+JSON.stringify(pre)+"]=1;openMenu()");
  assert.equal(host().locked,'');
  assert.equal(entry('S').state,'available');
  assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===TE."+key+".n).c"),host().cost);
  assert.equal(tryOrder(1),false);
  assert.equal(tryOrder(0,'tc'),false);
  const before=snapshot(run,'S.res[0]');
  const cost=host().cost;
  assert.equal(tryOrder(),true);
  assert.equal(run('mine.rs.k'),key);
  for(const [resource,amount] of Object.entries(cost))assert.equal(run('S.res[0].'+resource),before[resource]-amount);
  assert.equal(tryOrder(),false);
  run('upB(mine,TE.'+key+'.t+1)');
  assert.equal(entry('S').state,'researched');
  assert.equal(tryOrder(),false);
 }
 // An eligible mobile depot provides the same progression; inaccessible
 // structures do not expose the new technologies through any research path.
 for(let civId=0;civId<run('MEDIEVAL_CIV_COUNT');civId++){
  run('S.civ[0]='+civId);
  const mule=[41,42].includes(civId),settlement=[21,45,46,47].includes(civId);
  for(const key of ['veinSurvey','quarryHaulage']){
   assert.equal(run("rsOf(mine).includes('"+key+"')"),!mule&&!settlement);
   assert.equal(run("rsOf(cartDepot).includes('"+key+"')"),mule);
   assert.equal(run("rsOf(sDepot).includes('"+key+"')"),settlement);
   assert.equal(run("technologyTreeModel(0,S).buildings.find(b=>b.id==='"+
    (mule?'mule':settlement?'settlement':'mine')+"').research.some(r=>r.id==='"+key+"')"),true);
  }
 }
 run("S.civ[0]=41;S.age[0]=2;S.tech[0]={gmine:1};mine.rs=null");
 assert.equal(run("research(mine,'veinSurvey')"),false);
 assert.equal(run("research(cartDepot,'veinSurvey')"),true);
});

test('advanced mining composes with existing economic discounts and supplied-world research timing',()=>{
 const run=game();
 run("globalThis.mine=addB(0,'mine',12,31,true);S.civ[0]=36;S.age[0]=2;grantCivilizationAgeResearch(0)");
 for(const key of ['veinSurvey','quarryHaulage']){
  const base=snapshot(run,'TE.'+key+'.cost');
  assert.equal(run('!!S.tech[0].'+key),false,'basic free research is not an advanced grant');
  assert.deepEqual(snapshot(run,"researchCost(mine,'"+key+"')"),base);
  assert.equal(run("researchEffectiveAge(mine,'"+key+"',[33])"),1);
  const preview=civ=>snapshot(run,"technologyTreeModel(0,{...S,civ:["+civ+",0]}).buildings.find(b=>b.id==='mine').research.find(r=>r.id==='"+key+"')");
  assert.equal(preview(33).age,1);
  assert.deepEqual(preview(33).cost,{...base,f:Math.ceil(base.f*.6)});
  assert.deepEqual(preview(28).cost,{f:base.f});
  assert.equal(preview(28).duration,run('TE.'+key+'.t/2'));
  assert.equal(preview(36).duration,run('TE.'+key+'.t'));
 }
});

test('advanced mining changes actual gathering and stone return thresholds without affecting other resources or teams',()=>{
 const run=game();
 run("S.nodes=[];S.tech=[{gmine:1,smine:1},{gmine:1,smine:1}];globalThis.mine=addB(0,'mine',12,31,true);globalThis.gold=addN('g',20,40,500);globalThis.stone=addN('s',30,40,500);globalThis.gworker=addU(0,'vil',19.5,40.5);globalThis.sworker=addU(0,'vil',29.5,40.5);Object.assign(gworker,{o:'g',tg:gold,ct:'g'});Object.assign(sworker,{o:'g',tg:stone,ct:'s'})");
 const ordinary=run("(()=>{upU(gworker,1);const value=gworker.car;gworker.car=0;return value})()");
 const baseStone=run('gatherCapacity(sworker)');
 const other=Object.fromEntries(['g','s','w','f'].map(k=>[k,run("gm({k:'vil',t:1},{k:'"+k+"'})")]));
 assert.equal(run("research(mine,'veinSurvey')"),true);
 assert.equal(run("upB(mine,1);!!S.tech[0].veinSurvey"),false);
 run('upB(mine,TE.veinSurvey.t+1);globalThis.beforeGold=gold.amt;upU(gworker,1)');
 assert.ok(Math.abs(run('gworker.car')-ordinary*1.12)<1e-8);
 assert.ok(Math.abs(run('beforeGold-gold.amt-gworker.car'))<1e-8,'gold extracted must equal gold gathered');
 assert.equal(run("research(mine,'quarryHaulage')"),true);
 run("sworker.car="+(baseStone-.1)+";upU(sworker,1)");
 assert.equal(run('sworker.ret'),1);
 run("sworker.ret=0;sworker.car="+(baseStone-.1)+";upB(mine,TE.quarryHaulage.t+1);upU(sworker,1)");
 assert.equal(run('gatherCapacity(sworker)'),baseStone+4);
 assert.equal(run('sworker.ret'),0);
 assert.equal(run("gatherCapacity({k:'vil',t:0,tg:{k:'g'}})"),baseStone);
 for(const [kind,value] of Object.entries(other))assert.equal(run("gm({k:'vil',t:1},{k:'"+kind+"'})"),value);
 for(const kind of ['s','w','f'])assert.equal(run("gm({k:'vil',t:0},{k:'"+kind+"'})"),other[kind]);
 run("globalThis.haul=sworker.car;globalThis.stoneBefore=S.res[0].s;sworker.x=mine.x+.5;sworker.y=mine.y+.5;sworker.ret=1;sworker.dropKey=dropoffKey(mine);upU(sworker,1)");
 assert.ok(Math.abs(run('S.res[0].s-stoneBefore-haul'))<1e-8,'deposit pays exactly the carried stone');
 assert.equal(run('sworker.car'),0);
});

test('AI buys advanced mining for a working economy and saves preserve completed and queued technology',()=>{
 const run=game();
 run("S.nodes=[];S.civ=[0,36];S.age[1]=2;grantCivilizationAgeResearch(1);globalThis.aiMine=addB(1,'mine',12,31,true);globalThis.aiTC=addB(1,'tc',25,31,true);globalThis.gold=addN('g',35,40,500);globalThis.stone=addN('s',45,40,500);for(let i=0;i<3;i++)Object.assign(addU(1,'vil',34+i,39),{o:'g',ct:'g',tg:gold});globalThis.plan=()=>{const roster=aiTeamRoster(1);aiPlanResearch(1,{...roster,bl:[aiMine],R:S.res[1],humanShips:[],composition:aiHostileComposition([])});return aiMine.rs?.k}");
 assert.equal(run('plan()'),'veinSurvey');
 run('upB(aiMine,TE.veinSurvey.t+1)');
 assert.equal(run('plan()'),undefined,'idle stone economy must not buy the advanced stone upgrade');
 run("S.us.filter(u=>u.t===1).forEach(u=>Object.assign(u,{o:'g',ct:'s',tg:stone}))");
 assert.equal(run('plan()'),'quarryHaulage');
 assert.equal(run("saveG(false,'advanced_mining')"),true);
 assert.equal(run("loadG(false,'advanced_mining')"),true);
 assert.equal(run('S.tech[1].veinSurvey'),1);
 assert.equal(run('!!S.tech[1].quarryHaulage'),false);
 run("globalThis.loadedMine=S.bs.find(b=>b.t===1&&b.k==='mine')");
 assert.equal(run('loadedMine.rs.k'),'quarryHaulage');
 run('upB(loadedMine,TE.quarryHaulage.t+1)');
 assert.equal(run('S.tech[1].quarryHaulage'),1);
 assert.equal(run("gatherCapacity({k:'vil',t:1,tg:{k:'s'}})"),run('CAP+4'));
});

test('Korean defensive construction prices agree in solo, host, previews, repairs and AI',()=>{
 const run=uiGame();
 run("S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.civ[0]=24;S.age[0]=1;S.sel=[worker];mode='play';S.res[0]={f:0,w:40,g:0,s:100};globalThis.sendTower=(x,y)=>CK_GAME_COMMANDS.execute({type:'build',value:'tower',entities:[worker.netId],point:{x,y}},0,2)");
 run('openMenu()');
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===B.tower.n).c"),{w:40,s:100});
 assert.deepEqual(snapshot(run,"CK_GAME_COMMANDS.buildOptions(S,0).flat().find(o=>o.value==='tower').cost"),{w:40,s:100});
 assert.deepEqual(snapshot(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='outpost').cost"),{w:20,s:10});
 assert.deepEqual(snapshot(run,"technologyTreeModel(0,{...S,civ:[0,0]}).buildings.find(b=>b.id==='tower').cost"),{w:50,s:100});
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('bar',0)"),snapshot(run,'B.bar.cost'));
 run("menu.items.find(i=>i.l===B.tower.n).fn()");
 assert.equal(run('place.k'),'tower');
 run("place=null;S.civ[0]=0");
 assert.equal(run('sendTower(17,24)'),false,'the ordinary kingdom cannot afford this build');
 run('S.civ[0]=24');
 assert.equal(run('sendTower(17,24)'),true);
 assert.equal(run('S.res[0].w'),0);
 assert.equal(run('S.res[0].s'),0);
 run("globalThis.tower=worker.tg;tower.done=true;tower.hp=tower.mh/2;S.res[0].w=100;S.res[0].s=100;globalThis.repaired=repairBuildingWithResources(worker,tower,1000)");
 assert.equal(run('repaired'),run('tower.mh/2'));
 assert.ok(Math.abs(run('S.res[0].w')-90)<1e-8);
 assert.ok(Math.abs(run('S.res[0].s')-75)<1e-8);
 run("S.civ[1]=24;S.age[1]=1;S.res[1]={f:0,w:40,g:0,s:100};globalThis.aiTC=addB(1,'tc',55,55,true);globalThis.aiWorker=addU(1,'vil',59,59);aiBuild([aiWorker],'tower',1)");
 assert.equal(run("S.bs.some(b=>b.t===1&&b.k==='tower')"),true);
 assert.equal(run('S.res[1].w'),0);
 assert.equal(run('S.res[1].s'),0);
});

test('Korean conditional defensive unlock is a free consequence of completed research, never a second queue',()=>{
 const run=uiGame();
 run("S.civ[0]=24;S.age[0]=3;S.tech[0]={};S.sel=[univ];mode='play';openMenu()");
 const entry=world=>snapshot(run,"technologyTreeModel(0,"+world+").buildings.find(b=>b.id==='univ').research.find(r=>r.id==='bombardTower')");
 const host=world=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions("+world+",0,univ).find(o=>o.value==='bombardTower')");
 const order=()=>run("CK_GAME_COMMANDS.execute({type:'research',value:'bombardTower',entities:[univ.netId]},0,1)");
 assert.equal(entry('S').duration,0);
 assert.equal(entry('S').state,'locked');
 assert.deepEqual(entry('S').cost,{});
 assert.match(host('S').locked,/Chemistry/);
 assert.equal(order(),false);
 assert.equal(run("buildingUnlock('bombardTower',0,S).state"),'locked');
 const projected="{...S,tech:[{chem:1},{}]}";
 assert.equal(entry(projected).state,'researched');
 assert.equal(host(projected).locked,'Researched');
 assert.equal(run("buildingUnlock('bombardTower',0,"+projected+").state"),'available');
 assert.equal(run('S.tech[0].chem'),undefined);
 run("S.tech[0]={chem:1};openMenu()");
 assert.equal(run("menu.items.find(i=>i.l===TE.bombardTower.n).lk"),'Done');
 assert.equal(order(),false);
 run("globalThis.plan=()=>{const roster=aiTeamRoster(0);aiPlanResearch(0,{...roster,bl:[univ],R:S.res[0],humanShips:[],composition:aiHostileComposition([])});return univ.rs?.k}");
 assert.notEqual(run('plan()'),'bombardTower');
 run('univ.rs=null;S.tech[0]={}');
 assert.equal(run("research(univ,'chem')"),true);
 run("upB(univ,TE.chem.t+1);openMenu()");
 assert.equal(run('S.tech[0].bombardTower'),1);
 assert.equal(run("menu.items.find(i=>i.l===TE.bombardTower.n).lk"),'Done');
 assert.equal(order(),false);
 assert.equal(run("buildingUnlock('bombardTower',0,S).state"),'available');
 assert.equal(run("saveG(false,'korean_defence')"),true);
 assert.equal(run("loadG(false,'korean_defence')"),true);
 assert.equal(run('S.tech[0].bombardTower'),1);
 run("globalThis.loadedUniv=S.bs.find(b=>b.t===0&&b.k==='univ');S.civ[0]=5;S.tech[0]={chem:1}");
 assert.equal(run("buildingUnlock('bombardTower',0,S).state"),'locked');
 assert.equal(run("research(loadedUniv,'bombardTower')"),true,'ordinary eligible factions still pay for the separate research');
});

test('Hunnic field camps replace Houses with paid, completed population support',()=>{
 const run=uiGame();
 run("S.civ=[17,0];S.age=[0,0];S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);S.res[0]={f:200,w:35,g:0,s:0};S.sel=[worker];mode='play';ysc.vb='house';popLimit=200");
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('capOf(1)'),10);
 assert.equal(run("civilizationBuildingAllowed('house',0)"),false);
 assert.match(run("buildingUnlock('house',0,S).reason"),/Camp Outposts/);
 assert.equal(run("okPlace(0,'house',17,24)"),false);
 const options=world=>snapshot(run,"CK_GAME_COMMANDS.buildOptions("+world+",0).flat()");
 const outpost=options('S').find(o=>o.value==='outpost');
 assert.equal(outpost.populationSupport,true);
 assert.deepEqual(outpost.cost,{w:35});
 assert.match(options('S').find(o=>o.value==='house').locked,/Camp Outposts/);
 assert.equal(options('{...S,civ:[0,0]}').find(o=>o.value==='outpost').populationSupport,undefined);
 assert.deepEqual(options('{...S,civ:[0,0]}').find(o=>o.value==='outpost').cost,{w:25,s:10});
 const tree=snapshot(run,'technologyTreeModel(0,S)');
 assert.ok(!tree.buildings.some(b=>b.id==='house'));
 assert.match(tree.buildings.find(b=>b.id==='outpost').name,/8 room/);
 run('openMenu()');
 assert.equal(run("menu.items.some(i=>i.l==='House')"),false);
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l.startsWith('Camp Outpost')).c"),{w:35});
 run('yShort(false)');
 assert.equal(run('place.k'),'outpost');
 run("globalThis.send=(value,x,y)=>CK_GAME_COMMANDS.execute({type:'build',value,entities:[worker.netId],point:{x,y}},0,2);place=null");
 assert.equal(run("send('house',17,24)"),false);
 assert.equal(run('S.res[0].w'),35);
 assert.equal(run("send('outpost',17,24)"),true);
 assert.equal(run('S.res[0].w'),0);
 assert.equal(run('S.res[0].s'),0);
 assert.equal(run('capOf(0)'),20,'foundations provide no room');
 run("globalThis.camp=worker.tg;worker.x=camp.x-.5;worker.y=camp.y+.5;upU(worker,B.outpost.bt+1)");
 assert.equal(run('camp.done'),true);
 assert.equal(run('capOf(0)'),28);
 run("globalThis.ordinary=addB(1,'outpost',46,40,true);globalThis.oldHouse=addB(0,'house',54,42,true)");
 assert.equal(run('capOf(0)'),28,'foreign or old scripted Houses do not supply Hunnic camps');
 assert.equal(run('capOf(1)'),10);
 run('popLimit=24');
 assert.equal(run('capOf(0)'),24);
 run('popLimit=200;camp.hp=0');
 assert.equal(run('capOf(0)'),20);
});

test('Camp capacity reserves paid production, pauses at lost camps, and resumes after reload',()=>{
 const run=game();
 run("S.civ=[17,0];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[tc];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.nodes=[];S.ex.fill(1);S.vs.fill(1);popLimit=200;globalThis.camp=addB(0,'outpost',20,24,true);for(let i=0;i<20;i++)addU(0,'vil',32+i%10,35+Math.floor(i/10));globalThis.tcId=tc.netId");
 assert.equal(run('capOf(0)'),28);
 assert.equal(run("train(tc,'vil')"),true);
 assert.equal(run('popOf(0)'),21);
 run('camp.hp=0;upB(tc,U.vil.t+1)');
 assert.equal(run('tc.q.length'),1);
 assert.equal(run('livePopulation(0)'),20);
 assert.equal(run('productionQueueWait(tc).label'),'Camp space needed');
 assert.match(run('productionQueueWait(tc).hint'),/Camp Outposts/);
 assert.equal(run("train(tc,'vil')"),false);
 run("globalThis.camp2=addB(0,'outpost',25,24,false);camp2.hp=camp2.mh");
 assert.equal(run('capOf(0)'),20);
 assert.equal(run("saveG(false,'hunnic_camps')"),true);
 assert.equal(run("loadG(false,'hunnic_camps')"),true);
 run("tc=S.bs.find(b=>b.netId===tcId);camp2=S.bs.find(b=>b.k==='outpost'&&b.hp>0)");
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('tc.q.length'),1);
 run('camp2.done=true;upB(tc,1)');
 assert.equal(run('capOf(0)'),28);
 assert.equal(run('livePopulation(0)'),21);
 assert.equal(run('tc.q.length'),0);
});

test('Hunnic AI buys Camp Outposts under population pressure without exceeding the match limit',()=>{
 const run=game();
 run("S.civ=[0,17];S.age=[0,0];S.us=[];S.bs=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(1);S.vs.fill(1);S.res[1]={f:0,w:35,g:0,s:0};globalThis.aiTC=addB(1,'tc',45,45,true);globalThis.enemyTC=addB(0,'tc',10,10,true);for(let i=0;i<16;i++)addU(1,'vil',40+i%8,50+Math.floor(i/8));S.ai[1].cd=0;popLimit=200");
 assert.equal(run('capOf(1)'),20);
 run('aiTeam(1,1)');
 assert.equal(run("S.bs.filter(b=>b.t===1&&b.k==='outpost'&&b.hp>0).length"),1);
 assert.equal(run("S.bs.some(b=>b.t===1&&b.k==='house')"),false);
 assert.equal(run('S.res[1].w'),0);
 run("globalThis.pending=S.bs.find(b=>b.t===1&&b.k==='outpost');S.res[1].w=35;S.ai[1].cd=0;aiTeam(1,1)");
 assert.equal(run("S.bs.filter(b=>b.t===1&&b.k==='outpost'&&b.hp>0).length"),1);
 assert.equal(run('S.res[1].w'),35);
 run('pending.hp=0;S.ai[1].cd=0;popLimit=20;aiTeam(1,1)');
 assert.equal(run("S.bs.filter(b=>b.t===1&&b.k==='outpost'&&b.hp>0).length"),0);
 assert.equal(run('S.res[1].w'),35);
});

test('Hunnic cavalry archer gold prices agree across controller, host, technology tree, payment and refunds',()=>{
 const run=uiGame();
 run("S.civ=[17,0];S.age=[2,2];S.sel=[range];S.res[0]={f:0,w:40,g:47,s:0}");
 const expected={w:40,g:48},price=world=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions("+world+",0,range).find(o=>o.value==='cavarch').cost");
 assert.deepEqual(price('S'),expected);
 assert.deepEqual(snapshot(run,"technologyTreeModel(0).buildings.find(b=>b.id==='rng').units.find(u=>u.id==='cavarch').cost"),expected);
 run('openMenu()');
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l===U.cavarch.n).c"),expected);
 const order=(team=0)=>run("CK_GAME_COMMANDS.execute({type:'train',value:'cavarch',entities:[range.netId]}, "+team+",1)");
 assert.equal(order(),false);assert.equal(run('range.q.length'),0);
 run('S.res[0].g=48');assert.equal(order(1),false);assert.equal(order(),true);
 assert.deepEqual(snapshot(run,'range.q[0].paidCost'),expected);
 assert.equal(run('S.res[0].g'),0);assert.equal(run('S.res[0].w'),0);
 run('S.age[0]=3;globalThis.preview={...S,age:[2,2]}');
 assert.deepEqual(price('S'),{w:40,g:45});assert.deepEqual(price('preview'),expected);
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'cavarch')"),{w:40,g:60});
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'cavarch',[17,0],S.tech,[1,2])"),{w:40,g:60});
 assert.equal(run("saveG(false,'hunnic-archer-price')"),true);
 assert.equal(run("loadG(false,'hunnic-archer-price')"),true);
 run("globalThis.range=S.bs.find(b=>b.k==='rng')");
 assert.equal(run('cancelQ(range)'),true);
 assert.equal(run('S.res[0].g'),48);assert.equal(run('S.res[0].w'),40);
 assert.equal(order(),true);assert.equal(run('S.res[0].g'),3);
 assert.deepEqual(snapshot(run,'U.cavarch.cost'),{w:40,g:60});
});

test('Hunnic AI recruits discounted cavalry archers against infantry and values real mounted production',()=>{
 const run=game();
 run("S.civ=[0,17];S.age=[2,3];globalThis.aiRange=addB(1,'rng',40,40,true);globalThis.aiTC=addB(1,'tc',10,42,true);globalThis.aiStable=addB(1,'stable',20,42,true);globalThis.aiCastle=addB(1,'castle',30,42,true);S.res[1]={f:0,w:40,g:45,s:0};globalThis.enemies=Array.from({length:4},(_,i)=>addU(0,'mil',15+i,30));globalThis.aiPlan=()=>{const roster=aiTeamRoster(1);aiPlanMilitaryTraining(1,{...roster,bl:[aiRange],R:S.res[1],humanArmy:enemies,humanShips:[],navalThreatCount:0,composition:aiHostileComposition(enemies)})};globalThis.score=k=>{const roster=aiTeamRoster(1);return aiTechnologyPriority(k,{...roster,civId:17,humanShips:[],...aiHostileComposition(enemies)})}");
 const low=run("score('heavyCavArch')");
 run('aiPlan()');assert.equal(run('aiRange.q[0].k'),'cavarch');assert.equal(run('S.res[1].g'),0);
 run("addU(1,'cavarch',35,40);addU(1,'cavarch',36,40)");
 assert.ok(run("score('heavyCavArch')")>low+80);
 const marauders=run("score('ut17')");run('aiStable.hp=0');
 assert.ok(run("score('ut17')")<marauders-50);
});

test('AI defensive tower budget follows Korean and researched Detinets prices after a competing Mill request',()=>{
 for(const [civ,detinets,w,s,expected] of [
  [24,false,40,100,true],[0,false,40,100,false],
  [16,true,90,60,true],[16,false,90,60,false],[16,true,89,60,false]
 ]){
  const run=game();
  // Missing Mill uses the regular construction slot. At 421s the separate
  // defensive order can still afford a tower with the faction discount.
  run(`
   S.nodes=[];S.t=421;S.civ[1]=${civ};S.tech[1].ut16=${+detinets};
   S.res[1]={f:0,g:0,w:${w},s:${s}};S.age[1]=${detinets?2:1};
   addB(1,'tc',55,55,true);addB(1,'bar',48,55,true);
   // Isolate the defensive price after the paid Castle-age site budget is satisfied.
   if(S.age[1]===1){addB(1,'smith',42,52,true);addB(1,'market',40,55,true)}
   for(let i=0;i<4;i++)addB(1,'house',44+i*3,46,true);
   for(let i=0;i<12;i++)addU(1,'vil',52+i,60);
   S.ai[1].cd=0;aiTeam(1,1/30)
  `);
  assert.equal(run("S.bs.filter(b=>b.t===1&&b.k==='tower').length"),Number(expected),'tower count for '+civ+' at '+w+'/'+s);
  assert.deepEqual(snapshot(run,'[S.res[1].w,S.res[1].s]'),expected?[0,0]:[w,s]);
  if(expected)assert.ok(run("S.us.some(u=>u.t===1&&u.o==='b'&&u.tg?.k==='tower')"));
 }
});

test('Byzantine Imperial pricing agrees across the wheel, projected worlds and host payment',()=>{
 const run=uiGame();
 run(`S.civ[0]=3;mode='play';S.sel=[tc];openMenu();
  globalThis.sendAge=()=>CK_GAME_COMMANDS.execute({type:'research',value:'age',entities:[tc.netId]},0,2)`);
 const price={f:667,g:533};
 assert.deepEqual(snapshot(run,"menu.items.find(i=>i.l==='Advance: Imperial Age').c"),price);
 assert.deepEqual(commandOption(run,'tc','age').cost,price);
 assert.deepEqual(snapshot(run,"CK_GAME_COMMANDS.buildingOptions({...S,civ:[0,3]},0,tc).find(o=>o.value==='age').cost"),{f:1000,g:800});
 for(const age of [0,1])assert.deepEqual(snapshot(run,`ageAdvanceOffer(0,{...S,age:[${age}]}).cost`),snapshot(run,`AG[${age+1}].cost`));
 run('S.res[0]={f:666,g:533,w:0,s:0}');
 assert.equal(run('sendAge()'),false);
 assert.equal(run('S.res[0].f++;S.res[0].g--;sendAge()'),false);
 assert.equal(run('S.res[0].g++;sendAge()'),true);
 assert.equal(run('S.res[0].f+S.res[0].g'),0);
 assert.equal(run('tc.rs.t'),run('AG[3].t'));
 assert.equal(run('upB(tc,AG[3].t+1);S.age[0]'),3);
});

test('Byzantine AI advances with exactly its discounted Imperial budget',()=>{
 const run=game();
 run(`S.civ[1]=3;diff=2;S.ai[1].cd=0;S.el.fill(0);
  globalThis.aiCentre=addB(1,'tc',32,32,true);addB(1,'castle',40,40,true);
  for(let i=0;i<24;i++)addU(1,'vil',29+i%4,36+Math.floor(i/4));
  S.res[1]={f:667,w:0,g:533,s:0};
  aiTeam(1,1)`);
 assert.equal(run('aiCentre.rs?.k'),'age');
 assert.equal(run('S.res[1].f+S.res[1].g'),0);
});

test('Viking age advances grant Town Centre economy research once without spending or occupying the queue',()=>{
 const run=game();
 run(`S.civ=[7,0];S.age=[0,0];globalThis.worker=addU(0,'vil',12,13);
  globalThis.foreign=addU(1,'vil',13,13);globalThis.advance=()=>{tc.rs={k:'age',t:1};upB(tc,1)}`);
 const budget=snapshot(run,'S.res[0]');
 for(const [age,capacity] of [0,3,10,10].entries()){
  if(age)run('advance()');
  assert.equal(run('S.age[0]'),age);
  assert.equal(run('gatherCapacity(worker)'),run('CAP')+capacity);
  assert.ok(Math.abs(run('unitSpeed(worker)/U.vil.sp')-(1+Math.min(age,2)*.1))<1e-8);
  assert.equal(run('gatherCapacity(foreign)'),run('CAP'));
  for(const [key,unlock] of [['wheel',1],['handcart',2]]){
   const item=snapshot(run,`technologyTreeModel(0,S).buildings.find(b=>b.id==='tc').research.find(r=>r.id==='${key}')`);
   assert.equal(item.duration,0);
   assert.deepEqual(item.cost,{});
   assert.equal(item.state,age>=unlock?'researched':'locked');
   assert.deepEqual(commandOption(run,'tc',key).cost,{});
   assert.equal(run(`CK_GAME_COMMANDS.execute({type:'research',entities:[tc.netId],value:'${key}'},0,2)`),false);
  }
  run('grantCivilizationAgeResearch(0)');
  assert.deepEqual(snapshot(run,'S.res[0]'),budget);
  assert.equal(run('!!tc.rs'),false);
 }
});

test('Viking advanced starts and saves apply only the economy technologies earned at that age',()=>{
 const run=game();
 for(const age of [0,1,2,3]){
  run(`civ=7;aiCiv=0;startAge=${age};start()`);
  assert.equal(run('saveG(false,"ck_viking_economy")'),true);
  assert.equal(run('loadG(false,"ck_viking_economy")'),true);
  assert.equal(run('!!S.tech[0].wheel'),age>=1);
  assert.equal(run('!!S.tech[0].handcart'),age>=2);
  assert.equal(run('!!(S.tech[1].wheel||S.tech[1].handcart)'),false);
 }
});

test('Chinese research uses the current age in the tree, wheel and host without discounting age advancement',()=>{
 const run=uiGame();
 run("S.civ[0]=10;S.sel=[tc];mode='play';globalThis.keep=addB(0,'castle',28,25,true)");
 for(const [age,price] of [{f:175,w:50},{f:166,w:48},{f:158,w:45},{f:149,w:43}].entries()){
  run('S.age[0]='+age+';openMenu()');
  assert.deepEqual(snapshot(run,'menu.items.find(i=>i.l===TE.wheel.n).c'),price);
  assert.deepEqual(commandOption(run,'tc','wheel').cost,price);
  assert.deepEqual(snapshot(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='tc').research.find(r=>r.id==='wheel').cost"),price);
  if(age<3)assert.deepEqual(commandOption(run,'tc','age').cost,snapshot(run,'AG[S.age[0]+1].cost'));
 }
 assert.deepEqual(snapshot(run,"CK_GAME_COMMANDS.buildingOptions({...S,age:[2,2]},0,keep).find(r=>r.value==='ut10').cost"),{f:270,w:270,s:180});
 assert.deepEqual(snapshot(run,"researchCost(tc,'wheel',[0,10])"),{f:175,w:50});
 assert.deepEqual(snapshot(run,'TE.wheel.cost'),{f:175,w:50});
 run(`S.res[0]={f:255,w:255,s:169,g:0};
  globalThis.purchase=()=>CK_GAME_COMMANDS.execute({type:'research',value:'ut10',entities:[keep.netId]},0,2)`);
 assert.equal(run('purchase()'),false);
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:255,w:255,s:169,g:0});
 assert.equal(run('S.res[0].s++;purchase()'),true);
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:0,w:0,s:0,g:0});
 assert.equal(run('keep.rs.t'),run('TE.ut10.t'));
});

test('Chinese AI can pay exactly the discounted Feudal research cost',()=>{
 const run=game();
 run(`S.civ[0]=10;S.age[0]=1;S.res[0]={f:166,w:48,g:0,s:0};
  for(const k of rsOf(tc))if(k!=='wheel')S.tech[0][k]=1;
  aiPlanResearch(0,{my:[],vil:[],arm:[],bl:[tc],tc,R:S.res[0],humanShips:[],composition:{}})`);
 assert.equal(run('tc.rs?.k'),'wheel');
 assert.equal(run('S.res[0].f+S.res[0].w'),0);
});

test('Inca Houses provide ten spaces and stone discounts apply to host construction and paid repairs',()=>{
 const run=uiGame();
 run(`S.civ=[21,0];S.age=[3,3];S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);
  S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);popLimit=200;
  S.res[0]={f:0,w:50,g:0,s:84};mode='play';
  globalThis.site=addB(0,'house',39,39,false);
  globalThis.buildTower=()=>CK_GAME_COMMANDS.execute({type:'build',value:'tower',entities:[worker.netId],point:{x:17,y:24}},0,2)`);
 assert.equal(run('capOf(0)'),10);
 assert.equal(run('site.done=true;capOf(0)'),20);
 assert.equal(run('popLimit=18;capOf(0)'),18);
 assert.equal(run('site.hp=0;capOf(0)'),10);
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('castle',0)"),{w:200,s:298});
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('tc',0)"),{w:275,s:85});
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('tower',1)"),{w:50,s:100});
 assert.equal(run('buildTower()'),false);
 assert.equal(run('S.res[0].s'),84);
 assert.equal(run('S.res[0].s++;buildTower()'),true);
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:0,w:0,g:0,s:0});
 run(`globalThis.twr=worker.tg;twr.done=true;twr.hp=twr.mh/2;
  S.res[0].w=50;S.res[0].s=85;repairBuildingWithResources(worker,twr,40)`);
 assert.equal(run('twr.hp'),run('twr.mh'));
 assert.equal(run('S.res[0].s'),63.75);
 assert.equal(run('S.res[0].w'),37.5);
});

test('Mayan fortifications and Ethiopian Outposts use the projected alliance without stacking or leaking discounts',()=>{
 const run=uiGame();
 run(`S.civ=[0,20];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');
  globalThis.offer=(kind,civ=S.civ,dip=S.dip)=>CK_GAME_COMMANDS.buildOptions({...S,civ,dip},0).flat().find(o=>o.value===kind).cost`);
 assert.deepEqual(snapshot(run,"offer('palisade')"),{w:2});
 assert.deepEqual(snapshot(run,"offer('wall')"),{s:3});
 assert.deepEqual(snapshot(run,"offer('gate')"),{s:10});
 assert.deepEqual(snapshot(run,"offer('gate',[20,20])"),{s:10});
 assert.deepEqual(snapshot(run,"offer('gate',[21,20])"),{s:9});
 assert.deepEqual(snapshot(run,"offer('tower')"),{w:50,s:100});
 assert.deepEqual(snapshot(run,"offer('outpost',[22,0])"),{w:25});
 assert.deepEqual(snapshot(run,"offer('outpost',[24,22])"),{w:20});
 assert.deepEqual(snapshot(run,"offer('outpost',[17,22])"),{w:35});
 assert.deepEqual(snapshot(run,"offer('outpost',[21,22])"),{w:25});
 assert.deepEqual(snapshot(run,"offer('outpost',[0,22],createDiplomacy(2))"),{w:25,s:10});
 assert.deepEqual(snapshot(run,"offer('wall',[0,20],null)"),{s:5});
 run("setDiplomacy(0,1,'neutral')");
 assert.deepEqual(snapshot(run,"offer('wall')"),{s:5});
});

test('Malian construction prices follow personal wood and allied discounts, host payment and repairs',()=>{
 const run=uiGame();
 run(`S.civ=[23,0];S.dip=createDiplomacy(2);setDiplomacy(0,1,'ally');
  globalThis.quote=(kind,civ=S.civ)=>CK_GAME_COMMANDS.buildOptions({...S,civ},0).flat().find(o=>o.value===kind).cost`);
 assert.deepEqual(snapshot(run,"quote('house')"),{w:21});
 assert.deepEqual(snapshot(run,"quote('farm')"),{w:60});
 assert.deepEqual(snapshot(run,"quote('bar')"),{w:128});
 assert.deepEqual(snapshot(run,"quote('tc')"),{w:234,s:100});
 assert.deepEqual(snapshot(run,"quote('univ')"),{w:170,s:50});
 assert.deepEqual(snapshot(run,"quote('outpost',[23,22])"),{w:21});
 assert.deepEqual(snapshot(run,"quote('dock',[23,7])"),{w:108});
 assert.deepEqual(snapshot(run,"quote('palisade',[23,20])"),{w:1});
 assert.deepEqual(snapshot(run,"quote('house',[0,23])"),{w:25});
 run(`S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);
  S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);mode='play';
  S.res[0]={f:0,w:20,g:0,s:0};
  globalThis.buildHouse=()=>CK_GAME_COMMANDS.execute({type:'build',value:'house',entities:[worker.netId],point:{x:17,y:24}},0,2)`);
 assert.equal(run('buildHouse()'),false);
 assert.equal(run('S.res[0].w'),20);
 assert.equal(run('S.res[0].w++;buildHouse()'),true);
 assert.equal(run('S.res[0].w'),0);
 run(`globalThis.home=worker.tg;home.done=true;home.hp=home.mh/2;
  S.res[0].w=21;repairBuildingWithResources(worker,home,40)`);
 assert.equal(run('home.hp'),run('home.mh'));
 assert.equal(run('S.res[0].w'),15.75);
});

test('Malian miners deposit ten percent extra gold once on successful return without altering other cargo',()=>{
 const run=game();
 run(`S.civ=[23,0];globalThis.miner=addU(0,'vil',11,12.5);
  globalThis.deliver=(kind,b,amount)=>{Object.assign(miner,{o:'g',ct:kind,car:amount,ret:1,dropKey:dropoffKey(b)});upU(miner,.1)}`);
 run("deliver('g',bar,12.5)");
 assert.equal(run('S.res[0].g'),10000);
 assert.equal(run('miner.car'),12.5);
 run("deliver('g',tc,12.5)");
 assert.equal(run('miner.car'),0);
 assert.equal(run('S.res[0].g'),10013.75);
 run("deliver('s',tc,10);deliver('w',tc,10)");
 assert.deepEqual(snapshot(run,'[S.res[0].s,S.res[0].w,S.res[0].g]'),[10010,10010,10013.75]);
 run("S.civ=[0,23];setDiplomacy(0,1,'ally');deliver('g',tc,10)");
 assert.equal(run('S.res[0].g'),10023.75);
});

test('Korean soldiers and warships discount only wood while Magyar Scouts retain the food discount across upgrades',()=>{
 const run=uiGame();
 run("S.civ=[24,25];S.age=[3,3];S.tech[1]={lcav:1,huss:1}");
 for(const [kind,wood] of Object.entries({spear:13,arc:13,xbow:13,skirm:18,cavarch:20,wagon:100,gal:72,fire:60,demo:36,cgal:160,turtle:152})){
  const base=kind==='demo'?{w:45,g:80}:kind==='gal'?{w:90,g:30}:snapshot(run,"U."+kind+".cost");
  assert.deepEqual(snapshot(run,"unitTrainingCost(0,'"+kind+"')"),{...base,w:wood},kind);
  assert.deepEqual(snapshot(run,"unitTrainingCost(1,'"+kind+"')"),base);
 }
 for(const kind of ['trn','cart','fish','cog','mang','ram','scor','treb'])
  assert.deepEqual(snapshot(run,"unitTrainingCost(0,'"+kind+"')"),kind==='trn'?{w:125}:snapshot(run,"U."+kind+".cost"),kind);
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'scout')"),{f:68});
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'scout')"),{f:80});
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'knight')"),snapshot(run,'U.knight.cost'));
});

test('Korean and Magyar prices agree in projections, actual orders and cancellation after a price change',()=>{
 const run=uiGame();
 for(const [civ,building,kind,expected] of [[24,'range','arc',{w:13,g:45}],[24,'bar','spear',{f:35,w:13}],[25,'stable','scout',{f:68}]]){
  run('S.civ[0]='+civ+';S.sel=['+building+'];globalThis.producer='+building);
  const offer=world=>snapshot(run,"CK_GAME_COMMANDS.buildingOptions("+world+",0,producer).find(o=>o.type==='train'&&o.value==='"+kind+"').cost");
  assert.deepEqual(offer('S'),expected);
  assert.deepEqual(offer('{...S,civ:[0,0]}'),snapshot(run,'U.'+kind+'.cost'));
  assert.deepEqual(snapshot(run,"technologyTreeModel(0).buildings.find(b=>b.id===producer.k).units.find(u=>u.id==='"+kind+"').cost"),expected);
  const order=()=>run("CK_GAME_COMMANDS.execute({type:'train',value:'"+kind+"',entities:[producer.netId]},0,1)");
  const resource=civ===24?'w':'f',stock={f:0,w:0,g:0,s:0,...expected};
  run("S.res[0]="+JSON.stringify(stock)+";S.res[0]."+resource+"--");
  assert.equal(order(),false);
  run("S.res[0]."+resource+"++");
  assert.equal(order(),true);
  assert.deepEqual(snapshot(run,'producer.q[0].paidCost'),expected);
  assert.deepEqual(snapshot(run,'S.res[0]'),{f:0,w:0,g:0,s:0});
  run('S.civ[0]=0');
  assert.equal(run('cancelQ(producer)'),true);
  assert.deepEqual(snapshot(run,'S.res[0]'),stock);
 }
});

test('wheel, tree and host agree on age before prerequisite, then completion',()=>{
 const run=uiGame();
 run("S.sel=[bar];S.civ[0]=0;mode='play'");
 for(const [age,tech,solo,host,state] of [
  [1,{},'Needs Castle Age','Requires Castle Age','locked'],
  [2,{},'Needs Man-at-Arms','Requires Man-at-Arms','locked'],
  [2,{man:1},'','','available'],
  [2,{man:1,longs:1},'Done','Researched','researched']
 ]){
  run('S.age[0]='+age+';S.tech[0]='+JSON.stringify(tech)+';openMenu()');
  const wheel=snapshot(run,"menu.items.findLast(i=>i.l===TE.longs.n)");
  const option=commandOption(run,'bar','longs');
  const tree=snapshot(run,"technologyTreeModel().buildings.find(b=>b.id==='bar').research.find(r=>r.id==='longs')");
  assert.equal(wheel.lk,solo);
  assert.equal(option.locked,host);
  assert.equal(tree.state,state);
  assert.equal(tree.reason,state==='researched'?'Completed':solo);
  assert.deepEqual(wheel.c,option.cost);
  assert.deepEqual(tree.cost,option.cost);
 }
});

test('a stale wheel or projected guest unlock cannot authorize paid research',()=>{
 const run=uiGame();
 run(`S.age=[2,1];S.tech=[{man:1},{}];S.sel=[bar];mode='play';openMenu();
  globalThis.guestBar=addB(1,'bar',27,26,true);
  globalThis.preview={...S,age:[2,2],tech:[{}, {man:1}]};
  globalThis.order=()=>CK_GAME_COMMANDS.execute({type:'research',value:'longs',entities:[guestBar.netId]},1,1);
  globalThis.pick=menu.items.findLast(i=>i.l===TE.longs.n)`);
 assert.equal(run('pick.lk'),'');
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(preview,1,guestBar).find(o=>o.value==='longs').locked"),'');
 assert.equal(run("technologyTreeModel(1,preview).buildings.find(b=>b.id==='bar').research.find(r=>r.id==='longs').state"),'available');
 const before=run('JSON.stringify(S.res)');
 run('S.tech[0]={};pick.fn()');
 assert.equal(run('bar.rs??null'),null);
 assert.equal(run('order()'),false);
 assert.equal(run('guestBar.rs??null'),null);
 assert.equal(run('JSON.stringify(S.res)'),before);
 run('S.age[1]=2;S.tech[1]={man:1}');
 assert.equal(run('order()'),true);
 assert.equal(run('guestBar.rs.k'),'longs');
 assert.equal(run('S.res[1].f'),10000-run('TE.longs.cost.f'));
});

test('civilizations without cavalry cannot construct an empty Stable in solo or online play',()=>{
 const run=uiGame();
 run("S.age=[1,1];S.bs=S.bs.filter(b=>b!==stable);S.nodes=[];S.el.fill(0);S.vs.fill(1);worker.x=18.5;worker.y=22.5;S.sel=[worker];mode='play';globalThis.stableOrder=()=>CK_GAME_COMMANDS.execute({type:'build',value:'stable',entities:[worker.netId],point:{x:17,y:23}},0,2)");
 const allowed=id=>run("civilizationBuildingAllowed('stable',0,["+id+"])");
 for(let id=0;id<run('MEDIEVAL_CIV_COUNT');id++){
  const forbidden=[19,20,21,45,46,47].includes(id);
  assert.equal(allowed(id),!forbidden,run('CIV['+id+'].n'));
 }
 for(const id of [19,20,21,45,46,47]){
  run('S.civ[0]='+id+';openMenu()');
  assert.equal(run("menu.items.some(i=>i.value==='stable')"),false,'solo build wheel omits Stable');
  assert.match(run("bLock('stable')"),/does not build Stables/);
  assert.equal(run("technologyTreeModel(0,S).buildings.some(b=>b.id==='stable')"),false);
  assert.match(run("CK_GAME_COMMANDS.buildOptions(S,0)[1].find(o=>o.value==='stable').locked"),/does not build Stables/);
  assert.equal(run("CK_GAME_COMMANDS.buildOptions({...S,civ:[0,0]},0)[1].find(o=>o.value==='stable').locked"),'','projected foreign civilization remains eligible');
  assert.equal(run("okPlace(0,'stable',17,23)"),false);
  const before=run('S.res[0].w');
  assert.equal(run('stableOrder()'),false,'host rejects a direct forged build');
  assert.equal(run('S.res[0].w'),before);
  assert.equal(run("S.bs.some(b=>b.t===0&&b.k==='stable')"),false);
 }
 run('S.civ[0]=0;openMenu()');
 assert.equal(run("menu.items.some(i=>i.value==='stable'&&!i.lk)"),true);
 assert.equal(run("okPlace(0,'stable',17,23)"),true);
 assert.equal(run('stableOrder()'),true);
 assert.equal(run('S.res[0].w'),10000-run('B.stable.cost.w'));
});

test('cavalry-focused AI skips unavailable Stables and proceeds to the Blacksmith',()=>{
 const run=game();
 run(`S.civ[1]=20;S.age[1]=1;S.t=0;diff=2;aip=1;S.ai[1].cd=0;S.el.fill(0);
  for(const [kind,x,y] of [['tc',32,32],['bar',41,32],['rng',41,40],['mill',32,42],['lumber',24,32],['mine',24,42]])addB(1,kind,x,y,true);
  for(let i=0;i<12;i++)addU(1,'vil',29+i%4,36+Math.floor(i/4));
  for(let i=0;i<4;i++)addU(1,'mil',43+i,36);
  globalThis.buildCalls=[];globalThis.originalBuild=aiBuild;
  aiBuild=(workers,kind,team)=>{if(team===1)buildCalls.push(kind)};
  aiTeam(1,1)`);
 assert.equal(run("buildCalls.includes('stable')"),false);
 assert.equal(run("buildCalls.includes('smith')"),true,'an unavailable Stable must not starve subsequent construction');
 run("aiBuild=originalBuild;S.res[1].w=500;aiBuild(S.us.filter(u=>u.t===1&&u.k==='vil'),'stable',1)");
 assert.equal(run('S.res[1].w'),500);
 assert.equal(run("S.bs.some(b=>b.t===1&&b.k==='stable')"),false);
});

test('Frankish mounted health is applied from Feudal and follows paid rank upgrades, wounds and reloads',()=>{
 const run=game();
 run(`S.civ=[0,1];S.age=[0,0];S.tech=[{},{}];S.el.fill(0);
  globalThis.mill=addB(0,'mill',14,20,true);
  globalThis.scout=addU(0,'scout',15,26);globalThis.knight=addU(0,'knight',16,26);
  globalThis.archer=addU(0,'arc',17,26);globalThis.foeScout=addU(1,'scout',24,26);
  scout.hp-=5;knight.hp-=8`);
 assert.equal(run('scout.hp'),run('U.scout.hp-5'));
 assert.equal(run('knight.hp'),run('U.knight.hp-8'));
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('mhp(scout)'),54);
 assert.equal(run('scout.hp'),49);
 assert.equal(run('mhp(knight)'),120);
 assert.equal(run('knight.hp'),112);
 assert.equal(run('archer.hp'),run('U.arc.hp'));
 assert.equal(run('foeScout.hp'),run('U.scout.hp'));
 assert.equal(run("addU(0,'scout',22,26).hp"),54);
 run("globalThis.range=addB(0,'rng',30,20,true)");
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[2].t+1)');
 assert.equal(run('scout.hp'),49,'the age bonus must not be applied twice');
 assert.equal(run("research(stable,'lcav')"),true);
 run('upB(stable,TE.lcav.t+1)');
 assert.equal(run('mhp(scout)'),72);
 assert.equal(run('scout.hp'),67,'rank increases retain missing HP');
 assert.equal(run("addU(0,'mountedXbow',24,22).hp"),54);
 assert.equal(run("unitMaxHealth('scout',0,{...S,civ:[1,0]})"),60,'foreign projected realm only gets the rank upgrade');
 run('tc.rs={k:"age",t:1};upB(tc,2)');
 assert.equal(run("research(stable,'cavl')"),true);
 run('upB(stable,TE.cavl.t+1)');
 assert.equal(run('mhp(knight)'),144);assert.equal(run('knight.hp'),136);
 assert.equal(run("research(stable,'pala')"),true);
 run('upB(stable,TE.pala.t+1)');
 assert.equal(run('mhp(knight)'),192);assert.equal(run('knight.hp'),184);
 assert.equal(run("saveG(false,'frank_mounts')"),true);
 assert.equal(run("loadG(false,'frank_mounts')"),true);
 assert.ok(run("S.us.some(u=>u.k==='knight'&&u.t===0&&mhp(u)===192&&u.hp===184)"));
 assert.equal(run("addU(0,'knight',29,26).hp"),192);
});

test('Frankish farm upgrades are free only after each age and a completed Mill, preserving harvested crops',()=>{
 const run=uiGame();
 run(`S.civ=[0,1];S.age=[0,0];S.tech=[{},{}];S.nodes=[];S.nd.fill(null);S.el.fill(0);S.ex.fill(1);
  globalThis.farm=plantFarm(0,22,25);globalThis.enemyFarm=plantFarm(1,23,25);farm.amt-=20;
  globalThis.mill=addB(0,'mill',20,19,false);globalThis.foreignMill=addB(1,'mill',34,19,true);
  globalThis.finishMill=()=>{worker.o='b';worker.tg=mill;worker.x=mill.x-.5;worker.y=mill.y+.5;upU(worker,B.mill.bt+1)}`);
 assert.equal(run('farm.amt'),155);
 assert.equal(run('S.tech[0].coll??0'),0);
 run('S.age[0]=1;grantCivilizationAgeResearch(0)');
 assert.equal(run('S.tech[0].coll??0'),0,'unfinished Mill is insufficient');
 assert.equal(run('farm.amt'),155);
 assert.equal(run("researchProgress({k:'mill',t:0},'coll',S).state"),'locked');
 assert.deepEqual(snapshot(run,"researchCost({k:'mill',t:0},'coll')"),{});
 const stock=run('JSON.stringify(S.res[0])');
 run('finishMill()');
 assert.equal(run('mill.done'),true);
 assert.equal(run('S.tech[0].coll'),1);
 assert.equal(run('S.tech[0].plow??0'),0);
 assert.equal(run('farm.amt'),230);
 assert.equal(run('enemyFarm.amt'),175);
 assert.equal(run('JSON.stringify(S.res[0])'),stock,'free upgrades cannot spend resources');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'research',value:'coll',entities:[mill.netId]},0,2)"),false);
 assert.equal(run("research(mill,'plow')"),false);
 assert.equal(run("technologyTreeModel(0,S).buildings.find(b=>b.id==='mill').research.find(r=>r.id==='coll').duration"),0);
 assert.equal(run("technologyTreeModel(0,{...S,civ:[1,1]}).buildings.find(b=>b.id==='mill').research.find(r=>r.id==='coll').duration"),run('TE.coll.t'));
 run('S.age[0]=2;grantCivilizationAgeResearch(0);grantCivilizationAgeResearch(0)');
 assert.equal(run('farm.amt'),355);
 assert.equal(run('S.tech[0].plow'),1);
 run('mill.hp=0;S.age[0]=3;grantCivilizationAgeResearch(0)');
 assert.equal(run('S.tech[0].crop??0'),0,'a dead Mill cannot grant the next upgrade');
 run("globalThis.newMill=addB(0,'mill',24,19,true)");
 assert.equal(run('S.tech[0].crop'),1);
 assert.equal(run('farm.amt'),530);
 assert.equal(run('farmFood(0)'),550);
 assert.equal(run('enemyFarm.amt'),175);
 assert.equal(run('JSON.stringify(S.res[0])'),stock);
 assert.equal(run("saveG(false,'frank_farms')"),true);
 assert.equal(run("loadG(false,'frank_farms')"),true);
 run('grantCivilizationAgeResearch(0)');
 assert.equal(run("S.nodes.find(n=>n.fm&&n.t===0).amt"),530);
});

test('Frankish berry gatherers, castle prices and allied Knight sight use shared live and projected rules',()=>{
 const run=uiGame();
 run(`S.civ=[0,1];S.age=[2,2];S.tech=[{},{}];S.el.fill(0);S.sel=[worker];S.ex.fill(1);
  globalThis.berry={k:'f',amt:100};globalThis.hunter={k:'f',an:1};globalThis.sheep={k:'f',an:1,herdable:1};
  globalThis.field={k:'f',fm:1};globalThis.shore={k:'f',shoreFish:1};
  globalThis.knight=addU(0,'knight',20,24);globalThis.allyKnight=addU(1,'knight',30,24)`);
 assert.equal(run('gm(worker,berry)'),1.15);
 for(const node of ['hunter','sheep','field','shore'])assert.equal(run('gm(worker,'+node+')'),1);
 assert.equal(run("gm({k:'vil',t:1},berry)"),1);
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('castle',0)"),{w:170,s:298});
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('castle',0,[0,1],S.tech,[3,2])"),{w:150,s:263});
 const option=world=>snapshot(run,"CK_GAME_COMMANDS.buildOptions("+world+",0).flat().find(o=>o.value==='castle').cost");
 assert.deepEqual(option('S'),{w:170,s:298});
 assert.deepEqual(option('{...S,civ:[1,0]}'),snapshot(run,'B.castle.cost'));
 assert.deepEqual(snapshot(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='castle').cost"),{w:170,s:298});
 assert.equal(run('unitSight(knight)-unitSight(allyKnight)'),2);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run('unitSight(knight)'),run('unitSight(allyKnight)'));
 assert.equal(run("unitSight(allyKnight,{...S,dip:createDiplomacy(2)})"),run('unitSight(allyKnight)-2'));
 assert.equal(run("unitSight({k:'scout',t:0})"),run("unitSight({k:'scout',t:1})"));
 run(`S.nodes=[];S.nd.fill(null);worker.x=18.5;worker.y=22.5;
  globalThis.liveBerry=addN('f',18,22,100);worker.o='g';worker.tg=liveBerry;worker.ct='f';worker.ret=0;worker.car=0;
  upU(worker,1)`);
 assert.ok(Math.abs(run('worker.car')-run('baseGatherRate(worker,liveBerry)')*1.15)<1e-8);
 run(`worker.x=17.5;worker.y=23.5;worker.o='i';worker.p=[];worker.tg=null;knight.x=16.5;knight.y=21.5;
  addU(0,'scout',21.5,28.5);S.res[0]={f:0,w:170,g:0,s:297};
  globalThis.buildCastle=()=>CK_GAME_COMMANDS.execute({type:'build',value:'castle',entities:[worker.netId],point:{x:18,y:24}},0,2)`);
 assert.equal(run('buildCastle()'),false,'one stone short');
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:0,w:170,g:0,s:297});
 run('S.res[0].s++');
 assert.equal(run('buildCastle()'),true,'host accepts the exact discounted price');
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:0,w:0,g:0,s:0});
});

test('Inca Settlements replace three economic buildings and supply ten population plus age advancement',()=>{
 const run=uiGame();
 run(`S.civ=[21,0];S.age=[0,0];S.tech=[{},{}];S.us=[worker];S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);S.sel=[worker];mode='play';worker.x=18.5;worker.y=22.5;
  globalThis.buildSettlement=kind=>CK_GAME_COMMANDS.execute({type:'build',value:kind,entities:[worker.netId],point:{x:17,y:23}},0,2)`);
 assert.equal(run('B.settlement.hp'),1000);
 assert.equal(run('B.settlement.s'),3);
 assert.equal(run('B.settlement.bt'),40);
 assert.equal(run('capOf(0)'),10);
 for(const kind of ['mill','mine','lumber']){
  assert.match(run("buildingUnlock('"+kind+"',0,S).reason"),/Settlement/);
  assert.equal(run("buildSettlement('"+kind+"')"),false);
 }
 assert.equal(run("okPlace(0,'settlement',17,23)"),true);
 assert.equal(run("civilizationBuildingAllowed('settlement',1)"),false);
 assert.equal(run("buildingUnlock('farm',0,S).pre"),'settlement');
 run('openMenu()');
 assert.equal(run("menu.items.some(i=>i.value==='settlement'&&!i.lk)"),true);
 assert.equal(run("menu.items.some(i=>['mill','mine','lumber'].includes(i.value))"),false);
 assert.deepEqual(snapshot(run,"CK_GAME_COMMANDS.buildOptions(S,0).flat().find(o=>o.value==='settlement').cost"),{w:125});
 assert.match(run("CK_GAME_COMMANDS.buildOptions({...S,civ:[0,0]},0).flat().find(o=>o.value==='settlement').locked"),/Only Incas/);
 assert.equal(run("technologyTreeModel(0,S).buildings.some(b=>b.id==='settlement'&&b.state==='available')"),true);
 run('S.res[0].w=124');
 assert.equal(run("buildSettlement('settlement')"),false);
 assert.equal(run('S.res[0].w'),124);
 run('S.res[0].w++');
 assert.equal(run("buildSettlement('settlement')"),true);
 assert.equal(run('S.res[0].w'),0);
 run('globalThis.settlement=worker.tg');
 assert.equal(run('capOf(0)'),10,'foundations provide no room');
 assert.equal(run('ageRequirements(0).ready'),false);
 run('worker.x=settlement.x-.5;worker.y=settlement.y+.5;upU(worker,B.settlement.bt+1)');
 assert.equal(run('settlement.done'),true);
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('buildingSight(settlement)'),6);
 assert.equal(run("combatArmor(settlement,'p')"),7);
 assert.equal(run('ageRequirements(0).ready'),true);
 assert.equal(run("buildingUnlock('farm',0,S).state"),'available');
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('S.age[0]'),1);
 for(const kind of ['w','g','s','f']){
  const before=run('S.res[0].'+kind);
  run("Object.assign(worker,{o:'g',ct:'"+kind+"',car:7,ret:1,dropKey:dropoffKey(settlement),tg:null});upU(worker,.1)");
  assert.equal(run('S.res[0].'+kind),before+7);
  assert.equal(run('worker.car'),0);
 }
 assert.equal(run("dropoffCompatible({t:1,ct:'w',sh:false},settlement)"),false);
 assert.equal(run("dropoffCompatible({t:0,ct:'f',sh:true},settlement)"),false);
 run("S.res[0]={f:10000,w:10000,g:10000,s:10000};S.age[0]=3");
 for(const key of ['coll','plow','crop','axe','saw','gmine','smine']){
  assert.equal(run("research(settlement,'"+key+"')"),true,key);
  run('upB(settlement,settlement.rs.t+1)');
  assert.equal(run('S.tech[0].'+key),1);
 }
 assert.equal(run("saveG(false,'inca_settlement')&&loadG(false,'inca_settlement')"),true);
 assert.equal(run('capOf(0)'),20);
 run("S.bs.find(b=>b.k==='settlement').hp=0");
 assert.equal(run('capOf(0)'),10);
 assert.equal(run("buildingUnlock('farm',0,S).state"),'locked');
});

test('Inca AI chooses Settlements instead of impossible resource camps',()=>{
 const run=game();
 run(`S.civ[1]=21;S.age[1]=0;S.t=0;diff=2;S.ai[1].cd=0;S.el.fill(0);
  addB(1,'tc',32,32,true);for(let i=0;i<12;i++)addU(1,'vil',29+i%4,36+Math.floor(i/4));
  globalThis.siteCalls=[];globalThis.originalNear=aiNear;
  aiNear=(workers,kind,resources,team)=>{if(team===1)siteCalls.push(kind)};
  aiTeam(1,1)`);
 assert.ok(run("siteCalls.includes('settlement')"));
 assert.equal(run("siteCalls.some(k=>['mill','lumber','mine'].includes(k))"),false);
 run('aiNear=originalNear');
});

test('Inca Champi are exclusive Barracks recruits with paid rank upgrades and live profiles',()=>{
 const run=game();
 run("S.civ=[21,0];S.age=[0,0];S.tech=[{},{}];globalThis.ch=addU(0,'champi',20.5,20.5);globalThis.target=addU(1,'vil',23.5,20.5)");
 assert.deepEqual(snapshot(run,"trOf(bar).filter(k=>['mil','eagle','eagleScout','legionary','champi'].includes(k))"),['champi']);
 assert.equal(run("trOf({k:'bar',t:1}).includes('champi')"),false);
 for(const key of ['man','longs','twohand','champ','eliteEagle'])assert.equal(run("rsOf(bar).includes('"+key+"')"),false);
 assert.equal(run("train(bar,'mil')"),false);
 assert.equal(run("train(bar,'eagle')"),false);
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'champi')"),{f:43,g:25});
 assert.equal(run("train(bar,'champi')"),true);
 assert.equal(run('bar.q[0].t'),42);
 run('bar.q=[];ch.hp-=7');
 const names=['Champi Scout','Champi Runner','Champi Warrior','Elite Champi Warrior'];
 const ranks=['champiRunner','champiWarrior','eliteChampi'];
 for(let tier=0;tier<=3;tier++){
  if(tier){
   const k=ranks[tier-1];
   assert.equal(run("research(bar,'"+k+"')"),false,'rank requires next age');
   run('S.age[0]='+tier);
   assert.equal(run("research(bar,'"+k+"')"),true);
   assert.equal(run('champiTier(0)'),tier-1,'paid research not completed yet');
   run('upB(bar,bar.rs.t+1)');
  }
  const hp=[35,40,55,65][tier];
  assert.equal(run('unitName(ch.k,0)'),names[tier]);
  assert.equal(run('mhp(ch)'),hp);
  assert.equal(run('ch.hp'),hp-7);
  assert.equal(run('unitTrainingWork(ch.k,0)'),[42,34,26,21][tier]);
  assert.equal(run('unitSpeed(ch)'),[1,1.1,1.1,1.1][tier]);
  assert.equal(run('unitSight(ch)'),[5,5,6,6][tier]);
  assert.equal(run("combatArmor(ch,'p')"),[2,2,3,4][tier]);
  assert.equal(run("(()=>{target.hp=500;dmgT(ch,target);return 500-target.hp})()"),[3,5,9,11][tier]);
 }
 run('S.tech[0].ut21p=1');
 assert.equal(run("combatArmor(ch,'p')"),5);
 assert.equal(run("combatArmor(ch,'m')"),1);
 assert.equal(run("saveG(false,'champi_ranks')&&loadG(false,'champi_ranks')"),true);
 assert.equal(run("unitName('champi',0)"),names[3]);
});

test('Champi can build and repair only an owned Outpost through solo and host orders',()=>{
 const run=uiGame();
 run(`S.civ=[21,0];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[tc];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);
  globalThis.ch=addU(0,'champi',18.5,22.5);S.sel=[ch];mode='play';
  globalThis.build=kind=>CK_GAME_COMMANDS.execute({type:'build',value:kind,entities:[ch.netId],point:{x:18,y:23}},0,2)`);
 run('openMenu()');
 assert.equal(run("menu.items.some(i=>i.value==='outpost'&&!i.lk)"),true);
 assert.equal(run("menu.items.some(i=>i.l==='Attack Move')"),true);
 assert.equal(run("CK_GAME_COMMANDS.unitOptions(S,0,ch).some(o=>o.value==='outpost'&&!o.locked)"),true);
 assert.equal(run("selectedBuilders('house').length"),0);
 assert.equal(run("build('house')"),false);
 const cost=snapshot(run,"civilizationBuildingCost('outpost',0)");
 const initial=snapshot(run,'S.res[0]');
 assert.equal(run("build('outpost')"),true);
 assert.equal(run('S.res[0].w'),initial.w-cost.w);
 assert.equal(run('S.res[0].s'),initial.s-cost.s);
 run('globalThis.outpost=ch.tg;ch.x=outpost.x-.5;ch.y=outpost.y+.5;upU(ch,29)');
 assert.equal(run('outpost.done'),false);
 run('upU(ch,1.1)');
 assert.equal(run('outpost.done'),true);
 run('outpost.hp-=20;ch.o="b";ch.tg=outpost;upU(ch,1)');
 assert.ok(run('outpost.hp')>run('outpost.mh-20'));
 run('globalThis.other=addB(1,"outpost",21,23,true);other.hp-=20;ch.tg=other;ch.o="b";upU(ch,1)');
 assert.equal(run('ch.o'),'i');
 run('S.civ[0]=0');
 assert.equal(run("CK_GAME_COMMANDS.unitOptions(S,0,ch).some(o=>o.value==='outpost')"),false);
});

test('standard Inca opening receives exactly one Champi scout',()=>{
 const run=game();
 run('civ=21;startAge=0;startArmy=0;gameMode=0;cmp=null;seedOv=88231;start()');
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='champi').length"),1);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='scout').length"),0);
});

test('Inca AI actually purchases Champi and values available rank research',()=>{
 const run=game();
 run(`S.civ=[0,21];S.age=[1,1];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiBar=addB(1,'bar',14,8,true);
  globalThis.aiCh=addU(1,'champi',20.5,20.5);globalThis.aiVil=addU(1,'vil',12.5,13.5);
  S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.composition={humanCav:0,humanRanged:5,humanSiege:0,humanInf:0};
  globalThis.aiContext={my:[aiCh,aiVil],vil:[aiVil],arm:[aiCh],bl:[aiTC,aiBar],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition,relicHunt:false};
  aiPlanMilitaryTraining(1,aiContext)`);
 assert.equal(run("aiBar.q[0].k"),'champi');
 assert.equal(run("aiBar.q[0].t"),42);
 run("aiBar.q=[];aiPlanResearch(1,aiContext)");
 assert.equal(run('aiBar.rs.k'),'champiRunner');
 run('upB(aiBar,aiBar.rs.t+1)');
 assert.equal(run('champiTier(1)'),1);
 assert.equal(run('unitTrainingWork("champi",1)'),34);
});

test('Aztecs and Mayans begin with an Eagle Scout and pay for rank progression',()=>{
 const run=game();
 for(const id of [19,20]){
  run('civ='+id+';startAge=0;startArmy=0;gameMode=0;cmp=null;seedOv=88231;start()');
  assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='eagleScout').length"),1);
  assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='scout').length"),0);
 }
 run(`S.civ=[20,0];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',8,8,true);
  globalThis.bar=addB(0,'bar',14,8,true);globalThis.otherBar=addB(0,'bar',20,8,true);
  globalThis.castle=addB(0,'castle',27,8,true);globalThis.e=addU(0,'eagleScout',18.5,20.5);e.hp-=7;
  globalThis.target=addU(1,'vil',21.5,20.5)`);
 assert.equal(run("trOf(bar).includes('eagleScout')"),true);
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions(S,0,bar).find(o=>o.value==='eagleScout').locked.length>0"),true);
 assert.equal(run("train(bar,'eagleScout')"),false);
 assert.equal(run("train(bar,'eagle')"),false);
 assert.equal(run("mhp(e)"),50);
 assert.equal(run("unitSpeed(e)"),1.1);
 assert.equal(run("unitSight(e)"),5);
 assert.equal(run("combatArmor(e,'p')"),2);
 assert.equal(run("(()=>{target.hp=500;dmgT(e,target);return 500-target.hp})()"),4);
 run('S.age[0]=1');
 assert.equal(run("train(otherBar,'eagleScout')"),true);
 assert.equal(run("otherBar.q[0].t"),46);
 assert.equal(run("research(bar,'eagleWarrior')"),false);
 run('S.age[0]=2');
 const resources=snapshot(run,'S.res[0]');
 assert.equal(run("research(bar,'eagleWarrior')"),true);
 assert.equal(run('S.res[0].f'),resources.f-200);
 assert.equal(run('S.res[0].g'),resources.g-200);
 assert.equal(run('e.k'),'eagleScout');
 assert.equal(run("train(bar,'eagle')"),false);
 run('upB(bar,51)');
 assert.equal(run('e.k'),'eagle');
 assert.equal(run('e.hp'),48);
 assert.equal(run('mhp(e)'),55);
 assert.equal(run('unitSpeed(e)'),1.15);
 assert.equal(run('otherBar.q[0].k'),'eagle');
 assert.equal(run('otherBar.q[0].t'),46,'paid work preserved through rank change');
 assert.equal(run("trOf(bar).includes('eagleScout')"),false);
 assert.equal(run("trOf(bar).includes('eagle')"),true);
 assert.equal(run("research(bar,'eliteEagle')"),false);
 run('S.age[0]=3');
 assert.equal(run("research(bar,'eliteEagle')"),true);
 run('upB(bar,51)');
 assert.equal(run('e.hp'),53);
 assert.equal(run('mhp(e)'),60);
 assert.equal(run('unitSpeed(e)'),1.3);
 assert.equal(run("combatArmor(e,'p')"),4);
 assert.equal(run('unitTrainingWork(e.k,0)'),20);
 assert.equal(run("(()=>{target.hp=500;dmgT(e,target);return 500-target.hp})()"),9);
 assert.equal(run("research(castle,'ut20p')"),true);
 run('upB(castle,71)');
 assert.equal(run('mhp(e)'),100);
 assert.equal(run('e.hp'),93);
 assert.equal(run("saveG(false,'eagle_rank')&&loadG(false,'eagle_rank')"),true);
 assert.equal(run("unitName('eagle',0)"),'Elite Eagle Warrior');
 assert.equal(run("trOf({k:'bar',t:1}).includes('eagleScout')"),false);
});

test('legacy Castle-age Mayan saves preserve unlocked Eagles and El Dorado without duplicate grants',()=>{
 const run=game();
 run("S.civ=[20,0];S.age=[3,3];S.tech=[{ut20p:1,hpb:{eagle:40}},{}];globalThis.legacyEagle=addU(0,'eagle',19.5,20.5);legacyEagle.hp-=9");
 assert.equal(run("saveG(false,'legacy_eagle')"),true);
 run(`const legacy=JSON.parse(localStorage.getItem('legacy_eagle'));delete legacy.eagleRankProgression;
  localStorage.setItem('legacy_eagle',JSON.stringify(legacy))`);
 assert.equal(run("loadG(false,'legacy_eagle')"),true);
 assert.equal(run('S.tech[0].eagleWarrior'),1);
 assert.equal(run("mhp({k:'eagleScout',t:0})"),90);
 assert.equal(run("S.us.find(u=>u.k==='eagle').hp"),86);
 assert.equal(run("trOf({k:'bar',t:0}).includes('eagle')"),true);
 assert.equal(run("saveG(false,'legacy_eagle2')&&loadG(false,'legacy_eagle2')"),true);
 assert.equal(run("mhp({k:'eagleScout',t:0})"),90);
 assert.equal(run("S.us.find(u=>u.k==='eagle').hp"),86);
 run("S.tech[0]={};S.age[0]=2");
 assert.equal(run("saveG(false,'new_unpaid_eagle')&&loadG(false,'new_unpaid_eagle')"),true);
 assert.equal(run("trOf({k:'bar',t:0}).includes('eagleScout')"),true,'current saves still require research');
});

test('Aztec AI buys Eagle Scouts then chooses paid Warrior research',()=>{
 const run=game();
 run(`S.civ=[0,19];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiBar=addB(1,'bar',14,8,true);
  globalThis.aiScout=addU(1,'eagleScout',20.5,20.5);globalThis.aiVil=addU(1,'vil',12.5,13.5);
  S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.composition={humanCav:0,humanRanged:5,humanSiege:0,humanInf:0};
  globalThis.aiContext={my:[aiScout,aiVil],vil:[aiVil],arm:[aiScout],bl:[aiTC,aiBar],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition,relicHunt:false};
  aiPlanMilitaryTraining(1,aiContext)`);
 assert.equal(run('aiBar.q[0].k'),'eagleScout');
 run('aiBar.q=[];aiPlanResearch(1,aiContext)');
 assert.equal(run('aiBar.rs.k'),'eagleWarrior');
 run('upB(aiBar,aiBar.rs.t+1)');
 assert.equal(run('aiScout.k'),'eagle');
 assert.equal(run("trOf(aiBar).includes('eagle')"),true);
});

test('Mapuche are a selectable civilization with their actual South American production access',()=>{
 const run=uiGame();
 run("civ=45;startAge=0;startArmy=0;gameMode=0;cmp=null;seedOv=88232;start()");
 assert.equal(run("S.civ[0]"),45);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='champi').length"),1);
 run(`S.civ=[45,21];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);
  S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.bar=addB(0,'bar',18,9,true);
  globalThis.worker=addU(0,'vil',18.5,21.5);S.sel=[worker];mode='play'`);
 assert.equal(run("civilizationBuildingAllowed('stable',0)"),false);
 for(const kind of ['mill','mine','lumber'])assert.equal(run("civilizationBuildingAllowed('"+kind+"',0)"),false);
 assert.equal(run("civilizationBuildingAllowed('settlement',0)"),true);
 assert.equal(run("buildingUnlock('market',0,S).pre"),'settlement');
 assert.deepEqual(snapshot(run,"trOf(bar).filter(k=>['champi','eagle','eagleScout','mil','legionary'].includes(k))"),['champi']);
 run('openMenu()');
 assert.equal(run("menu.items.some(i=>i.value==='settlement'&&!i.lk)"),true);
 assert.equal(run("menu.items.some(i=>i.value==='stable')"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'build',value:'settlement',entities:[worker.netId],point:{x:17,y:22}},0,2)"),true);
 run('globalThis.settlement=worker.tg;worker.x=settlement.x-.5;worker.y=settlement.y+.5;upU(worker,41)');
 assert.equal(run('settlement.done'),true);
 assert.equal(run('capOf(0)'),15);
 assert.equal(run('ageRequirements(0).ready'),true);
 assert.deepEqual(snapshot(run,'trOf(settlement)'),['spear','skirm']);
 assert.deepEqual(snapshot(run,"trOf({k:'settlement',t:1})"),[]);
 assert.equal(run("rsOf(settlement).includes('pike')"),true);
 assert.equal(run("rsOf({k:'settlement',t:1}).includes('pike')"),false);
 run('S.age[0]=1');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',value:'spear',entities:[settlement.netId]},0,2)"),true);
 run('globalThis.range=addB(0,"rng",35,15,true);globalThis.castle=addB(0,"castle",38,22,true);S.age[0]=2');
 assert.ok(run("trOf(range).includes('slinger')&&trOf(range).includes('bolas')"));
 assert.ok(run("trOf(castle).includes('kona')&&!trOf(castle).includes('knight')"));
 assert.equal(run("trOf({k:'rng',t:1}).includes('bolas')"),false);
 assert.equal(run("trOf({k:'castle',t:1}).includes('kona')"),false);
 assert.equal(run("rsOf(range).includes('eliteBolas')"),true);
 assert.equal(run("rsOf(castle).includes('eliteKona')"),true);
});

test('Mapuche deposit tracked berry food, scale infantry HP and share counter sight',()=>{
 const run=uiGame();
 run(`S.civ=[45,0];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.settlement=addB(0,'settlement',19,20,true);
  globalThis.worker=addU(0,'vil',18.5,20.5);globalThis.berry=addN('f',17,20,200);
  worker.o='g';worker.ct='f';worker.tg=berry;worker.ret=0;worker.car=0;upU(worker,1)`);
 assert.ok(run('worker.mapucheBerryCarry')>0);
 const cargo=run('worker.car'),before=run('S.res[0].f');
 run('worker.x=settlement.x-.5;worker.y=settlement.y+.5;worker.ret=1;worker.dropKey=dropoffKey(settlement);upU(worker,.1)');
 assert.ok(Math.abs(run('S.res[0].f')-before-cargo*1.25)<1e-8);
 assert.equal(run('worker.mapucheBerryCarry'),0);
 run("globalThis.soldier=addU(0,'champi',24,24);soldier.hp-=7;globalThis.sh=addU(0,'skirm',25,24);globalThis.sl=addU(0,'slinger',26,24);globalThis.m=addU(0,'kona',28,24);globalThis.foreign=addU(1,'spear',30,24)");
 const initial=run('mhp(soldier)'),skirm=run('mhp(sh)'),sling=run('mhp(sl)'),mounted=run('mhp(m)');
 assert.equal(run("unitSight(foreign)"),run("unitSight({k:'spear',t:0})")-2);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(run("unitSight(foreign)"),run("unitSight({k:'spear',t:0})"));
 run("setDiplomacy(0,1,'enemy')");
 for(let age=1;age<=3;age++){
  run("tc.rs={k:'age',t:.1};upB(tc,1)");
  assert.equal(run('S.age[0]'),age);
  assert.equal(run('mhp(soldier)'),initial+age*5);
  assert.equal(run('soldier.hp'),initial-7+age*5);
  assert.equal(run('mhp(sh)'),skirm+age*5);
  assert.equal(run('mhp(sl)'),sling+age*5);
  assert.equal(run('mhp(m)'),mounted);
 }
});

test('Mapuche Kona, Bolas, paid Elite ranks and mounted reward behave in live combat',()=>{
 const run=uiGame();
 run(`S.civ=[45,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
  S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.castle=addB(0,'castle',18,9,true);globalThis.range=addB(0,'rng',25,9,true);
  globalThis.k=addU(0,'kona',20,20);globalThis.b=addU(0,'bolas',25,20);globalThis.target=addU(1,'mil',27,20);globalThis.secondary=addU(1,'mil',28.1,20);k.hp-=7;b.hp-=7`);
 assert.equal(run('mhp(k)'),125);
 assert.equal(run('unitSpeed(k)'),1.55);
 assert.equal(run("combatArmor(k,'p')"),3);
 assert.equal(run('mhp(b)'),55);
 assert.equal(run('attackRange(b)'),4);
 const full=run("(()=>{target.hp=mhp(target);const h=target.hp;dmgT(k,target);return h-target.hp})()");
 const wounded=run("(()=>{target.hp=20;const h=target.hp;dmgT(k,target);return h-target.hp})()");
 assert.ok(wounded>full);
 run('target.hp=1;globalThis.gold=S.res[0].g;dmgT(k,target);dmgT(k,target)');
 assert.equal(run('S.res[0].g-gold'),3);
 run("globalThis.eco=addU(1,'vil',21,20);eco.hp=1;dmgT(k,eco)");
 assert.equal(run('S.res[0].g-gold'),3,'civilian kill yields no bounty');
 assert.equal(run("research(castle,'eliteKona')"),true);
 run('upB(castle,46)');
 assert.equal(run('mhp(k)'),145);
 assert.equal(run('k.hp'),138);
 assert.equal(run("combatArmor(k,'p')"),5);
 assert.equal(run("unitName('kona',0)"),'Elite Kona');
 assert.equal(run("research(range,'eliteBolas')"),true);
 run('upB(range,46)');
 assert.equal(run('mhp(b)'),65);
 assert.equal(run('b.hp'),58);
 assert.equal(run('attackRange(b)'),5);
 assert.equal(run('unitSpeed(b)'),1.5);
 assert.equal(run('unitTrainingWork(b.k,0)'),28);
 assert.equal(run("unitName('bolas',0)"),'Elite Bolas Rider');
 // Confirm research then one deterministic charged shot and pass-through. Save
 // before impact so the projectile markers and slow timing must survive reload.
 assert.equal(run("research(castle,'ut45')"),true);
 run('upB(castle,41)');
 assert.equal(run('S.tech[0].ut45'),1);
 run("S.us=S.us.filter(u=>u.hp>0);S.r=mk(123);globalThis.target=addU(1,'mil',27,20);secondary.hp=500;target.hp=500;launchProjectile(b,target);S.pj[0].tx=target.x;S.pj[0].ty=target.y");
 assert.equal(run("S.pj[0].a.bolasSlow"),true);
 assert.equal(run("S.pj[0].a.malon"),true);
 assert.equal(run("saveG(false,'mapuche_shot')&&loadG(false,'mapuche_shot')"),true);
 run("globalThis.b=S.us.find(u=>u.k==='bolas');globalThis.target=S.us.find(u=>u.t===1&&u.x===27&&u.hp>0);globalThis.secondary=S.us.find(u=>u.t===1&&u.x===28.1);pjs(1)");
 assert.ok(run('target.hp')<500);
 assert.ok(run('secondary.hp')<500);
 assert.ok(run('target.bolasSlowedUntil')>run('S.t'));
 assert.ok(run('unitSpeed(target)')<run('U.mil.sp'));
 assert.equal(run("saveG(false,'mapuche_slow')&&loadG(false,'mapuche_slow')"),true);
 run("globalThis.b=S.us.find(u=>u.k==='bolas');globalThis.target=S.us.find(u=>u.t===1&&u.x===27&&u.hp>0)");
 assert.ok(run('unitSpeed(target)')<run('U.mil.sp'));
 run('launchProjectile(b,target)');
 assert.equal(run('S.pj.at(-1).a.bolasSlow'),undefined);
 run('S.t+=4');
 assert.equal(run('unitSpeed(target)'),run('U.mil.sp'));
 run('S.t+=30;launchProjectile(b,target)');
 assert.equal(run('S.pj.at(-1).a.bolasSlow'),true);
});

test('Butalmapu applies once to live allies and enemy Castle markers expose coordinates only',()=>{
 const run=uiGame();
 run("S.civ=[45,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.vs.fill(0);globalThis.castle=addB(0,'castle',18,9,true);globalThis.enemy=addB(1,'castle',35,25,true)");
 assert.deepEqual(snapshot(run,'revealedEnemyCastles(S,0,S.vs,W)'),[{x:37,y:27}]);
 assert.deepEqual(snapshot(run,'revealedEnemyCastles(S,1,S.vs,W)'),[]);
 const own=snapshot(run,"unitTrainingCost(0,'kona')"),ally=snapshot(run,"unitTrainingCost(1,'axe')");
 assert.equal(run("research(castle,'ut45p')"),true);
 run('upB(castle,46)');
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'kona')"),Object.fromEntries(Object.entries(own).map(([r,n])=>[r,Math.round(n*.85)])));
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'axe')"),ally);
 run("setDiplomacy(0,1,'ally')");
 assert.deepEqual(snapshot(run,"revealedEnemyCastles(S,0,S.vs,W)"),[]);
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'axe')"),Object.fromEntries(Object.entries(ally).map(([r,n])=>[r,Math.round(n*.85)])));
 run("setDiplomacy(0,1,'enemy')");
 assert.deepEqual(snapshot(run,"unitTrainingCost(1,'axe')"),ally);
});

test('Mapuche AI buys its distinct castle and ranged cavalry in response to enemy composition',()=>{
 const run=game();
 run(`S.civ=[0,45];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
 S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiRange=addB(1,'rng',14,8,true);globalThis.aiCastle=addB(1,'castle',20,8,true);
 globalThis.v=addU(1,'vil',12,14);globalThis.aiContext={my:[v],vil:[v],arm:[],bl:[aiTC,aiRange,aiCastle],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:5,humanRanged:0,humanSiege:6,humanInf:0},relicHunt:false};
 aiPlanMilitaryTraining(1,aiContext)`);
 assert.equal(run('aiRange.q[0].k'),'bolas');
 assert.equal(run('aiCastle.q[0].k'),'kona');
 run("upB(aiRange,40);upB(aiCastle,20);S.age[1]=3;aiContext.arm=S.us.filter(u=>u.t===1&&['kona','bolas'].includes(u.k));aiContext.my=S.us.filter(u=>u.t===1)");
 assert.equal(run("aiContext.arm.length"),2);
 assert.ok(run("aiTechnologyPriority('eliteBolas',{...aiContext,civId:45,humanCav:5,humanRanged:0,humanInf:0,humanSiege:0})")>0);
});

test('Catapult Galleon is offered in solo wheel and actual host orders before Chemistry',()=>{
 const run=uiGame();
 run(`S.civ=[45,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(1);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);
 S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',8,8,true);globalThis.dock=addB(0,'dock',18,12,true);S.sel=[dock];mode='play';openMenu()`);
 assert.equal(run("menu.items.some(i=>i.value==='catapultGalleon'&&!i.lk)"),true);
 assert.equal(run("menu.items.some(i=>i.value==='cgal'||i.value==='eliteCgal')"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',value:'cgal',entities:[dock.netId]},0,2)"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',value:'catapultGalleon',entities:[dock.netId]},0,2)"),true);
 assert.deepEqual(snapshot(run,"dock.q[0].paidCost"),{w:225,g:100});
 run('upB(dock,56);globalThis.ship=S.us.find(u=>u.k==="catapultGalleon"&&u.t===0);S.sel=[ship]');
 assert.equal(run("CK_GAME_COMMANDS.unitOptions(S,0,ship).some(o=>o.type==='attack-ground'&&!o.locked)"),true);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'attack-ground',entities:[ship.netId],point:{x:ship.x+6,y:ship.y}},0,2)"),true);
});

test('Muisca are playable with source South American buildings, two unique lines and naval eligibility',()=>{
 const run=uiGame();
 run("civ=46;startAge=0;startArmy=0;gameMode=0;cmp=null;seedOv=88233;start()");
 assert.equal(run('S.civ[0]'),46);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='champi').length"),1);
 run(`S.civ=[46,45];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);
 S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.bar=addB(0,'bar',18,9,true);globalThis.worker=addU(0,'vil',18.5,21.5);S.sel=[worker];mode='play';openMenu()`);
 assert.equal(run("civilizationBuildingAllowed('stable',0)"),false);
 assert.equal(run("civilizationBuildingAllowed('mill',0)"),false);
 assert.equal(run("civilizationBuildingAllowed('settlement',0)"),true);
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('settlement',0)"),{w:83});
 assert.deepEqual(snapshot(run,"civilizationBuildingCost('settlement',1)"),{w:125});
 assert.ok(run("menu.items.some(i=>i.value==='settlement'&&!i.lk&&i.c.w===83)"));
 const before=run('S.res[0].w');
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'build',value:'settlement',entities:[worker.netId],point:{x:17,y:22}},0,2)"),true);
 assert.equal(run('S.res[0].w'),before-83);
 run('globalThis.settlement=worker.tg;worker.x=settlement.x-.5;worker.y=settlement.y+.5;upU(worker,41)');
 assert.equal(run('capOf(0)'),15);
 assert.deepEqual(snapshot(run,'trOf(settlement)'),[]);
 assert.deepEqual(snapshot(run,"trOf({k:'settlement',t:1})"),['spear','skirm']);
 assert.equal(run("trOf(bar).includes('champi')&&!trOf(bar).includes('mil')"),true);
 run("S.age[0]=2;globalThis.castle=addB(0,'castle',25,21,true);globalThis.monastery=addB(0,'monastery',35,21,true);globalThis.range=addB(0,'rng',44,21,true);globalThis.siege=addB(0,'siege',50,21,true)");
 assert.equal(run("trOf(castle).includes('guecha')"),true);
 assert.equal(run("trOf(bar).includes('templeGuard')&&trOf(monastery).includes('templeGuard')"),true);
 assert.equal(run("trOf({k:'bar',t:1}).includes('templeGuard')"),false);
 assert.equal(run("rsOf(bar).includes('eliteTempleGuard')&&rsOf(monastery).includes('eliteTempleGuard')"),true);
 assert.equal(run("trOf(range).includes('slinger')&&!trOf(range).includes('hcan')"),true);
 assert.equal(run("trOf(siege).includes('bomb')"),false);
 assert.equal(run("trOf({k:'dock',t:0}).includes('hulk')&&trOf({k:'dock',t:0}).includes('catapultGalleon')"),true);
 assert.equal(run("rsOf({k:'univ',t:0}).includes('dryDock')&&!rsOf({k:'univ',t:0}).includes('heatedShot')"),true);
});

test('Muisca age gold, age armor, free market technology, faith and settlement healing are live',()=>{
 const run=uiGame();
 run(`S.civ=[46,0];S.age=[0,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
 S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.tc=addB(0,'tc',9,9,true);globalThis.settlement=addB(0,'settlement',20,20,true);
 globalThis.ch=addU(0,'champi',22,22);globalThis.sk=addU(0,'skirm',23,22);globalThis.temple=addU(0,'templeGuard',24,22);
 globalThis.enemy=addU(1,'mil',22,24);globalThis.monk=addU(0,'mon',30,30);ch.hp-=10;enemy.hp-=10;monk.st=4;monk.faith=0`);
 assert.equal(run('ageRequirements(0).ready'),true);
 assert.equal(run("research(tc,'age')"),true);
 run('upB(tc,AG[1].t+1)');
 assert.equal(run('S.age[0]'),1);
 assert.equal(run("combatArmor(ch,'m')"),1);
 assert.equal(run("combatArmor(sk,'m')"),1);
 assert.equal(run("combatArmor(temple,'m')"),1);
 assert.equal(run('ageAdvanceOffer(0).cost.g'),run('AG[2].cost.g/2'));
 assert.equal(run('ageAdvanceOffer(1,{...S,age:[1,1]}).cost.g'),run('AG[2].cost.g'));
 run('globalThis.old=ch.hp;globalThis.foreignHP=enemy.hp;upB(settlement,1)');
 assert.ok(run('ch.hp')>run('old'));
 assert.equal(run('enemy.hp'),run('foreignHP'));
 run('upU(monk,1)');
 assert.ok(Math.abs(run('monk.faith')-2.4)<1e-9);
 run("tc.rs={k:'age',t:.1};upB(tc,1)");
 assert.equal(run('S.tech[0].caravan'),1);
 assert.equal(run("combatArmor(ch,'m')"),2);
 assert.equal(run('ageAdvanceOffer(0).cost.g'),run('AG[3].cost.g/2'));
 run("tc.rs={k:'age',t:.1};upB(tc,1)");
 assert.equal(run('S.tech[0].guilds'),1);
 assert.equal(run("combatArmor(sk,'m')"),3);
 assert.equal(run("combatArmor(temple,'m')"),1);
 assert.equal(run("combatArmor(ch,'p')"),2);
});

test('Muisca team natural gold depletion and paid Herbalism/Huaracas use shared live rules',()=>{
 const run=uiGame();
 run(`S.civ=[46,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
 globalThis.castle=addB(0,'castle',9,9,true);globalThis.range=addB(0,'rng',18,9,true);globalThis.mine=addB(1,'mine',24,20,true);
 globalThis.w=addU(1,'vil',22.5,20.5);globalThis.gold=addN('g',22,20,200);w.o='g';w.tg=gold;w.ct='g';w.car=0;w.ret=0;
 setDiplomacy(0,1,'ally');upU(w,1)`);
 assert.ok(run('w.car')>0);
 assert.ok(Math.abs(run('w.car/(200-gold.amt)')-1.15)<1e-6);
 run("setDiplomacy(0,1,'enemy');gold.amt=200;w.car=0;upU(w,1)");
 assert.ok(Math.abs(run('w.car/(200-gold.amt)')-1)<1e-6);
 run("globalThis.arc=addU(0,'arc',30,30);globalThis.ch=addU(0,'champi',31,30);globalThis.sl=addU(0,'slinger',32,30)");
 const a=run('unitSpeed(arc)'),ch=run('unitSpeed(ch)'),r=run('attackRange(sl)'),t=run("trainRate(range,'slinger')");
 assert.equal(run("research(castle,'ut46')"),true);
 run('upB(castle,41)');
 assert.ok(Math.abs(run('unitSpeed(arc)')-a*1.15)<1e-8);
 assert.ok(Math.abs(run('unitSpeed(ch)')-ch*1.15)<1e-8);
 assert.equal(run("research(castle,'ut46p')"),true);
 run('upB(castle,46)');
 assert.equal(run('attackRange(sl)'),r+1);
 assert.equal(run("trainRate(range,'slinger')"),t*1.5);
});

test('Muisca unique units preserve paid ranks and enact bounded death-heal and sustained combat',()=>{
 const run=uiGame();
 run(`S.civ=[46,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
 globalThis.castle=addB(0,'castle',9,9,true);globalThis.bar=addB(0,'bar',18,9,true);globalThis.monastery=addB(0,'monastery',28,9,true);
 globalThis.guard=addU(0,'templeGuard',20,20);globalThis.guecha=addU(0,'guecha',22,20);globalThis.doomed=addU(0,'guecha',23,20);
 globalThis.away=addU(0,'guecha',30,30);globalThis.enemyUnit=addU(1,'mil',21,20);guard.hp-=7;guecha.hp-=20;away.hp-=20;enemyUnit.hp=500`);
 const reload=run('attackReload(guard)');
 assert.equal(reload,2);
 run('dmgT(guard,enemyUnit);S.t+=1;dmgT(guard,enemyUnit)');
 assert.ok(run('attackReload(guard)')<reload);
 assert.equal(run('guard.templeStacks'),2);
 run('S.t+=1;dmgT(guard,enemyUnit);S.t+=1;dmgT(guard,enemyUnit);S.t+=1;dmgT(guard,enemyUnit)');
 assert.equal(run('guard.templeStacks'),4);
 assert.ok(Math.abs(run('attackReload(guard)')-reload/1.4)<1e-8);
 run('S.t+=5');
 assert.equal(run('attackReload(guard)'),reload);
 const near=run('guecha.hp'),far=run('away.hp');
 run('doomed.hp=1;dmgT(enemyUnit,doomed)');
 assert.equal(run('guecha.hp'),near+15);
 assert.equal(run('away.hp'),far);
 run('S.us=S.us.filter(u=>u.hp>0)');
 assert.equal(run("research(monastery,'eliteTempleGuard')"),true);
 assert.equal(run("research(bar,'eliteTempleGuard')"),false);
 run('upB(monastery,61)');
 assert.equal(run('mhp(guard)'),115);
 assert.equal(run('guard.hp'),108);
 assert.equal(run("unitName('templeGuard',0)"),'Elite Temple Guard');
 assert.equal(run("combatArmor(guard,'m')"),2);
 assert.equal(run('unitTrainingWork(guard.k,0)'),24);
 assert.equal(run("research(castle,'eliteGuecha')"),true);
 run('upB(castle,46)');
 assert.equal(run('mhp(guecha)'),60);
 assert.equal(run("unitName('guecha',0)"),'Elite Guecha Warrior');
 assert.equal(run('attackRange(guecha)'),4);
 assert.equal(run("combatArmor(guecha,'p')"),5);
 run('dmgT(guard,enemyUnit)');
 assert.equal(run('guard.templeStacks'),1);
 assert.equal(run("saveG(false,'muisca_combat')&&loadG(false,'muisca_combat')"),true);
 run("globalThis.guard=S.us.find(u=>u.k==='templeGuard')");
 assert.equal(run('guard.templeStacks'),1);
 assert.ok(run('attackReload(guard)')<2);
});

test('Muisca AI recruits Temple Guards and Guecha Warriors against appropriate enemies',()=>{
 const run=game();
 run(`S.civ=[0,46];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);
 S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiBar=addB(1,'bar',14,8,true);globalThis.aiCastle=addB(1,'castle',20,8,true);
 globalThis.v=addU(1,'vil',12,14);globalThis.aiContext={my:[v],vil:[v],arm:[],bl:[aiTC,aiBar,aiCastle],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:6,humanRanged:5,humanSiege:0,humanInf:0},relicHunt:false};
 aiPlanMilitaryTraining(1,aiContext)`);
 assert.equal(run('aiBar.q[0].k'),'templeGuard');
 assert.equal(run('aiCastle.q[0].k'),'guecha');
});

test('Muisca settlement healing timer survives save and only heals live owned units',()=>{
 const run=game();
 run("S.civ=[46,0];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);globalThis.settlement=addB(0,'settlement',20,20,true);globalThis.s=addU(0,'champi',21,21);s.hp-=10;upB(settlement,.4)");
 const hp=run('s.hp');
 assert.equal(run('settlement.muiscaHealClock'),.4);
 assert.equal(run("saveG(false,'muisca_pulse')&&loadG(false,'muisca_pulse')"),true);
 run("globalThis.s=S.us.find(u=>u.t===0&&u.k==='champi');globalThis.settlement=S.bs.find(b=>b.k==='settlement');upB(settlement,.6)");
 assert.equal(run('s.hp'),hp+1.5);
 assert.ok(run('settlement.muiscaHealClock')<1e-9);
});

test('Tupi source roster, starting stock, technology and allied housing are available',()=>{
 const run=uiGame();
 run("civ=47;startAge=0;startRes=0;startArmy=0;gameMode=0;cmp=null;seedOv=88233;start()");
 assert.equal(run('S.civ[0]'),47);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='champi').length"),1);
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:225,w:225,g:125,s:125});
 run("S.civ=[47,45];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.bar=addB(0,'bar',9,9,true);globalThis.range=addB(0,'rng',18,9,true);globalThis.castle=addB(0,'castle',28,9,true);globalThis.tower=addB(0,'tower',36,9,true);globalThis.settlement=addB(0,'settlement',45,9,true)");
 assert.equal(run("civilizationBuildingAllowed('stable',0)"),false);
 assert.equal(run("trOf(bar).includes('ibirapema')&&!trOf(bar).includes('mil')&&trOf(range).includes('slinger')&&trOf(castle).includes('blackwood')"),true);
 assert.equal(run("rsOf(bar).includes('eliteIbirapema')"),true);
 assert.deepEqual(snapshot(run,"researchCost(bar,'eliteIbirapema')"),{f:500,g:600});
 assert.deepEqual(snapshot(run,"researchCost(castle,'eliteBlackwood')"),{f:600,g:500});
 assert.equal(run('capOf(0)'),35);
 run("globalThis.worker=addU(0,'vil',47,15);globalThis.soldier=addU(0,'champi',46,15);globalThis.enemy=addU(1,'vil',48,15)");
 assert.equal(run('civilizationGarrisonCapacity(settlement)'),5);
 assert.equal(run('buildingGarrisonAccepts(settlement,worker)&&!buildingGarrisonAccepts(settlement,soldier)&&!buildingGarrisonAccepts(settlement,enemy)'),true);
 assert.equal(run("rsOf({k:'univ',t:0}).includes('dryDock')&&rsOf({k:'univ',t:0}).includes('heatedShot')"),true);
});

test('Tupi Blackwood training reserves a whole pair for one price and death refunds each half',()=>{
 const run=uiGame();
 run("civ=47;startAge=2;gameMode=0;cmp=null;seedOv=88123;start();S.civ=[47,45];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.res[0]={f:10000,w:10000,g:10000,s:10000};globalThis.castle=addB(0,'castle',28,9,true)");
 assert.equal(run("train(castle,'blackwood')"),true);
 assert.equal(run('queuedPopulation(0)'),1);
 assert.equal(run('S.res[0].w'),9960);assert.equal(run('S.res[0].g'),9955);
 run('upB(castle,19)');
 assert.equal(run("S.us.filter(u=>u.k==='blackwood').length"),2);
 assert.equal(run('livePopulation(0)'),1);
 assert.equal(run('queuedPopulation(0)'),0);
 run("globalThis.bw=S.us[0];globalThis.bw2=S.us[1];globalThis.victim=addU(1,'mil',35,18);bw.hp=1;dmgT(victim,bw)");
 assert.equal(run('S.res[0].w'),9963);
 assert.equal(run('S.res[0].g'),9958.375);
 run('dmgT(victim,bw)');
 assert.equal(run('S.res[0].w'),9963);
 assert.equal(run('livePopulation(0)'),.5);
});

test('Tupi Caciques and Curare are live; Ibirapema sweeps forwards only',()=>{
 const run=uiGame();
 run("civ=47;startAge=3;gameMode=0;cmp=null;seedOv=88124;start();S.civ=[47,45];S.age=[3,3];S.tech=[{ut47:1,ut47p:1},{}];S.us=[];S.bs=[];S.el.fill(0);globalThis.bw=addU(0,'blackwood',20,20);globalThis.victim=addU(1,'mil',25,20);globalThis.champi=addU(0,'champi',10,10)");
 assert.ok(Math.abs(run('attackReload(champi)')-run('baseAttackReload(champi)')/1.25)<1e-9);
 run('dmgT(bw,victim)');
 assert.equal(run('victim.curare.length'),1);
 const hp=run('victim.hp');
 run('tickCurare(victim,15)');
 assert.ok(Math.abs(run('victim.hp')-(hp-2))<1e-9);
 assert.equal(run('victim.curare'),undefined);
 run("globalThis.ib=addU(0,'ibirapema',30,30);globalThis.front=addU(1,'mil',30.8,30);globalThis.side=addU(1,'mil',31,30.3);globalThis.back=addU(1,'mil',29.2,30);globalThis.ally=addU(0,'mil',31,29.8);hit(ib,front)");
 assert.equal(run('front.hp<mhp(front)&&side.hp<mhp(side)&&back.hp===mhp(back)&&ally.hp===mhp(ally)'),true);
});

test('Tupi paired host queue waits for two exits and cancellation pays once',()=>{
 const run=game();
 run("S.civ=[47,0];S.age=[2,2];S.bs=[];S.us=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);globalThis.castle=addB(0,'castle',28,9,true)");
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'train',value:'blackwood',entities:[castle.netId]},0,2)"),true);
 assert.equal(run("cancelQ(castle)"),true);
 assert.deepEqual(snapshot(run,'S.res[0]'),{f:10000,w:10000,g:10000,s:10000});
 run("train(castle,'blackwood');globalThis.first=spawnPos(castle);globalThis.second=spawnPos(castle,first);for(let i=-1;i<=castle.s;i++)for(const [x,y] of [[castle.x+i,castle.y-1],[castle.x+i,castle.y+castle.s],[castle.x-1,castle.y+i],[castle.x+castle.s,castle.y+i]])if(x!==Math.floor(first[0])||y!==Math.floor(first[1]))S.g[y*W+x]=1;upB(castle,19)");
 assert.equal(run('S.us.length'),0);
 assert.equal(run('castle.q[0].t'),0);
 assert.equal(run("productionQueueWait(castle).label"),'Exit blocked');
 run('S.g[Math.floor(second[1])*W+Math.floor(second[0])]=0;upB(castle,1)');
 assert.equal(run('S.us.length'),2);
 assert.equal(run('castle.q.length'),0);
});

test('Tupi Curare and recorded paid pair price are preserved across reload',()=>{
 const run=game();
 run("S.civ=[47,0];S.age=[3,3];S.tech=[{ut47p:1},{}];globalThis.castle=addB(0,'castle',40,15,true);train(castle,'blackwood');upB(castle,19);globalThis.bw=S.us.find(u=>u.k==='blackwood');globalThis.poisonTarget=addU(1,'mil',50,25);dmgT(bw,poisonTarget)");
 run('tickCurare(poisonTarget,3)');
 assert.deepEqual(snapshot(run,'poisonTarget.curare'),[{team:0,left:12,total:2}]);
 assert.equal(run("saveG(false,'tupi_status')&&loadG(false,'tupi_status')"),true);
 run("globalThis.bw=S.us.find(u=>u.k==='blackwood');globalThis.poisonTarget=S.us.find(u=>u.t===1&&u.k==='mil')");
 assert.deepEqual(snapshot(run,'bw.tupiPaidCost'),{w:40,g:45});
 assert.deepEqual(snapshot(run,'poisonTarget.curare'),[{team:0,left:12,total:2}]);
 const hp=run('poisonTarget.hp');run('tickCurare(poisonTarget,12)');
 assert.ok(Math.abs(run('poisonTarget.hp')-(hp-1.6))<1e-9);
 assert.equal(run('poisonTarget.curare'),undefined);
});

test('Tupi allies gain tower and castle housing without duplicates or enemy leakage',()=>{
 const run=game();
 run("S.civ=[0,47];S.dip=[['self','ally'],['ally','self']];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);globalThis.tower=addB(0,'tower',10,10,true);globalThis.castle=addB(0,'castle',20,20,true)");
 assert.equal(run('capOf(0)'),30);
 run("S.dip=[['self','enemy'],['enemy','self']]");
 assert.equal(run('capOf(0)'),10);
 run("S.civ[0]=47;S.dip=[['self','ally'],['ally','self']]");
 assert.equal(run('capOf(0)'),30);
 run('tower.hp=0');
 assert.equal(run('capOf(0)'),20);
});

test('Danes field the source northern roster, rank gates and siege research discounts',()=>{
 const run=game();
 run("S.civ=[48,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.equal(run("trOf(castle).includes('jomsviking')&&trOf(bar).includes('varangian')&&trOf(range).includes('mountedXbow')&&!trOf(range).includes('cavarch')&&!trOf(range).includes('hcan')"),true);
 assert.equal(run("trOf(dock).includes('longship')&&trOf(dock).includes('catapultGalleon')&&trOf(dock).includes('hulk')&&!trOf(dock).includes('demo')&&!trOf(dock).includes('cgal')"),true);
 assert.equal(run("rsOf(bar).includes('eliteVarangian')&&rsOf(dock).includes('eliteLongship')&&rsOf(range).includes('cranequins')&&rsOf(range).includes('heavyMountedXbow')"),true);
 assert.equal(run("rsOf(univ).includes('siegeEngineers')&&rsOf(univ).includes('carvelHull')&&!rsOf({k:'market',t:0}).includes('guilds')"),true);
 assert.equal(run("trOf(siege).includes('bomb')"),false);
 assert.deepEqual(snapshot(run,"researchCost(bar,'eliteVarangian')"),{f:750,g:162});
 assert.deepEqual(snapshot(run,"researchCost(siege,'onager')"),snapshot(run,"({...TE.onager.cost,g:Math.round(TE.onager.cost.g*.34)})"));
 assert.deepEqual(snapshot(run,"researchCost(castle,'eliteJomsviking')"),{f:825,g:825});
 run("globalThis.v=addU(0,'varangian',10,15);globalThis.ship=addU(0,'longship',10,25)");
 assert.ok(Math.abs(run('unitSpeed(v)')-1.05*1.1)<1e-9);
 assert.ok(Math.abs(run('unitSpeed(ship)')-1.46*1.1)<1e-9);
 assert.equal(run("research(castle,'eliteJomsviking')"),true);run('upB(castle,46)');
 assert.equal(run("unitName('jomsviking',0)"),'Elite Jomsviking');
 assert.equal(run('mhp({k:"jomsviking",t:0})'),75);
});

test('Danes food dropoff, destroyed building loot and allied siege sight are real effects',()=>{
 const run=game();
 run("S.civ=[48,0];S.tech=[{},{}];S.dip=[['self','enemy'],['enemy','self']];globalThis.worker=addU(0,'vil',8.5,9.5);worker.o='g';worker.ct='f';worker.car=20;worker.ret=1;worker.dropKey=dropoffKey(tc);globalThis.jom=addU(0,'jomsviking',15,15);globalThis.enemyWall=addB(1,'wall',16,15,true);enemyWall.hp=1");
 const food=run('S.res[0].f'),stone=run('S.res[0].s');
 run('upU(worker,1)');
 assert.equal(run('S.res[0].f'),food+21);
 run('dmgT(jom,enemyWall)');
 assert.equal(run('S.res[0].s'),stone+1.25);
 run('dmgT(jom,enemyWall)');
 assert.equal(run('S.res[0].s'),stone+1.25);
 run("globalThis.ownMang=addU(0,'mang',20,20);globalThis.enemyMang=addU(1,'mang',21,21)");
 assert.equal(run('unitSight(ownMang)-unitSight(enemyMang)'),2);
 run("S.dip=[['self','ally'],['ally','self']]");
 assert.equal(run('unitSight(ownMang)'),run('unitSight(enemyMang)'));
});

test('Danes torch range, Hamask damage and Northmen fury use the normal combat pipeline',()=>{
 const run=game();
 run("S.civ=[48,0];S.age=[3,3];S.tech=[{ut48:1,ut48p:1},{}];globalThis.jom=addU(0,'jomsviking',20,20);globalThis.target=addB(1,'wall',23,20,true);globalThis.foeUnit=addU(1,'mil',21,20);globalThis.cat=addU(0,'catapultGalleon',30,30);globalThis.mang=addU(0,'mang',31,30);jom.hp=14");
 assert.equal(run('hamaskBonus(jom)'),3);
 run('jom.tg=target');
 assert.equal(run('attackRange(jom)'),3);
 run('jom.tg=foeUnit');assert.equal(run('attackRange(jom)'),.9);
 run('hit(jom,target)');
 assert.equal(run('S.pj.length'),1);
 assert.equal(run('S.pj[0].a.hamaskExtra'),3);
 assert.equal(run("saveG(false,'danes_torch')&&loadG(false,'danes_torch')"),true);
 run("globalThis.jom=S.us.find(a=>a.k==='jomsviking');globalThis.cat=S.us.find(a=>a.k==='catapultGalleon');globalThis.mang=S.us.find(a=>a.k==='mang');globalThis.target=S.bs.find(b=>b.t===1&&b.k==='wall')");
 assert.equal(run('S.pj[0].a.hamaskExtra'),3);
 const before=run('target.hp');run('pjs(1)');assert.ok(run('target.hp')<before);
 const range=run('attackRange(mang)'),catRange=run('attackRange(cat)');
 run('delete S.tech[0].ut48p');
 assert.equal(run('attackRange(mang)'),range-1);
 assert.equal(run('attackRange(cat)'),catRange-1);
});

test('Danes Northmen fury boosts siege building damage but not damage against troops',()=>{
 const run=game();
 run("S.civ=[48,0];S.age=[3,3];S.tech=[{},{}];S.el.fill(0);globalThis.mang=addU(0,'mang',20,20);globalThis.a=addB(1,'castle',30,30,true);globalThis.b=addB(1,'castle',40,30,true);globalThis.mil1=addU(1,'mil',25,25);globalThis.mil2=addU(1,'mil',25,26)");
 const hp=run('a.hp'),unitHP=run('mil1.hp');
 run('dmgT(mang,a);dmgT(mang,mil1);S.tech[0].ut48p=1;dmgT(mang,b);dmgT(mang,mil2)');
 assert.ok(Math.abs((hp-run('b.hp'))/(hp-run('a.hp'))-1.4)<1e-9);
 assert.equal(unitHP-run('mil1.hp'),unitHP-run('mil2.hp'));
});

test('Danes AI selects Jomsvikings for hostile cavalry pressure',()=>{
 const run=game();
 run("S.civ=[0,48];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiCastle=addB(1,'castle',20,8,true);globalThis.worker=addU(1,'vil',12,14);globalThis.aiContext={my:[worker],vil:[worker],arm:[],bl:[aiTC,aiCastle],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:6,humanRanged:0,humanSiege:0,humanInf:0},relicHunt:false};aiPlanMilitaryTraining(1,aiContext)");
 assert.equal(run('aiCastle.q[0].k'),'jomsviking');
});

test('Saxons build the northern roster, grant dropsites once and discount foot troops from owned finished centres',()=>{
 const run=game();
 run("S.civ=[49,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.equal(run("trOf(castle).includes('hearth')&&trOf(bar).includes('varangian')&&trOf(range).includes('mountedXbow')&&!trOf(range).includes('cavarch')&&!trOf(range).includes('hcan')"),true);
 assert.equal(run("trOf(dock).includes('longship')&&trOf(dock).includes('catapultGalleon')&&trOf(dock).includes('hulk')&&!trOf(dock).includes('demo')"),true);
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'hearth')"),{w:72,g:32});
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'knight')"),snapshot(run,"U.knight.cost"));
 assert.deepEqual(snapshot(run,"unitTrainingCost(0,'hearth',S.civ,S.tech,S.age,S.dip,{...S,bs:[tc]})"),{w:76,g:33});
 assert.equal(run("CK_GAME_COMMANDS.buildingOptions({...S,bs:[castle]},0,castle).find(o=>o.type==='train'&&o.value==='hearth').cost.w"),76);
 run("globalThis.drop=addB(0,'mill',25,30,true)");
 assert.equal(run('S.res[0].f'),10035);assert.equal(run('S.res[0].s'),10010);
 run('grantSaxonDropsite(drop)');
 assert.equal(run('S.res[0].f'),10035);assert.equal(run('S.res[0].s'),10010);
 assert.equal(run("saveG(false,'saxon_drop')&&loadG(false,'saxon_drop')"),true);
 run("globalThis.drop=S.bs.find(b=>b.k==='mill');grantSaxonDropsite(drop)");
 assert.equal(run('S.res[0].f'),10035);
});

test('Saxons Hearth Troop charge and Shield Wall preserve melee, save and reload behaviour',()=>{
 const run=game();
 run("S.civ=[49,0];S.age=[3,3];S.tech=[{ut49p:1},{}];globalThis.h=addU(0,'hearth',20,20);globalThis.archer=addU(1,'arc',27,20);globalThis.mate=addU(0,'mil',21,20);globalThis.distant=addU(0,'mil',25,25);h.tg=archer");
 assert.equal(run('attackRange(h)'),9);
 assert.equal(run('saxonShieldWallArmor(h)'),1);
 assert.equal(run("combatArmor(h,'p')"),5);
 run('hit(h,archer)');
 assert.equal(run('S.pj.length'),1);
 assert.equal(run('S.pj[0].a.hearthShot'),true);
 assert.equal(run('attackRange(h)'),.9);
 assert.equal(run('h.hearthReadyAt-S.t'),15);
 assert.equal(run("saveG(false,'hearth_charge')&&loadG(false,'hearth_charge')"),true);
 run("globalThis.h=S.us.find(a=>a.k==='hearth');globalThis.archer=S.us.find(a=>a.t===1&&a.k==='arc')");
 assert.equal(run('S.pj[0].a.hearthShot'),true);
 const hp=run('archer.hp');run('pjs(2)');assert.ok(run('archer.hp')<hp);
 run('S.t+=15;h.tg=archer');
 assert.equal(run('attackRange(h)'),9);
});

test('Saxons clerical recruitment, naval health and allied repair speed work on live units',()=>{
 const run=game();
 run("S.civ=[49,0];S.age=[3,3];S.tech=[{ut49:1},{}];globalThis.mon=addU(0,'mon',25,25);globalThis.monastery=addB(0,'monastery',25,15,true);globalThis.dock=addB(0,'dock',40,25,true);globalThis.ship=addU(0,'longship',42,28);globalThis.cat=addU(0,'catapultGalleon',43,28);ship.hp-=7");
 assert.equal(run('conversionRange(mon,null)'),10);
 assert.ok(Math.abs(run("trainRate(monastery,'mon')")-4/3)<1e-9);
 assert.equal(run('mhp(ship)'),150);
 assert.equal(run('mhp(cat)'),run('Math.round(U.catapultGalleon.hp*1.2)'));
 assert.equal(run("research(dock,'eliteLongship')"),true);run('upB(dock,61)');
 assert.equal(run('mhp(ship)'),156);
 assert.equal(run('ship.hp'),149);
 run("globalThis.worker=addU(1,'vil',9,13);globalThis.ownHouse=addB(1,'house',15,15,true);ownHouse.hp-=60;S.res[1].w=10000;S.dip=[['self','enemy'],['enemy','self']]");
 const normal=run('repairBuildingWithResources(worker,ownHouse,1)');
 run("ownHouse.hp-=60;S.dip=[['self','ally'],['ally','self']]");
 const allied=run('repairBuildingWithResources(worker,ownHouse,1)');
 assert.ok(Math.abs(allied/normal-1.25)<1e-9);
});

test('Saxons actual camp completion grants once and Castle Age tower base volley doubles',()=>{
 const run=game();
 run("S.civ=[49,0];S.age=[1,1];S.tech=[{},{}];S.vs.fill(1);globalThis.camp=addB(0,'lumber',20,25,false);globalThis.worker=addU(0,'vil',19.5,25.5);worker.o='b';worker.tg=camp;upU(worker,100)");
 assert.equal(run('camp.done'),true);
 assert.equal(run('S.res[0].f'),10035);
 assert.equal(run('S.res[0].s'),10010);
 run("globalThis.tower=addB(0,'tower',30,25,true);globalThis.enemy=addU(1,'mil',34,25);S.pj=[];upB(tower,1)");
 assert.equal(run('S.pj.length'),1);
 run('S.age[0]=2;S.pj=[];tower.cd=0;upB(tower,1)');
 assert.equal(run('S.pj.length'),2);
});

test('Varangians field northern regional units and a paid melee-type ranged Jarl line',()=>{
 const run=game();
 run("S.civ=[50,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.equal(run("trOf(castle).includes('jarl')&&trOf(bar).includes('varangian')&&trOf(range).includes('mountedXbow')&&!trOf(range).includes('cavarch')&&!trOf(range).includes('hcan')"),true);
 assert.equal(run("trOf(dock).includes('longship')&&trOf(dock).includes('catapultGalleon')&&trOf(dock).includes('hulk')&&!trOf(dock).includes('demo')"),true);
 assert.equal(run("rsOf(dock).includes('eliteLongship')&&rsOf(range).includes('cranequins')&&rsOf(range).includes('heavyMountedXbow')&&!rsOf(range).includes('thumb')"),true);
 assert.equal(run("trOf(siege).includes('bomb')||rsOf(siege).includes('siegeOnager')"),false);
 run("globalThis.j=addU(0,'jarl',30,30);j.hp-=7");
 assert.equal(run('j.hp'),58);
 assert.equal(run('attackRange(j)'),4);
 assert.equal(run("combatArmor(j,'m')"),2);
 assert.equal(run("combatArmor(j,'p')"),1);
 assert.equal(run("research(stable,'blood')"),true);run('upB(stable,51)');
 assert.equal(run('mhp(j)'),95);assert.equal(run('j.hp'),88);
 assert.equal(run("S.tech[0].hpb.knight"),30);
 assert.equal(run("research(castle,'eliteJarl')"),true);run('upB(castle,46)');
 assert.equal(run('mhp(j)'),105);assert.equal(run('j.hp'),98);
 assert.equal(run('attackRange(j)'),5);
 assert.equal(run("unitName('jarl',0)"),'Elite Jarl');
 run("globalThis.husk=addU(1,'huskarl',33,30)");const hp=run('husk.hp'),pierce=run("combatArmor(husk,'p')");
 run('dmgT(j,husk)');assert.ok(hp-run('husk.hp')>Math.max(1,14-pierce),'axe uses melee damage rather than arrow armour');
});

test('Varangian real shepherd/hunt food generates gold but mixed berries do not',()=>{
 const run=game();
 run("S.civ=[50,0];S.age=[1,1];S.tech=[{},{}];globalThis.worker=addU(0,'vil',22.5,22.5);globalThis.hunt=addN('f',23,22,100);hunt.an=1;globalThis.berry=addN('f',24,22,100);worker.o='g';worker.ct='f';worker.tg=hunt;upU(worker,1)");
 const food=run('worker.car'),gold=run('worker.varangianGoldCarry');
 assert.ok(food>0);assert.ok(Math.abs(gold-food*.1)<1e-9);
 run('worker.x=23.5;worker.y=22.5;worker.tg=berry;worker.ret=0;upU(worker,1)');
 assert.ok(run('worker.car')>food);
 assert.ok(Math.abs(run('worker.varangianGoldCarry')-gold)<1e-9);
 const stock=run('S.res[0].g');
 run("worker.x=9.5;worker.y=12.5;worker.ret=1;worker.dropKey=dropoffKey(tc);upU(worker,1)");
 assert.ok(Math.abs(run('S.res[0].g')-stock-gold)<1e-9);
 assert.equal(run('worker.varangianGoldCarry'),0);
});

test('Varangian Gothikon axes use charged range, save state and only award real impact gold',()=>{
 const run=game();
 run("S.civ=[50,0];S.age=[3,3];S.tech=[{ut50p:1},{}];globalThis.guard=addU(0,'varangian',20,20);globalThis.target=addU(1,'mil',23,20);guard.tg=target");
 const gold=run('S.res[0].g');
 assert.equal(run('attackRange(guard)'),4);
 assert.ok(Math.abs(run('attackReload(guard)')-1.6)<1e-9);
 run("guard.o='a';guard.cd=5;upU(guard,.1);guard.o='i';guard.cd=0");
 assert.equal(run('S.res[0].g'),gold,'cancelled ranged windup cannot generate gold');
 run('hit(guard,target)');
 assert.equal(run('S.pj.length'),2);
 assert.equal(run('S.pj[0].a.gothikonShot'),true);
 assert.equal(run('S.res[0].g'),gold);
 assert.equal(run('attackRange(guard)'),.9);
 assert.equal(run('guard.gothikonReadyAt-S.t'),12);
 assert.equal(run("saveG(false,'gothikon')&&loadG(false,'gothikon')"),true);
 run("globalThis.guard=S.us.find(u=>u.k==='varangian');globalThis.target=S.us.find(u=>u.t===1&&u.k==='mil')");
 const hp=run('target.hp');run('pjs(2)');
 assert.ok(run('target.hp')<hp);
 assert.ok(Math.abs(run('S.res[0].g')-(gold+.96))<1e-9);
 assert.equal(run('S.pj.length'),0);
});

test('Varangian team infantry counter and Vendel cavalry trample are real combat effects',()=>{
 const run=game();
 run("S.civ=[50,1];S.age=[3,3];S.tech=[{ut50:1},{}];S.dip=[['self','enemy'],['enemy','self']];S.el.fill(0);globalThis.k=addU(0,'knight',20,20);globalThis.foe1=addU(1,'mil',20.8,20);globalThis.foe2=addU(1,'mil',21.1,20);globalThis.friend=addU(0,'mil',21.1,20.2)");
 const primary=run('foe1.hp'),nearby=run('foe2.hp'),friendly=run('friend.hp');
 run('hit(k,foe1)');
 assert.ok(run('foe1.hp')<primary);assert.ok(run('foe2.hp')<nearby);assert.equal(run('friend.hp'),friendly);
 run("S.tech[0]={};globalThis.cart=addU(0,'cart',30,30);globalThis.ship=addU(0,'longship',35,30);globalThis.cat=addU(0,'catapultGalleon',36,30)");
 const speed=run('unitSpeed(cart)');run('S.tech[0].caravan=1');
 assert.ok(Math.abs(run('unitSpeed(cart)')/speed-1.3)<1e-9);
 assert.ok(Math.abs(run('attackReload(ship)')-run('baseAttackReload(ship)')/1.15)<1e-9);
 assert.ok(Math.abs(run('attackReload(cat)')-run('baseAttackReload(cat)')/1.15)<1e-9);
});

test('Varangian allied Knight infantry bonus deduplicates and does not affect other targets',()=>{
 const run=game();
 run("S.civ=[1,50,0];S.age=[3,3,3];S.tech=[{},{},{}];S.teamN=3;S.res[2]={f:10000,w:10000,g:10000,s:10000};S.dip=[['self','enemy','enemy'],['enemy','self','enemy'],['enemy','enemy','self']];S.el.fill(0);globalThis.k=addU(0,'knight',20,20);globalThis.a=addU(2,'mil',21,20);globalThis.b=addU(2,'mil',21,21);globalThis.c=addU(2,'arc',21,22)");
 const h=run('a.hp');
 run('dmgT(k,a);S.dip[0][1]="ally";S.dip[1][0]="ally";dmgT(k,b)');
 assert.equal(h-run('b.hp'),h-run('a.hp')+1);
 run("globalThis.d=addU(2,'arc',22,22);dmgT(k,c);S.dip[0][1]='enemy';S.dip[1][0]='enemy';dmgT(k,d)");
 assert.equal(run('c.hp'),run('d.hp'));
});

test('Varangian fishing earns gold on actual dock delivery',()=>{
 const run=game();
 run("S.civ=[50,0];S.age=[1,1];S.tech=[{},{}];globalThis.node=addN('f',25,25,100);node.fi=1;for(let y=20;y<30;y++)for(let x=20;x<30;x++)S.wt[y*W+x]=1;globalThis.dock=addB(0,'dock',20,23,true);globalThis.ship=addU(0,'fish',24.5,25.5);ship.o='g';ship.ct='f';ship.tg=node;upU(ship,1)");
 const food=run('ship.car'),gold=run('ship.varangianGoldCarry'),stock=run('S.res[0].g');
 assert.ok(food>0);assert.ok(Math.abs(gold-food*.05)<1e-9);
 run("ship.x=19.5;ship.y=23.5;ship.ret=1;ship.dropKey=dropoffKey(dock);upU(ship,1)");
 assert.ok(Math.abs(run('S.res[0].g')-stock-gold)<1e-9);
 assert.equal(run('ship.varangianGoldCarry'),0);
});

test('Varangians AI selects Jarls against hostile infantry pressure',()=>{
 const run=game();
 run("S.civ=[0,50];S.age=[2,2];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiCastle=addB(1,'castle',20,8,true);globalThis.worker=addU(1,'vil',12,14);globalThis.aiContext={my:[worker],vil:[worker],arm:[],bl:[aiTC,aiCastle],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:6},relicHunt:false};aiPlanMilitaryTraining(1,aiContext)");
 assert.equal(run('aiCastle.q[0].k'),'jarl');
});

test('Jurchens train their real regional units and get restricted earlier siege and reduced research costs',()=>{
 const run=game();
 run("S.civ=[51,0];S.age=[2,2];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.equal(run("trOf(castle).includes('ironPagoda')&&trOf(range).includes('grenadier')&&trOf(bar).includes('fireLancer')&&trOf(range).includes('cavarch')&&!trOf(range).includes('hcan')"),true);
 assert.equal(run("trOf(siege).includes('rocketCart')&&!trOf(siege).includes('mang')&&!rsOf(siege).includes('onager')&&trOf(stable).includes('steppe')&&!trOf(stable).includes('knight')"),true);
 assert.equal(run("trOf(dock).includes('louChuan')&&trOf(dock).includes('hulk')&&!trOf(dock).includes('cgal')&&!rsOf(dock).includes('eliteCgal')"),true);
 assert.equal(run("unitTrainingUnlock(range,'grenadier').state"),'available');
 assert.equal(run("unitTrainingUnlock(dock,'louChuan').state"),'locked');
 assert.equal(run("researchEffectiveAge(univ,'siegeEngineers')"),2);
 assert.equal(run("civilizationResearchRate(univ,'siegeEngineers')"),2);
 assert.equal(run("researchCost(univ,'siegeEngineers').w"),run("Math.round(TE.siegeEngineers.cost.w*.25)"));
 assert.equal(run("research(univ,'siegeEngineers')"),true);
 run("upB(univ,TE.siegeEngineers.t/2+1)");assert.equal(run('S.tech[0].siegeEngineers'),1);
 run("S.civ[0]=0");assert.equal(run("trOf(range).includes('grenadier')||trOf(dock).includes('louChuan')"),false);
 assert.equal(run("civilizationResearchRate(univ,'siegeEngineers')"),1);
});

test('Iron Pagoda blocks genuine melee once, preserves cooldown in save and hash, and gains paid Elite rank',()=>{
 const run=game();
 run("S.civ=[51,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.p=addU(0,'ironPagoda',20,20);globalThis.e=addU(1,'mil',21,20);globalThis.arch=addU(1,'arc',25,20)");
 assert.equal(run('p.hp'),115);assert.equal(run("combatArmor(p,'p')"),3);
 run('dmgT(e,p)');assert.equal(run('p.hp'),115);assert.equal(run('p.pagodaReadyAt-S.t'),40);
 run('dmgT(e,p)');assert.ok(run('p.hp')<115);
 const hash=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');run('p.pagodaReadyAt+=1');assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),hash);
 run('p.pagodaReadyAt=S.t');const prior=run('p.hp');run('dmgT(arch,p)');assert.ok(run('p.hp')<prior);
 assert.equal(run("research(castle,'eliteIronPagoda')"),true);run('upB(castle,46)');
 assert.equal(run('mhp(p)'),140);assert.equal(run("combatArmor(p,'m')"),2);
 run('dmgT(e,p)');assert.equal(run('p.pagodaReadyAt-S.t'),30);
 assert.equal(run("saveG(false,'pagoda')&&loadG(false,'pagoda')"),true);
 assert.equal(run("S.us.find(u=>u.k==='ironPagoda').pagodaReadyAt-S.t"),30);
});

test('Jurchen mounted tempo, team gunpowder sight and Fortified Bastions stay owner-scoped',()=>{
 const run=game();
 run("S.civ=[51,0];S.age=[1,1];S.tech=[{},{}];globalThis.sc=addU(0,'scout',20,20);globalThis.enemy=addU(1,'scout',25,20);globalThis.fl=addU(0,'fireLancer',22,20);globalThis.gr=addU(0,'grenadier',23,20);globalThis.foreign=addU(1,'grenadier',26,20)");
 assert.ok(Math.abs(run('attackReload(sc)*1.25-attackReload(enemy)'))<1e-9);
 assert.ok(Math.abs(run('attackReload(fl)*1.25-baseAttackReload(fl)'))<1e-9);
 assert.equal(run('unitSight(gr)-unitSight(foreign)'),2);
 run("S.dip=[['self','ally'],['ally','self']]");assert.equal(run('unitSight(gr)'),run('unitSight(foreign)'));
 run("S.tech[0].ut51=1;globalThis.tower=addB(0,'tower',28,29,true);globalThis.other=addB(1,'tower',31,29,true);tower.hp-=100;other.hp-=100;tc.hp-=100");
 const old=run('tower.hp'),foreign=run('other.hp'),economy=run('tc.hp');
 run('upB(tower,6);upB(other,6);upB(tc,6)');assert.equal(run('tower.hp'),old+50);assert.equal(run('other.hp'),foreign);assert.equal(run('tc.hp'),economy);
});

test('Louchuan uses distinct target profiles and Thunderclap affects only hostile troops once',()=>{
 const run=game();
 run("S.civ=[51,0];S.age=[3,3];S.tech=[{ut51p:1},{}];globalThis.ship=addU(0,'louChuan',20,20);globalThis.guard=addU(1,'mil',25,20);globalThis.ram=addU(1,'ram',27,20);globalThis.friend=addU(0,'mil',30,20);globalThis.foe=addU(1,'mil',30,21);globalThis.gr=addU(0,'grenadier',30,20)");
 run('ship.tg=guard');assert.equal(run('attackRange(ship)'),10);run('ship.tg=ram');assert.equal(run('attackRange(ship)'),10);
 run('launchProjectile(ship,guard);launchProjectile(ship,ram)');assert.equal(run('S.pj.length'),11);assert.ok(run('S.pj.slice(0,10).every(p=>p.a.louStone===false)'));assert.equal(run('S.pj[10].a.louStone'),true);
 assert.equal(run("saveG(false,'lou')&&loadG(false,'lou')"),true);
 assert.equal(run('S.pj.length'),11);assert.ok(run('S.pj.slice(0,10).every(p=>p.a.louStone===false)'));assert.equal(run('S.pj[10].a.louStone'),true);
 run("globalThis.friend=S.us.find(u=>u.t===0&&u.k==='mil');globalThis.foe=S.us.find(u=>u.t===1&&u.k==='mil'&&u.x===30);globalThis.gr=S.us.find(u=>u.k==='grenadier');gr.hp=0");
 const fh=run('friend.hp'),eh=run('foe.hp');run('finishCombatDeath(foe,gr)');assert.equal(run('foe.hp'),eh-6);assert.equal(run('friend.hp'),fh);
 run('finishCombatDeath(foe,gr)');assert.equal(run('foe.hp'),eh-6);
});

test('Khitans offer source regional troops, early Heavy Cavalry Archer and correctly restricted research',()=>{
 const run=game();
 run("S.civ=[52,0];S.age=[2,2];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true);globalThis.mill=addB(0,'mill',14,20,true)");
 assert.equal(run("trOf(castle).includes('liaoDao')&&trOf(castle).includes('mountedTreb')&&trOf(stable).includes('camel')&&trOf(stable).includes('steppe')&&!trOf(stable).includes('knight')"),true);
 assert.equal(run("trOf(bar).includes('fireLancer')&&trOf(siege).includes('rocketCart')&&!trOf(siege).includes('mang')&&!trOf(siege).includes('bomb')"),true);
 assert.equal(run("rsOf(mill).includes('domestication')&&!rsOf(mill).includes('coll')&&rsOf(range).includes('heavyCavArch')&&rsOf(range).includes('thumb')"),true);
 assert.equal(run("researchEffectiveAge(range,'heavyCavArch')"),2);
 assert.equal(run("researchCost(range,'heavyCavArch').f"),run("Math.round(TE.heavyCavArch.cost.f/2)"));
 assert.equal(run("unitTrainingUnlock(castle,'mountedTreb').state"),'locked');
 assert.equal(run("research(range,'heavyCavArch')"),true);run("upB(range,TE.heavyCavArch.t+1)");
 assert.equal(run("S.tech[0].heavyCavArch"),1);
 assert.equal(run("civilizationResearchRate(bar,'pike')"),1.15);
 assert.equal(run("trainRate(bar,'spear')"),1.15);
 assert.equal(run("trainRate(stable,'camel')"),1);
 run("S.civ[0]=0");assert.equal(run("trOf(castle).includes('mountedTreb')||rsOf(mill).includes('domestication')"),false);
});

test('Khitan Pastures use a two-worker renewable source with real paid upgrades and saved ownership',()=>{
 const run=game();
 run("S.civ=[52,0];S.age=[3,3];S.tech=[{},{}];S.nodes=[];globalThis.mill=addB(0,'mill',14,20,true);globalThis.pasture=plantFarm(0,20,20);globalThis.farm=plantFarm(1,24,20)");
 assert.equal(run('pasture.pasture'),true);assert.equal(run('pasture.amt'),345);assert.equal(run('farm.amt'),175);
 assert.equal(run("civilizationBuildingCost('farm',0).w"),110);assert.equal(run("populationSupportLabel('farm',0)"),'Pasture');
 assert.equal(run("CK_GAME_COMMANDS.buildOptions(S,0).flat().find(x=>x.value==='farm').label"),'Pasture');assert.equal(run("CK_GAME_COMMANDS.buildOptions(S,0).flat().find(x=>x.value==='farm').cost.w"),110);
 run("globalThis.w1=addU(0,'vil',20.5,20.5);globalThis.w2=addU(0,'vil',20.5,20.5);globalThis.w3=addU(0,'vil',20.5,20.5);globalThis.enemy=addU(1,'vil',20.5,20.5);w1.o=w2.o='g';w1.tg=w2.tg=pasture;w1.ct=w2.ct='f'");
 assert.equal(run('resourceHasWorksite(w1,pasture)&&resourceHasWorksite(w2,pasture)'),true);
 assert.equal(run('resourceHasWorksite(w3,pasture)||resourceHasWorksite(enemy,pasture)'),false);
 const food=run('S.res[0].f');run('upU(w1,1);upU(w2,1)');
 assert.ok(run('S.res[0].f')>food);
 assert.ok(Math.abs(run('S.res[0].f')-food-(345-run('pasture.amt')))<1e-8);
 const old=run('pasture.amt');assert.equal(run("research(mill,'domestication')"),true);run("upB(mill,21)");
 assert.equal(run('pasture.amt'),old+25);assert.equal(run('plantFarm(0,21,20).amt'),460);assert.equal(run('farm.amt'),175);
 assert.equal(run("saveG(false,'pasture')&&loadG(false,'pasture')"),true);
 assert.equal(run('S.nodes.find(n=>n.x===20&&n.y===20).pasture'),true);
});

test('Liao Dao wound persists, Lamellar reflection does not recurse, and Ordo cavalry heals in combat',()=>{
 const run=game();
 run("S.civ=[52,0];S.age=[3,3];S.tech=[{forging:1,ironCasting:1,ut52:1},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.liao=addU(0,'liaoDao',20,20);globalThis.enemy=addU(1,'mil',21,20);globalThis.arch=addU(1,'arc',26,20)");
 assert.equal(run("meleeResearchAttackBonus(S.tech[0],'liaoDao',0)"),4);
 assert.equal(run("combatArmor(liao,'m')"),3);assert.equal(run("combatArmor(liao,'p')"),1);
 const ep=run('enemy.hp'),hp=run('liao.hp');run('dmgT(enemy,liao)');assert.equal(run('enemy.hp'),ep-(hp-run('liao.hp'))*.25);
 const archerHP=run('arch.hp');run('dmgT(arch,liao)');assert.equal(run('arch.hp'),archerHP);
 run('dmgT(liao,enemy)');assert.equal(run('enemy.liaoWounds.length'),1);
 const before=run('enemy.hp');run('tickLiaoWounds(enemy,1)');assert.equal(run('enemy.hp'),before-3);
 assert.equal(run("saveG(false,'wounds')&&loadG(false,'wounds')"),true);
 run("globalThis.enemy=S.us.find(u=>u.k==='mil'&&u.t===1);globalThis.liao=S.us.find(u=>u.k==='liaoDao');globalThis.castle=S.bs.find(b=>b.k==='castle')");
 assert.equal(run('enemy.liaoWounds[0].left'),2);
 assert.equal(run("research(castle,'eliteLiaoDao')"),true);run('upB(castle,46)');assert.equal(run('mhp(liao)'),85);
 run("S.tech[0].ut52p=1;globalThis.scout=addU(0,'scout',30,30);globalThis.rival=addU(1,'mil',30.5,30);scout.hp-=12;scout.o='a';scout.tg=rival;scout.cd=4");
 const sh=run('scout.hp');run('upU(scout,1)');assert.equal(run('scout.hp'),sh+run('mhp(scout)')*1.5/60);
});

test('Mounted Trebuchet fire zones persist in save/hash and affect later entrants without stacking',()=>{
 const run=game();
 run("S.civ=[52,0];S.age=[3,3];S.tech=[{},{}];globalThis.treb=addU(0,'mountedTreb',20,20);globalThis.enemy=addU(1,'mil',27,20);globalThis.ally=addU(0,'mil',27,21)");
 assert.equal(run('attackRange(treb)'),10);assert.equal(run('attackMinimumRange(treb)'),3);
 assert.equal(run("orderGroundAttack([treb],{x:27.2,y:20.2},0)"),true);
 run('updateGroundAttack(treb,1);pjs(5)');assert.equal(run('S.khitansFire.length'),1);
 run("enemy.x=27.8;enemy.y=20.2;ally.x=27.3;ally.y=20.2;addKhitanFire(treb,27.65,20.2)");
 assert.equal(run('S.khitansFire.length'),2);
 const before=run('enemy.hp'),friendly=run('ally.hp');run('tickKhitanFire(1)');assert.equal(run('enemy.hp'),before-2);assert.equal(run('ally.hp'),friendly);
 const h=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');run('S.khitansFire[0].left-=1');assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),h);
 assert.equal(run("saveG(false,'fire')&&loadG(false,'fire')"),true);assert.equal(run('S.khitansFire[0].left'),6);
});

test('Shu use paid Hei Guang regional ranks and real mobile siege without original Knight or Trebuchet duplication',()=>{
 const run=game();
 run("S.civ=[53,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.rng=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.ok(run("trOf(castle).includes('whiteFeather')&&trOf(castle).includes('tractionTreb')&&trOf(castle).includes('liuBei')&&!trOf(castle).includes('treb')&&!trOf(castle).includes('knight')"));
 assert.ok(run("trOf(stable).includes('heiGuang')&&!trOf(stable).includes('knight')&&trOf(siege).includes('warChariot')&&!trOf(siege).includes('scor')&&trOf(dock).includes('louChuan')"));
 assert.ok(run("rsOf(stable).includes('heavyHeiGuang')&&rsOf(rng).includes('arb')&&!rsOf(stable).includes('blood')&&!rsOf(dock).includes('eliteCgal')"));
 assert.equal(run("researchCost(rng,'xbow').f"),run("Math.round(TE.xbow.cost.f*.75)"));
 run("globalThis.h=addU(0,'heiGuang',42,20);h.hp-=7");assert.equal(run('h.hp'),53);
 assert.equal(run("research(stable,'heavyHeiGuang')"),true);run('upB(stable,71)');assert.equal(run('mhp(h)'),90);assert.equal(run('h.hp'),83);
 assert.equal(run("unitName('heiGuang',0)"),'Heavy Hei Guang Cavalry');assert.equal(run("combatArmor(h,'m')"),4);
 run("globalThis.t=addU(0,'tractionTreb',20,20)");assert.equal(run('attackRange(t)'),14);assert.equal(run('attackMinimumRange(t)'),4);assert.ok(Math.abs(run('unitSpeed(t)')-.57*1.15)<1e-8);
});

test('Shu deposit wood food, slow on genuine hits, and preserve wounds in formation changes',()=>{
 const run=game();
 run("S.civ=[53,0];S.age=[2,2];S.tech=[{ut53:1},{}];globalThis.worker=addU(0,'vil',9.5,12.5);worker.o='g';worker.ct='w';worker.car=10;worker.ret=1;worker.dropKey=dropoffKey(tc)");
 // A Town Centre is a legal wood depot, and the bonus is paid only on deposit.
 const food=run('S.res[0].f');run('upU(worker,1)');assert.ok(Math.abs(run('S.res[0].f')-food-.7)<1e-8);
 run("globalThis.guard=addU(0,'whiteFeather',20,20);globalThis.enemy=addU(1,'knight',21,20);guard.hp-=5;for(let i=0;i<4;i++)addU(0,'spear',20.2+i*.2,20)");
 run('tickShuFormationAndHero()');assert.equal(run('guard.coiledHp'),2);assert.equal(run('mhp(guard)-guard.hp'),5);
 const normal=run('unitSpeed(enemy)');run('dmgT(guard,enemy)');assert.equal(run('enemy.whiteSlowUntil-S.t'),10);assert.ok(Math.abs(run('unitSpeed(enemy)')-normal*.85)<1e-8);
 run('for(const u of S.us)if(u.k==="spear")u.x=35;tickShuFormationAndHero()');
 assert.equal(run('mhp(guard)'),95);assert.equal(run('guard.hp'),90);
 run('S.t+=11');assert.equal(run('unitSpeed(enemy)'),normal);
});

test('Liu Bei has a one-hero queue limit across Castles, a live healing aura and conversion immunity',()=>{
 const run=game();
 run("S.civ=[53,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.other=addB(0,'castle',45,23,true)");
 assert.equal(run("train(castle,'liuBei')"),true);
 const f=run('S.res[0].f');assert.equal(run("train(other,'liuBei')"),false);assert.equal(run('S.res[0].f'),f);
 run("upB(castle,61);globalThis.hero=S.us.find(u=>u.k==='liuBei')");
 assert.equal(run('!!hero'),true);assert.equal(run("unitTrainingUnlock(other,'liuBei').state"),'locked');
 assert.equal(run("validSavedHeroCounts({us:[hero,{...hero}],bs:[]})"),false);
 run("globalThis.guard=addU(0,'whiteFeather',hero.x+1,hero.y);guard.hp-=5;globalThis.monk=addU(1,'mon',hero.x+2,hero.y)");
 const hp=run('guard.hp');run('tickShuFormationAndHero()');assert.equal(run('guard.hp'),hp+.75);assert.equal(run('canConvert(monk,hero)'),false);
});

test('War Chariot modes are authoritative and every projectile retains the chosen mode on save',()=>{
 const run=game();
 run("S.civ=[53,0];S.age=[3,3];S.tech=[{},{}];globalThis.cart=addU(0,'warChariot',20,20);globalThis.target=addU(1,'knight',24,20);target.hp=500;globalThis.other=addU(1,'warChariot',25,20)");
 run('launchProjectile(cart,target)');assert.equal(run('S.pj.length'),5);assert.ok(run('S.pj.every(p=>p.a.chariotBarrage===false)'));
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'chariot-mode',entities:[other.netId],value:'barrage'},0,2)"),false);
 assert.equal(run("CK_SIM_SYNC.validOrder({type:'chariot-mode',entities:[cart.netId],value:'barrage'},W)"),true);
 assert.equal(run("CK_SIM_SYNC.validOrder({type:'chariot-mode',entities:[cart.netId],value:'invalid'},W)"),false);
 assert.equal(run("CK_GAME_COMMANDS.execute({type:'chariot-mode',entities:[cart.netId],value:'barrage'},0,2)"),true);
 assert.equal(run('cart.chariotMode'),'barrage');run('launchProjectile(cart,target)');assert.equal(run('S.pj.length'),14);assert.ok(run('S.pj.slice(5).every(p=>p.a.chariotBarrage===true)'));
 assert.equal(run("saveG(false,'chariot')&&loadG(false,'chariot')"),true);assert.ok(run('S.pj.slice(5).every(p=>p.a.chariotBarrage===true)'));
 run("S.pj=[];S.tech[0].ut53p=1;globalThis.cart=S.us.find(u=>u.k==='warChariot'&&u.t===0);globalThis.target=S.us.find(u=>u.k==='knight');launchProjectile(cart,target)");
 assert.equal(run('S.pj.length'),12);run("S.pj=[];globalThis.arch=addU(0,'arc',20,21);launchProjectile(arch,target)");
 assert.equal(run('S.pj.length'),3);assert.equal(run('S.pj.filter(p=>p.a.shuBolt===true).length'),2);
});

test('Wei regional units replace western cavalry and artillery, with paid rank and age health preserving wounds',()=>{
 const run=game();
 run("S.civ=[54,0];S.age=[2,2];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.range=addB(0,'rng',45,22,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.ok(run("trOf(castle).includes('tigerCav')&&trOf(castle).includes('tractionTreb')&&trOf(castle).includes('caoCao')&&!trOf(castle).includes('treb')"));
 assert.ok(run("trOf(stable).includes('heiGuang')&&!trOf(stable).includes('knight')&&trOf(range).includes('xianbei')&&!trOf(range).includes('cavarch')"));
 assert.ok(run("trOf(dock).includes('louChuan')&&!trOf(dock).includes('cgal')&&rsOf(stable).includes('blood')&&!rsOf(univ).includes('siegeEngineers')"));
 assert.equal(run("unitTrainingCost(0,'tractionTreb').w"),131);
 assert.equal(run("unitTrainingCost(0,'louChuan').g"),169);
 run("globalThis.h=addU(0,'heiGuang',40,18);globalThis.x=addU(0,'xianbei',41,20);h.hp-=5;x.hp-=5");
 assert.equal(run('mhp(h)'),72);assert.equal(run('mhp(x)'),36);
 assert.equal(run("research(tc,'age')"),true);run('upB(tc,191)');
 assert.equal(run('S.age[0]'),3);assert.equal(run('mhp(h)'),78);assert.equal(run('h.hp'),73);assert.equal(run('mhp(x)'),39);assert.equal(run('x.hp'),34);
 assert.equal(run("research(stable,'heavyHeiGuang')"),true);run('upB(stable,71)');
 assert.equal(run('mhp(h)'),117);assert.equal(run('h.hp'),112);
 const m=run("combatArmor(h,'m')"),p=run("combatArmor(h,'p')");run('S.tech[0].ut54p=1');
 assert.equal(run("combatArmor(h,'m')"),m+4);assert.equal(run("combatArmor(h,'p')"),p);
});

test('Wei economic research grants exactly one Villager, with blocked rewards surviving a save',()=>{
 const run=game();
 run("S.civ=[54,0];S.age=[3,3];S.tech=[{},{}];S.nodes=[];globalThis.mill=addB(0,'mill',15,20,true)");
 const count=()=>run("S.us.filter(u=>u.t===0&&u.k==='vil').length");
 const initial=count();assert.equal(run("research(mill,'coll')"),true);run("upB(mill,TE.coll.t+1)");assert.equal(count(),initial+1);
 assert.equal(run("research(tc,'loom')"),true);run("upB(tc,TE.loom.t+1)");assert.equal(count(),initial+1);
 run("for(let i=-1;i<=tc.s;i++)for(const [x,y] of [[tc.x+i,tc.y-1],[tc.x+i,tc.y+tc.s],[tc.x-1,tc.y+i],[tc.x+tc.s,tc.y+i]])S.g[y*W+x]=1");
 assert.equal(run("research(mill,'plow')"),true);run("upB(mill,TE.plow.t+1)");assert.equal(run('S.tech[0].weiVillagersDue'),1);assert.equal(count(),initial+1);
 assert.equal(run("saveG(false,'weiReward')&&loadG(false,'weiReward')"),true);
 assert.equal(run('S.tech[0].weiVillagersDue'),1);run('tickWeiVillagers(0)');assert.equal(count(),initial+2);assert.equal(run('S.tech[0].weiVillagersDue'),undefined);
 run('tickWeiVillagers(0)');assert.equal(count(),initial+2);
});

test('Tiger Cavalry gains four bounded military kill levels, not civilian rewards, and retains veterancy through saves',()=>{
 const run=game();
 run("S.civ=[54,0];S.age=[3,3];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.tiger=addU(0,'tigerCav',20,20);tiger.hp-=5;globalThis.worker=addU(1,'vil',21,20);worker.hp=0;finishCombatDeath(tiger,worker)");
 assert.equal(run('tiger.tigerKills'),undefined);
 run("for(let i=0;i<6;i++){const u=addU(1,'mil',22+i,20);u.hp=0;finishCombatDeath(tiger,u);finishCombatDeath(tiger,u)}");
 assert.equal(run('tiger.tigerKills'),4);assert.equal(run('mhp(tiger)'),150);assert.equal(run('tiger.hp'),145);
 run("globalThis.fresh=addU(0,'tigerCav',30,20);globalThis.ram=addU(1,'ram',31,20);ram.hp=1000;dmgT(tiger,ram);globalThis.veteranDamage=1000-ram.hp;ram.hp=1000;dmgT(fresh,ram)");assert.equal(run('veteranDamage-(1000-ram.hp)'),4);
 run('S.civ[0]=0;ram.hp=1000;dmgT(fresh,ram);globalThis.foreignDamage=1000-ram.hp;S.civ[0]=54;ram.hp=1000;dmgT(fresh,ram)');assert.equal(run('(1000-ram.hp)-foreignDamage'),2);
 assert.equal(run("research(castle,'eliteTigerCav')"),true);run('upB(castle,51)');assert.equal(run('mhp(tiger)'),165);assert.equal(run('tiger.hp'),160);
 assert.equal(run("saveG(false,'tiger')&&loadG(false,'tiger')"),true);
 assert.equal(run("S.us.find(u=>u.k==='tigerCav').tigerKills"),4);
});

test('Xianbei six-shot cooldown, Cao Cao nearby attack speed, and Tuntian food are live owner-scoped',()=>{
 const run=game();
 run("S.civ=[54,0];S.age=[3,3];S.tech=[{},{}];globalThis.x=addU(0,'xianbei',20,20);globalThis.target=addU(1,'knight',24,20)");
 run('launchProjectile(x,target)');assert.equal(run('S.pj.length'),6);assert.equal(run('x.xianbeiReadyAt-S.t'),30);
 run('launchProjectile(x,target)');assert.equal(run('S.pj.length'),7);
 const old=run('attackReload(x)');run("globalThis.hero=addU(0,'caoCao',20,21)");assert.ok(Math.abs(run('attackReload(x)')-old/1.1)<1e-9);
 run('hero.x=40');assert.equal(run('attackReload(x)'),old);
 run("S.tech[0].ut54=1;x.o='i';x.cd=6;hero.o='i'");const f=run('S.res[0].f');run('upU(x,1);upU(hero,1)');assert.ok(Math.abs(run('S.res[0].f')-f-.03)<1e-8);
 assert.equal(run("saveG(false,'xianbei')&&loadG(false,'xianbei')"),true);
 run("globalThis.x=S.us.find(u=>u.k==='xianbei');globalThis.target=S.us.find(u=>u.k==='knight');S.pj=[];launchProjectile(x,target)");
 assert.equal(run('S.pj.length'),1);run('S.t+=31;S.pj=[];launchProjectile(x,target)');assert.equal(run('S.pj.length'),6);
});

test('Wu train unique and regional troops, receive free naval armor and completed producer food once',()=>{
 const run=game();
 run("S.civ=[55,0];S.age=[2,2];S.tech=[{},{}];globalThis.castle=addB(0,'castle',40,15,true);globalThis.dock=addB(0,'dock',50,24,true);globalThis.siege=addB(0,'siege',36,25,true)");
 assert.ok(run("trOf(castle).includes('fireArcher')&&trOf(castle).includes('sunJian')&&trOf(castle).includes('tractionTreb')&&trOf(bar).includes('jian')&&trOf(stable).includes('heiGuang')&&trOf(dock).includes('louChuan')"));
 assert.ok(run("!trOf(castle).includes('treb')&&!trOf(stable).includes('knight')&&!rsOf(siege).includes('cappedRam')&&!rsOf(siege).includes('siegeRam')"));
 run('grantCivilizationAgeResearch(0)');assert.equal(run('S.tech[0].careening'),1);assert.equal(run('S.tech[0].dryDock'),undefined);
 run('S.age[0]=3;grantCivilizationAgeResearch(0)');assert.equal(run('S.tech[0].dryDock'),1);
 run("globalThis.site=addB(0,'bar',22,24,false);globalThis.worker=addU(0,'vil',21.5,24.5);worker.o='b';worker.tg=site");
 const food=run('S.res[0].f');run('upU(worker,100)');assert.equal(run('site.done'),true);assert.equal(run('S.res[0].f'),food+55);
 run('grantWuProductionFood(site)');assert.equal(run('S.res[0].f'),food+55);
 assert.equal(run("civilizationTeamBonusFactor(0,'houseBuildRate')"),2);
 run("S.dip=[['self','ally'],['ally','self']]");assert.equal(run("civilizationTeamBonusFactor(1,'houseBuildRate')"),2);
});

test('Jian shield changes exactly below 45 HP; Wu infantry heals and Imperial attack increases',()=>{
 const run=game();
 run("S.civ=[55,0];S.age=[2,2];S.tech=[{},{}];globalThis.j=addU(0,'jian',20,20);globalThis.h=addU(0,'heiGuang',23,20);globalThis.enemy=addU(1,'mil',21,20);enemy.hp=1000");
 assert.equal(run("combatArmor(j,'p')"),5);assert.equal(run('unitSpeed(j)'),1);
 run('j.hp=44;dmgT(j,enemy)');assert.equal(run("combatArmor(j,'p')"),2);assert.equal(run('unitSpeed(j)'),1.1);assert.equal(run('1000-enemy.hp'),11);
 run('j.o="i";j.sc=100;upU(j,4)');assert.equal(run('j.hp'),45);assert.equal(run("combatArmor(j,'p')"),5);
 run('S.age[0]=3');assert.equal(run("unitBaseAttack('jian',0)"),10);assert.equal(run("unitBaseAttack('heiGuang',0)"),13);
});

test('Fire Archer target-selective volleys, Red Cliffs persistent burn and Sitting Tiger extra stones survive save',()=>{
 const run=game();
 run("S.civ=[55,0];S.age=[3,3];S.tech=[{ut55:1,ut55p:1},{}];globalThis.arch=addU(0,'fireArcher',20,20);globalThis.foe=addU(1,'mil',25,20);globalThis.ship=addU(1,'gal',27,20);globalThis.castle=addB(1,'castle',30,25,true);globalThis.treb=addU(0,'tractionTreb',20,30);globalThis.lou=addU(0,'louChuan',20,32)");
 run('arch.tg=foe');assert.equal(run('attackRange(arch)'),5);run('launchProjectile(arch,foe)');assert.equal(run('S.pj.length'),3);
 run('S.pj=[];arch.tg=ship');assert.equal(run('attackRange(arch)'),9);run('launchProjectile(arch,ship)');assert.equal(run('S.pj.length'),1);
 run('dmgT(arch,ship)');assert.equal(run('ship.redCliffs.left'),5);const hp=run('ship.hp');run('tickRedCliffs(ship,2)');assert.equal(run('ship.hp'),hp-2);
 run("dmgT({k:'demo',t:0,x:29,y:25},castle)");assert.equal(run('castle.redCliffs.rate'),5);
 run('S.pj=[];launchProjectile(treb,castle);launchProjectile(lou,castle)');assert.equal(run('S.pj.length'),6);assert.equal(run('S.pj.filter(p=>p.a.wuStoneExtra).length'),4);
 assert.equal(run("saveG(false,'wuFire')&&loadG(false,'wuFire')"),true);
 assert.equal(run('S.pj.filter(p=>p.a.wuStoneExtra).length'),4);assert.equal(run("S.bs.find(b=>b.k==='castle'&&b.t===1).redCliffs.left"),5);
 run("S.pj=[];globalThis.lou=S.us.find(u=>u.k==='louChuan');globalThis.ship=S.us.find(u=>u.k==='gal');launchProjectile(lou,ship)");assert.equal(run('S.pj.length'),10);
});

test('Sun Jian provides a live non-stacking movement aura and is conversion immune',()=>{
 const run=game();
 run("S.civ=[55,0];S.age=[3,3];S.tech=[{},{}];globalThis.j=addU(0,'jian',20,20);globalThis.hero=addU(0,'sunJian',20,21);globalThis.monk=addU(1,'mon',21,21)");
 assert.ok(Math.abs(run('unitSpeed(j)')-1.15)<1e-9);assert.equal(run('canConvert(monk,hero)'),false);
 run('hero.x=40');assert.equal(run('unitSpeed(j)'),1);
});

test('Wu AI evaluates the regional army through ordinary paid training',()=>{
 const run=game();
 run("S.civ=[0,55];S.age=[2,3];S.tech=[{},{}];S.us=[];S.bs=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.res[1]={f:10000,w:10000,g:10000,s:10000};globalThis.aiTC=addB(1,'tc',8,8,true);globalThis.aiCastle=addB(1,'castle',20,8,true);globalThis.aiBar=addB(1,'bar',29,8,true);globalThis.worker=addU(1,'vil',12,14);globalThis.aiContext={my:[worker],vil:[worker],arm:[],bl:[aiTC,aiCastle,aiBar],tc:aiTC,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:6},relicHunt:false};aiPlanMilitaryTraining(1,aiContext)");
 assert.ok(run("aiCastle.q.length>0&&aiBar.q.length>0"));
 assert.ok(run("aiCastle.q.every(q=>['fireArcher','sunJian','tractionTreb'].includes(q.k))"));
 assert.ok(run("aiBar.q.every(q=>trOf(aiBar).includes(q.k))"));
 assert.ok(run("S.res[1].f<10000||S.res[1].w<10000"));
});
