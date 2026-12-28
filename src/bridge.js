/* Protocol v1. Only --stdio and #embed instances create a controller.
   No URL, command line, JavaScript, HTML or path is evaluated from a request. */
function createStarryBridge(ui){
  'use strict';
  const {state,tools,palette,native}=ui;
  const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const protocol=1,tabs=['all','stats','sky','wind','sound','colors'];
  const sizes={size:[72,126],speed:[0,100],volume:[0,100]};
  const bools=['dim','reduced',...(native?['pinned']:[])];
  const methods=['describe','get','set','panel','activate','action','watch',...(native?['close']:[])];
  const actions=['open','fold','inspect','pause','resume','exit','center','replay','reset'];
  const supported=new Set(tools.map(t=>t.id));
  const listeners=new Set();
  let controls=[],port=null,watch=false,online=false,outbox=[],queued=false,lastSnapshot='',nextId=0;
  let resolveReady,rejectReady;
  const ready=new Promise((ok,no)=>{resolveReady=ok;rejectReady=no});
  ready.catch(()=>{});
  function fail(code,message){const e=new Error(message);e.code=code;throw e}
  function requireThat(ok,text){if(!ok)fail('invalid_params',text)}
  function only(p,allowed){
    requireThat(isObject(p),'Expected a JSON object');
    for(const k of Object.keys(p))requireThat(allowed.includes(k),'Unsupported field: '+k.slice(0,48));
  }
  const label=(v,limit=24)=>typeof v==='string'&&v.trim().length>0&&Array.from(v).length<=limit&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
  function describe(){
    return {protocol,transport:native?'stdio':'web',methods,actions,tabs,limits:sizes,
      booleans:bools,languages:['zh','en'],maxControls:45,
      themes:palette.map(({key,cn,en})=>({key,zh:cn,en})),
      options:tools.map(({id,group,cn,en,alias,gloss})=>({id,group,zh:cn,en,alias,gloss}))};
  }
  function snapshot(){
    return {lang:state.lang,theme:palette[state.theme].key,size:state.size,volume:state.volume,speed:state.speed,
      dim:state.dim,reduced:state.reduced,...(native?{pinned:state.pinned}:{}),tab:state.tab,page:state.page+1,
      view:ui.stage.dataset.state,paused:ui.stage.dataset.paused==='true',folded:state.folded,
      favorites:state.favorites.filter(id=>supported.has(id)),settings:{...state.settings},
      controls:controls.map(c=>({id:c.key,kind:c.kind,label:c.cn,tip:c.gloss,disabled:c.disabled,
        favorite:state.favorites.includes(c.id),...(c.kind==='toggle'?{value:c.value}:{})}))};
  }
  function emit(event,data){
    if(!online)return;
    const packet={event,data};
    if(watch){
      if(native)ui.message('sn:event:'+JSON.stringify(packet));
      else port?.postMessage(packet);
    }
    for(const fn of listeners){
      try{fn(structuredClone(packet))}catch(e){console.warn('StarryNight listener:',e)}
    }
  }
  function later(){
    if(queued||!online)return;
    queued=true;queueMicrotask(()=>{
      queued=false;
      while(outbox.length){const [name,data]=outbox.shift();emit(name,data)}
      const data=snapshot(),s=JSON.stringify(data);
      if(lastSnapshot!==s){lastSnapshot=s;emit('change',data)}
    });
  }
  function queue(event,data){if(online){outbox.push([event,data]);later()}}
  function checkWritable(){
    if(state.inMotion||ui.busy())fail('busy','Finish the current transition or gesture first');
  }
  function panel(p){
    only(p,['controls']);checkWritable();
    requireThat(Array.isArray(p.controls)&&p.controls.length<=45,'Expected 0 to 45 controls');
    const seen=new Set();
    const next=p.controls.map(c=>{
      only(c,['id','kind','label','tip','value','disabled','favorite']);
      const key=c.id,kind=has(c,'kind')?c.kind:'toggle';
      requireThat(typeof key==='string'&&/^[a-zA-Z][a-zA-Z0-9_.-]{0,47}$/.test(key)&&!seen.has(key),'Invalid or duplicate control ID');
      seen.add(key);
      requireThat(kind==='toggle'||kind==='button','Unknown control kind');
      requireThat(label(c.label)&&(!has(c,'tip')||label(c.tip,48)),'Expected label (1–24) and optional tooltip (1–48)');
      for(const k of ['value','disabled','favorite'])if(has(c,k))requireThat(typeof c[k]==='boolean',k+' must be boolean');
      requireThat(kind==='toggle'||!has(c,'value'),'Only toggles have values');
      return {custom:true,id:'@'+key,key,kind,en:c.label,cn:c.label,alias:key,group:'all',gloss:c.tip||c.label,
        value:c.value===true,disabled:c.disabled===true,favorite:c.favorite===true};
    });
    controls=next;
    state.favorites=state.favorites.filter(id=>supported.has(id)).concat(next.filter(c=>c.favorite).map(c=>c.id));
    ui.tab('all');later();return snapshot();
  }
  function activate(c,source){
    if(!c)fail('not_found','Unknown control');
    if(c.disabled)fail('disabled','This control is disabled');
    const data={id:c.key,kind:c.kind,source};
    if(c.kind==='toggle')data.value=c.value=!c.value;
    ui.refreshControl(c);
    queue('control',data);return data;
  }
  function set(p){
    checkWritable();
    only(p,['theme','lang','settings','values','favorites','tab',...bools,...Object.keys(sizes)]);
    // Validate the whole patch first. A rejected field never applies half a change.
    const changes={},edits=[];
    if(has(p,'theme'))requireThat(palette.some(x=>x.key===p.theme),'Invalid theme');
    if(has(p,'lang'))requireThat(['en','zh'].includes(p.lang),'Expected zh or en');
    if(has(p,'tab'))requireThat(tabs.includes(p.tab),'Invalid tab');
    for(const key of bools)if(has(p,key))requireThat(typeof p[key]==='boolean',key+' must be boolean');
    for(const [key,[min,max]] of Object.entries(sizes))if(has(p,key)){
      requireThat(Number.isFinite(p[key])&&p[key]>=min&&p[key]<=max&&(key==='size'||Number.isInteger(p[key])),key+' out of range');
    }
    if(has(p,'settings')){
      requireThat(isObject(p.settings),'Expected settings object');
      for(const [key,value] of Object.entries(p.settings)){
        requireThat(supported.has(key)&&typeof value==='boolean','Invalid setting: '+key.slice(0,48));changes[key]=value;
      }
    }
    if(has(p,'values')){
      requireThat(isObject(p.values),'Expected control values');
      for(const [key,value] of Object.entries(p.values)){
        const c=controls.find(it=>it.key===key);
        requireThat(c&&c.kind==='toggle'&&typeof value==='boolean','Invalid toggle: '+key.slice(0,48));
        edits.push([c,value]);
      }
    }
    if(has(p,'favorites'))requireThat(Array.isArray(p.favorites)&&p.favorites.every(id=>supported.has(id)),'Invalid favorites');
    if(p.favorites)state.favorites=[...new Set(p.favorites),...state.favorites.filter(id=>id[0]==='@')];
    for(const [c,v] of edits)c.value=v;
    Object.assign(state.settings,changes);
    for(const k of ['lang','dim','reduced','speed','volume'])if(has(p,k))state[k]=p[k];
    if(native&&has(p,'pinned')&&p.pinned!==state.pinned)ui.pin();
    if(p.theme&&palette[state.theme].key!==p.theme)ui.dye(palette.findIndex(x=>x.key===p.theme));
    if(has(p,'size'))ui.size(p.size);
    ui.refresh(p.tab);later();return snapshot();
  }
  function action(p){
    only(p,['name','linger']);
    const k=p.name;
    requireThat(actions.includes(k),'Unknown action');
    requireThat(!has(p,'linger')||(k==='inspect'&&typeof p.linger==='boolean'),'linger only applies to inspect');
    if(['pause','resume','exit'].includes(k)){
      if(ui.stage.dataset.state!=='moving-inspect')fail('wrong_state','No active inspection');
      if(k==='exit')ui.inspect('end');
      else if((ui.stage.dataset.paused==='true')!==(k==='pause'))ui.inspect('pause');
    }else{
      checkWritable();
      if(k==='center')ui.center();
      else if(k==='reset'){controls=[];ui.reset()}
      else if(k==='fold'||k==='open'){
        if((k==='open')===state.folded)ui.animate(k);
      }else{
        if(state.folded)fail('wrong_state','Open the panel first');
        ui.animate(k==='inspect'?k:'intro',p.linger===true);
      }
    }
    later();return snapshot();
  }
  function dispatch(op,p){
    if(!online)fail('not_ready','The UI is not ready');
    if(!methods.includes(op))fail('unknown_op','Unknown operation');
    switch(op){
      case 'get':only(p,[]);return snapshot();
      case 'describe':only(p,[]);return describe();
      case 'set':return set(p);
      case 'panel':return panel(p);
      case 'activate':only(p,['id']);checkWritable();return activate(controls.find(c=>c.key===p.id),'api');
      case 'action':return action(p);
      case 'watch':only(p,['enabled']);requireThat(typeof p.enabled==='boolean','Expected enabled boolean');watch=p.enabled;return {enabled:watch};
      case 'close':only(p,[]);return {closed:true};
    }
  }
  function handle(packet,parse=false){
    let id=null;
    try{
      if(parse){
        try{packet=JSON.parse(packet)}catch{fail('invalid_json','Expected one UTF-8 JSON object per line (max 65536 bytes)')}
      }
      requireThat(isObject(packet)&&(Number.isSafeInteger(packet.id)||label(packet.id,64)),'Expected an integer or string id');
      id=packet.id;only(packet,['id','op','params']);
      return {id,ok:true,result:dispatch(packet.op,has(packet,'params')?packet.params:{})};
    }catch(e){
      return {id,ok:false,error:{code:e.code||'internal',message:e.code?String(e.message):'UI request failed'}};
    }
  }
  if(native){
    window.chrome.webview.addEventListener('message',e=>{
      if(typeof e.data!=='string')return;
      if(e.data==='sn:eof'){ui.message('sn:close:');return}
      if(!e.data.startsWith('sn:request:'))return;
      const response=handle(e.data.slice(11),true);
      ui.message((response.ok&&response.result?.closed===true?'sn:close:':'sn:reply:')+JSON.stringify(response));
    });
  }else{
    // The embedding page has to opt in with #embed. Only our own parent can
    // bind a private port. Later commands never use a global message handler.
    window.addEventListener('message',function connect(e){
      if(parent===window||e.source!==parent||e.data!=='starry-night/v1'||e.ports.length!==1||port)return;
      const file=location.protocol==='file:'&&e.origin==='null';
      if(!file&&(e.origin==='null'||e.origin!==location.origin))return;
      port=e.ports[0];window.removeEventListener('message',connect);
      ready.then(()=>{
        port.onmessage=msg=>port.postMessage(handle(msg.data));
        port.postMessage({event:'ready',data:{protocol}});
      },()=>port.postMessage({event:'failed'}));
    });
    window.StarryNight=Object.freeze({protocol,ready,
      async call(op,params={}){
        await ready;
        const r=handle({id:++nextId,op,params:structuredClone(params)});
        if(!r.ok)fail(r.error.code,r.error.message);
        return structuredClone(r.result);
      },
      on(fn){if(typeof fn!=='function')throw new TypeError('Expected a function');listeners.add(fn);return ()=>listeners.delete(fn)}
    });
  }
  return {
    signal(){
      if(online)return;
      online=true;lastSnapshot=JSON.stringify(snapshot());resolveReady();
      if(native)ui.message('sn:ready');
    },
    failed(){rejectReady(new Error('Failed to draw the panel'))},
    changed:later,items:()=>controls,click:c=>activate(c,'ui'),
    motion:(name,phase)=>queue('motion',{name,phase})
  };
}
