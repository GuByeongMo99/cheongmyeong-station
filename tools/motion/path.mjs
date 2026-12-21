// Identical physical input for the two rigs. Times are in seconds. A camera
// in the review build tracks the player from the side to reveal foot slide.
export const scenes=[
  ['walk',4.2,-1.67,-5.07,0],
  ['sprint',3.5,-1.56,-7.34,0],
  ['brake',4.6,-2.95,-15.73,0],
  ['stairs',3.8,-4.48,-13.1,Math.PI*.5],
  ['torch',3.5,-1.79,-12.56,0],
  ['breath',3.4,-1.79,-12.56,0]
];
// Additional stress cases are not edited into the comparison film.
export const extraPaths=[
  ['downstairs',3.5,-11.19,-13.1,-Math.PI*.5],
  ['bounds',3.4,-4.31,-12.3,Math.PI*.5],
  ['track',3,-.44,-42.6,0],
  ['reverse',3.8,-2.1,-10.79,0]
];
export function controls(name,t){
  const ramp=(a,b)=>{let x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
  let walk=0,side=0,low=0,sprint=false,lamp=false,yaw=0,pitch=0;
  switch(name){
    case 'downstairs':walk=+(t>.16);yaw=-Math.PI*.5;pitch=-.31;break;
    case 'bounds':walk=+(t>.13);yaw=Math.PI*.5;pitch=.31;sprint=true;break;
    case 'track':walk=+(t>.18);pitch=-.18;break;
    case 'reverse':walk=(t>.13&&t<1.4?1:t>1.4&&t<2.91?-1:0);sprint=t>.24&&t<1.33;break;
    case 'walk':walk=+(t>.34&&t<3.46);break;
    case 'sprint':walk=+(t>.07&&t<2.88);sprint=t>.43&&t<2.56;break;
    case 'brake':
      walk=+(t>.19&&t<1.23||t>1.91&&t<2.77||t>3.08&&t<4.04);
      side=+(t>1.11&&t<1.68);
      yaw=-1.23*ramp(1.43,1.97)+2.99*ramp(2.46,3.3);
      break;
    case 'stairs':walk=+(t>.13);yaw=Math.PI*.5;pitch=.31;break;
    case 'torch':
      lamp=t>.22&&t<3.03;low=ramp(.57,1.28)-ramp(2.2,2.95);
      side=+(t>1.12&&t<1.81);yaw=.63*ramp(.81,1.88)-.96*ramp(2.46,3.12);
      pitch=-.16*ramp(.33,1.34)+.24*ramp(1.95,2.83);break;
  }
  return {walk,side,low,sprint,lamp,yaw,pitch};
}
