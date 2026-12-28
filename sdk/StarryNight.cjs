'use strict';
const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {EventEmitter}=require('node:events');
const path=require('node:path');

class StarryNight extends EventEmitter{
  constructor({exe=path.join(__dirname,'StarryNight.exe'),hidden=false}={}){
    super();
    this.nextId=0;this.pending=new Map();
    const p=this.child=spawn(path.resolve(exe),['--stdio',...(hidden?['--hidden']:[])],{
      windowsHide:hidden,stdio:['pipe','pipe','inherit']
    });
    this.done=new Promise(resolve=>p.once('close',code=>{resolve(code);this.emit('closed',code)}));
    const rejectAll=err=>{
      for(const q of this.pending.values()){clearTimeout(q.timer);q.reject(err)}
      this.pending.clear();
    };
    p.on('error',rejectAll);p.stdin.on('error',rejectAll);
    const lines=createInterface({input:p.stdout});
    lines.on('close',()=>rejectAll(new Error('Starry Night closed')));
    lines.on('line',line=>{
      const r=JSON.parse(line);
      if(r.event){this.emit(r.event,r.data);return}
      const q=this.pending.get(r.id);if(!q)return;
      clearTimeout(q.timer);this.pending.delete(r.id);
      if(r.ok)q.resolve(r.result);else q.reject(Object.assign(new Error(r.error.message),{code:r.error.code}));
    });
  }
  async call(op,params={},timeout=25000){
    if(!this.child.stdin.writable)throw new Error('Starry Night closed');
    const id=++this.nextId,data=JSON.stringify({id,op,params});
    if(Buffer.byteLength(data)>65536)throw new RangeError('Request exceeds 65536 bytes');
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('No reply for '+op))},timeout);
      this.pending.set(id,{resolve,reject,timer});
      this.child.stdin.write(data+'\n');
    });
  }
  async close(){
    if(this.child.stdin.writable)this.child.stdin.end();
    const timer=setTimeout(()=>this.child.kill(),10000);
    try{return await this.done}finally{clearTimeout(timer)}
  }
}
module.exports=StarryNight;
