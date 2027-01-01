const tcOf=t=>S.bs.find(b=>b.t===t&&b.k==='tc'&&b.hp>0),cb=(k,t=0)=>S.bs.filter(b=>b.t===t&&b.k===k&&b.done&&b.hp>0).length,cu=(k,t=0)=>S.us.filter(u=>u&&u.hp>0&&u.t===t&&(!k||u.k===k)).length,cmil=t=>S.us.filter(u=>u&&u.hp>0&&u.t===t&&U[u.k]&&u.k!=='vil'&&u.k!=='mon'&&u.k!=='missionary'&&u.k!=='king'&&u.k!=='cart'&&U[u.k].dmg>0&&!U[u.k].sh).length,aliveUnits=(t,k)=>S.us.filter(u=>u&&Number.isInteger(u.t)&&u.t===t&&u.hp>0&&U[u.k]&&(!k||u.k===k));
// The normal production spawn is restricted to the Town Centre perimeter.
// Campaigns deliberately start with bigger armies; place overflow soldiers in
// nearby *reachable* open cells instead of silently dropping the final troops.
function campaignOverflowSpawn(tc){
 const anchor=S.us.find(u=>u&&u.t===tc.t&&u.k==='vil'&&u.hp>0&&!u.ld);
 const cx=tc.x+(tc.s>>1),cy=tc.y+(tc.s>>1);
 for(let radius=tc.s+1;radius<=11;radius++)
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
   const x=cx+dx,y=cy+dy;
   if(x<1||y<1||x>=W-1||y>=H-1)continue;
   const cell=y*W+x;
   if(S.g[cell]||S.wt[cell]===1||S.nd[cell])continue;
   if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.floor(u.x)===x&&Math.floor(u.y)===y))continue;
   if(anchor&&!path(anchor,gp(x+.5,y+.5,.75)))continue;
   return [x+.5,y+.5];
  }
 return null;
}
const grp=(t,k,n)=>{const tc=tcOf(t);
 if(!tc||!U[k])return;
 const naval=U[k].sh?raidShipPositions(tc,n,t):null;
 for(let i=0;i<n;i++){
  // Every campaign army, including defenders, keeps its declared roster.
  // Ordinary production and skirmish groups retain their perimeter limit.
  const p=naval?naval[i]:(spawnPos(tc)||(cmp?campaignOverflowSpawn(tc):null));
  if(!p)break;
  addU(t,k,p[0],p[1]);
 }
};
// Ship paths treat resources as obstacles and forbid diagonal corner cutting.
// Rebuild this small placement-only graph on demand so harvested fish and changed
// map cells never leave stale connectivity in a save or simulation entity.
function campaignWaterRegions(){
 const labels=new Int32Array(W*H).fill(-1),sizes=[],queue=new Int32Array(W*H);
 let largest=-1;
 const water=i=>!!S.wt[i]&&!S.nd[i];
 for(let start=0;start<W*H;start++){
  if(labels[start]>=0||!water(start))continue;
  const id=sizes.length;let head=0,tail=1,deep=0;queue[0]=start;labels[start]=id;
  while(head<tail){
   const i=queue[head++],x=i%W,y=i/W|0;if(S.wt[i]===1)deep++;
   for(const[dx,dy]of D8){
    const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;
    const next=ny*W+nx;if(labels[next]>=0||!water(next))continue;
    if(dx&&dy&&(!water(y*W+nx)||!water(ny*W+x)))continue;
    labels[next]=id;queue[tail++]=next;
   }
  }
  sizes.push(tail);
  if(deep&&(largest<0||tail>sizes[largest]))largest=id;
 }
 return {labels,sizes,largest};
}
function campaignDockAccess(x,y,size,regions,minimum=1){
 if(regions.largest<0)return false;
 let count=0;
 for(let dy=-1;dy<=size;dy++)for(let dx=-1;dx<=size;dx++){
  if(dx>=0&&dx<size&&dy>=0&&dy<size)continue;
  const nx=x+dx,ny=y+dy;
  if(nx>=0&&ny>=0&&nx<W&&ny<H&&regions.labels[ny*W+nx]===regions.largest&&++count>=minimum)return true;
 }
 return false;
}
function put(t,k,cx,cy){
 if(k==='dock'){
  const water=campaignWaterRegions(),sites=[];
  for(let y=1;y<H-B[k].s;y++)for(let x=1;x<W-B[k].s;x++){
   if(okPlace(t,k,x,y)&&campaignDockAccess(x,y,B[k].s,water))sites.push({x,y,d:(x-cx)**2+(y-cy)**2,wide:campaignDockAccess(x,y,B[k].s,water,4)});
  }
  sites.sort((a,b)=>Number(b.wide)-Number(a.wide)||a.d-b.d);
  const site=sites[0];return site?addB(t,k,site.x,site.y,true):null;
 }
 for(let r=0;r<16;r++)for(let a=0;a<12;a++){
  const x=Math.round(cx+Math.cos(a*.52)*r),y=Math.round(cy+Math.sin(a*.52)*r);
  if(x>1&&y>1&&x<W-4&&y<H-4&&okPlace(t,k,x,y))return addB(t,k,x,y,true);
 }
 return null;
}

function raidShipPositions(e,count,t=1){
 if(!e||!Number.isInteger(count)||count<=0||!Number.isInteger(t)||!S||!Number.isInteger(W)||!Number.isInteger(H))return [];
 const regions=campaignWaterRegions();if(regions.largest<0)return [];
 const docks=S.bs.filter(b=>b.t===t&&b.k==='dock'&&b.hp>0),anchors=docks.length?docks:[e],spots=[],occupied=new Set();
 for(const u of S.us)if(u&&u.hp>0&&!u.ld&&U[u.k]?.sh&&Number.isFinite(u.x)&&Number.isFinite(u.y))occupied.add((u.y|0)*W+(u.x|0));
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const i=y*W+x;if(S.wt[i]!==1||S.nd[i]||occupied.has(i)||regions.labels[i]!==regions.largest)continue;
  let d=Infinity;for(const a of anchors)d=Math.min(d,Math.hypot(x+.5-(a.x+a.s/2),y+.5-(a.y+a.s/2)));
  if(Number.isFinite(d))spots.push({x,y,d});
 }
 spots.sort((a,b)=>a.d-b.d);
 return spots.slice(0,count).map(p=>[p.x+.5,p.y+.5])
}

// Late Blackwood reinforcements emerge on the hostile side of the actual
// ford. Choose ordinary traversable cells with a real route to the player's
// forward structures; impenetrable forest and completed walls stay solid.
function campaignBlackwoodRoadSpawn(tower){
 if(cmp?.i!==15||!tower)return null;
 const fort=campaignBlackwoodBridgeFortifications(),ford=fort.ford,enemy=tcOf(1);
 if(!ford||!enemy)return null;
 const dx=enemy.x+enemy.s*.5-ford[0],dy=enemy.y+enemy.s*.5-ford[1],length=Math.hypot(dx,dy);
 if(length<8)return null;
 const ux=dx/length,uy=dy/length;
 const targets=[tower,...fort.walls,...fort.towers].filter(t=>t&&t.hp>0);
 for(const forward of [10,8,12,6,14,16,4])
  for(const lateral of [0,2,-2,4,-4,6,-6,8,-8,10,-10]){
   const x=Math.floor(ford[0]+ux*forward-uy*lateral),y=Math.floor(ford[1]+uy*forward+ux*lateral);
   if(x<2||y<2||x>=W-2||y>=H-2)continue;
   const cell=y*W+x;
   if(S.wt[cell]===1||S.g[cell]&&S.gt[cell]!==2||S.nd[cell])continue;
   if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<1.7))continue;
   const probe={x:x+.5,y:y+.5,t:1,sh:0};
   if(targets.some(t=>path(probe,goalNear(t,2))))return [x+.5,y+.5];
  }
 return null;
}
function raid(n,ks,msg,priority){const e=tcOf(1);if(!e||!Number.isInteger(n)||n<=0||!Array.isArray(ks)||!ks.length)return;const tg=(priority&&priority.t===0&&priority.hp>0?priority:null)||S.bs.filter(b=>b.t===0&&b.hp>0&&['lumber','mine','mill','house','market','dock'].includes(b.k)).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0]||tcOf(0);if(!tg)return;let ships=0,land=0;const navalSpawns=ks.some(k=>U[k]?.sh)?raidShipPositions(e,n):[];for(let i=0;i<n;i++){const k=ks[i%ks.length],ship=!!(U[k]&&U[k].sh),p=ship?navalSpawns[ships]:(priority&&cmp?.i===15?campaignBlackwoodRoadSpawn(priority):null)||spawnPos(e)||(([21,24,25,26].includes(cmp?.i)||cmp?.i>=28)?campaignOverflowSpawn(e):null);if(!p||!U[k])continue;const u=addU(1,k,p[0],p[1]);if(!u)continue;if(ship){ships++;const navalTargets=[...S.us.filter(q=>q.hp>0&&!q.ld&&q.t===0&&U[q.k]?.sh),...S.bs.filter(q=>q.hp>0&&q.t===0&&q.k==='dock')].sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y));for(const enemy of navalTargets.slice(0,8)){if(path(u,goalNear(enemy,Math.max(1,U[k].rng||1)))){u.o='a';u.tg=enemy;u.p=[];break}}}else{land++;let target=null;const bridge=priority&&cmp?.i===15?campaignBlackwoodBridgeFortifications():null;const choices=[tg,...(bridge?[...bridge.walls,...bridge.towers]:[]),...S.bs.filter(b=>b.t===0&&b.hp>0&&b!==tg)].slice(0,16);for(const candidate of choices)if(path(u,goalNear(candidate,2))){target=candidate;break}if(target){u.o='a';u.tg=target;u.p=[]}}}if(msg&&(land||ships))note(msg)}

function campaignReliefColumn(){
 const home=tcOf(0);if(!home||S.over)return 0;
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',3);grp(0,'skirm',2);
 const arrived=S.us.filter(u=>u.t===0&&u.hp>0&&!old.has(u.netId));
 for(const u of arrived){u.o='G';u.tg=home;u.p=[];u.rp=0}
 if(arrived.length)note('Royal relief has reached the ford! Spearmen and Skirmishers guard your Town Centre.');
 return arrived.length;
}
function campaignStraitPilgrimGuard(){
 const sanctuary=S.bs.find(b=>b&&b.t===0&&b.k==='monastery'&&b.done&&b.hp>0),home=tcOf(0);
 if(!sanctuary||!home||S.over)return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',4);grp(0,'skirm',4);grp(0,'ram',2);
 const pilgrims=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!before.has(u.netId));
 const fort=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0)||tcOf(1);
 for(const u of pilgrims){
  if(u.k==='ram'&&fort){u.o='a';u.tg=fort;u.guardTarget=null;u.p=[];u.rp=0}
  else {u.o='G';u.tg=sanctuary;u.guardTarget=null;u.p=[];u.rp=0}
 }
 if(pilgrims.length)note('Two recovered relics rally the Pilgrim Guard! Eight defenders guard your Monastery while two allied Battering Rams march on the enemy fortress.');
 return pilgrims.length;
}
function campaignTidewatchReserve(){
 const home=tcOf(0);if(!home||S.over)return 0;
 const previous=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',3);grp(0,'xbow',3);
 const reserve=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!previous.has(u.netId));
 for(const u of reserve){u.o='G';u.tg=home;u.guardTarget=null;u.p=[];u.rp=0}
 if(reserve.length)note('Tidewatch Castle has fallen! The royal reserve joins your Town Centre defence. Press on to defeat the enemy capital.');
 return reserve.length;
}

/* Tidewatch's breached outer Castle becomes an entry point for royal siege
 * reinforcements. These are normal player units with normal projectiles/HP,
 * and an enemy Town Centre must still be destroyed to finish the mission.
 * The captured staging area is reached over traversable land, never by
 * writing terrain or teleporting an enemy building's health to zero. */
