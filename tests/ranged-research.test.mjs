import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8');
const S={tech:[{},{}],civ:[0,0]};
const {B,U,TE,rangedAccuracy,attackReload,parthianTacticsApplies}=vm.runInNewContext(
 read('config')+'\n'+read('civilizations')+'\n'+read('simulation-combat-bonuses')+
 '\n;({B,U,TE,rangedAccuracy,attackReload,parthianTacticsApplies})',{S});
for(const tech of [TE.thumb,TE.parthianTactics]){
 for(const k of tech.recipients)assert.ok(U[k],k);
}
S.tech[0].thumb=1;
for(const k of TE.thumb.recipients)assert.equal(rangedAccuracy({k,t:0}),1,k);
for(const [k,factor] of Object.entries({kipchak:.9,wagon:.9,chuko:.8,arc:.85,skirm:1,genitour:1,mountedXbow:1,rathaM:1})){
 assert.equal(attackReload({k,t:0}),U[k].cd*factor,k);
 assert.equal(rangedAccuracy({k,t:1}),U[k].acc??1,k);
}
S.civ[0]=37;
assert.equal(attackReload({k:'eled',t:0}),U.eled.cd/1.25*.85);
assert.equal(attackReload({k:'skirm',t:0}),U.skirm.cd/1.25);
for(const k of ['cavarch','arambai','ratha','genitour','wagon']){
 assert.equal(parthianTacticsApplies(k,{}),false);
 assert.equal(parthianTacticsApplies(k,{parthianTactics:1}),true);
}
for(const k of ['rathaM','arc','knight'])assert.equal(parthianTacticsApplies(k,{parthianTactics:1}),false);

const policy=read('ai-policy');
const {recipients,priority}=vm.runInNewContext(policy+"\n;({recipients:AI_CASTLE_RECIPIENTS,priority:aiTechnologyPriority})",{TE,U,S,B});
for(const k of Object.keys(U)){
 assert.equal(recipients.get('parthianTactics')(k),parthianTacticsApplies(k,{parthianTactics:1}),k);
 assert.equal(recipients.get('thumb')(k),TE.thumb.recipients.includes(k),k);
}
for(const [tech,kind] of Object.entries({xbow:'arc',arb:'xbow',elsk:'skirm',imperialSkirmisher:'skirm',heavyCavArch:'cavarch'})){
 assert.ok(recipients.get(tech)(kind));
 assert.ok(!recipients.get(tech)('knight'));
}
for(const [tech,k,n] of [['thumb','kipchak',2],['parthianTactics','ratha',2],['heavyCavArch','cavarch',3],['xbow','arc',1],['arb','xbow',1],['elsk','skirm',1],['imperialSkirmisher','skirm',1]]){
 const my=Array.from({length:n-1},()=>({k,hp:20}));
 const range={k:'rng',done:true,hp:100,q:[{k}]};
 const score=()=>priority(tech,{civId:0,arm:my,my,bl:[range],vil:[],armyCounts:{ownInf:0,ownRanged:my.length,ownCav:0}});
 assert.ok(score()>0,tech);
 range.done=false;
 assert.equal(score(),0,tech);
 range.done=true;
 range.q=[{k:'knight'}];
 assert.equal(score(),0,tech);
}

const demand=vm.runInNewContext(policy+'\n;aiResearchHasDemand',{TE,U,S,B});
for(const [tech,k,n] of [['lcav','scout',1],['cavl','knight',2],['hcamel','camel',2],['imperialCamel','camel',2],['heavyBatele','batele',3],['eliteShrivamsha','shrivamsha',3]]){
 const my=Array.from({length:n-1},()=>({k,hp:10}));
 my.push({k,hp:0},{k,hp:10,ld:true});
 const stable={k:'stable',done:true,hp:100,q:[{k}]};
 const ctx={my:[],arm:my,bl:[stable],vil:[],armyCounts:{ownInf:0,ownCav:0,ownRanged:0},humanCav:0};
 const check=expected=>{
  assert.equal(demand(0,tech,ctx),expected,tech);
  assert.equal(priority(tech,ctx)>0,expected,tech);
 };
 check(true);
 if(k==='camel')assert.equal(priority(tech,{...ctx,humanCav:3}),priority(tech,ctx)+20);
 for(const change of [{done:false},{hp:0},{k:'bar'},{q:[{k:'mil'}]}]){
  const saved={...stable};
  Object.assign(stable,change);
  check(false);
  Object.assign(stable,saved);
 }
 stable.q=[];
 my.push({k,hp:10});
 check(true);
}

