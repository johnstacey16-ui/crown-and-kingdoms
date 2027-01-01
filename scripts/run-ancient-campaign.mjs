// Natural scripted player through the actual paid placement, training,
// research and combat paths. No synthetic unit kills or completion flags.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from '../tests/helpers/headless-game.mjs';
const index=Number(process.env.CK_MISSION??28);
assert.ok(Number.isInteger(index)&&index>=28&&index<=39,'Ancient mission must be 28–39');
const {source,sandbox}=headlessGame();vm.createContext(sandbox);
sandbox.index=index;
vm.runInContext(source+`
 startScenario(index);
 globalThis.plan=CAMP[index].plan;
 globalThis.log={builds:[],research:[],trained:{},attacks:0,switches:0,ages:0};
 let next=0;
 const owned=kind=>S.bs.filter(b=>b.t===0&&b.k===kind&&b.done&&b.hp>0);
 const count=kind=>aliveUnits(0,kind).length+S.bs.filter(b=>b.t===0&&b.hp>0).reduce((n,b)=>n+(b.q||[]).filter(q=>q.k===kind).length,0);
 function build(kind){
  if(S.bs.some(b=>b.t===0&&b.k===kind&&b.hp>0&&!b.done))return;
  const workers=aliveUnits(0,'vil'),home=tcOf(0),before=S.bs.length,stock={...S.res[0]};
  if(kind==='dock'){
   const cost=civilizationBuildingCost(kind,0),water=campaignWaterRegions(),sites=[];
   if(buildingUnlock(kind,0).state==='available'&&can(0,cost)){
    for(let y=1;y<H-2;y++)for(let x=1;x<W-2;x++)if(okPlace(0,kind,x,y)&&campaignDockAccess(x,y,B.dock.s,water,5))sites.push({x,y,s:B.dock.s});
    sites.sort((a,b)=>d2(a.x,a.y,home)-d2(b.x,b.y,home));
    for(const site of sites.slice(0,80)){const choice=aiReachableBuilder(workers,site);if(!choice)continue;const b=addB(0,kind,site.x,site.y,false);pay(0,cost);choice.builder.o='b';choice.builder.tg=b;choice.builder.p=choice.route;break;}
   }
  }else aiBuild(workers,kind,0);
  if(S.bs.length>before){const b=S.bs.at(-1);log.builds.push({kind,id:b.netId,paid:Object.fromEntries(Object.entries(stock).filter(([r])=>stock[r]!==S.res[0][r]).map(([r,n])=>[r,n-S.res[0][r]]))});}
 }
 function purchase(kind,key){const site=owned(kind).find(b=>!b.rs&&!b.q.length);if(!site)return false;const before={...S.res[0]};if(!research(site,key))return false;
  log.research.push({kind,key,paid:Object.fromEntries(Object.entries(before).filter(([r])=>before[r]!==S.res[0][r]).map(([r,n])=>[r,n-S.res[0][r]]))});return true;
 }
 function ensureTrain(kind,target){const sourceKind=kind==='immortalBow'?'immortal':kind;if(count(kind)>=target)return;
  if(kind==='immortalBow'&&aliveUnits(0,'immortal').length>2){const units=aliveUnits(0,'immortal').slice(2,2+target-aliveUnits(0,'immortalBow').length);if(units.length&&orderImmortalMode(units,'bow',0))log.switches+=units.length;return;}
  if(popOf(0)+2>=capOf(0)){build('house');return;}
  const sites=S.bs.filter(b=>b.t===0&&b.done&&b.hp>0&&!b.rs&&b.q.length<2&&trOf(b).includes(sourceKind));
  if(kind==='immortalBow'&&count('immortal')+aliveUnits(0,'immortalBow').length>=4)return;
  for(const site of sites){if(train(site,sourceKind)){log.trained[sourceKind]=(log.trained[sourceKind]||0)+1;break;}}
 }
 function act(){
  if(S.t<next||S.over)return;next=S.t+2;
  const tc=tcOf(0);if(!tc)return;
  const workers=aliveUnits(0,'vil');
  // Keep one actual worker on a pending foundation even after being driven off.
  for(const b of S.bs.filter(b=>b.t===0&&b.hp>0&&!b.done)){
   if(!workers.some(u=>u.o==='b'&&u.tg===b)){const choice=aiReachableBuilder(workers,b);if(choice){choice.builder.o='b';choice.builder.tg=b;choice.builder.p=choice.route;choice.builder.rp=1;}}
  }
  if(!S.bs.some(b=>b.t===0&&b.hp>0&&!b.done)){
   if(index===30&&cb('dock')<2&&owned('dock').some(b=>b.q?.[0]?.t===0&&!spawnPos(b)))build('dock');
   for(const [k,n] of plan.build||[])if(cb(k)<n&&buildingUnlock(k,0).state==='available'){build(k);break;}
  }
  if(plan.age!==undefined&&S.age[0]<plan.age&&ageRequirements(0).ready&&!tc.rs&&!tc.q.length){if(purchase('tc','age'))log.ages++;}
  const sc=CAMP[index];
  for(const [kind,key,label,local] of plan.research||[]){
   const g=sc.goals.find(g=>g.id==='tech-'+key);
   if(!g.ok()&&owned(kind).every(b=>b.rs?.k!==key))purchase(kind,key);
  }
  for(const [kind,n] of plan.units||[])ensureTrain(kind,n);
  if(workers.length<7&&popOf(0)<capOf(0)-1&&!tc.rs&&!tc.q.length&&!(plan.age!==undefined&&S.age[0]<plan.age&&ageRequirements(0).ready))if(train(tc,'vil'))log.trained.vil=(log.trained.vil||0)+1;
  if(plan.harvest)for(const worker of workers)if(worker.o==='i'){const kind=['w','f','g','s'][workers.indexOf(worker)%4],node=findNode(worker,kind,28)||findNode(worker,'w',28);if(node)orderResourceWork(worker,node);}
  const target=plan.target&&S.bs.find(b=>b.netId===cmp.d.ancientTargetId&&b.hp>0);
  // Never destroy the marked structure prematurely; complete the other live
  // objectives while defending. Then keep the siege on the real target.
  const ready=target&&sc.goals.filter(g=>g.id!=='target').every(g=>g.ok());
  const army=aliveUnits(0).filter(u=>!u.ld&&U[u.k]?.dmg>0&&!['vil','mon','fish','king','cart','cog','trn'].includes(u.k));
  for(const u of army){
   let enemy=null;
   const siege=u.k==='ram'||u.k==='rorStoneThrower'||u.k==='rorCatapultShip'||u.k==='rorBallista';
   if(ready&&!!u.sh===!!B[target.k]?.wat&&siege)enemy=target;
   if(!enemy){const near=aliveUnits(1).filter(e=>!e.ld&&!!e.sh===!!u.sh&&e.k!=='vil'&&U[e.k]?.dmg>0&&d2(u.x,u.y,e)<(ready?13:10)).sort((a,b)=>d2(u.x,u.y,a)-d2(u.x,u.y,b));enemy=near[0]||null;}
   if(!enemy&&ready&&!!u.sh===!!B[target.k]?.wat)enemy=target;
   if(enemy){if(u.o!=='a'||u.tg!==enemy){S.sel=[u];orderSel(enemy,enemy.x+(enemy.s||0)/2,enemy.y+(enemy.s||0)/2);log.attacks++;}}
   else if(u.sh&&(!u.tg||u.tg.hp<=0||u.o==='a'&&!u.p.length)&&u.o!=='m'){const dock=owned('dock')[0];if(dock){const spots=raidShipPositions(dock,100,0).filter(([x,y])=>Math.hypot(x-dock.x-dock.s/2,y-dock.y-dock.s/2)>4);for(const [x,y] of spots){if(!path(u,gp(x,y,.75)))continue;S.sel=[u];orderSel(null,x,y);break;}}}
   else if(!u.sh&&(!u.tg||u.tg.hp<=0)&&u.o!=='G'){u.o='G';u.tg=tc;u.p=[];u.rp=0;}
  }
  S.sel=[];
 }
 globalThis.run=(n)=>{for(let i=0;i<Math.round(n*30)&&!S.over;i++){act();step(1/30);}return {title:CAMP[index].t,time:cmp.t,result:S.over,reason:S.why||null,objectives:CAMP[index].goals.map(g=>({id:g.id,complete:!!cmp.d[g.id],predicate:g.ok()})),target:S.bs.find(b=>b.netId===cmp.d.ancientTargetId)?.hp??null,home:tcOf(0)?.hp??0,age:S.age[0],dockQueues:S.bs.filter(b=>b.t===0&&b.k==='dock'&&b.done&&b.hp>0).map(b=>({x:b.x,y:b.y,q:b.q.map(q=>({k:q.k,t:q.t}))})),capacity:capOf(0),pop:popOf(0),live:aliveUnits(0).reduce((a,u)=>(a[u.k]=(a[u.k]||0)+1,a),{}),resources:{...S.res[0]},events:Object.keys(cmp.e).length,recorded:campDone()[index]===1,log};};
 globalThis.saveReload=()=>saveG(false,'ancient-acceptance')&&loadG(false,'ancient-acceptance');
 `,sandbox);
let state=sandbox.run(0);
assert.ok(state.objectives.every(o=>!o.complete&&!o.predicate),'No objective starts complete');
let reloaded=false;
while(!state.result&&state.time<1200){state=sandbox.run(30);if(!reloaded&&state.time>=90&&!state.result){assert.equal(sandbox.saveReload(),true,'Ancient campaign reload must succeed');reloaded=true;}if(Math.round(state.time)%60===0||state.result)console.log(JSON.stringify(state));}
assert.equal(state.result,'win',state.title+' must finish naturally: '+JSON.stringify(state));
assert.ok(state.objectives.every(o=>o.complete&&o.predicate),'Every objective is satisfied on the natural win');
assert.ok(state.recorded&&state.home>0&&state.log.builds.length>0&&state.log.research.length>0&&Object.values(state.log.trained).some(n=>n>0));
assert.ok(reloaded,'Campaign survived paid construction/research and actual reload');
if(index===31)assert.ok(state.log.switches>=2,'Immortal bow stance must actually be ordered');
if([29,30,32,33,35,39].includes(index))assert.ok(state.log.attacks>0,'The marked structure was attacked with real units');
console.log('ancient-campaign-result: '+JSON.stringify({...state,reloaded}));
