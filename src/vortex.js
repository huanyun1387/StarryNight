/* 星夜 · 鎏金涡流
   The inspection opening lasts 2.82 seconds. Every stroke has its own
   launch, arc, rake, pressure and drying time. The paths are authored here,
   in the painting's coordinates. There are no stored frames. */
const NocturneVortex=(()=>{
  'use strict';
  const {sin,cos,PI,hypot,min,max,abs,round}=Math;
  const {bezier}=NocturneMotion,tau=PI*2;
  const clamp=x=>max(0,min(1,x)),mix=(a,b,f)=>a+(b-a)*f;
  const smooth=x=>(x=clamp(x))*x*(3-2*x);
  const coil=bezier(.33,.016,.34,1);
  const duration=2.82;
  // 720 brush units correspond to the short side of the working area.
  function moment(port,t,attenuation=1,withdraw=0,origin=NocturneInspect.moon,moonRadius=NocturneInspect.moonRadius){
    const [l,b,w,h]=port;
    const [x,y]=origin;
    const unit=min(w*1.09,h)/720;
    const seed=moonRadius/unit;
    const corner=hypot(max(x-l,l+w-x),max(y-b,b+h-y))/unit;
    const u=max(0,t-.185);
    // The first few revolutions are measured against the existing moon.
    // Only the outer bristles take their scale from the whole desktop.
    const radius=seed+181*u+102*u*u+max(0,corner-716)*smooth((t-.77)/1.42);
    const extent=corner+68;
    const size=(withdraw?min(radius,extent):radius)*(1-withdraw);
    const turn=coil((t-.012)/.614)*attenuation;
    return {t,x,y,w,h,l,b,unit,corner,size,seed,turn,alpha:attenuation,
      fray:smooth((t-1.31)/1.05)};
  }
  // The OS clips both drawing and pointer input to these two outlines.
  // Trace the same rolling front and the same wave as the shaders. Computing
  // them analytically avoids a GPU readback or a bitmap of the desktop.
  function bounds(f,toX,toY,pad=23){
    const {t,size,x,y,l,b,unit,w,fray}=f;
    const cx=(x-l)*toX,cy=(y-b)*toY,ux=unit*toX,uy=unit*toY;
    const points=[];
    const point=(dx,dy)=>points.push(round(cx+dx*ux),round(cy+dy*uy));
    const intensity=smooth((size-10)/154);
    for(let i=0;i<128;i++){
      const a=tau*i/128;
      const lobe=sin(3*a+size*.009-3.55*t);
      const sweep=sin(7*a-3.13*t+size*.016+lobe*.43);
      const r=size+pad+(16*lobe+14*sweep)*intensity;
      point(cos(a)*r,sin(a)*r);
    }
    const side=(dir,i)=>{
      const run=(dir>0?l+w-x:x-l)/unit;
      const p=clamp((t-.26)/(dir>0?1.25:1.38));
      const k=.72*smooth(p)+.28*(2-p)*p;
      const reach=(73+(1.151*run+35)*k+fray*fray*218)*smooth(t/.43);
      const d=dir*min(run+9,reach)*i/20;
      const fx=d*(486/max(run,338));
      const mid=27*sin(fx*.019-.533*t+.72)+4.2*sin(fx*.034+t*.3444)-.048*fx;
      const width=(62+min(19,abs(fx)*.047)+fray*42)*smooth(t/.44);
      return [d,mid,width];
    };
    if(pad>0&&f.alpha>.001&&t>.263){
      for(const s of [-1,1])for(let i=-20;i<=20;i++){
        const [d,mid,width]=side(i*s<0?1:-1,abs(i));
        point(d,mid+s*width);
      }
    }
    return points;
  }
  const palette={
    midnight:['#061633','#102847','#061933','#03142a','#142944','#192f49','#0a213e'],
    sea:['#144985','#316796','#165786','#1a5387','#204e79','#235d90','#2877aa'],
    azure:['#12608f','#36739b','#266999','#5a91b3','#74a3bd','#417599','#265f8d'],
    foam:['#86a8b9','#b8c7c8','#a5bdd1','#8cb0c6','#6187a8','#e4dcb0'],
    brass:['#94521b','#b17a1b','#d38d0a','#ab690e','#efb31e','#cb880b'],
    gold:['#ffc71c','#fab917','#ebb120','#ffc129','#ffdb5c','#ffbf04','#efac14'],
    sun:['#ffe49b','#ffe775','#ffecbd','#ffd63f','#f9c331']
  };
  // kind 0 = outer whirl, 1 = core, 2 = horizontal waves,
  // 3 = the long hooked stroke below the centre, 4 = split filaments,
  // 5 = flecks, 6 = the two fillets where the eye spills into the waves.
  function composition(){
    let seed=0x45a4f37e;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    const range=(l,h)=>l+(h-l)*rand();
    const pick=items=>items[Math.floor(rand()*items.length)];
    const pigment=family=>pick(palette[family]);
    const strokes=[];
    const lay=(kind,path,life,family,opacity,segments=30)=>{
      strokes.push({kind,path,life,color:family[0]==='#'?family:pigment(family),opacity,seed:rand(),segments});
    };
    // Broad, broken blue crescents. Each higher layer has a different phase
    // so the rim travels over the desktop as paint, never as a circular wipe.
    for(let i=0;i<128;i++){
      const a=i*2.399963,r=range(.32,1.025);
      const thick=i<75;
      const w=thick?range(16,43):range(4,15);
      const arc=range(.43,1.91);
      lay(0,[a,r,arc,w],[range(.13,.415),range(.32,.72),range(1.46,2.045),range(.64,1.44)],
        thick?(i%4?'midnight':'sea'):(i%6?'sea':'azure'),thick?range(.69,.98):range(.46,.91),35);
    }
    for(let i=0;i<175;i++){
      lay(0,[rand()*tau,range(.27,1.02),range(.16,1.42),range(1,6.4)],
        [range(.23,.66),range(.32,.68),range(1.62,2.23),range(.84,1.91)],
        i%31===0?'brass':i%13===0?'foam':i%3?'sea':'midnight',range(.47,.92),26);
    }
    // Loose strokes arc away from the dense centre in both directions.
    function split(fore){
      for(let i=0;i<(fore?37:81);i++){
        const angle=rand()*tau,r=range(132,475),len=range(-1.46,1.69);
        const w=fore?range(.9,4.6):range(3.5,15.9);
        const family=i%27===0?'brass':i%9===0?'foam':i%4?'azure':'sea';
        lay(4,[angle,r,len,w],[range(.36,1.18),range(.84,1.26),range(1.89,2.69),range(.39,1.33)],family,range(.49,.97),48);
      }
    }
    split(false);
    for(let i=0;i<78;i++){
      const fine=i>=54;
      lay(3,[range(-1,1),range(.55,1.29),range(.02,1.07),fine?range(.8,3.7):range(4.3,17)],
        [range(.29,1.05),range(.66,1.69),range(1.76,2.53),range(.68,1.27)],
        i%7===0?'gold':i%9===0?'foam':i%3?'sea':'midnight',range(.57,.98),48);
    }
    for(const direction of [-1,1]){
      const wave=(offset,amplitude,width,hue,a,delay,life,lag=0,group=1)=>{
        lay(2,[direction,offset,amplitude,width],[delay+lag,1.25+.13*(direction<0)+lag,life,group],hue,a,92);
      };
      for(let i=0;i<39;i++){
        const off=range(-64,59);
        wave(off,range(.76,1.28),range(4,25),i%4?'midnight':'sea',range(.65,.97),
          range(.29,.53),range(1.94,2.67),range(.01,.27),range(.86,1.14));
      }
      for(let i=0;i<29;i++){
        const off=range(-61,61);
        wave(off,range(.56,1.41),range(1.5,10),i%6===0?'foam':i%3===0?'sea':'azure',
          range(.46,.98),range(.45,.79),range(1.97,2.69),range(0,.19),range(.83,1.13));
      }
      for(const [off,w,hue,wait] of [[-20,11,'#115285',.044],[20,13,'#1c5b8b',.063],[-13,5,'#5693b6',.024],
        [17,6,'#76adce',.054],[28,2.5,'#d9e8d7',.174],[-23,2.7,'#a3cadd',.13],[-7,6,'#352d1e',.011],
        [3,11,'#9d610b',.046],[0,9.3,'#edac0c',.027],[-2,5,'#ebb017',.061],[-6,1.05,'#ffdd74',.113],
        [9,2.6,'#fad139',.112],[35,1.4,'#e7bf4d',.157]]){
        wave(off,1,w,hue,.995,.272,2.12+.44*rand(),wait,1);
      }
      // Frayed tips and tiny white highlights within the gold load.
      for(let i=0;i<14;i++)wave(range(-8,13),range(.95,1.06),range(.54,2.1),
        i%3===0?'sun':'brass',range(.29,.66),.371,range(2.09,2.57),rand()*.24,range(.94,1.03));
    }
    for(let k=0;k<8;k++)lay(3,[-.23,.98,.67,k<1?8.7:range(.74,3.12)],[.584+.037*k,1.48,2.43,.89],k%4?'gold':'sun',.92,84);
    split(true);
    // Paint the little solar eye over the roots of both waves.
    for(let i=0;i<137;i++){
      const r=range(.018,1.19);
      const hue=r>.985?(i%7===0?'azure':i%2?'sea':'midnight'):i%6?'brass':'gold';
      lay(1,[rand()*tau,r,range(.95,3.96),range(3.6,11.6)],
        [.011+r*.137,range(.16,.36),range(1.68,2.36),range(.69,1.52)],hue,range(.81,1),38);
    }
    for(let i=0;i<141;i++){
      const r=range(.061,1.43);
      lay(1,[rand()*tau,r,range(.53,3.74),range(.6,4.6)],
        [.014+r*.139,range(.11,.55),range(1.74,2.52),range(.92,1.76)],
        r>1.07?i%6?'sea':'foam':i%12===0?'sun':i%7===0?'midnight':i%4?'gold':'brass',range(.72,1),28);
    }
    for(let i=0;i<47;i++){
      lay(1,[rand()*tau,range(.015,.231),range(.81,4),range(.7,4.8)],
        [.001,range(.11,.27),range(.93,1.9),range(1.14,2)],i<27?'brass':i<43?'gold':'#ffeba7',.97,22);
    }
    for(let i=0;i<13;i++){
      lay(1,[rand()*tau,range(.006,.12),range(1.11,3.84),range(1.1,4.7)],
        [.011,range(.09,.31),range(1.26,1.77),range(.51,1)],i%3?'#ffe488':'#fff1c7',.87,18);
    }
    for(let i=0;i<1160;i++){
      const hue=i%19===0?'gold':i%11===0?'foam':i%3===0?'sea':'azure';
      const delay=range(.32,1.45);
      lay(5,[rand()*tau,range(.36,1.14),range(-.14,.43),range(.47,2.66)],
        [delay,range(.29,.92),min(2.735,delay+range(.59,1.67)),range(.22,1.32)],hue,range(.45,.99),4);
    }
    // Turn the two inner arcs into the long horizontal strokes. Their last
    // tangents and colour bands coincide with the waves under the centre.
    for(const side of [-1,1]){
      for(const [off,w,col] of [[-16,10,'#175684'],[17,10,'#18456b'],[14,7,'#4785ae'],
        [-12,5,'#4b8fb1'],[8,6,'#80470a'],[1,10,'#ca8b0a'],[-3,7.2,'#efb315'],[3,4,'#ffcb2f']]){
        lay(6,[side,off,range(89,127),w],[range(.28,.41),range(.39,.67),range(1.79,2.06),1],col,.98,48);
      }
      for(let i=0;i<21;i++){
        const off=range(-17,17);
        const hue=abs(off)<8?i%4?'gold':'brass':i%8===0?'foam':'azure';
        lay(6,[side,off,range(74,146),range(.72,2.84)],[range(.3,.55),range(.32,.71),
          range(1.73,2.17),range(.86,1.23)],hue,range(.62,.96),46);
      }
    }
    // Light leaves the lower lip of the existing moon. Some filaments
    // wind around the eye, others travel down the two loaded waves.
    for(let i=0;i<21;i++){
      const wide=i<5;
      lay(7,[range(.59,1.2),range(.63,1.04),range(1.38,3.15),wide?range(5,9):range(1.45,5)],
        [.012+.006*i,range(.27,.52),range(.53,.96),range(.75,1.25)],wide?'#ffc33a':i%3?'#ffdc68':'#fff5ad',wide?.97:.83,56);
    }
    for(let i=0;i<34;i++){
      const inner=i<9;
      const radius=inner?range(.28,.68):range(.58,1.008);
      const off=i*2.4;
      const warm=i%6===0||i===1;
      const delay=range(.21,.72);
      lay(8,[off,radius,range(.56,1.94),i<11?range(6,15):range(2.1,6.4)],
        [delay,range(.73,1.15),range(1.39,2.38),range(.73,1.66)],
        warm?'#ffcb45':i%3?'#66baff':'#d2edf9',warm?.85:range(.42,.81),58);
    }
    for(const side of [-1,1]){
      for(const [off,w,delay,dur,tint,alpha] of [
        [-27,10,.36,1.34,'#71c4ff',.66],[21,11,.49,1.26,'#85ccff',.85],
        [0,19,.31,1.19,'#ffb817',.91],[-2,9,.42,1.19,'#ffe170',1.],
        [3.6,3.5,.48,1.04,'#fff7c5',1.],[-5,4,.73,1.15,'#ffd449',.97],
        [16,3,.83,1.11,'#d1eeff',.86],[5,6,1.05,1.04,'#ffc845',.81]
      ])lay(9,[side,off,1,w],[delay,dur,delay+dur+.32,.93+.1*rand()],tint,alpha,103);
    }
    return strokes;
  }

  const rollEdge=`
    float rolling(float angle,float radius,float age){
      float lobe=sin(3.*angle+radius*.009-3.55*age);
      float sweep=sin(7.*angle-3.13*age+radius*.016+lobe*.43);
      return smoothstep(10.,164.,radius)*(16.*lobe+14.*sweep);
    }
    float waveMid(float fx,float age){
      return 27.*sin(fx*.019-.533*age+.72)+4.2*sin(fx*.034+age*.3444)-.048*fx;
    }
  `;
  const vertex=`#version 300 es
  precision highp float;
  ${rollEdge}
  layout(location=0) in vec4 brush;  // arc position, signed width, kind, seed
  layout(location=1) in vec4 path;
  layout(location=2) in vec4 life;
  layout(location=3) in vec4 pigment;
  uniform vec4 surface; // size and centre in local brush units
  uniform vec4 animation; // seconds, outer radius, opacity, fraying
  uniform vec2 moonInk;
  uniform vec3 dyes[8];
  uniform float tinted;
  // Re-colour on the GPU once per stroke vertex, before the fibres and glow.
  vec3 strokeColor(vec3 c){
    if(tinted<.0001)return c;
    float k=dot(c,vec3(.21,.57,.22));
    vec3 cold=mix(dyes[0],dyes[1],smoothstep(.045,.19,k));
    cold=mix(cold,dyes[2],smoothstep(.18,.54,k));
    cold=mix(cold,dyes[3],smoothstep(.49,.91,k));
    vec3 hot=mix(dyes[4],dyes[5],smoothstep(.07,.49,k));
    hot=mix(hot,dyes[6],smoothstep(.45,.84,k));
    hot=mix(hot,dyes[7],smoothstep(.82,.99,k));
    vec3 outInk=mix(cold,hot,smoothstep(-.057,.17,c.r-c.b));
    return mix(c,outInk*mix(.43,1.,smoothstep(0.,.13,k)),tinted);
  }
  out float gleam;
  out vec4 shade;
  out vec4 fiber;
  out float lip;
  float smooth01(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
  vec2 polar(float a){return vec2(cos(a),sin(a));}
  vec2 perpendicular(vec2 a){return vec2(-a.y,a.x);}
  void main(){
    float s=brush.x,d=brush.y,j=brush.w;
    int kind=int(brush.z+.1);
    float age=animation.x;
    gleam=-1.;
    float p=clamp((age-life.x)/life.y,0.,1.);
    if(p<=0.||age>=life.z){
      gl_Position=vec4(-2.,-2.,0.,1.);shade=vec4(0.);fiber=vec4(0.);lip=0.;return;
    }
    float seed=6.28318530718*j;
    float R=animation.y;
    float wet=smooth01(p*6.)*(1.-smoothstep(life.z-(kind==5?.39:.63),life.z,age));
    float W=path.w*mix(.48,1.,smooth01(4.*p));
    float grain=.76+.22*sin(7.4*s+seed)+.115*sin(18.*s-seed)+.087*sin(37.*s+2.*seed)+.073*sin(76.*s+seed);
    float dry=smooth01((age-life.z+.61)/.61);
    float open=1.-(1.-p)*(1.-p);
    float seedRadius=moonInk.x;
    float coil=moonInk.y;
    float toGold=smoothstep(.156,.579,age);
    float core=mix(seedRadius,47.+5.*sin(age*2.31),smoothstep(.087,.63,age));
    vec2 xy=vec2(0.),normal=vec2(0.,1.);
    float curve=0.;
    if(kind==0){
      float r=R*path.y;
      float rise=.86+.14*s+.043*sin(6.*s+seed);
      float a=path.x+path.z*(s*open-.42)+life.w*(age-.22)*(.75+1.86*(1.-path.y));
      r=r*rise+sin(a*3.+path.x)*min(16.,r*.092)+r*dry*.11;
      normal=polar(a);
      xy=normal*r;
      W*=min(.23+R/196.,1.28)*(.79+.5*grain)*(1.-.5*dry);
      wet*=smoothstep(.22,.58,age)*smoothstep(22.,78.,R)*(1.-smoothstep(.72,1.32,path.y)*.33);
      W*=.56+.66*smooth01(.5+.5*cos(s*6.9-age*6.+seed));
      curve=s*.034+.026*sin(a*5.1+seed);
    }else if(kind==1){
      float wind=(1.-exp(-age*4.6));
      float lift=smoothstep(1.10,2.15,age);
      float scale=core;
      float a=path.x+(s*open-.45)*path.z+life.w*(1.88*age+1.21*wind)+lift*(2.2+seed*.22);
      float r=scale*(path.y+.256*(s-.48))*(.97+.052*sin(seed+4.*a)+.027*sin(9.*a));
      r+=lift*path.y*(34.+37.*j);
      normal=polar(a);
      xy=r*normal;
      xy.x*=1.+lift*.48;
      xy.y*=1.-lift*.55;
      xy+=(.056+lift)*vec2(75.*sin(seed),26.*cos(4.*seed));
      // Close the inset blue crescent progressively instead of stamping
      // a second, opaque disc into the middle of the existing moon.
      vec2 inset=polar(-1.016+2.46*coil)*(.448*scale)*(1.-toGold);
      float gap=length(xy-inset)-scale*.936*(1.-toGold);
      wet*=(1.-.61*lift)*smoothstep(.118,.47,age)*smoothstep(-1.7,4.3,gap);
      W*=smoothstep(.092,.32,age)*(.61+.47*grain)*(1.-.61*lift);
      curve=.023*sin(14.*s+age+seed);
    }else if(kind==2){
      float side=path.x;
      float run=side>0.?surface.x-surface.z:surface.z;
      float e=smooth01(p);
      float reach=mix(24.,run*path.x*side*life.w+58.,.72*e+.28*open);
      float x=side*(s*reach+13.);
      float fx=x*(486./max(run,338.));
      float swell=age*.82;
      float y=path.z*waveMid(fx,age);
      float y2=path.y*(.59+.55*s+.17*sin(fx*.028-swell));
      float fray=animation.w;
      float tip=smoothstep(.14,1.,s);
      float far=min(1.,abs(path.y)*.037);
      float stroke=seed*4.+fx*.033-3.14*age;
      y+=y2+(far*tip*18.+1.37)*sin(stroke)+1.18*sin(2.*stroke+seed);
      float flick=smoothstep(.74,.995,s);
      y+=flick*(5.+26.*far)*sin(seed*.45+age+s*6.);
      y+=fray*(far+.33)*(sin(1.4*seed+fx*.029)*56.+tip*35.*sin(seed));
      // The two loaded gold bands leave the nucleus together. At their
      // extremities the bundle splits, curls, and uncovers the painting.
      float release=fray*fray;
      x+=side*(far*35.*sin(fx*.022+seed+age)*tip+release*(48.+167.*s));
      y+=15.*release*sin(s*37.+age*4.+seed);
      float slope=(486./max(run,338.))*(.513*cos(fx*.019-.65*swell+.72)+.143*cos(fx*.034+swell*.42)-.048);
      normal=normalize(vec2(-slope,1.));
      xy=vec2(x,y);
      float load=.31+.99*smooth01(.5+.5*cos(abs(fx)*.024-3.82*age+.39+.55*j));
      W*=(.65+.49*grain)*(1.-.54*fray)*(.92+.22*sin(fx*.019+seed))*mix(load,.8+.37*grain,far);
      curve=.023*sin(s*22.+seed+age);
    }else if(kind==3){
      float u=s*mix(.1,1.,smooth01(p));
      float t=u*path.y;
      float freq=6.35*t;
      vec2 base=vec2(41.*sin(freq)-178.*t*t,38.+337.*t);
      float stretch=path.x*(29.+84.*u);
      float twist=sin(9.7*t+age*1.46+seed);
      xy=base+vec2(stretch+twist*(5.+path.z*32.),9.*sin(t*18.+seed)+path.z*17.);
      normal=normalize(vec2(1.,.61*t-.9*cos(freq)));
      xy+=vec2(-133.,105.)*dry*dry;
      W*=grain*(1.-.47*dry);
      curve=.045*sin(s*9.+seed);
    }else if(kind==4){
      float v=s*(p*.53+.47*open);
      float a=path.x+v*path.z+life.w*age*.53;
      float r=35.+v*path.y;
      float twist=smoothstep(.53,1.,v);
      float roll=a-1.7+twist*(3.+3.7*j);
      vec2 n=polar(a);
      xy=n*r+polar(roll)*twist*min(90.,path.y*.22)+perpendicular(n)*19.*sin(v*9.1+age*2.4+seed);
      xy*=1.+.44*dry;
      xy.y*=.86;
      normal=polar(a+1.57+path.z*.49+twist);
      W*=grain*(1.-.53*dry);
      curve=.03*cos(v*17.+seed);
    }else if(kind==6){
      float side=path.x;
      float run=side>0.?surface.x-surface.z:surface.z;
      float v=s*(.23+.77*open);
      float turn=1.-smoothstep(-.12,.61,v);
      float a=(1.88+.25*sin(age*3.2+seed))*turn;
      float r=16.+v*path.z;
      float x=side*cos(a)*r;
      float fx=x*486./max(run,338.);
      float y=side*sin(a)*min(r,32.)+(1.-turn)*waveMid(fx,age);
      y+=path.y*(.26+.48*smoothstep(.0,.53,v))+1.75*sin(v*16.+seed-age*3.);
      y+=dry*dry*(15.*sin(seed+v*7.)+13.*side);
      vec2 start=polar(a)*vec2(1.,.87);
      vec2 outer=vec2(-.42*cos(fx*.019-.533*age+.72),1.);
      normal=normalize(mix(outer,start,turn));
      xy=vec2(x+dry*dry*side*67.,y);
      W*=(.58+.52*grain)*(1.-.73*dry);
      wet*=smoothstep(.04,.32,v)*(1.-smoothstep(.5,1.1,v));
      curve=.023*sin(6.*s+seed);
    }else if(kind==7){
      float q=path.y;
      float tail=path.z*(s*(.26+.74*open));
      float a=path.x+tail+coil*(3.98-1.48*q)+smoothstep(.24,.82,age)*life.w*3.4;
      float r=core*q*(.95+.041*sin(5.*a+seed));
      r+=core*(s-.5)*coil*.46;
      normal=polar(a);
      xy=normal*r;
      W*=.59+.61*grain;
      gleam=1.07*open-s;
    }else if(kind==8){
      float a=path.x+path.z*(s*open-.42)+age*life.w*1.87;
      float r=R*path.y*(.72+.27*s)+12.*sin(a*3.1+path.x)*min(R/157.,1.);
      normal=polar(a);xy=normal*r;
      W*=min(R/155.,1.)*(.68+.49*grain);
      gleam=1.16*p-s;
    }else if(kind==9){
      float side=path.x;
      float run=side>0.?surface.x-surface.z:surface.z;
      float m=clamp((age-.301)/(1.25+(side<0.?.13:0.)),0.,1.);
      float range=mix(24.,run+58.,.72*smooth01(m)+.28*m*(2.-m));
      float x=side*(s*range+13.);
      float fx=x*(486./max(run,338.));
      float y=waveMid(fx,age);
      float pressure=.59+.55*s+.17*sin(fx*.028-age*.82);
      y+=path.y*pressure+1.09*sin(abs(fx)*.067-age*6.1+seed);
      float slope=(486./max(run,338.))*(.513*cos(fx*.019-.533*age+.72)+.143*cos(fx*.034+age*.3444)-.048);
      normal=normalize(vec2(-slope,1.));
      xy=vec2(x,y);
      W*=(.95+.32*cos(abs(fx)*.024-3.82*age+.66))*(.86+.18*grain);
      wet*=smoothstep(30.,73.,abs(x))*(1.-smoothstep(1.61,2.23,age));
      gleam=mix(.07,1.29,p*(1.84-.84*p))-s;
    }else{
      float r=(42.+min(R,550.)*.84)*path.y+open*132.*j+53.*dry;
      float a=path.x+life.w*(p-.36)*.97+path.z*s*.17;
      normal=polar(a);
      xy=normal*r;
      W*=.67+.4*open;
      curve=0.;
    }
    float taper=pow(max(.006,sin(3.14159265*s)),kind==2?.11:.28);
    W*=taper;
    if(kind>=7)W*=.76+.89*exp(-39.*gleam*gleam);
    // Every stroke twists around its tangent. Pigment catches a warm edge
    // as it rolls through the plane, and has its own depth and foreshortening.
    float z=(j-.49)*min(1.,age*1.6)*67.+sin(seed+s*4.9-age*.98)*14.;
    if(kind>=6||(kind==2&&abs(path.y)<12.))z*=.08;
    float perspective=1296./(1296.-z);
    vec2 pos=xy*perspective+normal*(d*W);
    lip=1.;
    if(kind==2||kind==6||kind==9){
      float run=path.x>0.?surface.x-surface.z:surface.z;
      float fx=pos.x*(486./max(run,338.));
      float limit=55.+min(18.,abs(fx)*.046)+animation.w*42.;
      lip=(limit-abs(pos.y-waveMid(fx,age)))/21.;
    }else if(length(pos)>R-44.){
      float angle=atan(pos.y,pos.x);
      float edge=R+rolling(angle,R,age);
      lip=(19.+edge-length(pos))/34.;
    }
    vec2 ndc=2.*((surface.zw+pos)/surface.xy)-1.;
    gl_Position=vec4(ndc*vec2(1.,-1.),0.,1.);
    fiber=vec4(s,d,curve+j*2.,kind>=7?-(1.+j):j);
    shade=vec4(strokeColor(pigment.rgb)*(1.+.085*cos(s*8.+seed-age)),pigment.a*wet*animation.z);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  uniform sampler2D bristles;
  in vec4 shade;
  in vec4 fiber;
  in float lip;
  in float gleam;
  out vec4 pixel;
  void main(){
    vec2 at=vec2(fiber.x*.43+fiber.w,fiber.y*.113+fiber.z*.53);
    vec3 load=texture(bristles,at).rgb-.5;
    if(fiber.w<0.){
      // A short bright leading edge, long thinning afterglow and raised
      // golden centre. Energy moves continuously along the actual stroke.
      float behind=smoothstep(-.072,.0,gleam)*(1.-smoothstep(.0,.61,gleam));
      float spark=exp2(-155.*gleam*gleam);
      float d=abs(fiber.y+.041*load.r);
      float hot=exp2(-124.*d*d);
      float bloom=exp2(-4.17*d*d);
      float mid=exp2(-24.*d*d);
      float mask=shade.a*smoothstep(.0,1.,lip)*smoothstep(.0,.055,min(fiber.x,1.-fiber.x));
      float energy=(.83*behind+.91*spark)*mask*(.95+.38*load.r);
      float alpha=clamp(energy*(.25*bloom+.52*mid+.72*hot),0.,1.);
      vec3 pigment=mix(shade.rgb,vec3(1.,.995,.91),hot*.83);
      vec3 glow=shade.rgb*energy*(.35*bloom+.28*mid);
      pixel=vec4(min(vec3(1.),pigment*alpha+glow),alpha);
      return;
    }
    vec3 fine=texture(bristles,at*vec2(2.23,2.74)+.31).rgb-.5;
    float thread=.89*load.r+.35*load.g+.36*fine.r+.134*fine.b;
    thread+=.11*sin(fiber.x*37.+fiber.y*9.+fiber.z*35.)+.088*sin(fiber.x*55.-fiber.y*22.);
    float shape=1.-smoothstep(.58,1.02,abs(fiber.y)-.77*thread);
    float dry=smoothstep(.19,.495,abs(fiber.x-.5));
    float a=shade.a*shape*smoothstep(0.,1.,lip)*smoothstep(-.46,-.31+.28*dry,thread);
    a*=smoothstep(.001,.031+dry*.034,min(fiber.x,1.-fiber.x)+.105*thread);
    vec3 c=shade.rgb*(.96+thread*.73)+vec3(.12,.14,.16)*(thread+fine.g*.47);
    c+=vec3(.15,.14,.097)*smoothstep(.21,.51,thread-.16*fiber.y);
    pixel=vec4(clamp(c,vec3(0.),vec3(1.))*a,a);
  }`;

  let strokes;
  function gpu(gl,owner){
    const program=NocturneStream.program(gl,vertex,fragment);
    strokes??=composition();
    const count=strokes.reduce((n,b)=>n+b.segments,0);
    const vertices=new Float32Array((count+strokes.length)*32);
    const indices=new Uint32Array(6*count);
    let v=0,k=0;
    for(const b of strokes){
      const rgb=[1,3,5].map(i=>parseInt(b.color.slice(i,i+2),16)/255);
      for(let j=0;j<=b.segments;j++){
        const id=v/16;
        if(j){
          indices[k++]=id-2;indices[k++]=id-1;indices[k++]=id;
          indices[k++]=id;indices[k++]=id-1;indices[k++]=id+1;
        }
        for(let side=0;side<2;side++){
          vertices[v++]=j/b.segments;vertices[v++]=side*2-1;
          vertices[v++]=b.kind;vertices[v++]=b.seed;
          vertices.set(b.path,v);vertices.set(b.life,v+4);vertices.set(rgb,v+8);
          v+=11;vertices[v++]=b.opacity;
        }
      }
    }
    const vao=NocturneStream.upload(gl,vertices,indices,[4,4,4,4]);
    const screen=gl.getUniformLocation(program,'surface');
    const animation=gl.getUniformLocation(program,'animation');
    const moonInk=gl.getUniformLocation(program,'moonInk');
    const tint=gl.getUniformLocation(program,'tinted'),rack=gl.getUniformLocation(program,'dyes[0]');
    let current;
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'bristles'),9);
    gl.useProgram(owner);
    return (frame,theme)=>{
      if(!frame||frame.t>=duration||frame.alpha<.001)return;
      const {t,l,b,w,h,x,y,unit,size,alpha,fray}=frame;
      gl.useProgram(program);gl.bindVertexArray(vao);
      gl.uniform4f(screen,w/unit,h/unit,(x-l)/unit,(y-b)/unit);
      gl.uniform4f(animation,t,size,alpha,fray);
      gl.uniform2f(moonInk,frame.seed,frame.turn);
      const field=NocturnePalette.sample(theme,x,y);
      if(current!==field){
        gl.uniform3fv(rack,field.ink);gl.uniform1f(tint,field.strength);current=field;
      }
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
      gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(owner);
    };
  }
  const aperture=`
    ${rollEdge}
    uniform vec4 spiral; // contact x/y, units and radius
    uniform vec4 gildTime; // time, coverage, moon radius, rotation
    float wetFront(vec2 p){
      vec2 d=(p-spiral.xy)/spiral.z;
      float angle=atan(d.y,d.x);
      float r=length(d);
      float phase=gildTime.x;
      float edge=rolling(angle,spiral.w,phase);
      float ray=sin(19.*angle+r*.05-4.7*phase);
      float rake=texture(tooth,vec2((angle+3.14159265)*.63661977-phase*.39,r*.0142)).r-.5;
      float lead=spiral.w-r+edge+smoothstep(10.,164.,spiral.w)*(6.5*ray+11.*rake);
      return smoothstep(-12.,21.,lead)*smoothstep(.12,.4,phase);
    }
  `;
  // On systems without WebGL preserve the silhouette, timing, and gesture.
  // The software path draws a smaller number of pressure strokes directly.
  function trace(c,frame,outer=false){
    const coords=bounds(frame,1,1,outer?16:0);
    c.beginPath();
    for(let i=0;i<coords.length;i+=2){
      const x=frame.l+coords[i],y=frame.b+coords[i+1];
      if(i===0||i===256){
        if(i)c.closePath();
        c.moveTo(x,y);
      }else c.lineTo(x,y);
    }
    c.closePath();
  }
  function software(c,frame){
    if(!frame||frame.alpha<=0)return;
    const {x,y,unit,t,size,alpha,w,l}=frame;
    strokes??=composition();
    c.save();trace(c,frame,true);c.clip();c.translate(x,y);c.scale(unit,unit);
    c.lineCap='round';c.lineJoin='round';
    const core=mix(frame.seed,47+5*sin(t*2.31),smooth((t-.087)/.543));
    for(const item of strokes){
      const {kind,path,life,color,opacity,seed}=item;
      if(t<life[0]||t>=life[2]||kind===5&&seed<.8)continue;
      const p=clamp((t-life[0])/life[1]);
      const start=kind===0?smooth((t-.22)/.36):kind===1?smooth((t-.23)/.31):1;
      const a=alpha*opacity*smooth(p*5)*(1-smooth((t-life[2]+.59)/.59))*start;
      if(a<.01)continue;
      c.globalAlpha=a;c.strokeStyle=NocturnePalette.hex(color);c.lineWidth=path[3]*1.5;
      c.beginPath();
      const n=kind===5?1:kind===2?62:21;
      const traveling=kind>=7;
      const head=kind===7?1.07*p*(2-p):kind===8?p*1.16:.07+1.22*p*(1.84-.84*p);
      let hx=0,hy=0;
      for(let j=0;j<=n;j++){
        const s=traveling?clamp(head-.42*(1-j/n)):j/n,v=s*(2-p)*p;
        let u,r,bx,by;
        if(kind===0||kind===1){
          u=path[0]+path[2]*(v-.42)+life[3]*t*(kind===1?1.69:1.18);
          r=kind===1?(path[1]+.12*s)*core:size*path[1]*(.76+.24*s);
          bx=cos(u)*r;by=sin(u)*r;
        }else if(kind===7){
          u=path[0]+path[2]*s*(.26+.74*p*(2-p))+frame.turn*(3.98-1.48*path[1])+smooth((t-.24)/.58)*life[3]*3.4;
          r=core*(path[1]+(s-.5)*frame.turn*.46);
          bx=cos(u)*r;by=sin(u)*r;
        }else if(kind===8){
          u=path[0]+path[2]*(v-.42)+life[3]*t*1.87;
          r=size*path[1]*(.72+.27*s);
          bx=cos(u)*r;by=sin(u)*r;
        }else if(kind===2||kind===9){
          const len=path[0]>0?(l+w-x)/unit:(x-l)/unit;
          const m=kind===2?p:clamp((t-.301)/(path[0]<0?1.38:1.25));
          const reach=mix(24,len*(kind===2?life[3]:1)+58,.72*smooth(m)+.28*(2-m)*m);
          bx=path[0]*(13+s*reach);
          const f=bx*486/max(len,338);
          by=path[2]*(27*sin(f*.019-.533*t+.72)+4.2*sin(f*.034+.3444*t)-f*.048)+path[1]*(.64+.46*s);
          by+=frame.fray*37*sin(seed*9+f*.029);
        }else if(kind===6){
          const d=path[0],len=d>0?(l+w-x)/unit:(x-l)/unit,turn=1-smooth((v+.12)/.73);
          const a=turn*(1.88+.25*sin(t*3.2+seed*tau));
          r=16.+v*path[2];bx=d*cos(a)*r;
          const f=bx*486/max(len,338);
          by=d*sin(a)*min(r,32)+(1-turn)*(27*sin(f*.019-.533*t+.72)+4.2*sin(f*.034+.3444*t)-f*.048);
          by+=path[1]*(.26+.48*smooth(v/.53));
        }else if(kind===3){
          const f=path[1]*v;
          bx=41*sin(6.35*f)-178*f*f+path[0]*(32+85*v);by=38+338*f+path[2]*17;
        }else{
          u=path[0]+v*path[2]+life[3]*t*.54;
          r=kind===4?35+v*path[1]:size*path[1]+j*3;
          bx=cos(u)*r;by=sin(u)*r;
        }
        c.lineTo(bx,by);hx=bx;hy=by;
      }
      if(traveling){
        c.globalAlpha=a*.23;c.lineWidth=path[3]*.82;c.stroke();
        c.globalAlpha=a*.85;c.lineWidth=path[3]*.22;c.stroke();
        c.fillStyle=NocturnePalette.hex('#fffad4');c.beginPath();c.arc(hx,hy,min(2.23,path[3]*.23),0,tau);c.fill();
      }else c.stroke();
    }
    c.restore();
  }
  return {moment,bounds,gpu,aperture,software,trace,duration};
})();
