import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const ai=readFileSync(new URL('../js/ai-production.js',import.meta.url),'utf8');
const policySource=readFileSync(new URL('../js/ai-policy.js',import.meta.url),'utf8');
const start=policySource.indexOf('function aiSavingAgeFood(t,villagers){');
const end=policySource.indexOf('function aiTownTechReady(',start);
assert.ok(start>=0&&end>start,'AI age-up food reservation helper is present');
function policy({villagers,age=0,ready=true,difficulty=2}){
 const S={age:[age]};const AG=[{}, {cost:{f:500}},{cost:{f:800,g:200}},{cost:{f:1000,g:800}}];
 const ageRequirements=()=>({ready});
 return vm.runInNewContext(policySource.slice(start,end)+'\n;aiSavingAgeFood(0,'+villagers+');',{S,AG,ageRequirements,diff:difficulty});
}
test('AI saves food after reaching a productive village and meeting age requirements',()=>{
 assert.equal(policy({villagers:12}),true,'Feudal food reserve begins once prerequisites and a twelve-villager economy exist');
 assert.equal(policy({villagers:12,difficulty:3}),false,'hard AI keeps growing to support sustained military replacement');
 assert.equal(policy({villagers:16,difficulty:3}),true,'hard AI reserves Feudal food after sixteen villagers');
 assert.equal(policy({villagers:16}),true);
 assert.equal(policy({villagers:20}),true);
 assert.equal(policy({villagers:11}),false,'small early economies continue to grow');
 assert.equal(policy({villagers:15,age:1}),false,'Castle Age requires a larger productive economy');
 assert.equal(policy({villagers:16,age:1}),true,'Castle Age retains the normal worker threshold');
 assert.equal(policy({villagers:12,ready:false}),false,'Feudal saving must wait for real prerequisite buildings');
 assert.equal(policy({villagers:25,ready:false}),false,'missing prerequisite buildings need workers');
 assert.equal(policy({villagers:30,age:3}),false,'Imperial Age has no next age');
});
test('real AI Town Centre training honours age budget decision',()=>{
 assert.match(ai,/if\(aiSavingAgeFood\(t,vil\.length\)\)return 0/,
  'all Town Centres preserve the next-age food budget');
 assert.match(ai,/if\(centre===tc&&aiTownTechReady\(t,tc,vil\.length\)\)continue/,
  'primary Centre reserves its research window');
 assert.match(ai,/const savingForAge=/);
});

test('A peaceful Feudal AI reserves the cheapest missing paid Castle prerequisite, without duplication',async()=>{
 const {headlessGame}=await import('./helpers/headless-game.mjs');
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run("cmp=null;seedOv=123456;kingdoms=2;start();S.civ=[0,1];S.age=[1,1];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.gt.fill(0);S.res[1]={f:100,w:180,g:100,s:200};globalThis.home=addB(1,'tc',30,30,true);globalThis.bar=addB(1,'bar',35,30,true);globalThis.workers=Array.from({length:12},(_,i)=>addU(1,'vil',27+i%4,28+(i/4|0)));globalThis.sites=[home,bar];globalThis.reserve=()=>aiCastleSiteReserve(1,workers,sites,home,[])");
 assert.equal(run('reserve().k'),'rng');assert.equal(run('reserve().cost.w'),150);
 run("globalThis.range=addB(1,'rng',32,35,false);sites.push(range)");
 assert.equal(run("reserve().k"),'stable','a paid Range foundation is not purchased twice');
 run("globalThis.stable=addB(1,'stable',36,35,false);sites.push(stable)");
 assert.equal(run('reserve()'),null,'two distinct paid sites already count');
 run("sites.pop();S.bs=S.bs.filter(b=>b!==stable);globalThis.threat=addU(0,'mil',32,30)");
 assert.equal(run('aiCastleSiteReserve(1,workers,sites,home,[threat])'),null,'local military pressure overrides age-site savings');
 run("cmp={i:0};");
 assert.equal(run('reserve()'),null,'authored campaign pressure is unchanged');
});

test('Paid dock construction and research cannot consume the selected age-site wood reserve',async()=>{
 const {headlessGame}=await import('./helpers/headless-game.mjs');
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run("cmp=null;seedOv=123456;start();S.civ=[0,1];S.age=[1,1];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.gt.fill(0);S.res[1]={f:1000,w:160,g:1000,s:200};globalThis.home=addB(1,'tc',30,30,true);globalThis.dock=addB(1,'dock',40,30,true);globalThis.context={my:[],vil:[],arm:[],bl:[dock],tc:home,R:S.res[1],humanArmy:[],humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0},ageSiteReserve:{k:'smith',cost:{w:150}}}");
 run('aiPlanMilitaryTraining(1,context);aiPlanResearch(1,context)');
 assert.equal(run('dock.q.length'),0);assert.equal(run('!!dock.rs'),false);assert.equal(run('S.res[1].w'),160);
 run('delete context.ageSiteReserve;aiPlanMilitaryTraining(1,context)');
 assert.ok(run('dock.q.length>0'),'affordable training resumes without a reserved site');
});

