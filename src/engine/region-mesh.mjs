import {crossingModel} from '../scene/crossing-model.mjs';
import {crossingDetail} from '../scene/crossing-detail.mjs';
import {castCrossing,sunsetCrossing} from '../scene/crossing-sun.mjs';
import {watersideModel} from '../scene/waterside.mjs';
import {castField} from './height-field.mjs';

export function bridgeSurface(small){
  const regions=crossingModel(small);
  const day=castCrossing(regions);
  const geometry=[...regions,...crossingDetail(small)];
  const evening=sunsetCrossing(geometry);
  const sky=castCrossing(regions,true);
  return {geometry,day,evening,sky};
}
export function townSurface(small){
  const geometry=watersideModel(small);
  const x=1024,z=2048;
  const day=castField(geometry,x,z,[[-32,-109,8,0,0,x,z]]);
  const sky=castField(geometry,x/2,z/2,[[-32,-109,4,0,0,x/2,z/2]],true);
  return {geometry,day,sky,x,z};
}
