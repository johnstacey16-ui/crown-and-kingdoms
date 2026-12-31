import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const networkSource=['network-sync','network-commands']
 .map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');

function game(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\n'+networkSource+'\nglobalThis.polishEval=code=>eval(code);',sandbox);
 const run=sandbox.polishEval;
 run("seedOv=351126;kingdoms=2;startAge=3;startRes=3;startArmy=0;start();S.civ=[35,0];S.age=[3,3];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.rel=[];S.pj=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.tc=addB(0,'tc',10,12,true);globalThis.bar=addB(0,'bar',18,12,true);globalThis.stable=addB(0,'stable',27,12,true);globalThis.castle=addB(0,'castle',35,12,true)");
 return run;
}
const copy=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('Polish ID 35, Obuch, Castle upgrades and Folwark access are faction locked',()=>{
 const run=game();
 assert.equal(run('MEDIEVAL_CIV_COUNT'),56);
 assert.equal(run('CIV[34].n'),'Sicilians');
 assert.equal(run('CIV[35].uu'),'obuch');
 assert.ok(run("trOf(castle).includes('obuch')"));
 for(const key of ['ut35','ut35p','eliteObuch']){
  assert.ok(run("rsOf(castle).includes('"+key+"')"));
  assert.equal(run("rsOf({k:'castle',t:1}).includes('"+key+"')"),false);
 }
 assert.equal(run("civilizationBuildingAllowed('folwark',0)"),true);
 assert.equal(run("civilizationBuildingAllowed('folwark',1)"),false);
 assert.equal(run("civilizationBuildingAllowed('mill',0)"),false);
 const polish=copy(run,'technologyTreeModel(0,S)').buildings;
 assert.ok(polish.some(b=>b.id==='folwark'));
 assert.ok(!polish.some(b=>b.id==='mill'));
});

test('completed Polish Folwarks provide five population, food dropoff and Feudal building progress',()=>{
 const run=game();
 assert.equal(run('capOf(0)'),10);
 run("globalThis.fol=addB(0,'folwark',45,24,true)");
 assert.equal(run('capOf(0)'),15);
 assert.equal(run("dropoffCompatible({t:0,ct:'f',sh:false},fol)"),true);
 run('S.age[0]=0');
 assert.equal(run('ageRequirements(0).count'),2,'the completed Folwark adds to the already existing Feudal prerequisites');
 run('fol.hp=0');
 assert.equal(run('capOf(0)'),10);
 assert.equal(run("dropoffCompatible({t:0,ct:'f',sh:false},fol)"),false);
});

test('Folwark food awards exactly once on nearby new owned farms, never on distant or unfinished sites',()=>{
 const run=game();
 run("globalThis.fol=addB(0,'folwark',42,24,true)");
 const before=run('S.res[0].f');
 run("globalThis.farm=addN('f',45,25,175,1);farm.t=0");
 assert.equal(run('grantFolwarkFarmFood(farm,0)'),18);
 assert.equal(run('grantFolwarkFarmFood(farm,0)'),0);
 assert.equal(run('S.res[0].f'),before+18);
 assert.equal(run('farm.amt'),157,'instant food comes out of the harvest');
 run("globalThis.far=addN('f',62,40,175,1);far.t=0");
 assert.equal(run('grantFolwarkFarmFood(far,0)'),0);
 run('fol.done=false');
 run("globalThis.unbuilt=addN('f',45,28,175,1);unbuilt.t=0");
 assert.equal(run('grantFolwarkFarmFood(unbuilt,0)'),0);
});

