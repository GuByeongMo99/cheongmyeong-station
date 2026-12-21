import * as T from 'three';
import {helmEye} from '../scene/launch-plan.mjs';

// Decode once into a second index attached to the very same attributes.
// Keep the unrestricted geometry for all other cameras and for shadows.
export function fromSeat(source,{data,count,kept}){
  const full=source.index.array;
  const mask=atob(data),small=new full.constructor(3*kept);
  if(full.length!==3*count||mask.length!==Math.ceil(count/8))throw Error('Invalid ship visibility');
  let to=0;
  for(let i=0;i<count;i++){
    if(!(mask.charCodeAt(i>>3)&(1<<(i&7))))continue;
    small[to++]=full[3*i];small[to++]=full[3*i+1];small[to++]=full[3*i+2];
  }
  if(to!==small.length)throw Error('Inconsistent ship visibility');
  const g=new T.BufferGeometry();
  g.attributes={...source.attributes};g.setIndex(new T.BufferAttribute(small,1));
  g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere;g.name=source.name;
  return g;
}

export function seatView(entries,masks){
  const direct=[];
  const q=new T.Vector3(),anchor=new T.Vector3(...helmEye);
  for(const {mesh,id,row} of entries)if(masks[id])
    direct.push([mesh,row[0],fromSeat(row[0],masks[id])]);
  // equipment.update first reinstates the current LOD and visibility for
  // each pass. Never select the masked index for a moving chase camera.
  return (eye,inverse,pass)=>{
    if(pass!==0||q.copy(eye.position).applyMatrix4(inverse).distanceToSquared(anchor)>1e-10)return;
    for(const [mesh,source,masked] of direct)
      if(mesh.visible&&mesh.geometry===source)mesh.geometry=masked;
  };
}