const grid=vm.runInNewContext(read('input-grid')+'\npcGrid');
const regionalGrid=[
 ['bar','t','train','templeGuard'],['bar','t','train','ibirapema'],
 ['bar','g','research','eliteTempleGuard'],['bar','g','research','eliteIbirapema'],
 ['monastery','w','train','templeGuard'],['monastery','b','research','eliteTempleGuard'],
 ['rng','g','train','slinger'],['rng','d','research','eliteBolas'],
 ['settlement','t','train','spear'],['settlement','g','train','skirm'],
 ['settlement','a','research','pike'],['settlement','a','research','halb'],['settlement','s','research','elsk']
];
for(const [kind,key,type,value] of regionalGrid){
 const option={type,value};assert.equal(grid.building([option],kind,key),option,kind+' '+key+' '+value);
 assert.equal(grid.building([({...option,completed:true})],kind,key),undefined);
}
const workshop=vm.runInNewContext(read('config')+'\nB.siege.rs');
for(const [key,tech,k] of [
 ['a','cappedRam','ram'],['a','siegeRam','ram'],['s','onager','mang'],['s','siegeOnager','mang'],
 ['d','heavyScorp','scor'],['f','houfniceUpgrade','bomb'],['z','siegeup','ram'],['z','siegeup','treb']
]){
 assert.ok(workshop.includes(tech));
 const entry={type:'research',value:tech};
 assert.equal(grid.building([entry],'siege',key),entry);
 const site={k:k==='treb'?'castle':'siege',hp:200,done:true,q:[{k}]};
 const ctx={civId:36,my:[],arm:[],bl:[site],vil:[],armyCounts:{ownCav:0,ownInf:0,ownRanged:0},humanSiege:3,humanInf:0};
 const check=expected=>{
  assert.equal(demand(0,tech,ctx),expected,tech);
  assert.equal(priority(tech,ctx)>0,expected,tech);
 };
 check(true);
 if(k==='scor')assert.equal(priority(tech,{...ctx,humanInf:6}),priority(tech,ctx)+25);
 for(const change of [{hp:0},{done:false},{k:'bar'},{q:[{k:'siegeTower'}]}]){
  ctx.bl=[{...site,...change}];
  check(false);
 }
 ctx.my=[{k,hp:0},{k,hp:10,ld:true}];
 check(false);
 ctx.my.push({k,hp:10});
 check(true);
}

const university=B.univ.rs.map(value=>({type:'research',value}));
for(const key of grid.rows){
 for(let option;(option=grid.building(university,'univ',key));){
  assert.ok(!option.completed);
  option.completed=true;
 }
}
assert.ok(university.every(o=>o.completed));
for(const [tech,eligible] of Object.entries({
 fw:['wall','gate'],murderHoles:['tower','castle','bombardTower'],
 heatedShot:['tower','castle','donjon','krepost','fchurch','dock'],
 gtow:['tower','donjon','fchurch'],keep:['tower','donjon','fchurch'],slit:['tower','donjon','fchurch']
})){
 for(const k of Object.keys(B)){
  const site={k,done:true,hp:100,mh:100};
  const ctx={my:[],arm:[],bl:[site],vil:[],armyCounts:{},humanShips:[{}],humanSiege:0};
  const check=expected=>{
   assert.equal(demand(0,tech,ctx),expected,tech+' '+k);
   assert.equal(priority(tech,ctx)>0,expected,tech+' '+k);
  };
  check(eligible.includes(k));
  if(!eligible.includes(k))continue;
  const normal=priority(tech,ctx);
  site.hp=50;
  assert.ok(priority(tech,ctx)>normal);
  site.hp=0;
  check(false);
  site.hp=100;
  site.done=false;
  check(false);
  site.done=true;
  ctx.humanShips=[];
  check(tech!=='heatedShot');
 }
}