test('the fixed tick charges one reseed and collects from the new harvest only with a living Folwark',()=>{
 const run=game();
 run("S.humanTeams=[0,1];globalThis.fol=addB(0,'folwark',42,24,true);globalThis.farm=addN('f',45,25,175,1);farm.t=0;grantFolwarkFarmFood(farm,0);farm.amt=0;S.tech[0].coll=1;S.res[0].w=59");
 const food=run('S.res[0].f');
 run('step(1/30)');
 assert.equal(run('farm.amt'),0);
 assert.equal(run('S.res[0].w'),59);
 assert.equal(run('S.res[0].f'),food);
 run('S.res[0].w=60;step(1/30);step(1/30)');
 assert.equal(run('farm.amt'),225,'Horse Collar gives 250 food, split between the farm and stockpile');
 assert.equal(run('S.res[0].w'),0);
 assert.equal(run('S.res[0].f'),food+25);
 run('fol.hp=0;farm.amt=0;S.res[0].w=60;step(1/30)');
 assert.equal(run('farm.amt'),250);
 assert.equal(run('S.res[0].f'),food+25);
 assert.equal(run('farm.folwarkClaimed'),undefined);
});

test('an authenticated guest farm pays once and the checkpoint tracks its harvest claim',()=>{
 const run=game();
 run("S.civ=[0,35];globalThis.fol=addB(1,'folwark',42,24,true);globalThis.worker=addU(1,'vil',46.5,25.5);globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})");
 const send=(seq,frame)=>run(`host.receive({v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:${seq},frame:${frame},order:{type:'build',entities:[worker.netId],value:'farm',point:{x:45,y:25}}},'guest',${frame-4}).ok`);
 assert.equal(send(1,6),true);
 assert.deepEqual(copy(run,'S.res[1]'),{f:10000,w:10000,g:10000,s:10000});
 assert.equal(run('host.applyFrame(6)[0].ok'),true);
 assert.equal(run('S.nodes[0].amt'),157);
 assert.deepEqual(copy(run,'S.res[1]'),{f:10018,w:9940,g:10000,s:10000});
 assert.equal(send(2,7),true);
 assert.equal(run('host.applyFrame(7)[0].ok'),false);
 assert.deepEqual(copy(run,'S.res[1]'),{f:10018,w:9940,g:10000,s:10000});
 const checkpoint=run('CK_SIM_SYNC.worldCheckpoint(S,7).hash');
 run('delete S.nodes[0].folwarkClaimed');
 assert.notEqual(run('CK_SIM_SYNC.worldCheckpoint(S,7).hash'),checkpoint);
});

test('Szlachta Knight discount uses the correct live price and refunds pre-research payment',()=>{
 const run=game();
 assert.equal(copy(run,"unitTrainingCost(0,'knight')").g,75);
 const initial=run('S.res[0].g');
 assert.equal(run("train(stable,'knight')"),true);
 assert.equal(run('S.res[0].g'),initial-75);
 run('S.tech[0].ut35=1');
 assert.equal(copy(run,"unitTrainingCost(0,'knight')").g,30);
 assert.equal(run('cancelQ(stable)'),true);
 assert.equal(run('S.res[0].g'),initial);
 assert.equal(run("train(stable,'knight')"),true);
 assert.equal(run('stable.q[0].paidCost.g'),30);
 assert.equal(run('S.res[0].g'),initial-30);
 assert.equal(run('cancelQ(stable)'),true);
 assert.equal(run('S.res[0].g'),initial);
 assert.equal(copy(run,"unitTrainingCost(1,'knight')").g,75);
});

test('Polish Bloodlines and Scout-line research halve food while ordinary teams retain full prices',()=>{
 const run=game();
 for(const key of ['blood','lcav','wingedHussar']){
  const normal=run('TE.'+key+'.cost.f');
  assert.equal(copy(run,"researchCost({k:'stable',t:0},'"+key+"')").f,Math.ceil(normal/2));
  assert.equal(copy(run,"researchCost({k:'stable',t:1},'"+key+"')").f,normal);
 }
});

