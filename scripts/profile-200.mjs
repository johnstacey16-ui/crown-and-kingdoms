// node [--expose-gc] scripts/profile-200.mjs [--repeats=30] [--json]
// Manual simulation profiling only. V8 VM timings do not measure rendering or Xbox FPS.
import {readFileSync} from 'node:fs';
import {Session} from 'node:inspector/promises';
import {performance,PerformanceObserver} from 'node:perf_hooks';
import {runInNewContext} from 'node:vm';
import {headlessGame} from '../tests/helpers/headless-game.mjs';

const repeats=Number(process.argv.find(a=>a.startsWith('--repeats='))?.slice(10)??30);
if(!Number.isInteger(repeats)||repeats<1||repeats>500)throw Error('Expected --repeats=1 through 500');

// Reuse the exact seeded smoke fixture without running the campaign suite.
// Extract only its setup and benchmark, failing closed if their boundaries move.
const smoke=readFileSync(new URL('../tests/simulation-smoke.test.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
function section(from,to){
 const i=smoke.indexOf(from),j=smoke.indexOf(to,i+1);
 if(i<0||j<=i)throw Error('Update profiler for changed smoke fixture near '+from);
 return smoke.slice(i,j);
}
const setup=section('let aiPeak = {};','  auditSaveTimersAndRng()');
const benchmark=section('  benchmarkArmy(count,','  runFourKingdomMassBattle(');
const loop='for (let i = 0; i < ticks; i++) step(1 / 30);';
if(!benchmark.includes(loop))throw Error('Smoke benchmark loop changed');
const {source,sandbox}=headlessGame();
let times=[],windows=[];
sandbox.measureTicks=(tick,count)=>{
 const start=performance.now();
 for(let i=0;i<count;i++){
  const t=performance.now();
  tick();
  times.push(performance.now()-t);
 }
 windows.push([start,performance.now()]);
};
const body=benchmark.replace(loop,'measureTicks(function measuredTick(){step(1 / 30)},ticks);');
runInNewContext(source+'\n'+setup+body+'\n};',sandbox,{filename:'simulation-smoke.js',timeout:15000});
const session=new Session();
session.connect();
const round=n=>Number(n.toFixed(3));
const heap=()=>process.memoryUsage().heapUsed/1048576;

async function hotspots(run){
 // Keep inspector sampling outside measured runs and exclude world setup.
 await session.post('Profiler.start');
 for(let i=0;i<16;i++)run();
 const {profile}=await session.post('Profiler.stop');
 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),hits=new Map();
 let samples=0;
 function collect(node){
  const name=node.callFrame.functionName||'(anonymous)';
  samples+=node.hitCount;
  hits.set(name,(hits.get(name)||0)+node.hitCount);
  for(const id of node.children||[])collect(nodes.get(id));
 }
 for(const node of profile.nodes)if(node.callFrame.functionName==='measuredTick')collect(node);
 return {samples,selfPercent:samples?Object.fromEntries([...hits].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name,n])=>[name,round(n*100/samples)])):{}};
}
async function measure(combat){
 const run=()=>{
  const result=sandbox.__CK_TEST__.benchmarkArmy(200,30,combat);
  if(result.units!==200||result.ticks!==30)throw Error('Unexpected benchmark population or duration');
 };
 for(let i=0;i<6;i++)run();
 times=[];windows=[];
 global.gc?.();
 const gc=[],obs=new PerformanceObserver(list=>gc.push(...list.getEntries()));
 obs.observe({entryTypes:['gc']});
 const before=heap();
 let peak=before;
 for(let i=0;i<repeats;i++){run();peak=Math.max(peak,heap())}
 await new Promise(resolve=>setImmediate(()=>setImmediate(resolve)));
 gc.push(...obs.takeRecords());obs.disconnect();
 const timed=gc.filter(e=>windows.some(([a,b])=>e.startTime>=a&&e.startTime<b));
 global.gc?.();
 const after=heap();
 if(times.length!==30*repeats)throw Error('Unexpected tick count');
 times.sort((a,b)=>a-b);
 const p=q=>round(times[Math.ceil(times.length*q)-1]);
 return {scenario:combat?'combat':'idle',ticks:times.length,p50Ms:p(.5),p95Ms:p(.95),p99Ms:p(.99),maxMs:p(1),
  over16ms:times.filter(t=>t>16).length,heapMiB:{before:round(before),peakBetweenRuns:round(peak),after:round(after)},
  gcStartsDuringTicks:timed.length,gcDurationMs:round(timed.reduce((sum,e)=>sum+e.duration,0)),cpu:await hotspots(run)};
}
try{
 await session.post('Profiler.enable');
 await session.post('Profiler.setSamplingInterval',{interval:250});
 const results=[await measure(true),await measure(false)];
 const report={node:process.version,scope:'Seeded Node VM simulation only. Each repetition restarts the world. CPU samples use 16 separate runs.',units:200,repeats,warmups:6,ticksPerRun:30,forcedGc:!!global.gc,results};
 if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
 else{
  console.log(report.scope);
  for(const {cpu,...timing} of results)console.log(timing,'CPU self %',cpu);
 }
}finally{session.disconnect()}
