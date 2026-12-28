'use strict';
// Run with Node on Windows. All child windows use isolated, non-persistent instances.
const {spawn}=require('node:child_process'),{createInterface}=require('node:readline');
const assert=require('node:assert/strict'),path=require('node:path'),{once}=require('node:events');
const file=path.resolve(process.argv[2]||path.resolve(__dirname,'../星夜.exe'));
const delay=t=>new Promise(resolve=>setTimeout(resolve,t));
function start(wpf=false){
  const p=spawn(file,['--stdio','--hidden'],{stdio:['pipe','pipe','inherit'],windowsHide:true,
    env:{...process.env,NOCTURNE_WPF:wpf?'1':'0'}});
  const pending=new Map(),events=[];
  const exit=once(p,'exit');let id=0;
  const output=createInterface({input:p.stdout});
  const end=reason=>{for(const {reject,timer} of pending.values()){clearTimeout(timer);reject(reason)}pending.clear()};
  p.on('error',end);output.on('close',()=>end(new Error('Channel closed')));
  output.on('line',line=>{
    const msg=JSON.parse(line);
    if(msg.event){events.push(msg);return}
    assert(pending.has(msg.id),'Unexpected reply ID '+msg.id);
    const {resolve,reject,timer}=pending.get(msg.id);
    clearTimeout(timer);pending.delete(msg.id);
    if(msg.ok)resolve(msg.result);else reject(Object.assign(new Error(msg.error.message),msg.error));
  });
  function raw(key,text){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(key);reject(new Error('Request timed out: '+key))},20000);
      pending.set(key,{resolve,reject,timer});p.stdin.write(text+'\n');
    });
  }
  const call=(op,params={})=>raw(++id,JSON.stringify({id,op,params}));
  const wait=async view=>{
    for(let j=0;j<75;j++){if((await call('get')).view===view)return;await delay(100)}
    throw new Error('Did not reach '+view);
  };
  const finish=async()=>{
    try{
      if(!p.stdin.destroyed)p.stdin.end();
      const killer=setTimeout(()=>p.kill(),9500);
      try{const [code]=await exit;assert.equal(code,0)}finally{clearTimeout(killer)}
    }finally{if(p.exitCode===null)p.kill()}
  };
  return {raw,call,wait,finish,events,process:p};
}
async function smoke(){
  const a=start(),b=start();
  try{
    const [info,base]=await Promise.all([a.call('describe'),b.call('get')]);
    assert.equal(info.transport,'stdio');assert.equal(info.options.length,32);assert.equal(info.protocol,1);
    await assert.rejects(a.raw(null,'{bad'),e=>e.code==='invalid_json');
    await assert.rejects(a.raw(null,'x'.repeat(70000)),e=>e.code==='invalid_json');
    await assert.rejects(a.call('not_an_op'),e=>e.code==='unknown_op');
    await a.call('watch',{enabled:true});
    await a.call('set',{theme:'iris',size:86,settings:{flow:false,parallax:false},reduced:true});
    assert.equal((await a.call('get')).theme,'iris');assert.deepEqual(await b.call('get'),base);
    await a.call('panel',{controls:[
      {id:'auto',label:'自动同步',value:true},{id:'export',label:'立即导出',kind:'button'},
      {id:'disabled',label:'不可用',disabled:true}
    ]});
    await assert.rejects(a.call('activate',{id:'disabled'}),e=>e.code==='disabled');
    const toggled=await a.call('activate',{id:'auto'});assert.equal(toggled.value,false);
    await a.call('activate',{id:'export'});
    await a.call('set',{values:{auto:true}});
    assert.equal((await a.call('get')).controls[0].value,true);
    assert.deepEqual(a.events.filter(e=>e.event==='control').map(e=>e.data.id),['auto','export']);
    await assert.rejects(a.call('set',{values:{auto:false,invalid:true},theme:'blue'}),e=>e.code==='invalid_params');
    assert.equal((await a.call('get')).theme,'iris');assert.equal((await a.call('get')).controls[0].value,true);
    await a.call('action',{name:'fold'});await a.wait('folded');
    await a.call('action',{name:'open'});await a.wait('open');
    await a.call('action',{name:'inspect',linger:true});await a.wait('moving-inspect');
    await a.call('action',{name:'pause'});assert.equal((await a.call('get')).paused,true);
    await a.call('action',{name:'resume'});assert.equal((await a.call('get')).paused,false);
    await a.call('action',{name:'exit'});await a.wait('open');
    assert(a.events.some(e=>e.event==='motion'&&e.data.name==='inspect'&&e.data.phase==='end'));
    await a.call('watch',{enabled:false});
    await Promise.all(Array.from({length:48},()=>a.call('get')));
    assert.equal((await a.call('close')).closed,true);
  }finally{await Promise.all([a.finish(),b.finish()])}
  console.log('PASS two isolated processes, UTF-8, events, 48 in-flight requests, malformed lines, animation, close and EOF');
  const c=start(true);
  try{
    assert.equal((await c.call('get')).lang,'zh');
    assert.equal((await c.call('set',{theme:'jade'})).theme,'jade');
    assert.equal((await c.call('close')).closed,true);
  }finally{await c.finish()}
  console.log('PASS WPF transport and close');
}
smoke().catch(e=>{console.error(e);process.exitCode=1});
