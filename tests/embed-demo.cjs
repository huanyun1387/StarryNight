'use strict';
const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'..'),dir=path.resolve(process.argv[2]||path.join(root,'dist','StarryNight'));
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
   const p=await b.newPage({viewport:{width:1440,height:854},deviceScaleFactor:1.25});
   const errors=[];p.on('pageerror',e=>errors.push(e.stack));
   await p.goto(url.pathToFileURL(path.join(dir,'examples','embed.html')).href);
   const f=p.frameLocator('iframe'),control=k=>f.locator('[data-control="'+k+'"]');
   await p.getByText('轻叩星芒，另换丹青').waitFor({timeout:25000});
   await p.waitForTimeout(500);await p.screenshot({path:path.join(root,'work','embed-example.png')});
   await control('palette').click();await p.getByText('紫藤垂露').waitFor();
   await control('motion').click();await p.getByText('已止').waitFor();
   assert.equal(await control('motion').getAttribute('aria-checked'),'false');
   await control('more').click();
   assert.equal(await f.locator('[data-id=flow]').getAttribute('aria-checked'),'false');
   assert.equal(await f.locator('.switch').count(),15);
   assert.deepEqual(errors,[]);
   console.log('PASS offline SDK sample, theme action, toggles, native settings restoration');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