function campaignTidewatchSiegeBreachReady(){
 const castle=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0);
 return !!cmp?.d?.castle||!!(castle&&castle.hp<=B.castle.hp*.75);
}
function campaignTidewatchBreachColumn(){
 const home=tcOf(0),enemy=tcOf(1);
 if(!home||!enemy||S.over)return 0;
 const anchor={t:0,x:enemy.x-16,y:enemy.y+8,s:B.castle.s},created=[],guns=[];
 // The enemy field army can overwhelm unsupported artillery within seconds.
 // A limited, one-time allied landing includes its own infantry escort.
 for(const kind of ['treb','treb','knight','knight','spear','spear','spear','spear','xbow','xbow','xbow','xbow']){
  let spot=campaignOverflowSpawn(anchor);
  if(spot&&S.bs.some(b=>b&&b.hp>0&&spot[0]>=b.x-1&&spot[0]<=b.x+b.s+1&&spot[1]>=b.y-1&&spot[1]<=b.y+b.s+1))spot=null;
  spot=spot||spawnPos(home)||campaignOverflowSpawn(home);
  if(!spot)continue;
  const u=addU(0,kind,spot[0],spot[1]);
  if(!u)continue;
  if(kind==='treb'){
   const route=path(u,goalNear(enemy,Math.max(1,U[kind].rng-.4)));
   if(route){u.o='a';u.tg=enemy;u.p=[];u.rp=0}
   else{u.o='G';u.tg=home;u.p=[];u.rp=0}
   guns.push(u);
  }else{
   const gun=guns.slice().sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0];
   u.o='G';u.tg=gun||home;u.guardTarget=null;u.p=[];u.rp=0;
  }
  created.push(u);
 }
 if(created.length)note('Tidewatch Castle walls are breached! Royal Trebuchets arrive behind the front line with Knights, Spearmen and Crossbowmen on Guard. Keep the assault moving.');
 return created.length;
}
// Completing the paid harbour establishes a one-time allied coast patrol.
// The Fire Ship uses navigable water and never satisfies the War Galley goal.
function campaignCoastHarbourPatrol(){
 // Isolated objective tests do not initialise map coordinates or water grids.
 if(typeof W!=='number'||typeof H!=='number'||!S?.wt||!S?.nd)return 0;
 const dock=S.bs.find(b=>b&&b.t===0&&b.k==='dock'&&b.done&&b.hp>0);
 if(!dock||S.over)return 0;
 const spot=raidShipPositions(dock,1,0)[0];if(!spot)return 0;
 const ship=addU(0,'fire',spot[0],spot[1]);if(!ship)return 0;
 const foe=aliveUnits(1,'gal').sort((a,b)=>Math.hypot(a.x-ship.x,a.y-ship.y)-Math.hypot(b.x-ship.x,b.y-ship.y))[0]||
  S.bs.find(b=>b&&b.t===1&&b.k==='dock'&&b.hp>0);
 if(foe&&path(ship,goalNear(foe,Math.max(1,U.fire.rng||1)))){
  ship.o='a';ship.tg=foe;ship.p=[];ship.rp=0;
 }else{ship.o='G';ship.tg=dock;ship.p=[];ship.rp=0}
 note('The Golden Coast harbour is operating! An allied Fire Ship patrol joins your navy. Train War Galleys at your Dock to secure the sea.');
 return 1;
}
// Capturing the hostile harbour frees local volunteers for the land offensive.
// Troops are physical and vulnerable; the rival capital is never auto-damaged.
// Capturing the enemy Dock opens a nearby coastal beachhead. Reward troops
// enter through real open, reachable land cells rather than materializing at
// the rival Town Centre, and their siege engines still have to fight through.
function campaignCoastLandingRelief(){
 if(typeof W!=='number'||typeof H!=='number'||!S?.wt||!S?.nd)return 0;
 const home=tcOf(0),enemy=tcOf(1);if(!home||!enemy||S.over)return 0;
 const harbour=S.bs.find(b=>b&&b.t===1&&b.k==='dock');
 const beach=harbour?{t:0,x:harbour.x+3,y:harbour.y-4,s:B.dock.s}
   :{t:0,x:enemy.x-18,y:enemy.y+10,s:B.castle.s};
 const arrived=[],rams=[];
 for(const kind of ['ram','ram','ram','ram','knight','knight','spear','spear','spear','spear','spear','skirm','skirm','skirm','skirm']){
  let spot=campaignOverflowSpawn(beach);
  if(spot&&S.bs.some(b=>b&&b.hp>0&&spot[0]>=b.x-1&&spot[0]<=b.x+b.s+1&&spot[1]>=b.y-1&&spot[1]<=b.y+b.s+1))spot=null;
  spot=spot||spawnPos(home)||campaignOverflowSpawn(home);
  if(!spot)continue;
  const u=addU(0,kind,spot[0],spot[1]);if(!u)continue;
  arrived.push(u);if(kind==='ram')rams.push(u);
 }
 for(const u of arrived){
  if(u.k==='ram'&&path(u,goalNear(enemy,Math.max(1,U.ram.rng||1)))){
   u.o='a';u.tg=enemy;u.p=[];u.rp=0;
  }else{
   const ram=u.k!=='ram'?rams.slice().sort((a,b)=>
    Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0]:null;
   u.o='G';u.tg=ram||home;u.p=[];u.rp=0;
  }
  u.guardTarget=null;
 }
 if(arrived.length)note('The rival harbour is captured! Four Battering Rams, two Knights and nine infantry land near the coastal beachhead. Escort the siege train through to the enemy Town Centre.');
 return arrived.length;
}
// The two forward Castle side-quests use the real diagonal Causeway map.
// Each fort must overlook a different ford from the player's own bank;
// a pair of Castles beside the home Town Centre earns no crossing relief.
function campaignCausewayFordCastle(ford){
 if(typeof W!=='number'||typeof H!=='number'||!S?.bs)return null;
 const home=tcOf(0);if(!home)return null;
 const river=y=>W*.38+y*.24+Math.sin(y*.055)*2.2+Math.sin(y*.13)*.8;
 const homeY=home.y+home.s*.5,homeSide=home.x+home.s*.5<river(homeY)?-1:1;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='castle'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5,y=b.y+b.s*.5,offset=(x-river(y))*homeSide;
  return Math.abs(y-H*ford)<=16&&offset>=4&&offset<=22;
 })||null;
}
// The costly royal Castles raise a fresh expedition instead of simply
// handing out the final victory. Every Knight, Crossbowman and Spearman is a
// normal controllable unit with a home Guard order and regular casualty rules.
function campaignCrownRoyalReserve(){
 const home=tcOf(0);if(!home||S.over)return 0;
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'knight',4);grp(0,'xbow',6);grp(0,'spear',4);grp(0,'treb',2);
 const joined=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!old.has(u.netId));
 for(const u of joined){u.o='G';u.tg=home;u.p=[];u.rp=0;u.guardTarget=null}
 if(joined.length)note('The two royal Castles have signalled the border reserve! Four Knights, six Crossbowmen, four Spearmen and two royal Trebuchets join your army. Escort the siege train to fire from beyond the enemy Castle range.');
 return joined.length;
}
function campaignCausewayFordReserve(ford){
 const castle=campaignCausewayFordCastle(ford);
 if(!castle||S.over)return 0;
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const force=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!old.has(u.netId));
 for(const u of force){u.o='G';u.tg=castle;u.guardTarget=null;u.p=[];u.rp=0}
 if(force.length)note((ford<.5?'North':'South')+' Causeway ford secured! Four royal defenders arrive to guard your forward Castle. The enemy capital still needs to fall.');
 return force.length;
}
// A real, finished player Dock earns one naval escort; it is not a Galley
// and cannot satisfy the required three-War-Galley fleet milestone.
function campaignCausewayHarbourEscort(){
 if(typeof W!=='number'||typeof H!=='number'||!S?.wt||!S?.nd||S.over)return 0;
 const dock=S.bs.find(b=>b&&b.t===0&&b.k==='dock'&&b.done&&b.hp>0);
 if(!dock)return 0;
 const spot=raidShipPositions(dock,1,0)[0];
 if(!spot)return 0;
 const u=addU(0,'fire',spot[0],spot[1]);
 if(!u)return 0;
 const enemy=aliveUnits(1,'gal').sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0];
 if(enemy&&path(u,goalNear(enemy,Math.max(1,U.fire.rng||1)))){u.o='a';u.tg=enemy;u.p=[];u.rp=0}
 else{u.o='G';u.tg=dock;u.p=[];u.rp=0}
 note('The royal harbour is operating. One allied Fire Ship joins the defence. Train three War Galleys to contest the strait.');
 return 1;
}
// Towers earn a ford-control bonus only when they physically cover the
// north and south shallows from the player's original bank. Other legal
// Towers still count toward the normal two-Tower construction requirement.
// Holding the strait with three actual War Galleys earns land reinforcements.
// They are living soldiers with ordinary Guard orders, not damage scripts,
// and the fleet requirement remains sustained until the mission ends.
function campaignCausewayFleetRelief(){
 const home=tcOf(0);if(!home||S.over)return 0;
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'knight',3);grp(0,'spear',4);grp(0,'skirm',4);
 const joined=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!old.has(u.netId));
 for(const u of joined){u.o='G';u.tg=home;u.p=[];u.rp=0;u.guardTarget=null}
 if(joined.length)note('Royal ships have secured the Causeway supply route! Three Knights and eight infantry join your land army. Keep the coastal passage open and escort your siege engines.');
 return joined.length;
}
function campaignCausewayFordTower(ford){
 if(typeof W!=='number'||typeof H!=='number'||!S?.bs)return null;
 const home=tcOf(0);if(!home)return null;
 const river=y=>W*.38+y*.24+Math.sin(y*.055)*2.2+Math.sin(y*.13)*.8;
 const homeY=home.y+home.s*.5,homeSide=home.x+home.s*.5<river(homeY)?-1:1;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='tower'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5,y=b.y+b.s*.5,bank=(x-river(y))*homeSide;
  return Math.abs(y-H*ford)<=10&&bank>=3&&bank<=18;
 })||null;
}
// Two distinct secured fords signal a small royal siege detachment. These
// units obey normal movement, combat and death; neither fortress is damaged
// by a scripted shortcut.
function campaignCausewayFordSiegeRelief(){
 const north=campaignCausewayFordTower(.22),south=campaignCausewayFordTower(.78);
 const enemy=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0)||tcOf(1);
 if(!north||!south||!enemy||S.over)return 0;
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'ram',1);grp(0,'spear',2);grp(0,'skirm',2);
 const joined=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!old.has(u.netId));
 const ram=joined.find(u=>u.k==='ram');
 for(const u of joined){
  if(u===ram&&path(u,goalNear(enemy,Math.max(1,U.ram.rng||1)))){
   u.o='a';u.tg=enemy;u.p=[];u.rp=0;
  }else{u.o='G';u.tg=u!==ram&&ram?ram:north;u.p=[];u.rp=0}
  u.guardTarget=null;
 }
 if(joined.length)note('Both Causeway fords are fortified! A royal Battering Ram and four escort troops join the crossing assault. Keep them alive to destroy the rival Castle.');
 return joined.length;
}
// Redwater is a physical merchant escort, not just an eight-minute timer.
// The merchants enter from a far road checkpoint and walk to the player's
// completed Market. Identifying marks are retained by normal unit save/load.
function campaignRedwaterCartArrived(){
 const market=S.bs.find(b=>b&&b.t===0&&b.k==='market'&&b.done&&b.hp>0);
 if(!market)return false;
 return aliveUnits(0,'cart').some(u=>{
  if(u.campaignConvoy!=='redwater'||u.ld)return false;
  const dx=Math.max(market.x-u.x,0,u.x-(market.x+market.s));
  const dy=Math.max(market.y-u.y,0,u.y-(market.y+market.s));
  return Math.hypot(dx,dy)<=2.5;
 });
}
// The shared terrain pathfinder can return a safe partial route. Trade Carts
// otherwise become idle halfway through Redwater, even on a clear road.
// Resume each exhausted leg without overriding explicit player Hold/Guard.
function campaignRedwaterCaravanAdvance(){
 const market=S.bs.find(b=>b&&b.t===0&&b.k==='market'&&b.done&&b.hp>0);
 if(!market)return 0;
 let ordered=0;
 for(const cart of aliveUnits(0,'cart')){
  if(cart.campaignConvoy!=='redwater'||cart.ld||!['i','m'].includes(cart.o)||cart.p?.length)continue;
  const dx=Math.max(market.x-cart.x,0,cart.x-(market.x+market.s));
  const dy=Math.max(market.y-cart.y,0,cart.y-(market.y+market.s));
  if(Math.hypot(dx,dy)<=2.5)continue;
  const route=path(cart,goalNear(market,1));
  if(!route||!route.length)continue;
  cart.o='m';cart.tg=null;cart.p=route;cart.rp=1;cart.manualTradeMove=true;cart.tradePaused=false;ordered++;
 }
 return ordered;
}
function campaignRoadCaravan(){
 const home=tcOf(0),market=S.bs.find(b=>b&&b.t===0&&b.k==='market'&&b.done&&b.hp>0),enemy=tcOf(1);
 if(!home||!market||!enemy||S.over)return 0;
 let moving=0;
 const target=goalNear(market,1);
 for(let i=0;i<2;i++){
  let spot=null;
  for(const fraction of [.52,.43,.34,.27]){
   const checkpoint={t:0,s:2,
    x:Math.round(market.x+(enemy.x-market.x)*fraction),
    y:Math.round(market.y+(enemy.y-market.y)*fraction)};
   const candidate=campaignOverflowSpawn(checkpoint);
   if(!candidate||Math.hypot(candidate[0]-market.x,candidate[1]-market.y)<23)continue;
   if(Math.hypot(candidate[0]-enemy.x,candidate[1]-enemy.y)<11)continue;
   spot=candidate;break;
  }
  // Last-resort spawn avoids permanently blocking the scenario if a
  // generated forest or river makes a remote checkpoint inaccessible.
  spot=spot||spawnPos(home)||campaignOverflowSpawn(home);
  if(!spot)break;
  const cart=addU(0,'cart',spot[0],spot[1]);
  if(!cart)continue;
  cart.campaignConvoy='redwater';
  const route=path(cart,target);
  if(route){cart.o='m';cart.tg=null;cart.p=route;cart.rp=1;cart.manualTradeMove=true;cart.tradePaused=false;moving++}
 }
 if(moving)note('Redwater merchants are crossing the contested road. Escort at least one living Trade Cart to your Market before the last raid.');
 return moving;
}
// King's Road is an economic supply operation, unlike Redwater's escort.
// A completed Market and two real Towers must exist before a royal
// quartermaster accepts the wood and stone reserved for road repairs.
// The delivery permanently spends actual player resources; the paid-for
// expedition earns real, mortal Guards rather than an instant win.
function campaignKingsRoadSupply(){
 const market=S.bs.find(b=>b&&b.t===0&&b.k==='market'&&b.done&&b.hp>0);
 const price={w:150,s:75};
 if(!market||cb('tower')<2||S.over||!can(0,price))return 0;
 pay(0,price);
 const old=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const guards=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!old.has(u.netId));
 for(const u of guards){u.o='G';u.tg=market;u.guardTarget=null;u.p=[];u.rp=0}
 note('The royal roadworks have received 150 wood and 75 stone at your Market! Four royal guards arrive to protect the supply post. Keep your Town Centre safe until 8:00.');
 return guards.length;
}
// A forward watchpost must stand on the real route from Ashford's Town
// Centre toward the rival border, not behind the capital or anywhere on
// the map. Both the Outpost and its small garrison obey normal combat rules.
function campaignFrontierWatchpost(){
 const home=tcOf(0),enemy=tcOf(1);
 if(!home||!enemy)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const ex=enemy.x+enemy.s*.5,ey=enemy.y+enemy.s*.5;
 const dx=ex-hx,dy=ey-hy,dist=Math.hypot(dx,dy);
 if(dist<26)return null;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='outpost'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5-hx,y=b.y+b.s*.5-hy;
  const forward=(x*dx+y*dy)/dist,off=Math.abs(x*dy-y*dx)/dist;
  return forward>=10&&forward<=Math.min(37,dist*.55)&&off<=11;
 })||null;
}
function campaignFrontierWatchReinforcement(){
 const post=campaignFrontierWatchpost();
 if(!post||S.over)return 0;
 const prior=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const guard=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!prior.has(u.netId));
 for(const u of guard){u.o='G';u.tg=post;u.p=[];u.rp=0;u.guardTarget=null}
 if(guard.length)note('The forward frontier Outpost is secured! Four royal defenders march to guard it. Keep your Market, Towers and villagers alive against the border raids.');
 return guard.length;
}
// Feudal Frontier attacks the actual defensive line instead of an unrelated
// resource building. All selected targets are completed, living player sites;
// the normal raid routine still checks navigable paths before issuing orders.
function campaignFrontierRaidTarget(stage){
 const built=S.bs.filter(b=>b&&b.t===0&&b.done&&b.hp>0);
 if(stage==='first')return built.find(b=>b.k==='tower')||null;
 if(stage==='market')return built.find(b=>b.k==='market')||null;
 return campaignFrontierWatchpost()||built.find(b=>b.k==='tower')||built.find(b=>b.k==='market')||null;
}
// Reliquary Trail: a forward Outpost must secure the real central relic route.
// Its optional escort uses ordinary mortal units and follows living Monks.
function campaignReliquaryWaystation(){
 const home=tcOf(0);if(!home)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=W*.5-hx,dy=H*.5-hy,dist=Math.hypot(dx,dy);
 if(dist<22)return null;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='outpost'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5-hx,y=b.y+b.s*.5-hy;
  const forward=(x*dx+y*dy)/dist,off=Math.abs(x*dy-y*dx)/dist;
  // The Mediterranean centre is open water: protect the friendly shore road.
  return forward>=12&&forward<=Math.min(34,dist*.7)&&off<=12;
 })||null;
}
function campaignReliquaryEscort(){
 const post=campaignReliquaryWaystation();
 if(!post||S.over)return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const escorts=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!before.has(u.netId));
 const monks=aliveUnits(0,'mon').filter(u=>!u.ld);
 escorts.forEach((u,i)=>{u.o='G';u.tg=monks.length?monks[i%monks.length]:post;u.guardTarget=null;u.p=[];u.rp=0});
 if(escorts.length)note('The pilgrim waystation is secured! Four royal escorts arrive to guard your Monks on the relic road.');
 return escorts.length;
}
// Unlike a generic raid on farms, these real enemy patrols actively pursue
// living Monks. If a road is blocked, they attack reachable friendly holdings.
// Two live enemy scouts roam around the actual relic positions from the
// opening second. They can be fought, evaded or converted with normal rules.
function campaignReliquarySentries(){
 const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
 let sentries=0;
 for(const relic of S.rel.filter(q=>q&&q.rl&&!q.c&&!q.m)){
  let placed=false;
  for(const radius of [6,7,5,8,9]){
   if(placed)break;
   for(const [dx,dy] of directions){
    const x=Math.floor(relic.x)+dx*radius,y=Math.floor(relic.y)+dy*radius;
    if(x<2||y<2||x>=W-2||y>=H-2)continue;
    const cell=y*W+x;
    if(S.wt[cell]||S.g[cell]||S.nd[cell])continue;
    if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<2))continue;
    // Test a genuine route before adding the enemy soldier. Do not put a
    // decorative but unreachable guard behind water or forest.
    if(!path({x:x+.5,y:y+.5,t:1,sh:0},gp(relic.x,relic.y,1)))continue;
    const scout=addU(1,'scout',x+.5,y+.5);
    scout.campaignPatrol='reliquary';
    scout.o='p';scout.pt={a:[x+.5,y+.5],b:[relic.x,relic.y],to:1};
    sentries++;placed=true;break;
   }
  }
 }
 return sentries;
}
function campaignReliquaryPatrol(){
 const enemy=tcOf(1);if(!enemy||S.over)return 0;
 const monks=aliveUnits(0,'mon').filter(u=>!u.ld).sort((a,b)=>Number(!!b.rel||b.o==='r')-Number(!!a.rel||a.o==='r'));
 const targets=[...monks,...S.bs.filter(b=>b&&b.t===0&&b.hp>0&&b.done&&b.k==='monastery'),tcOf(0)].filter(Boolean);
 let launched=0,orders=0;
 for(const k of ['scout','spear','arc']){
  const p=spawnPos(enemy)||(cmp?campaignOverflowSpawn(enemy):null);
  if(!p)continue;
  const u=addU(1,k,p[0],p[1]);if(!u)continue;
  launched++;
  for(const target of targets){
   if(!path(u,goalNear(target,Math.max(1,U[k].rng||1))))continue;
   u.o='a';u.tg=target;u.p=[];u.rp=0;orders++;break;
  }
 }
 if(orders)note('Enemy road patrols are advancing on your Monks! Keep their escorts close.');
 return launched;
}
// Ashford's outer signal towers are real, persistent enemy buildings, not an
// invented capture counter. Their IDs survive normal save/load even after a
// destroyed building has been compacted out of the live entity array.
function campaignAshfordSignalsDisabled(){
 const ids=cmp?.i===8?cmp.d.ashfordSignalIds:null;
 return Array.isArray(ids)&&ids.length===2&&new Set(ids).size===2&&
  ids.every(id=>typeof id==='string'&&!S.bs.some(b=>b&&b.t===1&&b.hp>0&&b.netId===id));
}
function campaignAshfordSignalRelief(){
 const home=tcOf(0);if(!home||S.over||!campaignAshfordSignalsDisabled())return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',3);grp(0,'arc',3);
 const relief=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!before.has(u.netId));
 const ram=aliveUnits(0,'ram').find(u=>!u.ld)||home;
 for(const u of relief){u.o='G';u.tg=ram;u.guardTarget=null;u.p=[];u.rp=0}
 if(relief.length)note('The twin signal towers are silent! Six royal troops join the siege and guard your battering rams.');
 return relief.length;
}

// Ashford's optional forward siege camp must be a real, completed workshop
// placed near the enemy Castle along the assault approach. A rear base
// workshop, a hostile building, or a destroyed camp earns no royal relief.
function campaignAshfordForwardSiegeCamp(){
 if(cmp?.i!==8||S.over)return null;
 const home=tcOf(0),castle=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0);
 if(!home||!castle)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const cx=castle.x+castle.s*.5,cy=castle.y+castle.s*.5;
 const dx=cx-hx,dy=cy-hy,dist=Math.hypot(dx,dy);
 if(dist<45)return null;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='siege'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5-hx,y=b.y+b.s*.5-hy;
  const forward=(x*dx+y*dy)/dist,side=Math.abs(x*dy-y*dx)/dist;
  return forward>=dist*.56&&forward<=dist-9&&side<=14&&
   Math.hypot(b.x+b.s*.5-cx,b.y+b.s*.5-cy)<=36;
 })||null;
}
function campaignAshfordForwardSiegeRelief(){
 const camp=campaignAshfordForwardSiegeCamp();
 if(!camp||S.over)return 0;
 const prior=new Set(S.us.map(u=>u.netId));
 grp(0,'ram',1);grp(0,'spear',2);grp(0,'skirm',2);
 const relief=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!prior.has(u.netId));
 for(const u of relief){u.o='G';u.tg=camp;u.guardTarget=null;u.p=[];u.rp=0}
 if(relief.length)note('The forward siege camp is established! A royal Ram and four escorts march to defend your Workshop. Push the real siege through to Ashford Castle.');
 return relief.length;
}
function campaignAshfordCastleSortie(){
 const enemy=tcOf(1);if(!enemy||S.over)return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(1,'spear',3);grp(1,'arc',3);
 const defenders=S.us.filter(u=>u&&u.t===1&&u.hp>0&&!before.has(u.netId));
 const rams=aliveUnits(0,'ram').filter(u=>!u.ld);
 const targets=[...rams,...S.us.filter(u=>u&&u.t===0&&u.hp>0&&!u.ld&&U[u.k]?.dmg>0),tcOf(0)].filter(Boolean);
 let attacking=0;
 for(const u of defenders)for(const target of targets){
  if(!path(u,goalNear(target,Math.max(1,U[u.k].rng||1))))continue;
  u.o='a';u.tg=target;u.guardTarget=null;u.p=[];u.rp=0;attacking++;break;
 }
 if(attacking)note('Ashford Castle has fallen! The rival sends its last defenders against your siege train.');
 return defenders.length;
}
// The fall of a frontier Castle signals one *final* royal assault. This is
// deliberately a physical reinforcement column: every soldier can be killed,
// each siege engine has to travel/fire normally, and the surviving enemy
// Town Centre keeps its real health until combat destroys it. The event flag
// owned by cmpTick makes the earned column one-shot and save/load safe.
function campaignRoyalFinalColumn(mission,roster){
 if(cmp?.i!==mission||cmp?.d?.castle!==1||S.over)return 0;
 const home=tcOf(0),enemy=tcOf(1);
 if(!home||!enemy)return 0;
 const hx=home.x+home.s/2,hy=home.y+home.s/2;
 const ex=enemy.x+enemy.s/2,ey=enemy.y+enemy.s/2;
 const dist=Math.hypot(hx-ex,hy-ey)||1;
 const anchor={t:0,x:Math.floor(ex+(hx-ex)*17/dist),y:Math.floor(ey+(hy-ey)*17/dist),s:3};
 const guns=[],joined=[];
 for(const kind of roster){
  let site=campaignOverflowSpawn(anchor)||campaignOverflowSpawn(home);
  if(!site)break;
  const unit=addU(0,kind,site[0],site[1]);
  if(!unit)continue;
  if(['ram','treb','bomb'].includes(kind)){
   unit.o='a';unit.tg=enemy;unit.p=[];unit.rp=0;guns.push(unit);
  }else{
   const gun=guns.slice().sort((a,b)=>Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y))[0];
   unit.o='G';unit.tg=gun||home;unit.guardTarget=null;unit.p=[];unit.rp=0;
  }
  joined.push(unit);
 }
 if(joined.length)note('The fortress has fallen! The royal siege reserve arrives behind your lines. Protect the guns and destroy the remaining enemy Town Centre.');
 return joined.length;
}
// Blackwood's bridgehead is derived from the actual shallow-water fords,
// not from arbitrary coordinates or a text-only capture marker. Cache the
// reachable ford in campaign save state so changing terrain/buildings cannot
// silently move the objective after construction or a save/load.
function campaignBlackwoodFord(){
 if(cmp?.i!==15||!S?.wt)return null;
 const saved=cmp.d.blackwoodFord;
 if(Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite))return saved;
 const home=tcOf(0),enemy=tcOf(1);
 const scout=aliveUnits(0,'mil')[0]||aliveUnits(0,'vil')[0];
 if(!home||!enemy||!scout)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=enemy.x+enemy.s*.5-hx,dy=enemy.y+enemy.s*.5-hy,len=Math.hypot(dx,dy);
 if(len<25)return null;
 const ux=dx/len,uy=dy/len,candidates=[];
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  const i=y*W+x;if(S.wt[i]!==2||S.g[i])continue;
  const ahead=(x+.5-hx)*ux+(y+.5-hy)*uy;
  const side=Math.abs((x+.5-hx)*uy-(y+.5-hy)*ux);
  if(ahead<14||ahead>Math.min(55,len*.65)||side>23)continue;
  candidates.push({x:x+.5,y:y+.5,score:Math.abs(ahead-len*.28)+side*.4});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const q of candidates.slice(0,80)){
  if(!path(scout,gp(q.x,q.y,1)))continue;
  cmp.d.blackwoodFord=[q.x,q.y];
  return cmp.d.blackwoodFord;
 }
 return null;
}
function campaignBlackwoodBridgeFortifications(){
 const ford=campaignBlackwoodFord(),home=tcOf(0);
 if(!ford||!home)return {ford:null,towers:[],walls:[]};
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5,homeRange=Math.hypot(ford[0]-hx,ford[1]-hy);
 const eligible=(b,max)=>b&&b.t===0&&b.done&&b.hp>0&&
  Math.hypot(b.x+b.s*.5-ford[0],b.y+b.s*.5-ford[1])>=3&&
  Math.hypot(b.x+b.s*.5-ford[0],b.y+b.s*.5-ford[1])<=max&&
  Math.hypot(b.x+b.s*.5-hx,b.y+b.s*.5-hy)<homeRange-1;
 return {ford,towers:S.bs.filter(b=>b.k==='tower'&&eligible(b,19)),
  walls:S.bs.filter(b=>b.k==='wall'&&eligible(b,21))};
}
function campaignBlackwoodBridgeReady(){
 const f=campaignBlackwoodBridgeFortifications();
 return !!f.ford&&f.towers.length>=2&&f.walls.length>=3;
}
function campaignBlackwoodBridgeTower(){
 return campaignBlackwoodBridgeFortifications().towers[0]||null;
}
function campaignBlackwoodBridgeRelief(){
 const tower=campaignBlackwoodBridgeTower();
 if(!tower||S.over||!campaignBlackwoodBridgeReady())return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',3);grp(0,'skirm',3);
 const troops=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!before.has(u.netId));
 for(const u of troops){u.o='G';u.tg=tower;u.guardTarget=null;u.p=[];u.rp=0}
 if(troops.length)note('The Blackwood bridgehead is secured! Six royal defenders guard the forward Tower against the coming siege.');
 return troops.length;
}

