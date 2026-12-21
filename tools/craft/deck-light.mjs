// Orthographic contact and area light projections, in the actual dock grid.
// R = ambient transmission. G = summed irradiance of seven caged pendants.
// Runtime floor pixels need one filtered lookup instead of two 3-D marches.
import {pierLocal} from '../../src/scene/pier-plan.mjs';
const {abs,min,max,sqrt,hypot,floor,ceil}=Math;
export const deckGrid={width:2048,height:512};
const {width:W,height:H}=deckGrid;
const A=16.8,B=-3.4,scale=W/(2*A),s=1/scale;
function filter(f,r){
  // Equal physical width in both directions.
  const buf=new Float32Array(f.length);
  const pass=(src,dst,width,height,sx,sy)=>{
    const weight=1/(1+2*r);
    for(let j=0;j<height;j++){
      const off=j*sy;
      let sum=0;
      for(let i=-r;i<=r;i++)sum+=src[off+sx*max(0,i)];
      for(let i=0;i<width;i++){
        dst[off+sx*i]=sum*weight;
        sum+=src[off+sx*min(width-1,i+r+1)]-src[off+sx*max(0,i-r)];
      }
    }
  };
  pass(f,buf,W,H,1,W);pass(buf,f,H,W,W,1);return f;
}
function raster(data,x,y,b,c,d,e,strength=1){
  const start=max(0,ceil(min(x,b,d))),stop=min(W-1,floor(max(x,b,d)));
  const lo=max(0,ceil(min(y,c,e))),hi=min(H-1,floor(max(y,c,e)));
  if(lo>hi||start>stop)return;
  b-=x;c-=y;d-=x;e-=y;
  const area=b*e-c*d;
  if(abs(area)<1e-6)return;
  b/=area;c/=-area;d/=-area;e/=area;
  for(let j=lo;j<=hi;j++){
    let u=(start-x)*e+(j-y)*d,v=(start-x)*c+(j-y)*b;
    for(let i=start,m=j*W+i;i<=stop;i++,m++,u+=e,v+=c){
      if(u>=0&&v>=0&&u+v<=1)data[m]=max(data[m],strength);
    }
  }
}
const sat=x=>max(0,min(1,x));
function hermite(x){const f=sat(x);return f*f*(3.-2.*f)}
export function deckLight(geometry,fixtures=new Set()){
  const a=new Float32Array(W*H),b=a.slice(),lamp=a.slice(),spread=a.slice();
  const shadows=Array.from({length:7},()=>a.slice());
  const elevation=7.381,centre=3.32,floorY=4.283,gap=elevation-floorY;
  for(const g of geometry){
    // A 23 mm drum hoop is below the edge of the plank walkway. Only
    // exclude the deck skin itself. Its neighbours rest on concrete at
    // 4.27 m, so the base cap and lower ring both need to contribute.
    const aboveFloor=fixtures.has(g)?4.269:4.299;
    const p=g.attributes.position,ix=g.index.array;
    const points=Array.from({length:p.count},(_,i)=>{
      const [x,h,y]=pierLocal(p.getX(i),p.getY(i),p.getZ(i));
      const t=gap/(elevation-min(7.,h));
      return {x,h,y,t,u:(x+A)*scale-.5,v:(y-B)*scale-.5,
        k:(centre+(y-centre)*t-B)*scale-.5,d:(A+x*t)*scale-.5};
    });
    for(let j=0;j<ix.length;j+=3){
      const P=points[ix[j]],Q=points[ix[j+1]],R=points[ix[j+2]];
      const lo=min(P.h,Q.h,R.h),hi=max(P.h,Q.h,R.h);
      if(hi<aboveFloor||lo>6.913||min(P.y,Q.y,R.y)>5.06||max(P.y,Q.y,R.y)<-3.5)continue;
      if(lo<4.433)raster(a,P.u,P.v,Q.u,Q.v,R.u,R.v,1-.48*sat((lo-4.293)/.14));
      if(lo<5.42)raster(b,P.u,P.v,Q.u,Q.v,R.u,R.v,1-.67*sat((lo-4.29)/1.127));
      if(hi<4.314||lo<3.44)continue;
      const first=max(-3,ceil((min(P.x,Q.x,R.x)-4.131)/4.13));
      const last=min(3,floor((max(P.x,Q.x,R.x)+4.131)/4.13));
      for(let i=first;i<=last;i++){
        const u=i*4.13*scale;
        raster(shadows[i+3],P.d+u*(1-P.t),P.k,Q.d+u*(1-Q.t),Q.k,R.d+u*(1-R.t),R.k);
      }
    }
  }
  // A grazing sample straddles the outline at this resolution. Extend
  // contact by one texel before the penumbra, never the floor itself.
  const ridge=a.slice();
  for(let j=W+1;j<ridge.length-W-1;j++){
    ridge[j]=max(a[j],.93*max(a[j-1],a[j+1],a[j+W],a[j-W]));
  }
  const tight=filter(ridge,1);
  spread.set(a);filter(spread,5);filter(spread,4);
  filter(b,11);filter(b,8);
  for(let i=-3;i<=3;i++){
    const map=shadows[i+3];
    const hard=filter(map.slice(),2);filter(map,7);filter(map,4);
    const x0=i*4.13;
    for(let x=max(0,floor((A+x0-4.13)*scale));x<min(W,ceil((A+x0+4.13)*scale));x++){
      const dx=abs((x+.5)*s-A-x0);
      const taper=1-hermite((dx-3.32)/.81);
      for(let y=0,j=x;y<H;y++,j+=W){
        const dz=(y+.5)*s+B-centre,l2=gap*gap+dx*dx+dz*dz;
        const level=taper*4.643*(.12+.88*gap/sqrt(l2))/(.689+l2);
        lamp[j]+=level*(1.-.233*hard[j]-.557*map[j]);
      }
    }
  }
  const raw=Buffer.alloc(W*H*2);
  for(let j=0;j<lamp.length;j++){
    raw[2*j]=Math.round(255*sat(.984-.597*tight[j]-.392*spread[j]-.344*b[j]));
    raw[2*j+1]=Math.round(255*sat(lamp[j]*(1-.736*tight[j])));
  }
  return {bytes:raw,grid:deckGrid};
}
