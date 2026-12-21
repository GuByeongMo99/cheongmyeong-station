import * as T from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hiddenByGate} from '../src/engine/sections.mjs';
import {opaqueFaces} from '../src/equipment/opaque.mjs';
import {stableMirror,mirrorCamera,waterScissor,scissorFrustum} from '../src/engine/reflections.mjs';
import {BORE,xyz} from '../src/scene/bore-plan.mjs';
import {orderWater} from '../src/scene/instances.mjs';
import {seeded} from '../src/scene/kit.mjs';
import {tightMesh,stationBatch} from '../src/equipment/station-batch.mjs';

test('gate clips only wholly separated rooms, leaving rays through the doorway and its mirrored sill',()=>{
  const rnd=seeded(385883),eye=new T.Vector3(),point=eye.clone(),pass=eye.clone(),box=new T.Box3(),sz=eye.clone();
  for(let i=0;i<3800;i++){
    const mirror=i%4===0,dir=i%2?1:-1;
    eye.set(-15.766+dir*(1+rnd()*16),-2+rnd()*14,-5-rnd()*17);
    pass.set(-15.766,mirror?-3+rnd()*10:4.31+rnd()*3.21,-10.79-rnd()*4.41);
    point.copy(pass).sub(eye).multiplyScalar(1+5*rnd()).add(eye);
    sz.set(.8*rnd(),.4*rnd(),rnd());
    box.setFromCenterAndSize(point,sz);
    assert.equal(hiddenByGate(eye,box,1,mirror),false);
    if(dir>0&&box.max.x<-16.101)assert.equal(hiddenByGate(eye,box,0,mirror),true);
  }
  eye.set(-4,1.63,-9);
  box.set(new T.Vector3(-17,.5,-20),new T.Vector3(-15.3,8,-8));
  assert.equal(hiddenByGate(eye,box,0),false);
});

test('reflected water region keeps the projected point and extending ray at all lenses',()=>{
  const r=seeded(46351),eye=new T.PerspectiveCamera(51,1.8,.03,117),cam=eye.clone();
  const vp=new T.Matrix4(),small=new T.Matrix4(),frustum=new T.Frustum();
  const at=new T.Vector3(),hit=at.clone(),rect=new T.Vector4(),bounds=new T.Box3();
  let cases=0;
  for(let i=0;i<1800;i++){
    const pool=i%3!==0,y=pool?BORE.water:.002;
    const w=[800,447,1640,1987][i%4],h=[792,713,908][i%3];
    const zoom=[1,1.75,2.6,4][i%4];
    eye.zoom=zoom;eye.aspect=w/h;eye.updateProjectionMatrix();
    at.set(...(pool?xyz(55.12+r()*9.1,r()*4.14-2.07,y):[-6.04+r()*6,y,7-r()*28]));
    eye.position.copy(at).add(new T.Vector3(3.49*r()-1.73,r()*4.17+.41,(i%2?-1:1)*(1.5+15*r())));
    eye.lookAt(at);
    eye.rotateZ(r()*.7-.38);eye.rotateX((r()-.5)*.49/zoom);eye.rotateY((r()-.5)*.226/zoom);
    eye.updateMatrixWorld();
    mirrorCamera(eye,cam,y);vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    bounds.setFromCenterAndSize(at,new T.Vector3(3.483,.08,1.174));
    waterScissor([bounds],pool,cam,vp,w,h,rect);
    assert.ok(rect.x>=0&&rect.y>=0&&rect.z>0&&rect.w>0&&rect.x+rect.z<=w&&rect.y+rect.w<=h);
    if(rect.w<h||rect.z<w)cases++;
    scissorFrustum(rect,w,h,vp,small);
    frustum.setFromProjectionMatrix(small);
    hit.copy(at).sub(cam.position).multiplyScalar(1.7).add(cam.position);
    assert.equal(frustum.containsPoint(at),true);
    assert.equal(frustum.containsPoint(hit),true);
  }
  assert.ok(cases>780);
});

test('submerged cut is exact for both mesh resolutions, retaining every transform and tint',()=>{
  const g=new T.IcosahedronGeometry(.61),q=new T.OctahedronGeometry(.8);
  const mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial(),71);
  const rand=seeded(6118),m=new T.Matrix4(),v=new T.Vector3(),expected=new Map();
  for(let i=0;i<mesh.count;i++){
    m.makeRotationY(i).multiply(new T.Matrix4().makeRotationX(8*rand()));
    m.scale(new T.Vector3(.122,.037,.191)).setPosition(i,BORE.water+.374*rand()-.304,0);
    mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color().setRGB(i/129,.28,.78));
    let cap=-Infinity;
    for(const geo of [g,q]){
      const p=geo.attributes.position;
      for(let j=0;j<p.count;j++)cap=Math.max(cap,v.fromBufferAttribute(p,j).applyMatrix4(m).y);
    }
    expected.set(i,cap>=BORE.water-.001);
  }
  const kept=orderWater(mesh,g,q);
  assert.ok(kept>5&&kept<64);
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const id=m.elements[12];
    assert.equal(expected.get(id),i<kept);
    assert.ok(Math.abs(mesh.instanceColor.getX(i)*129-id)<.00001);
    expected.delete(id);
  }
  assert.equal(expected.size,0);
});

