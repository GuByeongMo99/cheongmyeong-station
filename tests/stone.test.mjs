import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {roadbedContact} from '../src/scene/roadbed-contact.mjs';
import {flock} from '../src/scene/instances.mjs';

function corners(geom,t){
  const p=geom.attributes.position,uv=geom.attributes.uv,points=[];
  for(let i=0;i<geom.index.count;i++){
    const j=geom.index.getX(i);
    const q=new T.Vector3().fromBufferAttribute(p,j),x=uv.getX(j);
    if(x>4)q.lerp(new T.Vector3(Math.floor(x/4096)/2048-1,(x%4096)/2048-1,uv.getY(j)),t);
    points.push(q);
  }
  return points;
}
function verify(points){
  const data=new Set(),faces=[];
  const key=v=>v.toArray().join('/');
  for(let i=0;i<points.length;i+=3){
    const tri=points.slice(i,i+3);
    if(new Set(tri.map(key)).size<3)continue;
    const [a,b,c]=tri;
    const area=new T.Triangle(a,b,c).getArea();
    assert.ok(area>1.e-9,'sliver');
    faces.push(tri.map(key).toSorted().join(':'));
    for(let j=0;j<3;j++){
      const u=key(tri[j]),v=key(tri[(j+1)%3]);
      if(data.delete(v+' '+u))continue;
      assert.ok(!data.has(u+' '+v),'reversed winding');
      data.add(u+' '+v);
    }
  }
  assert.equal(data.size,0);
  return faces.sort();
}
for(const type of ['GRAVEL','BALLAST'])test(type+' chips stay watertight during morph and exactly collapse to the seeded survey hull',()=>{
  const batch=flock();
  batch.item(type,0,0,0,.155,.107,.19,[.1,.13,.14]);
  const set=batch.upload(new T.MeshBasicMaterial(),false);
  const cam=new T.PerspectiveCamera(49.5,1,.042,125);
  const m=set.root.children[0],{cutGeometry:cut,normalGeometry:base}=m.userData;
  assert.equal(verify(corners(cut,1)).length,52);
  verify(corners(cut,.51));verify(corners(cut,.29));
  assert.deepEqual(verify(corners(cut,0)),verify(corners(base,0)));
  m.computeBoundingBox();
  for(const p of corners(cut,1))assert.ok(base.boundingBox.clone().expandByScalar(.0005).containsPoint(p));
  cam.position.z=1.7;set.cull(cam,true);assert.equal(m.geometry,cut);
  set.cull(cam,true,false,true);assert.equal(m.geometry,base);
  cam.position.z=4;set.cull(cam,true);assert.equal(m.geometry,base);
  cam.zoom=2;set.cull(cam,true);assert.equal(m.geometry,cut);
  assert.equal(set.cells,1);assert.equal(m.count,1);
});
test('stone contact follows the long axis and bleeds both ways across each atlas seam',()=>{
  const batch=flock(),size=576,field=new Uint8Array(size*size*4);
  for(const s of [4.5,19,33.5]){
    batch.item('BALLAST',3,-1.304,s,.234,.113,.071,[.1,.13,.14]);
    batch.item('BALLAST',1.68,-1.301,s,.234,.113,.071,[.1,.13,.14],0,Math.PI*.5,0);
  }
  roadbedContact(batch,size,field);
  function tap(x,s,slot){
    const j=Math.floor((s+10-14.5*slot+.35)*size/15.2);
    const i=Math.floor((x-.08)*size/5.28);
    assert.ok(j>=0&&j<size);
    return field[(j*size+i)*4+slot];
  }
  for(let i=0;i<3;i++){
    const s=4.5+14.5*i;
    for(const slot of [i,i+1]){
      assert.ok(tap(3,s,slot)<75);
      assert.ok(tap(3.08,s,slot)<190);
      assert.equal(tap(3,s+.08,slot),255);
      assert.equal(tap(1.76,s,slot),255);
      assert.ok(tap(1.68,s+.08,slot)<190);
      assert.equal(tap(1.1,s,slot),255);
    }
  }
});
