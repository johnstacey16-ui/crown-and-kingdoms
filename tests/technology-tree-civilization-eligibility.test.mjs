import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

function fixture(){
 const {sandbox}=headlessGame();
 // Technology tree lives in the UI owner; retain the canonical browser order.
 const source=loadCoreGameSource({includeUI:true});
 vm.createContext(sandbox);
 vm.runInContext(source+"\n"+
  "seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;startAge=3;startRes=3;start();snd=0;"+
  "S.age=[3,3];S.tech=[{},{}];globalThis.readTree=code=>eval(code);",
  sandbox,{timeout:15000});
 return code=>sandbox.readTree(code);
}
function row(run,name){
 const entry=JSON.parse(run('JSON.stringify(treeLines())')).find(r=>r[0].startsWith(name));
 assert.ok(entry,'Missing tree row '+name);
 return entry[1];
}

test('technology tree reflects regional Camel Rider access for four civilizations',()=>{
 const run=fixture();
 run('S.civ[0]=0');assert.doesNotMatch(row(run,'Stable'),/Camel Rider/);
 run('S.civ[0]=8');assert.match(row(run,'Stable'),/Camel Rider/);
 run('S.civ[0]=19');assert.equal(run("treeLines().some(r=>r[0].startsWith('Stable'))"),false);
 run('S.civ[0]=13');assert.match(row(run,'Stable'),/Camel Rider/);
});

test('technology tree filters forbidden upgrades while retaining unique castle troops',()=>{
 const run=fixture();
 run('S.civ[0]=9');assert.doesNotMatch(row(run,'Barracks'),/Pikeman|Halberdier/);
 run('S.civ[0]=0');assert.match(row(run,'Barracks'),/Pikeman|Halberdier/);
 assert.match(row(run,'Castle'),/Throwing Axeman/);
 run('S.civ[0]=1');assert.match(row(run,'Castle'),/Longbowman/);
});

test('reading the technology tree never changes queues, resources or saved state',()=>{
 const run=fixture();
 const snapshot='JSON.stringify({civ:S.civ,res:S.res,bs:S.bs.map(b=>({k:b.k,q:b.q,rs:b.rs})),tech:S.tech})';
 const before=run(snapshot);
 run('treeLines()');
 assert.equal(run(snapshot),before);
});

test('technology tree displays both Gothic unique techs only for Goths',()=>{
 const run=fixture();
 run('S.civ[0]=18');
 const gothic=row(run,'Castle');
 assert.match(gothic,/Anarchy/);
 assert.match(gothic,/Perfusion/);
 run('S.civ[0]=1');
 assert.doesNotMatch(row(run,'Castle'),/Anarchy|Perfusion/);
});

test('Goth technology tree shows the Imperial Elite Huskarl upgrade without exposing it to Britons',()=>{
 const run=fixture();
 run('S.civ[0]=18');
 assert.match(row(run,'Castle'),/Elite Huskarl/);
 run('S.civ[0]=1');
 assert.doesNotMatch(row(run,'Castle'),/Elite Huskarl/);
});

test('Archery Range tech state is taken from the supplied world, not a stale global match',()=>{
 const run=fixture();
 run('S.civ=[0,1];S.tech=[{},{}]');
 const other='[{xbow:1},{}]';
 assert.ok(JSON.parse(run("JSON.stringify(trOf({k:'rng',t:0},S.civ,"+other+"))")).includes('xbow'));
 assert.ok(!JSON.parse(run("JSON.stringify(trOf({k:'rng',t:0},S.civ,"+other+"))")).includes('arc'));
 assert.ok(JSON.parse(run("JSON.stringify(trOf({k:'rng',t:0},S.civ,S.tech))")).includes('arc'));
 run('S.tech[0].xbow=1');
 assert.ok(JSON.parse(run("JSON.stringify(trOf({k:'rng',t:0},S.civ,[{},{}]))")).includes('arc'),
  'provided unresearched world must not inherit Crossbowman from global S');
});

