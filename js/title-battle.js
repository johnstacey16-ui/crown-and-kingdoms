/* A small, self-contained siege on the road outside the capital. Coordinates
 * are relative to the 960 x 540 painting. No match, save, timer or game RNG. */
function createTitleSkirmish(){
 let seed=7931;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const field={time:0,lines:[],archers:[],shots:[],fallen:[],impacts:[]};
 const direction=team=>team===0?-1:1;
 const spacing=u=>u.h*(u.kind==='knight'?.48:.32);
 function recruit(line,team,kind,x){
  const h=line.size*(kind==='knight'?1.2:1);
  return {kind,x,y:line.y+(random()-.5)*line.size*.23,h,team,
   hp:kind==='knight'?65:38,pace:kind==='knight'?1.85:1.05,
   period:.96+random()*.42,phase:random(),state:1,hit:0,alpha:1};
 }
 // Vary rank depth and frontage with distance from the camera.
 for(const [y,size,center,count] of [[345,22,569,6],[364,28,621,5],[389,35,578,5],[421,45,684,4],[462,56,632,3]]){
  const line={y,size,center,count,ranks:[[],[]],wave:[0,0]};
  field.lines.push(line);
  for(const team of [0,1]){
   let x=center;
   for(let i=0;i<count;i++){
    const kind=i===0?'mil':(y===462||i===3?'knight':i%2?'spear':'mil');
    const u=recruit(line,team,kind,x);
    u.x=x-direction(team)*spacing(u);
    x=u.x-direction(team)*(spacing(u)+size*(.1+random()*.29));
    if(!i)u.state=2;
    line.ranks[team].push(u);
   }
  }
 }
 for(let i=0;i<6;i++)field.archers.push({kind:'arc',team:0,x:492+i*21,y:242-i*1.65,h:17,period:3.5,phase:.2-i*.018});
 for(let i=0;i<5;i++){
  field.archers.push({kind:'arc',team:1,x:410+(i%2)*26,y:344+i*10,h:24+i*2,period:2.9,phase:random()});
  field.archers.push({kind:'arc',team:0,x:855+i%2*35,y:367+i*12,h:30+i*3,period:2.9,phase:random()});
 }
 field.archers.push({kind:'mang',team:1,x:421,y:437,h:59,period:4.2,phase:.34});
 function damage(target,power){
  if(!target||target.hp<=0)return;
  target.hp-=power;target.hit=.23;
  field.impacts.push({x:target.x,y:target.y-target.h*.57,life:.25,big:false});
  if(target.hp<=0)field.fallen.push({...target,state:0,fall:0});
 }
 function advance(line,team,dt){
  const rank=line.ranks[team],opponent=line.ranks[1-team][0],dir=direction(team);
  const edge=team?360:955;
  if(rank.length<line.count&&(!rank.length||(rank.at(-1).x-edge)*dir>line.size*1.4)){
   // Send a mounted counter-charge if this flank is losing ground.
   const pushed=opponent&&(line.center-opponent.x)*dir>line.size;
   const cavalry=(++line.wave[team]+line.count)%(pushed?2:5)===0;
   const u=recruit(line,team,cavalry?'knight':random()<.6?'mil':'spear',edge);
   u.alpha=0;rank.push(u);
  }
  for(let i=0;i<rank.length;i++){
   const u=rank[i],ahead=i?rank[i-1]:opponent;
   const gap=ahead?(ahead.x-u.x)*dir-spacing(u)-spacing(ahead):(line.center+dir*95-u.x)*dir;
   u.hit=Math.max(0,u.hit-dt);u.alpha=Math.min(1,u.alpha+dt*2);
   if(!i&&opponent&&gap<2){
    if(u.state!==2)u.phase=0;
    u.state=2;
    const before=u.phase;
    u.phase+=dt/u.period;
    if(before<.52&&u.phase>=.52){
     const charge=u.kind==='knight',counter=u.kind==='spear'&&opponent.kind==='knight';
     const support=Math.max(0,Math.min(1,(line.center-u.x)*dir/(line.size*2)));
     damage(opponent,(charge?16:counter?22:9)+Math.floor(random()*5)+support*10);
    }
   }else if(gap>1){
    const travel=Math.min(gap,u.h*u.pace*dt);
    u.x+=dir*travel;u.state=1;u.phase+=travel/u.h*1.26;
   }else{u.state=0;u.phase+=dt*.62}
   u.phase%=1;
  }
 }
 function shoot(archer){
  const big=archer.kind==='mang',wall=archer.y<300;
  const line=field.lines[Math.floor(random()*field.lines.length)];
  const target=line.ranks[1-archer.team][0];
  if(!target)return;
  const x=archer.x,y=archer.y-archer.h*.62;
  field.shots.push({x,y,dx:target.x-x,dy:target.y-target.h*.42-y,
   arc:big?151:wall?42:65,life:0,duration:big?1.57:wall?1.05:.79,big,target,line});
 }
 field.step=dt=>{
  field.time+=dt;
  for(const line of field.lines){
   // Alternate initiative. A strike that has already landed removes the
   // target before it can swing again.
   const lead=Math.floor(field.time*30)%2;
   for(const team of [lead,1-lead]){
    const rank=line.ranks[team];
    if(rank[0]?.hp<=0)rank.shift();
    advance(line,team,dt);
   }
  }
  for(const a of field.archers){
   const last=a.phase;
   a.phase+=dt/a.period;
   if(last<.44&&a.phase>=.44)shoot(a);
   a.phase%=1;
  }
  for(const shot of field.shots){
   shot.life+=dt;
   if(shot.life<shot.duration)continue;
   const x=shot.x+shot.dx,y=shot.y+shot.dy;
   if(shot.big){
    field.impacts.push({x,y,life:.85,big:true});
    for(const line of field.lines)for(const u of line.ranks[0]){
     if(Math.hypot(x-u.x,y-u.y+u.h*.42)<39)damage(u,22);
    }
   }else if(Math.abs(x-shot.target.x)<shot.target.h*.55)damage(shot.target,5);
  }
  for(const line of field.lines)for(let t=0;t<2;t++)line.ranks[t]=line.ranks[t].filter(u=>u.hp>0);
  for(const u of field.fallen)u.fall+=dt;
  for(const p of field.impacts)p.life-=dt;
  field.shots=field.shots.filter(p=>p.life<p.duration);
  field.impacts=field.impacts.filter(p=>p.life>0);
  field.fallen=field.fallen.filter(u=>u.fall<2.4);
 };
 return field;
}

