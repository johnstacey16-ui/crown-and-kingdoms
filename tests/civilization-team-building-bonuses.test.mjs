import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {headlessGame} from './helpers/headless-game.mjs';

function fixture(){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+'\nglobalThis.runTeamBonus=code=>eval(code);',sandbox);
 const run=sandbox.runTeamBonus;
 run("kingdoms=3;startAge=3;startRes=3;start();S.civ=[0,0,0];S.age=[3,3,3];S.tech=[{},{},{}];S.dip=createDiplomacy(3);S.us=[];S.bs=[];S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));globalThis.range={k:'rng',t:0,x:16,y:16,s:2,hp:500,mh:500,done:true,q:[],rs:null};S.bs.push(range)");
 return run;
}
function close(actual,expected,label){
 assert.ok(Math.abs(actual-expected)<1e-8,label+': expected '+expected+', got '+actual);
}

test('seven declarative team bonuses affect their own production or research buildings',()=>{
 const run=fixture();
 for(const [civ,building,mode,expected] of [
  [1,'rng','train',1.1],
  [6,'siege','train',1.2],
  [17,'stable','train',1.2],
  [18,'bar','train',1.2],
  [32,'monastery','train',1.2],
  [23,'univ','research',1.8],
  [29,'smith','research',1.8],
  [26,'rng','research',1.25]
 ]){
  run('S.civ[0]='+civ+';S.tech[0]={}');
  const value=run("civilizationTeamWorkRate({k:'"+building+"',t:0},'"+mode+"','xbow')");
  close(value,expected,'civilization '+civ+' '+building+' '+mode);
  const wrong=run("civilizationTeamWorkRate({k:'tc',t:0},'train',null)");
  close(wrong,1,'unrelated Town Centre');
 }
 close(run("civilizationTeamWorkRate({k:'tc',t:0},'research','age')"),1,'age advances are excluded');
});

test('alliances grant dynamic team bonuses without duplicate same-civilization stacking',()=>{
 const run=fixture();
 run('S.civ=[0,1,1]');
 close(run("trainRate(range,'arc')"),1,'no allied civilization');
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 close(run("trainRate(range,'arc')"),1.1,'one allied Briton');
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 close(run("trainRate(range,'arc')"),1.1,'two allied Britons do not stack');
 run('S.civ[2]=26');
 close(run("trainRate(range,'arc')"),1.1,'Portuguese bonus does not speed unit training');
 close(run("civilizationTeamWorkRate(range,'research','xbow')"),1.1*1.25,'different bonuses combine on research');
 assert.equal(run("setDiplomacy(0,1,'neutral')"),true);
 close(run("civilizationTeamWorkRate(range,'research','xbow')"),1.25,'neutral team loses Briton bonus');
 assert.equal(run("setDiplomacy(0,2,'enemy')"),true);
 close(run("civilizationTeamWorkRate(range,'research','xbow')"),1,'hostile team loses Portuguese bonus');
});

test('live building ticks consume training and research queues at allied rates',()=>{
 const run=fixture();
 run('S.civ=[1,26,0];S.dip=createDiplomacy(3)');
 const trained=run("range.q=[{k:'arc',t:20}];upB(range,1);range.q[0].t");
 close(trained,18.9,'Briton training duration decreases by 1.1');
 run("range.q=[];range.rs={k:'xbow',t:20};upB(range,1)");
 close(run('range.rs.t'),18.9,'Briton research advances by 1.1');
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 run('upB(range,1)');
 close(run('range.rs.t'),18.9-1.375,'allied Portuguese research bonus applies next tick');
 run('range.rs=null;range.q=[];S.tech[0].cons=1');
 close(run("trainRate(range,'arc')"),1.1*4/3,'Conscription still stacks with team training speed');
});

test('Goth Barracks team speed stacks with completed Perfusion without repeated civ bonuses',()=>{
 const run=fixture();
 run('S.civ=[18,18,0];S.tech[0].perfusion=1');
 close(run("trainRate({k:'bar',t:0},'mil')"),2*1.2,'Perfusion and Goth team bonus combine');
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 close(run("trainRate({k:'bar',t:0},'mil')"),2*1.2,'duplicate Goth ally cannot stack again');
 run('S.tech[0].perfusion=0');
 close(run("trainRate({k:'bar',t:0},'mil')"),1.2,'team bonus remains without Perfusion');
});

test('Aztec relic team bonus scales live Monastery gold only while allied',()=>{
 const run=fixture();
 run("S.civ=[0,19,19];globalThis.monastery={k:'monastery',t:0,x:25,y:25,s:3,hp:600,mh:600,done:true,q:[],rs:null};S.bs.push(monastery);S.rel=[{m:monastery}]");
 const tick=()=>run('(()=>{const gold=S.res[0].g;upB(monastery,1);return S.res[0].g-gold})()');
 close(tick(),.5,'no Aztec team bonus while hostile');
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 close(tick(),2/3,'one allied Aztec raises relic gold by one third');
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 close(tick(),2/3,'two allied Aztecs still grant only one team bonus');
 assert.equal(run("setDiplomacy(0,1,'neutral')"),true);
 close(tick(),2/3,'remaining allied Aztec still grants bonus');
 assert.equal(run("setDiplomacy(0,2,'enemy')"),true);
 close(tick(),.5,'bonus is revoked when the alliance ends');
 run('S.civ[0]=19');
 close(tick(),2/3,'Aztec owner benefits from own team bonus');
});

