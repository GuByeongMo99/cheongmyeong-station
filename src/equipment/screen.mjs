// Diameters include the antenna, handles and hanging leads. Separate
// histories keep a reduced reflection from toggling the main view's mesh.
export function screenLevel(diameter,previous=-1){
  const cuts=[296,82,25];
  for(let i=0;i<3;i++){
    const limit=cuts[i]*(previous<0?1:previous<=i?.922:1.078);
    if(diameter>=limit)return i;
  }
  return 3;
}
export function projectedDiameter(camera,height,center,radius,reach=0){
  const m=camera.matrixWorldInverse.elements;
  const z=-(m[2]*center.x+m[6]*center.y+m[10]*center.z+m[14]);
  return height*Math.abs(camera.projectionMatrix.elements[5])*radius/Math.max(.01,z-reach);
}

// A switch to a different lens, render resolution or bookmarked camera
// must not inherit the last level of the old image. Keep the dead band
// during continuous motion. Probe faces share one pass id but not one eye.
export function detailHistory(){
  const slots=Array.from({length:5},()=>({height:0,scale:0,x:0,y:0,z:0}));
  return function continuous(pass,camera,height){
    if(pass===3)return false;
    const s=slots[pass],{x,y,z}=camera.position,scale=camera.projectionMatrix.elements[5];
    const dx=x-s.x,dy=y-s.y,dz=z-s.z;
    const keep=height===s.height&&Math.abs(scale-s.scale)<1e-6&&dx*dx+dy*dy+dz*dz<4;
    s.height=height;s.scale=scale;s.x=x;s.y=y;s.z=z;
    return keep;
  };
}
