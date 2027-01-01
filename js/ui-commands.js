/* Xbox command wheel, villager priority and quick-select HUD components.
 * Original presentation only: move no gameplay input, simulation or save state.
 * Loaded after js/ui.js so the shared text and drawing primitives remain single-owned. */
/* In-game radial commands, control groups, quick-select strip and unit tooltip labels. */
const DS={
 'Nobility':'Improves the health of Scouts, Cavalry and Chariots.','Urbanization':'Houses provide eight population instead of four.','Astrology':'Priests convert hostile targets 25% faster.','Polytheism':'Priests move 20% faster.',
'Jarl':'Mounted axe-thrower dealing melee-type damage, strong against infantry.',
'Hearth Troop':'Heavy shield infantry with a periodic long-range javelin attack.',
'Jomsviking':'Durable anti-cavalry infantry that throws torches at enemy ships and buildings.',
'Blackwood Archer':'Trained in pairs for one price; each uses half a population slot.',
'Ibirapema Warrior':'Heavy infantry with a sweeping attack against nearby enemies in front.',
'Guecha Warrior':'Ranged counter-unit; fallen Guechas heal nearby comrades.',
'Temple Guard':'Heavy infantry that attacks faster during sustained combat.',
'Catapult Galleon':'Imperial naval siege ship; long-range stone attacks against coastal buildings. No Chemistry required.',
'Kona':'Mounted warrior deals extra damage to wounded units.',
'Bolas Rider':'Mounted counter-archer with a charged slowing attack.',
'Eagle Scout':'Fast regional infantry scout. Strong against Monks and siege; upgraded at the Barracks.',
'Eagle Warrior':'Pierce-resistant infantry that counters Monks, siege and cavalry.',
'Mounted Crossbowman':'Slow-firing mounted archer. Keep distance from spears and skirmishers.',
'Heavy Mounted Crossbowman':'Mounted Crossbowmen gain 10 HP, 1 attack and train in 30 seconds before bonuses.',
'Cranequins':'Mounted Crossbowmen gain 1 range and deal 2 extra damage to infantry.','Deep Vein Survey':'Villagers gather gold 12% faster after Gold Mining.','Quarry Haulage':'Villagers carry 4 extra stone per trip after Stone Mining.','Battle Elephant':'Heavy cavalry that tramples nearby enemies.','Elite Battle Elephant':'Improved health and pierce armour, with stronger attacks against buildings.','Chatras':'Battle Elephants gain 100 hit points, including those already fielded.','Paper Money':'Lumberjacks generate gold as they chop wood.','Rattan Archer':'Foot archer with high pierce armour and bonus damage against Spearmen.','Elite Rattan Archer':'Foot archer with improved range, damage and pierce armour.','Imperial Skirmisher':'Imperial upgrade for Elite Skirmishers. Vietnamese and allied kingdoms can research it at the Archery Range.','Organ Gun':'Fires six pellets in a spread. Strong against groups of infantry and skirmishers.','Elite Organ Gun':'Fires seven pellets with more damage and armour. Trains faster.','Caravel':'Fires through enemies in a line. Strong against groups of long-range warships.','Elite Caravel':'Fires through enemies in a line with more range, attack and pierce armour.','Arquebus':'Gunpowder shots travel faster and lead moving targets, including Bombard Tower fire.','Artillery':'Bombard Cannons, Cannon Galleons and Bombard Towers gain 2 range.','Counterweights':'Mangonel-line attack and Trebuchet damage against buildings increase by 15%.','Guilds':'Reduces the Market commodity trading fee to 15%.','Caravan':'Trade Carts and Trade Cogs move 20% faster.','Medium Warships':'Upgrades the three Feudal main warships to their Castle Age hulls.','Heavy Warships':'Upgrades War Hulks and available Galley and Fire Ship lines to Imperial ranks.','Heated Shot':'Towers and Castles deal extra damage to ships.','Fishing Lines':'Fishing Ships gather 10% faster and carry 5 more.','Gillnets':'Fishing Ships gain another 10% gathering speed and 5 carry capacity.','Clinker Construction':'Ships move 10% faster.','Carvel Hull':'Ships gain a further 10% movement speed.','Careening':'Ships gain +1 pierce armour.','Dry Dock':'Ships gain another +1 pierce armour.','Two-Man Saw':'Villagers gather wood 10% faster. The Burmese receive it automatically in the Imperial Age.','Circumnavigation':'Charts terrain across the map and makes ships train one-third faster. Scouting still provides current sight.','Dromon':'Imperial siege warship that fires volleys of stones at coastal defences. It has a three-tile minimum range.','Condottiero':'Fast infantry that counters gunpowder units. Trained at Imperial Age Barracks by Italians and their allies.','Slinger':'Inca ranged infantry counter. Also effective against monks and siege. Andean Sling removes its close-range dead zone and adds 1 attack.','Siege Tower':'Carries ten foot troops or Villagers. Target a hostile wall or palisade to land the crew on the far side. Gates and double walls block the crossing.','Petard':'Single-use Castle Age breacher. Most effective against walls and gates.','Kamandaran':'Archers and Crossbowmen cost 50 wood and no gold after research.','Cataphract':'Byzantine cavalry. Blocks 12 points of cavalry bonus damage, or 16 when Elite.','Chieftains':'Infantry gain +5 attack against cavalry and +4 against camel units.','Silk Road':'Trade Carts and Trade Cogs cost 50% less to train.','Andean Sling':'Skirmishers and Slingers can fire at close range. Slingers gain +1 attack.','Royal Heirs':'Shotel Warriors and camel units take 3 less damage from mounted attackers.','Tigui':'Town Centres fire 8 additional arrows each volley, on top of ordinary garrison fire.','Shatagni':'Hand Cannoneers gain 2 range. Imperial Age; 500 food and 650 gold.','Hulche Javelins':'Skirmishers throw a second javelin that deals 1 pierce damage on impact.','Furor Celtica':'Rams, Mangonels, Scorpions, Bombard Cannons and Trebuchets gain 40% base HP, including existing troops.','Bimaristan':'Monks restore 75 HP per minute to friendly land troops within five tiles.','Supremacy':'Villagers gain 40 hit points, 6 attack and 2 melee and pierce armour.','Elite Steppe Lancer':'+15 base HP, +3 attack, +1 pierce armour. Base training time 20s.','Nomads':'Completed Mongol Houses keep their population room when destroyed after research.','Chivalry':'Frankish Stables train and research 40% faster.','Warwolf':'Trebuchets aim accurately at stationary units and hit foes within 0.5 tiles.','Yeomen':'Foot archers and Skirmishers gain 1 range; Watch Towers gain 2 attack.','Detinets':'Replaces 40% of Castle and Watch Tower stone costs with wood, including repairs.','Marauders':'Allows Tarkans to be trained at Hunnic Stables.','Atheism':'Hostile kingdoms earn half relic gold and accumulate Wonder and Relic victory progress 20% slower.','Corvinian Army':'Replaces Magyar Huszar gold cost with food: 80 food per unit.','Sipahi':'Mounted archers gain 20 hit points, including existing troops.','Villager':'Gathers resources, builds and repairs buildings, ships and siege weapons. Weak in combat.','Militia':'Cheap infantry. Available from the Founding Age.','Spearman':'Infantry that counters cavalry.','Archer':'Ranged. Weak against melee and cavalry.','Scout Cavalry':'Fast scout and raider.','Knight':'Strong cavalry, good against archers. Castle Age.','Crossbowman':'Stronger ranged infantry. Castle Age.','Battering Ram':'Carries up to six foot troops or Villagers. Infantry passengers increase speed and damage against buildings.','Monk':'Heals allies, converts enemy units, carries relics.','House':'+5 population cap.','Lumber Camp':'Wood drop-off. Build beside forests.','Mining Camp':'Gold and stone drop-off. Build beside mines.','Mill':'Food drop-off for berries, deer and farms.','Farm':'Renewable food. Reseeds for 36 wood as Teutons, 60 otherwise.','Barracks':'Trains Militia; Spearmen unlock in Feudal Age.','Archery Range':'Trains archers. Needs a Barracks.','Stable':'Trains cavalry. Needs a Barracks.','Blacksmith':'Military upgrades. Needs a Barracks.','Market':'Trade 100 at a time for Gold. Prices move with each trade, then drift back.','Trade Cart':'Automatically carries gold between different kingdoms’ markets; income scales with route distance.','Trade Cog':'A naval trader that carries gold between different kingdoms’ docks.','Bombard Tower':'Imperial defence that fires one cannonball per volley and shelters five units. University research unlocks construction.','Watch Tower':'Shoots enemies in range and reveals terrain.','Castle':'Strong defence; trains Knights, Crossbowmen and Rams.','Stone Wall':'Blocks movement. Place successive sections to chain walls. Leave a gap!','Monastery':'Trains Monks. Needs Castle Age.','Siege Workshop':'Trains Rams, Mangonels and Scorpions. Castle Age.','University':'Crane, Masonry and Arrowslits. Needs a Blacksmith.','Trebuchet':'Huge range, wrecks buildings. Imperial Age.','Camel Rider':'Counters cavalry. Castle Age.','King':'Regicide: if your King dies you lose.','Wonder':'Hold it for 5 minutes to win (Wonder victory only).','Gate':'Your units pass through; enemies are blocked.','Outpost':'Cheap lookout with a long view.','Skirmisher':'Cheap ranged unit that counters archers.','Mangonel':'Siege with splash damage. Castle Age.','Scorpion':'Bolt thrower, strong against infantry.','Dock':'Build on the shore. Trains Fishing Ships and War Galleys.','Fishing Ship':'Catches fish and delivers them to a Dock.','Transport Ship':'Carries land units. Target the ship to board or the shore to unload.','War Galley':'Ranged warship. Castle Age.','Donjon':'Sicilian fortified tower. Trains Serjeants; Serjeants can build additional Donjons.','Serjeant':'Sicilian armoured infantry. Can build or repair an owned Donjon.','Advance: Feudal Age':'Unlocks military buildings, towers and the Market.','Advance: Castle Age':'Unlocks Castle, Knights, Crossbowmen, Rams and Monks.','Advance: Imperial Age':'Unlocks the strongest upgrades.',
'Folwark':'Polish food drop-off and housing. Collects 10% of nearby owned farms’ food when planted or reseeded.',
'Obuch':'Polish heavy infantry. Successful hits reduce enemy armour.',
'Winged Hussar':'Imperial upgrade for Polish and Lithuanian Light Cavalry. Strong against monks and gunpowder units, and resistant to conversion.',
'Hussite Wagon':'Bohemian fortified gunpowder wagon. Shields allied units behind it from ranged attacks.',
'Houfnice':'Upgraded Bohemian bombard artillery, researched in the Siege Workshop.',
'Szlachta Privileges':'Polish Knights require much less Gold.',
'Lechitic Legacy':'Polish Scout-line cavalry damages nearby hostile troops.',
'Wagenburg Tactics':'Bohemian gunpowder units move faster.',
'Hussite Reforms':'Bohemian monks and monastery technologies can use Food instead of Gold.',
'Houfnice Upgrade':'Improves Bombard Cannons to Bohemian Houfnice.',
'Urumi Swordsman':'Dravidian infantry. A charged strike against a unit also damages nearby enemies.',
'Elite Urumi Swordsman':'Increase Urumi health and damage and shorten the charge cooldown.',
'Thirisadai':'Imperial Age warship that fires one heavy arrow and four light arrows per volley.',
'Medical Corps':'Dravidian elephant units regenerate 30 hit points per minute.',
'Wootz Steel':'Dravidian infantry and melee cavalry bypass armour on enemy troops. Ships, siege and buildings retain their armour.',
'Centurion':'Roman mounted commander; nearby Militia and Legionaries attack and move faster.',
'Legionary':'Roman armoured infantry replacing the late Militia line after research.',
'Legionary Upgrade':'Turns Roman Militia into Legionaries and unlocks Barracks production.',
'Ballistas':'Scorpions fire 33% faster and the Galley line gains 2 attack.',
'Comitatenses':'Militia, Legionaries, Knights and Centurions train 50% faster and gain a +5 charge attack.',
'Elite Centurion':'Centurions gain 45 HP, 2 attack and 1 melee armour. The infantry aura reaches 12 tiles and grants 15% movement speed.',
'Composite Bowman':'Armenian archer. Ignores enemy unit armour when dealing ranged damage.',
'Warrior Priest':'Armenian fighting healer. Fereters improves its healing.',
'Monaspa':'Georgian cavalry. Nearby friendly Knights and Monaspas boost its melee damage.',
'Cilician Fleet':'War Galleys and Dromons gain +1 range. Demolition Ships gain a 20% larger blast radius.',
'Fereters':'Armenian infantry other than Spearmen gain 30 hit points. Warrior Priests heal twice as fast.',
'Rocket Cart':'Fires eight rockets over an area. Keep outside minimum range.',
'Fire Lancer':'Opens with gunpowder before fighting cavalry at close range.',
'Genitour':'Mounted skirmisher. Counter archers from a distance and avoid close combat.',
'Elite Genitour':'+5 HP, +1 attack and +1 sight. Trains in 23 seconds before bonuses.',
'Karambit Warrior':'Fast Malay infantry. Two warriors share one population slot.',
'Thalassocracy':'Docks fire defensive arrows at enemies within range.',
'Forced Levy':'Militia-line troops cost food instead of gold.',
'Camel Archer':'Mounted archer with +4 damage against mounted archers.',
'Elite Camel Archer':'+10 HP, +1 attack, +1 melee armour and +6 total against mounted archers.',
'Kasbah':'Your Castles and allied Castles train and research 25% faster.',
'Maghrebi Camels':'Camel Riders and Camel Archers recover 15 HP per minute.',
'Svan Towers':'Georgian defensive buildings gain +2 attack.',
'Aznauri Cavalry':'Georgian mounted troops consume 20% less population capacity.',
'Leitis':'Lithuanian heavy cavalry. Bypasses melee armour on units and gains attack from stored relics.',
'Elite Leitis':'Adds 30 hit points, 3 attack and 1 melee armour. New riders train in 18 seconds.',
'Elite Composite Bowman':'Strengthens Armenian Composite Bowman combat.',
'Elite Monaspa':'Strengthens Georgian Monaspa cavalry.',
'Fortified Church':'Armenian and Georgian Monastery replacement. Stores relics, garrisons villagers and defends itself when occupied.',
'Mule Cart':'Armenian and Georgian mobile wood, gold, stone and hunted-food drop-off. Move it or allow it to follow resources. Research wood and mining technologies here.'};

