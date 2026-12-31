/* Team-relative canvas map, painted artwork and authenticated controller interaction. */
(function(root){
  'use strict';
  const mapHint=typeof buttonHint==='function'?buttonHint:text=>text;
  const project=root.CK_UNIT_PROJECTION?.project;
  const MAX_NAVIGATION_WAYPOINTS=16;
  const WAYPOINT_RESET_SECONDS=.75;
  const overviewDetails=['full','simple','none'],overviewDetailLabels=['Full','Simple','No Terrain'];
  const overviewModes=['all','economy','military'],overviewModeLabels=['All','Economy','Military'];
  const findCategories=[
    {label:'Town Centres',building:'tc'}, {label:'Castles',building:'castle'},
    {label:'Barracks',building:'bar'}, {label:'Markets',building:'market'},
    {label:'Docks',building:'dock'}, {label:'Idle Workers',unit:u=>(u.kind==='vil'||u.kind==='fish')&&u.idle},
    {label:'Monks',unit:u=>u.kind==='mon'||u.kind==='missionary'}, {label:'Military Units',unit:u=>u.military}
  ];
  const shortcutBuildings=['house','palisade','wall','farm'];
  const militaryCategories={12:'melee',13:'cavalry',14:'siege',15:'ranged'};
  const groundTargetOrders=new Set(['move','disembark','patrol','attack-move','attack-ground','march-waypoint']);
  if(typeof project!=='function')throw Error('Unit map projection unavailable');
  function create({canvas,description,submit,leave,stopButton,previousButton,nextButton,townButton,nameOf=()=> 'unit',now=()=>Date.now()}) {
    const context=canvas.getContext('2d');
    if(!context)throw Error('Unit map canvas unavailable');
    let view=null,selected=null,herdSelected=null,selection=[],cursor=null,enabled=false,wheel=false,wheelIndex=0,buildPage=0,placement=null,targetAction=null,lastTap=null,aGesture=null,blockedA=false,yGesture=null;
    let buildShortcut=shortcutBuildings[0];
    const trainShortcuts=new Map();
    const terrainMemory=new Map(),navigationWaypoints=[];
    let navigationIndex=-1,navigationStickArmed=false,waypointResetTime=null;
    let overviewDetail=0,overviewMode=0,findIndex=-1,findFocus=null,ltHeldLastFrame=false;
    let groups=Array.from({length:10},()=>[]),groupWheel=null,availableIds=new Set(),camera=null,overview=false,overviewOrigin=null;
    const selectable=b=>b.rallyable||b.selectable;
    const isBuilding=id=>view?.buildings.some(b=>b.id===id&&selectable(b));
    function options(){
      if(herdSelected)return [{type:'stop',label:'Stop sheep',cost:{},locked:''}];
      const b=view?.buildings.find(b=>b.id===selected);
      if(b)return b.commands||[{type:'train',value:'vil',label:'Train villager',cost:{},locked:''}];
      if(view?.battlefield&&selection.length){
        const units=selection.map(id=>view.units.find(u=>u.id===id));
        const commands=(units[0]?.commands||[]).filter(option=>units.every(u=>u?.commands?.some(o=>o.type===option.type&&o.value===option.value))).map(option=>{
          if(option.type==='march-waypoint'){
            const blocked=units.some(u=>u.commands.some(o=>o.type===option.type&&o.locked));
            return blocked?{...option,locked:'Requires idle or moving military units'}:option;
          }
          if(option.type==='attack-ground'){
            const blocked=units.some(u=>u.commands.some(o=>o.type==='attack-ground'&&o.locked));
            const collateral=units.some(u=>u.commands.some(o=>o.type==='attack-ground'&&o.collateral));
            return {...option,...(blocked?{locked:'A selected unit is in No Attack stance'}:{}),...(collateral?{collateral:true}:{})};
          }
          if(option.type!=='stance')return option;
          const active=units.every(u=>u.commands.some(o=>o.type==='stance'&&o.value===option.value&&o.active));
          return {...option,active,label:option.label+(active?' (current)':'')};
        });
        if(selection.every(id=>view.battlefield.builders.includes(id)))return buildPage===0?view.battlefield.construction[0].concat(commands):view.battlefield.construction[1];
        return commands;
      }
      return selection.length?[{type:'stop',label:'Stop',cost:{},locked:''}]:[];
    }
    function cancelGesture(){if(aGesture)blockedA=true;aGesture=null;lastTap=null;}
    function viewport(){
      if(!view)return null;
      const zoom=overview?1:camera?.zoom||1,width=view.width/zoom,height=view.height/zoom;
      return Object.freeze({x:overview?0:(camera?.x??view.width/2)-width/2,y:overview?0:(camera?.y??view.height/2)-height/2,width,height,zoom,overview});
    }
    function clampCamera(){
      if(!camera||!view)return;
      const halfW=view.width/camera.zoom/2,halfH=view.height/camera.zoom/2;
      camera.x=halfW*2>=view.width?view.width/2:Math.max(halfW,Math.min(view.width-halfW,camera.x));
      camera.y=halfH*2>=view.height?view.height/2:Math.max(halfH,Math.min(view.height-halfH,camera.y));
    }
    function closeOverview(){
      overview=false;
      waypointResetTime=null;
      if(overviewOrigin)cursor=overviewOrigin;
      overviewOrigin=null;
    }
    function focusView(point){
      if(!view||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return;
      closeOverview();camera={x:point.x,y:point.y,zoom:camera?.zoom||1};clampCamera();cursor={x:point.x,y:point.y};
      cancelGesture();cancelShortcut();
    }
    function focusEntity(entity){
      focusView({x:entity.x+(entity.size||0)/2,y:entity.y+(entity.size||0)/2});
    }
    function clearNavigationWaypoints(){
      navigationWaypoints.length=0;
      navigationIndex=-1;
    }
    function updateWaypointReset(pressed,held,delta){
      if(!held){waypointResetTime=null;return;}
      if(pressed&&navigationWaypoints.length)waypointResetTime=0;
      if(waypointResetTime===null||waypointResetTime>=WAYPOINT_RESET_SECONDS)return;
      waypointResetTime+=delta;
      if(waypointResetTime>=WAYPOINT_RESET_SECONDS){
        clearNavigationWaypoints();
        description.textContent='Navigation waypoints cleared.';
      }
    }
    function toggleNavigationWaypoint(){
      const index=navigationWaypoints.findIndex(p=>Math.hypot(p.x-cursor.x,p.y-cursor.y)<=.75);
      if(index>=0){
        navigationWaypoints.splice(index,1);
        if(index<navigationIndex)navigationIndex--;
        else if(index===navigationIndex)navigationIndex=-1;
        description.textContent='Navigation waypoint removed.';
      }else if(navigationWaypoints.length<MAX_NAVIGATION_WAYPOINTS){
        navigationWaypoints.push({...cursor});
        navigationIndex=navigationWaypoints.length-1;
        description.textContent='Navigation waypoint added.';
      }else description.textContent='Remove a navigation waypoint before adding another.';
      cancelGesture();cancelShortcut();
    }
    function signalFlare(){
      if(!view.battlefield)return;
      if(view.battlefield.flares?.some(flare=>flare.team===view.team)){
        description.textContent='Wait for your active flare to fade.';return;
      }
      if(!enabled){description.textContent='Wait for the previous order to execute.';return;}
      const result=submit({type:'flare',entities:[],point:{...cursor}});
      description.textContent=result.ok?'Flare submitted.':'Flare not submitted. Wait for the previous order.';
      if(result.ok)enabled=false;
    }
    function snapToNavigationWaypoint(direction){
      const count=navigationWaypoints.length;
      if(!count){description.textContent=mapHint('Press LT + right stick click to add a navigation waypoint.');return;}
      navigationIndex=navigationIndex<0?(direction>0?0:count-1):(navigationIndex+direction+count)%count;
      focusView(navigationWaypoints[navigationIndex]);
      description.textContent='Navigation waypoint '+(navigationIndex+1)+' of '+count+'.';
    }
    function followCursor(){
      if(!camera||overview||!cursor||camera.zoom===1)return;
      const v=viewport(),mx=v.width*.12,my=v.height*.12;
      if(cursor.x<v.x+mx)camera.x-=v.x+mx-cursor.x;
      if(cursor.x>v.x+v.width-mx)camera.x+=cursor.x-(v.x+v.width-mx);
      if(cursor.y<v.y+my)camera.y-=v.y+my-cursor.y;
      if(cursor.y>v.y+v.height-my)camera.y+=cursor.y-(v.y+v.height-my);
      clampCamera();
    }
    function onScreen(entity){const v=viewport(),size=entity.size||0;return entity.x+size>=v.x&&entity.y+size>=v.y&&entity.x<v.x+v.width&&entity.y<v.y+v.height;}
    function availableGroup(ids){return [...new Set(ids)].filter(id=>availableIds.has(id));}
    function closeGroup(){groupWheel=null;}
    function recallGroup(slot){
      const ids=availableGroup(groups[slot]);
      if(ids.length){setSelection(ids);description.textContent='Group '+(slot+1)+' selected ('+ids.length+').';}
      else description.textContent='Group '+(slot+1)+' has no available members.';
    }
    function findMatches(category){
      return category.building?view.buildings.filter(b=>b.kind===category.building&&selectable(b)):view.units.filter(category.unit);
    }
    function drawFindMenu(){
      context.fillStyle='rgba(9,13,22,.96)';context.beginPath();context.arc(340,340,236,0,Math.PI*2);context.fill();
      context.strokeStyle='#c9a24a';context.lineWidth=2;context.stroke();
      context.textAlign='center';context.font='16px system-ui';
      for(const [index,category] of findCategories.entries()){
        const angle=index*Math.PI/4-Math.PI/2,x=340+Math.cos(angle)*157,y=340+Math.sin(angle)*157;
        context.fillStyle=index===findIndex?'#ffe0a1':'#ddceb9';
        context.fillText(category.label,x,y);
        context.fillText(String(findMatches(category).length),x,y+20);
      }
      context.fillStyle='#fff1ce';context.font='21px system-ui';context.fillText('Find',340,325);
      context.font='14px system-ui';context.fillText(mapHint('A: select · X: focus next'),340,348);
      context.fillText(mapHint('B or release a trigger: close'),340,371);
    }
    function useFindMenu(buttons,axes){
      cancelShortcut();cancelGesture();
      const x=Number.isFinite(axes[0])?axes[0]:0,y=Number.isFinite(axes[1])?axes[1]:0;
      if(Math.hypot(x,y)>.45){
        const angle=(Math.atan2(y,x)+Math.PI/2+Math.PI*2)%(Math.PI*2);
        findIndex=Math.floor(angle/(Math.PI*2)*findCategories.length+.5)%findCategories.length;
      }
      if(!buttons[0]&&!buttons[2])return;
      const category=findCategories[findIndex],matches=findMatches(category);
      if(!matches.length){description.textContent='No available '+category.label.toLowerCase()+'.';return;}
      if(buttons[2]){
        const next=matches[(matches.findIndex(e=>e.id===findFocus)+1)%matches.length];
        findFocus=next.id;
        focusEntity(next);
        description.textContent='Focused '+category.label.toLowerCase()+' '+(matches.indexOf(next)+1)+' of '+matches.length+'.';
      }else{
        const group=matches.slice(0,root.CK_SIM_SYNC?.MAX_UNITS_PER_ORDER);
        setSelection(group.map(e=>e.id));focusEntity(group[0]);
        description.textContent=group.length+' '+category.label.toLowerCase()+' selected'+(group.length<matches.length?' (order limit).':'.');
      }
    }
    function drawGroups(){
      const active=groupWheel?.slot??-1;
      context.fillStyle='rgba(6,12,20,.96)';context.beginPath();context.arc(340,340,236,0,Math.PI*2);context.fill();
      context.strokeStyle='#c9a24a';context.lineWidth=2;context.stroke();
      for(let slot=0;slot<8;slot++){
        const angle=slot*Math.PI/4-Math.PI/2,x=340+Math.cos(angle)*160,y=340+Math.sin(angle)*160;
        const count=availableGroup(groups[slot]).length;
        context.fillStyle=slot===active?'#765a26':'#182c40';context.beginPath();context.arc(x,y,43,0,Math.PI*2);context.fill();
        context.strokeStyle=slot===active?'#ffe4a2':'#77919f';context.stroke();
        context.fillStyle='#fff1ce';context.textAlign='center';context.font='17px system-ui';context.fillText('Group '+(slot+1),x,y-5);
        context.fillStyle=count?'#b9ddcd':'#a6b2bd';context.font='14px system-ui';context.fillText(String(count)+' available',x,y+17);
      }
      context.textAlign='center';context.fillStyle='#fff1ce';context.font='20px system-ui';context.fillText('Control groups',340,319);
      context.font='14px system-ui';context.fillText('Left stick: choose slot',340,345);context.fillText(mapHint('X: assign selection'),340,366);
      context.fillText(mapHint('Y: focus group'),340,387);context.fillText(mapHint('Release LB: recall · B: cancel'),340,408);
    }
    function showsInOverview(entity){
      return !overview||overviewModes[overviewMode]==='all'||entity.overviewRole===overviewModes[overviewMode];
    }
    function militarySelection(){return selection.length>=2&&selection.every(id=>view?.units.some(u=>u.id===id&&u.military));}
    function shortcutContext(){
      if(!view?.battlefield||!selection.length)return null;
      if(selection.every(id=>view.battlefield.builders.includes(id))){
        const construction=view.battlefield.construction[0];
        const support=construction.find(o=>o.populationSupport)?.value||shortcutBuildings[0];
        const entries=[support,...shortcutBuildings.slice(1)].map(kind=>construction.find(o=>o.value===kind));
        return {type:'build',entries,value:buildShortcut};
      }
      const building=view.buildings.find(b=>b.id===selected);
      const training=building?.commands?.filter(o=>o.type==='train');
      if(training?.length&&selection.every(isBuilding))return {type:'train',entries:training,key:building.kind,value:trainShortcuts.get(building.kind)};
      return militarySelection()?{type:'formation'}:null;
    }
    function shortcutEntry(shortcut){
      return shortcut.entries.find(o=>o.value===shortcut.value)||shortcut.entries[0];
    }
    function cycleShortcut(shortcut){
      const entries=shortcut.entries,index=entries.indexOf(shortcutEntry(shortcut));
      const next=entries[(index+1)%entries.length];
      if(shortcut.type==='build')buildShortcut=next.value;
      else trainShortcuts.set(shortcut.key,next.value);
      description.textContent=mapHint('Y: ')+(shortcut.type==='build'?'Build ':'Train ')+next.label+'.';
    }
    function previewConstruction(entry){
      placement={...entry};wheel=false;
      description.textContent=entry.label+mapHint(' preview. A places; LT repeats; B cancels.');
    }
    function executeShortcut(shortcut,batch){
      if(shortcut.type!=='formation'){
        const entry=shortcutEntry(shortcut);
        if(entry.locked){description.textContent=entry.locked;return;}
        if(shortcut.type==='build'){
          if(Object.entries(entry.cost).some(([kind,amount])=>(view.battlefield.resources[kind]||0)<amount)){
            description.textContent='Not enough resources.';return;
          }
          previewConstruction(entry);
          return;
        }
        const result=submit({type:'train',entities:selection.slice(),value:entry.value,...(batch?{count:5}:{})});
        description.textContent=result.ok?'Train '+entry.label+' submitted. Changes apply after host execution.':'Training not submitted. Wait for the previous order.';
        if(result.ok)enabled=false;
        return;
      }
      const value=selection.every(id=>view.units.find(u=>u.id===id).formation==='line')?'split':'line';
      const result=submit({type:'formation',entities:selection.slice(),value});
      description.textContent=result.ok?'Formation: '+value+' submitted. Changes apply after host execution.':'Wait for the previous order to execute.';
      if(result.ok)enabled=false;
    }
    function cancelShortcut(){yGesture=null;}
    function setSelection(ids,preserveHerd=false){if(!preserveHerd)herdSelected=null;const next=[...new Set(ids)],changed=next.length!==selection.length||next.some((id,i)=>id!==selection[i]);selection=next;selected=selection[0]||null;if(changed){desktopPage=null;closeGroup();cancelShortcut();wheelIndex=0;buildPage=0;placement=null;targetAction=null;}}
    canvas.width=canvas.height=680;canvas.tabIndex=0;
    canvas.setAttribute('aria-label',mapHint('Your kingdom unit map. Click or drag to select. Right-click to order. H finds a Town Centre. Q trains villagers. Left stick pans the camera; right stick up/down zooms. Press L3 to snap to your selection or Town Centre. Hold LT and click the right stick to add or remove a navigation waypoint. While holding LT, flick the right stick left or right to snap between waypoints. Tap A to select or order; hold A and drag with the left stick for a selection box. Double A on a unit or completed town centre selects your visible eligible entities of that type. Hold LT to add units or boxes to selection. Press LT+B to remove a selected unit or building at the reticle. Hold LT and press X to set a rally point for selected production buildings at the reticle. D-pad Up selects an idle villager, Right support, Down a town centre, Left military. With LT held, D-pad Up selects melee, Right ranged, Down cavalry and Left siege. Hold LB and choose a slot with the left stick; X assigns selection, Y focuses the group and releasing LB recalls it. RB opens the expanded minimap; Y focuses its cursor. D-pad Up signals a flare, Right changes detail and Left changes display mode. Hold D-pad Down there to clear your navigation waypoints. Hold LT before pressing RT to open Find. Left stick chooses a category, A selects and X focuses the next match. Open commands with RT first, then LT+A to train five. In Queue march waypoints, press A to add each point and B to finish. Y opens a building preview for villagers, trains at a production building, or switches a military group between Line and Split. Hold Y and press D-pad Left to change a build or train shortcut. Hold LT when releasing Y to train five. B cancels a box, clears selection or closes the command menu.'));
    canvas.style.cssText='display:block;width:min(100%,680px);height:auto;aspect-ratio:1;border:2px solid #c9a24a;background:#090d16;touch-action:manipulation';
    const {drawTerrain,drawEntity}=root.CK_NETWORK_MAP_RENDER.create({
      context,terrainMemory,getView:()=>view,getSelection:()=>herdSelected?[herdSelected]:selection,viewport
    });
    function draw() {
      if(typeof beginGraphicsSurfaceUse==='function')beginGraphicsSurfaceUse();
      try{
      if(stopButton)stopButton.disabled=!canStop();
      for(const button of [previousButton,nextButton])if(button)button.disabled=overview||!view?.units.length;
      if(townButton)townButton.disabled=overview||!view?.buildings.some(b=>b.kind==='tc'&&b.rallyable);
      context.fillStyle='#090d16';context.fillRect(0,0,680,680);
      if(!view)return;
      const chosen=new Set(selection);
      const sx=680/view.width,sy=680/view.height,v=viewport();
      context.save();context.setTransform(v.zoom,0,0,v.zoom,-v.x*sx*v.zoom,-v.y*sy*v.zoom);
      const detail=overview?overviewDetails[overviewDetail]:'full';
      const mode=overview?overviewModes[overviewMode]:'all';
      if(view.battlefield)drawTerrain(sx,sy,{detail,resources:mode!=='military',tactical:mode==='all'});
      context.strokeStyle=view.battlefield?'rgba(190,210,170,.08)':'#1b2a3f';context.lineWidth=1;
      if(detail!=='none'){
        for(let cell=0;cell<=view.width;cell+=8){context.beginPath();context.moveTo(cell*sx,0);context.lineTo(cell*sx,680);context.stroke();}
        for(let cell=0;cell<=view.height;cell+=8){context.beginPath();context.moveTo(0,cell*sy);context.lineTo(680,cell*sy);context.stroke();}
      }
      if(view.battlefield){
        const entities=[
          ...view.battlefield.allies.map(e=>({...e,color:'#84d9bd'})),
          ...view.battlefield.enemies.map(e=>({...e,color:'#f17b6e'})),
          ...view.buildings.map(e=>({...e,...view.battlefield.health[e.id],color:'#73b4e8'})),
          ...view.units.map(e=>({...e,...view.battlefield.health[e.id],color:'#73b4e8'}))
        ];
        // Stable screen-depth ordering interleaves buildings and units from
        // both kingdoms. Team membership never determines foreground order.
        entities.sort((a,b)=>(a.y+(a.size||0))-(b.y+(b.size||0))||a.x-b.x||
          (a.id<b.id?-1:a.id>b.id?1:0));
        for(const e of entities)if(showsInOverview(e))drawEntity(e,sx,sy,e.color,chosen.has(e.id));
        if(overview&&mode!=='military')for(const center of view.battlefield.startingEnemyTownCenters||[]){
          drawStartingTownCenterMarker(context,center.x*sx,center.y*sy,5);
        }
        if(overview&&mode!=='economy')for(const castle of view.battlefield.revealedEnemyCastles||[])drawStartingTownCenterMarker(context,castle.x*sx,castle.y*sy,6);
        if(overview&&mode!=='economy')for(const king of view.battlefield.treasonKings||[])drawTreasonMarker(context,king.x*sx,king.y*sy,6,view.battlefield.time);
        if(overview&&mode==='all')for(const relic of view.battlefield.startingRelics||[]){
          drawRelicMapMarker(context,relic.x*sx,relic.y*sy,5,true);
        }
        if(mode==='all')for(const relic of view.battlefield.relics||[]){
          const x=relic.x*sx,y=relic.y*sy-(relic.carried?Math.max(12,sy*1.3):0),width=Math.max(9,Math.min(24,sx*1.2));
          if(typeof drawPaintedRelic==='function'&&drawPaintedRelic(context,x,y,width))continue;
          context.fillStyle='#f2d47a';context.beginPath();context.moveTo(x,y-5);context.lineTo(x+4,y);context.lineTo(x,y+5);context.lineTo(x-4,y);context.closePath();context.fill();
        }
      }else{
        for(const b of view.buildings){context.fillStyle=chosen.has(b.id)?'#ffe78a':'#c9a24a';context.fillRect(b.x*sx,b.y*sy,b.size*sx,b.size*sy);}
        for(const u of view.units){context.fillStyle=chosen.has(u.id)?'#ffe78a':'#73c9ff';context.beginPath();context.arc(u.x*sx,u.y*sy,chosen.has(u.id)?6:4,0,Math.PI*2);context.fill();}
      }
      for(const b of view.buildings)if(showsInOverview(b)&&chosen.has(b.id)&&b.rally){
        context.strokeStyle='#ffe78a';context.beginPath();context.moveTo((b.x+b.size/2)*sx,(b.y+b.size/2)*sy);
        context.lineTo(b.rally.x*sx,b.rally.y*sy);context.stroke();context.fillStyle='#ffe78a';context.fillRect(b.rally.x*sx-3,b.rally.y*sy-3,6,6);
      }
      const gesture=mouseDown?.box?mouseDown:aGesture;
      if(gesture?.box&&cursor){
        const x=Math.min(gesture.start.x,cursor.x)*sx,y=Math.min(gesture.start.y,cursor.y)*sy;
        const width=Math.abs(cursor.x-gesture.start.x)*sx,height=Math.abs(cursor.y-gesture.start.y)*sy;
        context.fillStyle='rgba(140,255,60,.12)';context.fillRect(x,y,width,height);
        context.strokeStyle='#8cff3c';context.lineWidth=2;context.setLineDash([7,5]);
        context.strokeRect(x,y,width,height);context.setLineDash([]);
      }
      if(placement&&cursor){
        const p=buildPoint(cursor),s=placement.size;context.fillStyle='rgba(236,218,150,.25)';context.fillRect(p.x*sx,p.y*sy,s*sx,s*sy);
        context.strokeStyle='#f5d58a';context.lineWidth=2;context.strokeRect(p.x*sx,p.y*sy,s*sx,s*sy);

      }
      if(overview)for(const flare of view.battlefield?.flares||[]){
        const elapsed=3-(flare.expires-view.battlefield.time),radius=7+(elapsed*10)%10;
        context.strokeStyle='#fff1a8';context.lineWidth=2;
        context.beginPath();context.arc(flare.x*sx,flare.y*sy,radius,0,Math.PI*2);context.stroke();
      }
      for(const point of navigationWaypoints){
        const x=point.x*sx,y=point.y*sy,r=6/v.zoom;
        context.beginPath();context.arc(x,y,r,0,Math.PI*2);
        context.lineWidth=2/v.zoom;context.strokeStyle='#0c1521';context.stroke();
        context.beginPath();context.arc(x,y,r*.77,0,Math.PI*2);
        context.lineWidth=1.5/v.zoom;context.strokeStyle='#ffd582';context.stroke();
      }
      if(cursor){
        const x=cursor.x*sx,y=cursor.y*sy;
        context.strokeStyle='#fff';context.lineWidth=2;context.beginPath();
        context.moveTo(x-7,y);context.lineTo(x+7,y);context.moveTo(x,y-7);context.lineTo(x,y+7);context.stroke();
      }
      context.restore();
      if(placement){context.fillStyle='rgba(8,16,20,.9)';context.fillRect(12,12,656,34);context.fillStyle='#ffe9b7';context.font='15px system-ui';context.textAlign='left';context.fillText(placement.label+mapHint(' · A: place · LT: repeat · B: cancel'),24,34);}
      if(overview){
        const w=view.width/camera.zoom,h=view.height/camera.zoom;
        context.strokeStyle='#ffe5a1';context.lineWidth=2;context.strokeRect((camera.x-w/2)*sx,(camera.y-h/2)*sy,w*sx,h*sy);
        const resetAvailable=navigationWaypoints.length>0||waypointResetTime!==null;
        context.fillStyle='rgba(8,16,20,.95)';context.fillRect(12,12,656,resetAvailable?92:69);
        context.fillStyle='#ffe9b7';context.font='16px system-ui';context.textAlign='center';
        context.fillText(mapHint('Expanded minimap · left stick: cursor · Y: focus · B / RB: close'),340,41);
        context.fillText('Up: flare · Right: '+overviewDetailLabels[overviewDetail]+' detail · Left: '+overviewModeLabels[overviewMode]+' display',340,62);
        if(resetAvailable){
          const progress=Math.min(1,(waypointResetTime??0)/WAYPOINT_RESET_SECONDS);
          context.fillText(progress===1?'Navigation waypoints cleared':'Hold D-pad Down to clear navigation waypoints',340,82);
          if(progress>0){context.fillStyle='#ffd582';context.fillRect(86,92,508*progress,3);}
        }
      }
      if(targetAction){
        context.fillStyle='rgba(9,13,22,.95)';context.fillRect(12,12,656,48);
        context.fillStyle='#fff';context.font='16px system-ui';context.textAlign='center';
        context.fillText(targetAction.type==='march-waypoint'?mapHint('A: add a march waypoint · B: finish'):targetAction.label+mapHint(' · A: choose target · B: cancel'),340,42);
      }
      if(wheel){
        context.fillStyle='rgba(9,13,22,.95)';context.beginPath();context.arc(340,340,150,0,Math.PI*2);context.fill();
        context.strokeStyle='#c9a24a';context.lineWidth=3;context.stroke();
        context.fillStyle='#fff';context.textAlign='center';context.font='22px system-ui';
        context.fillText('Command menu',340,302);
        const items=options(),entry=items[wheelIndex%Math.max(1,items.length)];
        context.fillText(entry?.label||'No commands available',340,344);
        if(view.battlefield){
          context.font='14px system-ui';context.fillStyle=entry?.locked?'#f6aa92':'#d7c49b';
          context.fillText(entry?.locked||Object.entries(entry?.cost||{}).map(([k,v])=>v+' '+({f:'food',w:'wood',g:'gold',s:'stone'}[k]||k)).join(' · '),340,367);
          context.fillStyle='#fff';context.fillText(mapHint('Left stick: choose · RT + A: confirm'),340,394);
          if(entry?.type==='train')context.fillText(mapHint('LT + A: train five'),340,418);
          if(entry?.type==='build')context.fillText(mapHint('RT + Y: economic / military buildings'),340,418);
          context.fillText((wheelIndex+1)+' / '+items.length,340,440);
        }
        context.font='16px system-ui';
        if(!view.battlefield&&view.buildings.some(b=>b.id===selected&&b.rallyable)){
          context.fillText(mapHint('Hold RT + A: train 1'),340,374);
          context.fillText(mapHint('Hold RT + LT + A: train 5'),340,402);
        }else if(!view.battlefield)context.fillText(mapHint('Hold RT + A: confirm'),340,384);
      }
      if(!groupWheel&&!overview){context.fillStyle='#d7c49b';context.font='15px system-ui';context.textAlign='right';context.fillText('View '+v.zoom.toFixed(1)+mapHint('x · LB: Groups · RB: Map'),662,664);}
      if(findIndex>=0)drawFindMenu();
      if(groupWheel)drawGroups();
      const shortcut=!groupWheel&&!overview&&!wheel&&findIndex<0&&!placement&&!targetAction&&shortcutContext();
      if(shortcut){
        const label=shortcut.type==='formation'?'Line / Split formation':
          (shortcut.type==='build'?'Build ':'Train ')+shortcutEntry(shortcut).label;
        context.fillStyle='#ffe6a0';context.font='15px system-ui';context.textAlign='left';context.fillText(mapHint('Y: ')+label,18,664);
      }
      }finally{if(typeof endGraphicsSurfaceUse==='function')endGraphicsSurfaceUse()}
    }
    function refresh(world,team,width,height,canCommand) {
      if(!canCommand)cancelShortcut();
      if(view&&(view.team!==team||view.width!==width||view.height!==height)){resetDesktop();closeOverview();camera=null;cursor=null;buildShortcut=shortcutBuildings[0];trainShortcuts.clear();clearNavigationWaypoints();navigationStickArmed=false;overviewDetail=overviewMode=0;findIndex=-1;findFocus=null;ltHeldLastFrame=false;closeGroup();groups=Array.from({length:10},()=>[]);setSelection([]);cancelGesture();cancelShortcut();terrainMemory.clear();}
      const includeChart=!terrainMemory.size||!view?.battlefield?.terrainCharted;
      view=project(world,team,width,height,includeChart);enabled=canCommand;
      if(!camera)camera={x:width/2,y:height/2,zoom:1};
      availableIds=new Set(view.units.map(u=>u.id).concat(view.buildings.filter(selectable).map(b=>b.id)));
      if(view.battlefield){
        const chart=includeChart&&view.battlefield.terrainCharted?new Set(view.battlefield.visible):null;
        for(const tile of view.battlefield.tiles)
          if(!chart||chart.has(tile.index)||!terrainMemory.has(tile.index))
            terrainMemory.set(tile.index,tile);
      }
      if(lastTap&&!view.units.some(u=>u.id===lastTap.id&&u.kind===lastTap.kind)&&
        !view.buildings.some(b=>b.id===lastTap.id&&b.kind===lastTap.kind&&b.rallyable))lastTap=null;
      const previousCount=selection.length;
      const blueprint=placement;
      setSelection(selection.filter(id=>view.units.some(u=>u.id===id)||view.buildings.some(b=>b.id===id&&selectable(b))),true);
      if(herdSelected&&!view.battlefield?.tiles.some(tile=>tile.node?.id===herdSelected&&tile.node.herdTeam===view.team&&tile.node.herdable&&!tile.node.carcass))herdSelected=null;
      if(blueprint&&selection.length===previousCount&&selection.every(id=>view.battlefield?.builders.includes(id)))placement=blueprint;
      if(selected&&selection.length!==previousCount){
        const towns=view.buildings.some(b=>b.id===selected);
        description.textContent=selection.length+' '+(towns?'town centre':'unit')+(selection.length===1?' remains':'s remain')+mapHint(' selected. Hold RT for commands; B deselects.');
      }
      if(!selected&&!herdSelected)wheel=false;
      if(!cursor){const first=view.units[0]||view.buildings[0];cursor=first?{x:first.x,y:first.y}:{x:width/2,y:height/2};}
      canvas.setAttribute('aria-disabled',String(!enabled));
      if(!selected&&!herdSelected)description.textContent=mapHint('Click or drag to select. Right-click orders. H finds a Town Centre. Q trains a villager. D-pad: Up idle villager, Right support, Down town centre, Left military. Left stick pans; right stick up/down zooms. Tap A to select or order; hold A and drag to box-select units. LT adds units or boxes; hold RT for commands. ')+(view.battlefield?mapHint('Explore to reveal terrain, resources and opponents. A on a visible enemy attacks with selected units.'):'Enemy positions and terrain are not shown.')+'';
      draw();
    }
    function buildPoint(point){return {x:Math.max(0,Math.min(view.width-placement.size,Math.round(point.x-placement.size/2))),y:Math.max(0,Math.min(view.height-placement.size,Math.round(point.y-placement.size/2)))}}
    function resourceAt(point){
      const index=Math.floor(point.y)*view.width+Math.floor(point.x);
      return view.battlefield?.tiles.find(tile=>tile.index===index)?.node;
    }
    function submitHerdMove(point){
      if(!herdSelected||!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
      const result=submit({type:'herd-move',entities:[],target:herdSelected,point:{...point}});
      description.textContent=result.ok?'Sheep move submitted. The host checks ownership and the route.':'Sheep move not submitted.';
      if(result.ok)enabled=false;draw();
    }
    function tradeDepotAt(point,kind){
      return [...(view.battlefield?.allies||[]),...(view.battlefield?.enemies||[])].find(e=>
        e.tradePartner&&e.kind===kind&&point.x>=e.x&&point.x<e.x+e.size&&point.y>=e.y&&point.y<e.y+e.size);
    }
    function depositMatches(kind,deposit){
      return kind==='vil'&&(!deposit.fish||deposit.shoreFish===true)||kind==='fish'&&deposit.fish;
    }
    function submitRally(point){
      if(!selection.length||!selection.every(id=>view.buildings.some(b=>b.id===id&&b.rallyable))){
        description.textContent='Select completed production buildings to set a rally point.';
        return;
      }
      if(!enabled){description.textContent='Wait for the previous order to execute.';return;}
      const sources=selection.map(id=>view.buildings.find(b=>b.id===id));
      const depotKind=sources[0].kind;
      const depot=['market','dock'].includes(depotKind)&&sources.every(b=>b.kind===depotKind)&&tradeDepotAt(point,depotKind);
      const deposit=resourceAt(point);
      const resourceTarget=deposit?.id&&(!deposit.farm&&!deposit.trap||deposit.owner===view.team)&&
        sources.every(b=>b.commands?.some(o=>o.type==='train'&&depositMatches(o.value,deposit)));
      const target=depot?.id||(resourceTarget?deposit.id:null);
      const result=submit({type:'rally',entities:selection.slice(),point:{...point},...(target?{target}:{})});
      description.textContent=result.ok?(depot?'Trade rally submitted for newly trained merchants.':'Rally point submitted. Changes apply only after host execution.'):'Rally point not submitted. Select fewer buildings or wait for the previous order.';
      if(result.ok)enabled=false;
    }
    function unitAt(point,eligible=()=>true){
      let nearest=null,distance=Math.max(.8/viewport().zoom,viewport().width*8/680);
      for(const unit of view.units){
        if(!eligible(unit))continue;
        const d=Math.hypot(unit.x-point.x,unit.y-point.y);
        if(d<=distance&&(!nearest||d<distance)){nearest=unit;distance=d;}
      }
      return nearest;
    }
    function buildingAt(point,eligible=()=>true){
      return view.buildings.find(b=>selectable(b)&&eligible(b)&&
        point.x>=b.x&&point.x<b.x+b.size&&point.y>=b.y&&point.y<b.y+b.size);
    }
    function removeAtCursor(){
      if(!view||!cursor)return;
      const selectedAtPoint=entity=>selection.includes(entity.id);
      const entity=unitAt(cursor,selectedAtPoint)||buildingAt(cursor,selectedAtPoint);
      if(entity){
        setSelection(selection.filter(id=>id!==entity.id));
        description.textContent=selection.length?'Removed from selection. '+selection.length+' selected.':'Selection cleared.';
      }else description.textContent='Aim at a selected unit or building to remove it.';
    }
    function choose(point,add=false,controller=false,selectOnly=false) {
      if(findIndex>=0)return;
      if(groupWheel){closeGroup();cancelShortcut();cancelGesture();draw();return;}
      if(!controller)cancelShortcut();
      if(aGesture){aGesture=null;blockedA=true;}
      const previousTap=lastTap;lastTap=null;
      if(wheel||!view||!Number.isFinite(point.x)||!Number.isFinite(point.y)||
        point.x<0||point.y<0||point.x>=view.width||point.y>=view.height)return;
      cursor={x:point.x,y:point.y};
      if(overview){description.textContent=mapHint('Minimap cursor moved. Y focuses the battlefield; Right changes detail; Left changes display; B or RB closes.');draw();return;}
      const merchant=view.units.find(u=>u.id===selected);
      const tradeKind=merchant?.kind==='cart'?'market':merchant?.kind==='cog'?'dock':null;
      const tradeTarget=tradeKind&&selection.every(id=>view.units.some(u=>u.id===id&&u.kind===merchant.kind))&&
        tradeDepotAt(point,tradeKind);
      if(targetAction){
        if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
        const radius=Math.max(.8/viewport().zoom,viewport().width*8/680);
        const hostile=targetAction.type==='convert'||targetAction.type==='wall-cross';
        const candidates=hostile?(view.battlefield?.enemies||[]).filter(e=>e.hostile!==false&&
          (targetAction.type!=='wall-cross'||['wall','palisade'].includes(e.kind))):[...view.units,...view.buildings,...(view.battlefield?.allies||[])];
        const target=targetAction.type==='trade-route'?tradeTarget:candidates.find(e=>e.size?point.x>=e.x&&point.x<e.x+e.size&&point.y>=e.y&&point.y<e.y+e.size:Math.hypot(e.x-point.x,e.y-point.y)<=radius);
        const ground=groundTargetOrders.has(targetAction.type);
        if(!ground&&!target){description.textContent=targetAction.type==='trade-route'?mapHint('Choose a visible trade partner; B cancels.'):hostile?mapHint('Choose a visible hostile target; B cancels.'):mapHint('Choose a visible friendly target; B cancels.');draw();return;}
        if(['follow','guard'].includes(targetAction.type)&&selection.includes(target?.id)){description.textContent=mapHint('Choose a friendly target outside the selected group; B cancels.');draw();return;}
        const result=submit({type:targetAction.type,entities:selection.slice(),...(ground?{point:{...point}}:{target:target.id})});
        const march=targetAction.type==='march-waypoint';
        description.textContent=result.ok?(march?mapHint('March waypoint submitted. Add another after it executes, or press B to finish.'):
          targetAction.label+' submitted. The host rechecks the target, capacity and route.'):'Order not submitted. Wait for the previous order.';
        if(result.ok){enabled=false;if(!march)targetAction=null;}draw();return;
      }
      if(placement){
        if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
        const result=submit({type:'build',entities:selection.slice(),value:placement.value,point:buildPoint(point)});
        description.textContent=result.ok?placement.label+' submitted. Construction and payment wait for host execution.':'Construction not submitted. Wait for the previous order.';
        if(result.ok){enabled=false;if(!add)placement=null;}draw();return;
      }
      const radius=Math.max(.8/viewport().zoom,viewport().width*8/680);
      const nearest=unitAt(point),town=buildingAt(point);
      const sheep=!nearest&&!town&&resourceAt(point);
      if(!add&&sheep?.herdable&&!sheep.carcass&&sheep.herdTeam===view.team&&(selectOnly||!selected)){
        if(!selectOnly&&herdSelected===sheep.id){stop();return;}
        setSelection([]);herdSelected=sheep.id;
        description.textContent=mapHint('Sheep selected. A on empty land moves it; B deselects.','Sheep selected. Right-click empty land to move.');draw();return;
      }
      if(!selectOnly&&!add&&herdSelected&&!nearest&&!town){submitHerdMove(point);return;}
      if(selectOnly&&!nearest&&!town){if(!add)setSelection([]);draw();return;}
      if(!selectOnly&&!nearest&&!add&&tradeTarget){
        if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
        const result=submit({type:'trade-route',entities:selection.slice(),target:tradeTarget.id});
        description.textContent=result.ok?'Trade route submitted. The host checks the partner and route.':'Trade route not submitted.';
        if(result.ok)enabled=false;
        draw();return;
      }
      if(!selectOnly&&!nearest&&!add&&town?.kind==='dock'&&town.selectable&&selection.length&&
        selection.every(id=>view.units.some(u=>u.id===id&&u.kind==='fish'))){
        if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
        const result=submit({type:'garrison',entities:selection.slice(),target:town.id});
        description.textContent=result.ok?'Dock shelter submitted. The host checks space and routes.':'Dock shelter order not submitted.';
        if(result.ok)enabled=false;
        draw();return;
      }
      const carrier=!selectOnly&&!add&&selection.length===1&&view.units.find(u=>u.id===selected&&
        (u.kind==='mon'||u.kind==='missionary'||u.kind==='warpriest'&&typeof u.carryingRelic==='boolean'));
      const relic=carrier&&!carrier.carryingRelic&&(!nearest||nearest.id===carrier.id)&&view.battlefield?.relics?.find(r=>
        r.id&&!r.carried&&Math.hypot(r.x-point.x,r.y-point.y)<=.8);
      const relicHome=carrier?.carryingRelic&&!nearest&&town&&['monastery','fchurch'].includes(town.kind)?town:null;
      const relicTarget=relic||relicHome;
      if(relicTarget){
        if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
        const result=submit({type:'relic',entities:[carrier.id],target:relicTarget.id});
        description.textContent=result.ok?(relic?'Relic collection submitted.':'Relic deposit submitted.'):'Relic order not submitted.';
        if(result.ok)enabled=false;
        draw();return;
      }
      if(nearest){
        if(add&&view.buildings.some(b=>selection.includes(b.id))){description.textContent='Mixed building/unit selection is not available in this preview.';draw();return;}
        const at=controller&&!add?now():0;
        // The gesture is on the same unit, not two unrelated A selections.
        // This provisional window still needs comparison with physical Xbox.
        const double=controller&&!add&&previousTap&&previousTap.id===nearest.id&&previousTap.kind===nearest.kind&&at>=previousTap.at&&at-previousTap.at<=350;
        const ids=double?view.units.filter(u=>u.kind===nearest.kind&&onScreen(u)).map(u=>u.id):[nearest.id];
        setSelection(add?selection.concat(ids):ids);
        if(controller&&!add&&!double)lastTap={id:nearest.id,kind:nearest.kind,at};
        description.textContent=(nearest.kind==='mon'||nearest.kind==='missionary')&&selection.length===1?'Selected Monk · Faith '+Math.floor(nearest.faith??100)+'%. '+(nearest.carryingRelic?mapHint('A on an owned Monastery or Fortified Church deposits the relic.'):mapHint('A on a relic collects it. A on a hostile target requests conversion.')):nearest.kind==='warpriest'&&selection.length===1&&typeof nearest.carryingRelic==='boolean'?
          (nearest.carryingRelic?mapHint('Selected Warrior Priest. A on an owned Church deposits the relic.'):mapHint('Selected Warrior Priest. A on a relic collects it.')):selection.length>1?selection.length+mapHint(' units selected. A orders the group at the cursor; hold RT for commands; B deselects.'):
          'Selected '+nameOf(nearest)+mapHint('. Double A selects visible units of this type; LT+A adds another unit. A orders at the cursor; hold RT for commands; B deselects.');
      }
      else if(town){
        if(add&&selection.some(id=>id!==town.id)){description.textContent=mapHint('LT addition of town centres and mixed building/unit selection are not available in this preview. Use double A to select completed town centres.');draw();return;}
        const at=controller&&!add?now():0;
        const double=controller&&!add&&previousTap&&previousTap.id===town.id&&previousTap.kind===town.kind&&at>=previousTap.at&&at-previousTap.at<=350;
        setSelection(double?view.buildings.filter(b=>selectable(b)&&b.kind===town.kind&&onScreen(b)).map(b=>b.id):[town.id]);
        if(controller&&!add&&!double)lastTap={id:town.id,kind:town.kind,at};
        description.textContent=town.kind==='caravanserai'?'Caravanserai selected. Speeds up and heals allied Trade Carts within '+B.caravanserai.tradeAura.radius+' tiles.':view.battlefield?((selection.length>1?selection.length+' production buildings':town.label)+mapHint(' selected. Hold RT and choose training or research with the left stick. A or LT+X sets a rally point for production buildings. B deselects.')):selection.length>1?selection.length+mapHint(' town centres selected. Hold RT for balanced training (A: one; LT+A: five). A sets a rally point for the group. B deselects.'):
          mapHint('Town centre selected. Double A selects visible completed town centres. A sets a rally point. Hold RT for training (A: one; LT+A: five). B deselects.');
      }
      else if(add){description.textContent=mapHint('LT+A adds an owned unit at the cursor; it does not issue a move order.');}
      else if(selected&&enabled){
        if(view.buildings.some(b=>b.id===selected&&b.rallyable)){submitRally(point);draw();return;}
        const enemy=view.battlefield?.enemies.find(e=>e.hostile!==false&&(e.size?point.x>=e.x&&point.x<e.x+e.size&&point.y>=e.y&&point.y<e.y+e.size:Math.hypot(e.x-point.x,e.y-point.y)<=radius));
        const deposit=resourceAt(point);
        const gathering=deposit?.id&&(!deposit.farm&&!deposit.trap||deposit.owner===view.team)&&selection.every(id=>depositMatches(view.battlefield.gatherers[id],deposit));
        const conversion=enemy&&selection.every(id=>['mon','missionary'].includes(view.units.find(u=>u.id===id)?.kind));
        const attack=enemy&&selection.every(id=>view.battlefield.attackers.includes(id));
        const cutTree=!enemy&&deposit?.kind==='w'&&deposit.id&&selection.every(id=>view.battlefield.treeCutters.includes(id));
        const huntBoar=!enemy&&deposit?.huntKind==='boar'&&!deposit.carcass&&deposit.id&&selection.every(id=>view.units.some(u=>u.id===id&&['scout','winged','eagleScout','eagle','champi','camelscout','camel'].includes(u.kind)));
        if(enemy&&!attack&&!conversion){description.textContent='Selected units cannot attack this target.';draw();return;}
        if(isBuilding(selected)){description.textContent=mapHint('This building has no rally point. Hold RT for its available commands.');draw();return;}
        const result=submit(conversion?{type:'convert',entities:selection.slice(),target:enemy.id}:gathering?{type:'gather',entities:selection.slice(),target:deposit.id}:attack||cutTree||huntBoar?{type:'attack',entities:selection.slice(),target:cutTree||huntBoar?deposit.id:enemy.id}:{type:'move',entities:selection.slice(),point:{...point}});
        description.textContent=result.ok?(conversion?'Conversion submitted.':gathering?'Gathering submitted.':cutTree?'Tree cutting submitted.':huntBoar?'Boar lure submitted.':attack?'Attack submitted.':'Move submitted.')+' Changes apply only after host execution.':'Order not submitted. Select fewer units if the group is too large, or wait for the previous order.';
        if(result.ok)enabled=false;
      }else if(selected)description.textContent='Wait for the previous order to execute.';
      else description.textContent='Select one of your blue units or completed town centres first.';
      draw();
    }
    function selectBox(start,end,add){
      lastTap=null;
      if(add&&view.buildings.some(b=>selection.includes(b.id))){
        description.textContent='Mixed building/unit selection is not available in this preview.';draw();return;
      }
      const x0=Math.min(start.x,end.x),x1=Math.max(start.x,end.x),y0=Math.min(start.y,end.y),y1=Math.max(start.y,end.y);
      const ids=view.units.filter(u=>u.x>=x0&&u.x<=x1&&u.y>=y0&&u.y<=y1).map(u=>u.id);
      setSelection(add?selection.concat(ids):ids);
      description.textContent=selection.length?selection.length+mapHint(' units selected. Tap A orders the group; hold RT for commands; B deselects.'):'No owned units in the selection box.';
      draw();
    }
    function canStop() {
      if(!enabled||overview||groupWheel||!view)return false;
      if(herdSelected)return true;
      if(!selection.length)return false;
      return selection.every(id=>view.units.some(u=>u.id===id)) ||
        (selection.length===1&&view.buildings.some(b=>b.id===selected&&b.kind==='mule'&&b.complete));
    }
    function selectMilitaryCategory(category){
      const matches=view.units.filter(u=>u.category===category);
      if(!matches.length){description.textContent='No available '+category+' units.';draw();return;}
      const units=matches.slice(0,root.CK_SIM_SYNC.MAX_UNITS_PER_ORDER);
      setSelection(units.map(u=>u.id));
      focusEntity(units[0]);
      description.textContent=units.length+' '+category+' units selected'+(units.length<matches.length?' (order limit).':'.');
      draw();
    }
    function selectNext(direction,town=false,filter=()=>true) {
      cancelGesture();
      const choices=town?view?.buildings.filter(b=>b.kind==='tc'&&b.rallyable):view?.units.filter(filter);
      if(!choices?.length)return;
      const at=choices.findIndex(e=>e.id===selected);
      const next=choices[at<0?(direction<0?choices.length-1:0):(at+direction+choices.length)%choices.length];
      setSelection([next.id]);wheel=false;
      cursor={x:next.x+(town?next.size/2:0),y:next.y+(town?next.size/2:0)};
      cursor.x=Math.min(view.width-0.01,cursor.x);cursor.y=Math.min(view.height-0.01,cursor.y);
      description.textContent=town?mapHint('Town centre selected. A sets a rally point. Hold RT for training (A: one; LT+A: five). B deselects.'):
        'Selected '+nameOf(next)+' ('+(choices.indexOf(next)+1)+' of '+choices.length+mapHint('). A orders at the cursor. Hold RT for commands; B deselects.');
      followCursor();canvas.focus();draw();
    }
    for(const [button,direction,town] of [[previousButton,-1,false],[nextButton,1,false],[townButton,1,true]]){
      if(button){button.disabled=true;button.addEventListener('click',()=>selectNext(direction,town));}
    }
    function stop() {
      cancelGesture();
      if(!canStop())return;
      if(herdSelected){const result=submit({type:'herd-stop',entities:[],target:herdSelected});description.textContent=result.ok?'Sheep stop submitted.':'Sheep stop not submitted.';if(result.ok)enabled=false;draw();return;}
      const result=submit({type:'stop',entities:selection.slice()});
      const subject=selected?.[0]==='b'?'The Mule Cart stops':'Selected units stop';
      description.textContent=result.ok?'Stop submitted. '+subject+' after host execution.':'Stop not submitted. Wait for the previous order.';
      if(result.ok)enabled=false;
      draw();
    }
    function train(count=1) {
      cancelGesture();
      if(overview||groupWheel||!enabled||!view?.buildings.some(b=>b.id===selected&&b.rallyable))return;
      const result=submit({type:'train',entities:selection.slice(),value:'vil',...(count===5?{count:5}:{})});
      description.textContent=result.ok?(count===5?'Five-villager training batch submitted. Available resources, population and queue space limit how many are queued after host execution.':'Villager training submitted. Resources and queue change only after host execution.'):'Training not submitted. Wait for the previous order.';
      if(result.ok)enabled=false;
      draw();
    }
    if(stopButton){stopButton.disabled=true;stopButton.addEventListener('click',stop);}
    canvas.addEventListener('blur',()=>{resetDesktop();findIndex=-1;ltHeldLastFrame=false;navigationStickArmed=false;closeOverview();closeGroup();cancelShortcut();cancelGesture();targetAction=null;wheel=false;draw();});
    // Desktop input stays on the focused, team-relative map. Only options
    // already exposed by the projection can reach the normal order dispatcher.
    let desktopPage=null,mouseDown=null,lastGroup=-1,lastRecall=0;
    function resetDesktop(){
      desktopPage=null;mouseDown=null;lastGroup=-1;
    }
    function mousePoint(event){
      const bounds=canvas.getBoundingClientRect();
      if(!view||bounds.width<=0||bounds.height<=0)return null;
      const v=viewport(),x=(event.clientX-bounds.left)/bounds.width,y=(event.clientY-bounds.top)/bounds.height;
      return x>=0&&y>=0&&x<1&&y<1?{x:v.x+x*v.width,y:v.y+y*v.height}:null;
    }
    function desktopSelection(list,all){
      const index=list.findIndex(entity=>entity.id===selected);
      if(!list.length)return;
      const next=list[(index+1)%list.length];
      setSelection(all?list.map(entity=>entity.id):[next.id]);
      if(!all)focusEntity(next);
      draw();
    }
    function desktopCommand(key,shift){
      const building=view.buildings.find(b=>b.id===selected);
      const unit=view.units.find(u=>u.id===selected);
      if(!building&&!unit)return;
      const builders=view.battlefield&&selection.every(id=>view.battlefield.builders.includes(id));
      if(builders&&desktopPage){
        const entry=pcGrid.construction(view.battlefield.construction.flat(),desktopPage,key);
        desktopPage=null;
        if(entry)dispatchOption(entry,false);
        else description.textContent='Building unavailable.';
        return;
      }
      if(builders&&(key==='q'||key==='w')){
        desktopPage=key;
        description.textContent=key==='q'?'Economy • Q house, W mill, E mining camp, R lumber camp, T dock, A farm.':'Military • Q barracks, W range, E stable, R siege workshop, C castle.';
        return;
      }
      const list=options();
      const stance={a:'aggressive',s:'defensive',d:'stand-ground',f:'no-attack'}[key];
      let entry;
      if(building)entry=key==='g'?list.find(o=>o.type==='unload'):pcGrid.building(list,building.kind,key);
      else if(stance)entry=list.find(o=>o.type==='stance'&&o.value===stance);
      else if(unit.kind==='warChariot'&&(key==='q'||key==='w'))entry=list.find(o=>o.type==='chariot-mode'&&o.value===(key==='q'?'focus':'barrage'));
      else if(unit.kind==='treb'&&(key==='q'||key==='w'))entry=list.find(o=>o.type==='trebuchet-mode'&&o.value===(key==='q'?'unpack':'pack'));
      else{
        const type=builders&&key==='e'?'repair':(unit.kind==='mon'||unit.kind==='missionary')&&key==='q'?'convert':
          key==='t'&&list.some(o=>o.type==='attack-ground')?'attack-ground':pcGrid.unit[key];
        entry=list.find(o=>o.type===type);
      }
      if(entry)dispatchOption(entry,entry.type==='train'&&shift);
    }
    canvas.addEventListener('keydown',event=>{
      if(!view||event.altKey||event.metaKey||event.isComposing||typeof pcGrid==='undefined')return;
      const key=pcGrid.key(event);
      if(key==='escape'){
        if(!desktopPage&&!placement&&!targetAction&&!wheel&&!mouseDown)return;
        event.preventDefault();event.stopPropagation();
        if(placement||targetAction||wheel)control({1:true});
        resetDesktop();return;
      }
      if(overview||groupWheel||wheel||findIndex>=0)return;
      const delta={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
      if(delta){event.preventDefault();control({}, {},delta,.055);return}
      const digit=/^[0-9]$/.test(key);
      const kind=event.ctrlKey?pcGrid.jump[key]:key==='h'?'tc':null;
      if(event.ctrlKey&&!kind&&!digit)return;
      if(!kind&&!digit&&!pcGrid.rows.includes(key)&&!['.',',',' '].includes(key))return;
      event.preventDefault();
      if(event.repeat||placement||targetAction)return;
      if(!pcGrid.rows.includes(key)||kind)desktopPage=null;
      if(kind)desktopSelection(view.buildings.filter(b=>b.kind===kind&&selectable(b)),event.ctrlKey&&event.shiftKey);
      else if(key===' ')control({10:true});
      else if(key==='.'||key===',')desktopSelection(view.units.filter(u=>u.idle&&(key==='.'?u.kind==='vil':u.military)),event.shiftKey);
      else if(digit){
        const slot=(Number(key)+9)%10;
        if(!!event.ctrlKey!==!!event.shiftKey)groups[slot]=availableGroup(event.ctrlKey?selection:groups[slot].concat(selection));
        else{
          recallGroup(slot);
          const anchor=view.units.find(u=>u.id===selected)||view.buildings.find(b=>b.id===selected);
          if(anchor&&groups[slot].includes(selected)&&(event.ctrlKey||slot===lastGroup&&now()-lastRecall<400))focusEntity(anchor);
          lastGroup=slot;lastRecall=now();
        }
      }else desktopCommand(key,event.shiftKey);
      draw();
    });
    canvas.addEventListener('wheel',event=>{
      const point=mousePoint(event);
      if(!point||!event.deltaY||overview||wheel)return;
      event.preventDefault();cursor=point;control({}, {},[0,0,0,Math.sign(event.deltaY)],.1);
    },{passive:false});
    canvas.addEventListener('contextmenu',event=>event.preventDefault());
    canvas.addEventListener('pointerdown',event=>{
      const point=mousePoint(event);
      if(!point||!['mouse','pen'].includes(event.pointerType)||wheel||groupWheel||findIndex>=0)return;
      canvas.focus();mouseDown=null;
      if(event.button===2){
        if(desktopPage){desktopPage=null;return}
        if(placement||targetAction){control({1:true});return}
        if(herdSelected){submitHerdMove(point);return;}
        if(!selected)return;
        const building=view.buildings.find(b=>point.x>=b.x&&point.x<b.x+b.size&&point.y>=b.y&&point.y<b.y+b.size),unit=unitAt(point);
        if(selection.every(isBuilding)){if(enabled)submitRally(point);draw();return}
        if(event.shiftKey&&!building&&!unit){
          const march=options().find(o=>o.type==='march-waypoint');
          if(march&&!march.locked){dispatchOption(march,false);if(targetAction){choose(point);targetAction=null;}return}
        }
        if(building||unit){
          const target=building||unit;
          if(building&&['monastery','fchurch'].includes(building.kind)&&view.units.some(u=>u.id===selected&&u.carryingRelic)){choose(point);return}
          const list=options(),repair=list.find(o=>o.type==='repair');
          const health=view.battlefield?.health?.[target.id];
          const damaged=health&&health.hp<health.maxHp;
          const option=repair&&(building?.complete===false||damaged)?repair:list.find(o=>o.type==='garrison');
          if(option){dispatchOption(option,false);if(targetAction)choose(point)}
          return;
        }
        choose(point);return;
      }
      if(event.button!==0)return;
      desktopPage=null;
      mouseDown={start:point,id:event.pointerId,add:event.shiftKey,x:event.clientX,y:event.clientY};
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      if(!placement&&!targetAction&&!mouseDown)return;
      const point=mousePoint(event);
      if(!point)return;
      if(mouseDown)mouseDown.box=Math.hypot(event.clientX-mouseDown.x,event.clientY-mouseDown.y)>6;
      cursor=point;draw();
    });
    canvas.addEventListener('pointercancel',()=>{mouseDown=null});
    canvas.addEventListener('lostpointercapture',()=>{mouseDown=null});
    canvas.addEventListener('pointerup',event=>{
      if(!mouseDown||event.pointerId!==mouseDown.id)return;
      const drag=mouseDown,point=mousePoint(event);mouseDown=null;
      if(!point)return;
      if(placement||targetAction||overview){choose(point,drag.add);return}
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>6){selectBox(drag.start,point,drag.add);return}
      choose(point,drag.add,true,true);
    });
    // Preserve tap and assistive click support without replaying a mouse release.
    canvas.addEventListener('click',event=>{
      if(event.pointerType==='mouse'||event.pointerType==='pen')return;
      const point=mousePoint(event);
      if(point){canvas.focus();choose(point,event.shiftKey)}
    });
    function dispatchOption(entry,batch){
      if(view.battlefield&&entry){
        if(entry.locked){description.textContent=entry.locked;draw();return;}
        if(entry.type==='build'){previewConstruction(entry);blockedA=true;draw();return;}
        if(entry.targeted){
          if(!enabled){description.textContent='Wait for the previous order to execute.';draw();return;}
          const target=entry.type==='disembark'?'a visible shore':entry.type==='attack-ground'?'an impact point':
            groundTargetOrders.has(entry.type)?'a ground destination':entry.type==='convert'?'a visible hostile target':entry.type==='trade-route'?'a visible trade partner':'a friendly target';
          targetAction={type:entry.type,label:entry.label+(entry.collateral?' (friendly splash)':'')};placement=null;wheel=false;blockedA=true;
          description.textContent=entry.type==='march-waypoint'?mapHint('Release A, then press A to add each march waypoint. Press B to finish.'):
            entry.label+mapHint(': release A, then choose ')+target+mapHint(' with A. B cancels.')+(entry.collateral?' Friendly units can be damaged.':'');
          draw();return;
        }
        if(entry.type==='stop'){if(!batch)stop();}
        else if(enabled){
          const result=submit({type:entry.type,entities:['research','unload','market'].includes(entry.type)?[selected]:selection.slice(),...(entry.value===undefined?{}:{value:entry.value}),...(entry.type==='train'&&batch?{count:5}:{})});
          description.textContent=result.ok?entry.label+' submitted. Changes apply after host execution.':'Order not submitted. Wait for the previous order.';
          if(result.ok)enabled=false;
        }
      }else if(view.buildings.some(b=>b.id===selected&&b.rallyable))train(batch?5:1);else if(!batch)stop();
    }
    function control(buttons,held=buttons,axes=[0,0],dt=1/30) {
      if(desktopPage&&Object.values(buttons).some(Boolean))desktopPage=null;
      if(!held[0])blockedA=false;
      const findChord=ltHeldLastFrame&&held[6]&&buttons[7]&&held[7]&&!held[4]&&!held[5]&&!placement&&!targetAction;
      ltHeldLastFrame=!!held[6];
      const navigationAxis=Number.isFinite(axes[2])?axes[2]:0;
      const navigationFlick=navigationStickArmed&&Math.abs(navigationAxis)>.55;
      navigationStickArmed=!!held[6]&&Math.abs(navigationAxis)<.28;
      if(buttons[1]){
        if(findIndex>=0){findIndex=-1;cancelGesture();description.textContent='Find menu closed.';draw();return;}
        if(overview){closeOverview();cancelShortcut();cancelGesture();description.textContent='Expanded minimap closed.';draw();return;}
        if(groupWheel){closeGroup();cancelShortcut();cancelGesture();description.textContent='Control groups cancelled.';draw();return;}
        cancelShortcut();
        if(targetAction){
          const march=targetAction.type==='march-waypoint';targetAction=null;cancelGesture();
          description.textContent=march?'Finished adding march waypoints.':'Target command cancelled.';draw();return;
        }
        if(placement){placement=null;cancelGesture();description.textContent='Construction preview cancelled.';draw();return;}
        if(aGesture){cancelGesture();description.textContent='Selection gesture cancelled.';draw();return;}
        cancelGesture();
        if(wheel){wheel=false;description.textContent='Command menu closed.';draw();}
        else if(held[6]){if(!held[4]&&!held[5]&&!held[7]&&!held[3])removeAtCursor();draw();}
        else if(selected||herdSelected){setSelection([]);description.textContent='Selection cleared.';draw();}
        else leave();
        return;
      }
      if(Object.keys(buttons).some(key=>buttons[key]&&key!=='0'&&key!=='6'))cancelGesture();
      if(!view||!cursor)return;
      if(findIndex>=0){
        if(!held[6]||!held[7])findIndex=-1;
        else useFindMenu(buttons,axes);
        draw();return;
      }
      if(buttons[5]&&!held[4]&&!held[7]){
        if(overview)closeOverview();else{overviewOrigin={...cursor};overview=true;}closeGroup();wheel=false;placement=null;targetAction=null;cancelShortcut();cancelGesture();
        description.textContent=overview?mapHint('Expanded minimap. Left stick moves its cursor; Y focuses the battlefield; hold D-pad Down to clear waypoints; B or RB closes.'):'Expanded minimap closed.';
        draw();return;
      }
      if(overview){
        cancelShortcut();cancelGesture();
        const delta=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
        const axis=i=>Number.isFinite(axes[i])?Math.max(-1,Math.min(1,axes[i])):0;
        cursor.x=Math.max(0,Math.min(view.width-.01,cursor.x+axis(0)*view.width*.6*delta));
        cursor.y=Math.max(0,Math.min(view.height-.01,cursor.y+axis(1)*view.height*.6*delta));
        if(buttons[3]){focusView(cursor);description.textContent='Battlefield focused at minimap cursor.';}
        else{
          if(buttons[15])overviewDetail=(overviewDetail+1)%overviewDetails.length;
          if(buttons[14])overviewMode=(overviewMode+1)%overviewModes.length;
          if(buttons[15]||buttons[14])description.textContent='Minimap: '+overviewDetailLabels[overviewDetail]+' detail, '+overviewModeLabels[overviewMode]+' display.';
          updateWaypointReset(buttons[13],held[13],delta);
          if(buttons[12])signalFlare();
        }
        draw();return;
      }
      if(buttons[4]&&held[4]&&!held[5]&&!held[7]&&!placement&&!targetAction){
        cancelShortcut();cancelGesture();wheel=false;groupWheel={slot:-1,done:false};
      }
      if(groupWheel){
        cancelShortcut();cancelGesture();
        if(held[5]||held[7]){closeGroup();draw();return;}
        if(held[4]){
          const x=Number.isFinite(axes[0])?axes[0]:0,y=Number.isFinite(axes[1])?axes[1]:0;
          if(Math.hypot(x,y)>.45){const angle=(Math.atan2(y,x)+Math.PI/2+Math.PI*2)%(Math.PI*2);groupWheel.slot=Math.floor(angle/(Math.PI*2)*8+.5)%8;}
          if(buttons[3]&&groupWheel.slot>=0){
            const active=groupWheel,ids=availableGroup(groups[active.slot]);
            active.done=true;
            if(ids.length){
              setSelection(ids);groupWheel=active;
              const anchor=view.units.find(u=>u.id===ids[0])||view.buildings.find(b=>b.id===ids[0]);
              focusEntity(anchor);
              description.textContent='Focused group '+(active.slot+1)+'.';
            }else description.textContent='Group '+(active.slot+1)+' has no available members.';
          }
          if(buttons[2]&&groupWheel.slot>=0){
            const slot=groupWheel.slot;groups[slot]=availableGroup(selection);groupWheel.done=true;
            description.textContent='Group '+(slot+1)+' assigned ('+groups[slot].length+').';
          }
        }else{
          const group=groupWheel;closeGroup();
          if(!group.done&&group.slot>=0)recallGroup(group.slot);
        }
        draw();return;
      }
      if(!held[7])wheel=false;
      if(findChord){
        wheel=false;findIndex=0;findFocus=null;cancelShortcut();cancelGesture();
        description.textContent=mapHint('Find. Choose a category with the left stick. A selects; X focuses the next match.');
        useFindMenu({},axes);draw();return;
      }
      if(buttons[7]&&(selected||herdSelected)){wheel=true;wheelIndex=0;}
      if(wheel){
        cancelShortcut();cancelGesture();
        if(buttons[3]&&view.battlefield&&selection.every(id=>view.battlefield.builders.includes(id))){buildPage=1-buildPage;wheelIndex=0;}
        const items=options();
        if(view.battlefield&&items.length&&Math.hypot(axes[0]||0,axes[1]||0)>.45){
          const angle=(Math.atan2(axes[1],axes[0])+Math.PI/2+Math.PI*2)%(Math.PI*2);
          wheelIndex=Math.floor(angle/(Math.PI*2)*items.length+.5)%items.length;
        }
        if(buttons[0]&&held[7]){
          dispatchOption(items[wheelIndex],held[6]);
        }
        draw();return;
      }
      const shortcut=(yGesture||buttons[3])&&shortcutContext();
      const cycling=shortcut&&shortcut.type!=='formation'&&held[3]&&buttons[14];
      const shortcutConflict=held[0]||held[4]||held[5]||held[7]||placement||targetAction||
        Object.keys(buttons).some(key=>buttons[key]&&key!=='3'&&key!=='6'&&!(cycling&&key==='14'));
      if(shortcutConflict||!enabled||!shortcut)cancelShortcut();
      else if(buttons[3]&&held[3])yGesture={type:shortcut.type,key:shortcut.key,cycled:false};
      if(yGesture&&cycling){
        cycleShortcut(shortcut);yGesture.cycled=true;draw();return;
      }
      if(yGesture&&!held[3]){
        const valid=!yGesture.cycled&&yGesture.type===shortcut.type&&yGesture.key===shortcut.key;
        cancelShortcut();
        if(valid)executeShortcut(shortcut,held[6]);
        draw();return;
      }
      // These buttons retain their Xbox roles. Unsupported preview functions
      // are left unavailable rather than assigned unrelated shortcuts.
      if(held[4]||held[5]||held[7]||held[3]){cancelGesture();draw();return;}
      if(held[6]&&!placement&&!targetAction){
        if(buttons[2]){submitRally(cursor);draw();return;}
        const categoryButton=Object.keys(militaryCategories).find(button=>buttons[button]);
        if(categoryButton){selectMilitaryCategory(militaryCategories[categoryButton]);return;}
        if(buttons[11]){toggleNavigationWaypoint();draw();return;}
        if(navigationFlick){snapToNavigationWaypoint(Math.sign(navigationAxis));draw();return;}
      }
      if(!held[6]){
      if(buttons[12]){selectNext(1,false,u=>(u.kind==='vil'||u.kind==='fish')&&u.idle);return;}
      if(buttons[15]){selectNext(1,false,u=>u.kind==='mon'||u.kind==='missionary');return;}
      if(buttons[13]){selectNext(1,true);return;}
      if(buttons[14]){selectNext(1,false,u=>!['vil','fish','trn','king','mon','missionary','cart','cog'].includes(u.kind));return;}
      if(buttons[10]&&!placement&&!targetAction){
        const selectionAnchor=view.units.find(u=>u.id===selected)||view.buildings.find(b=>b.id===selected&&selectable(b));
        const anchor=selectionAnchor||view.buildings.find(b=>b.kind==='tc'&&selectable(b));
        if(anchor){
          focusEntity(anchor);
          description.textContent=selectionAnchor?'Camera snapped to selection.':'Camera snapped to your Town Centre.';
        }
        draw();return;
      }
      }
      const delta=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;
      const axis=i=>Number.isFinite(axes[i])?Math.max(-1,Math.min(1,axes[i])):0;
      if(!held[6]&&axis(3)){
        const previous=viewport(),rx=(cursor.x-previous.x)/previous.width,ry=(cursor.y-previous.y)/previous.height;
        camera.zoom=cameraZoomLevel(camera.zoom,axis(3),delta);
        camera.x=cursor.x+(.5-rx)*view.width/camera.zoom;camera.y=cursor.y+(.5-ry)*view.height/camera.zoom;
        clampCamera();
      }
      const dx=axis(0)*viewport().width*.6*delta,dy=axis(1)*viewport().height*.6*delta;
      camera.x+=dx;camera.y+=dy;clampCamera();
      cursor.x=Math.max(0,Math.min(view.width-.01,cursor.x+dx));
      cursor.y=Math.max(0,Math.min(view.height-.01,cursor.y+dy));
      followCursor();
      if((placement||targetAction?.type==='march-waypoint')&&buttons[0]&&!blockedA){choose(cursor,!!held[6],true);blockedA=true;return;}
      if(buttons[0]&&held[0]&&!blockedA&&!aGesture)aGesture={start:{...cursor},box:false};
      if(aGesture){
        // Reuse the solo gesture's provisional 14-pixel drag threshold.
        if(held[0]&&Math.hypot((cursor.x-aGesture.start.x)*680/viewport().width,(cursor.y-aGesture.start.y)*680/viewport().height)>14){aGesture.box=true;lastTap=null;}
        if(!held[0]){
          const gesture=aGesture;aGesture=null;
          if(gesture.box)selectBox(gesture.start,cursor,!!held[6]);else choose(gesture.start,!!held[6],true);
          return;
        }
      }
      draw();
    }
    return Object.freeze({refresh,control,choose,suspend:()=>{resetDesktop();findIndex=-1;ltHeldLastFrame=false;navigationStickArmed=false;closeOverview();closeGroup();cancelShortcut();wheel=false;placement=null;targetAction=null;cancelGesture();draw();},selected:()=>selected,selection:()=>selection.slice(),controlGroups:()=>groups.map(ids=>ids.slice()),viewport});
  }
  root.CK_UNIT_MAP=Object.freeze({project,create});
})(typeof window!=='undefined'?window:globalThis);

