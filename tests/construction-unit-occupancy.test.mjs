import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 const network=['network-sync','network-commands'].map(n=>readFileSync(new URL('../js/'+n+'.js',import.meta.url),'utf8')).join('\n');
 vm.runInContext(source+'\n'+network+'\nglobalThis.run=code=>eval(code);',sandbox);
 sandbox.run(`seedOv=261211;kingdoms=2;start();S.civ=[0,0];S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.vs.fill(1);S.humanTeams=[0,1];S.age=[1,1];S.res[0]={f:2000,w:2000,g:2000,s:2000};S.res[1]={f:2000,w:2000,g:2000,s:2000};globalThis.builder=addU(0,'vil',8.5,10.5);globalThis.blocker=addU(0,'vil',10.5,10.5);`);
 return sandbox.run;
}
test('solid foundations and farms cannot immobilize a living unit on their footprint',()=>{
 const run=fixture();
 assert.equal(run("okPlace(0,'house',10,10)"),false);
 assert.equal(run("okPlace(0,'farm',10,10)"),false);
 assert.equal(run('!!path(blocker,gp(15.5,15.5,.6))'),true,'worker retains a real exit route');
 run('blocker.x=12;blocker.y=10.5');
 assert.equal(run("okPlace(0,'house',10,10)"),true,'the right footprint edge is outside the occupied tiles');
 run('blocker.x=10.5;blocker.y=12');
 assert.equal(run("okPlace(0,'house',10,10)"),true,'the bottom edge is outside');
});
test('ownership, death and garrison state are treated consistently for occupancy',()=>{
 const run=fixture();
 for(const team of [0,1]){
  run('blocker.t='+team);
  assert.equal(run("okPlace(0,'house',10,10)"),false,'a foreign unit must not be trapped either');
 }
 run('blocker.hp=0');assert.equal(run("okPlace(0,'house',10,10)"),true);
 run('blocker.hp=25;blocker.ld={}');assert.equal(run("okPlace(0,'house',10,10)"),true,'garrisoned passengers do not occupy a world tile');
});
test('solo A confirmation rejects occupied ground without spending, then builds after it clears',()=>{
 const run=fixture();
 run("mode='play';S.sel=[builder];place={k:'house'};const p=w2s(11,11);cur.x=p[0];cur.y=p[1];P=[];E=[];E[0]=true;playCtl(1/30)");
 assert.equal(run('S.bs.length'),0);assert.equal(run('S.res[0].w'),2000);
 assert.equal(run('place.ok'),false);
 run('blocker.x=14.5;E[0]=true;playCtl(1/30)');
 assert.equal(run('S.bs.length'),1);assert.equal(run('S.res[0].w'),1975);
 assert.equal(run("builder.o==='b'&&builder.tg===S.bs[0]"),true);
});
test('authenticated construction rejects occupied tiles atomically for either owner',()=>{
 for(const team of [0,1]){
  const run=fixture();run('builder.t='+team);
  const before=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
  assert.equal(run(`CK_GAME_COMMANDS.execute({type:'build',entities:[builder.netId],value:'house',point:{x:10,y:10}},${team},1)`),false);
  assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),before,'rejection changes no orders, resources, IDs or entities');
  run('blocker.x=14.5');
  assert.equal(run(`CK_GAME_COMMANDS.execute({type:'build',entities:[builder.netId],value:'house',point:{x:10,y:10}},${team},1)`),true);
  assert.equal(run(`S.res[${team}].w`),1975);
  assert.equal(run('S.bs.length'),1);
 }
});

test('Hunnic Camp Outposts reject occupied ground and charge the faction price once clear',()=>{
 const run=fixture();run('S.civ[0]=17;S.age[0]=0');
 const order=()=>run("CK_GAME_COMMANDS.execute({type:'build',entities:[builder.netId],value:'outpost',point:{x:10,y:10}},0,1)");
 const before=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
 assert.equal(order(),false);assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),before);
 run('blocker.x=14.5');
 assert.equal(order(),true);assert.equal(run('S.res[0].w'),1965);assert.equal(run('S.res[0].s'),2000);
 assert.equal(run("S.bs[0].k"),'outpost');
});