function stt(a){
 if(!a||a.q)return '';
 const d=U[a.k],t=S.tech?.[a.t];
 // A stale selection may outlive its unit definition or team's research on
 // recovery/reload. The HUD must remain drawable so B can deselect it.
 if(!d||!t)return 'Stats unavailable';
 if(a.k==='mon'||a.k==='missionary')return 'Conversion '+conversionRange(a,null)+'  Faith '+Math.floor(a.faith??100)+'%';
 const b=(d.rng<2||a.k==='jarl'?meleeResearchAttackBonus(t,a.k,a.t):arrowBonus(a))+
  (a.k==='scout'&&(S.age?.[a.t]||0)>=1?2:0)+researchedUnitAttackBonus(a.k,a.t,t)+
  (typeof lithuanianRelicAttack==='function'?lithuanianRelicAttack(a):0)+
  (typeof georgianMonaspaFormationBonus==='function'?georgianMonaspaFormationBonus(a):0)+(typeof hamaskBonus==='function'?hamaskBonus(a):0);
 const baseAttack=unitBaseAttack(a.k,a.t)+(a.k==='jian'&&a.hp<45?3:0)+(a.k==='tigerCav'?(a.tigerKills||0):0);
 return 'Atk '+baseAttack+(b?'+'+b:'')+'  Armor '+combatArmor(a,'m')+'/'+combatArmor(a,'p')+
  (d.rng>2?'  Rng '+attackRange(a):'');
}

