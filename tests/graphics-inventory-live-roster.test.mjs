import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {currentCivilizationRuntime} from '../scripts/check-civilization-catalogue.mjs';

const runtime=currentCivilizationRuntime();
const graphics=JSON.parse(readFileSync(new URL('../docs/graphics-inventory.json',import.meta.url),'utf8'));
const defenseOnly=new Set(['tw','cs','tca','dka','bta']);

test('art inventory covers every playable unit and building without phantom completed assets',()=>{
 const units=Object.keys(runtime.units).filter(k=>!defenseOnly.has(k)).sort();
 const recorded=graphics.units.map(u=>u.kind).sort();
 assert.equal(new Set(recorded).size,recorded.length,'each playable kind appears once');
 assert.deepEqual(recorded,units,'no playable unit can be silently omitted from graphics backlog');
 const buildings=Object.keys(runtime.buildings).sort();
 const built=graphics.buildings.map(b=>b.kind).sort();
 assert.equal(new Set(built).size,built.length,'no duplicate building asset record');
 assert.deepEqual(built,buildings,'new buildings must be explicitly inventoried');
});
test('painted units retain full frames and original procedural fallback',()=>{
 assert.deepEqual(graphics.units.filter(entry=>!entry.paintedBase).map(entry=>entry.kind).sort(),[]);
 const source=readFileSync(new URL('../js/render-procedural-units.js',import.meta.url),'utf8');
 assert.match(source,/mountedXbow:\{[^}]*wpn:'mountedXbow'/);
 assert.match(source,/varangian:\{[^}]*wpn:'axe'[^}]*shield:'round'/);
 for(const entry of graphics.units.filter(entry=>entry.paintedBase)){
  assert.equal(entry.walkFrames,8);assert.equal(entry.attackFrames,8);
 }
 for(const kind of ['feitoria','krepost','donjon','folwark','fchurch','mule','settlement','rorAcademy','rorGovernment'])
  assert.equal(graphics.buildings.find(b=>b.kind===kind)?.paintedBase,true);
 assert.deepEqual(graphics.buildings.filter(b=>!b.paintedBase).map(b=>b.kind),[],'every current building has a dedicated base; procedural fallback is still available if loading fails');
 assert.equal(graphics.complete,false,'base sheet coverage does not establish complete graphics acceptance');
});