for(const kind of ['monastery','fchurch']){
 const options=B[kind].rs.map(value=>({type:'research',value}));
 for(const key of grid.rows){
  for(let option;(option=grid.building(options,kind,key));)option.completed=true;
 }
 assert.ok(options.every(o=>o.completed));
}
{
 const church={k:'fchurch',done:true,hp:200,q:[{k:'warpriest'},{k:'mon'}]};
 const ctx={my:[],arm:[],vil:[],bl:[church],armyCounts:{},humanSiege:0};
 const score=k=>priority(k,ctx);
 const sanctity=score('sanctity');
 assert.equal(score('theocracy'),0);
 church.q.pop();
 assert.ok(score('sanctity')<sanctity);
 church.q=[{k:'mon'},{k:'mon'}];
 assert.ok(score('theocracy')>0);
 assert.ok(priority('redemption',{...ctx,humanSiege:1})>score('redemption'));
 church.hp=0;
 assert.equal(score('theocracy'),0);
}
{
 const monk={k:'mon',t:0,o:'i',x:0,y:0,hp:10};
 const foe={...monk,t:1,x:3,o:'v',tg:{t:0}};
 const knight={k:'knight',x:1,y:0,t:1,hp:30};
 const world={us:[monk,foe,knight],tech:[{},{}]};
 const combat=read('simulation-combat-bonuses');
 const canConvert=vm.runInNewContext(combat+'\ncanConvert',{U,S:world,isHostile:(a,b)=>a!==b});
 const assign=vm.runInNewContext(policy+'\naiAssignMonkConversions',{U,canConvert,
  conversionRange:()=>6,d2:(x,y,e)=>e.x,beginConversion:([m],e)=>m.tg=e});
 assign([monk],[knight,foe]);
 assert.equal(monk.tg,knight);
 world.tech[0].atonement=1;
 assign([monk],[knight,foe]);
 assert.equal(monk.tg,foe);
 knight.tg=monk;
 assign([monk],[knight,foe]);
 assert.equal(monk.tg,knight);
}
{
 const source=read('simulation-unit-behaviour');
 const start=source.indexOf("if((u.k==='mon'||u.k==='missionary')&&u.hp>0");
 const end=source.indexOf("if((u.k==='mon'||u.k==='missionary')&&u.o==='a')",start);
 assert.ok(start>=0&&end>start,'shared monk and missionary healing pulse is present');
 const pulse=source.slice(start,end);
 for(const healer of ['mon','missionary']){
  const units=[healer,'mil','mil','mil','ram','gal','mil','mil'].map((k,i)=>({k,t:[0,0,1,2,1,1,1,1][i],hp:8,x:i===7?5:0,y:0,ld:i===6}));
  vm.runInNewContext(source.slice(source.indexOf('function canReceiveFieldHealing'),source.indexOf('function tickWarriorPriestHealing'))+pulse,
   {U,S:{us:units},u:units[0],dt:1,mhp:()=>10,mechanicalSiege:k=>k==='ram',civilizationTeamBonusFactor:()=>1,diplomacyRelation:(a,b)=>b===1?'ally':'enemy'});
  assert.deepEqual(units.map(u=>u.hp),[8,10,10,8,8,8,8,8],healer);
 }
}

{
 const classes=readFileSync(new URL('../engine.js',import.meta.url),'utf8').split('\n')
  .filter(line=>/^const (INFARM|ARCHARM|CAVARM)=/.test(line)).join('\n');
 const world={civ:[0],age:[2],tech:[{}]};
 let offers=[],bought=[];
 const ctx={B,U,S:world,TE,rsOf:()=>offers,ageAdvanceOffer:()=>null,can:()=>true,
  researchAutomaticPrerequisite:()=>false,researchProgress:()=>({state:'available'}),
  researchCost:()=>({}),research:(b,k)=>bought.push(k)};
 const {plan,bonus}=vm.runInNewContext([classes,read('simulation-combat-bonuses'),policy,read('ai-production'),
  '({plan:aiPlanResearch,bonus:blacksmithArmorTierBonus})'].join('\n'),ctx);
 assert.equal(bonus(true,true,true,'m'),3);
 assert.equal(bonus(true,true,true,'p'),4);
 const site={k:'smith',done:true,hp:400};
 function purchase(keys,kinds,extra=[]){
  offers=keys;bought=[];
  const my=kinds.map(k=>({k,hp:10}));
  plan(0,{my,arm:my,vil:[],bl:[site,...extra],R:{},humanShips:[],composition:{}});
  return bought[0];
 }
 const options=B.smith.rs.map(value=>({type:'research',value}));
 for(const [key,kind] of Object.entries({q:'arc',w:'hcan',a:'knight',s:'mil',d:'scout'})){
  for(let i=0;i<3;i++){
   const item=grid.building(options,'smith',key);
   assert.equal(purchase([item.value],[kind]),item.value);
   assert.equal(purchase([item.value],['mon','king','fish']),undefined);
   item.completed=true;
  }
 }
 assert.ok(options.every(o=>o.completed));
 assert.equal(purchase(['atkR','armR'],['hcan']), 'armR');
 assert.equal(purchase(['armC','armR'],['ratha','rathaM']),'armR');
 assert.equal(purchase(['atkR'],['gal']),'atkR');
 assert.equal(purchase(['atkR'],[],[{k:'tower',done:true,hp:50,rs:{k:'gtow'}}]),'atkR');
 const stable={k:'stable',done:true,hp:200,q:[{k:'knight'}]};
 assert.equal(purchase(['armC'],[],[stable]),'armC');
 stable.hp=0;
 assert.equal(purchase(['armC'],[],[stable]),undefined);
 assert.equal(purchase(['armI'],['vil']),undefined);
 world.civ[0]=21;
 assert.equal(purchase(['armI'],['vil']),'armI');
 site.k='monastery';
 assert.equal(purchase(['theocracy'],['mon']),undefined);
 assert.equal(purchase(['theocracy'],['mon','mon']),'theocracy');
}

