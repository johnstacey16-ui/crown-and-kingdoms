import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

function fixture(){
 const {sandbox,listeners}=headlessGame();
 sandbox.addEventListener=(name,fn)=>{
  const prior=listeners.get(name);
  listeners.set(name,e=>{prior?.(e);fn(e)});
 };
 vm.createContext(sandbox);
 vm.runInContext(loadCoreGameSource({includeUI:true}),sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run(`seedOv=123456;kingdoms=2;msz=0;mt=3;start();S.sel=[];S.us=[];S.bs=[];
  S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);
  S.civ=[0,1];S.tech=[{},{}];S.age=[2,2];S.res[0]={f:5000,w:5000,s:5000,g:5000};
  const pcHome=addB(0,'tc',10,10,true),pcRange=addB(0,'rng',17,10,true);addB(0,'house',11,17,true);addB(0,'mill',20,7,true);addB(0,'bar',14,5,true);
  const pcWorker=addU(0,'vil',24.5,24.5),pcArmy=addU(0,'mil',28.5,24.5);
  const pcEnemy=addU(1,'mil',31.5,24.5);pcWorker.o='i';pcArmy.o='i';pcWorker.tg=null;ctr(25,25);`);
 const key=(key,extra={})=>listeners.get('keydown')({key,preventDefault(){},...extra});
 const mouse=(name,x,y,extra={})=>{
  const [clientX,clientY]=run('w2s('+x+','+y+').map((v,i)=>v*(i?innerHeight/CH:innerWidth/CW))');
  listeners.get('pointer'+name)({clientX,clientY,target:sandbox.document.getElementById('c'),button:0,pointerId:2,pointerType:'mouse',...extra});
 };
 return {run,key,mouse,listeners};
}

test('desktop input opts into no-pad play, respects text fields, and yields to the controller',()=>{
 const {run,key,listeners}=fixture();
 key('h',{target:{closest:()=>true}});
 assert.equal(run('S.sel.length'),0);
 key('h');key('q',{shiftKey:true});key('q',{repeat:true});
 assert.equal(run('pcHome.q.length'),5);
 assert.equal(run('ctl(.02);mode'),'play');
 const old=run('cam.x');
 key('ArrowRight');run('desktopInput.frame(.05)');
 assert.ok(run('cam.x')>old);
 listeners.get('blur')();assert.equal(run('mode'),'pause');
 key('Escape');const after=run('cam.x');
 run('desktopInput.frame(.05)');assert.equal(run('cam.x'),after);
 run('pad={buttons:[],axes:[0,0,0,0]};E=[true];desktopInput.frame(.01)');
 assert.equal(run('desktopInput.active'),false);
 run('pad=null;E=[];ctl(.01)');assert.equal(run('mode'),'pause');
});

test('economic and military build grids are stable across missing buildings and cancel without spending',()=>{
 const {run,key}=fixture();
 key('.');assert.ok(run('S.sel[0]===pcWorker'));
 const before=run('JSON.stringify(S.res)');
 for(const [page,slot,kind] of [['q','q','house'],['q','a','farm'],['q','r','lumber'],['w','q','bar'],['w','w','rng'],['w','e','stable']]){
  key(page);key(slot);assert.equal(run('place?.k'),kind);
  key('Escape');assert.equal(run('place'),null);
 }
 assert.equal(run('JSON.stringify(S.res)'),before);
});

test('grid training and research use the visible catalogue, ownership and actual costs',()=>{
 const {run,key}=fixture();
 key('a',{ctrlKey:true});key('q');
 assert.equal(run('pcRange.q[0].k'),'arc');
 run('pcRange.q=[];S.tech[0].xbow=1');key('q');
 assert.equal(run('pcRange.q[0].k'),'xbow');
 key('h');key('a');assert.equal(run('pcHome.rs.k'),'loom');
 const gold=run('S.res[0].g');key('a');assert.equal(run('S.res[0].g'),gold);
 run('S.sel=[pcEnemy]');key('g');assert.equal(run('S.sel.length'),0);
});

test('mouse selection never issues a move, right-click orders do, and cancelled boxes cannot commit',()=>{
 const {run,key,mouse,listeners}=fixture();
 mouse('down',24.5,24.5);mouse('up',24.5,24.5);
 assert.ok(run('S.sel[0]===pcWorker'));
 mouse('down',27,22);mouse('up',27,22);
 assert.equal(run('pcWorker.o'),'i');assert.equal(run('S.sel.length'),0);
 key('.');mouse('down',27,22,{button:2});assert.equal(run('pcWorker.o'),'m');
 mouse('down',20,23);mouse('move',30,25);assert.ok(run('boxR'));
 listeners.get('pointercancel')();mouse('up',30,25);
 assert.equal(run('boxR'),null);assert.ok(run('S.sel.length===1&&S.sel[0]===pcWorker'));
});

test('idle military shortcuts, ten control groups, stances and targeting preserve the pad button state',()=>{
 const {run,key}=fixture();
 run('P=[false,true];E=[];RE=[false,false,true]');
 key(',');assert.ok(run('S.sel[0]===pcArmy'));
 for(let i=0;i<=9;i++){key(String(i),{ctrlKey:true});key('h');key(String(i));assert.ok(run('S.sel[0]===pcArmy'))}
 key('d');assert.equal(run('pcArmy.st'),2);
 key('z');assert.equal(run('fm'),1);
 key('r');assert.equal(run('pat'),2);key('Escape');assert.equal(run('pat'),0);
 assert.ok(run('P[1]&&RE[2]&&!E.length'));
});

test('standard Sony pads use their own prompts while generic pads keep the Xbox default',()=>{
 const {run}=fixture();
 for(const [id,view] of [
  ['DualSense Wireless Controller','Create'],['DualShock 4','Share'],
  ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)','Share'],
  ['054C-0CE6-Wireless Controller','Create'],['Sony Wireless Controller','Share/Create']
 ]){
  run('pad={id:'+JSON.stringify(id)+'}');
  assert.equal(run("buttonHint('A B X Y LB RB LT RT L3 R3 View Menu')"),'✕ ○ □ △ L1 R1 L2 R2 L3 R3 '+view+' Options');
 }
 for(const id of ['Xbox One','Wireless Controller','']){
  run('pad={id:'+JSON.stringify(id)+'}');
  assert.equal(run("buttonHint('A B X Y LB RB LT RT View Menu')"),'A B X Y LB RB LT RT View Menu');
 }
 run("padPrompts.restore('invalid');mode='opts';oi=optsItems().findIndex(i=>i.n==='Controller prompts')");
 assert.equal(run('padPrompts.preference'),'Auto');
 run('menuPress(14)');
 assert.equal(run("JSON.parse(localStorage.getItem('ck_set')).buttonStyle"),'PlayStation');
 assert.equal(run("buttonHint('RT Menu  B Back  Menu Pause')"),'R2 Menu  ○ Back  Options Pause');
 assert.ok(!run("localStorage.getItem('ck_set').includes('Wireless Controller')"));
 run("menuPress(15);menuPress(0);pad.id='DualSense'");
 assert.equal(run("buttonHint('B Back')"),'B Back');
});

