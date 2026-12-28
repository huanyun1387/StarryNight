/* 星夜 · 画室。全部曲线使用 900 × 440 的画布坐标。
   这个函数也可以在离屏 Worker 中独立运行，所有笔触都从数学路径生成。 */
function paintNight(scale, deliver, surface, mode) {
  'use strict';
  const W=900, H=440, TAU=2*Math.PI;
  const {sin,cos,sqrt,abs,min,max,round,exp,pow,hypot}=Math;
  let seed=0x52ab13c7, ctx, cv;
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const range=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)];
  const signed=()=>rand()+rand()-1, mix=(a,b,t)=>a+(b-a)*t;
  const clamp=(a,lo=0,hi=1)=>min(hi,max(lo,a));
  function begin(w=W,h=H) {
    cv=surface(round(w*scale),round(h*scale));
    ctx=cv.getContext('2d',{willReadFrequently:true});
    ctx.scale(scale,scale);
    ctx.lineJoin=ctx.lineCap='round';
  }
  function emit(name) {deliver(name,cv)}
  const palette=s=>s.split(' ').map(c=>'#'+c);
  const deep=palette('030e2d 081435 112751 142e58 162f61 1c3975 204782 060d2a 122349');
  const marine=palette('051638 102857 132c5e 0d3574 20488e 285fa1 296dbc 458bd8 7db8ec 387fca 143363 0b2253');
  const ocean=palette('112759 164180 21509c 23539d 2c69aa 397ac1 508bc8 5094c5 6ba4dc 95badc 81cedb 365c9a 1f4478');
  const light=palette('174680 2764b4 4488cc 6da2da 88c5ec add9ef 6dbcd7 c9def1 5e8ed4 94bfdf 5670ae');
  const gold=palette('8e4e11 b8671e df8723 f2ab2d e9bb4a ffde67 f9d540 fff891 fff7c5 fffbdc f7ca42');
  const yellow=palette('ffcc36 ffd744 ffed51 ffffae fff59d fffed9 fff7b3 ffee5b ffb122 f8c340 ffff85');
  const pearl=palette('fff8b1 ffe887 d2942b e1b357 ffdf76 fcfad1 dba345');
  const shadow=palette('01091b 010817 071226 0a1630 0e1d36 0e1c3c 061532 020b25');
  function stops(g,cols) {
    cols.forEach((col,i)=>Array.isArray(col)?g.addColorStop(...col):g.addColorStop(i/(cols.length-1),col));
    return g;
  }
  const fade=(x,y,x2,y2,cols)=>stops(ctx.createLinearGradient(x,y,x2,y2),cols);
  function fill(d,c,a=1) {
    ctx.globalAlpha=a;ctx.fillStyle=c;
    ctx.fill(typeof d==='string'?new Path2D(d):d);
  }
  function oval(x,y,w,h,c,a=1,turn=0) {
    ctx.globalAlpha=a;ctx.fillStyle=c;
    ctx.beginPath();ctx.ellipse(x,y,w,h,turn,0,TAU);ctx.fill();
  }
  function glow(x,y,r,col,a=1) {
    const g=stops(ctx.createRadialGradient(x,y,0,x,y,r),[col,[.35,col+'84'],[.66,col+'28'],col+'00']);
    oval(x,y,r,r,g,a);
  }
  function line(x,y,x2,y2,w,c,a=1) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.lineWidth=w;
    ctx.strokeStyle=c;ctx.globalAlpha=a;ctx.stroke();
  }

  // A centripetal-looking path with a separate width channel, then a table
  // of samples one paint unit apart. The normal gives each bristle its own path.
  function spline(points) {
    const nodes=[], n=points.length;
    let len=0, prev=null;
    const interp=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)));
    for(let i=0;i<n-1;i++){
      const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(n-1,i+2)];
      const steps=max(6,Math.ceil(hypot(c[0]-b[0],c[1]-b[1])*1.3));
      for(let j=0;j<=steps;j++) {
        if(i && j===0) continue;
        const t=j/steps,x=interp(a[0],b[0],c[0],d[0],t),y=interp(a[1],b[1],c[1],d[1],t);
        const w=max(.001,interp(a[2]??1,b[2]??1,c[2]??1,d[2]??1,t));
        if(prev) len+=hypot(x-prev.x,y-prev.y);
        nodes.push(prev={x,y,w,len});
      }
    }
    const samples=[];
    for(let i=0,k=0;i<=len;i++) {
      while(k<nodes.length-1 && nodes[k].len<i) k++;
      const p=nodes[k],a=nodes[max(0,k-3)],b=nodes[min(k+3,nodes.length-1)];
      const dx=b.x-a.x,dy=b.y-a.y,q=1/(hypot(dx,dy)||1);
      samples.push({x:p.x,y:p.y,w:p.w,nx:dy*q,ny:-dx*q});
    }
    return samples;
  }
  // A single loaded knife mark. Two irregular edges, a ridge of light paint
  // and traces of separated hairs prevent neighbouring strokes from merging.
  const xs=[],ys=[],wx=[],wy=[];
  function stroke(s,i,j,off,breadth,color,alpha,wobble=1,relief=0) {
    if(i<0 && s[0].w<1) i=min(-i*.31,16);
    if(j>=s.length && s[s.length-1].w<1) j=s.length-min((j-s.length)*.29,17);
    i=clamp(round(i),0,s.length-1);j=clamp(round(j),0,s.length-1);
    if(j<=i) return;
    const len=j-i, step=clamp(round(len/9),1,5);
    const phase=rand()*TAU,turn=signed()*.105, speed=range(.11,.24);
    let count=0;
    ctx.beginPath();
    for(let k=i;;k=min(k+step,j)) {
      const p=s[k], t=(k-i)/len;
      const q=sin(t*Math.PI);
      const drift=wobble*(sin(k*speed+phase)*.33+sin(k*.048-phase)*.7+signed()*.33);
      const offset=(off+turn*(t-.5))*p.w+drift;
      const x=p.x+p.nx*offset,y=p.y+p.ny*offset;
      const w=breadth*(.048+sqrt(q)*(.43+signed()*.16))*min(1,p.w*.65+.16);
      const dx=p.nx*w,dy=p.ny*w;
      if(!count)ctx.moveTo(x+dx,y+dy);else ctx.lineTo(x+dx,y+dy);
      xs[count]=x;ys[count]=y;wx[count]=dx;wy[count]=dy;
      count++;
      if(k===j)break;
    }
    for(let k=count-1;k>=0;k--)ctx.lineTo(xs[k]-wx[k],ys[k]-wy[k]);
    ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;ctx.fill();
    if(relief && breadth>.74) {
      for(let m=0;m<relief;m++) {
        const q=m===0?.7:range(-1.15,1.15);
        ctx.beginPath();
        for(let k=0;k<count;k++) {
          const jitter=q+signed()*.19;
          ctx.lineTo(xs[k]+wx[k]*jitter,ys[k]+wy[k]*jitter);
        }
        ctx.lineWidth=range(.21,.55);
        ctx.globalAlpha=alpha*range(.13,.44);
        ctx.strokeStyle=m===0?'#d9edff':m===1?'#0a1128':color;
        ctx.stroke();
      }
    }
  }
  function band(points,colors,options={}) {
    const s=Array.isArray(points[0])?spline(points):points;
    const L=s.length-1;
    const {amount=1,opacity=1,rough=.85,body=1,span=1,accent=false,offset=0,foil=false}=options;
    let avg=0;
    for(let k=0;k<L;k+=4)avg+=s[k].w;avg=avg*4/L;
    if(body) {
      const p=new Path2D();
      for(const a of s)p.lineTo(a.x+a.w*a.nx*body,a.y+a.w*a.ny*body);
      for(let k=L;k>=0;k--){const a=s[k];p.lineTo(a.x-a.w*a.nx*body,a.y-a.w*a.ny*body)}
      fill(p,colors[round(colors.length*.35)],opacity*.72);
    }
    // Long, loaded strokes first. Thin strokes pull colour over their neighbours.
    for(let pass=0;pass<3;pass++){
      const count=Math.ceil(amount*L*max(2,avg)*[.0058,.024,.04][pass]/span);
      for(let m=0;m<count;m++) {
        const l=range(.45,1.85)*[70,18,12][pass]*span;
        const i=range(-l*.78,L-l*.15), j=i+l;
        const q=offset+range(-1.06,1.06)+(pass===2?.075*signed():0);
        const w=[min(6,avg*.93),min(2.85,avg*.47),min(.91,avg*.3)][pass]*range(.46,1.4);
        const a=opacity*range(.44,1)*[.72,.88,.82][pass];
        const color=typeof accent==='function'?accent(q,(i+l/2)/L,pass):pick(colors);
        stroke(s,i,j,q,w,color,a,rough*(pass===0?.84:1),pass===1?1:0);
      }
    }
    if(foil) gild(s,...foil);
    if(avg>3.5 && opacity>.6)scumble(s,colors,.42,opacity*.43,.76);
    return s;
  }
  function gild(s,off=0,strength=1,weight=1,segments=[]) {
    const L=s.length-1;
    if(!segments.length) segments=[[.05,.31],[.45,.67],[.73,.91]];
    for(const [a,b] of segments){
      const v=off+signed()*.2;
      stroke(s,L*a,L*b,v,2.15*weight,'#d69b34',.91*strength,.24);
      stroke(s,L*a,L*b,v+.045,1.06*weight,'#fff3a5',.95*strength,.14);
      for(let i=0;i<(b-a)*L*.24;i++){
        const x=range(a,b)*L;
        stroke(s,x,x+range(2,14),v+signed()*.18,range(.28,1.65)*weight,pick(pearl),range(.52,1)*strength,.48);
      }
    }
  }
  function fleck(x,y,length,angle,w,color,a) {
    const dx=cos(angle)*length*.5,dy=sin(angle)*length*.5;
    line(x-dx,y-dy,x+dx,y+dy,w,color,a);
  }


  const top=[[117,176,.3],[145,132,9],[174,100,11],[210,79,13],[262,62,14],[305,50,14],[346,55,16],[406,70,16],[470,63,17],[529,49,17],[574,47,16],[643,57,12],[702,57,11],[766,68,13],[813,68,10],[866,43,.2]];
  const bottom=[[167,392,.1],[203,372,10],[263,375,14],[330,379,13],[370,374,14],[413,360,14],[456,358,14],[519,372,15],[600,382,16],[657,378,13],[722,360,13],[778,337,12],[813,306,11],[844,266,9],[883,235,.2]];
  const skyOutline='M125 166 Q153 104 201 83 C249 56 284 35 344 54 Q399 80 474 59 Q542 32 619 54 L699 57 C754 61 783 88 851 49 Q841 63 810 105 Q839 97 872 67 Q838 107 822 154 L854 135 Q830 161 824 190 L862 165 Q819 209 814 251 L861 222 C806 322 780 356 637 381 Q557 387 487 365 Q430 345 370 375 Q300 385 208 372 Q194 351 198 330 C174 314 158 317 177 269 C206 211 142 225 151 181 Q162 166 125 166 Z';
  function orbit(x,y,r,minR,maxR,cols,n,{a=1,minArc=.11,maxArc=1.56,minW=.45,maxW=2,jitter=.1,squash=1,from=0,to=TAU}={}) {
    for(let j=0;j<n;j++) {
      const u=range(from,to),v=range(minArc,maxArc),
        b=range(minR,maxR)*r,t=range(-jitter,jitter)*r,
        m=x+signed()*r*jitter,h=y+signed()*r*jitter;
      const w=range(minW,maxW),nm=round(v*6)+3;
      ctx.beginPath();
      for(let k=0;k<=nm;k++){
        const f=k/nm, angle=u+v*f,rad=b+t*f+signed()*.46;
        ctx.lineTo(m+rad*cos(angle),h+rad*sin(angle)*squash);
      }
      ctx.lineWidth=w;ctx.strokeStyle=pick(cols);ctx.globalAlpha=a*range(.37,.99);ctx.stroke();
    }
  }
  function halo(x,y,r,moon=false) {
    const k=r/15;
    glow(x,y,r*3.3,'#75b0ff',.46);
    orbit(x,y,r,1.15,2.27,marine,round(k*128),{a:.64,jitter:.17,minW:.54,maxW:2.9});
    orbit(x,y,r,.95,1.77,ocean,round(k*68),{a:.84,minW:.39,maxW:2.67});
    orbit(x,y,r,1,1.57,light,round(k*23),{a:.94,minW:.36,maxW:1.57});
    if(!moon)glow(x,y,r*2.15,'#f9ad32',.52);
    orbit(x,y,r,.98,1.59,gold,round(k*25),{a:.94,maxW:1.6,minArc:.12,maxArc:.97});
    orbit(x,y,r,.9,1.23,deep,round(k*22),{a:.87,maxW:1.41,minArc:.39,maxArc:1.6});
  }
  function sun(x,y,r) {
    halo(x,y,r);
    oval(x,y,r,r*1.025,'#efac26');
    glow(x,y,r*1.74,'#ffec4d',.87);
    orbit(x,y,r,.15,1,gold,round(r*4.5),{a:.91,minW:.67,maxW:2.7,maxArc:1.97,jitter:.18});
    oval(x,y,r*.76,r*.81,'#ffe459');
    orbit(x,y,r,.05,.89,yellow,round(r*4.63),{a:1,minW:.68,maxW:3.03,jitter:.19});
    for(let i=0;i<r*3.9;i++) {
      const u=rand()*TAU,d=rand()*r;
      fleck(x+d*cos(u),y+d*sin(u),range(.44,3.03),u+2.2,range(.3,1.76),pick(yellow),range(.46,1));
    }
    glow(x-r*.1,y-r*.06,r*1.16,'#ffffcf',.92);
    orbit(x,y,r,.41,.95,yellow,round(r*.96),{a:.91,maxW:1.4,minW:.31});
  }
  function lunar() {
    const x=398,y=121,r=22.1;
    halo(x,y,r,true);
    glow(x,y,51,'#eca333',.42);
    oval(x,y,22.6,23.1,'#ffcc35');
    orbit(x,y,r,.68,1.06,gold,115,{minW:.73,maxW:2.96,maxArc:1.76});
    orbit(x,y,r,.53,.97,yellow,62,{minW:.56,maxW:2.26,from:.79,to:3.89});
    oval(405,114,20.4,20.83,'#12244b');
    orbit(405,114,20,0,.94,deep,93,{a:.38,minW:.88,maxW:2.44,jitter:.073});
    glow(411,111,25,'#342646',.52);
    orbit(405,114,20,.95,1.06,yellow,19,{from:.91,to:3.61,minArc:.24,maxArc:.95,a:.91,maxW:1.39});
    glow(390,134,25,'#ffc736',.31);
    for(let i=0;i<49;i++) {
      const t=range(1.1,4.2),b=range(15.2,23);
      const X=x+b*cos(t),Y=y+b*sin(t);
      if(hypot(X-405,Y-114)>22)
        fleck(X,Y,range(.49,3.5),t+1.15,range(.34,1.99),pick(yellow),range(.64,.95));
    }
  }
  function cypresses(landscape=false){
    const greens=palette('020912 05121d 020d1a 050f1e 071c2b 061827 0b2233 081129 131b25 171a20');
    const tints=palette('594328 354e60 24324b 29455b 162a34 212632 183963 204459 1d2c3f');
    const foliage=greens.concat(greens,tints);
    // Slender interleaving flames, with stray impasto extending beyond the silhouette.
    const branches=[
      [[143,341,.1],[176,312,12],[189,277,8],[196,250,3],[192,228,.03]],
      [[149,328,.1],[172,286,8],[189,261,9],[202,224,7],[195,173,.08]],
      [[267,368,8],[276,333,17],[266,312,10],[284,280,.05]],
      [[275,354,17],[283,326,11],[300,304,5],[306,288,.04]],
      [[244,360,28],[259,310,20],[243,277,13],[249,236,5],[255,212,.1]],
      [[219,365,28],[220,327,31],[211,273,14],[216,242,12],[208,206,9],[197,194,4],[194,170,.1]],
      [[174,369,.05],[194,327,10],[193,302,12],[201,263,9],[198,238,.06]],
      [[224,356,26],[236,308,22],[227,274,17],[224,239,19],[229,215,14],[228,189,8],[217,166,7],[211,138,2.8],[213,104,.12]],
      [[221,372,16],[208,340,21],[212,307,13],[212,253,7],[200,231,.1]],
      [[247,365,17],[248,337,19],[240,298,12],[231,285,9],[234,255,5],[243,220,.2]]
    ];
    fill('M182 369 Q205 321 198 296 Q212 274 203 223 L212 230 L215 152 L228 199 Q229 249 247 264 Q241 288 259 301 L281 350 L280 367 Z','#07101c');
    for(let i=0;i<branches.length;i++){
      const s=band(branches[i],foliage,{opacity:.98,amount:1.24,body:.96,rough:1.5,span:.86});
      for(let k=0;k<s.length*.22;k++) {
        const p=range(0,.95)*s.length;
        const z=range(-1.21,1.24);
        stroke(s,p,p+range(3,24),z,range(.22,1.63),pick(tints),.82,1.47);
      }
      if(i===7) {
        gild(s,.48,.88,.84,[[.31,.39],[.49,.54],[.72,.78],[.82,.9]]);
        gild(s,-.74,.87,.88,[[.57,.61],[.74,.82],[.94,.99]]);
      }
      if(i===9)gild(s,.45,.95,.95,[[.27,.55],[.59,.64],[.84,.91]]);
      scumble(s,ocean,1.1,.82,.64);
      if(i===6)gild(s,.47,.96,.5,[[.44,.48],[.78,.93]]);
    }
    for(let k=0;k<580;k++) {
      const x=range(184,293),y=range(291,373);
      if(y<abs(x-225)*1.04+281+signed()*25) continue;
      fleck(x,y,range(1,10),Math.PI*.52+signed()*.61,range(.33,1.92),pick(rand()<.04?pearl:foliage),range(.26,.97));
    }
    if(!landscape)band([[174,149,.1],[190,156,2],[208,158,2.8],[224,155,2.05],[250,143,.1]],ocean,{opacity:.77,foil:[.36,.78,.55],rough:.43,amount:.61});
  }
  // Dry pigment: clusters split as pressure is released at the end of a stroke.
  function scumble(path,pal,density=1,strength=1,spread=1) {
    const saved=seed;
    const p=Array.isArray(path[0])?spline(path):path;
    const len=p.length-1;
    for(let n=0;n<len*.29*density;n++){
      const start=range(-32,len-1), travel=range(4,86),off=range(-1.47,1.47)*spread;
      const width=range(.14,1.26), color=pick(pal), theta=rand()*TAU;
      const ribbon=(rand()-.5)*6.2;
      for(let j=0;j<4;j++){
        const shift=signed()*2.55, end=min(len-(n*2+j)%12,start+travel*range(.55,1.45));
        const x0=round(max((n+j)%9,start+signed()*9));
        if(x0>end-2)continue;
        ctx.beginPath();
        for(let i=x0;i<=end;i+=2) {
          const f=p[i], q=(i-x0)/(end-x0), d=(off*f.w+shift+ribbon*(q-.5)+sin(i*.086+theta)+.45*sin(i*.23+theta)+signed()*.74);
          ctx.lineTo(f.x+f.nx*d,f.y+f.ny*d);
        }
        ctx.strokeStyle=j>1?color:pick(pal);ctx.globalAlpha=range(.16,.65)*strength;
        ctx.lineWidth=width*range(.41,1.13);ctx.stroke();
      }
    }
    seed=saved;
  }
  function whisk(x,y,X,Y,w,pal,strength,amount=1) {
    const saved=seed;
    for(let n=0;n<82*amount;n++) {
      const l=range(.54,1.12),a=signed()*w,dx=(X-x)*l,dy=(Y-y)*l;
      const start=range(-.25,.58),turn=range(-.68,.68)*w;
      const U=x+dx*start+a*.68,V=y+dy*start+a;
      const E=x+dx+signed()*.84*w,F=y+dy+a*.72;
      ctx.beginPath();ctx.moveTo(U,V);
      ctx.quadraticCurveTo((U+E)*.5+turn*.5,(V+F)*.5+turn,E,F);
      ctx.strokeStyle=pick(pal);
      ctx.lineWidth=range(.28,1.87);ctx.globalAlpha=range(.11,.55)*strength;ctx.stroke();
    }
    seed=saved;
  }
  function brokenEdges(){
    // Where the canvas is exposed, let just a few hairs extend into the air.
    whisk(198,169,123,218,16,marine,.78,1.58);
    whisk(224,172,135,143,24,marine,.74);
    whisk(206,192,142,263,19,marine,.79,1.76);
    whisk(204,232,143,303,16,marine,.83,1.89);
    whisk(226,270,153,340,19,deep,.91,2.15);
    whisk(218,325,177,397,18,shadow,.82,1.34);
    whisk(297,265,415,239,11,ocean,.57,1.6);
    whisk(287,262,422,207,13,marine,.59);
    whisk(390,231,443,200,12,marine,.52);
    whisk(202,86,106,176,16,marine,.93);
    whisk(202,264,126,342,12,deep,.88);
    whisk(761,159,873,76,14,marine,.62);
    whisk(757,193,864,111,14,marine,.71);
    whisk(788,240,874,168,13,marine,.71);
    whisk(759,339,870,227,15,marine,.66);
    whisk(775,278,867,196,17,marine,.71);
    whisk(725,72,850,43,9,ocean,.67);
    whisk(752,85,874,64,8,marine,.84);
  }
  function liftedBrush(){
    // At the end of a sweep the load is nearly gone. The last dozen
    // filaments describe the gesture more clearly than a filled triangle.
    const arcs=[
      [[662,59,1],[730,62,7],[773,58,7],[806,38,5],[817,17,.1]],
      [[700,54,.1],[763,69,6],[814,60,7],[859,27,.1]],
      [[749,71,1],[792,75,4],[831,66,6],[872,42,.1]],
      [[778,138,.2],[812,122,4],[836,97,5],[865,79,3],[889,77,.1]],
      [[788,208,.4],[826,175,6],[852,151,3.6],[875,142,.1]],
      [[785,263,.1],[816,230,5],[849,192,5.8],[880,181,.1]],
      [[793,313,.1],[824,283,6.2],[851,249,4.4],[881,230,.1]],
      [[178,140,.1],[171,155,6],[136,179,4],[117,204,.1]],
      [[210,196,1],[183,211,9],[152,230,7],[127,260,.1]],
      [[239,272,.1],[205,288,9],[157,327,10],[132,355,.2]],
      [[253,351,.1],[209,365,10],[168,395,7],[162,404,.06]]
    ];
    arcs.forEach((path,i)=>{
      const p=spline(path),n=p.length-1;
      for(let j=0;j<37;j++){
        const offset=range(-1.4,1.4);
        const col=i>8?pick(deep):pick(rand()>.39?marine:ocean);
        const reach=range(.7,1);
        stroke(p,n*range(.01,.67),n*reach,offset,range(.25,1.13),col,range(.35,.87),.67);
      }
      if(i<7)stroke(p,n*.23,n*.995,range(-.2,.37),.78,pick(light),.66,.12);
    });
  }
  function trim(){
    // The leeward edge splits into distinct dry brush tips.
    const wisps=[
      [[655,135,.2],[753,134,4],[797,120,8],[838,88,7],[883,66,.06]],
      [[756,182,.08],[793,163,7],[823,128,11],[849,87,7],[880,61,.05]],
      [[766,223,.1],[810,184,6],[829,160,7],[849,145,5.7],[875,130,.06]],
      [[764,295,.2],[796,267,7],[813,223,10],[847,186,7],[879,165,.1]],
      [[716,365,.1],[782,329,8],[805,302,15],[850,222,8],[882,203,.05]],
      [[395,398,.04],[448,379,5],[507,375,8],[558,386,6],[614,387,.2]],
      [[613,355,.2],[706,348,6],[775,324,7],[815,290,1]],
      [[659,59,.1],[719,56,5],[766,60,7],[806,45,4],[833,19,.1]],
      [[720,59,.1],[767,56,4],[805,56,6],[837,48,5],[865,26,.1]],
      [[685,59,.2],[739,53,3.7],[778,39,2],[807,17,.02]]
    ];
    wisps.forEach((p,i)=>{
      const s=band(p,marine,{opacity:i>5?.67:.89,amount:i>6?1.02:1.26,rough:.91,body:i>5?.25:.72});
      scumble(s,marine,.71,.69,1.13);
      if([1,3,4,5].includes(i))gild(s,.05,.89,.78,[[.26,.46],[.54,.74]]);
    });
    const accent=(q,t,pass)=>pick(abs(q)<.32?(pass===2?light:ocean):abs(q)<.73?marine:deep);
    const topRim=band(top,marine,{amount:1.68,span:1.22,opacity:1,rough:.92,accent});
    const bottomRim=band(bottom,marine,{amount:1.77,span:1.2,opacity:1,rough:1.24,accent});
    gild(topRim,-.081,.88,1.07,[[.086,.19],[.23,.29],[.34,.44],[.46,.63],[.75,.85],[.9,.968]]);
    gild(bottomRim,.09,.95,1.1,[[.062,.09],[.163,.21],[.24,.4],[.43,.52],[.56,.76],[.775,.85],[.927,.97]]);
    for(const s of [topRim,bottomRim]) {
      scumble(s,marine,1.32,.66,1.06);
      scumble(s,ocean,.73,.47,.52);
      for(let j=0;j<155;j++){
        const p=range(.01,.95)*s.length;
        stroke(s,p,p+range(2,48),range(-1.3,1.37),range(.29,.96),pick(ocean),range(.49,.95),.65,rand()>.77?1:0);
      }
    }
    for(let i=0;i<182;i++) {
      const x=range(158,871), u=x>730;
      const y=rand()>.5?(u?range(332,376):range(376,409)):range(31,87);
      fleck(x,y,range(.31,3.55),range(-.8,.2),range(.22,1.2),pick(rand()>.7?pearl:ocean),range(.17,.82));
    }
  }


  function rail() {
    const outer=[[216,29,.2],[160,37,8.5],[115,57,8],[80,94,7.1],[56,142,8.2],[43,209,8],[48,272,8],[68,327,7],[95,366,8],[135,393,9.4],[178,405,9.5],[218,406,.15]];
    const inner=[[217,29,.04],[172,54,5.5],[140,89,6.2],[118,137,7.3],[108,178,7],[107,234,7.7],[116,285,7.2],[139,337,7.8],[169,374,7.8],[218,406,.25]];
    const mid=[[213,30,.04],[151,53,9],[108,91,18],[87,135,23],[76,180,25],[73,224,24.5],[77,267,25],[90,311,24],[110,352,20],[149,384,13],[213,406,.18]];
    const contour='M217 29 C91 25 41 108 41 226 C41 343 114 420 218 406 Q97 341 108 190 Q121 65 217 29Z';
    fill(contour,fade(89,37,107,395,['#325c9d','#102456','#031236','#061639','#183361','#3b69a2']));
    band(mid,deep,{rough:.68,opacity:.91,amount:1.17,span:1.55});
    const navAccent=(q,t,n)=>pick(abs(q)<.27?(n===2?light:ocean):marine);
    const o=band(outer,marine,{amount:1.65,span:1.18,accent:navAccent,rough:.68});
    const b=band(inner,marine,{amount:1.55,span:1.22,accent:navAccent,rough:.78});
    gild(o,.1,.98,1.28,[[.01,.112],[.265,.34],[.46,.52],[.71,.735],[.87,.965]]);
    gild(b,-.14,.96,1.06,[[.01,.12],[.28,.34],[.405,.46],[.644,.7],[.742,.79],[.9,.975]]);
    // Scrollwork (painted, not typeset).
    const curls=[
      [[193,36,.05],[164,45,3.4],[148,57,4],[149,68,4.7],[157,71,4],[164,66,2.7],[162,59,2],[156,59,.14]],
      [[149,60,.12],[129,77,1.4],[114,110,3.5],[105,120,3.3],[79,126,2.8],[68,143,3.1],[72,156,3.1],[82,157,2.3],[87,150,1.3],[84,146,.1]],
      [[64,143,.06],[61,165,2],[66,193,2.6],[79,201,2],[91,196,.08]],
      [[119,135,.16],[103,168,3.9],[100,201,3],[101,231,4.6],[97,243,4.5],[86,247,3.3],[81,241,3.8],[85,236,2.1],[90,239,.1]],
      [[44,227,.1],[57,240,2.4],[65,251,2],[74,292,3.6],[92,306,3.3],[111,316,2.4],[124,332,.18]],
      [[142,379,.13],[117,366,2.8],[106,351,3.1],[108,339,3.3],[101,329,4.3],[92,330,3.5],[89,337,2.25],[94,340,1.43],[97,336,.1]],
      [[79,325,.1],[91,354,2.2],[103,368,3.4],[131,376,3.8],[168,392,3.1],[209,405,.04]]
    ];
    curls.forEach((p,i)=>{
      const s=band(p,ocean,{amount:1.19,rough:.47,opacity:.89});
      scumble(s,ocean,1.1,.82,.64);
      if(i===6)gild(s,.11,1,1.31,[[.04,.35],[.39,.88]]);
      if(!i)gild(s,.07,.96,1.38,[[.05,.38]]);
    });
    for(const [x,y] of [[157,60],[108,167],[85,239],[91,334],[123,365],[50,253],[67,114]]){
      glow(x,y,7.4,'#ffce5c',.41);oval(x,y,1.23,1.53,'#ffea93');
      fleck(x,y,5,-1.15,.75,'#fff7c3',.94);
    }
  }
  // Fine canvas tooth and relief: nearby pigment ridges receive raking light.
  // Only the brushwork produced by the routines above is involved in this pass.
  function impasto(power=1,edge=false) {
    const w=cv.width,h=cv.height,src=ctx.getImageData(0,0,w,h);
    const d=src.data, baseline=new Uint8ClampedArray(d), grey=new Float32Array(w*h);
    for(let k=0,i=0;k<d.length;k+=4,i++){
      if(d[k+3]===0)continue;
      grey[i]=(.24*d[k]+.55*d[k+1]+.21*d[k+2]);
    }
    const weave=new Float32Array(512);
    // Vary pressure along each edge with correlated noise. In the gaps
    // there is no hidden rectangular base, just the alpha of the dry pigment.
    const limits=[[0,109,176,707,798],[45,128,185,779,862],[69,126,170,805,881],[105,126,185,807,888],[151,102,158,796,880],[177,112,165,803,879],[202,114,174,782,877],[231,129,176,790,879],[271,117,177,777,853],[315,98,188,771,854],[348,126,197,780,859],[376,145,214,770,869],[410,157,224,770,870],[440,150,202,770,872]];
    let m=1;
    for(let i=0;i<weave.length;i++)weave[i]=sin(i*2.41)*.78+signed()*2;
    for(let j=1;j<h-1;j++){
      const grain=weave[j%512];
      const Y=j/scale;
      if(edge)while(m<limits.length-1&&Y>limits[m][0])m++;
      const lo=limits[m-1],hi=limits[m],f=(Y-lo[0])/(hi[0]-lo[0]);
      const left=mix(lo[1],hi[1],f),body=mix(lo[2],hi[2],f);
      const inside=mix(lo[3],hi[3],f),right=mix(lo[4],hi[4],f);
      for(let i=1;i<w-1;i++){
        const p=j*w+i,k=p*4;
        if(d[k+3]<5)continue;
        const ox=round((weave[(j>>1)%512]*.27+(weave[(i>>3)%512]+weave[(j>>3)%512])*.24+signed()*.77)*scale*.61);
        const oy=round((weave[(i>>1)%512]*.25+(weave[(i>>3)%512]-weave[(j>>3)%512])*.23+signed()*.67)*scale*.61);
        const index=(p+oy*w+ox)*4;
        if(baseline[index+3]>0) {
          for(let z=0;z<4;z++) d[k+z]=mix(d[k+z],baseline[index+z],.61);
        }
        const c=grey[p],nx=grey[p-1]-grey[p+1],ny=grey[p-w]-grey[p+w];
        const bevel=clamp((nx*.16+ny*.29),-24,30);
        const tooth=(grain+weave[i%512]+signed()*9)*min(1,.35+c*.006);
        const a=(bevel*.88+tooth)*power;
        d[k]+=a*.97;d[k+1]+=a;d[k+2]+=a*1.07;
        if(edge && (i<225*scale || i>709*scale)){
          const X=i/scale;
          let opacity=X<280?(X-left)/(body-left):(right-X)/(right-inside);
          if(opacity<1.17){
            const drift=weave[(3*i+4*j>>2)%512]*.096+weave[(3*i+4*j>>4)%512]*.038;
            opacity=clamp(opacity+drift);
            d[k+3]*=opacity*opacity*(2.86-1.86*opacity);
          }
        }
      }
    }
    ctx.putImageData(src,0,0);
  }

  // Each group has its own seed. Startup can paint independent depths on
  // workers without the order of completed jobs affecting the artwork.
  // A small patch of the actual sky before the crescent is laid on.
  // It travels with the panorama while the moon itself unwinds into gold.
  function underMoon(r){
    const span=6*r;
    const side=round(span*scale),patch=surface(side,side);
    const m=ctx.getTransform();
    patch.getContext('2d').drawImage(cv,m.e-side*.5,m.f-side*.5,side,side,0,0,side,side);
    deliver('undertone',patch);
  }
  const tools=part=>({ctx,underMoon,fade,band,stroke,fill,gild,whisk,oval,glow,line,spline,fleck,scumble,orbit,sun,lunar,cypresses,
    marine,ocean,deep,light,yellow,gold,pearl,shadow,rand,pick,range,signed,palette,part});
  function plate(name,part,start,power){
    const [x,y,w,h]=mode.bounds[name];
    seed=start;begin(w,h);ctx.translate(-x,-y);
    paintLandscape(mode,tools(part));impasto(power);emit(name);
  }
  if(mode.group==='sky'){
    plate('vista','sky',0x52ab13c7,1.06);
  }else if(mode.group==='terrain'){
    plate('ground','ground',0x18f3ab9d,1.06);
    plate('pigments','pigments',0x856efe33,1.35);
  }else if(mode.group==='village'||mode.group==='water'){
    // The water surface is registered to the same river as the houses.
    begin(544,368);ctx.translate(-600,-476);
    const course=spline(mode.river),water=new Path2D();
    for(const p of course)water.lineTo(p.x+p.nx*p.w*.93,p.y+p.ny*p.w*.93);
    for(let i=course.length-1;i>=0;i--){
      const p=course[i];water.lineTo(p.x-p.nx*p.w*.93,p.y-p.ny*p.w*.93);
    }
    ctx.filter='blur('+(2.6*scale)+'px)';fill(water,'#fff');emit('water');
    if(mode.group==='village')plate('town','town',0x7afc1324,1.03);
  }else if(mode.group==='trees'||mode.group==='hills'){
    plate('hills','hills',0x6cf23533,.91);
    if(mode.group==='hills')return;
    plate('bank','bank',0x4b32ac51,1.04);
    plate('foreground','pine',0x491fc617,.97);
  }else{
    // Keep the rail's established grain independent of the moving orb.
    seed=scale>=2.25?3694547230:scale>=1.83?1464235518:scale>=1.58?3794800838:1817907790;
    begin(236,H);rail();impasto(.82);emit('rail');
    // The ink outline and the glints on its lip are independent of the
    // 作者 狐狸 · TG@u2u2u2u2u2u2u
    // panorama. The same outline opens all the way to the screen corners.
    begin();trim();liftedBrush();brokenEdges();impasto(.92,true);
    const rim=cv;
    begin();fill(skyOutline,'#102750');
    fill('M170 187Q152 247 164 291Q173 319 193 359L268 362L276 155Z','#132a5e');
    ctx.drawImage(rim,0,0,W,H);
    band([[126,201,.1],[171,171,17],[217,202,39],[243,314,45],[260,365,7]],marine,
      {body:1.3,opacity:.98,rough:1.73});
    band([[141,320,.1],[184,270,23],[244,238,45],[301,173,34],[325,144,.1]],marine,
      {body:1.17,opacity:.95,rough:1.24});
    impasto(.72,true);
    deliver('trim',rim);emit('world');
  }
}
