const SCORE_LIMITS=[600,900,1200,1500,1800];
const setRows=()=>[{n:'Game mode',v:()=>['Standard','Deathmatch','Fast Economy (custom)'][gameMode],d:()=>['Normal economic start. Other start options below apply.','Imperial Age, 2000 of every resource, 6 knights, 8 archers and 2 rams per kingdom. Overrides starting resources and age.','Custom Crown & Kingdoms preset: 500 of every resource and 5 extra villagers per kingdom. Not an AoE2 DE Xbox mode. Overrides starting resources.'][gameMode],l:()=>{gameMode=(gameMode+2)%3},r:()=>{gameMode=(gameMode+1)%3}},{n:'Kingdoms',v:()=>({2:'Two (you + 1 AI)',3:'Three (you + 2 AI)',4:'Four (you + 3 AI)'})[kingdoms],d:()=>`Fight ${kingdoms-1} rival kingdom${kingdoms===2?'':'s'}.`,l:()=>{kingdoms=kingdoms===2?4:kingdoms-1},r:()=>{kingdoms=kingdoms===4?2:kingdoms+1}},{n:'Civilization',v:()=>CIV[civ].n,d:()=>CIV[civ].d,a:()=>openCivilizations(false),l:()=>cycleCivilization(false,-1),r:()=>cycleCivilization(false,1)},
{n:'Enemy civilization',v:()=>aiCiv<0?'Random':CIV[aiCiv].n,d:()=>aiCiv<0?'The first rival gets a random civilization; other rivals are randomized too.':'The first rival uses this civilization; other rivals are randomized.',a:()=>openCivilizations(true),l:()=>cycleCivilization(true,-1),r:()=>cycleCivilization(true,1)},
{n:'Map type',v:()=>MT[mt].n,l:()=>{mt=(mt+MT.length-1)%MT.length;mapLayout=0;seedOv=null},r:()=>{mt=(mt+1)%MT.length;mapLayout=0;seedOv=null}},
{n:'Map layout',v:()=>['Random map','Crownlands (fixed)','Twin Rivers (fixed)','Ironwood (fixed)','Island Reach (fixed)','Black Forest (fixed)','Frozen North (fixed)','Gold Rush (fixed)','Highland Pass (fixed)','Desert Oasis (fixed)','Mediterranean Fleet (fixed)','Golden Coast (fixed)',"King's Causeway (fixed)",'Broken Isles (fixed)'][mapLayout],d:()=>['Generate a fresh layout each match.','Repeatable open-land map for learning and fair rematches.','Repeatable river-crossing layout.','Repeatable forest-heavy layout.','Repeatable coastal/island-style layout.','Repeatable dense-forest battlefield with narrow routes.','Repeatable cold-region map with heavy terrain and woodland.','Repeatable resource-rich map with extra gold emphasis.','Repeatable rugged highland map with constrained approaches.','Repeatable dry map with oasis-style resource placement.','Repeatable Mediterranean terrain and sea-access seed for naval matches.','Repeatable Gold Rush terrain and resource seed with coastal-map variation.','Repeatable diagonal strait with three broad, navigable shallows for land armies.','Repeatable coastal seed for mixed naval and land battles.'][mapLayout],l:()=>{mapLayout=(mapLayout+13)%14;applyMapLayout()},r:()=>{mapLayout=(mapLayout+1)%14;applyMapLayout()}},
{n:'Starting age',v:()=>civilizationRuleset(civ)!=='medieval'?rulesetAgeName(civ,startAge):['Dark Age','Feudal Age','Castle Age','Imperial Age'][startAge],d:()=>['Begin with the basic economy.','Start with Feudal Age technology access.','Start with Castle Age technology access.','Start with Imperial Age technology access.'][startAge],l:()=>{startAge=(startAge+3)%4},r:()=>{startAge=(startAge+1)%4}},
{n:'Starting resources',v:()=>['Standard','Low (100 each)','Medium (500 each)','High (1000 each)','Very High (2000 each)','Ultra High (10000 each)'][startRes],d:()=>startRes===0?(isRomeCivilization(civ)?'Antiquity standard start: 200 food and 200 wood, no gold or stone.':'Standard start: 200 food, 200 wood, 100 gold and 100 stone.'):'Every kingdom starts with '+[0,100,500,1000,2000,10000][startRes]+' of food, wood, gold and stone. Deathmatch and Fast Economy override this setting.',l:()=>{startRes=(startRes+5)%6},r:()=>{startRes=(startRes+1)%6}},
{n:'Starting villagers',v:()=>['3 (classic)','5 (current default)','10 (fast start)','15 (expanded start)'][startVillagers],d:()=>`Each kingdom begins with ${[3,5,10,15][startVillagers]} villagers and a Town Centre. Campaign starts are unaffected.`,l:()=>{startVillagers=(startVillagers+3)%4},r:()=>{startVillagers=(startVillagers+1)%4}},
{n:'Starting army (custom presets)',v:()=>['Standard (no extras)','Scout patrol (+2)','Field force (3 infantry, 2 archers)','Siege force (4 infantry, 4 archers, 1 ram)'][startArmy],d:()=>['No extra troops beyond the game mode’s opening force. Standard games include a faction scout.','Custom preset, not a standard AoE2 DE Xbox starting-army option. Adds two scouts to every kingdom.','Custom preset, not a standard AoE2 DE Xbox starting-army option. Adds three infantry and two archers to every kingdom.','Custom preset, not a standard AoE2 DE Xbox starting-army option. Adds four infantry, four archers and one ram to every kingdom.'][startArmy],l:()=>{startArmy=(startArmy+3)%4},r:()=>{startArmy=(startArmy+1)%4}},
{n:'Population limit',v:()=>popLimit,d:()=>`Maximum population allowed: ${popLimit}. Houses still increase your current capacity.`,l:()=>{const a=[50,100,150,200,250,300,400,500];popLimit=a[(a.indexOf(popLimit)+a.length-1)%a.length]},r:()=>{const a=[50,100,150,200,250,300,400,500];popLimit=a[(a.indexOf(popLimit)+1)%a.length]}},
{n:'Map size',v:()=>['Small 72','Medium 96','Large 128','Huge 176'][msz],l:()=>{msz=(msz+3)%4},r:()=>{msz=(msz+1)%4}},
{n:'Difficulty',v:()=>difficultyName(diff),d:()=>['Gentle economy and long recovery windows.','Smaller armies and relaxed attack timing.','Balanced economy and attack decisions.','Faster economy and coordinated assaults.','Strong economy and frequent, larger attacks.','Fast decisions, persistent pressure. No resource cheats.'][diff],l:()=>{diff=(diff+5)%6},r:()=>{diff=(diff+1)%6}},
{n:'Victory',v:()=>['Destroy Town Centre','Wonder (5 min)','Relics (4 min)','Regicide','Score at time limit','King of the Hill','Sudden Death'][vm],d:()=>['The enemy Town Centre.','Build a Wonder and hold it for 5 minutes.','Hold every relic in your Monasteries for 4 minutes.','Keep your King alive and kill theirs.','Highest kingdom score when the selected time limit expires wins. Score = resources + surviving army/buildings + age + technologies + stored relics.','Control the central hill continuously for 5 minutes. Military units capture it; simultaneous hostile presence contests it.','Protect your starting Town Centre. If it falls, your kingdom is eliminated; no additional Town Centres can be built.'][vm],l:()=>{vm=(vm+6)%7},r:()=>{vm=(vm+1)%7}},
{n:'Score time limit',v:()=>Math.round(scoreLimit/60)+' minutes',d:()=> 'Used only with Score at time limit. The game ends after '+Math.round(scoreLimit/60)+' game-minutes; highest score wins.',l:()=>{const i=SCORE_LIMITS.indexOf(scoreLimit);scoreLimit=SCORE_LIMITS[(i+SCORE_LIMITS.length-1)%SCORE_LIMITS.length]},r:()=>{const i=SCORE_LIMITS.indexOf(scoreLimit);scoreLimit=SCORE_LIMITS[(i+1)%SCORE_LIMITS.length]}},
{n:'AI personality',v:()=>AIPN[aip],d:()=>AIPD[aip],l:()=>{aip=(aip+6)%7},r:()=>{aip=(aip+1)%7}},{n:'Start game',a:()=>{cmp=null;start()}},{n:'Back',a:()=>{mode='title'}}];
const optsItems=()=>pmItems().filter(i=>!['Resume','Objectives','Technology Tree','Controls','Save game','Load game','Restart match','Main menu','Remap buttons'].includes(i.n)).concat([{n:'Remap buttons',a:()=>{rbk='opts';mode='remap';ri=0;rw=0}},{n:'Back',a:()=>{mode='title'}}]);
function titleCtl(){const n=CK_TITLE_OPTIONS.length;if(E[12])ti=(ti+n-1)%n;if(E[13])ti=(ti+1)%n;
if(E[0]){if(ti===0){if(PRF){({civ,msz,mt,mapLayout,diff,aip,vm,scoreLimit}=PRF);PRF=null}si=0;openCivilizations(false)}else if(ti===1){mode='camp';ci=0}else if(ti===2){if(hs)openSlots('load','title')}else if(ti===3){mode='opts';oi=0}else if(ti===4){openControls()}else if(ti===5){mode='info';inf='a';infoPage=0}else if(ti===6){if(typeof civilizationRuleset==='function'&&civilizationRuleset(civ)!=='medieval'){note('Ancient previews are solo-only. Choose a medieval faction for multiplayer.');return}if(window.CK_NET)window.CK_NET.openLobby();else mode='title'}else if(ti===7)loadSeriesSLargeBattleSave()}}
function setupCtl(){const it=setRows(),n=it.length;if(!n){mode='title';return}if(!Number.isInteger(si)||si<0||si>=n)si=0;if(E[12])si=(si+n-1)%n;if(E[13])si=(si+1)%n;const r=it[si];if(E[14]&&r.l){r.l();sset()}if(E[15]&&r.r){r.r();sset()}if(E[0]&&r.a){if(!r.v)sset();r.a()}if(E[1]||E[9])mode='title'}
function optsCtl(){const it=optsItems(),n=it.length;if(!n){mode='title';return}if(!Number.isInteger(oi)||oi<0||oi>=n)oi=0;if(E[12])oi=(oi+n-1)%n;if(E[13])oi=(oi+1)%n;const r=it[oi];if(E[14]&&r.l){r.l();sset()}if(E[15]&&r.r){r.r();sset()}if(E[0]&&r.a){r.a();sset()}if(E[1]||E[9])mode='title'}