test('Polish Winged Hussar research upgrades fielded and queued Light Cavalry without repurchasing them',()=>{
 const run=game();
 assert.ok(run("rsOf(stable).includes('wingedHussar')&&!rsOf(stable).includes('huss')"));
 assert.equal(run("research(stable,'wingedHussar')"),false,'Light Cavalry is required');
 run("research(stable,'lcav');upB(stable,45);research(stable,'blood');upB(stable,TE.blood.t)");
 run("globalThis.other=addB(0,'stable',45,12,true);globalThis.rider=addU(0,'scout',21,28);globalThis.enemyScout=addU(1,'scout',23,28);globalThis.riderId=rider.netId;rider.hp-=12");
 assert.equal(run("train(other,'scout')"),true);
 run('upB(other,10)');
 const before=copy(run,'S.res[0]');
 assert.equal(run("train(stable,'winged')"),false);
 assert.equal(run("research(stable,'wingedHussar')"),true);
 assert.equal(run('S.res[0].f'),before.f-300);
 assert.equal(run('S.res[0].g'),before.g-800);
 run('upB(stable,59)');
 assert.equal(run('rider.k'),'scout');
 run('upB(stable,1)');
 assert.equal(run('rider.k'),'winged');
 assert.equal(run('rider.netId'),run('riderId'));
 assert.equal(run('rider.hp'),88);
 assert.equal(run('mhp(rider)'),100);
 assert.equal(run('enemyScout.k'),'scout');
 assert.equal(run("trOf(stable).includes('scout')"),false);
 assert.deepEqual(copy(run,'other.q[0]'),{k:'winged',t:20,paidCost:{f:80}});
 assert.equal(run("saveG(false,'winged_hussars')"),true);
 assert.equal(run("loadG(false,'winged_hussars')"),true);
 assert.equal(run("S.us.find(u=>u.netId===riderId).hp"),88);
 run("globalThis.loadedStable=S.bs.find(b=>b.k==='stable'&&b.q.length);upB(loadedStable,20)");
 assert.equal(run("S.us.filter(u=>u.k==='winged'&&u.hp===100).length"),1);
 assert.equal(run("train(loadedStable,'winged')"),true);
 assert.equal(run('loadedStable.q[0].t'),30);
 assert.equal(run('cancelQ(loadedStable)'),true);
 assert.equal(run('S.res[0].f'),before.f-300);
});

test('Lithuanians receive the full-price Winged Hussar while an unrelated civilization keeps Hussar',()=>{
 const run=game();
 run("S.civ=[32,2];S.tech=[{lcav:1},{lcav:1}];globalThis.foreignStable=addB(1,'stable',45,12,true);S.age[0]=2");
 assert.equal(run("research(stable,'wingedHussar')"),false,'Imperial Age is required');
 assert.equal(run("research(foreignStable,'wingedHussar')"),false);
 assert.equal(run("rsOf(foreignStable).includes('huss')"),true);
 run('S.age[0]=3');
 assert.deepEqual(copy(run,"researchCost(stable,'wingedHussar')"),{f:600,g:800});
 assert.equal(run("research(stable,'wingedHussar')"),true);
 run('upB(stable,60)');
 assert.equal(run("trOf(stable).includes('winged')"),true);
 assert.equal(run("trOf(foreignStable).includes('winged')"),false);
});

test('Winged Hussars deal the regional counters and resist conversion',()=>{
 const run=game();
 run("globalThis.rider=addU(0,'winged',21,28);globalThis.monk=addU(1,'mon',22,28);globalThis.warrior=addU(1,'warpriest',22,28);globalThis.hand=addU(1,'hcan',22,28);globalThis.infantry=addU(1,'mil',22,28)");
 const rawHit=target=>run(`(()=>{${target}.hp=500;dmgT(rider,${target});return 500-${target}.hp+combatArmor(${target},'m')})()`);
 assert.equal(rawHit('monk'),23);
 assert.equal(rawHit('warrior'),23);
 assert.equal(rawHit('hand'),13);
 assert.equal(rawHit('infantry'),9);
 assert.equal(run("combatArmor(rider,'m')"),1);
 assert.equal(run("combatArmor(rider,'p')"),2);
 assert.deepEqual(copy(run,'conversionWindow(rider)'),{min:8,max:10});
 assert.ok(run("spearLineBonus({t:1,k:'spear'},rider)>0&&camelLineBonus({t:1,k:'camel'},rider)>0"));
});