test('multi-draw staging is bit-exact and the normal fallback needs no extension',()=>{
  const g=new T.BoxGeometry(2,3,4);
  g.setAttribute('coat',new T.Float16BufferAttribute(Uint16Array.from({length:4*g.attributes.position.count},(_,i)=>T.DataUtils.toHalfFloat(.09131*(i-7))),4));
  g.setIndex(new T.Uint16BufferAttribute([22,14,17,14,10,17,14,22,17],1));
  const packed=tightMesh(g);
  assert.equal(packed.attributes.position.count,4);
  for(const [name,a] of Object.entries(g.attributes))for(let i=0;i<g.index.count;i++){
    const x=g.index.getX(i)*a.itemSize,y=packed.index.getX(i)*a.itemSize;
    for(let j=0;j<a.itemSize;j++)assert.equal(a.array[x+j],packed.attributes[name].array[y+j]);
  }
  const parent=new T.Group(),entries=[];
  const scene={list:entries},device={extensions:{has:()=>false}};
  stationBatch(scene,parent,device,[]);assert.equal(scene.batch,undefined);
  for(let j=0;j<4;j++){
    const m=new T.Mesh(g,new T.ShaderMaterial());parent.add(m);
    entries.push({id:'test',row:[g,g,g,g],mesh:m,levels:new Int8Array([j,j])});
  }
  const batch=stationBatch(scene,parent,{extensions:{has:()=>true}},[]);
  const hidden=[];scene.batch(0,hidden);
  assert.equal(hidden.length,3);
  assert.equal(batch.getVisibleAt(0),false);
  assert.equal(batch.getGeometryIdAt(2),1);
  assert.ok(batch.geometry.attributes.coat.isFloat16BufferAttribute);
  assert.equal(batch.geometry.attributes.coat.array[0],g.attributes.coat.array[22*4]);
});

test('multi-draw separates grille coverage and clips a submerged rail only for the indirect eye',()=>{
  const parent=new T.Group(),list=[];
  const g=new T.BoxGeometry(1,1,1);
  const material=new T.ShaderMaterial({uniforms:{waterY:{value:2}}});
  const solid=new T.ShaderMaterial({defines:{SEALED_PARTS:1},uniforms:material.uniforms});
  for(const [id,floor,opaque]of [['grille',2.1,false],['rail',1.9,true],['clock',2.2,true]]){
    const mesh=new T.Mesh(g,opaque?solid:material);
    parent.add(mesh);
    list.push({id,row:[g,g,g,g],levels:[2,2],mesh,material,solid:opaque?solid:null,box:{min:{y:floor}}});
  }
  const gear={list};
  stationBatch(gear,parent,{extensions:{has:()=>true}},[]);
  const [ink,plain]=parent.children.filter(p=>p.isBatchedMesh);
  for(const [pass,level,expected]of [[0,2,1],[1,2,undefined],[1,1,1],[0,2,1]]){
    material.uniforms.waterY.value=level;
    const hidden=[];gear.batch(pass,hidden);
    assert.equal(ink.material.defines.SEALED_PARTS,undefined);
    assert.equal(plain.material.defines.SEALED_PARTS,expected);
    assert.equal(hidden.length,3);
    hidden.forEach(mesh=>mesh.visible=true);
  }
});
test('an opaque depth seed cannot seal punched steel, lifted ink, the tuning needle or a seat vent',()=>{
  const source=new T.BufferGeometry(),p=[],a=[],s=[],f=[];
  for(const [id,item] of [[11,0],[39,0],[18,0],[5,1],[21,103],[37,0],[11,0]]){
    for(const [x,y] of [[0,0],[1,0],[0,1]]){
      f.push(f.length);p.push(x,y,.71);a.push(0,0,0,id);s.push(.5,item);
    }
  }
  source.setAttribute('position',new T.Float32BufferAttribute(p,3));
  source.setAttribute('alloy',new T.Float16BufferAttribute(Uint16Array.from(a,T.DataUtils.toHalfFloat),4));
  source.setAttribute('stamp',new T.Float16BufferAttribute(Uint16Array.from(s,T.DataUtils.toHalfFloat),2));
  source.setIndex(f);
  assert.deepEqual(opaqueFaces(source),[12,13,14,15,16,17]);
  assert.deepEqual(opaqueFaces(source,.51),[]);
});

test('small steps can reproject a wet surface but a turn, inspection lens and nearby low ray refresh the mirror',()=>{
  const c=new T.PerspectiveCamera(61,1,.04,125);
  const eye=new T.Vector3(2,.41,-47),aim=c.quaternion.clone();
  c.position.copy(eye);c.position.x+=.032;
  const test=()=>stableMirror(c,eye,aim,BORE.water,true,true);
  assert.ok(test());
  c.rotation.y=.034;assert.ok(!test());c.rotation.y=-.004;
  c.zoom=4;assert.ok(!test());c.zoom=1.5;assert.ok(!test());c.zoom=1;
  c.rotation.x=-.4;c.updateMatrixWorld();assert.ok(!test());
  c.rotation.x=0;c.updateMatrixWorld();assert.ok(test());
  c.position.x+=.072;assert.ok(!test());
  eye.y=BORE.water+.722;c.position.copy(eye);c.position.z-=.025;assert.ok(!test());
});