test('Spanish trade team bonus scales both Trade Cart and Trade Cog cargo exactly once',()=>{
 const run=fixture();
 run('S.civ=[0,14,14]');
 close(run('tradeTripGold({t:0,k:"cart"},100)'),35,'unaligned standard trade');
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 close(run('tradeTripGold({t:0,k:"cart"},100)'),44,'allied Spanish trade cart');
 close(run('tradeTripGold({t:0,k:"cog"},100)'),44,'allied Spanish trade cog');
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 close(run('tradeTripGold({t:0},100)'),44,'duplicate Spanish alliance does not compound');
 run('S.civ[0]=13;S.tech[0].ut13p=1');
 close(run('tradeTripGold({t:0},100)'),49,'Grand Trunk Road and Spanish team bonus combine');
 assert.equal(run("setDiplomacy(0,1,'enemy')"),true);
 assert.equal(run("setDiplomacy(0,2,'neutral')"),true);
 close(run('tradeTripGold({t:0},100)'),39,'only own completed research remains');
});

test('Portuguese team research applies to ordinary technologies, never age advances',()=>{
 const run=fixture();
 run("S.civ=[26,0,0];globalThis.tc={k:'tc',t:0,x:25,y:25,s:3,hp:1000,mh:1000,done:true,q:[],rs:{k:'age',t:20}};S.bs.push(tc)");
 run('upB(tc,1)');
 close(run('tc.rs.t'),19,'Portuguese Age advance remains standard speed');
 run("tc.rs={k:'loom',t:20};upB(tc,1)");
 close(run('tc.rs.t'),18.75,'Portuguese ordinary technology researched 25% faster');
 run("S.civ[0]=0;tc.rs={k:'loom',t:20};upB(tc,1)");
 close(run('tc.rs.t'),19,'research bonus disappears for a different civilization');
});

test('Khmer Scorpion range follows alliances without stacking and stays limited to the Scorpion line',()=>{
 const run=fixture();
 run('S.civ=[0,12,12]');
 const base=run('U.scor.rng');
 assert.equal(run("attackRange({k:'scor',t:0})"),base);
 assert.equal(run("attackRange({k:'scor',t:1})"),base+1,'Khmer owners always receive the bonus');
 run("setDiplomacy(0,1,'ally');setDiplomacy(0,2,'ally')");
 assert.equal(run("attackRange({k:'scor',t:0})"),base+1,'two Khmer allies give one bonus');
 for(const kind of ['ballistaEle','mang','arc'])
  assert.equal(run(`attackRange({k:'${kind}',t:0})`),run(`U.${kind}.rng`),kind);
 assert.equal(run("attackMinimumRange({k:'scor',t:0})"),2);
 run("setDiplomacy(0,1,'neutral');setDiplomacy(0,2,'enemy')");
 assert.equal(run("attackRange({k:'scor',t:0})"),base);
 assert.equal(run('U.scor.rng'),base);
});

test('Scorpions and researched Heavy Scorpions can fire at the Khmer team range',()=>{
 const run=fixture();
 run(`S.civ=[0,0,12];S.bs=[];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.el.fill(0);S.nd.fill(null);
  globalThis.workshop=addB(0,'siege',18,18,true);
  globalThis.scorpion=addU(0,'scor',24,24);
  globalThis.enemy=addU(1,'vil',24+U.scor.rng+.5,24);
  globalThis.tryShot=()=>{
   S.pj=[];enemy.hp=100;
   Object.assign(scorpion,{o:'a',tg:enemy,st:2,cd:0,wind:0});
   for(let step=0;step<60&&!S.pj.length;step++)upU(scorpion,DT);
   const shots=S.pj.length;pjs(1);return shots;
  }`);
 assert.equal(run('tryShot()'),0,'the original range cannot reach');
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 assert.equal(run('tryShot()'),1);
 assert.equal(run('scorpion.x'),24,'stand-ground Scorpions do not close distance');
 const baseDamage=100-run('enemy.hp');
 assert.ok(baseDamage>0);
 assert.equal(run("research(workshop,'heavyScorp')"),true);
 run('upB(workshop,TE.heavyScorp.t+1)');
 assert.equal(run('S.tech[0].heavyScorp'),1);
 assert.equal(run('tryShot()'),1);
 assert.equal(100-run('enemy.hp'),baseDamage+4);
 assert.equal(run("saveG(false,'khmer-scorpion-team')"),true);
 assert.equal(run("loadG(false,'khmer-scorpion-team')"),true);
 run("scorpion=S.us.find(u=>u.k==='scor'&&u.t===0);enemy=S.us.find(u=>u.k==='vil'&&u.t===1)");
 assert.equal(run('tryShot()'),1,'restored alliance still extends real combat range');
 run("setDiplomacy(0,2,'neutral')");
 assert.equal(run('tryShot()'),0);
});

