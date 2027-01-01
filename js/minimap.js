/* Shared fog-of-war visibility and minimap data. */
const FOG_OFFSETS={};for(let r=3;r<=21;r++){const a=[];for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r)a.push([x,y]);FOG_OFFSETS[r]=a}
// Town Patrol and faction-specific sight can exceed the old precomputed radius.
function fogOffsets(radius){
 const r=Math.max(1,Math.min(64,Math.floor(radius)||1));
 if(!FOG_OFFSETS[r]){const a=[];for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r)a.push([x,y]);FOG_OFFSETS[r]=a}
 return FOG_OFFSETS[r];
}
function fog(){S.vs.fill(0);const m=(e,r)=>{const h=(e.s||0)/2,cx=(e.x+h)|0,cy=(e.y+h)|0,a=fogOffsets(r);for(let i=0;i<a.length;i++){const x=cx+a[i][0],y=cy+a[i][1];if(x>=0&&x<W&&y>=0&&y<H)S.vs[y*W+x]=S.ex[y*W+x]=1}};
const spies=hasSharedSpies(0),sharesVision=t=>spies||t===0||diplomacyRelation(0,t)==='ally';
for(const u of S.us)if(sharesVision(u.t)&&u.hp>0&&!u.ld)m(u,unitSight(u));
for(const b of S.bs)if(sharesVision(b.t)&&b.hp>0)m(b,buildingSight(b));
for(const sheep of S.nodes||[])if(liveHerdable(sheep)&&S.nd?.[sheep.y*W+sheep.x]===sheep&&Number.isInteger(sheep.herdTeam)&&sharesVision(sheep.herdTeam))m(sheep,2)}
const MC={sh:[95,159,196],w:[47,106,153],t:[30,90,30],g:[232,192,48],s:[150,160,160],f:[210,60,60],l:[75,135,60],k:[0,0,0]};
function mmUp(){const d=mmd.data,charted=hasCircumnavigation(0);for(let i=0;i<W*H;i++){let c=MC.k,f=1;if(S.ex[i]||charted){const n=S.ex[i]?S.nd[i]:null;c=S.wt[i]===2?MC.sh:S.wt[i]?MC.w:n&&n.amt>0?n.k==='w'?MC.t:n.k==='g'?MC.g:n.k==='s'?MC.s:MC.f:MC.l;if(!S.vs[i])f=.6}
d[i*4]=c[0]*f;d[i*4+1]=c[1]*f;d[i*4+2]=c[2]*f;d[i*4+3]=255}mmx.putImageData(mmd,0,0)}
/* Minimap coordinate transforms, filters and overlays. */

