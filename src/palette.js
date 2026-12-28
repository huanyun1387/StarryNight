/* One set of pigments for paint, wet highlights, controls and the small orb.
   All colour changes are sampled from the current wash, even during a fold. */
const NocturnePalette=(()=>{
  'use strict';
  const {min,max,round,hypot,floor}=Math;
  const accents=[
    ['#70320c','#ffb820','#ffe179','#fffbdc'],
    ['#3d165d','#bb61fb','#f0b5ff','#fff4ff'],
    ['#034750','#0ccb9c','#8effdc','#ebfff3'],
    ['#640c37','#ff427b','#ff9dad','#fff1e7'],
    ['#712411','#fa6623','#ffb865','#fff4cb'],
    ['#0b477d','#40c2ff','#a6f5ff','#f4ffff']
  ];
  const unpack=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
  const keys=accents.map((hot,i)=>new Float32Array([...NocturneInk.palette[i].shades,...hot].flatMap(unpack)));
  const heat=new Float32Array(accents.flat(1).flatMap(unpack));
  const clamp=t=>min(1,max(0,t));
  const smooth=t=>(t=clamp(t))*t*(3-2*t);
  const mix=(x,y,q)=>x+(y-x)*q;
  function weight(frame,i,x,y){
    const f=frame.fronts,k=i*4;
    const d=hypot(f[k]-x,(f[k+1]-y)*1.28);
    return smooth((f[k+2]-d+105)/223);
  }
  const solid=keys.map((ink,i)=>({ink,strength:i?1:0,id:i}));
  function sample(frame,x=450,y=220){
    if(!frame.n)return solid[frame.base];
    const ink=new Float32Array(keys[frame.base]);
    let strength=frame.base?1:0;
    for(let i=0;i<frame.n;i++){
      const k=weight(frame,i,x,y),id=frame.fronts[i*4+3],next=keys[id];
      if(!k)continue;
      for(let j=0;j<24;j++)ink[j]=mix(ink[j],next[j],k);
      strength=mix(strength,id?1:0,k);
    }
    return {ink,strength,id:frame.id};
  }
  const triplet=(field,i)=>[0,1,2].map(j=>round(field.ink[i*3+j]*255)).join(',');
  function dye(r,g,b,field,result){
    const heat=smooth((r-b+16)/56);
    const light=clamp((.21*r+.57*g+.22*b)/255);
    const k=light<.19?0:light<.54?1:2;
    const a=k*3,t=clamp(k===0?(light-.045)/.145:k===1?(light-.19)/.35:(light-.54)/.40);
    const scale=.2+.8*smooth(light/.13),shine=max(0,(light-.865)*3.25);
    const p=field.ink;
    for(let j=0;j<3;j++){
      const i=a+j;
      const cool=mix(p[i],p[i+3],t);
      const side=light<.49?mix(p[j+12],p[j+15],clamp((light-.07)/.42)):
        light<.84?mix(p[j+15],p[j+18],(light-.49)/.35):
        mix(p[j+18],p[j+21],(light-.84)/.16);
      const v=mix(cool,side,heat)*scale;
      result[j]=round(mix(j===0?r:j===1?g:b,255*mix(v,1,shine),field.strength));
    }
  }
  // All copies of a small ink study use the same original alpha and grain.
  // Rasterise its alternative pigments once, then mix by local arrival time.
  const studies=new WeakMap(),references=new WeakMap(),stock=new Map();
  let stale=true,slots=[],last,key=-1;
  function bind(canvas,original){
    if(!original){
      original=canvas.cloneNode(false);original.getContext('2d').drawImage(canvas,0,0);
    }
    if(!studies.has(original))studies.set(original,[original]);
    references.set(canvas,original);canvas.setAttribute('data-paint','');stale=true;
  }
  function tile(src,id){
    const colors=studies.get(src);
    if(colors[id])return colors[id];
    const out=src.cloneNode(false),c=out.getContext('2d',{willReadFrequently:true});
    c.drawImage(src,0,0);
    const pixels=c.getImageData(0,0,out.width,out.height),rgba=pixels.data,v=[0,0,0];
    for(let i=0;i<rgba.length;i+=4){
      if(rgba[i+3]===0)continue;
      dye(rgba[i],rgba[i+1],rgba[i+2],solid[id],v);
      rgba[i]=v[0];rgba[i+1]=v[1];rgba[i+2]=v[2];
    }
    c.putImageData(pixels,0,0);return colors[id]=out;
  }
  function collect(){
    const grid=Array.from(document.querySelectorAll('#page .cell'));
    slots=[];
    for(const el of document.querySelectorAll('#stage canvas[data-paint]')){
      const src=references.get(el);if(!src)continue;
      const row=el.closest('.cell'),j=row?grid.indexOf(row):-1;
      let x=560,y=236;
      if(j>=0){x=468+144*(j%3);y=166+32*floor(j/3)}
      else if(el.closest('#nav')){x=98;y=196}
      else if(el.closest('#actions')){x=722;y=101}
      else if(el.closest('#foot')){x=574;y=328}
      slots.push({src,el,x,y,stamp:''});
    }
    stale=false;
  }
  function ui(frame){
    if(frame===last&&!stale)return;
    last=frame;
    if(key!==frame.id){
      key=frame.id;
      const doc=document.documentElement,field=solid[key];
      const put=(k,v)=>doc.style.setProperty('--'+k,v);
      const rgb=i=>'rgb('+triplet(field,i)+')';
      put('gold',key?rgb(6):'#ffdb7d');put('accent',triplet(field,5));
      put('glint',key?'color-mix(in srgb,'+rgb(6)+' 61%,'+rgb(7)+')':'#fff0ad');put('mist',triplet(field,2));
      put('edge',triplet(field,3));put('night',triplet(field,0));put('deep',triplet(field,1));
      put('paper',key?rgb(7):'#fff2cc');put('pale',key?rgb(3):'#e5edff');
      put('copy',key?'color-mix(in srgb,'+rgb(3)+' 56%,white)':'#f6efd9');
      put('lit',key?'color-mix(in srgb,'+rgb(6)+' 79%,white)':'#fff2ca');
      put('line',key?rgb(3):'#aabfde');
      doc.dataset.palette=NocturneInk.palette[key].key;
    }
    if(stale)collect();
    for(const s of slots){
      let base=frame.base,stamp='',blends=null;
      for(let i=0;i<frame.n;i++){
        const amt=round(weight(frame,i,s.x,s.y)*96)/96,id=frame.fronts[i*4+3];
        if(amt===1){base=id;blends=null;stamp=''}
        else if(amt>0){
          (blends??=[]).push([id,amt]);stamp+='/'+id+'@'+amt;
        }
      }
      stamp=base+stamp;if(stamp===s.stamp)continue;
      const original=!s.stamp&&stamp==='0';
      s.stamp=stamp;if(original)continue;
      const {el,src}=s,c=el.getContext('2d');
      c.save();c.resetTransform();c.globalCompositeOperation='source-over';
      c.clearRect(0,0,el.width,el.height);c.globalAlpha=1;
      if(!blends)c.drawImage(tile(src,base),0,0);
      else{
        c.globalCompositeOperation='lighter';let opacity=1;
        for(let i=blends.length-1;i>=0;i--){
          const [id,a]=blends[i];
          c.globalAlpha=a*opacity;c.drawImage(tile(src,id),0,0);opacity*=1-a;
        }
        c.globalAlpha=opacity;c.drawImage(tile(src,base),0,0);
      }
      c.restore();
    }
  }
  let live=solid[0];
  function set(frame){
    ui(frame);
    const next=sample(frame);
    if(next!==live){live=next;stock.clear()}
    return live;
  }
  function rgb(s){
    if(!live.strength)return s;
    if(stock.has(s))return stock.get(s);
    const a=s.split(',').map(Number),out=[0,0,0];dye(a[0],a[1],a[2],live,out);
    const result=out.join(',');stock.set(s,result);return result;
  }
  function hex(s){
    if(!live.strength)return s;
    if(stock.has(s))return stock.get(s);
    const a=unpack(s),v=[0,0,0];dye(a[0]*255,a[1]*255,a[2]*255,live,v);
    const result='rgb('+v.join(',')+')';stock.set(s,result);return result;
  }
  return {heat,keys,solid,weight,sample,triplet,rgb,hex,set,bind};
})();
