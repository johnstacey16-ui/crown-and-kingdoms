const DIFFICULTY_NAMES=['Easiest','Easy','Moderate','Hard','Hardest','Extreme'];
const difficultyName=i=>DIFFICULTY_NAMES[i]||'Unknown';
/* Crown & Kingdoms — game constants and balance data. Loaded before engine.js. */
/* ===== CONFIG / BALANCE ===== */
let zm=1;
let TW=64*zm,TH=32*zm;
const T=32,DT=1/30,GR=.8,CAP=10,SZ=[72,96,128,176];let W=72,H=72;
// Classical preview civilizations use a separate solo match pool. Existing medieval IDs remain stable.
const MEDIEVAL_CIV_COUNT=56,CLASSICAL_CIV_IDS=Object.freeze([56,57,58,59,60,61]);
const isClassicalCivilization=id=>CLASSICAL_CIV_IDS.includes(id);
const ROME_CIV_IDS=Object.freeze(Array.from({length:17},(_,i)=>62+i));
const isRomeCivilization=id=>ROME_CIV_IDS.includes(id);
function civilizationRuleset(id){return isRomeCivilization(id)?'rome':isClassicalCivilization(id)?'classical':'medieval'}
function rulesetAgeName(id,age){return isRomeCivilization(id)?['Stone Age','Tool Age','Bronze Age','Iron Age'][age]||'Age unavailable':isClassicalCivilization(id)?['Founding Age','Archaic Age','Classical Age','Late Classical Age'][age]||'Age unavailable':AG[age]?.n||'Age unavailable'}
function sameCivilizationRuleset(a,b){return civilizationRuleset(a)===civilizationRuleset(b)}
function civilizationMatchPool(id){return isRomeCivilization(id)?ROME_CIV_IDS:isClassicalCivilization(id)?CLASSICAL_CIV_IDS:Array.from({length:MEDIEVAL_CIV_COUNT},(_,i)=>i)}
const U={vil:{n:'Villager',hp:25,sp:.8,dmg:3,rng:.9,cd:1.5,arm:0,cost:{f:50},t:25,c:'#e8c07a',r:7},
mil:{n:'Militia',hp:40,sp:.9,dmg:4,rng:.9,cd:2,arm:0,cost:{f:50,g:20},t:21,c:'#d5d9e2',r:9,age:0},
arc:{n:'Archer',hp:30,sp:.96,dmg:4,rng:4,cd:2,delay:.35,ps:7,acc:.8,arm:0,cost:{w:25,g:45},t:35,c:'#8fd18a',r:8,age:1,bn:{spear:3}},
spear:{n:'Spearman',hp:45,sp:1,dmg:3,rng:.9,cd:3,arm:0,cost:{f:35,w:25},t:22,c:'#b6a98a',r:9,age:1,bn:{scout:15,knight:15,camel:12,cata:15,ele:15,eled:15,boyar:15,tarkan:15,huszar:15,mamel:12}},
scout:{n:'Scout Cavalry',hp:45,sp:1.55,dmg:3,rng:.9,cd:2,arm:0,cost:{f:80},t:30,c:'#d9b38c',r:9,age:1,bn:{mon:6}},
knight:{n:'Knight',hp:100,sp:1.35,dmg:10,rng:.9,cd:1.8,arm:2,cost:{f:60,g:75},t:30,c:'#f0e0a0',r:11,age:2},
xbow:{n:'Crossbowman',hp:35,sp:.96,dmg:5,rng:5,cd:2,delay:.35,ps:7,acc:.85,arm:0,cost:{w:25,g:45},t:27,c:'#a8e6c0',r:8,age:2,bn:{spear:3}},
cart:{n:'Trade Cart',hp:45,sp:1.6,dmg:0,rng:.9,cd:2,arm:0,cost:{w:100},t:30,c:'#b99a63',r:8,age:1},
fish:{n:'Fishing Ship',hp:40,sp:2,dmg:1,rng:.9,cd:2,arm:0,cost:{w:75},t:12,c:'#7fd4e6',r:10,age:0,sh:1},
gal:{n:'War Galley',hp:90,sp:2.2,dmg:8,rng:6,cd:1.8,arm:1,cost:{w:90,g:50},t:16,c:'#4aa3c8',r:11,age:2,sh:1,bn:{fish:8,trn:6}},
fire:{n:'Fire Ship',hp:110,sp:2.25,dmg:4,rng:1.75,cd:.42,arm:1,cost:{w:75,g:45},t:24,c:'#e67d36',r:11,age:2,sh:1,bn:{gal:6,fire:2,trn:2,cog:2,fish:2}},
demo:{n:'Demolition Ship',hp:70,sp:2.4,dmg:55,bb:-25,rng:1.6,cd:1,arm:0,cost:{w:70,g:50},t:25,c:'#d76c4a',r:10,age:2,sh:1,bn:{gal:35,fire:20,trn:20,cog:20,fish:20,demo:20}},
hulk:{n:'Hulk',hp:85,sp:1.42,dmg:4,rng:1,cd:1.75,sight:5,sh:1,cost:{w:75,g:35},t:42,c:'#9b6c43',r:12,age:1},
longship:{n:'Longship',hp:125,sp:1.46,dmg:5,rng:6,cd:3,sight:8,acc:1,arm:0,sh:1,cost:{w:100,g:50},t:25,c:'#a97b4c',r:12,age:2},
dromon:{n:'Dromon',hp:125,sp:1.15,dmg:8,bb:34,rng:12,minR:3,cd:8,sight:14,spl:.8,arm:1,sg:1,sh:1,cost:{w:175,g:150},t:65,c:'#916a40',r:13,age:3},
louChuan:{n:'Lou Chuan',hp:175,sp:1.1,dmg:25,bb:180,rng:10,minR:3,cd:5.5,sight:15,delay:.36,ps:6,acc:1,sg:1,spl:.3,arm:0,cost:{w:250,g:225},t:60,c:'#86714e',r:14,age:3,sh:1},
catapultGalleon:{n:'Catapult Galleon',hp:140,sp:1,dmg:30,bb:130,rng:12,minR:3,cd:6,sight:14,ps:6,acc:1,sg:1,spl:.3,arm:0,cost:{w:225,g:100},t:55,c:'#967758',r:13,age:3,sh:1},
cgal:{n:'Cannon Galleon',hp:120,sp:1.5,dmg:28,bb:50,rng:10,minR:3,cd:5.5,delay:.55,ps:9,acc:1,sg:1,spl:1,arm:1,cost:{w:200,g:150},t:40,c:'#9b7870',r:12,age:3,sh:1},
trn:{n:'Transport Ship',hp:80,sp:1.8,dmg:1,rng:.9,cd:2,arm:0,cap:5,cost:{w:100},t:14,c:'#b8a46a',r:11,age:1,sh:1},
cog:{n:'Trade Cog',hp:65,sp:2,dmg:0,rng:.9,cd:2,arm:0,cost:{w:100,g:50},t:35,c:'#7fd4e6',r:10,age:1,sh:1},
siegeTower:{n:'Siege Tower',hp:175,sp:.96,dmg:0,rng:0,cd:0,sight:6,arm:-2,cost:{w:100,g:120},t:36,c:'#8b6947',r:14,age:2,sg:1},
ram:{n:'Battering Ram',hp:150,sp:1.0,dmg:5,bb:20,sg:1,rng:.9,cd:2.5,arm:3,cost:{w:160,g:75},t:20,c:'#8b6b3d',r:11,age:2},
mon:{n:'Monk',hp:30,sp:1.2,dmg:1,rng:.9,cd:2,arm:0,cost:{g:100},t:14,c:'#c9a0e0',r:8,age:2},
missionary:{n:'Missionary',hp:30,sp:1.65,dmg:1,rng:.9,cd:2,arm:0,mt:1,lk:'scout',sight:9,cost:{f:30,g:100},t:14,c:'#b99cc4',r:10,age:2},
woad:{n:'Woad Raider',hp:55,sp:1.9,dmg:9,rng:.9,cd:1.2,arm:0,cost:{f:65,g:25},t:14,c:'#4a7ab0',r:9,age:2},
bers:{n:'Berserk',hp:60,sp:1.4,dmg:10,rng:.9,cd:1.5,arm:0,cost:{f:65,g:35},t:16,c:'#a05a3a',r:9,age:2},
mamel:{n:'Mameluke',hp:100,sp:1.8,dmg:8,rng:.9,cd:1.8,arm:0,cost:{f:55,g:70},t:16,c:'#c9a46a',r:11,age:2,bn:{knight:9,scout:9,cata:6}},
jan:{n:'Janissary',hp:35,sp:.96,dmg:17,rng:7,cd:3.45,delay:.4,acc:.5,sight:10,arm:1,cost:{f:60,g:55},t:21,c:'#3a5a9a',r:8,age:2},
chuko:{n:'Chu Ko Nu',hp:40,sp:1.4,dmg:4,rng:5.5,cd:.9,arm:0,cost:{w:40,g:35},t:14,c:'#a04a3a',r:8,age:2},
saml:{n:'Samurai',hp:60,sp:1.5,dmg:9,rng:.9,cd:1,arm:0,cost:{f:60,g:30},t:16,c:'#a03030',r:9,age:2},
eled:{n:'Elephant Archer',hp:200,sp:1.3,dmg:9,rng:5.5,cd:2.2,arm:0,cost:{f:90,g:80},t:24,c:'#8a8a90',r:14,age:3},
hcan:{n:'Hand Cannoneer',hp:35,sp:1.3,dmg:17,rng:5,cd:3.4,arm:0,cost:{f:45,g:50},t:16,c:'#b0a090',r:8,age:3},
bomb:{n:'Bombard Cannon',hp:80,sp:.8,dmg:40,bb:30,du:.5,rng:9,cd:6,arm:0,cost:{w:225,g:225},t:30,c:'#6a6a70',r:12,age:3,spl:1,sg:1},
axe:{n:'Throwing Axeman',hp:50,sp:1.5,dmg:7,rng:5,cd:1.8,arm:0,cost:{f:55,g:25},t:12,c:'#e0b080',r:9,age:2},
lbow:{n:'Longbowman',hp:35,sp:1.3,dmg:6,rng:5,cd:1.6,arm:0,cost:{w:35,g:40},t:12,c:'#6fa05a',r:8,age:2},
mgd:{n:'Mangudai',hp:60,sp:2.2,dmg:6,rng:4,cd:1.5,arm:0,cost:{w:55,g:65},t:14,c:'#c9905a',r:11,age:2,bn:{arc:4,skirm:4}},
cata:{n:'Cataphract',hp:130,sp:1.9,dmg:12,rng:.9,cd:1.8,arm:0,cavalryArmor:12,cost:{f:70,g:75},t:18,c:'#b8b8c4',r:12,age:2,bn:{spear:8,mil:4}},
ele:{n:'War Elephant',hp:450,sp:.8,dmg:15,bb:30,rng:.9,cd:2,arm:1,cost:{f:170,g:85},t:25,c:'#8a8a90',r:14,age:2},
ballistaEle:{n:'Ballista Elephant',hp:250,sp:.8,dmg:9,rng:5,cd:2.5,delay:.394,sight:7,arm:0,bb:3,shipBonus:8,cost:{f:100,g:80},t:25,c:'#8a8a90',r:14,age:2,mt:1},
tk:{n:'Teutonic Knight',hp:90,sp:.8,dmg:14,rng:.9,cd:2,arm:7,cost:{f:85,g:30},t:12,c:'#d0d0d8',r:10,age:2},
ghulam:{n:'Ghulam',hp:60,sp:1.15,dmg:9,rng:.9,cd:2,delay:.4,sight:6,arm:0,cost:{f:30,g:45},t:12,c:'#995940',r:9,age:2},
condottiero:{n:'Condottiero',hp:80,sp:1.2,dmg:10,bb:2,rng:.9,cd:1.9,sight:6,arm:1,cost:{f:50,g:35},t:18,c:'#9a7359',r:9,age:3},
slinger:{n:'Slinger',hp:35,sp:.96,dmg:4,rng:5,minR:1,cd:2,delay:.795872,sight:7,acc:.9,arm:0,cost:{f:50,w:25},t:25,c:'#ae8350',r:8,age:2},
petard:{n:'Petard',hp:50,sp:.8,dmg:25,bb:500,rng:.9,cd:0,sight:4,arm:0,cost:{f:65,g:20},t:25,c:'#9b7955',r:8,age:2},
treb:{n:'Trebuchet',hp:60,sp:.8,dmg:20,bb:40,du:.25,rng:11,minR:3,cd:5,arm:0,cost:{w:200,g:150},t:30,c:'#8a6a3a',r:12,age:3,acc:.15,sg:1},
camel:{n:'Camel Rider',hp:100,sp:1.45,dmg:6,rng:.9,cd:2,sight:5,arm:0,cost:{f:55,g:60},t:22,c:'#c9a46a',r:11,age:2,bn:{knight:9,scout:9}},
king:{n:'King',hp:150,sp:1.2,dmg:1,rng:.9,cd:2,arm:0,cost:{},t:0,c:'#c9a0ff',r:9,age:0},
skirm:{n:'Skirmisher',hp:30,sp:.96,dmg:2,rng:4,minR:1,cd:3,acc:.9,arm:0,cost:{f:25,w:35},t:26,c:'#9ccf7a',r:8,age:1,bn:{arc:3,xbow:3,lbow:3,skirm:3,spear:3,mamel:2}},
mang:{n:'Mangonel',hp:70,sp:.9,dmg:14,rng:7,cd:3.5,arm:0,cost:{w:160,g:135},t:26,c:'#8a6a3a',r:11,age:2,spl:1.6,sg:1},
scor:{n:'Scorpion',hp:50,sp:1,dmg:10,bb:3,rng:6.5,minR:2,cd:2.6,arm:0,cost:{w:75,g:75},t:18,c:'#8a6a3a',r:10,age:2,bn:{mil:6,spear:6,arc:6,xbow:6,skirm:6,vil:6}},
bta:{n:'Bombard Tower Cannon',hp:1,sp:0,dmg:120,rng:8,cd:6,ps:7,shipBonus:40,bn:{camel:1},arm:0,cost:{},t:0,c:'#fff',r:0,age:3},
dka:{n:'Dock Volley',hp:1,sp:0,dmg:3,rng:6,cd:3,arm:0,cost:{},t:0,c:'#fff',r:0,age:0},
tca:{n:'Town Centre',hp:1,sp:0,dmg:5,rng:7,cd:2.2,arm:0,cost:{},t:0,c:'#fff',r:0,age:0},
tw:{n:'Tower',hp:1,sp:0,dmg:7,rng:7,cd:2,arm:0,cost:{},t:0,c:'#fff',r:0,age:0},cs:{n:'Castle',hp:1,sp:0,dmg:12,rng:9,cd:1.5,arm:0,cost:{},t:0,c:'#fff',r:0,age:0}};
/* Original unique-unit definitions are followed below by regional troops. */
Object.assign(U,{conq:{n:'Conquistador',hp:55,sp:1.3,dmg:16,rng:6,cd:2.9,delay:.404444,acc:.65,sight:8,arm:2,cost:{f:75,g:60},t:26,c:'#8a3a2a',r:8,age:2},genoa:{n:'Genoese Crossbowman',hp:45,sp:1.4,dmg:6,rng:5.5,cd:1.6,arm:0,cost:{w:45,g:35},t:15,c:'#3a6a9a',r:8,age:2,bn:{knight:4,scout:4}},boyar:{n:'Boyar',hp:130,sp:1.7,dmg:9,rng:.9,cd:1.8,arm:0,cost:{f:70,g:60},t:18,c:'#a05a2a',r:11,age:2,mt:1,lk:'knight'},tarkan:{n:'Tarkan',hp:100,sp:1.4,sight:5,dmg:8,bb:8,rng:.9,cd:1.9,arm:1,cost:{f:60,g:60},t:14,c:'#7a4a2a',r:11,age:2,mt:1,lk:'scout'},huskarl:{n:'Huskarl',hp:60,sp:1.4,dmg:10,rng:.9,cd:1.5,arm:0,bb:4,cost:{f:50,g:30},t:14,c:'#5a5a6a',r:9,age:2},jaguar:{n:'Jaguar Warrior',hp:60,sp:1.5,dmg:10,rng:.9,cd:1.4,arm:0,cost:{f:60,g:30},t:15,c:'#b08a2a',r:9,age:2,bn:{mil:6,spear:6,axe:6}},plumed:{n:'Plumed Archer',hp:50,sp:1.6,dmg:5,rng:5.5,cd:1.5,arm:0,cost:{w:55,g:55},t:15,c:'#2a8a6a',r:8,age:2},kamayuk:{n:'Kamayuk',hp:65,sp:1.3,dmg:7,rng:.9,cd:1.6,arm:0,cost:{f:55,w:40},t:15,c:'#a0603a',r:9,age:2,bn:{knight:10,scout:10,camel:10,cata:8}},shotel:{n:'Shotel Warrior',hp:45,sp:2,dmg:12,rng:.9,cd:1.6,arm:0,cost:{f:50,g:30},t:13,c:'#3a8a3a',r:9,age:2},gbeto:{n:'Gbeto',hp:40,sp:1.8,dmg:4,rng:5,cd:1.5,arm:0,cost:{f:40,g:30},t:11,c:'#8a6a2a',r:8,age:2,bn:{arc:3,xbow:3}},wagon:{n:'War Wagon',hp:150,sp:1.2,dmg:9,bb:2,rng:4,cd:2.5,delay:.996,sight:7,acc:1,arm:0,cost:{w:200,g:60},t:21,c:'#8a7a4a',r:11,age:2,mt:1,lk:'mgd'},huszar:{n:'Magyar Huszar',hp:85,sp:2,dmg:7,rng:.9,cd:1.7,arm:0,cost:{f:35,g:45},t:14,c:'#a0302a',r:10,age:2,mt:1,lk:'scout'}});

