import {updateArtRevisions} from './build-art-revisions.mjs';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {browserScriptPaths,coreGameScriptPaths,readBrowserRuntime} from './runtime-sources.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = readBrowserRuntime({html});
const scriptByPath = new Map(scripts.map(({path,source})=>[path,source]));
const source = coreGameScriptPaths(html).map(path=>scriptByPath.get(path)).join('\n');
const serviceWorker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

// Compile ALL production scripts, including transports formerly omitted by
// a manually maintained checker roster.
for (const {path,source:code} of scripts) new vm.Script(code,{filename:path.slice(2)});
new vm.Script(serviceWorker,{filename:'sw.js'});

// The full list is derived from HTML; pin only critical dependency boundaries.
const scriptPaths=browserScriptPaths(html);
for(const [a,b] of [
 ['./persistence.js','./js/config.js'],
 ['./js/config.js','./js/state.js'],
 ['./js/simulation-victory.js','./js/simulation-logistics.js'],
 ['./js/simulation-logistics.js','./js/simulation.js'],
 ['./js/simulation.js','./js/ai-policy.js'],
 ['./js/ai-policy.js','./js/ai-construction.js'],
 ['./js/ai-construction.js','./js/ai-production.js'],
 ['./js/ai-production.js','./js/ai.js'],
 ['./js/ai.js','./js/pathfinding.js'],
 ['./js/pathfinding.js','./js/kingdom.js'],
 ['./js/kingdom.js','./js/entities.js'],
 ['./js/entities.js','./js/campaign.js'],
 ['./js/assets.js','./js/engine-graphics-benchmark.js'],
 ['./js/engine-graphics-benchmark.js','./engine.js'],
 ['./js/engine-picture.js','./js/civilizations.js'],
 ['./js/civilizations.js','./engine.js'],
 ['./engine.js','./js/network-sync.js'],
 ['./js/network-sync.js','./js/network-commands.js'],
 ['./js/network-commands.js','./js/network-delivery.js'],
 ['./js/network-session.js','./js/network-unit-projection.js'],
 ['./js/network-unit-projection.js','./js/network-unit-render.js'],
 ['./js/network-unit-render.js','./js/network-unit-map.js'],
 ['./js/network-unit-map.js','./js/network-lobby.js'],
 ['./js/network-lobby.js','./multiplayer.js']
]){
 const first=scriptPaths.indexOf(a),second=scriptPaths.indexOf(b);
 if(first<0||second<=first)throw Error('Invalid browser dependency order: '+a+' -> '+b);
}
if(!scriptPaths.includes('./js/network-supabase.js')||!scriptPaths.includes('./js/network-webrtc.js'))
 throw Error('Missing expected multiplayer transport scripts');

// Exercise real age orders, including payment, independently of source formatting.
function checkAgeOrders(){
 const tc={k:'tc',t:0,hp:100,done:true,q:[]};
 const S={tech:[{}],civ:[0],age:[2],bs:[]};
 let payments=0;
 const research=vm.runInNewContext(
  scriptByPath.get('./js/config.js')+'\n'+scriptByPath.get('./js/simulation-research.js')+'\n;research',
  {S,note(){},can:()=>true,pay(){payments++}}
 );
 function accepts(...kinds){
  S.bs=[tc,...kinds.map(k=>({k,t:0,hp:100,done:true}))];
  tc.rs=null;
  payments=0;
  const ok=research(tc,'age');
  if(ok!==!!tc.rs||payments!==Number(ok))throw Error('Invalid age queue or charge');
  return ok;
 }
 return !accepts('siege','siege')&&accepts('siege','univ')&&accepts('castle');
}

