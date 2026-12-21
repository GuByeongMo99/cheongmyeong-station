import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {distribution} from './stats.mjs';

// The console captures just the one WebView GPU child named by our host.
// Align --date_time to the first in-process boot mark. On some Windows builds
// a local UTC offset is applied twice in ETW CSV output. Correct only entire
// 15-minute timezone increments, then verify both edges independently.
function asTime(str){
 const m=/^(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)(\.\d+)?$/.exec(str);
 if(!m)throw Error('Unexpected PresentMon timestamp '+str);
 return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])+Number(m[7]||0)*1000;
}
export function readPresentation(meta,csv,trace){
 const [header,...lines]=readFileSync(csv,'utf8').replace(/^\ufeff/,'').trim().split(/\r?\n/);
 const cols=header.split(',');
 const index=k=>{const i=cols.indexOf(k);assert.ok(i>=0,k);return i};
 const pid=index('ProcessID'),at=index('TimeInSeconds'),gpu=index('msGPUActive'),mode=index('PresentMode');
 const api=index('msInPresentAPI');
 const drop=index('Dropped'),shown=index('msBetweenDisplayChange'),sent=index('msBetweenPresents'),lag=index('msUntilDisplayed'),chain=index('SwapChainAddress');
 const target=meta.records.find(r=>r.type==='processes'&&r.children.some(c=>c.gpu))?.children.find(c=>c.gpu)?.pid;
 const rows=lines.map(s=>s.split(',')).filter(a=>+a[pid]===target);
 assert.equal(rows.length,lines.length,'capture must only contain our GPU child');
 assert.ok(rows.length>10,'empty capture');
 const boot=meta.initial+meta.records.find(r=>r.type==='boot').wallFromLaunch;
 const shift=Math.round((asTime(rows[0][at])-boot)/900000)*900000;
 const raw=rows.map(r=>({t:asTime(r[at])-shift,display:+r[shown],drop:+r[drop],sent:+r[sent],mode:r[mode],api:+r[api],gpu:+r[gpu],latency:+r[lag],chain:r[chain]}));
 const first=meta.records.find(r=>r.type==='run'),last=meta.records.findLast(r=>r.type==='run');
 const lo=first.startEpoch,hi=last.endEpoch;
 const frames=raw.filter(a=>a.t>=lo&&a.t<hi);
 const shownRows=frames.filter(a=>!a.drop&&a.display>0);
 const round=x=>Math.round(x*100)/100;
 const mean=arr=>round(arr.reduce((a,b)=>a+b,0)/arr.length);
 const timing=distribution(shownRows.map(f=>f.display));
 const submitted=distribution(frames.map(f=>f.sent));
 const displayRate=round(shownRows.length*1000/(hi-lo));
 const coverage=[round(lo-raw[0].t),round(raw.at(-1).t-hi)];
 const presentMode=[...new Set(frames.map(a=>a.mode))];
 const chainCount=new Set(frames.map(a=>a.chain)).size;
 const dropped=frames.filter(a=>a.drop).length;
 if(trace){
    trace.columns=['elapsedMs','submittedGapMs','displayedGapMs','dropped','gpuActiveMs','inPresentMs','untilDisplayedMs'];
    trace.rows=frames.map(a=>[a.t-lo,a.sent,a.display,a.drop,a.gpu,a.api,a.latency].map(v=>Math.round(v*10000)/10000));
 }
 const reported=meta.config.flags.includes('--show')&&coverage[0]>=0&&coverage[1]>=-120&&chainCount===1&&displayRate>0;
 return {reported,coverage,chainCount,presentMode,displayRate,dropped,count:frames.length,displayChanges:shownRows.length,submitted,
   maxApi:round(Math.max(...frames.map(a=>a.api))),maxGpu:round(Math.max(...frames.map(a=>a.gpu))),
   gpuMs:mean(frames.map(a=>a.gpu)),latencyMs:mean(shownRows.map(a=>a.latency)),timing};
}
