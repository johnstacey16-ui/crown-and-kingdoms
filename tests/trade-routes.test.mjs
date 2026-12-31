import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

const config=readFileSync(new URL('../js/config.js',import.meta.url),'utf8');
const simulation=readFileSync(new URL('../js/simulation.js',import.meta.url),'utf8');
const logistics=readFileSync(new URL('../js/simulation-logistics.js',import.meta.url),'utf8');
const buildingUpdates=readFileSync(new URL('../js/simulation-building-updates.js',import.meta.url),'utf8');
const {U,B}=vm.runInNewContext(config+'\n;({U,B})');
// Include the deterministic trip-income helper when this test deliberately
// evaluates the trader in isolation from the rest of the browser runtime.
const start=logistics.indexOf('function validTradePartner(');
const end=logistics.length;
assert.ok(start>=0&&end>start,'Trade carts and cogs must retain their route simulator');
const economy=readFileSync(new URL('../js/economy.js',import.meta.url),'utf8');
const traderSource=economy+'\n'+logistics.slice(start,end);

function setup(kind='cart'){
 const origin={t:0,k:kind==='cart'?'market':'dock',x:0,y:0,s:2,hp:100,done:true,q:[]};
 const destination={t:1,k:origin.k,x:16,y:0,s:2,hp:100,done:true,q:[]};
 const S={bs:[origin,destination],us:[],res:[{g:100},{g:100}],teamN:2};
 const messages=[];
 const context={
  S,U,isHostile:()=>false,
  d2:(x,y,b)=>Math.hypot(Math.max(b.x-x,0,x-(b.x+b.s)),Math.max(b.y-y,0,y-(b.y+b.s))),
  note:message=>messages.push(message),
  path:()=>{throw Error('An arrived trade route must not recalculate the path')},
  goalNear:()=>{throw Error('An arrived trade route must not recalculate the path')},
 };
 const tickTrader=vm.runInNewContext(traderSource+'\n;tickTrader;',context);
 const key=b=>[b.t,b.k,b.x,b.y].join(':');
 const trader={k:kind,t:0,x:1,y:1,o:'m',p:[],rp:0,tradeFromKey:key(origin),tradeDestKey:key(destination),
  tradeReturning:false,tradeCargo:0};
 return {S,origin,destination,trader,tickTrader,messages};
}

test('trade markets/docks and their traders remain present in the unit catalogue',()=>{
 assert.ok(B.market.tr.includes('cart'),'markets produce carts');
 assert.ok(B.dock.tr.includes('cog'),'docks produce trade cogs');
 assert.ok(U.cart&&U.cog,'trade units have definitions');
 assert.match(buildingUpdates, /if\(q\.k==='cart'\|\|q\.k==='cog'\)nu\.tradeFromKey=/,
  'trained merchants remember their producing depot');
});

test('carts earn route-distance-based gold only after the return delivery',()=>{
 const {S,trader,tickTrader,messages}=setup();
 trader.x=17;trader.y=1;
 tickTrader(trader,1/30);
 assert.equal(S.res[0].g,100,'outgoing leg must not immediately pay gold');
 assert.equal(trader.tradeCargo,6,'sixteen-tile route rounds to six gold');
 assert.equal(trader.tradeReturning,true);
 trader.x=1;trader.y=1;
 tickTrader(trader,1/30);
 assert.equal(S.res[0].g,106,'the trade owner receives the earned gold');
 assert.equal(trader.tradeCargo,0,'delivered cargo is cleared');
 assert.equal(trader.tradeReturning,false,'route repeats');
 assert.ok(messages.some(message=>message.includes('6 gold')),'gold delivery is reported');
});

test('trade cogs use dock endpoints and complete valid voyages',()=>{
 const {S,trader,tickTrader}=setup('cog');
 trader.x=17;trader.y=1;tickTrader(trader,1/30);
 assert.equal(trader.tradeCargo,6);
 trader.x=1;trader.y=1;tickTrader(trader,1/30);
 assert.equal(S.res[0].g,106);
});

