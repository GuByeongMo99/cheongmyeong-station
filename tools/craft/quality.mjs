import assert from 'node:assert/strict';
import {brief} from '../windows/stats.mjs';
import {tests,passes} from './bench-exe.mjs';
import {library} from './register.mjs';

export const labels=['walk','tunnel','optics','player','adventure','album',
  'voyage','voyage-touch','landing','landing-touch','cruise','cruise-touch'];
export const metrics={
  small:['shimmer0','shimmer8c',.004],
  walk:['walk0','walk8c',.022],
  wake:['ripple07','ripple8c',.022]
};
export const compact=x=>+(x/1048576).toFixed(2);

export function compareWater(before,after,source){
  assert.equal(before.html,source.before);assert.equal(after.html,source.after);
  const a=before.rows,b=after.rows;
  assert.deepEqual(before.info,after.info);
  assert.equal(before.quality,'native');
  assert.equal(after.quality,'native');
  assert.equal(a.length,2040);
  assert.equal(b.length,a.length);
  assert.equal(new Set(a.map(r=>[r.d,r.u,r.y,r.z].join())).size,a.length);
  for(let i=0;i<a.length;i++){
    for(const k of ['d','u','y','z'])assert.equal(a[i][k],b[i][k]);
    for(const r of [a[i],b[i]]){
      for(const k of ['high','receiver','bright','line'])assert.ok(Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1);
      assert.ok(r.receiver<=r.high);
    }
  }
  function tally(rows){
    return {total:rows.length,high:rows.filter(v=>v.high>.015).length,
      receiver:rows.filter(v=>v.receiver>.015).length,peak:Math.max(...rows.map(v=>v.high))};
  }
  const water={before:tally(a),after:tally(b)};
  assert.ok(water.before.receiver>0);
  assert.equal(water.after.receiver,0);
  return water;
}

export function compareFrames(input,source){
  const summary={};
  for(const [key,[,,step]]of Object.entries(metrics)){
    const {before,after}=input[key];
    assert.equal(before.html,source.before);assert.equal(after.html,source.after);
    assert.deepEqual(before.info,after.info);
    assert.deepEqual(Object.keys(before.regions),Object.keys(after.regions));
    assert.deepEqual(before.regions.blocks.roi,after.regions.blocks.roi);
    summary[key]=[before,after].map(t=>{
      assert.equal(t.step,step);
      assert.equal(t.frames,40);
      assert.equal(t.quality,'native');
      for(const q of Object.values(t.regions)){
        assert.equal(q.err,0);
        assert.equal(q.frames.length,t.frames);
        assert.equal(q.measurements,q.roi[2]*q.roi[3]*t.frames);
        assert.equal(q.percent,100*q.flashes/q.measurements);
        const count=q.frames.reduce((n,[,r])=>n+Math.round(r*q.roi[2]*q.roi[3]),0);
        assert.equal(q.flashes,count);
      }
      return t.regions.blocks.percent;
    });
    assert.ok(summary[key][1]<summary[key][0]);
  }
  return summary;
}

