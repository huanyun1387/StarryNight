/* One wide oil painting, from panel to desktop. The central 1100 x 685 view
   is surrounded by more sky and country, so camera travel reveals real strokes. */
function starryLandscape(aspect){
  const W=1100,H=685;
  const paths=[
    // The curl is written from its eye to the edge in a single gesture.
    {rate:-22,kind:'foam',points:[[479,207,3],[468,198,6],[452,210,9],[457,230,13],[478,240,15],[501,231,19],[514,206,23],[504,178,26],[468,157,29],[426,151,31],[377,161,27],[315,201,24],[252,229,24],[196,227,18],[118,182,20],[38,159,13],[-63,180,1]]},
    {rate:24,kind:'foam',points:[[469,220,3],[491,247,12],[528,258,23],[575,252,32],[631,235,36],[681,230,31],[713,243,26],[722,266,18],[708,291,15],[683,292,10],[676,277,7],[685,270,2]]},
    {rate:-17,kind:'blue',points:[[475,218,0],[450,198,6],[423,215,13],[420,248,19],[449,276,22],[500,284,22],[558,270,26],[628,250,23],[690,248,12],[702,273,3]]},
    {rate:18,kind:'silk',points:[[476,169,0],[510,185,8],[538,218,18],[577,231,17],[635,213,14],[696,197,15],[736,210,15],[801,244,13],[854,246,14],[915,221,12],[976,226,8],[1044,264,7],[1155,242,1]]},
    {rate:21,kind:'blue',points:[[63,304,1],[186,285,16],[298,234,25],[366,193,34],[419,180,22],[461,185,8],[473,206,1]]},
    {rate:16,kind:'blue',points:[[363,313,0],[425,274,22],[520,324,23],[577,312,21],[642,281,16],[682,313,15],[717,322,19],[763,306,13],[796,283,10],[871,279,5],[982,332,1]]},
    {rate:-17,kind:'silk',points:[[935,187,0],[871,200,13],[799,177,17],[706,155,13],[618,175,17],[581,196,12],[553,176,8],[519,124,14],[440,106,13],[361,101,10],[292,74,4]]},
    {rate:18,kind:'sky',points:[[-51,60,1],[101,28,11],[221,58,14],[358,15,21],[506,40,16],[654,35,12],[787,8,14],[926,28,17],[1049,23,20],[1150,-20,2]]},
    {rate:14,kind:'sky',points:[[-52,337,3],[54,319,19],[191,352,20],[360,387,24],[460,357,24],[564,355,22],[681,334,13],[827,291,9],[1005,302,13],[1163,252,4]]},
    {rate:-9,kind:'horizon',points:[[1151,319,16],[1056,313,19],[987,355,16],[875,361,24],[761,391,25],[632,394,20],[506,400,25],[376,423,18],[279,407,14],[146,376,13],[68,346,15],[-40,359,1]]},
    // The air continues beyond the church. This wing remains exposed
    // behind the right-hand menu when the camera comes home.
    {rate:18,kind:'foam',points:[[975,207,1],[1031,172,10],[1089,146,16],[1132,147,16],[1162,168,13],[1155,196,10],[1132,202,8],[1123,189,4],[1131,184,1]]},
    {rate:16,kind:'silk',points:[[1002,96,2],[1043,103,9],[1077,129,15],[1121,126,20],[1210,102,23],[1295,119,27],[1363,164,21],[1433,182,14],[1507,156,8],[1542,147,2]]},
    {rate:19,kind:'blue',points:[[1111,230,1],[1172,203,13],[1214,162,18],[1282,151,18],[1333,194,16],[1399,215,20],[1466,208,13],[1535,179,7],[1574,136,2]]},
    {rate:24,kind:'foam',points:[[1277,373,1],[1357,345,19],[1410,319,17],[1431,280,18],[1463,237,23],[1511,228,25],[1541,240,16],[1545,264,14],[1527,277,9],[1506,270,5],[1508,257,1]]},
    {rate:-17,kind:'silk',points:[[1905,59,1],[1769,74,25],[1657,121,25],[1615,175,17],[1581,253,13],[1544,294,13],[1492,297,8],[1457,266,2]]},
    {rate:19,kind:'sky',points:[[1127,257,1],[1207,245,16],[1239,252,13],[1289,270,19],[1351,267,15],[1397,221,13],[1454,196,9],[1532,193,9],[1587,217,3]]},
    {rate:-13,kind:'horizon',points:[[2048,295,1],[1883,336,21],[1741,313,26],[1653,311,22],[1562,343,24],[1494,342,18],[1379,384,22],[1282,375,24],[1199,353,20],[1118,328,16],[1044,343,1]]},
    {rate:15,kind:'silk',points:[[-447,168,1],[-322,218,16],[-277,210,20],[-253,177,14],[-217,157,18],[-158,162,23],[-106,191,18],[-6,171,14],[41,151,3]]},
    {rate:13,kind:'horizon',points:[[-447,337,2],[-341,314,16],[-280,310,26],[-186,361,21],[-92,356,17],[12,348,9],[72,360,1]]}
  ];
  const stars=[[336,337,30],[108,118,20],[93,267,13],[242,56,11],
    [308,118,20],[394,63,10],[547,109,14],[650,100,19],
    [788,87,11],[939,125,48],[1041,237,13],[811,307,8],
    [1122,78,15],[1262,60,9],[1415,68,11],[1554,160,22],[1624,308,13],[1833,153,17],
    [-139,87,13],[-235,262,17],[-353,127,23],
    [447,-87,17],[738,-64,12],[914,-133,18],[247,-113,11],[1126,-76,14]];
  const bounds={
    vista:[-400,-206,2360,760],hills:[-400,234,2360,606],
    ground:[-400,340,2360,500],pigments:[0,0,768,576],
    town:[-400,340,2360,500],bank:[536,322,1424,518],foreground:[-40,0,468,840]
  };
  const river=[[1095,499,1],[999,526,4],[967,546,6],[994,554,6],[1008,565,8],
    [982,577,10],[910,589,12],[868,604,14],[883,621,20],[930,638,25],
    [947,657,32],[902,687,43],[759,726,62],[715,764,79],[805,839,118]];
  return {type:'landscape',W,H,aspect,paths,stars,bounds,river};
}

