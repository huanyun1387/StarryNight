/* Windows owns the hit region. Precompute a small library of the very
   silhouettes that the fragment shader uses during an inspection. This code
   only reads the two local alpha masks, once, before the app opens. */
const NocturneContour=(()=>{
  'use strict';
  const steps=144;
  let last=-1;
  function runs(area,w,h,cell,radius,id,ox=0,oy=0){
    const row=new Uint8Array(w*h),rect=[id];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(area[x+y*w])row.fill(1,y*w+Math.max(0,x-radius),y*w+Math.min(w,x+radius+1));
    }
    for(let y=0;y<h;y++){
      let l=-1;
      for(let x=0;x<=w;x++){
        let on=false;
        if(x<w)for(let j=Math.max(0,y-radius);j<=Math.min(h-1,y+radius);j++)if(row[j*w+x]){on=true;break}
        if(on&&l<0)l=x;
        if(!on&&l>=0){rect.push(ox+l*cell,oy+y*cell,ox+x*cell,oy+(y+1)*cell);l=-1}
      }
    }
    return rect.join(',');
  }
  function warp(silhouette,w,h,cell,count){
    const clamp=x=>Math.max(0,Math.min(1,x));
    const smooth=x=>(x=clamp(x))*x*(3-2*x);
    const {abs,sin,floor}=Math;
    const dst=new Uint8Array(w*h);
    for(let i=0;i<=Math.ceil(count*.86);i++){
      const q=i/count,wave=4*q*(1-q);
      for(let j=0,k=0;j<h;j++){
        const y=(j+.5)*cell;
        const near=smooth((abs(y-216)-92)/102);
        for(let l=0;l<w;l++,k++){
          const x=(l+.5)*cell;
          if(x>269&&x<697&&y>126&&y<310){dst[k]=1;continue}
          const edge=near+.51*smooth((abs(x-468)-261)/139);
          const u=y+9*sin(x*.025+y*.019+q*2.8);
          const bend=sin(.013*x-.033*y-q*4.9);
          const a=wave*(.4+.64*edge);
          const fx=floor((x+a*(19*sin(u*.039+q*2.7)+3*sin(u*.132)+16*bend))/cell);
          const fy=floor((y+a*(12*sin(.019*x+u*.022-q*3.7)+3*sin(x*.053-.038*y)+6*bend))/cell);
          dst[k]=fx<0||fx>=w||fy<0||fy>=h?0:silhouette[fy*w+fx];
        }
      }
      postMessage([i,runs(dst,w,h,cell,1,i+3)]);
    }
    postMessage(null);
  }
  function build(layers,send){
    const el=document.createElement('canvas'),w=450,h=220,cell=2;
    // A lone bristle may cross a whole tile without touching its centre.
    // Keep its strongest subpixel instead of widening the whole silhouette.
    const step=4;
    el.width=w*step;el.height=h*step;
    const c=el.getContext('2d',{willReadFrequently:true});
    const alpha=(layer,width)=>{
      const nx=width/cell,sw=nx*step,sh=h*step;
      c.clearRect(0,0,sw,sh);
      c.drawImage(layer,0,0,sw,sh);
      const rgba=c.getImageData(0,0,sw,sh).data,mask=new Uint8Array(w*h);
      for(let y=0;y<h;y++)for(let x=0;x<nx;x++){
        scan:for(let j=0;j<step;j++){
          let p=((y*step+j)*sw+x*step)*4+3;
          for(let i=0;i<step;i++,p+=4)if(rgba[p]>32){mask[y*w+x]=1;break scan}
        }
      }
      return mask;
    };
    const world=alpha(layers.world,900),arc=alpha(layers.rail,236);
    send('outline:'+runs(world,w,h,cell,2,1));
    send('outline:'+runs(arc,w,h,cell,3,2));
    // Allow the moving crescent to rock around its own centre, but the
    // outside lip of the panel needs little more than the tip of a brush.
    const panel=world.slice();
    for(let i=0;i<arc.length;i++)if(arc[i]){
      const a=Math.floor(i/w),x=i-a*w;
      for(let y=Math.max(0,a-3);y<=Math.min(h-1,a+3);y++)
        panel.fill(1,y*w+Math.max(0,x-3),y*w+Math.min(w,x+4));
    }
    send('outline:'+runs(panel,w,h,cell,1,0));
    NocturneBloom.prepareDesktop(world.slice(),arc,w,cell,runs,send);
    if(!window.Worker)return;
    let worker,url;
    function done(){worker?.terminate();if(url)URL.revokeObjectURL(url)}
    try{
      const body=runs.toString()+'\n'+warp.toString()+'\nself.onmessage=e=>warp(...e.data);';
      url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=e=>{
        if(!e.data){done();return}
        const [k,str]=e.data;
        send('outline:'+str);last=k;
      };
      worker.onerror=done;
      worker.postMessage([world,w,h,cell,steps],[world.buffer]);
    }catch{done()}
  }
  function select(q){
    const i=Math.round(q*steps);
    return i<=last?i+3:1;
  }
  return {build,select};
})();