// The radial renderer and gamepad handler must agree on empty, stale and
// paginated command lists. An empty list is one safe, zero-choice page.
function radialMenuPage(m){
 // Keep item positions stable for controller cursors and custom build pages.
 // Invalid/stale entries render as inert placeholders, never call unknown code.
 const raw=Array.isArray(m?.items)?m.items:[],
  items=raw.map(item=>item&&typeof item==='object'&&typeof item.l==='string'&&item.l.length?
   {...item,c:item.c&&typeof item.c==='object'?item.c:{},
    lk:typeof item.lk==='string'?item.lk:''}:
   {l:'Unavailable',lk:'',c:{},fn:null}),N=items.length;
 const custom=Array.isArray(m?.pr)?m.pr.filter(p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<N&&p[1]>p[0]&&p[1]<=N):[];
 const pr=custom.length?custom:N?Array.from({length:Math.ceil(N/12)},(_,i)=>[i*12,Math.min(N,i*12+12)]):[[0,0]];
 const requested=Number.isInteger(m?.pg)&&(!Array.isArray(m?.pr)||custom.length)?m.pg:0,pg=Math.max(0,Math.min(requested,pr.length-1));
 return {items,pr,pg,a0:pr[pg][0],n:pr[pg][1]-pr[pg][0]};
}

