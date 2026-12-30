// Operation counts only. No browser timing, image quality or FPS inference.
// Run this same script on both revisions with node scripts/profile-unit-cache.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {headlessGame} from '../tests/helpers/headless-game.mjs';
import {loadCoreGameSource} from './runtime-sources.mjs';

const {sandbox}=headlessGame();
const trial=process.argv[2]||'off';
assert.ok(['off','probe','reuse'].includes(trial));
sandbox.location={search:'?unitRead='+trial};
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
const totals={};
for(let i=0;i<120;i++){
 resetGraphicsTraceFrame();
 for(let j=0;j<3;j++)step(DT);
 draw(.1);
 if(TEAM_FRAME_CACHE.pixels>16*1024*1024||troopTexturePixels*4+UNIT_READ_TEST.bytes>24*1024*1024)throw Error('Cache budget exceeded');
 if(i<40)continue;
 for(const k of ['tints','crops','readbackPixels','tintEvictions','cropEvictions','cropEntryPressure',
                 'cropPixelPressure','cropParentEvictions','tintDemand','cropDemand','rawHits']){
  totals[k]=(totals[k]||0)+(GRAPHICS_TRACE.frame[k]||0);
 }
}
console.log({CW,CH,DPR,zm,frames:80,units:S.us.length,visible:perfUnitCount,totals});
`,sandbox);
