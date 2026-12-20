import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const production = readFileSync(new URL('../js/simulation-production-queues.js', import.meta.url), 'utf8');
const researchRules = readFileSync(new URL('../js/simulation-research.js', import.meta.url), 'utf8');

function body(source, name, nextName) {
  const start = source.indexOf(`function ${name}(`);
  const end = nextName ? source.indexOf(`\nfunction ${nextName}(`, start + 1) : source.length;
  assert.ok(start >= 0 && end > start, `${name} must remain isolated in its production owner`);
  return source.slice(start, end);
}

const train = body(production, 'train', 'cancelQ');
assert.match(train, /^function train\(b,k\)\{if\(!b\|\|b\.hp<=0\|\|!b\.done\|\|!Number\.isInteger\(b\.t\)\|\|!S\|\|!S\.tech\[b\.t\]\|\|!B\[b\.k\]\|\|!Array\.isArray\(B\[b\.k\]\.tr\)\|\|!Array\.isArray\(b\.q\)\|\|b\.rs\|\|!trOf\(b\)\.includes\(k\)\)return false;/,
  'Training must reject dead, unfinished, incompatible or concurrently researching buildings before spending resources');
assert.match(train, /pay\(t,cost\);[\s\S]*b\.q\.push/,
  'Valid production must still charge resources and queue the unit');

// Exercise the production function's preconditions without calling the economy.
const trainFn=vm.runInNewContext(train+'\ntrain;', {trOf:()=>['vil'],S:{tech:[{}]},B:{tc:{tr:['vil']}},U:{vil:{}}});
for(const building of [null,{hp:0,done:true,t:0,k:'tc',q:[]},
  {hp:20,done:false,t:0,k:'tc',q:[]},
  {hp:20,done:true,t:0,k:'tc',q:[],rs:{k:'loom',t:5}}]){
 assert.equal(trainFn(building,'vil'),false,'an invalid or researching building may not start production');
}

const research = body(researchRules, 'research');
assert.match(research, /^function research\(b,k\)\{if\(!b\|\|b\.hp<=0\|\|!b\.done\|\|!S\|\|!Number\.isInteger\(b\.t\)\|\|!S\.tech\[b\.t\]\|\|!B\[b\.k\]\)return false;/,
  'Research must reject dead or unfinished buildings before charging resources');
for(const civ of [0,18]){
 const tc={k:'tc',t:0,hp:100,done:true,q:[],rs:null};
 const S={bs:[tc],civ:[civ],age:[0],tech:[{}]};
 let gold=49,applied=0;
 const order=vm.runInNewContext(research+'\nresearch;',{
  S,B:{tc:{rs:['loom']}},TE:{loom:{cost:{g:50},age:0,t:25}},rsOf:()=>['loom'],
  can:(t,cost)=>gold>=cost.g,pay:(t,cost)=>{gold-=cost.g},
  applyTechnologyUnitStats:()=>{applied++},note(){},sfx(){}
 });
 assert.equal(order(tc,'loom'),false);
 assert.equal(gold,49);
 gold=50;
 for(const invalid of [null,{...tc,hp:0},{...tc,done:false},{...tc,q:[{k:'vil'}]}])
  assert.equal(order(invalid,'loom'),false);
 assert.equal(gold,50);
 assert.equal(order(tc,'loom'),true);
 assert.equal(gold,0);
 if(civ===18)assert.equal(tc.rs,null);
 else assert.deepEqual([tc.rs.k,tc.rs.t],['loom',25]);
 gold=50;
 assert.equal(order(tc,'loom'),false);
 assert.equal(gold,50);
 assert.equal(applied,civ===18?1:0);
 assert.equal(!!S.tech[0].loom,civ===18);
}

console.log('invalid-building-commands: dead, unfinished and incompatible production/research rejected');
