/* Browser only. A folded blue ribbon, drawn from smooth cubic contours.
   The transparent Windows surface never draws this layer. */
function nightWallpaper(canvas){
  const w=innerWidth,h=innerHeight,q=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*q);canvas.height=Math.round(h*q);
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(q,q);
  const scale=Math.max(w/1280,h/750);
  c.translate(w*.5,h*.5);c.scale(scale,scale);c.translate(-640,-360);
  const shades=(g,cols)=>{
    cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
  };
  const l=(x1,y1,x2,y2,cols)=>shades(c.createLinearGradient(x1,y1,x2,y2),cols);
  const rad=(x,y,r,cols)=>shades(c.createRadialGradient(x,y,0,x,y,r),cols);
  const field=color=>{c.fillStyle=color;c.fillRect(-540,-640,2320,2000)};
  field(rad(616,423,780,['#123681','#102f65','#071d3d','#041328','#010817']));
  function sheet(path,paint,edge,lights=[],shadow=0,weight=1.24){
    const p=new Path2D(path);
    c.save();
    if(shadow){c.shadowColor='#00031bde';c.shadowBlur=shadow*scale;c.shadowOffsetY=3*scale}
    c.fillStyle=paint;c.fill(p);c.restore();
    c.save();c.clip(p);
    for(const lamp of lights) {
      if(!lamp)continue;
      if(Array.isArray(lamp)){
        const [x,y,r,hex,k=1,theta=0]=lamp;
        c.save();c.translate(x,y);c.rotate(theta);c.scale(1,k);
        c.fillStyle=rad(0,0,r,[hex,hex.slice(0,7)+'00']);c.fillRect(-r,-r,r*2,r*2);c.restore();
      }else field(lamp);
    }
    c.restore();
    if(edge){c.lineWidth=weight;c.strokeStyle=edge;c.stroke(p)}
  }
  const blueEdge=l(493,153,910,214,['#70d7ffac','#86c9ff9d','#538dfecc','#293ada80','#0b187044']);
  // Shadow folds deep behind the main fan.
  for(let i=0;i<4;i++){
    const ax=600+i*13,ay=214+i*14;
    const p=new Path2D();
    p.moveTo(221,365+i*2);p.bezierCurveTo(373-i*46,202+i*42,514,175+i*9,ax,ay);
    p.lineTo(685,578);p.lineTo(296,566);p.closePath();
    c.fillStyle=l(251,289,545,425,['#3cafff','#2e5bf7','#163bea','#0a1ea4']);c.fill(p);
    c.lineWidth=1.06;c.strokeStyle=blueEdge;c.stroke(p);
  }
  const outer=[
    [753,78,1025,78,1029,476,713,607],
    [761,96,1001,96,968,428,691,578],
    [790,114,981,114,965,372,674,559],
    [796,131,962,131,944,370,684,529],
    [813,141,946,141,954,334,690,526],
    [806,157,937,157,941,321,686,515],
    [742,176,896,176,854,347,664,500],
    [690,196,830,196,818,337,663,497]
  ];
  outer.forEach(([x,y,x3,y3,x4,y4,xi,yi],i)=>{
    const y0=257+12*i,x0=440-i*.7;
    const path='M'+x0+' '+y0+' C'+(x0+89)+' '+(y0-91)+' '+(x-95)+' '+y+' '+x+' '+y+
      ' C'+x3+' '+y3+' '+x4+' '+y4+' '+xi+' '+yi+
      ' C'+(xi-125)+' '+(yi+87)+' '+(590-i*6)+' 697 '+(718-i*3)+' 752 L473 800 Q532 664 '+x0+' '+y0+'Z';
    sheet(path,l(x-183,y-9,x+161,y+220,['#468af3','#224de3','#153cd6','#061eaa','#041064','#020738','#00041f']),
      blueEdge,[
        [x-116,y+38,234,'#52bcff99',.51,-.61],
        [x+43,y+87,191,'#133aebd1',.59,-.4],
        [x+101-i*6,y+40,127,'#239affdc',.55,.64],
        [x-26,y+21,154,'#256cf672',.66,-.11],
        [xi+94,yi-44,193,'#01041ffc',1.37,.36],
        [xi+59,yi-114,158,'#2369ffb3',.24,-.88],
        [x0+87,y0+76,167,'#4aabff67',.53,-.42]
      ],i===0?22:9);
  });
  // Several reverse folds return towards the centre. Their bright edges are
  // clipped to the visible sheet, allowing a dark underside and a satin face.
  const turn=[
    ['M905 438 C1060 383 1199 539 1103 665 C1023 766 938 791 690 772 L600 658 Q775 490 905 438Z',1099,566],
    ['M614 661 C766 583 903 413 1014 455 C1140 502 1171 660 1021 718 L559 798Z',1064,584],
    ['M610 607 C615 513 784 462 817 328 C821 408 744 467 681 522 C579 616 618 736 745 674 C845 625 959 508 1068 595 C1157 666 1015 781 957 818 L540 840Z',1023,658],
    ['M616 543 C657 464 757 419 782 307 C801 423 598 522 608 616 C620 735 672 739 787 690 C906 640 1087 581 1037 735 L663 856 Q555 673 616 543Z',937,686],
    ['M531 620 C568 525 675 471 720 356 C704 450 525 538 619 691 C664 774 754 723 846 705 C965 681 1029 675 1007 785 L488 851Z',947,785]
  ];
  turn.forEach(([path,x,y],i)=>{
    sheet(path,l(738,562,1076,739,['#020627','#01031b','#020419','#000211']),
      l(570,544,911,711,['#77b7f59a','#2a4cd294','#07226c63','#00218020']),
      [[x,y,165,'#0a4ac4ee',.57,-.42],[x-58,y+38,219,'#147af5a7',.34,-.45],
        [x-150,y+26,199,i>1?'#193fd5bc':'#020731c8',.22,-.47],[617,642,111,'#0b41eabe',.34,-1.96],
        [706-i*8,434+i*14,158,'#1142cbbc',.16,-.89],
        [901,694,158,'#2378ffd5',.38,-.26],[717,681,142,'#002eafbe',.27,-.21],
        [x+56,y+31,107,'#020620df',.61,.21]],13);
  });
  const leftGloss=l(177,449,665,643,['#a0e4ffd5','#59b8ffdc','#6fcaffe8','#4e93ffd0','#163eca70']);
  sheet('M183 473 C211 424 322 355 446 334 L495 559 L235 582 Q177 503 183 473Z',
    l(185,446,319,525,['#2775ff','#0d2fb8','#060957']),null,[[208,480,91,'#1999ffd6',.67,-.73]],11);
  sheet('M228 372 C223 319 346 335 391 320 C421 311 360 288 411 270 C455 253 467 330 527 328 L506 458 L323 528 C279 480 230 407 228 372Z',
    l(274,289,380,437,['#1d5bf9','#3157ff','#0415bb']),leftGloss,[[348,358,101,'#142ed9dc',.68,-.12]],8);
  sheet('M344 382 C341 335 498 343 590 303 C709 252 773 349 664 456 C554 564 550 681 674 797 L382 817Z',
    l(516,295,569,606,['#3984ff','#173fe8','#0f22d7','#071185','#01062f']),
    l(419,291,720,466,['#5fffecac','#6fa9ffb8','#3881ffc3','#0935c388']),
    [[461,361,219,'#0b83ffd3',.4,-.23],[608,450,114,'#2358ffd8',.51,.88],[685,315,123,'#65ceff7c',.4,.53],[641,506,136,'#3882f8a5',.5,-1],[584,604,122,'#216affcf',.35,-1.32],[603,582,97,'#0a2de4dc',.43,-1.25]],13);
  sheet('M228 375 C247 427 384 387 446 370 C641 319 525 562 626 771 L472 776 C388 640 307 619 228 375Z',
    l(368,367,463,578,['#326aff','#224ff5','#0934e1','#03128f','#020641']),leftGloss,
    [[277,473,172,'#25b5fffb',.58,.9],[543,443,154,'#59bbffb5',.31,.94],[569,560,172,'#0b67f7c4',.36,1.09],[461,485,100,'#040a859c',.6,-.32]],15);
  sheet('M183 473 C178 520 333 456 393 429 C540 362 548 529 571 647 Q584 730 618 789 L342 806 C293 686 223 590 181 480Z',
    l(319,410,412,644,['#50afff','#2169f1','#0e3bf4','#060e9c','#00093b']),leftGloss,
    [[230,541,95,'#37c0fff3',.77,.4],[520,557,143,'#030751df',.65,-.46],[526,520,131,'#309fffcc',.23,1.14],[561,650,180,'#187bffe7',.22,1.35]],14);
  sheet('M170 755 C74 658 315 488 398 508 C524 538 477 710 575 782Z',l(222,535,389,707,['#4299ff','#1448e7','#040e8c','#04073b']),leftGloss,[[420,673,94,'#20acfff1',1.21,.31],[469,589,113,'#000e72d9',.84,-1.12]],22);
  sheet('M205 759 C105 635 345 502 399 517 C456 532 506 632 439 669 C486 606 391 550 362 630 C358 676 378 742 414 770Z',
    l(188,616,436,702,['#235ffd','#0738e2','#061a9a','#030a4e','#010622']),
    leftGloss,[[192,663,121,'#388bffcd',.47,-1.1],[287,586,138,'#0a39ffc3',.46,-.58],[369,677,112,'#174fffb9',.5,-1.38]],8);
  sheet('M367 767 C343 641 434 654 484 708 C409 656 380 718 424 782Z',l(357,675,424,678,['#348dfc','#112fd8','#040c6c']),leftGloss,[],12);
  // Desaturate and darken the wallpaper so the painted panel carries the light.
  field(rad(671,314,777,['#01071775','#030d2949','#020c2a37','#010c243a','#000617b9']));
}
