/* 星夜 · 镜头穿过云涡
   One panorama and one WebGL context from the resting panel through both
   ends of an inspection. Nothing is sampled from the user's desktop. */
const NocturneInspect=(()=>{
  'use strict';
  const {sin,cos,min,max,abs,PI,exp,round}=Math;
  const $=id=>document.getElementById(id);
  const {bezier,over,track}=NocturneMotion;
  const clamp=t=>max(0,min(1,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>(t=clamp(t))*t*(3-2*t);
  // Let the pigment make room for the camera. The move then continues
  // through the cypresses, in perspective, after the last gold strand.
  const duration=8.26,dwell=5.08,linger=4.91;
  const flight=bezier(.37,.015,.29,1),brake=bezier(.41,0,.53,1);
  const approach=bezier(.43,.0,.49,1),home=bezier(.395,0,.545,1);
  const quiet=bezier(.38,0,.29,1);
  function progress(t){
    return t<dwell?over(approach,.23,2.56,t):1-over(home,dwell,duration-.035,t);
  }
  function score(t,reduced){
    const q=reduced?over(quiet,0,.89,t)*(1-over(quiet,1.71,2.65,t)):progress(t);
    const hide=reduced?q:over(quiet,0,.61,t)*(1-over(quiet,duration-1.02,duration,t));
    const advance=reduced?0:over(flight,1.99,4.84,t)*(1-over(brake,dwell,8.06,t));
    return [q,hide,1-smooth(t/.86),advance];
  }
  // On interruption, inherit the current position and first derivative.
  // The initial Bézier handle lets an incoming camera finish its momentum
  // before the lens pulls home. Never restart from a preset keyframe.
  function landing(t,reduced,immediate,paused){
    const from=score(t,reduced),before=score(t-.004,reduced),after=score(t+.004,reduced);
    const length=immediate?.16:reduced?.38:.34+1.14*from[0];
    const b=from.map((x,i)=>clamp(x+(paused||immediate?0:(after[i]-before[i])*length/.024)));
    return elapsed=>{
      const s=clamp(elapsed/length),k=1-s;
      const values=from.map((x,i)=>k*k*(k*x+3*s*b[i]));
      if(from[1]>=.999&&!reduced)values[1]=1-smooth((s-.49)/.51);
      return {values,done:s>=1,fraction:s,elapsed};
    };
  }
  // Five different distances. In the first view the paintings extend
  // past both ends of the visible silhouette. Each row is [x, y, sx, sy, depth].
  const dock=[
    [127,54.5,.44,.44,0],
    [123,66,.435,.435,.19],
    [83,97,.437,.437,.44],
    [185,29,.51,.51,.82],
    [132,63,.425,.45,1]
  ];
  const names=['vista','hills','town','bank','foreground'];
  const lunar=starryLandscape(1.6).stars[9];
  const moon=[dock[0][0]+dock[0][2]*lunar[0],dock[0][1]+dock[0][3]*lunar[1]];
  const moonRadius=dock[0][2]*lunar[2];
  const centre=[127+.44*479,54.5+.44*207];

  function camera(scene,port,q,time,windX,windY,reduced=false,advance=0){
    const [x,y,w,h]=port,aspect=w/h;
    // Keep the moon round on standard and wide displays. Additional screen
    // width reveals the valley to the east, rather than stretching the centre.
    const tall=smooth((1.53-aspect)/.84),wide=smooth((aspect-2.46)/1.14);
    const H=678+259*tall-65*wide,W=min(2228,H*aspect);
    const aimX=W<1100?max(550,1017-W*.5):min(W*.5,1926-W*.5);
    const tx=x+w*.5,ty=y+h*.5;
    const sail=q*(1-q)*4;
    const arc=reduced?0:sail;
    const swim=reduced?0:q;
    const drift=sin(time*.411-.46),lift=sin(time*.327+.74);
    const span=min(w,h*1.65);
    const orbit=arc*cos(time*.29+.15);
    const roll=(.017*orbit-.007*arc+swim*(.0028*drift-.0043*windX));
    const planes=[];
    // The near bank and the cypress are on opposite sides of the lens.
    // The extra displacement is a dolly around the cloud, not a sprite path.
    for(let j=0;j<names.length;j++){
      const [bx,by,ax,ay,d]=dock[j];
      const [l,t,p,r]=scene.bounds[names[j]];
      const zoom=1.017+.03*d+(.051+.38*d*d)*advance+(.011+.019*d)*lift*swim;
      const move=q+arc*(.018+.028*d);
      const sx=mix(ax,zoom*w/W,move);
      const sy=mix(ay,zoom*h/H,move);
      const narrow=max(0,aimX-.443*W-193);
      const focusX=aimX+4.2-narrow*(j===4?1:j===2?.24:0);
      const focusY=341-41*tall-9*wide;
      const pan=span*((.009-.049*d)*orbit+(.002-.009*d)*arc+
        swim*((.004+.026*d)*drift+(.006+.037*d)*windX));
      const rise=h*((.038-.014*d)*arc+.031*orbit+
        swim*((.003+.015*d)*lift+(.005+.028*d)*windY));
      const offsetX=mix(bx+focusX*ax,tx,move)+pan;
      const offsetY=mix(by+focusY*ay,ty,move)+rise;
      planes.push([offsetX+(l-focusX)*sx,offsetY+(t-focusY)*sy,p*sx,r*sy]);
    }
    // The edge has one connected coordinate system. Its own brush tips
    // travel out past the display; no independent holes or radial wet patches.
    const m=q*(.72+.28*q);
    const xScale=mix(1,w/507,m),yScale=mix(1,h/237,m);
    const originX=mix(477,tx,m)+arc*.039*span;
    const originY=mix(213,ty,m)+arc*.023*h;
    const paper=[originX-xScale*477,originY-yScale*213,xScale*900,yScale*440];
    return {port,planes,paper,advance,eye:NocturneValley.dolly(q,time,windX,windY,reduced,advance),pan:[cos(roll),sin(roll),mix(450,tx,q),mix(220,ty,q)],q};
  }

  // Pan the entire panorama under the steady outside silhouette. Near
  // buildings and trees also respond to the translation of the real eye.
  // Derive the shift from the current pose, never from the previous frame.
  function skyShift(mx,my,enabled=true){
    return enabled?[-12.6*mx,-8.4*my]:[0,0];
  }
  function observe(view,clock,mx,my,opts,enabled=true){
    const a=enabled&&opts.parallax?1-smooth(view.q*1.7):0;
    const [sx,sy]=skyShift(mx*a,my*a);
    const origin=view.origins??=view.planes.map(p=>[p[0],p[1]]);
    for(let i=0;i<view.planes.length;i++){
      view.planes[i][0]=origin[i][0]+sx;
      view.planes[i][1]=origin[i][1]+sy;
    }
    const sway=opts.flow?1:0;
    const x=a*(mx+.124*sway*sin(clock*.41)),y=a*(my+.115*sway*sin(clock*.36));
    const e=view.eye;
    e[0]+=x*15.8;e[1]+=y*9.4;e[2]+=a*(sway*2.8*sin(clock*.49)+my*2.9);
    e[4]+=x*5.68;e[5]+=y*3.28;
    view.relief=[x,y,1-smooth(view.q*1.26),view.advance];
    view.shift=[x,y];
    return view;
  }
  // Invert the same roll, sky heading and projection as the fragment shader.
  // First expand around the painted moon, then release the horizon under
  // the advancing blue paint. The frame of the small UI stays where it was.
  function pinMoon(scene,view,f,gpu){
    const weight=1-smooth((f.t-.64)/1.17);
    if(!weight)return;
    const [c,s,px,py]=view.pan;
    const dx=f.x-px,dy=f.y-py;
    const targetX=px+c*dx+s*dy,targetY=py-s*dx+c*dy;
    const turn=gpu?view.eye[3]:0,cs=cos(turn),sn=sin(turn);
    const z=884/(884*cs-sn*(lunar[0]-550));
    const X=550+(cs*(lunar[0]-550)+sn*884)*z;
    const Y=350+(lunar[1]-350)*z;
    const [l,b,w,h]=scene.bounds.vista;
    const p=view.planes[0];
    const sx=weight*(targetX-(p[0]+(X-l)*p[2]/w));
    const sy=weight*(targetY-(p[1]+(Y-b)*p[3]/h));
    for(const plane of view.planes){plane[0]+=sx;plane[1]+=sy}
  }
  const fragment=`#version 300 es
  precision highp float;
  uniform sampler2D air,undertone,country,silhouette,edging,tooth;
  uniform vec4 port,plane[5],paper,pan,relief;
  uniform vec2 heading;
  uniform vec4 changes; // clock, lens, exposure, iris
  uniform vec4 climate; // wind, curl, water, twinkle
  uniform vec4 shine;   // stars, foil, windows, deep sky
  uniform vec3 entry;
  uniform float letters;
  in vec2 uv;
  out vec4 pixel;
  const vec2 mapSize=vec2(2360.,760.);
  const vec2 mapOrigin=vec2(-400.,-206.);
  const vec3 lunar=vec3(${lunar.map(n=>n.toFixed(2)).join(',')});
  vec2 project(vec2 p,vec4 rect){return (p-rect.xy)*rect.zw;}
  float ramp(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
  ${NocturnePigment.shader}
  ${NocturneStream.sources}
  ${NocturneVortex.aperture}
  ${NocturneBloom.shader}
  vec3 sky(vec2 p,float t){
    vec2 world=mapOrigin+p*mapSize;
    // Bend the painted crescent itself into the winding motion. The radius
    // is in the sky's coordinates so the first stroke works at any UI size.
    vec2 md=(world-lunar.xy)/lunar.z;
    float r=length(md);
    float spun=0.;
    float clear=0.;
    if(spiral.z>0.&&r<3.){
      float age=gildTime.x;
      float weight=1.-smoothstep(1.06,2.87,r);
      clear=smoothstep(.44,.79,age)*(1.-smoothstep(1.49,2.30,age))*gildTime.y;
      spun=gildTime.w*weight*(1.-smoothstep(.67,1.09,age));
      float curl=spun*(3.98-1.48*min(1.85,r));
      // Pull from the inside of the crescent to its two ends.
      vec2 arc=mat2(cos(curl),-sin(curl),sin(curl),cos(curl))*md;
      arc/=1.+spun*(1.07-.24*min(2.,r));
      p=(lunar.xy+arc*lunar.z-mapOrigin)/mapSize;
    }
    // The height and the two sides of a stroke are read in brush space.
    // Raking light moves across its ridge as the eye moves past the canvas.
    if(relief.z>.001){
      // Low-frequency paint height gives the long cloud bands depth
      // without dragging individual bristles away from one another.
      vec3 mass=textureLod(air,p,3.86).rgb;
      float belt=smoothstep(67.,182.,world.y)*(1.-smoothstep(317.,406.,world.y));
      float height=smoothstep(.19,.66,dot(mass,vec3(.13,.69,.22)));
      float clouds=belt*(.28+.72*height)*smoothstep(1.37,3.07,r);
      clouds*=1.-smoothstep(-.05,.21,mass.r-mass.b);
      p+=relief.xy*vec2(8.6,6.5)*clouds/mapSize;
    }
    vec3 base=texture(air,p).rgb;
    vec3 c=flowing(base,p,skyBox);
    if(relief.z>.001){
      vec2 key=vec2(1.41+.98*relief.x,-2.14+.89*relief.y)/mapSize;
      vec3 lit=textureLod(air,p+key,1.48).rgb;
      vec3 dark=textureLod(air,p-key,1.48).rgb;
      float ridge=clamp(dot(lit-dark,vec3(.23,.64,.23)),-.39,.39);
      float tooth=clamp(dot(base-(lit+dark)*.5,vec3(.16,.71,.18)),-.23,.23);
      float slope=(ridge*.57+tooth*.42)*relief.z;
      c+=slope*vec3(.60,.82,.96)+max(0.,slope-.036)*vec3(.20,.15,.04);
    }
    if(spiral.z>0.&&r<3.){
      float age=gildTime.x;
      float sheen=spun*(1.-clear);
      float fire=smoothstep(.07,.39,c.r-c.b);
      c+=sheen*fire*vec3(.51,.33,.073);
      float race=dot(md,vec2(cos(1.06+3.14*spun),sin(1.06+3.14*spun)));
      c+=vec3(.47,.27,.032)*spun*smoothstep(.44,1.,race/max(.001,r))*exp(-3.*abs(r-1.));
      vec3 under=texture(undertone,md/6.+.5).rgb;
      c=mix(c,under,clear*(1.-smoothstep(1.86,2.83,r)));
    }
    float flicker=.5+.5*sin(.022*world.x+.01*world.y-1.53*t);
    float gold=smoothstep(.065,.49,c.r-c.b);
    c*=1.-.62*(1.-shine.x)*gold;
    c+=shine.x*gold*vec3(.11,.062,.008)*(.49+.83*flicker*climate.w);
    float silver=smoothstep(.24,.68,c.b)*flicker*flicker;
    c+=vec3(.024,.045,.047)*silver*climate.x;
    return c;
  }
  vec3 cover(vec3 base,vec4 pigment){return base*(1.-pigment.a)+pigment.rgb;}
  void main(){
    float t=changes.x,q=changes.y;
    vec2 canvas=port.xy+uv*port.zw;
    vec2 delta=canvas-pan.zw;
    vec2 p=pan.zw+mat2(pan.x,-pan.y,pan.y,pan.x)*delta;
    vec2 f=project(canvas,paper)*vec2(900.,440.);
    float alpha=1.;
    vec4 rim=vec4(0.);
    bool entering=spiral.z>0.;
    float wave=entering?0.:4.*q*(1.-q);
    float flood=0.;
    if(q<.998){
      float edge=smoothstep(92.,194.,abs(f.y-216.))+.51*smoothstep(261.,400.,abs(f.x-468.));
      float k=f.y+9.*sin(f.x*.025+f.y*.019+q*2.8);
      float bend=sin(.013*f.x-.033*f.y-q*4.9);
      vec2 drag=vec2(19.*sin(k*.039+q*2.7)+3.*sin(k*.132)+16.*bend,
        12.*sin(.019*f.x+k*.022-q*3.7)+3.*sin(f.x*.053-.038*f.y)+6.*bend);
      f+=wave*(.4+.64*edge)*drag;
      f+=climate.x*edge*vec2(.93*cos(f.y*.057-t*.9),1.22*sin(f.x*.029-t*.86+f.y*.043));
      vec2 at=f/vec2(900.,440.);
      bool inside=all(greaterThanEqual(at,vec2(0.)))&&all(lessThanEqual(at,vec2(1.)));
      alpha=inside?texture(silhouette,at).a:0.;
      if(entering){
        flood=wetFront(canvas);
        alpha+=flood*(1.-alpha);
      }else if(inside)alpha=mix(alpha,1.,smoothstep(.858,.992,q));
      if(alpha<.001){pixel=vec4(0.);return;}
      if(inside)rim=texture(edging,at);
      if(rim.a>.01){
        rim.rgb=flowing(rim.rgb/rim.a,at,edgeBox)*rim.a;
        float face=texture(edging,at+vec2(.0016,-.0032)).a;
        float shadow=texture(edging,at-vec2(.0028,.0049)).a;
        rim.rgb+=vec3(.087,.126,.154)*rim.a*(face-shadow)*relief.z;
      }
      rim*=(1.-smoothstep(.06,.64,q))*(1.-flood);
    }
    // As the painting flows back, roll its inner sky towards the same
    // star as the two closing strokes. Leave the outer silhouette in place.
    if(changes.w<.72&&entry.z< -1.5){
      vec2 d=p-entry.xy;
      float r=length(d);
      float u=(1.-smoothstep(.05,.72,changes.w))*(1.-smoothstep(42.,196.,r));
      float turn=u*(.40+.0037*r);
      d=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*d;
      p=entry.xy+d*(1.+.27*u);
    }
    vec2 sceneUV=project(p,plane[0]);
    // The hills and the distant sky see the same optical turn. Only the
    // nearer objects respond to camera translation.
    vec2 aim=vec2(550.,350.);
    vec3 ray=vec3(sceneUV*mapSize+mapOrigin-aim,884.);
    ray.xz=mat2(heading.x,heading.y,-heading.y,heading.x)*ray.xz;
    vec2 stars=(aim+ray.xy*(884./ray.z)-mapOrigin)/mapSize;
    vec3 col=sky(clamp(stars,vec2(0.),vec2(1.)),t);
    vec2 groundUV=((p-port.xy)/port.zw+vec2(.04,.055))/vec2(1.08,1.11);
    if(all(greaterThanEqual(groundUV,vec2(0.)))&&all(lessThanEqual(groundUV,vec2(1.)))){
      // Pigment tooth continues through the edges of the geometry. The
      // displacement is measured in a brush's world units, not screen pixels.
      vec2 world=sceneUV*mapSize+mapOrigin;
      vec2 stepUV=1./(plane[0].zw*mapSize*port.zw*vec2(1.08,1.11));
      vec3 brush=texture(tooth,vec2(world.y*.0052,world.x*.016+sin(world.y*.106+world.x*.034)*.049)).rgb-.5;
      vec3 coarse=texture(tooth,vec2(world.x*.0097,world.y*.025+world.x*.0047)).rgb-.5;
      vec2 bristle=vec2(brush.r*2.25+.49*brush.g+coarse.b*.47,coarse.r*1.8+coarse.g*.83+brush.b*.39);
      vec2 pos=groundUV+stepUV*bristle;
      vec4 land=texture(country,pos);
      if(land.a>.015){
        vec4 a=texture(country,pos+stepUV*vec2(.61,1.23));
        vec4 b=texture(country,pos-stepUV*vec2(.7,1.25));
        float touch=dot(a.rgb-b.rgb,vec3(.12,.51,.37));
        land.rgb+=clamp(touch,-.11,.11)*vec3(.36,.47,.59);
        land.rgb+=land.a*(.058*brush.r+.052*coarse.g+.026*brush.b)*vec3(.73,.94,1.);
        land.rgb=max(land.rgb,vec3(0.));
      }
      col=cover(col,land);
    }
    // Midnight glaze retreats with the lettering. The river, moon and
    // second spiral remain visible around the controls in the resting panel.
    float shade=letters*(1.-smoothstep(.02,.17,q));
    if(shade>0.){
      float type=smoothstep(290.,399.,f.x)*smoothstep(108.,169.,f.y)*(1.-smoothstep(288.,361.,f.y));
      type*=(1.-smoothstep(756.,841.,f.x));
      float header=smoothstep(608.,668.,f.x)*smoothstep(55.,93.,f.y)*(1.-smoothstep(114.,153.,f.y));
      float dusk=max(type,header*.86)*shade*(.59+.13*shine.w);
      col=mix(col,vec3(.013,.046,.144),dusk);
      col+=vec3(.046,.065,.07)*(1.-shine.w)*shade;
    }
    if(relief.z>.001&&rim.a>.001)
      col*=1.-relief.z*.27*smoothstep(.015,.62,rim.a);
    col=cover(col,rim);
    float foil=smoothstep(.035,.46,rim.r-rim.b);
    col+=foil*shine.y*vec3(.17,.13,.04)*(.5+.5*cos(f.x*.065-t*1.67));
    if(changes.w<.999&&entry.z<0.){
      float light;
      alpha*=bloom(f,changes.w,light);
      col+=light*vec3(.061,.145,.219);
    }else if(changes.w<.999){
      vec2 d=f-entry.xy;
      float r=length(d),a=atan(d.y,d.x);
      float k=f.y+5.1*sin(.045*f.x+.031*f.y)+2.8*cos(.078*f.x+.015*f.y);
      float brush=mix(17.*sin(a*3.+r*.041+changes.w*6.)+sin(a*7.+r*.017)*7.,
        42.*sin(k*.093)+17.*cos(k*.171)+7.*sin(k*1.45),smoothstep(40.,176.,d.x));
      float lead=12.+entry.z*672.-r+(1.-smoothstep(.63,.943,changes.w))*smoothstep(.08,.32,changes.w)*brush;
      alpha*=smoothstep(-17.,33.,lead);
      col+=vec3(.10,.21,.26)*(1.-smoothstep(.8,22.,abs(lead-10.)))*(1.-changes.w);
    }
    if(entering){
      float bed=smoothstep(.23,1.18,gildTime.x)*(1.-smoothstep(1.6,2.78,gildTime.x))*gildTime.y;
      col*=mix(vec3(1.),vec3(.39,.53,.67),bed);
    }
    col=wash(col,f)*changes.z;
    pixel=vec4(clamp(col,vec3(0.),vec3(1.))*alpha,alpha);
  }`;

  function prepare(canvas){
    canvas.width=2;canvas.height=2;
    try{
      return canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,
        premultipliedAlpha:true,powerPreference:'high-performance'});
    }catch{return null}
  }
  function webgl(gl,canvas,assets,vertex){
    if(!gl)return;
    const rows=new Float32Array(20);
    let u,applyDye,stream,valley,spin;
    function init(){
      const program=gl.createProgram();
      function shader(type,src){
        const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(program,s);gl.deleteShader(s);
      }
      shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);applyDye=NocturnePigment.link(gl,program);
      u=Object.fromEntries('port plane paper pan relief heading spiral gildTime changes climate shine entry letters'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      const maps={air:'vista',undertone:'undertone',ridge:'hills',homes:'ground',garden:'pigments',cypress:null,silhouette:'world',edging:'trim',water:'water'};
      Object.entries(maps).forEach(([sampler,layer],i)=>{
        if(!layer)return;
        const image=assets[layer];
        if(max(image.width,image.height)>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw new Error('Texture too large');
        gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        if(i===0||i===1||i===7||i===2||i===3||i===4){
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        }
        gl.uniform1i(gl.getUniformLocation(program,sampler),i);
      });
      gl.uniform1i(gl.getUniformLocation(program,'tooth'),9);
      gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,NocturneBloom.atlas());
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program,'birthTime'),12);
      stream=NocturneStream.make(gl,program,assets.scene);
      valley=NocturneValley.prepare(gl,program,assets.scene);
      spin=NocturneVortex.gpu(gl,program);
      canvas.dataset.triangles=valley.faces;
      if(gl.getError()!==gl.NO_ERROR)throw new Error('Unable to upload landscape');
    }
    init();
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{init();assets.recovered?.()});
    return (view,t,o,theme,reveal,entry,gain,letters)=>{
      if(gl.isContextLost())return;
      const {port,pan,planes,paper,q}=view;
      stream(t,o);valley(view,t,o);
      gl.viewport(0,0,canvas.width,canvas.height);
      for(let j=0;j<5;j++){
        const b=planes[j],k=4*j;
        rows[k]=b[0];rows[k+1]=b[1];rows[k+2]=1/b[2];rows[k+3]=1/b[3];
      }
      const f=view.vortex;
      if(f){
        gl.uniform4f(u.spiral,f.x,f.y,f.unit,f.size);
        gl.uniform4f(u.gildTime,f.t,f.alpha,f.seed,f.turn);
      }else gl.uniform4f(u.spiral,0,0,0,0);
      gl.uniform4fv(u.plane,rows);
      gl.uniform4fv(u.port,port);gl.uniform1f(u.letters,letters);
      gl.uniform4fv(u.relief,view.relief);
      gl.uniform4fv(u.pan,pan);
      gl.uniform2f(u.heading,cos(view.eye[3]),sin(view.eye[3]));
      gl.uniform4f(u.paper,paper[0],paper[1],1/paper[2],1/paper[3]);
      gl.uniform4f(u.changes,t,q,gain*1.04,reveal);
      gl.uniform4f(u.climate,+o.flow,+o.swirl,+o.ripples,+o.twinkle);
      gl.uniform4f(u.shine,+o.starlight,+o.sheen,+o.village,+o.deep);
      applyDye(theme);
      if(reveal<1)gl.uniform3f(u.entry,...(entry||NocturneMotion.entry(reveal)));
      gl.drawArrays(gl.TRIANGLES,0,3);
      spin(f,theme);
    };
  }

  // Same camera and same registered imagery without GPU acceleration.
  function software(canvas,assets){
    const c=canvas.getContext('2d');
    const layer=document.createElement('canvas'),mask=layer.getContext('2d');
    const under=document.createElement('canvas');
    under.width=under.height=assets.undertone.width;
    const air=under.getContext('2d'),r=under.width/2;
    air.drawImage(assets.undertone,0,0);air.globalCompositeOperation='destination-in';
    const fade=air.createRadialGradient(r,r,.58*r,r,r,r);
    fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');air.fillStyle=fade;air.fillRect(0,0,2*r,2*r);
    const paths=assets.scene.paths.map(p=>({...p,line:track(p.points)}));
    const swatches=['#b6e6ff','#70b2df','#a8d4e6','#28438a','#44739b','#478edf'];
    const veil=document.createElement('canvas');veil.width=900;veil.height=440;
    const v=veil.getContext('2d');
    const wash=v.createRadialGradient(0,0,24,0,0,310);
    wash.addColorStop(0,'#031030e2');wash.addColorStop(.64,'#061334bb');wash.addColorStop(1,'#01102f00');
    v.setTransform(1,0,0,.53,586,225);v.fillStyle=wash;v.fillRect(-342,-327,687,688);
    function wetSky(box,t,o){
      c.save();
      c.translate(box[0],box[1]);c.scale(box[2]/2360,box[3]/760);c.translate(400,206);
      c.lineCap='round';c.lineJoin='round';
      for(const p of paths){
        if((p.kind==='foam'||p.kind==='blue')?!o.swirl:!o.flow)continue;
        const {line,rate}=p,n=line.length;
        for(let i=1;i<n/17;i++){
          const head=((i*89.346+t*rate)%n+n)%n;
          const length=6+i%22,off=13.4*sin(i*4.1);
          const opacity=min(1,head/32,(n-head)/32);
          c.globalAlpha=opacity*(.28+.21*sin(i*7+t*.57));
          c.strokeStyle=swatches[i%swatches.length];c.lineWidth=.7+(i%7)*.35;
          c.beginPath();
          for(let j=0;j<=6;j++){
            const k=round(max(0,head-length*j/6));
            c.lineTo(line.x[k]-line.ty[k]*off,line.y[k]+line.tx[k]*off);
          }
          c.stroke();
        }
      }
      c.restore();
    }
    return (view,t,o,theme,reveal,entry,gain,letters)=>{
      const {port,pan,planes,paper,q}=view;

      const X=canvas.width,Y=canvas.height;
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,X,Y);c.globalAlpha=1;c.globalCompositeOperation='source-over';
      c.scale(X/port[2],Y/port[3]);c.translate(-port[0],-port[1]);
      c.save();c.translate(pan[2],pan[3]);c.transform(pan[0],pan[1],-pan[1],pan[0],0,0);c.translate(-pan[2],-pan[3]);
      for(let j=0;j<5;j++){
        const p=planes[j],depth=[0,.6,3.6,6.8,12.7][j];
        c.drawImage(assets[names[j]],p[0]-depth*view.shift[0],p[1]-.63*depth*view.shift[1],p[2],p[3]);
        if(!j){
          wetSky(planes[j],t,o);
          if(view.vortex){
            const f=view.vortex,[l,b,w,h]=assets.scene.bounds.vista;
            const alpha=f.alpha*smooth((f.t-.43)/.36)*(1-smooth((f.t-1.49)/.81));
            const half=3*lunar[2];
            c.save();c.globalAlpha=alpha;
            c.drawImage(under,p[0]+(lunar[0]-half-l)*p[2]/w,p[1]+(lunar[1]-half-b)*p[3]/h,
              2*half*p[2]/w,2*half*p[3]/h);
            c.restore();
          }
        }
      }
      c.restore();
      if(q<.36){c.globalAlpha=letters*(1-smooth(q/.36))*(o.deep?1:.75);c.drawImage(veil,...paper)}
      if(q<.64){c.globalAlpha=1-smooth((q-.06)/.58);c.drawImage(assets.trim,...paper)}
      if(theme.grade>0){
        c.globalCompositeOperation='color';
        c.globalAlpha=theme.grade*.75;
        c.fillStyle='rgb('+theme.tones.slice(3,6).map(f=>round(f*255))+')';
        c.fillRect(...port);
      }
      if(gain<1){c.globalAlpha=1-gain;c.globalCompositeOperation='source-atop';c.fillStyle='#000';c.fillRect(...port)}
      if(q<.998){
        c.globalAlpha=1;c.globalCompositeOperation='destination-in';
        if(view.vortex){
          const f=view.vortex;
          if(layer.width!==X||layer.height!==Y){layer.width=X;layer.height=Y}
          mask.setTransform(1,0,0,1,0,0);mask.clearRect(0,0,X,Y);
          mask.scale(X/port[2],Y/port[3]);mask.translate(-port[0],-port[1]);
          mask.drawImage(assets.world,...paper);
          mask.fillStyle='#ffffff';NocturneVortex.trace(mask,f);mask.fill();
          c.drawImage(layer,...port);
        }else c.drawImage(assets.world,...paper);
      }
      c.globalCompositeOperation='source-over';c.globalAlpha=1;
      if(entry?.[2]<0)NocturneBloom.cover(c,reveal);
      c.globalCompositeOperation='source-over';c.globalAlpha=1;
      NocturneVortex.software(c,view.vortex);
    };
  }

  async function renderer(assets,vertex,scale,gl,loadSoftware){
    let canvas=$('sky'),paint;
    let panel;
    const resize=(w,h)=>{
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
    };
    try{paint=webgl(gl,canvas,assets,vertex)}
    catch(error){
      console.warn('星夜切换为软件绘制',error.message);
      const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
    }
    const gpu=!!paint;
    if(!gpu){await loadSoftware();paint=software(canvas,assets)}
    canvas.dataset.backend=$('vista').dataset.backend=gpu?'webgl2':'canvas';
    const render=(t,o,theme,reveal=1,entry,letters=1,mx=0,my=0,enabled=true)=>{
      panel.eye=NocturneValley.dolly(0,0,0,0,false,0);
      observe(panel,t,mx,my,o,enabled);
      paint(panel,t,o,theme,reveal,entry,1,letters);
    };
    render.gpu=gpu;
    render.stage=(w,h)=>{
      canvas.style.width=canvas.style.height='';
      resize(round(w),round(h));
    };
    render.home=()=>{
      // Reserve the full display surface once. The idle panel samples only
      // its upper left portion and is clipped by alpha outside the brush.
      if(gpu&&window.nocturneDirect){
        const factor=min(devicePixelRatio,Math.sqrt(7750000/(innerWidth*innerHeight)));
        resize(round(innerWidth*factor),round(innerHeight*factor));
        const s=min(scale,canvas.width/900,canvas.height/440);
        const box=[0,0,canvas.width/s,canvas.height/s];
        canvas.style.width=box[2]+'px';canvas.style.height=box[3]+'px';
        panel=camera(assets.scene,box,0,0,0,0);
      }else{
        resize(round(scale*900),round(scale*440));
        panel=camera(assets.scene,[0,0,900,440],0,0,0,0);
      }
    };
    render.home();
    render.paint=paint;
    return render;
  }


  // Move the live canvas with its existing textures. Its invisible, empty
  // counterpart only keeps the DOM slot; the camera never swaps paintings.
  function make(assets,fx){
    const {scene,draw}=assets;
    const sight=$('sky'),slot=$('vista'),screen=$('screen'),rig=$('rig'),stage=$('stage');
    slot.id='sky';sight.id='vista';
    sight.replaceWith(slot);screen.prepend(sight);slot.hidden=true;
    screen.hidden=false;screen.style.opacity='1';
    const picture=$('picture'),tools=$('tools'),arc=$('arc');
    const startMoon=fx.moon||moon;
    let w,h,port,zoom,previous=-1,px=0,py=0,gx=0,gy=0,cache=-1;
    function resize(){
      w=innerWidth;h=innerHeight;
      const ratio=min(devicePixelRatio,Math.sqrt((draw.gpu?7750000:2100000)/(w*h)));
      draw.stage(w*ratio,h*ratio);
      const r=fx.initial||stage.getBoundingClientRect();fx.initial=null;
      zoom=r.width/900;
      const left=r.left;
      port=[-left/zoom,-r.top/zoom,w/zoom,h/zoom];


    }
    function controls(amount,tilt){
      if(amount===cache&&tilt===0&&cache===1)return;
      cache=amount;
      const restore=1-amount;
      rig.style.transform='';
      const a=1-amount;
      $('lights').style.opacity=String(smooth(a));
      $('vellum').style.opacity=$('meters').style.opacity=String(a);
      tools.style.opacity=String(a);
      tools.style.transform='translate3d('+(-22*amount)+'px,'+
        (7*amount-4*sin(PI*amount))+'px,'+(18*amount)+'px) rotate('+(-1.1*amount)+'deg)';
      // Lift the crescent once the central paint has started to travel.
      arc.style.opacity=String(smooth(a));
      arc.style.transform='translate3d('+(-43*amount)+'px,'+
        (11*amount)+'px,'+(26*amount)+'px) rotate('+(-11*amount)+'deg)';
    }
    let lastBounds='';
    function footprint(view,a){
      if(!window.nocturneDirect)return;
      const {paper,q}=view;
      const [left,top,width,height]=port;
      const [x,y,sx,sy]=paper;
      // Advance the OS region with the ink, including the curved brush
      // margin. Once the viewport is full, no further updates are needed.
      const kx=w/width,ky=h/height;
      let next;
      const f=view.vortex;
      if(f&&q<.998&&f.size<f.corner+64){
        // Keep the idle silhouette and append the wet footprint. All these
        // coordinates follow the curved front and are in CSS pixels.
        const extent=[1,w,h,round(-left*kx),round(-top*ky),kx,ky,2];
        if(a<.997)extent.push(round((-left-43*a)*kx),round((-top+11*a)*ky),kx,3+round(36*a));
        else extent.push(0,0,0,0);
        next=extent.concat(NocturneVortex.bounds(f,kx,ky)).join(',');
      }else if(q>.858||f)next='full';
      else{
        const mode=NocturneContour.select(q);
        const px=n=>round(n);
        const pad=mode===1?5+4*q*(1-q)*45:1.85;
        const extent=[mode,w,h,px((x-left)*kx),px((y-top)*ky),px(sx*kx)/900,px(sy*ky)/440,pad];
        if(a<.997)extent.push(px((-left-43*a)*kx),px((-top+11*a)*ky),kx,3+round(36*a));
        next=extent.join(',');
      }
      if(next!==lastBounds){
        lastBounds=next;window.chrome.webview.postMessage('shape:lens,'+next);
      }
    }
    function render(t,exit,reduced,theme,speed,flow,clock,settings){
      if(innerWidth!==w||innerHeight!==h)resize();
      const seconds=previous<0?0:max(0,min(.08,flow-previous));previous=flow;
      const lag=1-exp(-seconds*4.6);
      px=mix(px,gx,lag);py=mix(py,gy,lag);
      const [u,a,tilt,advance]=exit?.values||score(t,reduced);
      controls(a,tilt);
      const drift=flow*speed*.45;
      const view=camera(scene,port,u,drift,px,py,reduced,advance);
      observe(view,clock,fx.yaw*tilt,fx.pitch*tilt,settings,!reduced);
      if(!reduced&&t<NocturneVortex.duration){
        const pull=exit?smooth(exit.fraction):0;
        const time=t+(exit?min(.29,exit.elapsed*.46):0);
        view.vortex=NocturneVortex.moment(port,time,1-smooth(pull*1.72),pull,startMoon,moonRadius);
        pinMoon(scene,view,view.vortex,draw.gpu);
        // Leave the first silhouette in place. The curling edge itself
        // carries the landscape out over the transparent desktop.
        view.paper=[0,0,900,440];
      }
      footprint(view,a);
      const gain=fx.dim?mix(.435,1,smooth(u*1.8)):1;
      draw.paint(view,clock,settings,theme,1,null,gain,1-smooth(a));
    }
    function remove(){
      sight.id='sky';slot.id='vista';slot.hidden=false;
      slot.replaceWith(sight);screen.prepend(slot);screen.hidden=true;
      screen.style.opacity='';
      draw.home();
    }
    return {draw:render,remove,wind(x,y){gx=clamp(x)*2-1;gy=clamp(y)*2-1}};
  }
  return {prepare,renderer,make,landing,progress,duration,dwell,linger,moon,moonRadius,centre,skyShift};
})();