test('all four corners accept exact footprints and reject overflow, fog, terrain and occupants',()=>{
 const run=fixture();
 for(const k of ['house','wall','palisade','gate','farm']){
  const maxX=run('W-B.'+k+'.s'),maxY=run('H-B.'+k+'.s');
  for(const x of [0,maxX])for(const y of [0,maxY])
   assert.equal(run(`okPlace(0,'${k}',${x},${y})`),true,`${k} at ${x},${y}`);
  for(const [x,y] of [[-1,0],[0,-1],[maxX+1,0],[0,maxY+1],[.5,0],[0,.5]])
   assert.equal(run(`okPlace(0,'${k}',${x},${y})`),false);
 }
 for(const setup of ['S.ex[W*H-1]=0','S.wt[W*H-1]=1','S.g[W*H-1]=1','blocker.x=W-.5;blocker.y=H-.5']){
  run('S.ex.fill(1);S.wt.fill(0);S.g.fill(0);'+setup);
  assert.equal(run("okPlace(0,'house',W-2,H-2)"),false,setup);
 }
});

test('edge-to-edge walls close both routes around a barrier and reopen at a real gap',()=>{
 for(const vertical of [true,false]){
  const run=fixture();
  run(`S.us=[];globalThis.vertical=${vertical};
   globalThis.at=(along,across)=>vertical?[across,along]:[along,across];
   globalThis.lengthTiles=vertical?H:W;
   globalThis.raider=addU(1,'mil',...at(.5,3.5));
   globalThis.destination=gp(...at(.5,5.5),.6);
   globalThis.buildSegment=i=>{
    const [x,y]=at(i,4);
    if(!okPlace(0,'wall',x,y))throw Error('Rejected segment '+i);
    addB(0,'wall',x,y,true)
   };
   for(let i=1;i<lengthTiles-1;i++)buildSegment(i)`);
  assert.ok(run('path(raider,destination)'));
  run('buildSegment(0)');
  assert.ok(run('path(raider,destination)'),'opposite end is still open');
  run('buildSegment(lengthTiles-1)');
  assert.equal(run('path(raider,destination)'),null);
  run('mv(raider,...at(-1,0));mv(raider,...at(0,1))');
  assert.equal(run('raider.x===at(.5,3.5)[0]&&raider.y===at(.5,3.5)[1]'),true);
  run('S.bs.pop();const [gx,gy]=at(lengthTiles-1,4);S.g[gy*W+gx]=0');
  assert.ok(run('path(raider,destination)'));
 }
});

test('host verifies edge build orders before spending, including farms at the last tile',()=>{
 for(const team of [0,1]){
  const run=fixture();
  run(`builder.t=${team};builder.x=W-2.5;builder.y=H-1.5;addB(${team},"mill",15,15,true);
   globalThis.build=(value,x,y)=>CK_GAME_COMMANDS.execute({type:'build',entities:[builder.netId],value,point:{x,y}},${team},1)`);
  const before=run('CK_SIM_SYNC.worldCheckpoint(S,1).hash');
  assert.equal(run("build('house',W-1,H-2)"),false);
  assert.equal(run("build('farm',W,H-1)"),false);
  assert.equal(run('CK_SIM_SYNC.worldCheckpoint(S,1).hash'),before);
  assert.equal(run("build('farm',W-1,H-1)"),true);
  assert.equal(run('S.nd[W*H-1].t'),team);
  assert.equal(run('builder.tg===S.nd[W*H-1]'),true);
  assert.equal(run(`S.res[${team}].w`),1940);
 }
});

test('left stick reaches each corner tile and A confirms a reachable wall at the preview',()=>{
 const run=fixture();
 run("mode='play';S.sel=[builder];S.el.fill(0);P=[];E=[];RE=[];pad={axes:[0,0,0,0],buttons:[]}");
 for(const [dx,dy,x,y] of [[0,-1,0,0],[0,1,'W-1','H-1'],[-1,0,0,'H-1'],[1,0,'W-1',0]]){
  run(`ctr(W/2,H/2);place={k:'wall'};pad.axes=[${dx},${dy},0,0];E=[];
   for(let i=0;i<300;i++)playCtl(1/30)`);
  assert.equal(run(`place.ok&&place.x===${x}&&place.y===${y}`),true,`preview ${x},${y}`);
  run('E[0]=true;playCtl(1/30)');
  assert.equal(run(`builder.tg===S.bs.at(-1)&&builder.tg.x===${x}&&builder.tg.y===${y}`),true);
  assert.ok(run('path(builder,goalNear(builder.tg,1))'));
 }
});

test('corner dock requires real adjacent water and spawns on the in-bounds shoreline',()=>{
 const run=fixture();
 run('S.wt[W-1]=1');
 assert.equal(run("okPlace(0,'dock',0,0)"),false,'negative x cannot wrap into the preceding row');
 run('S.wt[B.dock.s]=1');
 assert.equal(run("okPlace(0,'dock',0,0)"),true);
 assert.deepEqual([...run("spawnPos(addB(0,'dock',0,0,true))")],[run('B.dock.s')+.5,.5]);
});
