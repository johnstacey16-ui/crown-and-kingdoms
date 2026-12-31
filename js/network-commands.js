/* Crown & Kingdoms — authoritative in-simulation command adapter.
 * This is intentionally NOT connected to Supabase Broadcast. A remote packet
 * must first pass independently authenticated sender binding and the host's
 * CK_SIM_SYNC.createCommandHost() queue before execute() is called.
 * The authenticated battlefield uses this adapter; legacy rooms remain markers only.
 */
(function (root) {
  'use strict';
  const STANCES = Object.freeze({
    aggressive: 0, defensive: 1, 'stand-ground': 2, passive: 3, 'no-attack': 4
  });
  function militaryUnit(unit) {
    return !!unit && unit.hp > 0 && !unit.ld && !!U[unit.k] &&
      !['vil','fish','cart','cog','trn','mon','missionary','king'].includes(unit.k);
  }

  // Team-relative sight is calculated from the authoritative world. Never use
  // S.vs/S.ex here: those legacy arrays belong to the solo team-zero camera.
  function visibility(world, team, width, height) {
    if (!world || !Number.isInteger(team) || team < 0 || team >= world.teamN ||
        !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        width > 1024 || height > 1024 || !Array.isArray(world.us) || !Array.isArray(world.bs))
      throw Error('Invalid team visibility');
    const cells = new Uint8Array(width * height);
    const spies=hasSharedSpies(team,world);
    const shares = t => spies || t === team || world.dip?.[team]?.[t] === 'ally';
    function reveal(e, radius) {
      if (!e || !(e.hp > 0) || e.ld || !shares(e.t) ||
          !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const size = Number.isFinite(e.s) ? e.s : 0;
      const cx = Math.floor(e.x + size/2), cy = Math.floor(e.y + size/2);
      if (cx < 0 || cy < 0 || cx >= width || cy >= height) return;
      for (let y = Math.max(0,cy-radius); y <= Math.min(height-1,cy+radius); y++)
        for (let x = Math.max(0,cx-radius); x <= Math.min(width-1,cx+radius); x++)
          if ((x-cx)**2+(y-cy)**2 <= radius*radius) cells[y*width+x] = 1;
    }
    for (const u of world.us) reveal(u,unitSight(u,world));
    for (const b of world.bs) reveal(b,buildingSight(b,world));
    for(const n of world.nodes||[])if(n?.herdable===1&&n.carcass!==1&&n.amt>0&&world.nd?.[n.y*width+n.x]===n&&Number.isInteger(n.herdTeam))reveal({x:n.x+.5,y:n.y+.5,t:n.herdTeam,hp:1},2);
    return cells;
  }
  function inSight(entity, cells, width, height) {
    if (!entity || !(entity.hp > 0) || entity.ld || !Number.isFinite(entity.x) || !Number.isFinite(entity.y)) return false;
    const size = Number.isFinite(entity.s) && entity.s > 0 ? entity.s : 0;
    const right = size ? Math.ceil(entity.x+size)-1 : Math.floor(entity.x);
    const bottom = size ? Math.ceil(entity.y+size)-1 : Math.floor(entity.y);
    for (let y = Math.max(0,Math.floor(entity.y)); y <= Math.min(height-1,bottom); y++)
      for (let x = Math.max(0,Math.floor(entity.x)); x <= Math.min(width-1,right); x++)
        if (cells[y*width+x]) return true;
    return false;
  }
  function buildingOptions(world, team, building) {
    if (!building || building.t !== team || building.hp <= 0 || !building.done ||
        !world.bs.includes(building) || !B[building.k]) return [];
    const options = [];
    const training = trOf(building,world.civ,world.tech,world.age,world.dip??null);
    for (const kind of training) if (U[trainingUnitKind(kind)]) {
      const unlock=unitTrainingUnlock(building,kind,world);
      options.push({type:'train',value:kind,label:unitName(kind,team,world),
        cost:{...unitTrainingCost(team,kind,world.civ,world.tech,world.age,world.dip??null,world)},locked:unlock.reason});
    }
    const research = rsOf(building,world.civ,world);
    if (building.k === 'tc' && AG[world.age[team]+1]) {
      const age = ageAdvanceOffer(team,world);
      options.push({type:'research',value:'age',label:'Advance: '+age.n,cost:{...age.cost},locked:ageRequirements(team,world).ready?'':'Requires two different current-age buildings'+(age.single?' or one '+B[age.single].n:'')});
    }
    for (const key of research) if (TE[key]) {
      const entry = TE[key];
      const progress=researchProgress(building,key,world);
      const locked=progress.state==='researched'?'Researched':
        progress.requirement?'Requires '+progress.requirement:'';
      options.push({type:'research',value:key,label:entry.n,
        cost:{...researchCost(building,key,world.civ,world)},locked});
    }
    if(building.k==='market'){
      for(const resource of ['f','w','s'])for(const direction of ['sell','buy']){
        const quote=marketQuote(team,resource,direction,world);
        if(!quote)continue;
        const selling=direction==='sell';
        options.push({type:'market',value:direction+'-'+resource,
          label:(selling?'Sell 100 ':'Buy 100 ')+RN[resource]+' for '+quote.gold+' Gold',
          cost:selling?{[resource]:100}:{g:quote.gold},locked:''});
      }
      if(typeof tributeQuote==='function')for(let ally=0;ally<world.teamN;ally++){
        if(ally===team||world.dip?.[team]?.[ally]!=='ally'||!world.res?.[ally])continue;
        for(const {k,n} of TRIBUTE_RESOURCES)for(const amount of [100,500]){
          const quote=tributeQuote(team,amount,world);
          options.push({type:'tribute',value:ally+':'+k+':'+amount,label:'Send '+amount+' '+n+' to Kingdom '+(ally+1),
            cost:{[k]:quote.total},locked:''});
        }
      }
    }
    if(building.k==='mule')options.push({type:'move',label:'Move Mule Cart',targeted:true,cost:{},locked:''},{type:'mule-auto',label:'Follow nearby resources',cost:{},locked:''},{type:'stop',label:'Stop Mule Cart',cost:{},locked:''});
     if(building.k==='mill'&&world.civ?.[team]===39)
      options.push({type:'livestock',label:'Garrison nearby sheep',cost:{},locked:''});
    if (civilizationGarrisonCapacity(building,world) && (building.cg || []).some(u=>u.hp>0&&u.ld===building&&u.t===team))
      options.push({type:'unload',label:'Unload garrison',cost:{},locked:''});
    return options;
  }
  function unitOptions(world,team,unit) {
    if (!unit || unit.t!==team || unit.hp<=0 || unit.ld || !world.us.includes(unit) || !U[unit.k]) return [];
    const options=[{type:'stop',label:'Stop',cost:{},locked:''}];
    if(unit.k==='mon'||unit.k==='missionary')options.push({type:'convert',label:'Convert',targeted:true,cost:{},locked:unit.rel?'Carrying a relic':(unit.faith??100)<100?'Faith recharging':''});
    if (unit.k==='cart'||unit.k==='cog') options.push({type:'trade-route',label:'Start trade route',targeted:true,cost:{},locked:''});
    if(unit.k==='cog')for(const [value,label] of [['gold','Trade: Gold'],['wood','Trade: Wood'],['split','Trade: Gold + Wood']])options.push({type:'trade-mode',value,label,cost:{},locked:'',active:(unit.tradeMode||'gold')===value});
    if (unit.k==='fish') options.push({type:'garrison',label:'Shelter in Dock',targeted:true,cost:{},locked:''});
    if (!U[unit.k].sh) options.push({type:'garrison',label:'Garrison / board transport',targeted:true,cost:{},locked:''});
    if (unit.k==='vil' || U[unit.k].sh || unit.k==='serjeant'&&world.civ?.[team]===34)
      options.push({type:'repair',label:unit.k==='serjeant'?'Repair owned Donjon':unit.k==='vil'?'Repair building, ship or siege':'Repair ship',targeted:true,cost:{},locked:''});
    if (champiCanBuildOutpost(unit,'outpost',world)) {
      options.push({type:'repair',label:'Repair owned Outpost',targeted:true,cost:{},locked:''});
      const outpost=buildOptions(world,team).flat().find(entry=>entry.value==='outpost');
      if(outpost)options.push({...outpost,targeted:true});
    }
    if (unit.k==='serjeant' && world.civ?.[team]===34) {
      const donjon=buildOptions(world,team).flat().find(entry=>entry.value==='donjon');
      if(donjon)options.push({...donjon,targeted:true});
    }
    if(['ratha','rathaM'].includes(unit.k)&&world.civ?.[team]===38)
      options.push({type:'ratha-mode',value:unit.k==='ratha'?'melee':'ranged',
       label:unit.k==='ratha'?'Switch to melee':'Switch to ranged',cost:{},locked:''});
    if (unit.k==='trn' && (unit.cg||[]).some(u=>u.hp>0&&u.ld===unit&&u.t===team))
      options.push({type:'disembark',label:'Unload at shore',targeted:true,cost:{},locked:''});
    if (siegeCarrierCapacity(unit.k) && (unit.cg||[]).some(u=>u.hp>0&&u.ld===unit&&u.t===team)) {
      options.push({type:'unload',label:unit.k==='ram'?'Unload ram':'Unload Siege Tower',cost:{},locked:''});
      if(unit.k==='siegeTower')options.push({type:'wall-cross',label:'Cross wall',targeted:true,cost:{},locked:''});
    }
    if (militaryUnit(unit)) options.push(
      {type:'patrol',label:'Patrol',targeted:true,cost:{},locked:''},
      {type:'attack-move',label:'Attack Move',targeted:true,cost:{},locked:''},
      {type:'follow',label:'Follow',targeted:true,cost:{},locked:''},
      {type:'guard',label:'Guard',targeted:true,cost:{},locked:''},
      ...Object.entries(STANCES).map(([value,stance])=>({type:'stance',value,label:'Stance: '+unitStanceName(stance),active:stance===(unit.st|0),cost:{},locked:''})));
    if(unit.k==='warChariot'&&world.civ?.[team]===53)for(const value of ['focus','barrage'])options.push({type:'chariot-mode',value,label:value==='focus'?'Chariot: Focus Fire':'Chariot: Barrage',cost:{},locked:'',active:(unit.chariotMode||'focus')===value});
    if(unit.k==='treb')options.push(
      {type:'trebuchet-mode',value:'pack',label:'Pack Trebuchet',cost:{},locked:''},
      {type:'trebuchet-mode',value:'unpack',label:'Unpack Trebuchet',cost:{},locked:''});
    if(GROUND_ATTACK_UNITS.has(unit.k))options.push({type:'attack-ground',label:'Attack Ground',targeted:true,cost:{},...(friendlyFireWeapon(unit,world)?{collateral:true}:{}),locked:unit.st===4?'No Attack stance':''});
    if(militaryUnit(unit))options.push({type:'march-waypoint',label:'Queue march waypoints',targeted:true,cost:{},
      locked:canQueueMarchWaypoint(unit)?'':'Requires idle or moving military units'});
    return options;
  }

  const BUILD_PAGES = Object.freeze([
    Object.freeze(['house','farm','lumber','mine','mill','market','dock','palisade','wall','gate','outpost','feitoria']),
    // Append new buildings; never shift existing Xbox RT wheel sectors.
    Object.freeze(['bar','rng','stable','siege','smith','univ','castle','tower','monastery','wonder','tc','donjon','folwark','fchurch','mule','caravanserai','bombardTower','krepost','settlement'])
  ]);
  function buildOptions(world,team) {
    return BUILD_PAGES.map(page=>page.map(kind=>{
      const d=B[kind],unlock=buildingUnlock(kind,team,world);
      const locked=!civilizationBuildingAllowed(kind,team,world.civ)?unlock.reason:
        d.pop&&popOf(team)+d.pop>capOf(team)?'Requires 20 free population slots':
        kind==='tc'&&vm===6?'Extra Town Centres disabled in Sudden Death':
        kind==='wonder'&&vm!==1?'Wonder victory is off':unlock.reason;
      return {type:'build',value:kind,label:populationSupportLabel(kind,team,world),...(kind==='outpost'&&populationSupportKind(team,world)==='outpost'?{populationSupport:true}:{}),cost:{...(typeof civilizationBuildingCost==='function'?civilizationBuildingCost(kind,team,world.civ,world.tech,world.age,world.dip??null):d.cost)},size:d.s,locked};
    }));
  }
  function construct(units,order,team) {
    if(!activeUnits(units)||units.some(u=>u.k!=='vil'&&!(order.value==='donjon'&&u.k==='serjeant'&&S.civ?.[team]===34)&&!champiCanBuildOutpost(u,order.value)))return false;
    const option=buildOptions(S,team).flat().find(o=>o.value===order.value);
    const point=order.point;
    if(!option||option.locked||!Number.isInteger(point.x)||!Number.isInteger(point.y)||
        !can(team,option.cost)||!okPlace(team,option.value,point.x,point.y))return false;
    const sight=visibility(S,team,W,H),size=option.size;
    for(let y=point.y;y<point.y+size;y++)for(let x=point.x;x<point.x+size;x++)if(!sight[y*W+x])return false;
    const target={x:point.x,y:point.y,s:size},near=goalNear(target,1);
    const inside=(x,y)=>x>=point.x&&x<point.x+size&&y>=point.y&&y<point.y+size;
    const goal=(x,y)=>!inside(x+.5,y+.5)&&near(x,y);
    goal.hx=near.hx;goal.hy=near.hy;goal.hr=near.hr;
    const routes=units.map(u=>path(u,goal));
    if(routes.some(p=>!p||p.some(([x,y])=>inside(x,y))))return false;
    const entity=option.value==='farm'?plantFarm(team,point.x,point.y):addB(team,option.value,point.x,point.y,false);
    if(!entity)return false;
    pay(team,option.cost);
    if(option.value==='farm'&&typeof grantFolwarkFarmFood==='function')grantFolwarkFarmFood(entity,team);
    units.forEach((u,i)=>{
      if(option.value==='farm'){
        if(farmAvailableTo(u,entity))orderResourceWork(u,entity,routes[i]);
        else{
          const alt=nearbyResourceOrder(u,entity,sight);
          orderResourceWork(u,alt?.n,alt?.route);
        }
        return;
      }
      u.o='b';u.tg=entity;u.p=routes[i];u.pt=null;u.rp=1;
      u.as=0;u.autoWorker=0;u.guardTarget=null;u.ret=0;
    });
    return true;
  }

  function lookup(id) {
    if (!root.CK_SIM_SYNC || !S) return null;
    if(root.CK_SIM_SYNC.validResourceId(id))return S.nodes.find(n=>n.netId===id)||null;
    if(!root.CK_SIM_SYNC.validId(id))return null;
    const list = id[0] === 'u' ? S.us : S.bs;
    if (!Array.isArray(list)) return null;
    return list.find(e => e && e.netId === id) || null;
  }

  function owned(order, team) {
    const objects = order.entities.map(lookup);
    if (!objects.length || objects.some((e, i) => !e || e.netId !== order.entities[i] ||
        e.t !== team || !Number.isFinite(e.hp) || e.hp <= 0)) return null;
    return objects;
  }

  function activeUnits(objects) {
    return objects.every(u => u.netId[0] === 'u' && !u.ld && U[u.k]);
  }
  function activeBuildings(objects) {
    return objects.length > 0 && objects.every(b => b.netId[0] === 'b' && b.done && B[b.k]);
  }

  function moveUnits(units, point, formation) {
    // Precompute every route before changing any unit command. Failed
    // all-member orders cannot strand a partly updated selection.
    const routes = [];
    const destinations = new Map();
    if (formation) for (const group of [units.filter(u=>!U[u.k].sh),units.filter(u=>U[u.k].sh)]) {
      if (!group.length) continue;
      const x=group.reduce((sum,u)=>sum+u.x,0)/group.length;
      const y=group.reduce((sum,u)=>sum+u.y,0)/group.length;
      const slots=formationSlots(group,x,y,formation==='split'?5:1);
      group.forEach((u,i)=>{const [dx,dy]=slots(i);destinations.set(u,{x:x+dx,y:y+dy,cx:x,cy:y});});
    }
    for (const u of units) {
      const goal=destinations.get(u)||point;
      const distance = Math.hypot(u.x - goal.x, u.y - goal.y);
      const route = formation ? path(u,gp(goal.x,goal.y,.8)) || path(u,gp(goal.x,goal.y,2)) ||
        path(u,gp(goal.cx,goal.cy,.8)) || path(u,gp(goal.cx,goal.cy,2)) :
        distance <= 1 ? [] : path(u, gp(goal.x, goal.y, 1));
      if (!route && (formation || distance > 1)) return false;
      routes.push(route || []);
    }
    units.forEach((u, i) => {
      u.o = routes[i].length ? 'm' : 'i';
      u.p = routes[i].slice();
      u.pt = null;
      u.tg = null;
      u.as = 0;
      u.autoWorker = 0;
      u.guardTarget = null;
      u.rp = 1;
      if (formation) u.netFormation = formation;
      if (u.k === 'cart' || u.k === 'cog') {
        u.manualTradeMove = true;
        u.tradePaused = false;
      }
    });
    return true;
  }

  function execute(order, team, frame) {
    // This is a production simulation adapter, not a trust boundary. The
    // createCommandHost inbox rechecks the sender, frame and ownership first.
    if (!S || mode !== 'play' || !root.CK_SIM_SYNC ||
        !Number.isSafeInteger(frame) || frame < 0 ||
        !Number.isInteger(team) || team < 0 || team >= S.teamN ||
        !root.CK_SIM_SYNC.validOrder(order, W) ||
        !Number.isInteger(W) || H !== W) return false;
    if(order.type==='flare'){
      if(!S.humanTeams?.includes(team)||S.minimapFlares?.[team]?.expires>S.t)return false;
      (S.minimapFlares??=[])[team]={...order.point,team,expires:S.t+3};
      return true;
    }
    if(order.type==='herd-stop')return stopHerdable(lookup(order.target),team);
    if(order.type==='herd-move')return orderHerdable(lookup(order.target),team,order.point.x,order.point.y);
    const entities = owned(order, team);
    if (!entities) return false;


    if(order.type==='livestock')
      return entities.length===1&&activeBuildings(entities)&&entities[0].k==='mill'&&
        S.civ?.[team]===39&&typeof garrisonLivestockMill==='function'&&
        garrisonLivestockMill(entities[0],visibility(S,team,W,H))===true;
    if (order.type === 'unload') {
      // One carrier per order, whether it is a building or a ram.
      if (entities.length!==1) return false;
      const b=entities[0];
      const siege=activeUnits(entities)?siegeCarrierCapacity(b.k):0;
      if(!siege&&(!activeBuildings(entities)||!civilizationGarrisonCapacity(b,S)))return false;
      // Reject corrupt/foreign manifests rather than silently discarding passengers.
      if (!Array.isArray(b.cg) || !b.cg.length || new Set(b.cg).size!==b.cg.length ||
          b.cg.some(u=>!S.us.includes(u)||u.hp<=0||u.ld!==b||u.t!==team||!U[u.k]||
            (siege?U[u.k].sh||!siegePassengerKind(u.k):!buildingGarrisonAccepts(b,u,S)))||
          b.cg.length>(siege||civilizationGarrisonCapacity(b,S))) return false;
      return unload(b) === true;
    }
    if(order.type==='wall-cross'){
      if(entities.length!==1||!activeUnits(entities))return false;
      const wall=lookup(order.target);
      return !!wall&&inSight(wall,visibility(S,team,W,H),W,H)&&orderSiegeTowerCrossing(entities[0],wall);
    }

    if (order.type === 'rally') {
      // Validate the complete group before changing any building's rally.
      if (!activeBuildings(entities) ||
          entities.some(b=>!Array.isArray(B[b.k].tr)||!B[b.k].tr.length)) return false;
      let target=null,merchantOnly=false;
      if(order.target!=null){
        target=lookup(order.target);
        const sight=visibility(S,team,W,H);
        if(order.target[0]==='b'){
          const {x,y}=order.point;
          if(!validTradePartner(team,target)||!inSight(target,sight,W,H)||
            x<target.x||y<target.y||x>=target.x+target.s||y>=target.y+target.s||
            entities.some(b=>b.k!==target.k||!trOf(b).includes(target.k==='market'?'cart':'cog')))return false;
          merchantOnly=true;
        }else if(!root.CK_SIM_SYNC.validResourceId(order.target)||!target||!(target.amt>0)||
            !Number.isInteger(target.x)||!Number.isInteger(target.y)||target.x<0||target.y<0||target.x>=W||target.y>=H||
            S.nd[target.y*W+target.x]!==target||!sight[target.y*W+target.x]||
            !['w','f','g','s'].includes(target.k)||target.fi&&target.k!=='f'||
            (target.fm||target.trap)&&target.t!==team||target.herdable===1&&!livestockGatherAllowed(team,target)||
            Math.floor(order.point.x)!==target.x||Math.floor(order.point.y)!==target.y||
            entities.some(b=>!trOf(b).some(kind=>canGatherResource(kind,target))))return false;
      }
      for (const b of entities) b.rally={x:order.point.x,y:order.point.y,t:target,...(merchantOnly?{merchantOnly:true}:{})};
      return true;
    }

    if(order.type==='tribute'){
      if(entities.length!==1||!activeBuildings(entities)||entities[0].k!=='market')return false;
      const [ally,resource,amount]=order.value.split(':');
      return sendTribute(team,Number(ally),TRIBUTE_RESOURCES.findIndex(r=>r.k===resource),Number(amount));
    }
    if(order.type==='market'){
      if(entities.length!==1||!activeBuildings(entities)||entities[0].k!=='market')return false;
      const [direction,resource]=order.value.split('-');
      return trade(team,resource,direction);
    }

    if (order.type === 'train' || order.type === 'research' || order.type === 'cancel') {
      if (!activeBuildings(entities) || order.type !== 'train' && entities.length !== 1) return false;
      const b = entities[0];
      if (order.type === 'train') {
        const count = Object.hasOwn(order, 'count') ? order.count : 1;
        const buildings = entities.filter(b => Array.isArray(b.q) && !b.rs &&
          Array.isArray(B[b.k].tr) && trOf(b).includes(order.value));
        let queued = 0;
        // Match solo batching: each accepted unit pays its own cost and
        // reserves population/queue space. Stop at the first rejected unit.
        for (let i = 0; i < count; i++) {
          // Stable ties follow selection order, just as trainSelection() does.
          const ordered = buildings.slice().sort((a, b) => a.q.length - b.q.length);
          if (!ordered.some(building => train(building, order.value) === true)) break;
          queued++;
        }
        return queued > 0;
      }
      if (order.type === 'research') return research(b, order.value) === true;
      if (order.type === 'cancel') return cancelQ(b) === true;
      return false;
    }

    // Mule Carts are the sole movable buildings. Keep every other order behind
    // the normal live-unit gate, including hostile/forged building commands.
    const muleBuildingOrder=entities.length===1&&activeBuildings(entities)&&
      entities[0].k==='mule'&&['move','stop','mule-auto'].includes(order.type);
    if (!activeUnits(entities)&&!muleBuildingOrder) return false;
    if(order.type==='march-waypoint')
      return entities.every(canQueueMarchWaypoint)&&appendMarchWaypoint(entities,team,order.point.x,order.point.y).queued>0;
    if (order.type === 'formation') {
      if (entities.some(u=>!militaryUnit(u)||!Number.isFinite(u.x)||!Number.isFinite(u.y)||
          u.x<0||u.y<0||u.x>=W||u.y>=H)) return false;
      return moveUnits(entities,null,order.value);
    }


    if (order.type === 'follow' || order.type === 'guard') {
      const target=lookup(order.target),building=target&&S.bs.includes(target);
      if (!target || !Number.isFinite(target.hp) || target.hp<=0 || target.ld || entities.includes(target) ||
          !Number.isFinite(target.x) || !Number.isFinite(target.y) || target.x<0 || target.y<0 || target.x>=W || target.y>=H ||
          (building ? !target.done || !B[target.k] : !U[target.k]) ||
          (target.t!==team && S.dip?.[team]?.[target.t]!=='ally') ||
          !inSight(target,visibility(S,team,W,H),W,H) ||
          entities.some(u=>!militaryUnit(u)||!guardTargetCompatible(u,target))) return false;
      const spacing=order.type==='follow'?1.25:2;
      // Validate every path before replacing any selected unit's order.
      const routes=entities.map(u=>path(u,goalNear(target,spacing)));
      if (routes.some(route=>!route)) return false;
      entities.forEach((u,i)=>{
        u.o=order.type==='follow'?'F':'G';u.tg=target;u.p=routes[i].slice();u.rp=.6;
        u.pt=null;u.as=0;u.autoWorker=0;u.guardTarget=null;u.ret=0;u.wind=0;u.windTarget=null;
        u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.retreatRouteRetryAt=0;
        u.ut=null;u.unloadBeach=null;u.unloadRouteRetryAt=0;
      });
      return true;
    }

    if (order.type==='trade-route') {
      const target=lookup(order.target);
      if(!validTradePartner(team,target)||!inSight(target,visibility(S,team,W,H),W,H))return false;
      const routes=entities.map(unit=>planTradeRoute(unit,target));
      if(routes.some(route=>!route))return false;
      entities.forEach((unit,i)=>applyTradeRoute(unit,routes[i]));
      return true;
    }
    if (order.type === 'garrison' || order.type === 'repair') {
      const target=lookup(order.target),building=target&&S.bs.includes(target);
      if (!target || target.hp<=0 || target.ld || entities.includes(target) ||
          !inSight(target,visibility(S,team,W,H),W,H) ||
          (target.t!==team && S.dip?.[team]?.[target.t]!=='ally')) return false;
      if (order.type==='garrison') {
        if(building&&target.k==='dock')return target.t===team&&orderDockShelter(target,entities);
        if(siegeCarrierCapacity(target.k))return orderSiegeBoarding(target,entities);
        const capacity=building ? (target.done&&civilizationGarrisonCapacity(target,S)) : (target.t===team&&transportCapacity(target,S));
        const cargo=target.cg||[];
        const reserved=target.k==='trn'?S.us.filter(u=>u.hp>0&&!u.ld&&u.t===team&&u.o==='B'&&u.tg===target&&!entities.includes(u)).length:0;
        if (!capacity || !Array.isArray(cargo) || new Set(cargo).size!==cargo.length ||
            cargo.some(u=>!S.us.includes(u)||u.hp<=0||u.ld!==target||u.t!==target.t||!U[u.k]||U[u.k].sh) ||
            cargo.length+reserved+entities.length>capacity || entities.some(u=>U[u.k].sh||siegeCarrierCapacity(u.k)&&u.cg?.length) ||
            (building && (target.t!==team||entities.some(u=>!buildingGarrisonCanBoard(target,u,S))))) return false;
        // Allied garrison sharing is deliberately unavailable until unload ownership
        // and passenger restoration are modeled across different owners.
      } else {
        if (building ? entities.some(u=>u.k!=='vil'&&!(u.k==='serjeant'&&target.k==='donjon'&&S.civ?.[team]===34&&target.t===team)&&!(target.t===team&&champiCanBuildOutpost(u,target.k))) || target.done&&target.hp>=target.mh :
            U[target.k]?.sh ? target.hp>=mhp(target)||entities.some(u=>u.k!=='vil'&&!U[u.k].sh) :
            entities.some(u=>!canRepairSiege(u,target))) return false;
      }
      const reach=order.type==='garrison'?(building?1.3:1.7):building?1:target.sh?1.2:SIEGE_REPAIR_RANGE;
      const routes=entities.map(u=>path(u,goalNear(target,reach)));
      if (routes.some(route=>!route)) return false;
      entities.forEach((u,i)=>{
        u.o=order.type==='garrison'?'B':building?'b':'rep';u.tg=target;u.p=routes[i];u.rp=1;
        u.pt=null;u.as=0;u.autoWorker=0;u.guardTarget=null;u.ret=0;
        u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.retreatRouteRetryAt=0;
        u.ut=null;u.unloadBeach=null;u.unloadRouteRetryAt=0;
      });
      return true;
    }
    if (order.type==='disembark') {
      const sight=visibility(S,team,W,H),point=order.point;
      if (!sight[Math.floor(point.y)*W+Math.floor(point.x)] || S.wt[Math.floor(point.y)*W+Math.floor(point.x)]===1 ||
          entities.some(u=>u.k!=='trn'||!Array.isArray(u.cg)||!u.cg.length||u.cg.length>transportCapacity(u,S)||new Set(u.cg).size!==u.cg.length||
            u.cg.some(c=>!S.us.includes(c)||c.hp<=0||c.ld!==u||c.t!==team||!U[c.k]||U[c.k].sh))) return false;
      const landings=entities.map(u=>transportLandingRoute(u,point.x,point.y));
      if (landings.some(landing=>!landing?.route?.length)) return false;
      entities.forEach((u,i)=>{
        u.o='U';u.tg=null;u.pt=null;u.as=0;u.autoWorker=0;u.guardTarget=null;
        u.ut=[point.x,point.y];u.unloadBeach=landings[i].beach.slice();u.p=landings[i].route;u.rp=1;u.unloadRouteRetryAt=0;
        u.retreating=false;u.retreatTarget=null;u.retreatRestUntil=0;u.retreatRouteRetryAt=0;
      });
      return true;
    }

    if (order.type === 'gather') {
      const node=lookup(order.target),sight=visibility(S,team,W,H);
      if(!node||!(node.amt>0)||!Number.isInteger(node.x)||!Number.isInteger(node.y)||
          node.x<0||node.y<0||node.x>=W||node.y>=H||S.nd[node.y*W+node.x]!==node||
          !sight[node.y*W+node.x]||(node.fm||node.trap)&&Number.isInteger(node.t)&&node.t!==team||
          node.herdable===1&&!livestockGatherAllowed(team,node)||entities.some(u=>!canGatherResource(u.k,node)))return false;
      const routes=entities.map(u=>path(u,goalNear(node,1)));
      if(routes.some(route=>!route))return false;
      entities.forEach((u,i)=>{
        if(resourceHasWorksite(u,node))orderResourceWork(u,node,routes[i]);
        else{
          const alt=nearbyResourceOrder(u,node,sight);
          orderResourceWork(u,alt?.n,alt?.route);
        }
      });
      return true;
    }
    if (order.type === 'build') return construct(entities,order,team);
    if(order.type==='mule-auto')return entities.length===1&&activeBuildings(entities)&&
       entities[0].k==='mule'&&resumeMuleCart(entities[0]);
     if (order.type === 'stop') {
      if(entities.some(e=>e.netId[0]==='b'))return entities.length===1&&
        activeBuildings(entities)&&entities[0].k==='mule'&&stopMuleCart(entities[0]);
      for (const u of entities) {
        u.o = 'i'; u.p = []; u.tg = null; u.pt = null; u.rp = 0;
        u.as = 0; u.autoWorker = 0; u.guardTarget = null; u.ret = 0;
        u.retreating = false; u.retreatTarget = null;
        u.retreatRestUntil = 0; u.retreatRouteRetryAt = 0;
        u.ut = null; u.unloadBeach = null; u.unloadRouteRetryAt = 0;
        if(u.k==='treb')u.trebSwitch=null;
        if (u.k === 'cart' || u.k === 'cog') {
          u.tradePaused = true; u.manualTradeMove = false;
        }
      }
      return true;
    }
    if (order.type === 'move'){
      if(entities.some(e=>e.netId[0]==='b'))return entities.length===1&&
        activeBuildings(entities)&&entities[0].k==='mule'&&
        orderMuleCart(entities[0],Math.floor(order.point.x),Math.floor(order.point.y));
      return moveUnits(entities, order.point);
     }
    if(order.type==='trade-mode')return orderCogTradeMode(entities,order.value,team);
    if(order.type==='chariot-mode')return orderChariotMode(entities,order.value,team);
    if(order.type==='trebuchet-mode')return orderTrebuchetMode(entities,order.value,team);
    if(order.type==='attack-ground')return orderGroundAttack(entities,order.point,team);
    if (order.type === 'attack-move' || order.type === 'patrol') {
      if (entities.some(u => !militaryUnit(u) || !Number.isFinite(u.x) || !Number.isFinite(u.y) ||
          u.x<0 || u.y<0 || u.x>=W || u.y>=H)) return false;
      // Resolve every outbound route before replacing any existing order.
      // Sight is not required for a ground destination; entity attacks still
      // require authoritative current sight in the separate attack branch.
      const routes=entities.map(u=>path(u,gp(order.point.x,order.point.y,1.2)));
      if (routes.some(route=>!route)) return false;
      entities.forEach((u,i)=>{
        u.pt = { a: [u.x, u.y], b: [order.point.x, order.point.y], to: 1, once: order.type==='attack-move' };
        u.o = 'p'; u.tg = null; u.p = routes[i].slice(); u.rp = 2;
        u.as = 0; u.autoWorker = 0; u.guardTarget = null; u.ret = 0;
        u.retreating = false; u.retreatTarget = null;
        u.retreatRestUntil = 0; u.retreatRouteRetryAt = 0;
        u.ut = null; u.unloadBeach = null; u.unloadRouteRetryAt = 0;
      });
      return true;
    }
    if(order.type==='convert'){const target=lookup(order.target);return !!target&&inSight(target,visibility(S,team,W,H),W,H)&&beginConversion(entities,target);}
    if(order.type==='relic'){
      const [carrier]=entities;
      if(!canCarryRelics(carrier)||!activeUnits(entities))return false;
      const pickup=order.target[0]==='r';
      const target=pickup?S.rel[Number(order.target.slice(1))]:lookup(order.target);
      if(pickup){
        if(carrier.rel||!target?.rl||target.c||target.m||
           !inSight({x:target.x,y:target.y,hp:1},visibility(S,team,W,H),W,H))return false;
      }else if(!carrier.rel||carrier.rel.c!==carrier||!S.rel.includes(carrier.rel)||
        !relicHomeFor(carrier,target))return false;
      const route=path(carrier,goalNear(target,pickup?.8:1));
      if(!route)return false;
      carrier.o='r';carrier.tg=target;carrier.p=route;carrier.rp=1;
      carrier.pt=null;carrier.as=0;carrier.guardTarget=null;
      if(carrier.k==='mon'||carrier.k==='missionary')resetConversion(carrier);
      return true;
    }
    if (order.type === 'attack') {
      if(entities.some(u=>u.k==='siegeTower'))return false;
      const target = lookup(order.target);
      const sight=visibility(S,team,W,H);
      const treeOrder=root.CK_SIM_SYNC.validResourceId(order.target);
      if(treeOrder){
        const boar=target?.huntKind==='boar'&&liveWildHunt(target);
        if(boar?(!sight[target.y*W+target.x]||!entities.every(canLureWildBoar)):(!isStandingTree(target)||!sight[target.y*W+target.x]||!entities.every(u=>canCutTree(u,S.tech))))return false;
      }else if(!target||target.hp<=0||target.ld||!isHostile(team,target.t)||!inSight(target,sight,W,H)||
          entities.some(u=>u.k==='mon'||u.k==='missionary'||u.st===4||unitBaseAttack(u.k,u.t)<=0))
        return false;
      for (const u of entities) {
        if(treeOrder&&u.st===2)u.st=0;
        u.o = 'a'; u.tg = target; u.p = []; u.pt = null; u.rp = 0;
        u.as = 0; u.autoWorker = 0; u.guardTarget = null;
      }
      return true;
    }
    if(order.type==='ratha-mode'){
      if(!activeUnits(entities)||S.civ?.[team]!==38||
         !['melee','ranged'].includes(order.value)||
         entities.some(u=>!['ratha','rathaM'].includes(u.k)))return false;
      let changed=false;
      for(const u of entities)if(setRathaMode(u,order.value))changed=true;
      return changed;
    }
    if (order.type === 'stance') {
      if (!Object.prototype.hasOwnProperty.call(STANCES, order.value) ||
          entities.some(u => u.k === 'vil')) return false;
      const stance = STANCES[order.value];
      for (const u of entities) applyUnitStance(u,stance);
      return true;
    }
    return false;
  }

  root.CK_GAME_COMMANDS = Object.freeze({
    lookup, visibility, inSight, buildingOptions, unitOptions, buildOptions, militaryUnit,
    execute,
    implementedTypes: Object.freeze([
      'garrison', 'repair', 'unload', 'disembark', 'wall-cross', 'gather', 'build', 'move', 'stop', 'patrol', 'march-waypoint', 'follow', 'guard', 'convert', 'relic', 'attack-move', 'attack-ground', 'attack', 'train', 'research', 'market', 'tribute', 'rally', 'stance', 'cancel', 'formation', 'ratha-mode', 'chariot-mode', 'trade-mode', 'trebuchet-mode', 'livestock', 'mule-auto', 'flare', 'trade-route'
    ])
  });
})(typeof window !== 'undefined' ? window : globalThis);
