'use strict';
// Real controls, deterministic frame times. Test gestures with and without
// continuous sky movement. Only the app's own canvases are sampled.
const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:1440,height:900}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.addInitScript(()=>{
      let time=0,id=0,frames=new Map();
      window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
      window.cancelAnimationFrame=k=>frames.delete(k);
      Object.defineProperty(performance,'now',{value:()=>time});
      window.step=delta=>{const batch=frames;frames=new Map();time+=delta;batch.forEach(fn=>fn(time))};
      localStorage.setItem('nocturne.state.1',JSON.stringify({speed:0,reduced:false,settings:{parallax:false}}));
    });
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await p.waitForFunction(()=>document.querySelector('#stage').dataset.scenicReady==='true',null,{polling:110,timeout:17000});
    await p.evaluate(()=>{step(3600);step(40);step(40)});
    await p.keyboard.press('6');await p.waitForTimeout(390);
    const result=await p.evaluate(()=>{
      const r=document.getElementById('range-size'),width=()=>stage.getBoundingClientRect().width;
      const base=width(),size=()=>Math.round(width()/base*10000)/100;
      const sample=(count,ms)=>Array.from({length:count},()=>{step(ms);return size()});
      const key=key=>r.dispatchEvent(new KeyboardEvent('keydown',{key,cancelable:true,bubbles:true}));
      const wheel=d=>stage.dispatchEvent(new WheelEvent('wheel',{deltaY:d,ctrlKey:true,bubbles:true,cancelable:true}));
      r.focus();key('End');
      const up=sample(16,35);
      key('Home');const down=sample(9,27);
      wheel(-100);wheel(-100);key('End');const undo=sample(21,27);
      key('Home');const half=sample(25,30);
      const b=r.getBoundingClientRect();
      for(const type of ['pointerdown','pointerup'])r.dispatchEvent(new PointerEvent(type,{pointerId:14,isPrimary:true,buttons:type==='pointerdown'?1:0,
        clientX:b.x+b.width*.67,clientY:b.y+b.height*.5,cancelable:true,bubbles:true}));
      const tap=[size(),...sample(15,40)];
      wheel(-100);wheel(-100);const fast=sample(15,28);
      return {up,down,undo,half,tap,fast,saved:JSON.parse(localStorage.getItem('nocturne.state.1')).size};
    });
    console.log('size',JSON.stringify(result));
    const {up,down,undo,half,tap,fast,saved}=result;
    const asc=a=>a.every((x,i)=>i===0||x>=a[i-1]);
    assert.ok(asc(up)&&up[0]>100&&up[0]<102&&up.at(-1)===126);
    assert.ok(asc(down.slice().reverse())&&down.at(-1)>72);
    assert.ok(Math.abs(undo[0]-down.at(-1))<4&&undo.at(-1)===126);
    assert.ok(asc(half.slice().reverse())&&half.at(-1)===72);
    assert.ok(asc(tap)&&tap[0]===72&&tap[1]<75&&tap.at(-1)>105);
    assert.ok(asc(fast)&&Math.abs(fast.at(-1)-saved)<.03&&Math.abs(fast.at(-1)-tap.at(-1)-10)<.1);
    await p.evaluate(()=>{
      const canvas=Object.assign(document.createElement('canvas'),{width:900,height:440});
      const c=canvas.getContext('2d',{willReadFrequently:true});
      window.pick=i=>document.querySelector('[data-theme="'+i+'"]').click();
      window.take=ms=>{
        step(ms);c.clearRect(0,0,900,440);c.drawImage(sky,0,0,900,440);c.drawImage(crescent,0,0,236,440);
        return [[596,183],[767,165],[182,121],[75,209]].map(([x,y])=>{
          const d=c.getImageData(x-10,y-10,20,20).data;
          let sum=0;for(let i=0;i<d.length;i+=4)sum+=d[i]-d[i+2];
          return Math.round(sum/400);
        });
      };
    });
    const sample=async (name,expr)=>{
      const r=await p.evaluate(expr);console.log(name,r);
      if(process.env.NOCTURNE_SHOTS)await p.screenshot({path:path.resolve(__dirname,'../work/'+name+'.png')});
      return r;
    };
    const first=await sample('wash0',()=>{pick(3);return take(0)});
    const mid=await sample('wash1',()=>take(380));
    const late=await sample('wash2',()=>take(312));
    const full=await sample('wash3',()=>take(815));
    assert.ok(mid[0]-first[0]>25&&Math.abs(first[3]-mid[3])<5);
    assert.ok(late[3]>=first[3]&&full[3]-first[3]>20);
    const chain=await p.evaluate(()=>{
      pick(2);take(0);const before=take(344);pick(4);
      const next=take(0);take(92);pick(1);take(0);take(75);pick(0);take(0);
      return {before,next,final:take(1800)};
    });
    console.log('rapid',chain);
    assert.deepEqual(chain.before,chain.next);
    assert.deepEqual(chain.final,first);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
