// Operation counts only. No browser timing, image quality or FPS inference.
// node scripts/profile-unit-cache.mjs [off|probe|reuse|gpu] [1..4 MiB] [3|7 ticks] [--callbacks] [--model-gpu]
// The second argument is ignored outside reuse. Compare sizes at the same cadence.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {headlessGame} from '../tests/helpers/headless-game.mjs';
import {loadCoreGameSource} from './runtime-sources.mjs';

const {sandbox}=headlessGame();
sandbox.drawSequence=process.argv.includes('--order')?[]:null;
sandbox.profileCallbacks=process.argv.includes('--callbacks');
const trial=process.argv[2]||'off';
assert.ok(['off','probe','reuse','gpu'].includes(trial));
sandbox.modelGPU=trial==='gpu'&&process.argv.includes('--model-gpu');
const size=Number(process.argv[3]||4);
assert.ok([1,2,3,4].includes(size));
sandbox.profileTicks=Number(process.argv[4]||3);
assert.ok([3,7].includes(sandbox.profileTicks));
sandbox.location={search:'?unitRead='+trial+'&sourceMiB='+size};
sandbox.URLSearchParams=URLSearchParams;
sandbox.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url)));
sandbox.atlases=manifest.atlases.filter(a=>/^painted-motion-(mil|knight|arc|xbow|spear|scout|skirm|camel|ram|mang|vil)$/.test(a.id));
assert.equal(sandbox.atlases.length,11);
let seed=123,clock=0;
sandbox.Math=Object.create(Math);
sandbox.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// Make time-budgeted warmup independent of host load.
sandbox.performance.now=()=>clock+=.05;
Object.assign(sandbox,{innerWidth:2000,innerHeight:998,devicePixelRatio:1.2});
sandbox.document.getElementById('c').getContext().isContextLost=()=>false;
const source=loadCoreGameSource({includeAssets:true,includeUI:true});
vm.runInNewContext(source+`
for(const a of atlases)regAtlas(a.id,{width:a.meta.width,height:a.meta.height},a.meta);
if(!loadSeriesSLargeBattleSave()||S.us.length!==372||S.bs.length!==238)throw Error('Invalid battle');
mode='play';zm=.8;ctr(W/2,H/2);
// Operation model only. Never infer timing or pixel accuracy from this stub.
if(modelGPU){TROOP_GL.state='ready';TROOP_GL.renderer={palettes:TEAM_COLORS,paint(){},dispose(){}}}
if(drawSequence){
const originalDraw=drawUnit;
drawUnit=function(u,selected,pos){
 drawSequence.push([S.us.indexOf(u),u.t,u.k,u.x,u.y,pos?.[0],pos?.[1]]);
 return originalDraw(u,selected,pos);
};
}
if(profileCallbacks){
 // Atlas metadata was registered synchronously. Hold input and camera fixed.
 artScope.fetching=false;last=1000;acc=.001;gs=1;readPad=()=>{};ctl=()=>{};
}
// Match battle progress as well as draw count. 126 and 357 are common
// tick boundaries for both cadences. Compare allocations within each run.
const totals={},matched={frames:0};
for(let i=0;i<120;i++){
 if(profileCallbacks){
  frame2(1000+(i+1)*profileTicks*1000/30);
  if(perfStepCount!==profileTicks)throw Error('Unexpected fixture tick count');
 }else{
  resetGraphicsTraceFrame();
  for(let j=0;j<profileTicks;j++)step(DT);
  draw(profileTicks===7 ? .25 : .1);
 }
 const ticks=(i+1)*profileTicks;
 if(ticks>126&&ticks<=357){
  matched.frames++;
  for(const field of ['readbackPixels','crops','cropEvictions','rawHits','tintDemand','cropDemand'])
   matched[field]=(matched[field]||0)+GRAPHICS_TRACE.frame[field];
  if(ticks===357)Object.assign(matched,{units:S.us.length,visible:perfUnitCount});
 }
 if(TEAM_FRAME_CACHE.pixels>16*1024*1024||troopTexturePixels*4+UNIT_READ_TEST.bytes+(TROOP_GL.renderer?1392640:0)>24*1024*1024)throw Error('Cache budget exceeded');
 if(i<40)continue;
 for(const k of ['glFrames','glFallbacks','glPixels','tints','crops','readbackPixels','tintEvictions','cropEvictions','cropEntryPressure',
                 'cropPixelPressure','cropParentEvictions','tintDemand','cropDemand','rawHits']){
  totals[k]=(totals[k]||0)+(GRAPHICS_TRACE.frame[k]||0);
 }
}
if(profileCallbacks&&typeof battleTiming!=='undefined'){
 const {session,stages,window:recent,pending}=battleTiming;
 // The last draw has no following callback. Never invent its interval.
 if(session.n!==119||!pending||recent.length!==60||stages.reduce((sum,g)=>sum+g.n,0)!==119)
  throw Error('Incomplete diagnostic sample window');
 console.log(JSON.stringify({completed:session.n,lookups:session.lookups,hits:session.hits,
  avoidedBytes:session.saved,stages:stages.map(g=>g.n)}));
}
console.log({profileTicks,sourceMiB:unitSourceLimit()/1048576,CW,CH,DPR,zm,frames:80,units:S.us.length,visible:perfUnitCount,matched,totals});
`,sandbox);

if(process.argv.includes('--order'))console.log(JSON.stringify(sandbox.drawSequence));
