import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

export async function checkBuildingAgeDetails(page,output){
 const result=await page.evaluate(()=>{
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash,regional=Object.keys(B).filter(k=>B[k].onlyCiv!==undefined||Array.isArray(B[k].onlyCivs)),
    kinds=Object.keys(B).filter(k=>k!=='house'&&k!=='tc'&&!['caravanserai','bombardTower'].includes(k)),samples=[];
  const preview=document.createElement('canvas');preview.width=960;preview.height=1200;const pg=preview.getContext('2d');pg.fillStyle='#314238';pg.fillRect(0,0,preview.width,preview.height);
  for(const [ki,kind] of kinds.entries())for(let age=0;age<4;age++)for(let team=0;team<4;team++){
   const art=paintedBuildingFrame(kind,team,0,age);
    if(!art?.f)throw Error('Missing mandatory painted age art for '+kind+' team '+team+' age '+age);
    const f=art.f,canvas=document.createElement('canvas');canvas.width=180;canvas.height=170;const g=canvas.getContext('2d'),scale=Math.min(145/f.w,145/f.h);
   drawBuildingArtwork(g,art,90,165,scale,true,1,false,0,0);
   const pixels=g.getImageData(0,0,180,170).data;let hash=2166136261,opaque=0;for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619);if(i%4===3&&pixels[i]>32)opaque++}
   samples.push({kind,age,team,hash:hash>>>0,opaque,base:art.img.paintedSourceFrame||art.f});
   if(team===0){const col=ki%5,row=Math.floor(ki/5),cell=age%2+(age>1?2:0);if(age===3)pg.drawImage(canvas,col*192,row*200,180,170)}
  }
  // Also exercise the original procedural fallback for both Antiquity native
  // structures independently, in case their painted sheets fail to load.
  const fallbackSamples=[];
  for(const kind of ['rorAcademy','rorGovernment'])for(let team=0;team<4;team++){
   if(!paintedBuildingFrame(kind,team,0,3))throw Error('Missing mandatory native sheet for '+kind);
   const canvas=document.createElement('canvas');canvas.width=280;canvas.height=260;
   const g=canvas.getContext('2d');g.translate(140,245);
   const stages=[];
   for(const [progress,damage] of [[.3,0],[.55,0],[1,0],[1,1],[1,2]]){
    g.clearRect(-140,-245,280,260);
    paintBld(g,kind,B[kind].s,teamColor(team),progress,damage);
    const pixels=g.getImageData(0,0,280,260).data;
    let hash=2166136261,opaque=0;
    for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619);if(i%4===3&&pixels[i]>32)opaque++}
    stages.push({hash:hash>>>0,opaque});
   }
   fallbackSamples.push({kind,team,stages});
  }
  const saved={age:S.age,vs:S.vs,bs:S.bs,sel:S.sel},calls=[],regionalDrawn=[];let solo=[],map=[];
  const original=drawBuildingAgeDetails;drawBuildingAgeDetails=function(g,art,...args){calls.push({kind:art.architectureKind,age:art.architectureAge});return original(g,art,...args)};
  try{
   const base={netId:'age-detail-fixture',k:'mill',x:20,y:20,s:B.mill.s||2,hp:B.mill.hp,mh:B.mill.hp,pr:B.mill.bt,done:true,q:[],t:0};
   for(let age=0;age<4;age++){S.age=[age,age];S.vs[20*W+20]=1;S.bs=[base];calls.length=0;drawBld(base);solo.push(...calls);const world={...S,teamN:2,us:[],bs:[base],age:[age,age],dip:createDiplomacy(2),tech:[{},{}],res:[{f:0,w:0,g:0,s:0},{f:0,w:0,g:0,s:0}]};const canvas=document.createElement('canvas'),description=document.createElement('p'),mapView=CK_UNIT_MAP.create({canvas,description,submit:()=>({ok:false}),leave(){}});calls.length=0;mapView.refresh(world,0,W,H,true);map.push(...calls)}
   // Faction-locked buildings added after the original 20 structures use the
   // same real drawBld pipeline, with procedural fallbacks when atlases lack
   // a dedicated painted frame. Verify each without downgrading painted art.
   for(const kind of regional){const b={...base,netId:'age-regional-'+kind,k:kind,s:B[kind].s,hp:B[kind].hp,mh:B[kind].hp,pr:B[kind].bt};S.bs=[b];drawBld(b);regionalDrawn.push(kind)}
  }finally{drawBuildingAgeDetails=original;S.age=saved.age;S.vs=saved.vs;S.bs=saved.bs;S.sel=saved.sel}
  return {samples,fallbackSamples,solo,map,regionalDrawn,before,after:CK_SIM_SYNC.worldCheckpoint(S,1).hash,data:preview.toDataURL()};
 });
 assert.equal(result.before,result.after);assert.equal(result.samples.length,29*4*4);
 assert.equal(result.fallbackSamples.length,8);
 for(const {kind,team,stages} of result.fallbackSamples){
  assert.ok(stages.every(s=>s.opaque>250),kind+' team '+team+' fallback has visible artwork');
  assert.equal(new Set(stages.map(s=>s.hash)).size,5,kind+' team '+team+' construction and damage stages differ');
 }
 for(const team of [0,1,2,3])assert.notEqual(result.fallbackSamples.find(s=>s.kind==='rorAcademy'&&s.team===team).stages[2].hash,result.fallbackSamples.find(s=>s.kind==='rorGovernment'&&s.team===team).stages[2].hash,'the two original buildings are visually distinct');
 assert.equal(result.regionalDrawn.length,11,'all eleven faction-locked buildings must render using native/fallback artwork');
 for(const kind of [...new Set(result.samples.map(s=>s.kind))])for(let team=0;team<4;team++){
  const set=result.samples.filter(s=>s.kind===kind&&s.team===team);assert.equal(new Set(set.map(s=>s.hash)).size,kind==='mule'?1:4);assert.ok(set.every(s=>s.opaque>250));
  assert.ok(set.every(s=>JSON.stringify(s.base)===JSON.stringify(set[0].base)),'native source frame remains fixed across ages');
 }
 for(const kind of ['rorAcademy','rorGovernment']){
  const teams=result.samples.filter(s=>s.kind===kind&&s.age===2);
  assert.equal(new Set(teams.map(s=>s.hash)).size,4,kind+' must visibly recolour between all four teams');
 }
 for(const team of [0,1,2,3])assert.notEqual(result.samples.find(s=>s.kind==='rorAcademy'&&s.team===team&&s.age===2).hash,result.samples.find(s=>s.kind==='rorGovernment'&&s.team===team&&s.age===2).hash,'the native Antiquity buildings are visually distinct');
 assert.deepEqual(result.solo.map(s=>s.age),[0,1,2,3]);assert.deepEqual(result.map.map(s=>s.age),[0,1,2,3]);
 await writeFile(output+'/building-age-details.png',Buffer.from(result.data.split(',')[1],'base64'));delete result.data;return result;
}
