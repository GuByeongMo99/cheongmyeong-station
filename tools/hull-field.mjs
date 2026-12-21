// A small unsigned distance field in vessel space. Only the fixed
// structure casts. The movable helm, needles, grip and hull receive.
// A separable squared-distance transform keeps the bake linear in voxels.
import {launchParts,pierParts,marine} from '../src/scene/patrol.mjs';
import {wharfLight} from './craft/wharf-light.mjs';
import {deckLight} from './craft/deck-light.mjs';
import {shipParts,fittings} from '../src/equipment/launch-gear.mjs';
import {wharfParts,wharfSupplies,equipmentModels} from '../src/equipment/works.mjs';
import {landing} from '../src/scene/skyline-dock.mjs';
import {district} from '../src/scene/skyline-mesh.mjs';
import {pierLocal} from '../src/scene/pier-plan.mjs';

export function distances(data,w,h,d){
  const n=Math.max(w,h,d),f=new Float32Array(n),at=new Int32Array(n),edge=new Float32Array(n+1);
  function run(i,step,count){
    // Lower envelope of parabolas with their origins at the grid points.
    let k=-1;
    for(let x=0;x<count;x++){
      const q=f[x]=data[i+x*step];
      if(q>1e7)continue;
      let p=-Infinity;
      while(k>=0){
        const y=at[k];
        p=.5*((q-f[y])/(x-y)+x+y);
        if(p>edge[k])break;
        k--;
      }
      at[++k]=x;edge[k]=k?p:-Infinity;
    }
    if(k<0)return;
    edge[k+1]=Infinity;k=0;
    for(let x=0;x<count;x++){
      while(edge[k+1]<x)k++;
      const y=at[k];data[i+x*step]=f[y]+(x-y)**2;
    }
  }
  for(let i=0;i<h*d;i++)run(i*w,1,w);
  for(let z=0;z<d;z++)for(let x=0;x<w;x++)run(w*h*z+x,w,h);
  for(let i=0;i<w*h;i++)run(i,w*h,d);
}
export function hullField(){
  const width=320,height=144,depth=144,unit=.02;
  const low=[-3.06,-.324,-1.44],grid={width,height,depth,unit,low};
  const [{geometry}]=launchParts(false);
  const shell=[geometry];
  shipParts((id,pose)=>shell.push(fittings[id](true).applyMatrix4(pose)));
  return fieldFor(grid,shell,null,.5);
}

export function pierField(){
  const model=district();
  landing(model,{leaves(){}},false);
  const regions=pierParts(false,false);
  const shells=[];
  const cast=(id,world)=>{
    const mesh=equipmentModels[id](true);
    mesh.applyMatrix4(world);shells.push(mesh);
  };
  wharfParts(cast);wharfSupplies(cast);
  const grid={width:512,height:108,depth:152,unit:.068,low:[-17.408,1.688,-3.477]};
  const all=[...model.result().geometry,regions[1],regions[3],...shells];
  const space=fieldFor(grid,all,pierLocal,1.25);
  return {...space,lights:deckLight(all,new Set(shells)),visibility:wharfLight(space)};
}

function fieldFor(grid,meshes,toLocal,reach){
  const {width,height,depth,unit,low}=grid;
  const field=new Float32Array(width*height*depth).fill(1e9);
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  for(const g of meshes){
    const {position:p,pigment}=g.attributes,index=g.index.array;
    const get=i=>{
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const pt=toLocal?toLocal(x,y,z):[x,y,z];
      return pt.map((a,j)=>(a-low[j])/unit-.5);
    };
    for(let k=0;k<index.length;k+=3){
      const kind=pigment&&Math.round(pigment.getW(index[k])*255);
      if(kind===marine.DIAL||kind===marine.SIDE||kind===marine.STAMP||kind===marine.MAIL)continue;
      const a=get(index[k]),b=get(index[k+1]),c=get(index[k+2]);
      const steps=Math.ceil(Math.max(length(a,c),length(b,c))*2.68);
      for(let j=0;j<=steps;j++){
        const t=j/steps;
        const x=a[0]*(1-t)+c[0]*t,y=a[1]*(1-t)+c[1]*t,z=a[2]*(1-t)+c[2]*t;
        const m=Math.max(1,Math.ceil(length(a,b)*2.68*(1-t)));
        const dx=(b[0]-a[0])*(1-t)/m,dy=(b[1]-a[1])*(1-t)/m,dz=(b[2]-a[2])*(1-t)/m;
        for(let h=0;h<=m;h++){
          const xx=x+dx*h,yy=y+dy*h,zz=z+dz*h;
          const X=Math.round(xx),Y=Math.round(yy),Z=Math.round(zz);
          if(X<0||Y<0||Z<0||X>=width||Y>=height||Z>=depth)continue;
          const i=(Z*height+Y)*width+X;
          field[i]=Math.min(field[i],(xx-X)**2+(yy-Y)**2+(zz-Z)**2);
        }
      }
    }
  }
  distances(field,width,height,depth);
  const bytes=new Uint8Array(field.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.min(255,Math.round(Math.sqrt(field[i])*unit*255/reach));
  return {bytes,grid};
}
