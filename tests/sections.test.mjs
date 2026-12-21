import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {stationSections,seesBore} from '../src/engine/sections.mjs';

test('the mirror eye below the bore sill retains geometry beyond the portal without opening the main view',()=>{
  const opening=new T.Box3(new T.Vector3(.076,-1.41,-50.52),new T.Vector3(4.982,3.874,-49.82));
  const c=new T.PerspectiveCamera(36,1.78,.03,114);
  c.position.set(2.007,-2.696,-49.809);
  const intersects=(target,reflected)=>{
    c.lookAt(...target);c.updateMatrixWorld();
    return seesBore(new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)),
      opening,c.position,reflected);
  };
  assert.equal(intersects([2.934,-2.41,-60.3],false),false);
  assert.equal(intersects([2.934,-2.41,-60.3],true),true);
  assert.equal(intersects([2.934,-2.41,-60.3],false),false);
  assert.equal(opening.min.y,-1.41);
  c.position.z=-45.65;
  assert.equal(intersects([2.934,-2.41,0],true),false);
  c.position.set(2.007,.409,-49.809);
  assert.equal(intersects([2.934,.116,-60.3],false),true);
});

test('view, torch and mirror share every original vertex; no triangle vanishes across section boundaries',()=>{
  const geometry=new T.BufferGeometry();
  const positions=[],labels=[];
  for(const [z,len,kind] of [[8,2,1],[6.05,1.5,2],[-1,36,3],[-62,1,5],[-58,10,4],
    [-62.08,.14,5],[-64,11,2],[-6,42,1],[-57,2,5]]){
    positions.push(-3,0,z,2,0,z-len,.1,4,z-.22);
    labels.push(kind,kind,kind);
  }
  const p=new T.Float32BufferAttribute(positions,3);
  geometry.setAttribute('position',p);
  geometry.setAttribute('surfaceID',new T.Float32BufferAttribute(labels,1));
  const solid=new T.MeshBasicMaterial(),water=new T.MeshBasicMaterial({transparent:true});
  const sections=stationSections(geometry,5,solid,water).children;
  assert.equal(sections.filter(m=>m.material===water).length,1);
  assert.ok(sections.length>3&&sections.length<9);
  const seen=new Set();
  for(const part of sections){
    const g=part.geometry,{start,count}=g.drawRange;
    assert.equal(g.attributes.position,p);
    assert.equal(g.index,sections[0].geometry.index);
    assert.ok(count>0&&count%3===0);
    for(let j=start;j<start+count;j++){
      const i=g.index.getX(j);
      assert.equal(i%3,j%3);
      assert.equal(part.material,labels[i]===5?water:solid);
      assert.ok(!seen.has(i));
      seen.add(i);
      const v=new T.Vector3().fromBufferAttribute(p,i);
      assert.ok(g.boundingBox.containsPoint(v));
      assert.ok(g.boundingSphere.center.distanceTo(v)<=g.boundingSphere.radius+1e-6);
    }
  }
  assert.equal(seen.size,p.count);
});
