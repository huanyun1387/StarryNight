/* 星夜 · 归潮
   Two currents leave the wet edge, follow the ridges back to the first
   star and curl into the small rotating nebula. Local coordinates
   are carried by the very same projection as the landscape. */
const NocturneGather=(()=>{
  'use strict';
  const {sin,cos,PI,min,max,round}=Math;
  const {track,at,cubic,bezier,over}=NocturneMotion;
  const [X,Y]=NocturneBloom.entry;
  const entry=[X,Y,-2];
  const duration=1.78;
  const bend=bezier(.37,0,.58,.985),swing=bezier(.38,.004,.31,1);
  const returnHome=bezier(.42,.01,.38,1),pull=bezier(.38,.03,.43,.97);
  const clamp=x=>min(1,max(0,x));
  const soft=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const turn=u=>over(swing,.41,.905,u);
  function reveal(u){return 1-over(bend,.032,.937,u)}
  function pose(u){
    const h=over(returnHome,.24,.984,u),s=over(bend,.073,.859,u);
    const x=cubic(X,241,466,450,h),y=cubic(Y,271,124,220,h);
    const angle=-.088*sin(PI*s)+.575*over(swing,.404,.931,u);
    const scale=1-.476*s+.011*sin(PI*over(bend,0,.29,u));
    const light=over(swing,.595,.971,u);
    const r=.35+.65*light+.126*sin(PI*light);
    return {x,y,scale,angle,u,r,light,reveal:reveal(u),
      transform:'translate3d('+(x-X)+'px,'+(y-Y)+'px,0) rotate('+angle+'rad) scale('+scale+')'};
  }
  function rail(u){
    const a=over(bend,.068,.547,u);
    return {x:147+133*a,y:220-19*sin(PI*a),angle:.52*a,scale:1-.706*a,opacity:1-soft(.177,.483,u)};
  }
  const gold='255,206,83',ice='135,207,255',ivory='255,248,205';
  const paths=[];
  function filament(points,from,end,tone,weight,lag){
    paths.push({path:track(points),from,end,tone,weight,lag});
  }
  filament([[862,48],[803,66],[705,55],[605,53],[529,48],[431,69],[333,52],[263,63],
    [183,103],[151,185],[177,252],[253,278],[310,234],[284,186],[257,199],[X,Y]],.016,.781,ice,1.19,0);
  filament([[838,273],[768,342],[686,373],[588,381],[464,359],[361,376],[239,369],[185,319],
    [179,223],[221,152],[299,146],[328,200],[288,234],[263,214],[X,Y]],.055,.821,gold,1.24,2.1);
  filament([[538,93],[552,118],[526,129],[446,125],[379,161],[350,144],[311,121],
    [265,151],[255,185],[X,Y]],.207,.701,gold,.81,3.7);
  filament([[173,40],[117,86],[86,173],[101,275],[157,336],[239,348],[312,314],
    [330,248],[299,212],[X,Y]],.108,.755,ice,.79,1.57);
  function strands(u,visit){
    for(const p of paths){
      const t=(u-p.from)/(p.end-p.from);
      if(t<=0||t>=1)continue;
      const head=pull(t),span=min(.51,185/p.path.length);
      const tail=max(0,head-span*(1-soft(.72,1,t)));
      const alpha=soft(0,.19,t)*(1-soft(.791,1,t));
      if(alpha>.001)visit(p,tail,head,alpha,t);
    }
  }
  // The brush has varying pressure and a frayed, narrowing wake. Its
  // centreline is parameterized by length even at the final tight curl.
  function paint(c,u,tint,glow,glint){
    const left=new Float32Array(82);
    strands(u,({path,tone,weight,lag},tail,head,a,t)=>{
      if(head-tail<.001)return;
      const front=at(path,head),fade=1-soft(.53,1,t)*.65;
      function brush(offset,size,hue,opacity,phase){
        c.beginPath();
        for(let i=0;i<=40;i++){
          const s=i*.025,k=tail+s*(head-tail),d=k*path.length,j=min(path.length-1,Math.floor(d)),f=d-j;
          const x=path.x[j]+(path.x[j+1]-path.x[j])*f;
          const y=path.y[j]+(path.y[j+1]-path.y[j])*f;
          const dx=path.ty[j],dy=-path.tx[j];
          const wiggle=sin(k*39+phase+u*7)+.47*sin(k*113-phase-u*6);
          const turn=(offset+.21*size*wiggle)*sin(PI*(.17+.83*s))*fade;
          const w=(.16+.84*s**.72)*sin(PI*s)**.44*size*(.85+.18*wiggle)*weight*fade;
          c.lineTo(x+dx*(turn+w),y+dy*(turn+w));
          left[2*i]=x+dx*(turn-w);left[2*i+1]=y+dy*(turn-w);
        }
        for(let i=40;i>=0;i--)c.lineTo(left[2*i],left[2*i+1]);
        c.closePath();c.fillStyle=tint(hue,a*opacity);c.fill();
      }
      brush(0,11.3,tone,.125,lag);brush(-.7,5.8,tone,.34,lag*.44);
      brush(0,2.47,tone,.95,lag);brush(.48,1.09,ivory,.99,lag+.54);
      brush(4.7,.78,tone,.94,lag+2);brush(-5.13,.46,ivory,.94,lag+.87);
      brush(-9.48,.44,tone,.58,lag+1.4);
      glow(c,front[0],front[1],21.5*weight,.67*a,tone);
      glint(c,front[0],front[1],6.85*weight,.96*a,lag+u*2.81,true);
    });
  }
  function draw(c,f,clock,fx){
    const {u,x,y,angle,scale,light,r}=f;
    const {paintBall,orbit,glow,glint,color}=fx;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.translate(-X,-Y);
    paint(c,u,color,glow,glint);c.restore();
    const pulse=soft(.364,.707,u)*(1-soft(.723,.982,u));
    if(pulse>.001){
      const d=turn(u),rad=73-45*d;
      glow(c,x,y,48+14*pulse,.66*pulse,ivory);
      orbit(c,x,y,rad,2.18+d*5.28,2.66,pulse,1.58);
      orbit(c,x,y,rad*.94,.31+d*5.71,2.26,pulse*.82,1.16);
      glint(c,x,y,11.3,pulse,.37+u,true);
    }
    if(light>0)paintBall(c,x,y,clock-2.65*(1-light),soft(.578,.817,u),r);
  }
  return {entry,duration,reveal,pose,rail,strands,draw,turn};
})();