// Last Crown: a royal standard must be raised at a real, completed Outpost
// on the enemy approach and held by three living land soldiers. Building
// behind the capital, using the King as a soldier, or assigning transported
// troops earns nothing. Normal construction and casualty rules still apply.
function campaignLastCrownRoyalStandard(){
 if(cmp?.i!==5||!S?.bs||S.over)return null;
 const home=tcOf(0),enemy=tcOf(1);
 if(!home||!enemy)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=enemy.x+enemy.s*.5-hx,dy=enemy.y+enemy.s*.5-hy,dist=Math.hypot(dx,dy);
 if(dist<32)return null;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='outpost'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5-hx,y=b.y+b.s*.5-hy;
  const forward=(x*dx+y*dy)/dist,off=Math.abs(x*dy-y*dx)/dist;
  return forward>=14&&forward<=Math.min(42,dist*.58)&&off<=12;
 })||null;
}
function campaignLastCrownRoyalStandardReady(){
 const outpost=campaignLastCrownRoyalStandard();
 if(!outpost)return false;
 const x=outpost.x+outpost.s*.5,y=outpost.y+outpost.s*.5;
 return aliveUnits(0).filter(u=>!u.ld&&!u.retreating&&U[u.k]?.dmg>0&&!U[u.k].sh&&
  !['vil','king','mon','missionary','cart','cog','fish','trn'].includes(u.k)&&
  Math.hypot(u.x-x,u.y-y)<=9).length>=3;
}
function campaignLastCrownRoyalGuard(){
 const outpost=campaignLastCrownRoyalStandard();
 if(!outpost||S.over||!campaignLastCrownRoyalStandardReady())return 0;
 const before=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',3);grp(0,'xbow',2);
 const royal=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!before.has(u.netId));
 for(const u of royal){u.o='G';u.tg=outpost;u.guardTarget=null;u.p=[];u.rp=0}
 if(royal.length)note('The royal standard flies on the contested road! Three Spearmen and two Crossbowmen rally to guard your forward Outpost. Your rival King must still be defeated.');
 return royal.length;
}
// Northern Watch: the first snow-line beacon must be an actual completed
// forward Tower, not a counter that can be satisfied by a building at home.
// Garrison a small ranged detachment around it to draw royal assistance.
function campaignNorthernBeaconTower(){
 if(cmp?.i!==6||!S?.bs)return null;
 const home=tcOf(0),enemy=tcOf(1);
 if(!home||!enemy)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=enemy.x+enemy.s*.5-hx,dy=enemy.y+enemy.s*.5-hy,dist=Math.hypot(dx,dy);
 if(dist<24)return null;
 return S.bs.find(b=>{
  if(!b||b.t!==0||b.k!=='tower'||!b.done||b.hp<=0)return false;
  const x=b.x+b.s*.5-hx,y=b.y+b.s*.5-hy;
  const forward=(x*dx+y*dy)/dist,off=Math.abs(x*dy-y*dx)/dist;
  return forward>=10&&forward<=Math.min(36,dist*.58)&&off<=15;
 })||null;
}
function campaignNorthernBeaconReady(){
 const tower=campaignNorthernBeaconTower();
 if(!tower)return false;
 const x=tower.x+tower.s*.5,y=tower.y+tower.s*.5;
 return aliveUnits(0).filter(u=>!u.ld&&U[u.k]?.rng>=4&&!U[u.k].sh&&
  !['vil','mon','missionary','king','ram','mang','scor','treb','bomb'].includes(u.k)&&
  Math.hypot(u.x-x,u.y-y)<=9).length>=3;
}
function campaignNorthernBeaconRelief(){
 const tower=campaignNorthernBeaconTower();
 if(!tower||S.over||!campaignNorthernBeaconReady())return 0;
 const prior=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const relief=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!prior.has(u.netId));
 for(const u of relief){u.o='G';u.tg=tower;u.guardTarget=null;u.p=[];u.rp=0}
 if(relief.length)note('The pine-line beacon is defended! Four royal soldiers join the Watch Tower. Hold the position while raiders strike from the forest.');
 return relief.length;
}
// Iron Pass is an actual convoy defence. The two royal Trade Carts enter
// from a reachable enemy-facing checkpoint and must physically cross the
// contested approach to the player's living Town Centre. Both wagons, their
// movement orders and the pursuing scouts persist through normal saves.
function campaignIronPassCartArrived(){
 const home=tcOf(0);if(!home)return false;
 return aliveUnits(0,'cart').some(u=>{
  if(u.campaignConvoy!=='iron-pass'||u.ld)return false;
  const dx=Math.max(home.x-u.x,0,u.x-(home.x+home.s));
  const dy=Math.max(home.y-u.y,0,u.y-(home.y+home.s));
  return Math.hypot(dx,dy)<=2.5;
 });
}
function campaignIronPassWagons(){
 const home=tcOf(0),enemy=tcOf(1);if(!home||!enemy||S.over)return 0;
 let sent=0;const dest=goalNear(home,1);
 for(let i=0;i<2;i++){
  let spot=null;
  for(const f of [.42,.36,.30,.24,.20]){
   const anchor={t:0,s:2,x:Math.round(home.x+(enemy.x-home.x)*f),
    y:Math.round(home.y+(enemy.y-home.y)*f)};
   const p=campaignOverflowSpawn(anchor);
   if(!p||Math.hypot(p[0]-home.x,p[1]-home.y)<19||Math.hypot(p[0]-enemy.x,p[1]-enemy.y)<13)continue;
   if(!path({x:p[0],y:p[1],t:0,sh:0},dest))continue;
   spot=p;break;
  }
  if(!spot)continue; // No teleporting wagons to the destination on a bad map.
  const cart=addU(0,'cart',spot[0],spot[1]);
  if(!cart)continue;
  const route=path(cart,dest);
  if(!route){cart.hp=0;continue}
  cart.campaignConvoy='iron-pass';cart.o='m';cart.tg=null;cart.p=route;
  cart.rp=1;cart.manualTradeMove=true;cart.tradePaused=false;
  sent++;
 }
 if(sent){cmp.d.ironConvoySent=1;
  note('Two royal supply wagons are on the contested Iron Pass road! Escort at least one living Trade Cart safely to your Town Centre. Protect them from the final enemy riders.')}
 return sent;
}
function campaignIronPassWagonAdvance(){
 const home=tcOf(0);if(!home||S.over)return 0;
 let restarted=0;
 for(const u of aliveUnits(0,'cart')){
  if(u.campaignConvoy!=='iron-pass'||u.ld||!['i','m'].includes(u.o)||u.p?.length)continue;
  const dx=Math.max(home.x-u.x,0,u.x-(home.x+home.s));
  const dy=Math.max(home.y-u.y,0,u.y-(home.y+home.s));
  if(Math.hypot(dx,dy)<=2.5)continue;
  const route=path(u,goalNear(home,1));
  if(!route?.length)continue;
  u.o='m';u.tg=null;u.p=route;u.rp=1;u.manualTradeMove=true;u.tradePaused=false;restarted++;
 }
 return restarted;
}
function campaignIronPassPursuit(){
 const enemy=tcOf(1),carts=aliveUnits(0,'cart').filter(u=>u.campaignConvoy==='iron-pass'&&!u.ld);
 if(!enemy||!carts.length||S.over)return 0;
 let attackers=0;
 for(let k=0;k<2;k++){
  const cart=carts[k%carts.length],dx=enemy.x-cart.x,dy=enemy.y-cart.y;
  const d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  let spot=null;
  for(const forward of [10,8,12,6,14])for(const side of [k?3:-3,k?-3:3,0]){
   const x=Math.floor(cart.x+ux*forward-uy*side),y=Math.floor(cart.y+uy*forward+ux*side);
   if(x<2||y<2||x>=W-2||y>=H-2)continue;
   const idx=y*W+x;
   if(S.wt[idx]===1||S.g[idx]||S.nd[idx])continue;
   if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<1.7))continue;
   const candidate=[x+.5,y+.5];
   if(path({x:candidate[0],y:candidate[1],t:1,sh:0},goalNear(cart,1))){spot=candidate;break}
  }
  if(!spot)spot=spawnPos(enemy);
  if(!spot)continue;
  const scout=addU(1,'scout',spot[0],spot[1]);
  if(!scout)continue;
  if(!path(scout,goalNear(cart,1))){scout.hp=0;continue}
  scout.campaignPatrol='iron-pass';scout.o='a';scout.tg=cart;scout.p=[];
  scout.guardTarget=null;scout.rp=0;attackers++;
 }
 if(attackers)note('Enemy horsemen are pursuing the royal wagons! Guard the Trade Carts until one reaches the Town Centre.');
 return attackers;
}
// Greywatch's relay Tower is a real enemy building. Sabotage it before the
// four-minute reinforcement raid to cut the column down to foot soldiers.
// Identity persists through save/load; destroying an unrelated Tower cannot
// cancel the relief army. Later destruction cannot retroactively change it.
function campaignGreywatchRelayDown(){
 const id=cmp?.i===9?cmp.d.greywatchRelayId:null;
 return typeof id==='string'&&!!id&&!S.bs.some(b=>b&&b.t===1&&b.hp>0&&b.netId===id);
}
function campaignGreywatchRelaySabotaged(){
 return cmp?.i===9&&cmp.t<240&&campaignGreywatchRelayDown();
}
function campaignGreywatchReinforcements(){
 if(!tcOf(1)||S.over)return 0;
 const disabled=!!cmp.d.relay||campaignGreywatchRelayDown();
 if(disabled)note('Greywatch relay silenced! The enemy cavalry signal failed; a reduced foot patrol approaches your supplies.');
 else note('The Greywatch relay Tower is still active! Cavalry reinforcements are striking your economy.');
 const before=new Set(S.us.filter(u=>u&&u.t===1&&u.hp>0).map(u=>u.netId));
 raid(disabled?3:5,disabled?['spear','arc','spear']:['knight','arc','spear','knight','arc'],
  disabled?'An isolated foot patrol approaches the royal supplies!':'Greywatch cavalry are striking your economy!');
 return S.us.filter(u=>u&&u.t===1&&u.hp>0&&!before.has(u.netId)).length;
}
// Once the Castle is wounded, its garrison sorties to attack the actual
// player siege train and Siege Workshop rather than applying scripted damage.
function campaignGreywatchCastleBreached(){
 if(cmp?.i!==9)return false;
 const fort=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0);
 return !!fort&&fort.hp<=fort.mh*.55;
}
function campaignGreywatchSiegeHunters(){
 if(!tcOf(1)||S.over)return 0;
 const old=new Set(S.us.filter(u=>u&&u.t===1&&u.hp>0).map(u=>u.netId));
 grp(1,'scout',2);grp(1,'spear',2);
 const hunters=S.us.filter(u=>u&&u.t===1&&u.hp>0&&!old.has(u.netId));
 const targets=[...aliveUnits(0,'ram').filter(u=>!u.ld),
  ...S.bs.filter(b=>b&&b.t===0&&b.k==='siege'&&b.hp>0),
  tcOf(0)].filter(Boolean);
 let ordered=0;
 for(const u of hunters){
  u.campaignPatrol='greywatch-siege';
  for(const target of targets){
   if(!path(u,goalNear(target,Math.max(1,U[u.k]?.rng||1))))continue;
   u.o='a';u.tg=target;u.p=[];u.rp=0;u.guardTarget=null;ordered++;break;
  }
 }
 if(ordered)note('Greywatch Castle is breached! Enemy siege hunters are attacking your rams and forward workshop. Protect your siege train.');
 return hunters.length;
}
// The Relic Road is a land pilgrimage, not a random scavenger hunt. Author
// three separate shrines from reachable, unoccupied terrain on its seeded map.
// All three must be placed before replacing the generator's random relics.
function campaignRelicRoadShrines(){
 const home=tcOf(0),enemy=tcOf(1),pilgrim=aliveUnits(0,'mon')[0];
 if(cmp?.i!==3||!home||!enemy||!pilgrim)return 0;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=enemy.x+enemy.s*.5-hx,dy=enemy.y+enemy.s*.5-hy,dist=Math.hypot(dx,dy);
 if(dist<35)return 0;
 const ux=dx/dist,uy=dy/dist;
 const plan=[[19,-12],[30,13],[40,-5]],found=[];
 for(const [forward,lateral] of plan){
  let site=null;
  const targets=[];
  for(const df of [0,2,-2,4,-4,6,-6,8,-8,10,-10])
   for(const dl of [0,2,-2,4,-4,6,-6,8,-8,10,-10]){
    const x=Math.round(hx+ux*(forward+df)-uy*(lateral+dl)),
      y=Math.round(hy+uy*(forward+df)+ux*(lateral+dl));
    if(x<3||y<3||x>=W-3||y>=H-3)continue;
    const cell=y*W+x;
    if(S.g[cell]||S.wt[cell]||S.nd[cell])continue;
    if(Math.hypot(x+.5-hx,y+.5-hy)<13||Math.hypot(x+.5-enemy.x,y+.5-enemy.y)<11)continue;
    if(found.some(q=>Math.hypot(q.x-x-.5,q.y-y-.5)<12))continue;
    if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<2))continue;
    targets.push({x:x+.5,y:y+.5,score:Math.abs(df)+Math.abs(dl)*.65});
   }
  targets.sort((a,b)=>a.score-b.score);
  for(const q of targets.slice(0,180)){
   if(!path(pilgrim,gp(q.x,q.y,.8)))continue;
   site={rl:1,x:q.x,y:q.y,c:null,m:null,campaignShrine:'relic-road'};
   break;
  }
  if(!site)return 0;
  found.push(site);
 }
 S.rel.length=0;S.rel.push(...found);
 cmp.d.relicRoadShrines=found.map(q=>[q.x,q.y]);
 return found.length;
}
function campaignRelicRoadDeposited(){
 // Relics move with their Monks: q.x/q.y are mutable in normal gameplay.
 // The scenario clears random relics and authors exactly three at setup,
 // so all three remain the original shrines by their current object identity.
 // Both relic ownership and the authored-site count survive the save format.
 if(cmp?.i!==3||!Array.isArray(cmp.d.relicRoadShrines)||cmp.d.relicRoadShrines.length!==3||S.rel.length!==3)return 0;
 return S.rel.filter(q=>q&&q.m&&q.m.t===0&&q.m.done&&q.m.hp>0).length;
}
// After the first relic comes home, Turkish trackers follow the monks along
// real traversable roads. Their IDs persist through saves, and killing them
// earns an optional third pilgrim and a small escort—not a free relic.
function campaignRelicRoadPursuit(){
 const enemy=tcOf(1);
 if(!enemy||S.over)return 0;
 const monks=aliveUnits(0,'mon').filter(u=>!u.ld);
 const targets=[...monks,...S.bs.filter(b=>b&&b.t===0&&b.hp>0&&b.k==='monastery'),tcOf(0)].filter(Boolean);
 const ids=[];
 for(const k of ['scout','scout','skirm']){
  const p=spawnPos(enemy)||campaignOverflowSpawn(enemy);
  if(!p)continue;
  const u=addU(1,k,p[0],p[1]);
  if(!u)continue;
  for(const target of targets){
   if(!path(u,goalNear(target,Math.max(1,U[k].rng||1))))continue;
   u.o='a';u.tg=target;u.p=[];u.rp=0;u.guardTarget=null;break;
  }
  u.campaignPatrol='relic-road';ids.push(u.netId);
 }
 cmp.d.relicRoadHunterIds=ids;
 if(ids.length)note('A relic has reached the Church! Turkish trackers are hunting your Monks on the road. Send their escort to defeat the trackers.');
 return ids.length;
}
function campaignRelicRoadHuntersDefeated(){
 const ids=cmp?.i===3?cmp.d.relicRoadHunterIds:null;
 return Array.isArray(ids)&&ids.length>=2&&
  ids.every(id=>typeof id==='string'&&!S.us.some(u=>u&&u.netId===id&&u.hp>0));
}
function campaignRelicRoadPilgrimRelief(){
 const home=tcOf(0);if(!home||S.over||!campaignRelicRoadHuntersDefeated())return 0;
 const original=new Set(S.us.map(u=>u.netId));
 grp(0,'mon',1);grp(0,'spear',2);
 const arrivals=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!original.has(u.netId));
 const monks=aliveUnits(0,'mon').filter(u=>!u.ld);
 for(const u of arrivals){
  const target=u.k==='mon'?S.bs.find(b=>b&&b.t===0&&b.k==='monastery'&&b.hp>0):monks[0];
  if(target){u.o='G';u.tg=target;u.p=[];u.rp=0;u.guardTarget=null}
 }
 if(arrivals.length)note('The Turkish relic trackers are defeated! A third royal pilgrim and two spearmen have joined the relic recovery.');
 return arrivals.length;
}
// The two existing Kronburg flank Towers are identified by their original
// persistent network IDs. A replacement or unrelated Tower must not satisfy
// the optional sabotage objective after a save/reload.
function campaignKronburgFlanksDown(){
 const ids=cmp?.i===4?cmp.d.kronburgFlankIds:null;
 return Array.isArray(ids)&&ids.length===2&&new Set(ids).size===2&&
  ids.every(id=>typeof id==='string'&&id.length>0&&!S.bs.some(b=>b&&b.t===1&&b.hp>0&&b.netId===id));
}
function campaignKronburgCastleBreached(){
 if(cmp?.i!==4)return false;
 const castle=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0);
 return !!castle&&castle.hp<=castle.mh*.65;
}
function campaignKronburgFlanksSilenced(){
 // The player has to silence both actual enemy towers while the Castle still
 // has an intact outer wall; later destruction cannot undo a launched sortie.
 const castle=S.bs.find(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0);
 return !!castle&&castle.hp>castle.mh*.65&&campaignKronburgFlanksDown();
}
function campaignKronburgCastleSortie(){
 const enemy=tcOf(1);
 if(!enemy||S.over)return 0;
 const quiet=cmp.d.flanks===1;
 const roster=quiet?['spear','spear']:['spear','spear','spear','arc','arc','scout'];
 const created=[],siege=aliveUnits(0,'ram').filter(u=>!u.ld);
 const targets=[...siege,...aliveUnits(0).filter(u=>!u.ld&&U[u.k]?.dmg>0),tcOf(0)].filter(Boolean);
 for(const kind of roster){
  const point=spawnPos(enemy)||campaignOverflowSpawn(enemy);
  if(!point)continue;
  const u=addU(1,kind,point[0],point[1]);
  if(!u)continue;
  u.campaignPatrol='kronburg-sortie';
  for(const target of targets){
   if(!path(u,goalNear(target,Math.max(1,U[kind].rng||1))))continue;
   u.o='a';u.tg=target;u.guardTarget=null;u.p=[];u.rp=0;break;
  }
  created.push(u);
 }
 cmp.d.kronburgSortieIds=created.map(u=>u.netId);
 if(created.length)note(quiet?'The flank towers are silent! Only the scattered Kronburg rearguard can sortie.':'Kronburg Castle is breached! Its full garrison sallies out against your battering rams. Guard your siege train!');
 return created.length;
}
// Raiders at the Ford is fought across the actual Arabia map's shallow
// river cells. Store the chosen crossing with campaign progress: the normal
// save format already persists the waypoint and any earned guard milestone.
function campaignRaidersFord(){
 if(cmp?.i!==1||!S?.wt)return null;
 const saved=cmp.d.raidersFord;
 if(Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite))return saved;
 const home=tcOf(0),enemy=tcOf(1),walker=aliveUnits(0,'vil')[0];
 if(!home||!enemy||!walker)return null;
 const hx=home.x+home.s*.5,hy=home.y+home.s*.5;
 const dx=enemy.x+enemy.s*.5-hx,dy=enemy.y+enemy.s*.5-hy,dist=Math.hypot(dx,dy);
 if(dist<26)return null;
 const ux=dx/dist,uy=dy/dist,sites=[];
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  const idx=y*W+x;if(S.wt[idx]!==2||S.g[idx])continue;
  const forward=(x+.5-hx)*ux+(y+.5-hy)*uy;
  const side=Math.abs((x+.5-hx)*uy-(y+.5-hy)*ux);
  if(forward<9||forward>dist*.8||side>Math.min(34,dist*.6))continue;
  sites.push({x:x+.5,y:y+.5,score:Math.abs(forward-dist*.32)+side*.38});
 }
 sites.sort((a,b)=>a.score-b.score);
 for(const site of sites.slice(0,180)){
  if(!path(walker,gp(site.x,site.y,1)))continue;
  cmp.d.raidersFord=[site.x,site.y];return cmp.d.raidersFord;
 }
 return null;
}
function campaignRaidersFordGuards(){
 const ford=campaignRaidersFord();
 if(!ford)return [];
 return aliveUnits(0).filter(u=>u&&!u.ld&&U[u.k]?.dmg>0&&!U[u.k].sh&&
  !['vil','king','mon','missionary','cart','cog'].includes(u.k)&&
  Math.hypot(u.x-ford[0],u.y-ford[1])<=10);
}
function campaignRaidersFordGuardReady(){
 return campaignRaidersFordGuards().length>=3;
}
function campaignRaidersFordRoadSpawn(target){
 const ford=campaignRaidersFord(),enemy=tcOf(1);
 if(!ford||!enemy||!target)return null;
 const dx=enemy.x+enemy.s*.5-ford[0],dy=enemy.y+enemy.s*.5-ford[1],dist=Math.hypot(dx,dy);
 if(dist<6)return null;
 const ux=dx/dist,uy=dy/dist;
 for(const forward of [9,12,7,15,5,18,3])
  for(const sideways of [0,2,-2,4,-4,6,-6,9,-9,12,-12]){
   const x=Math.floor(ford[0]+ux*forward-uy*sideways);
   const y=Math.floor(ford[1]+uy*forward+ux*sideways);
   if(x<2||y<2||x>=W-2||y>=H-2)continue;
   const cell=y*W+x;
   if(S.wt[cell]===1||S.g[cell]||S.nd[cell])continue;
   if(S.us.some(u=>u&&u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<1.7))continue;
   const probe={x:x+.5,y:y+.5,t:1,sh:0};
   if(path(probe,goalNear(target,2)))return [x+.5,y+.5];
  }
 return null;
}
function campaignRaidersFordRaid(kinds,message){
 const enemy=tcOf(1),home=tcOf(0);
 if(!enemy||!home||S.over)return 0;
 let spawned=0;
 const defenders=campaignRaidersFordGuards(),threat=defenders[0]||null;
 const holdings=S.bs.filter(b=>b&&b.t===0&&b.hp>0&&
  ['lumber','mine','mill','house','bar','market','tc'].includes(b.k));
 const targets=[threat,...holdings,home].filter(Boolean);
 for(const kind of kinds){
  const preferred=threat||holdings[0]||home;
  const road=campaignRaidersFordRoadSpawn(preferred);
  const spot=road||spawnPos(enemy);if(!spot)continue;
  const u=addU(1,kind,spot[0],spot[1]);if(!u)continue;
  if(road){
   u.campaignPatrol='ford-crossing';
   cmp.d.raidersCrossings=(cmp.d.raidersCrossings||0)+1;
   if(!Array.isArray(cmp.d.raidersRoadSpawns))cmp.d.raidersRoadSpawns=[];
   if(cmp.d.raidersRoadSpawns.length<12)cmp.d.raidersRoadSpawns.push([spot[0],spot[1]]);
  }
  for(const target of targets){
   if(!target||target.hp<=0||!path(u,goalNear(target,Math.max(1,U[kind]?.rng||1))))continue;
   u.o='a';u.tg=target;u.guardTarget=null;u.p=[];u.rp=0;break;
  }
  spawned++;
 }
 if(spawned&&message)note(message);
 return spawned;
}
function campaignRaidersFordGuardRelief(){
 const defenders=campaignRaidersFordGuards();
 if(S.over||defenders.length<3)return 0;
 const original=new Set(S.us.map(u=>u.netId));
 grp(0,'spear',2);grp(0,'skirm',2);
 const arrivals=S.us.filter(u=>u&&u.t===0&&u.hp>0&&!original.has(u.netId));
 for(const u of arrivals){u.o='G';u.tg=defenders[0];u.p=[];u.rp=0;u.guardTarget=null}
 if(arrivals.length)note('The ford is secured! Four royal soldiers join your forward defenders before the enemy raids.');
 return arrivals.length;
}
// A shared reader keeps the displayed count and the victory threshold identical.
// Only cmpTick can award or revoke an objective.
function campaignMeasure(read,target,timed=false){
 return {read,target,timed,ok:()=>read()>=target};
}
// Beacon Passage uses physical merchant cogs. Ship and delivery IDs are
// saved with the ordinary campaign state; the cargo cannot be recreated by reload.
function campaignBeaconHarbour(){return S.bs.find(b=>b.t===0&&b.k==='dock'&&b.done&&b.hp>0)||null}
function campaignBeaconNear(boat,dock){const dx=Math.max(dock.x-boat.x,0,boat.x-dock.x-dock.s),dy=Math.max(dock.y-boat.y,0,boat.y-dock.y-dock.s);return Math.hypot(dx,dy)<=2.5}
function campaignBeaconSites(){
 const dock=campaignBeaconHarbour(),enemy=tcOf(1);if(!dock)return [];
 const water=campaignWaterRegions(),goal=goalNear(dock,1),cells=[];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const i=y*W+x,d=Math.hypot(x+.5-dock.x-dock.s/2,y+.5-dock.y-dock.s/2);
  if(d<20||d>46||water.labels[i]!==water.largest||S.wt[i]!==1||S.nd[i]||
     (enemy&&Math.hypot(x-enemy.x,y-enemy.y)<12)||S.us.some(u=>u.hp>0&&!u.ld&&Math.hypot(u.x-x-.5,u.y-y-.5)<1.5))continue;
  cells.push({x:x+.5,y:y+.5,score:Math.abs(d-34)});
 }
 cells.sort((a,b)=>a.score-b.score);const chosen=[];
 for(const c of cells.slice(0,64)){
  if(chosen.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<2))continue;
  const route=path({x:c.x,y:c.y,k:'cog',sh:1,t:0},goal);
  const end=route?.at(-1);if(!end||!goal(Math.floor(end[0]),Math.floor(end[1])))continue;
  chosen.push({...c,route});if(chosen.length===2)break;
 }
 return chosen;
}
function campaignBeaconDispatch(){
 if(cmp.d.beaconShips)return 0;
 const sites=campaignBeaconSites();if(sites.length!==2)return 0;
 const boats=[];for(const site of sites){
  const boat=addU(0,'cog',site.x,site.y);if(!boat)continue;
  boat.campaignConvoy='beacon-passage';boat.o='m';boat.tg=null;boat.p=site.route;boat.rp=1;boat.manualTradeMove=true;boat.tradePaused=false;boats.push(boat.netId);
 }
 if(boats.length!==2)return 0;
 cmp.d.beaconShips=boats;cmp.d.beaconDelivered=[];note('Two merchant cogs have entered the sound. Escort both to your harbour!');return boats.length;
}
function campaignBeaconDelivered(){const ids=cmp?.d?.beaconShips,delivered=cmp?.d?.beaconDelivered;return Array.isArray(ids)&&ids.length===2&&Array.isArray(delivered)?[...new Set(delivered.filter(id=>ids.includes(id)))]:[]}
function campaignBeaconFleetAdvance(){
 const ids=cmp.d.beaconShips;if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(id=>typeof id!=='string'))return;
 const delivered=cmp.d.beaconDelivered=campaignBeaconDelivered();
 if(ids.some(id=>!delivered.includes(id)&&!aliveUnits(0,'cog').some(u=>u.netId===id))){endGame('lose','A merchant cog was lost before reaching harbour');return}
 const docks=S.bs.filter(b=>b.t===0&&b.k==='dock'&&b.done&&b.hp>0);
 for(const boat of aliveUnits(0,'cog').filter(u=>ids.includes(u.netId)&&!delivered.includes(u.netId))){
  if(docks.some(d=>campaignBeaconNear(boat,d))){
   delivered.push(boat.netId);boat.o='i';boat.tg=null;boat.p=[];boat.manualTradeMove=false;boat.tradePaused=true;note('A merchant cog has reached safety. '+delivered.length+'/2 delivered.');continue;
  }
  if(!['i','m'].includes(boat.o)||boat.p?.length||boat.tradePaused)continue;
  for(const dock of docks){const route=path(boat,goalNear(dock,1));if(!route?.length)continue;boat.o='m';boat.tg=null;boat.p=route;boat.rp=1;boat.manualTradeMove=true;break}
 }
}
function campaignBeaconPursuit(count){
 const enemy=tcOf(1),boats=aliveUnits(0,'cog').filter(u=>u.campaignConvoy==='beacon-passage'&&!campaignBeaconDelivered().includes(u.netId));
 if(!enemy||!boats.length)return;
 const sites=raidShipPositions(enemy,count);
 for(let i=0;i<sites.length;i++){
  const [x,y]=sites[i],warship=addU(1,i%3===2?'fire':'longship',x,y);if(!warship)continue;
  const target=boats.slice().sort((a,b)=>d2(x,y,a)-d2(x,y,b)).find(b=>path(warship,goalNear(b,U[warship.k].rng||1)));
  if(target){warship.o='a';warship.tg=target;warship.p=[]}
 }
 note('Enemy corsairs are pursuing the merchant cogs!');
}
// Original ancient scenarios use the existing campaign clock, real production
// and living objective entities. Plans are also consumed by the test driver;
// they contain target requirements, never completion flags or simulated wins.
function ancientCampaign(spec){
 const p=spec.plan,goals=[];
 for(const [kind,count,label] of p.build||[])goals.push({id:'build-'+kind,t:label,sustained:true,...campaignMeasure(()=>cb(kind),count)});
 if(p.age!==undefined)goals.push({id:'age',t:p.ageLabel||'Reach the Bronze Age',ok:()=>S.age[0]>=p.age});
 for(const [kind,key,label,local] of p.research||[])goals.push({id:'tech-'+key,t:label,ok:()=>local?S.bs.some(b=>b.t===0&&b.k===kind&&b.done&&b.hp>0&&b[local[0]]===local[1]):!!S.tech[0][key]});
 for(const [kind,count,label] of p.units||[])goals.push({id:'unit-'+kind,t:label,sustained:true,...campaignMeasure(()=>aliveUnits(0,kind).length,count)});
 if(p.harvest)goals.push({id:'harvest',t:'Gather and deposit '+p.harvest+' resources',...campaignMeasure(()=>S.pl.gath,p.harvest)});
 if(p.hold)goals.push({id:'hold',t:'Protect the settlement for '+Math.floor(p.hold/60)+':00',...campaignMeasure(()=>cmp.t,p.hold,true)});
 if(p.target)goals.push({id:'target',t:'Destroy the marked enemy '+p.target[1],ok:()=>cmp.t>3&&typeof cmp.d.ancientTargetId==='string'&&!S.bs.some(b=>b.netId===cmp.d.ancientTargetId&&b.hp>0)});
 return {...spec,mt:spec.layout?0:3,msz:0,diff:2,aip:4,vm:0,goals,
  setup(){
   S.age[0]=spec.opening;S.age[1]=spec.enemyAge;S.res[0]={f:3500,w:4000,g:3500,s:600};S.res[1]={f:700,w:650,g:500,s:200};
   const home=tcOf(0),enemy=tcOf(1);
   if(home){for(let i=0;i<7;i++)put(0,'house',home.x-7+(i%3)*3,home.y+5+Math.floor(i/3)*3);
    for(const kind of spec.sites||[])put(0,kind,home.x+6,home.y-5);
    for(const [kind,n] of spec.force)grp(0,kind,n);
   }
   if(enemy){for(const [kind,n] of spec.defenders)grp(1,kind,n);
    if(p.target){if(isRomeCivilization(spec.en)&&p.target[0]==='tower')S.tech[1].rorWatchTower=1;const site=put(1,p.target[0],enemy.x-12,enemy.y+13);if(site){cmp.d.ancientTargetId=site.netId;site.hp=site.mh;}}
   }
   const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,1000);strategy.rn=Math.max(strategy.rn||0,1000)}
  },
  ev:[{at:15,do:()=>note(spec.signal)},...spec.raids.map(([at,types,message])=>({at,do:()=>raid(types.length,types,message)}))]
 };
}

