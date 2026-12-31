import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

const read=name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8');
const setup=`
 seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;vm=0;
 startAge=1;startArmy=0;startRes=3;start();snd=0;S.humanTeams=[0,1];
 S.nodes=S.nodes.filter(n=>!(n.x>=18&&n.x<42&&n.y>=18&&n.y<42));
 for(let y=18;y<42;y++)for(let x=18;x<42;x++){const i=y*W+x;S.g[i]=0;S.gt[i]=0;S.wt[i]=0;S.nd[i]=null;S.ex[i]=1;}
 S.us=[];
 const worker=addU(0,'vil',21.5,21.5),soldier=addU(0,'mil',23.5,22.5);
 const guest=addU(1,'vil',30.5,21.5),target=addU(1,'mil',27.5,22.5),hidden=addU(1,'scout',60.5,60.5);
 const tree=addN('w',22,25,100,0);S.sel=[];
 S.res[0]={f:2000,w:2000,g:2000,s:2000};S.res[1]={f:2000,w:2000,g:2000,s:2000};
 const adapter=CK_GAME_COMMANDS;
 globalThis.run=code=>eval(code);
 globalThis.view=team=>CK_UNIT_MAP.project(S,team,W,H);
 globalThis.act=(order,team=0)=>adapter.execute(order,team,1);
 globalThis.ids={worker:worker.netId,soldier:soldier.netId,guest:guest.netId,target:target.netId,hidden:hidden.netId};
 globalThis.worldHash=()=>CK_SIM_SYNC.worldCheckpoint(S,1).hash;
`;
function fixture(initial=setup){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 vm.runInContext(source+'\n'+read('assets')+'\n'+read('network-sync')+'\n'+read('network-commands')+'\n'+read('network-unit-projection')+'\n'+read('network-unit-render')+'\n'+read('network-unit-map')+'\n'+initial,sandbox);return sandbox;
}
function mapFixture(c){
 const orders=[],draws=[],handlers={},canvas={style:{},setAttribute(){},addEventListener(name,fn){handlers[name]=fn},focus(){},
  getBoundingClientRect:()=>({left:0,top:0,width:680,height:680}),
  getContext:()=>new Proxy({},{get:(_,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):(...args)=>draws.push([key,...args])})};
 const description={textContent:''};
 const map=c.CK_UNIT_MAP.create({canvas,description,submit:order=>{orders.push(order);return{ok:true}},leave(){}});
 c.run('globalThis.testMap=null');c.testMap=map;c.run('testMap.refresh(S,0,W,H,true)');
 return{map,orders,draws,description,handlers,refresh:()=>c.run('testMap.refresh(S,0,W,H,true)')};
}
test('projected renderer releases retired sources even when its canvas draw throws',()=>{
 const c=fixture(),before=c.worldHash();let armed=false;
 const surface=c.document.createElement('canvas');surface.width=20;surface.height=30;
 const canvas={style:{},setAttribute(){},addEventListener(){},getContext:()=>new Proxy({},{get:(_,key)=>()=>{
  if(armed&&key==='fillRect'){c.retireGraphicsSurface(surface);throw Error('projected paint failed')}
 }})};
 const map=c.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:()=>({ok:false}),leave(){}});
 armed=true;assert.throws(()=>map.refresh(c.run('S'),0,c.run('W'),c.run('H'),true),/projected paint failed/);
 assert.equal(c.run('GRAPHICS_SURFACE_LIFETIME.depth'),0);assert.equal(c.run('GRAPHICS_SURFACE_LIFETIME.pending.size'),0);
 assert.equal(surface.width,1);assert.equal(c.worldHash(),before);
});

test('multiplayer camera uses right-stick zoom and left-stick pan without sending orders or changing the world',()=>{
 const c=fixture(),f=mapFixture(c),before=c.worldHash();
 const initial=f.map.viewport();f.map.control({}, {}, [0,0,1,0],.1);
 assert.equal(f.map.viewport().zoom,initial.zoom);
 f.map.control({}, {}, [0,0,0,-1],.1);assert.ok(f.map.viewport().zoom>initial.zoom);
 assert.ok(Math.abs((21.5-f.map.viewport().x)/f.map.viewport().width-21.5/72)<1e-8,'zoom preserves the world point under the reticle');
 const zoom=f.map.viewport().zoom;f.map.control({}, {6:true}, [0,0,0,-1],.1);
 assert.equal(f.map.viewport().zoom,zoom,'LT right-stick navigation is not reassigned to zoom');
 for(let i=0;i<20;i++)f.map.control({}, {}, [0,0,0,-1],.1);
 assert.equal(f.map.viewport().zoom,3);
 const focused=f.map.viewport();f.map.control({}, {}, [1,0,0,0],.1);
 assert.ok(f.map.viewport().x>focused.x,'left stick pans the cropped viewport');
 f.map.control({5:true},{5:true});assert.equal(f.map.viewport().overview,true);assert.equal(f.map.viewport().zoom,1);
 f.map.control({}, {}, [0,0,0,1],.1);f.map.control({1:true},{1:true});
 assert.equal(f.map.viewport().zoom,3,'closing overview restores the prior zoom');
 for(let i=0;i<30;i++)f.map.control({}, {}, [0,0,0,1],.1);
 assert.equal(f.map.viewport().zoom,.8);
 assert.ok(Number.isFinite(f.map.viewport().x));assert.ok(Number.isFinite(f.map.viewport().y));
 assert.equal(c.worldHash(),before);assert.deepEqual(f.orders,[]);
});

test('authenticated Line/Split reforms both teams with atomic ownership and route checks',()=>{
 for(const team of [0,1]){
  const c=fixture();
  const ids=Array.from(c.run(`globalThis.rank=[addU(${team},'mil',24.5,27.5),addU(${team},'arc',26.5,27.5)];rank.forEach(u=>u.st=4);rank.map(u=>u.netId)`));
  const originalSelection=c.run('S.sel'),soloFormation=c.run('fm');
  assert.equal(c.act({type:'formation',entities:ids,value:'split'},team),true);
  assert.equal(c.run("rank.every(u=>u.netFormation==='split')"),true);
  assert.notEqual(c.run('JSON.stringify(rank[0].p.at(-1))'),c.run('JSON.stringify(rank[1].p.at(-1))'));
  assert.equal(c.run('S.sel'),originalSelection);assert.equal(c.run('fm'),soloFormation);
  const before=c.worldHash();
  c.run("rank[0].netFormation='line'");assert.notEqual(c.worldHash(),before,'choice alone changes the checkpoint');
  c.run("rank[0].netFormation='split'");
  c.run('globalThis.originalPath=path;path=(u,g)=>u===rank[1]?null:originalPath(u,g)');
  assert.equal(c.act({type:'formation',entities:ids,value:'line'},team),false);
  assert.equal(c.worldHash(),before,'unreachable member cannot partly reform the other unit');
  c.run('path=originalPath');
  assert.equal(c.act({type:'formation',entities:ids,value:'line'},team),true);
  assert.equal(c.run("rank.every(u=>u.netFormation==='line')"),true);
  assert.notEqual(c.worldHash(),before,'formation choice is part of the checkpoint');
 }
});

test('formation packets reject invalid shapes and stale, civilian, loaded or foreign selections',()=>{
 for(const scenario of ['one','duplicate','civilian','foreign','loaded','dead','building','stale','value','extra']){
  const c=fixture();const extra=c.run("globalThis.mate=addU(0,'arc',24.5,24.5);mate.netId");
  const order={type:'formation',entities:[c.ids.soldier,extra],value:'split'};
  if(scenario==='one')order.entities.pop();
  if(scenario==='duplicate')order.entities[1]=order.entities[0];
  if(scenario==='civilian')order.entities[1]=c.ids.worker;
  if(scenario==='foreign')order.entities[1]=c.ids.target;
  if(scenario==='loaded')c.run('mate.ld={}');
  if(scenario==='dead')c.run('mate.hp=0');
  if(scenario==='building')order.entities[1]=c.run('S.bs[0].netId');
  if(scenario==='stale')c.run('S.us=S.us.filter(u=>u!==mate)');
  if(scenario==='value')order.value='teleport';
  if(scenario==='extra')order.point={x:2,y:2};
  const before=c.worldHash();assert.equal(c.act(order),false,scenario);assert.equal(c.worldHash(),before,scenario);
 }
});

test('land and naval formations retain separate centres and formation choice survives a save',()=>{
 const c=fixture();
 const ids=Array.from(c.run(`for(let y=30;y<42;y++)for(let x=18;x<42;x++)S.wt[y*W+x]=1;
  globalThis.rank=[addU(1,'mil',22.5,26.5),addU(1,'arc',24.5,26.5),addU(1,'gal',32.5,35.5),addU(1,'gal',34.5,35.5)];rank.forEach(u=>u.st=4);rank.map(u=>u.netId)`));
 assert.equal(c.act({type:'formation',entities:ids,value:'split'},1),true);
 assert.equal(c.run('rank.every(u=>u.p.every(([x,y])=>!!(S.wt[(y|0)*W+(x|0)]===1)===!!u.sh))'),true);
 assert.equal(c.run('saveG()'),true);assert.equal(c.run('loadG()'),true);
 assert.equal(c.run(`S.us.filter(u=>${JSON.stringify(ids)}.includes(u.netId)).every(u=>u.netFormation==='split')`),true);
});

test('military Y waits for release, submits no optimistic movement, and uses acknowledged formation',()=>{
 const c=fixture();c.run("globalThis.mate=addU(0,'mil',25.5,24.5)");const f=mapFixture(c);
 f.map.choose({x:23.5,y:22.5});f.map.choose({x:25.5,y:24.5},true);
 const selected=Array.from(f.map.selection()),before=c.worldHash();
 f.map.control({3:true},{3:true});assert.equal(f.orders.length,0);
 f.map.control({},{});assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'formation');assert.equal(f.orders[0].value,'split');
 assert.equal(c.worldHash(),before);assert.deepEqual(Array.from(f.map.selection()),selected);
 assert.equal(c.act(f.orders[0]),true);f.refresh();f.map.control({3:true},{3:true});f.map.control({},{});
 assert.equal(f.orders[1].value,'line');assert.ok(f.draws.some(d=>d[0]==='fillText'&&d[1]==='Y: Line / Split formation'));
});

test('Y formation cannot leak through cancellation, modifier menus, selection changes or suspension',()=>{
 for(const context of ['B','RT','LB','RB','cycle','suspend','pointer','selection','pending']){
  const c=fixture();c.run("globalThis.mate=addU(0,'mil',25.5,24.5)");const f=mapFixture(c);
  f.map.choose({x:23.5,y:22.5});f.map.choose({x:25.5,y:24.5},true);
  f.map.control({3:true},{3:true});
  if(context==='B')f.map.control({1:true},{3:true,1:true});
  if(context==='RT')f.map.control({7:true},{3:true,7:true});
  if(context==='LB')f.map.control({4:true},{3:true,4:true});
  if(context==='RB')f.map.control({5:true},{3:true,5:true});
  if(context==='cycle')f.map.control({14:true},{3:true,14:true});
  if(context==='suspend')f.map.suspend();
  if(context==='pointer')f.map.choose({x:23.5,y:22.5});
  if(context==='selection'){c.run('mate.hp=0');f.refresh();}
  if(context==='pending')c.run('testMap.refresh(S,0,W,H,false)');
  f.map.control({},{});assert.equal(f.orders.length,0,context);
 }
});

test('each team receives its own current sight, copied terrain/resources and only visible opponents',()=>{
 const c=fixture(),before=c.worldHash();c.run('S.vs.fill(1);S.ex.fill(1)');
 const view=c.view(0);
 assert.ok(view.battlefield.enemies.some(e=>e.id===c.ids.target));
 assert.ok(!view.battlefield.enemies.some(e=>e.id===c.ids.hidden),'shared solo fog must not reveal distant enemies');
 assert.ok(view.battlefield.tiles.some(t=>t.node?.kind==='w'));
 assert.ok(!view.battlefield.visible.includes(60*72+60));
 const cell=view.battlefield.tiles.find(t=>t.node);cell.node.amount=0;
 view.battlefield.enemies[0].x=0;view.battlefield.health[c.ids.worker].hp=0;
 assert.equal(c.run('tree.amt'),100);assert.equal(c.run('worker.hp'),25);
 assert.equal(c.worldHash(),before,'projection never mutates the simulation');
 c.run('target.x=60.5;target.y=60.5;guest.x=60.5;guest.y=60.5');
 assert.equal(c.view(0).battlefield.enemies.some(e=>e.id===c.ids.target),false);
});

test('attack execution rechecks current team sight, hostility and stance before changing any unit',()=>{
 const c=fixture(),order={type:'attack',entities:[c.ids.soldier],target:c.ids.target};
 c.run('target.x=60.5;target.y=60.5');
 assert.equal(c.act(order),false);assert.equal(c.run('soldier.o'),'i');
 c.run('target.x=27.5;target.y=22.5');
 assert.equal(c.act(order),true);assert.equal(c.run('soldier.tg===target'),true);
 c.run("soldier.o='i';soldier.tg=null;soldier.st=4");
 assert.equal(c.act(order),false);assert.equal(c.run('soldier.tg'),null);
 c.run("soldier.st=0;S.dip[0][1]=S.dip[1][0]='neutral'");
 assert.equal(c.act(order),false);
 assert.equal(c.act({type:'attack',entities:[c.ids.target],target:c.ids.soldier}),false,'cannot control the other team');
});

test('authenticated construction charges the owner once, completes through normal simulation and exposes paid training/research',()=>{
 for(const team of [0,1]){
  // An unrestricted draw can grant Man-at-Arms for free at startup.
  const c=fixture("civ=0;aiCiv=1;"+setup),builder=team?c.ids.guest:c.ids.worker,point=team?{x:30,y:25}:{x:23,y:26};
  const before=c.run('S.res['+team+'].w'),other=c.run('S.res['+(1-team)+'].w');
  const order={type:'build',entities:[builder],value:'bar',point};
  assert.equal(c.act(order,team),true);
  assert.equal(c.run('S.res['+team+'].w'),before-150);
  assert.equal(c.run('S.res['+(1-team)+'].w'),other);
  c.run("globalThis.building=S.bs.find(b=>b.k==='bar'&&b.t==="+team+");globalThis.builder=adapter.lookup("+JSON.stringify(builder)+");for(let i=0;i<1500;i++)upU(builder,1/30)");
  assert.equal(c.run('building.done'),true);
  const id=c.run('building.netId');
  assert.equal(c.act({type:'train',entities:[id],value:'mil'},team),true);
  assert.equal(c.run('building.q.length'),1);
  assert.equal(c.act({type:'cancel',entities:[id]},team),true);
  assert.equal(c.act({type:'research',entities:[id],value:'man'},team),true);
  assert.equal(c.run('building.rs.k'),'man');
  const b=c.view(team).buildings.find(b=>b.id===id);
  assert.ok(b.selectable&&b.commands.some(o=>o.value==='mil'));
 }
});

test('fog, prerequisites, collisions, budgets, forged types and unavailable builders reject construction without payment',()=>{
 for(const scenario of ['fog','age','prerequisite','occupied','resources','civilian','loaded','foreign','fractional','unknown']){
  const c=fixture();let order={type:'build',entities:[c.ids.worker],value:'bar',point:{x:23,y:26}};
  if(scenario==='fog')order.point={x:55,y:55};
  if(scenario==='age'){c.run('S.age[0]=0');order.value='tower';}
  if(scenario==='prerequisite')order.value='rng';
  if(scenario==='occupied')c.run('S.g[26*W+23]=1');
  if(scenario==='resources')c.run('S.res[0].w=0');
  if(scenario==='civilian')order.entities=[c.ids.soldier];
  if(scenario==='loaded')c.run('worker.ld={}');
  if(scenario==='foreign')order.entities=[c.ids.guest];
  if(scenario==='fractional')order.point.x+=.25;
  if(scenario==='unknown')order.value='tc';
  const before=c.worldHash();assert.equal(c.act(order),false,scenario);assert.equal(c.worldHash(),before,scenario);
 }
});

test('battlefield graphics and contextual A use sight-filtered targets without optimistic attacks',()=>{
 const c=fixture(),f=mapFixture(c),before=c.worldHash();
 f.map.choose({x:23.5,y:22.5});f.map.choose({x:27.5,y:22.5});
 assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'attack');assert.equal(f.orders[0].target,c.ids.target);
 assert.equal(c.worldHash(),before);assert.ok(f.draws.some(d=>d[0]==='ellipse'),'battlefield draws unit and building art');
 c.run('target.x=60.5;target.y=60.5');f.refresh();f.map.choose({x:27.5,y:22.5});
 assert.equal(f.orders[1].type,'move','a previously seen enemy is not retained as an attack target');
});

test('RT construction pages open a blueprint and submit a typed paid order; refresh retains the chosen page and preview',()=>{
 const c=fixture(),f=mapFixture(c),before=c.worldHash();
 assert.equal(c.run("adapter.buildOptions(S,0)[1][0].value"),'bar','existing Xbox Barracks sector is unchanged');
 assert.equal(c.run("adapter.buildOptions(S,0).flat().some(o=>o.value==='tc')"),true,'Town Centre remains an available blueprint regardless of page length');
 f.map.choose({x:21.5,y:21.5});f.map.control({7:true},{7:true});
 f.map.control({3:true},{7:true,3:true});f.refresh();
 f.map.control({0:true},{7:true,0:true});assert.equal(f.orders.length,0,'choosing a blueprint is not construction');
 f.map.control({},{});f.refresh();f.map.choose({x:24.5,y:27.5});
 assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'build');assert.equal(f.orders[0].value,'bar');
 assert.deepEqual({...f.orders[0].point},{x:23,y:26});assert.equal(c.worldHash(),before);
});

test('Urumi charge readiness is part of the world checksum',()=>{
 const c=fixture();
 c.run("S.civ[0]=37;globalThis.urumi=addU(0,'urumi',24.5,21.5)");
 const before=c.worldHash();
 c.run('urumi.urumiReadyAt++');
 assert.notEqual(c.worldHash(),before);
});

test('Thirisadai light-arrow state is part of the world checksum',()=>{
 const c=fixture();
 c.run("S.civ[0]=37;launchProjectile(addU(0,'thirisadai',24.5,21.5),target)");
 const before=c.worldHash();
 c.run('delete S.pj[1].a.thirisadaiSecondary');
 assert.notEqual(c.worldHash(),before);
});

test('terminal match state is part of the world checksum',()=>{
 const c=fixture(),before=c.worldHash();c.run("S.over='win';S.why='All hostile Town Centres have fallen'");
 const end=c.worldHash();assert.notEqual(end,before);c.run("S.why='Different result'");assert.notEqual(c.worldHash(),end);
});

test('visible resource IDs drive real harvesting and deposits without charging or controlling another team',()=>{
 const c=fixture();
 c.run("addB(0,'lumber',20,27,true);worker.x=21.5;worker.y=24.5;");
 const id=c.run('tree.netId'),before=c.run('S.res[0].w');
 assert.equal(c.CK_SIM_SYNC.validResourceId(id),true);
 assert.equal(c.CK_SIM_SYNC.validId(id),false,'resource IDs cannot become controllable entities');
 assert.equal(c.act({type:'gather',entities:[c.ids.worker],target:id}),true);
 assert.equal(c.run('S.res[0].w'),before);
 c.run('for(let i=0;i<1500;i++)upU(worker,1/30)');
 assert.ok(c.run('S.res[0].w')>before);assert.ok(c.run('tree.amt')<100);
 assert.equal(c.act({type:'gather',entities:[c.ids.guest],target:id}),false);
});