// List menus use the same validated entries and controller page bounds as
// radial menus. A stale index or malformed command cannot break the HUD.
function listMenuPage(m){
 const {items,a0,n}=radialMenuPage(m),N=items.length;
 const i=n&&Number.isInteger(m?.i)&&m.i>=a0&&m.i<a0+n?m.i:a0;
 return {items,N,i}
}

/* Figma focus treatment for the existing controller-owned command wheels.
 * Compact layouts only change the drawing: radialMenuPage and the gamepad
 * direction/selection logic continue to use their unchanged item indices. */
const CK_COMMAND_UI=Object.freeze({
 focus:'#f2c14e',selected:'#354651',panel:'#111820',text:'#f1f5f9',
 muted:'#cbd5e1',brass:'#d9b568',cream:'#f5d27b',danger:'#ff8b82'
});
function commandLabelFit(value,width,size){
 const label=String(value??''),limit=Math.max(1,Math.floor(Math.max(0,width)/(Math.max(1,size)*.62)));
 return label.length<=limit?label:label.slice(0,Math.max(0,limit-1))+'…';
}
function commandCost(it){
 return it.lk||(Object.values(it.c||{}).some(n=>n>0)?cs(it.c):'');
}
// Wrap near the midpoint, with Canvas maxWidth for unusually long words.
function drawCommandLabel(label,x,y,width,size,color){
 const text=String(label??'');
 X.font=`bold ${size}px system-ui,sans-serif`;
 const measure=s=>X.measureText?.(s)?.width??s.length*size*.62;
 let split=0;
 if(measure(text)>width){
  let best=Infinity;
  for(let i=1;i<text.length-1;i++)if(text[i]===' '){
   const longest=Math.max(measure(text.slice(0,i)),measure(text.slice(i+1)));
   if(longest<best){best=longest;split=i}
  }
 }
 if(split){
  tx(text.slice(0,split),x,y-size/2,size,color,'center',width);
  tx(text.slice(split+1),x,y+size/2,size,color,'center',width);
 }else tx(text,x,y,size,color,'center',width);
}
function compactCommandLayout(width,height,count,selected){
 const w=Math.max(200,Math.min(560,width-24));
 const rh=48,visible=Math.min(count,Math.max(1,Math.floor((height-154)/rh)));
 const focus=Math.max(0,Math.min(selected,count-1));
 const start=Math.max(0,Math.min(focus-Math.floor(visible/2),count-visible));
 const h=52+visible*rh+54;
 return {w,x:(width-w)/2,y:Math.max(4,(height-h)/2),rh,visible,start,h};
}
/* Original lightweight Canvas2D command glyphs. No texture atlas, image
 * requests or simulation state: Xbox command wheels remain fully offline. */
