'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),url=require('node:url'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'work','scale');fs.mkdirSync(out,{recursive:true});
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 for(const dpr of [1,1.5]){
  const p=await browser.newPage({viewport:{width:1512,height:932},deviceScaleFactor:dpr});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url.pathToFileURL(path.join(root,'星夜.html')).href);
  await p.waitForSelector('#stage[data-state=open]');
  await p.keyboard.press('6');await p.waitForTimeout(400);
  const r=p.locator('#range-size'),panel=p.locator('#stage');
  const before=await panel.boundingBox(),track=await r.boundingBox(),z=before.width/900,pad=z*6.5;
  const x=t=>track.x+pad+(track.width-2*pad)*t,y=track.y+track.height/2;
  await p.mouse.move(x((100-72)/54),y);await p.waitForTimeout(60);await p.mouse.down();
  const result=[];
  for(let i of [0,1,2,3,4,5,6,5,4,3,2,1,0]){
    const pointer=x(i/6);await p.mouse.move(pointer,y,{steps:4});await p.waitForTimeout(64);
    const rect=await panel.boundingBox(),control=await r.boundingBox();
    const size=Number(await r.inputValue());
    const diff=rect.width-before.width*(.72+.09*i);
    const drift=control.x+pad+(control.width-2*pad)*i/6-pointer;
    if([0,3,6].includes(i)&&result.length<=6&&dpr===1)await p.screenshot({path:path.join(out,'drag'+i+'.png')});
    result.push([i,size,+rect.width.toFixed(2),+diff.toFixed(2),+drift.toFixed(2)]);
  }
  console.log(dpr,result);
  await p.mouse.up();await p.waitForTimeout(380);
  const final=await panel.boundingBox();
  console.log('released',final.width,await r.inputValue(),await p.locator('#foot').getAttribute('class'));
  assert.deepEqual(errors,[]);
  assert.ok(result.every(m=>Math.abs(m[3])<5.6));
  assert.ok(result.every(m=>Math.abs(m[4])<7.5));
  assert.ok(Math.abs(final.width-result.at(-1)[2])<2);
  await p.close();
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