test('authenticated shore fishing accepts villagers and boats without granting deep-water access',()=>{
 const c=fixture();
 c.run(`for(let y=23;y<34;y++)for(let x=23;x<34;x++)S.wt[y*W+x]=1;
  globalThis.boat=addU(0,'fish',24.5,24.5);
  globalThis.shore={netId:nextNetworkEntityId('n'),k:'f',x:24,y:23,amt:200,fi:1,shoreFish:1};
  globalThis.deep={netId:nextNetworkEntityId('n'),k:'f',x:25,y:25,amt:300,fi:1};
  for(const n of [shore,deep]){S.nodes.push(n);S.nd[n.y*W+n.x]=n}
  worker.x=24.5;worker.y=22.5;`);
 const [boat,shore,deep]=['boat','shore','deep'].map(k=>c.run(k+'.netId'));
 assert.equal(c.view(0).battlefield.tiles.find(tile=>tile.node?.id===shore).node.shoreFish,true);
 assert.equal(c.act({type:'gather',entities:[c.ids.worker],target:deep}),false);
 assert.equal(c.act({type:'gather',entities:[c.ids.worker],target:shore}),true);
 assert.equal(c.act({type:'gather',entities:[boat],target:shore}),true);
 assert.equal(c.run('worker.tg===shore&&boat.tg===shore'),true);
});

test('gathering rejects hidden, depleted, replaced, mismatched and unreachable resources without partial mutations',()=>{
 for(const scenario of ['hidden','depleted','replaced','military','unreachable','foreign-farm']){
  const c=fixture(),id=c.run('tree.netId');
  if(scenario==='hidden')c.run('tree.x=60;tree.y=60;S.nd[60*W+60]=tree');
  if(scenario==='depleted')c.run('tree.amt=0');
  if(scenario==='replaced')c.run('S.nd[tree.y*W+tree.x]={...tree}');
  if(scenario==='unreachable')c.run('S.g.fill(1);S.g[(worker.y|0)*W+(worker.x|0)]=0');
  if(scenario==='foreign-farm')c.run("tree.fm=1;tree.t=1;tree.k='f'");
  const before=c.worldHash(),who=scenario==='military'?c.ids.soldier:c.ids.worker;
  assert.equal(c.act({type:'gather',entities:[who],target:id}),false,scenario);
  assert.equal(c.worldHash(),before,scenario);
 }
});

test('resource IDs survive list reordering and validated save/load without reusing counters',()=>{
 const c=fixture();c.run('ensureResourceIds();S.nodes.reverse()');
 const id=c.run('tree.netId');
 assert.equal(c.run('adapter.lookup('+JSON.stringify(id)+')===tree'),true);
 assert.equal(c.act({type:'gather',entities:[c.ids.worker],target:id}),true);
 const hash=c.worldHash();assert.equal(c.run('saveG()'),true);assert.equal(c.run('loadG()'),true);
 assert.equal(c.worldHash(),hash);
 assert.equal(c.run('S.us.find(u=>u.netId==='+JSON.stringify(c.ids.worker)+').tg.netId'),id);
 assert.equal(c.run("validSavedNetworkIds({us:[],bs:[],nodes:[{netId:'n7'},{netId:'n7'}],netNext:8})"),false);
 assert.equal(c.run("validSavedNetworkIds({us:[],bs:[],nodes:[{netId:'n7'}],netNext:7})"),false);
});

test('contextual A submits resource gathering and keeps hidden deposits out of the drawing projection',()=>{
 const c=fixture(),f=mapFixture(c),before=c.worldHash();
 f.map.choose({x:21.5,y:21.5});f.map.choose({x:22.5,y:25.5});
 assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'gather');
 assert.equal(f.orders[0].target,c.run('tree.netId'));assert.equal(c.worldHash(),before);
});

test('contextual A submits a tree attack from the battlefield view without changing the map before host execution',()=>{
 const c=fixture();c.run("globalThis.elephant=addU(0,'ballistaEle',20.5,25.5)");
 const f=mapFixture(c),before=c.worldHash();
 f.map.choose({x:20.5,y:25.5});f.map.choose({x:22.5,y:25.5});
 assert.equal(f.orders.length,1);
 assert.equal(f.orders[0].type,'attack');
 assert.equal(f.orders[0].target,c.run('tree.netId'));
 assert.match(f.description.textContent,/Tree cutting submitted/);
 assert.equal(c.worldHash(),before);
 assert.equal(c.act(f.orders[0]),true);
 c.run('for(let i=0;i<20&&!S.pj.length;i++)upU(elephant,DT);pjs(1)');f.refresh();
 assert.equal(c.view(0).battlefield.tiles.find(t=>t.index===25*72+22).node,null);
});

test('multiplayer tree targeting uses completed Onager research by team',()=>{
 const c=fixture();
 const ids=Array.from(c.run("[addU(0,'mang',18.5,25.5).netId,addU(1,'mang',30.5,25.5).netId]"));
 const f=mapFixture(c);
 f.map.choose({x:18.5,y:25.5});f.map.choose({x:22.5,y:25.5});
 assert.equal(f.orders[0].type,'move');
 c.run('S.tech[0].onager=1');f.refresh();
 assert.deepEqual(Array.from(c.view(0).battlefield.treeCutters),[ids[0]]);
 assert.equal(c.view(1).battlefield.treeCutters.includes(ids[1]),false);
 f.map.choose({x:22.5,y:25.5});
 assert.equal(f.orders[1].type,'attack');
 assert.equal(c.act(f.orders[1]),true);
 assert.equal(c.act({...f.orders[1],entities:[ids[1]]},1),false);
});

test('multiplayer Attack Ground validates the full selection and uses the siege wheel target mode',()=>{
 const c=fixture();
 const id=c.run("globalThis.siege=addU(0,'mang',20.5,25.5);siege.netId");
 const order={type:'attack-ground',entities:[id],point:{x:24.5,y:25.5}};
 const before=c.worldHash();
 for(const invalid of [{...order,entities:[id,c.ids.soldier]}, {...order,point:{x:72,y:25}},
  {...order,point:{x:NaN,y:25}}, {...order,target:c.ids.target}])assert.equal(c.act(invalid),false);
 assert.equal(c.act(order,1),false);
 assert.equal(c.worldHash(),before);
 c.run('siege.st=2');
 assert.equal(c.act({...order,point:{x:50,y:25}}),false,'Stand ground cannot seek a firing position');
 c.run('siege.st=0');
 const f=mapFixture(c);
 f.map.choose({x:20.5,y:25.5});
 const commands=c.view(0).units.find(u=>u.id===id).commands;
 const index=commands.findIndex(item=>item.type==='attack-ground');
 assert.ok(index>=0);
 const angle=index/commands.length*Math.PI*2-Math.PI/2;
 f.map.control({7:true},{7:true});
 f.map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
 assert.match(f.description.textContent,/impact point/);
 f.map.control({},{});
 f.map.choose(order.point);
 assert.deepEqual(JSON.parse(JSON.stringify(f.orders[0])),order);
 assert.equal(c.worldHash(),before);
 assert.equal(c.act(f.orders[0]),true);
 assert.equal(c.run("siege.o==='ag'&&siege.ag.x===24.5"),true);
 const ordered=c.worldHash();c.run('siege.ag.x+=.5');assert.notEqual(c.worldHash(),ordered);
 assert.equal(c.act({type:'stop',entities:[id]}),true);
 assert.equal(c.run('siege.o'),'i');
});

test('the multiplayer Trebuchet wheel submits owned unit setup and projects the two forms',()=>{
 const c=fixture();
 const id=c.run("globalThis.treb=addU(0,'treb',20.5,25.5);treb.netId");
 const order={type:'trebuchet-mode',entities:[id],value:'unpack'};
 const f=mapFixture(c),before=c.worldHash();
 assert.equal(c.act(order,1),false);
 assert.equal(c.act({...order,entities:[id,c.ids.soldier]}),false);
 assert.equal(c.act({...order,value:'instant'}),false);
 assert.equal(c.worldHash(),before);
 f.map.choose({x:20.5,y:25.5});
 const projected=c.view(0).units.find(u=>u.id===id);
 assert.equal(projected.pose.packed,true);
 const index=projected.commands.findIndex(o=>o.type==='trebuchet-mode'&&o.value==='unpack');
 const angle=index/projected.commands.length*Math.PI*2-Math.PI/2;
 f.map.control({7:true},{7:true});
 f.map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
 assert.deepEqual(JSON.parse(JSON.stringify(f.orders[0])),order);
 assert.equal(c.worldHash(),before);
 assert.equal(c.act(f.orders[0]),true);
 c.run('upU(treb,TREBUCHET_SETUP_TIME)');f.refresh();
 assert.equal(c.view(0).units.find(u=>u.id===id).pose.packed,undefined);
 assert.equal(c.run("treb.o==='i'&&treb.trebPacked===false"),true);
});

test('garrison orders board living owned units, hide passengers and unload through the normal safe placement routine',()=>{
 for(const team of [0,1]){
  const c=fixture();
  c.run("globalThis.shelter=addB("+team+",'tc',24,27,true);globalThis.passenger="+(team?'guest':'worker')+";passenger.x=21.5;passenger.y=21.5");
  const uid=c.run('passenger.netId'),bid=c.run('shelter.netId');
  const order={type:'garrison',entities:[uid],target:bid};
  assert.equal(c.act(order,team),true);c.run('for(let i=0;i<600&&!passenger.ld;i++)upU(passenger,1/30)');
  assert.equal(c.run('passenger.ld===shelter'),true);
  assert.equal(c.view(team).units.some(u=>u.id===uid),false);
  assert.equal(c.view(team).buildings.find(b=>b.id===bid).passengers,1);
  assert.ok(c.view(team).buildings.find(b=>b.id===bid).commands.some(o=>o.type==='unload'));
  assert.equal(c.act({type:'stop',entities:[uid]},team),false,'loaded units cannot be commanded independently');
  assert.equal(c.act({type:'unload',entities:[bid]},team),true);
  assert.equal(c.run('passenger.ld'),null);assert.equal(c.run('shelter.cg.length'),0);
  assert.equal(c.view(team).units.some(u=>u.id===uid),true);
  assert.equal(c.run('S.wt[(passenger.y|0)*W+(passenger.x|0)]'),0);
 }
});

test('invalid garrison and repair targets, routes, capacity, manifests and ownership reject without any mutation',()=>{
 for(const scenario of ['foreign','ally-garrison','unfinished','full','hidden','loaded','ship','self','unreachable','manifest']){
  const c=fixture();
  c.run("globalThis.shelter=addB(0,'tc',24,27,true)");
  let order={type:'garrison',entities:[c.ids.worker],target:c.run('shelter.netId')};
  if(scenario==='foreign')c.run('shelter.t=1');
  if(scenario==='ally-garrison')c.run("shelter.t=1;S.dip[0][1]=S.dip[1][0]='ally'");
  if(scenario==='unfinished')c.run('shelter.done=false');
  if(scenario==='full')c.run("for(let i=0;i<GAR.tc;i++){const u=addU(0,'vil',24,27);u.ld=shelter;(shelter.cg=shelter.cg||[]).push(u)}");
  if(scenario==='hidden')c.run('shelter.x=60;shelter.y=60;S.bs=S.bs.filter(b=>b!==shelter)');
  if(scenario==='loaded')c.run('worker.ld=shelter');
  if(scenario==='ship')c.run("worker.k='gal';worker.sh=1");
  if(scenario==='self')order.target=c.ids.worker;
  if(scenario==='unreachable')c.run('for(let y=19;y<=23;y++)for(let x=19;x<=23;x++)if(x===19||x===23||y===19||y===23)S.g[y*W+x]=1');
  if(scenario==='manifest')c.run('shelter.cg=[guest];guest.ld=shelter');
  const before=c.worldHash();assert.equal(c.act(order),false,scenario);assert.equal(c.worldHash(),before,scenario);
 }
});

test('Feitoria repairs pay gold and stone from each allied worker’s kingdom and scale by crew',()=>{
 const c=fixture();
 c.run(`S.civ=[42,26];S.age=[3,3];S.dip[0][1]=S.dip[1][0]='ally';
  worker.x=23.5;worker.y=25.5;guest.x=24.5;guest.y=24.5;
  globalThis.exchange=addB(1,'feitoria',24,25,true);exchange.hp=2000;
  S.tech[0].crane=1;
  globalThis.priceBefore=S.res.map(({g,s,w})=>[g,s,w]);`);
 const id=c.run('exchange.netId');
 assert.equal(c.act({type:'repair',entities:[c.ids.worker],target:id}),true);
 assert.equal(c.act({type:'repair',entities:[c.ids.guest],target:id},1),true);
 c.run('upU(worker,1);upU(guest,1)');
 assert.equal(c.run('exchange.hp'),2018.75);
 for(const [seat,hp] of [[0,12.5],[1,6.25]]){
  const spend=JSON.parse(c.run(`JSON.stringify(priceBefore[${seat}].map((amount,i)=>amount-S.res[${seat}][['g','s','w'][i]]))`));
  assert.ok(Math.abs(spend[0]-hp*175/2700*.75)<1e-9);
  assert.ok(Math.abs(spend[1]-hp*150/2700*.75)<1e-9);
  assert.equal(spend[2],0);
 }
 c.run('S.res[0].g=0;upU(worker,1);upU(guest,1)');
 assert.equal(c.run('exchange.hp'),2031.25,'the affordable worker takes over at the full repair rate');
 c.run('S.res[1].s=0;upU(guest,5)');
 assert.equal(c.run('exchange.hp'),2031.25,'repair needs both resources');
});

test('authenticated repairs restore damaged buildings and ships and can finish an existing foundation',()=>{
 for(const team of [0,1]){
  for(const kind of ['house','foundation','ship']){
   const c=fixture();c.run("globalThis.repairer="+(team?'guest':'worker')+";repairer.x=23.5;repairer.y=25.5;globalThis.damaged="+(kind==='ship'?"addU("+team+",'gal',24.5,25.5)":"addB("+team+",'house',24,25,"+(kind!=='foundation')+")")+";damaged.hp=10");
   const uid=c.run('repairer.netId'),tid=c.run('damaged.netId'),before=c.run('damaged.hp');
   if(kind==='foundation')c.run('damaged.pr=B.house.bt-.02');
   assert.equal(c.act({type:'repair',entities:[uid],target:tid},team),true);
   c.run('upU(repairer,1/30)');
   assert.ok(c.run('damaged.hp')>before,kind);
   if(kind==='foundation')assert.equal(c.run('damaged.done'),true);
  }
 }
 const c=fixture();c.run("globalThis.damaged=addB(1,'house',24,25,true);damaged.hp=10;S.dip[0][1]=S.dip[1][0]='ally'");
 assert.equal(c.act({type:'repair',entities:[c.ids.worker],target:c.run('damaged.netId')}),true,'villagers can assist allied buildings');
 c.run('damaged.hp=damaged.mh');const before=c.worldHash();
 assert.equal(c.act({type:'repair',entities:[c.ids.worker],target:c.run('damaged.netId')}),false);
 assert.equal(c.worldHash(),before);
 assert.equal(c.act({type:'repair',entities:[c.ids.soldier],target:c.run('damaged.netId')}),false);
});

test('villagers repair siege in solo and multiplayer, paying for the HP they restore',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(0,'ram',23.5,21.5);ram.hp=30;globalThis.helper=addU(0,'vil',23.5,23.5);S.sel=[worker]");
 assert.equal(c.run('orderSel(ram,ram.x,ram.y)&&worker.o===\'rep\''),true);
 assert.equal(c.run('unitVisualPose(worker,0).state'),3,'the two-tile repair range plays the work pose');
 assert.equal(c.act({type:'repair',entities:[c.run('helper.netId')],target:c.run('ram.netId')}),true);
 c.run('upU(worker,1);upU(helper,1)');
 assert.equal(c.run('ram.hp'),34.6875,'the first worker restores 3.125 HP and the second half as much');
 assert.equal(c.run('2000-S.res[0].w'),2.5);
 assert.equal(c.run('2000-S.res[0].g'),1.171875);
 c.run("globalThis.id=ram.netId;globalThis.villagerId=worker.netId;globalThis.hp=ram.hp");
 assert.equal(c.run("saveG(false,'siege-repair')&&loadG(false,'siege-repair')"),true);
 assert.equal(c.run("globalThis.loadedRam=S.us.find(u=>u.netId===id);globalThis.loadedWorker=S.us.find(u=>u.netId===villagerId);loadedWorker.o==='rep'&&loadedWorker.tg===loadedRam&&loadedRam.hp===hp"),true);
 c.run('S.res[0].g=.125;upU(loadedWorker,1)');
 assert.equal(c.run('loadedRam.hp-hp'),.5,'limited gold funds a proportional repair');
 assert.equal(c.run('S.res[0].g'),0);
 c.run('upU(loadedWorker,1)');
 assert.equal(c.run("loadedWorker.o==='i'&&loadedRam.hp===hp+.5"),true);
});

test('siege repairs respect ownership, civ prices, unit types and a clear route',()=>{
 const c=fixture();
 c.run("S.civ[0]=40;globalThis.engine=addU(0,'scor',28.5,21.5);engine.hp=10;S.dip[0][1]=S.dip[1][0]='ally'");
 const order={type:'repair',entities:[c.ids.guest],target:c.run('engine.netId')};
 assert.equal(c.act(order,1),true);
 const spent=c.run("upU(guest,1);(2000-S.res[1].g)-3.125*unitTrainingCost(0,'scor').g/(2*mhp(engine))");
 assert.ok(Math.abs(spent)<1e-9,'the repairing team pays the owner’s discounted price');
 assert.equal(c.run('S.res[0].g'),2000);
 const denied=[
  "engine.k='ballistaEle'", "engine.k='petard'", "engine.k='knight'", 'engine.hp=mhp(engine)',
  'engine.ld=worker', 'engine.hp=0', "S.dip[0][1]=S.dip[1][0]='neutral'",
  "S.dip[0][1]=S.dip[1][0]='enemy'", 'guest.sh=1;guest.k=\'gal\'', 'guest.k=\'serjeant\'',
  'for(let y=18;y<25;y++)for(let x=25;x<32;x++)S.g[y*W+x]=1',
 ];
 for(const scenario of denied){
  c.run("engine.k='scor';engine.hp=10;engine.ld=null;guest.k='vil';guest.sh=0;S.dip[0][1]=S.dip[1][0]='ally';"+scenario);
  const before=c.worldHash();assert.equal(c.act(order,1),false,scenario);assert.equal(c.worldHash(),before,scenario);
 }
});

test('AI gives safe wounded siege one available villager near home',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(1,'ram',30.5,23.5);ram.hp=40;globalThis.home=addB(1,'tc',34,21,true);globalThis.runRepair=threats=>aiRepairSiege([guest],[ram],[],home,threats)");
 assert.equal(c.run("runRepair([worker,target]);guest.o==='i'"),true);
 assert.equal(c.run("runRepair([]);guest.o==='rep'&&guest.tg===ram"),true);
 assert.equal(c.run('upU(guest,1);ram.hp'),43.125);
});

