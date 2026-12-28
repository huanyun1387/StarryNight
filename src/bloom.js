/* 星夜 · 一星成画
   Coordinates belong to the resting panel, times are seconds after releasing
   the star. The same guide curves lay down the reveal and the shining tips.
   This is one field of arrival times, independent of frame rate and scale. */
const NocturneBloom=(()=>{
  'use strict';
  const {sin,cos,PI,floor,ceil,min,max,abs,round,hypot}=Math;
  const {track,at,over,bezier,courses}=NocturneMotion;
  const duration=3.22;
  const star=starryLandscape(1.6).stars[0];
  const X=127+.44*star[0],Y=54.5+.44*star[1];
  const entry=[X,Y,-1];
  const mix=(x,y,k)=>x+(y-x)*k;
  const clamp=k=>max(0,min(1,k));
  const smooth=x=>(x=clamp(x))*x*(3-2*x);
  const drift=bezier(.32,.057,.56,1),settle=bezier(.38,.006,.39,1);
  const sweep=bezier(.34,.007,.49,1);
  function pose(q){
    const t=q*duration;
    const move=over(drift,.0,1.94,t);
    const settleX=sin(PI*over(settle,1.29,3.218,t));
    const lift=sin(PI*over(drift,.36,3.19,t));
    const x=mix(450,X,move)-13*settleX;
    const y=mix(220,Y,move)+21*lift;
    const scale=1+.206*(1-over(settle,1.57,3.15,t))+.095*lift+.034*settleX;
    return {t,x,y,scale,angle:-.022*lift+.013*settleX};
  }
  const guides=[];
  const mark=(points,birth,arrival,radius,hue,weight=1,shine=1)=>{
    guides.push({path:points.tx?points:track(points),birth,arrival,radius,hue,weight,shine});
  };
  const ice='179,222,255',gold='255,221,133',cream='255,247,199',blue='95,170,250';
  // Up from the pearl, round the tip of the primary cloud and out to the
  // left. A second curl peels towards the moon, following its painted ridge.
  mark([[292,201],[306,199],[314,189],[327,171],[348,169],[356,156],[349,138],
    [334,135],[326,145],[331,156],[344,160],[352,150],[347,139],[329,127],
    [297,125],[268,140],[238,154],[213,153],[184,135],[151,128]],.59,1.88,16,cream,2.48);
  mark([[330,142],[343,157],[366,168],[398,155],[424,157],[444,164],
    [446,177],[440,184],[425,181],[428,174]],.85,1.65,13,ice,1.77);
  mark([[283,178],[260,158],[250,153],[221,147],[197,129],[177,122],[149,132]],.52,1.13,10,gold,1.42);
  mark([[292,225],[316,237],[342,234],[365,209],[395,197],[426,199],[441,182]],.86,1.58,19,ice,1.43);
  mark([[190,177],[170,163],[158,116],[170,91],[211,79],[231,81],[245,69]],.74,1.73,13,blue,1.86);
  mark([[277,220],[249,227],[223,216],[205,199],[202,155],[196,113]],.67,1.17,16,blue,.84,.44);
  mark([[206,178],[214,204],[225,237],[212,259],[215,291],[209,325],[194,359]],.94,1.91,20,ice,.91,.46);
  mark([[291,284],[339,255],[374,240],[427,229],[482,185],[509,180]],1.40,2.08,22,ice,1.77,.73);
  mark([[332,147],[346,129],[363,99],[391,86],[417,104],[439,94],[474,70],
    [499,77],[527,89],[538,113]],1.04,1.79,20,gold,1.91);
  mark([[353,155],[388,127],[435,148],[469,155],[503,151],[540,135],[561,114]],
    1.16,1.93,23,cream,1.34);
  mark([[473,148],[441,125],[430,96],[412,79],[371,68],[332,61],[296,62],[264,77]],1.33,1.98,17,ice,1.18,.81);
  mark([[129,239],[156,283],[188,307],[224,320],[313,326],[417,288],[507,291]],1.45,2.17,20,cream,1.74);
  // Long dry knife strokes. The top and bottom follow different clocks.
  mark(courses[0],1.57,2.55,18,ice,2.31);
  mark(courses[1],1.80,2.85,17,gold,1.85);
  mark(courses[2],2.24,2.69,10,blue,1.3,.75);
  mark(courses[7],1.94,2.64,7,cream,1.32);
  mark([[510,84],[562,94],[609,97],[691,114],[790,106],[859,89]],1.99,2.66,8,ice,1.26);
  mark([[546,140],[578,147],[655,142],[706,136],[803,127]],2.11,2.79,9,gold,1.15);
  mark([[424,180],[501,166],[577,160],[682,170],[744,173],[833,157]],2.07,2.76,8,ice,.92,.73);
  mark([[470,209],[512,211],[606,192],[709,194],[750,207],[820,205]],2.19,2.89,8,blue,1.3,.67);
  mark([[444,254],[491,242],[574,238],[682,241],[750,229],[813,238]],2.32,2.91,7,ice,1.1,.64);
  mark([[404,307],[537,267],[616,278],[702,286],[809,256]],2.19,2.82,11,gold,1.08,.65);
  mark([[332,342],[400,319],[557,331],[634,324],[755,301],[844,260]],2.02,2.86,15,cream,1.43,.73);
  const sparks=[
    [167.9,172,8,.97,1.52],[261.9,106.4,9.5,1.01,1.84],
    [233.5,79.1,5.9,1.19,1.82],[300.4,82.2,5.5,1.27,1.78],
    [367.7,102.46,7.2,1.31,1.87],[413,98.5,9.2,1.42,2.02],
    [473.72,92.78,5.4,1.66,2.09],[540.16,109.5,23.2,1.36,2.15]
  ];
  const W=900,H=440;
  let image,arrival;
  function atlas(){
    if(image)return image;
    const a=arrival=new Float32Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const dx=x-X,dy=y-Y;
      const d=Math.sqrt(dx*dx*(dx>0?.46:1.15)+dy*dy*(dy>0?1.16:1.01));
      const center=.157+.0108*d+max(0,dy-43)*.0027;
      const wing=2.18+max(0,x-462)*.00193+.035*sin(y*.092+x*.012);
      const under=1.75+.005*abs(x-279)+.0048*abs(y-277);
      a[y*W+x]=min(center,wing,under);
    }
    // Union of paint daubs in space-time. Varying pressure along each cubic
    // lets the narrow trail catch the front before its thicker shadow.
    function dab(x,y,t,r,lag){
      const fromX=max(0,floor(x-r)),toX=min(W-1,ceil(x+r));
      for(let j=max(0,floor(y-r));j<=min(H-1,y+r);j++){
        const dy=(j-y)**2;
        for(let i=fromX;i<=toX;i++){
          const d=(i-x)**2+dy;
          if(d>r*r)continue;
          const n=j*W+i;a[n]=min(a[n],t+lag*d/(r*r));
        }
      }
    }
    for(const {path,birth,arrival:end,radius} of guides){
      const steps=ceil(path.length/2.4);
      for(let i=0;i<=steps;i++){
        const u=i/steps,[x,y]=at(path,sweep(u));
        const r=radius*(1.06+.28*sin(u*8.73+birth*11)+.23*sin(u*19.73))+.7;
        dab(x,y,mix(birth,end,u)+.03,r*1.57,.27);
      }
    }
    for(const [x,y,r,s,e] of sparks){
      dab(x,y,s+.085,r*2.89+19,.61);
    }
    image=document.createElement('canvas');image.width=W;image.height=H;
    const c=image.getContext('2d'),pixels=c.createImageData(W,H);
    for(let i=0;i<a.length;i++){
      const x=i%W,y=floor(i/W);
      const angle=Math.atan2(y-Y,x-X);
      const wiggle=.041*sin(y*.143+x*.042)+.026*sin(y*.191-x*.033+1.34*sin(angle*8))+
        .041*cos(y*.068+x*.027+sin(y*.145))*sin(x*.023+y*.038);
      const v=clamp((a[i]+wiggle)/duration);
      a[i]=min(.934,v);
      const b=i*4;
      pixels.data[b]=round(a[i]*255);
      pixels.data[b+3]=255;
    }
    c.putImageData(pixels,0,0);return image;
  }
  const shader=`
    uniform sampler2D birthTime;
    float bloom(vec2 f,float progress,out float shine){
      vec2 paper=f/vec2(900.,440.);
      float first=texture(birthTime,paper).r;
      vec2 at=vec2(f.x*.0057,f.y*.016+.022*sin(f.x*.05));
      vec3 grain=texture(tooth,at).rgb-.5;
      float t=progress-first+.042*grain.r+.022*grain.g;
      shine=(1.-smoothstep(.001,.045,abs(t)))*smoothstep(.05,.24,progress)
        *(1.-smoothstep(.82,.994,progress));
      return mix(smoothstep(-.048,.076,t),1.,smoothstep(.925,.999,progress));
    }
  `;
  // The CPU path reads the same arrival field, one alpha sample per 2px.
  let mask,pen,pixels;
  function cover(c,q){
    if(q>=1)return;
    if(!mask){
      atlas();mask=document.createElement('canvas');mask.width=450;mask.height=220;
      pen=mask.getContext('2d');pixels=pen.createImageData(450,220);
    }
    for(let y=0;y<220;y++)for(let x=0;x<450;x++){
      pixels.data[(y*450+x)*4+3]=round(255*smooth((q-arrival[y*1800+x*2]+.048)/.124));
    }
    pen.putImageData(pixels,0,0);c.globalAlpha=1;
    c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0,W,H);
  }
  function bloomPose(q){
    const f=pose(q);
    return {...f,transform:'translate3d('+(f.x-X)+'px,'+(f.y-Y)+'px,0) rotate('+f.angle+'rad) scale('+f.scale+')'};
  }
  // Each head rides a curve at its own speed. Narrow strands peel off the
  // main knife edge and die away behind the illuminated tip.
  function draw(c,q,clock,effects){
    const {paintBall,orbit,glint,glow,ribbon}=effects;
    const {t,x,y,angle,scale}=pose(q);
    if(t<1.08){
      const w=sin(Math.PI*clamp(t/.96));
      const a=1-smooth((t-.176)/.547);
      // The last orb frame and the first unfolding frame have identical
      // radius, colour, phase and centre. The inner star can then take over.
      paintBall(c,x,y,clock+.87*smooth(t/.68),a,1+.077*w-.33*(1-a));
      orbit(c,x,y,23+11*w,3.79+t*6.89,2.62,w*.94,1.28);
      orbit(c,x,y,21+6*w,1.11+t*5.02,2.27,w*.75,.91);
      glow(c,x,y,43+23*w,.52*w);
    }
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.translate(-X,-Y);
    // Keep the warm star as the same point of light throughout the handoff.
    const heart=smooth((t-.23)/.42)*(1-smooth((t-1.83)/.99));
    if(heart>.002){
      glow(c,X,Y,31,heart*.76,gold);glow(c,X,Y,16.3,heart*.93,cream);
      orbit(c,X,Y,15.2,t*3.9,2.83,.77*heart,1.17);
      orbit(c,X,Y,19.1,t*4.2+3.74,1.77,.47*heart,.88);
      glint(c,X+2,Y-1,7.21,.68*heart,t*.37,true);
    }
    for(let i=0;i<guides.length;i++){
      const {path,birth,arrival,radius,hue,weight,shine}=guides[i];
      const u=(t-birth)/(arrival-birth);
      if(u<=0||u>1.24)continue;
      const h=sweep(u),span=min(.46,68/path.length);
      const a=shine*smooth(u/.18)*(1-smooth((u-.83)/.41));
      if(a<.003)continue;
      if(weight>=1.3){
        ribbon(c,path,h,span,a*.16,weight*5,blue,false);
        ribbon(c,path,h,span*.92,a*.24,weight*2.5,hue,false);
      }
      for(let j=0;j<3;j++){
        c.save();
        const off=(j-1)*min(4.8,radius*.19);
        c.translate(off*.66,off);
        ribbon(c,path,max(0,h-.023*j),span*(1+j*.13),a*(j===1?.94:.57),weight*(j===1?1.22:.56),j===0?ice:hue,false);
        c.restore();
      }
      const [cx,cy]=at(path,h);
      glow(c,cx,cy,12*weight,.58*a,hue);
      glint(c,cx,cy,3.28*weight,a,.44*t,true);
    }
    for(const [sx,sy,r,start,end] of sparks){
      const k=(t-start)/(end-start);
      if(k<=0||k>=1)continue;
      const u=sweep(k),a=sin(PI*k);
      const w=r>16?1.74:.96;
      orbit(c,sx,sy,r*(1.84-.61*u),u*6.91+2.78,2.6,a,w);
      orbit(c,sx,sy,r*(1.41-.33*u),u*6.09-.82,1.63,a*.68,w*.72);
      glow(c,sx,sy,r*2.57,.35*a,gold);
    }
    c.restore();
  }
  // Build the OS region from the same field, including the tips just
  // outside the still painting. Cache by phase, never by screen or scale.
  // The visible layer still renders at every compositor tick.
  let desktop,flyTo;
  function prepareDesktop(world,arc,w,cell,runs,send){
    atlas();
    const done=new Uint8Array(242);
    const ox=-54,oy=-78,step=6,cols=191,rows=110;
    const stamp=new Uint8Array(cols*rows);
    function footprint(i){
      const closing=i>120,position=(i%121)/120;
      const f=closing?NocturneGather.pose(position):pose(position);
      const q=closing?f.reveal:position,{x,y,t,scale,angle}=f;
      const c=cos(angle)/scale,s=sin(angle)/scale;
      const nx=cos(angle)*scale,ny=sin(angle)*scale;
      const dab=(u,v,r)=>{
        const a=round((u-ox)/step),b=round((v-oy)/step),d=ceil(r/step);
        const lo=max(0,a-d),hi=min(cols,a+d+1);
        if(hi<=lo)return;
        for(let j=max(0,b-d);j<=min(rows-1,b+d);j++)
          stamp.fill(1,j*cols+lo,j*cols+hi);
      };
      const tip=(u,v,r)=>dab(x+(u-X)*nx-(v-Y)*ny,y+(u-X)*ny+(v-Y)*nx,r*scale);
      stamp.fill(0);
      for(let row=0;row<rows;row++){
        const dy=row*step+oy-y;
        for(let col=0;col<cols;col++){
          const dx=col*step+ox-x;
          const px=round(X+c*dx+s*dy),py=round(Y+c*dy-s*dx);
          if(px>=0&&px<W&&py>=0&&py<H&&q>=arrival[py*W+px]-.066&&
            world[floor(py/cell)*w+floor(px/cell)])stamp[row*cols+col]=1;
        }
      }
      // A rounded margin protects the full fading halo. A square stamp
      // cut through the centre glow around 0.41s, before its alpha reached 0.
      const circle=(cx,cy,rad)=>{
        const midX=(cx-ox)/step,midY=(cy-oy)/step,R=rad/step+.8;
        for(let row=max(0,ceil(midY-R));row<=min(rows-1,floor(midY+R));row++){
          const half=Math.sqrt(max(0,R*R-(row-midY)**2));
          stamp.fill(1,row*cols+max(0,floor(midX-half)),row*cols+min(cols,ceil(midX+half)+1));
        }
      };
      if(closing){
        const u=f.u;
        if(u>.33&&u<.99){
          const radius=73-45*NocturneGather.turn(u);
          circle(x,y,max(62,radius+23));
        }
        if(u>.55)circle(x,y,44*f.r);
        NocturneGather.strands(u,(p,lo,hi)=>{
          const n=ceil((hi-lo)*p.path.length/7);
          for(let k=0;k<=n;k++)tip(...at(p.path,mix(lo,hi,k/max(1,n))),19);
          tip(...at(p.path,hi),31);
        });
        const rail=NocturneGather.rail(u);
        if(rail.opacity>.001){
          const cs=cos(rail.angle)*rail.scale,sn=sin(rail.angle)*rail.scale;
          for(let b=3;b<440;b+=5)for(let a=3;a<236;a+=5){
            if(arc[floor(b/cell)*w+floor(a/cell)])dab(rail.x+(a-147)*cs-(b-220)*sn,rail.y+(b-220)*cs+(a-147)*sn,5);
          }
        }
        if(u<.329)for(let b=99;b<=343;b+=23)for(let a=331;a<805;a+=22)dab(a,b,12);
        return runs(stamp,cols,rows,step,2,128+i,ox,oy);
      }
      if(t<1.14)circle(x,y,t<.99?49+25*sin(PI*clamp(t/.96)):43);
      for(const {path,birth,arrival:end,radius} of guides){
        const q=(t-birth)/(end-birth);
        if(q<-.08||q>1.29)continue;
        const h=sweep(q),first=max(0,h-min(.46,68/path.length)-.098);
        for(let j=0;j<=15;j++)tip(...at(path,mix(first,min(1,h+.11),j/15)),13+radius*.53);
        tip(...at(path,h),26);
      }
      for(const [x,y,r,start,end] of sparks)if(t>=start-.05&&t<=end+.05)tip(x,y,r*1.7+6);
      // The curved left navigation enters separately from the landscape.
      if(t>1.85){
        const k=1-over(NocturneMotion.ease.sail,0,.96,clamp((t-1.90)/.98));
        const a=.24435*k,n=1-.12*k,u=n*cos(a),v=n*sin(a);
        for(let y=6;y<440;y+=6)for(let x=0;x<236;x+=6){
          if(!arc[floor(y/cell)*w+floor(x/cell)])continue;
          dab(147+k*58+u*(x-147)-v*(y-220),220-k*18+v*(x-147)+u*(y-220),4);
        }
      }
      if(t>2.33){
        for(let y=127;y<=332;y+=26)for(let x=346;x<801;x+=24)dab(x,y,15);
      }
      return runs(stamp,cols,rows,step,2,128+i,ox,oy);
    }
    // Follow the lifted orb and its narrow wake, keeping the area between
    // its resting point and the painting available to the desktop.
    flyTo=(b,line,s,xy)=>{
      const z=b.width/900,r=1+.14*sin(PI*s);
      const data=[2,innerWidth,innerHeight,b.left+xy[0]*z,b.top+xy[1]*z,z*(r+.085)];
      const lo=max(0,s-.415),segments=min(12,ceil((s-lo)*line.length/27));
      if(s>.0003&&s<.9997){
        let last=xy;
        for(let i=1;i<=segments;i++){
          const current=at(line,mix(s,lo,i/segments)),margin=10+11*i/segments;
          data.push(b.left+z*(min(current[0],last[0])-margin),b.top+z*(min(current[1],last[1])-margin),
            b.left+z*(max(current[0],last[0])+margin),b.top+z*(max(current[1],last[1])+margin));
          last=current;
        }
      }
      send('shape:'+data.join(','));
    };
    desktop=(i,b)=>{
      if(!done[i]){send('outline:'+footprint(i));done[i]=1}
      send('shape:'+[128+i,innerWidth,innerHeight,b.left,b.top,b.width/900].join(','));
    };
  }
  function shape(q,stage,phase,closing=false){
    if(!desktop)return;
    const i=round(clamp(q)*120)+(closing?121:0);
    if(i===phase.lastFrame&&phase.width===innerWidth&&phase.height===innerHeight)return;
    phase.lastFrame=i;phase.width=innerWidth;phase.height=innerHeight;
    desktop(i,stage.getBoundingClientRect());
  }
  function flight(stage,phase){
    if(flyTo)flyTo(stage.getBoundingClientRect(),phase.line,phase.precursor,phase.entry);
  }
  return {duration,entry,atlas,shader,cover,pose:bloomPose,draw,prepareDesktop,shape,flight};
})();