test('Indian allies give eligible mounted units one building bonus and withdraw it with the alliance',()=>{
 const run=fixture();
 run("S.civ=[0,13,13];S.el.fill(0);globalThis.target=addB(2,'house',30,30,true);globalThis.castle=addB(2,'castle',36,30,true);globalThis.wall=addB(2,'wall',36,37,true);globalThis.palisade=addB(2,'palisade',38,37,true);globalThis.indianCamel=addU(0,'camel',29,29)");
 const damage=()=>run('(()=>{target.hp=500;dmgT(indianCamel,target);return 500-target.hp})()');
 const baseline=damage();
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 assert.equal(damage(),baseline+2);
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 assert.equal(run('cavalryTeamBuildingAttack(indianCamel,target)'),2);
 assert.equal(run("setDiplomacy(0,2,'enemy')"),true);
 assert.equal(damage(),baseline+2);
 for(const kind of ['scout','winged','camel','camelscout','mamel','flamecamel','knight','arc'])
  assert.equal(run("cavalryTeamBuildingAttack({k:'"+kind+"',t:0},target)"),['knight','arc'].includes(kind)?0:2,kind);
 assert.equal(run('cavalryTeamBuildingAttack(indianCamel,castle)'),0);
 assert.equal(run('cavalryTeamBuildingAttack(indianCamel,wall)'),0);
 assert.equal(run('cavalryTeamBuildingAttack(indianCamel,palisade)'),2);
 assert.equal(run("setDiplomacy(0,1,'neutral')"),true);
 assert.equal(damage(),baseline);
 run('S.civ[0]=13');
 assert.equal(damage(),baseline+2);
});

test('Caravanserai coverage heals and speeds allied Trade Carts without stacking or persisting outside the aura',()=>{
 const run=fixture();
 run(`S.civ=[4,13,0];setDiplomacy(0,2,'ally');setDiplomacy(1,2,'ally');
  for(let y=16;y<44;y++)for(let x=16;x<44;x++){const i=y*W+x;S.g[i]=0;S.gt[i]=0;S.wt[i]=0;S.nd[i]=null;}
  globalThis.inn=addB(0,'caravanserai',20,20,false);
  globalThis.otherInn=addB(1,'caravanserai',26,20,false);
  globalThis.cart=addU(2,'cart',25,22),ownCart=addU(0,'cart',25,22),cog=addU(2,'cog',25,22);
  cart.tradePaused=true;cart.hp=10;cog.hp=10;cog.tradePaused=true;`);
 assert.equal(run('caravanseraiAuraActive(cart)'),false,'foundations have no aura');
 run('inn.done=true;otherInn.done=true');
 assert.equal(run('caravanseraiAuraActive(ownCart)'),true,'owned carts receive the aura');
 close(run('unitSpeed(cart)/U.cart.sp'),1.2,'two overlapping auras grant one speed bonus');
 assert.equal(run('caravanseraiAuraActive(cog)'),false,'Trade Cogs are excluded');
 run('upU(cart,2);upU(cog,2)');
 assert.equal(run('cart.hp'),12);
 assert.equal(run('cog.hp'),10);
 run('cart.tradePaused=false;cart.manualTradeMove=true;cart.o="m";cart.p=[[25.5,25.5]];globalThis.x=cart.x;globalThis.y=cart.y;upU(cart,.1)');
 close(run('Math.hypot(cart.x-x,cart.y-y)'),run('U.cart.sp')*.12,'cart movement uses the speed bonus');
 run('otherInn.hp=0;cart.x=30;cart.y=22');
 assert.equal(run('caravanseraiAuraActive(cart)'),true,'exact eight-tile boundary is covered');
 run('cart.x=30.001');
 close(run('unitSpeed(cart)/U.cart.sp'),1,'the bonus ends outside eight tiles');
 run('cart.x=25;cart.tradePaused=true;cart.hp=mhp(cart)-.25;upU(cart,1)');
 assert.equal(run('cart.hp'),run('mhp(cart)'),'healing caps at full health');
 assert.equal(run("saveG(false,'caravanserai')&&loadG(false,'caravanserai')"),true);
 run("cart=S.us.find(u=>u.k==='cart'&&u.t===2);inn=S.bs.find(b=>b.k==='caravanserai'&&b.t===0)");
 close(run('unitSpeed(cart)/U.cart.sp'),1.2,'same-build reload restores coverage from the world');
 run("setDiplomacy(0,2,'neutral');cart.hp=10;upU(cart,1)");
 assert.equal(run('cart.hp'),10,'neutral carts gain neither effect');
 close(run('unitSpeed(cart)/U.cart.sp'),1,'speed returns to normal when allied status ends');
 run("setDiplomacy(0,2,'enemy')");
 assert.equal(run('caravanseraiAuraActive(cart)'),false,'hostile carts are excluded');
});

