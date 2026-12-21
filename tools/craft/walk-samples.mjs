import * as T from 'three';
import {drive,torchAt,partAt,parts} from '../../src/engine/course.mjs';
import {Walker} from '../../src/engine/navigation.mjs';
import {kit} from '../../src/scene/kit.mjs';
import {structure} from '../../src/scene/structure.mjs';
import {railway} from '../../src/scene/railway.mjs';
import {fittings} from '../../src/scene/fittings.mjs';
import {overhang} from '../../src/scene/overhang.mjs';

// CPU-only walk. Sample the same moving lens for multiple renderer probes.
export function walkSamples(ticks=60){
  const k=kit();structure(k);railway(k);fittings(k);overhang(k);
  const w=new Walker(k.blocks),c=new T.PerspectiveCamera(),frames=[null];
  const direction=new T.Vector3();
  for(let i=1;i<=ticks*64;i++){
    const t=i/ticks;
    drive(w,t,1/ticks,()=>{});
    w.apply(c);c.updateMatrixWorld();
    const p=c.position.toArray(),look=c.getWorldDirection(direction).add(c.position).toArray();
    const beam=torchAt(t)?48:0;
    frames.push({p,look,rotation:c.quaternion.toArray(),beam,t,story:-1,part:parts[partAt(t)]});
  }
  return frames;
}
export function routeSections(startTicks=[302,690,1290,1860,2130,2194,2262,2322,2400,2442,2510,2595,2937,3603],count=8){
  const samples=walkSamples(60);
  return startTicks.map(tick=>samples.slice(tick,tick+2*count).filter((_,j)=>j%2===0));
}