test('a single read-only tree model describes each existing civilization unique and Elite line',()=>{
 const run=fixture();
 const before=run('JSON.stringify({tech:S.tech,res:S.res,civ:S.civ,age:S.age})');
 for(let id=0;id<26;id++){
  const model=JSON.parse(run('JSON.stringify(technologyTreeModel(0,{civ:['+id+'],age:[1],tech:[{}]}))'));
  assert.equal(model.civilizationId,id);
  const regionalBuildings=['feitoria','krepost','donjon','folwark','fchurch','mule','caravanserai','settlement'];
  const availableRegional=model.buildings.filter(b=>regionalBuildings.includes(b.id));
  assert.deepEqual(availableRegional.map(b=>b.id),[4,13].includes(id)?['caravanserai']:id===21?['settlement']:[],
   'Persians and Hindustanis have Caravanserais; Incas have Settlements');
  if([4,13].includes(id))assert.equal(availableRegional[0].state,'locked','Caravanserai requires Imperial Age');
  if(id===21)assert.equal(availableRegional[0].state,'available','Settlement is available from Founding Age');
  const castle=model.buildings.find(b=>b.id==='castle');
  const unique=JSON.parse(run('JSON.stringify(CIV['+id+'])'));
  assert.ok(castle.units.some(u=>u.id===unique.uu));
  assert.ok(castle.research.some(t=>t.id===unique.ut.k));
  if(unique.ut2)assert.ok(castle.research.some(t=>t.id===unique.ut2.k));
  if(unique.elite){
   const line=castle.research.find(t=>t.id===unique.elite.k);
   assert.ok(line,'own Elite line appears for '+unique.n);
   assert.equal(line.state,'locked','Imperial research is gated in Feudal Age');
  }
 }
 assert.equal(run('JSON.stringify({tech:S.tech,res:S.res,civ:S.civ,age:S.age})'),before,
  'technology-model reads never spend resources or alter the live match');
});

test('tree details reflect prerequisites, completed research and Spanish no-gold blacksmith costs',()=>{
 const run=fixture();
 run('S.age[0]=3;S.civ[0]=1;S.tech[0]={}'); // Britons: Crossbowman → Arbalester
 const read=k=>JSON.parse(run("JSON.stringify(technologyTreeModel(0,S))")).buildings.find(b=>b.id===k);
 const archery=read('rng');
 const arb=archery.research.find(t=>t.id==='arb');
 assert.ok(arb);
 assert.equal(arb.state,'locked');
 assert.match(arb.reason,/Needs Crossbowman/);
 run('S.tech[0].xbow=1');
 assert.equal(read('rng').research.find(t=>t.id==='arb').state,'available');
 run('S.tech[0].arb=1');
 assert.equal(read('rng').research.find(t=>t.id==='arb').state,'researched');
 run('S.civ[0]=14;S.tech[0]={};S.age[0]=3');
 const smith=read('smith'),goldTech=smith.research.find(t=>t.id==='ironCasting');
 assert.ok(goldTech,'Spanish must have Iron Casting in the shared research tree');
 assert.equal(goldTech.cost.g,0,'Spanish Iron Casting has no gold charge');
 const otherTech=JSON.parse(run("JSON.stringify(technologyTreeModel(0,{civ:[0],tech:[{}],age:[3]}))"))
  .buildings.find(b=>b.id==='smith').research.find(t=>t.id===goldTech.id);
 assert.ok(otherTech.cost.g>0);
});

test('Xbox technology-tree browsing selects every building and fits its details in compact viewports',()=>{
 const run=fixture();
 const count=run('treeLines().length');
 assert.equal(run('treePageRows(720)'),9);
 assert.equal(run('treePageRows(480)'),4);
 assert.ok(count>12);
 run('tsc=treeLines().length-1');
 assert.equal(run('treeLines()[tsc][0].length>0'),true);
 assert.ok(run('treeCostLabel({f:100,w:200,g:0})').includes('100F'));
 assert.match(run('treeFit("A very long technology name",88,16)'),/…$/);
});

test('technology tree model returns detached cost snapshots, not mutable game cost objects',()=>{
 const run=fixture();
 run('S.civ[0]=1;S.age[0]=3;S.tech[0]={xbow:1}');
 const original=run('JSON.stringify({units:U,tech:TE})');
 run("globalThis.modelSnapshot=technologyTreeModel(0,S)");
 run("const r=modelSnapshot.buildings.find(b=>b.id==='rng'); r.units[0].cost.w=-999; r.research[0].cost.f=-999");
 assert.equal(run('JSON.stringify({units:U,tech:TE})'),original,
  'a menu consumer cannot rewrite canonical unit or research costs');
});

