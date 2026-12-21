// Shared metre grid for the two sets of harbour geometry, mooring,
// interaction targets, deck collisions and local lighting bake.
export const PIER={d:287.62,s:88,tilt:.108,deck:4.27,ladder:-4.773,seats:[-4.17,1.26,6.69]};
const a=Math.sin(PIER.tilt),b=Math.cos(PIER.tilt);
export const dock=(u,y,v)=>[PIER.d-a*u-b*v,y,PIER.s+b*u-a*v];
export const pierWorld=(u,y,v)=>{
  const [d,h,s]=dock(u,y,v);
  return [-d,h,-s];
};
export const pierLocal=(x,y,z)=>{
  const i=x+PIER.d,j=z+PIER.s;
  return [a*i-b*j,y,b*i+a*j];
};
// Gangway hinge, deck centreline and the surviving pitch (metres).
export const gangway={x:6.38,y:4.274,z:4.954,pitch:Math.atan(.279)};
export const nameplate=[1.152,5.013,.71];
export const gateLamp=[-10.87,5.797,2.302];
export const passenger=[-3.192,3.384];
export const alongside=[...dock(-4.68,2,7.782),Math.PI*.5+PIER.tilt];
export const trunks=Array.from({length:4},(_,j)=>[-7.212+j*.846,3.045]);
export const posts=Array.from({length:8},(_,i)=>({x:(i-3.5)*4.41,r:i%3===1?.381:.141}));
export function bounds(){
  const boxes=[];
  function block(x,z,w,d,tag){
    boxes.push({left:x-w/2,right:x+w/2,back:z-d/2,front:z+d/2,tag});
  }
  for(const x of PIER.seats)block(x,.488,4.24,.928,'bench');
  for(const {x,r} of posts)block(x,3.91,2*r,2*r,'column');
  block(-11.03,-.428,6.73,5.73,'office');
  for(const [x,z] of trunks)block(x,z,.769,.541,'luggage');
  for(const x of [-1,1])block(PIER.ladder+x*.446,4.535,.142,.432,'ladder');
  block(8.791,1.928,2.099,.696,'barrels');
  block(-9.25,2.43,2.22,.412,'counter');
  block(-7.625,-.071,.202,4.043,'service door');
  block(-7.986,4.612,1.044,.223,'life ring');
  block(-13.622,3.5,.568,2.24,'barricade');
  block(10.575,2.386,.357,4.924,'barricade');
  return boxes;
}
