// A browser reference for the built-in Xbox scene. Never a hardware FPS result.
export async function sampleBattlefield(browser,origin,expectedAtlases){
 const page=await browser.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  // Offline play pauses on disconnect. Provide a neutral controller only in this page.
  await page.addInitScript(()=>{
   const controller={id:'Profile pad',index:0,connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[controller]});
  });
  await page.goto(origin,{waitUntil:'networkidle'});
  await page.evaluate(()=>{ASSET.auditAll=true;syncArtScope()});
 await page.waitForFunction(count=>ASSET.n===count&&PAINT.terrain,expectedAtlases);
  const report=await page.evaluate(async()=>{
   mode='title';
   if(!loadSeriesSPerformanceSave(200)||S.us.length!==200)throw Error('200-unit fixture failed');
   snd=mus=0;
   const batches=[];
   // Interleave controls on the same page so simulation, input and RAF stay live.
   const render=draw;
   try{
   // Reverse the second sweep to expose warm-up or time-dependent effects.
   for(const preset of [0,1,2,-1,2,1,0]){
    const stage=preset<0?'skip':'render';
    if(!setXboxPicturePreset(Math.max(0,preset)))throw Error('Picture preset unavailable');
    let calls=0;
    draw=dt=>{calls++;if(stage==='render')return render(dt)};
    const start=S.t;
    const raf=[],loop=[],draws=[],steps=[];
    for(let i=0;i<110;i++){
     await new Promise(requestAnimationFrame);
     if(mode!=='play'||GRAPHICS_RECOVERY.lost.size)throw Error('Browser profile interrupted '+JSON.stringify({mode,connected:!!pad,hidden:document.hidden,lost:GRAPHICS_RECOVERY.lost.size,error:CK_ERR}));
     if(i<20)continue;
     raf.push(perfFrameIntervalMs);loop.push(perfLoopMs);draws.push(perfDrawMs);steps.push(perfStepMs);
    }
    function stats(values){
     if(!values.every(Number.isFinite))throw Error('Invalid performance sample');
     values.sort((a,b)=>a-b);
     const p=q=>+values[Math.ceil(values.length*q)-1].toFixed(2);
     return {p50:p(.5),p95:p(.95),p99:p(.99),over16:values.filter(v=>v>16).length};
    }
    if(S.t<=start||S.us.length!==200||calls<100)throw Error('Invalid pacing control '+stage);
    const scale=CK_XBOX_PICTURE_PRESETS[Math.max(0,preset)].scale;
    if(cv.width!==1920*scale||cv.height!==1080*scale||
       (scale<1&&(!perfSharpHud||hudCanvas.width!==1920||hudCanvas.height!==1080)))
     throw Error('Unexpected world or HUD size at '+scale+' scale '+cv.width+'x'+cv.height);
    batches.push({stage,scale,world:[cv.width,cv.height],renderedFrames:stage==='render'?calls:0,elapsedSimSeconds:+(S.t-start).toFixed(3),longFrames:raf.filter(v=>v>25).length,rafMs:stats(raf),loopMs:stats(loop),drawMs:stats(draws),simulationPerFrameMs:stats(steps),units:S.us.length});
   }
   }finally{draw=render}
   if(!fixtureTickWindow?.n)throw Error('Missing fixture tick samples');
   return {canvas:[cv.width,cv.height],framesPerBatch:90,batches,ticks:fixtureTickWindow.n,over16Ticks:fixtureTickWindow.over};
  });
  if(errors.length)throw Error(errors.join(', '));
  console.log('chromium-200-unit-sample '+JSON.stringify(report));
 }finally{await page.close()}
}