test('trade deliveries refuse invalid cargo or unsafe integer overflow',()=>{
 const {S,trader,tickTrader}=setup();
 S.res[0].g=Number.MAX_SAFE_INTEGER-2;
 trader.tradeReturning=true;
 trader.tradeCargo=8;
 tickTrader(trader,1/30);
 assert.equal(S.res[0].g,Number.MAX_SAFE_INTEGER-2,'overflow must not create unsafe resource totals');
 assert.equal(trader.tradeCargo,0,'invalid payout is discarded rather than duplicated');
 trader.tradeCargo=-5;
 trader.tradeReturning=true;
 tickTrader(trader,1/30);
 assert.equal(S.res[0].g,Number.MAX_SAFE_INTEGER-2,'negative cargo cannot subtract or grant gold');
});

test('player trade routes pause rather than silently replace a destroyed destination',()=>{
 const {S,destination,trader,tickTrader}=setup();
 destination.hp=0;
 tickTrader(trader,1/30);
 assert.equal(S.res[0].g,100);
 assert.equal(trader.tradePaused,true);
 assert.equal(trader.tradeDestKey,null);
 assert.equal(trader.o,'i');
});
test('trade deliveries preserve fractional gold already earned from gathering or relics',()=>{
 for(const kind of ['cart','cog']){
  const {S,trader,tickTrader}=setup(kind);S.res[0].g=100.125;
  trader.x=17;tickTrader(trader,1/30);trader.x=1;tickTrader(trader,1/30);
  assert.equal(S.res[0].g,106.125);assert.equal(trader.tradeCargo,0);
 }
});


function rallyWorld(kind='cart',group=false){
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run(`kingdoms=2;startAge=3;start();S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(${kind==='cog'?1:0});S.ex.fill(1);S.vs.fill(1);setDiplomacy(0,1,'neutral');
  globalThis.homes=[addB(0,'${kind==='cog'?'dock':'market'}',20,20,true)];${group?"homes.push(addB(0,'"+(kind==='cog'?'dock':'market')+"',20,34,true));":''}
  globalThis.partner=addB(1,'${kind==='cog'?'dock':'market'}',44,26,true);if('${kind}'==='cog')for(const b of S.bs)for(let y=b.y;y<b.y+b.s;y++)for(let x=b.x;x<b.x+b.s;x++)S.wt[y*W+x]=0;S.res[0]={f:1000,w:1000,g:1000,s:1000};S.sel=homes.slice();
  globalThis.produce=()=>{for(const b of homes){if(!train(b,'${kind}'))throw Error('Training rejected');upB(b,U['${kind}'].t+1)}};
  globalThis.advance=n=>{for(let i=0;i<n;i++)for(const u of S.us)upU(u,1/30)};
 `);
 return {run};
}
for(const kind of ['cart','cog']){
 test(kind+' follows a production ground rally and remains idle at its destination',()=>{
  const f=rallyWorld(kind);f.run('orderSel(null,32.5,32.5);produce();advance(2400)');
  assert.equal(f.run("S.us[0].o==='i'&&Math.hypot(S.us[0].x-32.5,S.us[0].y-32.5)<2.2"),true);
  assert.equal(f.run('S.us[0].tradePaused'),true);assert.equal(f.run('S.us[0].tradeDestKey||null'),null);
 });
 test(kind+' group production rally starts paid trade from each producing depot and restores saved targets',()=>{
  const f=rallyWorld(kind,true);f.run('orderSel(partner,partner.x+1,partner.y+1)');
  assert.equal(f.run('homes.every(b=>b.rally.t===partner)'),true);
  f.run('produce()');assert.equal(f.run('S.us.length'),2);
  assert.equal(f.run("S.us.every((u,i)=>u.tradeFromKey===[0,homes[i].k,homes[i].x,homes[i].y].join(':')&&u.tradeDestKey===[1,partner.k,partner.x,partner.y].join(':'))"),true);
  const paidGold=f.run('S.res[0].g'),partnerGold=f.run('S.res[1].g');assert.equal(paidGold,f.run(`1000-2*(U['${kind}'].cost.g||0)`));
  assert.equal(f.run('S.res[0].w'),f.run(`1000-2*(U['${kind}'].cost.w||0)`));
  f.run('for(let i=0;i<3600&&!S.us.some(u=>u.tradeReturning);i++)advance(1)');
  assert.equal(f.run('S.res[0].g'),paidGold,'outgoing cargo is not paid until delivered home');
  assert.equal(f.run('saveG()&&loadG()'),true);
  assert.equal(f.run("S.bs.filter(b=>b.t===0).every(b=>b.rally.t===S.bs.find(q=>q.t===1))"),true);
  f.run('advance(6000)');assert.ok(f.run('S.res[0].g')>paidGold);assert.equal(f.run('S.res[1].g'),partnerGold,'partner resources are not charged');
 });
}

