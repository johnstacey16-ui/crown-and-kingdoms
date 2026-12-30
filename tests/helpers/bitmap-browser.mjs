// A single headless Chrome process using its private DevTools pipe. No server,
// installed npm packages, network calls or production site are needed.
import {spawn} from 'node:child_process';
import {readFileSync,mkdtempSync} from 'node:fs';
import {rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';

async function compare(sheets,colors){
 artScope.fetching=false;
 for(const [kind,src] of sheets){
  const img=new Image();img.src=src;await img.decode();
  S.us.push({k:kind});
  ASSET.atl['painted-motion-'+kind]={img,ok:true};
 }
 beginBattleBitmaps(S);
 while(waitingForBattleBitmaps())await new Promise(resolve=>setTimeout(resolve,10));
 const stats=bitmapSummary();
 if(stats.status!=='ready')throw Error(JSON.stringify(stats));
 let comparisons=0,mismatches=0,pixels=0;
 const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 for(const atlas of Object.values(ASSET.atl)){
  const img=atlas.img,w=img.naturalWidth,h=img.naturalHeight;
  const bitmap=battleBitmaps.images.get(img);
  ctx.canvas.width=w;ctx.canvas.height=h;
  ctx.drawImage(img,0,0);
  const a=ctx.getImageData(0,0,w,h).data;
  const b=readTeamFrameSource(atlas,{x:0,y:0,w,h}).pixels.data;
  if(!GRAPHICS_TRACE.atlases.has(bitmap)||bitmapSummary().status!=='ready')throw Error('Bitmap bypassed');
  for(const color of colors){
   const normal=tintPaintedPixels(a.slice(),color),trial=tintPaintedPixels(b.slice(),color);
   for(let i=0;i<normal.length;i++)if(normal[i]!==trial[i])mismatches++;
   comparisons++;pixels+=w*h;
  }
 }
 closeBattleBitmaps();
 return {browser:navigator.userAgent,sheets:stats.count,comparisons,pixels,mismatches};
}

export async function compareBitmapSheets(){
 const read=path=>readFileSync(new URL('../../'+path,import.meta.url));
 const manifest=JSON.parse(read('assets/atlas-manifest.json'));
 const sheets=manifest.atlases.filter(a=>/^painted-motion-(mil|knight|arc|xbow|spear|scout|skirm|camel|ram|mang|vil)$/.test(a.id))
  .map(a=>[a.id.slice(15),'data:image/webp;base64,'+read(a.src).toString('base64')]);
 const colors=read('js/state.js').toString().match(/const TEAM_COLORS=(\[[^\]]+\])/)[1];
 const profile=mkdtempSync(join(tmpdir(),'ck-bitmap-'));
 const chrome=spawn(process.env.CK_CHROME||'google-chrome',['--headless','--disable-gpu','--no-first-run',
  '--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],
  {stdio:['ignore','ignore','inherit','pipe','pipe']});
 const exit=once(chrome,'exit');
 const pending=new Map();
 let id=0,buffer='';
 chrome.stdio[4].setEncoding('utf8').on('data',data=>{
  buffer+=data;
  let end;
  while((end=buffer.indexOf('\0'))>=0){
   const msg=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
   pending.get(msg.id)?.(msg);pending.delete(msg.id);
  }
 });
 const timeout=setTimeout(()=>chrome.kill('SIGKILL'),90000);
 async function send(method,params={},sessionId){
  const reply=new Promise(resolve=>pending.set(++id,resolve));
  chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  const msg=await Promise.race([reply,exit]);
  if(!msg.result)throw Error('Chrome '+method+' '+JSON.stringify(msg));
  return msg.result;
 }
 try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const expression='(async function(location,S,mode,perfTestMatch){\n'+read('js/assets.js')+
   '\nreturn ('+compare.toString()+')('+JSON.stringify(sheets)+','+colors+')})({search:"?unitRead=bitmap"},{us:[]},"pause",1)';
  const res=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);
  if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
  return res.result.value;
 }finally{
  if(chrome.exitCode===null&&chrome.signalCode===null&&chrome.pid){
   await send('Browser.close').catch(()=>chrome.kill());
  }
  await exit.catch(()=>{});clearTimeout(timeout);
  await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 }
}
