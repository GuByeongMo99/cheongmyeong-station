import {distribution} from '../../src/engine/frame-stats.mjs';
export {distribution};
export function brief(d){
 const rows=d.filter(x=>x.type==='run');
 if(!rows.length)return d.find(r=>r.type==='probe')||d.at(-1);
 const flat=k=>rows.flatMap(r=>r.spans.flatMap(s=>s[k]||[]));
 return {gpu:rows[0].gpu,render:rows[0].render,cycles:rows.length,
   all:distribution(flat('raf')),entry:distribution(flat('entry')),
   by:rows[0].parts.map((p,i)=>[p,distribution(rows.flatMap(r=>r.spans[i].raf))]),
   worstLag:rows.every(r=>Number.isFinite(r.maxLag))?Math.max(...rows.map(r=>r.maxLag)):null,ends:rows.map(r=>r.end)};
}
export function recordLog(d){
 if(d.type==='run'){
   const s=brief([d]);
   if(d.home!==undefined)return [d.run,s.render,s.all.fps,s.all.low,s.all.max,s.all.over33,'end',d.end,'leg',d.leg,'home',d.home,d.highest,d.heapMB];
   return [d.run,s.render,s.all.fps,s.all.low,s.all.max,s.all.over33,'end',d.end,'lag',s.worstLag,d.far,d.highest,d.heapMB??d.displayed];
 }
 if(d.type==='probe')return [d.render,d.results.map(r=>r.timing.map(Math.round))];
 return d.type==='start'?[d.run,d.render,d.gpu]:d;
}
