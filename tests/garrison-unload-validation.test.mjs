import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {blacksmithArmorFixture} from './helpers/headless-game.mjs';

const sim=readFileSync(new URL('../js/simulation-logistics.js',import.meta.url),'utf8');
const begin=sim.indexOf('function siegeCarrierCapacity(');
const finish=sim.indexOf('\nfunction townBell(',begin);
assert.ok(begin>=0&&finish>begin,'unload routine must remain independently executable');
const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
const capacity=kingdom.slice(kingdom.indexOf('function civilizationGarrisonCapacity('),kingdom.indexOf('/* Shared faction-adjusted construction prices'));
const unloadSource=capacity+'\n'+sim.slice(begin,finish);

function setup(){
 const S={tech:[{}],us:[],g:new Uint8Array(40*40),gt:new Uint8Array(40*40),wt:new Uint8Array(40*40),nd:new Array(40*40)};
 const messages=[],context={S,W:40,H:40,U:{mil:{sh:false}},B:{tc:{}},GAR:{tc:15},note:m=>messages.push(m)};
 const unload=vm.runInNewContext(unloadSource+'\n;unload;',context);
 const building={k:'tc',t:0,hp:500,done:true,x:15,y:15,s:3,cg:[]};
 return {S,unload,building,messages};
}

test('unload rejects destroyed, unbuilt, wrong-type and empty garrisons',()=>{
 const h=setup(),b=h.building;
 assert.equal(h.unload(null),false);
 assert.equal(h.unload(b),false);
 assert.equal(h.unload({...b,hp:0}),false);
 assert.equal(h.unload({...b,done:false}),false);
 assert.equal(h.unload({...b,t:10}),false);
 assert.equal(h.unload({...b,k:'house',cg:[{hp:50,k:'mil',t:0,ld:b}]}),false);
 assert.ok(h.messages.some(m=>/garrison|passenger/.test(m)));
});

test('unload releases only living same-owner passengers who truly occupy a valid garrison',()=>{
 const h=setup(),b=h.building;
 const soldier={k:'mil',hp:30,t:0,ld:b,x:16,y:16,p:[],o:'i'};
 const dead={k:'mil',hp:0,t:0,ld:b};
 const foreign={k:'mil',hp:20,t:1,ld:b};
 b.cg=[soldier,dead,foreign];
 h.S.us.push(soldier,dead,foreign);
 assert.equal(h.unload(b),true);
 assert.equal(soldier.ld,null);
 assert.equal(soldier.o,'i');
 assert.ok(Number.isFinite(soldier.x)&&Number.isFinite(soldier.y));
 assert.equal(b.cg.length,0,'stale dead and foreign passenger references are removed');
 assert.match(h.messages.at(-1),/Garrison unloaded/);
});

test('occupied or blocked surrounding tiles retain living passengers safely',()=>{
 const h=setup(),b=h.building;
 const soldier={k:'mil',hp:25,t:0,ld:b,x:16,y:16,p:[],o:'i'};
 b.cg=[soldier];h.S.us.push(soldier);
 h.S.g.fill(1);
 assert.equal(h.unload(b),false,'no passable ground exists for unloading');
 assert.equal(soldier.ld,b,'no passenger is lost during failed unload');
 assert.equal(b.cg.length,1);
 assert.match(h.messages.at(-1),/No clear space/);
});

test('destroyed ram passengers can use the vacated tile when all neighbours are blocked',()=>{
 const h=setup(),ram={k:'ram',t:0,hp:50,x:15.4,y:15.8};
 const soldier={k:'mil',hp:30,t:0,ld:ram,x:ram.x,y:ram.y, o:'i',p:[]};
 ram.cg=[soldier];h.S.us.push(ram,soldier);h.S.g.fill(1);h.S.g[15*40+15]=0;
 assert.equal(h.unload(ram),false);
 assert.equal(soldier.ld,ram);
 ram.hp=0;
 assert.equal(h.unload(ram,true,true),true);
 assert.deepEqual([soldier.x,soldier.y,soldier.ld,soldier.hp],[15.5,15.5,null,30]);
});

test('ordinary siege unloading keeps passengers on the carrier side of blocked ground',()=>{
 const h=setup(),tower={k:'siegeTower',t:0,hp:50,x:15.5,y:15.5};
 const crew=Array.from({length:10},()=>({k:'mil',hp:30,t:0,ld:tower,x:tower.x,y:tower.y,o:'i',p:[]}));
 tower.cg=crew;h.S.us.push(tower,...crew);h.S.g.fill(1);
 for(let y=12;y<19;y++)for(let x=14;x<20;x++)if(x!==16)h.S.g[y*40+x]=0;
 assert.equal(h.unload(tower),true);
 assert.ok(crew.every(unit=>unit.x<16));
 assert.equal(tower.cg.length,0);
});

function gateCrew(){
 const h=setup(),i=15*40+15,ram={k:'ram',t:0,x:15.5,y:15.5,hp:80};
 const crew=Array.from({length:2},()=>({k:'mil',t:0,ld:ram,hp:30,x:ram.x,y:ram.y}));
 ram.cg=crew;h.S.us.push(ram,...crew);h.S.g[i]=1;h.S.gt[i]=1;
 return {...h,i,ram,crew};
}

test('destroyed ram prefers distinct free land to stacking crew on its own gate',()=>{
 const {unload,ram,crew}=gateCrew();
 ram.hp=0;
 assert.equal(unload(ram,true,true),true);
 assert.ok(crew.every(u=>!u.ld&&u.hp===30&&Math.hypot(u.x-ram.x,u.y-ram.y)===1));
 assert.notEqual(crew[0].x+','+crew[0].y,crew[1].x+','+crew[1].y);
});

test('only a clear owned gate can seed unloading and another gate cannot extend the route',()=>{
 const {S,i,ram,crew,unload}=gateCrew();
 for(const [gate,water,node] of [[0,0,null],[2,0,null],[1,1,null],[1,0,{}]]){
  S.gt[i]=gate;S.wt[i]=water;S.nd[i]=node;
  assert.equal(unload(ram),false);
  assert.ok(crew.every(u=>u.ld===ram));
 }
 S.nd[i]=null;S.g.fill(1);S.gt[i+1]=1;S.g[i+2]=0;
 assert.equal(unload(ram),false);
 ram.hp=0;
 assert.equal(unload(ram,true,true),true);
 assert.ok(crew.every(u=>!u.ld&&u.x===ram.x&&u.y===ram.y));
});

test('both seats can unload siege crews on their own gate after reload, never a foreign carrier',()=>{
 for(const [team,kind] of [[0,'ram'],[1,'siegeTower']]){
  const run=blacksmithArmorFixture();
  run(`addB(${team},'gate',24,24,true);
   globalThis.carrier=addU(${team},'${kind}',24.5,24.5);
   globalThis.rider=addU(${team},'mil',24.5,24.5);
   carrier.cg=[rider];rider.ld=carrier`);
  assert.equal(run("saveG(false,'gate_crew')"),true);
  assert.equal(run("loadG(false,'gate_crew')"),true);
  run(`carrier=S.us.find(u=>u.k==='${kind}');rider=carrier.cg[0];
   globalThis.releaseCrew=t=>CK_GAME_COMMANDS.execute({type:'unload',entities:[carrier.netId]},t,1)`);
  assert.equal(run(`releaseCrew(${1-team})`),false);
  assert.equal(run(`releaseCrew(${team})`),true);
  assert.equal(run('!rider.ld&&!carrier.cg.length&&Math.hypot(rider.x-24.5,rider.y-24.5)===1'),true);
 }
});
