'use strict';
const StarryNight=require('../StarryNight.cjs');
const test=process.argv.includes('--test');
(async()=>{
 const ui=new StarryNight({hidden:test});
 try{
   const menu=await ui.call('describe');
   const keys=menu.themes.map(t=>t.key);let index=0;
   await ui.call('panel',{controls:[
     {id:'tone',kind:'button',label:'另换丹青'},{id:'quiet',label:'万籁俱寂'},{id:'exit',kind:'button',label:'阖卷而退'}
   ]});
   const done=new Promise((resolve,reject)=>{
     ui.once('closed',resolve);
     ui.on('control',async data=>{
       try{
         if(data.id==='tone'){
           const state=await ui.call('set',{theme:keys[++index%keys.length]});
           console.log('theme =',state.theme);
           if(test)resolve();
         }
         if(data.id==='quiet')await ui.call('set',{settings:{mute:data.value}});
         if(data.id==='exit')resolve();
       }catch(e){reject(e)}
     });
   });
   await ui.call('watch',{enabled:true});
   if(test)await ui.call('activate',{id:'tone'});
   await done;
 }finally{await ui.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
