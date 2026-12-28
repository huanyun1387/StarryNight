'use strict';
// Test actual shaded pigment. Turn off decorative trails and glitter, then
// measure the movement of small stripes along the same arc-length curves.
const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.addInitScript(()=>{
      let ms=0,id=0,frames=new Map();
      window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
      window.cancelAnimationFrame=k=>frames.delete(k);
      Object.defineProperty(performance,'now',{value:()=>ms});
      window.advance=dt=>{const q=frames;frames=new Map();ms+=dt;q.forEach(fn=>fn(ms))};
      localStorage.setItem('nocturne.state.1',JSON.stringify({speed:100,reduced:false,settings:{
        flow:true,brush:false,shooting:false,parallax:false,swirl:true,twinkle:false,sheen:false,moonArc:false,dust:false
      }}));
    });
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await p.waitForFunction(()=>stage.dataset.scenicReady==='true',null,{polling:90,timeout:15500});
    const result=await p.evaluate(()=>{
      advance(3600);advance(20);
      if(vista.dataset.backend!=='webgl2')throw Error('No accelerated drawing backend');
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
      const w=canvas.width=1800,h=canvas.height=880;
      const paths=[0,1,2,3,4,5,6,9].map(k=>[k,NocturneMotion.track(NocturneStream.rimKnots[k])]);
      const data=paths.map(()=>[]);
      for(let j=0;j<=12;j++){
        advance(156);
        c.clearRect(0,0,w,h);c.drawImage(sky,0,0,w,h);
        const img=c.getImageData(0,0,w,h).data;
        paths.forEach(([k,p],n)=>{
          const sample=new Float32Array(p.length*9);
          for(let i=0;i<p.length;i++)for(let s=-4;s<=4;s++){
            const x=Math.round(2*(p.x[i]-s*p.ty[i])),y=Math.round(2*(p.y[i]+s*p.tx[i]));
            const r=4*(y*w+x);
            sample[9*i+s+4]=img[r+1]*.75+img[r+2]*.25;
          }
          data[n].push(sample);
        });
      }
      function profile(points,n){
        const samples=data[n],L=points.length;
        const avg=new Float32Array(samples[0].length);
        for(const frame of samples)for(let i=0;i<avg.length;i++)avg[i]+=frame[i]/samples.length;
        const limit=Math.max(16,Math.floor(L*.15)),movement=[],travel=[];
        for(let i=1;i<samples.length;i++){
          const a=samples[i-1],b=samples[i];
          let best=Infinity,dx=0;
          for(let v=-10;v<=10;v++){
            let err=0;
            for(let j=9*limit;j<9*(L-limit);j++)err+=Math.abs(a[j]-avg[j]-(b[j+v*9]-avg[j+v*9]));
            err/=9*(L-2*limit);
            if(!v)movement.push(err);
            if(err<best){best=err;dx=v}
          }
          travel.push(dx);
        }
        return {index:paths[n][0],min:+Math.min(...movement).toFixed(2),max:+Math.max(...movement).toFixed(2),travel};
      }
      return {faces:Number(sky.dataset.triangles),stats:paths.map(([k,p],n)=>profile(p,n))};
    });
    console.log('Triangles',result.faces);
    assert.ok(result.faces>10000);
    for(const r of result.stats){
      console.log('Path',r.index,'range',r.min,r.max,'travel',r.travel.join(','));
      assert.ok(r.min>1.1&&r.max/r.min<2.3,'Pigment stalled or pulsed at '+r.index);
      const direction=r.index===0||r.index===9?1:-1;
      assert.ok(r.travel.filter(x=>x*direction>=2).length>9,'Paint reversed at '+r.index);
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