const CAMP=[
{t:'First Hearth',b:'The old king is dead and three heirs claim the Crown of Ashford. You inherit only a Town Centre and a few villagers on a quiet plain. Build a real village: houses to grow, a lumber camp for wood, a barracks to raise soldiers. Nobody will trouble you here, so learn the ropes.',civ:0,en:1,mt:3,msz:0,seed:11,diff:0,aip:0,vm:0,noai:1,
 setup(){S.age[0]=1;S.res[0]={f:500,w:600,g:100,s:100}},
 advice:'Build near the woodline. Keep training villagers while your Barracks goes up.',
 goals:[{id:'h',t:'Build a House',ok:()=>cb('house')>=1},{id:'l',t:'Build a Lumber Camp',ok:()=>cb('lumber')>=1},{id:'v',t:'Have 10 villagers',sustained:true,...campaignMeasure(()=>cu('vil'),10)},{id:'b',t:'Build a Barracks',ok:()=>cb('bar')>=1},{id:'s',t:'Train 4 soldiers',...campaignMeasure(()=>cmil(0),4)}],
 ev:[{at:2,do:()=>note(buttonHint('Pan with the left stick to centre a villager under the reticle, then press A to select.','Click a villager to select them. Drag to select a group.'))},{at:14,do:()=>note(buttonHint('With villagers selected, aim at a tree and press A to send them chopping.','With villagers selected, right-click a tree to gather wood.'))},{at:32,do:()=>note(buttonHint('Hold RT for the command menu and pick Build, then House. Houses raise your population limit.','Press Q twice and click to build a House. Houses raise your population limit.'))},{when:()=>cb('house')>=1,do:()=>note('Good. A Lumber Camp beside the trees speeds up wood gathering.')},{when:()=>cb('lumber')>=1,do:()=>note(buttonHint('Train villagers at the Town Centre: D-pad Down selects it, then hold RT.','Press H to find your Town Centre, then Q to train a villager.'))},{when:()=>cu('vil')>=10,do:()=>note('Now build a Barracks and train soldiers there.')}]},
{t:'Raiders at the Ford',b:'Mongol raiders will use the shallow crossing north of your village to attack your farms. Build a Barracks, muster eight soldiers and survive until 8:00 for the king\'s relief column. The three original enemy waves now ride down reachable roads from the ford. Optional: station three living soldiers at the actual crossing to earn four royal troops guarding your forward defenders. The late relief still protects your Town Centre.',civ:1,en:2,mt:0,msz:0,seed:22,diff:0,aip:6,vm:0,
 setup(){S.age[0]=1;S.res[0]={f:500,w:500,g:200,s:0};campaignRaidersFord()},
 advice:'Leave a reserve at home before sending three soldiers to hold the ford.',
 goals:[{id:'b',t:'Build a Barracks',ok:()=>cb('bar')>=1},{id:'s',t:'Muster 8 soldiers',...campaignMeasure(()=>cmil(0),8)},{id:'t',t:'Survive until 8:00',...campaignMeasure(()=>cmp.t,480,true)},{id:'fordguard',t:'Optional: Guard the real river ford with 3 soldiers',optional:true,ok:()=>campaignRaidersFordGuardReady()}],
 ev:[{at:8,do:()=>note('Scout the shallow river crossing. Three real soldiers at the ford can rally four early royal guards, but defending the village is still essential.')},{at:150,do:()=>campaignRaidersFordRaid(['skirm','scout','skirm','scout','skirm'],'Raiders are advancing across the ford toward your village!')},{at:270,do:()=>campaignRaidersFordRaid(['mil','skirm','mil','skirm','mil','skirm'],'A second raiding party is crossing the ford!')},{at:390,do:()=>campaignRaidersFordRaid(['mil','skirm','scout','mil','skirm','scout','mil','skirm'],'The largest ford raid has begun. The relief column is almost here!')},{at:445,do:()=>campaignReliefColumn()},{when:()=>cmp.d.fordguard===1&&campaignRaidersFordGuardReady(),do:()=>campaignRaidersFordGuardRelief()}]},
{t:'The Feudal Frontier',b:'A rival lord fortifies the border. Advance through the Feudal and Castle Ages, open a Market and build two Towers. Small raids will test each new defensive line before the final attack. Optionally place a completed Outpost ahead of the Town Centre, toward the rival frontier, to call in a four-soldier watch garrison.',civ:3,en:5,mt:1,msz:1,seed:33,diff:1,aip:2,vm:0,
 setup(){S.res[0]={f:1300,w:500,g:300,s:200}},
 advice:'Secure stone for both Towers before spending resources on the Castle Age.',
 goals:[{id:'f',t:'Reach the Feudal Age',ok:()=>S.age[0]>=1},{id:'t',t:'Build 2 Towers',...campaignMeasure(()=>cb('tower'),2)},{id:'m',t:'Build a Market',ok:()=>cb('market')>=1},{id:'c',t:'Reach the Castle Age',ok:()=>S.age[0]>=2},{id:'frontierwatch',t:'Optional: Fortify the forward frontier with an Outpost',optional:true,ok:()=>!!campaignFrontierWatchpost()}],
 ev:[{at:10,do:()=>note('Advancing an age is done at the Town Centre and needs the right buildings first.')},{when:()=>S.age[0]>=1,do:()=>note('Feudal Age reached. Towers need stone: put villagers on a stone mine.')},{at:660,do:()=>raid(8,['mil','spear','arc','mil','spear','arc','mil','arc'],'A border patrol is marching on your lands!',campaignFrontierRaidTarget('late'))},{at:205,when:()=>S.age[0]>=1&&cb('tower')>=1,do:()=>raid(3,['scout','mil','spear'],'A rival scouting party tests your first defensive Tower!',campaignFrontierRaidTarget('first'))},{at:390,when:()=>cb('tower')>=2&&cb('market')>=1,do:()=>raid(5,['mil','arc','spear','scout','mil'],'The rival launches a second raid at the fortified Market road!',campaignFrontierRaidTarget('market'))},{when:()=>cmp.d.frontierwatch===1&&!!campaignFrontierWatchpost(),do:()=>campaignFrontierWatchReinforcement()}]},
{t:'The Relic Road',b:'Three sacred shrines mark the inland road to Ashford, with one relic at each real reachable site. Build a Monastery and return all three with your two Monks. Four spearmen and two skirmishers can escort the pilgrims. Once the first relic reaches home, Turkish trackers pursue the Monks. Optional: defeat those actual trackers to earn a third Monk and two royal spearmen. A later raiding party will also threaten your settlement.',civ:8,en:9,mt:0,msz:1,seed:44,diff:1,aip:3,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:600,w:600,g:500,s:300};grp(0,'mon',2);grp(0,'spear',4);grp(0,'skirm',2);campaignRelicRoadShrines()},
 advice:'Send guards ahead of the Monks. A carried relic only counts once deposited.',
 goals:[{id:'m',t:'Build a Monastery',ok:()=>cb('monastery')>=1},{id:'r',t:'Hold 3 relics in your Monasteries',sustained:true,...campaignMeasure(()=>S.rel.filter(q=>q.m&&q.m.t===0&&q.m.done&&q.m.hp>0).length,3)},{id:'trackers',t:'Optional: Defeat the Turkish relic trackers',optional:true,ok:()=>campaignRelicRoadHuntersDefeated()}],
 ev:[{at:6,do:()=>note('Your Monks must recover three real relics. Use the supplied spearmen and skirmishers to escort them; enemy trackers will respond to the first delivery.')},{at:420,do:()=>raid(4,['scout','skirm','scout','skirm'],'Turkish scouts are probing your lands. Protect your monks!')},{when:()=>campaignRelicRoadDeposited()>=1,do:()=>campaignRelicRoadPursuit()},{when:()=>cmp.d.trackers===1,do:()=>campaignRelicRoadPilgrimRelief()}]},
{t:'Siege of Kronburg',b:'The Byzantine lord holds Kronburg behind a Castle and two flank Towers. Keep the original three rams alive and use your twenty escorts to defeat the garrison. Destroy the Castle and Town Centre to win. Optional: destroy BOTH marked flank Towers before the Castle drops below 65% health to disrupt its reserves. If you rush the Castle directly, a full garrison will sortie to attack your battering rams; with the towers silenced, only two spearmen arrive.',civ:5,en:3,mt:3,msz:1,seed:55,diff:1,aip:5,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:300,w:400,g:300,s:200};grp(0,'ram',3);grp(0,'spear',8);grp(0,'arc',8);grp(0,'knight',4);const e=tcOf(1);if(e){if(put(1,'castle',e.x-7,e.y+8))cmp.d.cas=1;const ids=[];for(const [dx,dy] of [[-4,12],[-11,5]]){const tower=put(1,'tower',e.x+dx,e.y+dy);if(tower){tower.campaignFlank='kronburg';ids.push(tower.netId)}}cmp.d.kronburgFlankIds=ids;grp(1,'spear',6);grp(1,'arc',4);S.age[1]=2}},
 advice:'Screen the starting rams with infantry and silence the flank Towers first.',
 goals:[{id:'c',t:'Destroy the enemy Castle',ok:()=>cmp.d.cas&&cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)},{id:'t',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)},{id:'flanks',t:'Optional: Silence both flank Towers before the Castle breach',optional:true,ok:()=>campaignKronburgFlanksSilenced()}],
 ev:[{at:5,do:()=>note('Kronburg Towers cover the fortress approaches. Both flank Towers must fall before the Castle breach if you want to disrupt the reserve.')},{at:90,do:()=>note('Guard your rams with spearmen and use archers to thin the garrison. At 65% Castle health, the surviving reserve counterattacks.')},{when:()=>campaignKronburgCastleBreached(),do:()=>campaignKronburgCastleSortie()}]},
{t:'The Last Crown',b:'Only two claimants remain. Both kingdoms muster in Castle Age with equal resources. Protect your King, build siege weapons and escort troops, break the jarl\'s Town Centre if he garrisons, then defeat the enemy King. Optional: build a completed forward Outpost on the enemy approach and defend it with three living land soldiers to rally five royal guards.',civ:0,en:7,mt:2,msz:1,seed:66,diff:2,aip:1,vm:3,
 setup(){S.age[0]=S.age[1]=2;S.res[0]={f:800,w:1200,g:500,s:150};S.res[1]={f:800,w:1200,g:500,s:150}},
 advice:'Shelter your King. Train Frankish Knights at a Stable and escort two or three Rams; let the mobile army hunt the rival King.',
 goals:[{id:'k',t:'Slay the enemy King',ok:()=>cmp.t>3&&!S.us.some(u=>u&&Number.isInteger(u.t)&&u.t===1&&u.k==='king'&&u.hp>0)},{id:'royalstandard',t:'Optional: Defend a forward Outpost with 3 land soldiers',optional:true,ok:()=>campaignLastCrownRoyalStandardReady()}],
 ev:[{at:6,do:()=>note('If your King falls, the mission is lost. Keep him inside your Town Centre if attacked.')},{at:60,do:()=>note('A forward Outpost guarded by three land soldiers can rally a royal escort. You still need to defeat the rival King.')},{at:600,do:()=>note('The jarl keeps his King close to his Town Centre.')},{when:()=>cmp.d.royalstandard===1&&campaignLastCrownRoyalStandardReady(),do:()=>campaignLastCrownRoyalGuard()}]}
