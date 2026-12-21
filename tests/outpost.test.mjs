import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {kit} from '../src/scene/kit.mjs';
import {outpost,outpostMaterials,counter} from '../src/scene/outpost.mjs';
import {plates} from '../src/scene/outpost-signs.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {validFooting,Walker} from '../src/engine/navigation.mjs';
import {coplanar} from '../tools/overlap.mjs';

const additions=kit(),base=kit();
outpost(additions);
structure(base);railway(base);fittings(base);
const bounds=({g,m})=>new Box3().setFromBufferAttribute(g.attributes.position).applyMatrix4(m);
const extents=additions.parts.map(bounds);
const supports=base.parts.filter(part=>{
  const b=bounds(part);
  return b.min.z< -17&&b.max.z> -50.05;
});
test('platform furnishings share existing draw materials, stay inside the station and fit the geometry budget',()=>{
  const used=new Set();
  let triangles=0;
  for(const [id,{g,m,kind}] of additions.parts.entries()){
    const bb=extents[id];
    assert.ok(bb.min.z>=-50.00002&&bb.max.z<=-17);
    assert.ok(m.elements.every(Number.isFinite));
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(outpostMaterials[kind],kind);
    used.add(kind);
    triangles+=(g.index?.count??g.attributes.position.count)/3;
  }
  assert.equal(used.size,Object.keys(outpostMaterials).length);
  assert.ok(triangles<=28000,triangles+' triangles');
  for(const b of additions.blocks)assert.ok(b.x+b.w/2< -2.15);
});
test('station additions neither overlap a same-facing surface nor hang free of their supports',()=>{
  const contacts=coplanar([...additions.parts,...supports],.000001);
  assert.deepEqual(contacts.filter(c=>c.ids[0]<additions.parts.length),[]);
  // Every assembly has a chain of touching bounds to the permanent structure.
  const boxes=supports.map(bounds);
  const remaining=new Set(extents.keys());
  for(const index of remaining){
    const linked=new Set([index]);let fixed=false;
    for(const i of linked){
      remaining.delete(i);
      const b=extents[i].clone().expandByScalar(.0025);
      if(boxes.some(bb=>b.intersectsBox(bb)))fixed=true;
      for(const j of remaining)if(b.intersectsBox(extents[j]))linked.add(j);
    }
    assert.ok(fixed,'unsupported '+additions.parts[index].kind+' '+index);
  }
});
test('the front walkway, the way down and the shelter notebook remain accessible',()=>{
  const blocks=[...base.blocks,...additions.blocks];
  const walker=new Walker(blocks);
  walker.place({p:[-.35,1.63,-16.82],look:[-.35,1.63,-20]});
  walker.walk(0,-30.55);
  assert.ok(Math.abs(walker.z+47.37)<.001);
  walker.walk(2.84,0);
  assert.ok(Math.abs(walker.x-2.49)<.001);
  walker.walk(-2.84,0);
  walker.walk(0,47.37-counter.s);
  walker.walk(-2.03,0);
  assert.ok(Math.abs(walker.x+2.38)<.001);
  assert.ok(validFooting(walker.x,walker.z,0,blocks));
  walker.walk(-1.62,0);
  assert.ok(walker.x> -2.93&&walker.x< -2.8);
  const {x,y,s}=counter;
  const top=new Vector3(x,y,-s);
  const pad=new Box3(new Vector3(x-.192,y+.00001,-s-.336),new Vector3(x+.192,y+.18,-s+.336));
  assert.ok(extents.some((b,i)=>additions.parts[i].kind==='outWood'&&b.distanceToPoint(top)<1e-6&&Math.abs(b.max.y-y)<1e-6));
  assert.ok(extents.every(b=>!b.intersectsBox(pad)));
});
test('the bilingual signs and clock share one isolated mask atlas, without overprinting each other',()=>{
  const occupied=[];
  for(const [id,[x,y,w,h]] of Object.entries(plates)){
    assert.ok(x>0&&y>0&&x+w<2048&&y+h<1024,id);
    for(const [a,b,c,d] of occupied)assert.ok(x>c||x+w<a||y>d||y+h<b,id);
    occupied.push([x,y,x+w,y+h]);
  }
  const tags=new Set(['outInk','outPrint','outPaper','outSafety','outVermilion']);
  const printed=additions.parts.filter(({kind,g})=>tags.has(kind)&&g.attributes.surfaceUV);
  const used=new Set();
  for(const {g} of printed){
    const uv=g.attributes.surfaceUV,labels=new Set();
    for(let j=0;j<uv.count;j++){
      const x=uv.getX(j),y=uv.getY(j);
      if(x===-1&&y===-1)continue;
      const panel=Object.entries(plates).find(([, [a,b,w,h]])=>
        x*2048>=a&&x*2048<=a+w&&(1-y)*1024>=b&&(1-y)*1024<=b+h);
      assert.ok(panel,'outside atlas panels '+x+','+y);
      labels.add(panel[0]);used.add(panel[0]);
    }
    assert.equal(labels.size,1,'a surface cannot interpolate between unrelated labels');
  }
  assert.deepEqual(used,new Set(Object.keys(plates)));
});
