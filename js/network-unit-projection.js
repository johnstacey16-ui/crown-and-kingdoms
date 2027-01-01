/* Team-relative battlefield projection: owned selection, visible opponents,
 * terrain sight, projectiles and relics. Never mutates simulation entities.
 * This module loads after authenticated network commands, before the canvas map.
 */
(function(root){
  'use strict';
  const economicUnits=new Set(['vil','fish','cart','cog']);
  // Derive unique troop labels from the same roster as the local tech tree.
  const rankLabels=new Set(['jarl','hearth','jomsviking','blackwood','ibirapema','guecha','templeGuard','kona','bolas','eagle','eagleScout','champi','fireLancer','rocketCart','genitour','mountedXbow','varangian',
    'knight','footkonnik','rathaM','longship','turtle','caravel','shrivamsha']);
  if(typeof CIV!=='undefined')for(const civ of CIV)rankLabels.add(civ.uu);
  function overviewRole(entity,isBuilding){
    if(!isBuilding)return economicUnits.has(entity.k)?'economy':
      root.CK_GAME_COMMANDS.militaryUnit?.(entity)?'military':null;
    if(ECOB.includes(entity.k)||['folwark','mule','feitoria'].includes(entity.k))return 'economy';
    const building=B[entity.k];
    return building?.atk||building?.tr?.some(kind=>kind!=='mon'&&kind!=='vil'&&U[kind]?.dmg>0)||
      ['palisade','wall','gate'].includes(entity.k)?'military':null;
  }
  function project(world,team,width,height,includeChart=true) {
    if(!world||!Number.isInteger(team)||team<0||team>=world.teamN||
      !Number.isInteger(width)||width<1||!Number.isInteger(height)||height<1)throw Error('Invalid unit map');
    const position=e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.x>=0&&e.y>=0&&e.x<width&&e.y<height;
    // Owned selection data and a separate current-sight battlefield projection.
    // No shared solo fog or mutable simulation objects enter the UI.
    const sight=root.CK_GAME_COMMANDS?.visibility?.(world,team,width,height);
    // Pose is a copied visual description. Rendering must never write facing or
    // animation fields into deterministic simulation entities.
    const pose=e=>{
      const visual=unitVisualPose(e,world.t);
      // This map projects north directly up. Its horizontal mirror already follows cos(heading).
      if((e.k==='vil'||e.k==='mil')&&visual.state===1){
        visual.away=Math.sin(visual.heading)<-1e-6;
        if(typeof unitWalkDirection==='function')visual.walkDir=unitWalkDirection(visual.heading,true);
      }
      const researched=typeof eliteUniqueUnitAppearance==='function'?eliteUniqueUnitAppearance:typeof eliteUniqueUnitUpgrade==='function'?eliteUniqueUnitUpgrade:null;
      if(e.mercKipchak||researched&&researched(e.k,e.t,world))visual.elite=true;
      if(e.k==='jian'&&e.hp<45)visual.broken=true;
      if(e.k==='fire'&&dragonShipActive(e.t,world))visual.dragonShip=true;
      if(e.k==='hulk')visual.hulkTier=hulkTier(e.t,world);
      if(e.k==='demo'&&demolitionLineActive(world.civ?.[e.t]))visual.demoTier=demolitionTier(e.t,world);
      if(e.k==='cgal'&&CANNON_GALLEON_CIVS.includes(world.civ?.[e.t]))visual.cannonTier=cannonGalleonTier(e.t,world);
      return visual;
    };
    const architecture=b=>Number.isInteger(world.age?.[b.t])&&world.age[b.t]>=0&&world.age[b.t]<4?{architectureAge:world.age[b.t]}:{};
    const construction=b=>({...architecture(b),...(b.k==='mule'&&typeof muleCartVisualPose==='function'?{pose:muleCartVisualPose(b,world.t)}:{}),complete:!!b.done,progress:b.done?1:
      Math.max(0,Math.min(1,Number.isFinite(b.pr)&&B[b.k]?.bt>0?b.pr/(b.buildTime??B[b.k].bt):0))});
    function militaryCategory(u){
      const definition=U[u.k];
      if(definition.sh)return null;
      if(LAND_SIEGE_WEAPONS.has(u.k)||u.k==='petard')return 'siege';
      if(definition.rng>2)return 'ranged';
      if(definition.mt||CAVARM.has(u.k))return 'cavalry';
      return 'melee';
    }
    function projectUnit(u){
      const basic={id:u.netId,kind:u.k,x:u.x,y:u.y,idle:u.o==='i'};
      if(!sight)return basic;
      const military=!!root.CK_GAME_COMMANDS.militaryUnit?.(u);
      return {...basic,...(rankLabels.has(u.k)||typeof isWhalingShip==='function'&&isWhalingShip(u)||u.k==='mil'&&world.tech?.[u.t]?.man||u.k==='hulk'||burmeseWarshipProfile(u.k,u.t,world)||u.k==='skirm'&&world.tech?.[u.t]?.imperialSkirmisher||u.k==='batele'&&world.tech?.[u.t]?.heavyBatele||u.k==='steppe'&&world.tech?.[u.t]?.eliteSteppe?{label:typeof unitActorName==='function'?unitActorName(u,world):unitName(u.k,u.t,world,u.mercKipchak)}:{}),team:u.t,military,category:military?militaryCategory(u):null,overviewRole:overviewRole(u,false),
        formation:u.netFormation==='split'?'split':'line',pose:pose(u),
        ...((u.k==='mon'||u.k==='missionary')?{faith:Math.max(0,Math.min(100,u.faith??100))}:{}),
        ...(canCarryRelics(u,world)?{carryingRelic:!!u.rel}:{}),
        commands:root.CK_GAME_COMMANDS.unitOptions(world,team,u),
        passengers:(u.cg||[]).filter(c=>c.hp>0&&c.ld===u&&c.t===team).length};
    }
    const view={width,height,team,
      units:world.us.filter(u=>u&&u.t===team&&u.hp>0&&!u.ld&&position(u)).map(projectUnit),
      buildings:world.bs.filter(b=>b&&b.t===team&&b.hp>0&&position(b)).map(b=>({id:b.netId,kind:b.k,x:b.x,y:b.y,size:b.s||1,
        rallyable:!!b.done&&(sight?root.CK_GAME_COMMANDS.buildingOptions(world,team,b).some(o=>o.type==='train'):b.k==='tc'),
        ...(sight?{team:b.t,overviewRole:overviewRole(b,true),...construction(b),passengers:(b.cg||[]).filter(c=>c.hp>0&&c.ld===b&&c.t===team).length,selectable:!!b.done,label:B[b.k]?.n||b.k,commands:root.CK_GAME_COMMANDS.buildingOptions(world,team,b)}:{}),
        rally:b.rally&&position(b.rally)?{x:b.rally.x,y:b.rally.y}:null}))};
    if(sight){
      const visible=e=>root.CK_GAME_COMMANDS.inSight(e,sight,width,height);
      const tradePartner=e=>e.done&&['market','dock'].includes(e.k);
      const details=e=>({...(tradePartner(e)?{tradePartner:true}:{}),id:e.netId,kind:e.k,team:e.t,x:e.x,y:e.y,size:e.s||0,...(e.s?construction(e):{pose:pose(e)}),
        overviewRole:overviewRole(e,!!e.s),hp:e.hp,maxHp:e.mh||Math.max(e.hp,unitMaxHealth(e.k,e.t,world,e.mercKipchak)+(e.coiledHp||0)+(e.k==='tigerCav'?(e.tigerKills||0)*10:0)),
        label:e.s?(B[e.k]?.n||e.k):((rankLabels.has(e.k)||typeof isWhalingShip==='function'&&isWhalingShip(e)||e.k==='mil'||e.k==='hulk'||burmeseWarshipProfile(e.k,e.t,world)||e.k==='longship'||e.k==='camel'||e.k==='leitis'||e.k==='skirm'&&world.tech?.[e.t]?.imperialSkirmisher||e.k==='batele'&&world.tech?.[e.t]?.heavyBatele||e.k==='steppe'&&world.tech?.[e.t]?.eliteSteppe)&&typeof unitName==='function'?(typeof unitActorName==='function'?unitActorName(e,world):unitName(e.k,e.t,world,e.mercKipchak)):U[e.k]?.n||e.k),hostile:world.dip?.[team]?.[e.t]!=='neutral'&&world.dip?.[team]?.[e.t]!=='ally'});
      view.battlefield={time:Number.isFinite(world.t)?world.t:0,resources:{...world.res?.[team]},visible:[],tiles:[],enemies:[],allies:[],health:{},attackers:[],treeCutters:[],builders:[],gatherers:{},construction:root.CK_GAME_COMMANDS.buildOptions(world,team),paths:{},projectiles:[],relics:[]};
      const field=view.battlefield;
      field.terrainCharted=hasCircumnavigation(team,world);
      field.startingEnemyTownCenters=startingEnemyTownCenters(world,team,sight,width).map(({x,y})=>({x,y}));
      field.revealedEnemyCastles=revealedEnemyCastles(world,team,sight,width);
      field.treasonKings=activeTreasonKings(team,world).filter(position);
      field.startingRelics=startingRelicMarkers(world,team,sight,width).map(({x,y})=>({x,y}));
      for(let i=0;i<sight.length;i++)if(sight[i]||(includeChart&&field.terrainCharted)){
        if(sight[i])field.visible.push(i);
        const node=sight[i]?world.nd?.[i]:null;
        field.tiles.push({index:i,water:world.wt?.[i]===1?1:world.wt?.[i]===2?2:0,elevation:world.el?.[i]||0,
          node:node&&node.amt>0&&['w','f','g','s'].includes(node.k)?{id:node.netId,owner:node.t,kind:node.k,amount:node.amt,fish:!!node.fi,...(node.whale===1?{whale:true,label:'Whale'}:{}),...(node.shoreFish===1?{shoreFish:true}:{}),farm:!!node.fm,...(node.pasture===true?{pasture:true}:{}),animal:!!node.an,...(node.huntKind?{huntKind:node.huntKind,huntHp:node.huntHp,label:node.huntKind==='boar'?'Wild Boar':'Deer'}:{}),...(node.herdable===1?{herdable:true}:{}),...(node.herdTeam!==undefined?{herdTeam:node.herdTeam}:{}),...(node.carcass===1?{carcass:true,preserved:world.civ?.[node.preservedBy]===51,label:world.civ?.[node.preservedBy]===51?'Preserved meat':'Carcass'}:{}),trap:!!node.trap}:null});
      }
      for(const e of [...world.us,...world.bs])if(e&&e.hp>0&&position(e)&&!e.ld){
        if(e.redCliffs&&(e.t===team||visible(e)))(field.redCliffs||=[]).push({x:e.x+(e.s||0)/2,y:e.y+(e.s||0)/2});
        if(e.t===team){field.health[e.netId]={hp:e.hp,maxHp:e.mh||Math.max(e.hp,unitMaxHealth(e.k,e.t,world,e.mercKipchak)+(e.coiledHp||0)+(e.k==='tigerCav'?(e.tigerKills||0)*10:0))};
          const destination=e.p?.at(-1);if(destination&&Number.isFinite(destination[0])&&Number.isFinite(destination[1]))field.paths[e.netId]={x:destination[0],y:destination[1]};
          if(!e.s&&e.k==='vil')field.builders.push(e.netId);
          if(!e.s&&(e.k==='vil'||e.k==='fish'))field.gatherers[e.netId]=e.k;
          if(!e.s&&unitBaseAttack(e.k,e.t,world)>0&&e.st!==4)field.attackers.push(e.netId);
          if(!e.s&&canCutTree(e,world.tech))field.treeCutters.push(e.netId);
        }else if(visible(e)){
          (world.dip?.[team]?.[e.t]==='ally'?field.allies:field.enemies).push(details(e));
        }
      }
    }
    if(sight)view.battlefield.flares=(root.CK_SIM_SYNC?.activeFlares(world)||[])
      .filter(flare=>flare.team===team||world.dip?.[team]?.[flare.team]==='ally')
      .map(flare=>({...flare}));
    if(sight)for(const [index,q] of (world.rel||[]).entries()){
      const point=q.c||q;
      if(!q.m&&position(point)&&(!q.c||(point.hp>0&&!point.ld))&&sight[Math.floor(point.y)*width+Math.floor(point.x)])
        view.battlefield.relics.push({x:point.x,y:point.y,carried:!!q.c,...(q.c?{}:{id:'r'+index})});
    }
    if(sight)for(const z of world.khitansFire||[])if(position(z)&&sight[Math.floor(z.y)*width+Math.floor(z.x)])(view.battlefield.khitansFire||=[]).push({x:z.x,y:z.y});
    if(sight)for(const p of world.pj||[])if(p&&!p.dead&&position(p)&&sight[Math.floor(p.y)*width+Math.floor(p.x)])view.battlefield.projectiles.push({x:p.x,y:p.y,
      style:typeof projectileVisualStyle==='function'?projectileVisualStyle(p.a?.k,p.a?.louStone):'arrow',heading:typeof projectileVisualHeading==='function'?projectileVisualHeading(p):null});
    return view;
  }
  root.CK_UNIT_PROJECTION=Object.freeze({project});
})(typeof window!=='undefined'?window:globalThis);