test('real Obuch attacks strip persistent defence without foreign or off-roster effects',()=>{
 const run=game();
 run("globalThis.att=addU(0,'obuch',21,26);globalThis.target=addU(1,'knight',22,26);target.hp=700");
 const first=run("combatArmor(target,'m')");
 assert.ok(first>0);
 run('dmgT(att,target)');
 assert.equal(run('target.obuchArmorShred'),1);
 assert.equal(run("combatArmor(target,'m')"),first-1);
 run('dmgT(att,target)');
 assert.equal(run('target.obuchArmorShred'),2);
 assert.equal(run("combatArmor(target,'m')"),0);
 run('S.civ[0]=0;dmgT(att,target)');
 assert.equal(run('target.obuchArmorShred'),2);
 run('S.civ[0]=35;dmgT({k:"obuch",t:0},target)');
 assert.equal(run('target.obuchArmorShred'),2);
});

test('Lechitic Legacy strikes nearby enemies only after actual researched Scout combat',()=>{
 const run=game();
 run("globalThis.att=addU(0,'scout',24,28);globalThis.primary=addU(1,'mil',25,28);globalThis.close=addU(1,'mil',25.45,28);globalThis.ally=addU(0,'mil',25.25,28);globalThis.far=addU(1,'mil',28,28);for(const u of [primary,close,ally,far])u.hp=700");
 run('S.tech[0].ut35p=1;dmgT(att,primary)');
 assert.ok(run('close.hp')<700);
 assert.equal(run('ally.hp'),700);
 assert.equal(run('far.hp'),700);
 run('S.tech[0].ut35p=0;close.hp=700;primary.hp=700;dmgT(att,primary)');
 assert.equal(run('close.hp'),700);
});

test('Polish team bonus improves Scout attacks on archers but not unrelated targets',()=>{
 const run=game();
 run("globalThis.att=addU(0,'scout',22,28);globalThis.enemy=addU(1,'arc',23,28);enemy.hp=700");
 const hit=()=>run("(()=>{enemy.hp=700;dmgT(att,enemy);return 700-enemy.hp})()");
 const polish=hit();
 run('S.civ[0]=0');
 assert.equal(polish-hit(),1);
});

test('current-build saves retain Polish Folwark, farm food claim, Obuch armour loss and research',()=>{
 const run=game();
 run("globalThis.fol=addB(0,'folwark',42,24,true);globalThis.farm=addN('f',45,25,175,1);farm.t=0;grantFolwarkFarmFood(farm,0);globalThis.ob=addU(0,'obuch',20,28);ob.obuchArmorShred=2;S.tech[0].ut35=1");
 assert.equal(run("saveG(false,'polish_current_build')"),true);
 run('S.civ[0]=0;S.us=[];S.bs=[];S.nodes=[];S.tech[0]={}');
 assert.equal(run("loadG(false,'polish_current_build')"),true);
 assert.equal(run('S.civ[0]'),35);
 assert.equal(run("S.bs.some(b=>b.k==='folwark'&&b.t===0)"),true);
 assert.equal(run("S.nodes.some(n=>n.fm&&n.folwarkClaimed===1)"),true);
 assert.equal(run("S.nodes.find(n=>n.fm).amt"),157);
 assert.equal(run("grantFolwarkFarmFood(S.nodes.find(n=>n.fm),0)"),0);
 assert.equal(run("S.us.some(u=>u.k==='obuch'&&u.obuchArmorShred===2)"),true);
 assert.equal(run('S.tech[0].ut35'),1);
});