test('the solo villager menu places a Caravanserai and AI places one beside an active Market',()=>{
 const run=fixture();
 run(`S.civ=[13,4,0];setDiplomacy(1,2,'ally');
  for(let y=14;y<46;y++)for(let x=14;x<48;x++){const i=y*W+x;S.g[i]=0;S.gt[i]=0;S.wt[i]=0;S.nd[i]=null;S.ex[i]=1;}
  S.sel=[addU(0,'vil',17.5,24.5)];S.age[0]=2;openMenu();`);
 assert.match(run("menu.items.find(o=>o.l==='Caravanserai').lk"),/Imperial Age/);
 run("S.age[0]=3;menu.items.find(o=>o.l==='Caravanserai').fn();[cur.x,cur.y]=w2s(20,29);E=[];E[0]=true;P=[];playCtl(0)");
 assert.equal(run("S.bs.some(b=>b.k==='caravanserai'&&b.t===0&&b.x===18&&b.y===27&&!b.done)"),true);
 assert.equal(run('S.res[0].w'),9825);
 assert.equal(run('S.res[0].s'),9950);
 run(`addB(1,'tc',21,17,true);
  globalThis.home=addB(1,'market',28,26,true);globalThis.partner=addB(2,'market',41,31,true);
  addU(1,'vil',26.5,24.5);globalThis.aiCart=addU(1,'cart',29.5,30.5);
  S.ai[1].cd=0;aiTeam(1,1/30);`);
 assert.equal(run("S.bs.some(b=>b.k==='caravanserai'&&b.t===1)"),false,'idle carts do not trigger AI construction');
 assert.equal(run('assignTradeRoute(aiCart,partner,home)'),true);
 run('S.ai[1].cd=0;aiTeam(1,1/30)');
 const count=run("S.bs.filter(b=>b.k==='caravanserai'&&b.t===1).length");
 assert.equal(count,1);
 assert.equal(run("S.bs.some(b=>b.k==='caravanserai'&&b.t===1&&Math.hypot(b.x+b.s/2-home.x-home.s/2,b.y+b.s/2-home.y-home.s/2)<=8)"),true);
});

test('Saracens grant foot archers and Skirmishers building damage through live projectile impacts',()=>{
 const run=fixture();
 run(`S.civ=[0,8,8];S.el.fill(0);
  globalThis.target=addB(2,'house',30,30,true);
  globalThis.castle=addB(2,'castle',38,30,true);
  globalThis.archer=addU(0,'arc',27.5,30.5);
  globalThis.defender=addU(2,'vil',28.5,27.5);
  globalThis.damageAgainst=(kind,victim)=>{
   victim.hp=500;
   dmgT({k:kind,t:0,x:archer.x,y:archer.y},victim);
   return 500-victim.hp;
  };
  globalThis.shoot=()=>{
   S.pj=[];target.hp=500;
   hit(archer,target);
   pjs(1);
   return 500-target.hp;
  }`);
 const eligible=['arc','xbow','skirm','lbow','chuko','genoa','plumed','rattan','composite'];
 const excluded=['cavarch','eled','slinger','hcan','scor'];
 const hit=(kind,target='target')=>run(`damageAgainst('${kind}',${target})`);
 const before=new Map([...eligible,...excluded].map(kind=>[kind,hit(kind)]));
 const boosted=kind=>run(`Math.max(0,U.${kind}.dmg-combatArmor(target,'p'))+2`);
 const againstUnit=hit('arc','defender');
 assert.equal(hit('arc','castle'),1);
 assert.equal(run('shoot()'),before.get('arc'));
 assert.equal(run("setDiplomacy(0,1,'ally')"),true);
 for(const kind of eligible)
  assert.equal(hit(kind),boosted(kind),kind);
 for(const kind of excluded)
  assert.equal(hit(kind),before.get(kind),kind);
 assert.equal(hit('arc','defender'),againstUnit);
 assert.equal(hit('arc','castle'),2,'building armour does not absorb class damage');
 assert.equal(run('shoot()'),boosted('arc'));
 assert.equal(run("setDiplomacy(0,2,'ally')"),true);
 assert.equal(run("civilizationTeamBonusAdd(0,'footArcherBuildingAttack')"),2);
 assert.equal(hit('arc'),0,'allied buildings cannot be damaged');
 run("setDiplomacy(0,2,'enemy')");
 assert.equal(run("saveG(false,'saracen-archers')&&loadG(false,'saracen-archers')"),true);
 run("archer=S.us.find(u=>u.k==='arc'&&u.t===0);target=S.bs.find(b=>b.k==='house'&&b.t===2)");
 assert.equal(run('shoot()'),boosted('arc'));
 assert.equal(run("setDiplomacy(0,1,'neutral')"),true);
 assert.equal(run('shoot()'),before.get('arc'));
 run('S.civ[0]=8');
 assert.equal(run('shoot()'),boosted('arc'));
});