/* Regional units use real authoritative unit kinds, not visual substitutions.
 * Painted atlases remain optional; procedural originals serve as fallback. */
Object.assign(U,{
 fireArcher:{n:'Fire Archer',hp:35,sp:.96,dmg:5,rng:5,cd:3.5,delay:.5,sight:10,arm:0,bb:4,spl:.25,acc:.8,ps:8,cost:{w:45,g:45},t:17,c:'#a86b42',r:9,age:2},
 jian:{n:'Jian Swordsman',hp:70,sp:1,dmg:8,rng:.9,cd:2,sight:4,arm:0,bb:2,cost:{f:45,g:50},t:35,c:'#806d56',r:10,age:2},
 sunJian:{n:'Sun Jian',hp:400,sp:1.55,dmg:15,rng:.9,cd:2,sight:5,arm:4,mt:1,hero:1,cost:{f:500,g:500},t:60,c:'#af5546',r:12,age:3},
 tigerCav:{n:'Tiger Cavalry',hp:110,sp:1.35,dmg:11,rng:.9,cd:1.9,sight:5,arm:0,mt:1,cost:{f:60,g:80},t:18,c:'#a27443',r:11,age:2},
 xianbei:{n:'Xianbei Raider',hp:30,sp:1.4,dmg:5,rng:4,cd:1.8,delay:.91,sight:6,arm:0,mt:1,acc:.8,ps:8,cost:{w:65,g:35},t:29,c:'#8e8265',r:10,age:2},
 caoCao:{n:'Cao Cao',hp:475,sp:1.3,dmg:14,rng:.9,cd:2,sight:5,arm:3,mt:1,hero:1,cost:{f:500,g:500},t:60,c:'#5c718a',r:12,age:3},
 whiteFeather:{n:'White Feather Guard',hp:95,sp:.95,dmg:7,rng:.9,cd:2,sight:4,arm:0,bb:2,cost:{f:60,g:15},t:11,c:'#8c9178',r:10,age:2},
 warChariot:{n:'War Chariot',hp:65,sp:.9,dmg:8,rng:6,minR:1,cd:6.5,delay:.25,sight:8,arm:0,mt:1,bb:2,acc:1,ps:9,cost:{f:75,g:90},t:32,c:'#8b7556',r:12,age:2},
 liuBei:{n:'Liu Bei',hp:425,sp:.9,dmg:15,rng:.9,cd:2,sight:5,arm:3,hero:1,cost:{f:500,g:500},t:60,c:'#8c854e',r:12,age:3},
 heiGuang:{n:'Hei Guang Cavalry',hp:60,sp:1.35,dmg:11,rng:.9,cd:1.8,sight:4,arm:4,mt:1,cost:{f:65,g:65},t:28,c:'#5e6872',r:11,age:2},
 tractionTreb:{n:'Traction Trebuchet',hp:115,sp:.57,dmg:50,rng:14,minR:4,cd:11,sight:18,arm:1,sg:1,delay:.666667,acc:.3,ps:6,bb:230,cost:{w:175,g:210},t:70,c:'#957348',r:13,age:3},
 liaoDao:{n:'Liao Dao',hp:75,sp:1,dmg:9,rng:.9,cd:2.4,sight:3,arm:3,cost:{f:40,g:40},t:12,c:'#7d6351',r:10,age:2,bb:2},
 mountedTreb:{n:'Mounted Trebuchet',hp:75,sp:.8,dmg:30,rng:10,minR:3,cd:6.5,sight:13,arm:2,delay:.7,ps:6,acc:1,mt:1,sg:1,spl:.5,bb:10,cost:{f:175,g:175},t:46,c:'#976c51',r:13,age:3},
 ironPagoda:{n:'Iron Pagoda',hp:115,sp:1.4,dmg:12,rng:.9,cd:2.15,sight:5,arm:1,mt:1,cost:{f:80,g:55},t:14,c:'#6e737b',r:11,age:2},
 grenadier:{n:'Grenadier',hp:40,sp:.96,dmg:12,rng:6,minR:1,cd:3.45,sight:7,delay:.4667,ps:7,acc:1,arm:1,spl:.65,bb:4,infantryBonus:9,cost:{f:55,g:50},t:21,c:'#745747',r:9,age:2},
 jarl:{n:'Jarl',hp:65,sp:1.35,dmg:9,rng:4,cd:2,sight:7,arm:2,acc:1,delay:.736667,ps:8,mt:1,cost:{f:75,g:55},t:23,c:'#6c795f',r:11,age:2},
 hearth:{n:'Hearth Troop',hp:75,sp:.9,dmg:9,rng:.9,cd:2,sight:7,arm:1,delay:.8944,ps:7.5,cost:{w:80,g:35},t:16,c:'#746c51',r:10,age:2},
 jomsviking:{n:'Jomsviking',hp:70,sp:.96,dmg:8,rng:.9,cd:1.8,sight:5,arm:2,delay:.833,ps:7.5,cost:{f:65,g:15},t:10,c:'#657f94',r:10,age:2},
 blackwood:{n:'Blackwood Archer',hp:20,sp:1.1,dmg:4,rng:5,cd:1.5,sight:6,arm:0,acc:.8,delay:.35,ps:7,cost:{w:40,g:45},t:18,c:'#856f43',r:8,age:2},
 ibirapema:{n:'Ibirapema Warrior',hp:80,sp:1,dmg:8,rng:.9,cd:2,sight:5,arm:2,cost:{f:30,g:60},t:24,c:'#646b45',r:10,age:2},
 guecha:{n:'Guecha Warrior',hp:55,sp:1.15,dmg:6,rng:3,minR:1,cd:3,sight:4,arm:0,acc:.9,delay:.5,ps:7,cost:{w:50,g:60},t:17,c:'#a39256',r:9,age:2},
 templeGuard:{n:'Temple Guard',hp:100,sp:.95,dmg:11,rng:.9,cd:2,sight:5,arm:1,cost:{f:70,g:45},t:28,c:'#8a8056',r:10,age:2},
 kona:{n:'Kona',hp:125,sp:1.55,dmg:9,rng:.9,cd:2,sight:5,arm:0,mt:1,cost:{f:65,g:40},t:14,c:'#96664a',r:11,age:2},
 bolas:{n:'Bolas Rider',hp:55,sp:1.45,dmg:5,rng:4,cd:2,sight:7,arm:0,mt:1,delay:.76,acc:.9,ps:7,cost:{w:50,g:55},t:34,c:'#856a48',r:10,age:2},
 champi:{n:'Champi Scout',hp:35,sp:1,dmg:3,rng:.9,cd:2,sight:5,arm:0,cost:{f:50,g:25},t:42,c:'#a87951',r:9,age:0},
 eagleScout:{n:'Eagle Scout',hp:50,sp:1.1,dmg:4,rng:.9,cd:2,sight:5,arm:0,cost:{f:20,g:50},t:46,c:'#907451',r:9,age:1},
 eagle:{n:'Eagle Warrior',hp:55,sp:1.15,dmg:7,rng:.9,cd:2,sight:6,arm:0,cost:{f:20,g:50},t:35,c:'#8f7846',r:9,age:2},
 karambit:{n:'Karambit Warrior',hp:30,sp:1.2,dmg:7,rng:.9,cd:2,sight:3,arm:0,bn:{eagle:2,varangian:2,fireLancer:2},cost:{f:25,g:15},t:6,c:'#b5814e',r:8,age:2},
 genitour:{n:'Genitour',hp:50,sp:1.35,dmg:3,rng:4,minR:1,cd:3,delay:.5,ps:7,acc:.9,arm:0,mt:1,lk:'cavarch',sight:5,cost:{f:40,w:35},t:25,c:'#487e86',r:10,age:2},
 camelArcher:{n:'Camel Archer',hp:55,sp:1.4,dmg:7,rng:4,cd:2,delay:.5,ps:7,acc:.95,arm:1,mt:1,lk:'camel',sight:6,cost:{w:50,g:60},t:21,c:'#277c81',r:10,age:2},
 mountedXbow:{n:'Mounted Crossbowman',hp:45,sp:1.25,dmg:7,rng:4,cd:2.5,delay:.91,ps:7,acc:.8,arm:2,mt:1,lk:'cavarch',sight:6,bn:{spear:1},cost:{w:40,g:65},t:40,c:'#936950',r:10,age:2},
 cavarch:{n:'Cavalry Archer',hp:50,sp:1.6,dmg:6,rng:4,cd:2,delay:.35,ps:7,acc:.65,arm:0,cost:{w:40,g:60},t:34,c:'#96744d',r:10,age:2,mt:1},
 turtle:{n:'Turtle Ship',hp:275,sp:1,dmg:11,bb:15,rng:6,cd:2,delay:.45,ps:7.5,acc:1,arm:0,cost:{w:190,g:130},t:45,c:'#667f79',r:14,age:2,sh:1,sg:1}
});
/* Additional medieval factions; original procedural artwork is the fallback. */
Object.assign(U,{
 orgun:{n:'Organ Gun',hp:50,sp:.85,dmg:6,rng:7,minR:1,sight:8,cd:3.45,delay:.6,ps:8,acc:0,arm:0,sg:1,cost:{w:80,g:70},t:28,c:'#875b42',r:11,age:2},
 caravel:{n:'Caravel',hp:130,sp:1.36,dmg:4,bb:11,rng:6,sight:9,cd:3,delay:.35,ps:8,acc:1,arm:0,sh:1,cost:{w:90,g:43},t:25,c:'#4b8296',r:12,age:2,lk:'gal'},
 arambai:{n:'Arambai',hp:60,sp:1.3,dmg:12,rng:5,cd:2,delay:.6,ps:7,acc:.2,sight:7,arm:0,mt:1,cost:{w:75,g:60},t:18,c:'#965d47',r:10,age:2,lk:'mgd'},
 rattan:{n:'Rattan Archer',hp:35,sp:1.1,dmg:6,rng:4,sight:6,cd:2,delay:.69,ps:7,acc:.8,arm:0,bn:{spear:2},cost:{w:50,g:45},t:16,c:'#4b8663',r:8,age:2},
 batele:{n:'Battle Elephant',hp:250,sp:.9,dmg:12,bb:4,rng:.9,sight:7,cd:2,arm:0,mt:1,cost:{f:100,g:70},t:24,c:'#a38c75',r:13,age:2,lk:'ele'}
});
/* Last Khans medieval factions. Explicit unit identities preserve damage,
 * production, save and host command validation across all teams. */