test('technology-tree cost preview reads supplied research state, not unrelated live flags',()=>{
 const run=game();
 const normal=copy(run,"technologyTreeModel(0,S).buildings.find(b=>b.id==='stable').units.find(u=>u.id==='knight').cost");
 const preview=copy(run,"technologyTreeModel(0,{civ:[35,0],tech:[{ut35:1},{}],age:[3,3]}).buildings.find(b=>b.id==='stable').units.find(u=>u.id==='knight').cost");
 assert.equal(normal.g,75);
 assert.equal(preview.g,30);
 assert.equal(run('S.tech[0].ut35'),undefined,'preview cannot change real research state');
});

test('Polish and Lithuanian field upgrades match fresh Winged Hussars before and after Bloodlines',()=>{
 for(const civ of [35,32]){
  const run=game();
  run("S.civ[0]="+civ+";S.tech[0]={lcav:1};globalThis.oldRider=addU(0,'scout',21,28);oldRider.hp-=11");
  assert.equal(run("research(stable,'wingedHussar')"),true);
  run('upB(stable,60)');
  assert.equal(run("train(stable,'winged')"),true);
  run("upB(stable,30);globalThis.fresh=S.us.find(u=>u.k==='winged'&&u!==oldRider)");
  const stats=()=>copy(run,"[oldRider,fresh].map(u=>[u.k,u.hp,mhp(u),unitSpeed(u),combatArmor(u,'m'),combatArmor(u,'p')])");
  assert.deepEqual(stats(),[['winged',69,80,1.5,1,2],['winged',80,80,1.5,1,2]]);
  assert.equal(run("research(stable,'blood')"),true);
  run('upB(stable,TE.blood.t)');
  assert.deepEqual(stats(),[['winged',89,100,1.5,1,2],['winged',100,100,1.5,1,2]]);
 }
});

test('Polish villager healing follows age changes, stops at full health and stays faction specific',()=>{
 const run=game();
 run("globalThis.worker=addU(0,'vil',22,29);worker.hp=5");
 for(const [age,rate] of [0,10,15,20].entries()){
  const before=run('worker.hp');
  run(`S.age[0]=${age};upU(worker,6)`);
  assert.equal(run('worker.hp'),before+rate/10);
 }
 run('worker.hp=mhp(worker)-0.1;upU(worker,6)');
 assert.equal(run('worker.hp'),run('mhp(worker)'));
 run('S.civ[0]=0;worker.hp=5;upU(worker,6)');
 assert.equal(run('worker.hp'),5);
});

test('stone deliveries keep the full stone load and grant fractional Polish gold once',()=>{
 const run=game();
 run("globalThis.worker=addU(0,'vil',11,13)");
 const deliver=kind=>run(`Object.assign(worker,{o:'g',ct:'${kind}',car:10,ret:1,dropKey:dropoffKey(tc)});upU(worker,.1)`);
 const before=copy(run,'S.res[0]');
 deliver('s');
 assert.equal(run('S.res[0].s'),before.s+10);
 assert.equal(run('S.res[0].g'),before.g+10/3);
 assert.equal(run('worker.car'),0);
 deliver('s');deliver('s');deliver('w');
 run('S.civ[0]=0');
 deliver('s');
 assert.equal(run('S.res[0].s'),before.s+40);
 assert.ok(Math.abs(run('S.res[0].g')-before.g-10)<1e-8);
});

test('overlapping Folwarks split one harvest without duplicating upgraded farm food',()=>{
 const run=game();
 run("addB(0,'folwark',42,24,true);addB(0,'folwark',48,24,true)");
 for(const [i,key] of [null,'coll','plow','crop'].entries()){
  if(key)run(`S.tech[0].${key}=1`);
  const total=run('farmFood(0)'),before=run('S.res[0].f');
  run(`globalThis.field=addN('f',46,${24+i},farmFood(0),1);field.t=0`);
  assert.equal(run('grantFolwarkFarmFood(field,0)'),Math.round(total*.1));
  assert.equal(run('grantFolwarkFarmFood(field,0)'),0);
  assert.equal(run('field.amt+S.res[0].f')-before,total);
 }
});