test('Turkish mining, Scout armour and gunpowder training bonuses stay within their eligible units and teams',()=>{
 const run=fixture();
 run(`S.civ=[18,9,9];S.tech[0].gmine=1;S.tech[1].gmine=1;
  globalThis.gunRange=range;gunRange.q=[{k:'hcan',t:40}]`);
 const rates=kind=>run(`[gm({k:'vil',t:0},{k:'${kind}'}),gm({k:'vil',t:1},{k:'${kind}'})]`);
 close(rates('g')[1],rates('g')[0]*1.25,'Turkish Gold Mining stacks with the faction rate');
 for(const kind of ['s','w','f'])close(rates(kind)[1],rates(kind)[0],kind);
 for(const tech of [{},{lcav:1},{lcav:1,huss:1,armC:1}]){
  run(`S.tech[0]=${JSON.stringify(tech)};S.tech[1]=${JSON.stringify(tech)}`);
  for(const kind of ['scout','knight','camel'])for(const armor of ['m','p']){
   const value=team=>run(`combatArmor({k:'${kind}',t:${team}},'${armor}')`);
   assert.equal(value(1)-value(0),kind==='scout'&&armor==='p'?1:0);
  }
 }
 close(run("trainRate(range,'hcan')"),1,'without a Turkish ally');
 assert.equal(run("setDiplomacy(0,1,'ally');setDiplomacy(0,2,'ally')"),true);
 close(run("trainRate(range,'hcan')"),1.25,'allied Turks grant the bonus once');
 close(run("trainRate({k:'dock',t:0},'cgal')"),1.25,'gunpowder ships are eligible');
 close(run("trainRate({k:'castle',t:1},'jan')"),1.25,'Turkish owners receive the bonus');
 close(run("trainRate(range,'arc')"),1,'ordinary archers retain the usual rate');
 close(run("civilizationTeamWorkRate(range,'research','chem')"),1,'the team bonus applies only to training');
 run('upB(gunRange,4)');
 assert.equal(run('gunRange.q[0].t'),35);
 run("setDiplomacy(0,1,'neutral');setDiplomacy(0,2,'enemy');upB(gunRange,4)");
 assert.equal(run('gunRange.q[0].t'),31);
});

test('Lithuanian allies accelerate active Monastery queues once until the last alliance ends',()=>{
 for(const queue of ['q','rs']){
  const run=fixture();
  run("S.civ=[0,32,32];globalThis.house=addB(0,'monastery',30,30,true)");
  const remaining=queue==='q'?'house.q[0].t':'house.rs.t';
  run(queue==='q'?"house.q=[{k:'mon',t:20}]":"house.rs={k:'sanctity',t:20}");
  const tick=()=>run('upB(house,1);'+remaining);
  close(tick(),19,'unallied');
  run("setDiplomacy(0,1,'ally');setDiplomacy(0,2,'ally')");
  close(tick(),17.8,'duplicate allies do not stack');
  run("setDiplomacy(0,1,'neutral')");
  close(tick(),16.6,'one ally remains');
  run("setDiplomacy(0,2,'enemy')");
  close(tick(),15.6,'normal rate resumes');
 }
});


test('Korean stone mining increases live collection only for its own working villagers',()=>{
 const run=fixture();
 run("S.civ=[24,18,18];S.tech=[{smine:1},{smine:1},{}];S.nodes=[];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.ex.fill(1);S.vs.fill(1);globalThis.nodes=[addN('s',30,30,300),addN('s',40,30,300)];globalThis.workers=[addU(0,'vil',29.5,30.5),addU(1,'vil',39.5,30.5)];for(let i=0;i<2;i++)Object.assign(workers[i],{o:'g',ct:'s',tg:nodes[i]});setDiplomacy(0,1,'ally');for(const v of workers)upU(v,1)");
 close(run('workers[0].car'),run('workers[1].car')*1.12,'personal stone rate');
 for(let i=0;i<2;i++)close(run('300-nodes['+i+'].amt'),run('workers['+i+'].car'),'finite node extraction');
 for(const kind of ['f','w','g'])close(run("gm({k:'vil',t:0},{k:'"+kind+"'})"),run("gm({k:'vil',t:1},{k:'"+kind+"'})"),kind);
});

