import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {indexVertices,clipCells,behindPortal} from '../src/engine/sections.mjs';
import {solidDepth} from '../src/engine/occlusion.mjs';
import {waterReceivers,mirrorCamera,mirrorRows} from '../src/engine/reflections.mjs';
import {facets} from '../src/scene/facets.mjs';
import {seeded} from '../src/scene/kit.mjs';
import {distances,hullField} from '../tools/hull-field.mjs';
import {bounceMask} from '../src/engine/bounce-mask.mjs';
import {xyz,BORE} from '../src/scene/bore-plan.mjs';

test('render indices preserve every bit of the baked attributes, including seams',()=>{
  const mesh=new T.BufferGeometry();
  const v=[4,5,6,0,.2,-.3,15,16,.72,4];
  const seam=[...v];seam[8]=.71;
  const normal=[...v];normal[3]=-.1;
  const rows=[v,seam,normal,seam,normal,v,v,normal,seam];
  const attr=new T.InterleavedBuffer(Float32Array.from(rows.flat()),10);
  for(const [key,n,k] of [['position',3,0],['normal',3,3],['address',4,6]])
    mesh.setAttribute(key,new T.InterleavedBufferAttribute(attr,n,k));
  const {attributes,indices}=indexVertices(mesh);
  assert.deepEqual(Array.from(indices),[0,1,2,1,2,0,0,2,1]);
  assert.equal(attributes.normal.count,3);
  for(const [key,original] of Object.entries(mesh.attributes)){
    const copy=attributes[key];
    assert.equal(original.itemSize,copy.itemSize);
    for(let i=0;i<indices.length;i++){
      for(let j=0;j<original.itemSize;j++)assert.equal(copy.getComponent(indices[i],j),original.getComponent(i,j));
    }
  }
});

test('16 indirect light locations and their texture derivative neighbours remain shaded',()=>{
  for(const side of [512,1024]){
    const mask=bounceMask(side),size=side/8;
    assert.equal(mask.length,size*size);
    assert.ok(mask.filter(n=>n>0).length<.04*mask.length);
    for(let i=0;i<16;i++){
      const t=Math.fround((i+.4)*.0625),theta=Math.fround(2.39996323*i),r=Math.sqrt(t)*.468;
      const x=Math.floor((.5+Math.cos(theta)*r)*side),y=Math.floor((.5+Math.sin(theta)*r)*side);
      for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
        assert.equal(mask[Math.floor((y+dy)/8)*size+Math.floor((x+dx)/8)],255);
      }
    }
  }
});

const defs={PLATFORM:1,TACTILE:2,FLOOD:3,WETMARK:4,JOINT:5,BENCH:6,CARSTEEL:7};
function sample(){
  const g=new T.BufferGeometry();
  const pos=[],ids=[];
  for(const id of Object.values(defs)){
    pos.push(-3,0,-2,0,0,-2,0,0,-17);ids.push(id,id,id);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('surfaceID',new T.Float32BufferAttribute(ids,1));
  return g;
}
test('depth seed never fills windows, perforations, cut strips or compact omissions',()=>{
  const mesh=solidDepth(sample(),defs,{passID:{value:0},waterY:{value:0}});
  assert.equal(mesh.material.colorWrite,false);
  assert.equal(mesh.geometry.getAttribute('position').count,6);
  mesh.userData.quality(true);
  assert.equal(mesh.geometry.drawRange.count,3);
  mesh.userData.quality(false);
  assert.equal(mesh.geometry.drawRange.count,Infinity);
});
test('a visible piece of either water level cannot be culled, even with a narrow lens',()=>{
  const visible=waterReceivers(sample(),defs);
  const eye=new T.PerspectiveCamera(41,1.77,.042,125);
  function sees(p,aim,tunnel){
    eye.position.set(...p);eye.lookAt(...aim);eye.updateMatrixWorld();
    return visible(eye,tunnel);
  }
  for(const zoom of [1,1.5,4]){
    eye.zoom=zoom;eye.updateProjectionMatrix();
    assert.equal(sees([0,1.6,0],[-2,0,-12],false),true);
    assert.equal(sees([0,1.6,0],[-2,6,-1],false),false);
    for(const d of [55.2,56,59.2,63.84,64.38])for(const u of [-2.16,-.7,0,1.3,2.16]){
      const at=xyz(d,u,BORE.water);
      assert.equal(sees(xyz(51.54,.17,.37),at,true),true);
      assert.equal(sees(xyz(67.92,1.48,.35),at,true),true);
    }
    assert.equal(sees(xyz(68,1.2,.3),xyz(72,1.2,.3),true),false);
  }
});
test('culling is scoped per camera, including submerged instances and already hidden objects',()=>{
  const scene=new T.Scene(),group=new T.Group(),items=new T.Group();
  const uniforms={passID:{value:1},waterY:{value:0}};
  const geo=new T.BoxGeometry(.5,.5,.5);geo.computeBoundingBox();
  const m=new T.Mesh(geo);m.visible=false;group.add(m);
  const low=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),1);
  low.setMatrixAt(0,new T.Matrix4().makeTranslation(0,-1,-6));items.add(low);
  scene.add(group,items);
  const eye=new T.PerspectiveCamera(55,1,.1,100);eye.updateMatrixWorld();
  clipCells(scene,group,items,uniforms);
  const pass=expected=>{
    scene.onBeforeRender(null,scene,eye);
    assert.equal(low.visible,expected);assert.equal(m.visible,false);
    scene.onAfterRender();assert.equal(low.visible,true);assert.equal(m.visible,false);
  };
  pass(false);uniforms.passID.value=0;pass(true);
  eye.lookAt(0,0,3);eye.updateMatrixWorld();pass(false);
});