test('trade rally dispatch rechecks ownership, life, completion, world membership and reachability',()=>{
 for(const kind of ['cart','cog'])for(const change of ["partner.hp=0","partner.done=false","partner.t=0","setDiplomacy(0,1,'enemy')","S.bs=S.bs.filter(b=>b!==partner)","for(let y=0;y<H;y++)for(let x=34;x<38;x++)S.wt[y*W+x]="+(kind==='cog'?'0':'1')]){
  const f=rallyWorld(kind);f.run('orderSel(partner,45,27);'+change+';produce();advance(1200)');
  assert.equal(f.run('S.us[0].tradeDestKey||null'),null,kind+' '+change);
  assert.equal(f.run('S.us[0].tradeCargo||0'),0);assert.equal(f.run('S.res[0].g'),f.run(`1000-(U['${kind}'].cost.g||0)`));
 }
});


test('trade-rally saves reject unit, unrelated building and out-of-range references before world replacement',()=>{
 const f=rallyWorld();f.run("addB(0,'house',10,10,true);orderSel(partner,45,27);produce();saveG()");
 const results=f.run(`(()=>{const original=JSON.parse(localStorage.getItem(skey(slot))),before=JSON.stringify([S.us,S.bs.map(b=>[b.netId,b.hp,b.rally&&b.rally.t?.netId])]);return ['u0','b2','b999','n999','r0'].map(ref=>{const payload=JSON.parse(JSON.stringify(original));payload.bs[0].rally.t=ref;localStorage.setItem(skey(slot),JSON.stringify(payload));return !loadG()&&JSON.stringify([S.us,S.bs.map(b=>[b.netId,b.hp,b.rally&&b.rally.t?.netId])])===before})})()`);
 assert.ok(Array.from(results).every(Boolean));
});

test('direct merchant commands retain explicit routing to reachable neutral and allied depots',()=>{
 for(const kind of ['cart','cog'])for(const relation of ['neutral','ally']){
  const f=rallyWorld(kind);f.run(`setDiplomacy(0,1,'${relation}');produce();S.sel=S.us.slice();orderSel(partner,45,27)`);
  assert.equal(f.run("S.us[0].tradeDestKey===[1,partner.k,partner.x,partner.y].join(':')&&!S.us[0].manualTradeMove&&!S.us[0].tradePaused"),true);
  const paid=f.run('S.res[0].g');f.run('advance(6000)');assert.ok(f.run('S.res[0].g')>paid);
 }
});

test('Trade Cogs choose wood or split cargo at loading and never convert an earned shipment',()=>{
 const {S,trader,tickTrader}=setup('cog');S.res[0].w=100;
 trader.tradeMode='wood';trader.x=17;tickTrader(trader,1/30);
 assert.equal(trader.tradeCargo,6);assert.equal(trader.tradeCargoWood,6);
 trader.tradeMode='split';trader.x=1;tickTrader(trader,1/30);
 assert.equal(S.res[0].w,106);assert.equal(S.res[0].g,100);
 trader.x=17;tickTrader(trader,1/30);
 assert.equal(trader.tradeCargoWood,3);
 trader.tradeMode='gold';trader.x=1;tickTrader(trader,1/30);
 assert.equal(S.res[0].w,109);assert.equal(S.res[0].g,103);
 assert.equal(trader.tradeCargo,0);assert.equal(trader.tradeCargoWood,0);
 trader.x=17;tickTrader(trader,1/30);trader.x=1;tickTrader(trader,1/30);
 assert.equal(S.res[0].g,109);assert.equal(S.res[0].w,109);
});