test('allied Korean towers narrow their blind zone without stacking or affecting other defences',()=>{
 const run=fixture();
 run("S.civ=[0,24,24];S.tech=[{},{},{}];S.g.fill(0);S.gt.fill(0);S.wt.fill(0);S.nd.fill(null);S.el.fill(0);S.ex.fill(1);S.vs.fill(1);globalThis.tower=addB(0,'tower',30,30,true);globalThis.raider=addU(2,'mil',32.8,31);globalThis.shooter={k:'tw',t:0,x:31,y:31}");
 const selected=()=>run("defenceTarget(tower,shooter,attackRange(shooter))===raider");
 assert.equal(selected(),false);
 run('S.pj=[];tower.cd=0;upB(tower,1)');
 assert.equal(run('S.pj.length'),0);
 run("setDiplomacy(0,1,'ally')");
 assert.equal(selected(),true);
 run('tower.cd=0;upB(tower,1)');
 assert.equal(run('S.pj.some(p=>p.t===raider)'),true);
 const health=run('raider.hp');
 run('pjs(10)');
 assert.ok(run('raider.hp')<health,'the shared target rule affects actual defensive fire');
 run("setDiplomacy(0,2,'ally')");
 assert.equal(selected(),false,'allied units are not enemies');
 run("setDiplomacy(0,2,'enemy');S.civ[2]=0;S.civ[0]=24;raider.x=32.6");
 assert.equal(selected(),false,'two Korean kingdoms do not stack');
 run('raider.x=32.8');
 assert.equal(selected(),true);
 run("globalThis.castle=addB(0,'castle',40,40,true);raider.x=44.8;raider.y=42;globalThis.castleShooter={k:'cs',t:0,x:42,y:42}");
 assert.equal(run('defenceTarget(castle,castleShooter,attackRange(castleShooter))'),null);
 run("S.civ[0]=0;setDiplomacy(0,1,'neutral');raider.x=32.8;raider.y=31");
 assert.equal(selected(),false);
 run('S.tech[0].murderHoles=1');
 assert.equal(selected(),true,'existing research removes the remaining blind zone');
});

test('Persian Caravanserai speeds a researched allied trade round trip without multiplying cargo',()=>{
 const run=fixture();
 run(`S.civ=[4,0,0];S.tech[2].caravan=1;setDiplomacy(0,2,'ally');setDiplomacy(1,2,'ally');
  for(let y=10;y<40;y++)for(let x=10;x<50;x++){const i=y*W+x;S.g[i]=0;S.gt[i]=0;S.wt[i]=0;S.nd[i]=null}
  const home=addB(2,'market',16,22,true),partner=addB(1,'market',40,22,true);
  const inn=addB(0,'caravanserai',27,17,true);
  globalThis.trip=enabled=>{
   inn.done=enabled;
   const cart=addU(2,'cart',19.5,23.5),balance=S.res[2].g;
   cart.hp=10;
   if(!assignTradeRoute(cart,partner,home))throw Error('unreachable partner');
   let ticks=0;
   while(S.res[2].g===balance&&ticks<1800){upU(cart,1/30);ticks++}
   S.us.splice(S.us.indexOf(cart),1);
   return {ticks,hp:cart.hp,gold:S.res[2].g-balance};
  }`);
 const control=run('trip(false)'),supported=run('trip(true)');
 assert.ok(control.gold>0);
 assert.equal(supported.gold,control.gold);
 assert.equal(control.hp,10);
 assert.ok(supported.hp>control.hp);
 assert.ok(supported.ticks<control.ticks);
});

test('Chinese farm food is fixed at planting and reseeding, separate from allied farm research',()=>{
 const run=fixture();
 run(`S.civ=[34,10,10];S.nodes=[];S.nd.fill(null);S.g.fill(0);S.wt.fill(0);
  globalThis.mill=addB(0,'mill',36,40,true);
  globalThis.plant=x=>plantFarm(0,x,44);
  globalThis.oldFarm=plant(40)`);
 assert.equal(run('farmFood(1)'),193);
 assert.equal(run('oldFarm.amt'),175);
 run("setDiplomacy(0,1,'ally');setDiplomacy(0,2,'ally');globalThis.newFarm=plant(41)");
 assert.equal(run('newFarm.amt'),193,'two Chinese allies supply one bonus');
 assert.equal(run("newFarm.amt-=20;research(mill,'coll')"),true);
 run('upB(mill,mill.rs.t+.1)');
 assert.equal(run('oldFarm.amt'),344,'research does not grant food from a later alliance');
 assert.equal(run('newFarm.amt'),378-20,'research scales the planted capacity once');
 run("setDiplomacy(0,1,'neutral');setDiplomacy(0,2,'enemy')");
 assert.equal(run('newFarm.amt'),358);
 assert.equal(run('farmFood(0)'),344);
 run('newFarm.amt=0;S.res[0].w=60;step(1/30)');
 assert.equal(run('newFarm.amt'),344);
 assert.equal(run('S.res[0].w'),0);
 run("setDiplomacy(0,1,'ally');newFarm.amt=0;S.res[0].w=60;step(1/30)");
 assert.equal(run('newFarm.amt'),378);
});

