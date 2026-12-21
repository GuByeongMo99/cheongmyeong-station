import {workbench,UP} from '../../src/equipment/foundry.mjs';
// Shared neutral cabinet for comparing the two head units in isolation.
// It supports both at y=0 and leaves enough room for a 45 cm hanging lead.
export function support(){
  const {group,panel,rim,screw,plane,finish}=workbench();
  group([190,0,31],null,()=>{
    panel('midnight',0,-246,0,1761,382,641,54,13,null,{grid:44,seg:5});
    panel('gun',0,-434,0,1808,51,696,21,11);
    panel('rubber',0,-460.3,0,1711,13,601,6,4);
    panel('graphite',0,-83,0,1808,76,699,22,11);
    rim('steel',0,-259,321,1652,264,24,23,19,6);
    panel('jade',0,-259,326,1618,230,12,12,5.6,null,{grid:36});
    plane('ivory',0,-255,333,1011,136,55,null,32);
    panel([.103,.138,.136,19],0,-32,0,1910,767,64,54,16,UP,{grid:43,seg:7});
    panel('gun',0,-52,0,1917,775,16,54,7,UP);
    for(const n of [-1,1]){
      for(const h of [-173,-347])screw(n*762,h,332,14);
      for(const j of [-1,1])screw(n*876,0,j*314,11,UP);
    }
  });
  return finish('공통 받침');
}
