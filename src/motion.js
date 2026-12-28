/* 星夜 · 时间曲线和笔触轨迹
   Time uses CSS-style cubic Béziers, with the x coordinate inverted.
   The paths below have an independent arc-length parameter in paint units. */
const NocturneMotion=(()=>{
  'use strict';
  const {min,max,hypot,cos,sin,floor,ceil,abs,round}=Math;
  const limit=t=>min(1,max(0,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const cubic=(a,b,c,d,t)=>{
    const u=1-t;return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t;
  };
  function bezier(x1,y1,x2,y2){
    const n=512,lut=new Float32Array(n+1);
    lut[n]=1;
    for(let i=1;i<n;i++){
      const x=i/n;
      let lo=0,hi=1;
      for(let k=0;k<20;k++){
        const a=(lo+hi)*.5;
        if(cubic(0,x1,x2,1,a)<x)lo=a;else hi=a;
      }
      lut[i]=cubic(0,y1,y2,1,(lo+hi)*.5);
    }
    return t=>{
      if(t<=0)return 0;if(t>=1)return 1;
      const f=t*n,i=floor(f);return mix(lut[i],lut[i+1],f-i);
    };
  }
  const ease={
    rise:bezier(.34,0,.18,1), ink:bezier(.46,0,.29,1),
    settle:bezier(.25,.04,.19,1), sail:bezier(.39,0,.23,1),
    close:bezier(.55,0,.63,1), veil:bezier(.40,0,.28,1),
    lift:bezier(.32,0,.19,1), tint:bezier(.36,0,.26,1)
  };
  const over=(f,a,b,t)=>f((t-a)/(b-a));
  function entry(p){
    const t=over(ease.sail,.016,.498,p);
    return [cubic(450,401,324,280,t),cubic(220,156,222,237,t),over(ease.ink,.068,.938,p)];
  }

  // Convert interpolating knots to cubic control pairs. Re-sample at one
  // pixel per step to keep speed constant through the tight ends of curls.
  const cached=new WeakMap();
  function track(knots){
    if(cached.has(knots))return cached.get(knots);
    const xx=[knots[0][0]],yy=[knots[0][1]],last=knots.length-1;
    let px=xx[0],py=yy[0],carry=0;
    for(let j=0;j<last;j++){
      const a=knots[max(0,j-1)],b=knots[j],c=knots[j+1],d=knots[min(last,j+2)];
      const x1=b[0]+(c[0]-a[0])/6,y1=b[1]+(c[1]-a[1])/6;
      const x2=c[0]-(d[0]-b[0])/6,y2=c[1]-(d[1]-b[1])/6;
      const n=max(18,ceil(hypot(c[0]-b[0],c[1]-b[1])*1.65));
      for(let i=1;i<=n;i++){
        const t=i/n,x=cubic(b[0],x1,x2,c[0],t),y=cubic(b[1],y1,y2,c[1],t);
        let len=hypot(x-px,y-py);
        while(len+carry>=1){
          const k=(1-carry)/len;
          px=mix(px,x,k);py=mix(py,y,k);
          xx.push(px);yy.push(py);len=hypot(x-px,y-py);carry=0;
        }
        carry+=len;px=x;py=y;
      }
    }
    if(xx.length===1){xx.push(knots[last][0]);yy.push(knots[last][1])}
    const length=xx.length-1,tx=new Float32Array(length+1),ty=new Float32Array(length+1);
    xx[length]=knots[last][0];yy[length]=knots[last][1];
    for(let i=0;i<=length;i++){
      const a=max(0,i-2),b=min(length,i+2),x=xx[b]-xx[a],y=yy[b]-yy[a],d=hypot(x,y)||1;
      tx[i]=x/d;ty[i]=y/d;
    }
    const path={x:Float32Array.from(xx),y:Float32Array.from(yy),tx,ty,length};
    cached.set(knots,path);
    return path;
  }
  function at(path,t){
    const f=limit(t)*path.length,i=min(path.length-1,floor(f));
    return [mix(path.x[i],path.x[i+1],f-i),mix(path.y[i],path.y[i+1],f-i)];
  }

  // Bank width, speed in design px/s, number of traveling knife marks, curvature group.
  const courses=[
    [29,23,45,0,[[133,146],[174,100],[210,79],[262,62],[305,50],[346,55],[406,70],[470,63],[529,49],[574,47],[643,57],[702,57],[766,68],[813,68],[866,43]]],
    [24,17,33,0,[[180,386],[203,372],[263,375],[330,379],[370,374],[413,360],[456,358],[519,372],[600,382],[657,378],[722,360],[778,337],[813,306],[844,266],[883,235]]],
    [21,15,10,0,[[659,59],[719,56],[766,60],[806,45],[833,19]]],
    [23,17,9,0,[[646,134],[751,135],[795,121],[838,88],[882,66]]],
    [18,18,8,0,[[766,222],[810,184],[829,160],[849,145],[875,130]]],
    [20,13,7,0,[[785,280],[810,246],[820,215],[847,186],[879,165]]],
    [21,13,14,0,[[420,92],[443,94],[487,104],[535,113],[590,107],[620,103]]],
    [22,15,17,0,[[427,125],[473,125],[556,131],[687,128],[780,116],[828,90]]],
    [28,6,0,0,[[445,149],[527,158],[634,152],[729,146],[811,133]]],
    [29,8,0,0,[[411,174],[534,187],[638,175],[760,172],[807,156]]],
    [31,15,24,1,[[142,124],[157,142],[186,154],[222,157],[255,138],[289,119],[321,116],[346,125],[361,143],[359,165],[346,178],[330,177],[324,166],[329,159],[336,163]]],
    [27,12,19,1,[[134,263],[172,230],[202,211],[236,201],[266,185],[293,152],[334,151],[345,171],[335,180],[322,169]]],
    [28,12,15,1,[[246,252],[271,220],[303,217],[338,225],[370,210],[397,209],[408,224],[401,236],[389,238],[385,230]]],
    [18,12,10,1,[[281,238],[298,213],[290,188],[297,162],[314,153],[323,163]]],
    [21,14,14,1,[[319,164],[312,171],[312,188],[325,201],[347,205],[379,194],[394,195],[405,204],[407,217],[398,229],[387,226],[390,217]]],
    [24,9,10,1,[[250,264],[278,258],[301,260],[344,249],[389,233],[444,191]]],
    [18,11,11,0,[[147,160],[178,116],[203,92],[239,79],[278,74],[325,88],[371,111]]]
  ].map(([width,speed,n,curl,points])=>({width,speed,n,curl,...track(points)}));


  const moon=[
    [17,25,0,0,[[216,29],[160,37],[115,57],[80,94],[56,142],[43,209],[48,272],[68,327],[95,366],[135,393],[178,405],[218,406]]],
    [17,22,0,0,[[218,406],[169,374],[139,337],[116,285],[107,234],[108,178],[118,137],[140,89],[172,54],[217,29]]],
    [23,13,0,1,[[204,35],[144,56],[108,91],[87,135],[76,180],[73,224],[77,267],[90,311],[110,352],[149,384],[211,406]]],
    [12,9,0,1,[[193,36],[164,45],[148,57],[149,68],[157,71],[164,66],[162,59],[156,59]]],
    [13,12,0,1,[[149,60],[129,77],[114,110],[105,120],[79,126],[68,143],[72,156],[82,157],[87,150],[84,146]]],
    [10,9,0,1,[[119,135],[103,168],[100,201],[101,231],[97,243],[86,247],[81,241],[85,236],[90,239]]],
    [11,11,0,1,[[142,379],[117,366],[106,351],[108,339],[101,329],[92,330],[89,337],[94,340],[97,336]]]
  ].map(([width,speed,n,curl,points])=>({width,speed,n,curl,...track(points)}));

  // A tapered sliver of fresh paint follows the backbone. Several parallel
  // bristles, with different local speeds, retain the impasto during motion.
  let seed=1511;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const marks=[];
  for(const path of courses){
    for(let j=0;j<path.n;j++){
      const len=5+random()*min(32,path.length*.13);
      marks.push({path,len,phase:random()*(path.length+len*1.5),speed:path.speed*(.79+random()*.85),
        off:(random()-.5)*path.width*.65,wide:.35+random()*1.31,
        color:random()>.9?2:random()>.27?1:0,opacity:.095+random()*.34,phase2:random()*6.28});
    }
  }
  function wet(c,t,o,theme,cpu=false){
    if(!(o.flow||o.swirl))return;
    const ink=theme.tones.slice(9).map((v,i)=>round(255*mix([.59,.81,.97][i],v,theme.grade)));
    const colors=['#061d56','rgb('+ink+')','#ffde76'];
    c.save();c.lineCap='round';c.lineJoin='round';
    for(const m of marks){
      const p=m.path;
      if(p.curl?!o.swirl:!o.flow)continue;
      const q=(t*m.speed+m.phase)%(p.length+m.len*1.5),x=round(min(q,p.length)),px=p.x[x],py=p.y[x];
      let opacity=min(1,q/29,(p.length-q)/28);
      if(opacity<.01)continue;
      if(px<458&&py<289){
        opacity*=limit((abs(px-221)-max(5,(py-105)*.118))/14+limit((137-py)/14));
        for(const [sx,sy,r] of [[238,121,20],[280,237,21],[398,121,28],[273,84,12],[350,92,12],[274,171,7],[189,209,11]]){
          if(abs(px-sx)>r+19||abs(py-sy)>r+19)continue;
          opacity*=limit((hypot(px-sx,py-sy)-r)/16);
        }
      }
      if(opacity<.015)continue;
      const d=m.off+sin(t*.89+m.phase2)*1.18;
      c.strokeStyle=colors[m.color];
      const alpha=opacity*m.opacity*(cpu?.94:.63)*(.71+.29*sin(t*.84+m.phase2));
      for(let b=0;b<2;b++){
        const off=d+(b?1.2:0),span=m.len*(b?.65:1);
        c.globalAlpha=alpha*(b?.64:1);c.lineWidth=m.wide*(b?.46:1);
        c.beginPath();
        for(let j=0;j<=7;j++){
          const f=max(0,q-span*(1-j/7)),k=floor(f),s=f-k,l=min(p.length,k+1);
          const tx=mix(p.tx[k],p.tx[l],s),ty=mix(p.ty[k],p.ty[l],s);
          c.lineTo(mix(p.x[k],p.x[l],s)-ty*off,mix(p.y[k],p.y[l],s)+tx*off);
        }
        c.stroke();
      }
    }
    c.restore();
  }
  return {cubic,bezier,ease,over,entry,track,at,wet,courses,moon};
})();
