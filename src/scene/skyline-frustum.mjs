import {Frustum,Matrix4} from 'three';

// The usual bounding sphere around a long row of buildings or a mountain
// sector extends almost to the viewer. Bound the vertices by a radial wedge
// instead. It can be several kilometres long and still cull correctly when
// the player narrows the field of view to inspect the transmitter.
export function sectorEnvelope(geometry){
  const x0=-31,z0=-13;
  const middle=(Number(geometry.name.split('/')[1])+.5)*Math.PI/10;
  const c=Math.cos(middle),s=Math.sin(middle);
  const positions=geometry.attributes.position;
  let lo=Infinity,hi=-Infinity,left=Infinity,right=-Infinity;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)-x0,z=positions.getZ(i)-z0;
    const along=-c*x-s*z;
    if(along<=.01)return frustum=>frustum.intersectsBox(geometry.boundingBox);
    const lateral=(s*x-c*z)/along;
    lo=Math.min(lo,along);hi=Math.max(hi,along);
    left=Math.min(left,lateral);right=Math.max(right,lateral);
  }
  const {min,max}=geometry.boundingBox;
  // For each plane only the support point matters. The wedge is convex,
  // and the sign of its lateral coefficient chooses a bounding ray. Both
  // this pass and the water reflection use the complete, unclipped mesh.
  return frustum=>{
    for(const {normal:n,constant} of frustum.planes){
      const k=s*n.x-c*n.z;
      const along=-c*n.x-s*n.z+k*(k>=0?right:left);
      const distance=n.x*x0+n.z*z0+constant+n.y*(n.y>=0?max.y:min.y)+along*(along>=0?hi:lo);
      if(distance<-.012)return false;
    }
    return true;
  };
}

export function clipSkyline(meshes){
  const frustum=new Frustum(),vp=new Matrix4();
  const sectors=meshes.map(mesh=>({mesh,visible:sectorEnvelope(mesh.geometry)}));
  return camera=>{
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    for(const sector of sectors)sector.mesh.visible=sector.visible(frustum);
    return frustum;
  };
}
