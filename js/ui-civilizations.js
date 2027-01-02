/* The roster and research screens use the same painted portraits and small
 * controller buttons. Coordinates are canvas units, including UI scaling. */
const MENU_GOLD='#f6cf7a',MENU_INK='#0c1723',MENU_PAPER='#fff2cf';
const menuTargets=[];
function menuRegion(x,y,w,h,action){
 menuTargets.push({x,y,w,h,action});
}
function menuBox(x,y,w,h,fill,edge){
 X.fillStyle=fill;X.fillRect(x,y,w,h);
 if(edge){
  X.lineWidth=1;X.strokeStyle=edge;
  X.strokeRect(Math.round(x)+.5,Math.round(y)+.5,Math.round(w)-1,Math.round(h)-1);
 }
}
function menuHeading(label,x,y,w,size,align='left'){
 X.font='bold '+size+'px Georgia,serif';
 X.textAlign=align;X.fillStyle=MENU_PAPER;
 X.fillText(label,x,y,w);
}
function menuPortrait(kind,x,y,w,h,building=false,elite=false,age=2){
 // Native menu portraits have priority now; keep the same original
 // procedural rendition available while the compact sheet loads or fails.
 const fallbackPortrait=()=>{
  if(!building&&['rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry'].includes(kind)&&typeof paintUnit==='function'){
   const foot=['whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','hippeus'].includes(kind),rider=['camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','rorCavalry'].includes(kind),scale=rider?Math.min(w/52,h/54):Math.min(w/(foot?38:76),h/(foot?48:52));X.save();
   try{X.translate(x+w/2-(rider?3*scale:0),y+h/2+(rider?23:foot?21:16)*scale);X.scale(scale,scale);paintUnit(X,kind,teamColor(0),0,0);if(elite&&!kind.startsWith('ror'))drawEliteUniqueUnitMark(X,kind,0,0,0,1,true,false,true)}finally{X.restore()}
   return true;
  }
  if(!building&&kind==='missionary'){const scale=Math.min(w/60,h/50);X.save();try{X.translate(x+w/2,y+h/2+16*scale);X.scale(scale,scale);paintUnit(X,kind,teamColor(0),0,0);}finally{X.restore()}return true;}
  if(!building&&kind.startsWith('ror')&&!['rorElephant','rorClub','rorBow','rorHoplite','rorSlinger','rorCavalry'].includes(kind)){const wide=!['rorClub','rorBow','rorHoplite','rorSlinger','rorCavalry'].includes(kind),scale=Math.min(w/(wide?76:38),h/(wide?52:46));X.save();try{X.translate(x+w/2,y+h/2+14*scale);X.scale(scale,scale);paintUnit(X,kind,teamColor(0),0,0);}finally{X.restore()}return true;}
  if(!building&&['persChariot','lembos'].includes(kind)){
   const mounted=['persChariot','lembos'].includes(kind),scale=Math.min(w/(mounted?70:38),h/(mounted?52:46));X.save();
   try{X.translate(x+w/2,y+h/2+16*scale);X.scale(scale,scale);paintUnit(X,kind,teamColor(0),0,0);if(elite)drawEliteUniqueUnitMark(X,kind,0,0,0,1,true,false,true)}finally{X.restore()}return true;
  }
  if(!building&&['catapultGalleon','louChuan','fire','demo','cgal'].includes(kind)){const scale=Math.min(w/78,h/50);X.save();try{X.translate(x+w/2,y+h/2+13*scale);X.scale(scale,scale);paintUnit(X,kind,teamColor(0),0,0,kind==='demo'||kind==='cgal'?1:0)}finally{X.restore()}return true;}
  if(!building&&(kind==='warChariot'||kind==='tractionTreb'||kind==='mountedTreb'||kind==='rocketCart')){
   // Match the live equipment until a dedicated portrait is painted.
   const mounted=kind==='warChariot'||kind==='tractionTreb'||kind==='mountedTreb'||kind==='rocketCart',scale=mounted?Math.min(w/52,h/54):Math.min(w/38,h/48);
   X.save();
   try{
    X.translate(x+w/2-(mounted?3:4)*scale,y+h/2+(mounted?23:21)*scale);X.scale(scale,scale);
    paintUnit(X,kind,teamColor(0),0,0);
    if(elite)drawEliteUniqueUnitMark(X,kind,0,0,0,1,true,false,true);
   }finally{X.restore()}
   return true;
  }
  if(!building||!['settlement','rorAcademy','rorGovernment'].includes(kind)||typeof paintBld!=='function')return false;
  const scale=Math.min(w/208,h/145);X.save();
  try{X.translate(x+w/2,y+h/2+62*scale);X.scale(scale,scale);paintBld(X,kind,3,teamColor(0),1,0)}finally{X.restore()}
  return true;
 };
 if(typeof assetFrame!=='function')return fallbackPortrait();
 let frame,rankOverlay=false;
 try{
  // The compact sheet keeps menu draws off the full combat animation sheets.
  // Missing portraits (including custom packs) can still use the live art.
  const aged=building&&(kind==='house'||kind==='tc');
  const key=building?'bld_'+kind+(aged?'_age_'+age:''):SHIP_ART_FALLBACK[kind]||kind;
  const icon=suffix=>assetFrame('menu_'+key+suffix,0,0,0,0);
  if(elite)frame=icon('_elite');
  rankOverlay=elite&&!frame&&['ghulam','caravel','turtle','sannahya','whiteFeather','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus'].includes(kind);
  frame=frame||icon('');
  if(!frame)frame=building?paintedBuildingFrame(kind,0,0,age):
   (typeof unitAssetFrame==='function'?unitAssetFrame(kind,0,{state:0,time:0,phase:0},elite):null)||assetFrame(kind,0,2,0,0);
 }catch(error){
  if(error?.code!=='CK_TEAM_TINT_UNAVAILABLE')throw error;
 }
 if(!frame)return fallbackPortrait();
 const {img,f}=frame,scale=Math.min(w/f.w,h/f.h);
 X.drawImage(img,f.x,f.y,f.w,f.h,x+(w-f.w*scale)/2,y+(h-f.h*scale)/2,f.w*scale,f.h*scale);
 if(rankOverlay&&!frame.elite){
  const height=f.h*scale;
  drawEliteUniqueUnitMark(X,kind,0,x+w/2,y+(h+height)/2,height/(kind==='ghulam'?46:48),true);
 }
 return true;
}
function menuButton(x,y,w,h,key,label,button,primary=false){
 const size=Math.min(20,Math.max(11,h*.38)),r=size*.76;
 menuBox(x,y,w,h,primary?'#784824':'#152537',primary?MENU_GOLD:'#88724d');
 const pc=padPrompts.desktop(),ps=!pc&&padPrompts.family()==='PlayStation';
 const glyph=buttonHint(key,['Enter','Esc','X'][button]);
 const ksize=Math.max(10,size*.76);
 const badge=pc?Math.max(2*r,menuMeasure(glyph,ksize)+8):2*r;
 const text=menuValueFit(label,w-badge-17,size);
 const cx=x+(w-menuMeasure(text.text,text.font)-6)/2;
 if(pc){
  menuBox(cx-badge/2,y+h/2-r*.8,badge,r*1.6,'#101b28','#d7b372');
  tx(glyph,cx,y+h/2+ksize*.34,ksize,MENU_PAPER,'center');
 }else{
  X.beginPath();X.fillStyle=ps?'#101b28':['#30804c','#ad4335','#3167a9'][button];
  X.arc(cx,y+h/2,r,0,Math.PI*2);X.fill();
  tx(glyph,cx,y+h/2+size*.34,size,ps?['#9cccff','#ff988e','#fcb7ed'][button]:'#fff','center');
 }
 tx(text.text,cx+badge/2+5,y+h/2+text.font*.34,text.font,primary?MENU_PAPER:'#eaf0f3');
 menuRegion(x,y,w,h,()=>menuPress(button));
}
function civilizationLayout(w,h,index,count){
 const edge=Math.max(9,Math.min(56,w*.037,h*.043));
 const top=Math.max(46,Math.min(h*.13,126)),footer=Math.max(46,Math.min(h*.115,110));
 const body=h-top-footer,gap=Math.max(5,Math.min(w/120,h/66,16));
 const wide=w>=630&&w>=h*.93;
 const gridW=wide?(w-edge*2)*.585:w-edge*2;
 const gridH=wide?body:Math.max(55,Math.min(body*.48,body-235));
 const cols=wide?Math.max(3,Math.min(6,Math.round(gridW/Math.max(98,Math.min(174,h*.187))))):Math.max(2,Math.min(5,Math.floor(gridW/100)));
 const rows=Math.max(1,Math.min(6,Math.round(gridH/Math.max(80,Math.min(wide?155:107,h*.15)))));
 const allRows=Math.ceil(count/cols);
 const first=Math.max(0,Math.min(allRows-rows,Math.floor(index/cols)-Math.floor(rows/2)));
 const cw=(gridW-gap)/cols,rh=gridH/rows;
 const x=wide?edge+gridW+gap:edge,y=wide?top:top+gridH+gap;
 return {edge,top,body,gridW,gridH,cols,rows,first,allRows,cw,rh,gap,x,y,
  width:w-edge-x,height:h-footer-y,footer,wide};
}
function civilizationTile(id,x,y,w,h,selected,current){
 const c=CIV[id],name=c?.n||'Random';
 const label=Math.max(11,Math.min(21,w*.146,h*.185));
 const grad=X.createLinearGradient(x,y,x,y+h);
 grad.addColorStop(0,selected?'#98612b':'#304453');
 grad.addColorStop(1,selected?'#432718':'#101c29');
 menuBox(x,y,w,h,grad,selected?MENU_GOLD:'#50606b');
 if(selected){
  X.lineWidth=2;X.strokeStyle=MENU_GOLD;X.strokeRect(x+2,y+2,w-4,h-4);
 }
 const portrait=h-label-13;
 if(!c||!menuPortrait(c.uu,x+6,y+5,w-12,portrait)){
  menuHeading(c?name[0]:'?',x+w/2,y+portrait*.81,w*.8,portrait*.78,'center');
 }
 if(current)tx('◆',x+6,y+label+2,label*.85,MENU_GOLD);
 const fit=menuValueFit(name,w-8,label);
 tx(fit.text,x+w/2,y+h-8,fit.font,selected?MENU_PAPER:'#e7eef1','center');
}
function civilizationProfile(id,l){
 const {x,y,width:w,height:h}=l,c=CIV[id];
 const pad=Math.max(10,Math.min(26,w*.05,h*.05));
 const font=Math.max(11,Math.min(21,w/26,h/31)),line=font*1.31;
 const hero=Math.min(h*.35,w*.44);
 menuBox(x,y,w,h,'rgba(9,19,30,.95)','#bf9b60');
 const gradient=X.createLinearGradient(x,y,x+w,y+hero);
 gradient.addColorStop(0,'#142634');gradient.addColorStop(1,'#435365');
 menuBox(x+2,y+2,w-4,hero-2,gradient);
 menuBox(x+1,y+hero,w-2,1,'#b2955c');
 const titleSize=Math.max(17,Math.min(52,w*.097,hero*.30));
 const left=x+pad,room=w-2*pad,artW=Math.min(w*.39,hero*1.08);
 const titleW=room-artW;
 menuHeading(c?.n||'Random',left,y+hero*.40,titleW,titleSize);
 const subtitle=c?c.ruleset==='rome'?'Antiquity preview · '+U[c.uu].n:c.ruleset==='classical'?'Classical preview · '+U[c.uu].n:U[c.uu].n:'First rival';
 const fit=menuValueFit(subtitle,titleW,font*1.16);
 tx(fit.text,left,y+hero*.64,fit.font,MENU_GOLD);
 if(!c){
  titleCrest(x+w-pad-artW/2,y+hero/2,artW*.68);
  const text='A different civilization will be chosen for your first rival when the match begins.';
  infoWrap(text,room,font).forEach((s,i)=>tx(s,left,y+hero+pad+font+i*line,font,'#d9e5ee'));
  return;
 }
 if(!menuPortrait(c.uu,x+w-pad-artW,y+6,artW,hero-12))titleCrest(x+w-pad-artW/2,y+hero/2,artW*.72);
 const unit=U[c.uu];
 if(hero>=90){
  const stats=titleW<205?unit.hp+' HP  ·  '+unit.dmg+' attack':
   'Base   '+unit.hp+' HP   ·   '+unit.dmg+' attack   ·   '+unit.rng+' range';
  const fit=menuValueFit(stats,titleW,font*.87);
  tx(fit.text,left,y+hero*.84,fit.font,'#c7d5e0');
 }
 const upgrades=[c.ut,c.ut2,c.elite].filter(Boolean).sort((a,b)=>a.age-b.age);
 const row=Math.min(line*1.37,h*.083);
 const divider=y+h-pad-row*upgrades.length-font*1.6;
 const bonusTop=y+hero+pad+font;
 const small=h<340;
 const base=small?bonusTop:bonusTop+line*1.28;
 if(!small)tx('CIVILIZATION BONUSES',left,bonusTop,font*.88,MENU_GOLD);
 let size=font,lines=infoWrap(c.d,room,size);
 while(size>11&&base+(lines.length-1)*size*1.3>divider-7){
  size=Math.max(11,size-1);lines=infoWrap(c.d,room,size);
 }
 const max=Math.max(1,1+Math.floor((divider-base-7)/(size*1.3)));
 for(let i=0;i<Math.min(lines.length,max);i++){
  const label=i===max-1&&max<lines.length?menuFit(lines.slice(i).join(' '),room,size):lines[i];
  tx(label,left,base+i*size*1.3,size,'#e0e8ef');
 }
 menuBox(left,divider,room,1,'#675734');
 tx(c.ruleset==='rome'?'Shared ancient tech tree · view for details':'UNIQUE RESEARCH',left,divider+font*1.22,font*.88,MENU_GOLD);
 upgrades.forEach((entry,i)=>{
  const cy=divider+font*1.6+row*(i+.72);
  const age=typeof rulesetAgeName==='function'?rulesetAgeName(id,entry.age):AG[entry.age].n;
  const name=menuValueFit(entry.n,room*.67,font);
  tx(name.text,left,cy,name.font,'#f2f3ec');
  tx(age,x+w-pad,cy,font*.86,'#b0c8d9','right');
 });
}
function drawCivilizations(){
 const {index,ids,enemy}=civilizationPicker;
 const l=civilizationLayout(CW,CH,index,ids.length);
 const {edge,top,gridW,gridH,cw,rh,gap,first,rows,cols,allRows,footer}=l;
 menuTargets.length=0;
 titleBg();menuBox(0,0,CW,CH,'rgba(4,12,22,.70)');
 const title=enemy?'Choose your rival':'Choose your civilization';
 const size=Math.min(48,top*.48,CW/16);
 menuHeading(title,edge,top*.68,CW-2*edge-73,size);
 tx((index+1)+' / '+ids.length,CW-edge,top*.68,Math.max(12,Math.min(20,size*.53)),MENU_GOLD,'right');
 for(let i=first*cols;i<Math.min(ids.length,(first+rows)*cols);i++){
  const x=edge+(i%cols)*cw,y=top+(Math.floor(i/cols)-first)*rh;
  civilizationTile(ids[i],x,y,cw-gap,rh-gap,i===index,ids[i]===(enemy?aiCiv:civ));
  menuRegion(x,y,cw-gap,rh-gap,()=>{civilizationPicker.index=i});
 }
 const bar=edge+gridW-gap,track=gridH-gap;
 menuBox(bar,top,3,track,'#53606a');
 menuBox(bar,top+track*first/allRows,3,track*rows/allRows,MENU_GOLD);
 civilizationProfile(ids[index],l);
 const available=CW-edge*2,buttonH=Math.min(56,footer*.64),y=CH-(footer+buttonH)/2;
 const bw=Math.min(218,(available-2*gap)/3.15),x=CW-edge-bw;
 if(available>bw*3.15+gap*2+205)tx('D-pad  /  Arrows   Move',edge,y+buttonH*.64,Math.min(18,buttonH*.4),'#d2dce2');
 menuButton(x-bw*2.15-gap*2,y,bw,buttonH,'B','Back',1);
 if(ids[index]>=0)menuButton(x-bw*1.15-gap,y,bw*1.15,buttonH,'X','Tech tree',2);
 menuButton(x,y,bw,buttonH,'A','Choose',0,true);
}