test('controller guide uses existing button edges and keeps tab selection independent of bindings',()=>{
 const {run,key}=fixture();
 run(`mode='title';ti=4;
  const testPad={id:'DualSense',connected:true,index:0,mapping:'standard',axes:[0,0,0,0],
   buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  navigator.getGamepads=()=>[testPad];
  function tickPad(){readPad();desktopInput.frame(.01);ctl(.01)}
  function tapPad(i){testPad.buttons[i].pressed=true;tickPad();testPad.buttons[i].pressed=false;tickPad()}
  tickPad()`);
 const before=run('JSON.stringify(BM)');
 run('tapPad(0)');
 assert.equal(run("mode==='info'&&guideTab===2"),true);
 run('infoPage=1;tapPad(4)');
 assert.equal(run('guideTab===1&&infoPage===0'),true);
 assert.equal(run("buttonHint('RB')"),'R1');
 key('Tab',{shiftKey:true});assert.equal(run('guideTab'),0);
 assert.equal(run("buttonHint('A','A researches Loom')"),'A researches Loom');
 run('tapPad(5)');assert.equal(run('guideTab'),1);
 assert.equal(run("buttonHint('A','A researches Loom')"),'✕');
 run('tapPad(1)');assert.equal(run('mode'),'title');
 assert.equal(run('JSON.stringify(BM)'),before);
 assert.equal(run('padPrompts.preference'),'Auto');
});

test('keyboard, Xbox and PlayStation guides fit each page and keep every instruction',()=>{
 const {run}=fixture();
 for(const [width,height] of [[320,640],[390,844],[640,360],[1280,720],[1920,1080]]){
  for(const tab of [0,1,2]){
   run('chooseGuide('+tab+')');
   assert.equal(run(`(()=>{
    const layout=infoLayout(${width},${height},true),pages=infoPages(true,layout);
    const actual=pages.flat().flatMap(item=>item.lines).join(' ');
    const original=(guideTab===0?desktopHelp:infoEntries(true)).map(row=>row[1]).join(' ');
    return pages.every(page=>page.reduce((n,item)=>n+item.height,0)<=layout.body)&&
     actual===(guideTab===2?padPrompts.format(original,'PlayStation'):original)
   })()`),true,[width,height,tab].join('/'));
  }
 }
});

test('title navigation wraps to the battle below Multiplayer and A opens it paused',()=>{
 const {run}=fixture();
 run("mode='title';ti=0;E=[];E[12]=true;titleCtl()");
 assert.equal(run('CK_TITLE_OPTIONS[ti-1][0]'),'Multiplayer');
 assert.equal(run('CK_TITLE_OPTIONS[ti][0]'),'Large Battle Test');
 run('E=[];E[13]=true;titleCtl()');
 assert.equal(run('ti'),0);
 run('E=[];E[12]=true;titleCtl();E=[];E[0]=true;titleCtl()');
 assert.equal(run('mode'),'pause');
 assert.equal(run('S.us.length'),372);
 assert.equal(run('S.bs.length'),238);
 assert.equal(run('perfHud'),1);
});
