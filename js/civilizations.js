/* Crown & Kingdoms — shared civilization roster and unique technologies.
 * Ordered IDs remain stable for current-build network/selection. Civilization
 * entries may register multiple unique technologies; restrictions stay in kingdom.js. */
'use strict';
const CIV=[{n:'Franks',uu:'axe',teamEconomic:{knightSight:2},d:'Mounted units gain 20% HP from Feudal Age. Foragers work 15% faster. Mill upgrades are free. Castles cost 15% less in Castle Age and 25% less in Imperial. Allied Knights gain 2 sight.',fx:t=>{},ut:{k:'ut0',n:'Chivalry',cost:{w:600,g:500},t:40,age:3,fx:t=>{}},ut2:{k:'ordonnanceCompanies',n:'Ordonnance Companies',cost:{f:400,g:250},t:40,age:2,goldDiscount:.4,fx:t=>{S.tech[t].ordonnanceCompanies=1}},elite:{k:'eliteAxeman',n:'Elite Throwing Axeman',range:1,cost:{f:950,g:750},t:55,age:3,hpb:{axe:10},atkb:{axe:1},armor:{p:1},bonus:{infantry:2}}},
{n:'Britons',teamWork:{rng:1.1},uu:'lbow',d:'Foot archers +1/+2 range in Castle/Imperial. Shepherds +25%. Town Centres cost half wood from Castle Age.',fx:t=>{},ut:{k:'ut1',n:'Yeomen',cost:{w:750,g:450},t:60,age:2,fx:t=>{}},ut2:{k:'ut1p',n:'Warwolf',cost:{w:800,g:400},t:40,age:3,blast:.5,fx:t=>{}},elite:{k:'eliteLongbowman',n:'Elite Longbowman',cost:{f:850,g:850},t:60,age:3,hpb:{lbow:5},atkb:{lbow:1},armor:{p:1},range:1}},
{n:'Mongols',uu:'mgd',teamEconomic:{scoutSight:2},d:'Hunters work 40% faster. Mounted archers fire 25% faster. Scouts and Steppe Lancers gain 20% HP in Castle Age and 30% in Imperial. Team Scouts gain 2 sight.',fx:t=>{},ut:{k:'ut2',n:'Nomads',cost:{w:300,g:150},t:40,age:2,fx:t=>{}},ut2:{k:'ut2p',n:'Drill',cost:{w:500,g:450},t:60,age:3,fx:t=>{S.tech[t].drill=1}},baseBonus:{siege:3},elite:{k:'eliteMangudai',n:'Elite Mangudai',cost:{f:1100,g:675},t:50,age:3,atkb:{mgd:2},armor:{m:1},bonus:{siege:2}}},
{n:'Byzantines',uu:'cata',teamEconomic:{monkHealing:2},d:'Buildings gain 10% HP per age, starting in Founding Age. Spearmen, Skirmishers and Camels cost 25% less. Imperial Age costs a third less. Town Watch and Town Patrol are free. Fire Ships and Dromons attack 25% faster. Allied Monks heal twice as fast.',fx:t=>{S.tech[t].bz=1},ut:{k:'ut3',n:'Greek Fire',cost:{f:250,g:300},t:40,age:2,fx:t=>{S.tech[t].gf=1}},ut2:{k:'ut3p',n:'Logistica',cost:{f:800,g:600},t:50,age:3,fx:t=>{S.tech[t].logistica=1}},elite:{k:'eliteCataphract',n:'Elite Cataphract',cost:{f:1200,g:800},t:50,age:3,hpb:{cata:40},atkb:{cata:3},bonus:{infantry:5},cavalryArmor:4}},
{n:'Persians',uu:'ele',d:'Start with 50 extra food and 50 extra wood. Town Centres and Docks have double HP and work 5%, 10%, 15% and 20% faster by age. War Elephants gain +30 attack against buildings. Team Knights gain +2 attack against archers.',fx:t=>{S.res[t].f+=50;S.res[t].w+=50},ut:{k:'ut4',n:'Kamandaran',cost:{f:400,g:300},t:40,age:2,fx:t=>{}},ut2:{k:'ut4p',n:'Citadels',cost:{w:600,g:300},t:50,age:3,fx:t=>{S.tech[t].citadels=1}},elite:{k:'eliteWarElephant',n:'Elite War Elephant',cost:{f:1350,g:800},t:75,age:3,hpb:{ele:150},atkb:{ele:5},armor:{m:0,p:1}}},
{n:'Teutons',uu:'tk',d:'Infantry and cavalry gain melee armour in Castle and Imperial Ages. Farms cost 40% less. Free Murder Holes and Herbal Medicine. Monks heal at double range. Team units resist conversion.',fx:t=>{},ut:{k:'ut5',n:'Crenellations',cost:{f:600,s:400},t:60,age:3,fx:t=>{S.tech[t].crenellations=1}},ut2:{k:'ut5p',n:'Ironclad',cost:{w:400,g:350},t:60,age:2,fx:t=>{S.tech[t].ironclad=1}},elite:{k:'eliteTeutonicKnight',n:'Elite Teutonic Knight',cost:{f:950,g:500},t:50,age:3,hpb:{tk:20},atkb:{tk:3},armor:{m:1,p:0}}},
{n:'Celts',teamWork:{siege:1.2},uu:'woad',d:'Infantry move 5%, 10%, 15% and 20% faster by age. Woodcutters work 15% faster. Owned livestock cannot be stolen within Celtic unit sight. Siege weapons attack 25% faster. Furor Celtica adds 40% maximum siege health after research. Team Siege Workshops work 20% faster.',fx:t=>{S.tech[t].wd=1},ut:{k:'ut6',n:'Furor Celtica',cost:{f:750,g:450},t:50,age:3,hpb:Object.fromEntries(CELTIC_SIEGE_KINDS.map(k=>[k,Math.round(U[k].hp*.4)]))},ut2:{k:'ut6p',n:'Stronghold',cost:{f:250,g:200},t:30,age:2,fx:t=>{S.tech[t].stronghold=1}},elite:{k:'eliteWoadRaider',n:'Elite Woad Raider',cost:{f:1000,g:800},t:50,age:3,hpb:{woad:20},atkb:{woad:4},armor:{p:1}}},
{n:'Vikings',uu:'bers',teamEconomic:{dockCost:.85},d:'Infantry gain 10%, 15% and 20% HP from Feudal Age onward. Free Wheelbarrow and Hand Cart. Cheaper warships. Team Docks cost 15% less.',fx:t=>{},ut:{k:'ut7',n:'Chieftains',cost:{f:600,g:450},t:40,age:2,fx:t=>{}},ut2:{k:'ut7p',n:'Bogsveigar',cost:{f:650,g:500},t:40,age:3,fx:t=>{S.tech[t].bogsveigar=1}},elite:{k:'eliteBerserk',n:'Elite Berserk',cost:{f:1075,g:475},t:45,age:3,hpb:{bers:15},atkb:{bers:4},armor:{m:1,p:1}}},
{n:'Saracens',uu:'mamel',teamEconomic:{footArcherBuildingAttack:2},d:'Camel units +25% HP, +100 gold; Markets cost 75 wood and charge a 5% fee; team foot archers and Skirmishers +2 attack vs buildings; Galley line attacks 25% faster; Transports have double HP and +20 capacity',fx:t=>{S.res[t].g+=100},ut:{k:'bimaristan',n:'Bimaristan',cost:{w:300,g:200},t:50,age:2,healingAura:{radius:5,hpPerSecond:1.25}},ut2:{k:'ut8p',n:'Counterweights',cost:{f:650,g:500},t:50,age:3,fx:t=>{S.tech[t].counterweights=1}},elite:{k:'eliteMameluke',n:'Elite Mameluke',cost:{f:600,g:500},t:50,age:3,hpb:{mamel:15},atkb:{mamel:3},armor:{p:1}}},
{n:'Turks',uu:'jan',teamEconomic:{gunpowderTraining:1.25},d:'Gold miners work 25% faster; Scout line +1 pierce armour and free upgrades; free Chemistry; gunpowder units +25% HP and faster team training',fx:t=>{for(const kind of GUNPOWDER_UNITS)hpbF(t,kind,Math.round(U[kind].hp*.25))},ut:{k:'ut9',n:'Sipahi',cost:{f:350,g:150},t:60,age:2,hpb:{cavarch:20,mgd:20,wagon:20,eled:20,kipchak:20,ratha:20,rathaM:20}},ut2:{k:'ut9p',n:'Artillery',cost:{f:600,g:650},t:40,age:3,rangeBonus:{bomb:2,cgal:2,bta:2}},elite:{k:'eliteJanissary',n:'Elite Janissary',cost:{f:850,g:750},t:55,age:3,hpb:{jan:5},atkb:{jan:5},armor:{m:1},range:1,accuracy:.65,attackDelay:0}},
{n:'Chinese',uu:'chuko',teamEconomic:{farmFood:1.1},d:'Standard games start with 3 extra Villagers, 200 less food and 50 less wood. Town Centres add 15 population space and 7 sight. Research costs 5%, 10% and 15% less from Feudal Age. Team farms hold 10% more food. Imperial Heavy Warships upgrades Fire Ships to Dragon Ships.',fx:t=>{},ut:{k:'ut10',n:'Great Wall',cost:{f:300,w:300,s:200},t:60,age:2,fx:t=>{
 for(const x of S.bs)if(x.t===t&&x.hp>0&&greatWallApplies(t,x.k))refreshGreatWallHealth(x);
}},ut2:{k:'ut10p',n:'Rocketry',cost:{w:600,g:600},t:60,age:3,fx:t=>{S.tech[t].rocketry=1}},elite:{k:'eliteChuKoNu',n:'Elite Chu Ko Nu',cost:{f:760,g:760},t:50,age:3,hpb:{chuko:5},atkb:{chuko:2}}},
{n:'Japanese',uu:'saml',teamEconomic:{galleySight:4},d:'Infantry attack 33% faster from Feudal Age. Mills and resource camps cost half wood. Cavalry Archers gain +2 against archers. Fishing Ships have double HP and work 5%, 10%, 15% and 20% faster by age. Team Galleys gain 4 sight.',fx:t=>hpbF(t,'fish',BURMESE_FISHING_SHIP.hp),ut:{k:'ut11',n:'Yasama',cost:{f:300,w:200,g:150},t:50,age:2,fx:t=>{S.tech[t].ys=1}},ut2:{k:'ut11p',n:'Kataparuto',cost:{w:550,g:300},t:60,age:3,fx:t=>{S.tech[t].kataparuto=1}},elite:{k:'eliteSamurai',n:'Elite Samurai',cost:{f:950,g:875},t:60,age:3,hpb:{saml:20},atkb:{saml:3},armor:{m:1,p:1}}},
{n:'Khmer',uu:'ballistaEle',d:'Buildings have no building prerequisites and ages need no prerequisite buildings. Farms stockpile directly at 95% work rate. Battle Elephants move 10% faster. Team Scorpions gain +1 range. Houses shelter Villagers and Kings.',fx:t=>{},ut:{k:'ut12',n:'Tusk Swords',cost:{w:300,g:450},t:40,age:2,fx:t=>atkbF(t,'batele',3)},ut2:{k:'ut12p',n:'Double Crossbow',cost:{f:700,g:400},t:40,age:3,fx:t=>{S.tech[t].doubleCrossbow=1}},elite:{k:'eliteBallistaElephant',n:'Elite Ballista Elephant',cost:{f:1000,g:500},t:70,age:3,hpb:{ballistaEle:30},atkb:{ballistaEle:1},bonus:{building:1},armor:{m:0,p:0}}},
{n:'Hindustanis',uu:'ghulam',teamEconomic:{lightCavalryBuildingAttack:2},d:'Villagers cost 46, 44, 41 and 39 food by age. Camels attack 20% faster. Gunpowder units gain 1 melee and pierce armour. Team Scouts and Camels gain +2 attack against standard buildings.',fx:t=>{},ut:{k:'ut13',n:'Shatagni',cost:{f:500,g:650},t:40,age:3,rangeBonus:{hcan:2}},ut2:{k:'ut13p',n:'Grand Trunk Road',cost:{f:250,w:200},t:40,age:2,fx:t=>{}},elite:{k:'eliteGhulam',n:'Elite Ghulam',cost:{f:950,g:575},t:45,age:3,hpb:{ghulam:10},atkb:{ghulam:2},armor:{p:3},speedBonus:.05,bonus:{archer:1}}},
{n:'Spanish',teamEconomic:{tradeGold:1.25},uu:'conq',d:'Missionaries recruit at Monasteries, can convert, heal and carry relics. Inquisition adds conversion range for Missionaries. Builders work 30% faster, or 20% on Wonders. Blacksmith research costs no gold. Each technology or age completed grants 20 gold. Gunpowder troops fire 18% faster. Paid Ballistics lets Cannon Galleons lead moving targets. Team trade earns 25% more gold.',fx:t=>{},ut:{k:'ut14',n:'Supremacy',cost:{f:400,g:250},t:60,age:3,hpb:{vil:40},atkb:{vil:6},armor:{m:2,p:2}},ut2:{k:'ut14p',n:'Inquisition',cost:{f:100,g:300},t:40,age:2,fx:t=>{S.tech[t].inquisition=1}},elite:{k:'eliteConquistador',n:'Elite Conquistador',cost:{f:900,g:600},t:60,age:3,hpb:{conq:15},atkb:{conq:3},armor:{p:1},sight:9,accuracy:.7,trainingTime:24}},
{n:'Italians',uu:'genoa',d:'Age advances and Fishing Ships cost 15% less. Dock and University research costs 25% less. Gunpowder units cost 20% less. Foot archers and Condottieri gain 1 melee and pierce armour. Allied Barracks train Condottieri.',fx:t=>{},ut:{k:'ut15',n:'Silk Road',cost:{f:250,g:250},t:50,age:2,fx:t=>{}},ut2:{k:'ut15p',n:'Pirotechnia',cost:{f:650,g:500},t:50,age:3,fx:t=>{S.tech[t].pirotechnia=1}},elite:{k:'eliteGenoeseCrossbowman',n:'Elite Genoese Crossbowman',cost:{f:900,g:750},t:45,age:3,hpb:{genoa:5},atkb:{genoa:2},armor:{p:1}}},
{n:'Slavs',uu:'boyar',teamEconomic:{militaryPopulation:5},d:'Farmers work 15% faster. Monks move 20% faster. Free Arson in Feudal Age and free Gambesons in Castle Age. Siege Workshop units cost 15% less. Team Barracks, Archery Ranges, Stables and Siege Workshops add 5 population space each.',fx:t=>{S.tech[t].fa=1},ut:{k:'ut16',n:'Detinets',cost:{w:400,g:200},t:40,age:2,fx:t=>{}},ut2:{k:'ut16p',n:'Druzhina',cost:{f:900,g:500},t:60,age:3,fx:t=>{S.tech[t].druzhina=1}},elite:{k:'eliteBoyar',n:'Elite Boyar',cost:{f:1000,g:600},t:50,age:3,hpb:{boyar:20},atkb:{boyar:3},armor:{m:2}}},
{n:'Huns',teamWork:{stable:1.2},uu:'tarkan',d:'Start with 20 population room; Camp Outposts cost 35 wood and add 8 room instead of Houses; cavalry +10 HP, +100 food; Cavalry Archers cost 20% less gold in Castle and 25% less in Imperial. Trebuchets have 50% accuracy against units. Allied Stables work 20% faster.',fx:t=>{hpbF(t,'scout',10);hpbF(t,'knight',10);hpbF(t,'camel',10);S.res[t].f+=100},ut:{k:'ut17',n:'Marauders',cost:{w:300,g:200},t:40,age:2,fx:t=>{}},ut2:{k:'ut17p',n:'Atheism',cost:{f:500,w:300},t:60,age:3,fx:t=>{S.tech[t].atheism=1}},elite:{k:'eliteTarkan',n:'Elite Tarkan',cost:{f:1000,g:500},t:40,age:3,hpb:{tarkan:50},atkb:{tarkan:3},armor:{p:1},sight:7,bonus:{building:2}}},
{n:'Goths',teamWork:{bar:1.2},uu:'huskarl',d:'Infantry cost 15%, 20%, 25% and 30% less by age and gain +1, +2 and +3 against buildings from Feudal. Hunters carry 15 more food and wild game lasts 20% longer. Loom is instant. Imperial Age adds 10 population room within the match limit. Allied Barracks work 20% faster.',fx:t=>{},ut:{k:'ut18',n:'Anarchy',cost:{f:450,g:250},t:40,age:2,fx:t=>{S.tech[t].anarchy=1}},ut2:{k:'ut18p',n:'Perfusion',cost:{w:400,g:600},t:40,age:3,fx:t=>{S.tech[t].perfusion=1}},baseBonus:{archer:6},elite:{k:'eliteHuskarl',n:'Elite Huskarl',cost:{f:1200,g:550},t:40,age:3,hpb:{huskarl:10},atkb:{huskarl:2},armor:{p:2},bonus:{archer:4,building:2}}},
{n:'Aztecs',teamEconomic:{relicGold:4/3},uu:'jaguar',d:'Start with an Eagle Scout and 50 extra gold. Villagers carry 3 more resources. Military units train 15% faster. Each Monastery technology adds 5 HP to Monks. Team relics produce one third more gold.',fx:t=>{S.res[t].g+=50},ut:{k:'ut19',n:'Garland Wars',cost:{f:450,g:750},t:60,age:3,fx:t=>{S.tech[t].garlandWars=1}},ut2:{k:'ut19p',n:'Atlatl',cost:{f:400,g:350},t:40,age:2,fx:t=>{S.tech[t].atlatl=1}},elite:{k:'eliteJaguarWarrior',n:'Elite Jaguar Warrior',cost:{f:1000,g:500},t:45,age:3,hpb:{jaguar:15},atkb:{jaguar:2},bonus:{infantry:2}}},
{n:'Mayans',uu:'plumed',teamEconomic:{wallCost:.5},d:'Standard starts add an Eagle Scout and one Villager, deducting 50 food. Resources last 15% longer. Foot archers cost 10%, 20% and 30% less from Feudal. Allied walls cost half price.',fx:t=>{},ut:{k:'ut20',n:'Hulche Javelins',cost:{f:300,g:300},t:50,age:2,fx:t=>{}},ut2:{k:'ut20p',n:'El Dorado',cost:{f:750,g:450},t:70,age:3,fx:t=>{hpbF(t,'eagle',40);hpbF(t,'eagleScout',40);for(const u of S.us)if(u.t===t&&['eagle','eagleScout'].includes(u.k)&&u.hp>0)u.hp+=40}},elite:{k:'elitePlumedArcher',n:'Elite Plumed Archer',cost:{f:700,g:1000},t:50,age:3,hpb:{plumed:15},atkb:{plumed:1},armor:{p:1}}},
{n:'Incas',uu:'kamayuk',teamEconomic:{startingHerdables:1},d:'Houses and Settlements support 10 population. Settlements replace resource camps and Mills. Champi replace Eagles and Militia, start as a scout and construct Outposts. Buildings cost 15% less stone. Military food costs fall by 15%, 20%, 25% and 30% by age. Villagers gain infantry Blacksmith upgrades from Castle Age. Teams start with an extra herdable.',fx:t=>{},ut:{k:'ut21',n:'Andean Sling',cost:{f:200,g:300},t:40,age:2,minimumRangeReduction:{skirm:1,slinger:1},atkb:{slinger:1}},ut2:{k:'ut21p',n:'Fabric Shields',cost:{f:600,g:600},t:60,age:3,fx:t=>{S.tech[t].fabricShields=1}},elite:{k:'eliteKamayuk',n:'Elite Kamayuk',cost:{f:900,g:500},t:40,age:3,hpb:{kamayuk:15},atkb:{kamayuk:2},armor:{m:1}}},
{n:'Ethiopians',uu:'shotel',teamEconomic:{outpostSight:3,freeOutpostStone:true},d:'Each age advance grants 100 food and 100 gold. Archers fire 18% faster. Pikeman is free in Castle Age. Allied Outposts cost no stone and gain 3 sight.',fx:t=>{},ut:{k:'ut22',n:'Royal Heirs',cost:{f:300,g:300},t:50,age:2,mountedDamageReduction:{shotel:3,camel:3,mamel:3,camelscout:3,flamecamel:3}},ut2:{k:'ut22p',n:'Torsion Engines',cost:{f:1000,g:600},t:60,age:3,fx:t=>{S.tech[t].torsionEngines=1}},elite:{k:'eliteShotelWarrior',n:'Elite Shotel Warrior',cost:{f:1200,g:550},t:40,age:3,hpb:{shotel:10},atkb:{shotel:2},armor:{p:1}}},
{n:'Malians',teamWork:{univ:1.8},uu:'gbeto',d:'Buildings except Farms cost 15% less wood. Villagers deliver 10% extra gold. Barracks troops gain 1, 2 and 3 pierce armour from Feudal. Allied Universities work 80% faster.',fx:t=>{},ut:{k:'ut23',n:'Tigui',cost:{f:200,w:300},t:50,age:2,fx:t=>{}},ut2:{k:'ut23p',n:'Farimba',cost:{f:650,g:400},t:60,age:3,fx:t=>{S.tech[t].farimba=1}},elite:{k:'eliteGbeto',n:'Elite Gbeto',cost:{f:900,g:600},t:40,age:3,hpb:{gbeto:10},atkb:{gbeto:3},armor:{p:1}}},
{n:'Koreans',uu:'wagon',fortificationEconomy:{woodFactor:.8,stoneWorkRate:1.12},teamEconomic:{watchTowerMinimumRangeReduction:.25,villagerSight:3},d:'Walls and gates +80% HP, Rams and Mangonels +20 HP; stone mining +12%; towers and outposts cost 20% less wood; allied Watch Towers have a smaller blind zone. Allied Villagers gain 3 sight. Infantry and archers cost half wood, warships 20% less wood. Free archer armour and tower upgrades.',fx:t=>{S.tech[t].fw=1;hpbF(t,'mang',20);hpbF(t,'ram',20)},ut:{k:'ut24',n:'Shinkichon',cost:{f:1100,g:800},t:60,age:3,fx:t=>{S.tech[t].shinkichon=1}},ut2:{k:'ut24p',n:'Eupseong',cost:{f:300,w:300},t:40,age:2,fx:t=>{S.tech[t].eupseong=1}},elite:{k:'eliteWarWagon',n:'Elite War Wagon',cost:{w:1000,g:800},t:75,age:3,hpb:{wagon:50},armor:{p:2},range:1,sight:8}},
{n:'Magyars',uu:'huszar',teamEconomic:{mountedArcherTraining:1.25},d:'Scout Cavalry costs 15% less food. Melee attack upgrades are free from Feudal. Allied mounted archers train 25% faster.',fx:t=>{},ut:{k:'ut25',n:'Corvinian Army',cost:{f:200,g:300},t:40,age:2,fx:t=>{}},ut2:{k:'ut25p',n:'Recurve Bow',cost:{w:600,g:400},t:40,age:3,fx:t=>{S.tech[t].recurveBow=1}},elite:{k:'eliteMagyarHuszar',n:'Elite Magyar Huszar',cost:{f:800,g:600},t:40,age:3,hpb:{huszar:15},atkb:{huszar:3},armor:{m:1}}},
{n:'Portuguese',teamResearch:1.25,uu:'orgun',d:'Berry gatherers generate 33 wood per 100 food. Units cost 20% less gold. Ships gain 10%, 15% and 20% HP from Feudal. Feitorias generate resources in Imperial. Allied technologies research 25% faster, excluding age advances.',
fx:t=>applyPortugueseShipHitPoints(t,0),ut:{k:'ut26',n:'Circumnavigation',cost:{f:250,w:150},t:40,age:2,fx:t=>{S.tech[t].circumnavigation=1}},
ut2:{k:'ut26p',n:'Arquebus',cost:{f:700,g:400},t:40,age:3,
 projectileSpeedBonus:{hcan:.5,orgun:.5,bomb:.2,cgal:.5,bta:.2}},
elite:{k:'eliteOrganGun',n:'Elite Organ Gun',cost:{f:1200,g:500},t:45,age:3,trainingTime:21,hpb:{orgun:20},atkb:{orgun:2},armor:{p:2}}},
{n:'Burmese',teamStartingRelics:true,uu:'arambai',d:'Free lumber upgrades by age. Monastery research costs half. Infantry gain 1, 2 and 3 attack from Feudal. Battle Elephants gain 1 melee and pierce armour. Allies see starting relic locations on the minimap.',fx:t=>{grantBurmeseLumberResearch(t)},
ut:{k:'ut27',n:'Manipur Cavalry',cost:{f:300,g:300},t:40,age:2,fx:t=>{S.tech[t].manipurCavalry=1}},
ut2:{k:'ut27p',n:'Howdah',cost:{f:400,w:300},t:40,age:3,fx:t=>{S.tech[t].howdah=1}},
elite:{k:'eliteArambai',n:'Elite Arambai',cost:{f:1000,g:750},t:65,age:3,hpb:{arambai:5},atkb:{arambai:2},armor:{p:1},accuracy:.3}},
{n:'Vietnamese',uu:'rattan',d:'Enemy starting Town Centres appear on the minimap. Foot archers and Skirmishers gain 20% HP. Economic upgrades take half the time and cost no wood. Free Imperial Conscription. Allies can research Imperial Skirmisher.',fx:t=>{
 for(const k of ['arc','xbow','skirm','rattan'])hpbF(t,k,Math.round(U[k].hp*.2));
},ut:{k:'ut28',n:'Chatras',cost:{f:250,g:250},t:40,age:2,hpb:{batele:100},fx:t=>{S.tech[t].chatras=1}},
ut2:{k:'ut28p',n:'Paper Money',cost:{f:550,w:200},t:60,age:3,woodGoldRate:.038,fx:t=>{S.tech[t].paperMoney=1}},
elite:{k:'eliteRattanArcher',n:'Elite Rattan Archer',cost:{f:800,g:750},t:45,age:3,hpb:{rattan:5},atkb:{rattan:1},armor:{p:2},range:1,accuracy:.9}},
{n:'Bulgarians',teamWork:{smith:1.8},uu:'konnik',d:'Free Militia-line upgrades; lower Blacksmith and Siege Workshop food costs and Town Centre stone costs; Konnik cavalry and Krepost',fx:t=>{S.tech[t].bulgarianInfantry=1},
 ut:{k:'ut29',n:'Stirrups',cost:{f:400,g:200},t:35,age:2,fx:t=>{S.tech[t].stirrups=1}},
 ut2:{k:'ut29p',n:'Bagains',cost:{f:900,g:450},t:40,age:3,fx:t=>{S.tech[t].bagains=1}},
 elite:{k:'eliteKonnik',n:'Elite Konnik',cost:{f:1000,g:750},t:70,age:3,hpb:{konnik:20,footkonnik:5},atkb:{konnik:2,footkonnik:1}}},
{n:'Tatars',uu:'keshik',teamEconomic:{mountedArcherSight:2},d:'Longer-lasting livestock, high-ground attacks and free ranged research; Keshik and Steppe Lancer cavalry',fx:t=>{S.tech[t].tatarPasture=1},
 ut:{k:'ut30',n:'Silk Armor',cost:{w:400,g:300},t:40,age:2,fx:t=>{S.tech[t].silkArmor=1}},
 ut2:{k:'ut30p',n:'Timurid Siegecraft',cost:{w:500,g:400},t:50,age:3,fx:t=>{S.tech[t].timuridSiegecraft=1}},
 elite:{k:'eliteKeshik',n:'Elite Keshik',cost:{f:700,g:600},t:40,age:3,hpb:{keshik:25},atkb:{keshik:2},armor:{p:1},trainingTime:15}},
{n:'Cumans',uu:'kipchak',teamEconomic:{palisadeHealth:1/3},d:'Feudal Town Centres and siege; faster cavalry, cheaper military buildings and tougher allied palisades',fx:t=>{S.tech[t].cumanCavalry=1},
 ut:{k:'ut31',n:'Steppe Husbandry',cost:{f:200,w:300},t:40,age:2,fx:t=>{S.tech[t].steppeHusbandry=1}},
 ut2:{k:'ut31p',n:'Cuman Mercenaries',cost:{f:650,g:400},t:40,age:3,fx:t=>{S.tech[t].cumanMercenaries=1}},
 elite:{k:'eliteKipchak',n:'Elite Kipchak',cost:{f:1100,w:1000},t:65,age:3,hpb:{kipchak:5},atkb:{kipchak:1}}},
{n:'Lithuanians',teamWork:{monastery:1.2,fchurch:1.2},uu:'leitis',d:'Mobile spears/skirmishers and relic-backed Leitis cavalry; Hill Forts and Tower Shields',fx:t=>{S.tech[t].lithMobility=1},
 ut:{k:'ut32',n:'Hill Forts',cost:{f:250,g:250},t:40,age:2,fx:t=>{S.tech[t].hillForts=1}},
 ut2:{k:'ut32p',n:'Tower Shields',cost:{f:500,g:200},t:40,age:3,fx:t=>{S.tech[t].towerShields=1}},
 elite:{k:'eliteLeitis',n:'Elite Leitis',cost:{f:750,g:750},t:45,age:3,trainingTime:18,hpb:{leitis:30},atkb:{leitis:3},armor:{m:1}}},
{n:'Burgundians',earlyResearch:{economic:true,techs:['cavl']},uu:'coust',d:'Charged Coustillier cavalry and Flemish Militia, cheaper early economy; Vineyards and Flemish Revolution',fx:t=>{S.tech[t].burgundianEconomy=1},
 ut:{k:'ut33',n:'Burgundian Vineyards',cost:{f:400,g:300},t:50,age:2,fx:t=>{S.tech[t].vineyards=1}},
 ut2:{k:'ut33p',n:'Flemish Revolution',cost:{f:200,g:150},t:10,age:3,fx:t=>{
  for(const u of S.us)if(u.t===t&&u.k==='vil'&&u.hp>0&&!u.ld){
   u.k='flemish';u.hp=U.flemish.hp+(S.tech[t].hpb?.flemish||0);
   u.o='i';u.tg=null;u.p=[];u.ret=0;u.car=0;u.ct=null;u.autoWorker=0;
   u.cd=0;u.wind=0;u.windTarget=null;
  }
 }},
 elite:{k:'eliteCoustillier',n:'Elite Coustillier',cost:{f:950,g:800},t:60,age:3,hpb:{coust:20},atkb:{coust:2},armor:{p:1}}},
{n:'Sicilians',uu:'serjeant',teamEconomic:{transportSight:5,transportCost:.5},d:'Faster Town Centres and fortifications, larger farm upgrades, Serjeants build Donjons. Allied transports cost half and see 5 tiles farther.',
 fx:t=>{hpbF(t,'serjeant',5)},
 ut:{k:'ut34',n:'First Crusade',cost:{f:300,g:600},t:50,age:2,fx:t=>{
  // Grant up to five real Serjeants per owned Town Centre, at most 25,
  // respecting current population limits and open spawn cells.
  let summoned=0;
  for(const tc of S.bs)if(tc.t===t&&tc.k==='tc'&&tc.hp>0&&tc.done){
   for(let i=0;i<5&&summoned<25;i++){
    if(livePopulation(t)>=capOf(t))return;
    const pos=spawnPos(tc);if(!pos)break;
    addU(t,'serjeant',pos[0],pos[1]);summoned++;
   }
  }
 }},
 ut2:{k:'ut34p',n:'Hauberk',cost:{f:500,g:400},t:60,age:3,fx:t=>{S.tech[t].hauberk=1}},
 elite:{k:'eliteSerjeant',n:'Elite Serjeant',cost:{f:800,g:650},t:45,age:3,
  hpb:{serjeant:15},atkb:{serjeant:2},armor:{m:1,p:1}}},
{n:'Poles',uu:'obuch',d:'Villagers heal from Feudal Age and earn gold from stone. Folwarks collect food early. Obuch strip armour.',
 fx:t=>{S.tech[t].polishFarms=1},
 teamCombat:{scoutVsArcher:1},
 ut:{k:'ut35',n:'Szlachta Privileges',cost:{f:500,g:300},t:45,age:2,
  fx:t=>{S.tech[t].szlachtaPrivileges=1}},
 ut2:{k:'ut35p',n:'Lechitic Legacy',cost:{f:750,g:550},t:60,age:3,
  fx:t=>{S.tech[t].lechiticLegacy=1}},
 elite:{k:'eliteObuch',n:'Elite Obuch',cost:{f:800,g:600},t:55,age:3,
  hpb:{obuch:15},atkb:{obuch:2},armor:{m:1,p:1}}},
{n:'Bohemians',earlyResearch:{techs:['chem']},uu:'husswagon',teamWork:{market:1.8},
 d:'Free Feudal mining upgrades, cheaper Blacksmiths and Universities, early gunpowder and faster allied Markets',
 fx:t=>{S.tech[t].bohemianGunpowder=1},
 ut:{k:'ut36',n:'Wagenburg Tactics',cost:{f:300,g:450},t:45,age:2,
  fx:t=>{S.tech[t].wagenburg=1}},
 ut2:{k:'ut36p',n:'Hussite Reforms',cost:{f:800,g:450},t:60,age:3,
  fx:t=>{S.tech[t].hussiteReforms=1}},
 elite:{k:'eliteHussiteWagon',n:'Elite Hussite Wagon',cost:{w:900,g:700},t:60,age:3,
  hpb:{husswagon:30},atkb:{husswagon:2},armor:{p:1}}},
{n:'Dravidians',uu:'urumi',teamDockPopulation:5,
 d:'Urumi charge attacks, Thirisadai five-arrow volleys, wood on advancing and skilled fishers',
 fx:t=>{S.tech[t].dravidianNaval=1},
 ut:{k:'ut37',n:'Medical Corps',cost:{f:300,g:200},t:45,age:2,healthPerSecond:.5,
  fx:t=>{S.tech[t].medicalCorps=1}},
 ut2:{k:'ut37p',n:'Wootz Steel',cost:{f:650,g:550},t:60,age:3,
  fx:t=>{S.tech[t].wootzSteel=1}},
 elite:{k:'eliteUrumi',n:'Elite Urumi Swordsman',cost:{f:900,g:450},t:45,age:3,
  hpb:{urumi:10},atkb:{urumi:2},chargeDamage:15,chargeRecharge:20}},
{n:'Bengalis',uu:'ratha',teamEconomic:{tradeFood:.1},
 d:'Rathas switch stances; cavalry counter Skirmishers; elephants resist counters and conversion; ships regenerate; age-ups grant Villagers',
 fx:t=>{S.tech[t].bengaliElephants=1},
 ut:{k:'ut38',n:'Paiks',cost:{w:375,g:275},t:45,age:2,
  fx:t=>{S.tech[t].paiks=1}},
 ut2:{k:'ut38p',n:'Mahayana',cost:{w:800,g:650},t:60,age:3,
  fx:t=>{S.tech[t].mahayana=1}},
 elite:{k:'eliteRatha',n:'Elite Ratha',cost:{f:800,w:800},t:45,age:3,trainingTime:18,accuracy:.9,
  hpb:{ratha:15,rathaM:15},atkb:{ratha:1,rathaM:2},armor:{p:2}}},
{n:'Gurjaras',uu:'chakram',teamTraining:{camel:1.25,elephant:1.25},
 d:'Chakram Throwers and swift Shrivamsha Riders; camel scouts and cost-conscious cavalry',
 fx:t=>{S.tech[t].gurjaraCavalry=1},
 ut:{k:'ut39',n:'Kshatriyas',cost:{f:500,g:450},t:45,age:2,
  fx:t=>{S.tech[t].kshatriyas=1}},
 ut2:{k:'ut39p',n:'Frontier Guards',cost:{f:800,g:700},t:60,age:3,
  fx:t=>{S.tech[t].frontierGuards=1}},
 elite:{k:'eliteChakram',n:'Elite Chakram Thrower',cost:{f:800,g:600},t:55,age:3,
  hpb:{chakram:10},atkb:{chakram:2},armor:{p:1}}},
{n:'Romans',uu:'centurion',teamScorpionMinimumRange:1,
 navalArmor:{gal:1,dromon:1},scorpionGoldFactor:.5,
 d:'Infantry armour, Centurion auras, cheaper Scorpions and armoured warships',
 fx:t=>{S.tech[t].romanLegions=1},
 ut:{k:'ut40',n:'Ballistas',cost:{w:400,g:300},t:45,age:2,
  attackBonus:{gal:2},attackRate:{scor:1.33},
  fx:t=>{S.tech[t].romanBallistas=1}},
 ut2:{k:'ut40p',n:'Comitatenses',cost:{f:700,g:800},t:60,age:3,trainingRate:1.5,chargeDamage:5,chargeRecharge:20,
  fx:t=>{S.tech[t].comitatenses=1}},
 elite:{k:'eliteCenturion',n:'Elite Centurion',cost:{f:1100,g:900},t:60,age:3,
  hpb:{centurion:45},atkb:{centurion:2},armor:{m:1},sight:5,
  aura:{radius:12,movementRate:1.15,attackRate:1.2}}},
{n:'Armenians',earlyResearch:{techs:['longs','twohand','champ','pike','halb']},uu:'composite',teamEconomic:{infantrySight:2},muleCartCostFactor:.75,muleCartTechnologyFactor:1.4,
 d:'Composite Bowmen bypass armour, Warrior Priests heal and fight, early infantry upgrades',
 fx:t=>{S.tech[t].armenianInfantry=1},
 ut:{k:'ut41',n:'Cilician Fleet',cost:{w:350,g:300},t:45,age:2,
  fx:t=>{S.tech[t].cilicianFleet=1}},
 ut2:{k:'ut41p',n:'Fereters',cost:{f:550,g:400},t:45,age:3,infantryHealth:30,priestHealRate:2,
  fx:t=>{
   const health=TE.ut41p.infantryHealth;
   const bonuses={};
   for(const kind of INFARM)if(kind!=='spear')bonuses[kind]=health;
   applyTechnologyUnitStats({t},{hpb:bonuses});
  }},
 elite:{k:'eliteComposite',n:'Elite Composite Bowman',cost:{w:600,g:500},t:45,age:3,
  hpb:{composite:10},armor:{m:1},trainingTime:10}},
{n:'Georgians',uu:'monaspa',teamEconomic:{buildingRepairCost:.75},
 d:'Monaspa formation cavalry, mounted regeneration, Svan Towers and Aznauri',
 fx:t=>{S.tech[t].georgianCavalry=1},
 ut:{k:'ut42',n:'Svan Towers',cost:{f:300,g:200},t:45,age:2,
  fx:t=>{S.tech[t].svanTowers=1}},
 ut2:{k:'ut42p',n:'Aznauri Cavalry',cost:{f:550,g:250},t:45,age:3,
  fx:t=>{S.tech[t].aznauriCavalry=1}},
 elite:{k:'eliteMonaspa',n:'Elite Monaspa',cost:{f:1000,g:700},t:45,age:3,
  hpb:{monaspa:10},atkb:{monaspa:2},armor:{m:2}}},
{n:'Berbers',uu:'camelArcher',baseBonus:{mountedArcher:4},
 d:'Faster Villagers and ships, cheaper Stable units from Castle Age and Camel Archers against mounted archers. Allies can train Genitours at Archery Ranges.',
 fx:t=>{},
 ut:{k:'ut43',n:'Kasbah',cost:{f:250,g:250},t:40,age:2,castleWorkRate:1.25,fx:t=>{S.tech[t].kasbah=1}},
 ut2:{k:'ut43p',n:'Maghrebi Camels',cost:{f:700,g:300},t:40,age:3,healthPerSecond:.25,fx:t=>{S.tech[t].maghrebiCamels=1}},
 elite:{k:'eliteCamelArcher',n:'Elite Camel Archer',cost:{w:1000,g:500},t:45,age:3,
  hpb:{camelArcher:10},atkb:{camelArcher:1},armor:{m:1},bonus:{mountedArcher:2}}},
{n:'Malay',uu:'karambit',teamEconomic:{dockSight:6},
 d:'Advance faster, gain free infantry armour and train cheaper Battle Elephants. Two Karambit Warriors share one population slot. Fish traps cost 67 wood. Allied Docks gain 6 sight.',
 fx:t=>{},
 ut:{k:'ut44',n:'Thalassocracy',cost:{f:300,g:300},t:40,age:2,fx:t=>{S.tech[t].thalassocracy=1}},
 ut2:{k:'ut44p',n:'Forced Levy',cost:{f:850,g:500},t:40,age:3,fx:t=>{S.tech[t].forcedLevy=1}},
 elite:{k:'eliteKarambit',n:'Elite Karambit Warrior',cost:{f:900,g:600},t:40,age:3,
  hpb:{karambit:10},atkb:{karambit:1},armor:{m:1}}},
{n:'Mapuche',uu:'kona',teamEconomic:{counterSight:2},
 d:'Foragers deposit 25% extra berries. Settlements train Spearmen and Skirmishers. Infantry, Slingers and Skirmishers gain 5/10/15 HP by age. Mounted troops earn 3 gold per military kill. Enemy Castles are marked on the map. Allied Spearmen and Skirmishers gain 2 sight.',
 fx:t=>{},
 ut:{k:'ut45',n:'Malon',cost:{f:300,g:350},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut45p',n:'Butalmapu',cost:{f:500,g:450},t:45,age:3,fx:t=>{}},
 elite:{k:'eliteKona',n:'Elite Kona',cost:{f:800,g:800},t:45,age:3,hpb:{kona:20},atkb:{kona:2},armor:{p:2},sight:6}},
{n:'Muisca',uu:'guecha',teamEconomic:{goldSourceYield:1.15},
 d:'Advancing costs half the gold. Settlements cost one third less and heal nearby troops. Champi and Archery Range troops gain +1/2/3 melee armour by age. Monks regain faith 50% faster. Caravan and Guilds are free. Allied natural gold lasts 15% longer.',
 fx:t=>{},
 ut:{k:'ut46',n:'Herbalism',cost:{f:300,g:350},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut46p',n:'Huaracas',cost:{w:450,g:350},t:45,age:3,rangeBonus:{slinger:1},fx:t=>{}},
 elite:{k:'eliteGuecha',n:'Elite Guecha Warrior',cost:{w:750,g:600},t:45,age:3,hpb:{guecha:5},atkb:{guecha:2},armor:{p:2},sight:5,rangeBonus:{guecha:1}}},
{n:'Tupi',uu:'blackwood',teamEconomic:{fortificationPopulation:10},
 d:'Start with 25 extra of each resource. Settlements shelter villagers. Fallen units return 15% of their cost. Barracks and Archery Range upgrades cost half the food. Allied Towers and Castles provide 10 population space.',
 fx:t=>{},
 ut:{k:'ut47',n:'Caciques',cost:{f:400,g:200},t:45,age:2,fx:t=>{}},
 ut2:{k:'ut47p',n:'Curare',cost:{f:650,g:600},t:45,age:3,fx:t=>{}},
 elite:{k:'eliteBlackwood',n:'Elite Blackwood Archer',cost:{f:600,g:500},t:45,age:3,hpb:{blackwood:5},accuracy:.9,trainingTime:14}},
{n:'Danes',uu:'jomsviking',teamEconomic:{siegeSight:2},
 d:'Villagers and Fishing Ships deposit 5% extra food. Loot a quarter of destroyed enemy building costs. Barracks and Siege Workshop upgrades cost 66% less gold. Varangian Guards and Longships move 10% faster. Allied siege weapons gain 2 sight.',
 fx:t=>{},
 ut:{k:'ut48',n:'Hamask',cost:{f:250,g:450},t:35,age:2,fx:t=>{}},
 ut2:{k:'ut48p',n:'Northmen’s Fury',cost:{w:950,g:900},t:40,age:3,rangeBonus:{mang:1,catapultGalleon:1},fx:t=>{}},
 elite:{k:'eliteJomsviking',n:'Elite Jomsviking',cost:{f:825,g:825},t:45,age:3,hpb:{jomsviking:5},atkb:{jomsviking:1}}},
{n:'Saxons',uu:'hearth',teamEconomic:{repairWorkRate:1.25},
 d:'Mills, Lumber and Mining Camps grant 35 food and 10 stone. Foot soldiers cost 5% less per completed Town Centre or Castle, up to 20%. Castle Age towers and castles fire twice their base arrows. Longships and Catapult Galleons gain 20% HP. Allied repairers work 25% faster.',
 fx:t=>{},
 ut:{k:'ut49',n:'Clerical Recruitment',cost:{f:350,g:200},t:35,age:2,fx:t=>{}},
 ut2:{k:'ut49p',n:'Shield Wall',cost:{f:525,g:475},t:45,age:3,fx:t=>{}},
 elite:{k:'eliteHearth',n:'Elite Hearth Troop',cost:{w:750,g:700},t:45,age:3,hpb:{hearth:10},atkb:{hearth:3},sight:8,trainingTime:14}},
{n:'Varangians',uu:'jarl',teamEconomic:{knightInfantryAttack:1},
 d:'Shepherding, hunting and fishing also generate gold. Bloodlines and Caravan have 50% stronger effects. Varangian Guards attack 25% faster and generate 50% extra gold. Longships and Catapult Galleons attack 15% faster. Allied Knights gain 1 attack against infantry.',
 fx:t=>{},
 ut:{k:'ut50',n:'Vendel Legacy',cost:{f:500,g:300},t:35,age:2,fx:t=>{}},
 ut2:{k:'ut50p',n:'Gothikon',cost:{f:475,g:400},t:50,age:3,fx:t=>{}},
 elite:{k:'eliteJarl',n:'Elite Jarl',cost:{f:825,g:725},t:45,age:3,hpb:{jarl:10},atkb:{jarl:1},range:1}},
{n:'Jurchens',uu:'ironPagoda',earlyResearch:{techs:['siegeEngineers']},teamEconomic:{gunpowderSight:2},
 d:'Mounted troops and Fire Lancers attack 25% faster from Feudal Age. Siege Engineers are available in Castle Age. Siege and fortification upgrades cost 75% less wood and research twice as fast. Allied gunpowder units gain 2 sight. Meat gathered from hunted animals and livestock does not decay. Units take 50% less friendly siege splash damage.',
 fx:t=>{},
 ut:{k:'ut51',n:'Fortified Bastions',cost:{f:350,w:250},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut51p',n:'Thunderclap Bombs',cost:{f:900,g:600},t:50,age:3,fx:t=>{}},
 elite:{k:'eliteIronPagoda',n:'Elite Iron Pagoda',cost:{f:950,g:550},t:45,age:3,hpb:{ironPagoda:25},atkb:{ironPagoda:1},armor:{m:1}}},
{n:'Khitans',uu:'liaoDao',earlyResearch:{techs:['heavyCavArch']},teamEconomic:{infantryRangedAttack:2},
 d:'Pastures replace farms and support two workers. Melee Blacksmith attack upgrades have doubled effects. Scout Cavalry, Spearmen and Skirmishers train and upgrade 15% faster. Heavy Cavalry Archer available in Castle Age at half cost. Allied infantry gain 2 attack against ranged soldiers.',
 fx:t=>{},
 ut:{k:'ut52',n:'Lamellar Armor',cost:{f:450,g:300},t:45,age:2,fx:t=>{}},
 ut2:{k:'ut52p',n:'Ordo Cavalry',cost:{f:600,g:300},t:45,age:3,fx:t=>{}},
 elite:{k:'eliteLiaoDao',n:'Elite Liao Dao',cost:{f:800,g:650},t:45,age:3,hpb:{liaoDao:10},atkb:{liaoDao:4}}},
{n:'Shu',uu:'whiteFeather',teamEconomic:{footArcherSight:2},
 d:'Lumberjacks produce 7% additional food on wood deposit. Archery unit upgrades at the Archery Range and Blacksmith cost 25% less. Siege and siege ships move 10/15% faster in Castle/Imperial Age. Allied foot archers gain 2 sight.',fx:t=>{},
 ut:{k:'ut53',n:'Coiled Serpent Array',cost:{f:350,g:300},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut53p',n:'Bolt Magazine',cost:{f:650,g:750},t:40,age:3,fx:t=>{}},
 elite:{k:'eliteWhiteFeather',n:'Elite White Feather Guard',cost:{f:900,g:500},t:45,age:3,hpb:{whiteFeather:5},atkb:{whiteFeather:1},armor:{p:1},sight:5}},
{n:'Wei',uu:'tigerCav',teamEconomic:{cavalrySiegeAttack:2},
 d:'Completed economic upgrades grant a free Villager. Hei Guang Cavalry and Xianbei Raiders gain 20/30% base HP in Castle/Imperial Age. Traction Trebuchets and Lou Chuans cost 25% less. Allied cavalry gain 2 attack against siege.',fx:t=>{},
 ut:{k:'ut54',n:'Tuntian',cost:{f:250,w:300},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut54p',n:'Ming Guang Armor',cost:{f:600,g:450},t:65,age:3,fx:t=>{}},
 elite:{k:'eliteTigerCav',n:'Elite Tiger Cavalry',cost:{f:1000,g:800},t:50,age:3,hpb:{tigerCav:15},atkb:{tigerCav:2},armor:{p:1}}},
{n:'Wu',uu:'fireArcher',teamEconomic:{houseBuildRate:2},
 d:'Completed Barracks, Archery Ranges, Stables, Siege Workshops, Castles and Docks grant 55 food. Infantry regenerate 10/15/30 HP per minute in Feudal/Castle/Imperial Age. Jian Swordsmen and Hei Guang Cavalry gain 2 Imperial attack. Careening and Dry Dock arrive free. Allied Houses build twice as fast.',fx:t=>{},
 ut:{k:'ut55',n:'Red Cliffs Tactics',cost:{f:400,g:250},t:40,age:2,fx:t=>{}},
 ut2:{k:'ut55p',n:'Sitting Tiger',cost:{w:600,g:300},t:40,age:3,fx:t=>{}},
 elite:{k:'eliteFireArcher',n:'Elite Fire Archer',cost:{f:800,g:800},t:45,age:3,hpb:{fireArcher:5},atkb:{fireArcher:1},range:1,sight:11,accuracy:.85}}];
// Classical preview: separate solo roster and original prototype balance.
// The official reference establishes the unit roles and choice mechanics;
// exact commercial balance, antique architecture, naval lines and campaigns
// are intentionally tracked as incomplete, not silently marked verified.
CIV.push(
 {n:'Achaemenids',uu:'immortal',ruleset:'classical',d:'Classical preview • Cavalry-focused army, spear/bow Immortals, trample War Chariots. Choose Reed Arrows or Sparabaras, then Scythed Chariots or Karda. Specialize each Town Centre for economy, recruitment or defence.',
  fx:t=>{},ut:{k:'chronSparabaras',n:'Sparabaras',cost:{f:250,g:200},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronScythed',n:'Scythed Chariots',cost:{f:400,g:350},t:45,age:3,fx:t=>{}},
  elite:{k:'eliteImmortal',n:'Elite Immortal',cost:{f:700,g:600},t:45,age:3,hpb:{immortal:15,immortalBow:15},atkb:{immortal:2,immortalBow:1}}},
 {n:'Athenians',uu:'strategos',ruleset:'classical',teamEconomic:{navalResearch:1.2},d:'Classical preview • Wood deposits add food; faster naval research and Hoplites; Strategoi strengthen nearby soldiers. Select an economic, naval or military policy at the Town Centre.',
  fx:t=>{},ut:{k:'chronTaxiarchs',n:'Taxiarchs',cost:{f:250,g:250},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronEisphora',n:'Eisphora',cost:{f:450,g:350},t:45,age:3,fx:t=>{}},
  elite:{k:'eliteStrategos',n:'Elite Strategos',cost:{f:650,g:550},t:45,age:3,hpb:{strategos:15},atkb:{strategos:2}}},
 {n:'Spartans',uu:'hippeus',ruleset:'classical',d:'Classical preview • No stone walls. Heavy infantry, Hoplites, high-health Hippeis and free Polemarch commanders at the second and third age. Choose infantry or fleet reforms.',
  fx:t=>{},ut:{k:'chronHelot',n:'Helot Levies',cost:{f:250,g:200},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronKrypteia',n:'Krypteia',cost:{f:450,g:350},t:45,age:3,fx:t=>{}},
  elite:{k:'eliteHippeus',n:'Elite Hippeus',cost:{f:750,g:650},t:45,age:3,hpb:{hippeus:25},atkb:{hippeus:2}}}
);
// Alexander-era extension of the same original Classical solo preview.
CIV.push(
 {n:'Macedonians',uu:'companion',ruleset:'classical',teamEconomic:{fortifiedOutposts:true},d:'Classical preview • Phalangites use a long pike and minimum range. Companion Cavalry lead charges. Military recruitment doctrines and Fortified Outposts support the army; cavalry share infantry armour and siege hits structures harder.',
  fx:t=>{},ut:{k:'chronVeteranChiliarchs',n:'Veteran Chiliarchs',cost:{f:350,g:250},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronPezhetairoi',n:'Pezhetairoi',cost:{f:500,g:350},t:45,age:3,fx:t=>{}},
  elite:{k:'eliteCompanion',n:'Elite Companion Cavalry',cost:{f:850,g:700},t:50,age:3,hpb:{companion:20},atkb:{companion:2}}},
 {n:'Thracians',uu:'rhomphaia',ruleset:'classical',teamEconomic:{buildingSight:3},d:'Classical preview • Fast Rhomphaia Warriors, free Elite Skirmisher upgrade and recovering Skirmishers. Hunters and shepherds generate gold; paid raiding reforms reward kills, building damage or armour-stripping attacks.',
  fx:t=>{},ut:{k:'chronOdomantian',n:'Odomantian Raiders',cost:{f:300,g:250},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronBessian',n:'Bessian Metalworking',cost:{f:500,g:350},t:45,age:3,fx:t=>{}},
  elite:{k:'eliteRhomphaia',n:'Elite Rhomphaia Warrior',cost:{f:700,g:550},t:45,age:3,hpb:{rhomphaia:15},atkb:{rhomphaia:2}}},
 {n:'Puru',uu:'pattiyodha',ruleset:'classical',teamEconomic:{cartSpeed:1.15},d:'Classical preview • Stone mining supplies extra food and depletes deposits more slowly. Sannahya elephants and Pattiyodha Longbowmen excel in close-combat support; stable troops recover away from enemies. Lembos gain a cheaper hull and stronger attack with age.',
  fx:t=>{},ut:{k:'chronVadhavadha',n:'Vadhavadha',cost:{f:350,g:300},t:40,age:2,fx:t=>{}},
  ut2:{k:'chronVedic',n:'Vedic Teachings',cost:{f:500,g:400},t:45,age:3,fx:t=>{}},
  elite:{k:'elitePattiyodha',n:'Elite Pattiyodha Longbowman',cost:{f:750,g:650},t:45,age:3,hpb:{pattiyodha:10},atkb:{pattiyodha:2}}}
);
// Antiquity preview: historically inspired profiles. The pinned launch-era
// team effects are represented directly; other tunings are original C&K balance.
const ROME_PROFILES=Object.freeze([
 {n:'Assyrians',uu:'rorChariotArcher',d:'Bowmen and mounted archers attack faster by age. Siege upgrades cost half. Allied siege workshops work 20% faster.',rome:{archerRate:[1,1.11,1.22,1.33],siegeResearch:.5},teamWork:{siege:1.2}},
 {n:'Babylonians',uu:'rorChariot',d:'Chariots +1 pierce armour, stone miners work faster. Allied builders work 10% faster.',rome:{pierce:{rorChariot:1,rorChariotArcher:1},gather:{s:1.2}},teamEconomic:{romeBuild:1.1}},
 {n:'Carthaginians',uu:'rorElephant',d:'Elephants and Hoplites have 25% more health. Free Nobility upon completing the Government Center. Allied Fire Galleys +1 pierce armour.',rome:{hp:{rorElephant:1.25,rorHoplite:1.25},freeGovernment:true},teamEconomic:{romeFireArmour:1}},
 {n:'Choson',uu:'rorClub',d:'Clubman line 30% more health; Priests cost 30% less. Allied walls +4 sight.',rome:{hp:{rorClub:1.3},cost:{mon:.7}},teamEconomic:{romeWallSight:4}},
 {n:'Egyptians',uu:'rorChariot',d:'Chariots 33% more health and faster gold mining. Allied Priests +1 pierce armour.',rome:{hp:{rorChariot:1.33,rorChariotArcher:1.33},gather:{g:1.2}},teamEconomic:{romePriestArmour:1}},
 {n:'Greeks',uu:'rorHoplite',d:'Hoplites move 30% faster. Free Astrology and Polytheism with first Temple. Allied Markets cost half wood.',rome:{speed:{rorHoplite:1.3},freeTemple:true},teamEconomic:{romeMarketWood:.5}},
 {n:'Hittites',uu:'rorStoneThrower',d:'Stone Throwers have 50% more health, Bowmen +1 attack. Wheel costs half and researches twice as fast. Allied towers +4 population.',rome:{hp:{rorStoneThrower:1.5},attack:{rorBow:1,rorChariotArcher:1},wheelCost:.5,wheelRate:2},teamEconomic:{romeTowerPop:4}},
 {n:'Lac Viet',uu:'rorBow',d:'Foragers work 20% faster; military trains 25% faster; archers +2 pierce armour. Allied houses build 50% faster.',rome:{forage:1.2,train:1.25,pierce:{rorBow:2,rorChariotArcher:2}},teamEconomic:{houseBuildRate:1.5}},
 {n:'Macedonians (Antiquity)',uu:'rorHoplite',d:'Hoplites +2 pierce armour; siege units cost half. No Priests. Allied houses +25 health.',rome:{pierce:{rorHoplite:2},cost:{rorStoneThrower:.5,rorBallista:.5},noPriests:true},teamEconomic:{romeHouseHP:25}},
 {n:'Minoans',uu:'rorBow',d:'Farms work 10% faster; Composite Bowmen +2 range. Allied docks cost 20 less wood.',rome:{farm:1.1,compositeRange:2},teamEconomic:{romeDockWood:20}},
 {n:'Palmyrans',uu:'rorCamel',d:'Villagers work 25% faster but cost 50% more. Traders carry 20% extra gold. Allied research 30% faster.',rome:{worker:1.25,cost:{vil:1.5}},teamEconomic:{tradeGold:1.2},teamResearch:1.3},
 {n:'Persians (Antiquity)',uu:'rorElephant',d:'Warships fire 15/20/25% faster by age; stone walls cost 20% less. Hunters and elephants are faster. Allied stables work 20% faster.',rome:{shipRate:[1,1.15,1.2,1.25],wallStone:.8,hunt:1.3,speed:{rorElephant:1.5}},teamWork:{stable:1.2}},
 {n:'Phoenicians',uu:'rorElephant',d:'Elephants cost 25% less, woodcutters faster. Docks +150 health and +4 sight. Allied archers +2 sight.',rome:{cost:{rorElephant:.75},gather:{w:1.15},buildingHP:{dock:150},buildingSight:{dock:4}},teamEconomic:{romeArcherSight:2}},
 {n:'Romans (Antiquity)',uu:'rorClub',d:'Sword infantry attack faster, construction costs less, Ballistae +1 range. Allied Priests heal 50% faster.',rome:{attackRate:{rorClub:1.33},buildingCost:.85,range:{rorBallista:1}},teamEconomic:{monkHealing:1.5}},
 {n:'Shang',uu:'rorCavalry',d:'Villagers cost 20% less; Cavalry attack 10% faster. Allied Town Centers support 4 extra population.',rome:{cost:{vil:.8},attackRate:{rorCavalry:1.1}},teamEconomic:{romeTownPop:4}},
 {n:'Sumerians',uu:'rorCamel',d:'Villagers +15 health, farms hold 100 extra food; Camels +1 pierce armour. Allied Town Centers cost 25% less wood.',rome:{hpAdd:{vil:15},farmFood:100,pierce:{rorCamel:1}},teamEconomic:{romeTownWood:.75}},
 {n:'Yamato',uu:'rorCavalry',d:'Fishing boats work 20% faster; cavalry cheaper and ships healthier. Stable and archery upgrades cost 30% less. Allied stables and ranges cost 33% less wood.',rome:{fish:1.2,cost:{rorScout:.75,rorCavalry:.75},hp:{rorScoutShip:1.3,rorFireShip:1.3,rorCatapultShip:1.3},militaryResearch:.7},teamEconomic:{romeStableWood:.67}}
].map(p=>Object.freeze({...p,ruleset:'rome',d:'Antiquity preview • '+p.d,fx:()=>{}})));
CIV.push(...ROME_PROFILES);
function romeProfile(team,world=S){return CIV[world?.civ?.[team]]?.rome||null;}
function romeFactor(team,key,world=S){return romeProfile(team,world)?.[key]||1;}
function romeKindFactor(team,key,kind,world=S){return romeProfile(team,world)?.[key]?.[kind]||1;}
function romeKindAdd(team,key,kind,world=S){return romeProfile(team,world)?.[key]?.[kind]||0;}
function romeIsArcher(k){return k==='rorBow'||k==='rorChariotArcher';}
function romeIsWarship(k){return ['rorScoutShip','rorFireShip','rorCatapultShip'].includes(k);}
function romeFreeSiteResearch(b,world=S){
 if(!b.done||b.hp<=0)return;const p=romeProfile(b.t,world),q=world.tech[b.t];if(!p||!q)return;
 if(b.k==='rorGovernment'&&p.freeGovernment&&!q.rorNobility){q.rorNobility=1;const add=TE.rorNobility.hpb;for(const [k,v] of Object.entries(add)){const before=unitMaxHealth(k,b.t,world);q.hpb??={};q.hpb[k]=(q.hpb[k]||0)+v;const gain=unitMaxHealth(k,b.t,world)-before;for(const u of world.us||[])if(u.t===b.t&&u.k===k&&u.hp>0)u.hp+=gain;}}
 if(b.k==='monastery'&&p.freeTemple){q.rorAstrology=1;q.rorPolytheism=1;}
}
const ROME_TECHS=Object.freeze({
 // Source-inspired site roles, original C&K costs and quantitative effects.
 rorWoodworking:{n:'Woodworking',cost:{f:100,w:50},t:30,age:1,atkb:{rorBow:1,rorChariotArcher:1,rorScoutShip:1}},
 rorArtisanship:{n:'Artisanship',cost:{f:150,w:100},t:35,age:2,pre:'rorWoodworking',atkb:{rorBow:1,rorChariotArcher:1,rorScoutShip:1}},
 rorCraftsmanship:{n:'Craftsmanship',cost:{f:200,w:150},t:40,age:3,pre:'rorArtisanship',atkb:{rorBow:1,rorChariotArcher:1,rorScoutShip:1}},
 rorStoneMining:{n:'Stone Mining',cost:{f:100,w:50},t:30,age:1,atkb:{rorSlinger:1}},
 rorSiegecraft:{n:'Siegecraft',cost:{f:200,w:150},t:40,age:3,pre:'rorStoneMining',atkb:{rorSlinger:2,rorStoneThrower:3}},
 rorGoldMining:{n:'Gold Mining',cost:{f:100,w:75},t:30,age:1},
 rorCoinage:{n:'Coinage',cost:{f:200,g:100},t:40,age:3,pre:'rorGoldMining'},
 rorDomestication:{n:'Domestication',cost:{f:100,w:75},t:30,age:1},
 rorPlow:{n:'Plough',cost:{f:150,w:100},t:35,age:2,pre:'rorDomestication'},
 rorIrrigation:{n:'Irrigation',cost:{f:200,w:150},t:40,age:3,pre:'rorPlow'},
 rorSmallWalls:{n:'Small Walls',cost:{f:50,s:25},t:20,age:1},
 rorMediumWalls:{n:'Medium Walls',cost:{f:150,s:100},t:30,age:2,pre:'rorSmallWalls'},
 rorFortifiedWalls:{n:'Fortified Walls',cost:{f:250,s:150},t:40,age:3,pre:'rorMediumWalls'},
 rorWatchTower:{n:'Watch Tower',cost:{f:50,s:25},t:20,age:1},
 rorSentryTower:{n:'Sentry Tower',cost:{f:150,s:100},t:30,age:2,pre:'rorWatchTower'},
 rorGuardTower:{n:'Guard Tower',cost:{f:250,s:150},t:40,age:3,pre:'rorSentryTower'},
 rorBallistaTower:{n:'Ballista Tower',cost:{f:300,s:200,g:100},t:45,age:3,pre:'rorGuardTower'},

 rorAxeman:{n:'Axeman',cost:{f:100},t:30,age:1,hpb:{rorClub:10},atkb:{rorClub:2}},
 rorBroadSword:{n:'Broad Swordsman',cost:{f:150,g:70},t:35,age:2,pre:'rorAxeman',hpb:{rorClub:15},atkb:{rorClub:2}},
 rorLongSword:{n:'Long Swordsman',cost:{f:200,g:100},t:40,age:3,pre:'rorBroadSword',hpb:{rorClub:15},atkb:{rorClub:2}},
 rorLegion:{n:'Legion',cost:{f:350,g:200},t:45,age:3,pre:'rorLongSword',hpb:{rorClub:20},atkb:{rorClub:3}},
 rorImprovedBow:{n:'Improved Bow',cost:{f:100,w:80},t:30,age:2,hpb:{rorBow:10},atkb:{rorBow:1}},
 rorCompositeBow:{n:'Composite Bow',cost:{f:150,g:120},t:35,age:3,pre:'rorImprovedBow',atkb:{rorBow:2}},
 rorHeavyCavalry:{n:'Heavy Cavalry',cost:{f:200,g:160},t:40,age:3,hpb:{rorCavalry:25},atkb:{rorCavalry:2}},
 rorCataphract:{n:'Cataphract',cost:{f:350,g:300},t:45,age:3,pre:'rorHeavyCavalry',hpb:{rorCavalry:35},atkb:{rorCavalry:3}},
 rorScythedChariot:{n:'Scythed Chariot',cost:{w:200,g:150},t:40,age:3,pre:'wheel',hpb:{rorChariot:25},atkb:{rorChariot:3}},
 rorPhalanx:{n:'Phalanx',cost:{f:200,g:180},t:35,age:3,hpb:{rorHoplite:20},atkb:{rorHoplite:2}},
 rorCenturion:{n:'Centurion',cost:{f:350,g:300},t:45,age:3,pre:'rorPhalanx',hpb:{rorHoplite:20},atkb:{rorHoplite:3}},
 rorArmoredElephant:{n:'Armored Elephant',cost:{f:450,g:250},t:50,age:3,hpb:{rorElephant:50},atkb:{rorElephant:3}},
 rorCatapult:{n:'Catapult',cost:{w:220,g:175},t:40,age:3,hpb:{rorStoneThrower:25},atkb:{rorStoneThrower:6}},
 rorHelepolis:{n:'Helepolis',cost:{w:250,g:200},t:45,age:3,hpb:{rorBallista:15},atkb:{rorBallista:4}},
 rorWarGalley:{n:'War Galley',cost:{w:150,g:85},t:32,age:2,hpb:{rorScoutShip:30},atkb:{rorScoutShip:3}},
 rorTrireme:{n:'Trireme',cost:{w:250,g:175},t:40,age:3,pre:'rorWarGalley',hpb:{rorScoutShip:35},atkb:{rorScoutShip:3}},
 rorJuggernaut:{n:'Juggernaut',cost:{w:250,g:250},t:45,age:3,hpb:{rorCatapultShip:35},atkb:{rorCatapultShip:7}},
 rorNobility:{n:'Nobility',cost:{f:175,g:120},t:35,age:2,hpb:{rorScout:10,rorCavalry:20,rorChariot:15,rorChariotArcher:15}},
 rorUrbanization:{n:'Urbanization',cost:{w:200,g:150},t:35,age:3},
 rorAstrology:{n:'Astrology',cost:{g:150},t:30,age:2},
 rorPolytheism:{n:'Polytheism',cost:{g:120},t:25,age:2}
});
Object.assign(TE,ROME_TECHS);
const CLASSICAL_ALTERNATIVES=Object.freeze({
 chronReed:{n:'Reed Arrows',cost:{f:250,g:200},t:40,age:2,exclusive:'chronSparabaras',civ:56},
 chronKarda:{n:'Karda',cost:{f:400,g:350},t:45,age:3,exclusive:'chronScythed',civ:56,hpb:{mil:10,spear:10,arc:10,xbow:10,immortal:10,immortalBow:10}},
 chronIphicratean:{n:'Iphicratean Tactics',cost:{f:250,g:250},t:40,age:2,exclusive:'chronTaxiarchs',civ:57},
 chronDelian:{n:'Delian League',cost:{f:450,g:350},t:45,age:3,exclusive:'chronEisphora',civ:57},
 chronXyphos:{n:'Xyphos',cost:{f:250,g:200},t:40,age:2,exclusive:'chronHelot',civ:58},
 chronPelLeague:{n:'Peloponnesian League',cost:{f:450,g:350},t:45,age:3,exclusive:'chronKrypteia',civ:58},
 athEconomicPolicy:{n:'Economic Policy',cost:{f:100,g:50},t:15,age:1,policy:'economic',civ:57},
 athNavalPolicy:{n:'Naval Policy',cost:{f:100,g:50},t:15,age:1,policy:'naval',civ:57},
 athMilitaryPolicy:{n:'Military Policy',cost:{f:100,g:50},t:15,age:1,policy:'military',civ:57},
 persEconomicTown:{n:'Economic Town Centre',cost:{w:150,g:75},t:25,age:1,townRole:'economic',civ:56},
 persMilitaryTown:{n:'Military Town Centre',cost:{w:150,g:75},t:25,age:1,townRole:'military',civ:56},
 persDefensiveTown:{n:'Defensive Town Centre',cost:{w:100,s:100},t:25,age:1,townRole:'defensive',civ:56},
 chronEnds:{n:'Ends of the World',cost:{f:350,g:250},t:40,age:2,exclusive:'chronVeteranChiliarchs',civ:59},
 chronSarissophoroi:{n:'Sarissophoroi',cost:{f:500,g:350},t:45,age:3,exclusive:'chronPezhetairoi',civ:59},
 chronDii:{n:'Dii Plunderers',cost:{f:300,g:250},t:40,age:2,exclusive:'chronOdomantian',civ:60},
 chronPeltasts:{n:'Peltasts',cost:{f:500,g:350},t:45,age:3,exclusive:'chronBessian',civ:60},
 chronLeafShafts:{n:'Leaf-Headed Shafts',cost:{f:350,g:300},t:40,age:2,exclusive:'chronVadhavadha',civ:61},
 chronSkandhavaras:{n:'Skandhavaras',cost:{f:500,g:400},t:45,age:3,exclusive:'chronVedic',civ:61},
 macDoctrine:{n:'Recruitment Doctrine',cost:{w:100,g:75},t:25,age:1,siteDoctrine:true,civ:59},
 macFortOutpost:{n:'Fortified Outpost',cost:{w:75,s:50},t:20,age:1,fortifiedOutpost:true},
 purEmplacement:{n:'Fort Emplacement',cost:{w:100,s:100},t:25,age:3,fortEmplacement:true,civ:61,pre:'chronSkandhavaras'},
 elitePhalangite:{n:'Elite Phalangite',cost:{f:750,g:550},t:45,age:3,hpb:{phalangite:20},atkb:{phalangite:2},civs:[59]},
 eliteSannahya:{n:'Elite Sannahya',cost:{f:850,g:650},t:50,age:3,hpb:{sannahya:40},atkb:{sannahya:3},civs:[61]},
 chronBattleDrills:{n:'Battle Drills',cost:{f:250,g:150},t:40,age:3,civs:[60]},
 eliteHoplite:{n:'Elite Hoplite',cost:{f:700,g:500},t:45,age:3,civs:[57,58,60],hpb:{hoplite:20},atkb:{hoplite:2}}
});
Object.assign(TE,CLASSICAL_ALTERNATIVES);
function classicalResearchConflict(key,team,techs=S?.tech,buildings=S?.bs){
 const alt=CLASSICAL_ALTERNATIVES[key]?.exclusive||Object.keys(CLASSICAL_ALTERNATIVES).find(k=>CLASSICAL_ALTERNATIVES[k].exclusive===key);
 return !!(alt&&(techs?.[team]?.[alt]||(buildings||[]).some(b=>b.t===team&&b.hp>0&&b.rs?.k===alt)));
}
function macedonianOutpostAura(team,x,y,world=S){let best=0;for(const b of world.bs||[])if(b.kind!=='none'&&b.k==='outpost'&&b.done&&b.hp>0&&b.classicalFortified&&(b.t===team||world.dip?.[b.t]?.[team]==='ally')){const enhanced=world.civ?.[b.t]===59&&world.tech?.[b.t]?.chronEnds;if(Math.hypot(x-b.x-b.s/2,y-b.y-b.s/2)<=(enhanced?8:6))best=Math.max(best,enhanced?.8:.5)}return best}
function classicalTownAura(team,x,y,role,world=S){return world?.civ?.[team]===56&&(world.bs||[]).some(b=>b.t===team&&b.k==='tc'&&b.done&&b.hp>0&&b.classicalTownRole===role&&Math.hypot(x-b.x-b.s/2,y-b.y-b.s/2)<=10);}
function classicalPolicy(team,world=S){
 if(world?.civ?.[team]!==57)return null;
 const t=world.tech?.[team]||{};return t.athEconomicPolicy?'economic':t.athNavalPolicy?'naval':t.athMilitaryPolicy?'military':null;
}
CIV.forEach(c=>{if(c.ut)TE[c.ut.k]=c.ut;if(c.ut2)TE[c.ut2.k]=c.ut2;if(c.elite)TE[c.elite.k]=c.elite});
// Already paid Castle research can finish in older saves.
TE.ut8={k:'ut8',n:'Zealotry',cost:{f:300,g:250},t:50,age:2,hpb:{camel:20,mamel:20}};

// Unique unit modifiers read the supplied world and matching completed research.
// Shared by range and conditional defence without per-query collection allocation.
function uniqueTechnologyUnitBonus(field,kind,team,world=S){
 const id=world?.civ?.[team],civ=Number.isInteger(team)&&Number.isInteger(id)?CIV[id]:null,known=world?.tech?.[team];
 if(!civ||!known)return 0;
 const first=civ.ut&&known[civ.ut.k]&&civ.ut[field]?.[kind];
 const second=civ.ut2&&known[civ.ut2.k]&&civ.ut2[field]?.[kind];
 return (Number.isFinite(first)?first:0)+(Number.isFinite(second)?second:0);
}

function uniqueTechnologyRangeBonus(kind,team,world=S){
 return uniqueTechnologyUnitBonus('rangeBonus',kind,team,world);
}

/* Common Elite unique-unit research effects. Keep unit-specific values with
 * CIV rather than repeating one combat, label and range branch per civilization.
 * Research is authorized through rsOf; these helpers only read the team's
 * confirmed research and matching unique unit. */
function eliteUniqueUnitUpgrade(k,t,world=S){
 if(k==='hoplite')return [57,58,60].includes(world?.civ?.[t])&&world?.tech?.[t]?.eliteHoplite?TE.eliteHoplite:null;
 if(k==='phalangite')return world?.civ?.[t]===59&&world.tech?.[t]?.elitePhalangite?TE.elitePhalangite:null;
 if(k==='sannahya')return world?.civ?.[t]===61&&world.tech?.[t]?.eliteSannahya?TE.eliteSannahya:null;
 if(k==='heiGuang')return world?.tech?.[t]?.heavyHeiGuang&&REGIONAL_UNIT_ACCESS.some(r=>r.unit===k&&r.civilizations.includes(world.civ?.[t]))?TE.heavyHeiGuang:null;
 if(k==='ibirapema')return world?.civ?.[t]===47&&world?.tech?.[t]?.eliteIbirapema?TE.eliteIbirapema:null;
 if(k==='templeGuard')return world?.civ?.[t]===46&&world?.tech?.[t]?.eliteTempleGuard?TE.eliteTempleGuard:null;
 if(k==='bolas')return world?.civ?.[t]===45&&world?.tech?.[t]?.eliteBolas?TE.eliteBolas:null;
 if(k==='champi')return champiTier(t,world)===3?TE.eliteChampi:null;
 // Paid allied upgrades stay with their owner after a diplomatic split.
 if(k==='genitour')return world?.tech?.[t]?.eliteGenitour?TE.eliteGenitour:null;
 if(k==='mountedXbow')return world?.tech?.[t]?.heavyMountedXbow&&TE.heavyMountedXbow.civilizations.includes(world.civ?.[t])?TE.heavyMountedXbow:null;
 if(k==='fireLancer'||k==='rocketCart'){
  const key=k==='fireLancer'?'eliteFireLancer':'heavyRocketCart';
  return world?.tech?.[t]?.[key]&&REGIONAL_UNIT_ACCESS.some(r=>r.unit===k&&r.civilizations.includes(world.civ?.[t]))?TE[key]:null;
 }
 if(k==='varangian')return world?.tech?.[t]?.eliteVarangian&&REGIONAL_UNIT_ACCESS.some(r=>r.unit===k&&r.civilizations.includes(world.civ?.[t]))?TE.eliteVarangian:null;
 if(k==='steppe')return world?.tech?.[t]?.eliteSteppe&&REGIONAL_UNIT_ACCESS.some(r=>r.unit===k&&r.civilizations.includes(world.civ?.[t]))?TE.eliteSteppe:null;
 if(k==='shrivamsha')return world?.civ?.[t]===39&&world.tech?.[t]?.eliteShrivamsha?TE.eliteShrivamsha:null;
 const civ=Number.isInteger(t)?CIV[world?.civ?.[t]]:null;
 return (civ?.uu===k||civ?.uu==='ratha'&&k==='rathaM'||civ?.uu==='konnik'&&k==='footkonnik'||civ?.uu==='immortal'&&k==='immortalBow')&&civ.elite&&world?.tech?.[t]?.[civ.elite.k]?civ.elite:null;
}
// Appearance aliases do not extend combat/stat eligibility to alternate forms.
function cranequinsActive(team,world=S){
 return !!world?.tech?.[team]?.cranequins&&TE.cranequins.civilizations.includes(world.civ?.[team]);
}
function imperialCamelActive(team,world=S){
 return world?.civ?.[team]===13&&!!world?.tech?.[team]?.imperialCamel;
}
function eliteCaravelActive(team,world=S){
 return world?.civ?.[team]===26&&!!world?.tech?.[team]?.eliteCaravel;
}
function eliteLongshipActive(team,world=S){
 return [7,48,49,50].includes(world?.civ?.[team])&&!!world?.tech?.[team]?.eliteLongship;
}
function eliteTurtleActive(team,world=S){
 return world?.civ?.[team]===24&&!!world.tech?.[team]?.eliteTurtle;
}
function eliteUniqueUnitAppearance(k,t,world=S){
 if(k==='eagle')return !!world?.tech?.[t]?.eliteEagle;
 if(k==='caravel')return eliteCaravelActive(t,world);
 if(k==='turtle')return eliteTurtleActive(t,world);
 if(k==='longship')return eliteLongshipActive(t,world);
 if(k==='camel')return imperialCamelActive(t,world);
 if(k==='batele')return !!world?.tech?.[t]?.heavyBatele;
 return !!eliteUniqueUnitUpgrade(k,t,world);
}
// Modeled land units whose pinned armour data includes Siege Weapon (20).
const LAND_SIEGE_WEAPONS=new Set(['rorStoneThrower','rorBallista','tractionTreb','warChariot','mountedTreb','rocketCart','siegeTower','ram','mang','scor','treb','bomb','houfnice','ballistaEle','orgun','husswagon']);
function ironcladRecipient(kind){return LAND_SIEGE_WEAPONS.has(kind)&&!kind.startsWith('ror')}
function civilizationUniqueUnitTargetBonus(a,target){
 if(a?.k==='mgd'&&!target.s){
  if(!LAND_SIEGE_WEAPONS.has(target.k))return 0;
  return CIV[2].baseBonus.siege+(eliteUniqueUnitUpgrade(a.k,a.t)?.bonus?.siege||0);
 }
 const civ=Number.isInteger(a?.t)?CIV[S?.civ?.[a.t]]:null;
 if(!civ||civ.uu!==a.k)return 0;
 const elite=eliteUniqueUnitUpgrade(a.k,a.t);
 if(a.k==='camelArcher')return !target.s&&SKIRM_CAV_ARCHER_KINDS.has(target.k)?civ.baseBonus.mountedArcher+(elite?.bonus?.mountedArcher||0)-genitourMountedResistance(target):0;
 if(a.k==='ghulam'){
  if(target.s)return CAVALRY_BUILDING_ATTACK_RESISTANCE.has(target.k)?0:2;
  if(target.k==='eagle'||target.k==='eagleScout')return 2;
  const archer=target.k!=='skirm'&&(ARCHARM.has(target.k)||target.k==='mamel');
  return archer?5+(elite?.bonus?.archer||0):0;
 }
 if(a.k==='ratha'&&!target.s&&target.k==='spear')return elite?2:1;
 const base=civ.baseBonus||{},extra=elite?.bonus||{};
 if(target.s)return (base.building||0)+(extra.building||0);
 let n=0;
 if(ARCHARM.has(target.k))n+=(base.archer||0)+(extra.archer||0);
 if(INFARM.has(target.k))n+=(base.infantry||0)+(extra.infantry||0);
 if(U[target.k]?.sg||target.k==='scor')n+=(base.siege||0)+(extra.siege||0);
 return n;
}
