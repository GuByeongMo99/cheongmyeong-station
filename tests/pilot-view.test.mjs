import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {pilotBake,coveredFaces} from '../tools/craft/helm.mjs';
import {helmEye} from '../src/scene/launch-plan.mjs';
import {fromSeat,seatView} from '../src/equipment/seated.mjs';
import {fittings} from '../src/equipment/launch-gear.mjs';
import {packLevels} from '../src/equipment/packing.mjs';
import {continuousPaint} from '../src/equipment/opaque.mjs';

test('a fully covered face is omitted only if the entire padded region is hidden',()=>{
  const sample=gap=>{
    const g=new T.BufferGeometry();
    // Two adjacent strips in front of the same screw. The smallest
    // central gap is still wide enough for a ray to reach its centre.
    const p=[],idx=[];
    for(const [left,right] of [[-.5,-gap],[gap,.5]]){
      const n=p.length/3;
      p.push(left,-.5,1,right,-.5,1,left,.5,1,right,.5,1);
      idx.push(n,n+2,n+1,n+2,n+1,n+3);
    }
    p.push(-.012,-.01,0,.012,-.01,0,0,.008,0);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex([...idx,8,9,10]);
    g.computeBoundingBox();
    return coveredFaces(g,new T.Vector3(0,0,2));
  };
  assert.deepEqual([...sample(0)],[1,1,1,1,0]);
  for(const gap of [.0001,.005,.13])assert.deepEqual([...sample(gap)],[1,1,1,1,1]);
});
test('the pilot index only removes whole occluded faces, never reorders or modifies vertices',()=>{
  const masks=pilotBake(fittings),models=Object.keys(masks);
  assert.ok(models.includes('consoleDesk'));
  for(const id of models){
    const g=fittings[id]();packLevels([g]);
    const {kept,count}=masks[id],view=fromSeat(g,masks[id]);
    assert.ok(kept<count&&kept>0);
    assert.equal(g.index.count/3,count);
    assert.equal(view.index.count/3,kept);
    assert.equal(view.attributes.position,g.attributes.position);
    assert.equal(view.boundingBox,g.boundingBox);
    const a=g.index.array,b=view.index.array;
    let j=0;
    for(let i=0;i<a.length;i+=3)if(a[i]===b[j]&&a[i+1]===b[j+1]&&a[i+2]===b[j+2])j+=3;
    assert.equal(j,b.length,id);
    assert.throws(()=>fromSeat(g,{...masks[id],count:count-1}));
  }
  const id='consoleDesk',full=fittings[id]();
  packLevels([full]);
  const seat={mesh:new T.Mesh(full),id,row:[full]},choose=seatView([seat],masks);
  const ship=new T.Matrix4().makeRotationFromEuler(new T.Euler(.027,1.91,.13,'YZX')).setPosition(-263,2.011,-82.75);
  const inverse=ship.clone().invert();
  const c=new T.PerspectiveCamera();
  c.position.fromArray(helmEye).applyMatrix4(ship);
  choose(c,inverse,4);assert.equal(seat.mesh.geometry,full);
  c.position.x+=.02;
  choose(c,inverse,0);assert.equal(seat.mesh.geometry,full);
  c.position.x-=.02;
  choose(c,inverse,0);assert.notEqual(seat.mesh.geometry,full);
  assert.equal(seat.mesh.geometry.index.count,3*masks[id].kept);
  assert.equal(full.index.count,3*masks[id].count);
});
test('punched panels, moving dials and cut-out ink stay on the complete finish',()=>{
  const g=fittings.outboard();
  assert.equal(continuousPaint(g),true);
  for(const tag of [11,18,39]){
    g.attributes.alloy.setW(0,tag);assert.equal(continuousPaint(g),false);
  }
  g.attributes.alloy.setW(0,1);g.attributes.stamp.setY(0,3);
  assert.equal(continuousPaint(g),false);
  g.attributes.alloy.setW(0,25);
  assert.equal(continuousPaint(g),true);
})