test('ram crews board, travel and add infantry-only speed and building damage until unloading',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(0,'ram',24.5,22.5);globalThis.bow=addU(0,'arc',23.5,23.5);globalThis.wall=addB(1,'wall',28,22,true);globalThis.baseSpeed=unitSpeed(ram);globalThis.wallHP=wall.hp;dmgT(ram,wall);globalThis.damage=wallHP-wall.hp;wall.hp=wallHP;S.sel=[worker,soldier,bow]");
 assert.equal(c.run('orderSel(ram,ram.x,ram.y)'),true);
 c.run('for(let i=0;i<130;i++)for(const u of [worker,soldier,bow])upU(u,1/30)');
 assert.equal(c.run('ram.cg.length===3&&ram.cg.every(u=>u.ld===ram)'),true);
 assert.equal(c.run('ramInfantryCount(ram)'),1);
 assert.ok(c.run('Math.abs(unitSpeed(ram)-baseSpeed-.05)<1e-9'));
 assert.equal(c.run('dmgT(ram,wall);wallHP-wall.hp-damage'),10);
 assert.ok(c.view(0).units.find(u=>u.id===c.run('ram.netId')).commands.some(o=>o.type==='unload'));
 assert.equal(c.view(0).units.some(u=>u.id===c.ids.soldier),false);
 assert.equal(c.run("S.sel=[ram];orderSel(null,28.5,26.5);for(let i=0;i<200;i++)step(1/30);ram.cg.every(u=>u.x===ram.x&&u.y===ram.y)"),true);
 assert.equal(c.run("S.sel=[ram];openMenu();menu.items.find(o=>o.l.startsWith('Unload ram')).fn();ram.cg.length"),0);
 assert.equal(c.run('[worker,soldier,bow].every(u=>!u.ld)&&new Set([worker,soldier,bow].map(u=>(u.y|0)*W+(u.x|0))).size===3'),true);
 assert.equal(c.run('unitSpeed(ram)'),c.run('baseSpeed'));
});

test('ram orders enforce six reservations, passenger eligibility, and single-owner carriers',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(1,'ram',31.5,24.5);globalThis.crew=Array.from({length:7},()=>addU(1,'spear',30.5,23.5));globalThis.knight=addU(1,'knight',30.5,23.5)");
 const target=c.run('ram.netId'),crew=Array.from(c.run('crew.map(u=>u.netId)'));
 const board=entities=>c.act({type:'garrison',entities,target},1);
 for(const denied of [crew,[c.run('knight.netId')],[c.ids.worker]]){
  const before=c.worldHash();assert.equal(board(denied),false);assert.equal(c.worldHash(),before);
 }
 assert.equal(board(crew.slice(0,6)),true);
 const before=c.worldHash();assert.equal(board(crew.slice(6)),false);assert.equal(c.worldHash(),before);
 c.run('crew.slice(0,6).forEach(u=>upU(u,1/30))');
 assert.equal(c.run('ram.cg.length'),6);
 c.run("globalThis.boat=addU(1,'trn',32.5,24.5);S.wt[24*W+32]=1");
 assert.equal(c.act({type:'garrison',entities:[target],target:c.run('boat.netId')},1),false);
 assert.equal(c.act({type:'unload',entities:[target]},0),false);
 assert.equal(c.act({type:'unload',entities:[target]},1),true);
 assert.equal(c.run('ram.cg.length'),0);
});

test('ram crew saves preserve passengers and lethal hits release them on free land',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(0,'ram',24.5,22.5);globalThis.ramID=ram.netId;orderSiegeBoarding(ram,[soldier]);upU(soldier,1/30)");
 assert.equal(c.run("saveG(false,'ram-crew')&&loadG(false,'ram-crew')"),true);
 assert.equal(c.run("globalThis.loadedRam=S.us.find(u=>u.netId===ramID);globalThis.loadedCrew=loadedRam.cg[0];loadedCrew.netId===soldier.netId&&loadedCrew.ld===loadedRam"),true);
 c.run(`for(const corrupt of [j=>j.us.find(u=>u.netId===ramID).cg.push(j.us.find(u=>u.netId===ramID).cg[0]),
  j=>j.us.find(u=>u.netId===ramID).cg=[],j=>j.us.find(u=>u.netId===soldier.netId).k='knight']){
  const j=JSON.parse(localStorage.getItem('ram-crew'));corrupt(j);localStorage.setItem('bad-crew',JSON.stringify(j));
  if(loadG(false,'bad-crew'))throw Error('Invalid ram crew save loaded');
 }`);
 c.run("loadedRam.hp=1;dmgT({k:'mil',t:1,x:25,y:22},loadedRam)");
 assert.equal(c.run('loadedRam.hp<=0&&loadedRam.cg.length===0&&loadedCrew.hp>0&&!loadedCrew.ld'),true);
 assert.equal(c.run('S.wt[(loadedCrew.y|0)*W+(loadedCrew.x|0)]!==1&&!S.g[(loadedCrew.y|0)*W+(loadedCrew.x|0)]'),true);
});

test('a staged AI assault loads nearby infantry for a push against a fortification',()=>{
 const c=fixture();
 c.run("globalThis.ram=addU(1,'ram',31.5,24.5);globalThis.wall=addB(0,'wall',20,23,true);globalThis.crew=Array.from({length:7},()=>addU(1,'spear',30.5,24.5));aiBoardRamEscorts({stg:{siegeT:wall},wu:[ram,...crew]});crew.forEach(u=>upU(u,1/30))");
 assert.equal(c.run('ramInfantryCount(ram)'),2);
 assert.equal(c.run("crew.slice(2).every(u=>!u.ld&&u.o!=='B')"),true);
});

test('Castle Age Siege Towers train and deliver their crew past a living wall after reload',()=>{
 const c=fixture();
 c.run("globalThis.shop=addB(0,'siege',20,28,true);globalThis.wall=addB(1,'wall',26,23,true);globalThis.tower=addU(0,'siegeTower',23.5,23.5);soldier.x=22.5;soldier.y=23.5;worker.x=23.5;worker.y=22.5");
 const train={type:'train',entities:[c.run('shop.netId')],value:'siegeTower'};
 assert.equal(c.act(train),false);
 c.run('S.age[0]=2;globalThis.wood=S.res[0].w;globalThis.gold=S.res[0].g');
 assert.equal(c.act(train),true);
 assert.equal(c.run('wood-S.res[0].w'),100);assert.equal(c.run('gold-S.res[0].g'),120);
 assert.equal(c.run("CIV.slice(0,MEDIEVAL_CIV_COUNT).every((_,i)=>trOf(shop,[i],[{}],[2]).includes('siegeTower'))"),true);
 const id=c.run('tower.netId'),wall=c.run('wall.netId');
 assert.equal(c.act({type:'garrison',entities:[c.ids.soldier,c.ids.worker],target:id}),true);
 assert.equal(c.run('upU(soldier,1/30);upU(worker,1/30);tower.cg.length'),2);
 assert.equal(c.run('unitSpeed(tower)'),.96);
 assert.equal(c.run("combatArmor(tower,'p')===100&&combatArmor(tower,'m')===-2"),true);
 assert.equal(c.act({type:'wall-cross',entities:[id],target:wall}),true);
 assert.equal(c.run("saveG(false,'tower-crossing')&&loadG(false,'tower-crossing')"),true);
 assert.equal(c.run(`globalThis.restoredTower=S.us.find(u=>u.netId==='${id}');globalThis.restoredWall=S.bs.find(b=>b.netId==='${wall}');globalThis.crew=restoredTower.cg.slice();restoredTower.o==='sw'&&restoredTower.tg===restoredWall`),true);
 assert.equal(c.run("for(let i=0;i<250&&restoredTower.o==='sw';i++)upU(restoredTower,1/30);crew.every(u=>u.x>restoredWall.x+1&&!u.ld)&&new Set(crew.map(u=>[u.x,u.y].join())).size===2"),true);
 assert.equal(c.run('restoredWall.hp'),300);
 assert.equal(c.run('restoredTower.cg.length'),0);
});

test('Siege Tower landing rejects gates, terrain gaps, additional walls, and invalid crews',()=>{
 const c=fixture();
 c.run("globalThis.tower=addU(0,'siegeTower',24.5,22.5);globalThis.wall=addB(1,'wall',26,22,true);soldier.x=24.5;soldier.y=22.5;orderSiegeBoarding(tower,[soldier]);upU(soldier,1/30)");
 const id=c.run('tower.netId'),wall=c.run('wall.netId');
 const order={type:'wall-cross',entities:[id],target:wall};
 for(const source of ["wall.k='gate'",'wall.done=false','wall.hp=0','wall.x=60',
  'S.wt[22*W+27]=1','S.g[22*W+27]=1','S.nd[22*W+27]={k:\'w\'}',"S.dip[0][1]=S.dip[1][0]='ally'"]){
  c.run("wall.k='wall';wall.done=true;wall.hp=300;wall.x=26;S.wt[22*W+27]=0;S.g[22*W+27]=0;S.nd[22*W+27]=null;S.dip[0][1]=S.dip[1][0]='enemy';"+source);
  const before=c.worldHash();assert.equal(c.act(order),false,source);assert.equal(c.worldHash(),before,source);
 }
 c.run("S.dip[0][1]=S.dip[1][0]='enemy';globalThis.knight=addU(0,'knight',24.5,22.5)");
 assert.equal(c.act({type:'garrison',entities:[c.run('knight.netId')],target:id}),false);
 assert.equal(c.act(order,1),false);
 assert.equal(c.act(order),true);
 c.run('S.g[22*W+27]=1;for(let i=0;i<150;i++)upU(tower,1/30)');
 assert.equal(c.run("soldier.ld===tower&&tower.o==='i'&&tower.cg.length===1"),true);
});

test('the Siege Tower wheel targets hostile walls, and AI can send aboard troops',()=>{
 const c=fixture();
 c.run("globalThis.tower=addU(0,'siegeTower',24.5,22.5);globalThis.wall=addB(1,'palisade',26,22,true);soldier.x=24.5;soldier.y=22.5;orderSiegeBoarding(tower,[soldier]);upU(soldier,1/30)");
 const id=c.run('tower.netId'),wall=c.run('wall.netId'),f=mapFixture(c),before=c.worldHash();
 f.map.choose({x:24.5,y:22.5});
 const options=c.view(0).units.find(u=>u.id===id).commands;
 const index=options.findIndex(o=>o.type==='wall-cross');
 assert.ok(index>=0);
 const angle=index/options.length*Math.PI*2-Math.PI/2;
 f.map.control({7:true},{7:true});
 f.map.control({0:true},{7:true,0:true},[Math.cos(angle),Math.sin(angle)]);
 f.map.control({},{});
 f.map.choose({x:26.5,y:22.5});
 assert.deepEqual(JSON.parse(JSON.stringify(f.orders[0])),{type:'wall-cross',entities:[id],target:wall});
 assert.equal(c.worldHash(),before);
 assert.equal(c.act(f.orders[0]),true);
 c.run("globalThis.aiTower=addU(1,'siegeTower',30.5,26.5);globalThis.aiWall=addB(0,'wall',33,26,true);globalThis.aiCrew=[addU(1,'mil',30.5,25.5),addU(1,'spear',30.5,27.5)];aiSiegeTowerOrders(1,new Set([aiWall]),[aiTower,...aiCrew]);aiCrew.forEach(u=>upU(u,1/30));aiSiegeTowerOrders(1,new Set([aiWall]),[aiTower,...aiCrew])");
 assert.equal(c.run("aiTower.cg.length===2&&aiTower.o==='sw'"),true);
});

test('authenticated training and projection agree on the Inca Slinger price and eligibility',()=>{
 const c=fixture();
 c.run("S.civ=[21,0];S.age=[2,2];globalThis.range=addB(0,'rng',22,27,true);globalThis.enemyRange=addB(1,'rng',30,27,true)");
 const order={type:'train',entities:[c.run('range.netId')],value:'slinger'};
 assert.equal(c.act({...order,entities:[c.run('enemyRange.netId')]},1),false);
 assert.equal(c.act(order,1),false);
 const entry=c.view(0).buildings.find(b=>b.id===order.entities[0]).commands.find(o=>o.value==='slinger');
 assert.deepEqual(JSON.parse(JSON.stringify(entry.cost)),{f:38,w:25});
 assert.equal(c.act(order),true);
 assert.equal(c.run('2000-S.res[0].f'),38);
 assert.equal(c.run('2000-S.res[0].w'),25);
});

test('Imperial Barracks share Condottiero recruitment only with current Italian allies',()=>{
 const c=fixture();
 c.run("S.civ=[15,0];S.age=[3,2];globalThis.italian=addB(0,'bar',20,27,true);globalThis.ally=addB(1,'bar',30,27,true);S.dip[0][1]=S.dip[1][0]='ally'");
 const own=c.run('italian.netId'),ally=c.run('ally.netId');
 const order=(id)=>({type:'train',value:'condottiero',entities:[id]});
 const deck=()=>c.view(1).buildings.find(b=>b.id===ally).commands.find(o=>o.value==='condottiero');
 assert.match(deck().locked,/Imperial/);
 assert.equal(c.act(order(ally),1),false);
 c.run('S.age[1]=3');
 assert.deepEqual(JSON.parse(JSON.stringify(deck().cost)),{f:50,g:35});
 assert.equal(c.run("unitTrainingUnlock(ally,'condottiero',{...S,dip:createDiplomacy(2)}).state"),'locked','projection cannot borrow an alliance from the running world');
 assert.equal(c.act(order(ally),0),false);
 assert.equal(c.act(order(ally),1),true);
 assert.equal(c.act(order(own),0),true);
 assert.equal(c.run('1950===S.res[1].f&&1965===S.res[1].g&&ally.q[0].t===18'),true);
 c.run("S.dip[0][1]=S.dip[1][0]='neutral'");
 assert.equal(deck(),undefined);
 assert.equal(c.act(order(ally),1),false);
 assert.equal(c.run("saveG(false,'condo-queue')&&loadG(false,'condo-queue')"),true);
 assert.equal(c.run("globalThis.loadedBarracks=S.bs.find(b=>b.t===1&&b.k==='bar'&&b.q[0]?.k==='condottiero');upB(loadedBarracks,18.1);S.us.some(u=>u.t===1&&u.k==='condottiero')"),true);
});

test('Condottieri gain Italian armour and their attack bonus applies to actual gunpowder targets',()=>{
 const c=fixture();
 c.run("S.civ=[15,0];S.tech=[{},{}];S.el.fill(0);globalThis.condo=addU(0,'condottiero',24,24);globalThis.foreign=addU(1,'condottiero',26,24);globalThis.cannon=addU(1,'hcan',25,24);globalThis.archer=addU(1,'arc',25,25);globalThis.damage=(a,b)=>{const hp=b.hp;dmgT(a,b);const loss=hp-b.hp;b.hp=hp;return loss}");
 assert.equal(c.run("combatArmor(condo,'m')===2&&combatArmor(condo,'p')===1&&combatArmor(foreign,'m')===1&&combatArmor(foreign,'p')===0"),true);
 assert.equal(c.run('damage(condo,cannon)-damage(condo,archer)'),10);
 assert.equal(c.run("GUNPOWDER_UNITS.has('turtle')&&!GUNPOWDER_UNITS.has('ram')"),true);
 assert.equal(c.run("S.tech[0].armI=1;combatArmor(condo,'m')"),3);
 assert.equal(c.run('unitSpeed(condo)'),1.2);
 assert.equal(c.run('slingerCounter(condo)'),4);
});

test('an Italian AI queues Condottieri when gunpowder units threaten its army',()=>{
 const c=fixture();
 c.run("S.civ=[0,15];S.age=[3,3];globalThis.bar=addB(1,'bar',28,27,true);globalThis.powder=[addU(0,'hcan',25,22),addU(0,'jan',25,23)];aiPlanMilitaryTraining(1,{my:[guest],vil:[guest],arm:[],bl:[bar],tc:bar,R:S.res[1],humanArmy:powder,humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}})");
 assert.equal(c.run('bar.q[0]?.k'),'condottiero');
});

test('the multiplayer Dock and Attack Ground wheel expose the Dromon to eligible owners',()=>{
 const c=fixture();
 c.run("S.civ=[3,0];S.age=[3,3];S.wt.fill(1);globalThis.harbour=addB(0,'dock',20,27,true);globalThis.foreign=addB(1,'dock',30,27,true);globalThis.dromon=addU(0,'dromon',24.5,25.5)");
 const dock=c.run('harbour.netId');
 const option=c.view(0).buildings.find(b=>b.id===dock).commands.find(o=>o.value==='dromon');
 assert.deepEqual(JSON.parse(JSON.stringify(option.cost)),{w:175,g:150});
 assert.equal(c.act({type:'train',entities:[c.run('foreign.netId')],value:'dromon'},1),false);
 assert.equal(c.act({type:'train',entities:[dock],value:'dromon'}),true);
 const ship=c.run('dromon.netId');
 assert.ok(c.view(0).units.find(u=>u.id===ship).commands.some(o=>o.type==='attack-ground'));
 assert.equal(c.act({type:'attack-ground',entities:[ship],point:{x:30.5,y:25.5}}),true);
 c.run('upU(dromon,1/30)');
 assert.equal(c.run('S.pj.length===5&&S.pj.every(p=>p.ground)'),true);
});

test('the host validates Longship costs and the Elite Dock upgrade for Vikings',()=>{
 const c=fixture();
 c.run("S.civ=[7,0];S.age=[2,3];S.wt.fill(1);globalThis.harbour=addB(0,'dock',20,27,true);globalThis.foreign=addB(1,'dock',30,27,true)");
 const dock=c.run('harbour.netId'),foreign=c.run('foreign.netId');
 const option=c.view(0).buildings.find(b=>b.id===dock).commands.find(o=>o.value==='longship');
 assert.deepEqual(JSON.parse(JSON.stringify(option.cost)),{w:85,g:43});
 assert.equal(c.act({type:'train',entities:[foreign],value:'longship'},1),false);
 assert.equal(c.act({type:'research',entities:[dock],value:'eliteLongship'}),false);
 assert.equal(c.act({type:'train',entities:[dock],value:'longship'}),true);
 c.run('upB(harbour,25);S.age[0]=3');
 assert.equal(c.act({type:'research',entities:[foreign],value:'eliteLongship'},1),false);
 assert.equal(c.act({type:'research',entities:[dock],value:'eliteLongship'}),true);
 c.run('upB(harbour,60)');
 const view=c.view(0),ship=view.units.find(u=>u.kind==='longship');
 assert.equal(view.battlefield.health[ship.id].maxHp,130);
 assert.equal(ship.pose.elite,true);
 assert.equal(view.buildings.find(b=>b.id===dock).commands.find(o=>o.value==='longship').label,'Elite Longship');
 c.run("globalThis.longship=S.us.find(u=>u.k==='longship');globalThis.enemyShip=addU(1,'gal',longship.x+2,longship.y)");
 assert.equal(c.act({type:'attack',entities:[ship.id],target:c.run('enemyShip.netId')}),true);
 c.run('upU(longship,1/30)');
 assert.equal(c.run('S.pj.filter(p=>p.a.longshipSecondary===true).length'),3);
 const volleyHash=c.worldHash();
 c.run('delete S.pj[1].a.longshipSecondary');
 assert.notEqual(c.worldHash(),volleyHash,'the checkpoint includes the secondary arrow marker');
});

