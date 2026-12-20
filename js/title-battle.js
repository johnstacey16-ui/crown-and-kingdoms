// Title-only choreography. No world, orders, timers or simulation RNG.
const titleBattle=(()=>{
 const city=new Image();
 city.src='./assets/kingdom-at-dusk.jpg';
 function actor(kind,team,state,x,y,height,left,phase,alpha=1){
  if(alpha<=0)return;
  const art=assetFrame(kind,team,state,0,0,0,phase%1);
  if(!art)return;
  const f=art.f,s=height/(art.referenceHeight||f.h);
  X.save();
  try{
   X.globalAlpha=alpha;
   X.translate(x,y);
   if(left)X.scale(-1,1);
   X.fillStyle='rgba(34,21,10,.38)';
   X.beginPath();X.ellipse(-height*.1,0,height*.33,height*.069,-.12,0,Math.PI*2);X.fill();
   X.drawImage(art.img,f.x,f.y,f.w,f.h,-f.ax*s,-f.ay*s,f.w*s,f.h*s);
  }finally{X.restore()}
 }
 function volley(t){
  for(let i=0;i<7;i++){
   const p=(t*.48+i*.137)%1;
   const x=558+21*(i%5)-(48+i*11)*p;
   const y=229+181*p-260*p*(1-p);
   const angle=Math.atan2(520*p-79,-48-i*11);
   X.save();X.translate(x,y);X.rotate(angle);
   X.fillStyle='#3a220d';X.fillRect(-10,-.75,12,1.5);
   X.fillStyle='#ffdf8c';X.fillRect(-10,-1,4,2);X.restore();
  }
 }
 function siege(t){
  // Workers harvest outside the eastern wall and carry food to the gate.
  for(let i=0;i<4;i++){
   actor('vil_farm',0,3,833+i*31,338+i*4,18+i,false,t*.93+i*.31);
  }
  const journey=(t%17)/17,travel=1-Math.abs(2*journey-1);
  actor('vil_east',0,1,716+travel*100,328+9*travel,19,journey>.5,t*1.4);
  for(let i=0;i<5;i++){
   actor('arc',0,2,558+i*21,240-i*1.5,15,true,t*.48+i*.14);
  }
  // Continuous files emerge from the gate. The nearest soldiers meet
  // on the road while mounted reinforcements move up from the foreground.
  for(let i=0;i<8;i++){
   const p=(t/12+i/8)%1;
   actor('mil',0,1,699-46*p+(i%2)*13,319+55*p,15+p*12,true,t*1.35+i*.3,Math.min(1,p*12,(1-p)*12));
  }
  for(let rank=0;rank<4;rank++){
   const y=368+rank*22,h=29+rank*5,x=603+rank*17;
   for(let i=0;i<4;i++){
    const p=(t/13+i/4+rank*.06)%1;
    actor(rank===3?'knight':'mil_east',1,1,x-212+p*173,y+10+(1-p)*19,h+(rank===3?14:0),false,t*1.28+i*.31,Math.min(1,p*8,(1-p)*9));
   }
   const pulse=(t*.87+rank*.29)%1,advance=4*Math.sin(pulse*Math.PI);
   actor('mil',1,2,x-13+advance,y,h,false,pulse);
   actor('mil',0,2,x+13-advance,y+2,h,true,pulse+.43);
   actor('arc',0,2,x+69,y+7,h,true,t*.74+rank*.19);
   if(pulse>.46&&pulse<.6){
    const d=(pulse-.46)*74;
    X.fillStyle='#ffe597';
    for(let j=0;j<5;j++)X.fillRect(x+Math.cos(j*1.3)*d,y-h*.63+Math.sin(j*1.3)*d,1.7,1.7);
   }
  }
  volley(t);
 }
 return function(g,now,reduced,active){
  if(!city.complete||!city.naturalWidth)return false;
  X.drawImage(city,g.dx,g.dy,g.w,g.h);
  if(active&&ASSET.n){
   X.save();
   try{
    X.translate(g.dx,g.dy);X.scale(g.sx,g.sy);
    siege(reduced?4.25:now/1000);
   }catch(error){
    // A lost tint surface must not lock the player out of the menu.
    if(error?.code!=='CK_TEAM_TINT_UNAVAILABLE')throw error;
   }finally{X.restore()}
  }
  return true;
 };
})();