function commandArtKind(label){
 const text=typeof label==='string'?label.toLowerCase():'';
 if(/\b(?:farm|mill|berry|berries|food|forage|fish trap|folwark)\b/.test(text))return 'food';
 if(/\b(?:lumber|wood|tree|forest|chop)\b/.test(text))return 'wood';
 if(/\b(?:stone|wall|palisade|gate|masonry)\b/.test(text))return 'stone';
 if(/\b(?:gold|coin|market|trade|feitoria|caravanserai)\b/.test(text))return 'trade';
 if(/\b(?:house|housing|population)\b/.test(text))return 'house';
 if(/\b(?:archer|archery|crossbow|crossbowman|bowman|longbow|skirmish|genitour|rattan|genoa|chu ko nu)\b/.test(text))return 'bow';
 if(/\b(?:knight|cavalry|stable|horse|scout|camel|rider|hussar|cataphract|konnik|keshik|leitis|monaspa)\b/.test(text))return 'horse';
 if(/\b(?:ship|dock|galley|naval|caravel|cog|boat|galleon)\b/.test(text))return 'ship';
 if(/\b(?:tower|castle|donjon|krepost|outpost|wonder)\b/.test(text))return 'tower';
 if(/\b(?:monk|monastery|relic|priest|church)\b/.test(text))return 'relic';
 if(/\b(?:siege|ram|trebuchet|mangonel|scorpion|cannon|onager)\b/.test(text))return 'siege';
 if(/\b(?:blacksmith|smith|forge|upgrade|research|technology|university)\b/.test(text))return 'forge';
 if(/\b(?:barracks|militia|infantry|spearman|pikeman|swordsman|serjeant|varangian|legionary|huskarl)\b/.test(text))return 'shield';
 if(/\b(?:build|construct|repair|mule cart)\b/.test(text))return 'build';
 return 'command';
}
function drawCommandArt(g,label,x,y,size=21){
 if(!g||![x,y,size].every(Number.isFinite)||size<=0||
  ['save','restore','translate','scale','beginPath','moveTo','lineTo','closePath','fill','stroke','fillRect','arc','quadraticCurveTo'].some(name=>typeof g[name]!=='function'))return false;
 const kind=commandArtKind(label);
 const gold='#f3d38b',steel='#c5d4d9',edge='#273340',wood='#aa7643',leaf='#78b78a',stone='#aaa9a1';
 g.save();
 try{
  g.translate(x,y);g.scale(size/24,size/24);g.lineWidth=1.45;g.lineCap='round';g.lineJoin='round';
  const line=(x1,y1,x2,y2,color=gold,width=1.45)=>{
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
  };
  const poly=(points,fill,stroke=edge)=>{
   g.beginPath();g.moveTo(points[0][0],points[0][1]);
   for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
   g.closePath();g.fillStyle=fill;g.fill();
   if(stroke){g.strokeStyle=stroke;g.lineWidth=1.25;g.stroke()}
  };
  if(kind==='wood'){
   g.fillStyle=wood;g.fillRect(-2,1,4,10);
   poly([[-10,3],[0,-11],[10,3]],leaf);
   poly([[-8,-2],[0,-12],[8,-2]],'#98c99c');
   line(0,2,0,9,'#e4bc77',1.2);
  }else if(kind==='food'){
   line(0,10,0,-10,'#d4b36a',2);
   for(const side of[-1,1])for(let i=0;i<3;i++){
    poly([[0,-5+i*5],[side*7,-9+i*4],[side*5,-3+i*5]],i%2?gold:'#a4c47b',null);
   }
   line(-5,10,5,10,'#e0bc6f',1);
  }else if(kind==='stone'){
   poly([[-10,7],[-8,-3],[-1,-9],[8,-6],[11,5],[2,10]],stone);
   line(-8,-3,3,0,'#e9e4d2',1);line(3,0,2,10,'#66727a',1);
   line(3,0,8,-6,'#66727a',1);
  }else if(kind==='trade'){
   g.fillStyle='#c79c4a';g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.fill();
   g.strokeStyle=gold;g.lineWidth=1.8;g.beginPath();g.arc(0,0,7.2,0,Math.PI*2);g.stroke();
   line(-4,-3,4,-3,edge,2);line(-4,2,4,2,edge,2);
  }else if(kind==='house'){
   poly([[-9,-1],[0,-10],[9,-1]],'#c67c5c');
   g.fillStyle=stone;g.fillRect(-7,-1,14,11);g.fillStyle=edge;g.fillRect(-2,4,4,6);
   line(-7,1,7,1,gold,1);line(-3,-5,2,-5,gold,1);
  }else if(kind==='bow'){
   g.strokeStyle=gold;g.lineWidth=2.3;g.beginPath();g.moveTo(5,-11);g.quadraticCurveTo(-9,-1,5,11);g.stroke();
   line(5,-11,5,11,steel,1);line(-7,0,10,0,wood,1.8);
   poly([[10,0],[5,-3],[5,3]],steel);
  }else if(kind==='horse'){
   poly([[2,-11],[7,-8],[10,1],[6,8],[-3,10],[-5,3],[-9,-2],[-4,-8]],'#b59a78');
   poly([[-4,-8],[0,-12],[3,-8]],gold);
   g.fillStyle=edge;g.fillRect(3,-2,2.6,2.6);
   line(-3,3,-7,8,gold,1.8);
  }else if(kind==='ship'){
   poly([[-11,4],[11,4],[7,10],[-7,10]],wood);
   line(0,-11,0,4,steel,1.8);
   poly([[1,-10],[9,2],[1,2]],steel);poly([[-1,-8],[-8,1],[-1,1]],gold);
  }else if(kind==='tower'){
   g.fillStyle=stone;g.fillRect(-7,-6,14,16);
   for(const px of[-8,-2,4])g.fillRect(px,-10,4,5);
   g.fillStyle=edge;g.fillRect(-2,-2,4,6);
   line(-7,7,7,7,'#e8dfcb',1.2);
  }else if(kind==='relic'){
   poly([[0,-11],[5,-3],[0,4],[-5,-3]],gold);
   poly([[-7,5],[0,1],[7,5],[7,9],[-7,9]],steel);
   line(-10,-6,-7,-6,gold);line(7,-6,10,-6,gold);line(0,-12,0,-14,gold);
  }else if(kind==='siege'){
   poly([[-9,-4],[7,-4],[10,1],[-10,1]],wood);
   for(const px of[-6,6]){g.fillStyle=steel;g.beginPath();g.arc(px,6,3.6,0,Math.PI*2);g.fill();
    g.fillStyle=edge;g.beginPath();g.arc(px,6,1.2,0,Math.PI*2);g.fill()}
   line(-8,-4,7,-11,wood,3.2);
   poly([[7,-11],[11,-13],[10,-7]],gold);
  }else if(kind==='forge'){
   poly([[-11,-2],[10,-2],[6,3],[2,3],[2,9],[-5,9],[-5,3],[-10,2]],steel);
   line(-6,-6,6,-6,wood,3);
   poly([[2,-9],[6,-11],[10,-7],[6,-4]],gold);
  }else if(kind==='shield'){
   poly([[0,-11],[9,-8],[8,4],[0,11],[-8,4],[-9,-8]],steel);
   line(0,-8,0,8,gold,2.6);line(-5,-1,5,-1,gold,2.6);
  }else if(kind==='build'){
   line(-8,8,7,-8,wood,3.5);
   poly([[3,-11],[10,-9],[11,-4],[6,0],[2,-5]],steel);
   line(-8,9,-4,9,gold,1.5);
  }else{
   poly([[0,-10],[3,-3],[10,0],[3,3],[0,10],[-3,3],[-10,0],[-3,-3]],gold);
   g.fillStyle=edge;g.beginPath();g.arc(0,0,2,0,Math.PI*2);g.fill();
  }
 }finally{g.restore()}
 return true;
}

