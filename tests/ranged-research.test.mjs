import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8');
const S={tech:[{},{}],civ:[0,0]};
const {B,U,TE,rangedAccuracy,attackReload,parthianTacticsApplies}=vm.runInNewContext(
 read('config')+'\n'+read('simulation-combat-bonuses')+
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