function paintLandscape(v,k){
  'use strict';
  const {W,H,paths,stars,aspect}=v;
  const {ctx:c,fade,band,stroke,fill,gild,whisk,oval,glow,line,spline,fleck,scumble,orbit,sun,lunar,cypresses,
    marine,ocean,deep,light,yellow,gold,pearl,shadow,rand,pick,range,signed,palette}=k;
  const {sin,cos,abs,min,max,round,sqrt,PI}=Math;
  const cold=palette('041439 0b2c56 0e3361 0b376a 164e87 102352 102a68 224b95 3973ac 2d61a9');
  const foam=palette('4595ca 589ad1 86b5d1 abcee3 5c89a6 99ccd9 709dc4 c4dbe3 80c6d7 a4c5cf');
  const ice=palette('adc8d4 78b7bf 438fba 4d83b0 376094 204a74 3878a6 519eb1 5495d2');
  const teal=palette('103556 164575 3970a2 326587 2c6d98 325882 144972 224672 1484a2 3f9ebb');
  const roundX=1;
  function sky(){
    fill('M-420 -240H2010V601H-420Z',fade(0,-121,40,446,['#040e29','#0a2053','#143b77','#1a5698','#366fb0']));
    glow(463,208,276,'#418bd3',.58);glow(904,139,257,'#3889c5',.52);
    glow(109,94,174,'#2e62a3',.73);glow(630,278,226,'#2565b3',.54);
    glow(1517,165,231,'#377ae3',.62);
    glow(1115,161,175,'#438dd2',.47);
    for(let n=0;n<30200;n++){
      const x=range(-407,1975),y=range(-214,553);
      const th=.32*sin(x*.016+y*.026)+.13*sin(x*.033-y*.053)+signed()*.16;
      fleck(x,y,range(2,21),th,range(.36,3.7),pick(y<73?cold:teal),range(.09,.59));
    }
    for(let j=-12;j<39;j++){
      const a=[],y=-37+j*15;
      for(let x=-465;x<2018;x+=59){
        a.push([x,y+16*sin(x*.015+j*.32)+9*sin(x*.011+y*.055)+signed()*6,range(3,18)]);
      }
      band(a,j<8?cold:j<21?teal:ocean,{body:.4,amount:.52,opacity:.57,rough:1.58,span:1.21});
    }
    for(const i of [7,4,8,2,6,3,5,1,0,9,17,18,15,14,11,12,16,13,10]){
      const b=paths[i],hi=b.kind==='foam',cap=b.kind==='horizon';
      const s=band(b.points,hi?marine:cold,{rough:1.83,body:1.37,amount:.99,span:1.27,opacity:cap?.83:.94});
      const fog=hi?foam:cap?ice:(i===3||i===6)?ocean:teal;
      const split=hi?ice:ocean;
      band(s,fog,{body:.79,amount:1.25,rough:1.54,span:1.1,opacity:hi?.98:.85,
        accent:(q,x,pass)=>pick(abs(q)>.82?marine:abs(q)>.44?split:pass===1&&i===0?foam:fog)});
      scumble(s,fog,.94,.8,1.05);
      for(let j=0;j<s.length*.81;j++){
        const p=rand()*s.length,q=range(-1.13,1.17);
        stroke(s,p,p+range(5,53),q,range(.42,4.7),pick(abs(q)>.8?marine:abs(q)>.41?split:fog),range(.36,.94),1.49,2);
      }
      if(hi)gild(s,-.13,.64,1.04,[[.026,.08],[.19,.23],[.33,.38],[.57,.63],[.78,.81]]);
      if(cap)gild(s,.07,.41,1.43,[[.079,.15],[.33,.39],[.43,.51],[.59,.79]]);
    }
  }

  function constellations(){
    for(let i=0;i<stars.length;i++){
      const [x,y,r]=stars[i];
      // Stars, their light and their surrounding air share a single space.
      c.save();c.translate(x,y);
      const moon=i===9;
      if(moon)k.underMoon(r);
      glow(0,0,r*3.7,'#508ed8',.4);
      orbit(0,0,r,1.32,2.96,teal,round(r*8),{a:.83,jitter:.26,minArc:.04,maxArc:1.12,minW:.64,maxW:4.2});
      orbit(0,0,r,1.33,2.21,ice,round(r*5.55),{a:.73,jitter:.19,minW:.3,maxW:3.1});
      orbit(0,0,r,1.45,2.38,foam,round(r*1.08),{a:.76,jitter:.23,minArc:.08,maxArc:.51,minW:.71,maxW:3.2});
      if(moon){
        c.rotate(-.23);c.scale(r/22.1,r/22.1);c.translate(-398,-121);lunar();
      }else{
        c.rotate(signed()*.23);
        const u=range(.46,.84);
        orbit(0,0,r,.66,1.82,pearl,round(r*3.7),{a:.9,jitter:.24,minArc:.05,maxArc:1.21,minW:.38,maxW:2.6});
        sun(0,0,r*u);
        orbit(0,0,r,.88,1.37,pearl,round(r*1.1),{a:.97,jitter:.15,minArc:.08,maxArc:.91,minW:.59,maxW:2.37});
      }
      c.restore();
    }
  }
  const shale=palette('11234b 172855 26497e 3769a8 205693 255289 305b84 537ca0 061942 141e3f 080e22');
  const olive=palette('041128 0b2030 09172d 1b3143 112643 153856 21414b 286074 376372 405f62 64674e 887743');
  const cobalt=palette('305598 3454a1 3868ae 204a84 23407b 14417b 123067 4572a0 347488 16386b 162956');
  const ink=palette('03091b 01091b 061438 102948 010d23 102133 0a1927 0f1c37');
  function ridge(coords,stops,shade,depth,patch=1){
    const [first,last]=[coords[0],coords[coords.length-1]];
    const left=[],right=[];
    if(first[0]>-150)for(let x=-460;x<first[0]-20;x+=56)
      left.push([x,first[1]+23*sin((x-first[0])*.016)+signed()*9,range(2,8)]);
    if(last[0]<1490)for(let x=last[0]+54;x<2070;x+=53)
      right.push([x,last[1]+min(1,(x-last[0])/158)*52+30*sin((x-last[0])*.019)+signed()*11,range(2,8)]);
    const s=spline([...left,...coords,...right]),n=s.length;
    const poly=new Path2D();
    for(let j=0;j<n;j+=3)poly.lineTo(s[j].x,s[j].y);
    poly.lineTo(2030,865);poly.lineTo(-478,865);poly.closePath();
    const y=s[round(n*.41)].y;
    fill(poly,fade(170,y-60,154,y+depth,stops));
    c.save();c.clip(poly);
    for(let i=0;i<depth*31*patch;i++){
      const p=s[round(rand()*(n-1))],h=rand()*depth;
      const angle=Math.atan2(p.nx,-p.ny)*.71+sin(p.x*.035+h*.02)*.32+signed()*.27;
      fleck(p.x,p.y+h,range(3,31),angle,range(.48,3.43),pick(shade),range(.2,.91));
    }
    for(let j=0;j<depth/6;j++){
      const strip=[];
      for(let i=0;i<n;i+=48){
        const p=s[i];
        strip.push([p.x,p.y+6*j+7*sin(p.x*.027+j*.25)+signed()*5,range(.1,6.2)]);
      }
      band(strip,shade,{opacity:.75,rough:2.4,body:.73,span:.75,amount:.43});
    }
    c.restore();
    band(s,ink,{opacity:.83,rough:1.32,amount:.84,body:.88});
    for(let i=0;i<n*.96;i++){
      const t=range(0,n-2);
      stroke(s,t,t+range(1,53),range(-1.62,.19),range(.34,4.7),pick(shade),range(.46,.91),1.95,1.8);
    }
    return s;
  }
  function hills(){
    const far=ridge([[-30,352,3],[45,367,6],[108,368,5],[170,394,4],[292,448,1],[352,452,6],[418,448,3],[480,432,3],[521,422,5],[565,417,4],[614,422,3],[698,408,4],[757,402,7],[797,387,6],[871,380,4],[933,360,5],[997,360,4],[1036,339,6],[1075,334,4],[1145,294,8]],
      ['#619ec3','#305ca0','#1e487a'],cobalt,116);
    for(let j=0;j<350;j++){
      const i=rand()*far.length;
      stroke(far,i,i+range(7,72),range(.37,2.5),range(.44,3.15),pick(ice),.82,1.31,2.1);
    }
    ridge([[-30,408,5],[23,394,4],[122,414,5],[176,443,6],[264,467,7],[346,471,3],[446,482,3],[515,479,2],[641,461,5],[702,444,3],[768,448,6],[823,431,3],[866,422,6],[911,395,4],[954,394,4],[984,377,6],[1043,385,5],[1103,363,7],[1140,373,3]],
      ['#326a99','#17386d','#132a4b'],shale,126,.8);
    const nearer=ridge([[-30,464,3],[56,446,6],[113,454,3],[187,467,5],[244,488,4],[335,494,7],[432,502,5],[526,510,5],[579,508,5],[667,489,6],[713,494,4],[762,486,4],[803,467,4],[864,465,6],[931,446,4],[1003,438,7],[1086,412,7],[1145,425,2]],
      ['#182f49','#0f2746','#0c1430'],olive,215,.88);
    gild(nearer,.31,.43,.84,[[.13,.16],[.36,.46],[.67,.73],[.89,.98]]);
    band([[93,615,1],[363,531,4],[622,524,3],[761,506,4],[928,516,13],[1107,473,3]],shale,{body:1.24,amount:.87});
    band([[8,497,2],[128,542,16],[219,560,4],[376,622,22],[489,631,11],[694,624,9],[935,553,9],[1154,555,6]],shale,{rough:1.6,body:1.1});
  }
  // Buildings are facets laid in with a palette knife. Brush direction
  // changes at each eave. Warm windows sit inside cool, uneven masonry.
  const stone=palette('41678b 5178a0 394f68 233d60 3a547b 122751 516883 677889 1e3964 46638a 2a557d');
  const tile=palette('122043 071530 253566 142749 314b6f 1b3967 142e5a 233959 131841 273a4f 806048');
  const night=palette('09163b 0e1c37 021127 162841 243745 264968 193655 081935 1f3853');
  function face(points,colors,angle,detail=1,luminous=0){
    const shape=new Path2D();
    const X=points.map(p=>p[0]),Y=points.map(p=>p[1]);
    const x=min(...X),y=min(...Y),w=max(...X)-x,h=max(...Y)-y;
    for(const [a,b] of points)shape.lineTo(a,b);
    shape.closePath();
    fill(shape,pick(colors));
    c.save();c.clip(shape);
    for(let i=0;i<.185*w*h*detail;i++)
      fleck(x+rand()*w,y+rand()*h,range(2,15),angle+signed()*.24,range(.43,3.55),pick(colors),range(.38,.93));
    if(luminous){
      for(let i=0;i<.1*w*h;i++)
        fleck(x+rand()*w,y+rand()*h,range(1,11),angle+signed()*.22,range(.44,2.35),pick(ice),luminous*range(.28,.85));
    }
    c.restore();
    for(let i=0;i<points.length;i++){
      const [X,Y]=points[i], [a,b]=points[(i+1)%points.length];
      line(X,Y,a,b,range(.8,2.42),pick(ink),.98);
      if(rand()<.7)line(X+signed()*1.6,Y-1+signed(),a+signed()*1.2,b-2,range(.44,1.61),pick(ice),.51);
    }
  }
  function windowLight(x,y,w,h,lit=true){
    line(x-.3,y-.8,x+.45,y+h+.8,w+2.1,'#061229');
    if(lit){
      glow(x,y+h*.5,max(w*3,h*1.35),'#ee8c22',.48);
      line(x,y,x+.3,y+h,w,pick(pearl),.88);
      line(x-w*.18,y+.26*h,x+w*.04,y+.85*h,w*.62,pick(yellow));
      for(let i=0;i<5;i++)
        fleck(x+signed()*w*.67,y+rand()*h,range(.3,3),PI*.5+signed()*.8,range(.3,1.13),pick(gold),.94);
    }
  }
  function home(x,y,w,lightness){
    c.save();c.translate(x,y);c.rotate(signed()*.08);
    const h=w*range(.46,1.06),r=w*range(.28,.67),d=w*range(.71,1.77);
    const t=-h-r,s=range(-.17,.18)*w,a=w*range(.31,.67);
    face([[0,-h],[a,t],[w,-h],[w+signed()*1.62,0],[0,1]],lightness>.36?stone:shale,PI*.5,.72);
    face([[w,-h],[w+d,-h+s],[w+d+.33,s],[w,0]],night,PI*.5,.81);
    face([[a,t],[a+d,t+s],[w+d+1.36,-h+s],[w,-h]],tile,.85,.94);
    line(-1,-h,a,t,range(1,2.85),pick(ice),range(.6,.9));
    line(a-1,t,a+d,t+s,range(.6,2.24),pick(cobalt),.78);
    const f=rand()<.39;
    for(let j=0;j<2;j++)windowLight(w*(.26+.46*j),-h*.75,w*.118,h*.32,f&&rand()<.8);
    for(let j=0;j<d/w*2.03;j++)windowLight(w+(.14+j*.34)*d,-h*.72+s*.42,w*.092,h*.24,rand()<.145);
    c.restore();
  }
  function bellTower(){
    // The steeple and the cypress carry the verticals of the composition.
    c.save();c.translate(523,587);c.scale(min(1.35,max(.71,Math.sqrt(roundX))),1);c.translate(-523,-587);
    const limestone=palette('8592a8 7f919c 627896 577494 6b9bc1 a4afa4 ababa0 64769a');
    face([[501,606],[497,552],[526,528],[617,539],[619,601]],stone,PI*.49,1.23,.34);
    face([[494,552],[527,521],[591,527],[629,559],[557,555]],tile,.71,1.25);
    face([[506,610],[504,498],[535,494],[536,606]],limestone,PI*.52,.99,.49);
    face([[535,494],[549,503],[552,606],[536,606]],shale,PI*.47,1.12);
    face([[501,500],[523,383],[536,496]],tile,PI*.56,1.32,.43);
    face([[523,383],[552,503],[536,496]],ink,PI*.42,1.5);
    for(let i=0;i<17;i++){
      const t=rand();
      line(503+20*t,499-116*t,504+20*t,488-111*t,range(.47,1.55),pick(foam),.82);
    }
    line(522,387,523,375,1.53,'#081534');
    for(let i=0;i<7;i++)
      line(505+signed()*2,500+signed()*4,533+signed()*2,496+signed()*4,range(.49,2.6),pick(stone),.81);
    for(let i=0;i<2;i++)windowLight(513+i*12,516,4.52,13.5,i===0);
    for(let i=0;i<4;i++)windowLight(562+i*14,567,4.97,13.1,i===1);
    windowLight(522,572,8.9,28.2,false);
    face([[561,610],[557,568],[581,549],[604,568],[605,608]],stone,1.58,.9,.29);
    face([[581,549],[608,552],[634,575],[604,568]],night,.7);
    face([[604,568],[634,575],[632,613],[605,608]],night,1.51);
    windowLight(580,575,5.16,17,true);c.restore();
  }
  function grove(x,y,w,h,pal=olive){
    c.save();c.translate(x,y);
    const theta=signed()*.25;
    c.rotate(theta);
    line(0,1,0,-h*.38,w*.18,pick(ink),.82);
    oval(0,-h*.4,w*.55,h*.61,pick(ink),.9);
    for(let j=0;j<w*h*.11;j++){
      const pos=signed(),alt=range(.11,.92)*(1-pos*pos*.68);
      const a=pos*w*.72,b=-alt*h;
      const dir=-PI*.5+pos*.77+signed()*.91;
      fleck(a,b,range(1.5,min(h*.57,15)),dir,range(.44,3),pick(alt>.47?pal:ink),range(.43,.95));
    }
    for(let i=0;i<w*1.45;i++){
      const t=range(-1.1,1.1);
      const q=range(.82,1.08),xx=sin(t)*q*w*.55,yy=-h*(.39+.54*cos(t)*q);
      fleck(xx,yy,range(2,10),t*1.2+signed()*.6,range(.58,2.8),pick(pal),.91);
    }
    c.restore();
  }
  function inWater(x,y,r){
    if(y<493-r||x<697||x>1131)return false;
    const bends=v.river;
    for(let j=1;j<bends.length;j++){
      const [x0,y0,w]=bends[j-1],[x1,y1]=bends[j];
      const a=x1-x0,b=y1-y0,t=min(1,max(0,((x-x0)*a+(y-y0)*b)/(a*a+b*b)));
      if((x-x0-a*t)**2+(y-y0-b*t)**2<(w+r+2)**2)return true;
    }
    return false;
  }
  function town(terrain=false){
    if(!terrain){
    for(let i=0;i<107;i++){
      const x=range(-372,1960);
      const y=523-max(0,360-abs(x-1064))*.156+signed()*9;
      if(!inWater(x,y,12))grove(x,y,range(8,22),range(12,37),shale);
    }
    for(let row=0;row<3;row++){
      for(let x=-384+signed()*21;x<1960;){
        const w=range(9,16)+row*4.3;
        const y=534+row*31+signed()*11+15*sin(x*.027)-max(0,284-abs(x-1130))*.189;
        if(!inWater(x+w,y-w*.54,w*1.31)){
          if(rand()<.32)grove(x,y,w*1.63,range(19,57));
          else home(x,y,w,rand());
        }
        x+=w*range(1.04,2.63);
      }
    }
    bellTower();
    for(let x=-392;x<1970;){
      const y=625+signed()*12+13*cos(x*.018)-max(0,272-abs(x-1109))*.131;
      if(x<480||x>635){if(!inWater(x+27,y-15,34))home(x,y,range(19,35),rand())}
      else grove(x,623,range(23,34),range(15,33));
      x+=range(27,67);
    }
    for(let i=0;i<219;i++){
      const x=range(-374,1962);
      if(x>491&&x<622&&rand()>.05)continue;
      const y=612+signed()*46-max(0,238-abs(x-1142))*.128;
      if(!inWater(x,y-14,14))grove(x,y,range(7,28),range(14,46));
    }
    }
    ridge([[-40,555,3],[48,591,4],[130,605,4],[211,631,7],[323,655,3],[411,653,5],[486,632,4],[564,631,4],[638,635,5],[741,619,5],[796,634,5],[859,622,5],[961,617,2],[1034,593,3],[1140,567,5]],
      ['#162b43','#081838','#050d1a'],night,130,.83);
    for(let j=0;j<19;j++){
      const wave=[];
      for(let i=-5;i<=24;i++) {
        const x=-61+86*i;
        wave.push([x,647+10*j+12*sin(x*.026+j*.39)+signed()*14-max(0,240-abs(x-1110))*.2,range(2,14)]);
      }
      const s=band(wave,j%3?olive:shale,{body:.97,amount:.63,opacity:.74,span:.79});
      scumble(s,cobalt,.84,.99,1.3);
    }
    // Loose grooves of reflected sky trace the turning river. Its far bend
    // runs behind the trees, while the lower bank comes up close to the eye.
    const river=v.river;
    const reflection=palette('14284e 15316b 18386d 154882 1f4886 2359a5 3477b4 6797c0 5698bb 8cb4c6');
    const shape=spline(river);
    if(!terrain)for(const f of [.08,.14,.19,.25,.31,.38,.51,.61,.65,.77,.81]){
      const p=shape[round(f*(shape.length-1))];
      const d=(rand()>.5?1:-1)*(p.w*1.42+10);
      grove(p.x+p.nx*d,p.y+p.ny*d,range(10,24),range(18,42),olive);
    }
    band(shape,ink,{body:1.37,amount:1.16,rough:1.59,opacity:.94});
    band(shape,shale,{body:1.14,amount:.92,rough:1.4,opacity:.92});
    band(shape,reflection,{body:.91,amount:1.12,rough:1.7,opacity:.84});
    for(let j=0;j<2040;j++){
      const i=round(rand()*(shape.length-1)),p=shape[i],d=signed();
      const x=p.x+p.nx*p.w*d,y=p.y+p.ny*p.w*d;
      const gleam=(1-abs(d))*(1+.4*cos(x*.083+y*.033));
      fleck(x,y,range(1,9+p.w*.28),signed()*.18-.06,range(.47,2.48),
        pick(gleam>.89?ice:gleam<.19?shale:reflection),range(.32,.95));
    }
    // The lower meander widens towards the viewer. Short strokes across
    // the bend keep this foreground leg from reading as a hard ribbon.
    for(let j=0;j<2340;j++){
      const p=shape[round(range(.69,.998)*(shape.length-1))],d=signed();
      const x=p.x+p.nx*p.w*d,y=p.y+p.ny*p.w*d;
      fleck(x,y,range(1,20),signed()*.14-.04,range(.45,2.6),
        pick(abs(d)<.31&&rand()>.71?ice:reflection),range(.39,.86));
    }
    for(const [x,y,r] of [[982,530,2],[909,567,3],[875,577,2],[942,560,1.6],[875,551,2]]){
      if(!terrain){
      home(x-r*1.1,y+r*1.4,5.2*r,.46);
      glow(x,y,r*8,'#ff8e2b',.49);
      windowLight(x,y-2,r*.88,r*1.66,true);
      }
      const height=x>968?542: x>929?585:x>889?591:604;
      for(let n=0;n<19;n++)fleck(x+signed()*5,height+signed()*9,range(.84,8),signed()*.16,
        range(.32,1.57),pick(gold),range(.23,.91));
    }
    if(!terrain)for(let i=0;i<52;i++){
      const x=range(1143,1970);
      const y=543+23*sin(x*.014)+signed()*42;
      if(rand()<.71){glow(x,y,9,'#f99232',.47);windowLight(x,y,range(.73,2.4),range(1.1,4),true)}
    }
    for(let j=0;j<5;j++){
      const s=band([[1166,675+j*5,1],[1320,655+j*8,7],[1500,662+j*6,11],
        [1616,640+j*11,14],[1730,650+j*6,11],[1900,607+j*10,9],[1970,596+j*10,1]],
        j%2?ocean:teal,{opacity:.79,rough:1.52,amount:.62,body:.9});
      if(j===1)gild(s,.19,.63,.89,[[.145,.26],[.34,.4],[.54,.71],[.82,.94]]);
    }
    if(terrain)return;
    for(let i=0;i<58;i++){
      const x=range(-148,177);
      grove(x,713-x*.33+signed()*24,range(31,63),range(48,126));
    }
  }
  function bank(){
    const edge=[[573,890,1],[720,765,9],[802,738,9],[921,706,12],[1006,648,11],
      [1053,595,13],[1093,567,9],[1144,535,9],[1188,567,6],[1255,625,8],
      [1377,688,10],[1499,691,6],[1638,607,8],[1737,579,10],[1831,577,8],[2004,522,6]];
    const s=spline(edge),wall=new Path2D();
    for(let i=0;i<s.length;i+=2)wall.lineTo(s[i].x,s[i].y);
    wall.lineTo(2020,890);wall.lineTo(546,884);wall.closePath();
    fill(wall,fade(1212,528,1236,747,['#101f34','#050d24','#02091a']));
    band(s,olive,{body:1.2,amount:1.3,rough:1.62,opacity:.9});
    for(let n=0;n<145;n++){
      const f=s[round(range(.13,.99)*(s.length-1))];
      const w=range(14,55);
      grove(f.x,f.y+range(-7,67),w,range(.72,1.55)*w,rand()<.65?olive:shale);
    }
    // A near cypress leans over the right bank, echoing the tall left tree.
    for(const [x,y,scale] of [[1148,601,.73],[1074,634,.47],[1038,667,.32],[1731,635,.78],[1848,637,.49]]){
      c.save();c.translate(x,y);c.scale(scale,scale*1.12);c.rotate(-.135);
      for(let arm=0;arm<7;arm++){
        const sign=arm%2?1:-1,bend=(arm+1)*8*sign,h=355-arm*39;
        const b=band([[0,41,17],[bend*.42,-h*.21,28],[bend*.62,-h*.44,20],
          [bend*.59+signed()*18,-h*.65,14],[bend*.93,-h*.78,8],[bend,-h*.9,4],[bend*.86,-h,.1]],
          ink,{body:1.36,opacity:.97,rough:1.52,amount:1.11});
        scumble(b,olive,.77,.74,1.4);
        for(let n=0;n<65;n++){
          const pos=range(.02,.98)*b.length;
          stroke(b,pos,pos+range(5,53),range(-.82,1.26),range(.67,3.22),pick(n%4?olive:shale),range(.34,.79),1.83,1);
        }
        if(arm<4)gild(b,-.83,.38,.82,[[.48,.54],[.72,.81]]);
      }
      c.restore();
    }
    for(let n=0;n<51;n++){
      const f=s[round(range(.11,.99)*(s.length-1))];
      grove(f.x,f.y+range(62,140),range(27,74),range(45,112),rand()<.42?olive:ink);
    }
  }
  if(k.part==='sky'){sky();constellations();return}
  if(k.part==='hills'){hills();return}
  if(k.part==='town'){town();return}
  if(k.part==='ground'){town(true);return}
  if(k.part==='pigments'){
    // A palette of twelve hand-painted surfaces. Each facet gets its own
    // crop and brush direction. UVs turn around branches and over roof ridges.
    const colorSets=[
      stone,tile,palette('697997 9badb9 7b91a8 b6bcae 607ca3 b0b9bc 476286 6e7e97'),
      shale,palette('020a12 05121d 02091a 051124 071c2b 08142a 0b2233 081529 131c25 171c23 192b3a 32506b 283d4b'),
      olive,night,palette('4e6f90 89a2bb 6284a5 a2b6bf 647c8b 6a8ca6'),
      palette('ffcf72 fdebaf fff3ca fbc15e fffba0 d98730 fdfab9 ffeeac'),
      ink,palette('366199 355975 15324e 183d6f 314877 284e6b 456394 26385b'),
      palette('544629 3c4454 344d5e 141e27 2e5564 335664 203953 4d5662 705739 2d3d51')
    ];
    for(let id=0;id<12;id++){
      const sel=colorSets[id],tree=id===4||id===5||id===11;
      c.save();c.translate(id%4*192,Math.floor(id/4)*192);
      c.beginPath();c.rect(0,0,192,192);c.clip();
      c.fillStyle=sel[0];c.fillRect(0,0,192,192);
      for(let j=0;j<58;j++){
        const x=j*3.55-7,points=[];
        for(let y=-18;y<=214;y+=28)points.push([x+sin(y*.042+j*.18)*(tree?8:2.2)+signed()*2.6,y,range(1.42,6.1)]);
        const s=band(points,sel,{opacity:.93,rough:1.27,body:1.45,amount:.52,span:.82});
        for(let n=0;n<29;n++){
          const t=rand()*s.length;
          const colors=tree&&rand()<.058?shale:sel;
          stroke(s,t,t+range(4,tree?72:38),signed()*.98,range(.47,3.85),pick(colors),range(.58,.97),1.1,1.2);
        }
      }
      for(let j=0;j<1270;j++){
        const x=range(0,192),y=range(-6,205);
        const wave=tree?.32*sin(x*.072+y*.042):0;
        fleck(x,y,range(1,tree?26:14),1.54+wave+signed()*.36,range(.51,2.3),pick(sel),range(.32,.94));
      }
      c.restore();
    }
    return;
  }
  if(k.part==='bank'){bank();return}
  band([[190,882,124],[204,762,113],[197,669,104],[179,590,58],[200,527,15]],
    ink,{body:1.32,opacity:.95,amount:.92,rough:2.1});
  c.save();c.translate(193,90);c.scale(1.74*min(roundX,1.09),2.395);c.translate(-213,-104);
  cypresses(true);c.restore();
  // Vary the tips against the twilight and extend the profile into the bottom edge.
  const roots=[
    [[96,714,18],[125,660,32],[137,601,17],[134,552,6],[142,493,.3]],
    [[203,729,22],[198,657,41],[215,561,17],[214,514,9],[190,454,3],[181,411,.1]],
    [[236,709,43],[259,630,35],[243,544,22],[238,499,6],[254,450,.3]],
    [[272,717,26],[277,654,23],[276,614,15],[293,577,8],[286,529,.3]],
    [[316,726,22],[284,678,8],[307,610,12],[345,562,4],[369,536,.1]]
  ];
  for(const points of roots){
    const [x,y,r]=points[0];
    points.unshift([x+signed()*39,888,r*1.88],[x+signed()*24,778,r*1.46]);
    const s=band(points,ink,{opacity:.98,amount:1.58,rough:1.74,span:1.04});
    for(let j=0;j<235;j++){
      const a=rand()*s.length;
      stroke(s,a,a+range(11,83),signed()*1.27,range(.5,4.6),pick(olive),range(.36,.87),1.84,2);
    }
    scumble(s,shale,1.1,.88,1.17);
  }
  for(let i=0;i<39;i++){
    const x=range(30,371);
    grove(x,789+signed()*48,range(20,55),range(37,109),rand()<.51?olive:ink);
  }
  c.globalAlpha=1;
}