function drawCompactRadialMenu(m,items,a0,n,pg,pageCount,title){
 const raw=Number.isInteger(m?.i)?m.i:a0;
 const focus=raw>=a0&&raw<a0+n?raw:a0;
 const l=compactCommandLayout(CW,CH,n,focus-a0),x=l.x,y=l.y,w=l.w;
 X.fillStyle='rgba(0,0,0,.65)';X.fillRect(0,0,CW,CH);
 X.fillStyle=CK_COMMAND_UI.panel;X.fillRect(x,y,w,l.h);
 X.strokeStyle=CK_COMMAND_UI.brass;X.lineWidth=2;X.strokeRect(x+.5,y+.5,w-1,l.h-1);
 tx(commandLabelFit(title,w-110,19),x+14,y+35,19,CK_COMMAND_UI.cream);
 tx((pg+1)+'/'+pageCount+'  •  '+(focus-a0+1)+'/'+n,
  x+w-14,y+35,14,CK_COMMAND_UI.muted,'right');
 for(let row=0;row<l.visible;row++){
  const index=a0+l.start+row,it=items[index],yy=y+52+row*l.rh,
   selected=index===focus;
  X.fillStyle=selected?CK_COMMAND_UI.selected:'rgba(255,255,255,.035)';
  X.fillRect(x+9,yy,w-18,l.rh-4);
  if(typeof desktopInput!=='undefined'&&desktopInput.active)desktopInput.region(x+9,yy,w-18,l.rh-4,index);
  if(selected){
   X.strokeStyle=CK_COMMAND_UI.focus;X.lineWidth=2;
   X.strokeRect(x+9.5,yy+.5,w-19,l.rh-5);
   X.fillStyle=CK_COMMAND_UI.focus;X.fillRect(x+15,yy+8,4,l.rh-20);
  }
  drawCommandArt(X,it.l,x+30,yy+22,20);
  const cost=commandCost(it),width=w-(cost?163:65);
  drawCommandLabel(it.l,x+47+width/2,yy+27,width,16,
   it.lk?CK_COMMAND_UI.muted:selected?CK_COMMAND_UI.cream:CK_COMMAND_UI.text);
  if(cost)tx(cost,x+w-18,yy+29,13,
   it.lk?CK_COMMAND_UI.danger:CK_COMMAND_UI.muted,'right',98);
 }
 const selectedItem=items[focus],info=selectedItem?(DS[selectedItem.l]||''):'';
 const hint=n?buttonHint('A: confirm   Y: page   B: close','Enter: confirm   Tab: page   Esc: close'):
  buttonHint('No commands available — A or B to close','No commands available — Esc to close');
 tx(commandLabelFit(info||hint,w-28,13),x+14,y+l.h-20,13,CK_COMMAND_UI.muted);
 const footer=buttonHint('LS Choose   A Confirm   Y Page   B Close','Click / Enter    Tab page    Esc close');
 tx(footer,CW/2,Math.min(CH-7,y+l.h+20),12,CK_COMMAND_UI.muted,'center');
}
function drawDesktopBuildGrid(m,items){
 const w=Math.min(850,CW-24),rh=Math.min(78,Math.floor((CH-112)/3)),h=3*rh+88;
 const x=(CW-w)/2,y=(CH-h)/2,cw=(w-24)/5;
 X.fillStyle='rgba(0,0,0,.55)';X.fillRect(0,0,CW,CH);
 panel(x,y,w,h);
 tx(m.title+' buildings',x+18,y+32,21,CK_COMMAND_UI.cream);
 const font=Math.min(16,cw/8);
 items.forEach((it,i)=>{
  const slot=pcGrid.rows.indexOf(it.shortcut),left=x+12+slot%5*cw,top=y+46+Math.floor(slot/5)*rh;
  desktopInput.region(left,top,cw-5,rh-5,i);
  X.fillStyle=m.i===i?CK_COMMAND_UI.selected:'rgba(255,255,255,.055)';
  X.fillRect(left,top,cw-5,rh-5);
  X.strokeStyle=m.i===i?CK_COMMAND_UI.focus:CK_COMMAND_UI.brass;
  X.strokeRect(left,top,cw-5,rh-5);
  tx(it.shortcut.toUpperCase(),left+8,top+rh*.32,font,CK_COMMAND_UI.cream);
  if(cw>100)drawCommandArt(X,it.l,left+cw-25,top+rh*.25,18);
  tx(commandLabelFit(it.l,cw-16,font),left+8,top+rh*.59,font,CK_COMMAND_UI.text);
  const small=Math.min(13,font);
  tx(commandLabelFit(commandCost(it),cw-16,small),left+8,top+rh*.83,small,it.lk?CK_COMMAND_UI.danger:CK_COMMAND_UI.muted);
 });
 tx(commandLabelFit('Press a key or click to choose    •    Esc to cancel',w-32,14),CW/2,y+h-16,14,CK_COMMAND_UI.muted,'center');
}
function drawRadial(){const m=menu,{items,pr,pg,a0,n}=radialMenuPage(m),vis=items.slice(a0,a0+n),cx=CW/2,cy=CH/2-10,R=Math.min(CW,CH)*.33;
const desktop=typeof desktopInput!=='undefined'&&desktopInput.active;
if(desktop){
 desktopInput.beginRegions(m);
 if(m.grid&&CW>=510&&CH>=290){drawDesktopBuildGrid(m,items);return}
}
const title=typeof m?.title==='string'?m.title:'Commands',ttl=title==='Build'?(pg===0?'Economic buildings':'Military buildings'):title;
if(CW<720||CH<500){drawCompactRadialMenu(m,items,a0,n,pg,pr.length,ttl);return}
X.fillStyle='rgba(0,0,0,.55)';X.fillRect(0,0,CW,CH);X.fillStyle='rgba(30,22,12,.92)';X.beginPath();X.arc(cx,cy,R+50,0,7);X.fill();X.strokeStyle=CK_COMMAND_UI.brass;X.lineWidth=3;X.stroke();X.fillStyle='#241709';X.beginPath();X.arc(cx,cy,R*.46,0,7);X.fill();X.stroke();
tx(commandLabelFit(ttl,R*1.12,Math.min(20,R/12)),cx,cy-R*.18,Math.min(20,R/12),CK_COMMAND_UI.cream,'center');if(pr.length>1)tx((desktop?'Tab':buttonHint('Y'))+': switch page ('+(pg+1)+'/'+pr.length+')',cx,cy+R*.04,Math.min(15,R/16),CK_COMMAND_UI.muted,'center');
if(!n)tx(buttonHint('No commands available — A or B to close','No commands available — Esc to close'),cx,cy+R*.26,17,CK_COMMAND_UI.muted,'center');
const w=Math.min(200,2*R*Math.sin(Math.PI/Math.max(n,3))*.95),h=48;
vis.forEach((it,j)=>{const a=j/n*6.2832-1.5708,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,sel=a0+j===m.i;
X.fillStyle=sel?CK_COMMAND_UI.selected:'rgba(60,44,24,.95)';X.fillRect(x-w/2,y-h/2,w,h);
if(desktop)desktopInput.region(x-w/2,y-h/2,w,h,a0+j);
X.strokeStyle=sel?CK_COMMAND_UI.focus:CK_COMMAND_UI.brass;X.lineWidth=sel?3:1.5;X.strokeRect(x-w/2,y-h/2,w,h);
drawCommandArt(X,it.l,x-w/2+14,y-4,19);
const cost=commandCost(it);
drawCommandLabel(it.l,x+11,y+(cost?-4:5),w-31,cost?14:16,it.lk?CK_COMMAND_UI.muted:CK_COMMAND_UI.text);
if(cost)tx(cost,x,y+19,12,it.lk?CK_COMMAND_UI.danger:CK_COMMAND_UI.cream,'center',w-8)});
const sit=items[Number.isInteger(m.i)?m.i:0];if(sit)tx(commandLabelFit(DS[sit.l]||'',Math.min(2*R,540),15),cx,cy+R*.26,15,CK_COMMAND_UI.muted,'center');tx(desktop?'Click or Enter to confirm    Shift trains five    Tab changes page    Esc closes':buttonHint('Left stick: choose    A: confirm    LT+A: train x5    Y: switch page    X: cancel last    B or release RT: close'),cx,CH-135,17,CK_COMMAND_UI.muted,'center')}


