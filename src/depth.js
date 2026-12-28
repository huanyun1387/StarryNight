/* The clickable controls occupy a single focal plane in front of the oil.
   Its projection is independent of the background camera. CSS transforms
   are applied to the real buttons, so visual and pointer geometry agree. */
function controlDepth(state){
  'use strict';
  const face=document.getElementById('front'),cast=document.getElementById('cast');
  const W=480,H=206;
  const mask=document.createElement('canvas');
  mask.width=cast.width=W;mask.height=cast.height=H;
  const ink=mask.getContext('2d'),c=cast.getContext('2d');
  // Cache a soft shadow on the sky. No screenshots or per-frame readbacks.
  function shade(grid){
    cast.hidden=!grid;
    if(!grid)return;
    ink.clearRect(0,0,W,H);
    ink.fillStyle='#000317';
    const font=getComputedStyle(grid.querySelector('.name'));
    ink.font=[font.fontStyle,font.fontWeight,font.fontSize,font.fontFamily].join(' ');
    ink.textBaseline='middle';
    ink.letterSpacing=font.letterSpacing;
    for(let i=0;i<grid.children.length;i++){
      const x=24+144*(i%3),y=34+32*Math.floor(i/3);
      const item=grid.children[i];
      ink.globalAlpha=.81;
      ink.beginPath();ink.arc(x+10,y,4.3,0,2*Math.PI);ink.fill();
      ink.fillText(item.querySelector('.name').textContent,x+21,y,77);
      ink.globalAlpha=1;
      ink.beginPath();ink.moveTo(x+101,y);
      ink.bezierCurveTo(x+108,y-10,x+132,y-9,x+139,y);
      ink.bezierCurveTo(x+132,y+8,x+108,y+9,x+101,y);ink.fill();
    }
    c.clearRect(0,0,W,H);
    c.filter='blur(3.4px)';c.globalAlpha=.76;c.drawImage(mask,0,0);
    c.filter='blur(1.6px)';c.globalAlpha=.46;c.drawImage(mask,0,0);
    c.filter='none';c.globalAlpha=1;
  }
  const clamp=v=>Math.min(1,Math.max(-1,v));
  let aimX=0,aimY=0,held=null,last=-1,posted='';
  const active=()=>state.settings.parallax&&!state.reduced&&state.tab!=='colors'&&!state.sizing;
  const axis=value=>({value,speed:0});
  const x=axis(0),y=axis(0),gain=axis(+active());
  // Exact critical damping keeps velocity continuous on a direction change.
  function follow(a,to,dt,k){
    const delta=a.value-to,rate=a.speed+k*delta,e=Math.exp(-k*dt);
    a.value=to+(delta+rate*dt)*e;
    a.speed=(a.speed-rate*k*dt)*e;
    if(Math.abs(a.value-to)<.00029&&Math.abs(a.speed)<.009){a.value=to;a.speed=0}
    return a.value;
  }
  const focal=940,rad=Math.PI/180;
  // Predict the screen travel of a point under the same perspective as
  // the DOM. The neutral scale and distance cancel on the optical axis.
  function project(px,py,u,v){
    const pitch=(3.8+6.7*v)*rad,yaw=(3.2-7.7*u)*rad;
    const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.sin(pitch),d=Math.cos(pitch);
    const w=1+(a*px-b*c*py)/focal;
    return [(9.4*u+b*px+a*c*py)/w,(6.2*v+d*py)/w];
  }
  function aim(px,py,on,event){
    aimX=on?Math.sin(clamp((px-548)/325)*1.50):0;
    aimY=on?Math.sin(clamp((py-224)/186)*1.50):0;
    const button=on&&event?.target.closest?.('button,.scroll');
    if(!button||!face.contains(button)||!active()||gain.value<.98)return;
    // Restrict only the last part of a move that would carry a small star
    // or the narrow scroll handle out from under a resting pointer.
    const r=button.getBoundingClientRect(),z=state.zoom;
    const room=(d,near,far)=>Math.max(0,(d>=0?near:far)/z-1.05);
    const dx=aimX-x.value,dy=aimY-y.value;
    const [sx,sy]=project(px-565,py-224,x.value,y.value);
    const fits=k=>{
      const [ex,ey]=project(px-565,py-224,x.value+k*dx,y.value+k*dy);
      return Math.abs(ex-sx)<=room(ex-sx,event.clientX-r.left,r.right-event.clientX)*.80&&
        Math.abs(ey-sy)<=room(ey-sy,event.clientY-r.top,r.bottom-event.clientY)*.80;
    };
    if(fits(1))return;
    let lo=0,hi=1;
    for(let j=0;j<7;j++){
      const k=(hi+lo)*.5;
      if(fits(k))lo=k;else hi=k;
    }
    aimX=x.value+lo*dx;aimY=y.value+lo*dy;
    x.speed*=lo;y.speed*=lo;
  }
  function press(e){
    if(e.isPrimary&&e.button===0&&face.contains(e.target))held=e.pointerId;
  }
  function release(e){if(!e||e.pointerId===held)held=null}
  function clear(){held=null;aim(0,0,false)}
  // Precompensate the nominal magnification at the optical centre. The
  // corners still change their relative size under true perspective.
  function plane(z,dx,dy,rx,ry){
    const scale=(focal-z)/focal;
    return 'perspective(940px) translate3d('+(dx*scale).toFixed(3)+'px,'+
      (dy*scale).toFixed(3)+'px,'+z.toFixed(3)+'px) rotateY('+ry.toFixed(3)+
      'deg) rotateX('+rx.toFixed(3)+'deg) scale('+scale.toFixed(6)+')';
  }
  function frame(now){
    const dt=last<0?0:Math.max(0,Math.min((now-last)/1000,.24));last=now;
    if(held!=null&&!state.inMotion&&!state.sizing)return;
    const enabled=active();
    if(state.inMotion||state.folded||!enabled)aim(0,0,false);
    const instant=state.reduced||state.sizing;
    const weight=follow(gain,+enabled,instant?1:dt,36);
    const u=follow(x,aimX,instant?1:dt,25)*weight;
    const v=follow(y,aimY,instant?1:dt,25)*weight;
    const key=[weight.toFixed(4),u.toFixed(4),v.toFixed(4)].join('/');
    if(key===posted)return;
    posted=key;
    const rx=3.8*weight+6.7*v,ry=3.2*weight-7.7*u;
    face.style.transform=weight?plane(84*weight,9.4*u,6.2*v,rx,ry):'';
    cast.style.transform=plane(0,1.2+3.6*u,5.1+3.0*v,.76*rx,.76*ry);
  }
  return {aim,shade,frame,press,release,clear};
}
