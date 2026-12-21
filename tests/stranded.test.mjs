import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {kit} from '../src/scene/kit.mjs';
import {stranded} from '../src/scene/stranded.mjs';
import {surfaces} from '../src/scene/daylight.mjs';
import {coplanar} from '../tools/overlap.mjs';

const k=kit();
stranded(k);
const material=new T.MeshBasicMaterial();
const meshes=k.parts.map(({g,m,kind})=>{
  const mesh=new T.Mesh(g,material);
  mesh.name=kind;
  mesh.matrixWorld.copy(m);
  return mesh;
});
function cast(x,y,s,dir){
  const ray=new T.Raycaster(new T.Vector3(x,y,-s),new T.Vector3(...dir));
  return ray.intersectObjects(meshes,false)[0];
}
const fromFront=(x,y)=>cast(x,y,-1,[0,0,-1]);
const fromSide=(s,y)=>cast(2.1,y,s,[-1,0,0]);

test('car parts fit the bore envelope and use registered finite geometry',()=>{
  const box=new T.Box3();
  let triangles=0;
  for(const {kind,g,m,shade} of k.parts){
    assert.ok(kind.startsWith('car')&&Object.hasOwn(surfaces,kind),kind);
    assert.ok(Number.isFinite(shade)&&shade>0);
    assert.ok(m.determinant()>0);
    const {position,normal}=g.attributes;
    const v=new T.Vector3();
    triangles+=(g.index?.count||position.count)/3;
    for(let i=0;i<position.count;i++){
      box.expandByPoint(v.fromBufferAttribute(position,i).applyMatrix4(m));
      assert.ok(Math.abs(v.fromBufferAttribute(normal,i).lengthSq()-1)<.0001);
    }
  }
  assert.ok(box.min.x>=-1.57&&box.max.x<=1.57);
  assert.ok(box.min.y>=-.05&&box.max.y<=3.74);
  assert.ok(Math.abs(box.min.z+13.5)<.001&&box.max.z<.61);
  assert.ok(triangles<=48000);
  assert.equal(k.blocks.length,0);
});

test('the pressed skins are closed, outward-facing and have no duplicate visible faces',()=>{
  assert.deepEqual(coplanar(k.parts,1e-7),[]);
  for(const {g,kind} of k.parts){
    if(g.type!=='ExtrudeGeometry')continue;
    const p=g.attributes.position;
    const vertices=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
    const keys=vertices.map(v=>v.toArray().join(','));
    const edges=new Map(),cross=new T.Vector3();
    let volume=0;
    for(let i=0;i<p.count;i+=3){
      volume+=vertices[i].dot(cross.crossVectors(vertices[i+1],vertices[i+2]))/6;
      for(let j=0;j<3;j++){
        const a=keys[i+j],b=keys[i+(j+1)%3];
        const id=a<b?a+' '+b:b+' '+a;
        const edge=edges.get(id)||{n:0,winding:0};
        edge.n++;edge.winding+=a<b?1:-1;
        edges.set(id,edge);
      }
    }
    assert.ok(volume>0,kind);
    assert.ok([...edges.values()].every(e=>e.n===2&&e.winding===0),kind);
  }
});

test('sight lines through the windscreen reach the cab and the saloon',()=>{
  assert.equal(fromFront(-.951,2.373).object.name,'carGlass');
  const driver=fromFront(.557,2.341);
  assert.equal(driver.object.name,'carSeat');
  assert.ok(driver.point.z< -1.3);
  const passage=fromFront(-.511,2.392);
  assert.ok(passage.point.z< -10);
  assert.equal(fromFront(-.975,1.412).object.name,'carLamp');
  const damaged=fromFront(.975,1.412);
  assert.equal(damaged.object.name,'carFrame');
  assert.ok(damaged.point.z<-.04);
});

test('the broken side panes and jammed sliding doorway are open in the mesh',()=>{
  for(const [s,y] of [[.613,2.186],[2.84,1.716],[2.84,2.241],[4.38,2.279]]){
    const hit=fromSide(s,y);
    assert.ok(hit.point.x< -1.28,'unexpected obstruction at '+[s,y]);
  }
  const leaf=fromSide(3.32,1.353);
  assert.equal(leaf.object.name,'carBody');
  assert.ok(leaf.point.x>1.2&&leaf.point.x<1.33);
  assert.ok(fromSide(7.59,1.33).point.x>1.39);
});