test('building unlock metadata reflects age, completed prerequisites and projected civilizations without mutating live play',()=>{
 const run=fixture();
 const before=run('JSON.stringify({age:S.age,civ:S.civ,tech:S.tech,bs:S.bs.map(b=>({k:b.k,done:b.done,hp:b.hp}))})');
 const read=(world,kind)=>JSON.parse(run('JSON.stringify(technologyTreeModel(0,'+world+'))')).buildings.find(b=>b.id===kind);
 const origin='{civ:[0],age:[1],tech:[{}],bs:[]}';
 let entry=read(origin,'rng');
 assert.equal(entry.state,'locked');
 assert.equal(entry.pre,'bar');
 assert.equal(entry.reason,'Requires Barracks');
 assert.deepEqual(entry.cost,{w:150});
 entry=read('{civ:[0],age:[1],tech:[{}],bs:[{t:0,k:"bar",done:false,hp:500}]}','rng');
 assert.equal(entry.state,'locked','an unfinished Barracks cannot unlock an Archery Range');
 entry=read('{civ:[0],age:[1],tech:[{}],bs:[{t:0,k:"bar",done:true,hp:500}]}','rng');
 assert.equal(entry.state,'available');
 entry=read('{civ:[0],age:[1],tech:[{}],bs:[{t:0,k:"bar",done:true,hp:0}]}','rng');
 assert.equal(entry.state,'locked','destroyed prerequisites do not count');
 entry=read(origin,'univ');
 assert.equal(entry.reason,'Requires Castle Age','age gate comes first');
 entry=read('{civ:[0],age:[2],tech:[{}],bs:[]}','univ');
 assert.equal(entry.reason,'Requires Blacksmith');
 entry=read('{civ:[0],age:[2],tech:[{}],bs:[{t:0,k:"smith",done:true,hp:500}]}','univ');
 assert.equal(entry.state,'available');
 entry=read(origin,'farm');
 assert.equal(entry.pre,'mill');
 assert.equal(entry.reason,'Requires Mill');
 entry=read('{civ:[35],age:[1],tech:[{}],bs:[]}','farm');
 assert.equal(entry.pre,'folwark');
 assert.equal(entry.reason,'Requires Folwark');
 entry=read('{civ:[35],age:[1],tech:[{}],bs:[{t:0,k:"folwark",done:true,hp:300}]}','farm');
 assert.equal(entry.state,'available');
 entry=read('{civ:[36],age:[1],tech:[{}],bs:[]}','smith');
 assert.equal(entry.cost.w,50,'Bohemian structure preview uses paid price');
 assert.equal(run('JSON.stringify({age:S.age,civ:S.civ,tech:S.tech,bs:S.bs.map(b=>({k:b.k,done:b.done,hp:b.hp}))})'),before);
});
test('Xbox technology tree lists building requirements from the live shared unlock policy',()=>{
 const run=fixture();
 run('S.civ[0]=0;S.age[0]=1;S.bs=[]');
 assert.match(row(run,'Archery Range'),/Unlock: Requires Barracks/);
 run("addB(0,'bar',16,16,true)");
 assert.doesNotMatch(row(run,'Archery Range'),/Unlock:/);
});

