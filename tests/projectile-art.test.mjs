import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {headlessGame} from './helpers/headless-game.mjs';
function artwork(reducedCosmeticEffects=false){
 const source=readFileSync(new URL('../js/render-effects.js',import.meta.url),'utf8'),c={reducedCosmeticEffects};vm.createContext(c);
 vm.runInContext(source.slice(source.indexOf('const PROJECTILE_STYLES='),source.indexOf('/* Particle emission, lifetime, rendering and queued procedural warm-up. */'))+';globalThis.api={style:projectileVisualStyle,heading:projectileVisualHeading,draw:drawProjectileArtwork}',c);return c.api;
}
test('weapon families are distinct and fixed aim never reads a moving or hidden target',()=>{
 const a=artwork();for(const [kind,style] of [['rocketCart','rocket'],['fireLancer','fire-lance'],['arc','arrow'],['tca','arrow'],['dka','arrow'],['genoa','bolt'],['scor','heavy-bolt'],['skirm','javelin'],['arambai','dart'],['hcan','bullet'],['orgun','bullet'],['bomb','cannon'],['cgal','cannon'],['treb','stone'],['axe','axe'],['gbeto','blade']])assert.equal(a.style(kind),style);
 const shot={x:10,y:10,tx:20,ty:10,get t(){throw Error('target must not be read')}};
 assert.equal(a.style('__proto__'),'arrow');assert.equal(a.style('constructor'),'arrow');assert.equal(a.style(null),'arrow');
 assert.equal(a.heading(shot),0);assert.equal(a.heading({x:10,y:10,tx:20,ty:10,t:undefined}),0);
 assert.equal(a.heading({x:1,y:1,tx:NaN,ty:1}),null);assert.equal(a.heading({x:1,y:1}),null);
});
test('projectile drawings restore transforms and reject invalid positions without allocating textures',()=>{
 const a=artwork(),calls=[],g=new Proxy({},{get:(_,k)=>(...args)=>calls.push([k,...args])});
 for(const style of ['rocket','fire-lance','arrow','bolt','heavy-bolt','javelin','dart','bullet','cannon','stone','axe','blade']){calls.length=0;assert.equal(a.draw(g,10,20,.5,style,1,2),true);assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore')}
 calls.length=0;assert.equal(a.draw(g,NaN,20,0,'arrow',0),false);assert.deepEqual(calls,[]);
 const failure=new Proxy({save(){},restore(){calls.push(['restored'])},translate(){throw Error('draw failed')}},{get:(o,k)=>o[k]||(()=>{})});assert.throws(()=>a.draw(failure,0,0,0,'arrow',0));assert.equal(calls.at(-1)[0],'restored');
});
test('team-relative projectile projection copies only visible shot art and fixed heading',()=>{
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);
 const read=p=>readFileSync(new URL('../js/'+p+'.js',import.meta.url),'utf8');
 vm.runInContext(source+'\n'+read('assets')+'\n'+read('network-sync')+'\n'+read('network-commands')+'\n'+read('network-unit-projection')+'\n'+read('network-unit-render')+'\n'+read('network-unit-map')+`
 seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;vm=0;start();snd=mus=0;S.us=[];S.bs=[];
 const observer=addU(0,'vil',20,20);addU(1,'vil',60,60);
 const visible={x:21,y:20,tx:24,ty:20,a:{k:'bomb',t:1},get t(){throw Error('hidden target accessed')}};
 const visibleShots=['bomb','rocketCart','fireLancer'].map(k=>Object.assign(Object.create(visible),{a:{k,t:1}}));
 S.pj=[...visibleShots,{x:60,y:60,tx:62,ty:60,a:{k:'arc',t:1}},{x:21,y:20,tx:24,ty:20,a:{k:'bomb',t:1},dead:1,t:null}];
 globalThis.projected=CK_UNIT_MAP.project(S,0,W,H).battlefield.projectiles;
 `,sandbox);
 assert.deepEqual(Array.from(sandbox.projected,p=>p.style),['cannon','rocket','fire-lance']);
 for(const p of sandbox.projected){
  assert.equal(p.heading,0);
  assert.deepEqual(Object.keys(p).sort(),['heading','style','x','y']);
 }
});

test('projectile art uses only the offline effects owner; depth-sorted world draws keep dispatching',()=>{
 const effects=readFileSync(new URL('../js/render-effects.js',import.meta.url),'utf8');
 const render=readFileSync(new URL('../js/render.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 for(const name of ['projectileVisualStyle','projectileVisualHeading','drawProjectileArtwork']){
  assert.ok(effects.includes('function '+name+'('),name+' exists in effects owner');
  assert.ok(!render.includes('function '+name+'('),name+' is not duplicated in the dispatcher');
 }
 assert.ok(html.indexOf('./js/render-troops.js')<html.indexOf('./js/render-effects.js'));
 assert.ok(html.indexOf('./js/render-effects.js')<html.indexOf('./js/ui.js'));
 assert.ok(sw.includes("'./js/render-effects.js'"));
 assert.ok(render.includes('drawProjectileArtwork('),'world renderer keeps rendering projectile variants');
});

test('Rocket exhaust and fire-lance sparks use distinct drawing paths without falling back to arrows',()=>{
 function trace(style,reduced=false,time=1){
  const a=artwork(reduced);
  const calls=[];
  const g=new Proxy({},{get:(_,k)=>(...args)=>calls.push([k,...args])});
  a.draw(g,20,30,.25,style,time,2);
  return calls;
 }
 const arrow=trace('arrow'),rocket=trace('rocket'),flame=trace('fire-lance');
 assert.notDeepEqual(rocket,arrow);
 assert.notDeepEqual(flame,arrow);
 assert.notDeepEqual(rocket,flame);
 for(const style of ['rocket','fire-lance']){
  assert.notDeepEqual(trace(style,false,1),trace(style,false,2));
  assert.deepEqual(trace(style,true,1),trace(style,true,2));
  assert.notDeepEqual(trace(style,true),arrow);
 }
});