test('hard AI funds its first viable Feudal force before locking military gold and food into Castle Age',async()=>{
 const {headlessGame}=await import('./helpers/headless-game.mjs');
 const {source,sandbox}=headlessGame();vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const run=code=>vm.runInContext(code,sandbox);
 run("cmp=null;seedOv=123456;start();diff=3;aip=0;S.civ=[0,1];S.age=[1,1];S.tech=[{},{}];S.us=[];S.bs=[];S.nodes=[];S.nd.fill(null);S.wt.fill(0);S.g.fill(0);S.gt.fill(0);S.ai[1].wave=0;globalThis.home=addB(1,'tc',30,30,true);globalThis.bar=addB(1,'bar',35,30,true);addB(1,'rng',35,35,true);addB(1,'stable',40,35,true);for(let i=0;i<9;i++)addB(1,'house',10+i*3,15,true);globalThis.workers=Array.from({length:22},(_,i)=>addU(1,'vil',27+i%5,28+(i/5|0)));globalThis.army=Array.from({length:12},(_,i)=>addU(1,'mil',23+i%4,35+(i/4|0)));globalThis.threats=[];globalThis.recruit=()=>{S.res[1]={f:100,w:100,g:100,s:200};bar.q=[];aiPlanMilitaryTraining(1,{my:workers.concat(army),vil:workers,arm:army,bl:[bar],tc:home,R:S.res[1],humanArmy:threats,humanShips:[],navalThreatCount:0,composition:{humanCav:0,humanRanged:0,humanSiege:0,humanInf:0}});return bar.q.length}");
 assert.equal(run('ageRequirements(1).ready'),true);
 assert.ok(run('recruit()')>0,'a dozen troops are short of the hard first push');
 run("while(army.length<aiOpeningWaveNeed(Math.round(22*PERS[aip].n),1,0))army.push(addU(1,'mil',23,39))");
 assert.equal(run('recruit()'),0,'a viable first force can now reserve advancement resources');
 run('army.length=12;S.ai[1].wave=1');
 assert.equal(run('recruit()'),0,'previously launched force retains existing reserve behavior');
 run("globalThis.enemy=addB(0,'tc',45,45,true);enemy.hp=enemy.mh*.3");
 assert.equal(run('recruit()'),0,'unscouted capital damage does not override savings');
 run('S.ai[1].kn=new Set([enemy])');
 assert.ok(run('recruit()')>0,'known vulnerable capital calls for paid reinforcements up to the normal wave strength');
 run("while(army.length<Math.round(22*PERS[aip].n))army.push(addU(1,'mil',23,39))");
 assert.equal(run('recruit()'),0,'the full follow-up force can reserve the age budget again');
 run('enemy.hp=enemy.mh*.8');
 assert.ok(run('recruit()')>0,'a damaged undefended capital needs the normal escalated second-wave force');
 run("globalThis.observer=addU(1,'mil',43.5,45.5);army.push(observer);threats=[addU(0,'mil',45.5,45.5)]");
 assert.equal(run('recruit()'),0,'visible defenders prevent an easy follow-up assumption');
 run('observer.x=22;observer.y=22');
 assert.ok(run('recruit()')>0,'hidden troops are not used as a scouting report');
 run("while(army.length<Math.round(26*PERS[aip].n))army.push(addU(1,'mil',23,39))");
 assert.equal(run('recruit()'),0,'the normal escalated force can then save for Castle Age');
 // A smaller workforce already saving at its Town Centre used to keep
 // draining the same food and gold through barracks indefinitely.
 run('workers.length=18;S.ai[1].kn.clear();threats=[];army.length=25');
 assert.equal(run('aiSavingAgeFood(1,workers.length)'),true);
 assert.ok(run('recruit()')>0,'keep funding the full second wave');
 run("army.push(addU(1,'mil',23,39))");
 assert.ok(run('recruit()')>0,'wait for the second wave to actually launch');
 run('S.ai[1].wave=2');
 assert.equal(run('recruit()'),0,'protect Castle costs after two launches');
 run("threats=[addU(0,'mil',30,31)]");
 assert.ok(run('recruit()')>0,'immediate defence still takes precedence');
 run('threats=[];army.length=12;S.ai[1].wave=2');
 assert.equal(run('recruit()'),0,'after two waves save with the usual reserve force');
 run('workers.length=16;army.length=8');
 assert.equal(run('recruit()'),0,'sixteen villagers can protect the budget');
 run('army[7].retreating=true');
 assert.ok(run('recruit()')>0,'retreating troops cannot satisfy the reserve');
 run('army[7].retreating=false;army.length=7');
 assert.ok(run('recruit()')>0,'replace casualties below the reserve');
 run('army.push(...S.us.filter(u=>u.k==="mil"&&!army.includes(u)).slice(0,3));workers.length=15');
 assert.ok(run('recruit()')>0,'a small recovering village has no age reserve yet');
});