test('Slavic housing follows live barracks, ranges, stables and workshops only while allied',()=>{
 const run=fixture();
 run(`S.civ=[0,16,16];popLimit=200;
  for(const k of ['bar','stable','siege','castle','dock','tower','monastery'])S.bs.push({...range,k});
  S.bs.push({...range,hp:0},{...range,done:false},{...range,t:1})`);
 assert.equal(run('capOf(0)'),10);
 assert.equal(run('capOf(1)'),15);
 run("setDiplomacy(0,1,'ally');setDiplomacy(0,2,'ally')");
 assert.equal(run('capOf(0)'),30);
 run("setDiplomacy(0,1,'neutral');range.hp=0");
 assert.equal(run('capOf(0)'),25);
 run("S.civ[1]=37;setDiplomacy(0,1,'ally')");
 assert.equal(run('capOf(0)'),30,'Dravidian dock housing stacks independently');
 run('popLimit=23');
 assert.equal(run('capOf(0)'),23);
 run("setDiplomacy(0,2,'enemy')");
 assert.equal(run('capOf(0)'),15);
});

test('Slavic Workshop discount is personal, preserves the catalogue and refunds the exact price',()=>{
 const run=fixture();
 run("S.civ=[16,0,0];setDiplomacy(0,1,'ally');range.k='siege';S.tech[0].chem=1");
 for(const [kind,w,g] of [['ram',136,64],['mang',136,115],['scor',64,64],['siegeTower',85,102],['bomb',191,191]]){
  const price=JSON.parse(run("JSON.stringify(unitTrainingCost(1,'"+kind+"',[0,16]))"));
  assert.deepEqual(price,{w,g});
  assert.equal(run("unitTrainingCost(1,'"+kind+"')===U."+kind+".cost"),true);
  run('S.res[0]={w:'+w+',g:'+(g-1)+'}');
  assert.equal(run("train(range,'"+kind+"')"),false);
  assert.equal(run("S.res[0].g++;train(range,'"+kind+"')"),true);
  assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{w:0,g:0});
  assert.equal(run('cancelQ(range)'),true);
  assert.deepEqual(JSON.parse(run('JSON.stringify(S.res[0])')),{w,g});
 }
 assert.equal(run("unitTrainingCost(0,'treb')===U.treb.cost"),true);
 assert.equal(run("U.ram.cost.w"),160);
});

test('Goth infantry discount follows age, preserves previous queue payments and applies at both Huskarl producers',()=>{
 const run=fixture();
 run(`S.civ=[18,0,15];S.tech[0].ut18=1;setDiplomacy(0,2,'ally');
  globalThis.bar=addB(0,'bar',12,12,true);
  globalThis.fort=addB(0,'castle',23,23,true);
  globalThis.startingStock=JSON.stringify(S.res[0])`);
 for(const [age,food,gold] of [[0,43,17],[1,40,16],[2,38,15],[3,35,14]]){
  run('S.age[0]='+age);
  assert.deepEqual(JSON.parse(run("JSON.stringify(unitTrainingCost(0,'mil'))")),{f:food,g:gold});
  assert.equal(run("unitTrainingCost(1,'mil').f"),50);
  assert.equal(run("unitTrainingCost(0,'arc').w"),run('U.arc.cost.w'));
 }
 run('S.age[0]=2');
 assert.equal(run("train(bar,'spear')"),true);
 assert.equal(run('S.res[0].f'),10000-26);
 assert.equal(run('S.res[0].w'),10000-19);
 run('S.age[0]=3');
 assert.equal(run('cancelQ(bar)'),true);
 assert.equal(run('JSON.stringify(S.res[0])===startingStock'),true);
 assert.equal(run("unitTrainingCost(0,'condottiero').f"),Math.round(run('U.condottiero.cost.f')*.7));
 for(const producer of ['bar','fort']){
  assert.equal(run("train("+producer+",'huskarl')"),true);
  assert.equal(run('S.res[0].f'),10000-35);
  assert.equal(run('S.res[0].g'),10000-21);
  assert.equal(run("cancelQ("+producer+")"),true);
 }
});

test('Goth Loom is an instant paid order with a distinct tree label and one health grant',()=>{
 const run=fixture();
 run(`S.civ=[18,0,0];S.age=[0,0,0];S.res[0].g=49;
  globalThis.tc=addB(0,'tc',12,12,true);
  globalThis.worker=addU(0,'vil',15,15);worker.hp-=6;
  globalThis.loomOffer=t=>technologyTreeModel(t,S).buildings.find(b=>b.id==='tc').research.find(r=>r.id==='loom')`);
 assert.equal(run("treeTimeLabel(loomOffer(0))"),'Instant');
 assert.equal(run("loomOffer(0).duration"),0);
 assert.equal(run("loomOffer(0).cost.g"),50);
 assert.equal(run("loomOffer(1).duration"),25);
 assert.equal(run("research(tc,'loom')"),false);
 run('S.res[0].g=100');
 assert.equal(run("research(tc,'loom')"),true);
 assert.equal(run("tc.rs==null&&S.tech[0].loom===1"),true);
 assert.equal(run("research(tc,'loom')"),false);
 assert.equal(run('S.res[0].g'),50);
 assert.equal(run('worker.hp'),run('U.vil.hp+15-6'));
 assert.equal(run("addU(0,'vil',17,17).hp"),run('U.vil.hp+15'));
 assert.equal(run('loomOffer(0).state'),'researched');
 assert.equal(run("train(tc,'vil')"),true);
});