test('D-pad details reach every upgrade and display live prerequisites, research and costs',()=>{
 const run=fixture();
 run(`S.civ[0]=1;S.age[0]=3;S.tech[0]={};S.bs=[];
  globalThis.treeBuilding=()=>technologyTreeModel(0,S).buildings[tsc-1];
  globalThis.treePress=button=>{E=[];E[button]=true;treeCtl()};
  globalThis.detail=()=>treeDetail(treeBuilding(),treeSlot);
  tsc=1+technologyTreeModel(0,S).buildings.findIndex(b=>b.id==='smith');
  mode='tree'`);
 const smith=JSON.parse(run('JSON.stringify(treeBuilding())'));
 assert.ok(smith.research.length>3);
 assert.match(run('detail()[0]'),/Blacksmith/);
 run('treePress(14)');
 const ordered=JSON.parse(run('JSON.stringify(treeBranches(treeBuilding(),1).order)'));
 assert.deepEqual(ordered.slice().sort((a,b)=>a-b),Array.from({length:smith.research.length+1},(_,i)=>i));
 assert.ok(run('detail()[0]').endsWith(smith.research[ordered.at(-1)-1].name));
 run('treePress(15)');
 assert.equal(run('treeSlot'),0);
 for(const slot of ordered.slice(1)){
  const option=smith.research[slot-1];
  run('treePress(15)');
  assert.ok(run('detail()[0]').endsWith(option.name));
  assert.ok(run('detail()[1]').includes(run('treeCostLabel('+JSON.stringify(option.cost)+')')));
 }
 run('treePress(13)');
 assert.equal(run('treeSlot'),0);
 run(`tsc=1+technologyTreeModel(0,S).buildings.findIndex(b=>b.id==='rng');
  treeSlot=1+treeBuilding().units.length+treeBuilding().research.findIndex(r=>r.id==='arb')`);
 assert.equal(run('detail()[2]'),'Needs Crossbowman');
 assert.match(run('detail()[1]'),/\d+s$/);
 run("S.tech[0].xbow=1;addB(0,'rng',16,16,true).rs={k:'arb',t:12}");
 assert.equal(run('detail()[2]'),'Research in progress');
 assert.match(run('detail()[1]'),/11s left$/, 'Briton ranges research 10% faster');
 run("S.bs[0].rs=null;S.tech[0].arb=1");
 assert.equal(run('detail()[2]'),'Completed');
 run('treePress(1)');
 assert.equal(run('mode'),'pause');
});

test('research descriptions cover the live catalogue and fit the compact detail panel',()=>{
 const run=fixture();
 assert.equal(run("Object.entries(TE).filter(([id,t])=>!treeEffect({id,name:t.n})).map(([id])=>id).join(',')"),'');
 assert.match(run("treeEffect({id:'arb',name:TE.arb.n})"),/\+5 HP.*\+1 attack/);
 assert.match(run("treeEffect({id:'wheel',name:TE.wheel.n})"),/carry more/);
 assert.match(run("treeEffect({id:'ut3'})"),/Fire Ships .*Dromon.*Bombard Towers/);
 assert.match(run("treeEffect({id:'ut3p'})"),/5 damage/);
 assert.match(run("treeEffect({id:'ut27'})"),/\+4 damage/);
 assert.match(run("treeEffect({id:'ut28p'})"),/3.8 gold per 100 wood/);
 assert.equal(run("treeEffect({id:'veinSurvey',name:TE.veinSurvey.n})"),run('DS[TE.veinSurvey.n]'));
 run(`S.civ[0]=1;S.age[0]=3;S.tech[0]={};
  tsc=1+technologyTreeModel(0,S).buildings.findIndex(b=>b.id==='rng');
  const range=technologyTreeModel(0,S).buildings[tsc-1];
  treeSlot=1+range.units.length+range.research.findIndex(r=>r.id==='arb');
  globalThis.drawLabels=[];tx=(label,x,y,size)=>drawLabels.push({label,x,y,size});
  panel=()=>{};menuPortrait=()=>false;X={fillRect(){},strokeRect(){}};`);
 for(const [w,h] of [[390,480],[1280,720]]){
  const labels=JSON.parse(run('CW='+w+';CH='+h+';drawLabels=[];drawTree();JSON.stringify(drawLabels)'));
  const line=labels.find(l=>l.label.includes('+5 HP'));
  assert.ok(line);
  assert.ok(line.y>labels.find(l=>l.label==='Needs Crossbowman').y+line.size);
  assert.ok(line.y<h-40);
  assert.ok(line.x+line.label.length*line.size*.6<=w);
 }
});

