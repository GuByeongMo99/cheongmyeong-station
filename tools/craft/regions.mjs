import {Vector3} from 'three';
import assert from 'node:assert/strict';
import {crossingDetail} from '../../src/scene/crossing-detail.mjs';
import {crossingModel} from '../../src/scene/crossing-model.mjs';
import {watersideModel} from '../../src/scene/waterside.mjs';
import {skylineData} from '../../src/scene/skyline-city.mjs';

function inspect(name,parts){
  let size=0,length=0,maxVertex=0,zero=0,broken=0,smallest=Infinity;
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const g of parts){
    const {position:p,normal:n}=g.attributes;
    size+=g.index.array.byteLength;
    length+=g.index.count/3;
    maxVertex=Math.max(maxVertex,p.count);
    assert.ok(g.index.array instanceof Uint16Array,g.name);
    for(const attr of Object.values(g.attributes)){
      size+=attr.array.byteLength;
      assert.ok(attr.array.every(Number.isFinite),g.name+' non-finite '+attr.itemSize);
      assert.equal(attr.count,p.count,g.name);
    }
    for(let j=0;n&&j<n.count;j++){
      const d=a.fromBufferAttribute(n,j).length();
      if(!(d>.989&&d<1.011))if(!broken++)console.log(g.name,'invalid normal',j,d);
    }
    for(let i=0;i<g.index.count;i+=3){
      a.fromBufferAttribute(p,g.index.getX(i));
      b.fromBufferAttribute(p,g.index.getX(i+1));
      c.fromBufferAttribute(p,g.index.getX(i+2));
      const size=b.sub(a).cross(c.sub(a)).lengthSq();
      if(!(size>1e-18)&&!zero++)console.log(g.name,'collapsed',i/3,a.toArray());
      smallest=Math.min(smallest,size);
    }
  }
  console.log(name,parts.length,length,maxVertex,Math.round(size/1024)+' KiB',zero,broken,Math.sqrt(smallest)*.5);
  if(zero+broken)process.exitCode=1;
}
for(const small of [false,true]){
  inspect('fittings '+small,crossingDetail(small));
  if(!process.argv.includes('--all'))continue;
  inspect('bridge '+small,crossingModel(small));
  inspect('banks '+small,watersideModel(small));
  inspect('town '+small,skylineData(small).geometry);
}