{
 const runtime=vm.runInNewContext(['config','civilizations','input-grid','simulation-building-production','ai-policy']
  .map(read).join('\n')+'\n;({CIV,pcGrid,aiTechnologyPriority})',{S});
 const {CIV,pcGrid,aiTechnologyPriority:score}=runtime;
 for(const civ of CIV.filter(c=>c.ut)){
  const keys={a:civ.elite?.k,s:civ.ut.k,d:civ.ut2?.k,f:'cons',z:'hoardings'};
  const menu=Object.values(keys).filter(Boolean).reverse().map(value=>({type:'research',value}));
  for(const [key,value] of Object.entries(keys)){
   const option=pcGrid.building(menu,'castle',key);
   assert.equal(option?.value,value,civ.n+' '+key);
   if(option)option.completed=true;
   assert.equal(pcGrid.building(menu,'castle',key),undefined);
  }
 }
 const konnik=CIV.find(c=>c.uu==='konnik').elite.k;
 assert.equal(pcGrid.building([{type:'research',value:konnik}],'krepost','a').value,konnik);
 const site={k:'stable',done:true,hp:100,mh:100,q:[]};
 const ctx={my:[],arm:[],armyCounts:{},vil:[],bl:[site],humanSiege:0};
 for(const key of ['ut0','ut39','cons']){
  site.q=[];
  const base=score(key,ctx);
  site.q=[{k:'knight'}];
  assert.ok(score(key,ctx)>base,key);
  site.q=[{k:'fish'}];
  assert.equal(score(key,ctx),base);
 }
 site.done=false;
 assert.equal(score('ut0',ctx),0);
 site.done=true;
 site.k='castle';
 for(const key of ['ut42','hoardings']){
  const base=score(key,ctx);
  assert.ok(score(key,{...ctx,humanSiege:2})>base);
  assert.equal(score(key,{...ctx,bl:[]}),0);
 }
 assert.equal(score('ut38p',ctx),0);
 assert.ok(score('ut38p',{...ctx,vil:Array(30).fill({k:'vil'})})>0);
}

{
 const choose=vm.runInNewContext(read('ai-production')+'\naiDockTrainingChoice',{S:{age:[3],tech:[{chem:1}]},aiCoastalSiegeTargets:()=>[{}]});
 const seen=new Set();
 for(const k of B.dock.tr){
  const option={type:'train',value:k};
  const key=[...grid.rows].find(key=>grid.building([option],'dock',key)===option);
  assert.ok(key&&!['t','g'].includes(key),k);
  assert.equal(grid.building([option],'dock',key,true),option);
 }
 const offers=B.dock.rs.map(value=>({type:'research',value}));
 for(const shift of [false,true])for(const key of 'zxcvb'){
  for(let item;(item=grid.building(offers,'dock',key,shift));){
   item.completed=true;
   seen.add(item.value);
  }
 }
 assert.equal(seen.size,B.dock.rs.length);
 for(const [tech,k] of [['navalHull','fish'],['navalAtk','gal'],['demolitionShip','demo'],['gillnets','fish'],['fishingLines','fish']]){
  const dock={k:'dock',done:true,hp:100,q:[{k}]};
  const ctx={my:[],arm:[],vil:[],bl:[dock]};
  assert.equal(demand(0,tech,ctx),true);
  dock.done=false;
  assert.equal(demand(0,tech,ctx),false);
  dock.done=true;dock.q=[{k:'longship'}];
  assert.equal(demand(0,tech,ctx),false);
 }
 for(const k of ['caravel','thirisadai','longship','hulk','turtle']){
  const ships=Array(3).fill({k:'gal'}),none=()=>0,one=id=>Number(id===k);
  assert.equal(choose(0,['gal',k],ships,none,none),k);
  assert.equal(choose(0,['gal',k],ships,none,one),'gal');
  assert.equal(choose(0,['gal','cgal'],[],one,one),'cgal');
  assert.equal(choose(0,['gal','cgal'],[],none,one),undefined);
 }
}

