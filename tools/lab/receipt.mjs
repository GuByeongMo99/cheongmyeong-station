// Inspect an exported visible-tab run. Keep callback cadence separate from
// the throughput blocks. No timing from this file is merged into the matrix.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {order,summarize,intervalStats,percentile} from './protocol.mjs';
import {refinedPlan} from './refine-spec.mjs';
import {judgeLive} from './selections.mjs';
import {unpack,displays} from './design.mjs';
export function inspectReceipt(data){
  assert.equal(data.finished,true,'The run was not complete');
  assert.ok(data.ids?.length&&new Set(data.ids).size===data.ids.length,'Missing or duplicate cases');
  assert.ok(Number.isInteger(data.repeats)&&data.repeats>=2&&data.repeats%2===0,'Need balanced A/B pairs');
  assert.equal(data.n,12);
  assert.ok(typeof data.gpu==='string'&&data.gpu.length);
  if(data.refinement){
    assert.deepEqual(data.ids,['lod/camp']);assert.deepEqual(data.refinement,refinedPlan);assert.ok(!data.proximity);
  }
  if(data.proximity){
    assert.deepEqual(data.ids,['lod/camp']);
    assert.deepEqual(data.proximity,{against:'shipped',pass:0,limit:2.5});
  }
  assert.ok(Date.parse(data.end)>Date.parse(data.start));
  assert.match(data.protocol,/^[a-f0-9]{64}$/);
  assert.match(data.core,/^[a-f0-9]{64}$/);assert.match(data.sha,/^[a-f0-9]{64}$/);
  const {width,height,mode}=displays[data.display];
  assert.deepEqual(data.layout,{display:data.display,w:width,h:height,mode});
  assert.deepEqual(data.rows.map(row=>row.id),data.ids);
  const noise=data.rows.filter(r=>r.id.startsWith('control/')).flatMap(r=>r.pairs.map(p=>Math.abs(100*(p.A.ms-p.B.ms)/p.A.ms)));
  const rows=data.rows.map(row=>{
    const {m}=unpack(row.id);
    assert.equal(row.pairs.length,data.repeats);
    for(const [j,p] of row.pairs.entries()){
      assert.equal(p.order,order(j));
      for(const [arm,mask] of [[p.A,m.off],[p.B,m.also]]){
        assert.ok(Number.isFinite(arm.elapsed)&&arm.elapsed>0);
        assert.equal(arm.mask,mask);assert.equal(arm.frames,data.n);assert.equal(arm.ms,arm.elapsed/arm.frames);
        assert.ok(Object.values(arm.counts).every(n=>Number.isFinite(n)&&n>=0));
        assert.ok(arm.counts.calls>0&&arm.counts.tris>0);assert.equal(arm.counts.cube,0);
      }
    }
    assert.deepEqual(row.quality.map(v=>v.i),[0,1,6,11]);
    for(const x of row.quality){
      assert.equal(x.pixels,width*height);
      assert.ok(x.brightness>1&&x.brightness<254);
      assert.ok(x.over20>=0&&x.over20<=x.changed&&x.changed<=100);
      assert.ok(x.mae>=0&&x.mae<=x.peak&&x.peak<=255);
    }
    const p=summarize(row.pairs),result={id:row.id,...p,...judgeLive(row,p,data.rows),over20:Math.max(...row.quality.map(q=>q.over20))};
    if(row.pace){
      assert.equal(row.id,data.ids[0]);
      assert.equal(row.pace.map(y=>y.letter).join(''),'ABBA');
      for(const {letter,dt,...reported} of row.pace){
        assert.equal(dt.length,90);
        assert.deepEqual(intervalStats(dt),reported);
      }
      const samples=k=>row.pace.filter(p=>p.letter===k).flatMap(p=>p.dt);
      result.pace={A:intervalStats(samples('A')),B:intervalStats(samples('B'))};
    }
    return result;
  });
  return {rows,refinement:data.refinement??null,proximity:data.proximity??null,display:data.display,layout:data.layout,gpu:data.gpu,agent:data.agent,start:data.start,end:data.end,
    repeats:data.repeats,n:data.n,noise:noise.length?percentile(noise,.90):null,controls:noise.length,paused:!!data.resumedAfterHidden};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const f=process.argv[2];
 if(!f)throw Error('Supply the JSON exported by bench.html.');
 const summary=inspectReceipt(JSON.parse(readFileSync(f,'utf8')));
 if(summary.refinement)console.log('Shipped vs refined station assets (B/D)');
 if(summary.proximity)console.log('Shipped vs near geometry protection (B/C)');
 console.log(summary.gpu,summary.layout,summary.repeats+' pairs per case');
 console.table(summary.rows.map(r=>({id:r.id,'A ms':r.a.toFixed(3),'B ms':r.b.toFixed(3),'saved %':r.pct.toFixed(1),wins:r.wins+'/'+r.samples,'max pixel %':r.over20.toFixed(4)})));
 for(const r of summary.rows)if(r.pace)console.log(r.id,r.pace);
}
