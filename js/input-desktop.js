/* Local controls for the solo canvas. The multiplayer room owns its own focus,
 * projection and command transport. No keyboard state belongs in a save. */
const desktopInput=(()=>{
 const held=new Set(),regions=[];
 const panKeys=['arrowup','arrowleft','arrowdown','arrowright'];
 let inside=false,target=null,active=false,drag=null,regionOwner=null,regionPage=0;
 const modal=()=>target||menu||vpWheel||cgo||ov||place||pat;
 const playing=()=>mode==='play'&&S&&!document.hidden&&!canvasBenchmark&&!window.CK_NET?.isRunning?.();
 function stopDrag(){
  if(drag)boxR=null;
  drag=null;
 }
 function reset(){
  held.clear();stopDrag();inside=false;target=null;lastGroup=-1;
 }
 function activate(){
  if(active)return;
  active=true;
  cancelSelectionGesture();cancelShortcutGesture();
 }
 function frame(dt){
  if(active&&pad&&(E.some(Boolean)||ax(0)||ax(1)||ax(3))){
   reset();active=false;cur.x=CW/2;cur.y=CH/2;
  }
  if(!active)return;
  if(!playing()){if(held.size||drag||inside||target)reset();return}
  if(menu||vpWheel||ov||cgo){held.clear();stopDrag();inside=false;return}
  // Keep a parked browser pointer from scrolling the benchmark into unexplored fog.
  const edgePan=inside&&!(typeof currentBattleReport==='function'&&currentBattleReport());
  const down=(arrow,edge)=>Number(held.has(arrow)||edgePan&&edge);
  const dx=down('arrowright',cur.x>CW-10)-down('arrowleft',cur.x<10);
  const dy=down('arrowdown',cur.y>CH-10)-down('arrowup',cur.y<10);
  if(dx||dy){
   const speed=700*camspd*dt/Math.hypot(dx,dy);
   cam.x+=dx*speed;cam.y+=dy*speed;clampCam();
   updateBox();
  }
 }
 // One synchronous action through the same placement, targeting and menu code
 // as the controller. Never carry a previous frame's press or release into it.
 function action(button,shift=false){
  const saved=[E,P,RE];
  try{
   E=[];P=[];RE=[];E[button]=true;P[6]=shift;
   playCtl(0);
  }finally{[E,P,RE]=saved}
 }
 function close(){
  if(target)target=null;
  else if(vpWheel)action(11);
  else if(modal())action(1);
  else{reset();cancelGameplayGestures();mode='pause';pm=0}
 }
 function cycle(step){
  if(vpWheel){
   const n=vpWheel.manual?4:VILLAGER_PRIORITY_PRESETS.length+1;
   vpWheel.sel=(vpWheel.sel+n+step)%n;
  }else if(menu){
   const {n,a0}=radialMenuPage(menu);
   if(n)menu.i=a0+(menu.i-a0+n+step)%n;
  }
 }
 let lastGroup=-1,lastPress=0;
 function group(index,e){
  S.cg=S.cg||[];
  const members=controlGroupMembers(S.cg[index]);
  if(!!e.ctrlKey!==!!e.shiftKey){
   S.cg[index]=controlGroupMembers(e.ctrlKey?S.sel:members.concat(S.sel));
   note('Group '+(index+1)+' set ('+S.cg[index].length+')');
   lastGroup=-1;
  }else if(members.length){
   const now=performance.now();
   S.sel=members;
   if(e.ctrlKey||lastGroup===index&&now-lastPress<400)focus(members[0]);
   lastGroup=index;lastPress=now;
  }else note('Group '+(index+1)+' is empty');
 }
 function selectNext(list,all){
  if(!list.length){note('No matching units or buildings');return}
  const next=list[(list.indexOf(S.sel[0])+1)%list.length];
  S.sel=all?list:[next];
  if(!all)focus(next);
 }
 function commandMenu(){
  if(S.sel.length){openMenu();if(menu){menu.rad=1;menu.pg=0}}
  else openRadial(...s2w(cur.x,cur.y));
 }
 function buildGrid(page){
  openMenu();
  if(menu?.title!=='Build')return;
  const items=[];
  for(const key of pcGrid.rows){
   const item=pcGrid.construction(menu.items,page,key);
   if(item&&!items.includes(item)){item.shortcut=key;items.push(item)}
  }
  menu={title:page==='q'?'Economy':'Military',items,i:0,pg:0,rad:1,grid:page,pr:[[0,items.length]]};
 }
 function selectionKey(key,shift){
  S.sel=controlGroupMembers(S.sel);
  const first=S.sel[0];
  if(!first)return;
  if(first.q){
   if(key==='g'&&first.cg?.length){unload(first);return}
   if(key==='t'&&B[first.k]?.tr?.length){target='Rally';return}
   if(!pcGrid.rows.includes(key))return;
   openMenu();
   const item=pcGrid.building(menu?.items||[],first.k,key,shift);
   menu=null;
   if(!item)return;
   if(item.type==='train'){
    const count=trainSelection(first,item.value,shift?5:1);
    if(count)note(item.l+' ×'+count+' queued');
   }else item.fn();
   return;
  }
  if(key==='g'){stopSel();return}
  if(key==='t'){if(S.sel.every(groundAttackUnit))pat=7;else target='Garrison';return}
  if(first.k==='vil'){
   if(key==='q'||key==='w')buildGrid(key);
   if(key==='e')target='Repair';
   return;
  }
  if(first.k==='mon'||first.k==='missionary'){
   if(key==='q'||key==='w')target=key==='q'?'Convert':'Move to heal';
   return;
  }
  if(!isMil(first))return;
  if(first.k==='warChariot'&&(key==='q'||key==='w')){orderChariotMode(S.sel,key==='q'?'focus':'barrage',0);return;}
  if(first.k==='treb'&&(key==='q'||key==='w')){
   orderTrebuchetMode(S.sel,key==='q'?'unpack':'pack',0);return;
  }
  const order={q:1,w:4,e:3,r:2}[key];
  if(order){pat=order;return}
  if('asdf'.includes(key))setStance({a:0,s:1,d:2,f:4}[key]);
  if('zxcv'.includes(key)){fm={z:1,x:0,c:3,v:5}[key];note('Formation: '+FMN[fm])}
 }
 function keydown(e){
  if(e.metaKey||e.altKey||e.isComposing||!e.key)return;
  const key=pcGrid.key(e),digit=/^[0-9]$/.test(key);
  if(canvasBenchmark&&mode==='play'&&['escape','f3','f10'].includes(key)){
   e.preventDefault();if(!e.repeat)menuPress(9);return;
  }
  if(!playing())return;
  const jump=e.ctrlKey?pcGrid.jump[key]:key==='h'?'tc':null;
  const zoom=['+','=','-'].includes(key);
  if(e.ctrlKey&&!jump&&!digit&&!zoom)return;
  if(!digit&&!jump&&!zoom&&!panKeys.includes(key)&&!pcGrid.rows.includes(key)&&
    !['escape','enter',' ','tab','backspace','f3','f5','f10','y','.',',','o','u','home'].includes(key))return;
  e.preventDefault();
  if(e.repeat&&(!panKeys.includes(key)||!active))return;
  activate();
  if(key==='escape'){if(drag)stopDrag();else close();return}
  if(key==='f3'||key==='f10'){reset();menuPress(9);return}
  if(menu||vpWheel){
   if(key==='arrowleft'||key==='arrowup')cycle(-1);
   if(key==='arrowright'||key==='arrowdown')cycle(1);
   if(e.repeat)return;
   if(menu?.grid&&pcGrid.rows.includes(key)){
    const item=menu.items.find(i=>i.shortcut===key);
    if(item)item.fn();
    return;
   }
   if(key==='enter'||key===' ')action(0,e.shiftKey);
   if(key==='tab'||key==='y')action(3);
   if(key==='x')action(2);
   if(key==='backspace'&&vpWheel?.manual)action(1);
   return;
  }
  if(cgo)return;
  if(ov){if(key==='enter')action(3);return}
  if(panKeys.includes(key)){if(!e.repeat)held.add(key);return}
  if(zoom){setZoom(zm*(key==='-'?1/1.12:1.12));return}
  if(modal()||drag)return;
  if(jump)selectNext(S.bs.filter(b=>b.k===jump&&b.t===0&&b.done&&b.hp>0),e.ctrlKey&&e.shiftKey);
  else if(digit)group((Number(key)+9)%10,e);
  else if(key==='.')selectNext(quickSelectionChoices('idle'),e.shiftKey);
  else if(key===',')selectNext(quickSelectionChoices('mil').filter(u=>u.o==='i'),e.shiftKey);
  else if(key==='u')S.cg=S.cg?.map(g=>g?.filter(u=>!S.sel.includes(u)))||[];
  else if(key==='tab')commandMenu();
  else if(key==='v'&&!S.sel.length)action(11);
  else if(key==='f5'){tsc=treeSlot=0;mode='tree';reset()}
  else if(key==='o')action(8);
  else if(key===' ')action(10);
  else if(key==='home'&&S.ping)ctr(S.ping.x,S.ping.y);
  else if(key==='backspace')action(1);
  else selectionKey(key,e.shiftKey);
 }
 function aim(e){
  const r=cv.getBoundingClientRect();
  if(!r.width||!r.height)return false;
  const x=(e.clientX-r.left)*CW/r.width,y=(e.clientY-r.top)*CH/r.height;
  if(!(x>=0&&x<CW&&y>=0&&y<CH))return false;
  cur.x=x;cur.y=y;return true;
 }
 // Hit-test the actual painted rectangles, including compact and paged menus.
 function beginRegions(owner){
  regions.length=0;regionOwner=owner;regionPage=owner?.pg||0;
 }
 function region(x,y,w,h,index){regions.push({x,y,w,h,index})}
 function hover(){
  const owner=menu||vpWheel;
  if(!owner||owner!==regionOwner||(owner.pg||0)!==regionPage)return false;
  const hit=regions.find(r=>cur.x>=r.x&&cur.x<r.x+r.w&&cur.y>=r.y&&cur.y<r.y+r.h);
  if(!hit)return false;
  if(menu)menu.i=hit.index;
  else vpWheel.sel=hit.index;
  return true;
 }
 function updateBox(){
  if(!drag)return;
  const [x0,y0]=w2s(...drag.anchor);
  if(boxR||Math.hypot(cur.x-x0,cur.y-y0)>6)boxR={x0,y0,x1:cur.x,y1:cur.y};
 }
 function pointerDown(e){
  if(e.target!==cv||e.pointerType==='touch'||![0,1,2].includes(e.button)||!playing()||!aim(e))return;
  activate();stopDrag();
  if(e.button===2&&modal()){close();return}
  if(menu||vpWheel){if(hover())action(0,e.shiftKey);return}
  if(cgo)return;
  if(ov){action(3);return}
  if(target){
   const p=s2w(cur.x,cur.y),entity=pick(...p);
   if(target==='Move to heal'&&entity?.t===0&&!entity.q)orderSel(null,...p);
   else if(target==='Rally'||target==='Convert'&&entity?.t>0||
     (target==='Garrison'||target==='Repair')&&entity?.t===0)orderSel(entity,...p);
   else note('Choose a target for '+target);
   target=null;return;
  }
  if(place||pat){action(0,e.shiftKey);return}
  if(e.button===1){e.preventDefault();commandMenu();return}
  const mini=minimapContains(mm,cur.x,cur.y);
  const point=mini?m2w(mm,cur.x,cur.y):s2w(cur.x,cur.y);
  if(e.button===2){
   cancelSelectionGesture();
   if(e.shiftKey&&S.sel.length&&S.sel.every(isMil)){queueMarchWaypoint(...point);return}
   if(!orderSel(mini?null:pick(...point),...point))note('Select a unit or production building first');
   return;
  }
  if(mini){ctr(...point);return}
  const bar=quickBarLayout(CW,CH,mm.x);
  if(cur.y>=bar.y&&cur.y<bar.y+bar.h&&cur.x>=bar.x&&cur.x<bar.x+bar.w){
   qsel(['idle','support','tc','mil'][Math.floor((cur.x-bar.x)/62)]);return;
  }
  const lower=CW<1000?hudLowerLayout(CW,CH):{x:0,y:CH-120,w:bar.x,h:120};
  if(cur.y>=lower.y&&cur.y<lower.y+lower.h&&cur.x>=lower.x&&cur.x<lower.x+lower.w){commandMenu();return}
  drag={id:e.pointerId,anchor:point,add:e.shiftKey};
  cv.setPointerCapture?.(e.pointerId);
 }
 function pointerMove(e){
  if(!active||!playing()||e.pointerType==='touch'||e.target!==cv||!aim(e))return;
  inside=true;
  if(menu||vpWheel)hover();
  else if(drag?.id===e.pointerId)updateBox();
 }
 function pointerUp(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {anchor,add}=drag;
  if(playing()&&!modal()&&aim(e)){
   updateBox();
   if(boxR)boxSel(boxR,add);
   else tapA(...anchor,add,true);
  }
  stopDrag();
 }
 function wheel(e){
  if(!playing()||e.target!==cv||!e.deltaY||!aim(e))return;
  activate();
  if(menu||vpWheel){cycle(Math.sign(e.deltaY));return}
  if(ov||cgo)return;
  const point=s2w(cur.x,cur.y);
  setZoom(zm*(e.deltaY>0?1/1.12:1.12));
  const [x,y]=w2s(...point);
  cam.x+=x-cur.x;cam.y+=y-cur.y;clampCam();updateBox();
 }
 function install(){
  addEventListener('keyup',e=>held.delete(e.key?.toLowerCase()));
  addEventListener('pointerdown',pointerDown);
  addEventListener('pointermove',pointerMove);
  addEventListener('pointerup',pointerUp);
  addEventListener('pointercancel',stopDrag);
  cv.addEventListener('pointerleave',()=>{inside=false});
  cv.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});
  cv.addEventListener('lostpointercapture',stopDrag);
 }
 return {get target(){return target},get active(){return active},reset,activate,install,frame,keydown,wheel,beginRegions,region};
})();