Object.assign(U,{
 konnik:{n:'Konnik',hp:100,sp:1.35,dmg:12,rng:.9,cd:2.4,sight:5,arm:2,mt:1,lk:'knight',cost:{f:60,g:70},t:16,c:'#925a4c',r:11,age:2},
 footkonnik:{n:'Dismounted Konnik',hp:45,sp:.9,dmg:12,rng:.9,cd:2.4,sight:3,arm:2,lk:'mil',cost:{},t:0,c:'#825647',r:9,age:2},
 keshik:{n:'Keshik',hp:120,sp:1.4,dmg:9,rng:.9,cd:1.9,sight:5,arm:1,mt:1,lk:'knight',cost:{f:60,g:40},t:17,goldPerCombatSecond:.3625,c:'#aa7747',r:11,age:2},
 kipchak:{n:'Kipchak',hp:40,sp:1.4,dmg:4,rng:4,cd:2.2,delay:.49,ps:7,acc:.9,arm:0,mt:1,lk:'cavarch',sight:6,bn:{spear:1},cost:{w:60,g:35},t:20,c:'#997750',r:10,age:2},
 fireLancer:{n:'Fire Lancer',hp:65,sp:.96,dmg:9,rng:.9,cd:2,sight:5,arm:1,bb:1,chargeRecharge:30,chargeDamage:3,chargeRange:4,ps:7,cost:{w:45,g:45},t:35,c:'#a95737',r:10,age:2},
 rocketCart:{n:'Rocket Cart',hp:45,sp:.6,dmg:5,rng:7,minR:2.5,cd:5.5,sight:9,arm:0,acc:1,bb:7,spl:1,ps:7,projectiles:8,sg:1,cost:{w:135,g:155},t:40,c:'#945a3c',r:12,age:2},
 varangian:{n:'Varangian Guard',hp:70,sp:1.05,dmg:13,rng:.9,cd:2,sight:5,arm:2,cost:{f:65,g:45},t:30,goldPerCombatSecond:.4,c:'#937751',r:10,age:2},
 steppe:{n:'Steppe Lancer',hp:65,sp:1.65,dmg:8,rng:1.5,cd:1.8,arm:0,mt:1,lk:'knight',cost:{f:70,g:40},t:24,c:'#9b8057',r:10,age:2},
 flamecamel:{n:'Flaming Camel',hp:55,sp:1.3,dmg:20,rng:1.2,cd:1,sight:4,arm:0,mt:1,cost:{f:75,g:30},t:30,c:'#c0773b',r:10,age:3,bb:200,blastRadius:2}
});
/* Lords of the West / Last Khans continuation: original unit definitions,
 * not aliases of existing Castle cavalry or militia. */
Object.assign(U,{
 leitis:{n:'Leitis',hp:100,sp:1.4,dmg:13,rng:.9,cd:1.9,sight:5,arm:1,mt:1,lk:'knight',cost:{f:70,g:50},t:20,c:'#a68b57',r:11,age:2},
 coust:{n:'Coustillier',hp:115,sp:1.55,dmg:9,rng:.9,cd:1.8,arm:1,mt:1,lk:'knight',cost:{f:55,g:55},t:19,c:'#8e4569',r:11,age:2},
 flemish:{n:'Flemish Militia',hp:55,sp:1.0,dmg:8,rng:.9,cd:2,arm:1,cost:{f:30,g:25},t:14,c:'#79516a',r:9,age:1,bn:{knight:7,scout:7,coust:7,leitis:7,konnik:7,keshik:7}}
});
/* Synchronous regional production eligibility, versioned in data/civilizations.json.
 * The catalogue check ensures the runtime table matches the maintained JSON. */
/* Sicilian Serjeant is recruited only at its Donjon or Castle; the building
 * itself is exclusive to the Sicilian faction. Procedural artwork is original. */
U.serjeant={n:'Serjeant',hp:65,sp:1.05,dmg:8,rng:.9,cd:1.8,arm:1,
 cost:{f:60,g:35},t:18,c:'#a8a0ae',r:10,age:1};
/* Dawn of the Dukes: Polish infantry and the Polish/Lithuanian cavalry line.
 * Identities stay distinct for collision, damage, saving and multiplayer. */
Object.assign(U,{
 obuch:{n:'Obuch',hp:80,sp:1.05,dmg:8,rng:.9,cd:1.7,arm:2,cost:{f:55,g:20},t:14,c:'#876b56',r:10,age:2},
 winged:{n:'Winged Hussar',hp:80,sp:1.5,dmg:9,rng:.9,cd:1.9,delay:.5,arm:1,mt:1,lk:'scout',sight:10,
  cost:{f:80},t:30,c:'#a77a47',r:11,age:3}
});
/* Bohemian gunpowder roster: Hussite Wagon, plus a true upgraded cannon. */
Object.assign(U,{
 husswagon:{n:'Hussite Wagon',hp:170,sp:.8,dmg:10,rng:6,cd:3.2,delay:.45,ps:7,acc:.85,arm:1,sg:1,
  cost:{w:110,g:80},t:28,c:'#827568',r:13,age:2},
 houfnice:{n:'Houfnice',hp:95,sp:.8,dmg:44,bb:35,rng:10,minR:3,cd:5.8,arm:0,spl:1.7,sg:1,
  cost:{w:225,g:225},t:36,c:'#756c70',r:12,age:3}
});
/* Dynasties of India: Dravidian infantry and five-arrow warship.
 * Both are original Crown & Kingdoms identities and assets. */
Object.assign(U,{
 urumi:{n:'Urumi Swordsman',hp:55,sp:1.1,dmg:9,rng:.9,cd:2,arm:1,sight:3,
  chargeDamage:12,chargeRecharge:24,cost:{f:65,g:20},t:9,c:'#b49a68',r:9,age:2},
 thirisadai:{n:'Thirisadai',hp:250,sp:1.25,dmg:10,bb:7,rng:7,cd:3.45,delay:.45,ps:12,acc:1,sight:9,arm:2,sh:1,
  cost:{w:180,g:60},t:40,c:'#7c9da4',r:14,age:3}
});
/* Bengali and Gurjara identities. The Ratha's melee form shares its health,
 * population and upgrades with ranged Ratha; only ranged form is trained. */
Object.assign(U,{
 ratha:{n:'Ratha (Ranged)',hp:100,sp:1.3,dmg:5,rng:4,cd:2,delay:.62,ps:7,acc:.8,arm:3,mt:1,sight:6,
  cost:{w:60,g:60},t:24,c:'#9f755a',r:11,age:2,lk:'cavarch'},
 rathaM:{n:'Ratha (Melee)',hp:100,sp:1.3,dmg:10,rng:.9,cd:2,arm:3,mt:1,sight:6,
  cost:{},t:24,c:'#9f755a',r:11,age:2,lk:'knight'},
 chakram:{n:'Chakram Thrower',hp:45,sp:1.1,dmg:6,rng:3.2,cd:2,delay:.3,ps:12,acc:1,arm:0,
  cost:{f:65,g:30},t:15,c:'#b68a54',r:9,age:2,lk:'mil'},
 shrivamsha:{n:'Shrivamsha Rider',hp:55,sp:1.6,dmg:8,rng:.9,cd:2,arm:0,mt:1,sight:5,dodgeCapacity:5,
  cost:{f:70,g:30},t:20,c:'#c39a64',r:11,age:2,lk:'scout'},
 camelscout:{n:'Camel Scout',hp:70,sp:1.2,dmg:2,rng:.9,cd:2,arm:0,mt:1,sight:4,
  feudal:{attack:5,speed:1.45,sight:5},
  cost:{f:55,g:60},t:22,c:'#bc9f71',r:10,age:1,lk:'camel'}
});
/* Roman content uses stable unit identities, independent of costume art. */
Object.assign(U,{
 centurion:{n:'Centurion',hp:110,sp:1.35,dmg:13,rng:.9,cd:1.9,arm:2,mt:1,lk:'knight',sight:4,
  aura:{radius:10,movementRate:1.1,attackRate:1.2},
  cost:{f:75,g:85},t:24,c:'#9b4a3a',r:12,age:2},
 legionary:{n:'Legionary',hp:75,sp:.96,dmg:12,rng:.9,cd:2,arm:2,sight:5,lk:'mil',bb:4,
  cost:{f:50,g:20},t:21,c:'#a76b4f',r:10,age:3,infantryBonus:4,bn:{eagle:9}}
});
const ROMAN_INFANTRY_LINE=new Set(['mil','legionary']);
const COMITATENSES_UNITS=new Set([...ROMAN_INFANTRY_LINE,'knight','centurion']);
/* Distinct Caucasus faction troops retain their own combat and economic roles. */
Object.assign(U,{
 composite:{n:'Composite Bowman',hp:40,sp:.96,dmg:4,rng:4,cd:2,delay:.5,ps:7,acc:1,arm:1,sight:7,
  cost:{w:35,g:45},t:12,c:'#a27859',r:9,age:2,lk:'arc',bn:{spear:2}},
 warpriest:{n:'Warrior Priest',hp:80,sp:.85,dmg:11,rng:.9,cd:2,arm:1,sight:3,
  healRange:4,healPerSecond:2,cost:{f:40,g:50},t:30,c:'#8f6b62',r:9,age:2,lk:'mil'},
 monaspa:{n:'Monaspa',hp:70,sp:1.4,dmg:12,rng:.9,cd:1.8,arm:3,mt:1,lk:'knight',
  cost:{f:60,g:45},t:14,c:'#6e8b68',r:11,age:2}
});
// Integrated source naval cohorts. Keep current ship keys stable for saves and orders.
// The 188329 data gives every medieval civilization the first two mainline hulls.
const NAVAL_PROFILE_CIVILIZATIONS=Object.freeze(Array.from({length:56},(_,id)=>id));
const SAPPERS_CIVS=Object.freeze([0,1,2,4,5,6,7,8,9,10,12,14,16,17,18,19,20,21,22,23,25,26,28,29,30,31,33,34,35,36,40,41,42,44,45,47,49,51,53]);
const NO_GALLEON_CIVS=Object.freeze([19,23,52]);
const NO_FAST_FIRE_CIVS=Object.freeze([6,7,8,9,10,13,17,22,26,27,28,29,36,39,41,46,49,51,53]);
const NO_CARRACK_CIVS=Object.freeze([1,2,17,32,40,42,47,48]);
const DRY_DOCK_CIVS=Object.freeze([0,1,3,4,6,7,8,9,10,11,12,14,15,16,17,21,22,23,24,25,26,27,28,30,32,34,37,38,41,43,44,46,47,48,49,50,53,55]);
const CARVEL_HULL_CIVS=Object.freeze([0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,23,24,26,27,28,30,32,33,34,35,37,38,39,40,41,43,44,45,48,50,51,52,53,54,55]);
const HEATED_SHOT_CIVS=Object.freeze([1,4,5,6,7,9,10,12,15,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,34,37,38,39,41,43,44,47,48,49,50,52,53,54,55]);

