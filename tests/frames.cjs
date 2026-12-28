'use strict';
// Optional WebView compositor measurement. Run after the isolated native
// trace. No images, desktop recordings or personal browser data are sampled.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../work/isolated/timings.jsonl');
const records=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).filter(Boolean)
  .flatMap(line=>JSON.parse(line).value)
  .filter(e=>e.name==='Display::FrameDisplayed').map(e=>e.ts/1000).sort((a,b)=>a-b);
assert.ok(records.length>10,'No WebView2 compositor events were reported by this runtime.');
const ms=records.map(t=>t-records[0]),seconds=ms.at(-1)/1000;
function report(label,lo,hi) {
  const t=ms.filter(n=>n>=lo*1000&&n<=hi*1000);
  if(t.length<2)return;
  const gaps=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b);
  const percentile=f=>+gaps[Math.min(gaps.length-1,Math.floor(gaps.length*f))].toFixed(2);
  console.log(label,{frames:t.length,elapsedMs:+(t.at(-1)-t[0]).toFixed(1),
    rate:+(gaps.length*1000/(t.at(-1)-t[0])).toFixed(2),p50:percentile(.5),
    p95:percentile(.95),p99:percentile(.99),max:percentile(1)});
}
report('Total',0,seconds+.01);
report('Entry',.59,3.43);report('Advance',3.43,5.69);report('Return',5.69,seconds);
console.log('Largest gaps (ms since trace start, inter-frame ms)',
  ms.slice(1).map((x,i)=>[+ms[i].toFixed(1),+(x-ms[i]).toFixed(2)]).sort((a,b)=>b[1]-a[1]).slice(0,5));
assert.ok(seconds>=8.25,'Incomplete inspection measurement');