test('training times follow actual orders and projected upgrades without leaking between teams',()=>{
 const run=fixture();
 run(`S.civ=[0,1];S.tech=[{ut0:1},{}];S.bs=[];
  globalThis.stable=addB(0,'stable',16,16,true);
  globalThis.knightTime=w=>technologyTreeModel(0,w).buildings.find(b=>b.id==='stable').units.find(u=>u.id==='knight').duration;
  globalThis.preview={...S,tech:[{},{}]}`);
 assert.equal(run("train(stable,'knight')"),true);
 assert.equal(run('knightTime(S)'),run('stable.q[0].t/1.4'));
 assert.equal(run('knightTime(preview)'),run('stable.q[0].t'));
 run(`S.bs.push({t:1,k:'rng',done:true,hp:10,rs:{k:'arb',t:12}});
  globalThis.upgrade=t=>technologyTreeModel(t,S).buildings.find(b=>b.id==='rng').research.find(r=>r.id==='arb')`);
 assert.equal(run('treeTimeLabel(upgrade(1))'),'11s left');
 assert.equal(run("technologyTreeModel(0,S).buildings.some(b=>b.research.some(r=>r.remaining!=null))"),false);
});

test('civilization bonus pages preserve every word and share the building D-pad controls',()=>{
 const run=fixture();
 run(`globalThis.drawLabels=[];tx=(label,x,y,size,color)=>drawLabels.push({label,x,y,size,color});
  panel=()=>{};X={fillRect(){},strokeRect(){}};
  globalThis.pressTree=button=>{E=[];E[button]=true;treeCtl()};
  globalThis.bonusFrame=()=>{drawLabels=[];drawTree();
   const boxY=CH-treeLayout().margin-172;
   return drawLabels.filter(l=>l.y>=boxY&&l.y<boxY+134)};`);
 for(const [w,h] of [[320,360],[390,480],[1280,720]]){
  run('CW='+w+';CH='+h+';tsc=treeSlot=0');
  const longest=run("CIV.reduce((a,c,i)=>c.d.length>CIV[a].d.length?i:a,0)");
  for(const id of new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,longest])){
   run('S.civ[0]='+id);
   const expected=run('CIV[S.civ[0]].d');
   const pages=run('treeBonuses(technologyTreeModel(0,S)).count'),text=[];
   if(w===320&&id===longest)assert.ok(pages>1);
   for(let page=0;page<pages;page++){
    const [title,...lines]=JSON.parse(run('JSON.stringify(bonusFrame())'));
    assert.ok(title.label.includes(run('CIV[S.civ[0]].n')));
    if(pages>1)assert.ok(title.label.includes((page+1)+'/'+pages));
    for(const {label,x,size} of lines){
     assert.ok(x+label.length*size*.6<=w-x+1,label);
     text.push(label);
    }
    run('pressTree(15)');
   }
   assert.equal(text.join(' '),expected);
   assert.equal(run('treeSlot'),0);
   run('pressTree(14)');
   assert.equal(run('treeSlot'),pages-1);
   run('pressTree(13)');
   assert.equal(run('tsc'),1);assert.equal(run('treeSlot'),0);
   run('pressTree(12)');
  }
 }
});

test('the compact Stable panel shows the full Elite Steppe Lancer effect',()=>{
 const run=fixture();
 const rendered=run(`S.civ[0]=2;S.age[0]=3;CW=320;CH=360;
  const buildings=technologyTreeModel(0,S).buildings;
  tsc=1+buildings.findIndex(b=>b.id==='stable');
  const stable=buildings[tsc-1];
  treeSlot=1+stable.units.length+stable.research.findIndex(r=>r.id==='eliteSteppe');
  const labels=[];tx=(label,x,y,size,color)=>{if(color==='#9ae6b4'&&y<CH-treeLayout().margin-38)labels.push(label)};
  panel=()=>{};X={fillRect(){},strokeRect(){}};
  drawTree();labels.join(' ')`);
 assert.equal(rendered,'+15 base HP, +3 attack, +1 pierce armour. Trains in 20s before bonuses.');
});