// Keep a candidate private until the player confirms. World generation assigns
// distinct kingdoms, so exclude the player's pick from the first rival's list.
let civilizationPicker=null;
function chooseCivilization(enemy,id){
 if(enemy)aiCiv=id;
 else{
  if(typeof isRomeCivilization==='function'&&isRomeCivilization(id)&&!isRomeCivilization(civ)&&startVillagers===1)startVillagers=0;
  civ=id;
  if(aiCiv===civ||aiCiv>=0&&!sameCivilizationRuleset(aiCiv,civ))aiCiv=-1;
 }
}
function cycleCivilization(enemy,direction){
 if(!enemy)return chooseCivilization(false,(civ+CIV.length+direction)%CIV.length);
 const ids=[-1,...civilizationMatchPool(civ).filter(id=>id!==civ)],at=ids.indexOf(aiCiv);
 chooseCivilization(true,ids[(Math.max(0,at)+direction+ids.length)%ids.length]);
}
function openCivilizations(enemy){
 const ids=CIV.map((_,id)=>id).filter(id=>!enemy||id!==civ&&sameCivilizationRuleset(id,civ))
  .sort((a,b)=>CIV[a].n.localeCompare(CIV[b].n,'en'));
 if(enemy)ids.unshift(-1);
 const index=Math.max(0,ids.indexOf(enemy?aiCiv:civ));
 civilizationPicker={enemy,ids,index,from:mode,tree:null};
 mode='civilizations';
}
function civilizationCtl(){
 const picker=civilizationPicker;
 if(E[1]||E[9]){
  mode=picker.from;civilizationPicker=null;return;
 }
 const {ids,index,enemy}=picker,id=ids[index];
 if(E[2]&&id>=0){
  picker.tree=civilizationPreview(id);
  tsc=picker.tree.buildings.findIndex(b=>b.id==='castle')+1;
  treeSlot=picker.tree.buildings[tsc-1].units.findIndex(u=>u.id===CIV[id].uu)+1;
  mode='tree';return;
 }
 if(E[0]){
  chooseCivilization(enemy,id);
  sset();civilizationPicker=null;mode='setup';return;
 }
 const n=ids.length;
 if(E[14]||E[15])picker.index=(index+(E[15]?1:-1)+n)%n;
 if(E[12]||E[13]){
  const {cols}=civilizationLayout(CW,CH,index,n);
  const column=index%cols;
  if(E[12])picker.index=index>=cols?index-cols:column+Math.floor((n-1-column)/cols)*cols;
  else picker.index=index+cols<n?index+cols:column;
 }
}

