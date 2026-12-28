/* Only short interface sounds and synthesised ambience, created after a gesture. */
function createAmbience(state) {
  'use strict';
  let ac,output,send,feedback,wind,rain,ringTimer,windPan;
  const cfg=()=>state.settings;
  function gain(v,to){
    const node=ac.createGain();node.gain.value=v;
    node.connect(to);return node;
  }
  function noise(len){
    const b=ac.createBuffer(1,Math.floor(ac.sampleRate*len),ac.sampleRate);
    const d=b.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const n=ac.createBufferSource();n.buffer=b;n.loop=true;n.start();return n;
  }
  function filter(src,type,f,q){
    const node=ac.createBiquadFilter();
    node.type=type;node.frequency.value=f;node.Q.value=q;
    src.connect(node);return node;
  }
  function lfo(rate,depth,target) {
    const osc=ac.createOscillator();
    osc.frequency.value=rate;osc.connect(gain(depth,target));osc.start();
  }
  function start(){
    if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ac=new Audio();
    output=gain(0,ac.destination);
    const delay=ac.createDelay(1);
    delay.delayTime.value=.31;
    feedback=gain(.21,delay);send=gain(0,delay);
    delay.connect(feedback);delay.connect(gain(.45,output));
    windPan=ac.createStereoPanner();windPan.connect(output);
    wind=gain(0,windPan);
    const breeze=filter(noise(4.27),'bandpass',382,1.12);
    breeze.connect(wind);
    lfo(.078,96,breeze.frequency);lfo(.163,63,breeze.frequency);
    const hiss=filter(noise(2.92),'lowpass',6690,.04);
    rain=gain(0,output);
    filter(hiss,'highpass',1000,.58).connect(rain);
    const grains=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);
    const d=grains.getChannelData(0);
    for(let i=0;i<660;i++) {
      const j=Math.floor(Math.random()*d.length),w=Math.random()*.28+.12;
      const h=Math.random()**3*.096;
      for(let k=0;k<1280 && j+k<d.length;k++)d[j+k]+=Math.exp(-k/151)*h*(Math.sin(k*w)+Math.random()-.5);
    }
    const drops=ac.createBufferSource();drops.loop=true;drops.buffer=grains;drops.connect(rain);drops.start();
    sync();
  }
  function sync(){
    if(!ac)return;
    const o=cfg(),now=ac.currentTime;
    output.gain.setTargetAtTime(o.mute?0:state.volume*.0056,now,.032);
    wind.gain.setTargetAtTime(o.breeze?.31:0,now,.39);
    rain.gain.setTargetAtTime(o.rain?.98:0,now,.22);
    send.gain.setTargetAtTime(o.echo?.49:0,now,.022);
    if(!o.stereo)windPan.pan.setTargetAtTime(0,now,.08);
    clearTimeout(ringTimer);
    if(o.bells&&!o.mute)ringTimer=setTimeout(distant,5800+Math.random()*6400);
  }
  function strike(big=false,where=0){
    if(!ac||cfg().mute||(!cfg().chimes&&!big))return;
    const t=ac.currentTime,panner=ac.createStereoPanner();
    panner.pan.value=cfg().stereo?Math.max(-.91,Math.min(.91,where)):0;
    panner.connect(output);panner.connect(send);
    const root=(big?378:936)*(cfg().low?.5:1);
    const duration=big?3.5:.8;
    [1,2.014,2.76,4.116,5.38].forEach((ratio,i)=>{
      const wave=ac.createOscillator(),env=gain(0,panner);
      wave.frequency.value=root*ratio;
      const stop=t+duration*(1-i*.132);
      env.gain.setValueAtTime(.00001,t);
      env.gain.exponentialRampToValueAtTime((big?.077:.101)/((i+1)**1.88),t+(big?.027:.009));
      env.gain.exponentialRampToValueAtTime(.00001,stop);
      wave.connect(env);wave.start(t);wave.stop(stop+.025);
      wave.onended=()=>{wave.disconnect();env.disconnect();if(i===0)panner.disconnect()};
    });
  }
  function distant(){if(cfg().bells&&!cfg().mute){strike(true,Math.random()*1.6-.8);sync()}}
  function gesture(){
    const o=cfg();
    if(o.chimes||o.bells||o.rain||o.breeze)start();
  }
  document.addEventListener('pointerdown',gesture,{passive:true,capture:true});
  document.addEventListener('keydown',gesture,{capture:true});
  return {sync,gesture,strike,pan:n=>{if(ac&&cfg().stereo&&cfg().breeze)windPan.pan.setTargetAtTime(n*.49,ac.currentTime,.32)}};
}