test('original painted art production queue tracks only the remaining genuinely missing sheets',()=>{
 const queue=JSON.parse(readFileSync(new URL('../docs/painted-motion-production-queue.json',import.meta.url),'utf8'));
 const missing=graphics.units.filter(unit=>unit.walkFrames<8||unit.attackFrames<8).map(unit=>unit.kind).sort();
 const promised=queue.items.map(item=>item.kind).sort();
 assert.deepEqual(promised,missing,'art briefs must not claim or omit an already painted sheet');
 assert.equal(new Set(promised).size,promised.length,'one authored brief per distinct unit kind');
 assert.deepEqual(queue.shared.sourceDimensions,[1536,1024]);
 assert.deepEqual(queue.completedBaseSheets.map(a=>a.kind).sort(),['blackwood','bolas','camelArcher','caoCao','catapultGalleon','cgal','champi','companion','condottiero','demo','dromon','eagleScout','fire','fireArcher','fireLancer','genitour','ghulam','grenadier','guecha','hearth','heiGuang','hippeus','hoplite','hulk','ibirapema','immortal','immortalBow','ironPagoda','jarl','jian','jomsviking','karambit','kona','lembos','liaoDao','liuBei','longship','louChuan','missionary','mountedTreb','mountedXbow','pattiyodha','persChariot','petard','phalangite','polemarch','rhomphaia','rocketCart','rorBallista','rorBow','rorCamel','rorCatapultShip','rorCavalry','rorChariot','rorChariotArcher','rorClub','rorElephant','rorFireShip','rorHoplite','rorScout','rorScoutShip','rorSlinger','rorStoneThrower','sannahya','siegeTower','slinger','strategos','sunJian','templeGuard','tigerCav','tractionTreb','varangian','warChariot','whiteFeather','xianbei'],'preserve original briefs for all 75 delivered sheets');
 assert.ok(queue.items.every(item=>item.state==='pending-generation'&&item.artStatus.includes('missing')));
 assert.ok(queue.items.every(item=>item.identity.length>55&&item.equipment.length>45&&item.motion.length>48));
 assert.ok(queue.items.every(item=>item.reference.startsWith('assets/painted-motion-')&&item.reference.endsWith('.webp')));
 assert.ok(queue.items.every(item=>Number.isInteger(item.batch)&&item.batch>=1&&item.batch<=7));
 const packer=readFileSync(new URL('../scripts/build-motion-atlas.mjs',import.meta.url),'utf8');
 assert.match(packer,/availableKinds\.has\(kind\)/,'new queued unit names can be admitted by --source');
 assert.match(packer,/sources\[kind\]\|\|existsSync\(/,'approved new art is optional until it exists');
 assert.match(packer,/selectedKinds\.length\*16/,'rebuild reports actual original poses, not missing future art');
 assert.match(packer,/info\.width!==1536\|\|info\.height!==1024/,'new source has native sprite-sheet dimensions');
});

test('the delivered base sheets preserve native poses for every team and offline loading',()=>{
 const catalog=JSON.parse(readFileSync(new URL('../assets/atlas-manifest.json',import.meta.url),'utf8'));
 const offline=JSON.parse(readFileSync(new URL('../assets/art-revisions.json',import.meta.url),'utf8'));
 const queue=JSON.parse(readFileSync(new URL('../docs/painted-motion-production-queue.json',import.meta.url),'utf8'));
 for(const {kind} of queue.completedBaseSheets){
  const a=catalog.atlases.find(x=>x.id==='painted-motion-'+kind);
  assert.ok(a.meta.motion&&a.meta.painted,kind);
  assert.match(offline.files[a.src],/^[a-f0-9]{64}$/);
  for(let team=0;team<4;team++){
   const frames=['walk','attack'].flatMap(action=>{
    const f=a.meta.anims[kind+'/'+action+'/'+team].frames;
    assert.equal(f.length,8);
    assert.deepEqual(f,a.meta.anims[kind+'/'+action+'/0'].frames);
    return f;
   });
   assert.equal(new Set(frames.map(f=>f.x+','+f.y)).size,16,kind);
   for(const f of frames)assert.ok(f.x>=0&&f.y>=0&&f.w>0&&f.h>0&&f.x+f.w<=a.meta.width&&f.y+f.h<=a.meta.height);
  }
 }
});

test('new sheets retain full poses within separate decoded RGBA budgets',()=>{
 const pack=JSON.parse(readFileSync(new URL('../assets/motion-manifest.json',import.meta.url),'utf8'));
 const queue=JSON.parse(readFileSync(new URL('../docs/painted-motion-production-queue.json',import.meta.url),'utf8'));
 let bytes=0,elephantBytes=0,queuedBytes=0,mountedBytes=0,vehicleBytes=0,siegeBytes=0,shipBytes=0;
 for(const {kind} of queue.completedBaseSheets){
  const {meta}=pack.atlases.find(a=>a.id==='painted-motion-'+kind);
  if(['rorElephant','sannahya'].includes(kind))elephantBytes+=meta.width*meta.height*4;
  else if(['whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','hippeus'].includes(kind)){
   const size=meta.width*meta.height*4;
   assert.ok(size<=7*1024*1024,kind+' decoded size '+size);
   queuedBytes+=size;
   if(kind==='hippeus'){const walk=meta.anims[kind+'/walk/0'];assert.equal(walk.dur,.095,kind);assert.ok(Math.abs(walk.scale*walk.referenceHeight-46)<1e-8,kind+' infantry height');}
  }
  else if(['camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','rorCavalry','missionary','rorScout','rorCamel'].includes(kind)){
   const size=meta.width*meta.height*4;
   assert.ok(size<=7*1024*1024,kind+' mounted decoded size '+size);
   mountedBytes+=size;
   const walk=meta.anims[kind+'/walk/0'];
   assert.equal(walk.dur,.075,kind);
   assert.ok(Math.abs(walk.scale*walk.referenceHeight-60)<1e-8,kind+' mounted height');
  }
  else if(['warChariot','persChariot','rorChariot','rorChariotArcher'].includes(kind)){
   const size=meta.width*meta.height*4;
   assert.ok(size<=7*1024*1024,kind+' vehicle decoded size '+size);
   vehicleBytes+=size;
   const walk=meta.anims[kind+'/walk/0'];
   assert.equal(walk.dur,.095,kind);
   const height=walk.scale*walk.referenceHeight,width=walk.scale*Math.max(...walk.frames.map(f=>f.w));
   assert.ok(height<=60+1e-8&&width<=86+1e-8,kind+' vehicle bounds');
   assert.ok(Math.abs(height-60)<1e-8||Math.abs(width-86)<1e-8,kind+' fills a vehicle limit');
  }
  else if(['mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower'].includes(kind)){
   const size=meta.width*meta.height*4;
   assert.ok(size<=7*1024*1024,kind+' siege decoded size '+size);
   siegeBytes+=size;
   const walk=meta.anims[kind+'/walk/0'];
   assert.equal(walk.dur,.11,kind);
   const height=walk.scale*walk.referenceHeight,width=walk.scale*Math.max(...walk.frames.map(f=>f.w));
   assert.ok(height<=60+1e-8&&width<=86+1e-8,kind+' siege bounds');
   assert.ok(Math.abs(height-60)<1e-8||Math.abs(width-86)<1e-8,kind+' fills a siege limit');
  }
  else if(['louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'].includes(kind)){
   const size=meta.width*meta.height*4;
   assert.ok(size<=7*1024*1024,kind+' ship decoded size '+size);
   shipBytes+=size;
   const walk=meta.anims[kind+'/walk/0'];
   assert.equal(walk.dur,.095,kind);
   const height=walk.scale*walk.referenceHeight,width=walk.scale*Math.max(...walk.frames.map(f=>f.w));
   assert.ok(height<=48+1e-8&&width<=104+1e-8,kind+' ship bounds');
   assert.ok(Math.abs(height-48)<1e-8||Math.abs(width-104)<1e-8,kind+' fills a ship limit');
  }
  else bytes+=meta.width*meta.height*4;
  for(const action of ['walk','attack']){
   const anim=meta.anims[kind+'/'+action+'/0'];
   assert.ok(anim.referenceHeight>=175,kind);
   for(const f of anim.frames)assert.ok(f.ax>0&&f.ax<f.w&&f.ay===f.h-1,kind);
  }
 }
 assert.ok(bytes<=40*1024*1024,'original eight decoded base sheet size '+bytes);
 assert.ok(queuedBytes<=210*1024*1024,'30 queued infantry sheets decoded size '+queuedBytes);
 assert.ok(mountedBytes<=119*1024*1024,'new mounted sheet decoded size '+mountedBytes);
 assert.ok(vehicleBytes<=28*1024*1024,'four queued chariot sheets decoded size '+vehicleBytes);
 assert.ok(siegeBytes<=35*1024*1024,'five new large siege sheets decoded size '+siegeBytes);
 assert.ok(shipBytes<=63*1024*1024,'nine new ship sheets decoded size '+shipBytes);
 assert.ok(elephantBytes<=10*1024*1024,'two new elephant sheets decoded size '+elephantBytes);
});
