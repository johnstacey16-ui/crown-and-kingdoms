import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {createApplication} from '../../server/app.mjs';
// Two independent session clocks over a deterministic in-page transport.
// This exercises retry and stall behavior without provisioning accounts.
async function checkFrameRecovery(fault){
  let disconnected=false,replaced=false;
  const matchId='offline-recovery-fixture',members=[{sid:'host'},{sid:'guest'}];
  const inbox=[[],[]],steps=[0,0];
  let clock=0,dropAck=true,acks=0;
  const [host,guest]=members.map(({sid},team)=>CK_LIVE_SESSION.create({
    transport:{
      snapshot:()=>({phase:disconnected?'closed':'ready',matchId,members:replaced?[{sid:'replacement'},members[1]]:members,team,sid}),
      async send(kind,payload){
        if(kind==='ack'){acks++;if(dropAck){dropAck=false;return}}
        inbox[1-team].push([kind,structuredClone(payload),sid]);
      },
      async poll(receive){for(const args of inbox[team].splice(0))await receive(...args)},
      close(){if(!replaced)disconnected=true}
    },
    startup:{phase:'verified',matchId,team,hash:'initial_hash'},mapSize:128,
    lookupEntity:()=>null,execute:()=>false,advance:at=>++steps[team]===at,
    hash:at=>fault==='mismatch'&&team===1?'diverged_'+at:'checkpoint_'+at,now:()=>clock,timeoutMs:8000
  }));
  try{
    await host.begin();await guest.pump();await host.pump();
    if(fault){
      disconnected=fault==='disconnect';replaced=fault==='replacement';
      const causes=[];
      for(const seat of [guest,host]){
        try{await seat.pump()}catch(error){causes.push(error.message)}
        seat.close();
        if(seat.submit({type:'train'}).ok)throw Error('Late command accepted');
        try{await seat.pump()}catch{}
        if(seat.snapshot().failure!==causes.at(-1)||seat.snapshot().phase!=='failed')throw Error('Lost failure');
      }
      return {causes,steps,acks};
    }
    await guest.pump();
    // The host must wait for a retry ACK before advancing the world.
    clock=2000;
    for(let i=0;i<60;i++)await host.pump();
    await guest.pump();
    const recovered=steps.slice();
    await host.pump();
    const acked=host.snapshot().acknowledgedFrame;
    const retry=structuredClone(inbox[1][0]);
    await guest.pump();
    clock=9999;
    inbox[1].push(retry);
    await guest.pump();
    const before=guest.snapshot().phase;
    clock=10000;
    try{await guest.pump()}catch(error){if(error.message!=='Peer response timed out')throw error}
    return {recovered,acked,steps,acks,before,after:guest.snapshot().phase,failure:guest.snapshot().failure};
  }finally{host.close();guest.close()}
}

