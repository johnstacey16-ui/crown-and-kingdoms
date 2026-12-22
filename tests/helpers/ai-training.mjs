import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Isolate the production planner and real queue counter. Supply a controlled
// building menu and record both attempted orders and fallback RNG draws.
const script=new vm.Script(['config','simulation-production-queues','ai-policy','ai-production']
 .map(name=>readFileSync(new URL('../../js/'+name+'.js',import.meta.url),'utf8')).join('\n')+
 '\n;train=recordOrder;aiPlanMilitaryTraining');

export function planTraining({
 site='bar',options=[],sites=[{}],owned=[],queued=[],ships=[],threat=ships.length,
 composition={},age=3,tech={},civ=0,coast=false,resources={f:5000,w:5000,g:5000,s:5000}
}={}){
 const units=keys=>keys.map(k=>({k,hp:10}));
 const bl=sites.map(overrides=>({k:site,t:1,hp:100,done:true,q:[],options,...overrides}));
 if(queued.length)bl.push({k:site,t:1,hp:100,done:false,q:units(queued)});
 const orders=[];
 let draws=0;
 const S={age:[0,age],civ:[0,civ],tech:[{},tech],r:()=>{draws++;return 0}};
 const plan=script.runInNewContext({
  S,aip:0,GUNPOWDER_UNITS:new Set(),trOf:b=>b.options,
  aiCoastalSiegeTargets:()=>coast?[{}]:[],
  can:(team,cost)=>Object.entries(cost).every(([key,n])=>resources[key]>=n),
  recordOrder(b,k){
   orders.push(k);
   if(b.reject)return false;
   b.q.push({k,t:10});
   return true;
  }
 });
 plan(1,{my:units(owned),vil:[],arm:[],bl,tc:null,R:resources,
  humanArmy:[],humanShips:units(ships),navalThreatCount:threat,composition});
 return {orders,draws};
}
