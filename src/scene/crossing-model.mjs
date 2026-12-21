import {builder} from './crossing-kit.mjs';
import {crossingRoad,deck} from './crossing-road.mjs';
import {crossingTraffic} from './crossing-traffic.mjs';
import {crossingFerry} from './crossing-ferry.mjs';
import {crossingGrowth} from './crossing-growth.mjs';

// Projected half extents at the two-metre flood line. The water material
// can use these independently of the mesh or the detail preset.
export const CROSSING_WASH=[
  ...[58.85,98,147,244,301,43].map(d=>{
    const tower=d===147||d===244;
    const [x,,s]=deck(d,0,0);
    return [-x,-s,tower?5.37:d===43?6.5:3.96,tower?11.74:8.51];
  }),
  [-89.5,22.67,3.19,8.23],
  [-112,-53,4.16,12.6],
  [-120,-61,8.41,11.816],
  [-114.04,-68.57,6.28,6.51]
];
export function crossingModel(small=false){
  const k=builder();
  crossingRoad(k);
  crossingTraffic(k);
  crossingFerry(k);
  crossingGrowth(k,small);
  return k.regions;
}