function drawVillagerPriorityWheel(){
 const mouse=typeof desktopInput!=='undefined'&&desktopInput.active;
 if(mouse)desktopInput.beginRegions(vpWheel);
 const p=S.vp||(S.vp=createVillagerPriority()),manual=vpWheel.manual;
 const n=manual?4:VILLAGER_PRIORITY_PRESETS.length+1,cx=CW/2,cy=CH/2-12,R=Math.min(CW,CH)*.3;
 X.fillStyle='rgba(0,0,0,.65)';X.fillRect(0,0,CW,CH);
 X.fillStyle='rgba(30,22,12,.95)';X.beginPath();X.arc(cx,cy,R+50,0,7);X.fill();
 X.strokeStyle='#d8ad55';X.lineWidth=3;X.stroke();
 X.fillStyle='#21180f';X.beginPath();X.arc(cx,cy,R*.46,0,7);X.fill();
 tx(manual?'MANUAL PRIORITIES':'VILLAGER PRIORITIES',cx,cy-R*.16,Math.min(23,R/10),'#f2c14e','center');
 tx(p.enabled?'AUTOMATION ON':'AUTOMATION OFF',cx,cy+R*.05,14,p.enabled?'#9ae6b4':'#ffb0b0','center');
 const targets=villagerPriorityTargets(0,p);
 tx('Targets: '+WORKER_TARGETS.map(r=>r.k.toUpperCase()+' '+targets[r.k]).join(' / '),cx,cy+R*.20,13,'#e8dabb','center');
 const w=Math.min(manual?156:140,2*R*Math.sin(Math.PI/n)*.9),h=manual?66:54;
 for(let i=0;i<n;i++){
  const a=i/n*6.2832-1.5708,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,selected=vpWheel.sel===i;
  if(mouse)desktopInput.region(x-w/2,y-h/2,w,h,i);
  X.fillStyle=selected?'#354651':'rgba(60,44,24,.98)';X.fillRect(x-w/2,y-h/2,w,h);
  X.strokeStyle=selected?'#f2c14e':'#ad904f';X.lineWidth=selected?3:1.5;X.strokeRect(x-w/2,y-h/2,w,h);
  const name=manual?WORKER_TARGETS[i].n:i===VILLAGER_PRIORITY_PRESETS.length?'Auto Farms':VILLAGER_PRIORITY_PRESETS[i].name;
  const detail=manual?(p[WORKER_TARGETS[i].k]+' weight / '+targets[WORKER_TARGETS[i].k]+' target'):i===VILLAGER_PRIORITY_PRESETS.length?(p.autoFarms?'ON':'OFF'):VILLAGER_PRIORITY_PRESETS[i].weights.join(':');
  if(manual&&typeof drawCommandArt==='function')drawCommandArt(X,WORKER_TARGETS[i].n,x-w/2+13,y-6,18);
  tx(name,x+(manual?9:0),y-3,15,'#fff','center');
  tx(detail,x,y+17,13,'#e5d5ad','center');
 }
 tx(mouse?(manual?'Arrows choose   Enter adds   Backspace removes   Tab presets   Esc closes':'Arrows choose   Enter applies   Tab manual   X automation   Esc closes'):
    manual?buttonHint('Left stick: resource   A: add   B: remove   Y: presets   R3: close'):
    buttonHint('Left stick: preset   A: apply   Y: manual   X: automation   B/R3: close'),
    cx,CH-110,16,'#e2e8f0','center');
 tx('Auto Farms spends wood to build farms when nearby food runs out.',cx,CH-82,13,'#f3c58b','center');
}

