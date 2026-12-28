// A changing palette is a stack of wet fronts in the painting's coordinates.
// Store the palette ID, never a copy of the displayed frame. A new wash can
// therefore travel over earlier washes without freezing the motion beneath.
const NocturnePigment=(()=>{
  'use strict';
  const cap=12;
  const swatches=NocturneInk.palette.map(p=>p.shades.flatMap(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)));
  const pigments=new Float32Array(swatches.flat());
  const timing=NocturneMotion.bezier(.28,.09,.32,1);
  function timeline(state){
    const fronts=new Float32Array(cap*4),queue=[];
    let base=state.theme,target=base,previous=base,last=-1,frame;
    return function sample(now){
      if(state.reduced){base=previous=target=state.theme;queue.length=0}
      if(target!==state.theme){
        previous=target;target=state.theme;
        const [x,y]=state.dyeFrom||[540.16,109.5];
        const reach=Math.hypot(Math.max(x,900-x),Math.max(y,440-y)*1.28)+170;
        if(queue.length===cap)queue.shift();
        queue.push({x,y,reach,id:target,at:now});
      }
      if(now===last&&frame?.id===target&&frame.n===queue.length)return frame;
      last=now;
      while(queue.length&&now-queue[0].at>=1460)base=queue.shift().id;
      const n=queue.length;
      if(!n&&frame?.n===0&&frame.id===base)return frame;
      let t=1;
      for(let i=0;i<n;++i){
        const k=i*4,f=queue[i];
        t=timing((now-f.at)/1460);
        fronts[k]=f.x;fronts[k+1]=f.y;
        fronts[k+2]=-130+(f.reach+130)*t;fronts[k+3]=f.id;
      }
      const a=swatches[previous||target],b=swatches[target||previous];
      const tones=n?a.map((x,j)=>x+(b[j]-x)*t):swatches[target];
      return frame={base,fronts,n,id:target,t,grade:(previous?1-t:0)+(target?t:0),tones};
    };
  }
  const shader=`
  uniform vec3 rack[24], highlights[24];
  uniform vec4 fronts[12];
  uniform int groundKey, coats;
  vec3 pigment(int key,vec3 c,float blue,float light){
    if(key==0)return c;
    int j=key*4;
    vec3 a=mix(rack[j],rack[j+1],smoothstep(.055,.245,light));
    a=mix(a,rack[j+2],smoothstep(.22,.51,light));
    a=mix(a,rack[j+3],smoothstep(.48,.79,light));
    a+=max(0.,light-.74)*.57;
    a*=mix(.31,1.,smoothstep(0.,.135,light));
    vec3 h=mix(highlights[j],highlights[j+1],smoothstep(.08,.49,light));
    h=mix(h,highlights[j+2],smoothstep(.45,.84,light));
    h=mix(h,highlights[j+3],smoothstep(.82,.995,light));
    float hot=smoothstep(.015,.235,c.r-c.b)*smoothstep(.06,.28,c.r);
    return mix(mix(c,a,blue),h,hot);
  }
  vec3 wash(vec3 c,vec2 p){
    if(coats==0&&groundKey==0)return c;
    float blue=smoothstep(-.04,.17,c.b-c.r);
    float value=dot(c,vec3(.125,.515,.36));
    vec3 color=pigment(groundKey,c,blue,value);
    if(coats==0)return color;
    // Bend the wet edge with the same whorl and fluted brush marks as the sky.
    vec2 whirl=p-vec2(337.,146.);
    float spin=1.58*(1.-smoothstep(0.,144.,length(whirl)));
    vec2 paper=p+mat2(cos(spin)-1.,sin(spin),-sin(spin),cos(spin)-1.)*whirl;
    float stroke=paper.y+10.*sin(.024*paper.x+.012*paper.y)+3.8*sin(.055*paper.x-.022*paper.y);
    for(int i=0;i<coats;i++){
      vec4 f=fronts[i];
      vec2 d=(paper-f.xy)*vec2(1.,1.28);
      float dist=length(d);
      float wet=f.z-dist;
      if(wet< -136.)continue;
      vec3 next=pigment(int(f.w),c,blue,value);
      if(wet>136.){color=next;continue;}
      float flow=f.z*.0084;
      float eddy=sin(.077*stroke-flow+.012*paper.x);
      float tongue=sin(.032*paper.x+.04*stroke+flow+1.4*eddy);
      float ripple=sin(.147*stroke+.009*paper.x-flow*1.51);
      float capillary=smoothstep(0.,88.,dist)*(32.*eddy+16.*tongue+8.*ripple+5.*sin(stroke*.77+.043*paper.x-flow));
      float g=wet+capillary+12.*(value-.35);
      float soak=smoothstep(-70.,68.,g);
      float bloom=(1.-smoothstep(0.,45.,abs(g+9.*ripple)))*blue;
      color=mix(color,next,soak);
      color+=bloom*(.015+.065*value)*(vec3(.44,.67,.77)+next);
    }
    return color;
  }
  `;
  function link(gl,program){
    const loc=k=>gl.getUniformLocation(program,k);
    const coats=loc('coats'),ground=loc('groundKey'),fronts=loc('fronts[0]');
    gl.uniform3fv(loc('rack[0]'),pigments);
    gl.uniform3fv(loc('highlights[0]'),NocturnePalette.heat);
    let cached;
    return frame=>{
      if(frame===cached)return;
      gl.uniform1i(ground,frame.base);
      gl.uniform1i(coats,frame.n);
      if(frame.n)gl.uniform4fv(fronts,frame.fronts,0,frame.n*4);
      cached=frame;
    };
  }
  return {timeline,shader,link};
})();