// Desktop menu navigation uses the existing controller dispatch. These edges
// last for one action only and never become live gameplay presses or releases.
function menuPress(button){
 const previous=E;
 try{
  E=[];E[button]=true;
  ctl(0);
 }finally{E=previous}
}
function menuKey(event){
 if(event.ctrlKey||event.metaKey||event.altKey||
  !['title','setup','civilizations','tree','info','opts','camp','brief','slots','pause','obj','end'].includes(mode))return;
 if(mode==='info'&&inf==='c'&&event.key==='Tab'){
  if(!event.repeat){desktopInput.activate();menuPress(event.shiftKey?4:5)}
  return;
 }
 const key=event.key,button={ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15,Enter:0,Escape:1,x:2,X:2}[key];
 if(!Number.isInteger(button)||(event.repeat&&button<12)||(button===2&&mode!=='civilizations'))return;
 desktopInput.activate();
 menuPress(button);
}
function pointMenu(event){
 if(event.button!==0||event.target!==cv||mode==='play'||mode==='multiplayer')return;
 const reconnect=mode==='pause'&&!pad&&!desktopInput.active;
 desktopInput.activate();
 if(reconnect)return;
 const rect=cv.getBoundingClientRect();
 const x=(event.clientX-rect.left)*CW/rect.width,y=(event.clientY-rect.top)*CH/rect.height;
 if(mode==='title'){
  const l=titleLayout(CW,CH,ti),row=Math.floor((y-l.top)/l.rh);
  if(x>=l.x&&x<=l.x+l.w&&row>=0&&row<l.visible){ti=l.start+row;menuPress(0)}
 }else if(mode==='pause'){
  const items=pmItems(),l=pauseLayout(items.length);
  const row=Math.floor((y-l.y0-61)/l.rh);
  if(x<l.x||x>l.x+l.w||row<0||row>=l.V)return;
  pm=l.off+row;
  menuPress(items[pm].a?0:x<l.x+l.w*.75?14:15);
 }else if(['setup','opts','camp','slots'].includes(mode)){
  const items=mode==='setup'?setRows():mode==='opts'?optsItems():mode==='camp'?campItems():slotItems();
  const index=mode==='setup'?si:mode==='opts'?oi:ci,l=menuListLayout(items.length,index,CW,CH);
  const row=Math.floor((y-l.y-72)/l.rh);
  if(x<l.x||x>l.x+l.w||row<0||row>=l.visible)return;
  const selected=l.start+row;
  if(mode==='setup')si=selected;
  else if(mode==='opts')oi=selected;
  else{ci=selected;menuPress(0);return}
  const item=items[selected],col=menuValueColumns(l.w);
  if(item.a&&(!item.v||x<l.x+col.left-15||Math.abs(x-l.x-col.center)<col.valueWidth/2))menuPress(0);
  else if(item.v)menuPress(x<l.x+col.center?14:15);
 }else if(mode==='info'&&inf==='c'){
  const hit=guideTargets.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h);
  if(hit)hit.action();
 }else if(['info','brief','obj','end'].includes(mode)){
  menuPress(0);
 }else if(mode==='civilizations'||mode==='tree'){
  const target=menuTargets.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h);
  if(target)target.action();
 }
}
