/* 画布的分层、光线与动画。画室在启动时运行，渲染器只使用它交付的笔触。 */
const Nocturne=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const motion=NocturneMotion,{ease,over}=motion;
  const rand=Math.random, TAU=2*Math.PI;
  const {sin,cos,pow,round,hypot,max,min,abs,exp,floor}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const sat=t=>max(0,min(1,t));
  const smooth=(a,b,t)=>{const q=sat((t-a)/(b-a));return q*q*(3-2*q)};

  const landscape=starryLandscape(1.6);
  const [moonX,moonY]=NocturneInspect.moon;
  const stars=landscape.stars.flatMap(([x,y,r],i)=>{
    const a=127+.44*x,b=54.5+.44*y;
    return i===9||a<146||a>818||b<74||(a>352&&b>149)?[]:[[a,b,r*.42]];
  });
  const themes=NocturneInk.palette.map(p=>p.shades.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)));

  function makeCanvas(w,h) {return Object.assign(document.createElement('canvas'),{width:w,height:h})}
  function context(el,w,h,scale=2){
    el.width=round(w*scale);el.height=round(h*scale);
    const c=el.getContext('2d');c.scale(scale,scale);return c;
  }
  function color(value,a){return 'rgba('+NocturnePalette.rgb(value)+','+sat(a)+')'}
  function glow(c,x,y,r,alpha=1,col='255,203,82'){
    if(alpha<.006||r<.1)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color(col,alpha));g.addColorStop(.23,color(col,.6*alpha));
    g.addColorStop(.55,color(col,.18*alpha));g.addColorStop(1,color(col,0));
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  const diamond=new Path2D('M0 -1 C.08 -.14 .14 -.14 .83 0 C.14 .1 .08 .13 0 1 C-.08 .13 -.14 .1 -.83 0 C-.14 -.14 -.08 -.14 0 -1Z');
  function glint(c,x,y,r,a=1,angle=0,hot=false){
    if(r<=.09||a<=.01)return;
    glow(c,x,y,r*2.55,a*.59);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    c.fillStyle=color(hot?'255,255,246':'255,240,172',a);c.fill(diamond);c.restore();
  }
  function drawAll(scale,got,mode=null,last='lamps'){
    return new Promise((resolve,reject)=>{
      let worker,href,complete=false;
      const cleanup=()=>{worker?.terminate();if(href)URL.revokeObjectURL(href)};
      function fallback(){
        if(complete)return;
        cleanup();
        try{paintNight(scale,got,makeCanvas,mode);complete=true;resolve()}catch(e){reject(e)}
      }
      // Let the HTML finish loading before starting a main-thread paint.
      // The workerless path yields between expensive groups as well.
      if(!window.OffscreenCanvas||!window.Worker){setTimeout(fallback,0);return}
      try{
        const run=function(scale,mode){
          paintNight(scale,(name,canvas)=>{
            const bitmap=canvas.transferToImageBitmap();
            postMessage({name,bitmap},[bitmap]);
          },(w,h)=>new OffscreenCanvas(w,h),mode);
        };
        const code=[paintNight,paintLandscape].map(fn=>fn.toString()).join('\n')
          +'\n;('+run.toString()+')('+scale+','+JSON.stringify(mode)+');';
        href=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        worker=new Worker(href);
        worker.onmessage=({data:{name,bitmap}})=>{
          if(complete)return;
          got(name,bitmap);
          if(name===last){complete=true;cleanup();resolve()}
        };
        worker.onerror=e=>{e.preventDefault();fallback()};
      }catch(e){fallback()}
    });
  }

  // GPU: pigment highlights follow the path tangent. Warm tones are protected
  // when recolouring the cobalt sky. All RGB calculations use straight colour.
  const vert=`#version 300 es
  out vec2 uv;
  void main() {
    vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=vec2(xy.x,1.-xy.y);
    gl_Position=vec4(xy*2.-1.,0.,1.);
  }`;
  const frag=`#version 300 es
  precision highp float;
  uniform sampler2D painted;
  uniform vec4 tune;
  in vec2 uv;
  out vec4 pixel;
  ${NocturnePigment.shader}
  ${NocturneStream.sources}
  void main(){
    vec2 p=uv*vec2(236.,440.);
    vec4 base=texture(painted,uv);
    if(base.a<.002){pixel=vec4(0);return;}
    vec3 c=flowing(base.rgb/base.a,uv,edgeBox);
    float isGold=smoothstep(.04,.47,c.r-c.b);
    c=wash(c,p);
    float theta=atan(p.y-220.,max(.01,216.-p.x));
    float s=.5+.5*cos(5.3*theta-1.68*tune.x);
    float z=.5+.5*sin(8.*theta+1.86*tune.x+.05*p.x);
    c+=tune.z*tune.w*(vec3(.32,.22,.057)*isGold*s+vec3(.055,.104,.14)*z*z*smoothstep(.15,.6,c.b));
    pixel=vec4(clamp(c*1.08,vec3(0.),vec3(1.))*base.a,base.a);
  }`;
  function createRenderer(canvas,layer,scale){
    canvas.width=round(236*scale);canvas.height=round(440*scale);
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false,powerPreference:'high-performance'});
    if(!gl)return cpu(canvas,layer);
    let tune,applyDye,stream;
    function init(){
      const program=NocturneStream.program(gl,vert,frag);
      gl.useProgram(program);applyDye=NocturnePigment.link(gl,program);
      tune=gl.getUniformLocation(program,'tune');
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(program,'painted'),0);
      stream=NocturneStream.make(gl,program,null,true);
    }
    try{init()}
    catch(error){
      console.warn('弦月切换为软件绘制',error.message);
      const next=canvas.cloneNode(false);canvas.replaceWith(next);
      return cpu(next,layer);
    }
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',init);
    const render=(t,o,theme)=>{
      if(gl.isContextLost())return;
      stream(t,o);applyDye(theme);
      gl.uniform4f(tune,t,+o.flow,+o.moonArc,+o.sheen);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    render.gpu=true;
    return render;
  }

  // Canvas-only path for machines with hardware acceleration disabled.
  function cpu(el,layer,lamps){
    const c=el.getContext('2d',{willReadFrequently:true}),w=el.width,h=el.height;
    let prev='';
    return (t,o,theme)=>{
      const key=[theme.id,o.village,o.deep,o.starlight].join('/');
      if(key===prev)return;prev=key;
      c.clearRect(0,0,w,h);c.drawImage(layer,0,0,w,h);
      if(lamps&&o.village)c.drawImage(lamps,0,0,w,h);
      const img=c.getImageData(0,0,w,h),d=img.data,col=themes[theme.id];
      const lut=Array.from({length:256},(_,k)=>{
        const v=k/255;
        return [0,1,2].map(i=>mix(mix(mix(col[0][i],col[1][i],smooth(.055,.245,v)),col[2][i],smooth(.22,.51,v)),col[3][i],smooth(.48,.79,v))*mix(.31,1,smooth(0,.135,v))*255);
      });
      const dye=NocturnePalette.heat,k=theme.id*12;
      const hot=Array.from({length:256},(_,q)=>[0,1,2].map(i=>{
        const v=q/255,j=k+i;
        return mix(mix(mix(dye[j],dye[j+3],smooth(.08,.49,v)),dye[j+6],smooth(.45,.84,v)),dye[j+9],smooth(.82,.995,v))*255;
      }));
      for(let i=0;i<d.length;i+=4) {
        if(!d[i+3])continue;
        const q=round(d[i]*.125+d[i+1]*.515+d[i+2]*.36),cool=smooth(-10,43,d[i+2]-d[i]);
        const power=lamps&&!o.starlight&&d[i]-d[i+2]>65?.55:(!o.deep?1.24:1.03);
        const warm=theme.id?smooth(4,60,d[i]-d[i+2])*smooth(15,71,d[i]):0;
        for(let j=0;j<3;j++)d[i+j]=mix(mix(d[i+j],lut[q][j],theme.id?cool:0),hot[q][j],warm)*power;
      }
      c.putImageData(img,0,0);
    };
  }
  function atmosphere(){if(!document.documentElement.matches('.native,.embedded'))nightWallpaper(document.getElementById('backdrop'));}

  // Each coloured trace has its own head, tail and time offset. The buffers
  // of the sky, cypress, moon and foreground are never external pictures.
  function fire(c,x,y,dir,alpha,r){
    if(alpha<.004)return;
    glow(c,x,y,3.45*r,.48*alpha,'255,164,46');
    glow(c,x,y,1.78*r,.84*alpha,'255,222,120');
    glint(c,x,y,r,alpha,dir+.17,true);
    c.save();c.translate(x,y);c.rotate(dir);
    c.fillStyle=color('255,255,246',alpha);
    c.beginPath();c.ellipse(-r*.12,0,r*.32,r*.16,0,0,TAU);c.fill();
    c.restore();
  }
  function trace(c,x,y,a,b,r,alpha,col,w=1){
    const d=hypot(a-x,y-b);
    if(d<.25)return;
    const angle=Math.atan2(y-b,x-a);
    c.save();c.translate(x,y);c.rotate(angle);
    for(const [width,hue,opacity,offset] of [[w*4,'255,185,60',.24,0],[w*1.45,col,.81,0],[w*.52,'255,255,241',1,0],[w*.43,col,.56,2.65],[w*.38,col,.63,-2.35]]){
      const g=c.createLinearGradient(-d,0,0,0);
      g.addColorStop(0,color(hue,0));g.addColorStop(.61,color(hue,.43*alpha*opacity));g.addColorStop(1,color(hue,alpha*opacity));
      c.fillStyle=g;c.beginPath();c.moveTo(-d,offset);
      c.quadraticCurveTo(-d*.31,offset-width*.4,0,-width*.63);
      c.lineTo(0,width*.64);c.quadraticCurveTo(-d*.37,offset+width*.45,-d,offset);c.fill();
    }
    c.restore();
    fire(c,x,y,angle,alpha,r);
  }
  function orbit(c,x,y,r,angle,length,alpha=1,weight=1){
    const xx=x+cos(angle)*r,yy=y+sin(angle)*r;
    for(let i=0;i<14;i++){
      c.beginPath();c.arc(x,y,r,angle-length+length*i/14,angle-length+length*(i+1)/14+.004);
      c.strokeStyle=color('255,229,143',alpha*(i/14)**1.7);
      c.lineWidth=(.4+1.3*i/14)*weight;c.stroke();
    }
    glint(c,xx,yy,4.6*weight,alpha,angle,true);
  }
  const rim=[motion.courses[0],motion.track([[837,274],[828,286],[813,306],[778,337],[722,360],
    [657,378],[600,382],[519,372],[456,358],[413,360],[370,374],[330,379],[263,375],[203,372],[180,386]])];
  const farEdge=motion.track([[858,81],[841,94],[824,125],[797,154],[770,166]]);
  function point(path,t){return motion.at(path.tx?path:motion.track(path),t)}
  function ribbon(c,path,t,span=.15,alpha=1,weight=1,shade='255,231,154',head=true){
    if(t<0||t>1+span)return;
    for(let j=0;j<20;j++){
      const u=t-span+span*j/20,v=u+span/20;
      if(u<0||v>1)continue;
      const a=point(path,u),b=point(path,v);
      c.strokeStyle=color(shade,alpha*(j/20)**1.5);
      c.lineWidth=(.51+.81*j/20)*weight;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
    }
    if(head&&t<=1)glint(c,...point(path,t),3*weight,alpha*min(1,6*t,(1-t)*8),0,true);
  }


  function setup(state,hooks) {
    const el=$('stage'),rig=$('rig'),tools=$('tools'),art=$('art'),arc=$('arc'),veil=$('vellum'),picture=$('picture');
    const scale=min(2.5,max(1.5,Math.ceil((state.zoom||1)*window.devicePixelRatio*2)/2));
    const layers={};
    const halo=context($('lights'),900,440,scale);
    const tide=context($('tide'),236,440,scale);
    const spell=context($('spell'),900,440,min(scale,2));
    const ball=context($('orbPaint'),120,120,2.5);
    let renderSky,renderRail,lastDye,visible=false,phase=null;
    const props=layers;
    let inspection;
    function inspectCommand(type){
      if(phase?.kind!=='inspect')return false;
      const now=performance.now();
      if(type==='end'||type==='leave'){
        if(!inspection){settle('inspect');return true}
        if(phase.exit==null){
          const paused=phase.freeze!=null;
          const {t}=inspectionTime(now);
          phase.landing=NocturneInspect.landing(t,state.reduced,type==='leave',paused);
          phase.exit=now;phase.freeze??=now;
          if(paused)prevDraw=now;
        }
      }else if(phase.exit==null){
        if(phase.freeze==null)phase.freeze=now;
        else {phase.start+=now-phase.freeze;phase.freeze=null;prevDraw=now}
      }
      el.dataset.paused=String(phase?.freeze!=null);
      return true;
    }
    let active=false,clock=0,activeAt=-2000,spellPainted=true;
    let aimX=0,aimY=0,yaw=0,pitch=0,frameId,prevDraw=0;
    let sx=0,sy=0;
    const moonButton=$('inspect');
    function positionSky(dx,dy){
      if(dx===sx&&dy===sy)return;
      sx=dx;sy=dy;
      moonButton.style.translate=sx||sy?sx.toFixed(3)+'px '+sy.toFixed(3)+'px':'';
    }
    const dust=Array.from({length:102},(_,i)=>({x:137+rand()*713,y:65+rand()*302,s:rand()*4+1,r:.47+rand()*1.74,p:rand()*TAU,i}));
    const meteors=[],particles=[];
    let nextMeteor=2.7,moonAt=-100,dirty=true;
    const getParams=()=>state.settings;
    const clockColor=NocturnePigment.timeline(state);
    let ink=NocturnePalette.solid[state.theme],lastTone={base:state.theme,n:0};
    function colors(now){
      const frame=clockColor(now);
      lastTone=frame;ink=NocturnePalette.set(frame);
      return frame;
    }
    function paintBall(c,x,y,t,alpha=1,r=1){
      NocturneOrb.draw(c,x,y,t,sat(alpha),r,lastTone,ink);
    }
    function burst(x,y,count=16,cool=false){
      if(state.reduced)return;
      for(let i=0;i<count;i++){
        const theta=TAU*rand(),v=9+rand()*51;
        particles.push({x,y,cool,vx:cos(theta)*v,vy:sin(theta)*v-14,age:0,life:rand()*.44+.39,r:.6+rand()*2.3});
      }
      if(particles.length>170)particles.splice(0,particles.length-170);
      dirty=true;
    }
    function sparks(c,dt){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.age+=dt;
        const a=p.age/p.life;
        if(a>1){particles.splice(i,1);continue}
        const x=p.x+p.vx*p.age,y=p.y+p.vy*p.age+12*p.age*p.age;
        const f=.87*sin(Math.PI*pow(a,.51));
        if(p.cool){
          glow(c,x,y,p.r*2.63,.61*f,'118,183,255');
          c.save();c.translate(x,y);c.rotate(p.age*2);
          c.scale(p.r*.91,p.r*1.2);c.fillStyle=color('183,224,255',f);c.fill(diamond);c.restore();
        }else glint(c,x,y,p.r*(1-a*.49),f,p.age*2,true);
      }
    }
    function meteor(){
      meteors.push({x:545+rand()*257,y:72+rand()*28,l:128+rand()*80,t:0});
      nextMeteor=clock+3.2+rand()*4.63;
      dirty=true;
    }
    // A second, hand-drawn layer is visible even on the Canvas-only route.
    // The navigation hit targets are siblings, so they never drift with the tide.
    function moonlight(t,o,theme){
      const c=tide,layer=$('lune'),paths=motion.moon;
      c.clearRect(0,0,236,440);
      if(state.reduced||(!o.flow&&!o.moonArc)){layer.style.transform='';return}
      const swell=sin(t*.78+.24),hang=cos(t*1.18+.6);
      const dx=1.35*swell+.72*cos(t*1.33),dy=2.85*hang+.92*sin(t*.55);
      const rock=1.05*sin(t*.82-.43)+.29*hang;
      layer.style.transform='translate3d('+dx+'px,'+dy+'px,0) rotate('+rock+'deg)';
      const ice='151,209,255';
      c.save();c.lineCap=c.lineJoin='round';c.globalCompositeOperation='lighter';
      if(o.flow){
        for(let j=0;j<2;j++){
          const p=paths[j];
          for(let i=0;i<42;i++){
            const s=(i*.61803399+t*(.043+(i%7)*.0047)+.06*j)%1;
            const l=5+(i%9)*2.69,off=(i%7-3)*1.68;
            const col=i%12===0&&o.sheen?'255,202,87':ice;
            c.strokeStyle=color(col,(.19+.14*cos(i+t*1.6))*sat(10*s)*sat(12-12*s));
            c.lineWidth=.45+.23*(i%6);c.beginPath();
            for(let k=0;k<=6;k++){
              const n=min(p.length,max(0,p.length*s-l+(l*k)/6)),q=floor(n),r=min(p.length,q+1);
              const drift=off+.78*sin(t+i+k*.65);
              c.lineTo(mix(p.x[q],p.x[r],n-q)-p.ty[q]*drift,mix(p.y[q],p.y[r],n-q)+p.tx[q]*drift);
            }
            c.stroke();
          }
        }
      }
      if(o.moonArc){
        for(let j=0;j<2;j++){
          const q=(t*(j?.152:.177)+.21+j*.39)%1.26;
          const p=paths[j],col=j?ice:'255,212,85';
          ribbon(c,p,q,o.long?.37:.185,.92,1.33,col);
          ribbon(c,p,q-.026,.113,.3,2.04,col,false);
          if(q<=1){
            const [x,y]=motion.at(p,q),a=min(1,12*q,12-12*q);
            glow(c,x,y,17,a*.51,col);glint(c,x,y,5.7,a,t*.4+j,true);
            for(let i=0;i<9;i++){
              const v=q-(i+1)*.014;
              if(v<0)break;
              const [u,w]=motion.at(p,v);
              const h=(i+1)*.81;
              glint(c,u+sin(i*7.3+t)*h,w+cos(i*4.42+t)*h,.98+.53*cos(t+i),.81-i*.075,t,true);
            }
          }
        }
        for(let j=3;j<paths.length;j++){
          const q=(t*(.207+.027*(j%4))+.53*j)%1.39;
          ribbon(c,paths[j],q,.22,.82,.72,ice);
        }
        for(const [x,y,h] of [[156,61,0],[206,31,1.7],[95,331,3.2],[84,239,4.54],[201,404,2.7],[50,254,.64]]){
          const a=.5+.5*sin(t*1.92+h);
          glow(c,x,y,9.5,.25+.26*a);glint(c,x,y,1.37+3.28*a,.22+.69*a,h+t*.37,true);
        }
      }
      c.restore();
    }
    function radiance(t,dt,o,theme){
      const c=halo;
      c.clearRect(0,0,900,440);
      moonlight(t,o,theme);
      if(!renderSky.gpu)motion.wet(c,t,o,theme,true);
      c.globalCompositeOperation='lighter';
      c.save();c.translate(sx,sy);
      if(o.starlight){
        stars.forEach(([x,y,r],i)=>{
          const f=o.twinkle?.53+.21*sin(t*2.35+i*.95)+.15*sin(t*1.04-i*1.33):.54;
          glow(c,x,y,r*2.74,.43*f,'255,184,43');glow(c,x,y,r*1.57,.26*f,'255,234,160');
          if(o.twinkle&&f>.65)glint(c,x+r*.4,y-r*.41,3+r*.55,(f-.65)*3.04,i*.63+.04*t,true);
        });
      }
      if(o.halo){
        glow(c,moonX-3,moonY+3,57,.215+.026*sin(t*1.54),'255,181,62');
        glow(c,moonX-15,moonY+14,29,.28,'255,188,38');
      }
      if(o.moonArc){
        const a=(t+2.37)%8.7;
        if(a<2.79)orbit(c,moonX,moonY,27.8,3.38+a*2.74,1.8,.72*sin(a/2.79*Math.PI),.9);
        if(clock-moonAt<1.4)orbit(c,moonX,moonY,33,(clock-moonAt)*6,2.3,.95*sin((clock-moonAt)*2.24),1.33);
      }
      if(o.constellations){
        for(const path of [
          [[469,92],[504,113],[546,96],[586,120],[612,110],[631,122]],
          [[502,343],[550,330],[591,341],[621,325],[579,314],[550,330]],
          [[783,118],[801,103],[791,82],[762,89]]
        ]){
          c.beginPath();
          for(const p of path)c.lineTo(...p);
          c.strokeStyle='#a4ceff9e';c.lineWidth=.68;c.stroke();
          path.forEach(([x,y],i)=>glint(c,x,y,2.8+.78*sin(t+i*4.5),.94,.2,true));
        }
      }
      c.restore();
      for(const d of dust){
        if(!o.dust&&(!o.starlight||d.i>24))break;
        const x=d.x+5*cos(t*.32+d.p),y=d.y+sin(d.p+t*.59)*6;
        if((x<228&&y>271)||(x>806&&y>238)||(x>749&&y>299))continue;
        const a=o.twinkle?.48+.46*sin(t*d.s*.55+d.p):.64;
        const r=d.r*(o.dust?1.39:.94);
        glint(c,x,y,r,a*(o.dust?.96:.7),d.p-t*.18,false);
      }
      if(o.brush){
        for(let i=0;i<3;i++){
          const line=i===2?farEdge:rim[i],len=(o.long?236:127)/line.length;
          const v=((t*(i===2?81:137)+[267,485,73][i])%(line.length+134))/line.length;
          const strength=i===2?.76:1;
          ribbon(c,line,v-.033,len*.83,.49*strength,3.1,'124,201,255',false);
          ribbon(c,line,v,len,1*strength,1.8,'255,212,103',false);
          ribbon(c,line,v,len*.52,.91*strength,.91,'255,254,230',false);
          if(v<=1){
            const [x,y]=point(line,v),j=round(v*line.length);
            fire(c,x,y,Math.atan2(line.ty[j],line.tx[j]),strength*min(1,j/32,(line.length-j)/(i===0?72:38)),i===2?6.3:8.6);
          }
        }
        if(o.swirl)ribbon(c,[[158,130],[210,154],[250,152],[279,134],[309,121],[337,126],[353,143],[344,158],[327,152],[331,144]],t*.3%1.74,.23,.63,.92,'155,216,255');
      }
      if(o.shooting&&!state.reduced){
        if(clock>nextMeteor)meteor();
        for(let i=meteors.length-1;i>=0;i--){
          const m=meteors[i];m.t+=dt;const q=m.t/1.08;
          if(q>1){meteors.splice(i,1);continue}
          const x=m.x-m.l*q,y=m.y+59*q,trail=o.long?.83:.56;
          trace(c,x,y,x+min(trail,q)*m.l,y-59*min(q,trail),11.2,min(1,5*q,4.4*(1-q)),'255,232,140',1.94);
        }
      }
      c.globalCompositeOperation='source-over';
    }


    const arcInk=$('lune');
    const expandEase=motion.bezier(.3,.04,.18,1);
    let spellRect=[0,0,900,440];
    function fitFlight(dx=0,dy=0,growing=false){
      const x=min(growing?-54:0,floor(dx+350)),y=min(growing?-78:0,floor(dy+101));
      const w=max(growing?1092:900,Math.ceil(dx+551))-x,h=max(growing?582:440,Math.ceil(dy+343))-y;
      if([x,y,w,h].every((p,i)=>p===spellRect[i]))return;
      const canvas=spell.canvas,k=min(scale,2,Math.sqrt(3650000/(w*h)));
      spellRect=[x,y,w,h];
      Object.assign(canvas.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
      canvas.width=round(w*k);canvas.height=round(h*k);
      spell.setTransform(k,0,0,k,-x*k,-y*k);
    }
    function clearEnvelope(){
      for(const e of [rig,arc,picture,tools,veil,art,$('meters'),$('lights')]){
        e.style.removeProperty('opacity');e.style.removeProperty('transform');e.style.removeProperty('clip-path');
        e.style.removeProperty('transform-origin');
      }
      arcInk.style.removeProperty('mask-image');
      for(const b of el.querySelectorAll('#nav>*:not(#find),#actions>*,#page .cell,#page .swatches button,#page .prefs,#page .empty,#foot,.scroll')){
        b.style.removeProperty('opacity');b.style.removeProperty('translate');
      }
      rig.style.opacity='1';
    }
    // Give each row its own start and its own tangent. The stretched wing
    // of the moon arrives before its active icon and before the switches.
    function accents(f){
      const items=phase.items??=Array.from(el.querySelectorAll('#actions>*,#page .cell,#page .swatches button,#page .prefs,#page .empty,#foot,.scroll')).map((node,i)=>{
        const cell=node.classList.contains('cell'),index=i-3;
        const row=cell?floor(index/3):node.id==='foot'?5:i<3?-1:1;
        const col=cell?index%3:i<3?1.6+i*.3:1;
        return {node,row,col,delay:.09*col+.026*abs(row-1)+.023*row};
      });
      for(const {node,row,col,delay} of items){
        const q=over(expandEase,delay,delay+.62,f),x=1-q;
        node.style.opacity=String(smooth(0,.66,q));
        node.style.translate=(-x*(14+col*3.4))+'px '+(x*(row-2)*2.1-sin(Math.PI*q)*3.2)+'px';
      }
    }
    function enterMoon(f,progress){
      const u=over(ease.sail,0,.96,f),k=1-u;
      arc.style.opacity=String(smooth(0,.48,f));
      arc.style.transform='translate3d('+(k*58)+'px,'+(k*-18)+'px,0) rotate('+(k*14)+'deg) scale('+(1-.12*k)+')';
      const edge=-17+123*over(ease.veil,.01,.92,f);
      arcInk.style.maskImage=edge>=100?'':'linear-gradient(171deg,#000 '+edge+'%,transparent '+(edge+19)+'%)';
      const buttons=phase.nav??=[...$('nav').children];
      for(const node of buttons){
        const t=parseFloat(node.style.top)||133;
        const lag=.062+.28*t/354;
        const v=over(ease.rise,lag,lag+.56,progress);
        node.style.opacity=String(smooth(0,.8,v));
        node.style.translate=(11*(1-v))+'px '+(-17*(1-v))+'px';
      }
    }
    const drawing={paintBall,orbit,glint,glow,ribbon,color};
    function drawIn(c,q){
      const {t,transform}=NocturneBloom.pose(q);
      NocturneBloom.shape(q,el,phase);
      const [x,y]=NocturneBloom.entry;
      art.style.transformOrigin=x+'px '+y+'px';
      art.style.transform=transform;
      art.style.opacity=String(smooth(.074,.53,t));
      picture.style.transform='';
      $('lights').style.opacity=String(smooth(1.77,2.56,t));
      const v=over(ease.veil,2.22,2.91,t);
      veil.style.opacity=$('meters').style.opacity=String(v);
      tools.style.opacity=String(smooth(2.40,2.74,t));
      enterMoon(sat((t-1.90)/.98),sat((t-2.16)/.99));
      accents(sat((t-2.43)/.785));
      NocturneBloom.draw(c,q,clock,drawing);
    }
    function gather(c,u){
      const f=NocturneGather.pose(u),rail=NocturneGather.rail(u);
      NocturneBloom.shape(u,el,phase,true);
      const [x,y]=NocturneGather.entry;
      art.style.transformOrigin=x+'px '+y+'px';
      art.style.transform=f.transform;
      art.style.opacity=String(1-smooth(.655,.898,u));
      picture.style.transform='';
      $('lights').style.opacity=String(1-smooth(.064,.366,u));
      veil.style.opacity=$('meters').style.opacity=String(1-smooth(.02,.323,u));
      tools.style.opacity=String(1-smooth(.033,.266,u));
      accents(1-smooth(0,.276,u));
      arc.style.opacity=String(rail.opacity);
      arc.style.transform='translate3d('+(rail.x-147)+'px,'+(rail.y-220)+'px,0) rotate('+rail.angle+'rad) scale('+rail.scale+')';
      const buttons=phase.nav??=[...$('nav').children];
      for(const node of buttons){
        const y=parseFloat(node.style.top)||133,k=smooth(0,.205,u-.04*y/355);
        node.style.opacity=String(1-k);node.style.translate=(12*k)+'px '+((220-y)*.066*k)+'px';
      }
      NocturneGather.draw(c,f,clock,drawing);
    }
    function inspectionTime(now){
      const raw=max(0,(phase.freeze??now)-phase.start)*.001;
      const finish=phase.duration*.001;
      let t=phase.linger?min(raw,state.reduced?1.26:NocturneInspect.linger):raw;
      const after=phase.exit==null?0:max(0,now-phase.exit)*.001;
      const exit=phase.landing?.(after);
      return {t,flow:raw+after,exit,complete:exit?exit.done:t>=finish};
    }
    function paperTime(now){
      if(!phase||state.reduced)return 1;
      const {kind,start,duration,lead,replay}=phase;
      const dt=max(0,now-start);
      if(kind==='inspect')return 1;
      if(kind==='fold')return NocturneGather.reveal(dt/duration);
      if(kind==='intro'&&replay&&dt<lead)return NocturneGather.reveal(dt/lead);
      if(kind==='open'||kind==='intro')return sat((dt-lead)/(duration-lead));
      return 1;
    }
    function incoming(dt,q){
      if(dt>=phase.lead)return null;
      const t=phase.precursor=ease.sail(dt/phase.lead);
      return motion.at(phase.line,t);
    }
    function crossing(q){
      const {line,precursor:s}=phase;
      const a=sin(Math.PI*s)*(1-smooth(.034,.142,q));
      if(a<.001)return;
      ribbon(spell,line,s,.41,.94*a,2.61,'255,226,139',false);
      ribbon(spell,line,s-.027,.28,.69*a,4.9,'138,202,255',false);
      for(let i=0;i<14;i++){
        const u=s-.031*i;
        if(u<0)break;
        const [ax,ay]=motion.at(line,u);
        glint(spell,ax+sin(i+s*5)*i,ay+cos(i*2.5+s*7)*i,1+(i%3)*.58,(1-i/15)*a,s+i,true);
      }
    }
    function settle(kind){
      const closed=kind==='fold';
      if(kind==='inspect'){
        inspection?.remove();inspection=null;positionSky(0,0);
        const tone=colors(performance.now());
        renderSky(clock,getParams(),tone);renderRail(clock,getParams(),tone);
        radiance(clock,0,getParams(),tone);delete el.dataset.paused;delete el.dataset.live;
        spell.clearRect(0,0,900,440);aim(0,0,false);
      }
      if(kind!=='inspect'){fitFlight();positionSky(0,0)}
      phase=null;
      clearEnvelope();
      el.classList.remove('moving');el.classList.toggle('folded',closed);
      $('orb').hidden=!closed;$('orb').style.opacity='';$('orb').style.pointerEvents='';
      state.folded=closed;
      state.inMotion=false;
      rig.inert=closed;
      if(closed){
        ball.clearRect(0,0,120,120);paintBall(ball,60,60,clock);
        $('orb').focus({preventScroll:true});
      }
      hooks.rest?.(kind);
      dirty=true;
    }
    function transition(kind,force=false,linger=false){
      if(!visible||phase&&!force)return;
      const initial=kind==='inspect'?el.getBoundingClientRect():null;
      if(kind==='inspect'){
        particles.length=0;el.dataset.live=String(linger);
      }
      state.inMotion=true;
      rig.inert=true;
      if(kind!=='inspect'){
        renderSky(clock,getParams(),colors(performance.now()),1,null,1,yaw,pitch);
        clearEnvelope();
      }
      el.classList.remove('folded');el.classList.add('moving');
      $('orb').hidden=true;
      const dx=state.orbX||0,dy=state.orbY||0,dist=hypot(dx,dy);
      const replay=kind==='intro'&&!force;
      const flying=kind==='open'&&dist>2&&!state.reduced;
      const lead=flying?242+min(489,dist*.44):replay?1050:0;
      const duration=kind==='inspect'?(state.reduced?2650:NocturneInspect.duration*1000):
        state.reduced?1:lead+(kind==='fold'?NocturneGather.duration:NocturneBloom.duration)*1000;
      phase={kind,start:performance.now(),duration,lead,replay,linger,yaw,pitch,initial,moon:[moonX+sx,moonY+sy]};
      if(!state.reduced&&kind!=='inspect')fitFlight(flying?dx:0,flying?dy:0,true);
      if(flying){
        const x=450,y=220,sx=450+dx,sy=220+dy;
        const vx=x-sx,vy=y-sy;
        const d=max(1,hypot(vx,vy)),curve=min(91,.175*d+12)/d;
        const turn=vy<-32?1:-1;
        phase.line=motion.track([[sx,sy],
          [sx+.32*vx-vy*curve*turn,sy+.32*vy+vx*curve*turn],
          [sx+.76*vx-vy*curve*turn*.7,sy+.76*vy+vx*curve*turn*.7],
          [x,y]]);
      }
      yaw=0;pitch=0;dirty=true;
      spell.clearRect(...spellRect);spellPainted=true;
      hooks.start?.(kind);
      animate(phase.start);
    }
    function animate(now){
      const {kind,start,duration}=phase;
      if(kind==='inspect'){
        if(!inspection){
          phase.start=max(phase.start,now,performance.now());phase.freeze=phase.freeze==null?null:phase.start;
          inspection=NocturneInspect.make(props,{initial:phase.initial,yaw:phase.yaw,pitch:phase.pitch,dim:state.dim,moon:phase.moon});
        }
        const {t,flow,exit,complete}=inspectionTime(now);
        if(complete){settle(kind);return}
        inspection.draw(t,exit,state.reduced,colors(now),state.speed/100,flow,clock,getParams());
        return;
      }
      const p=sat((now-start)/duration);
      if(p>=1){settle(kind);return}
      const c=spell,dt=now-start,q=paperTime(now);
      if(phase.line){
        phase.entry=incoming(dt,q);
        if(phase.entry){NocturneBloom.flight(el,phase);crossing(q)}
        if(dt<phase.lead){
          rig.style.opacity='0';paintBall(c,phase.entry[0],phase.entry[1],clock,1,1+.14*sin(Math.PI*phase.precursor));return;
        }
      }
      rig.style.opacity='1';
      if(kind!=='fold'&&dt>=phase.lead){drawIn(c,q);return}
      gather(c,sat(dt/(kind==='fold'?duration:phase.lead)));
    }
    function aim(x,y,on=true){
      active=on;activeAt=performance.now();aimX=on?sin(1.48*max(-1,min(1,(x-450)/404))):0;
      aimY=on?sin(1.48*max(-1,min(1,(y-220)/202))):0;
    }
    function tick(now){
      frameId=requestAnimationFrame(tick);

      if(!visible){
        if(prevDraw&&!state.reduced)clock+=min(.09,max(0,now-prevDraw)*.001)*state.speed/100;
        prevDraw=now;
        spell.clearRect(0,0,900,440);paintBall(spell,450,220,clock);
        return;
      }
      if(inspection&&phase.exit==null){
        if(phase.freeze!=null)return;
        const still=state.reduced||state.speed===0;
        if(phase.linger&&still&&now-phase.start>(state.reduced?860:NocturneInspect.linger*1000+60)&&!dirty)return;
      }
      const o=getParams(), slow=state.reduced && (phase===null||phase.kind==='inspect');
      // Every compositor tick can paint. Motion is time-based on all displays.
      hooks.frame?.(now);
      const elapsed=now-prevDraw;
      const seconds=elapsed>0&&elapsed<=250?elapsed*.001:0;
      prevDraw=now;
      if(!slow)clock+=seconds*state.speed/100;
      NocturneStream.magnify(state.zoom,seconds,!slow&&!phase&&!state.folded&&state.speed>0);
      if(spellPainted)spell.clearRect(...spellRect);
      spellPainted=!!((phase&&!inspection)||particles.length);
      if(slow&&particles.length)particles.length=0;
      const theme=colors(now);
      if(state.folded&&!phase){
        if((!slow&&state.speed>0)||dirty||theme!==lastDye){
          ball.clearRect(0,0,120,120);paintBall(ball,60,60,clock);lastDye=theme;
        }
        dirty=false;return;
      }
      if(inspection&&phase.kind==='inspect'){
        const {t,exit}=inspectionTime(now);
        // At full immersion the panel and its lights have no visible pixels.
        if(exit?exit.values[1]>=1:t>.94&&t<(state.reduced?1.67:NocturneInspect.duration-1.04)){
          dirty=false;animate(now);return;
        }
        renderRail(clock,o,theme);radiance(clock,seconds*state.speed/100,o,theme);
        dirty=false;animate(now);return;
      }
      // The lunar light, hit area and brush origin follow the same point.
      // The window shape stays fixed, including the transparent desktop.
      const move=!slow&&o.parallax&&!state.sizing&&!phase;
      const k=1-exp(-seconds*9.6);
      if(!move){aimX=aimY=0}
      const oldX=yaw,oldY=pitch;
      yaw=move?mix(yaw,aimX,k):0;pitch=move?mix(pitch,aimY,k):0;
      if(phase){
        const weight=1-smooth(0,Math.min(510,phase.duration*.45),now-phase.start);
        yaw=phase.yaw*weight;pitch=phase.pitch*weight;
      }
      positionSky(...NocturneInspect.skyShift(yaw,pitch,!slow&&o.parallax));
      if(abs(yaw-oldX)+abs(pitch-oldY)>1e-5)dirty=true;
      const revealing=phase&&['intro','fold','open','inspect'].includes(phase.kind);
      if((!slow&&state.speed>0)||dirty||theme.t<1||revealing||lastDye!==theme){
        lastDye=theme;
        const q=revealing?paperTime(now):1;
        const growing=phase&&phase.kind!=='fold'&&now-phase.start>=phase.lead;
        const position=growing?NocturneBloom.entry:NocturneGather.entry;
        const letters=!phase?1:growing?smooth(.605,.901,q):smooth(.68,.99,q);
        renderSky(clock,o,theme,q,position,letters,yaw,pitch,!slow);renderRail(clock,o,theme);
        radiance(clock,seconds*state.speed/100,o,theme);
      }
      dirty=false;
      if(phase){animate(now);return}
      if(!slow)sparks(spell,seconds);
    }
    function start(){
      const generated=performance.now();colors(generated);
      window.addEventListener('resize',()=>{dirty=true});
      frameId=requestAnimationFrame(tick);
      const width=window.nocturneDesktop?.[6]||innerWidth*devicePixelRatio;
      const height=window.nocturneDesktop?.[7]||innerHeight*devicePixelRatio;
      const gl=NocturneInspect.prepare($('sky'));
      const resolution=gl?min(1.72,max(1.18,width/1110,height/701)):min(1.22,max(1,width/1500));
      props.scene=landscape;
      props.recovered=()=>{dirty=true};
      const job=(group,last,z)=>drawAll(z,(name,img)=>{layers[name]=img},{...landscape,group},last);
      const software=async()=>{
        if(layers.town&&layers.foreground)return;
        await Promise.all([job('village','town',resolution),job('trees','foreground',resolution)]);
      };
      // Build only the surfaces in use. If WebGL compilation or allocation
      // fails, the painter can still construct the compatibility set on demand.
      const landscapeJobs=gl?[
        job('water','water',resolution),job('hills','hills',resolution),
        job('terrain','pigments',min(resolution,1.45))
      ]:[software()];
      return Promise.all([
        job('frame','world',gl?max(2,scale):min(scale,1.65)),job('sky','vista',resolution),
        ...landscapeJobs
      ]).then(async()=>{
        hooks.outline?.(layers);
        renderSky=props.draw=await NocturneInspect.renderer(layers,vert,scale,gl,software);
        renderRail=createRenderer($('crescent'),layers.rail,scale);
        const theme=colors(performance.now());
        renderSky(0,getParams(),theme);renderRail(0,getParams(),theme);
        radiance(0,0,getParams(),theme);visible=true;el.dataset.scenicReady='true';
        hooks.ready?.(round(performance.now()-generated));
        if(state.intro)transition('intro',true);else settle('intro');
      });
    }
    function wind(x,y){
      if(inspection&&phase?.freeze==null&&getParams().parallax&&!state.reduced&&state.speed>0)
        inspection.wind(x,y);
    }
    return {start,transition,inspectCommand,wind,aim,burst,meteor,dirty:()=>{dirty=true},moon:()=>[moonX+sx,moonY+sy],sparkMoon:()=>{moonAt=clock;burst(moonX+sx-3,moonY+sy-1,22)},stop:()=>cancelAnimationFrame(frameId)};
  }
  return {setup,atmosphere,makeCanvas};
})();
