'use strict';
// Keep both the long-standing search terms and the four-character titles
// working across updates. Verify what the live controls actually expose.
const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url');
const assert=require('node:assert/strict');
const vocabulary=[
  ["starlight","星光","群星垂辉"],
  ["fps","帧率","每秒几帧"],
  ["parallax","视差","景随指移"],
  ["play","运行时长","开卷至今"],
  ["shooting","流星","飞星渡汉"],
  ["flow","油彩流动","丹青流转"],
  ["dust","星尘","星屑浮沉"],
  ["chimes","风铃","一叩铃鸣"],
  ["time","本地时间","今为何时"],
  ["ms","帧耗时","一帧所费"],
  ["graph","帧率曲线","帧率消长"],
  ["coords","指针坐标","指端所至"],
  ["taps","点击计数","凡按几回"],
  ["today","今日日期","今日何日"],
  ["constellations","星座连线","连星成象"],
  ["halo","月晕","月华成晕"],
  ["sheen","金色光泽","浮光跃金"],
  ["village","村庄灯火","万家灯火"],
  ["deep","深邃夜空","夜色沉沉"],
  ["ripples","水面波纹","水起微澜"],
  ["twinkle","星光闪烁","星光明灭"],
  ["brush","笔锋流光","毫端流光"],
  ["long","流光拖尾","曳光如练"],
  ["moonArc","弦月光弧","流辉绕月"],
  ["swirl","星云旋涡","星云回旋"],
  ["breeze","夜风","夜风徐来"],
  ["bells","远处钟声","远寺疏钟"],
  ["rain","细雨","细雨淅沥"],
  ["echo","回声","空谷传响"],
  ["low","低八度","声低八度"],
  ["stereo","立体声","左右分声"],
  ["mute","静音","万籁俱寂"]
];
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:1340,height:790},deviceScaleFactor:1.25,reducedMotion:'reduce'}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const settled=()=>p.waitForSelector('#stage[data-state=open]',{timeout:16500});
    const key=k=>p.keyboard.press(k);
    await p.goto(url.pathToFileURL(path.resolve(__dirname,'../星夜.html')).href);
    await settled();
    assert.equal(await p.locator('html').getAttribute('lang'),'zh-CN');
    const titles=[],notes=new Set();
    for(let j=0;j<3;j++){
      if(j)await key('PageDown');
      await p.waitForTimeout(75);
      const items=await p.locator('#page .switch').evaluateAll(nodes=>nodes.map(node=>{
        const name=node.querySelector('.name'),r=name.getBoundingClientRect();
        return [node.dataset.id,name.textContent,node.getAttribute('aria-label'),node.dataset.tip,node.getAttribute('aria-description'),
          node.querySelector('.rocker').getBoundingClientRect().left-r.right];
      }));
      for(const [id,text,label,tip,description,gap] of items){
        assert.equal(text,label);assert.equal(tip,description);assert.ok(tip.length>5&&tip.length<=20,tip);
        assert.ok(gap>1.5,id+' overlap');titles.push([id,text]);notes.add(tip);
      }
    }
    assert.deepEqual(titles,vocabulary.map(([id,_,title])=>[id,title]));
    assert.equal(notes.size,32);
    await key('Control+f');
    const missed=await p.evaluate(list=>{
      const q=document.getElementById('query'),miss=[];
      for(const [id,old,title] of list)for(const phrase of [title,old]){
        q.value=phrase;q.dispatchEvent(new Event('input',{bubbles:true}));
        const named=document.querySelector('#page [data-id="'+id+'"] .name');
        if(!named||named.textContent!==title)miss.push([id,phrase]);
      }
      return miss;
    },vocabulary);
    assert.deepEqual(missed,[]);
    await p.locator('#query').fill('无此项');
    assert.equal(await p.locator('.empty button').textContent(),'尽列诸项');await key('Escape');
    await key('6');await p.waitForTimeout(80);
    assert.deepEqual(await p.locator('.swatches button').allTextContents(),['星夜流金','紫藤垂露','碧海生潮','山茶映霞','落日熔金','霜月凝辉']);
    assert.equal(await p.locator('#range-size').getAttribute('aria-label'),'画幅大小');
    const overlap=await p.evaluate(()=>{
      const bad=[];
      for(const sel of ['.swatches','.prefs .row']){
        for(const row of document.querySelectorAll(sel)){
          let right=-1;
          for(const button of row.querySelectorAll('button')){
            const box=button.getBoundingClientRect();
            if(box.x<right-1||button.scrollWidth>button.clientWidth+2&&button.closest('.swatches'))bad.push(button.textContent);
            right=box.right;
          }
        }
      }
      return bad;
    });
    assert.deepEqual(overlap,[]);
    await key('Shift+F10');const entries=()=>p.locator('#menu [role=menuitem] span').allTextContents();
    assert.deepEqual(await entries(),['敛其光','另换丹青','改用英文','入画一游','重展画卷','悉复如初','移归正中','收作一星']);
    await key('Escape');await key('m');await p.waitForSelector('#stage[data-state=folded]');
    await key('Shift+F10');assert.deepEqual(await entries(),['另换丹青','移归正中','展开画卷']);
    await key('Escape');await key('m');await settled();
    await key('l');await p.reload();await settled();
    assert.equal(await p.locator('[data-id=flow] .name').textContent(),'Paint Flow');
    await key('l');assert.equal(await p.locator('[data-id=flow] .name').textContent(),'丹青流转');
    assert.deepEqual(errors,[]);
    console.log('PASS Classical Chinese titles and glosses, 64 searches, palette, menus and saved language');
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