test('Trade Cogs reject an invalid split and clear both cargo components on lost routes',()=>{
 const {S,destination,trader,tickTrader}=setup('cog');S.res[0].w=100;
 trader.tradeReturning=true;trader.tradeCargo=6;trader.tradeCargoWood=8;
 tickTrader(trader,1/30);assert.equal(S.res[0].g,100);assert.equal(S.res[0].w,100);assert.equal(trader.tradeCargoWood,0);
 trader.tradeMode='wood';trader.x=17;tickTrader(trader,1/30);destination.hp=0;
 tickTrader(trader,1/30);assert.equal(trader.tradeCargo,0);assert.equal(trader.tradeCargoWood,0);assert.equal(trader.tradePaused,true);
});

test('Trade Cog gold bonus affects the gold portion only; source mode and cargo survive current saves',()=>{
 const f=rallyWorld('cog');const run=f.run;
 run("S.civ=[14,38];S.dip=[['self','ally'],['ally','self']];globalThis.ship=addU(0,'cog',25,20);globalThis.cart=addU(0,'cart',25,23);globalThis.enemy=addU(1,'cog',28,20)");
 assert.equal(run("orderCogTradeMode([ship],'split',0)"),true);
 assert.equal(run("orderCogTradeMode([ship,enemy],'wood',0)"),false);
 assert.equal(run("orderCogTradeMode([cart],'wood',0)"),false);
 run("loadTradeCargo(ship,100)");
 // Base 35; 17 wood, 18 gold, Spanish +25% applies to gold only.
 assert.equal(run('ship.tradeCargoWood'),17);assert.equal(run('ship.tradeCargo'),40);
 run("orderCogTradeMode([ship],'wood',0)");
 assert.equal(run("saveG(false,'trade-mode')&&loadG(false,'trade-mode')"),true);
 run("globalThis.ship=S.us.find(u=>u.k==='cog'&&u.t===0);globalThis.oldWood=S.res[0].w;globalThis.oldGold=S.res[0].g;globalThis.oldFood=S.res[0].f;deliverTradeCargo(ship)");
 assert.equal(run('ship.tradeMode'),'wood');
 assert.equal(run('S.res[0].w-oldWood'),17);
 assert.equal(run('S.res[0].g-oldGold'),23);
 assert.equal(run('S.res[0].f-oldFood'),2);
 run('loadTradeCargo(ship,100)');assert.equal(run('ship.tradeCargoWood'),35);assert.equal(run('ship.tradeCargo'),35);
});

test('Marine gold generation is deterministic, deep-water-only and never replaces fish or consumes RNG',()=>{
 const f=rallyWorld('cog'),run=f.run;
 run("globalThis.school={netId:nextNetworkEntityId('n'),k:'f',x:35,y:35,s:1,amt:300,fi:1};S.nodes.push(school);S.nd[35*W+35]=school");
 const state=run('S.r.state()');const n=run('placeWhaleSites(S.r.state())');
 assert.ok(n>=1&&n<=12);assert.equal(run('S.r.state()'),state);
 assert.equal(run('S.nd[35*W+35]===school'),true);
 assert.ok(run("S.nodes.filter(n=>n.whale===1).every(n=>n.k==='g'&&n.fi===1&&n.amt===350&&S.wt[n.y*W+n.x]===1&&canGatherResource('fish',n)&&!canGatherResource('vil',n))"));
 const positions=run("JSON.stringify(S.nodes.filter(n=>n.whale===1).map(n=>[n.x,n.y]))");
 run("for(const n of S.nodes.filter(n=>n.whale===1))S.nd[n.y*W+n.x]=null;S.nodes=S.nodes.filter(n=>n.whale!==1)");
 assert.equal(run('placeWhaleSites(S.r.state())'),n);
 assert.equal(run("JSON.stringify(S.nodes.filter(n=>n.whale===1).map(n=>[n.x,n.y]))"),positions);
 run("S.wt.fill(0);S.nodes=[];S.nd.fill(null)");assert.equal(run('placeWhaleSites(S.r.state())'),0);
});