test('tunnel portal tests cannot drop a box that spans any part of the opening from either side',()=>{
  const next=seeded(483454);
  const a=new T.Vector3(),b=new T.Vector3(),eye=new T.Vector3(),bounds=new T.Box3();
  let out=0,through=0;
  for(let i=0;i<15000;i++){
    const d=i%2?-1:1;
    eye.set(next()*24-15,next()*7-2.4,-50+d*next()*38);
    a.set(next()*21-12,next()*8-3,-50-d*next()*38);
    b.set(a.x+next()*7,a.y+next()*3,a.z+next()*11);
    const cull=behindPortal(eye,bounds.set(a,b));
    if(cull)out++;
    if((d===1?b.z>=-50.52:a.z<=-49.8)||Math.abs(eye.z+50)<.194){
      assert.equal(cull,false);continue;
    }
    // Construct all points on the plane and intersect their projected
    // rectangular hull with the aperture, including reflected low eyes.
    const x=[],y=[];
    for(const z of [a.z,b.z]){
      const t=(-50-eye.z)/(z-eye.z);
      for(const corner of [a,b]){
        x.push((1-t)*eye.x+t*corner.x);
        y.push((1-t)*eye.y+t*corner.y);
      }
    }
    if(Math.max(...x)>=.076&&Math.min(...x)<=4.982&&Math.min(...y)<=3.874){
      through++;assert.equal(cull,false);
    }
  }
  assert.ok(out>2000&&through>2000);
});
test('mirror scissor includes every upward water ray after roll, pitch and zoom',()=>{
  const c=new T.PerspectiveCamera(64,1.77,.04,125),mirror=c.clone(),v=new T.Vector3();
  const next=seeded(133638);
  let cropped=0;
  for(let j=0;j<700;j++){
    const h=[224,439,576,1079][j%4];
    c.aspect=.4+next()*2.239;c.zoom=[1,1.5,4][j%3];c.fov=38+next()*44;
    c.rotation.set(2.952*next()-1.476,next()*6,(next()-.5)*2.31,'YXZ');
    c.position.set(-4,1.624,-33);c.updateMatrixWorld();c.updateProjectionMatrix();
    mirrorCamera(c,mirror,0);
    const rows=mirrorRows(mirror,h);
    if(rows===h)continue;
    cropped++;
    assert.ok(Number.isInteger(rows)&&rows>=2&&rows<=h);
    for(const x of [-1,0,1])for(const y of [2*rows/h-1,1]){
      v.set(x,y,.012).unproject(mirror).sub(mirror.position);
      assert.ok(v.y<1e-10);
    }
  }
  assert.ok(cropped>236);
});
test('re-indexed gravel retains all surface coordinates and the flat normal at every last vertex',()=>{
  const data=new T.BufferGeometry();
  const vertex=[0,0,0,1,0,0,0,1,0, 0,0,0,0,1,0,0,0,1, 0,0,1,0,1,0,0,0,0];
  data.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
  data.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1, 1,0,0,1,0,0,1,0,0, -1,0,0,-1,0,0,-1,0,0],3));
  data.setAttribute('uv',new T.Float32BufferAttribute([.1,.1,1,0,0,1, 0,0,0,1,1,1, 1,1,0,1,0,0],2));
  data.setAttribute('itemType',new T.Float32BufferAttribute(Array(9).fill(3),1));
  const packed=facets(data),ix=packed.index.array;
  assert.ok(new Set(ix).size<ix.length);
  assert.notEqual(ix[0],ix[3]);
  for(let i=0;i<ix.length;i++){
    const j=ix[i];
    for(const key of ['position','uv',...(i%3===2?['normal']:[])]){
      const a=data.attributes[key],b=packed.attributes[key];
      for(let k=0;k<a.itemSize;k++)assert.equal(a.getComponent(i,k),b.getComponent(j,k));
    }
    assert.equal(packed.attributes.itemType.getX(j),-3);
  }
  assert.equal(facets(packed),packed);
  data.attributes.normal.setX(0,1);
  assert.throws(()=>facets(data),/Smooth/);
});
test('vessel distance field agrees with a brute-force 3D transform and encodes solid and open voxels',()=>{
  const rnd=seeded(364323);
  for(const [w,h,d] of [[10,3,19],[1,7,3],[4,17,1],[9,13,8]]){
    const grid=new Float32Array(w*h*d).fill(1e9),seeds=[];
    for(let i=0;i<17;i++){
      const x=Math.floor(rnd()*w),y=Math.floor(rnd()*h),z=Math.floor(rnd()*d);
      const j=(z*h+y)*w+x;
      grid[j]=Math.min(grid[j],rnd()*1.7);
      seeds.push([x,y,z,grid[j]]);
    }
    distances(grid,w,h,d);
    for(let z=0;z<d;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const expected=Math.min(...seeds.map(([a,b,c,f])=>(a-x)**2+(b-y)**2+(c-z)**2+f));
      assert.ok(Math.abs(expected-grid[(z*h+y)*w+x])<.00003);
    }
  }
  const {grid,bytes}=hullField();
  assert.equal(bytes.length,grid.width*grid.height*grid.depth);
  assert.equal(grid.unit,.02);
  assert.ok(bytes.includes(0)&&bytes.includes(255));
});
