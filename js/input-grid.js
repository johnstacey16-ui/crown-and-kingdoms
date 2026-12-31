/* PC grid slots refer to catalogue IDs, never to filtered menu positions.
 * Solo and projected multiplayer lists may offer different units/upgrades. */
const pcGrid=(()=>{
 const rows='qwertasdfgzxcvb';
 const build={
  q:['house','mill folwark','mine','lumber','dock','farm','smith','market','monastery fchurch','univ rorGovernment','tc','wonder','caravanserai','mule','feitoria'],
  w:['bar','rng','stable','siege','settlement','outpost','palisade','wall','tower donjon','bombardTower','gate',null,'castle rorAcademy','krepost','donjon']
 };
 const train={
  tc:['vil'],bar:['mil legionary champi rorClub','spear rorSlinger','varangian','eagleScout eagle','templeGuard ibirapema jian'],rng:['arc xbow rorBow','skirm','cavarch mountedXbow bolas xianbei rorChariotArcher','hcan','eled'],
  stable:['scout winged camelscout rorScout','knight shrivamsha heiGuang rorCavalry','camel rorCamel','batele rorElephant','steppe rorChariot'],
  siege:['ram','mang rorStoneThrower','scor warChariot rorBallista','bomb houfnice','siegeTower'],castle:['unique','treb tractionTreb','petard','mountedTreb','liuBei caoCao sunJian'],
  monastery:['mon','templeGuard missionary'],fchurch:['mon','warpriest'],market:['cart'],dock:['fish','cog','trn','gal rorScoutShip',null,'fire rorFireShip','demo','cgal dromon catapultGalleon louChuan rorCatapultShip','hulk longship turtle caravel thirisadai'],
  krepost:['konnik'],donjon:['serjeant'],rorAcademy:['rorHoplite']
 };
 const monastic={e:'devotion faith',r:'heresy',v:'herbalMedicine',b:'eliteTempleGuard',
  a:'redemption',s:'atonement',d:'sanctity',f:'fervor rorPolytheism',g:'blockPrinting rorAstrology',z:'illumination',x:'theocracy'};
 const dockShift={z:'demolitionShip heavyDemolition',x:'eliteCgal',c:'eliteTurtle eliteCaravel eliteLongship'};
 const marketOrders={a:'sell-f',s:'sell-w',d:'sell-s',z:'buy-f',x:'buy-w',c:'buy-s'};
 const ancientMarket={q:'wheel',w:'rorWoodworking rorArtisanship rorCraftsmanship',e:'rorStoneMining rorSiegecraft',r:'rorGoldMining rorCoinage',t:'rorDomestication rorPlow rorIrrigation'};
 const ancientGranary={q:'rorSmallWalls rorMediumWalls rorFortifiedWalls',w:'rorWatchTower rorSentryTower rorGuardTower rorBallistaTower'};
 const ancientStorage={w:'armR armR2 armR3',a:'forging ironCasting blastFurnace',s:'armI armI2 armI3',d:'armC armC2 armC3'};
 const upgrades={
  rorAcademy:{a:'rorPhalanx rorCenturion'},rorGovernment:{a:'rorNobility',s:'rorUrbanization'},
  market:{w:'caravan',e:'guilds',r:'coinage banking'},
  dock:{z:'fishingLines gillnets',x:'navalAtk',c:'navalHull',v:'warHulk carrack galleon rorWarGalley rorTrireme',b:'fastFire rorJuggernaut'},
  castle:{f:'cons',z:'hoardings',x:'sappers'},
  monastery:monastic,fchurch:monastic,
  tc:{a:'loom',s:'wheel handcart',r:'townWatch townPatrol',z:'age'},
  bar:{v:'eliteFireLancer',a:'man longs twohand champ legionaryUpgrade champiRunner champiWarrior eliteChampi rorAxeman rorBroadSword rorLongSword rorLegion',s:'pike halb',d:'eliteVarangian',f:'eagleWarrior eliteEagle',g:'eliteTempleGuard eliteIbirapema',z:'squires',x:'arson',b:'gambesons'},
  rng:{a:'xbow arb rorImprovedBow rorCompositeBow',s:'elsk imperialSkirmisher',d:'heavyCavArch heavyMountedXbow eliteBolas',f:'cranequins',v:'eliteGenitour',z:'thumb',x:'parthianTactics'},
  stable:{a:'lcav huss wingedHussar',s:'cavl pala savar heavyHeiGuang rorHeavyCavalry rorCataphract',d:'hcamel imperialCamel',z:'blood rorScythedChariot',x:'husb rorArmoredElephant'},
  siege:{z:'siegeup',v:'heavyRocketCart',a:'cappedRam siegeRam',s:'onager siegeOnager rorCatapult',d:'heavyScorp rorHelepolis',f:'houfniceUpgrade'},
  univ:{q:'mas arch',w:'crane',e:'fw',r:'gtow keep',t:'slit',
   a:'murderHoles',s:'ballistics',d:'chem',f:'bombardTower',g:'siegeEngineers',
   z:'careening dryDock',x:'clinkerConstruction carvelHull',c:'heatedShot',v:'siphons incendiaries',b:'shipwright'},
  mill:{q:'coll plow crop domestication pastoralism transhumance'},folwark:{q:'coll plow crop'},lumber:{q:'axe saw twoManSaw'},
  mine:{q:'gmine veinSurvey',w:'smine quarryHaulage'},
  settlement:{q:'coll plow crop',w:'axe saw twoManSaw',e:'gmine veinSurvey',r:'smine quarryHaulage',a:'pike halb',s:'elsk'},
  smith:{q:'atkR bodkin atkR2',w:'armR armR2 armR3',a:'forging ironCasting blastFurnace',s:'armI armI2 armI3',d:'armC armC2 armC3'}
 };
 const jump={h:'tc',b:'bar',a:'rng',l:'stable',k:'siege',v:'castle',s:'smith',u:'univ',y:'monastery',
  m:'market',d:'dock',i:'mill',z:'lumber',g:'mine',q:'bar',w:'rng',e:'stable',r:'siege'};
 const unit={q:'patrol',w:'guard',e:'follow',r:'attack-move',g:'stop',t:'garrison'};
 function key(e){
  if(e.code==='Period')return '.';
  if(e.code==='Comma')return ',';
  if(/^Digit[0-9]$/.test(e.code))return e.code.slice(-1);
  return e.key.toLowerCase();
 }
 function find(options,type,values){
  if(!values)return;
  for(const value of values.split(' ')){
   const entry=options.find(o=>o.type===type&&o.value===value);
   if(entry&&!entry.completed&&entry.locked!=='Researched')return entry;
  }
 }
 function building(options,kind,key,shift=false){
  const ancient=options.some(o=>o.type==='research'&&String(o.value).startsWith('ror'));
  if(ancient){const native=kind==='market'?ancientMarket:kind==='mill'?ancientGranary:kind==='lumber'?ancientStorage:null;if(native&&native[key]){const pick=find(options,'research',native[key]);if(pick)return pick;}}
  if(kind==='market'&&marketOrders[key])return find(options,'trade',marketOrders[key]);
  if(kind==='dock'&&shift&&dockShift[key])return find(options,'research',dockShift[key]);
  if(key==='c'&&kind==='stable')return find(options,'train','tarkan');
  if(key==='c'&&(kind==='bar'||kind==='siege'))return find(options,'train',kind==='bar'?'fireLancer':'rocketCart');
  if(kind==='rng'&&key==='c')return find(options,'train','genitour');
  if(kind==='rng'&&key==='b')return find(options,'train','grenadier');
  if(kind==='rng'&&key==='g')return find(options,'train','slinger');
  if(kind==='settlement'&&['t','g'].includes(key))return find(options,'train',key==='t'?'spear':'skirm');
  // Resolve unique research against the offered menu, including projected teams.
  if((kind==='castle'||kind==='krepost')&&['a','s','d'].includes(key)){
   const slot=key==='a'?'elite':key==='s'?'ut':'ut2';
   for(const civ of CIV){
    const entry=find(options,'research',civ[slot]?.k);
    if(entry)return entry;
   }
   return;
  }
  const values=train[kind]?.[rows.indexOf(key)];
  if(values==='unique')return options.find(o=>o.type==='train'&&!['knight','petard','treb','mercKipchak','mountedTreb','tractionTreb','liuBei','caoCao','sunJian'].includes(o.value));
  return find(options,'train',values)||find(options,'research',upgrades[kind]?.[key]);
 }
 function construction(options,page,key){
  return find(options,'build',build[page]?.[rows.indexOf(key)]);
 }
 return {key,rows,building,construction,jump,unit};
})();