{
 const bank={f:1300,w:1200,s:1200,g:100},ai={};
 const world={t:100,px:[{f:100,w:150,s:80}],tech:[{}],civ:[0],res:[bank],ai:[ai]};
 const api=vm.runInNewContext([read('economy'),read('ai-economy'),policy,
  '({mkTrades,aiManageMarketTrade,aiResearchHasDemand})'].join('\n'),{S:world,TE,RN:{f:'Food',w:'Wood',s:'Stone'},note:()=>{}});
 const market={k:'market',done:true,hp:100};
 const balance=()=>api.aiManageMarketTrade(0,ai,[market],bank);
 balance();
 assert.deepEqual(bank,{f:1300,w:1100,s:1200,g:205});
 assert.equal(world.px[0].w,147);
 Object.assign(bank,{f:60,w:10,g:1000});
 world.t=114;balance();assert.equal(bank.w,10);
 world.t=115;balance();assert.equal(bank.w,110);
 assert.equal(bank.g,809);
 const demand=()=>api.aiResearchHasDemand(0,'guilds',{vil:[],my:[],bl:[market]});
 assert.ok(demand());
 world.civ[0]=13;world.tech[0].ut13p=1;assert.equal(demand(),false);
 world.civ[0]=0;
 const menu=api.mkTrades().reverse();
 for(const [i,key] of [...'asdzxc'].entries()){
  const item=grid.building(menu,'market',key);
  assert.equal(item.value,(i<3?'sell-':'buy-')+'fws'[i%3]);
 }
 grid.building(menu,'market','c').fn();
 assert.equal(bank.s,1300);
 assert.equal(bank.g,705);
 for(const [key,value] of [['q','cart'],['w','caravan'],['e','guilds']]){
  const option={type:key==='q'?'train':'research',value};
  assert.equal(grid.building([option],'market',key),option);
 }
}
for(const [k,kind] of [['cart','market'],['cog','dock']]){
 const depot=(t,x)=>({k:kind,t,x,y:0,hp:100,done:true,q:[],s:2});
 const world={teamN:3,bs:[depot(1,0),depot(2,20),depot(2,40)],us:[]};
 const paths=[];
 const tick=vm.runInNewContext(read('simulation-logistics')+'\ntickTrader',{
  S:world,U,isHostile:()=>false,goalNear:b=>b,d2:()=>20,walk:()=>{},
  path:(u,b)=>{paths.push(b.x);return b.x===40?null:[[b.x,0]];}
 });
 const trader={t:1,k,hp:20,tradeFromKey:'1:'+kind+':0:0',p:[],rp:0};
 tick(trader,.1);
 assert.deepEqual(paths,[40,20]);
 assert.equal(trader.tradeDestKey,'2:'+kind+':20:0');
 assert.equal(trader.p[0][0],20);
}

// Exercise the shared roster used by menus, production and host validation.
{
 const {roster,access,offers}=vm.runInNewContext(
  ['config','civilizations','kingdom'].map(read).join('\n')+
  '\n;({roster:CIV,access:CIV_ARCHERY_RESEARCH,offers:rsOf})',{S:{}});
 for(const [id,civ] of roster.entries()){
  if(civ.ruleset==='rome'||civ.ruleset==='classical'){
   assert.ok(!offers({t:0,k:'siege'},[id]).includes('houfniceUpgrade'));
   assert.ok(!offers({t:0,k:'rng'},[id]).some(k=>['heavyMountedXbow','imperialSkirmisher'].includes(k)));
   continue;
  }
  const siege=offers({t:0,k:'siege'},[id]);
  for(const key of siege)if(TE[key].pre)
   assert.ok(siege.includes(TE[key].pre)||offers({t:0,k:'univ'},[id]).includes(TE[key].pre),civ.n+' siege prerequisite '+TE[key].pre);
  assert.equal(siege.includes('houfniceUpgrade'),civ.n==='Bohemians',civ.n);
  const keys=offers({t:0,k:'rng'},[id]);
  assert.equal(typeof access[civ.n],'string',civ.n);
  for(const [key,flag] of Object.entries({xbow:'x',arb:'a',thumb:'t'}))
   assert.equal(keys.includes(key),access[civ.n].includes(flag),civ.n+' '+key);
  for(const key of keys)if(TE[key].pre)
   assert.ok(keys.includes(TE[key].pre),civ.n+' must be able to research '+TE[key].pre);
 }
}