test('Burmese Hulk tiers use authenticated Dock orders and project the researched hull',()=>{
 const c=fixture();
 c.run("S.civ=[27,0];S.age=[3,3];S.wt.fill(1);globalThis.harbour=addB(0,'dock',20,27,true);globalThis.foreign=addB(1,'dock',30,27,true)");
 const dock=c.run('harbour.netId'),foreign=c.run('foreign.netId');
 const send=(type,value,entity=dock,seat=0)=>c.act({type,entities:[entity],value},seat);
 assert.equal(send('train','hulk',foreign,0),false,'cannot train at another player dock');
 assert.equal(send('train','hulk',foreign,1),true);
 assert.equal(send('research','warHulk',foreign,0),false);
 const research=c.view(0).buildings.find(b=>b.id===dock).commands.filter(o=>o.type==='research');
 assert.equal(research.find(o=>o.value==='warHulk').label,'Medium Warships');
 assert.equal(research.find(o=>o.value==='carrack').label,'Heavy Warships');
 assert.equal(research.some(o=>o.value==='galleon'||o.value==='fastFire'),false);
 c.run("globalThis.galley=addU(0,'gal',21,30);globalThis.fireGalley=addU(0,'fire',22,30);galley.hp-=10");
 assert.equal(send('research','carrack'),false);
 assert.equal(send('train','hulk'),true);
 c.run('upB(harbour,42)');
 const ship=c.view(0).units.find(u=>u.kind==='hulk');
 assert.equal(ship.pose.hulkTier,0);
 assert.equal(send('research','warHulk'),true);
 c.run('upB(harbour,50)');
 assert.equal(c.view(0).units.find(u=>u.id===ship.id).pose.hulkTier,1);
 assert.equal(send('research','carrack'),true);
 c.run('upB(harbour,65)');
 const view=c.view(0);
 assert.equal(view.units.find(u=>u.id===ship.id).pose.hulkTier,2);
 assert.equal(view.units.find(u=>u.id===ship.id).label,'Carrack');
 assert.equal(view.battlefield.health[ship.id].maxHp,135);
 const galley=c.run('galley.netId'),fire=c.run('fireGalley.netId');
 assert.equal(view.units.find(u=>u.id===galley).label,'Galleon');
 assert.equal(view.units.find(u=>u.id===fire).label,'Fire Ship');
 assert.deepEqual(JSON.parse(JSON.stringify(view.battlefield.health[galley])),{hp:145,maxHp:155});
 assert.deepEqual(JSON.parse(JSON.stringify(view.battlefield.health[fire])),{hp:120,maxHp:120});
 assert.equal(view.buildings.find(b=>b.id===dock).commands.find(o=>o.value==='hulk').label,'Carrack');
});

test('Burmese University naval armour is paid once per tier and persists through reload',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[1,3];S.el.fill(0);
  globalThis.univ=addB(0,'univ',20,27,true);globalThis.foreign=addB(1,'univ',30,27,true);
  globalThis.dock=addB(0,'dock',24,27,true);
  globalThis.hulk=addU(0,'hulk',22,30);globalThis.transport=addU(0,'trn',23,30);
  globalThis.enemy=addU(1,'gal',25,30);
  globalThis.damage=()=>{const hp=hulk.hp;dmgT(enemy,hulk);const lost=hp-hulk.hp;hulk.hp=hp;return lost};`);
 const send=(key,b='univ',seat=0)=>c.act({type:'research',entities:[c.run(b+'.netId')],value:key},seat);
 assert.equal(send('careening'),false,'Castle Age required');
 assert.equal(send('careening','dock'),false,'University required');
 assert.equal(send('careening','foreign',0),false,'foreign University remains unauthorized');
 assert.equal(send('careening','foreign',1),true,'Franks have the source tech too');
 c.run('S.age[0]=2');
 const base=c.run('damage()'),melee=c.run("combatArmor(hulk,'m')"),transportArmor=c.run("combatArmor(transport,'p')");
 const funds=JSON.parse(c.run('JSON.stringify(S.res[0])'));
 assert.equal(send('careening'),true);
 assert.equal(funds.f-c.run('S.res[0].f'),100);
 assert.equal(funds.g-c.run('S.res[0].g'),200);
 c.run('upB(univ,49)');
 assert.equal(c.run('damage()'),base);
 c.run('upB(univ,1)');
 assert.equal(c.run('damage()'),base-1);
 assert.equal(send('careening'),false);
 assert.equal(send('dryDock'),false,'Imperial Age required');
 c.run('S.age[0]=3');
 assert.equal(send('dryDock'),true);
 c.run('upB(univ,60)');
 assert.equal(c.run('damage()'),base-2);
 assert.equal(c.run("combatArmor(hulk,'m')"),melee);
 assert.equal(c.run("combatArmor(transport,'p')"),transportArmor+2);
 assert.equal(c.run("combatArmor(enemy,'p')"),3);
 assert.equal(c.run("saveG(false,'ck-naval-armour')&&loadG(false,'ck-naval-armour')"),true);
 assert.equal(c.run("combatArmor(addU(0,'hulk',27,30),'p')"),3);
});

test('Burmese University ship speed upgrades stack on the current hull and survive reload',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[1,3];S.wt.fill(1);S.nd.fill(null);
  globalThis.univ=addB(0,'univ',20,27,true);globalThis.foreign=addB(1,'univ',30,27,true);
  globalThis.hulk=addU(0,'hulk',22,30);globalThis.fisher=addU(0,'fish',23,30);
  globalThis.fire=addU(0,'fire',24,30);globalThis.enemy=addU(1,'gal',25,30);
  globalThis.speed=()=>[hulk,fisher,fire,enemy].map(u=>unitSpeed(u));`);
 const send=(key,b='univ',seat=0)=>c.act({type:'research',entities:[c.run(b+'.netId')],value:key},seat);
 const speeds=()=>JSON.parse(c.run('JSON.stringify(speed())'));
 const base=speeds(),check=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9);
 assert.equal(send('clinkerConstruction'),false);
 c.run('S.age[0]=3');
 assert.equal(send('carvelHull'),false,'requires completed Clinker Construction');
 assert.equal(send('clinkerConstruction','foreign',0),false);
 assert.equal(send('clinkerConstruction','foreign',1),true);
 assert.equal(send('clinkerConstruction'),true);
 c.run('upB(univ,49)');
 assert.deepEqual(speeds(),base);
 c.run('upB(univ,1)');
 speeds().forEach((speed,i)=>check(speed,i===3?base[i]:base[i]*1.1));
 assert.equal(send('carvelHull'),true);
 c.run('upB(univ,60);S.tech[0].warHulk=1;S.tech[0].carrack=1');
 const [hulk,fishing,fire,enemy]=speeds();
 check(hulk,1.52*1.21);check(fishing,base[1]*1.21);check(fire,1.47*1.21);check(enemy,base[3]);
 c.run("hulk.p=[[28,30]];hulk.o='m';walk(hulk,.5)");
 check(c.run('hulk.x'),22+hulk*.5);
 assert.equal(c.run("saveG(false,'ck-naval-speed')&&loadG(false,'ck-naval-speed')"),true);
 check(c.run("unitSpeed(S.us.find(u=>u.k==='hulk'))"),hulk);
});

test('Burmese fishing research changes live harvest and return capacity through save and reload',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[0,3];
  globalThis.shoal=Object.assign(addN('f',25,30,500,0),{fi:1});
  S.wt.fill(1);globalThis.dock=addB(0,'dock',20,27,true);
  globalThis.foreign=addB(1,'dock',30,27,true);
  globalThis.boat=addU(0,'fish',24.5,30.5);
  globalThis.guestBoat=addU(1,'fish',27.5,30.5);
  globalThis.harvest=()=>{const before=boat.car;upU(boat,1);return boat.car-before};`);
 const send=(key,b='dock',seat=0)=>c.act({type:'research',entities:[c.run(b+'.netId')],value:key},seat);
 const dock=c.run('dock.netId'),boat=c.run('boat.netId');
 assert.equal(c.act({type:'train',entities:[dock],value:'fish'}),true);
 assert.equal(c.run('S.res[0].w'),1925);
 assert.equal(c.run('dock.q[0].t'),40);
 c.run('upB(dock,39)');
 assert.equal(c.run("S.us.filter(u=>u.k==='fish'&&u.t===0).length"),1);
 c.run('upB(dock,1)');
 assert.deepEqual(Array.from(c.run(`(()=>{
  const newShip=S.us.find(u=>u.k==='fish'&&u.t===0&&u!==boat);
  return [newShip.hp,unitSpeed(newShip),unitSight(newShip),combatArmor(newShip,'m'),combatArmor(newShip,'p')];
 })()`)),[50,1.26,5,1,1]);
 assert.equal(c.view(0).battlefield.attackers.includes(boat),false);
 assert.equal(c.act({type:'attack',entities:[boat],target:c.run('guestBoat.netId')}),false);
 assert.equal(send('fishingLines'),false);
 assert.equal(send('fishingLines','foreign',0),false);
 assert.equal(send('fishingLines','foreign',1),true);
 c.run('S.age[0]=1');
 assert.equal(c.act({type:'gather',entities:[c.run('boat.netId')],target:c.run('shoal.netId')}),true);
 const capacity=c.run('gatherCapacity(boat)'),base=c.run('harvest()');
 const check=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
 assert.equal(send('gillnets'),false);
 assert.equal(send('fishingLines'),true);
 c.run('upB(dock,19)');
 check(c.run('harvest()'),base);
 c.run('upB(dock,1)');
 check(c.run('harvest()'),base*1.1);
 assert.equal(c.run('gatherCapacity(boat)'),capacity+5);
 assert.equal(send('gillnets'),false);
 c.run('S.age[0]=2');
 assert.equal(send('gillnets'),true);
 c.run('upB(dock,30)');
 check(c.run('harvest()'),base*1.21);
 assert.equal(c.run('gatherCapacity(boat)'),capacity+10);
 assert.equal(c.run('gatherCapacity(guestBoat)'),capacity);
 assert.equal(c.run('gatherCapacity(worker)'),capacity);
 c.run('boat.car=gatherCapacity(boat)-.1;harvest()');
 assert.equal(c.run('boat.ret'),1,'boat returns after filling its upgraded cargo');
 assert.equal(c.run("saveG(false,'ck-fishing-upgrades')&&loadG(false,'ck-fishing-upgrades')"),true);
 assert.equal(c.run(`gatherCapacity(S.us.find(u=>u.netId===${JSON.stringify(boat)}))`),capacity+10);
 const fresh=c.run(`S.us.find(u=>u.k==='fish'&&u.t===0&&u.netId!==${JSON.stringify(boat)}).netId`);
 assert.equal(c.act({type:'garrison',entities:[fresh],target:dock}),true);
 c.run(`globalThis.fresh=S.us.find(u=>u.netId===${JSON.stringify(fresh)});upU(fresh,1/30)`);
 assert.equal(c.run('fresh.ld?.k'), 'dock');
});

test('Burmese Demolition Rafts upgrade independently and use wider live blasts',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[1,3];S.wt.fill(1);S.el.fill(0);
  globalThis.dock=addB(0,'dock',20,27,true);globalThis.foreign=addB(1,'dock',32,27,true);
  globalThis.raft=addU(0,'demo',22,30);raft.hp-=7;
  globalThis.targetShip=addU(1,'gal',23,30);
  globalThis.edgeShip=addU(1,'gal',24.75,30);
  globalThis.friendly=addU(0,'gal',23,30.5);`);
 const dock=c.run('dock.netId'),foreign=c.run('foreign.netId'),raft=c.run('raft.netId');
 const send=(type,value,entity=dock,team=0)=>c.act({type,entities:[entity],value},team);
 const label=()=>c.view(0).units.find(u=>u.id===raft).label;
 assert.equal(label(),'Demolition Raft');
 assert.equal(send('research','demolitionShip'),false);
 assert.equal(send('research','demolitionShip',foreign,0),false,'foreign producer remains unauthorized');
 assert.equal(send('research','demolitionShip',foreign,1),true,'the Frankish fleet also has the source Castle rank');
 assert.equal(send('train','demo'),true);
 assert.equal(c.run('dock.q[0].t'),45);
 assert.equal(c.run('S.res[0].w'),1955);
 assert.equal(c.run('S.res[0].g'),1920);
 assert.equal(c.run('cancelQ(dock)'),true);
 assert.equal(c.run('S.res[0].g'),2000);
 c.run(`globalThis.spare=addU(0,'demo',22,30);
  spare.o='a';spare.tg=targetShip;`);
 assert.equal(c.run('detonateShip(spare)'),true);
 assert.equal(c.run('mhp(targetShip)-targetShip.hp'),75);
 assert.equal(c.run('edgeShip.hp'),c.run('mhp(edgeShip)'));
 c.run('S.age[0]=2;targetShip.hp=mhp(targetShip)');
 assert.equal(send('research','warHulk'),true);
 c.run('upB(dock,50)');
 assert.equal(label(),'Demolition Raft');
 assert.equal(send('research','demolitionShip'),true);
 assert.equal(c.run('S.res[0].w'),1825);
 assert.equal(c.run('S.res[0].g'),1825);
 c.run('upB(dock,19)');
 assert.equal(label(),'Demolition Raft');
 c.run('upB(dock,1)');
 assert.equal(label(),'Demolition Ship');
 assert.equal(c.run('raft.hp'),43);
 assert.equal(c.run('mhp(raft)'),50);
 assert.equal(c.run('unitSpeed(raft)'),1.52);
 assert.equal(c.run("combatArmor(raft,'m')"),1);
 assert.equal(send('research','demolitionShip'),false);
 assert.equal(send('train','demo'),true);
 assert.equal(c.run('dock.q[0].t'),31);
 assert.equal(c.run("saveG(false,'ck-demolition')&&loadG(false,'ck-demolition')"),true);
 assert.equal(label(),'Demolition Ship');
 const savedRaft='S.us.find(u=>u.netId==='+JSON.stringify(raft)+')';
 c.run(`globalThis.loadedRaft=${savedRaft};globalThis.loadedTarget=S.us.find(u=>u.netId===targetShip.netId);
  globalThis.loadedEdge=S.us.find(u=>u.netId===edgeShip.netId);
  globalThis.loadedFriendly=S.us.find(u=>u.netId===friendly.netId);`);
 assert.equal(c.act({type:'attack',entities:[raft],target:c.run('loadedTarget.netId')}),true);
 c.run('upU(loadedRaft,1/30)');
 assert.equal(c.run('loadedRaft.hp'),0);
 assert.equal(c.run('mhp(loadedTarget)-loadedTarget.hp'),95);
 assert.equal(c.run('mhp(loadedEdge)-loadedEdge.hp'),95);
 assert.equal(c.run('loadedFriendly.hp'),c.run('mhp(loadedFriendly)'));
});

test('Burmese Heated Shot strengthens actual defensive arrows against ships',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[1,3];S.el.fill(0);S.us=[];
  globalThis.university=addB(0,'univ',20,27,true);
  globalThis.foreign=addB(1,'univ',30,27,true);
  globalThis.tower=addB(0,'tower',23,28,true);
  globalThis.castle=addB(0,'castle',22,34,true);
  globalThis.enemyShip=addU(1,'gal',26.5,32.5);
  globalThis.enemySoldier=addU(1,'mil',52,52);
  globalThis.volley=(building,target)=>{
   const hp=target.hp;building.cd=0;upB(building,1/30);pjs(1);
   const damage=hp-target.hp;target.hp=hp;return damage;
  };`);
 const university=c.run('university.netId'),foreign=c.run('foreign.netId');
 const send=(value,entities=[university],team=0)=>c.act({type:'research',entities,value},team);
 assert.equal(send('heatedShot'),false);
 assert.equal(send('heatedShot',[foreign],1),false);
 c.run('S.age[0]=2');
 const baseTower=c.run('volley(tower,enemyShip)'),baseCastle=c.run('volley(castle,enemyShip)');
 assert.ok(baseTower>0&&baseCastle>0);
 assert.equal(send('heatedShot'),true);
 assert.equal(c.run('S.res[0].f'),1650);
 assert.equal(c.run('S.res[0].g'),1900);
 c.run('upB(university,29)');
 assert.equal(c.run('volley(tower,enemyShip)'),baseTower);
 c.run('upB(university,1)');
 assert.equal(c.run('volley(tower,enemyShip)'),baseTower+6);
 assert.equal(c.run('volley(castle,enemyShip)'),baseCastle+4);
 assert.equal(send('heatedShot'),false);
 c.run('enemyShip.x=48;enemySoldier.x=26.5;enemySoldier.y=32.5');
 const landDamage=c.run('volley(tower,enemySoldier)');
 assert.equal(c.run('S.tech[0].heatedShot=0;volley(tower,enemySoldier)'),landDamage);
 c.run('S.tech[0].heatedShot=1');
 c.run('enemyShip.x=26.5;enemySoldier.x=52');
 for(const [key,age,bonus] of [['gtow',2,9],['keep',3,10]]){
  c.run('S.age[0]='+age);
  assert.equal(send(key),true);
  c.run(`upB(university,TE.${key}.t)`);
  const heated=c.run('volley(tower,enemyShip)');
  const unheated=c.run('S.tech[0].heatedShot=0;volley(tower,enemyShip)');
  assert.equal(heated,unheated+bonus);
  c.run('S.tech[0].heatedShot=1');
 }
 const damage=c.run('volley(tower,enemyShip)');
 const tower=c.run('tower.netId'),ship=c.run('enemyShip.netId');
 assert.equal(c.run("saveG(false,'ck-heated-shot')&&loadG(false,'ck-heated-shot')"),true);
 assert.equal(c.run(`volley(S.bs.find(b=>b.netId===${JSON.stringify(tower)}),S.us.find(u=>u.netId===${JSON.stringify(ship)}))`),damage);
});

test('Dock shelter uses five owned Fishing Ships, fires live arrows and unloads into water',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[2,2];S.el.fill(0);
  for(let y=29;y<41;y++)for(let x=18;x<42;x++)S.wt[y*W+x]=1;
  globalThis.dock=addB(0,'dock',24,28,true);
  globalThis.boats=Array.from({length:6},(_,i)=>addU(0,'fish',22.5+i,33.5));
  globalThis.foeShip=addU(1,'gal',29.5,30.5);
  globalThis.foreignBoat=addU(1,'fish',35.5,34.5);
  globalThis.warship=addU(0,'gal',29.5,32.5);`);
 const dock=c.run('dock.netId'),ids=Array.from(c.run('boats.map(ship=>ship.netId)'));
 const shelter=(entities,team=0)=>c.act({type:'garrison',entities,target:dock},team);
 const unload=()=>c.act({type:'unload',entities:[dock]});
 const preview=mapFixture(c);
 preview.map.refresh(c.run('S'),0,c.run('W'),c.run('H'),true);
 preview.map.choose({x:22.5,y:33.5});
 preview.map.choose({x:25,y:29});
 assert.equal(preview.orders.at(-1)?.type,'garrison');
 assert.equal(preview.orders.at(-1)?.target,dock);
 assert.equal(c.run("upB(dock,1);S.pj.filter(p=>p.a.k==='dka').length"),0);
 assert.equal(shelter([c.ids.worker]),false);
 assert.equal(shelter([c.run('warship.netId')]),false);
 assert.equal(shelter([c.run('foreignBoat.netId')],1),false);
 assert.equal(shelter(ids),false);
 assert.equal(shelter(ids.slice(0,4)),true);
 assert.equal(shelter(ids.slice(4)),false,'pending orders reserve berths');
 assert.equal(c.run('S.sel=[boats[4]];orderSel(dock,25,29)'),true,'solo A context shares the shelter order');
 assert.equal(shelter(ids.slice(5)),false);
 c.run('for(let i=0;i<220;i++)for(const boat of boats)upU(boat,1/30)');
 assert.equal(c.run('dock.cg.length'),5);
 assert.equal(c.run('boats[5].ld==null'),true);
 assert.equal(c.run("upB(dock,1/30);S.pj.filter(p=>p.a.k==='dka').length"),5);
 const ship=c.run('foeShip.netId');
 assert.equal(c.run("saveG(false,'ck-dock-shelter')&&loadG(false,'ck-dock-shelter')"),true);
 c.run(`globalThis.loadedDock=S.bs.find(b=>b.netId===${JSON.stringify(dock)});
  globalThis.loadedEnemy=S.us.find(u=>u.netId===${JSON.stringify(ship)});`);
 assert.equal(c.run('loadedDock.cg.length'),5);
 assert.equal(c.run("S.pj.filter(p=>p.a.k==='dka').length"),5);
 const ordinary=c.run('pjs(1);mhp(loadedEnemy)-loadedEnemy.hp');
 assert.equal(ordinary,5,'unheated arrows deal minimum damage through Galley armour');
 c.run('S.tech[0].heatedShot=1;loadedEnemy.hp=mhp(loadedEnemy);loadedDock.cd=0;upB(loadedDock,1/30);pjs(1)');
 assert.equal(c.run('mhp(loadedEnemy)-loadedEnemy.hp'),20);
 c.run(`globalThis.waterBefore=S.wt.slice();S.wt.fill(0);`);
 assert.equal(unload(),false,'blocked water exits retain the docked fleet');
 assert.equal(c.run('loadedDock.cg.length'),5);
 c.run('S.wt.set(waterBefore)');
 assert.equal(unload(),true);
 assert.equal(c.run('loadedDock.cg.length'),0);
 assert.equal(c.run(`(()=>{const released=S.us.filter(u=>${JSON.stringify(ids.slice(0,5))}.includes(u.netId));
  return released.length===5&&new Set(released.map(u=>Math.floor(u.y)*W+Math.floor(u.x))).size===5&&
   released.every(u=>!u.ld&&S.wt[Math.floor(u.y)*W+Math.floor(u.x)]>0)})()`),true);
 assert.equal(c.run("loadedDock.cd=0;upB(loadedDock,1/30);S.pj.filter(p=>p.a.k==='dka').length"),0);
 assert.equal(shelter([ids[0]]),true);
 c.run(`globalThis.returnee=S.us.find(u=>u.netId===${JSON.stringify(ids[0])});upU(returnee,1/30)`);
 assert.equal(c.run('returnee.ld===loadedDock'),true);
 c.run("loadedDock.hp=1;dmgT({k:'gal',t:1},loadedDock)");
 assert.equal(c.run('returnee.hp>0&&!returnee.ld&&S.wt[Math.floor(returnee.y)*W+Math.floor(returnee.x)]>0'),true);
});

