import {simulate,stats} from './measure.mjs';
import {controls,extraPaths} from './path.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

// Half-turn input is intentionally offset relative to the alternating legs.
// Catch very late landings which are not reached by the canned test alone.
export async function turns(root,hz){
  const scene=extraPaths.find(s=>s[0]==='reverse').slice();
  scene[1]=2.47;
  const rows=[];
  for(let i=0;i<25;i++){
    const t0=1.125+i*.023;
    const frames=await simulate(root,scene,hz,(key,t)=>({
      ...controls(key,t),walk:t>.13&&t<t0?1:t>t0?-1:0,sprint:t>.24&&t<t0-.07
    }));
    const s=stats(frames,'reverse',hz);
    let ankle=0,maxLeg=0;
    for(let k=1;k<frames.length;k++)for(const [j,q] of frames[k].feet.entries()){
      ankle=Math.max(ankle,q.ankle.distanceTo(frames[k-1].feet[j].ankle)*hz);
      maxLeg=Math.max(maxLeg,q.knee.distanceTo(q.ankle),q.hip.distanceTo(q.knee));
    }
    rows.push({inputMs:Math.round(1000*t0),stanceSamples:s.stanceFrames,
      floating:s.floatingFrames,buried:s.buriedFrames,driftMm:s.peakStanceDriftMm,
      peakAnkle3dMps:+ankle.toFixed(3),longestSegmentMm:Math.round(1000*maxLeg)});
  }
  return rows;
}
export function bounds(rows){
  const values=k=>rows.map(row=>row[k]);
  return {count:rows.length,minContacts:Math.min(...values('stanceSamples')),
    ...Object.fromEntries(['floating','buried','driftMm','peakAnkle3dMps','longestSegmentMm'].map(k=>[k,Math.max(...values(k))]))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [dir='review/motion',reference]=process.argv.slice(2);
  const report={description:'25 sprint-to-reverse timings at each rate. Maximums are per trajectory. Ankle speed includes all three axes.'};
  for(const [label,root] of [['candidate',reference],['final','.']]){
    if(!root)continue;
    const data={html:createHash('sha256').update(readFileSync(join(root,'index.html'))).digest('hex'),trials:{}};
    for(const hz of [30,60,120,144]){
      const rows=await turns(root,hz),summary=bounds(rows);
      data.trials[hz]={summary,rows};
      console.log(label,hz,JSON.stringify(summary));
    }
    report[label]=data;
  }
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'pivot.json'),JSON.stringify(report,null,2)+'\n');
}
