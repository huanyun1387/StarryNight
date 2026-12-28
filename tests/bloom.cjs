'use strict';
// Exercise each opening path and the pointer-driven camera using the real UI.
const {chromium}=require('playwright');
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try {
    const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let ms=0,jobs=[];
      window.requestAnimationFrame=fn=>jobs.push(fn);
      Object.defineProperty(performance,'now',{value:()=>ms});
      window.paintAt=t=>{
        ms=t*1000;
        const batch=jobs;jobs=[];for(const cb of batch)cb(ms);
        const el=id=>document.getElementById(id);
        const opacity=id=>Number(getComputedStyle(el(id)).opacity);
        return {state:el('stage').dataset.state,art:opacity('art'),tools:opacity('tools'),arc:opacity('arc')};
      };
    });
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await p.waitForFunction(()=>document.querySelector('#stage').dataset.scenicReady==='true',null,{polling:110,timeout:16000});
    await p.evaluate(()=>{
      const dolly=NocturneValley.dolly;
      NocturneValley.dolly=(...v)=>window.eye=dolly(...v);
    });
    const at=t=>p.evaluate(v=>paintAt(v),t);
    const shots=await p.evaluate(()=>[0,.16,.82,1.52,2.17,2.53,2.85,3.24,3.32].map(paintAt));
    if(process.env.NOCTURNE_DETAILS)console.log(shots);
    assert.equal(shots[0].state,'moving-intro');
    assert.ok(shots[0].art<.02&&shots[1].art>0&&shots[1].art<.5&&shots[2].art>.98);
    assert.ok(shots[3].arc<.01&&shots[4].arc>0&&shots[6].arc>.98);
    assert.ok(shots[4].tools<.01&&shots[5].tools>0&&shots[5].tools<1&&shots[6].tools>.98);
    assert.equal(shots.at(-1).state,'open');
    const control=p.locator('[data-id="parallax"]');
    assert.equal(await p.locator('#page .enamel').count(),0);
    assert.equal(await p.locator('#page .cell .rocker').count(),15);
    assert.equal(await control.getAttribute('aria-checked'),'true');
    const r=await p.locator('#stage').boundingBox();
    let now=3.32;
    const settle=async()=>p.evaluate(t=>{
      for(let i=1;i<=12;i++)paintAt(t-.48+i*.04);
      const box=el=>el.getBoundingClientRect();
      const cells=document.querySelectorAll('#page .cell');
      const hits=[...document.querySelectorAll('#front button')].filter(el=>{
        const b=box(el);
        return !el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5))&&!el.disabled;
      });
      const center=el=>box(el).x+box(el).width*.5;
      // A tilted rectangle's bounding-box centre is not its projected centre.
      const projection=new DOMMatrixReadOnly(getComputedStyle(cast).transform);
      const shadow=projection.m41/projection.m44*box(stage).width/900;
      return {eye:window.eye[0],moon:center(inspect),keys:center(cells[7]),shadow,
        ratio:box(cells[0]).width/box(cells[14]).width,miss:hits.length,
        transform:document.getElementById('front').style.transform};
    },now+=.48);
    const look=async(u,v)=>{await p.mouse.move(r.x+u*r.width,r.y+v*r.height);return settle()};
    const left=await look(.24,.3),right=await look(.91,.66);
    if(process.env.NOCTURNE_DETAILS)console.log(left,right);
    assert.ok(right.eye-left.eye>6,'background camera did not move');
    assert.ok(right.keys-left.keys>r.width*.014&&right.shadow-left.shadow<(right.keys-left.keys)*.7);
    assert.ok(left.ratio>1.06&&right.ratio<.98,'the two edges have no foreshortening');
    assert.ok(left.moon-right.moon>r.width*.014,'moon did not move behind the controls');assert.equal(left.miss+right.miss,0);
    for(const selector of ['.scroll','[data-favorite=starlight]','[data-page="1"]','#actions button:last-child','[data-id="parallax"]']){
      const el=p.locator(selector),b=await el.boundingBox();
      const x=b.x+b.width/2,y=b.y+b.height/2;
      await p.mouse.move(x,y);await settle();
      assert.ok(await el.evaluate((n,q)=>n.contains(document.elementFromPoint(...q)),[x,y]),selector+' slid past the pointer');
    }
    await p.mouse.down();
    const down=await control.boundingBox();
    await p.mouse.move(down.x+down.width*.67,down.y+down.height/2);await settle();
    assert.deepEqual(await control.boundingBox(),down,'hit area moved while pressed');
    await p.mouse.up();assert.equal(await control.getAttribute('aria-checked'),'false');
    assert.equal((await settle()).transform,'');
    await control.evaluate(el=>el.click());
    await settle();
    const start=now;
    await p.keyboard.press('m');assert.equal((await at(start+.5)).state,'moving-fold');
    assert.equal((await at(start+1.82)).state,'folded');
    await p.keyboard.press('m');assert.equal((await at(start+1.95)).state,'moving-open');
    assert.ok((await at(start+3.14)).tools<.02);
    assert.equal((await at(start+5.15)).state,'open');
    await p.keyboard.press('r');
    const restart=await at(start+6.29);
    assert.equal(restart.state,'moving-intro');
    assert.ok(restart.tools<.02&&restart.art<.15,'replay skipped the seed');
    assert.equal((await at(start+9.55)).state,'open');
    assert.deepEqual(errors,[]);
    console.log('PASS star and crescent, floating options, perspective, stable targets, camera parallax, fold and replay');
  } finally {await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
