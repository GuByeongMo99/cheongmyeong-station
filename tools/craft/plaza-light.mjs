import {Matrix4,Vector3} from 'three';
import {QUAY as Q} from '../../src/scene/quay-plan.mjs';
import {SUN} from '../../src/scene/daylight.mjs';
import {terraceObjects} from '../../src/game/terrace.mjs';
import {equipmentModels} from '../../src/equipment/works.mjs';

// A stationary solar depth map for the new hardware. Project the very same
// leaves and the *visible* workshop models, after the low-fidelity proxies
// used for secondary bounces have been removed. No additional render pass.
export const plazaGrid={x:-35.75,z:-24.75,width:1664,height:2048,density:80,floor:3.75,quant:2048,plane:Q.rise};
export function plazaLight(source,stride,canopy){
  const {x,z,width,height,density,floor,quant,plane}=plazaGrid;
  const [dx,dy,dz]=SUN,sx=-dx/dy,sz=-dz/dy;
  const data=new Uint16Array(width*height);
  function triangle(ax,ay,az,bx,by,bz,cx,cy,cz){
    if(Math.min(ax,bx,cx)>-14.9||Math.max(ay,by,cy)<floor)return;
    ax=(ax+sx*(ay-plane)-x)*density-.5;az=(az+sz*(ay-plane)-z)*density-.5;
    bx=(bx+sx*(by-plane)-x)*density-.5;bz=(bz+sz*(by-plane)-z)*density-.5;
    cx=(cx+sx*(cy-plane)-x)*density-.5;cz=(cz+sz*(cy-plane)-z)*density-.5;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
    const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),z1=Math.min(height-1,Math.floor(Math.max(az,bz,cz)));
    if(x1<x0||z1<z0)return;
    const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-vx*uz;
    if(Math.abs(det)<1e-7)return;
    const du=vz/det,dv=-uz/det,dyu=by-ay,dyv=cy-ay;
    for(let j=z0;j<=z1;j++){
      let u=(x0-ax)*du-(j-az)*vx/det,v=(x0-ax)*dv+(j-az)*ux/det;
      for(let i=x0;i<=x1;i++,u+=du,v+=dv){
        if(u<-.000001||v<-.000001||u+v>1.000001)continue;
        const offset=j*width+i,h=Math.round((ay+dyu*u+dyv*v-floor)*quant);
        if(h>65535)throw Error('Plaza solar range');
        if(h>data[offset])data[offset]=h;
      }
    }
  }
  for(let i=0;i<source.length;i+=stride*3){
    const j=i+stride,k=j+stride;
    triangle(source[i],source[i+1],source[i+2],source[j],source[j+1],source[j+2],source[k],source[k+1],source[k+2]);
  }
  for(let i=0;i<canopy.length;i+=12)
    triangle(canopy[i],canopy[i+1],canopy[i+2],canopy[i+3],canopy[i+4],canopy[i+5],canopy[i+6],canopy[i+7],canopy[i+8]);
  const cache=new Map(),a=new Vector3(),b=new Vector3(),c=new Vector3();
  function add(id,matrix){
    if(!cache.has(id))cache.set(id,equipmentModels[id]());
    const g=cache.get(id),src=g.attributes.position,index=g.index?.array;
    for(let i=0;i<(index?.length??src.count);i+=3){
      a.fromBufferAttribute(src,index?index[i]:i).applyMatrix4(matrix);
      b.fromBufferAttribute(src,index?index[i+1]:i+1).applyMatrix4(matrix);
      c.fromBufferAttribute(src,index?index[i+2]:i+2).applyMatrix4(matrix);
      triangle(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    }
  }
  terraceObjects({add});
  add('station',new Matrix4().makeRotationY(Math.PI*.5).setPosition(...Q.radio));
  if(!data.some(n=>n>20000))throw Error('Missing plaza canopy');
  return {grid:plazaGrid,bytes:new Uint8Array(data.buffer)};
}
