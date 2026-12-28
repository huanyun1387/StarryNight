'use strict';
// Exercise the real inspection under a deterministic clock. No desktop,
// sample footage, or screenshots are used as input.
const {chromium}=require('playwright');
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const errors=[];
    for(const [width,height,software] of [[1280,800,false],[1760,580,false],[620,900,false],[1100,690,true]]){
      const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(cpu=>{
        let queue=[],ms=0;
        window.requestAnimationFrame=fn=>queue.push(fn);
        Object.defineProperty(performance,'now',{value:()=>ms});
        window.paintStep=t=>{
          ms=(t+2)*1000;
          const frames=queue;queue=[];for(const fn of frames)fn(ms);
          return document.getElementById('stage').dataset.state;
        };
        if(cpu){
          const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(kind,...args){
            return kind.startsWith('webgl')?null:original.call(this,kind,...args);
          };
        }
      },software);
      await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
      await p.waitForFunction(()=>document.querySelector('#stage').dataset.scenicReady==='true',null,{polling:120,timeout:16000});
      await p.evaluate(()=>{
        paintStep(2.08);paintStep(2.14);paintStep(2.2);
        const moment=NocturneVortex.moment,eye=NocturneValley.dolly;
        NocturneValley.dolly=(...args)=>window.cameraEye=eye(...args);
        NocturneVortex.moment=(...a)=>window.whorl=moment(...a);
      });
      const step=t=>p.evaluate(v=>paintStep(v),t);
      await p.keyboard.press('Shift+i');
      const stats=await p.evaluate(()=>{
        const w=Math.floor(innerWidth/2),h=Math.floor(innerHeight/2);
        const layer=document.createElement('canvas');layer.width=w;layer.height=h;
        const c=layer.getContext('2d',{willReadFrequently:true}),view=document.getElementById('vista');
        const unit=Math.min(1.09*w,h)/720;
        const samples=[];
        for(const t of [.36,.62,.91,1.20,1.48,1.83,2.29,2.51,2.84,3.55,7.1]){
          window.whorl=null;
          if(paintStep(2.2+t)!=='moving-inspect')throw Error('Unexpected inspection state at '+t);
          c.clearRect(0,0,w,h);c.drawImage(view,0,0,w,h);
          const data=c.getImageData(0,0,w,h).data,f=window.whorl;
          const cx=f?(f.x-f.l)*w/f.w:w*.558,cy=f?(f.y-f.b)*h/f.h:h*.466;
          let core=0,left=0,right=0,alpha=0,sky=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const n=4*(y*w+x),r=data[n],g=data[n+1],b=data[n+2];
            if(data[n+3]<82)continue;
            alpha++;
            if(b>r*1.35&&b>50)sky++;
            if(r<165||g<89||b>g*.68||r<g*1.03)continue;
            if((x-cx)**2+(y-cy)**2<Math.pow(unit*71,2))core++;
            if(Math.abs(y-cy)>85*unit)continue;
            if(x<cx*.6)left++;
            if(x>cx+.4*(w-cx))right++;
          }
          samples.push({t,centre:f?[f.x,f.y]:null,z:window.cameraEye[2],active:!!f,coverage:+(alpha/w/h).toFixed(4),blue:+(sky/w/h).toFixed(4),core,left,right});
        }
        return {backend:view.dataset.backend,samples};
      });
      if(process.env.NOCTURNE_DETAILS)console.log(stats.samples);
      const s=stats.samples;
      const note=width+'x'+height+' '+stats.backend;
      assert.equal(stats.backend,software?'canvas':'webgl2');
      for(const {centre} of s)if(centre){
        assert.ok(Math.hypot(centre[0]-540.16,centre[1]-109.5)<.02,note+' swirl left the original crescent');
      }
      assert.ok(s.at(-1).z>s[6].z+94&&s.at(-1).z>s[9].z,note+' missing forward flight after the reveal');
      assert.ok(s[0].core>50,note+' missing gold centre');
      assert.ok(s[0].core>s[0].left+s[0].right,note+' arms should follow the centre');
      assert.ok(s[3].left>40&&s[3].right>40,note+' gold was not carried to both sides');
      assert.ok(s[3].blue>.15&&s[3].coverage>s[0].coverage,note+' blue brush front failed');
      assert.ok(s[4].coverage>s[3].coverage,note+' expanding coverage stalled');
      assert.ok(s.slice(8).every(f=>!f.active&&f.coverage>.998),note+' vortex failed to hand over to the sky');
      assert.ok(s[8].core+s[8].left+s[8].right<(s[3].left+s[3].right+s[3].core)*.22,note+' overlay survived the opening');
      await p.keyboard.press('Escape');assert.equal(await step(11.2),'open');
      // Return directly from a nascent eye, travelling arms and late fraying.
      for(const [i,t] of [.23,1.08,2.35].entries()){
        const base=12+i*5;
        await step(base);await p.keyboard.press('i');await step(base+t);
        await p.keyboard.press('Space');await step(base+t+.16);
        await p.keyboard.press('Escape');
        assert.equal(await step(base+t+.26),'moving-inspect');
        assert.equal(await step(base+t+1.95),'open');
        assert.ok(await p.locator('#screen').isHidden());
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',note,'moon anchor, two waves, forward flight, three interruptions');
      await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