test('Whaling Ships earn gold only at docks and preserve a loaded resource when reassigned to fish',()=>{
 const f=rallyWorld('cog'),run=f.run;
 run("S.civ=[0,1];globalThis.whale={netId:nextNetworkEntityId('n'),k:'g',x:26,y:24,s:1,amt:350,fi:1,whale:1};globalThis.school={netId:nextNetworkEntityId('n'),k:'f',x:27,y:24,s:1,amt:300,fi:1};for(const n of [whale,school]){S.nodes.push(n);S.nd[n.y*W+n.x]=n}globalThis.ship=addU(0,'fish',25.5,24.5);orderResourceWork(ship,whale);upU(ship,1)");
 const gold=run('S.res[0].g'),food=run('S.res[0].f'),load=run('ship.car');
 assert.ok(Math.abs(load-.38)<1e-9);assert.equal(run('ship.ct'),'g');
 run('orderResourceWork(ship,school)');assert.ok(run("ship.ret===1&&ship.ct==='g'&&ship.tg===school"));
 assert.equal(run("saveG(false,'whale-load')&&loadG(false,'whale-load')"),true);
 run("globalThis.ship=S.us.find(u=>u.k==='fish');globalThis.home=S.bs.find(b=>b.k==='dock'&&b.t===0);ship.x=home.x-.5;ship.y=home.y+.5;ship.dropKey=dropoffKey(home);upU(ship,1/30)");
 assert.ok(Math.abs(run('S.res[0].g')-gold-load)<1e-8);assert.equal(run('S.res[0].f'),food);
 assert.equal(run('ship.ct'),'f');assert.equal(run('ship.car'),0);
 assert.ok(run("S.nodes.some(n=>n.whale===1&&n.k==='g'&&S.wt[n.y*W+n.x]===1)"));
});

test('Fishing AI chooses reachable marine gold under gold scarcity and food when supplies run low',()=>{
 const f=rallyWorld('cog'),run=f.run;
 run("globalThis.whale={netId:nextNetworkEntityId('n'),k:'g',x:29,y:24,s:1,amt:350,fi:1,whale:1};globalThis.school={netId:nextNetworkEntityId('n'),k:'f',x:27,y:24,s:1,amt:300,fi:1};for(const n of [whale,school]){S.nodes.push(n);S.nd[n.y*W+n.x]=n}globalThis.ship=addU(0,'fish',25.5,24.5);aiManageFishingShips([ship],[],{f:300,g:10,w:100})");
 assert.ok(run("ship.tg===whale&&ship.ct==='g'"));
 run("ship.o='i';ship.nextFishingRoute=0;aiManageFishingShips([ship],[],{f:20,g:10,w:100})");
 assert.ok(run("ship.tg===school&&ship.ct==='f'"));
});

test('Coastal skirmishes seed reproducible whale sites with stable IDs, and forged land whales fail loading',()=>{
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 const start="seedOv=707315;msz=0;kingdoms=2;mt=6;mapLayout=0;start();seedOv=null;ensureResourceIds()";
 run(start);const snapshots=()=>run("JSON.stringify(S.nodes.filter(n=>n.whale===1).map(n=>[n.netId,n.x,n.y]))");
 const sites=snapshots();assert.ok(JSON.parse(sites).length>0);assert.ok(run("S.nodes.filter(n=>n.whale===1).every(n=>/^n[0-9]+$/.test(n.netId)&&S.wt[n.y*W+n.x]===1)"));
 run(start);assert.equal(snapshots(),sites);
 run("globalThis.whale=S.nodes.find(n=>n.whale===1);S.wt[whale.y*W+whale.x]=0");
 assert.equal(run("saveG(false,'bad-whale')"),true);assert.equal(run("loadG(false,'bad-whale')"),false);
});