,
{t:'The Northern Watch',b:'Snow has closed the northern roads. Keep a real Watch Tower standing and six living ranged defenders in service until the ten-minute relief signal; rebuilding destroyed defenses matters. Build Houses for your army and a Barracks before an Archery Range. Optional: place a second Tower along the forward pine line and station three ranged troops nearby to light the beacon and summon four royal defenders. Expect later raids to strike that forward position.',civ:5,en:2,mt:5,msz:1,seed:77,diff:1,aip:6,vm:0,
 setup(){S.age[0]=1;S.res[0]={f:600,w:600,g:250,s:150}},
 advice:'Replace fallen archers before relief arrives. Siege crews cannot fill the six posts.',
 goals:[{id:'t',t:'Keep a completed Watch Tower standing',sustained:true,ok:()=>cb('tower')>=1},{id:'a',t:'Keep 6 ranged soldiers alive',sustained:true,...campaignMeasure(()=>aliveUnits(0).filter(u=>U[u.k].rng>=4&&!U[u.k].sh&&!['vil','mon','missionary','king','ram','mang','scor','treb','bomb'].includes(u.k)).length,6)},{id:'s',t:'Survive until 10:00',...campaignMeasure(()=>cmp.t,600,true)},{id:'beacon',t:'Optional: Secure the pine-line Tower with 3 nearby ranged troops',optional:true,ok:()=>campaignNorthernBeaconReady()}],
 ev:[{at:90,do:()=>raid(4,['scout','skirm','scout','skirm'],'Scouts have been spotted beyond the trees!')},{at:240,do:()=>raid(7,['mil','skirm','scout','mil','skirm','scout','mil'],'The main raiding force is approaching the northern Watch Tower!',campaignNorthernBeaconTower())},{at:420,do:()=>raid(8,['mil','spear','arc','mil','spear','arc','scout','scout'],'A final wave is testing the northern defences!',campaignNorthernBeaconTower())},{when:()=>cmp.d.beacon===1&&campaignNorthernBeaconReady(),do:()=>campaignNorthernBeaconRelief()}]},
{t:'Crossing at Redwater',b:'The Redwater trade road is under attack. Build a Market and two Towers, defend the crossing through eight minutes, and escort at least one merchant cart from the far checkpoint into your Market. If both merchants fall, the road is lost.',civ:3,en:8,mt:7,msz:1,seed:88,diff:1,aip:2,vm:0,
 setup(){S.age[0]=1;S.res[0]={f:700,w:700,g:350,s:250}},
 advice:'Clear the route into your Market. A surviving cart still has to reach it.',
 goals:[{id:'m',t:'Build a Market',ok:()=>cb('market')>=1},{id:'t',t:'Build 2 Towers',...campaignMeasure(()=>cb('tower'),2)},{id:'s',t:'Hold the crossing for 8:00',...campaignMeasure(()=>cmp.t,480,true)},{id:'caravan',t:'Escort a Redwater Trade Cart safely into your Market',ok:()=>campaignRedwaterCartArrived()}],
 ev:[{at:100,do:()=>raid(5,['scout','mil','scout','mil','arc'],'The enemy is probing the river crossing.')},{at:260,do:()=>raid(8,['mil','spear','arc','mil','spear','arc','scout','scout'],'A larger force is advancing along the trade road.')},{at:390,do:()=>note('Keep villagers away from the front line while your towers and soldiers hold the crossing.')},{at:405,when:()=>cb('market')>=1,do:()=>campaignRoadCaravan()},{at:435,when:()=>cmp.e[3]&&!cmp.d.caravan,do:()=>note('The caravan needs an escort! Keep your soldiers near the Trade Carts until at least one enters your Market.')}]},
{t:'Crown of Ashford',b:'The rival claimant holds Ashford behind a Castle and two signal towers. Defeat the garrison, destroy the real Castle, then break the rival Town Centre to claim the capital. Optional: silence both marked signal towers to rally six royal escorts, or build a completed forward Siege Workshop near the hostile Castle to call in a Ram and four guards. Rear-area Workshops do not qualify. Expect a final counterattack when the Castle falls.',civ:0,en:1,mt:0,msz:2,seed:99,diff:2,aip:1,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:900,w:900,g:700,s:500};grp(0,'knight',6);grp(0,'arc',10);grp(0,'ram',3);const e=tcOf(1);if(e){put(1,'castle',e.x-7,e.y+8);const ids=[];for(const [dx,dy] of [[-4,12],[-11,5]]){const tower=put(1,'tower',e.x+dx,e.y+dy);if(tower){tower.campaignSignal='ashford';ids.push(tower.netId)}}cmp.d.ashfordSignalIds=ids;grp(1,'knight',5);grp(1,'arc',8);S.age[1]=2}},
 advice:'Break the two signal towers and build a Siege Workshop near the Castle.',
 goals:[{id:'castle',t:'Destroy Ashford Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0)},{id:'tc',t:'Destroy the rival Town Centre',ok:()=>cmp.t>3&&!tcOf(1)},{id:'signals',t:'Optional: Destroy both Ashford signal towers',optional:true,ok:()=>campaignAshfordSignalsDisabled()},{id:'forwardcamp',t:'Optional: Establish a forward Siege Workshop near Ashford Castle',optional:true,ok:()=>!!campaignAshfordForwardSiegeCamp()}],
 ev:[{at:5,do:()=>note('Ashford Castle must fall before you can claim the capital. Protect your rams with archers and cavalry.')},{at:120,do:()=>note('The two enemy signal towers can be destroyed for a real royal siege escort. They are optional, but the Castle and Town Centre are not.')},{when:()=>cmp.d.signals===1,do:()=>campaignAshfordSignalRelief()},{when:()=>cmp.d.forwardcamp===1&&!!campaignAshfordForwardSiegeCamp(),do:()=>campaignAshfordForwardSiegeRelief()},{when:()=>cmp.d.castle===1&&!!tcOf(1),do:()=>campaignAshfordCastleSortie()},
 {when:()=>cmp.d.castle===1&&cmp.t>=120,do:()=>campaignRoyalFinalColumn(8,['treb','treb','treb','knight','knight','knight','knight','spear','spear','spear','spear','spear','spear','spear','spear','xbow','xbow','xbow','xbow','xbow','xbow','xbow','xbow'])}]},
{t:'Siege of Greywatch',b:'Greywatch blocks the royal road behind a Castle and a signal Tower. Breach and destroy the real Castle, then demolish the rival Town Centre. Optional: destroy its marked relay Tower before 4:00 to disrupt the cavalry reinforcement signal and reduce the raid on your economy. Once the Castle is badly damaged, enemy siege hunters will attack your Battering Rams and Siege Workshop. Protect your rams with Guard, gather wood and gold for replacements, and research Crossbowman at an Archery Range.',civ:0,en:3,mt:1,msz:1,seed:910,diff:1,aip:1,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:1100,w:900,g:650,s:450};grp(0,'knight',5);grp(0,'arc',8);grp(0,'ram',2);const war=S.ai[1];if(war){war.nx=Math.max(war.nx||0,900);war.rn=Math.max(war.rn||0,900)}const e=tcOf(1);if(e){S.age[1]=2;S.res[1]={f:900,w:700,g:500,s:300};put(1,'castle',e.x-7,e.y+7);const relay=put(1,'tower',e.x-4,e.y+11);if(relay){relay.campaignRelay='greywatch';cmp.d.greywatchRelayId=relay.netId}grp(1,'spear',5);grp(1,'arc',6);grp(1,'ram',1)}},
 advice:'Strike the relay before four minutes to cut off reinforcements.',
 goals:[{id:'castle',t:'Destroy Greywatch Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b&&b.t===1&&b.k==='castle'&&b.hp>0)},{id:'greywatch',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)},{id:'relay',t:'Optional: Silence Greywatch relay Tower before 4:00',optional:true,ok:()=>campaignGreywatchRelaySabotaged()}],
 ev:[{at:90,do:()=>note('Greywatch is reinforced. Destroy its relay Tower before 4:00 to weaken the cavalry attack. Shield your rams when the Castle is breached.')},{at:240,do:()=>campaignGreywatchReinforcements()},{when:()=>campaignGreywatchCastleBreached(),do:()=>campaignGreywatchSiegeHunters()}]},
{t:'The King’s Road',b:'The northern royal road needs supplies, not just walls. Establish a Market and raise two Towers; your starting stone only covers the first Tower, so mine or trade for more. After five minutes the Market quartermaster will collect 150 wood and 75 stone for repairs once the towers stand. Fund that real supply contract, then hold the road until 8:00.',civ:3,en:2,mt:0,msz:1,seed:911,diff:1,aip:4,vm:0,
 setup(){S.age[0]=1;S.res[0]={f:700,w:800,g:250,s:150};grp(0,'mil',4);grp(0,'arc',4);const e=tcOf(1);if(e){S.age[1]=1;S.res[1]={f:600,w:500,g:250,s:100};grp(1,'scout',3);grp(1,'mil',4)}},
 advice:'Reserve 150 wood and 75 stone for roadworks after raising the Market.',
 goals:[{id:'roadmarket',t:'Build a Market',ok:()=>cb('market')>=1},{id:'roadtowers',t:'Build 2 Towers',...campaignMeasure(()=>cb('tower'),2)},{id:'roadtime',t:'Hold the road for 8:00',...campaignMeasure(()=>cmp.t,480,true)},{id:'roadsupply',t:'Fund royal roadworks with 150 wood and 75 stone at the Market',ok:()=>!!cmp.e[3]}],
 ev:[{at:70,do:()=>raid(4,['scout','mil','scout','mil'],'Scouts are probing your outer farms.')},{at:200,do:()=>raid(7,['mil','spear','arc','scout','mil','arc','spear'],'A larger raiding party is approaching.')},{at:360,do:()=>raid(8,['knight','arc','spear','knight','arc','mil','spear','arc'],'The enemy commits its main raiding force.')},{at:300,when:()=>cb('market')>=1&&cb('tower')>=2&&can(0,{w:150,s:75}),do:()=>campaignKingsRoadSupply()}]},
{t:'The Reliquary Trail',b:'Your Monastery and two Monks are ready. Two sacred relics lie along the Mediterranean shore, each watched by an enemy scouting patrol. Escort your Monks, outfight or evade the scouts, and bring both relics home while reinforcements hunt your pilgrims. Optional: establish a forward Outpost on your bank to rally four royal escorts.',civ:1,en:0,mt:7,msz:1,seed:912,diff:1,aip:2,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:800,w:650,g:650,s:250};const tc=tcOf(0);if(tc)put(0,'monastery',tc.x+8,tc.y+4);grp(0,'mon',2);grp(0,'mil',4);grp(0,'arc',4);
// The two authored relics are the entire objective. Leave no random map
// relics behind as an easier, unguarded shortcut around the pilgrim trail.
S.rel.length=0;const hx=tc?tc.x+tc.s*.5:W*.15,hy=tc?tc.y+tc.s*.5:H*.85,dx=W*.5-hx,dy=H*.5-hy,dist=Math.hypot(dx,dy)||1;
 for(const side of [-1,1]){
  let placed=false;
  for(const forward of [24,26,22,28,20,30,32]){
   if(placed)break;
   for(const lateral of [12,10,14,8,16]){
    if(placed)break;
    for(const offset of [0,-2,2,-4,4]){
     const x=Math.round(hx+dx/dist*forward-dy/dist*(side*lateral+offset)),y=Math.round(hy+dy/dist*forward+dx/dist*(side*lateral+offset)),cell=y*W+x;
     if(x<3||y<3||x>=W-3||y>=H-3||S.g[cell]||S.wt[cell]||S.nd[cell])continue;
     if(S.rel.some(q=>Math.hypot(q.x-x-.5,q.y-y-.5)<5))continue;
     // A dry tile is not enough: Monks must be able to walk there using
     // ordinary land pathfinding on the seeded Mediterranean coastline.
     const pilgrim=aliveUnits(0,'mon').find(u=>!u.ld);
     if(!pilgrim||!path(pilgrim,gp(x+.5,y+.5,.8)))continue;
     S.rel.push({rl:1,x:x+.5,y:y+.5,c:null,m:null});placed=true;break;
    }
   }
  }
 }const e=tcOf(1);if(e){S.age[1]=2;grp(1,'knight',4);grp(1,'arc',5)}campaignReliquarySentries()},
 advice:'Scout the shore with an escort before committing both Monks.',
 goals:[{id:'relics',t:'Return both relics to your Monastery',sustained:true,...campaignMeasure(()=>S.rel.filter(r=>r.m&&r.m.t===0&&r.m.done&&r.m.hp>0).length,2)},{id:'trailpost',t:'Optional: Build a completed forward Outpost on the pilgrim shore road',optional:true,ok:()=>!!campaignReliquaryWaystation()}],
 ev:[{at:15,do:()=>note('The relics are watched by Scout Cavalry. Clear their patrols with soldiers before sending vulnerable Monks down the shore road.')},{at:55,do:()=>campaignReliquaryPatrol()},{at:130,do:()=>campaignReliquaryPatrol()},{at:220,do:()=>raid(5,['scout','knight','arc','knight','arc'],'Enemy reinforcements have reached your supply road.')},{when:()=>cmp.d.trailpost===1,do:()=>campaignReliquaryEscort()}]},
{t:'The Golden Coast',b:'A rival admiral controls the fishing grounds while a coastal lord threatens your settlement. Build a Dock to rally one allied Fire Ship, then train at least three War Galleys and muster twelve land soldiers. Destroy the enemy Dock to stop his sea reinforcements and rally coastal volunteers (optional). Protect your home, defeat the coastal lord and destroy his Town Centre.',civ:2,en:6,mt:7,msz:1,seed:913,diff:1,aip:5,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:650,w:850,g:500,s:200};const tc=tcOf(0);if(tc){for(let i=0;i<4;i++)put(0,'house',tc.x-7+(i%2)*3,tc.y-7+Math.floor(i/2)*3);grp(0,'gal',2);grp(0,'fish',2);grp(0,'spear',6);grp(0,'arc',5)}const e=tcOf(1);if(e){S.age[1]=2;S.res[1]={f:600,w:650,g:500,s:200};put(1,'dock',e.x-7,e.y+2);grp(1,'gal',3);grp(1,'spear',7);grp(1,'arc',5);grp(1,'ram',2)}},
 advice:'Keep the opening Galleys near your Dock; assemble Fire Ships, pay for Medium Warships, then attack together. Fund land reinforcements with a Market.',
 goals:[{id:'dock',t:'Build a Dock',ok:()=>cb('dock')>=1},{id:'fleet',t:'Have 3 War Galleys alive',sustained:true,...campaignMeasure(()=>aliveUnits(0,'gal').length,3)},{id:'army',t:'Have 12 land soldiers alive',sustained:true,...campaignMeasure(()=>aliveUnits(0).filter(u=>U[u.k].dmg>0&&!U[u.k].sh&&!['vil','king','mon'].includes(u.k)).length,12)},{id:'blockade',t:'Optional: Destroy the enemy Dock',optional:true,ok:()=>cmp.t>3&&!S.bs.some(b=>b&&b.t===1&&b.k==='dock'&&b.hp>0)},{id:'win',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)}],
 ev:[{at:20,do:()=>note('Escort your Fishing Ships with the opening Galleys. A completed Dock rallies one allied Fire Ship, but you must train War Galleys yourself.')},{when:()=>cmp.d.dock===1,do:()=>campaignCoastHarbourPatrol()},{at:150,do:()=>raid(3,['scout','arc','spear'],'Coastal raiders are attacking the settlement!')},{at:150,when:()=>S.bs.some(b=>b&&b.t===1&&b.k==='dock'&&b.hp>0),do:()=>raid(2,['gal','gal'],'Enemy war galleys sail from the hostile harbour!')},{at:300,do:()=>raid(6,['ram','knight','arc','spear','knight','arc'],'The coastal lord commits his land siege!')},{at:300,when:()=>S.bs.some(b=>b&&b.t===1&&b.k==='dock'&&b.hp>0),do:()=>raid(1,['gal'],'The rival admiral sends another war galley!')},{when:()=>cmp.d.blockade===1,do:()=>campaignCoastLandingRelief()}]},
{t:'The Strait\'s Last Relic',b:'An enemy-held abbey guards a stolen relic across the strait. Build a Monastery and recover two relics to rally the Pilgrim Guard and its two allied Battering Rams. Protect your sanctuary while the siege column destroys the hostile Castle and Town Centre. Enemy raiders will test both your land army and fleet.',civ:2,en:6,mt:7,msz:1,seed:914,diff:2,aip:5,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:750,w:750,g:650,s:350};const home=tcOf(0);if(home)for(let i=0;i<4;i++)put(0,'house',home.x-7+(i%2)*3,home.y-6+Math.floor(i/2)*3);grp(0,'mon',2);grp(0,'gal',3);grp(0,'spear',7);grp(0,'arc',6);const e=tcOf(1);if(e){S.age[1]=2;S.res[1]={f:650,w:700,g:600,s:350};put(1,'castle',e.x-7,e.y+7);put(1,'dock',e.x-7,e.y+2);const abbey=put(1,'monastery',e.x-14,e.y+5);if(abbey){const stolen=S.rel.find(q=>q&&q.rl&&!q.c&&!q.m);if(stolen){stolen.x=abbey.x+1;stolen.y=abbey.y+1;stolen.m=abbey}}grp(1,'gal',3);grp(1,'spear',7);grp(1,'arc',6)}},
 advice:'Escort each relic home and protect the Monastery during the siege.',
 goals:[{id:'monastery',t:'Build a Monastery',ok:()=>cb('monastery')>=1},{id:'relics',t:'Hold 2 relics in your Monasteries',sustained:true,...campaignMeasure(()=>S.rel.filter(q=>q.m&&q.m.t===0&&q.m.done&&q.m.hp>0).length,2)},{id:'castle',t:'Destroy the enemy Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)},{id:'tc',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)}],
 ev:[{at:20,do:()=>note('Keep your monks behind the army and return relics to a completed Monastery.')},{at:150,do:()=>raid(5,['gal','gal','scout','spear','arc'],'The enemy fleet is probing the strait!')},{at:300,do:()=>raid(7,['ram','knight','arc','spear','gal','gal','arc'],'A combined assault is approaching the crossing!')},{at:480,do:()=>raid(8,['ram','ram','knight','knight','arc','spear','gal','gal'],'The enemy commits its reserve. Hold the shore!')},{when:()=>cmp.t>12&&!S.bs.some(b=>b&&b.t===1&&b.k==='monastery'&&b.hp>0),do:()=>note('The seized monastery is down. The stolen relic can now be recovered!')},{when:()=>cmp.d.relics===1,do:()=>campaignStraitPilgrimGuard()}]},
{t:'The Siege of Tidewatch',b:'The royal fleet has secured the outer coast, but Tidewatch still controls the harbour and the road inland. You have two Fire Ships to contest its war galleys. Destroy the enemy Dock to cut off sea reinforcements and seize supplies (optional). Build a Siege Workshop and muster two Bombard Cannons. Breaking the Castle outer defences calls in an allied Trebuchet column with a real infantry escort. Destroying the Castle then rallies a royal guard for your own Town Centre. Protect the siege column to destroy the enemy capital.',civ:2,en:6,mt:7,msz:1,seed:915,diff:2,aip:4,vm:0,
 setup(){S.age[0]=3;S.res[0]={f:1500,w:1400,g:1300,s:650};const p=tcOf(0);if(p){put(0,'castle',p.x+7,p.y+6);put(0,'tower',p.x+8,p.y-5);put(0,'tower',p.x+8,p.y+13);for(let i=0;i<5;i++)put(0,'house',p.x-7+(i%3)*3,p.y-7+Math.floor(i/3)*3);grp(0,'knight',5);grp(0,'xbow',10);grp(0,'spear',6);grp(0,'ram',2);grp(0,'fire',2)}const war=S.ai[1];if(war){war.nx=Math.max(war.nx||0,1800);war.rn=Math.max(war.rn||0,1800)}const e=tcOf(1);if(e){S.age[1]=3;S.res[1]={f:1100,w:900,g:900,s:500};put(1,'castle',e.x-8,e.y+8);put(1,'tower',e.x-5,e.y+12);put(1,'tower',e.x-12,e.y+6);put(1,'dock',e.x-11,e.y+5);grp(1,'gal',2);grp(1,'knight',6);grp(1,'xbow',8);grp(1,'bomb',2)}},
 advice:'Train Trebuchets at your starting Castle while you research Chemistry for Bombard Cannons. Screen both with soldiers and fund replacements through the Market.',
 goals:[{id:'workshop',t:'Build a Siege Workshop',ok:()=>cb('siege')>=1},{id:'bombards',t:'Muster 2 Bombard Cannons',...campaignMeasure(()=>aliveUnits(0,'bomb').length,2)},{id:'harbour',t:'Optional: Destroy the enemy Dock',optional:true,ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='dock'&&b.hp>0)},{id:'castle',t:'Destroy Tidewatch Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)},{id:'tc',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)}],
 ev:[{at:20,do:()=>note('Tidewatch is an Imperial Age siege. Your fortified camp has housing and two watchtowers covering the approaches. Keep a few Spearmen and Crossbowmen protecting the Town Centre while your main force escorts Bombard Cannons.')},{at:90,do:()=>raid(6,['knight','knight','xbow','spear','xbow','scout'],'Tidewatch cavalry are raiding your supply road!')},{at:240,do:()=>raid(8,['ram','bomb','knight','xbow','spear','knight','xbow','ram'],'The harbour garrison launches a coordinated counter-attack!')},{at:420,do:()=>raid(7,['bomb','ram','knight','knight','xbow','spear','xbow'],'Enemy reinforcements are attempting to break your siege!')},{at:345,when:()=>S.bs.some(b=>b.t===1&&b.k==='dock'&&b.hp>0),do:()=>raid(2,['gal','gal'],'Tidewatch war galleys are sailing from the harbour!')},{when:()=>cmp.d.harbour===1,do:()=>{S.res[0].w+=180;S.res[0].g+=100;note('Harbour secured! Captured ship stores provide 180 wood and 100 gold. Enemy sea reinforcements are cut off.')}},{when:()=>cmp.d.castle===1,do:()=>campaignTidewatchReserve()},{when:()=>campaignTidewatchSiegeBreachReady(),do:()=>campaignTidewatchBreachColumn()},
 {when:()=>cmp.d.castle===1&&cmp.t>=250,do:()=>campaignRoyalFinalColumn(14,['treb','treb','treb','treb','knight','knight','knight','knight','knight','knight','knight','knight','spear','spear','spear','spear','spear','spear','spear','spear','spear','spear','xbow','xbow','xbow','xbow','xbow','xbow','xbow','xbow','xbow','xbow'])}]},
{t:'The Bridge at Blackwood',b:'The shallow Blackwood ford is the northern army\'s last supply route. Keep two Towers and six wall sections standing until the eight-minute relief signal; rebuilding lost defenses matters. Optional: build both Towers and at least three walls on your bank overlooking the real forest ford to rally six royal defenders. Later enemy siege waves will target the fortified bridgehead before your settlement.',civ:0,en:1,mt:1,msz:1,seed:916,diff:1,aip:3,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:900,w:1200,g:450,s:450};grp(0,'mil',6);grp(0,'spear',6);grp(0,'arc',7);const e=tcOf(1);if(e){S.age[1]=1;S.res[1]={f:900,w:650,g:350,s:150};grp(1,'spear',6);grp(1,'arc',5)}campaignBlackwoodFord()},
 advice:'Build three wall sections beside the ford Towers and keep six standing overall.',
 goals:[{id:'tower',t:'Keep 2 completed Towers standing',sustained:true,...campaignMeasure(()=>S.bs.filter(b=>b.t===0&&b.k==='tower'&&b.done&&b.hp>0).length,2)},{id:'wall',t:'Keep 6 completed Wall sections standing',sustained:true,...campaignMeasure(()=>S.bs.filter(b=>b.t===0&&b.k==='wall'&&b.done&&b.hp>0).length,6)},{id:'hold',t:'Hold Blackwood for 8:00',...campaignMeasure(()=>cmp.t,480,true)},{id:'bridgehead',t:'Optional: Secure the forest ford with 2 Towers and 3 nearby walls',optional:true,ok:()=>campaignBlackwoodBridgeReady()}],
 ev:[{at:20,do:()=>note('Scout the shallow forest ford. Towers and three walls on your home-side bank earn six royal defenders; all six required wall sections and both Towers must survive until relief.')},{at:65,do:()=>raid(5,['scout','mil','spear','scout','arc'],'Blackwood scouts are testing the outer farms!')},{at:155,do:()=>raid(7,['mil','spear','arc','scout','mil','arc','spear'],'The first serious raid is moving up the forest road!')},{at:260,do:()=>raid(8,['knight','spear','arc','knight','mil','arc','spear','ram'],'Enemy cavalry and siege are approaching the crossing!',campaignBlackwoodBridgeTower())},{at:365,do:()=>raid(9,['ram','knight','knight','spear','arc','mil','arc','spear','scout'],'A combined force is pushing for the Town Centre!',campaignBlackwoodBridgeTower())},{at:435,do:()=>raid(10,['ram','ram','knight','knight','spear','arc','mil','arc','spear','knight'],'The final assault has begun. Hold until the relief signal!',campaignBlackwoodBridgeTower())},{when:()=>cmp.d.bridgehead===1,do:()=>campaignBlackwoodBridgeRelief()}]},
{t:'The Causeway Muster',b:'The rival guards the last road over the strait. Scout your bank, build a Dock and field three War Galleys. The completed Dock rallies one Fire Ship; securing a fleet signals mounted and infantry relief. Raise two Towers; putting one by each ford optionally earns a guarded royal siege ram. Break the real enemy Castle and Town Centre to reopen the Causeway.',civ:2,en:6,mt:7,layout:12,msz:1,seed:917,diff:2,aip:5,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:1000,w:1100,g:750,s:400};const home=tcOf(0);if(home)for(let i=0;i<4;i++)put(0,'house',home.x-7+(i%2)*3,home.y-7+Math.floor(i/2)*3);grp(0,'knight',4);grp(0,'spear',6);grp(0,'arc',8);grp(0,'ram',2);const e=tcOf(1);if(e){S.age[1]=2;S.res[1]={f:1000,w:900,g:700,s:350};put(1,'castle',e.x-8,e.y+8);put(1,'tower',e.x-5,e.y+12);put(1,'tower',e.x-12,e.y+6);grp(1,'knight',5);grp(1,'spear',6);grp(1,'arc',8);grp(1,'ram',2)}for(const gy of [.34,.42,.66]){const y=Math.floor(H*gy),cx=Math.round(W*.38+y*.24+Math.sin(y*.055)*2.2+Math.sin(y*.13)*.8);let placed=false;for(let dx=-3;dx<=3&&!placed;dx++){const x=cx+dx,i=y*W+x;if(x>1&&x<W-1&&S.wt[i]===1&&!S.nd[i]){addU(1,'gal',x+.5,y+.5);placed=true}}}},
 advice:'Cover both crossings with Towers, keep workers on safe nearby resources, and research Blacksmith upgrades before the final escorted Ram assault.',
 goals:[{id:'dock',t:'Build a Dock',ok:()=>cb('dock')>=1},{id:'fleet',t:'Have 3 War Galleys alive',sustained:true,...campaignMeasure(()=>aliveUnits(0,'gal').length,3)},{id:'towers',t:'Build 2 completed Towers',...campaignMeasure(()=>S.bs.filter(b=>b.t===0&&b.k==='tower'&&b.done&&b.hp>0).length,2)},{id:'castle',t:'Destroy the enemy Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)},{id:'tc',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)},{id:'fords',t:'Optional: Secure both Causeway fords with Towers',optional:true,ok:()=>!!campaignCausewayFordTower(.22)&&!!campaignCausewayFordTower(.78)}],
 ev:[{at:20,do:()=>note('Scout your shoreline with a Knight before ordering a Dock. Towers overlooking the north and south fords earn a guarded siege column.')},{when:()=>cmp.d.dock===1,do:()=>campaignCausewayHarbourEscort()},{when:()=>cmp.d.fleet===1,do:()=>campaignCausewayFleetRelief()},{when:()=>cmp.d.fords===1,do:()=>campaignCausewayFordSiegeRelief()},{when:()=>cmp.d.castle===1&&cmp.t>=240,do:()=>campaignRoyalFinalColumn(16,['ram','ram','ram','ram','knight','knight','knight','knight','knight','knight','spear','spear','spear','spear','spear','spear','spear','spear','spear','spear','skirm','skirm','skirm','skirm','skirm','skirm','skirm','skirm'])},{at:80,do:()=>raid(5,['scout','mil','arc','spear','mil'],'Enemy scouts are testing the inland approach!')},{at:180,do:()=>raid(8,['ram','knight','arc','spear','knight','arc','spear','mil'],'A mixed force is advancing toward the causeway!')},{at:320,do:()=>raid(9,['ram','ram','knight','knight','arc','spear','mil','arc','knight'],'The rival commits its siege reserve. Protect your towers and keep your army together!')},{at:470,do:()=>note('A galley fleet can contest the strait while towers and land troops hold the ford approaches. Do not expose siege units to cavalry.')},{at:115,do:()=>{if(!cb('dock'))note('Causeway scouting: send a Knight east along your bank to reveal clear coastal ground, then have a Villager build a Dock beside the navigable strait.')}}]},
{t:'The Crown Holds the Crossing',b:'The enemy has fallen back beyond the Causeway. Establish two Castles to rally a royal reserve and long-range Trebuchets before leading the assault. The rival commits three timed combined-arms attacks; hold the line, then break through. Protect your siege train with infantry and cavalry, withstand the counterattacks, then destroy the rival Town Centre. For extra royal defenders, build one Castle overlooking the northern ford and another overlooking the southern ford on your bank. Forts far from the crossings do not earn these optional garrisons.',civ:2,en:6,mt:7,msz:1,layout:12,seed:918,diff:3,aip:5,vm:0,
 setup(){S.age[0]=3;S.res[0]={f:1800,w:1800,g:1500,s:1900};const home=tcOf(0);if(home)for(let i=0;i<6;i++)put(0,'house',home.x-8+(i%3)*3,home.y-8+Math.floor(i/3)*3);grp(0,'knight',6);grp(0,'xbow',10);grp(0,'spear',8);grp(0,'bomb',2);const enemyStrategy=S.ai[1];if(enemyStrategy){enemyStrategy.nx=Math.max(enemyStrategy.nx||0,600);enemyStrategy.rn=Math.max(enemyStrategy.rn||0,600)}const e=tcOf(1);if(e){S.age[1]=3;S.res[1]={f:1500,w:1300,g:1200,s:800};put(1,'castle',e.x-8,e.y+8);put(1,'tower',e.x-5,e.y+12);put(1,'tower',e.x-12,e.y+6);grp(1,'knight',6);grp(1,'xbow',8);grp(1,'spear',6);grp(1,'ram',2);grp(1,'bomb',1)}},
 advice:'Put one Castle at each ford to secure both approaches. Train four Trebuchets with escorts, and trade surplus stone for siege replacements if needed.',
 goals:[{id:'castles',t:'Build 2 completed Castles',...campaignMeasure(()=>S.bs.filter(b=>b.t===0&&b.k==='castle'&&b.done&&b.hp>0).length,2)},{id:'northford',t:'Optional: Fortify the north Causeway ford',optional:true,ok:()=>!!campaignCausewayFordCastle(.22)},{id:'southford',t:'Optional: Fortify the south Causeway ford',optional:true,ok:()=>!!campaignCausewayFordCastle(.78)},{id:'tc',t:'Destroy the enemy Town Centre',ok:()=>cmp.t>3&&!tcOf(1)}],
 ev:[{at:20,do:()=>note('Protect your builders and use the shallow fords. Castles near the northern and southern crossings each rally four defenders, but remote Castles do not.')},{when:()=>cmp.d.northford===1,do:()=>campaignCausewayFordReserve(.22)},{when:()=>cmp.d.southford===1,do:()=>campaignCausewayFordReserve(.78)},{when:()=>cmp.d.castles===1,do:()=>campaignCrownRoyalReserve()},{at:110,do:()=>raid(5,['knight','knight','xbow','spear','ram'],'The rival is testing the first crossing with a mixed assault!')},{at:260,do:()=>raid(7,['ram','ram','bomb','knight','knight','xbow','spear'],'Heavy siege is advancing. Keep Bombard Cannons protected and repair damaged Castles.')},{at:440,do:()=>raid(8,['bomb','ram','ram','knight','knight','xbow','spear','gal'],'The enemy commits its final reserve to break your fortified line!')}]}
,
{t:'The Iron Pass',b:'The frozen mountain road must stay open for the royal supply wagons. Hold the pass for 9:00, keep two completed Towers standing and at least 15 land soldiers alive, then escort at least one of two real royal Trade Carts safely into your Town Centre. The wagons arrive after the final enemy assault, but enemy riders will try to run them down. A destroyed convoy loses the mission. Your forward camp begins with two Houses.',civ:5,en:2,mt:5,msz:1,seed:919,diff:2,aip:6,vm:0,
 setup(){S.age[0]=1;S.res[0]={f:900,w:850,g:350,s:250};grp(0,'spear',6);grp(0,'arc',6);grp(0,'scout',2);const home=tcOf(0);if(home){put(0,'house',home.x-8,home.y+5);put(0,'house',home.x+8,home.y+5)}// This hold mission already sends four timed scripted assaults; avoid piling the normal autonomous waves over them before the convoy escapes.
 const enemyStrategy=S.ai[1];if(enemyStrategy){enemyStrategy.nx=Math.max(enemyStrategy.nx||0,600);enemyStrategy.rn=Math.max(enemyStrategy.rn||0,600)}const e=tcOf(1);if(e){S.age[1]=1;S.res[1]={f:900,w:650,g:300,s:150};grp(1,'scout',3);grp(1,'spear',5)}},
 advice:'Hold a clear route to the Town Centre. Only one wagon needs to get through.',
 goals:[{id:'towers',t:'Keep 2 completed Towers standing',sustained:true,...campaignMeasure(()=>S.bs.filter(b=>b.t===0&&b.k==='tower'&&b.done&&b.hp>0).length,2)},{id:'army',t:'Keep 15 land soldiers alive',sustained:true,...campaignMeasure(()=>aliveUnits(0).filter(u=>U[u.k].dmg>0&&!U[u.k].sh&&!['vil','king','mon','missionary','cart','cog'].includes(u.k)).length,15)},{id:'hold',t:'Hold the pass for 9:00',...campaignMeasure(()=>cmp.t,540,true)},{id:'convoy',t:'Escort a royal supply wagon safely into your Town Centre',ok:()=>campaignIronPassCartArrived()}],
 ev:[{at:20,do:()=>note('The Iron Pass: keep both Towers standing and at least fifteen land soldiers alive until 9:00. Royal wagons will arrive along the road after the final assault.')},{at:95,do:()=>raid(5,['scout','spear','scout','arc','spear'],'Enemy scouts have found the pass!')},{at:205,do:()=>raid(7,['spear','arc','scout','spear','arc','scout','ram'],'The first serious assault is advancing. Protect your Towers from the ram!')},{at:325,do:()=>raid(9,['knight','spear','arc','knight','spear','arc','ram','scout','arc'],'Enemy cavalry and siege are attacking together!')},{at:440,do:()=>raid(10,['ram','ram','knight','knight','spear','arc','spear','arc','scout','knight'],'The final host is here. Hold the pass and cover the royal wagon route!')},{at:475,do:()=>campaignIronPassWagons()},{at:483,when:()=>cmp.d.ironConvoySent&&!cmp.d.convoy,do:()=>campaignIronPassPursuit()}]}
,
{t:'The Southern Watch',b:'A fragile truce has broken along the southern frontier. Your Mapuche watch keeps the path between scattered villages open. Establish a living Settlement and muster Kona escorts from the starting Castle and Bolas Riders from an Archery Range. The rival Muisca warbands will strike the outer camp, then press the watch with Guecha Warriors and Temple Guards. Keep the Town Centre, Settlement and mounted defenders alive until the six-minute relief signal.',civ:45,en:46,mt:3,msz:1,seed:920,diff:2,aip:3,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:900,w:850,g:650,s:250};const home=tcOf(0);if(home){put(0,'castle',home.x+6,home.y-6);for(let i=0;i<3;i++)put(0,'house',home.x-7+i*3,home.y-5);grp(0,'champi',4);grp(0,'slinger',4)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:800,w:700,g:500,s:200};grp(1,'champi',4);grp(1,'slinger',3)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,420);strategy.rn=Math.max(strategy.rn||0,420)}},
 advice:'Build the Settlement near your Castle and an Archery Range for Bolas Riders. Train Kona to protect them, and keep enough gold and timber to replace casualties.',
 goals:[{id:'settlement',t:'Keep 1 completed Settlement standing',sustained:true,...campaignMeasure(()=>cb('settlement'),1)},{id:'kona',t:'Muster 3 living Kona',sustained:true,...campaignMeasure(()=>aliveUnits(0,'kona').length,3)},{id:'bolas',t:'Muster 3 living Bolas Riders',sustained:true,...campaignMeasure(()=>aliveUnits(0,'bolas').length,3)},{id:'hold',t:'Hold the watch for 6:00',...campaignMeasure(()=>cmp.t,360,true)}],
 ev:[{at:20,do:()=>note('The watch must survive for six minutes. Keep a Settlement, three Kona and three Bolas Riders standing until the relief signal.')},{at:65,do:()=>raid(4,['champi','slinger','champi','guecha'],'Muisca raiders probe your outer stores.',S.bs.find(b=>b.t===0&&b.k==='settlement'&&b.done&&b.hp>0))},{at:150,do:()=>raid(6,['guecha','champi','slinger','templeGuard','champi','guecha'],'The second warband approaches the watch!',S.bs.find(b=>b.t===0&&b.k==='settlement'&&b.done&&b.hp>0))},{at:260,do:()=>raid(8,['templeGuard','guecha','champi','templeGuard','slinger','guecha','champi','templeGuard'],'Temple Guards are leading the final assault. Protect your mounted escort!',S.bs.find(b=>b.t===0&&b.k==='settlement'&&b.done&&b.hp>0))}]}
