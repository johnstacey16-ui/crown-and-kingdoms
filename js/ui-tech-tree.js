/* Offline, read-only scouting. Start from the same kingdom selectors as live
 * orders, then query alternate unlocks without creating a game or running fx. */
function civilizationPreview(id){
 const project=(age,tech={})=>technologyTreeModel(0,{civ:[id],age:[age],tech:[tech],bs:[],dip:null});
 const model=project(3);
 const offered=new Map(model.buildings.flatMap(b=>b.research.map(r=>[r.id,r])));
 // Include earlier recruits that get replaced and training options revealed
 // by research. The selectors still decide which producers actually gain them.
 function addRecruits(snapshot,key){
  for(const other of snapshot.buildings){
   const b=model.buildings.find(item=>item.id===other.id);
   if(!b)continue;
   for(const unit of other.units){
    if(b.units.some(u=>u.id===unit.id))continue;
    if(key){
     unit.pre=key;
     unit.age=Math.max(unit.age,offered.get(key).age);
    }
    b.units.push(unit);
   }
  }
 }
 addRecruits(project(1));
 for(const key of ['chem','ut17','ut18','ut31p','wingedHussar','legionaryUpgrade','houfniceUpgrade','xbow']){
  if(!offered.has(key))continue;
  addRecruits(project(3,{[key]:1}),key);
 }
 // Open next to the age overview. Keep the authoritative building order
 // untouched in a running match.
 const castle=model.buildings.findIndex(b=>b.id==='castle');
 if(castle>0)model.buildings.unshift(...model.buildings.splice(castle,1));
 model.preview=true;
 return model;
}