export function models({rows,ants,shore,seated},regions){
  const continuity={items:0,paths:0,chains:0,links:0};
  const outlines={size:256,views:9,meanLoss:[0,0,0],maxGap:[0,0,0],maxLoss:[0,0,0]};
  let initial=0,packed=0,bad=0,variants=0,drift=0,marks=0;
  const dropped=[];
  assert.deepEqual(Object.keys(rows).sort(),library.map(row=>row.id).sort());
  const triangles=Array(4).fill(0);
  for(const [id,mesh]of Object.entries(rows)){
    const c=mesh.continuity;
    if(c){
      assert.equal(c.checks.length,4);
      assert.ok(c.runs>=0&&c.links.every(n=>n>0));
      for(const check of c.checks)assert.deepEqual(check,{missing:[],gaps:[]},id);
      continuity.items++;continuity.paths+=c.runs;continuity.chains+=c.links.length;
      continuity.links+=c.links.reduce((n,j)=>n+j,0);
    }
    const shape=mesh.outlines;
    assert.equal(shape.size,outlines.size);assert.equal(shape.views,outlines.views);
    assert.equal(shape.results.length,3);
    for(const [j,a] of shape.results.entries()){
      assert.ok(a.pixels>0&&a.pixels<=shape.size*shape.size*shape.views&&a.occupied>0);
      assert.ok(a.common>0&&a.common+a.missing<=a.pixels&&a.common+a.extra<=a.occupied);
      assert.ok(a.gap>=0&&a.gap<shape.size&&a.missing>=0&&a.extra>=0);
      const percent=100*a.missing/a.pixels;
      outlines.meanLoss[j]+=percent;
      outlines.maxLoss[j]=Math.max(outlines.maxLoss[j],percent);
      outlines.maxGap[j]=Math.max(outlines.maxGap[j],a.gap);
    }
    assert.equal(mesh.marks.length,4);
    assert.equal(mesh.boundsDrift.length,4);
    drift=Math.max(drift,...mesh.boundsDrift);
    if(mesh.marks[0].length)marks++;
    for(const [j,labels]of mesh.marks.entries()){
      const lost=mesh.marks[0].filter(v=>!labels.includes(v));
      if(j<3)assert.deepEqual(lost,[]);
      else if(lost.length)dropped.push(id);
    }
    assert.equal(mesh.rows.length,4);
    assert.ok(mesh.initial>mesh.packed&&mesh.packed>0);
    initial+=mesh.initial;packed+=mesh.packed;
    for(const [j,r]of mesh.rows.entries()){
      assert.ok(r.triangles>0&&r.vertices<=r.allocated&&r.vertices>0);
      assert.ok(j===0||mesh.rows[j-1].triangles>r.triangles);
      bad+=r.degenerate;variants++;triangles[j]+=r.triangles;
    }
  }
  assert.equal(bad,0);
  for(const a of Object.values(ants))for(const level of a)assert.deepEqual(level.after,[]);
  assert.equal(regions.length,8);
  for(const r of regions)assert.ok(r.bad===0&&r.normals===0&&r.minArea>0&&r.triangles>0&&r.maxVertex<=65535);
  const count=Object.keys(rows).length;
  assert.ok(count>=146);
  assert.ok(drift<.005);
  outlines.meanLoss=outlines.meanLoss.map(x=>x/count);
  assert.ok(continuity.items>100&&continuity.paths>800&&continuity.links>=280);
  assert.ok(outlines.meanLoss.every(p=>p<.35));
  const launch={seated:Object.keys(seated).length,remote:Object.keys(shore).length,
    console:[seated.consoleDesk.full,seated.consoleDesk.visible]};
  for(const [k,a]of Object.entries(seated)){
    assert.equal(a.full,rows[k].rows[0].triangles);
    assert.ok(a.visible<a.full&&a.visible>0&&a.mask.length===64);
  }
  assert.ok(launch.seated>=5&&launch.remote>10);
  for(const [k,{far,remote,coverage:a,mask}]of Object.entries(shore)){
    assert.equal(far,rows[k].rows[3].triangles);
    assert.ok(remote>0&&remote<far&&mask.length===64);
    assert.ok(a.missing/a.pixels<=.004&&a.extent<=.119&&a.excess<=7);
    assert.ok(a.occupied/a.pixels>=.876&&a.occupied/a.pixels<=1.146);
  }
  return {count,variants,bad,continuity,outlines,launch,triangles,marks,dropped,drift,initial:compact(initial),packed:compact(packed),initialBytes:initial,packedBytes:packed};
}

export function inventory(scan,geometry,source,page){
  assert.deepEqual(scan.source,source);assert.equal(scan.page,page);
  assert.ok(scan.ok);
  assert.deepEqual(Object.keys(scan.entries),library.map(v=>v.id));
  const sum={items:0,views:0,minCoverage:Infinity};
  for(const [name,{images,indices,buffers}]of Object.entries(scan.entries)){
    const item=geometry.rows[name];
    assert.deepEqual(buffers,item.buffers,name);
    assert.deepEqual(indices,item.indices,name);
    assert.equal(images.length,4);
    for(const shot of images){
      assert.ok(shot.coverage>55&&shot.brightness>3&&shot.brightness<254&&shot.error===0&&!shot.clipped);
      sum.views++;sum.minCoverage=Math.min(sum.minCoverage,shot.coverage);
    }
    sum.items++;
  }
  return sum;
}