let city=null;
function releaseTitleCity(){city?.removeAttribute?.('src');city=null}
const titleBattle=(()=>{
 let field=null,last=null,carry=0;
 function disk(x,y,w,h,color){
  X.fillStyle=color;X.beginPath();X.ellipse(x,y,w,h,-.14,0,Math.PI*2);X.fill();
 }
 function actor(kind,team,state,x,y,h,left,phase,alpha=1,fall=0){
  if(alpha<=0)return;
  const art=assetFrame(kind,team,state,0,0,0,phase%1)||assetFrame(kind,team,0,0,0,0,0);
  if(!art)return;
  const f=art.f,s=h/(art.referenceHeight||f.h);
  X.save();
  try{
   X.globalAlpha=alpha;
   X.translate(x,y);
   disk(-h*.13,0,h*.36,h*.075,'rgba(36,20,7,.42)');
   if(left)X.scale(-1,1);
   if(fall)X.rotate(-1.48*Math.min(1,fall*fall*4.5));
   X.drawImage(art.img,f.x,f.y,f.w,f.h,-f.ax*s,-f.ay*s,f.w*s,f.h*s);
  }finally{X.restore()}
 }
 function projectile(p){
  const t=p.life/p.duration;
  const x=p.x+t*p.dx,y=p.y+t*p.dy-4*p.arc*t*(1-t);
  X.save();
  X.translate(x,y);X.rotate(Math.atan2(p.dy-4*p.arc*(1-2*t),p.dx));
  if(p.big){
   for(let i=8;i>=0;i--)disk(-i*3,Math.sin(t*42+i)*i*.43,6-i*.35,5-i*.28,
    i>4?'rgba(102,69,41,.32)':i>1?'#ed7e29':'#ffdf74');
   disk(0,0,4,4,'#3d2e24');
  }else{
   X.fillStyle='#312010';X.fillRect(-13,-.9,16,1.8);
   X.fillStyle='#ffe4a2';X.fillRect(-13,-1.2,5,2.4);
  }
  X.restore();
 }
 function impact(p){
  const t=1-p.life/(p.big?.85:.25),size=p.big?45:12;
  X.save();X.globalAlpha=1-t;
  if(p.big){
   for(let i=0;i<6;i++){
    const angle=i*Math.PI/3,r=5+12*t;
    disk(p.x+Math.cos(angle)*t*26,p.y+Math.sin(angle)*t*16-t*25,r,r,
     t<.25?'#f8973a':'#695643');
   }
  }
  for(let i=0;i<(p.big?17:6);i++){
   const angle=i*2.4,d=size*t*(1+i%3*.4);
   const x=p.x+Math.cos(angle)*d,y=p.y+Math.sin(angle)*d+(t*t-t)*size;
   X.fillStyle=i%2?'#ffe39b':'#ffb248';X.fillRect(x,y,p.big?4:2,p.big?3:2);
  }
  X.restore();
 }
 function siege(scene){
  const t=scene.time;
  for(let i=0;i<4;i++)actor('vil_farm',0,3,838+i*31,338+i*4,17+i,false,t*.93+i*.31);
  const journey=t%17/17;
  actor('vil_east',0,1,716+(1-Math.abs(journey*2-1))*100,332,19,journey>.5,t*1.4);
  for(let i=0;i<6;i++){
   const u=(t/9+i/6)%1;
   actor('mil',0,1,705-63*u+Math.sin(5*u)*8,318+u*33,15+u*8,true,t*1.4+i*.23,Math.min(1,u*12,(1-u)*12));
  }
  for(const u of scene.fallen)actor(u.kind,u.team,0,u.x,u.y,u.h,!u.team,0,Math.min(.85,2.4-u.fall),u.fall);
  const troops=scene.archers.slice();
  for(const line of scene.lines)troops.push(...line.ranks[0],...line.ranks[1]);
  troops.sort((a,b)=>a.y-b.y);
  for(const u of troops){
   const dir=u.team?1:-1;
   const swing=u.state===2?Math.max(0,Math.sin(u.phase*Math.PI))*.10:0;
   const recoil=u.hit?Math.sin(u.hit/.23*Math.PI)*.085:0;
   const x=u.x+dir*u.h*(swing-recoil);
   const kind=u.kind==='mil'&&u.state===1?'mil_east':u.kind;
   if(u.state===1&&u.h>33){
    const dust=u.phase%1;
    disk(x-dir*u.h*dust*.54,u.y-2*dust,4+dust*6,2+dust*2,'rgba(239,200,140,.26)');
   }
   actor(kind,u.team,u.state??2,x,u.y,u.h,!u.team&&u.y>300,u.phase,u.alpha);
  }
  for(const p of scene.shots)projectile(p);
  for(const p of scene.impacts)impact(p);
 }
 return function(g,now,reduced,active){
  if(!city){city=new Image();city.src='./assets/kingdom-at-dusk.jpg'}
  if(!city.complete||!city.naturalWidth)return false;
  X.drawImage(city,g.dx,g.dy,g.w,g.h);
  if(!active||!ASSET.n){last=null;return true}
  if(!field)field=createTitleSkirmish();
  // Never play catch-up after the menu closes or a background tab resumes.
  if(!reduced&&last!==null)carry+=Math.max(0,Math.min(.2,(now-last)/1000));
  last=reduced?null:now;
  while(carry>=1/30){field.step(1/30);carry-=1/30}
  X.save();
  try{
   X.translate(g.dx,g.dy);X.scale(g.sx,g.sy);
   siege(field);
  }catch(error){
   if(error?.code!=='CK_TEAM_TINT_UNAVAILABLE')throw error;
  }finally{X.restore()}
  return true;
 };
})();