,
{t:'Guardians of the Sun Road',b:'The fighting at the southern watch has driven pilgrims from an old hill road. Command a Muisca expedition to restore the sanctuary before a rival Tupi warband reaches it. Build a Monastery, escort two actual relics safely into it, and raise Temple Guards and Guecha Warriors to protect the route. Blackwood Archers and Ibirapema Warriors will try to cut the pilgrims off. Keep the living Monastery, relics and defenders secure until the five-minute procession reaches safety.',civ:46,en:47,mt:3,msz:1,seed:921,diff:2,aip:3,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:950,w:1050,g:900,s:300};const home=tcOf(0);if(home){put(0,'castle',home.x+7,home.y-6);for(let i=0;i<4;i++)put(0,'house',home.x-7+(i%2)*3,home.y-6+Math.floor(i/2)*3);grp(0,'mon',2);grp(0,'champi',5);grp(0,'slinger',5)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:800,w:750,g:550,s:200};grp(1,'champi',4);grp(1,'slinger',4)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,380);strategy.rn=Math.max(strategy.rn||0,380)}},
 advice:'Build a Monastery near your main base and send your Champi ahead of the Monks. Recruit Guecha Warriors at the Castle and Temple Guards at the Barracks or Monastery. Escort each relic home.',
 goals:[{id:'monastery',t:'Keep a completed Monastery standing',sustained:true,...campaignMeasure(()=>cb('monastery'),1)},{id:'relics',t:'Hold 2 relics in your Monasteries',sustained:true,...campaignMeasure(()=>S.rel.filter(q=>q.m&&q.m.t===0&&q.m.done&&q.m.hp>0).length,2)},{id:'temple',t:'Muster 3 living Temple Guards',sustained:true,...campaignMeasure(()=>aliveUnits(0,'templeGuard').length,3)},{id:'guecha',t:'Muster 3 living Guecha Warriors',sustained:true,...campaignMeasure(()=>aliveUnits(0,'guecha').length,3)},{id:'hold',t:'Protect the Sun Road for 5:00',...campaignMeasure(()=>cmp.t,300,true)}],
 ev:[{at:20,do:()=>note('Escort two relics into a living Monastery. Keep at least three Temple Guards and three Guecha Warriors ready until the five-minute procession.')},{at:70,do:()=>raid(5,['blackwood','champi','slinger','ibirapema','blackwood'],'The first Tupi raiding party approaches the sanctuary.',S.bs.find(b=>b.t===0&&b.k==='monastery'&&b.done&&b.hp>0))},{at:150,do:()=>raid(7,['ibirapema','blackwood','champi','slinger','ibirapema','blackwood','champi'],'A second warband is advancing on the Sun Road!',S.bs.find(b=>b.t===0&&b.k==='monastery'&&b.done&&b.hp>0))},{at:230,do:()=>raid(8,['ibirapema','blackwood','champi','blackwood','slinger','ibirapema','champi','blackwood'],'The final raid tries to break the sanctuary guard!',S.bs.find(b=>b.t===0&&b.k==='monastery'&&b.done&&b.hp>0))}]}