const w2m=(r,x,y)=>[r.x+r.w/2+(x/W-y/H)*r.w/2,r.y+(x/W+y/H)*r.h/2];
// Only a press inside the visible diamond can navigate the small minimap.
// The surrounding HUD (including the rectangle's transparent corners) is
// ordinary gameplay space; it must not teleport the camera.
function minimapContains(r,x,y){
 if(!r||![r.x,r.y,r.w,r.h,x,y].every(Number.isFinite)||r.w<=0||r.h<=0)return false;
 return Math.abs(x-(r.x+r.w/2))/(r.w/2)+Math.abs(y-(r.y+r.h/2))/(r.h/2)<=1;
}
const m2w=(r,px,py)=>{const a=(px-r.x-r.w/2)/(r.w/2),b=(py-r.y)/(r.h/2);return[cl((a+b)/2,0,1)*W,cl((b-a)/2,0,1)*H]};
const ECOB=['tc','house','lumber','mine','mill','market','dock','farm','caravanserai'],mmOk=(k,isB)=>mmM===0||(mmM===1?(isB?ECOB.includes(k):(k==='vil'||k==='fish')):(isB?!ECOB.includes(k):(k!=='vil'&&k!=='fish')));
// Starting relic marks are map annotations. They leave both fog and targets alone.
function startingRelicMarkers(world,team,sight,width){
 if(!world.startingRelics?.length||!alliedCivilizationIds(team,world).some(id=>CIV[id].teamStartingRelics))return [];
 return world.startingRelics.filter(({x,y})=>!sight[Math.floor(y)*width+Math.floor(x)]);
}
function startingEnemyTownCenters(world,team,sight,width){
 if(world.civ?.[team]!==28)return [];
 return (world.startingTownCenters||[]).filter(({t,x,y})=>t!==team&&
  (world.dip?.[team]?.[t]??'enemy')==='enemy'&&!sight[Math.floor(y)*width+Math.floor(x)]);
}
function revealedEnemyCastles(world,team,sight,width){
 if(world.civ?.[team]!==45)return [];
 return (world.bs||[]).filter(b=>b.k==='castle'&&b.done&&b.hp>0&&b.t!==team&&
  (world.dip?.[team]?.[b.t]??'enemy')==='enemy').map(b=>({x:b.x+b.s/2,y:b.y+b.s/2}))
  .filter(({x,y})=>!sight[Math.floor(y)*width+Math.floor(x)]);
}
function drawStartingTownCenterMarker(context,x,y,size){
 context.strokeStyle='#f08276';context.lineWidth=1.5;
 context.strokeRect(x-size,y-size,size*2,size*2);
}
function drawTreasonMarker(context,x,y,r,time){
 if(Math.floor(time*4)%2)return;
 context.strokeStyle='#ff463a';context.lineWidth=2;
 context.beginPath();context.moveTo(x-r,y-r);context.lineTo(x+r,y+r);
 context.moveTo(x-r,y+r);context.lineTo(x+r,y-r);context.stroke();
}
function drawRelicMapMarker(context,x,y,r,historical){
 context.beginPath();
 context.moveTo(x,y-r);context.lineTo(x+r,y);context.lineTo(x,y+r);context.lineTo(x-r,y);
 context.closePath();
 if(historical){
  context.strokeStyle='#f2d47a';context.lineWidth=1.5;context.stroke();
 }else{
  context.fillStyle='#f2d47a';context.fill();
 }
}
function minimapDraw(r,big){X.save();X.fillStyle='#000';dia(r.x+r.w/2,r.y+r.h/2,r.w/2+4,r.h/2+4);X.fill();X.imageSmoothingEnabled=false;X.setTransform(DPR*r.w/2/W,DPR*r.h/2/W,-DPR*r.w/2/H,DPR*r.h/2/H,DPR*(r.x+r.w/2),DPR*r.y);if(mmF<2){X.globalAlpha=mmF?.5:1;X.drawImage(mmc,0,0);X.globalAlpha=1}X.setTransform(DPR,0,0,DPR,0,0);
for(const b of S.bs)if((b.t===0||S.ex[b.y*W+b.x])&&mmOk(b.k,1)){const P=w2m(r,b.x+b.s/2,b.y+b.s/2);X.fillStyle=teamColor(b.t);X.fillRect(P[0]-2-big,P[1]-2-big,4+big*2,4+big*2)}
for(const u of S.us)if(vis(u)&&!u.ld&&mmOk(u.k,0)){const P=w2m(r,u.x,u.y);X.fillStyle=teamColor(u.t);X.fillRect(P[0]-1-big,P[1]-1-big,2+big*2,2+big*2)}
if(mmM!==2)for(const center of startingEnemyTownCenters(S,0,S.vs,W)){
 const [x,y]=w2m(r,center.x,center.y);
 drawStartingTownCenterMarker(X,x,y,3+big);
}
if(mmM!==1)for(const center of revealedEnemyCastles(S,0,S.vs,W)){
 const [x,y]=w2m(r,center.x,center.y);drawStartingTownCenterMarker(X,x,y,4+big);
}
if(mmM===0){
 for(const relic of startingRelicMarkers(S,0,S.vs,W)){
  const [x,y]=w2m(r,relic.x,relic.y);
  drawRelicMapMarker(X,x,y,3+big,true);
 }
 for(const relic of S.rel){
  if(relic.c||relic.m||!S.vs[Math.floor(relic.y)*W+Math.floor(relic.x)])continue;
  const [x,y]=w2m(r,relic.x,relic.y);
  drawRelicMapMarker(X,x,y,3+big,false);
 }
}
if(mmM!==1)for(const king of activeTreasonKings(0,S)){const [x,y]=w2m(r,king.x,king.y);drawTreasonMarker(X,x,y,4+big,S.t)}
if(vm===5){const P=w2m(r,W/2,H/2);X.strokeStyle='#f2d28a';X.lineWidth=2;X.beginPath();X.arc(P[0],P[1],3+big,0,Math.PI*2);X.stroke();X.fillStyle='#f2d28a';X.fillRect(P[0]-1-big,P[1]-1-big,2+big*2,2+big*2)}
if(S.ping&&S.t-S.ping.t<6){const P=w2m(r,S.ping.x,S.ping.y),rr=6+((S.t*6)%10);X.strokeStyle='#ff3030';X.lineWidth=2;X.beginPath();X.arc(P[0],P[1],rr,0,7);X.stroke()}
if(S.flare&&S.t-S.flare.t<3){const P=w2m(r,S.flare.x,S.flare.y);X.strokeStyle='#fff';X.lineWidth=2;X.beginPath();X.arc(P[0],P[1],5+((S.t*8)%12),0,7);X.stroke()}
X.strokeStyle='#fff';X.lineWidth=1.5;X.beginPath();[[0,0],[CW,0],[CW,CH],[0,CH]].forEach((c,i)=>{const w=s2w(c[0],c[1]),P=w2m(r,cl(w[0],0,W),cl(w[1],0,H));i?X.lineTo(P[0],P[1]):X.moveTo(P[0],P[1])});X.closePath();X.stroke();
X.strokeStyle='#c9a24a';X.lineWidth=3;dia(r.x+r.w/2,r.y+r.h/2,r.w/2+3,r.h/2+3);X.stroke();X.restore()}

