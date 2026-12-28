'use strict';
// Step the application's own clock. All pixel reads are from our canvases.
const {chromium}=require('playwright');
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:1456,height:890},deviceScaleFactor:1});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.addInitScript(()=>{
      let queue=[],ms=0;
      const history={};
      window.requestAnimationFrame=fn=>queue.push(fn);
      Object.defineProperty(performance,'now',{value:()=>ms});
      function measure(id){
        const canvas=document.createElement('canvas'),el=document.getElementById(id);
        const w=canvas.width=220,h=canvas.height=137;
        const c=canvas.getContext('2d',{willReadFrequently:true});
        c.drawImage(el,0,0,w,h);
        const data=c.getImageData(0,0,w,h).data,old=history[id]||data;
        let touched=0,changed=0,opaque=0;
        for(let k=0;k<data.length;k+=4){
          const a=data[k+3];
          if(a>32)touched++;
          if(a>250)opaque++;
          const rgb=Math.abs(data[k]-old[k])+Math.abs(data[k+1]-old[k+1])+Math.abs(data[k+2]-old[k+2]);
          if((a>50&&rgb>16)||Math.abs(a-old[k+3])>20)changed++;
        }
        history[id]=data;
        return {coverage:+(touched/w/h).toFixed(4),opaque,changed};
      }
      window.stepScene=({t,layers})=>{
        ms=(t+2)*1000;
        const frames=queue;queue=[];
        for(const f of frames)f(ms);
        const report={state:document.querySelector('#stage').dataset.state,
          rock:document.querySelector('#lune').style.transform};
        for(const id of layers)report[id]=measure(id);
        return report;
      };
    });
    const key=k=>p.keyboard.press(k);
    const frame=(t,...layers)=>p.evaluate(a=>window.stepScene(a),{t,layers});
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await p.waitForFunction(()=>document.getElementById('stage').dataset.scenicReady==='true',null,{polling:110,timeout:14000});
    await frame(2);
    const first=await frame(2.1,'crescent','tide','sky');
    for(let i=1;i<=14;i++)await frame(2.1+.078*i);
    const second=await frame(3.28,'crescent','tide','sky');
    const gpu=await p.evaluate(()=>!!document.getElementById('crescent').getContext('webgl2'));
    assert.equal(second.state,'open');
    assert.notEqual(first.rock,second.rock,'the crescent must sway');
    if(gpu)assert.ok(second.crescent.changed>500,JSON.stringify(second.crescent));
    assert.ok(second.tide.changed>55,'the gleam has to move');
    assert.ok(second.sky.changed>100,'there must be moving brushstrokes');
    console.log('PASS motion at 220 x 137 samples',second.crescent,second.tide,second.sky);
    const frames=await p.evaluate(()=>{
      document.querySelector('[data-id=fps]').click();
      for(let i=0;i<165;i++)stepScene({t:3.3+i/240,layers:[]});
      const text=meters.textContent;
      document.querySelector('[data-id=fps]').click();
      return parseInt(text);
    });
    assert.ok(frames>=235&&frames<=244,'Frame limiter in the 240 Hz synthetic clock test '+frames);
    console.log('PASS no skipped paints under the simulated 240 Hz clock');
    await frame(4);await key('Shift+i');
    assert.equal(await p.locator('#stage').getAttribute('data-live'),'true');
    await frame(4.05);
    const coverage=[];
    for(const t of [.67,1.13,1.41,1.68,2.49,3.45,6.62,12.34]){
      const r=await frame(4+t,'vista');
      assert.equal(r.state,'moving-inspect');
      coverage.push(r.vista.coverage);
      if(t>6&&gpu)assert.ok(r.vista.changed>450,JSON.stringify(r));
    }
    assert.ok(coverage[0]>.18&&coverage[0]<.65&&coverage[1]<.96,JSON.stringify(coverage));
    for(let i=1;i<5;i++)assert.ok(coverage[i]>coverage[i-1]||coverage[i]>.999,JSON.stringify(coverage));
    assert.ok(coverage.slice(4).every(n=>n>.999));
    console.log('PASS full-screen progress and continuing live sky',coverage);
    await p.mouse.move(620,160);await p.mouse.move(820,277,{steps:7});
    await frame(16.45);await key('Space');
    assert.equal(await p.locator('#stage').getAttribute('data-paused'),'true');
    const paused=await p.screenshot();
    await frame(21.9);assert.ok(paused.equals(await p.screenshot()),'Paused image drifted');
    await key('Space');await frame(22.35);
    await p.mouse.click(7,9);
    assert.equal((await frame(22.8)).state,'moving-inspect');
    assert.equal((await frame(23.98)).state,'open');
    assert.ok(await p.locator('#screen').isHidden());
    assert.equal(await p.locator('#stage').getAttribute('data-live'),null);
    await key('i');await frame(24.05);await frame(25.43);
    await key('Escape');assert.equal((await frame(27.85)).state,'open');
    assert.deepEqual(errors,[]);
    console.log('PASS pause/resume, full-screen pointer exit, re-entry, early exit');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
