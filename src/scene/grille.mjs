import {P} from './plan.mjs';

export const rails=[-7.21,-5.95,-4.77,-3.47];
export const railLevel=P.roof+.54+.17;
const near=5.46,far=12.56,broken=8.69;
export function nearestRail(x,s){
  const choices=s>broken-.06?rails.slice(0,3):rails;
  return choices.reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
}
export function grille(k){
  const base=P.roof+.54;
  // The long members sit on bed plates at both ends. The snapped member
  // at the right is retained at the near end and by the surviving rungs.
  for(const [i,x] of rails.entries()){
    const end=i===3?broken:far;
    k.tag('grate');
    for(const s of i===3?[near]:[near,far]){
      k.box(x,base+.017,s,.229,.034,.274,.46);
      for(const side of [-1,1])k.rod([x+.085*side,base+.034,s],[x+.085*side,base+.062,s],.015,.74);
    }
    const mid=(near+end)/2,length=end-near+.21;
    // Bottom flange, web and rolled top flange have disjoint interiors.
    k.box(x,base+.043,mid,.099,.018,length,.63);
    k.box(x,base+.103,mid,.021,.102,length,.42);
    k.box(x,base+.162,mid,.096,.016,length,.64);
  }
  // Cross sections of the broken bar and the others are visible from below.
  const pitch=.305;
  for(let j=0;j<=20;j++){
    const s=5.934+j*pitch;
    if(j===15||j===4)continue;
    const x0=rails[0]-.058,x1=j<10?rails[3]+.056:rails[2]+.064;
    const d=j%5===0?.084:.049;
    const h=j%5===0?.061:.045;
    const a=j===0||j===10?0:.009*Math.sin(4.1*j);
    k.tag('grate');
    k.box((x0+x1)/2,railLevel+h/2,s,x1-x0,h,d,.57+((j*29)%11)*.021,[0,a,0]);
    // Occasional surviving hold-down straps.
    if(j%5===0)for(const x of rails){
      if(x>x1)break;
      k.box(x,railLevel+h+.004,s+(x-(x0+x1)/2)*a,.054,.008,d+.004,.46,[0,a,0]);
      k.rod([x,railLevel+h+.008,s+(x-(x0+x1)/2)*a],
        [x,railLevel+h+.025,s+(x-(x0+x1)/2)*a],.0145,.75);
    }
  }
  // Part of one rung bends away from the missing panel, well clear of the
  // neighbouring longitudinal flange. The metal wraps its bent end in 3D.
  k.shape([[-4.706,railLevel],[-4.461,railLevel-.043],[-4.266,railLevel-.143],
    [-4.133,railLevel-.282],[-4.088,railLevel-.302],[-4.066,railLevel-.268],
    [-4.107,railLevel-.236],[-4.239,railLevel-.103],[-4.444,railLevel+.002],[-4.706,railLevel+.045]],
    's',5.934+10*pitch+.022,.044,.63);
}
