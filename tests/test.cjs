'use strict';
const {chromium}=require('playwright');
const path=require('node:path'), fs=require('node:fs'), url=require('node:url'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const file=url.pathToFileURL(path.join(root,'星夜.html')).href;
const work=path.join(root,'work','checks');
fs.mkdirSync(work,{recursive:true});
const results=[];
const log=(s)=>{results.push(s);console.log(s)};
const measured={};
const errors=[];
function check(page){
  page.on('pageerror',err=>errors.push(err.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(!/^(file:|blob:|data:)/.test(r.url()))errors.push('Unexpected external request '+r.url())});
  page.setDefaultTimeout(4200);
}
const sleep=(p,t)=>p.waitForTimeout(t);
const mode=(p,k='open')=>p.waitForSelector('#stage[data-state='+k+']',{timeout:10800});
const shot=(p,s)=>p.screenshot({path:path.join(work,s+'.png')});
async function exercise(browser) {
  const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const p=await ctx.newPage();check(p);
  const loc=s=>p.locator(s);
  const click=(s)=>loc(s).click({timeout:3700});
  const tab=async n=>{await click('[data-group='+n+']');await sleep(p,375)};
  const type=k=>p.keyboard.press(k);
  const switches=()=>loc('button[role="switch"]').count();
  const get=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nocturne.state.1')));
  const ret=()=>loc('#stage').getAttribute('data-state');
  const selected=n=>loc('button[data-id='+n+']').getAttribute('aria-checked');
  const toggle=async id=>{
    const old=await selected(id);
    await click('[data-id='+id+']');
    assert.notEqual(old,await selected(id),'Switch '+id);
  };
  await p.goto(file);await mode(p);
  measured.startupMs=Number(await loc('#stage').getAttribute('data-paint-ms'));
  assert.equal(await switches(),15);
  await shot(p,'start');
  assert.equal(await selected('flow'),'true');
  await toggle('parallax');await toggle('parallax');
  await click('[data-action=down]');await sleep(p,340);assert.equal(await switches(),15);
  await type('PageDown');await sleep(p,320);assert.equal(await switches(),2);
  await click('[data-page="0"]');await sleep(p,385);
  const track=await loc('.scroll').boundingBox(), tx=track.x+track.width/2;
  await p.mouse.move(tx,track.y+track.height*.22);await p.mouse.down();
  await p.mouse.move(tx,track.y+track.height*.94,{steps:10});await sleep(p,350);
  assert.equal(await switches(),2,'drag track to last page');
  await p.mouse.move(tx,track.y+track.height*.14,{steps:10});await p.mouse.up();await sleep(p,380);
  assert.equal(await switches(),15);assert.equal(await loc('[data-page="0"]').getAttribute('aria-current'),'page');
  await click('[data-favorite=play]');
  await click('[data-filter=favorites]');await sleep(p,320);
  assert.equal(await switches(),5);await click('[data-favorite=play]');assert.equal(await switches(),4);
  await click('[data-filter=enabled]');await sleep(p,340);
  const before=await switches();
  await click('[data-id=starlight]');assert.equal(await switches(),before-1);
  await click('[data-filter=enabled]');await sleep(p,330);await toggle('starlight');
  log('PASS 3 pages, scrollbar drag, category navigation, favorites, active-only filtering');
  await type('Control+f');await loc('#query').fill('油彩');
  assert.equal(await switches(),1);assert.equal(await selected('flow'),'true');
  await loc('#query').fill('sHOotING  sTars');assert.equal(await switches(),1);
  await loc('#query').fill('你好');assert.equal(await switches(),0);await shot(p,'empty');
  await click('.empty button');assert.equal(await switches(),15);
  await type('Escape');assert.equal(await loc('#find').isVisible(),false);
  await tab('sound');await tab('search');await loc('#query').fill('soft');
  assert.equal(await switches(),1);await click('#clear');assert.equal(await switches(),15);
  log('PASS Chinese and case-insensitive English search, empty state, clear button');
  const ids=new Set();
  for(const group of ['stats','sky','wind','sound']) {
    await tab(group);
    assert.equal(await switches(),8,group);
    const keys=await loc('.switch').evaluateAll(a=>a.map(b=>b.dataset.id));
    for(const id of keys){await toggle(id);ids.add(id)}
    if(group==='stats'){
      await sleep(p,430);
      const n=await loc('#meters span').count(),v=await loc('#meters').textContent();
      assert.equal(n,8);assert.ok(v.includes('FPS')&&v.includes('ms'));
      await shot(p,'meters');
    }
    if(group==='wind'||group==='sound'){
      const field=group==='wind'?'speed':'volume';
      await loc('input[type=range]').focus();await type('Home');
      assert.equal((await get())[field],0);await type('End');assert.equal((await get())[field],100);
      await shot(p,group);
    }
    for(const id of keys)await toggle(id);
  }
  assert.equal(ids.size,32);
  log('PASS all 32 settings toggle both ways, live readouts, both range sliders');
  await tab('colors');
  for(let i=1;i<6;i++){
    await click('[data-theme="'+i+'"]');
    await sleep(p,650);assert.equal((await get()).theme,i);
    await shot(p,'theme'+i);
  }
  await click('[data-theme="1"]');
  await p.getByRole('button',{name:'English'}).click();
  assert.equal((await get()).lang,'en');
  await p.getByRole('button',{name:'文言'}).click();
  assert.equal((await get()).lang,'zh');
  await loc('#range-size').focus();await type('ArrowLeft');assert.equal((await get()).size,99);
  await type('l');assert.equal((await get()).lang,'en','shortcuts after dragging a range');
  await type('l');assert.equal((await get()).lang,'zh');
  await click('[data-preference=plain]');await tab('all');
  assert.equal(await loc('[data-id=starlight] .name').textContent(),'群星垂辉');
  await click('#actions [data-action=focus]');assert.equal((await get()).dim,true);
  await p.reload();await mode(p);assert.equal((await get()).dim,true);
  assert.equal(await loc('[data-id=starlight] .name').textContent(),'群星垂辉');
  await type('d');await sleep(p,700);await shot(p,'chinese');
  log('PASS 6 palettes, bilingual labels, size, darkening, settings after reload');
  assert.equal(await loc('#actions button').count(),3);
  await type('h');await sleep(p,120);assert.equal(await ret(),'open');
  await p.mouse.dblclick(475,432);await sleep(p,160);assert.equal(await ret(),'open');
  await click('#actions [data-action=collapse]');await mode(p,'folded');
  const a=await loc('#orb').boundingBox();const x=a.x+a.width/2,y=a.y+a.height/2;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+238,y-162,{steps:9});await p.mouse.up();
  await sleep(p,270);
  const b=await loc('#orb').boundingBox();assert.ok(Math.abs(b.x-a.x-238)<3);assert.equal(await ret(),'folded');
  await shot(p,'star');
  await type('Shift+F10');assert.ok(await loc('#menu').isVisible());
  await type('ArrowDown');assert.equal(await loc('#menu button:focus').count(),1);
  await type('Escape');assert.ok(!(await loc('#menu').isVisible()));
  const bx=b.x+b.width/2,by=b.y+b.height/2;
  await p.mouse.move(bx,by);await p.mouse.down();await p.mouse.move(1439,898,{steps:8});await p.mouse.up();
  await loc('#orb').click({button:'right'});
  const popup=await loc('#menu').boundingBox();assert.ok(popup.x+popup.width<1440&&popup.y+popup.height<900,'menu inside viewport');
  await type('Escape');await sleep(p,250);await click('#orb');await mode(p);
  const area1=await loc('#place').boundingBox();
  await p.mouse.move(area1.x+area1.width*.31,area1.y+area1.height*.53);await p.mouse.down();await p.mouse.move(560,394,{steps:8});await p.mouse.up();
  const area2=await loc('#place').boundingBox();assert.ok(Math.abs(area2.x-area1.x)>28);
  await type('Home');
  await p.mouse.click(535,450,{button:'right'});await sleep(p,120);await shot(p,'menu');
  await p.getByRole('menuitem',{name:/改用英文/}).click();assert.equal((await get()).lang,'en');
  await click('#actions [data-action=reset]');await mode(p);
  await p.mouse.click(535,450,{button:'right'});await p.getByRole('menuitem',{name:'Restore defaults'}).click();
  assert.equal((await get()).theme,0);assert.equal((await get()).size,100);
  log('PASS three header actions, draggable star, restore, window drag, edge menu, keyboard navigation, replay and reset');
  await tab('sky');
  const saved=await get();
  await click('#inspect');await mode(p,'moving-inspect');await p.waitForSelector('#screen:visible',{timeout:6500});
  const bounds=await loc('#vista').boundingBox();
  assert.equal(bounds.width,1440);assert.equal(bounds.height,900);
  assert.deepEqual([bounds.x,bounds.y],[0,0]);
  await type('Space');assert.equal(await loc('#stage').getAttribute('data-paused'),'true');
  await sleep(p,140);await type('Space');assert.equal(await loc('#stage').getAttribute('data-paused'),'false');
  await sleep(p,995);await shot(p,'new-strokes');
  await sleep(p,1740);await shot(p,'entire-sky');await mode(p);
  assert.equal(await loc('[data-group=sky]').getAttribute('aria-pressed'),'true');
  assert.equal(await loc('#screen').isVisible(),false);
  assert.equal(await loc('#traces').isVisible(),false);
  assert.equal(await loc('img,video,iframe').count(),0);
  assert.deepEqual(await get(),saved);
  await type('i');await mode(p,'moving-inspect');await sleep(p,120);await type('Escape');await mode(p);
  await tab('colors');await click('#page .row .text-link:first-child');await mode(p,'moving-inspect');await sleep(p,740);await p.mouse.click(125,34);
  await mode(p);assert.equal(await loc('[data-theme="0"]').getAttribute('aria-pressed'),'true');
  log('PASS full inspection via moon, pause/resume, early exit from panel and palette, state restoration');
  await ctx.close();
}
async function display(browser){
  for(const spec of [[1280,720,1],[1920,1080,1],[1706,1066,1.5],[1024,768,1],[846,391,1.25]]){
    const [width,height,deviceScaleFactor]=spec;
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor,reducedMotion:'reduce'});check(p);
    await p.goto(file);await mode(p);await sleep(p,140);await shot(p,'layout-'+width);
    const metrics=await p.evaluate(()=>{
      const rect=document.querySelector('#place').getBoundingClientRect();
      const rows=Array.from(document.querySelectorAll('.cell')).map(r=>{
        const track=r.querySelector('.rocker').getBoundingClientRect();
        const name=r.querySelector('.name').getBoundingClientRect();
        return {gap:track.x-name.right,height:name.height};
      });
      return {inside:rect.x>=-1&&rect.y>=-1&&rect.bottom<innerHeight+1&&rect.right<innerWidth+1,gap:Math.min(...rows.map(r=>r.gap)),text:Math.min(...rows.map(r=>r.height))};
    });
    assert.equal(metrics.inside,true,'Panel within '+width);assert.ok(metrics.gap>1.4,JSON.stringify(metrics));
    measured[width]=metrics;await p.close();
  }
  log('PASS layout checks from 846 to 1920 CSS pixels at 100%, 125% and 150% scale');
}
async function fallback(browser) {
  const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});check(p);
  await p.addInitScript(()=>{
    const old=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...extra){if(type==='webgl2')return null;return old.call(this,type,...extra)};
    window.Worker=undefined;
    Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled')}});
  });
  // With workers disabled the main thread must draw the entire scene before load.
  await p.goto(file,{timeout:15000});await mode(p);await p.keyboard.press('c');await sleep(p,380);await shot(p,'cpu');
  assert.equal(await p.locator('.switch').count(),15);
  await p.keyboard.press('m');await mode(p,'folded');
  await p.keyboard.press('m');await mode(p);
  await p.keyboard.press('i');await mode(p,'moving-inspect');await p.waitForSelector('#screen:visible');
  assert.equal(await p.locator('#vista').getAttribute('data-backend'),'canvas');
  await p.keyboard.press('Space');
  assert.equal(await p.locator('#stage').getAttribute('data-paused'),'true');
  await shot(p,'software-first');
  await p.keyboard.press('Space');await sleep(p,590);await p.keyboard.press('Space');
  assert.equal(await p.locator('#stage').getAttribute('data-paused'),'true');
  await shot(p,'software-sky');
  await p.keyboard.press('Escape');await mode(p);await p.close();
  log('PASS fallback without WebGL, Workers or persistence. Reduced-motion folding and reopening.');
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
   if(!process.argv[2]||process.argv[2]==='main')await exercise(browser);
   if(!process.argv[2]||process.argv[2]==='display')await display(browser);
   if(!process.argv[2]||process.argv[2]==='fallback')await fallback(browser);
   assert.deepEqual(errors,[]);
   log('PASS no console errors or external requests in the offline file');
   fs.writeFileSync(path.join(work,'summary.json'),JSON.stringify({results,measured},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