{
 const world={tech:[{thumb:1},{}],civ:[0,1],pj:[],us:[],r:()=>0};
 const {aim,launch}=vm.runInNewContext(read('config')+'\n'+read('civilizations')+'\n'+read('simulation-combat-bonuses')+
  '\n;W=80;H=32;({aim:projectileAim,launch:launchProjectile})',{
   S:world,unitSpeed:()=>4,cl:(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),
   eliteUniqueUnitUpgrade:()=>null
  });
 const shooter={k:'arc',t:0,x:2,y:10,hp:30};
 const target={k:'vil',t:1,x:12,y:10,p:[[13,10]]};
 assert.equal(aim(shooter,target).tx,12,'Thumb Ring alone cannot predict movement');
 world.tech[0].ballistics=1;
 launch(shooter,target);
 assert.equal(world.pj[0].tx,13,'lead stops at the destination');
 target.p.push([13,20]);
 assert.ok(aim(shooter,target).tx>13,'intermediate nodes do not stop lead');
 assert.equal(aim(shooter,target).ty,10,'future turns are not anticipated');
 target.p[0][0]=19;
 assert.equal(world.pj[0].tx,13,'in-flight shots retain their original aim');
 for(const [kind,civ,count] of [['skirm',20,2],['kipchak',31,3]]){
  world.civ[0]=civ;world.tech[0].ut20=1;
  Object.assign(shooter,{k:kind,y:31.99});
  world.us=[shooter];world.pj=[];
  launch(shooter,{...target,y:31.99,p:[]});
  assert.equal(world.pj.length,count);
  for(const shot of world.pj)assert.ok(shot.y<32&&shot.ty<32,kind+' volley respects map height');
 }
}

// Track damage recipients separately from armour calculations.
{
 const world={tech:[{},{}],civ:[0,1],pj:[],us:[],bs:[]},hits=[];
 const groundKinds=read('simulation-logistics').match(/const GROUND_ATTACK_UNITS=[^;]+;/)[0];
 const tick=vm.runInNewContext([read('config'),groundKinds,read('simulation-combat-bonuses'),
  'dmgT=(a,t)=>hits.push(t);pjs'].join('\n'),{
  S:world,hits,isHostile:(a,b)=>a!==b,diplomacyRelation:(a,b)=>a===b?'self':'enemy',cutTreesAtImpact:()=>false,
  compactNotFlag:items=>{world.pj=items.filter(p=>!p.dead)}
 });
 const unit=(x,extra={})=>({x,y:10,k:'mil',hp:30,t:1,...extra});
 const fire=(target,k='mang')=>{
  hits.length=0;
  world.pj=[{a:{k,t:0},x:3,y:10,tx:10,ty:10,t:target}];
 };
 const edge=unit(11.5,{k:'castle',s:4}),near=unit(11),ally=unit(10,{t:0});
 world.bs=[edge,unit(12,{s:4,k:'castle'})];
 for(const lost of [unit(10,{hp:0}),unit(10,{ld:true})]){
  world.us=[lost,near,ally];
  fire(lost);tick(.01);
  assert.equal(world.pj[0].ground,true);
  assert.equal(world.pj[0].t,null);
  tick(1);
  assert.deepEqual(hits,[near,edge,ally],'in-flight siege splash still hits enemies and friendly collateral');
  assert.equal(world.pj.length,0);
  fire(lost,'arc');tick(1);
  assert.deepEqual(hits,[]);
 }
 const direct=unit(10),outer=unit(11.9);
 world.us=[direct,outer];
 for(const [tech,count] of [[{},2],[{onager:1},2],[{onager:1,siegeOnager:1},3]]){
  world.tech[0]=tech;
  fire(direct);tick(1);
  assert.equal(hits.length,count);
  assert.equal(hits.filter(e=>e===direct).length,1);
  assert.equal(hits.includes(outer),count===3);
 }
 fire(direct);direct.x=16;tick(1);
 assert.deepEqual(hits,[outer,edge],'a moving target can dodge while the shell still lands');
}
