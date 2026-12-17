import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';

function match(player,opponent,seed=123456){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+`
  seedOv=${seed};msz=0;mt=0;kingdoms=2;cmp=null;
  startAge=0;startRes=0;startArmy=0;startVillagers=1;
  civ=${player};aiCiv=${opponent};start();snd=0;
 `,sandbox);
 return expr=>vm.runInContext(expr,sandbox);
}

test('initial Indian Villagers have standard health and a discounted price from game start',()=>{
 const run=match(13,3);
 assert.equal(run('S.civ[0]'),13);
 assert.equal(run('S.civ[1]'),3);
 assert.ok(run("S.us.filter(u=>u.t===0&&u.k==='vil').length")>=3);
 assert.equal(run("unitTrainingCost(0,'vil').f"),46);
 assert.equal(run("unitTrainingCost(1,'vil').f"),50);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').mh"),Math.round(run('B.tc.hp')*1.15));
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').hp"),Math.round(run('B.tc.hp')*1.15));
 assert.equal(run("S.bs.find(b=>b.t===0&&b.k==='tc').hp"),run('B.tc.hp'));
});

test('new production inherits bonuses once; initial entities are not doubled',()=>{
 const run=match(13,3);
 const before=run("S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp).join(',')");
 assert.equal(run("addU(0,'vil',12,12).hp"),run('U.vil.hp'));
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').slice(0,-1).map(u=>u.hp).join(',')"),before);
 assert.equal(run("addB(1,'house',40,40,true).hp"),Math.round(run('B.house.hp')*1.15));
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').mh"),Math.round(run('B.tc.hp')*1.15));
});

test('civilizations without starting HP modifiers keep baseline health and seeded creation is repeatable',()=>{
 const first=match(0,1),second=match(0,1);
 assert.equal(first("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(first("S.bs.filter(b=>b.k==='tc').every(b=>b.hp===B.tc.hp)"),true);
 assert.equal(first("S.r.state()"),second("S.r.state()"));
 assert.equal(first("S.us.map(u=>[u.netId,u.t,u.k,u.hp]).join(';')"),second("S.us.map(u=>[u.netId,u.t,u.k,u.hp]).join(';')"));
});

test('starting reconciliation is idempotent per team and does not alter subsequent production',()=>{
 const run=match(13,3);
 const before=run("JSON.stringify({units:S.us.map(u=>[u.netId,u.t,u.k,u.hp]),buildings:S.bs.map(b=>[b.netId,b.t,b.k,b.hp,b.mh]),rng:S.r.state(),next:S.netNext})");
 run('applyStartingCivilizationBonuses(0);applyStartingCivilizationBonuses(1);applyStartingCivilizationBonuses(0)');
 const after=run("JSON.stringify({units:S.us.map(u=>[u.netId,u.t,u.k,u.hp]),buildings:S.bs.map(b=>[b.netId,b.t,b.k,b.hp,b.mh]),rng:S.r.state(),next:S.netNext})");
 assert.equal(after,before,'retrying startup reconciliation must not double HP or change seeded creation');
 assert.equal(run("addU(0,'vil',14,14).hp"),run("U.vil.hp"));
 assert.equal(run("addB(1,'house',30,30,true).hp"),Math.round(run('B.house.hp')*1.15));
 const afterSpawn=run("JSON.stringify({units:S.us.map(u=>u.hp),buildings:S.bs.map(b=>[b.hp,b.mh])})");
 run("applyStartingCivilizationBonuses(0);applyStartingCivilizationBonuses(1)");
 assert.equal(run("JSON.stringify({units:S.us.map(u=>u.hp),buildings:S.bs.map(b=>[b.hp,b.mh])})"),afterSpawn,
  'later-produced entities must not get a second starting modifier');
});

test('starting reconciliation is independently tracked for successive new worlds',()=>{
 const run=match(13,3,9871);
 const before=run("JSON.stringify({hp:S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp),tc:S.bs.find(b=>b.t===1&&b.k==='tc').hp})");
 run("start()");
 const after=run("JSON.stringify({hp:S.us.filter(u=>u.t===0&&u.k==='vil').map(u=>u.hp),tc:S.bs.find(b=>b.t===1&&b.k==='tc').hp})");
 assert.equal(after,before);
 assert.equal(run("S.us.filter(u=>u.t===0&&u.k==='vil').every(u=>u.hp===U.vil.hp)"),true);
 assert.equal(run("S.bs.find(b=>b.t===1&&b.k==='tc').hp"),Math.round(run("B.tc.hp")*1.15));
});

test('civilization stat bonus helpers are kingdom-owned and preserve additive team isolation',()=>{
 const kingdom=readFileSync(new URL('../js/kingdom.js',import.meta.url),'utf8');
 const engine=readFileSync(new URL('../engine.js',import.meta.url),'utf8');
 const start=kingdom.indexOf('const hpbF=(t,k,v)=>');
 const end=kingdom.indexOf('/* One trainability boundary for solo',start);
 assert.ok(start>=0&&end>start);
 assert.doesNotMatch(engine,/const hpbF=/);
 assert.doesNotMatch(engine,/atkbF=\(t,k,v\)=>/);
 const S={tech:[{},{}]};
 const helpers=vm.runInNewContext(kingdom.slice(start,end)+';({hpbF,atkbF})',{S});
 helpers.hpbF(0,'vil',10);helpers.hpbF(0,'vil',5);helpers.hpbF(1,'vil',2);
 helpers.atkbF(0,'mil',1);helpers.atkbF(1,'mil',3);
 assert.deepEqual(JSON.parse(JSON.stringify(S.tech[0])),{hpb:{vil:15},atkb:{mil:1}});
 assert.deepEqual(JSON.parse(JSON.stringify(S.tech[1])),{hpb:{vil:2},atkb:{mil:3}});
});

test('Hunnic starting camps grant room without changing seeded starting resources or the match ceiling',()=>{
 const run=match(17,0);
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('capOf(1)'),10);
 assert.equal(run('S.bs.filter(b=>b.k==="house"||b.k==="outpost").length'),0);
 assert.equal(run('S.res[0].f'),run('S.res[1].f+100'));
 assert.equal(run('S.res[0].w'),run('S.res[1].w'));
 run('popLimit=15');
 assert.equal(run('capOf(0)'),15);
});