function navalOverhaulActive(id){return NAVAL_PROFILE_CIVILIZATIONS.includes(id)}
// Shared Hulk identity across the three paid hulls.
const HULK_TIERS=Object.freeze([
 Object.freeze({name:U.hulk.n,meleeArmor:3,sight:U.hulk.sight,speed:U.hulk.sp,reload:U.hulk.cd,trainTime:U.hulk.t}),
 Object.freeze({name:'War Hulk',meleeArmor:4,sight:5,speed:1.42,reload:1.5,trainTime:27}),
 Object.freeze({name:'Carrack',meleeArmor:6,sight:6,speed:1.52,reload:1.5,trainTime:27})
]);
function burmeseWarshipTier(team,world=S){
 const tech=navalOverhaulActive(world?.civ?.[team])?world.tech?.[team]:null;
 return tech?.carrack?2:tech?.warHulk?1:0;
}
function hulkTier(team,world=S){return Math.min(burmeseWarshipTier(team,world),NO_CARRACK_CIVS.includes(world?.civ?.[team])?1:2)}
// Update 188329 mainline profiles. Burmese and the six Catapult cohort fleets share these.
const BURMESE_WARSHIPS=Object.freeze({
 gal:Object.freeze([
  {name:'Galley',hp:110,damage:6,range:5,reload:3,sight:7,speed:1.36,meleeArmor:0,pierceArmor:3,trainTime:45},
  {name:'War Galley',hp:125,damage:7,range:6,reload:3,sight:8,speed:1.36,meleeArmor:0,pierceArmor:4,trainTime:27},
  {name:'Galleon',hp:155,damage:9,range:7,reload:3,sight:9,speed:1.36,meleeArmor:0,pierceArmor:6,trainTime:27}
 ]),
 fire:Object.freeze([
  {name:'Fire Galley',buildingBonus:0,hp:110,damage:2,range:2.5,reload:.25,sight:5,speed:1.36,meleeArmor:1,pierceArmor:4,trainTime:49},
  {name:'Fire Ship',buildingBonus:2,hp:120,damage:3,range:2.5,reload:.25,sight:5,speed:1.47,meleeArmor:2,pierceArmor:4,trainTime:27},
  {name:'Fast Fire Ship',buildingBonus:3,hp:140,damage:4,range:2.5,reload:.25,sight:6,speed:1.56,meleeArmor:3,pierceArmor:7,trainTime:27}
 ])
});
// Update 188329 units 1104, 527 and 528. Demolition ranks ignore mainline warship research.
// Version 188329 University naval technology availability (source IDs 909, 910, 373).
const SIPHONS_CIVS=Object.freeze([0,1,2,3,4,5,7,8,9,10,12,14,15,18,24,26,33,34,36,37,38,41,43,44,45,49,50,51,55]);
const INCENDIARIES_CIVS=Object.freeze([4,8,9,15,18,24,33,36,37,41,50,51]);
const SHIPWRIGHT_CIVS=Object.freeze([1,2,3,6,9,10,11,14,15,18,19,20,21,22,24,25,34,37,38,39,40,43,44,48,49,50,53]);
function navalUniversityTechActive(team,k,world=S){
 const cohort=k==='siphons'?SIPHONS_CIVS:k==='incendiaries'?INCENDIARIES_CIVS:k==='shipwright'?SHIPWRIGHT_CIVS:null;
 return !!cohort?.includes(world?.civ?.[team])&&!!world.tech?.[team]?.[k]&&(k!=='incendiaries'||!!world.tech[team].siphons);
}
const NO_DEMOLITION_LINE=Object.freeze([7,26,48,49,50]);
const HEAVY_DEMOLITION_CIVS=Object.freeze([0,1,2,3,4,5,6,8,9,10,14,17,18,20,23,28,34,37,39,41,43,46,51,53,55]);
function demolitionLineActive(id){return Number.isInteger(id)&&id>=0&&id<56&&!NO_DEMOLITION_LINE.includes(id)}
function demolitionTier(team,world=S){
 const id=world?.civ?.[team],tech=world?.tech?.[team];
 if(!demolitionLineActive(id)||!tech?.demolitionShip)return 0;
 return HEAVY_DEMOLITION_CIVS.includes(id)&&tech.heavyDemolition?2:1;
}
const BURMESE_DEMOLITION=Object.freeze([
 Object.freeze({name:'Demolition Raft',hp:40,damage:75,buildingBonus:180,blast:2.5,sight:6,speed:1.42,meleeArmor:0,pierceArmor:0,trainTime:45}),
 Object.freeze({name:'Demolition Ship',hp:50,damage:95,buildingBonus:220,blast:3,sight:6,speed:1.52,meleeArmor:1,pierceArmor:0,trainTime:31}),
 Object.freeze({name:'Heavy Demolition Ship',hp:70,damage:120,buildingBonus:280,blast:3.25,sight:6,speed:1.52,meleeArmor:2,pierceArmor:0,trainTime:31})
]);
// Update 188329 naval artillery, with exact availability and independent Elite rank.
const CANNON_GALLEON_CIVS=Object.freeze([0,1,2,4,5,6,8,9,11,12,13,14,15,16,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,39,42,43,44,52]);
const ELITE_CANNON_GALLEON_CIVS=Object.freeze([4,8,9,11,12,13,14,15,24,26,27,28,30,32,33,36,37,38,43,44]);
function cannonGalleonTier(team,world=S){return Number(ELITE_CANNON_GALLEON_CIVS.includes(world?.civ?.[team])&&!!world.tech?.[team]?.eliteCgal)}
// The existing paid Elite stat ledger grants the HP delta; the live profile owns base attack.
const BURMESE_CANNON_GALLEON=Object.freeze({
 name:'Cannon Galleon',damage:50,range:13,reload:10,sight:15,speed:1.05,
 meleeArmor:0,pierceArmor:5,trainTime:46,buildingBonus:200,blast:.25
});
const BURMESE_ELITE_CANNON_GALLEON=Object.freeze({
 ...BURMESE_CANNON_GALLEON,name:'Elite Cannon Galleon',damage:60,range:15,
 sight:17,pierceArmor:6,buildingBonus:275,blast:.3
});
// Chinese source unit 1302 replaces the final Fire Ship hull, not the basic line.
const CHINESE_DRAGON_SHIP=Object.freeze({name:'Dragon Ship',hp:135,damage:5,range:3,reload:.25,sight:6,speed:1.56,meleeArmor:3,pierceArmor:7,trainTime:27,buildingBonus:3});
function dragonShipActive(team,world=S){return world?.civ?.[team]===10&&burmeseWarshipTier(team,world)===2}
// Each line can end before the last shared Dock research tier.
function burmeseMainlineHull(kind,tier,civId=27){
 if(kind==='fire'&&tier>=2&&civId===10)return CHINESE_DRAGON_SHIP;
 const hulls=Object.hasOwn(BURMESE_WARSHIPS,kind)?BURMESE_WARSHIPS[kind]:null;
 const cap=kind==='gal'&&NO_GALLEON_CIVS.includes(civId)||kind==='fire'&&NO_FAST_FIRE_CIVS.includes(civId)?1:2;
 return hulls?hulls[Math.max(0,Math.min(tier,hulls.length-1,cap))]:null;
}
// Update 188329 transport unit 545.
const BURMESE_TRANSPORT=Object.freeze({
 name:'Transport Ship',hp:70,damage:0,range:0,sight:5,speed:1.45,
 meleeArmor:0,pierceArmor:2,trainTime:46,capacity:20,cost:Object.freeze({w:125})
});
// Update 188329 merchant unit 17.
const BURMESE_TRADE_COG=Object.freeze({
 name:'Trade Cog',hp:80,sight:6,speed:1.65,meleeArmor:0,pierceArmor:6,trainTime:36
});
// Update 188329 fishing unit 13.
const BURMESE_FISHING_SHIP=Object.freeze({
 name:'Fishing Ship',hp:50,damage:0,range:0,sight:5,speed:1.26,
 meleeArmor:1,pierceArmor:1,trainTime:40
});
function burmeseWarshipProfile(kind,team,world=S){
 if(kind==='fish'&&navalOverhaulActive(world?.civ?.[team]))return BURMESE_FISHING_SHIP;
 if(kind==='cog'&&navalOverhaulActive(world?.civ?.[team]))return BURMESE_TRADE_COG;
 if(kind==='trn'&&navalOverhaulActive(world?.civ?.[team]))return BURMESE_TRANSPORT;
 if(kind==='cgal'&&CANNON_GALLEON_CIVS.includes(world?.civ?.[team]))return cannonGalleonTier(team,world)?
  BURMESE_ELITE_CANNON_GALLEON:BURMESE_CANNON_GALLEON;
 if(kind==='demo'&&demolitionLineActive(world?.civ?.[team]))return BURMESE_DEMOLITION[demolitionTier(team,world)];
 return navalOverhaulActive(world?.civ?.[team])?burmeseMainlineHull(kind,burmeseWarshipTier(team,world),world.civ[team]):null;
}
function transportCapacity(unit,world=S){
 if(unit?.k!=='trn')return U[unit?.k]?.cap||0;
 const civ=world?.civ?.[unit.t];
 if(navalOverhaulActive(civ))return BURMESE_TRANSPORT.capacity+(civ===8?20:0);
 return U.trn.cap+(civ===8?20:0);
}
function camelScoutFeudalProfile(kind,team,world=S){
 return kind==='camelscout'&&world?.age?.[team]>=1?U.camelscout.feudal:null;
}
function unitBaseAttack(kind,team,world=S){
 if(typeof romeKindAdd==='function'&&isRomeCivilization(world?.civ?.[team]))return (U[kind]?.dmg||0)+romeKindAdd(team,'attack',kind,world);
 if(kind==='lembos'&&world?.civ?.[team]===61)return U.lembos.dmg+Math.max(0,world.age?.[team]||0);
 if(kind==='camelscout')return camelScoutFeudalProfile(kind,team,world)?.attack??U.camelscout.dmg;
 return (burmeseWarshipProfile(kind,team,world)?.damage??U[kind]?.dmg??0)+(world?.civ?.[team]===55&&world.age?.[team]===3&&['jian','heiGuang'].includes(kind)?2:0);
}
function unitSpawnKind(kind,team,world=S){
 return kind==='camelscout'&&world?.civ?.[team]===39&&world.age?.[team]>=2?'camel':kind;
}
const CAMEL_HEALTH_KINDS=new Set(['camel','mamel','camelscout','flamecamel']);
function saracenCamelHealthBonus(kind,team,world=S){
 if(world?.civ?.[team]!==8||!CAMEL_HEALTH_KINDS.has(kind))return 0;
 const tech=world.tech?.[team];
 // Unit upgrades change the base. Flat research bonuses stay additive.
 const tier=kind==='camel'&&tech?.hcamel?TE.hcamel.hpb.camel:
  kind==='mamel'&&tech?.eliteMameluke?TE.eliteMameluke.hpb.mamel:0;
 return Math.round((U[kind].hp+tier)*.25);
}
// Only the line's base and tier upgrades scale. Bloodlines stays a flat gain.
function mongolCavalryHealthBonus(kind,team,world=S,age=world?.age?.[team]){
 if(world?.civ?.[team]!==2||(kind!=='scout'&&kind!=='steppe')||(age!==2&&age!==3))return 0;
 const tech=world.tech?.[team];
 const tier=kind==='scout'?
  (tech?.lcav?TE.lcav.hpb.scout:0)+(tech?.huss?TE.huss.hpb.scout:0):
  (tech?.eliteSteppe?TE.eliteSteppe.hpb.steppe:0);
 return Math.round((U[kind].hp+tier)*(age===2?.2:.3));
}
// Scale the current infantry tier without writing the percentage back into research.
function vikingInfantryBonus(kind,team,world=S,age=world?.age?.[team]){
 if(world?.civ?.[team]!==7||!age||!INFARM.has(kind))return 0;
 const hp=U[kind].hp+(world.tech?.[team]?.hpb?.[kind]||0);
 return Math.round(hp*(age+1)/20);
}
// Frankish mounted health scales with the current rank, not a one-time spawn flag.
function frankMountedHealthBonus(kind,team,world=S,age=world?.age?.[team],mercenary=false){
 if(world?.civ?.[team]!==0||!(age>=1)||typeof isMountedUnit!=='function'||!isMountedUnit(kind))return 0;
 const tech=world.tech?.[team]||{};
 const hp=U[kind].hp+(tech.hpb?.[kind]||0)+(mercenary&&kind==='kipchak'?5:0);
 return Math.round(hp*.2);
}
function weiHealthBonus(kind,team,world=S,age=world?.age?.[team],heavy=!!world?.tech?.[team]?.heavyHeiGuang){
 if(world?.civ?.[team]!==54||!['heiGuang','xianbei'].includes(kind)||(age!==2&&age!==3))return 0;
 return Math.round((U[kind].hp+(kind==='heiGuang'&&heavy?30:0))*(age===3?.3:.2));
}
function mapucheInfantryHealthBonus(kind,team,world=S,age=world?.age?.[team]){
 return world?.civ?.[team]===45&&(INFARM.has(kind)||kind==='slinger'||kind==='skirm')?5*Math.max(0,Math.min(3,age||0)):0;
}
// Source Furor Celtica applies a percentage to the current siege rank, including
// Siege Towers and Trebuchets. Its derived amount never pollutes paid HP ledgers.
const CELTIC_SIEGE_KINDS=Object.freeze(['ram','mang','scor','bomb','treb','siegeTower','houfnice','rocketCart','tractionTreb','mountedTreb','warChariot','ballistaEle','orgun','husswagon','batele']);
function celticSiegeHealthBonus(kind,team,world=S){
 return world?.civ?.[team]===6&&world.tech?.[team]?.ut6&&CELTIC_SIEGE_KINDS.includes(kind)?
  Math.round(((U[kind]?.hp||0)+(world.tech?.[team]?.hpb?.[kind]||0))*.4):0;
}
function unitMaxHealth(kind,team,world=S,mercenary=false){
 const base=burmeseWarshipProfile(kind,team,world)?.hp??U[kind]?.hp??0;
 const transportBonus=kind==='trn'&&world?.civ?.[team]===8?base:0;
 const mercenaryBonus=mercenary&&kind==='kipchak'&&!(world?.civ?.[team]===31&&world.tech?.[team]?.eliteKipchak)?5:0;
 const saxon=world?.civ?.[team]===49&&['longship','catapultGalleon'].includes(kind)?Math.round((base+(kind==='longship'&&world.tech?.[team]?.eliteLongship?TE.eliteLongship.hpb.longship:0))*.2):0;
 if(typeof romeProfile==='function'&&isRomeCivilization(world?.civ?.[team])){const p=romeProfile(team,world),hp=base+(world.tech?.[team]?.hpb?.[kind]||0);return Math.round(hp*(p.hp?.[kind]||1))+(p.hpAdd?.[kind]||0);}
 return base+saxon+celticSiegeHealthBonus(kind,team,world)+weiHealthBonus(kind,team,world)+frankMountedHealthBonus(kind,team,world,world?.age?.[team],mercenary)+vikingInfantryBonus(kind,team,world)+mapucheInfantryHealthBonus(kind,team,world)+transportBonus+mercenaryBonus+saracenCamelHealthBonus(kind,team,world)+mongolCavalryHealthBonus(kind,team,world)+(world?.tech?.[team]?.hpb?.[kind]||0);
}
// Original Antiquity preview stat profiles, keyed separately from the medieval/Chronicles army.
Object.assign(U,{
 rorClub:{n:'Clubman',hp:40,sp:.98,dmg:4,rng:.9,cd:1.8,arm:0,cost:{f:50},t:20,c:'#a9936e',r:9,age:0},
 rorBow:{n:'Bowman',hp:35,sp:1,dmg:4,rng:4.5,cd:1.9,arm:0,delay:.3,ps:7,acc:.82,cost:{f:40,w:20},t:27,c:'#baaf71',r:8,age:1},
 rorSlinger:{n:'Slinger',hp:35,sp:1.06,dmg:3,rng:4,cd:1.7,arm:0,delay:.25,ps:7,acc:.85,cost:{f:40,s:10},t:24,c:'#ad9871',r:8,age:1,bn:{rorBow:4,rorChariotArcher:3}},
 rorScout:{n:'Scout',hp:45,sp:1.65,dmg:3,rng:.9,cd:1.8,arm:0,mt:1,sight:7,cost:{f:75},t:26,c:'#bd9065',r:10,age:1},
 rorCavalry:{n:'Cavalry',hp:100,sp:1.4,dmg:9,rng:.9,cd:1.8,arm:1,mt:1,cost:{f:70,g:65},t:30,c:'#a28661',r:11,age:2},
 rorChariot:{n:'Chariot',hp:95,sp:1.5,dmg:8,rng:1.1,cd:1.9,arm:1,mt:1,cost:{f:40,w:70},t:30,c:'#c79e58',r:12,age:2,bn:{mon:8}},
 rorChariotArcher:{n:'Chariot Archer',hp:70,sp:1.4,dmg:6,rng:5.5,cd:2,arm:0,mt:1,ps:7,acc:.85,cost:{w:75,g:40},t:32,c:'#c6aa69',r:12,age:2},
 rorCamel:{n:'Camel Rider',hp:100,sp:1.55,dmg:7,rng:.9,cd:1.7,arm:0,mt:1,cost:{f:70,g:50},t:29,c:'#bb985d',r:11,age:2,bn:{rorScout:8,rorCavalry:10,rorChariot:8,rorChariotArcher:8}},
 rorElephant:{n:'War Elephant',hp:225,sp:.83,dmg:16,bb:12,rng:1.1,cd:2.3,arm:1,mt:1,spl:.45,cost:{f:150,g:80},t:40,c:'#9a8777',r:14,age:3},
 rorHoplite:{n:'Hoplite',hp:85,sp:.88,dmg:13,rng:1.2,cd:2,arm:3,cost:{f:60,g:40},t:28,c:'#b29c71',r:10,age:2,bn:{rorCavalry:7,rorChariot:5,rorElephant:7}},
 rorStoneThrower:{n:'Stone Thrower',hp:65,sp:.65,dmg:27,bb:35,rng:8,minR:2,cd:5,spl:1.1,sg:1,ps:5,cost:{w:140,g:90},t:42,c:'#967c53',r:13,age:2},
 rorBallista:{n:'Ballista',hp:50,sp:.78,dmg:12,bb:6,rng:7,minR:1.5,cd:3,sg:1,ps:8,acc:1,cost:{w:100,g:80},t:33,c:'#bc9864',r:12,age:3},
 rorScoutShip:{n:'Scout Ship',hp:85,sp:1.75,dmg:5,rng:5,cd:2,arm:0,sh:1,ps:7,cost:{w:100},t:25,c:'#a58b63',r:11,age:1},
 rorFireShip:{n:'Fire Galley',hp:135,sp:1.65,dmg:5,rng:1.6,cd:.55,arm:1,sh:1,cost:{w:100,g:50},t:32,c:'#d38b58',r:12,age:3,bn:{rorScoutShip:5}},
 rorCatapultShip:{n:'Catapult Trireme',hp:150,sp:1.15,dmg:30,bb:42,rng:10,minR:3,cd:5.5,sg:1,sh:1,ps:5,spl:.8,cost:{w:175,g:100},t:55,c:'#a28b66',r:14,age:3}
});
const ELEPHANT_UNITS=new Set(['batele','ballistaEle','ele','eled','sannahya','rorElephant']);
const PAIKS_UNITS=new Set(['ratha','rathaM',...ELEPHANT_UNITS]);
const CATAPULT_GALLEON_CIVILIZATIONS=Object.freeze([7,19,20,21,31,45,46,47,48,49,50]);
const DROMON_CIVILIZATIONS=Object.freeze([3,17,18,40,41]);
// Pinned AoE II DE Champi line: paid research, not automatic age upgrades.
const CHAMPI_RANKS=Object.freeze([
 {name:'Champi Scout',speed:1,sight:5,pierce:2,trainTime:42,outpostTime:30,siege:2,shock:3,building:0},
 {name:'Champi Runner',speed:1.1,sight:5,pierce:2,trainTime:34,outpostTime:25,siege:2,shock:1,building:0},
 {name:'Champi Warrior',speed:1.1,sight:6,pierce:3,trainTime:26,outpostTime:20,siege:3,shock:1,building:2},
 {name:'Elite Champi Warrior',speed:1.1,sight:6,pierce:4,trainTime:21,outpostTime:15,siege:3,shock:1,building:3}
].map(Object.freeze));
function settlementCivilization(id){return id===21||id===45||id===46||id===47}
function champiTier(team,world=S){
 const tech=world?.tech?.[team]||{};
 return !settlementCivilization(world?.civ?.[team])?0:tech.eliteChampi?3:tech.champiWarrior?2:tech.champiRunner?1:0;
}
function champiCanBuildOutpost(unit,kind,world=S){
 return unit?.k==='champi'&&kind==='outpost'&&settlementCivilization(world?.civ?.[unit.t]);
}
const REGIONAL_UNIT_ACCESS=Object.freeze([
 Object.freeze({unit:'missionary',civilizations:Object.freeze([14]),buildings:Object.freeze(['monastery'])}),
 Object.freeze({unit:'fireLancer',civilizations:Object.freeze([10,24,28,51,52]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'rocketCart',civilizations:Object.freeze([10,24,51,52]),buildings:Object.freeze(['siege'])}),
 Object.freeze({unit:'heiGuang',civilizations:Object.freeze([53,54,55]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'tractionTreb',civilizations:Object.freeze([53,54,55]),buildings:Object.freeze(['castle'])}),
 Object.freeze({unit:'jian',civilizations:Object.freeze([55]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'sunJian',civilizations:Object.freeze([55]),buildings:Object.freeze(['castle'])}),
 Object.freeze({unit:'xianbei',civilizations:Object.freeze([54]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'caoCao',civilizations:Object.freeze([54]),buildings:Object.freeze(['castle'])}),
 Object.freeze({unit:'warChariot',civilizations:Object.freeze([53]),buildings:Object.freeze(['siege'])}),
 Object.freeze({unit:'liuBei',civilizations:Object.freeze([53]),buildings:Object.freeze(['castle'])}),
 Object.freeze({unit:'mountedTreb',civilizations:Object.freeze([52]),buildings:Object.freeze(['castle'])}),
 Object.freeze({unit:'grenadier',civilizations:Object.freeze([51]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'louChuan',civilizations:Object.freeze([10,51,53,54,55]),buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'varangian',civilizations:Object.freeze([3,7,48,49,50]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'flamecamel',civilizations:Object.freeze([30]),buildings:Object.freeze(['siege'])}),
 Object.freeze({unit:'hulk',civilizations:NAVAL_PROFILE_CIVILIZATIONS,buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'longship',civilizations:Object.freeze([7,48,49,50]),buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'dromon',civilizations:DROMON_CIVILIZATIONS,buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'catapultGalleon',civilizations:CATAPULT_GALLEON_CIVILIZATIONS,buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'slinger',civilizations:Object.freeze([21,45,46,47]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'camel',civilizations:Object.freeze([2,3,4,8,9,13,22,23,39,43,52]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'champi',civilizations:Object.freeze([21,45,46,47]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'ibirapema',civilizations:Object.freeze([47]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'templeGuard',civilizations:Object.freeze([46]),buildings:Object.freeze(['bar','monastery'])}),
 Object.freeze({unit:'bolas',civilizations:Object.freeze([45]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'eagleScout',civilizations:Object.freeze([19,20]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'eagle',civilizations:Object.freeze([19,20]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'cavarch',civilizations:Object.freeze([2,3,4,8,9,10,11,12,13,16,17,18,22,23,24,25,27,28,29,30,31,32,43,44,51,52,53,55]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'mountedXbow',civilizations:Object.freeze([0,1,5,6,7,14,15,26,33,34,35,36,48,49,50]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'turtle',civilizations:Object.freeze([24]),buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'caravel',civilizations:Object.freeze([26]),buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'batele',civilizations:Object.freeze([12,27,28,37,38,44]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'steppe',civilizations:Object.freeze([2,30,31,51,52]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'flemish',civilizations:Object.freeze([33]),buildings:Object.freeze(['bar'])}),
 Object.freeze({unit:'winged',civilizations:Object.freeze([32,35]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'eled',civilizations:Object.freeze([37,38,39]),buildings:Object.freeze(['rng'])}),
 Object.freeze({unit:'thirisadai',civilizations:Object.freeze([37]),buildings:Object.freeze(['dock'])}),
 Object.freeze({unit:'shrivamsha',civilizations:Object.freeze([39]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'camelscout',civilizations:Object.freeze([39]),buildings:Object.freeze(['stable'])}),
 Object.freeze({unit:'warpriest',civilizations:Object.freeze([41]),buildings:Object.freeze(['fchurch'])})
]);

// Bombard Tower access for the civilizations currently in the roster.
const BOMBARD_TOWER_CIVILIZATIONS=Object.freeze([3,5,9,10,14,15,24,26,28,30,32,33,35,36,37,41,44]);

// Founding Town Centres are granted directly by newGame(); additional centres
// must be purchased by builders after Castle Age, on both solo and online paths.
// Original C&K preview profiles: historically inspired silhouettes and gameplay roles,
// not claimed as a numerical reproduction of the commercial ruleset.
Object.assign(U,{
 hoplite:{n:'Hoplite',hp:76,sp:.92,dmg:8,rng:1.1,cd:2,sight:5,arm:2,cost:{f:60,g:35},t:24,c:'#b79c51',r:10,age:2},
 immortal:{n:'Immortal (Spear)',hp:65,sp:1.02,dmg:9,rng:1.1,cd:1.9,sight:5,arm:1,cost:{f:60,g:45},t:24,c:'#7a896f',r:9,age:2},
 immortalBow:{n:'Immortal (Bow)',hp:65,sp:1.02,dmg:6,rng:5,cd:2.1,sight:6,arm:1,acc:.9,delay:.6,ps:8,cost:{f:60,g:45},t:24,c:'#7a896f',r:9,age:2},
 persChariot:{n:'Persian War Chariot',hp:112,sp:1.48,dmg:12,rng:.9,cd:2.3,sight:6,arm:1,mt:1,cost:{w:95,g:75},t:32,c:'#ad8548',r:13,age:2},
 strategos:{n:'Strategos',hp:80,sp:1.04,dmg:10,rng:.9,cd:1.8,sight:6,arm:2,cost:{f:70,g:50},t:26,c:'#4d82a5',r:10,age:2},
 hippeus:{n:'Hippeus',hp:125,sp:.95,dmg:12,rng:.9,cd:2.1,sight:5,arm:2,cost:{f:75,g:55},t:28,c:'#a9493c',r:11,age:2},
 polemarch:{n:'Polemarch',hp:95,sp:1.02,dmg:11,rng:.9,cd:2,sight:7,arm:2,cost:{f:90,g:65},t:40,c:'#963b39',r:10,age:1}
});
Object.assign(U,{
 phalangite:{n:'Phalangite',hp:82,sp:.84,dmg:9,rng:1.75,minR:.8,cd:2.2,sight:5,arm:2,cost:{f:65,g:40},t:25,c:'#b49a62',r:11,age:2},
 companion:{n:'Companion Cavalry',hp:128,sp:1.43,dmg:12,rng:.9,cd:2,sight:6,arm:2,mt:1,cost:{f:75,g:70},t:29,c:'#8176a8',r:12,age:2},
 rhomphaia:{n:'Rhomphaia Warrior',hp:72,sp:1.26,dmg:12,rng:1.45,cd:1.9,sight:5,arm:0,cost:{f:60,g:35},t:21,c:'#a17451',r:10,age:2},
 sannahya:{n:'Sannahya War Elephant',hp:240,sp:.76,dmg:17,rng:1.1,cd:2.8,sight:6,arm:1,mt:1,cost:{f:120,g:75},t:40,c:'#828c76',r:15,age:2,lk:'batele'},
 pattiyodha:{n:'Pattiyodha Longbowman',hp:50,sp:1.0,dmg:8,rng:6,cd:2.2,sight:7,arm:0,acc:.9,delay:.5,ps:8,cost:{w:65,g:45},t:24,c:'#698b70',r:9,age:2},
 lembos:{n:'Lembos',hp:75,sp:1.58,dmg:6,rng:1.1,cd:1.7,sight:7,arm:1,sh:1,cost:{w:80,g:25},t:25,c:'#96774b',r:11,age:1}
});
const B={tc:{n:'Town Centre',s:3,hp:900,cost:{w:275,s:100},bt:1,age:2,tr:['vil'],rs:['loom','wheel','handcart','gath','carry','townWatch','townPatrol'],atk:'tca'},house:{n:'House',s:2,hp:200,cost:{w:25},bt:12},
lumber:{n:'Lumber Camp',s:2,hp:250,cost:{w:100},bt:15,rs:['axe','saw','twoManSaw']},mine:{n:'Mining Camp',s:2,hp:250,cost:{w:100},bt:15,rs:['gmine','smine','veinSurvey','quarryHaulage']},mill:{n:'Mill',s:2,hp:250,cost:{w:100},bt:15,rs:['coll','plow','crop','domestication','pastoralism','transhumance']},farm:{n:'Farm',s:1,hp:480,cost:{w:60},bt:15},
bar:{n:'Barracks',s:3,hp:500,cost:{w:150},bt:25,tr:['mil','spear','champi','templeGuard','ibirapema','eagleScout','eagle','flemish','legionary','condottiero','varangian','fireLancer','jian'],rs:['man','longs','twohand','champ','legionaryUpgrade','pike','halb','squires','arson','gambesons','eagleWarrior','eliteEagle','eliteVarangian','eliteFireLancer','champiRunner','champiWarrior','eliteChampi','eliteTempleGuard','eliteIbirapema'],age:0},rng:{n:'Archery Range',s:3,hp:500,cost:{w:150},bt:25,tr:['arc','skirm','xbow','hcan','cavarch','mountedXbow','eled','slinger','genitour','bolas','grenadier','xianbei'],rs:['xbow','elsk','imperialSkirmisher','eliteGenitour','thumb','arb','heavyCavArch','heavyMountedXbow','cranequins','parthianTactics','eliteBolas'],req:'bar',age:1},
stable:{n:'Stable',s:3,hp:500,cost:{w:150},bt:25,tr:['scout','camel','knight','batele','steppe','winged','shrivamsha','camelscout','heiGuang'],rs:['lcav','cavl','hcamel','imperialCamel','blood','husb','pala','savar','huss','wingedHussar','heavyBatele','eliteShrivamsha','eliteSteppe','heavyHeiGuang'],req:'bar',age:1},smith:{n:'Blacksmith',s:3,hp:400,cost:{w:150},bt:25,rs:['forging','ironCasting','blastFurnace','atkR','armI','armI2','armI3','armR','armR2','armR3','armC','armC2','armC3','atkR2','bodkin'],req:'bar',age:1},
market:{n:'Market',s:3,hp:400,cost:{w:175},bt:25,tr:['cart'],rs:['caravan','guilds','coinage','banking'],tx:1,age:1},palisade:{n:'Palisade Wall',s:1,hp:150,cost:{w:3},bt:3,age:0},wall:{n:'Stone Wall',s:1,hp:300,cost:{s:5},bt:3,age:1},dock:{n:'Dock',s:2,hp:600,cost:{w:150},bt:25,tr:['fish','gal','fire','demo','cgal','trn','cog','turtle','caravel','thirisadai','dromon','longship','hulk','catapultGalleon','louChuan'],rs:['navalAtk','navalHull','galleon','fastFire','eliteCgal','eliteTurtle','eliteCaravel','eliteLongship','warHulk','carrack','fishingLines','gillnets','demolitionShip','heavyDemolition'],age:0,wat:1,atk:'dka'},siege:{n:'Siege Workshop',s:3,hp:500,cost:{w:200},bt:30,tr:['ram','mang','scor','bomb','houfnice','siegeTower','rocketCart','warChariot'],rs:['siegeup','onager','siegeOnager','cappedRam','siegeRam','heavyScorp','houfniceUpgrade','heavyRocketCart'],req:'bar',age:2},univ:{n:'University',s:3,hp:550,cost:{w:200,s:50},bt:35,rs:['crane','mas','arch','slit','gtow','keep','fw','chem','bombardTower','ballistics','siegeEngineers','murderHoles','careening','dryDock','clinkerConstruction','carvelHull','heatedShot','siphons','incendiaries','shipwright'],req:'smith',age:2},gate:{n:'Gate',s:1,hp:300,cost:{s:20},bt:6,age:1},outpost:{n:'Outpost',s:1,hp:150,cost:{w:25,s:10},bt:8,age:1},wonder:{n:'Wonder',s:4,hp:2400,cost:{f:400,w:600,g:600,s:600},bt:120,age:3},monastery:{n:'Monastery',s:3,hp:500,cost:{w:175,g:50},bt:30,tr:['mon','templeGuard'],rs:['eliteTempleGuard','devotion','faith','heresy','redemption','atonement','sanctity','fervor','blockPrinting','illumination','theocracy','herbalMedicine'],req:'bar',age:2},tower:{n:'Watch Tower',s:2,hp:400,cost:{w:50,s:100},bt:20,age:1,atk:'tw'},castle:{n:'Castle',s:4,hp:1400,cost:{w:200,s:350},bt:60,age:2,atk:'cs',tr:['knight','xbow','treb','petard','mountedTreb','tractionTreb','liuBei','caoCao','sunJian'],rs:['cons','hoardings','sappers','spies','treason']}};
B.feitoria={n:'Feitoria',s:3,hp:2700,cost:{g:350,s:300},bt:120,age:3,req:'market',pop:20,onlyCiv:26,
 sight:6,armor:{m:3,p:10},masonryMultiplier:1.1,structureTechArmor:true,repairRate:12.5};
B.krepost={n:'Krepost',s:3,hp:2600,cost:{s:350},bt:150,age:2,tr:['konnik'],rs:[],atk:'cs',onlyCiv:29};
B.donjon={n:'Donjon',s:2,hp:850,cost:{w:50,s:175},bt:35,age:0,
 tr:['serjeant'],atk:'tw',onlyCiv:34};
B.folwark={n:'Folwark',s:2,hp:300,cost:{w:100},bt:15,age:0,
 rs:['coll','plow','crop'],onlyCiv:35,providesPop:5};
/* Mountain Royals monastery replacement: faction-locked and fully paid. */
B.fchurch={...B.monastery,n:'Fortified Church',hp:2400,cost:{w:200},bt:50,
 tr:['mon','warpriest'],atk:'tw',onlyCivs:[41,42]};
/* Regional mobile economic building; never the merchant Trade Cart unit. */
B.mule={n:'Mule Cart',s:1,hp:300,cost:{f:20,w:80},bt:25,age:0,
 rs:['axe','saw','gmine','smine','veinSurvey','quarryHaulage'],onlyCivs:[41,42]};
/* South American universal economic depot; Mapuche add counter-unit training. */
B.settlement={n:'Settlement',s:3,hp:1000,cost:{w:125},bt:40,age:0,sight:6,
 tr:['spear','skirm'],rs:[...B.mill.rs,...B.lumber.rs,...B.mine.rs,'pike','halb','elsk'],onlyCivs:[21,45,46,47],armor:{m:0,p:7},structureTechArmor:true,masonryMultiplier:1.1};
B.caravanserai={n:'Caravanserai',s:4,hp:2700,cost:{w:175,s:50},bt:60,age:3,
 onlyCivs:[4,13],armor:{m:3,p:10},tradeAura:{radius:8,speed:1.2,healPerSecond:1}};
B.bombardTower={n:'Bombard Tower',s:1,hp:2220,cost:{g:100,s:125},bt:80,age:3,
 onlyCivs:BOMBARD_TOWER_CIVILIZATIONS,tech:'bombardTower',atk:'bta',sight:10,armor:{m:3,p:9}};
B.rorAcademy={n:'Academy',s:3,hp:550,cost:{w:200},bt:30,age:2,req:'bar',tr:['rorHoplite'],rs:[],onlyCivs:ROME_CIV_IDS};
B.rorGovernment={n:'Government Center',s:3,hp:550,cost:{w:175},bt:30,age:2,req:'market',tr:[],rs:[],onlyCivs:ROME_CIV_IDS};
const CUMAN_FEUDAL_TOWN_CENTRE_TIME=270;
function buildingMasonryMultiplier(kind){return B[kind]?.masonryMultiplier??1.4}
const HOARDINGS_HEALTH=1000;
function scaleBuildingHealth(b,multiplier){
 // Match addB: percentage upgrades never multiply the flat Hoardings bonus.
 // A heavily damaged Castle may have less health left than the bonus itself.
 if(greatWallApplies(b.t,b.k))return refreshGreatWallHealth(b);
 const flat=b.k==='castle'&&S.tech[b.t].hoardings?HOARDINGS_HEALTH:0;
 const remaining=Math.min(flat,b.hp);
 b.mh=flat+Math.round(((b.mh||B[b.k].hp)-flat)*multiplier);
 b.hp=Math.min(b.mh,remaining+Math.round((b.hp-remaining)*multiplier));
}
const NM={w:'Tree',f:'Food',g:'Gold',s:'Stone'},TASK={i:'Idle',m:'Moving',a:'Attacking',g:'Gathering',b:'Building',p:'Patrolling',v:'Converting',r:'Fetching relic',B:'Boarding',U:'Unloading'};
const RN={f:'Food',w:'Wood',g:'Gold',s:'Stone'},TR=[['w',100,'g',70],['f',100,'g',70],['g',80,'w',100],['g',80,'f',100],['g',90,'s',100]];
const AG=[{n:'Founding Age'},{n:'Feudal Age',cost:{f:500},t:130,needs:['lumber','mill','folwark','mine','mule','bar','dock']},{n:'Castle Age',cost:{f:800,g:200},t:160,needs:['rng','stable','smith','market','donjon']},{n:'Imperial Age',cost:{f:1000,g:800},t:190,needs:['siege','univ','monastery','fchurch'],single:'castle'}];
// Keep legacy additions explicit so old saves receive only the missing HP.
const BLOODLINES_ADDITIONS=Object.freeze(['missionary','companion','sannahya','persChariot','sunJian','tigerCav','xianbei','caoCao','warChariot','heiGuang','mountedTreb','ironPagoda','jarl','kona','bolas','conq','boyar','wagon','huszar','batele','konnik','keshik','kipchak',
 'flamecamel','coust','ratha','rathaM','shrivamsha','camelscout','centurion','monaspa']);
B.outpost.rs=B.outpost.rs||[];
const TE={devotion:{n:'Devotion',cost:{f:100,g:200},t:40,age:2},faith:{n:'Faith',cost:{f:550,g:750},t:60,age:3,pre:'devotion'},heresy:{n:'Heresy',cost:{g:1000},t:60,age:2},redemption:{n:'Redemption',cost:{g:475},t:50,age:2},atonement:{n:'Atonement',cost:{g:325},t:40,age:2},sanctity:{n:'Sanctity',cost:{g:175},t:60,age:2,hpb:{mon:15,missionary:15,warpriest:15}},fervor:{n:'Fervor',cost:{g:140},t:50,age:2},blockPrinting:{n:'Block Printing',cost:{g:200},t:55,age:3},illumination:{n:'Illumination',cost:{g:120},t:65,age:3},theocracy:{n:'Theocracy',cost:{g:200},t:75,age:3},herbalMedicine:{n:'Herbal Medicine',cost:{g:200},t:35,age:2},
bombardTower:{n:'Bombard Tower',cost:{f:800,w:400},t:60,age:3,pre:'chem'},
eliteGenitour:{n:'Elite Genitour',cost:{f:500,w:450},t:60,age:3,hpb:{genitour:5},atkb:{genitour:1},trainingTime:23,sight:6},
imperialSkirmisher:{n:'Imperial Skirmisher',cost:{w:300,g:300},t:50,age:3,pre:'elsk',atkb:{skirm:1}},
arch:{n:'Architecture',cost:{f:300,w:200},t:70,age:3,pre:'mas',fx:t=>{
 for(const b of S.bs)if(b.t===t&&b.hp>0){
  scaleBuildingHealth(b,1.1);
 }
}},
hoardings:{n:'Hoardings',cost:{f:400,w:400},t:75,age:3,fx:t=>{
 for(const b of S.bs)if(b.t===t&&b.k==='castle'&&b.hp>0){
  b.mh+=HOARDINGS_HEALTH;b.hp+=HOARDINGS_HEALTH;
 }
}},murderHoles:{n:'Murder Holes',cost:{f:200,s:100},t:35,age:2},bodkin:{n:'Bodkin Arrow',cost:{f:200,g:100},t:35,age:2,pre:'atkR'},ballistics:{n:'Ballistics',cost:{w:300,g:175},t:60,age:2},siegeEngineers:{n:'Siege Engineers',cost:{f:500,w:600},t:45,age:3},loom:{n:'Loom (Villager HP +15)',cost:{g:50},t:25,age:0,hpb:{vil:15}},wheel:{n:'Wheelbarrow',cost:{f:175,w:50},t:75,age:1},handcart:{n:'Hand Cart',cost:{f:300,w:200},t:55,age:2,pre:'wheel'},gath:{n:'Gather Rate +25%',cost:{f:200,w:100},t:30,age:1},carry:{n:'Carry Capacity +5',cost:{f:150,w:100},t:30,age:1},forging:{n:'Forging (+1 melee attack)',cost:{f:150},t:50,age:1},ironCasting:{n:'Iron Casting (+1 melee attack)',cost:{f:220,g:120},t:75,age:2,pre:'forging'},blastFurnace:{n:'Blast Furnace (+2 melee attack)',cost:{f:275,g:225},t:100,age:3,pre:'ironCasting'},atkR:{n:'Fletching',cost:{f:100,g:50},t:30,age:1},armI:{n:'Scale Mail Armor (+1/+1 infantry)',cost:{f:100},t:40,age:1},armI2:{n:'Chain Mail Armor (+1/+1 infantry)',cost:{f:200,g:100},t:55,age:2,pre:'armI'},armI3:{n:'Plate Mail Armor (+1/+2 infantry)',cost:{f:300,g:150},t:70,age:3,pre:'armI2'},armR:{n:'Padded Archer Armor (+1/+1 ranged)',cost:{f:100},t:40,age:1},armR2:{n:'Leather Archer Armor (+1/+1 ranged)',cost:{f:150,g:150},t:55,age:2,pre:'armR'},armR3:{n:'Ring Archer Armor (+1/+2 ranged)',cost:{f:250,g:250},t:70,age:3,pre:'armR2'},armC:{n:'Scale Barding Armor (+1/+1 cavalry)',cost:{f:150},t:45,age:1},armC2:{n:'Chain Barding Armor (+1/+1 cavalry)',cost:{f:250,g:150},t:60,age:2,pre:'armC'},armC3:{n:'Plate Barding Armor (+1/+2 cavalry)',cost:{f:350,g:200},t:75,age:3,pre:'armC2'},fw:{n:'Fortified Wall',cost:{f:200,w:100},t:50,age:2},gtow:{n:'Guard Tower',cost:{f:100,w:250},t:30,age:2},keep:{n:'Keep',cost:{f:500,w:350},t:75,age:3,pre:'gtow'},
man:{n:'Man-at-Arms',cost:{f:100,g:40},t:40,age:1,hpb:{mil:5},atkb:{mil:2}},longs:{n:'Long Swordsman',cost:{f:150,g:65},t:40,age:2,pre:'man',hpb:{mil:15},atkb:{mil:3}},twohand:{n:'Two-Handed Swordsman',cost:{f:200,g:100},t:45,age:3,pre:'longs',hpb:{mil:5},atkb:{mil:3}},champ:{n:'Champion',cost:{f:650,g:350},t:70,age:3,pre:'twohand',hpb:{mil:5},atkb:{mil:2}},pike:{n:'Pikeman',cost:{f:160,g:90},t:35,age:2,hpb:{spear:10},atkb:{spear:1}},halb:{n:'Halberdier',cost:{f:300,g:600},t:50,age:3,pre:'pike',hpb:{spear:5},atkb:{spear:2}},xbow:{n:'Crossbowman',cost:{f:175,g:100},t:35,age:2,fx:t=>{
 const tech=S.tech[t]||{},oldMax=U.arc.hp+(tech.hpb?.arc||0),newMax=U.xbow.hp+(tech.hpb?.xbow||0);
 for(const u of S.us)if(u&&u.t===t&&u.k==='arc'&&u.hp>0){
  u.k='xbow';u.hp=Math.min(newMax,Math.max(1,u.hp+newMax-oldMax));
 }
 for(const b of S.bs)if(b&&b.t===t&&Array.isArray(b.q))for(const q of b.q)if(q?.k==='arc'){
  q.k='xbow';q.t=Math.min(q.t,U.xbow.t);
 }
}},
thumb:{n:'Thumb Ring',cost:{f:300,w:250},t:45,age:2,
 recipients:['fireArcher','xianbei','blackwood','guecha','bolas','arc','xbow','lbow','genoa','plumed','eled','rattan','composite','camelArcher','mgd','wagon','cavarch','kipchak','chuko','skirm','genitour','slinger','mountedXbow','ratha']},
parthianTactics:{n:'Parthian Tactics',cost:{f:200,g:250},t:65,age:3,
 recipients:['xianbei','genitour','camelArcher','mountedXbow','cavarch','eled','kipchak','mgd','ratha','wagon','arambai']},
arb:{n:'Arbalester',cost:{f:450,g:350},t:50,age:3,pre:'xbow',hpb:{xbow:5},atkb:{xbow:1}},elsk:{n:'Elite Skirmisher',cost:{w:230,g:130},t:50,age:2,hpb:{skirm:5},atkb:{skirm:1}},lcav:{n:'Light Cavalry',cost:{f:150,g:50},t:45,age:2,hpb:{scout:15},atkb:{scout:2}},cavl:{n:'Cavalier',cost:{f:300,g:300},t:80,age:3,hpb:{knight:20},atkb:{knight:2}},pala:{n:'Paladin',cost:{f:1300,g:750},t:170,age:3,pre:'cavl',hpb:{knight:40},atkb:{knight:2}},savar:{n:'Savar',cost:{f:1200,g:600},t:160,age:3,pre:'cavl',hpb:{knight:25},atkb:{knight:2}},huss:{n:'Hussar',cost:{f:500,g:600},t:50,age:3,pre:'lcav',hpb:{scout:15}},hcamel:{n:'Heavy Camel Rider',cost:{f:325,g:360},t:105,age:3,hpb:{camel:20},atkb:{camel:1}},onager:{n:'Onager',cost:{f:800,g:500},t:75,age:3,hpb:{mang:10},atkb:{mang:10}},siegeOnager:{n:'Siege Onager',cost:{f:1450,g:1000},t:150,age:3,pre:'onager',hpb:{mang:10},atkb:{mang:25}},cappedRam:{n:'Capped Ram',cost:{f:300},t:50,age:3,hpb:{ram:25},atkb:{ram:1}},siegeRam:{n:'Siege Ram',cost:{f:1000},t:75,age:3,pre:'cappedRam',hpb:{ram:70},atkb:{ram:1}},siegeup:{n:'Reinforced Siege Engines',cost:{w:300,g:200},t:45,age:3,atkb:{ram:8,mang:5,scor:3,treb:5,bomb:8},hpb:{ram:50,treb:15,bomb:20}},crane:{n:'Treadmill Crane',cost:{f:150,w:150},t:35,age:2},mas:{n:'Masonry',cost:{f:150,w:175},t:50,age:2},slit:{n:'Arrowslits',cost:{f:250,w:250},t:25,age:3},
axe:{n:'Double-bit Axe',cost:{f:100,w:50},t:25,age:0},saw:{n:'Bow Saw',cost:{f:150,w:100},t:35,age:1,pre:'axe'},twoManSaw:{n:'Two-Man Saw',cost:{f:300,w:200},t:100,age:3,pre:'saw'},gmine:{n:'Gold Mining',cost:{f:100,w:75},t:25,age:1},smine:{n:'Stone Mining',cost:{f:100,w:75},t:25,age:1},
 veinSurvey:{n:'Deep Vein Survey',cost:{f:160,w:110},t:55,age:2,pre:'gmine',miningResource:'g',gatherFactor:1.12},
 quarryHaulage:{n:'Quarry Haulage',cost:{f:125,w:140},t:45,age:2,pre:'smine',miningResource:'s',carryBonus:4},domestication:{n:'Domestication',cost:{f:50,w:100},t:20,age:1},pastoralism:{n:'Pastoralism',cost:{f:100,w:150},t:40,age:2,pre:'domestication'},transhumance:{n:'Transhumance',cost:{f:175,w:325},t:70,age:3,pre:'pastoralism'},coll:{n:'Horse Collar',cost:{f:75,w:75},t:25,age:0},plow:{n:'Heavy Plow',cost:{f:125,w:125},t:35,age:1,pre:'coll'},crop:{n:'Crop Rotation',cost:{f:300,w:200},t:50,age:3,pre:'plow'},atkR2:{n:'Bracer',cost:{f:300,g:200},t:40,age:3,pre:'bodkin'},navalAtk:{n:'Ship Weapons +3',cost:{w:250,g:200},t:40,age:2,atkb:{gal:3,fire:3,demo:3,turtle:3}},navalHull:{n:'Reinforced Hulls',cost:{w:200,g:150},t:40,age:2,hpb:{fish:20,gal:35,fire:35,demo:20,cgal:35,trn:30,cog:25,turtle:35}},heavyScorp:{n:'Heavy Scorpion',cost:{f:800,w:900},t:50,age:3,hpb:{scor:10},atkb:{scor:4}},galleon:{n:'Galleon',cost:{w:400,g:315},t:65,age:3,hpb:{gal:30},atkb:{gal:2}},fastFire:{n:'Fast Fire Ship',cost:{f:280,g:250},t:50,age:3,hpb:{fire:20},atkb:{fire:1}},eliteCgal:{n:'Elite Cannon Galleon',cost:{w:525,g:500},t:30,age:3,pre:'chem',hpb:{cgal:30},atkb:{cgal:10}},blood:{n:'Bloodlines',cost:{f:150,g:100},t:50,age:1,hpb:{...Object.fromEntries(BLOODLINES_ADDITIONS.map(k=>[k,20])),scout:20,steppe:20,winged:20,knight:20,camel:20,mamel:20,cata:20,ele:20,mgd:20,tarkan:20,camelArcher:20,genitour:20,eled:20,cavarch:20,mountedXbow:20,arambai:20,ballistaEle:20,leitis:20}},chem:{n:'Chemistry',cost:{f:300,g:200},t:100,age:3,atkb:{xianbei:1,blackwood:1,guecha:1,bolas:1,rocketCart:1,genitour:1,mountedXbow:1,hcan:1,bomb:1,houfnice:1,orgun:1,rattan:1,gal:1,fire:1,demo:1,cgal:1,arambai:1,ballistaEle:1,longship:1,thirisadai:1}},cons:{n:'Conscription',cost:{f:150,g:150},t:60,age:3},husb:{n:'Husbandry',cost:{f:150},t:40,age:2},squires:{n:'Squires (Infantry Speed +10%)',cost:{f:100},t:40,age:2},gambesons:{n:'Gambesons',recipients:['mil','varangian','fireLancer'],cost:{f:50,g:100},t:25,age:2},arson:{n:'Arson (Infantry +2 vs Buildings)',cost:{f:75,g:25},t:25,age:1},
eliteFireLancer:{n:'Elite Fire Lancer',cost:{f:750,g:400},t:50,age:3,hpb:{fireLancer:20},atkb:{fireLancer:1},armor:{m:1,p:1},sight:6,trainingTime:25,chargeDamage:4,chargeRange:5,chargeTargets:3},
heavyRocketCart:{n:'Heavy Rocket Cart',cost:{w:800,g:600},t:75,age:3,hpb:{rocketCart:20},range:1,armor:{p:2},sight:10,projectiles:10,cd:5.35,spl:1.25},
eliteVarangian:{n:'Elite Varangian Guard',cost:{f:750,g:475},t:30,age:3,hpb:{varangian:10},atkb:{varangian:4},armor:{p:1},sight:6},
eliteIbirapema:{n:'Elite Ibirapema Warrior',cost:{f:1000,g:600},t:60,age:3,hpb:{ibirapema:10},atkb:{ibirapema:3}},
eliteTempleGuard:{n:'Elite Temple Guard',cost:{f:500,g:650},t:60,age:3,hpb:{templeGuard:15},atkb:{templeGuard:3},armor:{m:1,p:1},sight:6,trainingTime:24},
eliteBolas:{n:'Elite Bolas Rider',cost:{f:800,g:500},t:45,age:3,hpb:{bolas:10},atkb:{bolas:1},armor:{p:1},rangeBonus:{bolas:1},speed:1.5,accuracy:.95,trainingTime:28},
champiRunner:{n:'Champi Runner',cost:{f:90,g:60},t:40,age:1,hpb:{champi:5},atkb:{champi:2}},
champiWarrior:{n:'Champi Warrior',cost:{f:150,g:175},t:50,age:2,pre:'champiRunner',hpb:{champi:15},atkb:{champi:4}},
eliteChampi:{n:'Elite Champi Warrior',cost:{f:650,g:450},t:50,age:3,pre:'champiWarrior',hpb:{champi:10},atkb:{champi:2}},
eagleWarrior:{n:'Eagle Warrior',cost:{f:200,g:200},t:50,age:2,fx:team=>{
 for(const unit of S.us)if(unit.t===team&&unit.k==='eagleScout'&&unit.hp>0){
  const old=unitMaxHealth('eagleScout',team),now=unitMaxHealth('eagle',team);
  unit.k='eagle';unit.hp=Math.min(now,Math.max(1,unit.hp+now-old));
 }
 // A paid queue keeps its original quote and remaining work.
 for(const site of S.bs)if(site.t===team)for(const order of site.q||[])
  if(order.k==='eagleScout')order.k='eagle';
}},
eliteEagle:{n:'Elite Eagle Warrior',cost:{f:800,g:500},t:50,age:3,pre:'eagleWarrior',hpb:{eagle:5},atkb:{eagle:2}},
imperialCamel:{n:'Imperial Camel Rider',cost:{f:1000,g:500},t:125,age:3,pre:'hcamel',hpb:{camel:20},atkb:{camel:1}},
heavyMountedXbow:{n:'Heavy Mounted Crossbowman',cost:{f:1000,g:650},t:50,age:3,hpb:{mountedXbow:10},atkb:{mountedXbow:1},trainingTime:30,civilizations:[0,1,5,6,14,34,35,48,49,50]},
cranequins:{n:'Cranequins',cost:{f:300,g:200},t:70,age:3,rangeBonus:{mountedXbow:1},infantryBonus:2,civilizations:[0,1,34,48,49,50]},
heavyCavArch:{n:'Heavy Cavalry Archer',cost:{f:900,g:500},t:50,age:3,hpb:{cavarch:10},atkb:{cavarch:1}},
townWatch:{n:'Town Watch',cost:{f:75},t:25,age:1},
townPatrol:{n:'Town Patrol',cost:{f:300,g:100},t:40,age:2,pre:'townWatch'},
sappers:{n:'Sappers',cost:{f:400,w:200},t:10,age:3},
spies:{n:'Spies',cost:{g:200},t:1,age:3},
treason:{n:'Treason',cost:{g:400},t:1,age:3},
coinage:{n:'Coinage',cost:{f:200,g:100},t:70,age:2},
banking:{n:'Banking',cost:{f:300,g:200},t:70,age:3,pre:'coinage'},
siphons:{n:'Siphons',cost:{f:100,g:175},t:45,age:2},
incendiaries:{n:'Incendiaries',cost:{f:200,g:325},t:50,age:3,pre:'siphons'},
shipwright:{n:'Shipwright',cost:{f:1000,g:300},t:60,age:3},
careening:{n:'Careening',cost:{f:100,g:200},t:50,age:2},
dryDock:{n:'Dry Dock',cost:{f:200,g:400},t:60,age:3,pre:'careening'},
heatedShot:{n:'Heated Shot',cost:{f:350,g:100},t:30,age:2},
caravan:{n:'Caravan',cost:{f:200,g:200},t:40,age:2},
guilds:{n:'Guilds',cost:{f:300,g:200},t:50,age:3},
fishingLines:{n:'Fishing Lines',cost:{f:50,w:100},t:20,age:1},
gillnets:{n:'Gillnets',cost:{f:100,w:125},t:30,age:2,pre:'fishingLines'},
demolitionShip:{n:'Demolition Ship',cost:{w:25,g:75},t:20,age:2,fx:team=>upgradeBurmeseDemolition(team)},
heavyDemolition:{n:'Heavy Demolition Ship',cost:{w:250,g:300},t:50,age:3,pre:'demolitionShip',fx:team=>upgradeBurmeseDemolition(team)},
clinkerConstruction:{n:'Clinker Construction',cost:{f:150,w:100},t:50,age:2},
carvelHull:{n:'Carvel Hull',cost:{f:350,w:200},t:60,age:3,pre:'clinkerConstruction'},
warHulk:{n:'Medium Warships',cost:{w:150,g:100},t:50,age:2,hpb:{hulk:25},fx:t=>upgradeBurmeseWarships(t)},
carrack:{n:'Heavy Warships',cost:{w:400,g:315},t:65,age:3,pre:'warHulk',hpb:{hulk:25},fx:t=>upgradeBurmeseWarships(t)},
eliteLongship:{n:'Elite Longship',cost:{f:750,g:475},t:60,age:3,hpb:{longship:5},atkb:{longship:2}},
eliteTurtle:{n:'Elite Turtle Ship',cost:{f:1000,g:500},t:65,age:3,hpb:{turtle:75},atkb:{turtle:2}},
eliteCaravel:{n:'Elite Caravel',cost:{f:700,g:525},t:60,age:3,hpb:{caravel:20},atkb:{caravel:3}},
eliteSteppe:{n:'Elite Steppe Lancer',cost:{f:900,g:550},t:55,age:3,
 hpb:{steppe:15},atkb:{steppe:3},armor:{p:1},trainingTime:20},
eliteShrivamsha:{n:'Elite Shrivamsha Rider',cost:{f:850,g:500},t:50,age:3,
 hpb:{shrivamsha:15},atkb:{shrivamsha:3},reload:1.9,sight:6,dodgeCapacity:7},
heavyHeiGuang:{n:'Heavy Hei Guang Cavalry',cost:{f:350,g:250},t:70,age:3,hpb:{heiGuang:30},atkb:{heiGuang:1}},heavyBatele:{n:'Elite Battle Elephant',cost:{f:1100,g:700},t:100,age:3,hpb:{batele:50},atkb:{batele:2}}};


/* Regional Imperial upgrade for the existing Light Cavalry line. */
TE.wingedHussar={n:'Winged Hussar',cost:{f:600,g:800},t:60,age:3,pre:'lcav',fx:team=>{
 const healthBonus=S.tech[team].hpb||{};
 const addedHealth=U.winged.hp+(healthBonus.winged||0)-U.scout.hp-(healthBonus.scout||0);
 for(const unit of S.us)if(unit.t===team&&unit.k==='scout'&&unit.hp>0){
  unit.k='winged';
  unit.hp=Math.max(1,unit.hp+addedHealth);
 }
 for(const building of S.bs)if(building.t===team&&building.k==='stable'&&building.hp>0)
  for(const order of building.q)if(order.k==='scout')order.k='winged';
}};

/* Houfnice research shares the Siege Workshop research pipeline. Existing
 * units and waiting production transform once at research completion. */
TE.houfniceUpgrade={n:'Houfnice Upgrade',cost:{f:900,g:800},t:65,age:3,pre:'chem',fx:t=>{
 if(S.civ?.[t]!==36)return;
 for(const u of S.us)if(u.t===t&&u.k==='bomb'&&u.hp>0){
  // Change the rank, not the entity: retain missing health and orders.
  const previous=unitMaxHealth(u.k,t),next=unitMaxHealth('houfnice',t);
  u.k='houfnice';u.hp=Math.min(next,Math.max(1,u.hp+next-previous));
 }
 for(const b of S.bs)if(b.t===t&&Array.isArray(b.q))for(const q of b.q)if(q?.k==='bomb'){
  q.k='houfnice';q.t=Math.min(q.t,U.houfnice.t);
 }
}};

/* Legionary is a Roman-only researched replacement for the two-handed line. */
TE.legionaryUpgrade={n:'Legionary Upgrade',cost:{f:800,g:400},t:100,age:3,pre:'longs',
 fx:t=>{
  if(S.civ?.[t]!==40)return;
  const old=unitMaxHealth('mil',t),updated=unitMaxHealth('legionary',t);
  for(const u of S.us)if(u?.t===t&&u.k==='mil'&&u.hp>0){
   u.k='legionary';u.hp=Math.min(updated,Math.max(1,u.hp+updated-old));
  }
  for(const b of S.bs)if(b?.t===t&&Array.isArray(b.q))for(const q of b.q)if(q?.k==='mil'){
   q.k='legionary';
  }
 }};
