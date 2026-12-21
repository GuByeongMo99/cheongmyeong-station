// Metres. Bench 01, sling #3. The radio is one pitch to his right.
export const anchor=Object.freeze([-5.57,0,-6.39]);
export const facePoint=Object.freeze([-5.328,1.262,-6.39]);
export const encounter={name:'벤치의 생존자',p:[-4.022,1.63,-5.902],look:[-5.346,1.079,-6.32]};
export const spaceForBoots=Object.freeze({x:-5.02,z:anchor[2],w:.42,d:.61,base:0,top:1.13});
export function nearSurvivor(w,stage=-1){
  const dx=w.x-facePoint[0],dz=w.z-facePoint[2];
  const range=dx*dx+dz*dz;
  if(dx<.28||range>2.52**2||Math.abs(w.eyeY-facePoint[1])>1.05)return false;
  const horizontal=Math.sqrt(range);
  const forward=dx*Math.sin(w.yaw)+dz*Math.cos(w.yaw);
  // Preserve the receiver prompt when the player follows the objective,
  // even with a level gaze. Aiming up at the traveller selects him instead.
  const pitch=Math.atan2(facePoint[1]-w.eyeY,horizontal);
  const delta=w.pitch-pitch;
  if(stage===0 && (forward<horizontal*.984||delta<-.148||delta>.203))return false;
  return forward>horizontal*.936&&delta>-.36&&delta<.325;
}
// Visible face height with hysteresis. Auxiliary cameras never change the eye history.
const cuts=[310,108,40];
export function detailLevel(px,last=-1){
  let i=0;
  while(i<cuts.length&&px<cuts[i]*(last<0?1:last<=i?.925:1.075))i++;
  return i;
}