test('new game and both setup rows stage a choice, preserve the caller and start the chosen kingdoms',()=>{
 const run=fixture();
 run(`mode='title';ti=0;civ=0;aiCiv=-1;S=undefined;cmp=null;
  globalThis.press=button=>{E=[];E[button]=true;ctl(1/30);E=[]};
  globalThis.pickId=()=>civilizationPicker.ids[civilizationPicker.index];
  globalThis.seek=id=>{
   for(let i=0;i<CIV.length&&pickId()!==id;i++)press(15);
   return pickId();
  };
  globalThis.before=localStorage.getItem('ck_set');
  press(0)`);
 assert.equal(run('mode'),'civilizations');
 assert.equal(run('civilizationPicker.ids.length'),run('CIV.length'));
 assert.equal(run('seek(1)'),1);
 run('press(2)');
 assert.equal(run('mode'),'tree');
 assert.equal(run('currentTreeModel().buildings[tsc-1].units[treeSlot-1].name'),'Longbowman');
 run('press(15)');
 assert.match(run('treeDetail(currentTreeModel().buildings[tsc-1],treeSlot)[0]'),/Elite Longbowman/);
 run('press(1)');
 assert.equal(run('pickId()'),1);
 run('press(9)');
 assert.equal(run('mode'),'title');
 assert.equal(run('civ'),0);
 assert.ok(run("S===undefined&&localStorage.getItem('ck_set')===before"));
 run('press(0);seek(1);press(0)');
 assert.equal(run('mode'),'setup');
 assert.equal(run("JSON.parse(localStorage.getItem('ck_set')).civ"),1);
 run('si=2;press(0);seek(2);press(1)');
 assert.ok(run("civ===1&&si===2&&mode==='setup'"));
 run('press(13);press(0);press(2)');
 assert.ok(run("mode==='civilizations'&&pickId()===-1&&!civilizationPicker.ids.includes(1)"));
 assert.equal(run('seek(29)'),29);
 run('press(2);press(9);press(0)');
 assert.ok(run("aiCiv===29&&civ===1&&si===3&&mode==='setup'"));
 run("si=setRows().findIndex(row=>row.n==='Start game');press(0)");
 assert.equal(run("S.civ.slice(0,2).join(',')"),'1,29');
 run("mode='pause';pmItems().find(i=>i.n==='Technology Tree').a()");
 assert.equal(run('currentTreeModel().preview'),undefined);
 run('press(1)');
 assert.equal(run('mode'),'pause');
});

test('all civilization previews expose distinct eligible nodes, real unlocks and no live world changes',()=>{
 const run=fixture();
 run(`globalThis.treeState=()=>JSON.stringify([S.age,S.civ,S.res,S.tech,S.bs.map(b=>[b.id,b.hp,b.q,b.rs]),civ,aiCiv]);
  globalThis.beforeTree=treeState();
  globalThis.inspectBranches=id=>{
   const m=civilizationPreview(id),castle=m.buildings.find(b=>b.id==='castle'),c=CIV[id];
   const unique=castle?.research.map(r=>r.id)||[];
   if(isRomeCivilization(id)){if(castle||!m.buildings.some(b=>b.units.some(u=>u.id===c.uu)))return c.n;}
   else if(!castle.units.some(u=>u.id===c.uu)||![c.elite,c.ut,c.ut2].every(t=>!t||unique.includes(t.k)))return c.n;
   for(const b of m.buildings){
    const {nodes,order}=treeBranches(b,id);
    const positions=new Set(nodes.map(n=>n.age+'-'+n.row));
    if(positions.size!==b.units.length+b.research.length||new Set(order).size!==nodes.length+1)return c.n+' '+b.id;
    for(const node of nodes){
     if(!Number.isFinite(node.item.duration)||node.age<0||node.age>3)return c.n+' '+node.item.id;
     if(node.item.pre&&b.research.some(r=>r.id===node.item.pre)&&node.parent?.item.id!==node.item.pre)
      return 'Missing link '+node.item.id;
    }
   }
   return '';
  }`);
 for(let id=0;id<run('CIV.length');id++)assert.equal(run('inspectBranches('+id+')'),'');
 assert.equal(run("civilizationPreview(18).buildings.find(b=>b.id==='bar').units.find(u=>u.id==='huskarl').pre"),'ut18');
 assert.equal(run("civilizationPreview(1).buildings.find(b=>b.id==='bar').units.some(u=>u.id==='huskarl')"),false);
 assert.equal(run("civilizationPreview(39).buildings.find(b=>b.id==='stable').units.some(u=>u.id==='camelscout')"),true);
 assert.equal(run("civilizationPreview(14).buildings.find(b=>b.id==='smith').research.find(r=>r.id==='ironCasting').cost.g"),0);
 assert.ok(run('beforeTree===treeState()'));
});