test('Imperial Goth housing adds ten owner spaces and respects the match ceiling',()=>{
 const run=fixture();
 run("S.civ=[18,0,0];S.age[0]=2;setDiplomacy(0,1,'ally');popLimit=100");
 assert.equal(run('capOf(0)'),10);
 run('S.age[0]=3');
 assert.equal(run('capOf(0)'),20);
 assert.equal(run('capOf(1)'),10);
 run('popLimit=15');
 assert.equal(run('capOf(0)'),15);
});

test('Aztec Villagers carry three extra resources independently of research, allies and Fishing Ships',()=>{
 const run=fixture();
 run("S.civ=[19,0,0];setDiplomacy(0,1,'ally')");
 for(const tech of [{},{wheel:1,handcart:1,carry:1,quarryHaulage:1,smine:1}]){
  run(`S.tech[0]=${JSON.stringify(tech)};S.tech[1]=${JSON.stringify(tech)}`);
  for(const [kind,node] of [['vil',{k:'s'}],['vil',{k:'w'}],['vil',{k:'g'}],
    ['vil',{k:'f',an:1}],['vil',{k:'f',fm:1}],['fish',{k:'f',fi:1}]]){
   const capacity=t=>run(`gatherCapacity({t:${t},k:'${kind}',tg:${JSON.stringify(node)}})`);
   assert.equal(capacity(0)-capacity(1),kind==='vil'?3:0);
  }
 }
});

test('Aztec military training speeds up eligible queues and their previews without accelerating research or Monks',()=>{
 const run=fixture();
 run("S.civ=[19,1,0];setDiplomacy(0,1,'ally')");
 for(const [site,unit] of [['bar','eagle'],['siege','ram'],['dock','gal'],['castle','jaguar']])
  close(run(`trainRate({k:'${site}',t:0},'${unit}')`),1.15,unit);
 for(const [site,unit] of [['tc','vil'],['monastery','mon'],['dock','fish'],['dock','trn'],['dock','cog'],['market','cart']])
  close(run(`trainRate({k:'${site}',t:0},'${unit}')`),1,unit);
 close(run("trainRate({k:'bar',t:1},'mil')"),1,'allies retain normal speed');
 close(run("buildingResearchRate(range,'xbow')"),1.1,'only allied Britons affect research');
 assert.equal(run("train(range,'arc')"),true);
 const work=run('U.arc.t');
 close(run('range.q[0].t'),work,'initial unscaled work');
 const preview=()=>run("technologyTreeModel(0,S).buildings.find(b=>b.id==='rng').units.find(u=>u.id==='arc').duration");
 close(preview(),work/(1.15*1.1),'preview with an ally');
 run("upB(range,2);setDiplomacy(0,1,'neutral');S.tech[0].cons=1;upB(range,3)");
 close(run('range.q[0].t'),work-2*1.15*1.1-3*1.15*4/3,'live queue reflects diplomacy and Conscription');
 close(preview(),work/(1.15*4/3),'updated preview');
});

test('Mayan Archer and Plumed Archer prices follow age and cancellation restores the actual purchase',()=>{
 const run=fixture();
 run("S.civ=[20,1,0];globalThis.fort=addB(0,'castle',26,26,true)");
 for(const [age,w,g] of [[1,23,41],[2,20,36],[3,18,32]]){
  run('S.age[0]='+age);
  for(const k of ['arc','xbow']){
   assert.deepEqual(JSON.parse(run("JSON.stringify(unitTrainingCost(0,'"+k+"'))")),{w,g});
   assert.equal(run("unitTrainingCost(1,'"+k+"').w"),25);
  }
  for(const k of ['skirm','cavarch','eagle'])
   assert.equal(run("unitTrainingCost(0,'"+k+"')===U."+k+".cost"),true);
 }
 run("S.age[0]=2");
 assert.equal(run("train(fort,'plumed')"),true);
 assert.equal(run('S.res[0].w'),9956);
 assert.equal(run('S.res[0].g'),9956);
 run("S.age[0]=3");
 assert.deepEqual(JSON.parse(run("JSON.stringify(unitTrainingCost(0,'plumed'))")),{w:39,g:39});
 assert.equal(run('cancelQ(fort)'),true);
 assert.equal(run('S.res[0].w'),10000);
 assert.equal(run('S.res[0].g'),10000);
 run("fort.q.push({k:'plumed',t:7,paidCost:{f:55,w:40}});pay(0,{f:55,w:40})");
 assert.equal(run('cancelQ(fort)'),true);
 assert.equal(run('S.res[0].f'),10000);
 assert.equal(run('S.res[0].w'),10000);
 assert.equal(run('S.res[0].g'),10000);
});
