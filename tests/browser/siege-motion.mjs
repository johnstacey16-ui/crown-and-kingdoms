import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export async function checkSiegeMotion(page,output){
 const result=await page.evaluate(()=>{
  const kinds=['eled','ele','ram','bomb','treb','mang','scor','wagon','ratha','rathaM','batele','orgun','husswagon','houfnice','rorElephant','sannahya'];
  const before=CK_SIM_SYNC.worldCheckpoint(S,1).hash;
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=kinds.length*320;
  const g=canvas.getContext('2d');g.fillStyle='#263d32';g.fillRect(0,0,canvas.width,canvas.height);
  const poses=[],raster=[],elephantPalettes=[],elephantFallback=[];
  for(const [row,kind] of kinds.entries()){
   const actor={k:kind,netId:'siege-'+kind,x:20,y:20,p:[],o:'a',cd:U[kind].cd,tg:{x:24,y:20},...(kind==='treb'?{trebPacked:false}:{})};
   const saved=JSON.stringify(actor),pose=unitVisualPose(actor,5),a=assetFrame(kind,0,2,0,999,0,pose.phase),atlas=ASSET.atl['painted-motion-'+kind];
   const cell=Math.floor(a.sourceFrame.x/(atlas.meta.width/4))+4*Math.floor(a.sourceFrame.y/(atlas.meta.height/4));
   poses.push({kind,paused:JSON.stringify(pose)===JSON.stringify(unitVisualPose(actor,5)),unchanged:saved===JSON.stringify(actor),phase:pose.phase,sourceCell:cell,expectedCell:atlas.meta.sourceActionFrame});
   for(const state of [1,2])for(let frame=0;frame<8;frame++){
    const f=assetFrame(kind,0,state,0,0,0,frame/8);
    drawPaintedTroop(g,f,frame*192+96,(row*2+state)*160-5,f.sc*1.5,state,0,false,kind,frame/8);
   }
   const bluePoses=new Map();
   const newElephant=['rorElephant','sannahya'].includes(kind);
   for(let team=0;team<4;team++)for(const state of [1,2]){
    const c=document.createElement('canvas');c.width=256;c.height=192;const ctx=c.getContext('2d'),hashes=new Set();let minimum=Infinity;
    for(let frame=0;frame<8;frame++){
     const a=assetFrame(kind,team,state,0,0,0,frame/8),f=a.f,s=a.sc*1.5;
     ctx.clearRect(0,0,256,192);ctx.drawImage(a.img,f.x,f.y,f.w,f.h,128-f.ax*s,180-f.ay*s,f.w*s,f.h*s);
     const p=ctx.getImageData(0,0,256,192).data;let hash=2166136261,opaque=0;
     for(let i=0;i<p.length;i++){hash=Math.imul(hash^p[i],16777619);if(i%4===3&&p[i]>32)opaque++}
     hashes.add(hash>>>0);minimum=Math.min(minimum,opaque);
     if(newElephant){
      const key=state+'/'+frame;
      // Actual decoded pixels, not only metadata: all three alternative
      // palettes must differ visibly from the authored blue harness.
      if(team===0)bluePoses.set(key,p.slice());
      else {
       const blue=bluePoses.get(key);let changed=0;
       for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(blue[i]-p[i]),Math.abs(blue[i+1]-p[i+1]),Math.abs(blue[i+2]-p[i+2]))>20)changed++;
       elephantPalettes.push({kind,team,state,frame,changed});
      }
     }
    }
    raster.push({kind,team,state,distinct:hashes.size,minimum});
   }
   if(newElephant){
    const ok=atlas.ok;atlas.ok=false;
    try{
     const missing=assetFrame(kind,1,1,0,.3);
     const c=document.createElement('canvas');c.width=256;c.height=192;
     const ctx=c.getContext('2d');ctx.translate(128,150);
     paintUnit(ctx,kind,teamColor(1),1,2);
     const pixels=ctx.getImageData(0,0,256,192).data;
     let ink=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32)ink++;
     elephantFallback.push({kind,missing:missing===null,ink});
    }finally{atlas.ok=ok}
   }
  }
  const packed=unitVisualPose({k:'treb',netId:'packed-treb',x:20,y:20,p:[],o:'a',cd:U.treb.cd},5);
  return {poses,raster,elephantPalettes,elephantFallback,packed,cartSize:USZ('cart'),wagonSize:USZ('wagon'),before,after:CK_SIM_SYNC.worldCheckpoint(S,1).hash,data:canvas.toDataURL()};
 });
 assert.equal(result.before,result.after);assert.equal(result.raster.length,128);
 assert.equal(result.elephantPalettes.length,96);
 assert.ok(result.elephantPalettes.every(s=>s.changed>=100),'new harness retains visible team colour in all decoded poses');
 assert.equal(result.elephantFallback.length,2);
 assert.ok(result.elephantFallback.every(s=>s.missing&&s.ink>100),'missing motion downloads still render the original procedural elephants');
 assert.equal(result.packed.packed,true);assert.equal(result.packed.state,0);
 for(const r of result.raster){assert.equal(r.distinct,8,r.kind+'/'+r.team+'/'+r.state);assert.ok(r.minimum>400)}
 for(const p of result.poses){assert.ok(p.paused&&p.unchanged);assert.equal(p.phase,0);assert.equal(p.sourceCell,p.expectedCell)}
 assert.deepEqual(result.cartSize,[100,90]);assert.deepEqual(result.wagonSize,[100,90]);
 await writeFile(output+'/siege-motion.png',Buffer.from(result.data.split(',')[1],'base64'));delete result.data;return result;
}
