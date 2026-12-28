'use strict';
// Pixel checks in the UI itself. The WebGL framebuffer is read during the
// render tick, before the compositor retires its drawing buffer.
const {chromium}=require('playwright');
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const distance=(a,b)=>Math.hypot(...a.map((c,i)=>c-b[i]));
const keys=['blue','iris','jade','rose','amber','ice'];
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    for(const cpu of [false,true]){
      const p=await browser.newPage({viewport:{width:1250,height:790},reducedMotion:'no-preference'}),errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(software=>{
        let ms=0,jobs=[];
        if(software){
          const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(kind,...args){
            return kind.startsWith('webgl')?null:original.call(this,kind,...args);
          };
        }
        Object.defineProperty(performance,'now',{value:()=>ms});
        window.requestAnimationFrame=fn=>jobs.push(fn);
        window.tick=dt=>{
          ms+=dt;const list=jobs;jobs=[];for(const fn of list)fn(ms);
          return document.getElementById('stage').dataset.state;
        };
        window.pixels=(source,bright=false)=>{
          const box=document.createElement('canvas'),c=box.getContext('2d',{willReadFrequently:true});
          const width=box.width=source.id==='vista'?440:100,height=box.height=width*source.height/source.width;
          c.drawImage(source,0,0,width,height);
          const data=c.getImageData(0,0,width,height).data,sum=[0,0,0];
          let n=0;
          for(let i=0;i<data.length;i+=4){
            if(data[i+3]<160||bright&&Math.max(data[i],data[i+1],data[i+2])<185)continue;
            for(let j=0;j<3;j++)sum[j]+=data[i+j];
            n++;
          }
          if(n<23)throw Error('No visible paint in '+(source.id||source.className));
          return sum.map(x=>Math.round(x/n));
        };
      },cpu);
      await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
      await p.waitForFunction(()=>stage.dataset.scenicReady==='true',null,{polling:150,timeout:18000});
      const step=dt=>p.evaluate(t=>tick(t),dt),key=k=>p.keyboard.press(k);
      await p.evaluate(()=>{
        tick(3600);tick(50);
        const moment=NocturneVortex.moment;
        NocturneVortex.moment=(...args)=>window.whorl=moment(...args);
      });
      const r=await p.locator('#stage').boundingBox(),all=[];
      for(let id=0;id<(cpu?3:6);id++){
        const target=await p.locator('.switch[data-id=parallax]').boundingBox();
        await p.mouse.move(target.x+target.width*.55,target.y+target.height*.5);
        await p.evaluate(()=>{for(let j=0;j<10;j++)tick(48)});
        await p.waitForTimeout(325);
        const panel=await p.evaluate(()=>{
          const node=document.querySelector('.switch[data-id=parallax]'),b=inspect.getBoundingClientRect();
          return {theme:document.documentElement.dataset.palette,hover:node.matches(':hover'),
            hot:pixels(node.querySelector('canvas.warm')),cold:pixels(node.querySelector('canvas.cool')),
            bead:pixels(node.querySelector('canvas.day')),nav:pixels(selected),
            glow:getComputedStyle(node.querySelector('.rocker')).filter,
            name:getComputedStyle(node.querySelector('.name')).color,
            text:getComputedStyle(document.querySelector('.switch[aria-checked=true] .name')).color,
            field:getComputedStyle(node.closest('.cell'),'::before').backgroundImage,
            centre:[b.x+b.width*.5,b.y+b.height*.5]};
        });
        assert.equal(panel.theme,keys[id]);assert.ok(panel.hover);assert.notEqual(panel.glow,'none');
        await key('i');
        const inspection=await p.evaluate(()=>{
          tick(345);
          const origin=[whorl.x,whorl.y],curl=pixels(vista,true);
          tick(735);
          const wave=pixels(vista,true);
          tick(3170);
          return {backend:vista.dataset.backend,origin,curl,wave,sky:pixels(vista)};
        });
        assert.equal(inspection.backend,cpu?'canvas':'webgl2');
        const centre=[r.x+inspection.origin[0]*r.width/900,r.y+inspection.origin[1]*r.height/440];
        assert.ok(distance(centre,panel.centre)<.3,'vortex detached from the moving moon '+JSON.stringify([centre,panel.centre]));
        assert.equal(await step(4400),'open');await step(25);
        await key('m');assert.equal(await step(1850),'folded');
        const orb=await p.evaluate(()=>pixels(orbPaint));
        const result={...panel,...inspection,orb};
        if(process.env.NOCTURNE_DETAILS)console.log(result);
        for(const prev of all){
          for(const k of ['glow','name','text','field'])assert.notEqual(result[k],prev[k],keys[id]+' unchanged '+k);
          for(const k of ['hot','cold','nav','bead','orb','curl','wave','sky']){
            assert.ok(distance(result[k],prev[k])>6,panel.theme+' vs '+prev.theme+' '+k+' '+result[k]+' / '+prev[k]);
          }
        }
        all.push(result);
        await key('c');
        const changed=await p.evaluate(()=>{
          const samples=[];
          for(const dt of [0,80,55,65,100,180,330,690]){
            tick(dt);
            const c=orbPaint.getContext('2d'),a=c.getImageData(orbPaint.width/2,orbPaint.height/2,1,1).data[3];
            if(a<249)throw Error('Hole during wash, centre alpha '+a);
            samples.push(pixels(orbPaint));
          }
          return samples;
        });
        assert.ok(distance(changed[0],changed.at(-1))>10,'folded colour did not change');
        assert.ok(changed.some(v=>distance(v,changed[0])>4&&distance(v,changed.at(-1))>4),'instant switch');
        await key('m');assert.equal(await step(3280),'open');await step(50);
      }
      assert.deepEqual(errors,[]);await p.close();
      console.log('PASS',cpu?'canvas':'webgl2',all.length,'palettes, hover, controls, moving moon, inspection, orbital wash');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