,
{t:'The Forest Gate',b:'A foreign garrison has raised a stone keep at the only route through the forest. Command a Tupi host to reopen the passage. Build a Siege Workshop and protect your Rams with Blackwood Archers and Ibirapema Warriors. The defenders will launch cavalry and gunpowder sorties from their fortified camp. Break the Castle and secure the road through the last counterattack, while holding your unique fighters together.',civ:47,en:26,mt:1,msz:0,seed:922,diff:2,aip:4,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:2600,w:3100,g:2600,s:450};const home=tcOf(0);if(home){put(0,'castle',home.x+7,home.y-7);for(let i=0;i<5;i++)put(0,'house',home.x-8+(i%3)*3,home.y-6+Math.floor(i/3)*3);grp(0,'champi',6);grp(0,'slinger',6);grp(0,'spear',6)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:850,w:750,g:600,s:350};put(1,'castle',enemy.x-19,enemy.y+17);put(1,'tower',enemy.x-5,enemy.y+1);put(1,'tower',enemy.x-7,enemy.y+9);grp(1,'knight',3);grp(1,'xbow',4);grp(1,'spear',3)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,1000);strategy.rn=Math.max(strategy.rn||0,1000)}},
 advice:'Build Barracks and a Siege Workshop. Train Ibirapema Warriors at the Barracks and Blackwood Archers at your Castle. Use several Rams against the keep while your land fighters intercept the sorties.',
 goals:[{id:'workshop',t:'Build a Siege Workshop',ok:()=>cb('siege')>=1},{id:'blackwood',t:'Muster 3 living Blackwood Archers',sustained:true,...campaignMeasure(()=>aliveUnits(0,'blackwood').length,3)},{id:'ibirapema',t:'Muster 3 living Ibirapema Warriors',sustained:true,...campaignMeasure(()=>aliveUnits(0,'ibirapema').length,3)},{id:'castle',t:'Destroy the enemy Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)},{id:'hold',t:'Secure the forest gate through 6:00',...campaignMeasure(()=>cmp.t,360,true)}],
 ev:[{at:20,do:()=>note('Rams must breach the keep; preserve your Blackwood Archers behind the Ibirapema and Champi escort.')},{at:80,do:()=>raid(5,['knight','xbow','spear','knight','arc'],'The garrison sends cavalry to intercept your supply route!')},{at:210,do:()=>raid(6,['orgun','knight','xbow','spear','orgun','knight'],'Portuguese Organ Guns are rolling out to disrupt the siege!')},{at:350,do:()=>raid(7,['ram','knight','xbow','orgun','spear','knight','xbow'],'The rival reserve attempts to retake the forest gate!')}]},
{t:'The Winter Sound',b:'The northern fishing grounds are contested. As the Danes, rebuild your harbours before the Saxon fleet closes the sound. Train swift Longships, muster Jomsvikings ashore and keep fishing ships working while three rival flotillas contest the passage. Hold your harbour for five minutes.',civ:48,en:49,mt:0,layout:12,msz:0,seed:930,diff:2,aip:4,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:1700,w:2400,g:1500,s:300};const home=tcOf(0);if(home){put(0,'castle',home.x-6,home.y-6);for(let i=0;i<5;i++)put(0,'house',home.x-7+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'spear',5);grp(0,'arc',5);grp(0,'gal',4);grp(0,'fire',2)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:550,w:700,g:450,s:200};put(1,'dock',enemy.x-10,enemy.y);grp(1,'longship',2);grp(1,'spear',4);grp(1,'arc',4)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,700);strategy.rn=Math.max(strategy.rn||0,700)}},
 advice:'Build two Docks with access to deep water, train Longships and Fishing Ships, and recruit Jomsvikings at the Castle. Keep your warships near the fishing boats and repair damaged vessels.',
 goals:[{id:'dock',t:'Keep 2 completed Docks standing',sustained:true,...campaignMeasure(()=>cb('dock'),2)},{id:'fleet',t:'Muster 3 living Longships',sustained:true,...campaignMeasure(()=>aliveUnits(0,'longship').length,3)},{id:'warriors',t:'Muster 3 living Jomsvikings',sustained:true,...campaignMeasure(()=>aliveUnits(0,'jomsviking').length,3)},{id:'fishers',t:'Maintain 2 living Fishing Ships',sustained:true,...campaignMeasure(()=>aliveUnits(0,'fish').length,2)},{id:'hold',t:'Hold the Winter Sound for 5:00',...campaignMeasure(()=>cmp.t,300,true)}],
 ev:[{at:20,do:()=>note('The harbour and both fishing boats must survive. Use your Longships to intercept the enemy flotillas.')},{at:105,do:()=>raid(3,['longship','gal','longship'],'Saxon ships approach the Winter Sound!')},{at:145,do:()=>raid(4,['longship','fire','longship','gal'],'A second flotilla is advancing on the fishing grounds!')},{at:220,do:()=>raid(5,['longship','gal','fire','longship','longship'],'The rival reserve tries to close the sound!')}]}
,
{t:'The Beacon Passage',b:'The Saxon harbours supply a distant coastal stronghold. Build a Dock, light two coastal Towers and muster Hearth Troops and Longships. When the escort is ready, two merchant cogs will enter the sound. Protect them from Varangian pursuit until both reach a living Dock; neither cargo may be lost at sea.',civ:49,en:50,mt:0,layout:12,msz:0,seed:931,diff:2,aip:4,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:1850,w:2400,g:1550,s:500};const home=tcOf(0);if(home){put(0,'castle',home.x-6,home.y-6);for(let i=0;i<6;i++)put(0,'house',home.x-7+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'spear',5);grp(0,'arc',5);grp(0,'gal',4);grp(0,'fire',2)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:600,w:850,g:500,s:200};put(1,'dock',enemy.x-10,enemy.y);grp(1,'longship',2);grp(1,'spear',4)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,700);strategy.rn=Math.max(strategy.rn||0,700)}},
 advice:'Construct a Dock and two Towers, recruit Hearth Troops at your Castle, and train Longships for the escort. The two merchant cogs automatically approach the harbour; protect them with your fleet and do not leave either behind.',
 goals:[{id:'dock',t:'Keep a completed Dock standing',sustained:true,...campaignMeasure(()=>cb('dock'),1)},{id:'towers',t:'Keep 2 completed Towers standing',sustained:true,...campaignMeasure(()=>cb('tower'),2)},{id:'hearth',t:'Muster 3 living Hearth Troops',sustained:true,...campaignMeasure(()=>aliveUnits(0,'hearth').length,3)},{id:'fleet',t:'Muster 3 living Longships',sustained:true,...campaignMeasure(()=>aliveUnits(0,'longship').length,3)},{id:'delivery',t:'Escort both merchant cogs to harbour',...campaignMeasure(()=>campaignBeaconDelivered().length,2)}],
 ev:[{at:20,do:()=>note('Your merchants will set sail when three Longships and the harbour are ready.')},{at:80,do:()=>raid(3,['longship','fire','gal'],'A Varangian patrol searches the sound!')},{at:120,when:()=>cmp.k%30===0&&cb('dock')&&aliveUnits(0,'longship').length>=3&&campaignBeaconSites().length===2,do:()=>campaignBeaconDispatch()},{when:()=>Array.isArray(cmp.d.beaconShips),do:()=>campaignBeaconPursuit(4)}]}
,
{t:'The Varangian Oath',b:'A rival Danish fortress bars the inland march. Lead the Varangians through their Imperial reforms: research Vendel Legacy and Gothikon, marshal Jarls and Varangian Guards, then break the Danish Castle. A series of rival warbands will attempt to halt your advance.',civ:50,en:48,mt:1,msz:0,seed:932,diff:2,aip:4,vm:0,
 setup(){S.age[0]=3;S.res[0]={f:3000,w:3100,g:3400,s:500};const home=tcOf(0);if(home){put(0,'castle',home.x+6,home.y-6);for(let i=0;i<7;i++)put(0,'house',home.x-8+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'knight',5);grp(0,'spear',5);grp(0,'xbow',5)}const enemy=tcOf(1);if(enemy){S.age[1]=3;S.res[1]={f:850,w:900,g:700,s:400};put(1,'castle',enemy.x-18,enemy.y+16);put(1,'tower',enemy.x-6,enemy.y+3);grp(1,'jomsviking',5);grp(1,'knight',3);grp(1,'xbow',4)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,1000);strategy.rn=Math.max(strategy.rn||0,1000)}},
 advice:'Research Vendel Legacy and Gothikon at your Castle. Train Jarls at the Castle and Varangian Guards at the Barracks. Use Trebuchets to break the rival Castle while the reformed soldiers protect them.',
 goals:[{id:'vendel',t:'Research Vendel Legacy',ok:()=>!!S.tech[0].ut50},{id:'gothikon',t:'Research Gothikon',ok:()=>!!S.tech[0].ut50p},{id:'jarls',t:'Muster 3 living Jarls',sustained:true,...campaignMeasure(()=>aliveUnits(0,'jarl').length,3)},{id:'guards',t:'Muster 3 living Varangian Guards',sustained:true,...campaignMeasure(()=>aliveUnits(0,'varangian').length,3)},{id:'castle',t:'Destroy the enemy Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)}],
 ev:[{at:20,do:()=>note('Your Imperial reforms are paid research. Vendel Legacy strengthens Knight trample attacks; Gothikon equips the Guards with thrown axes.')},{at:75,do:()=>raid(5,['jomsviking','knight','xbow','spear','jomsviking'],'A Danish warband rides from the fortress!')},{at:165,do:()=>raid(6,['jomsviking','ram','knight','xbow','spear','jomsviking'],'Danish siege troops have joined the counterattack!')},{at:260,do:()=>raid(7,['jomsviking','knight','xbow','ram','knight','jomsviking','spear'],'The rival reserve advances to defend the Castle!')}]}
,
{t:'The Northern Granaries',b:'A contested frontier needs a strong granary network before the armies march south. As Wei, turn economic research into additional villagers, establish the Tuntian military-farming system, and train Tiger Cavalry and Xianbei Raiders. Protect the province through five minutes of Shu incursions.',civ:54,en:53,mt:0,msz:0,seed:940,diff:2,aip:4,vm:0,
 setup(){S.age[0]=2;S.res[0]={f:1800,w:1800,g:1450,s:300};const home=tcOf(0);if(home){put(0,'castle',home.x+6,home.y-6);for(let i=0;i<6;i++)put(0,'house',home.x-7+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'spear',5);grp(0,'arc',5);grp(0,'knight',3)}const enemy=tcOf(1);if(enemy){S.age[1]=2;S.res[1]={f:600,w:700,g:550,s:200};grp(1,'whiteFeather',4);grp(1,'spear',4)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,700);strategy.rn=Math.max(strategy.rn||0,700)}},
 advice:'Build a Mill and Lumber Camp, research Horse Collar and Double-Bit Axe to earn additional villagers, and research Tuntian at your Castle. Train Tiger Cavalry there and Xianbei Raiders at the Archery Range.',
 goals:[{id:'tuntian',t:'Research Tuntian',ok:()=>!!S.tech[0].ut54},{id:'economy',t:'Research Horse Collar and Double-Bit Axe',...campaignMeasure(()=>Number(!!S.tech[0].coll)+Number(!!S.tech[0].axe),2)},{id:'workers',t:'Maintain 12 living villagers',sustained:true,...campaignMeasure(()=>aliveUnits(0,'vil').length,12)},{id:'tigers',t:'Muster 3 living Tiger Cavalry',sustained:true,...campaignMeasure(()=>aliveUnits(0,'tigerCav').length,3)},{id:'raiders',t:'Muster 3 living Xianbei Raiders',sustained:true,...campaignMeasure(()=>aliveUnits(0,'xianbei').length,3)},{id:'hold',t:'Protect the granaries for 5:00',...campaignMeasure(()=>cmp.t,300,true)}],
 ev:[{at:20,do:()=>note('Paid economic upgrades grant extra villagers. Tuntian gives food from living military units.')},{at:65,do:()=>raid(5,['whiteFeather','spear','jian','whiteFeather','arc'],'Shu troops attack the granary road!')},{at:145,do:()=>raid(6,['whiteFeather','jian','tractionTreb','spear','whiteFeather','arc'],'Shu siege crews approach your workers!')},{at:225,do:()=>raid(7,['whiteFeather','jian','tractionTreb','spear','whiteFeather','jian','arc'],'A final Shu warband threatens the harvest!')}]}
,
{t:'The Mountain Arsenal',b:'Shu must breach a Wu fortress guarding a winding mountain road. Assemble an Imperial siege train, research Bolt Magazine and master War Chariot barrage fire. Marshal White Feather Guards and rally Liu Bei before taking the rival gate Castle.',civ:53,en:55,mt:1,msz:0,seed:941,diff:2,aip:4,vm:0,
 setup(){S.age[0]=3;S.res[0]={f:3600,w:3800,g:4500,s:450};const home=tcOf(0);if(home){put(0,'castle',home.x+6,home.y-6);for(let i=0;i<7;i++)put(0,'house',home.x-8+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'spear',8);grp(0,'xbow',8);grp(0,'jian',4)}const enemy=tcOf(1);if(enemy){S.age[1]=3;S.res[1]={f:800,w:850,g:700,s:300};put(1,'castle',enemy.x-18,enemy.y+17);put(1,'tower',enemy.x-5,enemy.y+4);grp(1,'fireArcher',5);grp(1,'jian',4);grp(1,'heiGuang',3)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,1000);strategy.rn=Math.max(strategy.rn||0,1000)}},
 advice:'Build a Siege Workshop, research Bolt Magazine at your Castle, train Liu Bei and White Feather Guards, and train War Chariots and Traction Trebuchets. Select two Chariots and switch them to Barrage while escorting the trebuchets.',
 goals:[{id:'workshop',t:'Build a Siege Workshop',ok:()=>cb('siege')>=1},{id:'magazine',t:'Research Bolt Magazine',ok:()=>!!S.tech[0].ut53p},{id:'commander',t:'Keep Liu Bei alive',sustained:true,...campaignMeasure(()=>aliveUnits(0,'liuBei').length,1)},{id:'guards',t:'Muster 3 living White Feather Guards',sustained:true,...campaignMeasure(()=>aliveUnits(0,'whiteFeather').length,3)},{id:'barrage',t:'Maintain 2 War Chariots in Barrage mode',sustained:true,...campaignMeasure(()=>aliveUnits(0,'warChariot').filter(u=>u.chariotMode==='barrage').length,2)},{id:'castle',t:'Destroy the enemy Castle',ok:()=>cmp.t>3&&!S.bs.some(b=>b.t===1&&b.k==='castle'&&b.hp>0)}],
 ev:[{at:20,do:()=>note('Use Barrage mode for the Chariots and Bolt Magazine to strengthen their volley. Protect Liu Bei and your siege engines.')},{at:75,do:()=>raid(5,['fireArcher','jian','heiGuang','fireArcher','spear'],'Wu soldiers advance down the mountain road!')},{at:165,do:()=>raid(6,['fireArcher','jian','tractionTreb','heiGuang','fireArcher','spear'],'Wu siege crews attack your column!')},{at:250,do:()=>raid(7,['fireArcher','jian','heiGuang','tractionTreb','jian','fireArcher','spear'],'The final Wu reserve defends the gate!')}]}
,
{t:'The River Flames',b:'Wei holds the river blockade. As Wu, rebuild your docks, research Red Cliffs Tactics and rally Sun Jian with Fire Archers. Train the great Lou Chuan artillery ships, drive the Wei flotillas back, and destroy the actual blockade Dock to reopen the river.',civ:55,en:54,mt:0,layout:12,msz:0,seed:942,diff:2,aip:4,vm:0,
 setup(){S.age[0]=3;S.res[0]={f:2800,w:4000,g:3400,s:350};const home=tcOf(0);if(home){put(0,'castle',home.x-6,home.y-6);for(let i=0;i<7;i++)put(0,'house',home.x-7+(i%3)*3,home.y+6+Math.floor(i/3)*3);grp(0,'spear',5);grp(0,'jian',5);grp(0,'gal',6);grp(0,'fire',3);grp(0,'louChuan',1)}const enemy=tcOf(1);if(enemy){S.age[1]=3;S.res[1]={f:800,w:900,g:700,s:200};const dock=put(1,'dock',enemy.x-10,enemy.y);if(dock)cmp.d.riverDockId=dock.netId;grp(1,'gal',3);grp(1,'fire',1);grp(1,'spear',4);grp(1,'xianbei',3)}const strategy=S.ai[1];if(strategy){strategy.nx=Math.max(strategy.nx||0,1000);strategy.rn=Math.max(strategy.rn||0,1000)}},
 advice:'Build a Dock with access to the river. At your Castle, research Red Cliffs Tactics and train Sun Jian and Fire Archers. Train Lou Chuan artillery ships at the Dock and screen them with faster warships before destroying the enemy blockade.',
 goals:[{id:'dock',t:'Keep a completed Dock standing',sustained:true,...campaignMeasure(()=>cb('dock'),1)},{id:'cliffs',t:'Research Red Cliffs Tactics',ok:()=>!!S.tech[0].ut55},{id:'commander',t:'Keep Sun Jian alive',sustained:true,...campaignMeasure(()=>aliveUnits(0,'sunJian').length,1)},{id:'archers',t:'Muster 3 living Fire Archers',sustained:true,...campaignMeasure(()=>aliveUnits(0,'fireArcher').length,3)},{id:'fleet',t:'Muster 2 living Lou Chuan',sustained:true,...campaignMeasure(()=>aliveUnits(0,'louChuan').length,2)},{id:'blockade',t:'Destroy the enemy blockade Dock',ok:()=>cmp.t>3&&!!cmp.d.riverDockId&&!S.bs.some(b=>b.netId===cmp.d.riverDockId&&b.hp>0)}],
 ev:[{at:20,do:()=>note('Train Lou Chuan artillery to break the blockade Dock; keep your Fire Archers and Sun Jian alive.')},{at:120,do:()=>raid(3,['gal','fire','louChuan'],'A Wei patrol enters the river!')},{at:210,do:()=>raid(4,['louChuan','gal','fire','gal'],'Wei sends a second flotilla to defend the blockade!')},{at:300,do:()=>raid(5,['louChuan','gal','fire','louChuan','gal'],'The Wei reserve advances to the blockade!')}]}
,
ancientCampaign({t:'The Bronze Road',b:'The Lac Viet settlement is growing on a rich river plain. Rival Choson scouts threaten its storehouses. Build your first workshops, develop new tools and then advance into the Bronze Age. A disciplined force of upgraded foot soldiers and bowmen must defend the community until the relief convoy arrives.',advice:'Build a Barracks, Storage Pit, Archery Range and Stable. Advance through Tool to Bronze, pay for Axeman and Improved Bow, and recruit six foot soldiers and four bowmen. Hold for six minutes.',signal:'Build the two Stone Age sites before advancing. Keep the growing village guarded while the weapons improve.',civ:69,en:65,seed:950,opening:0,enemyAge:1,sites:[],force:[['rorClub',3]],defenders:[['rorClub',3]],plan:{build:[['bar',1,'Build a Barracks'],['lumber',1,'Build a Storage Pit'],['rng',1,'Build an Archery Range'],['stable',1,'Build a Stable']],age:2,research:[['bar','rorAxeman','Research Axeman'],['rng','rorImprovedBow','Research Improved Bow']],units:[['rorClub',6,'Muster 6 living upgraded foot soldiers'],['rorBow',4,'Muster 4 living bowmen']],hold:360},raids:[[85,['rorClub','rorClub','rorScout'],'Scouts probe the approaches.'],[200,['rorClub','rorClub','rorBow','rorBow'],'A rival band raids the lumber route.'],[315,['rorClub','rorClub','rorBow','rorScout','rorBow'],'The final Choson band approaches the settlement.']]}),
ancientCampaign({t:'The Chariot Road',b:'Egyptian merchants seek passage past a Hittite watch post. The narrow track is guarded by stone throwers and archers. Build a government centre and stables, research the Wheel and Nobility, then equip the chariots with scythes. Break the marked enemy tower without losing the living chariot reserve.',advice:'Construct a Barracks, Stable, Archery Range, Market and Government Center. Pay for Wheel at the Market, Nobility and Scythed Chariot. Train four Chariots and three Chariot Archers; then destroy the marked tower.',signal:'The Wheel unlocks both chariot lines. Prepare enough living vehicles before striking the fortified road.',civ:66,en:68,seed:951,opening:3,enemyAge:2,sites:[],force:[['rorClub',6],['rorBow',5]],defenders:[['rorBow',4],['rorStoneThrower',1]],plan:{build:[['bar',1,'Build a Barracks'],['stable',1,'Build a Stable'],['rng',1,'Build an Archery Range'],['market',1,'Build a Market'],['rorGovernment',1,'Build a Government Center']],research:[['market','wheel','Research Wheel'],['rorGovernment','rorNobility','Research Nobility'],['stable','rorScythedChariot','Research Scythed Chariot']],units:[['rorChariot',4,'Muster 4 living Chariots'],['rorChariotArcher',3,'Muster 3 living Chariot Archers']],target:['tower','Watch Tower']},raids:[[85,['rorClub','rorBow','rorBow'],'Hittite archers move against the road.'],[190,['rorCavalry','rorStoneThrower','rorBow','rorClub'],'Stone throwers join the counterattack.'],[300,['rorCavalry','rorBow','rorBow','rorStoneThrower'],'The road defenders bring their final reserve.']]}),
ancientCampaign({t:'The Purple Harbour',b:'A Phoenician trading harbour is threatened by a Carthaginian blockade. Build a shipyard, modernize the scout fleet into triremes and assemble Catapult Triremes. Clear the marked enemy Dock while maintaining enough warships to escort the trading fleet.',advice:'Build a second living Dock, research War Galley and Trireme there, and train four Scout Ship-line vessels and two Catapult Triremes. Use the artillery ships against the marked Dock.',signal:'The Scout Ship line can be upgraded twice. Reserve your Catapult Triremes for the actual blockade dock.',civ:74,en:64,seed:952,opening:3,enemyAge:3,layout:12,sites:['dock'],force:[['rorClub',6],['rorBow',5],['rorScoutShip',3],['rorFireShip',3]],defenders:[['rorClub',4],['rorScoutShip',1]],plan:{build:[['dock',2,'Keep 2 completed Docks standing']],research:[['dock','rorWarGalley','Research War Galley'],['dock','rorTrireme','Research Trireme']],units:[['rorScoutShip',4,'Muster 4 living Triremes'],['rorCatapultShip',2,'Muster 2 living Catapult Triremes']],target:['dock','blockade Dock']},raids:[[85,['rorScoutShip'],'A Carthaginian patrol enters the channel.'],[180,['rorScoutShip','rorFireShip'],'Incendiary ships approach the new harbour.'],[280,['rorCatapultShip','rorScoutShip'],'The blockade reserve sails out.']]}),
ancientCampaign({t:'The Immortal Charter',b:'A Persian frontier city stands between rival armies. Specialize the capital for military recruitment and adopt the Sparabara reform. The Immortal regiment must practice both spear and bow formations, accompanied by war chariots. Hold the city until the royal dispatch arrives.',advice:'Build a Barracks and Stable, specialize your Town Centre for military recruitment, research Sparabaras at the Fort, and train four Immortals. Switch two to bows, retain two spear Immortals and train three War Chariots. Protect the city for four minutes.',signal:'The military Town Centre accelerates nearby queues. Switch two living Immortals to bow mode before relief arrives.',civ:56,en:57,seed:953,opening:2,enemyAge:2,sites:['castle'],force:[['spear',6],['arc',5]],defenders:[['hoplite',3],['arc',3]],plan:{build:[['bar',1,'Build a Barracks'],['stable',1,'Build a Stable']],research:[['tc','persMilitaryTown','Specialize the Town Centre for recruitment',['classicalTownRole','military']],['castle','chronSparabaras','Research Sparabaras']],units:[['immortal',2,'Maintain 2 living spear Immortals'],['immortalBow',2,'Maintain 2 living bow Immortals'],['persChariot',3,'Muster 3 living War Chariots']],hold:240},raids:[[75,['hoplite','arc','spear'],'Athenian spears test the defenses.'],[150,['hoplite','arc','hoplite','skirm'],'A second column approaches.' ],[220,['hoplite','arc','hoplite','arc','spear'],'The final assault reaches the city.']]}),
ancientCampaign({t:'The League’s Oath',b:'An Athenian company seeks to open the road to its allied port. A Spartan fort blocks the route. Assemble Hoplites and Strategoi, adopt a military policy and strengthen the line through Taxiarchs. Break the marked fortress while your officers and heavy infantry remain alive.',advice:'Build Barracks and a Siege Workshop. Research Military Policy at the Town Centre and Taxiarchs at the Fort. Train six Hoplites and two Strategoi, bring Rams and destroy the marked Spartan fort.',signal:'The officers enhance nearby troops. Keep them alongside the Hoplite formation while Rams approach the fort.',civ:57,en:58,seed:954,opening:3,enemyAge:3,sites:['castle'],force:[['spear',6],['arc',5]],defenders:[['hoplite',4],['hippeus',2]],plan:{build:[['bar',1,'Build a Barracks'],['siege',1,'Build a Siege Workshop']],research:[['tc','athMilitaryPolicy','Adopt Military Policy'],['castle','chronTaxiarchs','Research Taxiarchs']],units:[['hoplite',6,'Muster 6 living Hoplites'],['strategos',2,'Muster 2 living Strategoi'],['ram',2,'Maintain 2 living siege Rams']],target:['castle','Spartan Fort']},raids:[[85,['hoplite','hippeus','arc'],'Spartan defenders advance from the fort.'],[175,['hoplite','hoplite','hippeus','skirm'],'A reserve line joins the defenders.'],[260,['hoplite','hippeus','arc','ram'],'The final Spartan reserve advances.']]}),
ancientCampaign({t:'The Far Rampart',b:'A Macedonian expedition must secure a mountain road before a Puru counterattack cuts it off. Fortify an Outpost, establish a recruitment doctrine and pay for the Ends of the World reform. Lead Phalangites and Companion Cavalry to destroy the marked Puru fort.',advice:'Build a Barracks and Outpost, pay for Recruitment Doctrine and Fortified Outpost, and research Ends of the World at your Fort. Muster five Phalangites, two Companion Cavalry and two Rams from a Siege Workshop, then take the marked fort.',signal:'The fortified Outpost must be real and completed. Keep the long pikes close to the siege train when elephants approach.',civ:59,en:61,seed:955,opening:3,enemyAge:3,sites:['castle'],force:[['spear',6],['arc',5]],defenders:[['sannahya',2],['pattiyodha',3]],plan:{build:[['bar',1,'Build a Barracks'],['outpost',1,'Build an Outpost'],['siege',1,'Build a Siege Workshop']],research:[['bar','macDoctrine','Research Recruitment Doctrine',['classicalDoctrine',1]],['outpost','macFortOutpost','Research Fortified Outpost',['classicalFortified',1]],['castle','chronEnds','Research Ends of the World']],units:[['phalangite',5,'Muster 5 living Phalangites'],['companion',2,'Muster 2 living Companion Cavalry'],['ram',2,'Maintain 2 living siege Rams']],target:['castle','Puru Fort']},raids:[[85,['sannahya','pattiyodha','spear'],'A Puru patrol approaches the rampart.'],[175,['sannahya','pattiyodha','pattiyodha','spear'],'Elephants and archers form a new line.'],[260,['sannahya','pattiyodha','spear','pattiyodha'],'The fort summons its last defenders.']]})