// These are unit families for drawing only. Research prerequisites always
// come from the projected entry and take priority over a family connection.
const TREE_LINES_FROM_UNIT={
 rorAxeman:'rorClub',rorBroadSword:'rorClub',rorLongSword:'rorClub',rorLegion:'rorClub',rorImprovedBow:'rorBow',rorCompositeBow:'rorBow',rorHeavyCavalry:'rorCavalry',rorCataphract:'rorCavalry',rorScythedChariot:'rorChariot',rorArmoredElephant:'rorElephant',rorPhalanx:'rorHoplite',rorCenturion:'rorHoplite',rorCatapult:'rorStoneThrower',rorHelepolis:'rorBallista',rorWarGalley:'rorScoutShip',rorTrireme:'rorScoutShip',rorJuggernaut:'rorCatapultShip',
 man:'mil',pike:'spear',champiRunner:'champi',eliteIbirapema:'ibirapema',eliteTempleGuard:'templeGuard',eagleWarrior:'eagleScout',eliteEagle:'eagle',eliteBolas:'bolas',eliteFireLancer:'fireLancer',heavyRocketCart:'rocketCart',eliteVarangian:'varangian',eliteGenitour:'genitour',xbow:'arc',elsk:'skirm',heavyCavArch:'cavarch',heavyMountedXbow:'mountedXbow',cranequins:'mountedXbow',
 lcav:'scout',cavl:'knight',hcamel:'camel',eliteSteppe:'steppe',heavyBatele:'batele',
 eliteShrivamsha:'shrivamsha',cappedRam:'ram',onager:'mang',heavyScorp:'scor',
 eliteLongship:'longship',eliteCaravel:'caravel',eliteTurtle:'turtle',fastFire:'fire',
 galleon:'gal',warHulk:'hulk',fishingLines:'fish',demolitionShip:'demo',heavyDemolition:'demo',siphons:'fire',incendiaries:'fire',shipwright:'gal',eliteCgal:'cgal'
};
function treeBranches(b,id){
 const c=CIV[id],nodes=[];
 for(const [i,item] of [...b.units,...b.research].entries()){
  const unit=i<b.units.length;
  const family=!unit&&(item.id===c.elite?.k?c.uu:TREE_LINES_FROM_UNIT[item.id]);
  nodes.push({item,unit,slot:i+1,age:Math.max(b.id==='tc'?0:b.age,item.age),family,children:[]});
 }
 for(const node of nodes){
  const parent=node.item.pre&&nodes.find(n=>!n.unit&&n.item.id===node.item.pre)||
   node.family&&nodes.find(n=>n.unit&&n.item.id===node.family);
  if(parent&&node.age>=parent.age){node.parent=parent;parent.children.push(node)}
 }
 // Each upgrade line owns a horizontal lane. Same-age tiers step down
 // within it. Pack unrelated single nodes into the empty spaces afterwards.
 const used=[];
 function place(node,row){
  node.row=row;
  (used[row]??=new Set()).add(node.age);
  for(const child of node.children){
   const next=child.age===node.age||used[row].has(child.age)?used.length:row;
   place(child,next);
  }
 }
 const roots=nodes.filter(n=>!n.parent);
 for(const n of roots)if(n.children.length)place(n,used.length);
 for(const n of roots)if(!n.children.length){
  const row=used.findIndex(ages=>!ages.has(n.age));
  place(n,row<0?used.length:row);
 }
 const order=[0,...nodes.slice().sort((a,b)=>a.row-b.row||a.age-b.age).map(n=>n.slot)];
 return {nodes,rows:used.length,order};
}
function treeShortName(item){
 return item.name.replace(/ \([+\w].*\)$/,'');
}
function treeText(label,x,y,width,size,color,align='left'){
 const fit=menuValueFit(label,width,size);
 tx(fit.text,x,y,fit.font,color,align);
}
function treeAgePath(model,x,y,w,h){
 const cw=w/4,small=cw<135||h<142;
 const font=Math.max(11,Math.min(18,cw/10,h/11));
 for(let age=0;age<4;age++){
  const px=x+age*cw,mid=px+cw/2;
  const world={civ:[model.civilizationId],age:[age-1],tech:[{}],bs:[],dip:null};
  const offer=age?ageAdvanceOffer(0,world):{...AG[0],n:typeof rulesetAgeName==='function'?rulesetAgeName(model.civilizationId,0):AG[0].n};
  const active=!model.preview&&age===model.age;
  menuBox(px+3,y,cw-6,h,active?'#384853':'#162633',active?MENU_GOLD:'#465761');
  treeText(small?offer.n.replace(' Age',''):offer.n,mid,y+font+6,cw-10,font,MENU_GOLD,'center');
  if(h>105)menuPortrait('tc',px+6,y+font+12,cw-12,Math.min(h*.30,94),true,false,age);
  let yy=y+font+9+(h>105?Math.min(h*.30,94)+font*1.4:font*1.1);
  treeText(age?treeCostLabel(offer.cost):'Start',mid,yy,cw-8,font,'#f2f4ef','center');
  if(age&&yy+font*1.5<y+h){
   const duration=Math.ceil(offer.t/buildingResearchRate({k:'tc',t:0},'age',world));
   yy+=font*1.35;treeText(duration+'s',mid,yy,cw-8,font,'#a3c9dd','center');
  }
  if(!small){
   const allowed=agePrerequisiteKinds(0,world).filter(k=>model.buildings.some(b=>b.id===k));
   const rule=!age?'Start with a Town Centre.':ageRequirements(0,world).ready?'No building requirements.':
    'Any two types'+(offer.single?' or a '+B[offer.single].n:'')+'\n'+allowed.map(k=>B[k].n).join(' · ');
   const parts=rule.split('\n');
   const lines=parts.flatMap(part=>infoWrap(part,cw-22,font*.85));
   for(const line of lines){
    yy+=font*1.23;
    if(yy<y+h-4)tx(line,mid,yy,font*.85,'#d1dce4','center');
   }
  }
  if(age)tx('›',px,y+h*.5,Math.min(30,font*1.6),MENU_GOLD,'center');
 }
}
function drawTreeNode(n,x,y,w,h,selected,preview){
 const {unit,item}=n,done=!preview&&item.state==='researched';
 const color=done?'#90e7b6':unit?'#8ccee8':MENU_GOLD;
 const edge=selected?MENU_GOLD:done?'#49886a':unit?'#537e93':'#806a44';
 menuBox(x,y,w,h,selected?'#724421':done?'#19362d':unit?'#1b364b':'#2b2a28',edge);
 menuBox(x+1,y+1,selected?4:2,h-2,selected?MENU_GOLD:color);
 const icon=Math.min(64,h-4,w*.24);
 const pic=unit?trainingUnitKind(item.id):n.family;
 if(!pic||!menuPortrait(pic,x+5,y+2,icon,h-4,false,item.id.startsWith('elite'))){
  const glyph=done?'✓':!preview&&item.state==='researching'?'◷':unit?'●':'◆';
  tx(glyph,x+5+icon/2,y+h*.62,Math.min(20,icon*.62),color,'center');
 }
 const width=w-icon-14;
 const label=(unit&&item.pre===item.id?'Train ':'')+(unit?item.name:treeShortName(item));
 const font=Math.min(19,Math.max(12,h*.34,w*.054));
 const detail=h>=46&&width>=148&&menuMeasure(label,13)<=width;
 if(detail){
  const note=done?'Completed':!preview&&item.state==='researching'?'Researching':
   !preview&&item.state==='locked'?'Locked':treeCostLabel(item.cost);
  const duration=treeTimeLabel(item);
  treeText(label,x+icon+9,y+h*.47,width,font,selected?MENU_PAPER:'#f2f4f5');
  treeText(note+(duration?'   ·   '+duration:''),x+icon+9,y+h*.8,width,
   Math.min(16,font*.82),selected?'#ffde9a':done?color:'#c1d2d9');
 }else{
  const wrap=h>=37&&label.includes(' ')&&menuMeasure(label,font)>width?
   menuDescription(label,width,font*.89):[label];
  wrap.forEach((s,i)=>treeText(s,x+icon+9,y+h/2+font*.32+(i-(wrap.length-1)/2)*font,width,
   wrap.length>1?font*.89:font,selected?MENU_PAPER:'#f2f4f5'));
 }
 menuRegion(x,y,w,h,()=>{treeSlot=n.slot});
}
function treeChart(model,b,x,y,w,h){
 const {nodes,rows}=treeBranches(b,model.civilizationId);
 if(!nodes.length){
  const mid=x+w/2,art=Math.min(h*.64,w*.46);
  menuPortrait(b.id,mid-art/2,y,art,art,true);
  treeText(b.name,mid,y+art+Math.min(24,h*.25),w,Math.min(24,h*.22),MENU_GOLD,'center');
  return;
 }
 const focus=nodes.find(n=>n.slot===treeSlot),first=Math.min(2,...nodes.map(n=>n.age));
 const cols=Math.min(4-first,Math.max(1,Math.floor(w/140)));
 const start=Math.max(first,Math.min(4-cols,(focus?.age??first)-Math.floor((cols-1)/2)));
 const cw=w/cols,head=Math.max(21,Math.min(44,h*.14));
 const visible=Math.min(rows,Math.max(1,Math.floor((h-head)/32)));
 const rh=Math.min((h-head)/visible,Math.max(54,CH*.095)),gap=Math.min(11,rh*.19);
 const offset=Math.max(0,Math.min(rows-visible,(focus?.row||0)-Math.floor(visible/2)));
 const top=y+head+Math.max(0,(h-head-visible*rh)/2);
 for(let i=0;i<cols;i++){
  const age=i+start,cx=x+i*cw;
  menuBox(cx+1,y,cw-2,h,i%2?'#101e29':'#13222f');
  menuBox(cx+1,y,cw-2,head,focus?.age===age?'#5c442c':'#263844');
  treeText(typeof rulesetAgeName==='function'?rulesetAgeName(model.civilizationId,age):AG[age].n,cx+cw/2,y+head*.68,cw-8,Math.min(19,head*.55),MENU_GOLD,'center');
 }
 const left=n=>x+(n.age-start)*cw+10,up=n=>top+(n.row-offset)*rh+gap/2;
 const shown=n=>n.age>=start&&n.age<start+cols&&n.row>=offset&&n.row<offset+visible;
 for(const n of nodes){
  const p=n.parent;
  if(!p||!shown(p)||!shown(n))continue;
  const col=n===focus||p===focus?MENU_GOLD:'#ae9361';
  if(p.age===n.age)menuBox(left(n)+(cw-20)/2-1,up(p)+rh-gap,2,up(n)-up(p)-rh+gap,col);
  else{
   const xx=left(p)+cw-20,yy=up(p)+(rh-gap)/2,dy=up(n)-up(p);
   menuBox(xx,yy-1,left(n)-xx,2,col);
   if(dy)menuBox(left(n)-4,yy,2,dy,col);
   tx('›',left(n)-6,yy+5,18,col,'center');
  }
 }
 for(const n of nodes)if(shown(n))drawTreeNode(n,left(n),up(n),cw-20,rh-gap,n===focus,model.preview);
 if(rows>visible)menuBox(x+w-4,y+head+offset*(h-head)/rows,4,visible*(h-head)/rows,MENU_GOLD);
}
function drawTreeBranches(model,chosen){
 menuTargets.length=0;
 const {margin}=treeLayout(),x=margin+9,w=CW-x*2;
 const font=Math.max(14,Math.min(31,CW/39,CH/23)),top=margin+font*1.68;
 const bottom=CH-margin-182,h=bottom-top,wide=w>690;
 const side=wide?Math.min(305,w*.23):0,b=model.buildings[chosen-1];
 menuBox(0,0,CW,CH,'#09141e');
 treeText('TECHNOLOGY TREE',x,margin+font,w*.58,font,MENU_PAPER);
 const right=model.civilization+(wide?(model.preview?'   ·   '+(typeof rulesetAgeName==='function'?rulesetAgeName(model.civilizationId,3):AG[3].n)+' prices':'   ·   '+(typeof rulesetAgeName==='function'?rulesetAgeName(model.civilizationId,model.age):AG[model.age].n)):'');
 treeText(right,x+w,margin+font,w*.41,font*.79,MENU_GOLD,'right');
 if(wide){
  const count=model.buildings.length+1,visible=Math.min(count,treePageRows(CH)+1,Math.max(1,Math.floor(h/30)));
  const start=Math.max(0,Math.min(count-visible,chosen-Math.floor(visible/2))),rh=h/visible;
  for(let i=0;i<visible;i++){
   const index=start+i,item=model.buildings[index-1],y=top+i*rh;
   menuBox(x,y,side-13,rh-3,index===chosen?'#714426':'#162633',index===chosen?MENU_GOLD:'#344854');
   const icon=Math.min(rh-6,side*.19);
   if(item)menuPortrait(item.id,x+5,y+1,icon,rh-5,true);
   else tx('◆',x+6+icon/2,y+rh*.62,16,MENU_GOLD,'center');
   treeText(item?.name||'Ages & bonuses',x+icon+11,y+rh*.61,side-icon-30,Math.min(20,rh*.44),index===chosen?MENU_PAPER:'#dae4e8');
   menuRegion(x,y,side-13,rh,()=>{tsc=index;treeSlot=0});
  }
  menuBox(x+side-9,top+start*h/count,3,h*visible/count,MENU_GOLD);
 }
 const main=x+side,room=w-side,head=Math.min(48,Math.max(24,font*1.55));
 const name=b?.name||'Age progression';
 const hint=wide&&b?(b.pre?'Requires '+B[b.pre].n+'    ·    ':'')+'Units in blue    ◆ Research':'';
 treeText(name,main,top+head*.67,room*(wide?.45:.76),font*.83,MENU_GOLD);
 const indexLabel=(chosen+1)+' / '+(model.buildings.length+1);
 treeText(hint||indexLabel,x+w,top+head*.67,room*(wide?.54:.24),Math.max(11,font*.59),'#b6ccdb','right');
 menuRegion(main,top,room,head,()=>{treeSlot=0});
 if(b)treeChart(model,b,main,top+head,room,h-head);
 else treeAgePath(model,main,top+head,room,h-head);
}
function drawTreeInspector(b,slot,left,y,width,model){
 let [name,description,status,effect]=treeDetail(b,slot,model.civilizationId);
 const {order}=treeBranches(b,model.civilizationId);
 name=name.replace(/^\d+\//,(order.indexOf(slot)+1)+'/');
 const item=[b,...b.units,...b.research][slot]||b;
 const unit=slot>0&&slot<=b.units.length;
 if(model.preview){
  const requires=item===b?B[b.pre]?.n||TE[B[b.id].tech]?.n:TE[item.pre]?.n;
  status=item===b&&typeof isRomeCivilization==='function'&&isRomeCivilization(model.civilizationId)&&item.reason?.includes('Granary research')?item.reason:requires?'Needs '+requires:item===b?'Construction':'At '+b.name;
 }
 if(!effect&&unit){
  const data=U[trainingUnitKind(item.id)];
  effect=DS[item.name]||'Base stats   '+data.hp+' HP   ·   '+data.dmg+' attack   ·   '+data.rng+' range';
 }
 if(!effect&&item===b)effect=DS[b.name]||[b.units.length+' units',b.research.length+' technologies'].join('   ·   ');
 const font=Math.max(14,Math.min(19,CW/75));
 if(width>700){
  const picture=slot===0?b.id:unit?trainingUnitKind(item.id):item.id===CIV[model.civilizationId].elite?.k?
   CIV[model.civilizationId].uu:TREE_LINES_FROM_UNIT[item.id];
  if(picture)menuPortrait(picture,left,y+8,114,116,!slot,!!slot&&!unit);
  else menuPortrait(b.id,left,y+8,114,116,true);
  left+=130;width-=130;
  const cost=Object.entries(item.cost||{}).filter(([,n])=>n>0)
   .map(([k,n])=>n+' '+({f:'food',w:'wood',g:'gold',s:'stone'}[k]||k)).join('  ·  ');
  description=description.replace(treeCostLabel(item.cost),cost||'Free');
 }
 treeText(name,left,y+24,width,font+3,MENU_GOLD);
 treeText(description,left,y+48,width,font,'#f1f5f9');
 treeText(status,left,y+70,width,font,'#cbd5e1');
 if(effect)hudLowerLines(effect,width,font,3).forEach((s,i)=>treeText(s,left,y+91+i*(font+1),width,font,'#9ae6b4'));
}
function drawTreeFooter(model,chosen,margin){
 const y=CH-margin-13,w=CW-2*margin;
 const key=chosen?'Details':'Bonuses';
 const hint=CW<540?'↕ Building   ↔ '+key:'↑↓  Building     ←→  '+key+'     ·     '+(chosen+1)+' / '+(model.buildings.length+1);
 treeText(hint,margin+9,y,w-98,Math.max(12,Math.min(19,CH/43)),'#bbd2de');
 menuBox(CW-margin-82,y-20,75,28,'#304153','#947849');
 tx(buttonHint('B  Back','Esc Back'),CW-margin-45,y,14,MENU_PAPER,'center');
 menuRegion(CW-margin-82,y-20,75,28,()=>menuPress(1));
}
