/* 星夜 · 星云
   The same whorl is drawn at rest, in flight and as the painting opens.
   A brush bed, two fluid currents and a stationary spherical light field
   give the paint depth without rotating the light with the brushwork. */
const NocturneOrb=(()=>{
  'use strict';
  const {sin,cos,PI,min,max,floor,round}=Math,tau=2*PI;
  const cache=[],size=36;
  const curve=new Path2D('M0 -1 C.11 -.22 .18 -.11 .86 0 C.15 .1 .08 .18 0 1 C-.11 .15 -.17 .1 -.86 0 C-.18 -.1 -.1 -.14 0 -1Z');
  function circle(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  function gleam(c,x,y,r,tint){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=tint;c.fill(curve);c.restore();
  }
  function halo(c,x,y,r,rgb,a){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+a+')');
    g.addColorStop(.42,'rgba('+rgb+','+a*.41+')');
    g.addColorStop(.78,'rgba('+rgb+','+a*.075+')');
    g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function surface(){
    const v=document.createElement('canvas');
    v.width=v.height=216;
    const c=v.getContext('2d');
    c.setTransform(3,0,0,3,108,108);c.lineCap='round';c.lineJoin='round';
    return c;
  }
  // Radius eases towards the outer horizon. The two wakes have different
  // pitch and pressure, so neighbouring strands keep passing one another.
  function strand(c,offset,twist,low,high,width,phase,time,swim=0){
    const n=12+floor((high-low)*38),x=backX,y=backY;
    c.beginPath();
    for(let j=0;j<=n;j++){
      const f=j/n,k=low+(high-low)*f;
      const r=2+29.65*sin(k*1.495);
      const drift=swim*(.1*sin(k*6.1+time*1.4)+.055*sin(8*k-time*1.91+phase));
      const a=offset-twist*k+.15*sin(k*5.7+phase*.15)+drift;
      const d=r+.42*sin(k*12.8+phase);
      const h=width*(.68+.32*sin(f*4+.21+phase*.53))*sin(f*PI)**.61;
      const sa=sin(a),ca=cos(a);
      const u=ca*d,v=sa*d;
      const du=h*(ca+.43*sa),dv=h*(sa-.43*ca);
      c.lineTo(u+du,v+dv);
      x[j]=u-du;y[j]=v-dv;
    }
    for(let j=n;j>=0;j--)c.lineTo(x[j],y[j]);
    c.closePath();c.fill();
  }
  const backX=new Float32Array(72),backY=new Float32Array(72);
  function create(id){
    const rgb=i=>NocturnePalette.triplet(NocturnePalette.solid[id],i);
    const color=i=>'rgb('+rgb(i)+')';
    let seed=628519;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const p=surface(),w=surface(),v=surface();
    const sky=p.createRadialGradient(-6,-8,1,0,0,32);
    for(const [stop,i] of [[0,2],[.21,1],[.52,0],[.72,1],[.93,0],[1,2]])sky.addColorStop(stop,color(i));
    halo(p,0,0,35.8,rgb(2),.72);
    circle(p,0,0,31,sky);
    function marks(ctx,count,tones,span,start,twist,opacity,width,low=0,high=1){
      for(let i=0;i<count;i++){
        const k=low+(high-low)*rand(),length=.016+rand()**2*.29;
        const a=start+span*(rand()+rand()-1)*.5,phase=rand()*6;
        ctx.globalAlpha=opacity*(.28+.71*rand());ctx.fillStyle=color(tones[floor(rand()*tones.length)]);
        strand(ctx,a,twist,max(low,k-length*.5),min(high,k+length*.5),.12+rand()**2*width,phase,0);
      }
    }
    // Short, broken dabs underneath the longer brush tracks.
    marks(p,1170,[0,0,1,1,1,2,2,3],tau*2,1,6,.59,1.66);
    marks(p,182,[1,2,2,3,3,6],tau*2,0,4.8,.78,.81,.81,1);
    marks(w,440,[0,1,1,2,3,3,3],1.54,.18,5.85,.83,2.54);
    marks(w,235,[1,2,3,2,3,7],.86,3.4,6.5,.82,1.86,.13,.97);
    marks(v,208,[4,5,5,6,6,7],.63,3.33,6.5,.93,1.83,0,.76);
    marks(v,145,[5,6,7,3],.27,-.32,5.83,.76,.95,.49,1);
    marks(v,80,[2,3,5,6,7],tau*2,1,6,.73,.88,0,.22);
    for(let j=0;j<48;j++){
      const a=rand()*tau,r=8+23*rand();
      p.globalAlpha=.35+.55*rand();
      circle(p,r*cos(a),r*sin(a),.15+rand()**3*.54,color(j%3?3:6));
    }
    return cache[id]={bed:p.canvas,mist:w.canvas,veil:v.canvas};
  }
  const wet={bed:surface(),mist:surface(),veil:surface()};
  let signature='';
  function study(id){return cache[id]||create(id)}
  function coating(theme){
    if(!theme.n)return study(theme.base);
    const weights=[],ids=[];
    let rest=1;
    for(let i=theme.n-1;i>=0&&rest>.001;i--){
      const w=NocturnePalette.weight(theme,i,450,220);
      if(w*rest>.001){weights.push(w*rest);ids.push(theme.fronts[i*4+3])}
      rest*=1-w;
    }
    if(rest>.001){weights.push(rest);ids.push(theme.base)}
    if(ids.length===1)return study(ids[0]);
    const stamp=ids.join()+':'+weights.map(w=>round(w*255)).join();
    if(stamp!==signature){
      signature=stamp;
      for(const part of Object.keys(wet)){
        const c=wet[part];
        c.clearRect(-size,-size,72,72);c.globalCompositeOperation='lighter';
        for(let i=0;i<ids.length;i++){
          c.globalAlpha=weights[i];
          c.drawImage(study(ids[i])[part],-size,-size,72,72);
        }
      }
    }
    return {bed:wet.bed.canvas,mist:wet.mist.canvas,veil:wet.veil.canvas};
  }
  function strokeLayer(c,layer,angle,squash=1){
    c.save();c.rotate(angle);c.scale(1,squash);
    c.drawImage(layer,-size,-size,72,72);c.restore();
  }
  function current(c,t,angle,twist,hot,tones){
    c.save();c.rotate(angle);
    const phase=hot?1.46:.32;
    for(let j=0;j<25;j++){
      const q=j*.61803398875+t*(.124+.009*(j%6))+.035*sin(.92*t+j);
      const f=q-floor(q),travel=hot?1-f:f;
      const a=.15*sin(.72*t+j*1.3)+.063*sin(.86*t+j);
      const k=.06+.91*travel;
      const reach=.065+.017*(j%8);
      const pressure=sin(f*PI)**.76;
      c.fillStyle=tones[hot?[5,6,6,7,5][j%5]:[2,3,3,7,3][j%5]];
      c.globalAlpha=pressure*(j%3?.84:.59);
      strand(c,a,twist,max(.001,k-reach),min(.995,k+reach),(.64+1.64*(j%4)/3)*pressure,phase+j%4,t,1);
    }
    c.restore();
  }
  function paint(c,t,theme,field){
    const ink=coating(theme);
    const pigments=Array.from({length:8},(_,i)=>NocturnePalette.triplet(field,i));
    const tones=pigments.map(p=>'rgb('+p+')');
    const drift=.447*t+.09*sin(.87*t);
    const fog=drift+.27*sin(t*.84),light=drift+.23*cos(t*.97);
    halo(c,0,0,39.5,pigments[2],.61+.076*sin(t*1.71));
    strokeLayer(c,ink.bed,-t*.173);
    strokeLayer(c,ink.mist,fog,.952+.033*sin(t*1.56));
    current(c,t,fog+.19,5.85,false,tones);
    strokeLayer(c,ink.veil,light,.967+.029*cos(t*.88));
    current(c,t,light+3.33,6.5,true,tones);
    // Dim the far limb, leaving the illuminated face on the upper left.
    const lens=c.createRadialGradient(-10,-11,7,0,0,31.3);
    lens.addColorStop(0,'rgba('+pigments[3]+',.15)');
    lens.addColorStop(.37,'rgba('+pigments[3]+',0)');
    lens.addColorStop(.79,'rgba('+pigments[0]+',.1)');
    lens.addColorStop(.96,'rgba('+pigments[0]+',.42)');
    lens.addColorStop(1,'rgba('+pigments[0]+',0)');
    circle(c,0,0,31.35,lens);
    // Sweeps of fine impasto spin past the edge without a rigid border.
    for(let j=0;j<12;j++){
      const a=(j%3?1:-1)*t*(.57+.016*j)+j*2.39996+.19*sin(t+j);
      const hot=j===4||j===7||j===11;
      const r=29.55+1.04*sin(j*5.439+t*1.03),len=hot?.94:1.57;
      c.save();c.rotate(a);c.lineCap='round';
      for(let m=0;m<7;m++){
        const k=m/7;
        c.lineWidth=(.31+1.21*k)*(.77+.19*sin(t+j));
        c.globalAlpha=(.09+.72*k);
        c.strokeStyle=tones[hot?6:j%2?3:2];c.beginPath();
        c.arc(0,0,r+k*1.29,(k-1)*len,(k-.839)*len);c.stroke();
      }
      c.restore();
    }
    // One home star, surrounded by sparks at unrelated radii.
    const dx=1.43*cos(.82*t+.56),dy=1.58*sin(.72*t);
    const pulse=.91+.09*sin(2.31*t);
    halo(c,dx,dy,11.2*pulse,pigments[5],.98);
    halo(c,dx,dy,6.8,pigments[6],.95);
    c.save();c.translate(dx,dy);c.rotate(.15*sin(.83*t));
    gleam(c,0,0,6.15*pulse,tones[7]);gleam(c,0,0,3.23,'white');c.restore();
    for(let i=0;i<5;i++){
      const a=t*(.66+.1*i)+i*2.413,d=13+i*3.61+1.74*sin(t*1.07+i);
      const size=1.58+1.1*sin(t*1.68+2.13*i);
      const x=d*cos(a),y=d*sin(a);
      halo(c,x,y,2.52*size,pigments[i%2?3:5],.93);
      gleam(c,x,y,size,tones[7]);
    }
  }
  // Composite the whole orb before fading it. Clear texels between the
  // outer halo and the tile edge prevent a seam at the start of expansion.
  const tile=document.createElement('canvas');tile.width=tile.height=300;
  const ctx=tile.getContext('2d');ctx.setTransform(3,0,0,3,150,150);
  function draw(c,x,y,t,alpha,r,theme,field){
    if(alpha<=.001)return;
    ctx.clearRect(-50,-50,100,100);
    paint(ctx,t,theme,field);
    c.save();c.globalAlpha=min(1,alpha);
    c.drawImage(tile,x-50*r,y-50*r,100*r,100*r);c.restore();
  }
  return {draw};
})();
