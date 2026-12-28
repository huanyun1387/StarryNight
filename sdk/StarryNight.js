/* Copyright (c) 2026 狐狸. LicenseRef-MITNC-1.0 */
(function(){
  'use strict';
  const base=document.currentScript?.src||location.href;
  function mount(container,options={}){
    if(!container?.append)throw new TypeError('Expected a container element');
    const url=new URL(options.src||new URL('StarryNight.html',base),document.baseURI);
    if(!['file:','https:','http:'].includes(url.protocol)||url.origin!==location.origin){
      throw new Error('Load StarryNight.html from the same origin as your application');
    }
    url.hash='embed';
    const frame=document.createElement('iframe'),channel=new MessageChannel(),listeners=new Set(),pending=new Map();
    frame.title=options.title||'星夜 · Starry Night';
    frame.style.cssText='border:0;display:block;width:100%;height:100%;background:transparent;color-scheme:normal';
    const timeout=options.timeout||25000;
    let serial=0,disposed=false,connected=false,ok,no;
    const ready=new Promise((resolve,reject)=>{ok=resolve;no=reject});
    const initTimer=setTimeout(()=>dispose(new Error('Starry Night startup timed out')),timeout);
    function dispose(reason=new Error('Starry Night disposed')){
      if(disposed)return;
      disposed=true;clearTimeout(initTimer);no(reason);
      for(const p of pending.values()){clearTimeout(p.timer);p.reject(reason)}
      listeners.clear();pending.clear();channel.port1.close();channel.port2.close();frame.remove();
    }
    channel.port1.onmessage=e=>{
      const r=e.data;
      if(r.event==='ready'){
        clearTimeout(initTimer);
        if(r.data.protocol!==1){dispose(new Error('Unknown protocol'));return}
        ok();return;
      }
      if(r.event==='failed'){dispose(new Error('Could not initialize Starry Night'));return}
      if(r.event){
        for(const fn of listeners){
          try{fn(structuredClone(r))}catch(e){console.warn('Starry Night listener',e)}
        }
        return;
      }
      const p=pending.get(r.id);if(!p)return;
      clearTimeout(p.timer);pending.delete(r.id);
      if(r.ok)p.resolve(r.result);else p.reject(Object.assign(new Error(r.error.message),{code:r.error.code}));
    };
    frame.onload=()=>{
      if(disposed)return;
      if(connected){dispose(new Error('The embedded frame navigated'));return}
      connected=true;
      frame.contentWindow.postMessage('starry-night/v1',url.protocol==='file:'?'*':url.origin,[channel.port2]);
    };
    frame.onerror=()=>dispose(new Error('Could not load '+url.pathname));
    frame.src=url.href;container.append(frame);
    return Object.freeze({ready,frame,
      async call(op,params={}){
        await ready;
        if(disposed)throw new Error('Starry Night disposed');
        return new Promise((resolve,reject)=>{
          const id=++serial;
          const timer=setTimeout(()=>{pending.delete(id);reject(new Error('No reply for '+op))},timeout);
          pending.set(id,{resolve,reject,timer});
          try{channel.port1.postMessage({id,op,params})}
          catch(e){pending.delete(id);clearTimeout(timer);reject(e)}
        });
      },
      on(fn){if(typeof fn!=='function')throw new TypeError('Expected a function');listeners.add(fn);return ()=>listeners.delete(fn)},
      destroy:()=>dispose()
    });
  }
  window.StarryNightUI=Object.freeze({mount});
})();
