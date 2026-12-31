// A bounded scripted opponent, not a replacement for the production enemy AI.
// Uses paid construction/training/research and normal player gather/attack orders.
export const scriptedPlayer = `
let playerNextOrder=0;
const playerStats={trained:0,buildOrders:0,ageOrders:0,attackOrders:0};
function scriptedPlayerTick(){
 if(S.t<playerNextOrder)return;playerNextOrder=S.t+3;
 const bs=S.bs.filter(b=>b.t===0&&b.hp>0),workers=S.us.filter(u=>u.t===0&&u.k==='vil'&&u.hp>0&&!u.ld),tc=bs.find(b=>b.k==='tc'&&b.done);
 if(!tc)return;
 const count=k=>bs.filter(b=>b.k===k).length;
 const build=k=>{const before=S.bs.length;aiBuild(workers,k,0);if(S.bs.length>before)playerStats.buildOrders++};
 const support=populationSupportKind(0);
 if(popOf(0)+4>=capOf(0)&&capOf(0)<popLimit&&!bs.some(b=>b.k===support&&!b.done))build(support);
 for(const k of (typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ[0])?['lumber','mill']:['lumber','mill','mine']))if(!count(k)){build(k);break}
 if(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ[0])&&!count('bar'))build('bar');
 if(S.age[0]>=1){
  if(!count('bar'))build('bar');
  else if(!count('rng'))build('rng');
  // A Range alone is not enough: Castle Age requires two different Feudal
  // buildings. The old driver never supplied the second prerequisite.
  else if(S.age[0]===1&&!count('stable'))build('stable');
  if(S.age[0]>=2&&!count('siege'))build('siege');
 }
 if(!tc.rs&&!tc.q.length){
  if(workers.length>=(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ[0])&&S.age[0]===0?12:18)&&research(tc,'age'))playerStats.ageOrders++;
  else if(workers.length<(typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ[0])&&S.age[0]===0?12:S.age[0]?28:18)&&train(tc,'vil'))playerStats.trained++;
 }
 const army=S.us.filter(u=>u.t===0&&u.hp>0&&!u.ld&&U[u.k]?.dmg>0&&!['vil','king','cart','cog'].includes(u.k));
 // Keep a small defence force but stop perpetually buying Feudal troops once
 // the genuine age prerequisites are built: save the 800 food and 200 gold.
 const ancient=typeof isRomeCivilization==='function'&&isRomeCivilization(S.civ[0]);
 const savingForCastle=S.age[0]===1&&workers.length>=18&&ageRequirements(0).ready;
 const savingForTool=ancient&&S.age[0]===0&&workers.length>=12&&ageRequirements(0).ready;
 for(const b of bs)if(b.done&&!b.rs&&!b.q.length){
  const kind=b.k==='bar'?(ancient?'rorClub':'spear'):b.k==='rng'?(ancient?'rorBow':'arc'):b.k==='siege'?(ancient?'rorStoneThrower':'ram'):null;
  if(kind&&army.length<40&&(!ancient||S.age[0]>0||army.length<3)&&(!savingForCastle||army.length<8)&&(!savingForTool||army.length<3)&&train(b,kind))playerStats.trained++;
 }
 // Reassign only idle/empty-handed workers; carried resources are never discarded.
 const desired=S.res[0].w<100&&S.res[0].f>300?{f:.30,w:.55,g:.15}:(savingForCastle||savingForTool)?{f:.58,w:.32,g:.10}:{f:.45,w:.35,g:.20};const assigned={f:0,w:0,g:0};
 for(const u of workers)if(u.o==='g'&&u.ct in assigned)assigned[u.ct]++;
 for(const u of workers){
  if(u.o!=='i'&&!(u.o==='g'&&!u.car&&!u.ret))continue;
  const k=Object.keys(desired).sort((a,b)=>(assigned[a]/Math.max(1,workers.length)-desired[a])-(assigned[b]/Math.max(1,workers.length)-desired[b]))[0];
  if(u.o==='g'&&(u.ct===k||assigned[u.ct]<=Math.ceil((desired[u.ct]||0)*workers.length)))continue;
  let nodes=S.nodes.filter(n=>n.k===k&&n.amt>0&&!n.fi&&autoHarvestable(u,n)&&resourceHasWorksite(u,n)&&Math.hypot(n.x-tc.x,n.y-tc.y)<30).sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y));
  if(k==='f'&&(!ancient||buildingUnlock('farm',0).state==='available')&&(!nodes.length||nodes[0].fm&&S.nodes.filter(n=>n.fm&&n.t===0&&n.amt>0).length<Math.ceil(workers.length*.5))&&can(0,civilizationBuildingCost('farm',0))){
   farm:for(let r=4;r<=10;r++)for(let dx=-r;dx<=r;dx++)for(const dy of [-r,r]){const x=tc.x+dx,y=tc.y+dy;if(!okPlace(0,'farm',x,y)||!path(u,gp(x+.5,y+.5,1.5)))continue;const n=plantFarm(0,x,y);if(n){pay(0,civilizationBuildingCost('farm',0));nodes=[n,...nodes];playerStats.buildOrders++;break farm}}
  }
  for(const n of nodes.slice(0,6))if(path(u,goalNear(n,1))){if(u.o==='g'&&u.ct in assigned)assigned[u.ct]--;S.sel=[u];orderSel(n,n.x+.5,n.y+.5);assigned[k]++;break}
 }
 const threat=S.us.find(u=>u.t===1&&u.hp>0&&!u.ld&&d2(u.x,u.y,tc)<16);
 // The scripted attacker knows the opposing capital location; no fog/UI acceptance is claimed.
 const target=threat||(army.length>=16?S.bs.find(b=>b.t===1&&b.k==='tc'&&b.hp>0):null);
 if(target){const ready=army.filter(u=>u.o!=='a'||u.tg!==target);if(ready.length){S.sel=ready;orderSel(target,target.x+(target.s||0)/2,target.y+(target.s||0)/2);playerStats.attackOrders++}}
 S.sel=[];
}
`;
