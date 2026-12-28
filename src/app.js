/* Nocturne · 无框桌面与浏览器使用同一套交互。 */
(()=>{
  'use strict';
  const $=s=>document.getElementById(s), {icon,palette}=NocturneInk;
  const native=document.documentElement.classList.contains('native');
  const managed=native?window.nocturneControlled===true:document.documentElement.classList.contains('embedded');
  let bridge=null;
  const message=s=>{if(native)window.chrome.webview.postMessage(s)};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const configKey='nocturne.state.1';

  const groups={
    all:['All tools','总览诸项','所有工具'],stats:['Readings','计时记数','实时信息'],sky:['Scenery','仰观星汉','星空景致'],
    wind:['Movement','运笔行墨','笔触动效'],sound:['Sound','静听天籁','自然音效'],colors:['Palette','调和丹青','配色与偏好'],search:['Search','按名寻之','搜索']
  };
  // Keep the previous names searchable. Display only the new titles and
  // short glosses. Stable option IDs also preserve preferences and favourites.
  const specs=[
    ['starlight','Starlight','群星垂辉','sky',1,1,'星光','使群星各放其光。'],
    ['fps','Frame Rate','每秒几帧','stats',0,1,'帧率','一秒之内，计所绘之帧。'],
    ['parallax','Parallax','景随指移','sky',1,0,'视差','指有所移，远近之景随之而动。'],
    ['play','Play Time','开卷至今','stats',0,0,'运行时长','自开卷至今，计其所历之时。'],
    ['shooting','Shooting Stars','飞星渡汉','sky',0,1,'流星','时有流星，横渡天河。'],
    ['flow','Paint Flow','丹青流转','wind',1,1,'油彩流动','使画中诸色，随笔势而流转。'],
    ['dust','Stardust','星屑浮沉','wind',0,0,'星尘','点点星尘，浮沉于夜空。'],
    ['chimes','Chimes','一叩铃鸣','sound',0,0,'风铃','轻叩卷中诸项，风铃应声而鸣。'],
    ['time','Local Time','今为何时','stats',0,0,'本地时间','依此地之时，列时、分、秒。'],
    ['ms','Frame Time','一帧所费','stats',0,0,'帧耗时','绘一帧所费之时，以毫秒计。'],
    ['graph','Frame Graph','帧率消长','stats',0,0,'帧率曲线','绘帧率之升降，以观其变。'],
    ['coords','Coordinates','指端所至','stats',0,0,'指针坐标','示指端所在，先横而后纵。'],
    ['taps','Tap Counter','凡按几回','stats',0,0,'点击计数','每叩此卷一次，记一数。'],
    ['today','Today','今日何日','stats',0,0,'今日日期','列今日之年、月、日。'],
    ['constellations','Constellations','连星成象','sky',0,0,'星座连线','缀星为线，以见列宿之形。'],
    ['halo','Moon Halo','月华成晕','sky',1,0,'月晕','使清辉环月，隐然成晕。'],
    ['sheen','Gold Sheen','浮光跃金','sky',1,0,'金色光泽','使笔间金彩，随光明灭。'],
    ['village','Village Lights','万家灯火','sky',1,0,'村庄灯火','燃村舍之灯，照见窗牖。'],
    ['deep','Deep Sky','夜色沉沉','sky',1,0,'深邃夜空','益其墨色，使夜空愈深。'],
    ['ripples','Ripples','水起微澜','wind',1,0,'水面波纹','使水面微动，细波相逐。'],
    ['twinkle','Twinkle','星光明灭','wind',1,0,'星光闪烁','使群星之光，时明时晦。'],
    ['brush','Brush Light','毫端流光','wind',1,0,'笔锋流光','使流光循画缘而行。'],
    ['long','Long Tails','曳光如练','wind',0,0,'流光拖尾','使流光曳尾，长若素练。'],
    ['moonArc','Moon Arc','流辉绕月','wind',1,0,'弦月光弧','使流光沿弦月而行。'],
    ['swirl','Cloud Swirl','星云回旋','wind',1,0,'星云旋涡','使云气回旋于星汉之间。'],
    ['breeze','Night Breeze','夜风徐来','sound',0,0,'夜风','清风徐来，拂耳有声。'],
    ['bells','Distant Bells','远寺疏钟','sound',0,0,'远处钟声','远钟时作，声自天际来。'],
    ['rain','Soft Rain','细雨淅沥','sound',0,0,'细雨','听细雨淅沥之声。'],
    ['echo','Echo','空谷传响','sound',0,0,'回声','使铃声既歇，余响犹存。'],
    ['low','Low Octave','声低八度','sound',0,0,'低八度','使钟铃之声，俱低八度。'],
    ['stereo','Stereo','左右分声','sound',1,0,'立体声','辨声之所自，分其左右。'],
    ['mute','Mute','万籁俱寂','sound',0,0,'静音','息此卷中一切声响。']
  ];
  const tools=specs.map(([id,en,cn,group,on,fav,alias,gloss])=>({id,en,cn,group,on:!!on,fav:!!fav,alias,gloss}));
  const defaults=()=>({
    settings:Object.fromEntries(tools.map(t=>[t.id,t.on])),favorites:tools.filter(t=>t.fav).map(t=>t.id),
    theme:0,lang:'zh',volume:46,speed:100,size:100,dim:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    intro:true,pinned:false,plain:false
  });
  const prefKeys=Object.keys(defaults());
  function hasFace(family){
    const ctx=document.createElement('canvas').getContext('2d');
    const width=f=>{ctx.font='italic 36px '+f;return ctx.measureText('Starlight 01234').width};
    return width(family+',monospace')!==width('monospace');
  }
  const useDisplay=hasFace('Cormorant');
  const state=Object.assign(defaults(),{
    tab:'all',filter:'',page:0,search:'',folded:false,inMotion:false,zoom:1,
    x:0,y:0,orbX:0,orbY:0
  });
  const prefRange={size:[72,126],speed:[0,100],volume:[0,100],theme:[0,palette.length-1]};
  function load(){
    try{
      const value=JSON.parse(localStorage.getItem(configKey));
      if(!value)return;
      for(const k of prefKeys) {
        if(k==='settings'){for(const id in state.settings)if(typeof value.settings?.[id]==='boolean')state.settings[id]=value.settings[id]}
        else if(k==='favorites'){if(Array.isArray(value[k]))state.favorites=tools.filter(t=>value[k].includes(t.id)).map(t=>t.id)}
        else if(k==='lang'&&['en','zh'].includes(value.lang))state.lang=value.lang;
        else if(prefRange[k]&&Number.isFinite(value[k]))state[k]=clamp(k==='size'?value[k]:Math.round(value[k]),...prefRange[k]);
        else if(typeof value[k]==='boolean'&&typeof state[k]==='boolean')state[k]=value[k];
      }
    }catch{}
  }
  if(managed)state.intro=false;else load();
  function save(){
    if(managed){bridge?.changed();return}
    try{localStorage.setItem(configKey,JSON.stringify(Object.fromEntries(prefKeys.map(k=>[k,state[k]]))))}catch{}
  }
  const t=(en,cn)=>state.lang==='zh'?cn:en;
  const long=(en,cn)=>state.lang==='en'?cn+' · '+en:cn;
  const act=(el,fn)=>{el.addEventListener('click',fn);return el};
  function item(tag,classes,inside){
    const el=document.createElement(tag);if(classes)el.className=classes;
    if(inside!=null)el.innerHTML=inside;return el;
  }
  function tip(el,text,caption=text){
    el.setAttribute('aria-label',caption);
    el.dataset.tip=text;return el;
  }
  function button(name,description,handler,classes='icon',size=15,solid=false){
    const b=item('button',classes,icon(name,size,solid));
    b.type='button';b.dataset.action=name;
    if(classes.includes('icon')&&!classes.includes('turn'))b.prepend(NocturneInk.glade());
    return act(tip(b,description),handler);
  }
  const audio=createAmbience(state),depth=controlDepth(state);
  let painter,ready=false,noticeTimer,tooltipTimer,drag=null,ignoreClickUntil=0,presses=0;
  let pageDrag=null;
  const origin=performance.now(),meterStatus={x:450,y:220,frames:[],fps:0,ms:0};
  let desktop=window.nocturneDesktop,scaling=null,glide=null,scaleRequest=0,returnRuler=null;
  // Send the two stationary ink outlines once. Only placement and popup
  // bounds change after that. No pixel readbacks inside the animation loop.
  const direct=native&&window.nocturneDirect;
  let shapeFrame=0,lastShape='';
  function outline(layers){
    if(!direct)return;
    NocturneContour.build(layers,message);
    const changed=new MutationObserver(placeShape);
    for(const id of ['tip','menu','notice','find','meters'])
      changed.observe($(id),{attributes:true,attributeFilter:['hidden','style']});
    changed.observe($('stage'),{attributes:true,attributeFilter:['data-state']});
    changed.observe(document.body,{attributes:true,attributeFilter:['class']});
    placeShape();
  }
  function placeShape(){
    if(!direct||!painter||shapeFrame)return;
    shapeFrame=requestAnimationFrame(()=>{
      shapeFrame=0;
      // The animation owns its narrower, continuously updated footprint.
      if(state.inMotion){lastShape='';return}
      const b=$('stage').getBoundingClientRect(),z=b.width/900;
      const mode=state.folded?2:0;
      const x=b.left+z*(mode===2?450+state.orbX:0);
      const y=b.top+z*(mode===2?220+state.orbY:0);
      const a=[mode,innerWidth,innerHeight,x,y,z];
      for(const id of ['tip','menu','notice','find','meters']){
        const el=$(id);if(el.hidden)continue;
        const r=el.getBoundingClientRect();
        if(r.width>0)a.push(r.left-10*z,r.top-10*z,r.right+10*z,r.bottom+12*z);
      }
      if(state.sizing||returnRuler?.playState==='running'){
        const f=$('foot').getBoundingClientRect();
        a.push(f.left-18*z,f.top-12*z,f.right+18*z,f.bottom+12*z);
      }
      const shape=a.join(',');
      if(shape!==lastShape){lastShape=shape;message('shape:'+shape)}
    });
  }
  function viewport(){
    if(native&&desktop?.length>=6){
      const [w,h,x,y,r,b]=desktop,kx=innerWidth/w,ky=innerHeight/h;
      return [x*kx,y*ky,r*kx,b*ky];
    }
    return [0,0,innerWidth,innerHeight];
  }
  function layout(updateBackground=false){
    const [left,top,right,bottom]=viewport(),w=right-left,h=bottom-top;
    // Scale is proportional on the entire range, with room for 126% even on
    // a short display. Drag displacement is stored in screen pixels.
    const base=Math.min(native?1480:1512,w*(native?.732:.775),h*900/440*.79);
    const z=state.zoom=base/900*(glide?.value??state.size)/100;
    state.x=clamp(state.x,433*z-w/2,w/2-433*z);
    state.y=clamp(state.y,204*z-h/2,h/2-204*z);
    const cx=left+w/2+state.x,cy=top+h/2+state.y;
    const place=$('place');
    const raster=state.sizing?scaling.raster:glide?.raster||z;
    place.style.setProperty('--zoom',raster);
    place.style.left=(cx-450*z)/raster+'px';place.style.top=(cy-220*z)/raster+'px';
    place.style.transform=state.sizing||glide?'scale('+(z/raster)+')':'';
    state.orbX=clamp(state.orbX,(left-cx)/z+34,(right-cx)/z-34);
    state.orbY=clamp(state.orbY,(top-cy)/z+34,(bottom-cy)/z-34);
    $('orb').style.transform='translate('+state.orbX+'px,'+state.orbY+'px)';
    if(state.sizing){
      // The scale and origin of the ruler stay under the original pointer.
      const dx=(scaling.left-cx)/z+95,dy=(scaling.top-cy)/z-95;
      $('foot').style.transform='translate('+dx+'px,'+dy+'px) scale('+(scaling.raster/z)+')';
    }
    placeShape();
    if(updateBackground)Nocturne.atmosphere();
  }
  function showSize(value){
    layout();
    const r=$('range-size');
    if(r){r.value=value;r.dispatchEvent(new Event('measure'))}
  }
  const limitSize=n=>clamp(Math.round(n*100)/100,...prefRange.size);
  // One continuous cubic Bezier. The incoming tangent is the velocity at the
  // last displayed frame, including when a second gesture changes direction.
  function stopGlide(){
    if(!glide)return;
    cancelAnimationFrame(scaleRequest);scaleRequest=0;
    state.size=limitSize(glide.value);glide=null;
    showSize(state.size);save();
  }
  function glideSize(value){
    const goal=limitSize(value),from=glide?.value??state.size;
    if(goal===state.size&&glide)return;
    cancelAnimationFrame(scaleRequest);
    const dv=goal-from,ms=178+53*Math.sqrt(Math.abs(dv));
    const speed=glide?.speed||0;
    const reach=Math.min(Math.abs(dv)*.92,Math.sign(speed)===Math.sign(dv)?54:1.3);
    const tangent=clamp(speed*ms/3,Math.max(72-from,-reach),Math.min(126-from,reach));
    state.size=goal;save();
    if(state.reduced||Math.abs(dv)<.005){glide=null;showSize(goal);return}
    hideTip();
    const phase=glide={value:from,raster:glide?.raster||state.zoom,speed};
    const start=performance.now();
    function step(now){
      if(phase!==glide)return;
      const t=clamp((now-start)/ms,0,1),u=1-t;
      phase.value=from+dv*t*t*(3-2*t)+3*t*u*u*tangent;
      phase.speed=(6*u*t*dv+3*u*(1-3*t)*tangent)/ms;
      if(t<1){scaleRequest=requestAnimationFrame(step);showSize(phase.value)}
      else{scaleRequest=0;glide=null;showSize(goal);save()}
    }
    scaleRequest=requestAnimationFrame(step);
  }
  function startScale(e,r){
    if(e.button!==0||state.inMotion||scaling||!e.isPrimary)return;
    e.preventDefault();hideTip();
    const foot=$('foot'),f=foot.getBoundingClientRect(),b=r.getBoundingClientRect();
    const pad=6.5*b.width/r.offsetWidth;
    const current=glide?.value??state.size;
    const left=b.left+pad,span=Math.max(1,b.width-2*pad);
    const offset=e.clientX-left-(current-72)/54*span;
    const tap=Math.abs(offset)>pad;
    if(!tap)stopGlide();
    r.focus({preventScroll:true});
    scaling={id:e.pointerId,raster:state.zoom,left:f.left,top:f.top,
      min:left,span,originX:state.x,originY:state.y,r,start:e.clientX,tap,
      target:limitSize(72+54*(e.clientX-left)/span),offset:!tap&&Math.abs(offset)>.65?offset:0};
    if(e.isTrusted)r.setPointerCapture(e.pointerId);
    message('grab');
  }
  function trackScale(e){
    const s=scaling;
    if(!s||e.pointerId!==s.id)return;
    e.preventDefault();
    if(!state.sizing){
      if(Math.abs(e.clientX-s.start)<(s.tap?2:.25))return;
      s.tap=false;stopGlide();s.raster=state.zoom;state.sizing=true;
      const foot=$('foot');
      returnRuler?.cancel();returnRuler=null;
      foot.style.transition='none';foot.classList.add('measuring');$('stage').classList.add('sizing');
      painter.aim(0,0,false);
    }
    state.x=s.originX;state.y=s.originY;
    state.size=limitSize(72+54*(e.clientX-s.min-s.offset)/s.span);
    showSize(state.size);
  }
  function finishScale(e){
    const s=scaling;
    if(!s||e.pointerId!=null&&e.pointerId!==s.id)return;
    const foot=$('foot'),before=foot.getBoundingClientRect(),moved=state.sizing;
    scaling=null;state.sizing=false;message('release');
    if(s.r.hasPointerCapture(s.id))s.r.releasePointerCapture(s.id);
    if(!moved){
      if(s.tap&&e.type==='pointerup')glideSize(s.target);
      placeShape();return;
    }
    foot.classList.remove('measuring');$('stage').classList.remove('sizing');foot.style.transform='';foot.style.transition='';
    layout();save();
    const after=foot.getBoundingClientRect(),z=state.zoom;
    if(!state.reduced&&after.width>0){
      const delta='translate('+((before.left-after.left)/z)+'px,'+((before.top-after.top)/z)+'px) scale('+(before.width/after.width)+')';
      returnRuler=foot.animate([{transform:delta},{transform:'none'}],{duration:355,easing:'cubic-bezier(.22,.66,.25,1)'});
      const sweep=()=>{placeShape();if(returnRuler?.playState==='running')requestAnimationFrame(sweep)};
      sweep();
    }
  }
  const point=e=>{
    const b=$('stage').getBoundingClientRect();
    return [(e.clientX-b.left)/state.zoom,(e.clientY-b.top)/state.zoom];
  };
  const inspectLabel=()=>t('Inspect · I　Stay in the sky · Shift + I','入画一游 · I　留连画中 · Shift + I');
  const replayLabel=()=>t('Replay · R','重展画卷 · R');
  const lightLabel=()=>state.dim?t('Restore brightness','复其明'):t('Dim the painting','敛其光');
  const foldLabel=()=>t('Fold into a star','收作一星');
  const openLabel=()=>t('Open Nocturne','展开画卷');
  const dyeLabel=()=>t('Next palette','另换丹青');
  const showAll=()=>t('Show all','尽列诸项');
  const pinLabel=()=>state.pinned?t('Unpin window','不必居前'):t('Always on top','常居诸窗之上');
  function prefs(){
    document.documentElement.lang=state.lang==='zh'?'zh-CN':'en';
    document.documentElement.classList.toggle('zh',state.lang==='zh');
    document.documentElement.classList.toggle('en-style',state.lang==='en'&&useDisplay);
    document.documentElement.classList.toggle('slow',state.reduced);
    document.documentElement.classList.toggle('no-shadow',state.plain);
    document.documentElement.classList.toggle('dim',state.dim);
    $('query').placeholder=t('Search','按名寻之');
    for(const [id,label] of [
      ['stage',t('Nocturne','星夜图卷')],['tools',t('Tools','卷中诸项')],
      ['nav',t('Categories','分门别类')],['query',t('Search tools','按名寻之')],
      ['clear',t('Close search','止寻')],['menu',t('Nocturne menu','卷中诸事')],
      ['orb',openLabel()]
    ])$(id).setAttribute('aria-label',label);
    $('stage').classList.toggle('muted',state.speed===0);
    painter?.dirty();
  }
  function notify(s,n=1750){
    const o=$('notice');clearTimeout(noticeTimer);o.textContent=s;o.hidden=false;
    noticeTimer=setTimeout(()=>o.hidden=true,n);
  }
  function hideTip(){clearTimeout(tooltipTimer);$('tip').hidden=true}
  function closeFloats(){hideTip();$('menu').hidden=true;$('notice').hidden=true}
  function infoAt(e){
    if(!ready||drag||state.inMotion||state.folded||!$('menu').hidden||e.pointerType==='touch')return;
    const host=e.target.closest('[data-tip]');
    if(!host||host.contains(e.relatedTarget))return;
    hideTip();
    tooltipTimer=setTimeout(()=>{
      if(!host.isConnected||!host.matches(':hover')||drag||state.inMotion)return;
      const el=$('tip'),b=host.getBoundingClientRect(),p=$('stage').getBoundingClientRect();
      el.classList.toggle('host-tip',!!host.closest('.custom')||host.dataset.favorite?.startsWith('@')===true);
      el.textContent=host.dataset.tip;el.hidden=false;
      const w=el.offsetWidth;
      el.style.left=clamp(((b.left+b.right)/2-p.left)/state.zoom-w/2,6,892-w)+'px';
      const offset=el.classList.contains('host-tip')?el.offsetHeight+5:34;
      el.style.top=clamp((b.top-p.top)/state.zoom-offset,5,393)+'px';
    },530);
  }
  const navPos={search:[109,91],all:[88,135],stats:[76,180],sky:[73,224],wind:[76,268],sound:[86,312],colors:[106,355]};
  function nav(){
    $('nav').replaceChildren($('selected'),$('selectGlow'));
    for(const [id,[x,y]] of Object.entries(navPos)){
      const b=button(id,long(...groups[id]),()=>id==='search'?searchBox($('find').hidden):switchTo(id),'icon',id==='search'?15:16);
      b.dataset.group=id;b.style.left=x+'px';b.style.top=y+'px';
      $('nav').append(b);
    }
    $('find').querySelector('.lens').innerHTML=icon('search',14);
    $('clear').innerHTML=icon('close',11);
    highlight();
  }
  let haloFlight,trailFlight;
  function highlight(){
    const [x,y]=navPos[state.tab],ring=$('selected');
    if(ring.style.top!==y+'px'){
      const oldX=ring.offsetLeft,oldY=ring.offsetTop;
      haloFlight?.cancel();trailFlight?.cancel();
      const sparks=$('selectGlow');
      sparks.style.left=ring.style.left=x+'px';sparks.style.top=ring.style.top=y+'px';
      if(ready&&oldY&&!state.reduced){
        const distance=Math.abs(y-oldY),bend=distance*distance*.00098;
        const frames=Array.from({length:21},(_,i)=>{
          const t=i/20,dx=NocturneMotion.cubic(oldX,(oldX*2+x)/3-bend,(x*2+oldX)/3-bend,x,t);
          return {left:dx+'px',top:(oldY+(y-oldY)*t)+'px',transform:'translate(-50%,-50%) rotate('+(Math.sign(y-oldY)*sinus(t)*10)+'deg) scale('+(1-.12*sinus(t))+')'};
        });
        const timing={duration:318+distance*.81,easing:'cubic-bezier(.31,.04,.18,1)'};
        haloFlight=ring.animate(frames,timing);trailFlight=sparks.animate(frames,timing);
      }
    }
    function sinus(t){return Math.sin(t*Math.PI)}
    for(const b of $('nav').querySelectorAll('button')){
      const yes=b.dataset.group===state.tab;
      b.classList.toggle('current',yes);
      b.setAttribute('aria-pressed',String(b.dataset.group==='search'?!$('find').hidden:yes));
    }
  }


  function searchBox(open,refresh=true){
    $('find').hidden=!open;
    if(open){closeFloats();$('query').focus();$('query').select()}
    else {
      $('query').blur();$('query').value='';
      if(state.search){state.search='';state.page=0;if(refresh)list(0)}
    }
    highlight();
  }
  function switchTo(tab) {
    closeFloats();searchBox(false,false);
    const direction=Math.sign(navPos[tab][1]-navPos[state.tab][1]);
    state.tab=tab;state.page=0;state.filter='';
    highlight();list(0,direction);audio.strike(false,-.55);bridge?.changed();
  }
  function dim(){
    state.dim=!state.dim;prefs();header();save();
  }
  function animate(type,linger=false){
    if(!ready||state.inMotion)return;
    closeFloats();searchBox(false);
    if(scaling)finishScale({});
    stopGlide();
    if(type==='fold'){state.orbX=state.orbY=0;layout()}
    depth.clear();painter.transition(type,false,linger);
  }
  function reset(){
    stopGlide();state.dyeFrom=null;
    const lang=state.lang;Object.assign(state,defaults(),{lang});
    if(managed)state.intro=false;
    state.x=0;state.y=0;
    message('pin:0');
    closeFloats();prefs();nav();header();switchTo('all');meters();audio.sync();layout();save();
    notify(t('Restored defaults','诸项已复如初'));
  }
  function header(){
    tip($('inspect'),inspectLabel());
    const focus=button('focus',lightLabel()+' · D',dim);
    focus.classList.toggle('chosen',state.dim);focus.setAttribute('aria-pressed',String(state.dim));
    $('actions').replaceChildren(focus,
      button('reset',replayLabel(),()=>animate('intro')),button('collapse',foldLabel()+' · M',()=>animate('fold')));
  }
  const queryText=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_.-]/g,'');
  function result(){
    const q=queryText(state.search);
    const custom=bridge?.items();
    const source=state.tab==='all'&&custom?.length?custom:tools;
    return source.filter(tool=>{
      if(q) {
        if(!queryText([tool.en,tool.id,tool.cn,tool.alias,...groups[tool.group]].join(' ')).includes(q))return false;
      }else if(state.tab!=='all'&&tool.group!==state.tab)return false;
      if(state.filter==='favorites'&&!state.favorites.includes(tool.id))return false;
      if(state.filter==='enabled'&&!(tool.custom?tool.value:state.settings[tool.id]))return false;
      return true;
    });
  }
  function flipPage(n) {
    if(state.page===n || n<0 || n>=Math.ceil(result().length/15))return;
    closeFloats();const dir=Math.sign(n-state.page);state.page=n;list(dir);audio.strike(false,.48);bridge?.changed();
  }
  function favRender(b,tool){
    const marked=state.favorites.includes(tool.id);
    b.classList.toggle('marked',marked);b.innerHTML=icon('star',10.7,marked,1.44);
    b.setAttribute('aria-pressed',String(marked));
    const action=marked?t('Remove from favourites','去其星记'):t('Add to favourites','以星记之');
    tip(b,action+' · '+t(tool.en,tool.cn));
  }
  function starToggle(tool,b,e){
    const marked=state.favorites.includes(tool.id);
    if(marked)state.favorites=state.favorites.filter(k=>k!==tool.id);
    else {state.favorites.push(tool.id);if(e.detail)painter.burst(...point(e),9)}
    save();audio.strike(false,.06);
    if(state.filter==='favorites')list(null);else favRender(b,tool);
  }
  function change(tool,b,e) {
    const o=state.settings,id=tool.id;
    o[id]=!o[id];
    audio.gesture();audio.sync();
    const r=b.querySelector('.rocker').getBoundingClientRect();
    const [x,y]=point({clientX:r.left+r.width*(o[id]?.735:.265),clientY:r.top+r.height*.5});
    if(o[id]){
      painter.burst(x,y,9);
      if(id==='shooting')painter.meteor();
      if(id==='moonArc'||id==='halo')painter.sparkMoon();
      if(id==='bells')audio.strike(true,.37);
    }
    else if(!state.reduced)painter.burst(x,y,5,true);
    if(id!=='bells')audio.strike(false,(x-450)/450);
    b.setAttribute('aria-checked',String(o[id]));
    if(state.filter==='enabled')list(null);
    if(tool.group==='stats')meters();
    painter.dirty();save();
  }
  function customControl(tool){
    const sw=item('button','switch custom');
    sw.type='button';sw.disabled=tool.disabled;sw.dataset.control=tool.key;
    const label=item('span','name');label.textContent=tool.cn;sw.append(label);
    if(tool.kind==='toggle'){
      sw.setAttribute('role','switch');sw.setAttribute('aria-checked',String(tool.value));
      NocturneInk.rocker(sw);
    }else sw.append(item('span','command-star',icon('sparkle',15)));
    tip(sw,tool.gloss,tool.cn);sw.setAttribute('aria-description',tool.gloss);
    return act(sw,e=>{
      if(tool.disabled||state.inMotion)return;
      audio.gesture();audio.strike(false,.22);
      if(e.detail&&!state.reduced)painter.burst(...point(e),8);
      bridge.click(tool);
    });
  }
  function cell(tool){
    const c=item('div','cell');
    const f=button('star','',e=>starToggle(tool,f,e),'fav',11);
    f.dataset.favorite=tool.id;favRender(f,tool);
    if(tool.custom){c.append(f,customControl(tool));return c}
    const sw=item('button','switch');
    sw.type='button';sw.dataset.id=tool.id;sw.setAttribute('role','switch');
    sw.setAttribute('aria-checked',String(state.settings[tool.id]));
    const label=item('span','name');label.textContent=t(tool.en,tool.cn);
    sw.append(label);NocturneInk.rocker(sw);
    tip(sw,state.lang==='zh'?tool.gloss:long(tool.en,tool.cn),label.textContent);
    if(state.lang==='zh')sw.setAttribute('aria-description',tool.gloss);
    act(sw,e=>change(tool,sw,e));
    c.append(f,sw);return c;
  }
  function filter(which){
    state.page=0;state.filter=state.filter===which?'':which;
    list(0);audio.strike();
  }
  function slider(id,name,en,cn,change){
    const label=item('label','slider',icon(name,15)+'<span>'+t(en,cn)+'</span>');
    const r=item('input');r.type='range';r.min=prefRange[id][0];r.max=prefRange[id][1];r.step=1;
    r.id='range-'+id;r.value=state[id];r.setAttribute('aria-label',t(en,cn));
    const control=item('span','ruler'),guide=NocturneInk.ruler();
    control.append(r,guide);
    const out=item('output');out.htmlFor=r.id;
    const sync=()=>{
      out.textContent=(id==='size'?Number(r.value).toFixed(1).replace(/\.0$/,''):r.value)+'%';
      control.style.setProperty('--fill',100*(r.value-r.min)/(r.max-r.min)+'%');
      r.setAttribute('aria-valuetext',out.textContent);
    };
    if(id==='size'){
      r.step='.01';
      r.addEventListener('pointerdown',e=>startScale(e,r));
      r.addEventListener('lostpointercapture',e=>finishScale(e));
      r.addEventListener('measure',sync);
      r.addEventListener('keydown',e=>{
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1,PageDown:-5,PageUp:5,Home:-100,End:100}[e.key];
        if(delta){e.preventDefault();if(!scaling)glideSize(state.size+delta)}
      });
    }
    r.addEventListener('input',()=>{state[id]=Number(r.value);sync();change(false);save()});
    r.addEventListener('change',()=>{change(true);save()});sync();label.append(control,out);return label;
  }
  function footer(n){
    const f=$('foot');f.replaceChildren();
    if(state.tab==='sound') {
      f.append(slider('volume','volume','Volume','声之大小',()=>audio.sync()));return;
    }
    if(state.tab==='wind'){
      f.append(slider('speed','speed','Flow Speed','行笔疾徐',()=>prefs()));return;
    }
    if(state.tab==='colors'){
      f.append(slider('size','size','Panel Size','画幅大小',()=>layout()));return;
    }
    for(const [id,name,txt] of [['favorites','star',t('Favourites only','仅列所藏')],['enabled','power',t('Active only','仅列所启')]]){
      const active=state.filter===id;
      const b=button(name,active?showAll():txt,()=>filter(id),'icon',15,id==='favorites'&&active);
      b.classList.toggle('chosen',active);b.dataset.filter=id;b.setAttribute('aria-pressed',String(active));
      f.appendChild(b);
    }
    if(n<2)return;
    const up=button('up',t('Previous page','前一页'),()=>flipPage(state.page-1),'icon turn push',13);
    up.disabled=state.page===0;f.append(up);
    for(let j=0;j<n;j++){
      const z=j===state.page;
      const b=button(z?'sparkle':'dot',t('Page '+(j+1),'第'+('一二三'[j]||String(j+1))+'页'),()=>flipPage(j),'indicator'+(z?' chosen':''),z?9:6.6,true);
      b.dataset.page=j;b.setAttribute('aria-current',z?'page':'false');f.append(b);
    }
    const down=button('down',t('Next page','后一页'),()=>flipPage(state.page+1),'icon turn',13);
    down.disabled=state.page+1>=n;f.append(down);
  }
  // Keep capture on the stage. Moving to a new page rebuilds the track itself.
  function trackPage(e){
    const p=pageDrag;
    if(!p||e.pointerId!==p.id)return;
    const fraction=clamp((e.clientY-p.start)/p.travel,0,1);
    flipPage(Math.round(fraction*p.last));
  }
  // Give outgoing items a separate, inert layer. Current controls become
  // keyboard accessible immediately even during a rapid sequence of page turns.
  let remnant;
  function list(direction,navDirection=0){
    hideTip();
    const host=$('page'),turn=direction||navDirection;
    const animate=direction!==null&&!state.reduced&&!pageDrag;
    remnant?.remove();remnant=null;
    if(animate&&turn&&host.childElementCount){
      const old=remnant=item('div','passage');
      old.inert=true;old.setAttribute('aria-hidden','true');
      for(const b of [...host.children])if(!b.classList.contains('scroll'))old.appendChild(b);
      for(const node of old.querySelectorAll('button,[role]')){
        node.removeAttribute('role');
        for(const key of Object.keys(node.dataset))delete node.dataset[key];
      }
      host.before(old);
      const out=old.animate([
        {opacity:1,transform:'translate(0,0)'},
        {opacity:.52,offset:.43,transform:'translate(-1px,'+(-6*turn)+'px)'},
        {opacity:0,transform:'translate(-9px,'+(-19*turn)+'px) rotate('+(-turn*1.2)+'deg)'}
      ],{duration:174,easing:'cubic-bezier(.37,0,.63,.98)',fill:'forwards'});
      out.onfinish=()=>{old.remove();if(remnant===old)remnant=null};
    }
    function arrive(){
      if(!animate)return;
      const list=host.querySelectorAll('.cell,.empty,.swatches button,.prefs');
      list.forEach((row,i)=>{
        const palette=row.closest('.swatches'),col=palette?i*.5:i%3,rank=palette?0:Math.floor(i/3);
        const branch=turn<0?4-rank:rank;
        const delay=(turn?71:0)+col*18+branch*12;
        const x=turn?(palette?-4:8+col*2):12+col*2;
        const y=turn?turn*(palette?14:18):.9*(rank-2);
        row.animate([
          {opacity:0,transform:'translate('+x+'px,'+y+'px)'},
          {opacity:.86,offset:.62,transform:'translate('+(-1.32*turn)+'px,'+(y*.19)+'px)'},
          {opacity:1,transform:'translate(0,0)'}
        ],{duration:turn?362:274,delay,easing:'cubic-bezier(.18,.5,.23,1)',fill:'backwards'});
      });
    }
    host.replaceChildren();depth.shade(null);
    if(state.tab==='colors'){showPalette(host);footer(0);arrive();return}
    const a=result(),n=Math.ceil(a.length/15);
    state.page=clamp(state.page,0,Math.max(0,n-1));
    if(n===0) {
      const msg=state.search?t('No matching tools','遍寻未得'):state.filter==='favorites'?t('No favorites yet','尚无所藏'):t('No active tools','诸项皆未启');
      const empty=item('div','empty',icon('sparkle',12)+msg+' ');
      const b=item('button','text-link');b.textContent=showAll();
      act(b,()=>{state.filter='';state.search='';$('query').value='';list(0);if(!$('find').hidden)$('query').focus()});empty.append(b);host.append(empty);
    }else{
      const grid=item('div','cards');
      a.slice(state.page*15,state.page*15+15).forEach(tool=>grid.append(cell(tool)));
      host.append(grid);
      for(const name of grid.querySelectorAll('.name')){
        const w=name.offsetWidth;
        if(w>77)name.style.setProperty('--fit',String(77/w));
      }
      depth.shade(grid);
      if(n>1){
        const bar=item('div','scroll'),thumb=item('i');bar.append(thumb);
        const ratio=Math.min(1,15/a.length);
        thumb.style.height=(100*ratio)+'%';thumb.style.top=(100*(1-ratio)*state.page/(n-1))+'%';
        bar.onpointerdown=e=>{
          if(e.button!==0||!e.isPrimary||state.inMotion)return;
          e.preventDefault();
          const box=bar.getBoundingClientRect(),knob=thumb.getBoundingClientRect();
          const grip=e.clientY>=knob.top&&e.clientY<=knob.bottom?e.clientY-knob.top:knob.height*.5;
          pageDrag={id:e.pointerId,start:box.top+grip,travel:Math.max(1,box.height-knob.height),last:n-1};
          $('stage').setPointerCapture(e.pointerId);document.body.classList.add('paging');
          trackPage(e);
        };
        host.append(bar);
      }
    }
    arrive();
    footer(n);
  }


  function language(lang) {
    state.lang=lang;save();prefs();nav();header();list(null);meters();
  }
  function choice(text,selected,fn){
    const b=item('button','',text);
    b.setAttribute('aria-pressed',String(selected));act(b,fn);return b;
  }
  function pin(){
    state.pinned=!state.pinned;message('pin:'+(state.pinned?1:0));save();
    if(state.tab==='colors')list(null);
  }
  function pickTheme(id,dab){
    const b=dab?.getBoundingClientRect();
    state.dyeFrom=b?point({clientX:b.left+b.width/2,clientY:b.top+b.height/2}):state.folded?[450,220]:painter.moon();
    state.theme=id;save();painter.dirty();
    if(state.tab==='colors')list(null);
  }
  function showPalette(host){
    const sw=item('div','swatches');
    palette.forEach(({en,cn},j)=>{
      const chosen=state.theme===j;
      const b=choice('',chosen,()=>pickTheme(j,c));b.dataset.theme=j;
      const c=Nocturne.makeCanvas(150,150);
      NocturneInk.colorDab(c,j,chosen);b.append(c,t(en,cn));tip(b,long(en,cn));sw.append(b);
    });
    const left=item('div','row',icon('globe',14));
    left.append(choice('English',state.lang==='en',()=>language('en')),item('i'),choice('文言',state.lang==='zh',()=>language('zh')));
    left.firstElementChild.lang='en';left.lastElementChild.lang='zh-CN';
    const row=item('div','prefs');row.append(left);
    const explain={
      dim:'稍敛画中之光，使字迹益明。',
      pinned:'虽启他窗，此卷仍居其上。',
      plain:'屏去卷外诸景，独留一色。',
      intro:'初启星夜，自一星渐展为全图。',
      reduced:'省展卷之势，景亦不随指而移。'
    };
    function toggleEntry(key,en,cn){
      const button=choice(t(en,cn),state[key],()=>{
        if(key==='pinned')pin();
        else {state[key]=!state[key];save();prefs();list(null)}
      });
      button.dataset.preference=key;tip(button,t(long(en,cn),explain[key]),t(en,cn));return button;
    }
    const r=item('div','row bits');
    r.append(toggleEntry('dim','Dim','敛光'),native?toggleEntry('pinned','On Top','常居最前'):toggleEntry('plain','Plain Sky','素底'));
    row.append(r);
    const more=item('div','prefs'),l=item('div','row bits');
    l.append(toggleEntry('intro','Opening','启时展卷'),toggleEntry('reduced','Reduce Motion','少动多静'));
    const actions=item('div','row');
    const study=item('button','text-link',t('Inspect','入画一游'));
    act(study,e=>animate('inspect',e.shiftKey));tip(study,inspectLabel());
    const replay=item('button','text-link',t('Replay','重展画卷'));
    act(replay,()=>animate('intro'));tip(replay,replayLabel());
    for(const [b,name] of [[study,'moon'],[replay,'reset']]){
      const mark=item('span','insignia',icon(name,12.7));
      b.prepend(NocturneInk.actionDab(),mark);
    }
    actions.classList.add('artButtons');actions.append(study,replay);
    more.append(l,actions);host.append(sw,row,more);
  }
  let nextUpdate=0,prev=0,total=0,count=0,tracks=[];
  function meters(){
    const host=$('meters');host.replaceChildren();
    tracks=[];
    const signs={fps:'speed',play:'clock',time:'clock',ms:'speed',coords:'center',taps:'tap',today:'date'};
    for(const o of tools){
      if(o.group!=='stats'||!state.settings[o.id])continue;
      const row=item('span');
      row.setAttribute('aria-label',t(o.en,o.cn));
      if(o.id==='graph'){
        const canvas=Nocturne.makeCanvas(116,30);
        canvas.setAttribute('aria-label',t(o.en,o.cn));row.append(canvas);
        tracks.push([o.id,canvas.getContext('2d')]);
      }else{
        row.innerHTML=icon(signs[o.id],12);
        const text=document.createTextNode('');row.append(text);tracks.push([o.id,text]);
      }
      host.append(row);
    }
    host.hidden=!tracks.length;nextUpdate=0;
    updateMeters(performance.now());
  }
  const d2=n=>('0'+n).slice(-2);
  function updateMeters(now){
    const clock=new Date(),sec=Math.floor((now-origin)/1000);
    const m=meterStatus,vals={
      fps:Math.round(m.fps)+' FPS',play:d2(Math.floor(sec/3600))+':'+d2(Math.floor(sec%3600/60))+':'+d2(sec%60),
      time:clock.toLocaleTimeString('en-GB'),ms:m.ms.toFixed(1)+' ms',coords:m.x+', '+m.y,
      taps:String(presses),today:clock.getFullYear()+'.'+d2(clock.getMonth()+1)+'.'+d2(clock.getDate())
    };
    for(const [id,node] of tracks) {
      if(id!=='graph')node.nodeValue=vals[id];
      else {
        node.clearRect(0,0,116,30);node.beginPath();
        const amt=Math.max(60,...m.frames);
        m.frames.forEach((f,i)=>node.lineTo(i*3,28-24*(f/amt)));
        node.strokeStyle='rgb('+NocturnePalette.rgb('255,215,118')+')';node.lineWidth=2;node.stroke();
      }
    }
  }
  function frame(now){
    depth.frame(now);
    // Count only the frames the painter actually submits.
    const delta=now-prev;prev=now;
    if(delta>0&&delta<300){count++;total+=delta}
    if(now>nextUpdate){
      if(total>0){
        meterStatus.ms=total/count;meterStatus.fps=1000/meterStatus.ms;
        meterStatus.frames.push(meterStatus.fps);
        if(meterStatus.frames.length>39)meterStatus.frames.shift();
      }
      count=total=0;
      if(tracks.length&&!state.folded)updateMeters(now);
      nextUpdate=now+232;
    }

  }

  function center(){
    state.x=state.y=state.orbX=state.orbY=0;
    layout();
  }
  function menuAt(x,y){
    closeFloats();
    const m=$('menu');m.replaceChildren();
    function option(symbol,label,command,key){
      const button=item('button','',icon(symbol,14)+'<span>'+label+'</span>'+(key?'<kbd>'+key+'</kbd>':''));
      button.setAttribute('role','menuitem');
      if(symbol==='globe')button.lang='zh-CN';
      act(button,()=>{m.hidden=true;command()});m.append(button);
    }
    if(!state.folded) {
      option('focus',lightLabel(),dim,'D');
      option('colors',dyeLabel(),()=>pickTheme((state.theme+1)%palette.length),'C');
      option('globe',t('改用文言','改用英文'),()=>language(state.lang==='en'?'zh':'en'),'L');
      option('sparkle',t('Inspect','入画一游'),()=>animate('inspect'),'I');
      option('reset',t('Replay','重展画卷'),()=>animate('intro'),'R');
      option('all',t('Restore defaults','悉复如初'),reset);
      m.append(item('hr'));
    }
    if(state.folded)option('colors',dyeLabel(),()=>pickTheme((state.theme+1)%palette.length),'C');
    option('center',t('Recenter','移归正中'),center,'Home');
    if(native)option('pin',pinLabel(),pin);
    option('moon',state.folded?openLabel():foldLabel(),()=>animate(state.folded?'open':'fold'),'M');
    if(native)option('close',t('Quit Nocturne','阖卷而退'),()=>message('close'),'Alt+F4');
    m.hidden=false;
    const stage=$('stage').getBoundingClientRect(),z=state.zoom;
    const [x0,y0,x1,y1]=viewport();
    const [l,top,r,b]=[(x0-stage.left)/z,(y0-stage.top)/z,(x1-stage.left)/z,(y1-stage.top)/z];
    const w=m.offsetWidth,h=m.offsetHeight;
    m.style.left=clamp(x+w+6>r?x-w:x,l+6,r-w-6)+'px';
    m.style.top=clamp(y+h+6>b?y-h:y,top+6,b-h-6)+'px';
    m.querySelector('button')?.focus({preventScroll:true});
  }
  function finish(kind){
    state.orbX=state.orbY=0;layout();
    $('stage').dataset.state=state.folded?'folded':'open';
    message('rest:'+kind);
    if(bridge){bridge.motion(kind,'end');bridge.signal()}
    lastShape='';placeShape();
  }
  // Drag from the painting, never from a switch or an editable element.
  function down(e){
    if(e.button!==0||!e.isPrimary||state.inMotion||!ready)return;
    hideTip();presses++;
    if(!e.target.closest('#menu'))$('menu').hidden=true;
    if(e.target.closest('#orb')||(!state.folded&&e.target.closest('#stage')&&!e.target.closest('button,form,label,input,.scroll,a'))){
      const orb=state.folded;
      drag={ox:e.clientX,oy:e.clientY,orb,id:e.pointerId,dx:orb?state.orbX:state.x,dy:orb?state.orbY:state.y,moved:false};
      if(e.isTrusted)(orb?$('orb'):$('stage')).setPointerCapture(e.pointerId);
      message('grab');
    }
  }
  function move(e){
    if(!ready)return;
    if(scaling){if(e.buttons&1)trackScale(e);else finishScale(e);return}
    if(pageDrag){if(e.buttons&1)trackPage(e);else end(e,true);return}
    if(state.inMotion){painter.wind(e.clientX/innerWidth,e.clientY/innerHeight);return}
    const [x,y]=point(e);meterStatus.x=Math.round(x);meterStatus.y=Math.round(y);
    if(drag&&e.pointerId===drag.id){
      if(!(e.buttons&1)){end(e,true);return}
      const X=e.clientX-drag.ox,Y=e.clientY-drag.oy;
      if(!drag.moved&&Math.hypot(X,Y)<4)return;
      drag.moved=true;document.body.classList.add('dragging');depth.clear();painter.aim(0,0,false);
      if(drag.orb){
        state.orbX=drag.dx+X/state.zoom;state.orbY=drag.dy+Y/state.zoom;
      }else {
        state.x=drag.dx+X;state.y=drag.dy+Y;
      }
      layout();
    }else if(!state.folded&&!state.inMotion){
      const on=x>5&&x<898&&y>5&&y<434;
      depth.aim(x,y,on,e);painter.aim(x,y,on);audio.pan(clamp((x-450)/440,-1,1));
    }
  }
  function end(e,cancel=false) {
    depth.release(e);if(scaling){finishScale(e);return}
    if(pageDrag&&(e.pointerId==null||e.pointerId===pageDrag.id)){
      if($('stage').hasPointerCapture(pageDrag.id))$('stage').releasePointerCapture(pageDrag.id);
      pageDrag=null;document.body.classList.remove('paging');
    }
    if(!drag||e.pointerId!=null&&e.pointerId!==drag.id)return;
    const q=drag;drag=null;message('release');document.body.classList.remove('dragging');
    if($('stage').hasPointerCapture(q.id))$('stage').releasePointerCapture(q.id);
    if(q.moved||cancel){ignoreClickUntil=performance.now()+202;return}
    const [x,y]=point(e);
    if(!q.orb&&!state.inMotion){
      const [mx,my]=painter.moon();
      if(Math.hypot(x-mx,y-my)<40){painter.sparkMoon();if(state.settings.bells||state.settings.chimes)audio.strike(true,.12)}
      else if(x>132&&x<855&&y>66&&y<373)painter.burst(x,y,12);
    }
  }


  function keys(e){
    if(e.defaultPrevented||e.repeat||!ready||scaling)return;
    const k=e.key.toLowerCase();
    if(state.inMotion){
      if((k==='escape'||k==='i'||k===' ')&&painter.inspectCommand(k===' '?'pause':'end'))e.preventDefault();
      return;
    }
    if(k==='escape'){
      if(!$('menu').hidden){$('menu').hidden=true;if(state.folded)$('orb').focus({preventScroll:true});return}
      if(!$('find').hidden){searchBox(false);return}
      if(state.folded)animate('open');
      else if(state.filter)filter(state.filter);
      else if(state.tab!=='all')switchTo('all');
      else animate('fold');
      return;
    }
    if(!$('menu').hidden){
      const options=[...$('menu').querySelectorAll('button')],i=options.indexOf(document.activeElement);
      if(['arrowup','arrowdown','tab','home','end'].includes(k)){
        e.preventDefault();
        const d=k==='arrowup'||(k==='tab'&&e.shiftKey)?-1:1;
        options[k==='home'?0:k==='end'?options.length-1:(i+d+options.length)%options.length].focus({preventScroll:true});
        return;
      }
      if(k==='enter'||k===' ')return;
      if(k.length===1)$('menu').hidden=true;
    }
    if(e.target===$('query')||e.altKey||e.metaKey)return;
    if(e.target.type==='range'&&['arrowup','arrowdown','home','end','pageup','pagedown'].includes(k))return;
    if((e.ctrlKey&&k==='f'||k==='/')&&!state.folded){
      e.preventDefault();searchBox(true);return;
    }
    if(e.ctrlKey)return;
    if(k==='f10'&&e.shiftKey){e.preventDefault();menuAt(450+state.orbX,220+state.orbY);return}
    if(k==='home'){center();return}
    if(k==='m'){animate(state.folded?'open':'fold');return}
    if(k==='c'){pickTheme((state.theme+1)%palette.length);return}
    if(state.folded)return;
    if(k==='i')animate('inspect',e.shiftKey);
    else if(k==='r')animate('intro');
    else if(k==='l')language(state.lang==='en'?'zh':'en');
    else if(k==='d')dim();
    else if(['arrowdown','arrowup','pagedown','pageup'].includes(k)){
      e.preventDefault();flipPage(state.page+(/down/.test(k)?1:-1));
    }else if(/^[1-6]$/.test(k))switchTo(Object.keys(navPos)[Number(k)]);
  }
  function bind(){
    $('find').onsubmit=e=>{e.preventDefault();$('query').blur();$('page').querySelector('.switch')?.focus()};
    $('query').addEventListener('input',e=>{
      state.search=e.target.value.trim();
      if(state.search){state.tab='all';state.filter='';highlight()}
      state.page=0;list(null);
    });
    act($('clear'),()=>searchBox(false));
    act($('inspect'),e=>animate('inspect',e.shiftKey));
    document.addEventListener('pointerdown',e=>{
      if(e.button===0&&state.inMotion&&$('stage').dataset.state==='moving-inspect'){
        painter.inspectCommand('end');e.preventDefault();
      }
    });
    act($('orb'),e=>{if(state.folded&&!state.inMotion&&performance.now()>ignoreClickUntil)animate('open')});
    $('stage').addEventListener('pointerleave',()=>{if(!drag){depth.aim(0,0,false);painter.aim(0,0,false)}});
    document.addEventListener('pointerdown',depth.press,true);
    document.addEventListener('pointerdown',down);
    document.addEventListener('pointermove',move);
    document.addEventListener('pointerup',e=>end(e));
    document.addEventListener('pointercancel',e=>end(e,true));
    document.addEventListener('pointerover',infoAt);
    document.addEventListener('pointerout',e=>{if(!e.target.closest('[data-tip]')?.contains(e.relatedTarget))hideTip()});
    document.addEventListener('contextmenu',e=>{
      if(e.target===$('query')&&!native)return;
      e.preventDefault();if(!state.inMotion)menuAt(...point(e));
    });
    document.addEventListener('keydown',keys);
    let lastWheel=-Infinity;
    $('stage').addEventListener('wheel',e=>{
      e.preventDefault();
      if(state.inMotion||state.folded||scaling||pageDrag||!$('menu').hidden||Math.abs(e.deltaY)<1)return;
      if(!e.ctrlKey&&performance.now()-lastWheel<260)return;
      lastWheel=performance.now();
      const d=Math.sign(e.deltaY);
      if(e.ctrlKey){
        glideSize(state.size-d*(e.deltaMode===0?Math.min(5,Math.abs(e.deltaY)/20):5));
      }else if(state.tab==='colors'||e.shiftKey){
        pickTheme((state.theme+d+palette.length)%palette.length);
      }else flipPage(state.page+d);
    },{passive:false});
    window.addEventListener('blur',()=>{end({},true);closeFloats();depth.clear();painter.aim(0,0,false)});
    window.addEventListener('resize',()=>{layout(true);closeFloats()});
    if(native)window.chrome.webview.addEventListener('message',e=>{
      if(typeof e.data==='string'&&e.data.startsWith('desktop:')){
        window.nocturneDesktop=desktop=JSON.parse(e.data.slice(8));end({},true);layout();
      }
      if(e.data==='inspect:leave')painter.inspectCommand('leave');
      if(e.data==='show'&&state.folded)animate('open');
      if(e.data==='center')center();
      if(e.data==='menu')menuAt(471,117);
      if(e.data==='dismiss'){end({},true);closeFloats()}
    });
  }
  function init(){
    if(managed)bridge=createStarryBridge({
      state,tools,palette,native,message,stage:$('stage'),busy:()=>!!(scaling||drag||pageDrag),
      tab:switchTo,animate,inspect:cmd=>painter.inspectCommand(cmd),center,pin,reset,
      dye:pickTheme,size:glideSize,
      refresh(tab){
        closeFloats();prefs();nav();header();
        if(tab)switchTo(tab);else list(null);
        meters();audio.sync();
      },
      refreshControl(c){
        if(state.filter==='enabled'){list(null);return}
        if(c.kind==='toggle'){
          const b=Array.from($('page').querySelectorAll('[data-control]')).find(b=>b.dataset.control===c.key);
          if(b)b.setAttribute('aria-checked',String(c.value));
        }
      }
    });
    prefs();layout(true);
    painter=Nocturne.setup(state,{
      start:k=>{$('stage').dataset.state='moving-'+k;if(k==='inspect')message('inspect:enter');bridge?.motion(k,'start')},
      ready:ms=>{ready=true;$('stage').dataset.paintMs=ms;message('ready')},
      rest:finish,frame,outline
    });
    NocturneInk.active($('selected'));
    nav();header();list(null);meters();bind();
    if(native)message('pin:'+(state.pinned?1:0));
    painter.start().catch(e=>{
      console.error(e);bridge?.failed();
      notify(t('Could not open Nocturne. Please try again.','星夜未能展卷，请再启之。'),20000);message('error');
    });
  }
  init();
})();