export function installed({html,error,lost,rows,models,assembly,fields,captures,fallback},geometry,source){
  assert.equal(html,source.after);
  assert.equal(error,0);assert.equal(lost,false);
  assert.deepEqual(assembly,['bridge','city','fittings','terrain','town']);
  assert.deepEqual(fallback.assembly,[]);
  assert.equal(Object.keys(fields).length,2);
  assert.equal(Object.keys(captures).length,11);
  for(const id of [...Object.values(fields),...Object.values(captures)])assert.match(id,/^[a-f0-9]{64}$/);
  assert.deepEqual(fallback.captures,captures);assert.deepEqual(fallback.fields,fields);
  const expected=Object.keys(geometry.rows).sort(),seen=new Map();
  assert.deepEqual(Object.keys(models).sort(),expected);
  const scenes={station:0,wharf:0,launch:0};
  const coverage=new Set(),overlap=[];
  for(const {scene,id,matrix}of rows){
    assert.ok(Object.hasOwn(scenes,scene)&&Object.hasOwn(geometry.rows,id));
    assert.ok(matrix.length===16&&matrix.every(Number.isFinite));
    const key=[scene==='launch'?'boat':'world',id,...matrix.map(x=>Math.round(x*1e6))].join('/');
    if(seen.has(key)){
      assert.equal(seen.get(key),'station',key);
      assert.equal(scene,'wharf',key);
      overlap.push(id);
    }
    seen.set(key,scene);
    coverage.add(id);scenes[scene]++;
  }
  assert.deepEqual([...coverage].sort(),expected);
  assert.deepEqual(overlap,['station']);
  let indices=0;
  for(const [id,{buffers,indices:actual}]of Object.entries(models)){
    const item=geometry.rows[id];
    assert.deepEqual(buffers,item.buffers,id);
    assert.equal(actual.length,4,id);
    assert.deepEqual(actual,item.indices,id);
    indices+=actual.length;
  }
  return {scenes,registered:rows.length,unique:seen.size,overlap,models:expected.length,indices,loaderFrames:Object.keys(captures).length};
}

// Byte-for-byte equality in installed() is tested separately. Report
// the observed run-to-run spread, including two runs in the same mode.
export function repetitions({html,runs},source){
  assert.equal(html,source.after);
  assert.equal(runs.length,4);
  const base=runs[0],keys=Object.keys(base.views);
  assert.deepEqual(keys,['pierSun-8','pontoons-9','desk-10','pierSun-11','desk-12']);
  assert.deepEqual([base.info.w,base.info.h],[1280,720]);
  const area=base.info.w*base.info.h;
  let different=0,pixels=0,peak=0;
  for(const [i,row] of runs.entries()){
    assert.deepEqual(row.info,base.info);
    assert.deepEqual(row.assembly,i<2?['bridge','city','fittings','terrain','town']:[]);
    assert.deepEqual(Object.keys(row.views),keys);
    for(const k of keys){
      const v=row.views[k],initial=base.views[k];
      for(const h of [v.hash,v.draws])assert.match(h,/^[a-f0-9]{64}$/);
      assert.equal(v.draws,initial.draws);
      assert.equal(v.submissions,initial.submissions);
      assert.ok(v.submissions>0);
      assert.equal(v.alpha,0);
      assert.ok(Number.isInteger(v.pixels)&&v.pixels>=0&&v.pixels<=area);
      assert.ok(Number.isInteger(v.max)&&v.max>=0&&v.max<=255);
      assert.equal(v.max===0,v.pixels===0);
      assert.equal(v.hash===initial.hash,v.pixels===0);
      if(v.pixels)different++;
      pixels=Math.max(pixels,v.pixels);
      peak=Math.max(peak,v.max);
    }
  }
  return {area,pixels,peak,different,count:(runs.length-1)*keys.length};
}

