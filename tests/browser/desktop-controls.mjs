import assert from 'node:assert/strict';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {createApplication} from '../../server/app.mjs';

const server=createApplication();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const press=key=>page.keyboard.press(key);
 const read=fn=>page.evaluate(fn);
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});
 await press('Enter');
 assert.equal(await read(()=>mode),'civilizations');
 await press('Enter');
 assert.equal(await read(()=>mode),'setup');
 await press('ArrowUp');await press('ArrowUp');await press('Enter');
 await page.waitForFunction(()=>mode==='play'&&S.t>0);
 assert.equal(await read(()=>pad),null);
 await press('h');await press('q');
 assert.equal(await read(()=>S.sel[0].q[0].k),'vil');
 // Move a pair of workers onto open ground in a controlled scene. All
 // subsequent selection, build and order actions use browser input events.
 await read(()=>{
  S.us=[];S.bs=[];S.sel=[];S.pj=[];S.rel=[];S.g.fill(0);S.gt.fill(0);
  S.wt.fill(0);S.ex.fill(1);S.nd.fill(null);S.res[0]={f:1000,w:1000,s:1000,g:1000};
  addB(0,'tc',16,16,true);addB(1,'tc',55,55,true);
  addU(0,'vil',24.5,24.5);addU(0,'vil',27.5,24.5);ctr(25,25);
 });
 const point=(x,y)=>page.evaluate(([x,y])=>{
  const [px,py]=w2s(x,y),r=cv.getBoundingClientRect();
  return [r.left+px*r.width/CW,r.top+py*r.height/CH];
 },[x,y]);
 const worker=await point(24.5,24.5),second=await point(27.5,24.5);
 await page.mouse.click(...worker);
 assert.equal(await read(()=>S.sel[0]?.k),'vil');
 await press('q');await press('q');
 assert.equal(await read(()=>place?.k),'house');
 await page.mouse.click(...await point(29,29));
 assert.equal(await read(()=>S.bs.some(b=>b.k==='house'&&!b.done)),true);
 await press('w');
 await page.waitForFunction(()=>menu?.grid==='w');
 // The top-left military cell is the Barracks. Hit its visible button in CSS pixels.
 await page.waitForFunction(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true))));
 await page.mouse.click(370,300);
 assert.equal(await read(()=>place?.k),'bar');
 await page.mouse.click(...worker,{button:'right'});
 assert.equal(await read(()=>place),null);
 await page.mouse.move(worker[0]-38,worker[1]-64);await page.mouse.down();
 await page.mouse.move(second[0]+45,second[1]+32,{steps:4});await page.mouse.up();
 assert.equal(await read(()=>S.sel.length),2);
 await press('Control+1');await press('h');await press('1');await press('Space');
 assert.equal(await read(()=>S.sel.length),2);
 await page.mouse.click(...await point(31,24),{button:'right'});
 assert.equal(await read(()=>S.sel.every(u=>u.o==='m')),true);
 const zoom=await read(()=>zm);
 await page.mouse.wheel(0,-100);
 await page.waitForFunction(z=>zm>z,zoom);
 await press('F3');assert.equal(await read(()=>mode),'pause');
 await press('Escape');assert.equal(await read(()=>mode),'play');
 await press('F5');assert.equal(await read(()=>mode),'tree');
 await press('Escape');await press('Escape');
 assert.equal(await read(()=>mode),'play');
 // All guides are reachable mid-match, even without a connected pad.
 await page.setViewportSize({width:1024,height:576}); // Force the guide to span multiple pages at 0.8x.
 // Wait for the debounced canvas resize before opening and measuring the guide.
 await page.waitForFunction(()=>CW===Math.floor(innerWidth/ui)&&CH===Math.floor(innerHeight/ui)&&
  cv.getBoundingClientRect().width===innerWidth&&cv.getBoundingClientRect().height===innerHeight);
 await press('F3');
 for(let i=0;i<3;i++)await press('ArrowDown');
 await press('Enter');
 await page.waitForFunction(()=>mode==='info'&&guideTab===0&&guideTargets.length>=4);
 const clickTab=async index=>{
  const coords=await page.evaluate(i=>{
   const {x,y,w,h}=guideTargets[i],r=cv.getBoundingClientRect();
   return [r.left+(x+w/2)*r.width/CW,r.top+(y+h/2)*r.height/CH];
  },index);
  await page.mouse.click(...coords);
 };
 await clickTab(2);
 assert.equal(await read(()=>guideTab),2);
 await press('ArrowRight');assert.equal(await read(()=>infoPage),1);
 await press('Shift+Tab');assert.deepEqual(await read(()=>[guideTab,infoPage]),[1,0]);
 await press('Tab');assert.equal(await read(()=>guideTab),2);
 await press('Escape');assert.equal(await read(()=>mode),'pause');
 await press('ArrowDown');await press('ArrowLeft');
 assert.equal(await read(()=>padPrompts.preference),'PlayStation');
 await page.reload({waitUntil:'networkidle'});
 assert.equal(await read(()=>padPrompts.preference),'PlayStation');
 // Restore Auto from Options and use actual polling with a synthetic standard pad.
 for(let i=0;i<3;i++)await press('ArrowDown');
 await press('Enter');
 assert.equal(await read(()=>optsItems()[oi].n),'Controller prompts');
 await press('ArrowRight');await press('Escape');
 assert.equal(await read(()=>padPrompts.preference),'Auto');
 await read(()=>{
  window.testPad={id:'DualSense Wireless Controller',connected:true,index:0,mapping:'standard',
   axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});
 });
 await page.waitForFunction(()=>pad?.connected&&!padNeedsNeutral);
 const tap=async i=>{
  await page.evaluate(index=>{window.testPad.buttons[index].pressed=true},i);
  await page.waitForFunction(index=>P[index],i);
  await page.evaluate(index=>{window.testPad.buttons[index].pressed=false},i);
  await page.waitForFunction(index=>!P[index],i);
 };
 await tap(13);
 await tap(0);
 assert.deepEqual(await read(()=>[mode,guideTab,buttonHint('View / Menu')]),['info',2,'Create / Options']);
 await tap(4);
 assert.deepEqual(await read(()=>[guideTab,buttonHint('B Back')]),[1,'○ Back']);
 await tap(5);await tap(1);
 assert.equal(await read(()=>mode),'title');
 assert.deepEqual(errors,[]);
 console.log('Desktop controls, three guides and simulated PlayStation switching passed at 1.5 device scale.');
}finally{await browser.close();server.close()}
