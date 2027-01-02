import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

// New queue deliveries use the same actual Canvas2D frames and visible team
// palettes as original assets. This is not a claim of hardware acceptance.
export async function checkQueuedMotion(page,output){
 const queue=JSON.parse(await readFile(new URL('../../docs/painted-motion-production-queue.json',import.meta.url),'utf8'));
 const kinds=queue.completedBaseSheets.filter(e=>Number.isInteger(e.batch));
 const results=[];
 for(const {kind,sourceActionFrame,batch} of kinds){
  const r=await page.evaluate(({kind,sourceActionFrame,batch})=>{
   const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash,atlas=ASSET.atl['painted-motion-'+kind];
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1280;
   const g=canvas.getContext('2d');g.fillStyle='#263d32';g.fillRect(0,0,canvas.width,canvas.height);
   const tile=document.createElement('canvas');tile.width=tile.height=192;
   const ctx=tile.getContext('2d'),base=new Map(),palettes=[],poses=[];
   const actor={k:kind,x:20,y:20,netId:'queued-'+kind,p:[],o:'a',cd:U[kind].cd,tg:{x:24,y:20}};
   const saved=JSON.stringify(actor),pose=unitVisualPose(actor,5);
   const firing=assetFrame(kind,0,2,0,999,0,pose.phase);
   const contact=Math.floor(firing.sourceFrame.x/(atlas.meta.width/4))+4*Math.floor(firing.sourceFrame.y/(atlas.meta.height/4));
   for(let team=0;team<4;team++)for(const state of [1,2]){
    const hashes=new Set();let minimum=Infinity;
    for(let frame=0;frame<8;frame++){
     const a=assetFrame(kind,team,state,0,0,0,frame/8),f=a.f,s=a.sc*1.5;
     ctx.clearRect(0,0,192,192);ctx.drawImage(a.img,f.x,f.y,f.w,f.h,96-f.ax*s,180-f.ay*s,f.w*s,f.h*s);
     const px=ctx.getImageData(0,0,192,192).data;
     let hash=2166136261,opaque=0;
     for(let i=0;i<px.length;i++){hash=Math.imul(hash^px[i],16777619);if(i%4===3&&px[i]>32)opaque++}
     hashes.add(hash>>>0);minimum=Math.min(minimum,opaque);
     const key=state+'/'+frame;
     if(!team)base.set(key,px.slice());
     else{const blue=base.get(key);let changed=0;for(let i=0;i<px.length;i+=4)if(Math.max(Math.abs(blue[i]-px[i]),Math.abs(blue[i+1]-px[i+1]),Math.abs(blue[i+2]-px[i+2]))>20)changed++;palettes.push(changed)}
     drawPaintedTroop(g,a,frame*192+96,(team*2+state)*160-5,a.sc*1.5,state,0,false,kind,frame/8);
    }
    poses.push({team,state,distinct:hashes.size,minimum});
   }
   // The same compact portrait entry point powers the gallery and tech tree.
   let menuReady=false,menuFallback=false;
   if(batch>=5){
   const menuAtlas=ASSET.atl['menu-portraits'],menuFrame=assetFrame('menu_'+kind,0,0,0,0);
   const originalDraw=X.drawImage, ownDraw=Object.hasOwn(X,'drawImage'),menuOk=menuAtlas.ok, motionOk=atlas.ok;
   let drawnCompact=false;
   X.drawImage=function(img,...args){if(img===menuFrame?.img)drawnCompact=true;return originalDraw.call(this,img,...args)};
   try{
    menuReady=menuPortrait(kind,0,0,96,96)&&drawnCompact;
    menuAtlas.ok=false;atlas.ok=false;drawnCompact=false;
    menuFallback=menuPortrait(kind,0,0,96,96)&&!drawnCompact;
   }finally{menuAtlas.ok=menuOk;atlas.ok=motionOk;if(ownDraw)X.drawImage=originalDraw;else delete X.drawImage}
   }
   let fallback=0,missing=false;const ok=atlas.ok;atlas.ok=false;
   try{
    missing=assetFrame(kind,1,1,0,.3)===null;
    ctx.clearRect(0,0,192,192);ctx.save();ctx.translate(96,150);paintUnit(ctx,kind,teamColor(1),1,2);ctx.restore();
    const px=ctx.getImageData(0,0,192,192).data;for(let i=3;i<px.length;i+=4)if(px[i]>32)fallback++;
   }finally{atlas.ok=ok}
   return {kind,contact,sourceActionFrame,poses,palettes,fallback,missing,menuReady,menuFallback,paused:JSON.stringify(pose)===JSON.stringify(unitVisualPose(actor,5)),actorUnchanged:saved===JSON.stringify(actor),before,after:CK_SIM_SYNC.worldCheckpoint(S,1).hash,data:canvas.toDataURL()};
  },{kind,sourceActionFrame,batch});
  assert.equal(r.before,r.after,kind);assert.ok(r.paused&&r.actorUnchanged,kind);assert.equal(r.contact,sourceActionFrame,kind);
  assert.equal(r.poses.length,8);assert.ok(r.poses.every(p=>p.distinct===8&&p.minimum>400),kind);
  assert.equal(r.palettes.length,48);assert.ok(r.palettes.every(p=>p>=100),'visible four-team palette '+kind);
  assert.ok(r.missing&&r.fallback>100,'original fallback '+kind);
  if(batch>=5)assert.ok(r.menuReady&&r.menuFallback,'compact portrait and missing-sheet menu fallback '+kind);
  await writeFile(output+'/queued-motion-'+kind+'.png',Buffer.from(r.data.split(',')[1],'base64'));
  delete r.data;results.push(r);
 }
 return results;
}
