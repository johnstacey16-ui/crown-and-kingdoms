/* S.g includes deep-water land barriers. Ships use water and resource occupancy,
   matching movement and save reconstruction; do not reject S.g on water. */
/* Reuse A* heap buffers between synchronous searches to reduce per-path garbage on large maps. */
const PATH_HEAP_K=[],PATH_HEAP_V=[];
/* Avoid repeated allocations while exposing route statistics; no path results are retained. */
/* Aggregate A* workload counters for Xbox Edge profiling without retaining routes. */
const PATH_STATS={requests:0,expanded:0,found:0,exhausted:0,invalid:0,peakOpen:0,maxExpanded:0,routeWaypoints:0,maxWaypoints:0,formationOrders:0,formationUnits:0,formationReuse:0,fallbackReuse:0};
const pathDiagnosticsSummary=()=>{const p=PATH_STATS,valid=p.requests-p.invalid;return {...p,validRequests:valid,averageExpanded:valid?p.expanded/valid:0,averageWaypoints:p.found?p.routeWaypoints/p.found:0,successRate:valid?p.found/valid:0}};
/* Read-only snapshot for developer profiling; reset is explicit between benchmark runs. */
window.CK_PATH_DIAGNOSTICS={snapshot:pathDiagnosticsSummary,reset:()=>{for(const key of Object.keys(PATH_STATS))PATH_STATS[key]=0},recordFormation:(units,reused,fallback)=>{PATH_STATS.formationOrders++;PATH_STATS.formationUnits+=units;PATH_STATS.formationReuse+=reused;PATH_STATS.fallbackReuse+=fallback}};
function path(u,goal){PATH_STATS.requests++;if(!u||typeof goal!=='function'||!Number.isFinite(u.x)||!Number.isFinite(u.y)||u.x<0||u.y<0||u.x>=W||u.y>=H||!Number.isInteger(u.t)||!S||!PA){PATH_STATS.invalid++;return null}const hk=PATH_HEAP_K,hv=PATH_HEAP_V;hk.length=0;hv.length=0;
const {wt,nd,g,gt}=S,team=u.t+1;
const bl=u.sh?(i=>!(wt[i]&&!nd[i])):(i=>wt[i]===1||g[i]&&gt[i]!==team),sx=u.x|0,sy=u.y|0,A=PA,v=++A.v,hx=goal.hx,hy=goal.hy,hr=goal.hr||0;if(sx<0||sy<0||sx>=W||sy>=H){PATH_STATS.invalid++;return null}
if((hx===undefined)!==(hy===undefined)||(hx!==undefined&&!Number.isFinite(hx))||(hy!==undefined&&!Number.isFinite(hy))||!Number.isFinite(hr)||hr<0){PATH_STATS.invalid++;return null}
// Same octile metric and operation order, without repeated global Math lookups.
const hf=hx===undefined?()=>0:(x,y)=>{
 const tx=x+.5-hx,ty=y+.5-hy,dx=tx<0?-tx:tx,dy=ty<0?-ty:ty;
 const estimate=(dx>dy?dx+.414*dy:dy+.414*dx)-hr-.7;
 return estimate>0?estimate:0;
};
const push=(k,n)=>{let i=hk.length;hk.push(k);hv.push(n);if(hk.length>PATH_STATS.peakOpen)PATH_STATS.peakOpen=hk.length;while(i>0){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=n};
const pop=()=>{const r=hv[0],kl=hk.pop(),vl=hv.pop(),n=hk.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hk[c+1]<hk[c])c++;if(hk[c]>=kl)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=kl;hv[i]=vl}return r};
let expandedThisSearch=0;const s0=sy*W+sx;if(bl(s0)){PATH_STATS.invalid++;return null}A.st[s0]=v;A.g[s0]=0;A.pr[s0]=-1;push(0,s0);
while(hk.length){const c=pop();if(A.cl[c]===v)continue;A.cl[c]=v;const cx=c%W,cy=c/W|0,baseCost=A.g[c];PATH_STATS.expanded++;expandedThisSearch++;
if(goal(cx,cy)){PATH_STATS.found++;PATH_STATS.maxExpanded=Math.max(PATH_STATS.maxExpanded,expandedThisSearch);const p=[];for(let n=c;A.pr[n]>=0;n=A.pr[n])p.push([n%W+.5,(n/W|0)+.5]);if(!p.length)p.push([cx+.5,cy+.5]);PATH_STATS.routeWaypoints+=p.length;PATH_STATS.maxWaypoints=Math.max(PATH_STATS.maxWaypoints,p.length);return p.reverse()}
for(let dir=0;dir<8;dir++){const direction=D8[dir],dx=direction[0],dy=direction[1],nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const n=ny*W+nx;if(A.cl[n]===v||bl(n))continue;if(dx&&dy&&(bl(cy*W+nx)||bl(ny*W+cx)))continue;const ng=baseCost+(dx&&dy?1.414:1);if(A.st[n]!==v||ng<A.g[n]){A.st[n]=v;A.g[n]=ng;A.pr[n]=c;push(ng+hf(nx,ny),n)}}}
PATH_STATS.exhausted++;PATH_STATS.maxExpanded=Math.max(PATH_STATS.maxExpanded,expandedThisSearch);return null}
function d2(px,py,t){const s=t.s||0,dx=Math.max(t.x-px,0,px-(t.x+s)),dy=Math.max(t.y-py,0,py-(t.y+s));return Math.hypot(dx,dy)}
// Optional inner distance lets minimum-range units seek a firing band rather
// than accept their current too-close tile as an already completed retreat.
const goalNear=(t,r,min=0)=>{const max=Math.max,rr=r*r,inner=min*min,sz=t.s||0,left=t.x,top=t.y,right=left+sz,bottom=top+sz,f=(x,y)=>{const px=x+.5,py=y+.5,dx=max(left-px,0,px-right),dy=max(top-py,0,py-bottom);const distance=dx*dx+dy*dy;return distance<=rr&&distance>=inner};f.hx=t.x+(t.s||0)/2;f.hy=t.y+(t.s||0)/2;f.hr=r+(t.s||0)/2;return f};
const gp=(x,y,r)=>{const rr=r*r,f=(a,b)=>{const dx=a+.5-x,dy=b+.5-y;return dx*dx+dy*dy<rr};f.hx=x;f.hy=y;f.hr=r;return f};
