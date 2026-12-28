/* 沿笔触行走的颜料
   Every vertex carries distance along a cubic and distance across its
   bristles. The texture is periodic, so no two frames have to be dissolved.
   All strokes, the air and the crescent use a single time in seconds. */
const NocturneStream=(()=>{
  'use strict';
  const {min,max,hypot,abs,cos,sin,round,PI}=Math;
  const tau=2*PI;
  let tile=null,lastZoom=0,pressure=0,glisten=0;
  // Let the impasto catch more side light while the panel is in motion.
  // Filter velocity only. Never filter the position of a dragged ruler.
  function magnify(z,seconds,enabled){
    const speed=enabled&&seconds>0&&lastZoom?Math.log(z/lastZoom)/seconds:0;
    lastZoom=z;
    const intensity=Math.tanh(2.86*speed);
    const response=1-Math.exp(-seconds*(abs(intensity)>abs(pressure)?18:9.2));
    pressure=enabled?mixLevel(pressure,intensity,response):0;
    if(abs(pressure)<.0008)pressure=0;
    glisten=(glisten+pressure*seconds*1.29)%1;
  }
  const mixLevel=(u,v,f)=>u+(v-u)*f;
  function bristles(){
    if(tile)return tile;
    const w=1024,h=256,c=document.createElement('canvas');
    c.width=w;c.height=h;
    const d=c.getContext('2d',{willReadFrequently:true});
    let seed=0x1ace700d;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    d.fillStyle='#808080';d.fillRect(0,0,w,h);
    for(let i=0;i<3750;i++){
      const x=rand()*w,y=rand()*h,fat=i<480,thin=i>2360;
      const length=(fat?49:thin?9:24)*(1+rand()*3.8);
      const radius=(fat?3.3:thin?.41:1.48)*(.42+rand()*1.51);
      const a=rand()*2-1,b=rand()*2-1,p=rand()*tau;
      const tone=rand()>.43?165+rand()*90:rand()*87;
      const mark=(bias,alpha,offset,wide)=>{
        const light=round(max(0,min(tone+bias,255)));
        d.fillStyle='rgba('+light+','+light+','+light+','+alpha+')';
        d.beginPath();
        for(let j=0;j<=18;j++){
          const t=j<10?j/9:(18-j)/9;
          const v=sin(t*PI);
          const bristle=.92+.19*cos(t*11+p)+.11*sin(t*23+p*.61);
          d.lineTo(x+length*t,y+(a*v+b*t)*radius+offset+(j<10?-1:1)*wide*Math.pow(max(0,v),.52)*bristle);
        }
        d.closePath();d.fill();
      };
      mark(0,fat?.58:.79,0,radius);
      if(!thin){
        mark(tone>128?57:-66,.56,-.65*radius,radius*.28);
        mark(-65,.52,.9*radius,radius*.23);
      }
    }
    // Cross the tile seam in the source material, once at startup. No
    // temporal interpolation or reset is ever applied to the paint.
    const raw=d.getImageData(0,0,w,h).data;
    const W=768,H=192,values=new Uint8Array(W*H*4);
    const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
    function source(x,y){
      const k=ease(x/246),j=ease(y/58);
      const ix=(x+w*y)*4;
      return (raw[ix]*k+raw[ix+4*W]*(1-k))*j+
        ((raw[ix+4*H*w]||127)*k+(raw[ix+4*(H*w+W)]||127)*(1-k))*(1-j);
    }
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p=4*(x+W*y),m=source(x,y);
      values[p]=max(0,min(255,round((m-128)*1.29+128)));
      values[p+1]=max(0,min(255,round(128+.85*(source(x,(y+1)%H)-source(x,(y+H-1)%H)))));
      values[p+2]=round(rand()*255);
      values[p+3]=255;
    }
    return tile={W,H,values};
  }
  const rimKnots=[
    [[117,176,.1],[145,132,9],[174,100,11],[210,79,13],[262,62,14],[305,50,14],[346,55,16],[406,70,16],[470,63,17],[529,49,17],[574,47,16],[643,57,12],[702,57,11],[766,68,13],[813,68,10],[866,43,.1]],
    [[167,392,.1],[203,372,10],[263,375,14],[330,379,13],[370,374,14],[413,360,14],[456,358,14],[519,372,15],[600,382,16],[657,378,13],[722,360,13],[778,337,12],[813,306,11],[844,266,9],[883,235,.2]],
    [[655,135,.2],[753,134,4],[797,120,8],[838,88,7],[883,66,.1]],
    [[756,182,.1],[793,163,7],[823,128,11],[849,87,7],[880,61,.1]],
    [[766,223,.1],[810,184,6],[829,160,7],[849,145,5.7],[875,130,.1]],
    [[764,295,.2],[796,267,7],[813,223,10],[847,186,7],[879,165,.1]],
    [[716,365,.1],[782,329,8],[805,302,15],[850,222,8],[882,203,.1]],
    [[395,398,.1],[448,379,5],[507,375,8],[558,386,6],[614,387,.2]],
    [[613,355,.2],[706,348,6],[775,324,7],[815,290,1]],
    [[659,59,.1],[719,56,5],[766,60,7],[806,45,4],[833,19,.1]],
    [[720,59,.1],[767,56,4],[805,56,6],[837,48,5],[865,26,.1]],
    [[685,59,.2],[739,53,3.7],[778,39,2],[807,17,.1]]
  ];
  function mesh(scene,rail){
    const data=[],idx=[];
    function vertex(x,y,s,n,along,across,speed,mask,kind,seed){
      data.push(x,y,s,n,along,across,speed,mask,kind,seed);
    }
    const join=i=>{idx.push(i-2,i-1,i,i,i-1,i+1)};
    // Map variable-width knots to the nearest sample in arc order.
    function laid(track,points,rate,kind,seed,strength,scale=1){
      const {x,y,tx,ty,length:L}=track;
      const keys=[[0,points?points[0][2]:track.width*.58]];
      if(points){
        let i=0;
        for(let k=1;k<points.length;k++){
          const [a,b,w]=points[k];
          let best=1e12,index=i;
          for(;i<=L;i++){
            const d=(x[i]-a)**2+(y[i]-b)**2;
            if(d<best){index=i;best=d}
            if(best<1.12||i-index>8)break;
          }
          keys.push([index,w]);i=index;
        }
      }else keys.push([L,track.width*.58]);
      let slot=1;
      const period=rail?182:kind>=4?236:354;
      const width=rail?57:kind>=4?58:101;
      for(let i=0;i<=L;i++){
        while(slot<keys.length-1&&keys[slot][0]<i)slot++;
        const [j,a]=keys[slot-1],[k,b]=keys[slot];
        const t=min(1,(i-j)/max(1,k-j));
        let w=scale*(a+(b-a)*(t*t*(3-2*t)));
        // Keep the inside edge of the stream within the radius of the bend.
        const lo=max(0,i-3),hi=min(L,i+3);
        const radius=(hi-lo)/max(.0001,hypot(tx[lo]-tx[hi],ty[lo]-ty[hi]));
        w=max(.35,min(w,radius*.84+1.4));
        const amplitude=strength*min(1,i/18,(L-i)/18);
        if(i)join(data.length/10);
        for(const m of [-1,1]){
          const d=w*m;
          vertex(x[i]-d*ty[i],y[i]+d*tx[i],i,m,i/period,d/width,rate/period,amplitude,kind,seed);
        }
      }
    }
    if(rail){
      NocturneMotion.moon.forEach((path,i)=>laid(path,null,[34,31,26,18,17,19,18][i]||19,6,i*.593,i<3?.84:.62,1.7));
    }else{
      // Broad underlying night sky, then the actual paths used by the
      // landscape's brush. Right-hand curls go well past the small panel.
      for(let j=-6;j<16;j++){
        const points=[];
        for(let x=-440;x<2030;x+=60){
          const y=j*33+12*sin(x*.016+j*.31)+6*sin(x*.012+j*.58);
          points.push([x,y,24+4*sin(x*.006+j)]);
        }
        laid(NocturneMotion.track(points),points,13.2+3.4*sin(j*.43),0,j*.347,.37);
      }
      for(const i of [7,4,8,2,6,3,5,1,0,9,17,18,15,14,11,12,16,13,10]){
        const {rate,points,kind}=scene.paths[i],foam=kind==='foam';
        laid(NocturneMotion.track(points),points,1.54*rate,foam?2:kind==='sky'?0:1,i*.371,foam?.80:.73,1.27);
      }
      scene.stars.forEach(([x,y,r],i)=>{
        const n=max(80,round(tau*r*1.86)),turns=r>36?2:1;
        const speed=(i===9?.209:.297+.061*cos(i))*turns;
        for(let j=0;j<=n;j++){
          const a=j*tau/n;
          if(j)join(data.length/10);
          for(const sign of [-1,1]){
            const d=r*(1.93+sign*1.23);
            vertex(x+d*cos(a),y+d*sin(a),a*r,sign,j*turns/n,sign*.36,speed,.67,3,i*.329);
          }
        }
      });
      rimKnots.forEach((points,i)=>{
        const rate=[44,-41,-34,-39,-36,-33,-38,-32,-29,35,28,29][i];
        laid(NocturneMotion.track(points),points,rate,i<2?4:5,i*.424,i<2?.94:.92,i<2?1.32:1.74);
      });
    }
    return {data:new Float32Array(data),idx:new Uint32Array(idx)};
  }

  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 points;
    layout(location=1) in vec4 brush;
    layout(location=2) in vec2 type;
    uniform vec4 skyBox,edgeBox;
    uniform vec4 weather;
    uniform float clock;
    out vec2 position;
    out vec4 fiber;
    out vec4 color;
    void main(){
      float kind=type.x;
      bool edge=kind>=4.;
      vec4 box=edge?edgeBox:skyBox;
      position=edge?points.xy/vec2(kind>5.5?236.:900.,440.):(points.xy+vec2(400.,206.))/vec2(2360.,760.);
      vec2 uv=box.xy+box.zw*position;
      gl_Position=vec4(uv*2.-1.,0.,1.);
      float activeFlow=kind==3.?weather.z:kind==6.?weather.w:kind==1.||kind==2.?weather.y:weather.x;
      float a=brush.x-clock*brush.z*activeFlow+type.y;
      fiber=vec4(a,brush.y+type.y,points.w,brush.w*activeFlow);
      color=vec4(kind,points.z,type.y,brush.x);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D skyPaint,edgePaint,ink;
    uniform float gild;
    uniform vec2 breath;
    in vec2 position;
    in vec4 fiber;
    in vec4 color;
    out vec4 pixel;
    void main(){
      if(fiber.w<=.0001||any(lessThan(position,vec2(0.)))||any(greaterThan(position,vec2(1.))))discard;
      float kind=color.x;
      bool edge=kind>=4.;
      float d=fiber.z;
      // Closed orbits use integer spatial frequencies. Both position and
      // derivative meet at the seam, for every possible playback speed.
      float w=6.28318530718*fiber.x;
      float curl=.014*sin(w+fiber.y*5.8)+.009*sin(w*3.-fiber.y*3.7);
      vec2 coord=vec2(fiber.x+.009*sin(fiber.y*14.),fiber.y+curl);
      vec3 ridge=texture(ink,coord).rgb;
      vec3 hair=texture(ink,coord*vec2(2.,1.53)+vec2(.15,.32)).rgb;
      float value=.78*(ridge.r-.5)+.29*(hair.r-.5)+.25*(ridge.g-.5)+.08*(hair.g-.5);
      value+=.115*sin(w*3.+13.*fiber.y+4.8*curl)+.09*sin(w*7.-17.*fiber.y-6.*curl);
      float mask=1.-smoothstep(kind==3.?.17:.57,1.,abs(d));
      float opacity=mask*fiber.w;
      vec4 base=edge?textureLod(edgePaint,position,1.65):textureLod(skyPaint,position,2.23);
      vec3 c=base.rgb/max(.02,base.a);
      if(edge)opacity*=smoothstep(.04,.59,base.a);
      float hot=smoothstep(.005,.32,c.r-c.b);
      opacity*=1.-hot*.85;
      vec3 light=kind==2.?vec3(.67,.79,.74):kind==3.?vec3(.53,.69,.77):vec3(.45,.70,.89);
      if(edge)light=vec3(.51,.73,.98);
      vec3 deep=vec3(.014,.049,.172);
      float impasto=clamp(value*(edge?1.04:kind==3.?.68:.79),-.78,.72);
      c+=max(0.,impasto)*light*(.45+.74*c.b);
      c=mix(c,deep,max(0.,-impasto)*1.12);
      c+=vec3(.015,.019,.024)*(ridge.b+hair.b-1.);
      if(edge||kind==2.||kind==3.){
        // Break the gold into flecks and ribbons with the same velocity
        // as the underlying paint, including the curling eastern tips.
        float line=abs(d+(kind==4.?.085:.035)+curl*.83+.022*sin(w*4.));
        float leaf=.50+.24*cos(w*2.+color.z)+.17*sin(w*5.)+.16*value+.11*ridge.b;
        float glimmer=(1.-smoothstep(.007,.082,line))*smoothstep(.32,.86,leaf);
        float thread=(1.-smoothstep(.002,.031,abs(line-.115)))*smoothstep(.71,.92,leaf);
        float strength=kind==4.?.97:kind==5.?.61:kind==6.?.77:kind==3.?.23:.31;
        c=mix(c,vec3(1.,.865,.49)+vec3(.15,.13,.21)*value,strength*gild*min(1.,glimmer+thread*.68));
      }
      if(edge&&abs(breath.x)>.001){
        // Moving glints travel on the ridges already present in the paint.
        float distance=kind==6.?abs(position.y-.5)*1.46:abs(position.x-.52)*2.18;
        float light=.5+.5*cos(6.28318531*(distance-breath.y+value*.15+d*.065));
        float cut=smoothstep(-.13,.48,value)*(.24+light*light*1.07);
        float gold=1.-smoothstep(.012,.133,abs(d+.069+curl));
        c+=abs(breath.x)*gild*cut*mix(vec3(.19,.26,.34),vec3(.47,.36,.12),gold);
      }
      pixel=vec4(opacity*clamp(c,vec3(.0),vec3(1.)),opacity);
    }`;
  function program(gl,vs,fs){
    const pipeline=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(pipeline,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(pipeline);
    if(!gl.getProgramParameter(pipeline,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pipeline));
    return pipeline;
  }
  function upload(gl,vertices,indices,layout){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    const stride=layout.reduce((a,b)=>a+b,0)*4;
    let offset=0;
    layout.forEach((n,k)=>{
      gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,stride,offset);
      offset+=n*4;
    });
    gl.bindVertexArray(null);
    return vao;
  }
  const sources=`
    uniform sampler2D wetPaint;
    uniform vec4 skyBox,edgeBox;
    vec3 flowing(vec3 c,vec2 uv,vec4 region){
      vec4 w=texture(wetPaint,region.xy+region.zw*uv);
      return c*(1.-w.a)+w.rgb;
    }
  `;
  function make(gl,owner,scene,rail=false){
    const sky=rail?[0,0,0,0]:[0,0,2950,950],edge=rail?[0,0,472,880]:[0,958,1800,880];
    const width=rail?472:2950,height=rail?880:1838;
    const box=r=>r.map((v,i)=>v/(i%2?height:width));
    const {data,idx}=mesh(scene,rail),vao=upload(gl,data,idx,[4,4,2]);
    const prog=program(gl,vertex,fragment);
    const slot=(program,name)=>gl.getUniformLocation(program,name);
    const breath=slot(prog,'breath'),clock=slot(prog,'clock'),weather=slot(prog,'weather'),gild=slot(prog,'gild');
    const {W,H,values}=bristles();
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,values);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const atlas=gl.createTexture();
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,atlas);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    const fb=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,atlas,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Wet paint target');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(prog);
    gl.uniform1i(slot(prog,'skyPaint'),0);
    gl.uniform1i(slot(prog,'edgePaint'),rail?0:7);
    gl.uniform1i(slot(prog,'ink'),9);
    const register=target=>{
      gl.useProgram(target);
      gl.uniform4fv(slot(target,'skyBox'),box(sky));
      gl.uniform4fv(slot(target,'edgeBox'),box(edge));
      if(target!==prog)gl.uniform1i(slot(target,'wetPaint'),10);
    };
    register(prog);register(owner);
    let last=NaN,flags=-1;
    const render=(t,o)=>{
      const f=+o.flow+2*o.swirl+4*o.starlight+8*o.sheen+16*o.moonArc;
      if(last===t&&flags===f)return;
      last=t;flags=f;
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,width,height);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);gl.bindVertexArray(vao);
      gl.uniform1f(clock,t);
      gl.uniform4f(weather,+o.flow,+o.swirl,+(o.flow&&o.starlight),+(o.flow||o.moonArc));
      gl.uniform1f(gild,+o.sheen);
      gl.uniform2f(breath,pressure,glisten);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_INT,0);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);gl.useProgram(owner);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    };
    render.register=register;
    return render;
  }
  return {make,sources,program,upload,rimKnots,magnify};
})();
