'use strict';
/* Verify the handoff between the small and large paintings. The sampling
   target never contains the desktop, DOM text, or artwork from other apps. */
const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:992,height:620}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let time=0,frames=[];
      window.requestAnimationFrame=fn=>frames.push(fn);
      Object.defineProperty(performance,'now',{value:()=>time});
      window.step=sec=>{
        const batch=frames;frames=[];time=1000*(sec+2);
        batch.forEach(fn=>fn(time));
      };
    });
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await p.waitForFunction(()=>document.querySelector('#stage').dataset.scenicReady==='true',null,{polling:110,timeout:16000});
    await p.evaluate(()=>{step(2.12);step(2.18);step(2.25)});
    await p.keyboard.press('i');
    const result=await p.evaluate(()=>{
      const $=id=>document.getElementById(id);
      const w=192,h=120;
      const dest=Object.assign(document.createElement('canvas'),{width:w,height:h});
      const c=dest.getContext('2d',{willReadFrequently:true});
      const kx=w/innerWidth,ky=h/innerHeight;
      const samples=[];
      let last=null;
      function paint(id,opacity){
        if(opacity<.001)return;
        const el=$(id),r=el.getBoundingClientRect();
        if(!r.width||!r.height)return;
        c.globalAlpha=opacity;c.drawImage(el,r.left*kx,r.top*ky,r.width*kx,r.height*ky);
      }
      for(let i=0;i<=501;i++){
        const t=i/60;
        step(2.25+t);
        c.clearRect(0,0,w,h);
        if(!$('screen').hidden){
          const a=Number($('screen').style.opacity);
          paint('vista',a);paint('traces',a);
        }
        const a=Number(getComputedStyle($('rig')).opacity);
        paint('sky',a);paint('lights',a);
        const arc=a*Number(getComputedStyle($('arc')).opacity);
        paint('crescent',arc);paint('tide',arc);
        const data=c.getImageData(0,0,w,h).data;
        let area=0,energy=0,change=0;
        for(let j=0;j<data.length;j+=4){
          const alpha=data[j+3]/255;
          area+=alpha;
          energy+=alpha*(.23*data[j]+.54*data[j+1]+.23*data[j+2]);
          if(last)change+=Math.abs(alpha*data[j+1]-last[j+1]*last[j+3]/255);
        }
        const previous=samples.at(-1);
        const fraction=area/w/h;
        samples.push({t,fraction,jump:previous?Math.abs(fraction-previous.fraction):0,energy:energy/w/h,change:change/w/h});
        last=data;
      }
      const max=key=>samples.reduce((a,b)=>a[key]>b[key]?a:b);
      return {min:Math.min(...samples.map(r=>r.fraction)),initial:samples[0].fraction,final:samples.at(-1).fraction,
        dimension:max('jump'),colour:max('change'),curve:samples.filter((r,i)=>i%15===0).map(r=>+r.fraction.toFixed(3)),
        state:$('stage').dataset.state};
    });
    console.log('Handoff',result);
    assert.deepEqual(errors,[]);
    assert.equal(result.state,'open');
    assert.ok(result.min>result.initial*.73,'Loss of the central painting');
    assert.ok(Math.abs(result.final-result.initial)<.01,'Initial and returned silhouettes should match');
    assert.ok(result.dimension.jump<.055,'Discontinuous paint coverage');
    assert.ok(result.colour.change<17,'Abrupt change in colour');
    console.log('PASS 502 samples at 60 Hz across both ends of the desktop transition');
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
