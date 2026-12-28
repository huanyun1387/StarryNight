/* All interface symbols are pen paths in a 24-unit viewBox. */
const NocturneInk=(()=>{
  'use strict';
  // The familiar silhouettes share the little four-point light of the sky.
  const shapes={
    search:'M16.5 16.5 22 22 M18.3 10.7a7.6 7.6 0 1 0-15.2 0 7.6 7.6 0 1 0 15.2 0M6.3 11a4.9 4.9 0 0 1 3.2-4.6',
    all:'M3 3h6.8v6.8H3z M3 14h6.8v6.8H3z M14 14h6.8v6.8H14z',
    stats:'M4.4 3.8H15M20.9 10.2V18q0 2.4-2.4 2.4H4.4Q2 20.4 2 18V6.2q0-2.4 2.4-2.4 M5 15.8l3.7-3.6 3.1 1.8 4-5',
    sky:'M4.3 3.8h15.4Q22 3.8 22 6v12q0 2.3-2.3 2.3H4.3Q2 20.3 2 18V6Q2 3.8 4.3 3.8Z M2 16.8l5.7-6.2 8.8 9.2 M13.2 15.8l3.5-3.7 5.2 5.9 M15.9 6.3a2.6 2.6 0 1 0 2.9 3.3A3.1 3.1 0 0 1 15.9 6.3Z',
    wind:'M1 9C8 10.9 9.5 3.1 15.9 4.6c6 1.5 5.5 9.6-.5 9.4-3.7-.1-3.6-5.7-.2-5.6 M1 13.6q4.9.8 8-2.4M4 18.7c2.1 2 5.1-1.8 7.4-.3 4.7 3.1 10.9 1.2 11.4-4.8',
    sound:'M8.3 17.7V6.5l12.4-3.6V15M8.3 9.4l12.4-3.5M8.3 17.7a3.55 2.7-15 1 1-6.8 1.9 3.55 2.7-15 1 1 6.8-1.9M20.7 15a3.55 2.7-15 1 1-6.8 1.9 3.55 2.7-15 1 1 6.8-1.9',
    colors:'M21.7 10.8c0 2.7-1.7 4.1-4.1 4.1h-2.3c-2.1 0-2.7 1.7-1.8 3.4 1.4 2.9-1.1 4-3.4 3.5C4.3 20.9 1.7 16 2.4 11 3 5.8 7.1 2.1 12.4 2.1c4.7 0 9.3 3.2 9.3 8.7z M7.6 13.1a.95.95 0 1 1-1.9 0 .95.95 0 0 1 1.9 0 M10 8.6a.95.95 0 1 1-1.9 0 .95.95 0 0 1 1.9 0',
    focus:'M2.8 9.1h5.5V3.6 M3 3l5.2 6 M15.7 3.4v5.7h5.6 M21 3.1l-5.1 5.8 M2.8 15.9h5.5V21 M3 21.4l5.2-5.3 M15.7 21v-5.2h5.5 M21 21.4l-5.1-5.5',
    reset:'M2 4.4v6.2h6M2.8 10.3A9.1 8.9 0 1 1 6.1 19M12.7 6.9a5.25 5.25 0 1 0 4.7 7.6A5.1 5.1 0 0 1 12.7 6.9Z',
    collapse:'M2 13.2Q9.8 11.4 16 12.5T22 12', close:'M5 5l14 14M19 5 5 19',
    star:'M12 1.9l3.2 6.85 7.4 1-5.37 5.28 1.33 7.02L12 18.6l-6.55 3.45 1.31-7.02-5.36-5.28 7.4-1Z',
    sparkle:'M12 0C13.45 9.1 14.8 10.5 24 12 14.8 13.55 13.5 14.9 12 24 10.45 14.9 9.1 13.5 0 12 9.1 10.5 10.5 9.1 12 0Z',
    power:'M12 1.5v9.2 M6.3 5.1a9.25 9.25 0 1 0 11.4 0',
    up:'M4.5 15.8 12 8.2l7.5 7.6',down:'M4.5 8.2 12 15.8l7.5-7.6',
    volume:'M2 9H6L11 4v16l-5-5H2z M14.9 8.4a5.1 5.1 0 0 1 0 7.2 M17.8 5a9.6 9.6 0 0 1 0 14',
    speed:'M3 18a10 10 0 1 1 18 0H3z M12 14l5.4-6.1 M6 13h1 M12 7v1',
    size:'M2 5h20v14H2zM6 10V8h2 M18 14v2h-2 M6 8l12 8',
    clock:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M12 6v6l4 2',
    tap:'M8 15V6a1.8 1.8 0 0 1 3.6 0v4l6 1.4q3 .7 2.4 4.7l-1 5H9L3 14q-1-3 2-2z M5 8C3-1 16-1 15 7',
    pin:'M13 2 22 11 M15 4l-7 6-4 .5 9.5 9.5L14 16l6-7M9 15l-7 7',
    center:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M12 2v5M12 17v5M2 12h5M17 12h5',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20M12 2Q3.5 12 12 22 20.5 12 12 2',
    date:'M3 5h18v16H3z M7 3v4M17 3v4M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1',
    check:'M4 12l5 5L20 6',
    moon:'M21.4 14.2A10 10 0 0 1 9.8 2.6 9.6 9.6 0 1 0 21.4 14.2Z'
  };
  const lights={search:[18.7,4,2.8],all:[17.6,6.25,5.6],stats:[19.3,4.5,4.1],wind:[5,5,2.64],
    sound:[3.4,7.5,3.07],colors:[15.15,8.43,4],focus:[12,12,2.25],reset:[17.5,7.2,2.88],collapse:[17.68,11.7,3.45]};
  function icon(name,size=16,solid=false,width=1.57){
    const body=name==='dot'?'<circle cx="12" cy="12" r="3"/>':'<path d="'+shapes[name]+'"/>';
    const light=lights[name];
    const accent=light?'<path stroke="none" fill="currentColor" class="accent" transform="translate('+light[0]+' '+light[1]+') scale('+light[2]/12+')" d="M0 -12 Q1.5 -1.5 11 0Q1.5 1.5 0 12Q-1.5 1.5 -11 0Q-1.5 -1.5 0 -12Z"/>':'';
    return '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="'+(solid?'currentColor':'none')+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+width+'">'+body+accent+'</svg>';
  }

  const TAU=2*Math.PI;
  let seed=31975;
  const rng=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const palette=[
    {key:'blue',en:'Nocturne',cn:'星夜流金',shades:['#061434','#153b77','#397ccd','#94cff9']},
    {key:'iris',en:'Wisteria',cn:'紫藤垂露',shades:['#191435','#4d4480','#978cce','#e9e3ff']},
    {key:'jade',en:'Lagoon',cn:'碧海生潮',shades:['#02202a','#0c5364','#2fa4a7','#acecd7']},
    {key:'rose',en:'Camellia',cn:'山茶映霞',shades:['#210f2c','#70354c','#c46e83','#ffd3be']},
    {key:'amber',en:'Ember',cn:'落日熔金',shades:['#241318','#683b2d','#bd784b','#ffe5b9']},
    {key:'ice',en:'Frost',cn:'霜月凝辉',shades:['#0d1c34','#43647f','#91b2c8','#eafcff']}
  ];
  function dab(c,x,y,r,fill) {
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function circleBrush(c,x,y,r,colors,count,spread,weight,spin){
    c.save();c.translate(x,y);c.rotate(spin);
    for(let i=0;i<count;i++){
      const angle=rng()*TAU, l=rng()**2*2.5+.09,d=r+(rng()-.5)*spread;
      c.strokeStyle=colors[Math.floor(rng()*colors.length)];
      c.lineWidth=(.24+1.2*rng())*weight;
      c.globalAlpha=.26+rng()*.71;
      c.beginPath();
      for(let j=0;j<=10;j++){
        const a=angle+j*l/10;
        const rad=d+(rng()-.5)*.64+.39*Math.sin(a*3);
        c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
      }
      c.stroke();
    }
    c.restore();
  }
  function active(cnv){
    const c=cnv.getContext('2d');c.scale(cnv.width/67,cnv.height/67);c.translate(33.5,33.5);
    const g=c.createRadialGradient(0,0,5,0,0,32.5);
    ['#40290bca','#895818c9','#f8ae3294','#ffb73637','#ffb63600'].forEach((a,i)=>g.addColorStop(i/4,a));
    dab(c,0,0,32.5,g);
    c.lineCap='round';
    circleBrush(c,0,0,19.35,['#e6a124','#ffeaa2','#ffd458','#ffc459','#fff8c1'],75,3.9,1.12,0);
    circleBrush(c,0,0,16.95,['#deb34b','#a55811','#fcd775','#fff899'],31,2,.82,0);
    for(let i=0;i<16;i++){
      c.strokeStyle=['#f9a835','#ffcb46','#ffe985','#ffe091'][i%4];
      c.lineWidth=rng()*1.7+.47;c.globalAlpha=.83;
      const s=rng()*4;
      c.beginPath();c.moveTo(-19-s,-24-rng()*6);
      c.bezierCurveTo(-26-s,-10,-23,15,-7+s,17+s);c.stroke();
    }
    c.globalAlpha=1;dab(c,-18,-9,1.4,'#fffbd2');
    NocturnePalette.bind(cnv);
  }
  // Tiny oil studies for the switches. An unlit switch has an ivory crescent.
  // Pulling the star across the track exposes its gilded wake.
  const inks=new Map();
  function piece(key,w,h,paint,css){
    if(!inks.has(key)){
      const tile=document.createElement('canvas');tile.width=w*6;tile.height=h*6;
      const c=tile.getContext('2d');c.scale(6,6);c.lineCap=c.lineJoin='round';
      const save=seed;seed=(912415+inks.size*7853)>>>0;
      paint(c);seed=save;inks.set(key,tile);
    }
    const tile=inks.get(key),copy=tile.cloneNode();
    copy.className=css;copy.getContext('2d').drawImage(tile,0,0);
    NocturnePalette.bind(copy,tile);return copy;
  }
  function star(c,x,y,r,col,turn=0){
    c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);
    c.fillStyle=col;c.fill(new Path2D('M0 -1 C.11 -.21 .18 -.1 .86 0 C.18 .11 .1 .17 0 1 C-.09 .18 -.19 .1 -.86 0 C-.18 -.11 -.1 -.2 0 -1'));
    c.restore();
  }
  const coldPaint=['#071632','#173267','#26599d','#5088c6','#87c3ff','#b7e2ff'];
  const goldPaint=['#723911','#bb701a','#d79221','#ffc329','#ffea8d','#fff3b4'];
  function track(warm){
    return piece(warm?'gold':'blue',46,26,c=>{
      c.translate(23,13);
      if(!warm)c.scale(-1,1);
      const pal=warm?goldPaint:coldPaint;
      const sky=c.createLinearGradient(0,-6,0,7);
      (warm?['#824910','#56271b','#59311e','#b46c12']:['#1c366f','#0b1b42','#0c1d43','#1b467c']).forEach((col,i)=>sky.addColorStop(i/3,col));
      const contour=new Path2D('M-18 1C-15.4 -6 -1 -6.8 9 -7 C18.4 -7 20.2 3.6 11.5 6.6 C5.4 8.1 -20.6 7.3 -18 1Z');
      c.fillStyle=sky;c.fill(contour);
      c.save();c.clip(contour);
      for(let i=0;i<44;i++){
        const off=rng()*11-5.5;c.beginPath();c.moveTo(10,off+.44);
        c.bezierCurveTo(-2,-3.1+off,-4,4.1+off,-16,1.1+off);
        c.strokeStyle=pal[i%5];c.globalAlpha=.08+rng()*.21;c.lineWidth=.12+rng()*.94;c.stroke();
      }
      c.restore();
      for(let n=0;n<53;n++){
        const i=(n%2)*2-1,bend=.63+rng()*.54,off=(rng()-.5)*1.1;
        const x=10+(rng()-.5)*3.6;
        c.strokeStyle=pal[Math.floor(rng()*pal.length)];c.globalAlpha=.42+.52*rng();c.lineWidth=.13+rng()*.61;
        c.beginPath();c.moveTo(x,(6.44+off)*i);
        c.bezierCurveTo(-6,7.8*bend*i+off,-15,5.5*bend*i+off,-17.7-(n%5)*.68,+1.4+rng()*1.8);
        c.stroke();
      }
      c.globalAlpha=1;c.save();c.clip(contour);
      for(let k=0;k<36;k++){
        const x=rng()*32-16,y=rng()*13-6;
        dab(c,x,y,.087+rng()*.32,pal[2+k%4]);
      }
      c.restore();
      for(let i=0;i<10;i++){
        const z=(rng()-.5)*1.32;
        c.strokeStyle=pal[1+i%5];c.lineWidth=.09+rng()*.49;c.globalAlpha=.61+rng()*.34;
        c.beginPath();c.moveTo(-18,2+z);
        c.bezierCurveTo(-10,-4.3+z,-7,7+z,2,-.86+z);c.bezierCurveTo(5,-2+z,8,-4,13,-4.3);c.stroke();
      }
      c.globalAlpha=1;
      star(c,-10.6,-1.34,1.79,pal[5]);star(c,-4.9,2.1,1.12,pal[5],.14);star(c,-1.67,-3.27,.88,pal[4]);
    },warm?'warm':'cool');
  }
  function heart(warm){
    return piece(warm?'sun':'moon',26,26,c=>{
      c.translate(13,13);
      const colors=warm?goldPaint:coldPaint;
      const halo=c.createRadialGradient(0,-.6,0,0,0,12.6);
      (warm?['#fff2a8','#ffcd30','#f9ac2372','#ffbd2400']:['#d2e8ff','#89bdff61','#2a78dd44','#1d82de00']).forEach((v,i)=>halo.addColorStop(i/3,v));
      dab(c,0,0,12.6,halo);
      dab(c,0,0,6.7,warm?'#f2a215':'#0d234b');
      circleBrush(c,0,0,6.8,colors,58,2.8,.72,.37);
      circleBrush(c,0,0,5.8,colors.slice(2),20,1.34,.58,1.43);
      if(warm){
        const sun=c.createRadialGradient(0,0,0,0,0,5.9);
        ['#fffbd3','#ffe569','#ffae0d','#bd5811'].forEach((v,i)=>sun.addColorStop(i/3,v));
        dab(c,0,0,5.84,sun);
        circleBrush(c,0,0,4.68,goldPaint.slice(2),29,1.91,.53,2);
        star(c,0,0,5.15,'#fff5c4',.79);
        star(c,0,0,9.3,'#fffde4',.036);
        dab(c,0,0,1.48,'#fffef2');
      }else{
        const rim=c.createLinearGradient(-3.8,-4.8,4.5,5.6);
        rim.addColorStop(0,'#73aeec');rim.addColorStop(.39,'#c9ecff');rim.addColorStop(.69,'#fff9d7');rim.addColorStop(1,'#9ed5fb');
        c.fillStyle=rim;
        c.fill(new Path2D('M.58 -5.1 C-6.35 -5.26 -7.2 4.64 -.39 5.18 Q3.02 5.71 5.2 2.23 C-1.06 4.46 -4.34 -2.09 .58 -5.1 Z'));
        star(c,2.54,-1.96,1.72,'#ebf7ff',.13);
        dab(c,4.06,-.02,.34,'#a1cefa');
      }
    },warm?'day':'night');
  }
  function rocker(parent) {
    const s=document.createElement('span');s.className='rocker';s.setAttribute('aria-hidden','true');
    const bead=document.createElement('i');bead.className='bead';
    bead.append(heart(false),heart(true));
    s.append(track(false),track(true),bead);parent.append(s);
  }
  function colorDab(canvas,i,chosen) {
    const saved=seed;seed=902709+i*9865;
    const c=canvas.getContext('2d'),col=palette[i].shades;
    c.save();c.scale(3,3);c.translate(25,25);c.lineCap='round';
    const g=c.createLinearGradient(-11,13,9,-13);
    col.forEach((v,i)=>g.addColorStop(i/3,v));
    dab(c,0,0,15.9,g);
    circleBrush(c,0,0,11,col,48,12,1.66,i);
    circleBrush(c,0,0,16.75,col,31,3,.77,i);
    if(chosen)circleBrush(c,0,0,20.5,['#ac7138','#ffdf87','#fff5c1'],38,1.74,.88,i);
    c.fillStyle='#fff0ab';c.shadowBlur=10;c.shadowColor='#ffc348';
    c.beginPath();c.arc(0,0,7,-.23,4.26);c.arc(3.02,-3.21,6.6,3.52,.26,true);c.closePath();c.fill();
    c.restore();seed=saved;
  }
  // Reuse small painted dabs at native resolution. The icon itself stays
  // vector sharp when the user changes DPI or panel size.
  function glade(){
    const node=piece('glade',36,36,c=>{
      c.translate(18,18);
      const fog=c.createRadialGradient(0,0,1,0,0,17);
      ['#1f4070a6','#24579b83','#3278bf00'].forEach((v,i)=>fog.addColorStop(i/2,v));
      dab(c,0,0,17,fog);
      for(let i=0;i<64;i++){
        const a=rng()*TAU,r=10.7+rng()*3.61,span=rng()*.79;
        c.strokeStyle=coldPaint[i%6];c.lineWidth=.13+rng()*.68;
        c.globalAlpha=.18+rng()*.74;
        c.beginPath();c.arc(0,0,r,a,a+span);c.stroke();
      }
      for(let i=0;i<21;i++){
        c.strokeStyle=goldPaint[i%6];c.lineWidth=.13+rng()*.64;
        c.globalAlpha=.38+rng()*.61;
        const a=rng()*1.64+(i%2?1.64:4.77);
        c.beginPath();c.arc(0,0,11.84+rng()*1.63,a,a+rng()*.48);c.stroke();
      }
      c.globalAlpha=1;
      star(c,10.25,-7.9,2.29,'#fff2b2');star(c,-11.4,6.2,1.23,'#fff6c9');
    },'glade');
    node.setAttribute('aria-hidden','true');return node;
  }
  function ruler(){
    function strand(active){
      return piece(active?'trail':'unlit',265,12,c=>{
        const a=active?goldPaint:coldPaint;
        const tint=c.createLinearGradient(0,0,265,0);
        const colors=active?['#965a23','#ffca52','#ffe490','#efb83b','#fff2ac']:['#4572b0','#82ace3','#619de1','#2b66a8','#8acbef'];
        colors.forEach((v,i)=>tint.addColorStop(i/4,v));
        c.fillStyle=tint;c.globalAlpha=.83;
        c.fill(new Path2D('M.3 6.4 C39 5.05 91 4.9 128 5.46 S231 4.7 264.8 5.96 Q196 7.51 155 6.7 T67 7.1 Q15 7 .3 6.4Z'));
        for(let j=0;j<195;j++){
          const x=rng()*261,q=.34+rng()*.66,y=6+(rng()-.5)*2.31;
          c.strokeStyle=a[2+j%4];c.lineWidth=.1+q*.55;
          c.globalAlpha=.22+rng()*.59;
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y+(rng()-.5)*1.43,Math.min(265,x+rng()*24),y+(rng()-.5));c.stroke();
        }
        c.globalAlpha=.93;
        for(let i=0;i<=10;i++)star(c,2+(261*i/10),6,i%5?1.66:3.27,a[5],.04);
      },active?'litTrack':'coldTrack');
    }
    const line=document.createElement('span');
    line.className='guide';line.setAttribute('aria-hidden','true');
    const orb=heart(true);orb.className='pilot';
    line.append(strand(false),strand(true),orb);return line;
  }
  function actionDab(){
    const node=piece('action',92,32,c=>{
      const ribbon=new Path2D('M1 19 Q11 8 29 8 C44 4 62 7 73 5 Q81 5 91 11 C82 14 81 22 62 25 Q37 28 26 25 Q15 26 1 19Z');
      const haze=c.createLinearGradient(0,2,0,30);
      ['#37679f','#1d3b78','#0d2550','#061b48','#183c67','#49688a'].forEach((v,i)=>haze.addColorStop(i/5,v));
      c.fillStyle=haze;c.fill(ribbon);
      for(let i=0;i<144;i++){
        const j=i%2?1:-1,o=(rng()-.5)*2.21,x=rng()*37;
        const start=x+1,end=Math.min(91,start+22+rng()*71);
        c.globalAlpha=.32+rng()*.57;c.strokeStyle=(i%6===0?goldPaint:coldPaint)[i%5+1];c.lineWidth=.09+rng()*.82;
        c.beginPath();c.moveTo(start,17+o+j*9*Math.sin(start*.036));
        c.bezierCurveTo(start+9,16+o+j*11,end-12,16+o+j*10,end,14+o+j*9*Math.sin(end*.033));
        c.stroke();
      }
      c.globalAlpha=.9;star(c,78,8,2.21,'#fff2ae');star(c,13,24,1.39,'#ffdf87');
    },'actionDab');
    node.setAttribute('aria-hidden','true');return node;
  }
  return {icon,active,rocker,colorDab,palette,glade,ruler,actionDab};
})();