const output='artifacts/battlefield-art';
await mkdir(output,{recursive:true});
const server=createApplication();server.listen(0,'127.0.0.1');await once(server,'listening');
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844},{width:320,height:640}]){
  const page=await browser.newPage({viewport});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('supabase.co')||r.url().includes('/api/multiplayer/'))requests.push(r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});
  if(!results.length){
   for(const fault of ['disconnect','replacement','mismatch']){
    const mismatch=fault==='mismatch';
    assert.deepEqual(await page.evaluate(checkFrameRecovery,fault),{acks:0,steps:[1,mismatch?1:0],
      causes:[mismatch?'Frame replay or world hash mismatch':'Live room ended','Live room ended']});
   }
   console.log('Chromium both seats terminated after disconnect and mismatch');
   const recovery=await page.evaluate(checkFrameRecovery);
   assert.deepEqual(recovery,{recovered:[1,1],acked:1,steps:[2,2],acks:4,
    before:'running',after:'failed',failure:'Peer response timed out'});
   console.log('Chromium session retry and stalled-peer deadline passed');
  }
  await page.evaluate(()=>{
   window.openPeerPreviewFromMenu=()=>{
    CK_NET.openLobby();
    for(let i=0;i<8;i++){E=[];E[13]=true;CK_NET.control(1/30);}
    E=[];E[0]=true;CK_NET.control(1/30);E=[];
   };
   openPeerPreviewFromMenu();
  });
  const dialog=page.getByRole('dialog',{name:'Authenticated multiplayer setup'});
  await dialog.waitFor();
  const layout=await dialog.evaluate(el=>{
   const cards=[...el.querySelectorAll('.ck-room-card')].map(c=>({width:c.getBoundingClientRect().width,x:c.getBoundingClientRect().x}));
   return {overflow:el.scrollWidth>el.clientWidth+1,cards,focus:document.activeElement.textContent};
  });
  assert.equal(layout.overflow,false,'room must fit the viewport');
  assert.equal(layout.cards.length,3);
  assert.ok(layout.cards.every(c=>c.width>200));
  assert.equal(layout.focus,'Create private room');
  if(viewport.width<600)assert.ok(Math.abs(layout.cards[0].x-layout.cards[1].x)<1,'mobile cards stack');
  else assert.ok(layout.cards[1].x>layout.cards[0].x,'desktop cards use two columns');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('input[aria-label="Private room invitation"]').evaluate(el=>el===document.activeElement),true,'Tab reaches the invitation field');
  await page.mouse.move(viewport.width/2,viewport.height/2);
  await page.mouse.wheel(0,400);
  await page.waitForFunction(()=>document.querySelector('.ck-room-overlay').scrollTop>0);
  await dialog.evaluate(el=>{el.scrollTop=0;});
  await page.screenshot({path:output+'/room-'+viewport.width+'.png'});
  const leave=dialog.getByRole('button',{name:'Leave setup',exact:true});
  await leave.focus();
  assert.equal(await leave.evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
  await page.keyboard.press('Enter');
  await dialog.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>CK_AUTH_LOBBY.active()),false);
  // Confirm the menu chooses the peer factory without creating a real Auth user.
  await page.evaluate(()=>{
   window.peerChosen=false;
   window.CK_WEBRTC_TRANSPORT=Object.freeze({createGuestClient:()=>{peerChosen=true;throw Error('Fixture stops before Auth');}});
   openPeerPreviewFromMenu();
  });
  await page.getByRole('button',{name:'Create private room',exact:true}).click();
  assert.equal(await page.evaluate(()=>peerChosen),true);
  await page.evaluate(()=>CK_AUTH_LOBBY.close());
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[],'opening the room screen must not sign up or connect');
  results.push({viewport,...layout,networkRequests:requests.length,controllerMenuPath:true,peerProviderSelected:true});await page.close();
 }
 // Separate page keeps the passive lobby assertion independent of fault injection.
 const probe=await browser.newPage({serviceWorkers:'block'});
 const sid='h'.repeat(43),matchId='m'.repeat(43),team=0;
 let reads=0,writes=0;
 await probe.route('**/api/multiplayer/**',route=>{
   const request=route.request(),path=new URL(request.url()).pathname.split('/').pop();
   if(path==='messages'){
     if(request.method()==='POST'){writes++;return route.abort('connectionreset')}
     if(++reads===1)return route.abort('connectionreset');
     return route.fulfill({json:{messages:[]}});
   }
   const fixtures={
     sessions:{token:'t'.repeat(43),sid,expires:Date.now()+60000},
     rooms:{roomId:'r'.repeat(43),matchId,team},
     room:{matchId,team,members:[{sid,team},{sid:'g'.repeat(43),team:1}]},
     session:{}
   };
   return route.fulfill({json:fixtures[path]});
 });
 await probe.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});
 const result=await probe.evaluate(async()=>{
   const client=CK_AUTH_TRANSPORT.createClient();
   await client.connect();
   const count=await client.poll(()=>false),phase=client.snapshot().phase;
   try{await client.send('frame',{})}catch{}
   const final=client.snapshot().phase;
   await client.close();
   return {count,phase,final};
 });
 assert.deepEqual(result,{count:0,phase:'ready',final:'failed'});
 assert.equal(reads,2);assert.equal(writes,1);
 await probe.close();
 console.log('Chromium inbox reset recovered and ambiguous write stopped once');
 await writeFile(output+'/room-layout.json',JSON.stringify(results,null,2));
 console.log('Room layout checks passed: '+results.length+' viewports; no multiplayer requests.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