export function validate(Q,source,player,tap){
  const {browser,packed,lighting,optics,tracking,dark,motion}=Q;
  assert.deepEqual(browser.map(r=>r.id),labels);
  for(const r of browser){
    assert.equal(r.html,source.after);
    assert.ok(r.ok&&r.seconds>0);
  }
  assert.equal(lighting.glError+lighting.nan+lighting.clipped+lighting.blackout,0);
  assert.ok(lighting.shadowN>0&&lighting.brightN>0);
  assert.deepEqual(optics.issues,[]);
  assert.equal(optics.html,source.after);
  for(const test of [dark,tracking,motion])assert.equal(test.html,source.after);
  assert.deepEqual(Object.keys(packed),['smoke','story','resume']);
  for(const [mode,v]of Object.entries(packed)){
    assert.deepEqual(v.config,{exe:player,flags:['--task='+mode,'--width=1920']});
    assert.deepEqual(v.issues,[]);
    assert.equal(v.records.at(-1).type,'end');
    assert.deepEqual(v.records.at(-1).errors,[]);
    if(mode==='smoke'){
      const r=v.records.find(r=>r.type==='smoke');
      assert.ok(r.bookmarks===18&&r.audio==='true'&&r.quality[0]===r.quality[1]);
    }else{
      const r=v.records.filter(r=>r.type==='checkpoint').at(-1);
      assert.ok(r.stage===7&&r.leg===5&&r.home&&r.ashore&&r.ticket);
      assert.equal(r.event,mode==='story'?'both tickets and both ending prints':'returned to gangway with both prints');
    }
  }
  const moves=Object.values(tracking.views).flatMap(r=>Object.values(r));
  assert.equal(moves.length,40);
  for(const [name,rows]of Object.entries(tracking.views)){
    for(const [kind,row]of Object.entries(rows)){
      assert.ok(!row.afterHold&&row.rest.peak===0&&row.rest.count===0,name);
      if(['walk','slowPan','reverse'].includes(kind))assert.ok(row.reused&&row.change.peak<=15);
      else assert.ok(!row.reused&&!row.change.count&&!row.change.peak,name+' '+kind);
    }
  }
  const stops=Object.values(dark.result);
  assert.equal(stops.length,30);
  for(const t of stops)assert.ok(t.error===0&&t.summary.peak===0&&t.summary.n===0);
  const projections=Object.values(motion.scenes);
  assert.ok(projections.length>=12&&projections.every(x=>x.err===0&&x.rows.length===x.reused));
  const rows=projections.flatMap(x=>x.rows);
  assert.ok(rows.length>=120);
  const peak=Math.max(...rows.map(x=>x.glare));
  const count=Number(tap.match(/^# pass (\d+)$/m)?.[1]);
  assert.ok(count>=129&&tap.match(/^# tests (\d+)$/m)?.[1]===String(count));
  assert.equal(tap.match(/^ok \d+ -/gm)?.length,count);
  for(const key of ['fail','cancelled','skipped','todo'])assert.ok(tap.includes('# '+key+' 0\n'));
  return {tracking:moves.length,dark:stops.length,unit:count,browser:browser.length,packed:Object.keys(packed).length,
    motion:rows.length,maxGlarePixels:peak};
}

export const descriptor=(quality)=>quality==='eco'?'Radeon 내장 · 성능':quality==='native'?'RTX 5080 · 고화질':'RTX 5080 · 기본';
// The host reports process totals on startup, then at 7 second intervals.
// Use just the samples inside each timed route. PrivateUsage and working set
// are different counters. The latter may count shared pages more than once.
function measuredMemory({records}){
  const run=records.find(x=>x.type==='run');
  const data=records.filter(v=>v.type==='memory'&&v.wallFromLaunch>run.wallFromLaunch-run.wall&&v.wallFromLaunch<=run.wallFromLaunch);
  assert.ok(data.length>0);
  for(const [i,v]of data.entries()){
    assert.ok(v.seen>0&&v.bytes>0&&v.working>0);
    if(i)assert.ok(data[i-1].wallFromLaunch<v.wallFromLaunch);
  }
  const typical=k=>compact(median(data.map(x=>x[k])));
  return {samples:data.length,privateMiB:typical('bytes'),workingMiB:typical('working')};
}

export function routes(raw,executables,courses=tests){
  assert.deepEqual(Object.keys(raw),Object.keys(courses));
  const spans=[];
  const summary=Object.entries(courses).map(([name,{title,task,width,quality}])=>{
    const trials=raw[name];
    assert.equal(trials.length,passes.length);
    let end=0;
    const runs=trials.map(({config,records,issues},i)=>{
      assert.equal(config.exe,executables[passes[i]]);
      assert.ok(config.flags.includes('--task='+task)&&config.flags.includes('--width='+width)&&config.flags.includes('--quality='+quality));
      assert.deepEqual(issues,[]);
      assert.equal(records.at(-1).type,'end');
      assert.deepEqual(records.at(-1).errors,[]);
      const timed=records.filter(v=>v.type==='run');
      assert.equal(timed.length,1);
      const r=timed[0],boot=records.find(x=>x.type==='boot');
      assert.ok(boot.wallFromLaunch>0&&boot.firstComplete>0&&boot.firstComplete<=boot.wallFromLaunch+60);
      assert.ok(!boot.hidden);
      spans.push([r.startEpoch,r.endEpoch]);
      assert.deepEqual(r.errors,[]);
      assert.ok(!r.glError&&!r.lost&&!r.hidden&&!r.hiddenCount);
      assert.match(r.gpu,quality==='eco'?/AMD Radeon/i:/RTX 5080/i);
      assert.deepEqual(r.render,quality==='eco'?[960,540]:[width,width*9/16]);
      assert.ok(r.startEpoch>end&&r.endEpoch>r.startEpoch);
      const prelude=r.endEpoch-r.startEpoch-r.wall;
      if(task==='river'){
        // riverCheck sends its start message, THEN waits for the next
        // animation frame and starts the measured clock. The prelude is
        // outside the sample. Verify the wall time using entry intervals
        // and the final frame's remaining CPU work (measure.mjs).
        const cpu=r.spans.at(-1).cpu.at(-1);
        const total=r.spans.flatMap(span=>span.entry).reduce((a,b)=>a+b,0)+cpu;
        assert.ok(prelude>=-.1&&prelude<50&&Math.abs(total-r.wall)<3);
      }else assert.ok(Math.abs(prelude)<.1);
      const spanMs=r.spans.flatMap(span=>span.raf).reduce((a,b)=>a+b,0);
      assert.ok(Math.abs(spanMs-r.wall)<50);
      end=r.endEpoch;
      if(task==='river')assert.ok(r.leg===5&&r.home&&r.shots===2&&r.horned===2&&r.walk>30);
      else assert.ok(r.start===r.position&&r.maxLag<=.39&&r.far>65&&r.litFrames>0);
      assert.equal(r.spans.length,r.parts.length);
      for(const span of r.spans)assert.ok(span.raf.length>=8);
      return r;
    });
    if(task==='river')for(const [i,t]of trials.entries()){
      if(passes[i])assert.deepEqual(t.records.find(x=>x.type==='boot').assembly,['bridge','city','fittings','terrain','town']);
    }
    for(const r of runs)for(const key of ['gpu','render','viewport','ratio','parts'])assert.deepEqual(r[key],runs[0][key]);
    const result={id:name,title,label:descriptor(quality),resolution:runs[0].render.join(' × '),viewport:runs[0].viewport};
    for(const [side,key]of ['before','after'].entries()){
      const rows=runs.filter((_,j)=>passes[j]===side);
      const {all,by}=brief(rows);
      const boots=trials.filter((_,j)=>passes[j]===side).map(v=>v.records.find(x=>x.type==='boot').wallFromLaunch);
      const memory=trials.filter((_,j)=>passes[j]===side).map(measuredMemory);
      result[key]={all,by,attempts:rows.map(q=>brief([q]).all),boots,memory};
    }
    return result;
  });
  spans.sort((a,b)=>a[0]-b[0]);
  for(let j=1;j<spans.length;j++)assert.ok(spans[j][0]>spans[j-1][1],'overlapping game trials');
  return summary;
}

// Additional repeats are reported apart from the original ABBA set. Check
// that the two samples have no frames or process lifetimes in common.
export function rechecks(primary,more,executables){
  const entries=Object.keys(more);
  assert.ok(entries.every(k=>Object.hasOwn(tests,k)));
  if(!entries.length)return [];
  const runs=group=>Object.values(group).flatMap(arr=>arr.map(t=>t.records.find(x=>x.type==='run')));
  assert.ok(Math.min(...runs(more).map(x=>x.startEpoch))>Math.max(...runs(primary).map(x=>x.endEpoch)));
  for(const key of entries){
    const first=primary[key][0].records.find(x=>x.type==='run');
    for(const t of more[key]){
      const r=t.records.find(x=>x.type==='run');
      for(const k of ['render','viewport','ratio','gpu','parts'])assert.deepEqual(r[k],first[k]);
    }
  }
  return routes(more,executables,Object.fromEntries(entries.map(k=>[k,tests[k]])));
}

const median=a=>{
  const x=a.toSorted((a,b)=>a-b);
  return (x[Math.floor(x.length/2)]+x[Math.floor((x.length-1)/2)])*.5;
};
export function renderCost(list,source){
  assert.deepEqual(list.map(v=>v.quality),['native','eco']);
  return list.map(({quality,rounds,samples,rows,total})=>{
    const low=quality==='eco',device=low?'Radeon 내장 그래픽':'RTX 5080';
    const keys=Object.keys(rows);
    assert.equal(keys.length,45);
    assert.equal(samples.length,4);
    assert.ok(rounds>=5);
    for(const [i,v]of samples.entries()){
      assert.equal(+v.after,passes[i]);
      assert.equal(v.sha256,v.after?source.after:source.before);
      assert.match(v.gpu,low?/AMD Radeon/i:/RTX 5080/i);
      assert.equal(v.browser,samples[0].browser);
      assert.deepEqual([v.width,v.height],low?[960,540]:[1920,1080]);
      assert.equal(v.n,low?6:13);
      assert.deepEqual(Object.keys(v.log),keys);
      for(const q of Object.values(v.log)){
        assert.equal(q.batches.length,rounds+1);
        assert.equal(q.median,median(q.batches.slice(1)));
        assert.ok(q.median>0&&q.draws>0&&q.triangles>0);
      }
    }
    const metric={},views=keys.map(key=>({key}));
    for(const [flag,side]of ['before','after'].entries()){
      const v=samples.filter((_,i)=>passes[i]===flag);
      let sum=0,draws=0,triangles=0;
      for(const k of keys){
        const med=median(v.flatMap(q=>q.log[k].batches.slice(1)));
        assert.equal(med,rows[k][side]);
        sum+=med;
        const row=views[keys.indexOf(k)];
        row[side]={ms:med,
          draws:v.reduce((n,q)=>n+q.log[k].draws,0)/v.length,
          triangles:v.reduce((n,q)=>n+q.log[k].triangles,0)/v.length};
        draws+=row[side].draws;
        triangles+=row[side].triangles;
      }
      assert.equal(total[side],sum);
      metric[side]={draws,triangles};
    }
    assert.ok(Math.abs(total.percent-100*(total.after/total.before-1))<.000001);
    const note=device+'에서 '+keys.length+'개 시점의 합계가 '+total.before.toFixed(1)+'ms에서 '+total.after.toFixed(1)+'ms로 바뀌었습니다.';
    return {quality,count:keys.length,rounds,total,metric,views,note};
  });
}
