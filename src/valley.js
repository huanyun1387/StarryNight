/* 星夜 · 山谷
   Inverse perspective is used only to lay out the village at the reference
   viewpoint. The camera leaves that point. Eaves, gables, rear walls, trunks
   and the ridges of the ground have real XYZ coordinates and write depth. */
const NocturneValley=(()=>{
  'use strict';
  const {sin,cos,PI,min,max,abs,sqrt,floor,hypot}=Math;
  const tau=PI*2,F=884,ground=210;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>min(1,max(0,t));
  function build(scene){
    let seed=0x231856ea;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const range=(a,b)=>mix(a,b,rand());
    const signed=()=>2*rand()-1;
    const vertices=[],indices=[],lamps=[];
    // Contact shadows use the very same anchors as the 3-D objects.
    const mask=document.createElement('canvas');mask.width=2360;mask.height=500;
    const shade=mask.getContext('2d');
    function foot(x,y,r,alpha){
      shade.save();shade.translate(x+400-r*.16,y-340);shade.scale(r,r*.38);
      const g=shade.createRadialGradient(0,0,0,0,0,1.25);
      g.addColorStop(0,'rgba(0,0,0,'+alpha+')');g.addColorStop(.46,'rgba(0,0,0,'+(alpha*.74)+')');g.addColorStop(1,'rgba(0,0,0,0)');
      shade.fillStyle=g;shade.fillRect(-1.26,-1.26,2.52,2.52);shade.restore();
    }
    function vertex(p,u,v,material,light=1,warm=0,wind=0,phase=0){
      const i=vertices.length/10;
      vertices.push(p[0],p[1],p[2],u,v,material,light,warm,wind,phase);
      return i;
    }
    const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
    const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
    function facet(material,light,p,q,r,s,warm=0,m=1,n=1){
      const o=range(.03,.24),l=range(.03,.24);
      const a=vertex(p,o,l,material,light,warm);
      vertex(q,o+m,l,material,light,warm);
      vertex(r,o+m,l+n,material,light,warm);
      if(s){
        vertex(s,o,l+n,material,light,warm);
        quad(a,a+1,a+2,a+3);
      }else indices.push(a,a+1,a+2);
    }
    // A shallow valley opens into foothills, then turns into the more
    // distant rolling ridges. The same surface supports the river and houses.
    function depth(x,y){
      const u=max(y,490)-350;
      const z=F*ground/u;
      const mountain=max(0,490-y);
      const valley=min(1,max(0,(y-442)/98));
      const stream=Math.exp(-(((x-949)/170)**2));
      const rolls=sin(x*.017+y*.032)*6+cos(.011*x-y*.017)*11+sin(x*.047+.04*y)*3.4;
      return z+mountain*6.8+max(0,445-y)*2+rolls*(1-.94*stream)*(1.3-.58*valley);
    }
    const back=(x,y,z)=>[(x-550)*z/F,(y-350)*z/F,z];
    const point=(x,y)=>back(x,y,depth(x,y));
    const X=232,Y=81;
    for(let j=0;j<=Y;j++){
      const y=j<68?215+8.55*j:796.4+(j-68)*41;
      for(let i=0;i<=X;i++){
        const x=-650+i*13;
        const k=vertex(point(x,y),x,y,-1);
        if(i&&j)quad(k-X-2,k-X-1,k,k-1);
      }
    }
    const floorEnd=indices.length;
    function nearRiver(x,y,width){
      const line=scene.river;
      for(let j=1;j<line.length;j++){
        const [a,b,r]=line[j-1],[c,d,s]=line[j],u=c-a,v=d-b;
        const t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v));
        if(hypot(x-a-t*u,y-b-t*v)<mix(r,s,t)+width+4)return true;
      }
      return false;
    }
    // A local space for each building. Rotation about the vertical lets the
    // camera see into the side of a row of houses as it crosses the square.
    function frame(x,y,angle){
      const p=point(x,y),s=p[2]/F,c=cos(angle),a=sin(angle);
      const slant=sin(x*8+y)*.037;
      const lean=sin(y*9.74-x)*(x===520?.013:.044);
      return (u,v,w)=>[p[0]+s*(u*c+w*a+v*lean),p[1]-s*(v+slant*(u+w*.53)),p[2]+s*(w*c-u*a+slant*v)];
    }
    function wall(p,w,h,d,mat,brightness){
      const l=-w*.5,r=-l,f=-d*.5,b=-f;
      const corners=[p(l,h,f),p(r,h,f),p(r,h,b),p(l,h,b)];
      const feet=[p(l,-7,f),p(r,-7,f),p(r,-7,b),p(l,-7,b)];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        facet(mat,brightness*[1,.65,.51,.73][j],corners[j],corners[k],feet[k],feet[j],0,.77,h/w*.78);
      }
      facet(9,.91,corners[0],corners[1],corners[2],corners[3]);
    }
    function windowAt(p,u,v,z,w,h,lit,side=false,arch=false){
      const f=(a,b,t)=>side?p(z+t,v+b,u+a):p(u+a,v+b,z-t);
      const g=w*.65;
      if(lit)lamps.push([f,w*3.67,h*1.52,w]);
      facet(9,.57,f(-g,h*.71,.21),f(g,h*.71,.21),f(g,-h*.61,.21),f(-g,-h*.61,.21));
      const flame=lit?range(.81,1.26):.65;
      const mat=lit?8:9;
      if(arch){
        for(let j=0;j<8;j++){
          const a=PI*j/8,b=PI*(j+1)/8;
          indices.push(vertex(f(0,h*.29,.42),.5,.5,mat,flame),
            vertex(f(w*.5*cos(a),h*.29+w*.48*sin(a),.42),.5+.47*cos(a),.6-.43*sin(a),mat,flame),
            vertex(f(w*.5*cos(b),h*.29+w*.48*sin(b),.42),.5+.47*cos(b),.6-.43*sin(b),mat,flame));
        }
      }
      const top=h*(arch?.29:.48),bot=-h*.46,q=w*.48;
      facet(mat,flame,f(-q,top,.43),f(q,top,.43),f(q,bot,.43),f(-q,bot,.43));
      if(w>=3.7){
        facet(7,.82,f(-g,bot,.65),f(g,bot,.65),f(g,bot-.85,.65),f(-g,bot-.85,.65));
        if(lit&&w>5)facet(9,.8,f(-.27,top,.66),f(.27,top,.66),f(.27,bot,.66),f(-.27,bot,.66));
      }
    }
    function roof(p,w,h,d,high,bright,material=1){
      const l=-w*.56,r=-l,f=-d*.59,b=-f;
      const z=range(-.07,.07)*d;
      const a=p(l,h+high,z),u=p(r,h+high,z);
      const q=p(l,h-.4,f),v=p(r,h-.4,f),g=p(l,h-.4,b),j=p(r,h-.4,b);
      facet(material,bright*1.26,a,u,v,q,.04,1.26,.77);
      facet(material,bright*.79,u,a,g,j);
      facet(3,bright*.86,a,q,g);
      facet(0,bright*.82,u,v,j);
      facet(9,.79,q,v,p(r,h-1.42,f),p(l,h-1.42,f));
      facet(7,bright*.78,p(l,h+high+.56,z),p(r,h+high+.56,z),p(r,h+high-.36,z-.85),p(l,h+high-.36,z-.85));
    }
    function home(x,y,width){
      const w=width,h=w*range(.47,.81),d=w*range(.56,1.14);
      const p=frame(x,y,range(.18,1.25)*(rand()>.49?1:-1)),power=range(.62,1.19);
      const warm=rand()>.39;foot(x,y,w*.97,.81);
      wall(p,w,h,d,rand()>.57?0:10,power);
      roof(p,w,h,d,w*range(.23,.49),power,rand()>.19?1:6);
      const n=w>20?3:2;
      for(let j=0;j<n;j++)windowAt(p,((j+.5)/n-.5)*w,h*.56,-d*.5,max(1.5,w*.105),h*.34,warm&&rand()>.21);
      windowAt(p,0,h*.54,w*.5,w*.115,h*.36,rand()>.69,true);
      if(w>17&&rand()>.62){
        const q=(a,b,c)=>p(a+w*.26,b+h*.92,c+d*.27);
        wall(q,w*.124,w*.48,w*.143,0,.68);
      }
    }
    for(let j=0;j<4;j++){
      for(let x=-382+rand()*30;x<1990;){
        const w=range(10.2,17.2)+j*5.63;
        const y=533+29.3*j+signed()*9+12*sin(x*.022+j*.46)-max(0,254-abs(x-1110))*(.159-.018*j);
        if(!(x>466&&x<641&&y>550)&&!nearRiver(x,y,w*.69)&&rand()>.14)home(x,y,w);
        x+=w*range(1.13,1.86);
      }
    }
    // Nave, chapel, belfry and a four-sided copper spire.
    {
      const p=frame(559,603,-.36);
      foot(553,611,84,.83);foot(514,618,38,.91);foot(585,625,39,.91);
      wall(p,98,54,48,0,1.07);roof(p,98,54,48,28,.98);
      for(let i=0;i<5;i++)windowAt(p,-32+16*i,30,-24,5.2,15,i===0||i===3,false,true);
      const a=frame(589,621,.62);
      wall(a,40,44,38,0,1.03);roof(a,40,44,38,21,1.05);
      windowAt(a,-1,27,-19,6,18,true,false,true);
      windowAt(a,0,25,20,6,16,false,true,true);
      const b=frame(520,615,-.50);
      wall(b,34,112,33,2,.88);
      for(let i=0;i<2;i++){
        windowAt(b,-6.7+i*13.4,93,-16.5,5.3,16,i===0,false,true);
        windowAt(b,-6.7+i*13.4,93,17,4.9,14,false,true,true);
      }
      windowAt(b,0,18,-16.5,10.7,35,false,false,true);
      windowAt(b,0,60,-16.5,4.6,8.1,true,false,true);
      for(const y of [109,112,76]){
        const ledge=(u,v,z)=>b(u,v+y,z);
        const size=y===76?35:38;
        facet(7,1,ledge(-size/2,1.1,-size/2),ledge(size/2,1.1,-size/2),ledge(size/2,-.8,-size/2),ledge(-size/2,-.8,-size/2));
        facet(7,.64,ledge(size/2,1.1,-size/2),ledge(size/2,1.1,size/2),ledge(size/2,-.8,size/2),ledge(size/2,-.8,-size/2));
      }
      const tip=b(-.28,233,.2);
      const eaves=[[-20,-20],[20,-20],[20,20],[-20,20]];
      for(let j=0;j<4;j++){
        const [x,z]=eaves[j],[u,v]=eaves[(j+1)%4];
        facet(1,[1.26,.69,.72,1][j],b(x,111,z),b(u,111,v),tip,null,.03,.97,2.46);
        facet(7,j===0?1.07:.65,b(x*1.01,112,z*1.01),b(x*.92+u*.08,112,z*.92+v*.08),tip);
      }
      facet(9,1,b(-.92,227,.2),b(.63,227,.2),b(.22,244,.2),b(-.61,244,.2));
    }
    const buildingsEnd=indices.length;

    // Knots give the centre and radius of each curved branch. A rotating
    // ring of vertices encloses the cross section. Different faces emerge
    // as the camera passes the tree. They share XYZ and wind at the seam.
    function sweep(knots,z,segments,sides,phase,material,lum,detail=0){
      const count=knots.length-1,bias=range(.12,.79);
      const twist=.6*sin(phase),radiusZ=range(.69,1.11);
      function sample(t,k){
        const r=t*count,i=min(count-1,floor(r)),v=r-i;
        const a=knots[max(0,i-1)][k],b=knots[i][k],c=knots[i+1][k],d=knots[min(count,i+2)][k];
        return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)));
      }
      const mode=segments>16,stem=z/F;
      const distance=abs(knots[0][1]-knots[count][1]);
      let start=vertices.length/10;
      for(let i=0;i<=segments;i++){
        const t=i/segments;
        const x=sample(t,0),y=sample(t,1),w=max(.08,sample(t,2));
        const zz=z+stem*((knots[0][2]*.44+2.3)*sin(phase+t*4.26)+.84*w*sin(phase+t*8.13));
        const hub=back(x,y,zz);
        const turn=twist*t+sin(phase+t*7)*.17;
        const wind=t*t*min(1,distance/287);
        for(let k=0;k<=sides;k++){
          const u=k/sides;
          const a=tau*u+turn;
          const flute=1+.094*sin(6*a+phase+t*11)+.071*cos(3*a-phase-t*6.5);
          const r=w*flute*(1+.075*sin(t*34+phase+7*a)+.056*cos(27*t+3*a));
          const dx=cos(a),dz=sin(a);
          const p=add(hub,[r*dx*stem,(mode?1.04:.47)*stem*sin(t*71+5*a),radiusZ*r*dz*stem]);
          const glaze=.79+.33*dx+.14*(-dz)+.098*sin(5*a-6*t+phase)+.19*sin(t*11+a*4);
          const j=vertex(p,bias+u*(detail?3.9:1.85),bias+t*max(1,distance/125),material,
            lum*(glaze+.19*flute),.28*(.5+.5*dx),wind,phase);
          if(k&&i)quad(j-sides-2,j-sides-1,j,j-1);
        }
      }
      // Thin, tapered paint ridges attached to the surface of large branches.
      // No billboards. The dark side also has broken, ochre-lit needles.
      if(detail){
        function mark(i,j){
          const a=(start+i*(sides+1)+((j+sides)%sides))*10;
          return [vertices[a],vertices[a+1],vertices[a+2]];
        }
        for(let n=0;n<detail;n++){
          const i=floor(range(.04,.9)*segments),j=floor(rand()*sides);
          const end=min(segments,i+1+floor(rand()*segments*.132));
          const d=range(.13,.47);
          const s=rand()<.13?7:rand()<.49?11:4;
          let last=-1;
          for(let m=i;m<=end;m++){
            const t=(m-i)/(end-i);
            const u=mark(m,j),v=mark(m,j+1);
            const outward=stem*(.55+3.31*sin(PI*t));
            const angle=tau*j/sides+twist*(m/segments);
            const shift=[outward*cos(angle),0,outward*radiusZ*sin(angle)];
            const f=m/segments;
            const weight=min(1,distance/287)*f*f;
            const spread=.03+d*sin(t*PI);
            const base=vertex(add(u,shift),.2,t,s,.67+.23*sin(j+phase),0,weight,phase);
            vertex(add(u.map((x,k)=>mix(x,v[k],spread)),shift),.34,t,s,.86,0,weight,phase);
            if(last>=0)quad(last,last+1,base+1,base);
            last=base;
          }
        }
      }
    }
    function grove(x,y,rise,width,power){
      const z=depth(x,y);foot(x,y,width*.82,.64);
      const n=rise<30?3:rise<69?4:5;
      const phase=rand()*tau;
      for(let k=0;k<n;k++){
        const x0=x+signed()*width*.39,h=k===0?rise:rise*range(.48,.88);
        const w=width*range(.16,.33),q=range(-.17,.17)*h;
        const type=rand()<.48?4:rand()<.7?11:6;
        const sk=range(.4,1.3);
        sweep([[x0,y+9,w*.32],[x0+q*.39,y-h*.23,w*.77],[x0+q*.77,y-h*.6,w],
          [x0+q*.58,y-h*.81,w*.62],[x0+q,y-h,.18]],
          z+signed()*z*width/(2*F),rise<42?5:8,rise<42?5:7,phase+k*sk,type,power);
      }
    }
    for(let i=0;i<329;i++){
      const x=range(-399,2000),y=range(512,671)-max(0,250-abs(x-1132))*.125;
      if(x>468&&x<642&&y>546||nearRiver(x,y,11))continue;
      const h=range(10,42)*(.72+max(0,(y-492)/203));
      grove(x,y,h,h*range(.59,1.16),range(.62,1.32));
    }
    for(let i=0;i<74;i++){
      const x=range(-167,1616),y=range(672,802)+14*sin(x*.032);
      if((x>305&&x<660&&y<752)||nearRiver(x,y,26))continue;
      const h=range(31,97);
      grove(x,y,h,h*range(.65,1.12),range(.74,1.18));
    }
    const groveEnd=indices.length;
    function flames(x,y,size,bend,n=7){
      const h=size*371;
      for(let i=0;i<n;i++){
        const a=(i%2?1:-1)*size*(i+1)*7.7;
        const d=h-i*size*42;
        const w=(28-i*1.9)*size;
        const X=x+bend*d;
        const points=[[x,y+25,w],[x+a*.58,y-.24*d,1.27*w],[x+a*.77,y-.41*d,w*1.11],
          [x+a*.86+bend*d*.72,y-.63*d,w*.69],[X+a*.79+signed()*size*8,y-.84*d,w*.36],
          [X+a,y-d,.11]];
        sweep(points,depth(x,y)+signed()*26,24,10,i*.77+x*.33,4,1.06,23);
      }
    }
    flames(998,652,.848,-.145);flames(978,687,.48,.057,5);
    flames(1120,638,.53,.048,5);flames(1676,666,.73,-.071);
    flames(1831,614,.49,-.12,6);flames(-185,664,.82,.164,6);
    const branches=[
      [[96,836,51],[116,682,43],[137,601,17],[134,552,6],[142,493,.25]],
      [[280,823,53],[321,710,43],[311,622,18],[335,571,14],[377,529,.2]],
      [[197,835,40],[163,721,39],[177,566,33],[173,472,14],[156,381,.16]],
      [[233,820,66],[222,653,60],[209,474,34],[225,398,29],[211,347,16],[192,244,.11]],
      [[228,815,76],[264,650,59],[246,513,41],[235,416,38],[244,356,25],[243,297,17],[218,231,14],[209,172,5.8],[213,88,.16]],
      [[139,816,44],[179,681,52],[136,581,18],[159,529,15],[163,468,9],[155,384,7],[181,273,.16]],
      [[255,836,67],[247,683,47],[256,600,39],[262,501,23],[266,437,17],[284,365,.13]],
      [[311,818,36],[318,705,26],[294,623,28],[307,510,15],[299,461,.16]],
      [[198,830,65],[190,650,39],[201,598,34],[212,495,18],[192,427,.19]],
      [[134,824,48],[168,698,44],[159,608,37],[182,534,18],[192,418,7],[173,358,.19]],
      [[282,845,46],[281,731,53],[256,657,22],[243,541,13],[237,495,8],[257,436,.23]],
      [[201,856,51],[216,734,58],[226,621,36],[202,563,21],[218,512,15],[222,458,.1]],
      [[315,826,58],[332,716,26],[305,651,23],[299,596,7],[285,554,.13]],
      [[155,849,73],[165,752,53],[154,665,27],[157,618,19],[125,519,7],[129,462,.14]]
    ];
    branches.forEach((p,i)=>sweep(p,481-i*6.9,57,16,i*1.544,4,.98+rand()*.4,230));
    const opaqueCount=indices.length;
    for(const [f,w,h,r] of lamps){
      const a=vertex(f(-w,h,.96),-1,-1,12,r);
      vertex(f(w,h,.96),1,-1,12,r);vertex(f(w,-h,.96),1,1,12,r);vertex(f(-w,-h,.96),-1,1,12,r);
      quad(a,a+1,a+2,a+3);
    }
    return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices),opaqueCount,mask};
  }


  function dolly(q,time,x,y,reduced,advance=0){
    const s=q*(1-q)*4;
    if(reduced)return [0,-20*(1-q),0,0,-56*(1-q),10*(1-q)-advance*14];
    // The eye crosses the church square on the outward arc, changes height
    // above the river, and returns by the opposite side of the church.
    const swing=sin(time*.756-3.41);
    const ex=s*39*swing+q*(27*sin(.55*time-1.47)+28*x)+advance*4;
    const ey=-20*(1-q)+s*(7+8*cos(.87*time-.62))+q*(9+6*sin(.83*time)+9*y)+advance*9;
    const ez=22*q+137*advance+q*(9*sin(.654*time-1.11)+7*y);
    // Turn toward the village so the near cypress sweeps faster than the spire.
    return [ex,ey,ez,.061*Math.tanh(ex/(75-ez*.05)),-56*(1-q),10*(1-q)-advance*14];
  }
  const vs=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 surface;
    layout(location=2) in vec2 illumination;
    layout(location=3) in vec2 sway;
    uniform vec4 rect;
    uniform vec4 eye;  // XYZ eye, yaw
    uniform vec4 lens; // principal point, time, breeze
    out vec2 uv;
    out vec2 light;
    out vec3 surfacePoint;
    out float rangeZ;
    flat out int mat;
    void main(){
      vec3 v=position-eye.xyz;
      if(sway.x>0.){
        v.x+=sway.x*lens.w*(1.11*sin(lens.z*.95+position.y*.024+sway.y)+.51*sin(lens.z*1.71+position.z*.022));
        v.z+=sway.x*lens.w*.72*sin(lens.z*1.1+sway.y);
      }
      float c=cos(eye.w),s=sin(eye.w);
      v.xz=mat2(c,-s,s,c)*v.xz;
      vec2 ndc=2.*((lens.xy-rect.xy)*v.z+884.*v.xy)/rect.zw-vec2(v.z);
      gl_Position=vec4(ndc,1.014*v.z-76.,v.z);
      surfacePoint=v;
      uv=surface.xy;mat=int(round(surface.z));
      light=illumination;rangeZ=v.z;
    }`;
  const fs=`#version 300 es
    precision highp float;
    uniform sampler2D valley,lowlands,river,paints,shade,stroke;
    uniform vec4 lens;
    uniform vec4 weather;
    in vec2 uv;
    in vec2 light;
    in vec3 surfacePoint;
    in float rangeZ;
    flat in int mat;
    out vec4 pixel;
    vec2 fold(vec2 coord){return 1.-abs(mod(coord,2.)-1.);}
    void main(){
      float t=lens.z;
      if(mat<0){
        // The far ridges and the river are painted onto the same rolling ground.
        vec2 loc=uv;
        if(loc.y>833.)loc.y=833.-abs(mod(loc.y-833.+141.,282.)-141.);
        if(loc.x< -389.||loc.x>1949.)loc.x=-389.+2338.*fold(vec2((loc.x+389.)/2338.)).x;
        vec2 q=(loc-vec2(-400.,234.))/vec2(2360.,606.);
        vec4 land=texture(valley,q);
        if(land.a<.016)discard;
        float distanceFog=smoothstep(770.,1780.,rangeZ);
        float glow=.23*exp(-abs(q.y-.23)*7.4)+.096*distanceFog;
        land.rgb=mix(land.rgb,land.a*vec3(.28,.485,.77),glow);
        vec2 h=(loc-vec2(-400.,340.))/vec2(2360.,500.);
        float riverMask=texture(river,(loc-vec2(600.,476.))/vec2(544.,368.)).a;
        float wave=sin(loc.y*.47+t*1.87)+.53*cos(.28*loc.y+.045*loc.x-t);
        h.x+=weather.x*riverMask*.00051*wave;
        vec4 meadow=texture(lowlands,h);
        vec4 c=meadow+land*(1.-meadow.a);
        c.rgb+=vec3(.029,.066,.083)*riverMask*weather.x*(.38+.32*wave);
        c.rgb*=1.-.31*smoothstep(652.,819.,loc.y);
        c.rgb*=1.-.83*texture(shade,h).a;
        pixel=c;return;
      }
      if(mat==12){
        float halo=exp(-4.95*dot(uv,uv))*(.84+.11*sin(t*1.33+rangeZ));
        pixel=vec4(weather.y*vec3(.78,.412,.051)*halo*.76,0.);return;
      }
      vec2 tile=vec2(float(mat%4),float(mat/4));
      vec2 p=(tile+.021+.958*fold(uv))/vec2(4.,3.);
      vec3 paint=texture(paints,p).rgb;
      vec3 N=cross(dFdx(surfacePoint),dFdy(surfacePoint));
      N*=inversesqrt(max(1.e-13,dot(N,N)));
      if(N.z>0.)N=-N;
      vec3 key=normalize(vec3(.67,-.83,-.38));
      float moonlight=max(0.,dot(N,key));
      float level=light.x*.98;
      bool foliage=mat==4||mat==5||mat==11||mat==6;
      vec2 ht=vec2(uv.y*.41,uv.x*(foliage?.88:.54)+sin(uv.y*12.6+uv.x*16.)*(foliage?.032:.009));
      vec3 bristle=texture(stroke,ht).rgb;
      float grain=(bristle.r-.47)*.81+(bristle.g-.5)*.51+(bristle.b-.5)*.135;
      if(mat!=8){
        paint+=grain*vec3(.13,.207,.232);
        paint*=.96+.185*sin(uv.x*13.6+uv.y*6.)+.13*cos(uv.y*7.+.7);
        if(foliage){
          float knife=smoothstep(.24,.48,grain);
          paint+=vec3(.14,.13,.076)*knife;
          paint+=vec3(.011,.012,.007);
        }
        if(mat==1)paint*=vec3(.78,.80,.81);
      }
      float haze=smoothstep(465.,1430.,rangeZ);
      float cool=smoothstep(349.,830.,rangeZ);
      vec3 c=paint*level;
      c+=vec3(.07,.115,.17)*max(0.,level-.96)*.34;
      if(mat==8){
        float intensity=.92+.079*sin(t*1.47+rangeZ*.243);
        c=mix(vec3(.045,.051,.086),vec3(1.,.86,.44)*.35+c*.88,intensity*weather.y);
      }else{
        // Pick out moon-facing leaves, slates and walls. Keep the shadow
        // planes deep, then soften contrast as the slopes recede.
        float flank=pow(1.-abs(N.z),2.)*moonlight;
        float nearField=1.-smoothstep(395.,1040.,rangeZ);
        c*=mix(.82,1.22,moonlight);
        c+=vec3(.039,.082,.132)*moonlight*nearField*(foliage?.71:.39);
        c+=vec3(.084,.132,.166)*flank*(foliage?.71:.89);
        c+=light.y*vec3(.095,.056,.022);
        c=mix(c,vec3(.13,.225,.37),.32*haze);
        c=mix(c,c*vec3(.82,.94,1.08),.58*cool);
      }
      pixel=vec4(c,1.);
    }`;
  function prepare(gl,owner,scene){
    const model=build(scene);
    const vao=NocturneStream.upload(gl,model.vertices,model.indices,[3,3,2,2]);
    const program=NocturneStream.program(gl,vs,fs);
    const u=Object.fromEntries(['rect','eye','lens','weather','valley','lowlands','river','paints','shade','stroke']
      .map(k=>[k,gl.getUniformLocation(program,k)]));
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,model.mask);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(u.shade,5);gl.uniform1i(u.stroke,9);
    gl.uniform1i(u.valley,2);gl.uniform1i(u.lowlands,3);gl.uniform1i(u.river,8);gl.uniform1i(u.paints,4);
    gl.useProgram(owner);
    gl.uniform1i(gl.getUniformLocation(owner,'country'),11);
    const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const q of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.LINEAR);
    for(const q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);
    let width=0,height=0;
    function resize(){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      if(w===width&&h===height)return;
      width=w;height=h;
      gl.activeTexture(gl.TEXTURE11);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,width,height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Valley buffer');
    }
    const count=model.indices.length,opaque=model.opaqueCount;
    const draw=(view,time,settings)=>{
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      resize();
      gl.viewport(0,0,width,height);
      gl.clearColor(0,0,0,0);gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
      gl.useProgram(program);gl.bindVertexArray(vao);
      const [x,y,w,h]=view.port;
      const [a,b,c,d]=view.planes[0],sx=c/2360,sy=d/760;
      const [ex,ey,ez,yaw,ox,oy]=view.eye;
      gl.uniform4f(u.rect,(x-.04*w-a)/sx-400,(y-.055*h-b)/sy-206,w*1.08/sx,h*1.11/sy);
      gl.uniform4f(u.eye,ex,ey,ez,yaw);
      gl.uniform4f(u.lens,550+ox,350+oy,time,+settings.flow);
      gl.uniform4f(u.weather,+settings.ripples,+settings.village,+settings.deep,+settings.starlight);
      gl.drawElements(gl.TRIANGLES,opaque,gl.UNSIGNED_INT,0);
      if(settings.village){
        gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
        gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES,count-opaque,gl.UNSIGNED_INT,opaque*4);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.useProgram(owner);
    };
    draw.faces=count/3;
    return draw;
  }
  return {prepare,dolly};
})();