test('Burmese Cannon Galleons use the paid Elite tier in production and projectile combat',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[3,3];S.tech=[{},{}];S.wt.fill(1);S.el.fill(0);
  globalThis.dock=addB(0,'dock',20,27,true);
  globalThis.university=addB(0,'univ',20,22,true);
  globalThis.fort=addB(1,'tower',36,29,true);
  globalThis.edge=addU(1,'gal',37.27,30);
  globalThis.outside=addU(1,'gal',37.4,30);
  globalThis.foreign=addU(1,'cgal',45,45);`);
 const dock=c.run('dock.netId'),university=c.run('university.netId');
 const send=(type,value,building=dock)=>c.act({type,entities:[building],value});
 assert.equal(send('train','cgal'),false);
 assert.equal(send('research','eliteCgal'),false);
 assert.equal(send('research','chem',university),true);
 c.run('upB(university,100)');
 assert.equal(send('train','cgal'),true);
 assert.equal(c.run('dock.q[0].t'),46);
 c.run(`upB(dock,46);globalThis.gun=S.us.find(u=>u.k==='cgal'&&u.t===0);
  gun.x=24;gun.y=30;gun.hp-=8;`);
 const gun=c.run('gun.netId'),target=c.run('fort.netId');
 const stats=()=>Array.from(c.run("[gun.hp,mhp(gun),attackRange(gun),attackReload(gun),unitSight(gun),unitSpeed(gun),combatArmor(gun,'p')]"));
 assert.deepEqual(stats(),[112,120,13,10,15,1.05,5]);
 assert.equal(c.run('attackRange(foreign)'),13);
 assert.equal(c.act({type:'attack',entities:[gun],target}),true);
 c.run('upU(gun,1/30)');
 assert.equal(c.run('S.pj.length'),1,'base ship fires immediately at the edge of its long range');
 c.run('pjs(2)');
 assert.equal(c.run('fort.mh-fort.hp'),248);
 assert.equal(c.run('edge.hp'),c.run('mhp(edge)'));
 assert.equal(send('research','eliteCgal'),true);
 assert.equal(c.run('S.res[0].w'),1275);
 assert.equal(c.run('S.res[0].g'),1150);
 c.run('upB(dock,29)');
 assert.equal(c.run("unitName('cgal',0)"),'Cannon Galleon');
 c.run('upB(dock,1)');
 assert.deepEqual(stats(),[142,150,15,10,17,1.05,6]);
 assert.equal(c.view(0).units.find(u=>u.id===gun).label,'Elite Cannon Galleon');
 assert.equal(c.view(0).buildings.find(b=>b.id===dock).commands.find(o=>o.type==='train'&&o.value==='cgal').label,'Elite Cannon Galleon');
 assert.equal(send('research','eliteCgal'),false);
 c.run('fort.hp=fort.mh;gun.x=22;gun.cd=0;upU(gun,1/30);pjs(2)');
 assert.equal(c.run('fort.mh-fort.hp'),333);
 assert.equal(c.run('mhp(edge)-edge.hp'),60);
 assert.equal(c.run('outside.hp'),c.run('mhp(outside)'));
 assert.equal(c.run("saveG(false,'ck-burmese-cgal')&&loadG(false,'ck-burmese-cgal')"),true);
 c.run(`globalThis.gun=S.us.find(u=>u.netId===${JSON.stringify(gun)})`);
 assert.deepEqual(stats(),[142,150,15,10,17,1.05,6]);
});

test('Burmese Trade Cogs train with the updated hull and complete a saved voyage',()=>{
 const c=fixture();
 c.run(`S.civ=[27,0];S.age=[0,3];S.tech=[{},{}];S.wt.fill(1);S.nd.fill(null);
  setDiplomacy(0,1,'neutral');
  globalThis.harbour=addB(0,'dock',20,28,true);
  globalThis.partner=addB(1,'dock',44,28,true);
  globalThis.univ=addB(0,'univ',20,23,true);
  globalThis.foreignCog=addU(1,'cog',52,35);
  globalThis.market=addB(0,'market',24,22,true);
  globalThis.cart=addU(0,'cart',24,22);
  globalThis.fish=addU(0,'fish',26,35);
  for(let i=0;i<4;i++)addB(0,'house',18+i*2,20,true);`);
 const dock=c.run('harbour.netId'),univ=c.run('univ.netId'),market=c.run('market.netId');
 const order=(type,value,building=dock)=>c.act({type,entities:[building],value});
 assert.equal(order('train','cog'),false);
 c.run('S.age[0]=1;S.sel=[harbour];orderSel(partner,45,29)');
 assert.equal(order('train','cog'),true);
 assert.equal(c.run('harbour.q[0].t'),36);
 assert.equal(c.run('S.res[0].w'),1900);
 assert.equal(c.run('S.res[0].g'),1950);
 c.run("upB(harbour,35)");
 assert.equal(c.run("S.us.filter(u=>u.k==='cog'&&u.t===0).length"),0);
 c.run("upB(harbour,1);globalThis.cog=S.us.find(u=>u.k==='cog'&&u.t===0)");
 const id=c.run('cog.netId');
 assert.deepEqual(Array.from(c.run("[mhp(cog),unitSpeed(cog),unitSight(cog),combatArmor(cog,'m'),combatArmor(cog,'p')]")),[80,1.65,6,0,6]);
 assert.equal(c.run('mhp(foreignCog)'),80);
 assert.equal(c.view(0).battlefield.attackers.includes(id),false);
 assert.equal(c.run("cog.tradeDestKey==='1:dock:44:28'"),true);
 assert.equal(order('research','caravan',market),false,'Castle Age is required');
 c.run('S.age[0]=3');
 assert.equal(order('research','caravan'),false,'Caravan belongs to the Market');
 for(const tech of ['navalAtk','navalHull']){
  assert.equal(order('research',tech),false);
  assert.equal(c.run(`technologyTreeModel(0).buildings.find(b=>b.id==='dock').research.some(t=>t.id==='${tech}')`),false);
  assert.equal(c.run(`technologyTreeModel(1).buildings.find(b=>b.id==='dock').research.some(t=>t.id==='${tech}')`),false);
 }
 for(const tech of ['careening','dryDock','clinkerConstruction','carvelHull']){
  assert.equal(order('research',tech,univ),true);
  c.run(`upB(univ,TE.${tech}.t)`);
 }
 assert.equal(c.run("combatArmor(cog,'p')"),8);
 assert.ok(Math.abs(c.run('unitSpeed(cog)')-1.65*1.21)<1e-9);
 const before=()=>Array.from(c.run('[cog,cart,fish,foreignCog].map(unitSpeed)'));
 const baseSpeed=before(),gold=c.run('S.res[0].g'),food=c.run('S.res[0].f');
 assert.equal(order('research','caravan',market),true);
 assert.equal(c.run('S.res[0].g'),gold-200);
 assert.equal(c.run('S.res[0].f'),food-200);
 c.run('upB(market,39)');
 assert.deepEqual(before(),baseSpeed);
 c.run('upB(market,1)');
 before().forEach((value,i)=>assert.ok(Math.abs(value-baseSpeed[i]*(i<2?1.2:1))<1e-9));
 assert.equal(order('research','caravan',market),false);
 const paid=c.run('S.res[0].g'),partnerGold=c.run('S.res[1].g');
 c.run('for(let i=0;i<2400&&!cog.tradeReturning;i++)upU(cog,1/30)');
 assert.equal(c.run('cog.tradeReturning'),true);
 assert.equal(c.run('S.res[0].g'),paid);
 const cargo=c.run('cog.tradeCargo');
 assert.ok(cargo>0);
 assert.equal(c.run("saveG(false,'ck-burmese-trade')&&loadG(false,'ck-burmese-trade')"),true);
 c.run(`globalThis.cog=S.us.find(u=>u.netId===${JSON.stringify(id)});for(let i=0;i<2400&&cog.tradeReturning;i++)upU(cog,1/30)`);
 assert.equal(c.run('S.res[0].g'),paid+cargo);
 assert.equal(c.run('S.res[1].g'),partnerGold);
 assert.equal(c.run('cog.tradeCargo'),0);
 assert.ok(Math.abs(c.run('unitSpeed(cog)')-1.65*1.21*1.2)<1e-9);
});

test('both preview seats can order trade from the map and earn gold only at their home depot',()=>{
 for(const [team,kind,endpoint,relation] of [[0,'cog','dock','ally'],[1,'cart','market','enemy']]){
  const c=fixture();
  c.run(`S.civ=[0,1];S.tech=[{},{}];S.bs=[];
   if('${kind}'==='cog')for(let y=26;y<38;y++)for(let x=19;x<40;x++)S.wt[y*W+x]=1;
   setDiplomacy(0,1,'${relation}');
   globalThis.home=addB(${team},'${endpoint}',20,29,true);
   globalThis.partner=addB(${1-team},'${endpoint}',30,29,true);
   globalThis.remote=addB(${1-team},'${endpoint}',65,15,true);
   globalThis.merchant=addU(${team},'${kind}',24.5,30.5);
   globalThis.lookout=addU(${team},'scout',28.5,30.5);
   globalThis.second=addU(${team},'${kind}',25.5,31.5);
   globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,
    lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute});`);
  const merchant=c.run('merchant.netId'),partner=c.run('partner.netId'),remote=c.run('remote.netId');
  const order={type:'trade-route',entities:[merchant],target:partner};
  const viewNow=c.view(team);
  const visible=[...viewNow.battlefield.allies,...viewNow.battlefield.enemies];
  assert.equal(visible.find(e=>e.id===partner)?.tradePartner,true);
  if(relation==='enemy')assert.equal(visible.some(e=>e.id===remote),false);
  const hash=c.worldHash();
  assert.equal(c.act({...order,target:remote},team),false);
  assert.equal(c.act({...order,target:c.run('home.netId')},team),false);
  assert.equal(c.act({...order,entities:[merchant,c.run('lookout.netId')]},team),false);
  assert.equal(c.act(order,1-team),false);
  assert.equal(c.CK_SIM_SYNC.validOrder({...order,value:'extra'},72),false);
  assert.equal(c.CK_SIM_SYNC.validOrder({...order,target:merchant},72),false);
  assert.equal(c.worldHash(),hash);
  const map=mapFixture(c);
  map.map.refresh(c.run('S'),team,c.run('W'),c.run('H'),true);
  map.map.choose({x:24.5,y:30.5});
  map.map.choose({x:31,y:30});
  assert.deepEqual(JSON.parse(JSON.stringify(map.orders[0])),order);
  const wheel=mapFixture(c);
  const refreshWheel=()=>wheel.map.refresh(c.run('S'),team,c.run('W'),c.run('H'),true);
  refreshWheel();
  wheel.map.choose({x:24.5,y:30.5});
  const entries=viewNow.units.find(u=>u.id===merchant).commands;
  const angle=entries.findIndex(o=>o.type==='trade-route')*Math.PI*2/entries.length;
  wheel.map.control({7:true},{7:true});
  wheel.map.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);
  wheel.map.control({0:true},{7:true,0:true});
  assert.equal(wheel.orders.length,0);
  refreshWheel();wheel.map.control({},{});wheel.map.choose({x:31,y:30});
  assert.deepEqual(JSON.parse(JSON.stringify(wheel.orders[0])),order);
  const sid=team===0?'host':'guest';
  assert.equal(c.run(`host.receive({v:CK_SIM_SYNC.VERSION,sid:'${sid}',team:${team},seq:1,frame:6,
   order:${JSON.stringify(order)}},'${sid}',2).ok`),true);
  assert.equal(c.run('host.applyFrame(6)[0].ok'),true);
  assert.notEqual(c.worldHash(),hash);
  assert.equal(c.run('merchant.x'),24.5);
  const funds=c.run(`S.res[${team}].g`);
  c.run('for(let i=0;i<1200&&!merchant.tradeReturning;i++)upU(merchant,1/30)');
  assert.equal(c.run('merchant.tradeReturning'),true);
  assert.equal(c.run(`S.res[${team}].g`),funds);
  const cargo=c.run('merchant.tradeCargo');
  c.run('for(let i=0;i<1200&&merchant.tradeReturning;i++)upU(merchant,1/30)');
  assert.equal(c.run(`S.res[${team}].g`),funds+cargo);
  c.run("partner.hp=0;upU(merchant,1/30);upU(second,1/30)");
  assert.equal(c.run("merchant.tradePaused&&second.tradePaused&&!merchant.tradeDestKey&&!second.tradeDestKey"),true);
 }
});

test('Saracen Markets use the same discounted price and fee in the tech tree and live orders',()=>{
 const c=fixture();
 c.run(`S.civ=[8,0];S.age=[1,1];S.tech=[{},{}];
  S.px[0].w=100;S.px[1].w=100;S.res[0].w=75;`);
 const construction=c.view(0).battlefield.construction.flat().find(o=>o.value==='market');
 assert.equal(construction.cost.w,75);
 assert.equal(c.run("technologyTreeModel(0).buildings.find(b=>b.id==='market').cost.w"),75);
 assert.equal(c.run("civilizationBuildingCost('market',1).w"),175);
 assert.equal(c.act({type:'build',entities:[c.ids.worker],value:'market',point:{x:24,y:23}}),true);
 assert.equal(c.run('S.res[0].w'),0);
 c.run("globalThis.market=worker.tg;for(let i=0;i<1400&&!market.done;i++)upU(worker,1/30)");
 assert.equal(c.run('market.done'),true);
 const id=c.run('market.netId');
 const buyPrice=()=>c.view(0).buildings.find(b=>b.id===id).commands.find(o=>o.value==='buy-w').cost.g;
 assert.equal(buyPrice(),105);
 assert.equal(c.run("marketQuote(0,'w','sell').gold"),95);
 assert.equal(c.run("marketQuote(1,'w','buy').gold"),130);
 assert.equal(c.act({type:'market',entities:[id],value:'buy-w'}),true);
 assert.equal(c.run('S.res[0].g'),1895);
 assert.equal(c.run('S.res[0].w'),100);
 assert.equal(c.run('S.px[0].w'),103);
 assert.equal(c.run("saveG(false,'ck-saracen-market')&&loadG(false,'ck-saracen-market')"),true);
 assert.equal(buyPrice(),108);
});

test('Guilds changes the owner’s live Market price after paid research and survives reload',()=>{
 const c=fixture();
 c.run(`S.civ=[27,CIV.findIndex(civ=>civ.n==='Franks')];S.age=[2,3];S.tech=[{},{}];
  S.px[0].w=100;S.px[1].w=100;
  globalThis.market=addB(0,'market',22,33,true);globalThis.foreign=addB(1,'market',30,33,true);`);
 const market=c.run('market.netId'),foreign=c.run('foreign.netId');
 const send=(type,value,building=market,team=0)=>c.act({type,entities:[building],value},team);
 const buyPrice=()=>c.view(0).buildings.find(b=>b.id===market).commands.find(o=>o.value==='buy-w').cost.g;
 assert.equal(buyPrice(),130);
 assert.equal(send('research','guilds'),false);
 assert.equal(send('research','guilds',foreign,1),false);
 c.run('S.age[0]=3');
 assert.equal(send('research','guilds'),true);
 assert.equal(c.run('S.res[0].f'),1700);
 assert.equal(c.run('S.res[0].g'),1800);
 c.run('upB(market,49)');
 assert.equal(buyPrice(),130);
 c.run('upB(market,1)');
 assert.equal(buyPrice(),115);
 assert.equal(c.run("marketQuote(1,'w','buy').gold"),130);
 assert.equal(c.run("marketQuote(0,'w','sell').gold"),85);
 assert.equal(send('market','buy-w'),true);
 assert.equal(c.run('S.res[0].g'),1685);
 assert.equal(c.run('S.res[0].w'),2100);
 assert.equal(c.run('S.px[0].w'),103);
 assert.equal(send('research','guilds'),false);
 assert.equal(c.run("saveG(false,'ck-guilds')&&loadG(false,'ck-guilds')"),true);
 assert.equal(buyPrice(),118);
 c.run("S.civ[0]=CIV.findIndex(civ=>civ.n==='Burgundians');S.age[0]=2;S.tech[0]={}");
 assert.equal(send('research','guilds'),true);
 assert.equal(c.run('S.res[0].f'),1520);
});

test('preview production trade rallies dispatch only matching merchants from each selected depot',()=>{
 for(const [team,kind,merchant] of [[0,'market','cart'],[1,'dock','cog']]){
  const c=fixture();
  c.run(`S.bs=[];S.civ=[0,1];S.age=[3,3];S.tech=[{},{}];
   if('${kind}'==='dock')for(let y=26;y<40;y++)for(let x=18;x<43;x++)S.wt[y*W+x]=1;
   globalThis.home=addB(${team},'${kind}',20,29,true);
   globalThis.second=addB(${team},'${kind}',20,35,true);
   globalThis.partner=addB(${1-team},'${kind}',30,29,true);
   globalThis.hiddenDepot=addB(${1-team},'${kind}',65,15,true);
   globalThis.other=addB(${team},'${kind==='market'?'dock':'market'}',23,33,true);
   globalThis.lookout=addU(${team},'scout',27.5,30.5);
   for(let i=0;i<6;i++)addB(${team},'house',18+i*2,20,true);`);
  const home=c.run('home.netId'),second=c.run('second.netId'),partner=c.run('partner.netId');
  const order={type:'rally',entities:[home,second],point:{x:31,y:30},target:partner};
  const hash=c.worldHash();
  assert.equal(c.act({...order,point:{x:31,y:33}},team),false);
  assert.equal(c.act({...order,entities:[home,c.run('other.netId')]},team),false);
  assert.equal(c.act({...order,target:home,point:{x:21,y:30}},team),false);
  assert.equal(c.act({...order,target:c.run('hiddenDepot.netId'),point:{x:66,y:16}},team),false);
  assert.equal(c.worldHash(),hash);
  const map=mapFixture(c);
  map.map.refresh(c.run('S'),team,c.run('W'),c.run('H'),true);
  map.map.choose({x:21,y:30});
  map.map.choose(order.point);
  assert.deepEqual(JSON.parse(JSON.stringify(map.orders[0])),{...order,entities:[home]});
  assert.equal(c.act(order,team),true);
  assert.equal(c.run('home.rally.t===partner&&second.rally.t===partner&&home.rally.merchantOnly'),true);
  assert.equal(c.run("saveG(false,'ck-preview-trade-rally')&&loadG(false,'ck-preview-trade-rally')"),true);
  c.run(`S.humanTeams=[0,1];globalThis.home=S.bs.find(b=>b.netId===${JSON.stringify(home)});
   globalThis.second=S.bs.find(b=>b.netId===${JSON.stringify(second)});
   globalThis.partner=S.bs.find(b=>b.netId===${JSON.stringify(partner)});`);
  assert.equal(c.run('home.rally.merchantOnly&&home.rally.t===partner'),true);
  assert.equal(c.act({type:'train',entities:[home,second],value:merchant,count:5},team),true);
  c.run('upB(home,home.q[0].t);upB(second,second.q[0].t)');
  assert.equal(c.run(`S.us.filter(u=>u.k==='${merchant}').every(u=>u.tradeDestKey===[partner.t,partner.k,partner.x,partner.y].join(':'))`),true);
  assert.equal(c.run(`new Set(S.us.filter(u=>u.k==='${merchant}').map(u=>u.tradeFromKey)).size`),2);
  c.run(`{const otherUnit=addU(${team},'${kind==='market'?'vil':'gal'}',21.5,32.5);
   applyProductionRally(otherUnit,home.rally,home);globalThis.unrallied=otherUnit;}`);
  assert.equal(c.run("unrallied.o==='i'&&unrallied.p.length===0"),true);
  c.run(`partner.hp=0;upB(home,home.q[0].t);globalThis.stranded=S.us.filter(u=>u.k==='${merchant}').at(-1)`);
  assert.equal(c.run("stranded.tradePaused&&!stranded.tradeDestKey&&stranded.p.length===0"),true);
  assert.equal(c.act({type:'rally',entities:[home],point:{x:27,y:35}},team),true);
  assert.equal(c.run('!home.rally.merchantOnly&&!home.rally.t'),true);
 }
});

test('transport boarding and visible-shore landings preserve manifests, ownership and distinct safe passenger positions',()=>{
 const c=fixture();
 c.run("for(let y=30;y<42;y++)for(let x=18;x<42;x++)S.wt[y*W+x]=1;worker.x=24.5;worker.y=29.5;soldier.x=25.5;soldier.y=29.5;soldier.st=4;globalThis.ship=addU(0,'trn',24.5,30.5)");
 const ids=[c.ids.worker,c.ids.soldier],ship=c.run('ship.netId');
 assert.equal(c.act({type:'garrison',entities:ids,target:ship}),true);
 c.run('upU(worker,1/30);upU(soldier,1/30)');
 assert.equal(c.run('ship.cg.length'),2);
 const order={type:'disembark',entities:[ship],point:{x:28.5,y:29.5}};
 const initial=c.worldHash();
 assert.equal(c.act({...order,point:{x:60,y:60}}),false);
 assert.equal(c.act({...order,point:{x:30.5,y:32.5}}),false);
 assert.equal(c.worldHash(),initial);
 assert.equal(c.act(order),true);
 c.run('for(let i=0;i<500&&ship.cg.length;i++)upU(ship,1/30)');
 assert.equal(c.run('ship.cg.length'),0);
 assert.equal(c.run('worker.ld===null&&soldier.ld===null'),true);
 assert.notEqual(c.run('(worker.y|0)*W+(worker.x|0)'),c.run('(soldier.y|0)*W+(soldier.x|0)'));
 assert.equal(c.run('S.wt[(worker.y|0)*W+(worker.x|0)]'),0);
 assert.equal(c.run('S.wt[(soldier.y|0)*W+(soldier.x|0)]'),0);
});

for(const {name,civ,age,cost,time,hp,speed,sight,armor,capacity} of [
 {name:'Burmese',civ:27,age:0,cost:125,time:46,hp:70,speed:1.45,sight:5,armor:2,capacity:20},
 {name:'Saracen',civ:8,age:0,cost:125,time:46,hp:140,speed:1.45,sight:5,armor:2,capacity:40}
]){
test(`${name} transports board, save and land a full ${capacity}-unit manifest`,()=>{
 const c=fixture();
 c.run(`S.civ=[${civ},0];S.age=[${age},1];
  for(let y=30;y<42;y++)for(let x=18;x<42;x++)S.wt[y*W+x]=1;
  globalThis.dock=addB(0,'dock',20,29,true);
  for(let i=0;i<12;i++)addB(0,'house',18+i*2,20,true);
  globalThis.ship=addU(0,'trn',24.5,30.5);
  globalThis.foreign=addU(1,'trn',28.5,30.5);
  globalThis.crew=Array.from({length:${capacity+1}},()=>addU(0,'mil',24.5,29.5));`);
 const ids=Array.from(c.run('crew.map(u=>u.netId)')),ship=c.run('ship.netId');
 const board=entities=>c.act({type:'garrison',entities,target:ship});
 assert.equal(c.act({type:'train',entities:[c.run('dock.netId')],value:'trn'}),true);
 assert.equal(c.run('dock.q[0].t'),time);
 assert.equal(c.run('S.res[0].w'),2000-cost);
 assert.deepEqual(Array.from(c.run("[mhp(ship),unitSpeed(ship),unitSight(ship),combatArmor(ship,'p'),transportCapacity(ship),transportCapacity(foreign)]")),[hp,speed,sight,armor,capacity,20]);
 assert.equal(c.view(0).battlefield.health[ship].maxHp,hp);
 if(civ===27){
  assert.equal(c.view(0).battlefield.attackers.includes(ship),false);
  assert.equal(c.act({type:'attack',entities:[ship],target:c.run('foreign.netId')}),false);
 }
 assert.equal(board(ids),false);
 assert.equal(board(ids.slice(0,capacity-1)),true);
 assert.equal(board(ids.slice(capacity-1)),false);
 assert.equal(board(ids.slice(capacity-1,capacity)),true);
 c.run('crew.forEach(unit=>upU(unit,1/30))');
 assert.equal(c.run('ship.cg.length'),capacity);
 assert.equal(c.run("ship.hp-=17;saveG(false,'ck-full-transport')&&loadG(false,'ck-full-transport')"),true);
 c.run(`globalThis.loaded=S.us.find(u=>u.netId===${JSON.stringify(ship)});`);
 assert.equal(c.run('loaded.cg.length'),capacity);
 assert.equal(c.run('loaded.hp'),hp-17);
 const landing={type:'disembark',entities:[ship],point:{x:25.5,y:29.5}};
 const finish=()=>c.run("for(let i=0;i<500&&loaded.o==='U';i++)upU(loaded,1/30)");
 c.run("for(let x=16;x<=35;x++)addB(1,'wall',x,28,true)");
 assert.equal(c.act(landing),true);
 finish();
 assert.ok(c.run(`loaded.cg.length>0&&loaded.cg.length<${capacity}`),'partial shore keeps overflow aboard');
 assert.equal(c.run('loaded.cg.every(unit=>unit.ld===loaded)'),true);
 assert.equal(c.run("loadG(false,'ck-full-transport')"),true);
 c.run(`globalThis.loaded=S.us.find(u=>u.netId===${JSON.stringify(ship)});`);
 assert.equal(c.act(landing),true);
 finish();
 assert.equal(c.run('loaded.cg.length'),0);
 assert.equal(c.run(`(()=>{
  const troops=S.us.filter(u=>${JSON.stringify(ids.slice(0,capacity))}.includes(u.netId));
  const tiles=troops.map(u=>Math.floor(u.y)*W+Math.floor(u.x));
  return tiles.length===${capacity}&&new Set(tiles).size===${capacity}&&tiles.every(i=>S.wt[i]===0);
 })()`),true);
});
}

test('strict shelter protocol rejects extra fields and battlefield target mode submits only after choosing a target',()=>{
 const c=fixture(),f=mapFixture(c);
 c.run("globalThis.shelter=addB(0,'tc',24,27,true)");f.refresh();
 for(const order of [
  {type:'garrison',entities:[c.ids.worker],target:c.run('shelter.netId')},
  {type:'repair',entities:[c.ids.worker],target:c.run('shelter.netId')},
  {type:'unload',entities:[c.run('shelter.netId')]},
  {type:'disembark',entities:['u999'],point:{x:25,y:29}}
 ]){
  assert.equal(c.CK_SIM_SYNC.validOrder(order,72),true);
  assert.equal(c.CK_SIM_SYNC.validOrder({...order,value:'forged'},72),false);
  assert.equal(c.CK_SIM_SYNC.validOrder({...order,point:{x:NaN,y:0}},72),false);
 }
 const entries=c.run('CK_GAME_COMMANDS.unitOptions(S,0,soldier)'),angle=entries.findIndex(o=>o.type==='garrison')*Math.PI*2/entries.length,axes=[Math.sin(angle),-Math.cos(angle)];
 f.map.choose({x:23.5,y:22.5});
 f.map.control({7:true},{7:true});
 f.map.control({}, {7:true},axes);f.map.control({0:true},{7:true,0:true});
 assert.equal(f.orders.length,0,'RT chooses garrison target mode without issuing an order');
 f.refresh();f.map.control({},{});f.map.choose({x:25,y:28});
 assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'garrison');
 assert.equal(f.orders[0].target,c.run('shelter.netId'));
 assert.deepEqual(Array.from(f.orders[0].entities),[c.ids.soldier]);
 f.refresh();f.map.control({7:true},{7:true});f.map.control({}, {7:true},axes);
 f.map.control({0:true},{7:true,0:true});f.map.control({1:true},{1:true});f.map.control({},{});
 f.map.choose({x:25,y:28});assert.equal(f.orders.length,1,'B cancels target mode, allowing ordinary building selection');
 assert.equal(f.map.selected(),c.run('shelter.netId'));
});

test('battlefield copies animation poses and construction progress without changing simulation facing or hashes',()=>{
 const c=fixture();c.run("worker.p=[[22.5,21.5]];worker.dr=5;soldier.o='a';soldier.cd=.2;guest.o='rep';guest.p=[];globalThis.foundation=addB(0,'house',24,27,false);foundation.pr=B.house.bt*.4");
 const before=c.worldHash(),view=c.view(0);
 const worker=view.units.find(u=>u.id===c.ids.worker),soldier=view.units.find(u=>u.id===c.ids.soldier);
 assert.equal(worker.pose.state,1);assert.equal(worker.pose.heading,0);assert.equal(worker.team,0);
 assert.equal(soldier.pose.state,2);
 assert.equal(view.battlefield.enemies.find(u=>u.id===c.ids.guest).pose.state,0,'repair order without a target or movement must not animate work on the spot');
 assert.equal(view.battlefield.enemies.some(u=>u.id===c.ids.hidden),false);
 const b=view.buildings.find(b=>b.id===c.run('foundation.netId'));
 assert.equal(b.complete,false);assert.ok(Math.abs(b.progress-.4)<1e-9);
 worker.pose.heading=9;b.progress=1;
 assert.equal(c.run('worker.dr'),5);assert.ok(Math.abs(c.run('foundation.pr/B.house.bt')-.4)<1e-9);
 assert.equal(c.worldHash(),before);
});

test('painted troop rendering preserves the world and restores canvas state',()=>{
 const c=fixture(),before=c.worldHash();
 c.run(`globalThis.paintCalls=[];globalThis.paintStack=[];
 const g={imageSmoothingEnabled:false,save(){paintStack.push(this.imageSmoothingEnabled)},restore(){this.imageSmoothingEnabled=paintStack.pop()},translate(){},rotate(){},scale(){},drawImage(...args){paintCalls.push(args)}};
 const art={img:{},f:{x:0,y:0,w:80,h:100,ax:40,ay:95}};
 drawPaintedTroop(g,art,20,30,.5,1,.1);drawPaintedTroop(g,art,20,30,.5,2,.3,true);
 globalThis.restoredPaintState=g.imageSmoothingEnabled;`);
 assert.equal(c.run('paintCalls.length'),2);assert.equal(c.run('restoredPaintState'),false);
 assert.equal(c.worldHash(),before);
});

test('heading-aware atlas lookup handles four and eight directions while retaining existing callers',()=>{
 const c=fixture();
 c.run(`
  const f=x=>({x,y:0,w:1,h:1,ax:0,ay:0});
  regAtlas('four',{}, {anims:{'test/idle/0':{dirs:[[f(0)],[f(1)],[f(2)],[f(3)]]}}});
  regAtlas('eight',{}, {anims:{'other/idle/0':{dirs:Array.from({length:8},(_,i)=>[f(i)])}}});
 `);
 assert.equal(c.run("assetFrame('test',0,0,0,0,Math.PI).f.x"),2);
 assert.equal(c.run("assetFrame('other',0,0,0,0,Math.PI).f.x"),4);
 assert.equal(c.run("assetFrame('test',0,0,0,0,-Math.PI/2).f.x"),3);
 assert.equal(c.run("assetFrame('test',0,0,3,0).f.x"),3,'existing directional index semantics stay intact');
});

test('procedural fallback and unfinished-building indicators survive missing or undrawable atlases',()=>{
 const c=fixture();c.run("globalThis.foundation=addB(0,'house',24,27,false);foundation.pr=B.house.bt*.5");
 const before=c.worldHash(),f=mapFixture(c);assert.ok(f.draws.some(d=>d[0]==='fillRect'||d[0]==='ellipse'));
 assert.ok(f.draws.some(d=>d[0]==='strokeRect'||d[0]==='ellipse'));
 c.run("regAtlas('failed',{}, {anims:{'vil/idle/0':{frames:[{x:0,y:0,w:16,h:16,ax:8,ay:14}]}}})");
 const canvas={style:{},setAttribute(){},addEventListener(){},getContext:()=>new Proxy({},{get:(_,key)=>key==='drawImage'?()=>{throw Error('Image unavailable')}:()=>{}})};
 const map=c.CK_UNIT_MAP.create({canvas,description:{textContent:''},submit:()=>({ok:true}),leave(){}});
 c.testFallbackMap=map;c.run('testFallbackMap.refresh(S,0,W,H,true)');
 assert.equal(c.worldHash(),before);
});

test('starting centres remain free and additional centres require Castle Age and full paid resources',()=>{
 const c=fixture();
 const before=JSON.parse(c.run('JSON.stringify(S.res[0])'));
 assert.equal(c.run("B.tc.cost.w"),275);
 assert.equal(c.run("B.tc.cost.s"),100);
 assert.equal(c.run("B.tc.age"),2);
 assert.equal(c.run("S.bs.filter(b=>b.k==='tc'&&b.done).length"),2,'both initial teams receive a finished centre');
 const order={type:'build',entities:[c.ids.worker],value:'tc',point:{x:23,y:26}};
 assert.match(c.run("bLock('tc')"),/Castle Age/);
 assert.equal(c.act(order),false,'Feudal Age centre denied');
 assert.equal(c.run('S.res[0].w'),before.w,'rejected construction cannot charge wood');
 c.run('S.age[0]=2;S.res[0].w=274;S.res[0].s=100');
 assert.equal(c.act(order),false,'short wood budget is rejected');
 c.run('S.res[0].w=275;S.res[0].s=99');
 assert.equal(c.act(order),false,'short stone budget is rejected');
 c.run('S.res[0].s=100');
 assert.equal(c.run("bLock('tc')"),'');
 assert.equal(c.run("S.sel=[worker];openMenu();menu.items.some(o=>o.l==='Town Centre'&&!o.lk)"),true,'solo Xbox build wheel exposes the unlocked centre');
 assert.equal(c.run("adapter.buildOptions(S,0).flat().some(o=>o.value==='tc'&&!o.locked)"),true,'multiplayer builder exposes the same option');
 assert.equal(c.act(order),true,'legal multiplayer construction uses the production builder');
 assert.equal(c.run('S.res[0].w'),0);
 assert.equal(c.run('S.res[0].s'),0);
 assert.equal(c.run("S.bs.filter(b=>b.t===0&&b.k==='tc'&&!b.done).length"),1);
 assert.equal(c.run("S.bs.filter(b=>b.t===1&&b.k==='tc').length"),1,'opposing team is unchanged');
});
test('Sudden Death forbids extra Town Centres without spending or changing the starting centre',()=>{
 const c=fixture(),order={type:'build',entities:[c.ids.worker],value:'tc',point:{x:23,y:26}};
 c.run('S.age[0]=3;vm=6');
 assert.match(c.run("bLock('tc')"),/Sudden Death/);
 assert.match(c.run("adapter.buildOptions(S,0).flat().find(o=>o.value==='tc').locked"),/Sudden Death/);
 const before=c.run('JSON.stringify([S.res[0],S.bs.length])');
 assert.equal(c.act(order),false);
 assert.equal(c.run('JSON.stringify([S.res[0],S.bs.length])'),before);
});

test('Market orders validate ownership and use current authoritative prices',()=>{
 const c=fixture();
 c.run("S.civ=[13,0];S.tech[0].ut13p=1;S.px[0].w=100;globalThis.ownMarket=addB(0,'market',20,30,true);globalThis.enemyMarket=addB(1,'market',30,30,true)");
 const id=c.run('ownMarket.netId'),enemy=c.run('enemyMarket.netId');
 const order={type:'market',entities:[id],value:'buy-w'};
 const command=c.view(0).buildings.find(b=>b.id===id).commands.find(o=>o.value==='buy-w');
 assert.equal(command.cost.g,110);
 assert.equal(command.label,'Buy 100 Wood for 110 Gold');
 const before=c.worldHash();
 assert.equal(c.act({...order,entities:[enemy]}),false);
 assert.equal(c.act({...order,entities:[c.ids.worker]}),false);
 assert.equal(c.act({...order,value:'sell-g'}),false);
 assert.equal(c.act({...order,cost:1}),false);
 assert.equal(c.worldHash(),before);
 c.run('S.px[0].w=103');
 assert.notEqual(c.worldHash(),before,'the current Market rates are part of the synchronized world');
 assert.equal(c.act(order),true);
 assert.equal(c.run('S.res[0].g'),1887);
 assert.equal(c.run('S.res[0].w'),2100);
 assert.equal(c.run('S.px[0].w'),106);
 assert.equal(c.view(0).buildings.find(b=>b.id===id).commands.find(o=>o.value==='sell-w').cost.w,100);
 assert.equal(c.act({...order,value:'sell-w'}),true);
 assert.equal(c.run('S.res[0].g'),1982);
 assert.equal(c.run('S.res[0].w'),2000);
 assert.equal(c.run('S.px[0].w'),103);
});

test('Bombard Tower host research, paid construction and Turkish Artillery survive a reload',()=>{
 const c=fixture();
 c.run(`S.civ=[9,0];S.age=[3,3];S.el.fill(0);
  globalThis.academy=addB(0,'univ',18,26,true);
  globalThis.foreignAcademy=addB(1,'univ',33,28,true);
  globalThis.fort=addB(0,'castle',18,32,true);
  S.tech[1].chem=1;`);
 const order={type:'build',entities:[c.ids.worker],value:'bombardTower',point:{x:24,y:24}};
 const option=()=>c.view(0).battlefield.construction[1].find(o=>o.value==='bombardTower');
 const research=(value,entity='academy',team=0)=>c.act({type:'research',entities:[c.run(entity+'.netId')],value},team);
 assert.equal(research('bombardTower','foreignAcademy',1),false);
 assert.equal(research('bombardTower'),false);
 assert.match(option().locked,/University research/);
 assert.equal(c.act(order),false);
 assert.equal(c.run("okPlace(0,'bombardTower',24,24)"),false);
 c.run('S.tech[0].chem=1;S.res[0].f=399');
 assert.equal(research('bombardTower'),false);
 c.run('S.res[0].f=2000');
 assert.equal(research('bombardTower'),true);
 assert.deepEqual(Array.from(c.run('[S.res[0].f,S.res[0].w,academy.rs.t]')),[1600,1800,60]);
 c.run('upB(academy,60);S.res[0].s=124');
 assert.equal(c.act(order),false);
 assert.equal(c.run('S.res[0].g'),2000);
 c.run('S.res[0].s=2000');
 assert.equal(option().locked,'');
 assert.equal(c.act(order),true);
 assert.equal(c.act(order),false);
 assert.deepEqual(Array.from(c.run('[S.res[0].g,S.res[0].s]')),[1900,1875]);
 c.run(`globalThis.tower=S.bs.find(b=>b.k==='bombardTower');
  target.x=33.5;target.y=24.5;target.hp=300;guest.hp=hidden.hp=0;
  S.pj=[];upB(tower,1);`);
 assert.equal(c.run('S.pj.length'),0);
 c.run('for(let i=0;i<3000;i++)upU(worker,1/30)');
 assert.deepEqual(Array.from(c.run('[tower.done,tower.hp,combatArmor(tower,"m"),combatArmor(tower,"p"),civilizationGarrisonCapacity(tower)]')),[true,2220,3,9,5]);
 assert.equal(c.run('upB(tower,1);S.pj.length'),0,'nine tiles exceeds the base range');
 assert.equal(research('ut9p','fort'),true);
 c.run('upB(fort,40);S.pj=[];globalThis.towerId=tower.netId;globalThis.targetId=target.netId');
 assert.equal(c.run("attackRange({k:'bta',t:0})"),10);
 assert.equal(c.run("attackRange({k:'bta',t:1})"),8);
 assert.equal(c.run("target.x=25;upB(tower,1);S.pj.length"),0,'minimum range applies');
 c.run("target.x=33.5;const passenger=addU(0,'arc',24,24);passenger.ld=tower;tower.cg=[passenger];upB(tower,1)");
 assert.deepEqual(Array.from(c.run("S.pj.map(p=>p.a.k)")),['bta']);
 assert.equal(c.run("saveG(false,'ck-bombard-tower')&&loadG(false,'ck-bombard-tower')"),true);
 assert.equal(c.run("adapter.lookup(towerId).done&&S.tech[0].bombardTower"),1);
 assert.equal(c.run("pjs(2);adapter.lookup(targetId).hp"),181);
});

test('Korean Chemistry grants Bombard Towers and Byzantine Greek Fire splashes hostile troops',()=>{
 const c=fixture();
 c.run(`S.civ=[24,0];S.age=[3,3];
  globalThis.academy=addB(0,'univ',18,26,true);`);
 assert.equal(c.act({type:'research',entities:[c.run('academy.netId')],value:'chem'}),true);
 assert.equal(c.run("upB(academy,100);buildingUnlock('bombardTower',0).state"),'available');
 assert.equal(c.run("delete S.tech[0].bombardTower;saveG(false,'old-korean-chemistry')&&loadG(false,'old-korean-chemistry')"),true);
 assert.equal(c.run("buildingUnlock('bombardTower',0).state"),'available');
 c.run(`S.civ[0]=3;S.us=[];
  globalThis.tower=addB(0,'bombardTower',24,24,true);
  globalThis.direct=addU(1,'mil',29.5,24.5);
  globalThis.nearby=addU(1,'mil',29.5,24.9);
  globalThis.friendly=addU(0,'mil',29.5,24.8);
  direct.hp=nearby.hp=friendly.hp=200;
  upB(tower,1);pjs(2);`);
 assert.deepEqual(Array.from(c.run('[direct.hp,nearby.hp,friendly.hp]')),[81,200,200]);
 c.run('S.tech[0].gf=1;upB(tower,6);pjs(2)');
 assert.deepEqual(Array.from(c.run('[nearby.hp,friendly.hp]')),[170,200]);
});

test('Caravanserai construction is paid and checked on the host for both eligible factions',()=>{
 for(const [team,civ] of [[0,4],[1,13]]){
  const c=fixture(),builder=team?c.ids.guest:c.ids.worker,point={x:team?30:23,y:25};
  c.run((team?'guest':'worker')+'.y=24.5;S.civ['+team+']=0;S.age['+team+']=3;addB('+team+',"house",'+point.x+',21,true)');
  const order={type:'build',entities:[builder],value:'caravanserai',point};
  assert.match(c.view(team).battlefield.construction[1].find(option=>option.value==='caravanserai').locked,/Only Persians and Hindustanis/);
  assert.equal(c.act(order,team),false);
  c.run('S.civ['+team+']='+civ+';S.age['+team+']=2');
  assert.equal(c.act(order,team),false);
  c.run('S.age['+team+']=3;S.res['+team+'].s=49');
  assert.equal(c.act(order,team),false);
  assert.equal(c.run('S.res['+team+'].w'),2000);
  c.run('S.res['+team+'].s=2000');
  const option=c.view(team).battlefield.construction[1].find(option=>option.value==='caravanserai');
  assert.equal(option.value,'caravanserai');assert.equal(option.locked,'');assert.equal(option.size,4);
  assert.equal(c.act(order,1-team),false,'another team cannot use the builder');
  assert.equal(c.act(order,team),true);
  assert.equal(c.act(order,team),false,'an occupied site cannot charge twice');
  assert.equal(c.run('S.res['+team+'].w'),1825);
  assert.equal(c.run('S.res['+team+'].s'),1950);
  c.run('globalThis.inn=S.bs.find(b=>b.k==="caravanserai");globalThis.builder=adapter.lookup('+JSON.stringify(builder)+');for(let i=0;i<2100;i++)upU(builder,1/30)');
  assert.equal(c.run('inn.done'),true);
  assert.equal(c.run('inn.hp'),2700);
  assert.equal(c.run('combatArmor(inn,"m")'),3);
  assert.equal(c.run('combatArmor(inn,"p")'),10);
  assert.equal(c.view(team).buildings.find(b=>b.id===c.run('inn.netId')).complete,true);
 }
});

for(const [kind,civ,homeKind] of [['mon',0,'monastery'],['warpriest',41,'fchurch']]){
test(`authenticated ${kind} relic orders require sight and an owned deposit building`,()=>{
 const c=fixture();
 c.run(`S.civ[1]=${civ};globalThis.monk=addU(1,'${kind}',31.5,29.5);globalThis.home=addB(1,'${homeKind}',32,34,true);
  globalThis.foreignHome=addB(0,'monastery',23,34,true);
  S.rel=[{rl:1,x:35.5,y:29.5,c:null,m:null},{rl:1,x:68.5,y:68.5,c:null,m:null}];
  globalThis.host=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute})`);
 const send=(seq,frame,target)=>c.run(`host.receive({v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:${seq},frame:${frame},order:{type:'relic',entities:[monk.netId],target:${JSON.stringify(target)}}},'guest',${frame-4}).ok`);
 assert.equal(c.view(1).battlefield.relics.length,1);
 assert.equal(c.view(1).battlefield.relics[0].id,'r0');
 assert.equal(send(1,6,'r1'),true);
 assert.equal(c.run('host.applyFrame(6)[0].ok'),false);
 assert.equal(send(2,7,'r0'),true);
 assert.equal(c.run('host.applyFrame(7)[0].ok'),true);
 assert.equal(c.run('monk.x'),31.5,'accepted orders do not teleport');
 c.run('for(let i=0;i<240&&!monk.rel;i++)upU(monk,1/30)');
 assert.equal(c.run('monk.rel===S.rel[0]&&S.rel[0].c===monk'),true);
 assert.equal(c.view(1).units.find(u=>u.id===c.run('monk.netId')).carryingRelic,true);
 assert.equal(c.view(1).battlefield.relics[0].id,undefined,'carried relics cannot be collected again');
 assert.equal(send(3,8,c.run('foreignHome.netId')),true);
 assert.equal(c.run('host.applyFrame(8)[0].ok'),false);
 const gold=c.run('S.res[1].g');
 assert.equal(send(4,9,c.run('home.netId')),true);
 assert.equal(c.run('host.applyFrame(9)[0].ok'),true);
 c.run('for(let i=0;i<420&&!S.rel[0].m;i++)upU(monk,1/30);upB(home,2)');
 assert.equal(c.run('S.rel[0].m===home&&!monk.rel'),true);
 assert.equal(c.run('S.res[1].g'),gold+1);
});

test(`a selected ${kind} submits contextual relic and deposit orders through the map`,()=>{
 const c=fixture();
 c.run(`S.civ[0]=${civ};globalThis.monk=addU(0,'${kind}',24.5,28.5);globalThis.home=addB(0,'${homeKind}',28,33,true);S.rel=[{rl:1,x:28.5,y:28.5,c:null,m:null}]`);
 const f=mapFixture(c),monk=c.run('monk.netId');
 f.map.choose({x:24.5,y:28.5});
 f.map.choose({x:28.5,y:28.5});
 assert.match(f.description.textContent,/Relic collection submitted/);
 assert.deepEqual(JSON.parse(JSON.stringify(f.orders[0])),{type:'relic',entities:[monk],target:'r0'});
 assert.equal(c.run('S.rel[0].c'),null,'map order has no optimistic effect');
 c.run('monk.rel=S.rel[0];S.rel[0].c=monk');f.refresh();
 f.map.choose({x:c.run('home.x+home.s/2'),y:c.run('home.y+home.s/2')});
 assert.match(f.description.textContent,/Relic deposit submitted/);
 assert.deepEqual(JSON.parse(JSON.stringify(f.orders[1])),{type:'relic',entities:[monk],target:c.run('home.netId')});
});
}

test('LT+X and ordinary A submit the same visible resource rally',()=>{
 const c=fixture(),f=mapFixture(c);
 c.run("addB(0,'tc',19,25,true)");
 f.refresh();f.map.choose({x:20,y:26});
 const point={x:22.5,y:25.5},before=c.worldHash();
 f.map.choose(point,true);
 f.map.control({2:true},{2:true,6:true});
 assert.equal(f.orders[0].target,c.run('tree.netId'));
 assert.equal(f.orders[0].type,'rally');
 f.refresh();f.map.choose(point);
 assert.deepEqual(f.orders[1],f.orders[0]);
 assert.equal(c.worldHash(),before);
});

test('LT+D-pad selects eligible owned troops by combat role and tracks Ratha mode',()=>{
 const c=fixture(),f=mapFixture(c);
 c.run(`S.civ[0]=38;
  globalThis.cavalry=addU(0,'knight',27.5,29.5);
  globalThis.bow=addU(0,'arc',28.5,29.5);
  globalThis.siege=addU(0,'ballistaEle',29.5,29.5);
  globalThis.ratha=addU(0,'ratha',30.5,29.5);
  addU(0,'arc',28.5,28.5).hp=0;
  addU(0,'arc',28.5,31.5).ld=siege;
  addU(1,'arc',29.5,32.5);
  addU(0,'gal',31.5,30.5);`);
 f.refresh();
 const press=button=>f.map.control({[button]:true},{6:true,[button]:true});
 const ids=()=>Array.from(f.map.selection());
 const before=c.worldHash();
 for(const [button,expected] of [
  [12,[c.ids.soldier]],[13,[c.run('cavalry.netId')]],[14,[c.run('siege.netId')]],
  [15,[c.run('bow.netId'),c.run('ratha.netId')]]
 ]){
  press(button);assert.deepEqual(ids(),expected);
 }
 assert.equal(c.worldHash(),before);assert.equal(f.orders.length,0);
 assert.equal(c.act({type:'ratha-mode',entities:[c.run('ratha.netId')],value:'melee'}),true);
 f.refresh();press(13);
 assert.deepEqual(ids(),[c.run('cavalry.netId'),c.run('ratha.netId')]);
 f.map.control({5:true});press(14);
 assert.equal(f.map.viewport().overview,true);assert.deepEqual(ids(),[c.run('cavalry.netId'),c.run('ratha.netId')]);
 f.map.control({5:true});c.run('siege.hp=0');f.refresh();
 press(14);assert.match(f.description.textContent,/No available siege units/);
 assert.deepEqual(ids(),[c.run('cavalry.netId'),c.run('ratha.netId')]);
 assert.equal(f.orders.length,0);
});

test('military category selection stays within the host order limit',()=>{
 const c=fixture(),f=mapFixture(c);
 const limit=c.CK_SIM_SYNC.MAX_UNITS_PER_ORDER;
 c.run('for(let i=0;i<CK_SIM_SYNC.MAX_UNITS_PER_ORDER+3;i++)addU(0,"mil",24.5,23.5)');
 f.refresh();
 f.map.control({12:true},{6:true,12:true});
 assert.equal(f.map.selection().length,limit);
 assert.match(f.description.textContent,/order limit/);
 const order={type:'stop',entities:Array.from(f.map.selection())};
 assert.equal(c.CK_SIM_SYNC.validOrder(order,c.run('W')),true);
 assert.equal(f.orders.length,0);
});

test('expanded minimap cycles detail and display without altering fog, selection or the battlefield',()=>{
 const c=fixture(),f=mapFixture(c);
 c.run("globalThis.economyBuilding=addB(0,'mule',19,20,true);globalThis.militaryBuilding=addB(0,'bar',24,25,true)");
 c.run('globalThis.terrainPaints=0;paintTerrain=()=>{terrainPaints++;return false}');
 const before=c.worldHash(),map=f.map,sx=680/c.run('W');
 f.refresh();map.choose({x:23.5,y:22.5});
 const camera=map.viewport(),selection=Array.from(map.selection());
 const render=(button)=>{
  f.draws.length=0;c.run('terrainPaints=0');
  map.control({[button]:true});
 };
 const worldTileDrawn=()=>f.draws.some(d=>d[0]==='fillRect'&&Math.abs(d[3]-sx-.3)<1e-7);
 const resourceMarkDrawn=()=>f.draws.some(d=>d[0]==='fillRect'&&Math.abs(d[1]+d[3]/2-22.5*sx)<1e-7&&Math.abs(d[2]+d[4]/2-25.5*sx)<1e-7&&d[3]===5);
 const unitDrawn=(x,y)=>f.draws.some(d=>d[0]==='ellipse'&&Math.abs(d[1]-x*sx)<1e-7&&Math.abs(d[2]-(y*sx+3))<1e-7);
 render(5);assert.ok(c.run('terrainPaints')>0);assert.match(f.draws.find(d=>d[0]==='fillText'&&String(d[1]).includes('Right:'))[1],/Full detail.*All display/);
 assert.ok(unitDrawn(21.5,21.5)&&unitDrawn(23.5,22.5)&&unitDrawn(27.5,22.5));
 assert.equal(unitDrawn(60.5,60.5),false,'unseen enemy stays hidden');
 render(15);assert.match(f.description.textContent,/Simple/);assert.equal(c.run('terrainPaints'),0);assert.ok(worldTileDrawn()&&resourceMarkDrawn());
 render(15);assert.match(f.description.textContent,/No Terrain/);assert.equal(worldTileDrawn(),false);assert.ok(resourceMarkDrawn());
 render(14);assert.match(f.description.textContent,/Economy/);
 assert.ok(unitDrawn(21.5,21.5)&&resourceMarkDrawn());assert.equal(unitDrawn(23.5,22.5),false);
 render(14);assert.match(f.description.textContent,/Military/);
 assert.ok(unitDrawn(23.5,22.5)&&unitDrawn(27.5,22.5));assert.equal(unitDrawn(21.5,21.5),false);
 assert.equal(resourceMarkDrawn(),false);assert.equal(unitDrawn(60.5,60.5),false);
 render(5);assert.deepEqual(map.viewport(),camera);assert.ok(c.run('terrainPaints')>0);
 assert.ok(unitDrawn(21.5,21.5)&&unitDrawn(23.5,22.5));
 assert.deepEqual(Array.from(map.selection()),selection);
 render(5);assert.ok(f.draws.some(d=>d[0]==='fillText'&&/No Terrain detail.*Military display/.test(d[1])));
 render(15);assert.match(f.description.textContent,/Full/);assert.ok(c.run('terrainPaints')>0);
 render(14);assert.match(f.description.textContent,/All/);assert.ok(unitDrawn(21.5,21.5)&&unitDrawn(23.5,22.5));
 assert.equal(f.orders.length,0);assert.equal(c.worldHash(),before);
 const projected=c.view(0);
 assert.equal(projected.buildings.find(b=>b.id===c.run('economyBuilding.netId')).overviewRole,'economy');
 assert.equal(projected.buildings.find(b=>b.id===c.run('militaryBuilding.netId')).overviewRole,'military');
});

test('minimap flares respect diplomacy, expire after three game seconds, and leave fog unchanged',()=>{
 const c=fixture(),f=mapFixture(c),point={x:60.5,y:60.5};
 const sight=JSON.stringify(c.view(0).battlefield.visible);
 assert.equal(c.act({type:'flare',entities:[],point},1),true);
 assert.equal(c.act({type:'flare',entities:[],point:{x:20,y:20}},1),false,'one active flare per sender');
 assert.equal(c.view(0).battlefield.flares.length,0,'opponent projection excludes the flare');
 assert.equal(c.view(1).battlefield.flares[0].x,point.x,'the sender sees its flare');
 c.run("S.dip[0][1]=S.dip[1][0]='ally'");
 const allied=c.view(0).battlefield;
 assert.equal(allied.flares[0].team,1);
 c.run("S.dip[0][1]=S.dip[1][0]='enemy'");
 assert.equal(c.act({type:'flare',entities:[],point}),true);
 assert.equal(JSON.stringify(c.view(0).battlefield.visible),sight);
 assert.equal(c.view(0).battlefield.enemies.some(u=>u.id===c.ids.hidden),false);
 const scale=680/c.run('W');
 f.refresh();f.draws.length=0;f.map.control({5:true});
 assert.ok(f.draws.some(row=>row[0]==='arc'&&row[1]===point.x*scale&&row[2]===point.y*scale&&row[3]===7));
 f.map.control({12:true});assert.equal(f.orders.length,0,'cannot resubmit an active flare');
 c.run('S.t+=3');f.refresh();
 assert.equal(c.view(0).battlefield.flares.length,0);
 f.map.choose(point);f.map.control({12:true});
 assert.equal(f.orders[0].type,'flare');assert.equal(f.orders[0].entities.length,0);
});

test('authenticated Y build shortcut consumes the projected Hunnic camp option and host charges it once',()=>{
 const c=fixture();
 c.run("S.civ[0]=17;S.age[0]=0;S.res[0]={f:0,w:35,g:0,s:0}");
 const f=mapFixture(c),before=c.worldHash();
 f.map.choose({x:21.5,y:21.5});
 f.map.control({3:true},{3:true});f.map.control({},{});
 assert.match(f.description.textContent,/Camp Outpost/);
 assert.equal(f.orders.length,0);
 f.map.choose({x:24.5,y:24.5});
 assert.equal(f.orders.length,1);
 assert.equal(f.orders[0].type,'build');
 assert.equal(f.orders[0].value,'outpost');
 assert.equal(c.worldHash(),before,'a controller preview is read-only');
 assert.equal(c.act(f.orders[0]),true);
 assert.equal(c.run('S.res[0].w'),0);
 assert.equal(c.run('S.res[0].s'),0);
 assert.equal(c.run('capOf(0)'),20,'unfinished construction cannot supply population');
});

test('multiplayer blueprint snaps to either outer edge without a one-tile margin',()=>{
 const c=fixture(),before=c.worldHash();
 for(const side of [0,1]){
  const f=mapFixture(c);
  f.map.choose({x:21.5,y:21.5});f.map.control({7:true},{7:true});
  f.map.control({0:true},{7:true,0:true});f.map.control({},{});
  const w=c.run('W'),h=c.run('H');
  f.map.choose({x:side?w-.01:0,y:side?h-.01:0});
  assert.equal(f.orders[0].value,'house');
  assert.deepEqual({...f.orders[0].point},{x:side?w-2:0,y:side?h-2:0});
  assert.equal(c.worldHash(),before);
 }
});

test('Savar research updates local, owned, visible enemy and Stable labels only on completion',()=>{
 const c=fixture();
 c.run(`S.civ=[4,0];S.age[0]=3;S.tech[0].cavl=1;
  globalThis.stable=addB(0,'stable',32,30,true);
  globalThis.rider=addU(0,'knight',26.5,22.5);
  globalThis.foreign=addU(1,'knight',27.5,23.5);`);
 const id=c.run('rider.netId'),stable=c.run('stable.netId');
 const check=name=>{
  const before=c.worldHash(),owner=c.view(0),peer=c.view(1);
  assert.equal(c.run("unitName('knight',0)"),name);
  assert.equal(owner.units.find(u=>u.id===id).label,name);
  assert.equal(peer.battlefield.enemies.find(u=>u.id===id).label,name);
  assert.equal(owner.buildings.find(b=>b.id===stable).commands.find(o=>o.value==='knight').label,name);
  assert.equal(peer.units.find(u=>u.id===c.run('foreign.netId')).label,'Knight');
  assert.equal(c.worldHash(),before);
 };
 assert.equal(c.act({type:'research',entities:[stable],value:'savar'}),true);
 c.run('upB(stable,TE.savar.t-1)');
 check('Cavalier');
 c.run('upB(stable,1)');
 check('Savar');
});

test('PC grid projects training, construction and attack-move without changing the world before execution',()=>{
 const c=fixture(),f=mapFixture(c),before=c.worldHash();
 const key=(key,shiftKey=false)=>f.handlers.keydown({key,shiftKey,preventDefault(){}});
 const click=(x,y)=>{
  const v=f.map.viewport(),event={button:0,pointerId:1,pointerType:'mouse',
   clientX:(x-v.x)*680/v.width,clientY:(y-v.y)*680/v.height};
  f.handlers.pointerdown(event);f.handlers.pointerup(event);f.handlers.click(event);
 };
 key('h');key('q',true);
 assert.equal(f.orders[0].type,'train');assert.equal(f.orders[0].count,5);
 f.refresh();click(21.5,21.5);key('q');key('q');click(32,31);
 assert.equal(f.orders[1].type,'build');assert.equal(f.orders[1].value,'house');
 assert.deepEqual([...f.orders[1].entities],[c.ids.worker]);
 f.refresh();click(23.5,22.5);key('r');click(22,32);
 assert.equal(f.orders[2].type,'attack-move');assert.deepEqual([...f.orders[2].entities],[c.ids.soldier]);
 assert.equal(f.orders.length,3);assert.equal(c.worldHash(),before);
 assert.equal(c.act(f.orders[2],1),false);
 assert.equal(c.act(f.orders[2],0),true);
});

test('Trade Cog modes are shown in solo and peer menus, and strict host validation protects ownership and cargo',()=>{
 const c=fixture();
 c.run("S.wt.fill(1);globalThis.ship=addU(0,'cog',24,28);globalThis.other=addU(1,'cog',32,28);globalThis.cart=addU(0,'cart',24,29);ship.tradeCargo=10;ship.tradeCargoWood=4;ship.tradeReturning=true");
 const id=c.run('ship.netId'),other=c.run('other.netId'),cart=c.run('cart.netId');
 const order={type:'trade-mode',entities:[id],value:'split'};
 assert.equal(c.CK_SIM_SYNC.validOrder(order,72),true);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,value:'food'},72),false);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,cargo:999},72),false);
 assert.equal(c.act({...order,entities:[id,other]}),false);
 assert.equal(c.act({...order,entities:[cart]}),false);
 const before=c.worldHash();assert.equal(c.act(order),true);assert.notEqual(c.worldHash(),before);
 assert.equal(c.run('ship.tradeMode'),'split');assert.equal(c.run('ship.tradeCargoWood'),4);
 assert.deepEqual(Array.from(c.view(0).units.find(u=>u.id===id).commands.filter(o=>o.type==='trade-mode').map(o=>[o.value,o.active]),a=>Array.from(a)),[['gold',false],['wood',false],['split',true]]);
 c.run('S.sel=[ship];openMenu()');
 assert.ok(c.run("menu.items.some(i=>i.l==='Trade: Gold + Wood (active)')"));
 c.run("menu.items.find(i=>i.l==='Trade: Wood').fn()");
 assert.equal(c.run('ship.tradeMode'),'wood');assert.equal(c.run('ship.tradeCargoWood'),4);
 const f=mapFixture(c),entries=c.run('CK_GAME_COMMANDS.unitOptions(S,0,ship)'),angle=entries.findIndex(o=>o.type==='trade-mode'&&o.value==='gold')*Math.PI*2/entries.length;
 f.map.choose({x:24,y:28});f.map.control({7:true},{7:true});
 f.map.control({}, {7:true},[Math.sin(angle),-Math.cos(angle)]);f.map.control({0:true},{7:true,0:true});
 assert.equal(f.orders.length,1);assert.equal(f.orders[0].type,'trade-mode');assert.equal(f.orders[0].value,'gold');
});

test('Whales project as aquatic gold, and authenticated whaling is exclusive to reachable Fishing Ships',()=>{
 const c=fixture();
 c.run("for(let y=23;y<34;y++)for(let x=23;x<34;x++)S.wt[y*W+x]=1;globalThis.boat=addU(0,'fish',24.5,24.5);globalThis.whale={netId:nextNetworkEntityId('n'),k:'g',x:25,y:25,amt:350,fi:1,whale:1};S.nodes.push(whale);S.nd[25*W+25]=whale");
 const boat=c.run('boat.netId'),whale=c.run('whale.netId');
 const node=c.view(0).battlefield.tiles.find(t=>t.node?.id===whale).node;
 assert.equal(node.kind,'g');assert.equal(node.whale,true);assert.equal(node.fish,true);assert.equal(node.label,'Whale');
 assert.equal(c.act({type:'gather',entities:[c.ids.worker],target:whale}),false);
 assert.equal(c.act({type:'gather',entities:[boat],target:whale}),true);
 assert.equal(c.run('boat.ct'),'g');assert.equal(c.view(0).units.find(u=>u.id===boat).label,'Whaling Ship');
 const f=mapFixture(c);f.map.choose({x:24.5,y:24.5});f.map.choose({x:25.5,y:25.5});
 assert.equal(f.orders[0].type,'gather');assert.equal(f.orders[0].target,whale);
});

test('Allied Market tribute quotes match authoritative fees and reject tampered amounts, foreign Markets and enemy transfers',()=>{
 const c=fixture();
 c.run("setDiplomacy(0,1,'ally');globalThis.own=addB(0,'market',20,25,true);globalThis.foreign=addB(1,'market',30,25,true);S.res[0].g=1000;S.res[1].g=500");
 const own=c.run('own.netId'),foreign=c.run('foreign.netId'),order={type:'tribute',entities:[own],value:'1:g:100'};
 assert.equal(c.CK_SIM_SYNC.validOrder(order,72),true);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,value:'1:g:9999'},72),false);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,value:'1:g:51'},72),false);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,fee:0},72),false);
 assert.equal(c.act({...order,entities:[foreign]}),false);
 assert.equal(c.act({...order,value:'0:g:100'}),false);
 const price=()=>c.view(0).buildings.find(b=>b.id===own).commands.find(o=>o.type==='tribute'&&o.value==='1:g:100').cost.g;
 assert.equal(price(),130);
 assert.equal(c.act(order),true);
 assert.equal(c.run('S.res[0].g'),870);assert.equal(c.run('S.res[1].g'),600);
 c.run('S.tech[0].coinage=1');assert.equal(price(),120);
 assert.equal(c.act(order),true);assert.equal(c.run('S.res[0].g'),750);
 c.run('S.tech[0].banking=1');assert.equal(price(),100);
 assert.equal(c.act(order),true);assert.equal(c.run('S.res[0].g'),650);assert.equal(c.run('S.res[1].g'),800);
 c.run("setDiplomacy(0,1,'enemy')");assert.equal(c.act(order),false);
 assert.equal(c.run('S.res[0].g'),650);
});

test('Paid Town Centre sight expands authoritative peer fog beyond the previous 21-tile cache',()=>{
 const c=fixture();
 c.run("S.civ=[10,1];S.us=[];S.bs=[];S.tech=[{townWatch:1,townPatrol:1,atkR2:1},{}];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);globalThis.city=addB(0,'tc',25,25,true);S.ex.fill(0);S.vs.fill(0);fog()");
 assert.equal(c.run('buildingSight(city)'),29);
 assert.equal(c.run('S.vs[26*W+53]'),1);
 assert.equal(c.run('CK_GAME_COMMANDS.visibility(S,0,W,H)[26*W+53]'),1);
 assert.equal(c.run('CK_GAME_COMMANDS.visibility(S,1,W,H)[26*W+53]'),0);
 c.run('delete S.tech[0].townPatrol;fog()');
 assert.equal(c.run('S.vs[26*W+53]'),0);
});

test('authenticated Spies quotes the requesting team and reveals actual current enemy sight only after research',()=>{
 const c=fixture();
 const id=c.run("S.bs=[];S.civ[1]=0;S.age[1]=3;globalThis.spyCastle=addB(1,'castle',43,43,true);spyCastle.netId");
 const order={type:'research',entities:[id],value:'spies'};
 assert.equal(c.act(order,0),false);
 assert.equal(c.view(1).buildings.find(b=>b.id===id).commands.find(o=>o.value==='spies').cost.g,200);
 c.run("S.res[1].g=200;globalThis.removedSight=addU(0,'vil',63,12)");
 assert.equal(c.act(order,1),false,'the stale price cannot authorize payment');
 c.run('S.res[1].g=400');assert.equal(c.act(order,1),true);
 assert.equal(c.view(1).battlefield.visible.includes(12*c.run('W')+63),false);
 c.run('upB(spyCastle,1)');
 assert.equal(c.view(1).battlefield.visible.includes(12*c.run('W')+63),true);
 assert.equal(c.view(1).battlefield.visible.includes(0),false,'Spies is shared sight, not full map reveal');
});

test('authenticated Treason publishes only team-specific king marks without exposing hidden unit or sight',()=>{
 const c=fixture();
 const id=c.run("vm=3;S.bs=[];S.civ[1]=0;S.age[1]=3;S.t=100;globalThis.spyCastle=addB(1,'castle',43,43,true);globalThis.enemyKing=addU(0,'king',63.5,12.5);spyCastle.netId");
 const order={type:'research',entities:[id],value:'treason'},kingId=c.run('enemyKing.netId'),before=c.worldHash();
 assert.equal(c.act(order,0),false);assert.equal(c.worldHash(),before);
 assert.equal(c.act(order,1),true);assert.notEqual(c.worldHash(),before);
 const field=c.view(1).battlefield;
 assert.equal(JSON.stringify(field.treasonKings),'[{"x":63.5,"y":12.5}]');
 assert.equal(field.enemies.some(e=>e.id===kingId),false);
 assert.equal(field.visible.includes(12*c.run('W')+63),false);
 assert.equal(c.view(0).battlefield.treasonKings.length,0);
 c.run('S.t=105');assert.equal(c.view(1).battlefield.treasonKings.length,0);
});

test('Visible farm worker harvest establishes a deterministic carcass and peer-safe preserved-meat view',()=>{
 const c=fixture();
 c.run("S.civ[0]=51;globalThis.meat=addN('f',24,25,100);meat.an=1;globalThis.meatWorker=addU(0,'vil',23.5,25.5);Object.assign(meatWorker,{o:'g',tg:meat,ct:'f',ret:0,car:0,autoWorker:0})");
 const id=c.run('meat.netId'),before=c.worldHash();
 assert.equal(c.view(0).battlefield.tiles.find(t=>t.node?.id===id).node.carcass,undefined);
 c.run('upU(meatWorker,1)');assert.notEqual(c.worldHash(),before);
 const tile=c.view(0).battlefield.tiles.find(t=>t.node?.id===id);
 assert.equal(tile.node.carcass,true);assert.equal(tile.node.preserved,true);assert.equal(tile.node.preservedBy,undefined);
 const hash=c.worldHash();c.run('delete meat.preservedBy');assert.notEqual(c.worldHash(),hash);
});

test('authenticated explicit siege ground fire permits own collateral but cannot directly target allies',()=>{
 const c=fixture();
 const id=c.run("globalThis.catapult=addU(0,'mang',20.5,30.5);globalThis.friend=addU(0,'vil',26.5,30.5);catapult.cd=0;friend.hp=1000;catapult.netId");
 const order={type:'attack-ground',entities:[id],point:{x:26.5,y:30.5}};
 assert.equal(c.view(0).units.find(u=>u.id===id).commands.find(o=>o.type==='attack-ground').collateral,true);
 assert.equal(c.act(order,1),false);
 assert.equal(c.act({type:'attack',entities:[id],target:c.run('friend.netId')},0),false);
 assert.equal(c.act(order,0),true);
 c.run('updateGroundAttack(catapult,.1);pjs(10)');
 assert.ok(c.run('friend.hp')<1000);
});

test('host rejects harvesting a protected Celtic flock and projects ownership only in current sight',()=>{
 const c=fixture();
 c.run("S.civ[0]=6;globalThis.sheep=addN('f',25,25,100);sheep.an=1;sheep.herdable=1;sheep.herdTeam=0;globalThis.guard=addU(0,'scout',21.5,25.5);guest.x=25.5;guest.y=26.5;updateHerdableOwnership()");
 const id=c.run('sheep.netId'),before=c.worldHash();
 assert.equal(c.run('sheep.herdTeam'),0);
 const order={type:'gather',entities:[c.ids.guest],target:id};
 assert.equal(c.act(order,1),false);assert.equal(c.worldHash(),before);
 assert.equal(c.view(1).battlefield.tiles.find(t=>t.node?.id===id).node.herdTeam,0);
 c.run("guard.x=10;worker.x=10;soldier.x=10;updateHerdableOwnership()");
 assert.equal(c.run('sheep.herdTeam'),1);assert.notEqual(c.worldHash(),before);
 assert.equal(c.act(order,1),true);
});

test('peer sheep selection submits an authenticated move with no client mutation; the host checks ownership and terrain',()=>{
 const c=fixture();
 c.run("globalThis.sheep=addN('f',24,26,100);sheep.an=1;sheep.herdable=1;sheep.herdTeam=0;S.vt=1");
 const id=c.run('sheep.netId'),before=c.worldHash(),ui=mapFixture(c);
 const point={x:29.5,y:27.5},order={type:'herd-move',entities:[],target:id,point};
 ui.map.choose({x:24.5,y:26.5},false,true);
 assert.match(ui.description.textContent,/Sheep selected/);
 ui.map.choose(point,false,true);
 assert.deepEqual(JSON.parse(JSON.stringify(ui.orders[0])),order);
 assert.equal(c.worldHash(),before,'the client cannot move the sheep before host execution');
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,entities:[c.ids.worker]},72),false);
 assert.equal(c.CK_SIM_SYNC.validOrder({...order,extra:1},72),false);
 assert.equal(c.act(order,1),false);
 assert.equal(c.act(order,0),true);
 assert.notEqual(c.worldHash(),before,'live route is part of the world hash');
 assert.equal(c.run('sheep.x'),24);
 c.run('for(let i=0;i<12;i++)WL(HERD_STEP_TIME)');
 assert.equal(c.run('sheep.x===29&&sheep.y===27'),true);
 assert.equal(c.view(0).battlefield.tiles.find(t=>t.node?.id===id).node.herdTeam,0);
 const stop={type:'herd-stop',entities:[],target:id};
 assert.equal(c.CK_SIM_SYNC.validOrder({...stop,point},72),false);
 assert.equal(c.act({type:'herd-move',entities:[],target:id,point:{x:34.5,y:27.5}},0),true);
 ui.refresh();ui.map.choose({x:29.5,y:27.5},false,true);
 assert.deepEqual(JSON.parse(JSON.stringify(ui.orders.at(-1))),stop);
 assert.equal(c.act(stop,1),false);
 assert.equal(c.act(stop,0),true);
 assert.equal(c.run('sheep.herdRoute'),undefined);
 c.run('WL(10)');assert.equal(c.run('sheep.x'),29);
 c.run("globalThis.herdHost=CK_SIM_SYNC.createCommandHost({roster:CK_SIM_SYNC.lockRoster('host','guest',2),mapSize:W,lookupEntity:CK_GAME_COMMANDS.lookup,execute:CK_GAME_COMMANDS.execute,delayFrames:2})");
 assert.equal(c.run(`herdHost.receive({v:CK_SIM_SYNC.VERSION,sid:'guest',team:1,seq:1,frame:6,order:${JSON.stringify(order)}},'guest',2).ok`),false);
 assert.equal(c.run(`herdHost.receive({v:CK_SIM_SYNC.VERSION,sid:'host',team:0,seq:1,frame:6,order:${JSON.stringify(order)}},'host',2).ok`),true);
 assert.equal(c.run('herdHost.applyFrame(6)[0].ok'),true);
});

test('peer wild boar projection and authenticated hunter orders preserve live health and aggressive pursuit',()=>{
 const c=fixture();
 c.run("globalThis.boar=addWildHunt('boar',24,24);worker.x=22.5;worker.y=24.5;guest.x=31;guest.y=31;target.x=31;target.y=32;S.vt=1");
 const id=c.run('boar.netId'),node=c.view(0).battlefield.tiles.find(t=>t.node?.id===id).node;
 assert.equal(node.huntKind,'boar');assert.equal(node.huntHp,75);assert.equal(node.amount,340);
 assert.equal(c.view(1).battlefield.tiles.some(t=>t.node?.id===id),false,'unseen hunt positions remain hidden');
 const order={type:'gather',entities:[c.ids.worker],target:id};
 const before=c.worldHash();assert.equal(c.act(order,1),false);assert.equal(c.worldHash(),before);
 assert.equal(c.act(order,0),true);
 c.run('upU(worker,1)');
 assert.equal(c.run('boar.huntHp'),69);assert.equal(c.run('boar.amt'),340);
 assert.equal(c.run('boar.huntTarget===worker.netId'),true);
 const attacked=c.worldHash();c.run('WL(1)');assert.notEqual(c.worldHash(),attacked,'movement or retaliation is authoritative checkpoint state');
});

test('peer scouts submit visible boar lure attacks; the host rejects ineligible troops',()=>{
 const c=fixture();
 c.run("globalThis.boar=addWildHunt('boar',24,27);globalThis.lurer=addU(0,'scout',23.5,27.5);globalThis.archer=addU(0,'arc',23.5,29.5)");
 const id=c.run('boar.netId'),actor=c.run('lurer.netId'),ui=mapFixture(c),before=c.worldHash();
 ui.map.choose({x:23.5,y:27.5},false,true);ui.map.choose({x:24.5,y:27.5},false,true);
 const order={type:'attack',entities:[actor],target:id};
 assert.deepEqual(JSON.parse(JSON.stringify(ui.orders[0])),order);
 assert.equal(c.worldHash(),before);
 assert.equal(c.act(order,1),false);
 assert.equal(c.act({...order,entities:[c.run('archer.netId')]},0),false);
 assert.equal(c.act(order,0),true);
 c.run('upU(lurer,1)');
 assert.equal(c.run('boar.huntTarget===lurer.netId'),true);assert.ok(c.run('boar.huntHp<75'));
 assert.equal(c.run('boar.amt'),340);
});