const checks = [
  ['age advancement uses reference resource costs and research times', /cost:\{f:500\},t:130/.test(source)&&/cost:\{f:800,g:200\},t:160/.test(source)&&/cost:\{f:1000,g:800\},t:190/.test(source)],
  ['age advancement shares distinct-building and single-Castle eligibility', checkAgeOrders()],
  ['farm capacity uses researched technologies', /function farmCapacity\(t,bonus\)[\s\S]{0,180}q\.coll\?75[\s\S]{0,80}q\.plow\?125[\s\S]{0,80}q\.crop\?175/.test(source)],
  ['player-built farms record ownership and charge only after creation', /plantFarm\(0,place\.x,place\.y\);\s*if\(!n\)return note\('Cannot build there'\);\s*pay\(0,civilizationBuildingCost\(k,0\)\)/.test(source)],
  ['AI-built farms record ownership', /const farm=plantFarm\(t,x,y\);if\(!farm\)continue;pay\(t,civilizationBuildingCost\('farm',t\)\);/.test(source) && source.includes('field.t=t;field.amt=farmFood(t,field)')],
  ['farm technology only affects the researching kingdom', /n\.k==='f'&&n\.fm&&n\.t===team&&S\.nd\[n\.y\*W\+n\.x\]===n/.test(source)],
  ['infantry armour upgrades use explicit unit classes', source.includes("const INFARM=new Set(['jian','whiteFeather','liuBei','liaoDao','hearth','jomsviking','ibirapema','templeGuard','eagleScout','champi','fireLancer','karambit','varangian','condottiero','mil','spear','tk','woad','bers','saml','huskarl','jaguar','kamayuk','shotel','axe','gbeto','eagle','footkonnik','flemish','serjeant','obuch','urumi','legionary','chakram','warpriest','ghulam'])")],
  ['archer armour upgrades use explicit unit classes', source.includes("const ARCHARM=new Set(['fireArcher','xianbei','grenadier','blackwood','guecha','bolas','genitour','camelArcher','mountedXbow','slinger','arc','xbow','lbow','skirm','genoa','plumed','chuko','jan','hcan','conq','wagon','eled','mgd','cavarch','arambai','rattan','kipchak','ratha','rathaM','composite'])")],
  ['Caucasus mounted class receives actual cavalry Blacksmith armour',/const CAVARM=new Set\(\[[^\]]*'monaspa'[^\]]*\]\)/.test(source)],
  ['combat damage applies all three Blacksmith armour classes and preserves Ratha eligibility', vm.runInNewContext(
   scriptByPath.get('./js/config.js')+'\n'+
   [...scriptByPath.get('./engine.js').matchAll(/^const (?:INFARM|ARCHARM|CAVARM)=new Set\([^\n]+\);$/gm)].map(m=>m[0]).join('\n')+'\n'+
   scriptByPath.get('./js/simulation-combat-bonuses.js')+'\n;'+
   '(()=>{const kinds=["mil","arc","knight","ratha","rathaM","genitour","camelArcher","mountedXbow"],classes=["m","p","s"];'+
   'for(const kind of kinds){for(const cls of classes){S.tech[0]={};const baseline=combatArmor({k:kind,t:0},cls);'+
   'for(const [keys,eligible] of [[["armI","armI2","armI3"],kind==="mil"],'+
   '[["armR","armR2","armR3"],kind==="arc"||kind==="ratha"||kind==="rathaM"||kind==="genitour"||kind==="camelArcher"||kind==="mountedXbow"],'+
   '[["armC","armC2","armC3"],kind==="knight"]]){'+
   'S.tech[0]=Object.fromEntries(keys.map(key=>[key,1]));'+
   'if(combatArmor({k:kind,t:0},cls)-baseline!==(eligible?(cls==="p"?4:3):0))return false;'+
   '}}}return true})()', {S:{tech:[{}],civ:[0],age:[3]},MA:{},PRA:{}})],
  ['hostile siege splash resolves independently of collateral damage', source.includes('(e!==p.t||!direct)&&isHostile(p.a.t,e.t)&&e.hp>0&&!e.ld&&(e.x-ix)*(e.x-ix)+(e.y-iy)*(e.y-iy)<splash2')],
  ['siege splash can damage nearby hostile buildings', source.includes('for(const e of S.bs)if((e!==p.t||!direct)&&isHostile(p.a.t,e.t)&&e.hp>0&&')&&
    source.includes('projectileImpactDistanceSquared(e,ix,iy)<splash2)dmgT(p.a,e)')],
  ['siege auto-targeting prioritises hostile buildings in range', (()=>{const start=source.indexOf('function foe(u,r,building){'),siege=source.indexOf('if(U[u.k]?.sg){',start),indexed=source.indexOf('b=nearestFoeUnit(u,r);if(b)return b;',start),fallback=source.indexOf('for(const q of S.bs)',indexed);return start>=0&&siege>start&&source.indexOf('if(b)return b',siege)<indexed&&indexed>siege&&fallback>indexed})()],
  ['farm reseeding charges the owning kingdom and reports accurately', (()=>{
   const sim=scriptByPath.get('./js/simulation.js')||'';
   const start=sim.indexOf('for(const n of S.nodes)if(');
   const end=sim.indexOf('for(const u of S.us)upU(',start);
   const farm=start>=0&&end>start?sim.slice(start,end):'';
   return farm.includes('n.fm&&n.amt<=0&&Number.isInteger(n.t)&&S.res[n.t]') &&
    farm.includes("const wood=civilizationBuildingCost('farm',n.t).w") &&
    farm.includes('if(!(S.res[n.t].w>=wood))continue') &&
    farm.includes('S.res[n.t].w-=wood') &&
    farm.includes('n.amt=farmFood(n.t,n)') &&
    farm.includes("if(n.t===0)note('Farm reseeded (-'+wood+' wood)'") &&
    !/tg\\.fm&&S\\.res\\[u\\.t\\]\\.w>=60/.test(source);
  })()],
];

for (const [name, ok] of checks) {
  if (!ok) throw new Error(`FAIL: ${name}`);
  console.log(`PASS: ${name}`);
}
console.log('PASS: syntax parsed '+scripts.length+' production browser scripts and sw.js');




updateArtRevisions({check:true});
console.log('PASS: offline artwork revisions match actual source bytes');
