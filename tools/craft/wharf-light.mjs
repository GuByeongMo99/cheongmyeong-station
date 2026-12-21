// Precompute the two pendant shadow factors at each fixed hardware
// vertex, using exactly the SDF used by the live boat and movable props.
// Storing *visibility* rather than a lit colour preserves per-pixel normals,
// material response, viewing angle and the story-controlled signal.
import {structures,wharfParts} from '../../src/equipment/works.mjs';
import {pierLocal} from '../../src/scene/pier-plan.mjs';
import * as T from 'three';
const {sqrt,max,min,abs,round,floor}=Math;
const hermite=t=>t<0?0:t>=1?1:t*t*(3-2*t);
export function wharfLight({bytes,grid}){
  const {width:W,height:H,depth:D,unit,low}=grid,s=1/unit;
  const plane=W*H;
  function clearance(x,y,z){
    const p=(x-low[0])*s-.5,q=(y-low[1])*s-.5,r=(z-low[2])*s-.5;
    const a=floor(p),b=floor(q),c=floor(r);
    if(a<0||b<0||c<0||a>=W-1||b>=H-1||c>=D-1)return 1.25;
    const u=p-a,v=q-b,w=r-c,k=a+W*b+plane*c,j=k+plane;
    const lo=(bytes[k]*(1-u)+bytes[k+1]*u)*(1-v)+(bytes[k+W]*(1-u)+bytes[k+W+1]*u)*v;
    const hi=(bytes[j]*(1-u)+bytes[j+1]*u)*(1-v)+(bytes[j+W]*(1-u)+bytes[j+W+1]*u)*v;
    return (lo*(1-w)+hi*w)*(1.25/255);
  }
  const parts=[],cache=new Map();
  const N=new T.Vector3(),P=N.clone(),matrix=new T.Matrix3();
  const C=Math.cos(.108),S=Math.sin(.108);
  wharfParts((id,pose)=>{
    if(!cache.has(id))cache.set(id,structures[id]());
    const {position,normal}=cache.get(id).attributes;
    const light=Buffer.alloc(2*position.count,255);
    matrix.getNormalMatrix(pose);
    for(let i=0;i<position.count;i++){
      P.fromBufferAttribute(position,i).applyMatrix4(pose);
      const [x,y,z]=pierLocal(P.x,P.y,P.z);
      if(z>6.03||y>7.917||y<1.79)continue;
      N.fromBufferAttribute(normal,i).applyNormalMatrix(matrix);
      const ox=x+.073*(S*N.x-C*N.z),oy=y+.073*N.y,oz=z+.073*(C*N.x+S*N.z);
      const base=floor(x/4.13);
      for(let j=base;j<=base+1;j++){
        if(abs(j)>3)continue;
        const a=j*4.13-x,b=7.381-y,c=3.32-z,len=sqrt(a*a+b*b+c*c);
        let t=.107,cone=1;
        for(let step=0;step<10&&t<=len-.332;step++){
          const f=t/len,d=clearance(ox+a*f,oy+b*f,oz+c*f);
          const vis=hermite((d-.013)/(.05+t*.087));
          cone=min(cone,1-(1-vis)*hermite((len-t-.332)/.452));
          if(cone<.004)break;
          t+=max(.044,d*.861);
        }
        // Even/odd is continuous across a span: the disappearing slot
        // has already faded to zero before it changes lamp identity.
        light[2*i+(j&1)]=round(255*(.24+.76*cone));
      }
    }
    parts.push(light);
  });
  return Buffer.concat(parts);
}