function drawCg(){const cx=CW/2,cy=CH/2,R=Math.min(CW,CH)*.26;X.fillStyle='rgba(0,0,0,.5)';X.fillRect(0,0,CW,CH);X.fillStyle='rgba(30,22,12,.92)';X.beginPath();X.arc(cx,cy,R+55,0,7);X.fill();X.strokeStyle='#c9a24a';X.lineWidth=3;X.stroke();
const current=new Set([...S.us,...S.bs]);
for(let i=0;i<8;i++){const a=i/8*6.2832-1.5708,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,g=controlGroupMembers(S.cg&&S.cg[i],current),sel=cgo.sel===i;X.fillStyle=sel?'#354651':'rgba(60,44,24,.95)';X.fillRect(x-48,y-24,96,48);X.strokeStyle=sel?'#f2c14e':'#d9b568';X.lineWidth=sel?3:1.5;X.strokeRect(x-48,y-24,96,48);tx(String(i+1),x-38,y-4,20,'#f2c14e');tx(g.length?g.length+' units':'empty',x+8,y+10,15,g.length?'#fff':'#888','center')}
tx('CONTROL GROUPS',cx,cy-6,26,'#f2c14e','center');tx(buttonHint('Left stick: pick   X: assign selection   Y: focus   release LB: select'),cx,cy+22,15,'#cbd5e1','center')}

/* Four original D-pad shortcuts remain in the same order; compact screens
 * dock them above the minimap rather than drawing across unit details. */
function quickBarLayout(width,height,minimapLeft){
 const compact=width<1000;
 return {x:compact?8:Math.max(8,minimapLeft-262),y:height-(compact?212:112),w:248,h:86,compact};
}
function quickBar(){const iv=quickSelectionChoices('idle').length,mil=quickSelectionChoices('mil').length,sup=quickSelectionChoices('support').length,{x:x0,y:y0}=quickBarLayout(CW,CH,mm.x);
[[0,iv,'Idle'],[1,sup,'Support'],[2,quickSelectionChoices('tc').length,'Town C.'],[3,mil,'Military']].forEach(q=>{const d=q[0],x=x0+d*62,y=y0;X.fillStyle='rgba(20,14,8,.85)';X.fillRect(x,y,56,86);X.strokeStyle='#c9a24a';X.lineWidth=1.5;X.strokeRect(x,y,56,86);X.fillStyle='#f2c14e';const t3=[[[0,-8],[7,6],[-7,6]],[[8,0],[-6,7],[-6,-7]],[[0,8],[7,-6],[-7,-6]],[[-8,0],[6,7],[6,-7]]][d];poly(t3.map(p=>[x+28+p[0],y+18+p[1]]));X.fill();tx(q[2],x+28,y+50,12,'#cbd5e1','center');tx(String(q[1]),x+28,y+76,22,q[1]?'#fff':'#777','center')})}