,
ancientCampaign({t:'The Bronze Shield',b:'A Spartan border community must withstand Persian patrols while its soldiers are called to service. Advance into the Classical Age, assemble the free commanders sent upon advancement and complete the Helot Levies reform. The shield line must remain alive through the final relief signal.',advice:'Build Barracks, Archery Range and Stable to advance into the Classical Age. Complete Helot Levies at the Fort, train six Hoplites and keep two living Polemarchs. Hold the community for six minutes.',signal:'The first Polemarch arrives upon reaching the Archaic Age; the second is awarded at the Classical Age. Keep both commanders alive.',civ:58,en:56,seed:956,opening:1,enemyAge:2,sites:['castle'],force:[['spear',5],['arc',5]],defenders:[['immortal',3],['persChariot',1]],plan:{build:[['bar',1,'Build a Barracks'],['rng',1,'Build an Archery Range'],['stable',1,'Build a Stable']],age:2,ageLabel:'Reach the Classical Age',research:[['castle','chronHelot','Research Helot Levies']],units:[['hoplite',6,'Muster 6 living Hoplites'],['polemarch',2,'Keep 2 living Polemarchs']],hold:360},raids:[[85,['immortal','arc','spear'],'The Persian advance party approaches.'],[200,['immortal','persChariot','arc','spear'],'Chariots threaten the road.'],[315,['immortal','persChariot','arc','immortal'],'The last enemy column reaches the border.']]}),
ancientCampaign({t:'The Pine Hills Raiders',b:'A Thracian host must drive a Macedonian fort from the pine-covered ridge. Choose Dii Plunderers and Bessian Metalworking, then rally Rhomphaia Warriors and veteran Skirmishers. The marked fort is the objective, not the distant rival Town Centre.',advice:'Build Barracks, Archery Range and a Siege Workshop. Pay for Dii Plunderers and Bessian Metalworking at the Fort, then recruit Rhomphaia Warriors, Skirmishers and Rams to take the marked fort.',signal:'Raiding reforms reward real combat and the Rhomphaia line strips armour after the Bessian upgrade.',civ:60,en:59,seed:957,opening:3,enemyAge:3,sites:['castle'],force:[['spear',6],['arc',5]],defenders:[['phalangite',3],['companion',2]],plan:{build:[['bar',1,'Build a Barracks'],['rng',1,'Build an Archery Range'],['siege',1,'Build a Siege Workshop']],research:[['castle','chronDii','Research Dii Plunderers'],['castle','chronBessian','Research Bessian Metalworking']],units:[['rhomphaia',3,'Muster 3 living Rhomphaia Warriors'],['skirm',4,'Muster 4 living Skirmishers'],['ram',2,'Maintain 2 living siege Rams']],target:['castle','Macedonian Fort']},raids:[[85,['phalangite','companion','arc'],'A Macedonian patrol approaches.'],[175,['phalangite','companion','phalangite','arc'],'The ridge reserve advances.'],[260,['phalangite','companion','ram','arc'],'The fort calls out its last reserve.']]}),
ancientCampaign({t:'The Elephant Rampart',b:'The Puru settlement on a broad plain faces an advancing Macedonian column. Prepare elephant cavalry and Pattiyodha longbowmen; adopt the Vadhavadha reform and Skandhavaras, then pay for a Fort Emplacement. Protect the rampart through the final assault.',advice:'Build a Barracks and Stable, research Vadhavadha and Skandhavaras at the Fort, then fortify its emplacement. Train three Sannahya and three Pattiyodha Longbowmen. Hold the rampart for five minutes.',signal:'The emplacement is a local Fort research. Only a completed, living emplacement satisfies the objective.',civ:61,en:59,seed:958,opening:3,enemyAge:3,sites:['castle'],force:[['spear',6],['arc',5]],defenders:[['phalangite',3],['companion',2]],plan:{build:[['bar',1,'Build a Barracks'],['stable',1,'Build a Stable']],research:[['castle','chronVadhavadha','Research Vadhavadha'],['castle','chronSkandhavaras','Research Skandhavaras'],['castle','purEmplacement','Research Fort Emplacement',['classicalEmplacement',1]]],units:[['sannahya',3,'Muster 3 living Sannahya'],['pattiyodha',3,'Muster 3 living Pattiyodha Longbowmen']],hold:300},raids:[[75,['phalangite','companion','arc'],'The expedition vanguard approaches.'],[150,['phalangite','companion','phalangite','arc'],'A second column moves toward the rampart.'],[235,['phalangite','companion','ram','arc'],'The final assault tests the Fort.']]}),
ancientCampaign({t:'The Granary Wall',b:'Babylon must hold a grain depot against the Assyrian army. Start from a bare settlement: build the Granary and pay for Small Walls and Watch Tower research, then improve the defenses. Recruit Slingers with stone-mining upgrades to guard the roads until relief arrives.',advice:'Build a Granary, Market and Barracks. Pay for Small Walls, Medium Walls, Watch Tower, Sentry Tower and Stone Mining. Keep two towers and three stone walls standing and six living Slingers. Hold for six minutes.',signal:'Walls and defensive towers are locked until their actual Granary researches finish. The Market improves Slingers through Stone Mining.',civ:63,en:62,seed:959,opening:2,enemyAge:2,sites:[],force:[['rorClub',6],['rorBow',5]],defenders:[['rorClub',3],['rorBow',3]],plan:{build:[['mill',1,'Build a Granary'],['market',1,'Build a Market'],['bar',1,'Build a Barracks'],['tower',2,'Keep 2 completed Sentry Towers standing'],['wall',3,'Keep 3 completed stone walls standing']],research:[['mill','rorSmallWalls','Research Small Walls'],['mill','rorMediumWalls','Research Medium Walls'],['mill','rorWatchTower','Research Watch Tower'],['mill','rorSentryTower','Research Sentry Tower'],['market','rorStoneMining','Research Stone Mining']],units:[['rorSlinger',6,'Muster 6 living Slingers']],hold:360},raids:[[80,['rorClub','rorBow','rorScout'],'Assyrian scouts approach the depot.'],[175,['rorCavalry','rorBow','rorClub','rorSlinger'],'A rival band searches for the grain stores.'],[300,['rorCavalry','rorBow','rorStoneThrower','rorClub'],'A final stone thrower and escort advance.']]}),
ancientCampaign({t:'The Willow Market',b:'A Palmyran trading settlement must develop its economy while Shang border patrols move toward its resource sites. Found a Granary, Storage Pit and Market. Improve the mines and woodcutting, establish Coinage, and harvest resources with a living workforce until the frontier is secure.',advice:'Build a Granary, Storage Pit, Market and Barracks. Research Woodworking, Gold Mining and Coinage. Recruit twelve villagers and four camel riders from a Stable; gather and deposit at least 250 resources, then hold four minutes.',signal:'Deposits count only after a real villager returns its load. Keep the Storage Pit and Granary working while the Market technologies complete.',civ:72,en:76,seed:960,opening:3,enemyAge:2,sites:[],force:[['rorClub',6],['rorBow',5]],defenders:[['rorCavalry',3],['rorBow',3]],plan:{build:[['mill',1,'Build a Granary'],['lumber',1,'Build a Storage Pit'],['market',1,'Build a Market'],['bar',1,'Build a Barracks'],['stable',1,'Build a Stable']],research:[['market','rorWoodworking','Research Woodworking'],['market','rorGoldMining','Research Gold Mining'],['market','rorCoinage','Research Coinage']],units:[['vil',12,'Maintain 12 living villagers'],['rorCamel',4,'Muster 4 living Camel Riders']],harvest:250,hold:240},raids:[[80,['rorCavalry','rorBow','rorClub'],'Shang riders probe the resource route.'],[155,['rorCavalry','rorBow','rorCavalry'],'The second patrol approaches the market.'],[220,['rorCavalry','rorBow','rorClub','rorBow'],'The final patrol crosses the frontier.']]}),
ancientCampaign({t:'The Legion Gate',b:'A Roman company must open a guarded frontier pass. Transform the basic Clubmen into Legions through the full paid rank chain and construct a siege workshop. Field living Legions and upgraded Ballistae to destroy the marked Persian watch tower.',advice:'Build Barracks and a Siege Workshop. Research Axeman, Broad Swordsman, Long Swordsman and Legion in sequence, and upgrade Ballistae to Helepolis. Maintain eight Legions and two Ballistae before the final attack.',signal:'All four infantry rank researches are required. The actual living legion and artillery force must survive the breach.',civ:75,en:73,seed:961,opening:3,enemyAge:3,sites:[],force:[['rorClub',4],['rorBow',5]],defenders:[['rorCavalry',3],['rorBow',3]],plan:{build:[['bar',1,'Build a Barracks'],['siege',1,'Build a Siege Workshop']],research:[['bar','rorAxeman','Research Axeman'],['bar','rorBroadSword','Research Broad Swordsman'],['bar','rorLongSword','Research Long Swordsman'],['bar','rorLegion','Research Legion'],['siege','rorHelepolis','Research Helepolis']],units:[['rorClub',8,'Muster 8 living Legions'],['rorBallista',2,'Muster 2 living Helepolis engines']],target:['tower','Persian Watch Tower']},raids:[[85,['rorCavalry','rorBow','rorClub'],'Persian guards test the gate.'],[180,['rorCavalry','rorElephant','rorBow'],'The reserve brings an elephant.'],[275,['rorCavalry','rorBow','rorStoneThrower','rorElephant'],'The last defenders counterattack.']]})

]; 
const campDone=()=>{try{const d=JSON.parse(localStorage.getItem('ck_camp'));return Array.isArray(d)?Array.from({length:CAMP.length},(_,i)=>d[i]===1||d[i]===true?1:0):[]}catch(e){return[]}};
function campMark(i){if(!Number.isInteger(i)||i<0||i>=CAMP.length)return;try{const d=campDone();d[i]=1;localStorage.setItem('ck_camp',JSON.stringify(d))}catch(e){}}
function startScenario(i){if(!Number.isInteger(i)||i<0||i>=CAMP.length)return false;const sc=CAMP[i];if(!sc)return false;if(!PRF)PRF={civ,msz,mt,mapLayout,diff,aip,vm,scoreLimit};civ=sc.civ;msz=sc.msz;mt=sc.mt;mapLayout=Number.isInteger(sc.layout)?sc.layout:0;if(mapLayout)applyMapLayout();diff=sc.diff;aip=sc.aip;vm=sc.vm;scoreLimit=1200;seedOv=sc.seed;aiCiv=sc.en;cmp={i,t:0,d:{},e:{}};start();seedOv=null;aiCiv=-1;if(sc.setup)sc.setup();for(let t=0;t<S.teamN;t++)grantCivilizationAgeResearch(t);note('Mission '+(i+1)+': '+sc.t);return true}
function cmpTick(dt){if(!cmp||!Number.isInteger(cmp.i))return;const sc=CAMP[cmp.i];if(!sc||S.over||!Number.isFinite(dt)||dt<=0)return;if(!tcOf(0)){endGame('lose','Your Town Centre fell');return}if(cmp.i===5&&!S.us.some(u=>u&&u.t===0&&u.k==='king'&&u.hp>0)){endGame('lose','Your King has fallen');return}if(cmp.i===7&&cmp.e[3]&&!cmp.d.caravan&&!S.us.some(u=>u&&u.t===0&&u.k==='cart'&&u.campaignConvoy==='redwater'&&u.hp>0)){endGame('lose','The Redwater merchant convoy was destroyed');return}if(cmp.i===18&&cmp.d.ironConvoySent&&!cmp.d.convoy&&!S.us.some(u=>u&&u.t===0&&u.k==='cart'&&u.campaignConvoy==='iron-pass'&&u.hp>0)){endGame('lose','The royal supply wagons were destroyed');return}if(cmp.i===23&&cmp.d.beaconShips&&(cmp.k||0)%30===0){campaignBeaconFleetAdvance();if(S.over)return}cmp.t+=dt;cmp.k=(cmp.k||0)+1;if(cmp.i===7&&cmp.e[3]&&!cmp.d.caravan&&cmp.k%30===0)campaignRedwaterCaravanAdvance();if(cmp.i===18&&cmp.d.ironConvoySent&&!cmp.d.convoy&&cmp.k%30===0)campaignIronPassWagonAdvance();sc.ev.forEach((e,i)=>{if(cmp.e[i])return;const ready=(e.at!==undefined||typeof e.when==='function')&&(e.at===undefined||cmp.t>=e.at)&&(typeof e.when!=='function'||e.when());if(ready){cmp.e[i]=1;e.do()}});if(cmp.k%15)return;let all=true;for(const g of sc.goals){const sustained=g.sustained===true;if(cmp.d[g.id]&&!sustained)continue;if(g.ok()){if(!cmp.d[g.id]){cmp.d[g.id]=1;note('Objective complete: '+g.t);sfx('tech')}}else{if(!g.optional)all=false;if(sustained&&cmp.d[g.id]){cmp.d[g.id]=0;note('Objective needs restoring: '+g.t)}}}if(all){S.over='win';mode='end';campMark(cmp.i);sting(true);rumble(700,1,.6)}}
function restoreCampaignPrefs(){if(PRF){({civ,msz,mt,mapLayout,diff,aip,vm,scoreLimit}=PRF);PRF=null}}
function leaveCampaign(){restoreCampaignPrefs();cmp=null;seedOv=null;aiCiv=-1;mode='title'}
function endA(){if(!cmp){start();return}if(S.over==='win'){const next=nextCampaignMission(cmp.i);if(next!==null){bi=next;mode='brief'}else{mode='camp';ci=0}}else startScenario(cmp.i)}
function endB(){if(cmp){if(S.over==='win'&&nextCampaignMission(cmp.i)===null){leaveCampaign()}else{mode='camp';ci=0}}else leaveCampaign()}

const CAMP_ARCS=[{n:'The Crown of Ashford',ids:[0,1,2,3,4,5,8]},{n:'Frontier Wars',ids:[6,7]},{n:'The Royal Campaign',ids:[9,10,11]},{n:'Coastal War',ids:[12,13,14]},{n:'Northern March',ids:[15,18]},{n:'The Causeway Campaign',ids:[16,17]},{n:'The Southern Frontier',ids:[19,20,21]},{n:'The Northern Seas',ids:[22,23,24]},{n:'The River Kingdoms',ids:[25,26,27]},{n:'The Antiquity Roads',ids:[28,29,30]},{n:'The Classical Charters',ids:[31,32,33]},{n:'The Classical Frontiers',ids:[34,35,36]},{n:'The Antiquity Strongholds',ids:[37,38,39]}];
function nextCampaignMission(i){const arc=CAMP_ARCS.find(a=>a.ids.includes(i));if(!arc)return null;const p=arc.ids.indexOf(i);return p>=0&&p<arc.ids.length-1?arc.ids[p+1]:null}
const campItems=()=>{
 const done=campDone(),arc=CAMP_ARCS[ca]||CAMP_ARCS[0];
 const ids=arc.ids.filter(i=>Number.isInteger(i)&&CAMP[i]&&typeof CAMP[i].t==='string');
 return [
  {n:'Campaign: '+arc.n,v:()=>((ca+1)+' / '+CAMP_ARCS.length),
   d:()=> 'Use Left/Right to switch campaign.',
   l:()=>{ca=(ca+CAMP_ARCS.length-1)%CAMP_ARCS.length;ci=0},
   r:()=>{ca=(ca+1)%CAMP_ARCS.length;ci=0}},
  ...ids.map((i,j)=>{
   const mission=CAMP[i],locked=j>0&&!done[ids[j-1]];
   const label=(j+1)+'. '+mission.t+(done[i]?'  (complete)':locked?'  (locked)':'');
   return {
    n:label,
    d:()=>locked?'Complete '+CAMP[ids[j-1]].t+' to unlock this mission.':mission.b||'Mission briefing unavailable.',
    a:()=>{if(!locked){bi=i;mode='brief'}}
   };
  }),
  {n:'Back',a:()=>{leaveCampaign()}}
 ];
};
function campCtl(){
 if(E[1]||E[9]){leaveCampaign();return}
 const items=campItems(),count=items.length;
 if(E[14]){items[0].l();return}
 if(E[15]){items[0].r();return}
 ci=Number.isInteger(ci)&&ci>=0&&ci<count?ci:0;
 if(E[12])ci=(ci+count-1)%count;
 if(E[13])ci=(ci+1)%count;
 if(E[0]&&items[ci].a)items[ci].a();
}
function briefCtl(){
 if(E[1]||E[9]){mode='camp';return}
 if(E[12])briefScroll=Math.max(0,briefScroll-60);
 if(E[13])briefScroll=Math.min(briefScrollMax,briefScroll+60);
 if(E[0]){const arc=Number.isInteger(bi)?CAMP_ARCS.find(a=>a.ids.includes(bi)):null;
  const pos=arc?arc.ids.indexOf(bi):-1,done=campDone();
  if(arc&&(pos===0||pos>0&&done[arc.ids[pos-1]]))startScenario(bi);
  else mode='camp';
 }
}
