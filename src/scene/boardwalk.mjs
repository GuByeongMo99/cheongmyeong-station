import {color,tone,plus,steel,age,char} from './crossing-kit.mjs';
import {seeded} from './kit.mjs';
import {dock} from './pier-plan.mjs';

// Individual quarter-sawn planks. The walkway datum changes at 2.44 m,
// the same threshold used by PierWalker. Stagger the joints, not the width.
// Coordinates on the top surface also place the paired, countersunk nails.
export function boardwalk(k,M,small){
  const r=seeded(1743168),wood=color(M.BOARD,[.258,.143,.075]);
  const {quad,tube}=k;
  const face=(m,x,length,z,breadth,y)=>{
    const u=x+.0034,a=x+length-.0034,t=y-.0062,b=z+breadth;
    const p=dock(u+.006,y,z+.005),q=dock(a-.006,y,z+.005);
    const w=dock(a-.006,y,b-.005),v=dock(u+.006,y,b-.005);
    const P=dock(u,t,z),Q=dock(a,t,z),W=dock(a,t,b),V=dock(u,t,b);
    // Position along the board in metres / 5, position across / .24.
    quad(m,p,q,w,v,[0,0,(a-u-.012)*.2,(breadth-.01)/.24]);
    const sink=tone(m,.738);
    quad(sink,p,q,Q,P);quad(sink,q,w,W,Q);quad(sink,w,v,V,W);quad(sink,v,p,P,V);
    const wall=tone(m,.387);
    quad(wall,P,Q,dock(a,4.265,z),dock(u,4.265,z));
    quad(wall,W,V,dock(u,4.265,b),dock(a,4.265,b));
    for(const U of [u,a])quad(wall,dock(U,t,z),dock(U,t,b),dock(U,4.265,b),dock(U,4.265,z));
  };
  // Narrow oak boards on top of the original concrete landing.
  for(let j=0;j<13;j++){
    const pitch=(4.892-2.44)/13;
    const z=2.44+j*pitch;
    let x=-16.64;
    for(let i=0;x<16.627;i++){
      let length=i===0?[1.77,3.871,2.837,1.294][j%4]:3.817+.51*r();
      if(x+length>15.54)length=16.64-x;
      const h=4.2912+(r()-.5)*.0022;
      face(tone(wood,.834+r()*.324),x,length,z,pitch-.0044,h);
      x+=length;
    }
  }
  const strip=(m,x,y,z,w,h,d)=>k.box(m,dock,x,y,z,w,h,d);
  // Flush steel transition sill with exposed staggered fasteners.
  strip(age,0,4.281,2.431,33.24,.019,.029);
  strip(steel,0,4.2921,2.423,33.24,.004,.078);
  strip(age,0,4.219,4.898,33.256,.144,.018);
  for(let j=0;j<42;j++){
    const u=-16.303+j*.796;
    const p=dock(u,4.294,2.416);
    if(!small)tube(char,p,plus(p,[0,.0031,0]),.009,.0082,6,true);
  }
}
