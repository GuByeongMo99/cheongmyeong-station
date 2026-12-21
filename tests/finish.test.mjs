import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {kit} from '../src/scene/kit.mjs';
import {brokenSide,rear} from '../src/scene/breach.mjs';
import {P,STOPS} from '../src/scene/plan.mjs';
import {AREA,WATER_Y,DRIPS,waterAt,makeGround} from '../src/scene/ground.mjs';
import {mirrorCamera} from '../src/engine/reflections.mjs';
import {footfall} from '../src/engine/audio.mjs';
import {flock} from '../src/scene/instances.mjs';
import {growth} from '../src/scene/growth.mjs';
import {scatter} from '../src/scene/scatter.mjs';

const near=(a,b,epsilon=.000015)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b);
// Trace the built triangles, not the plan or the control points that made them.
test('the broken wall has a through-opening, with no intact tile plane behind the break',()=>{
  const k=kit();brokenSide(k);
  const ray=new T.Raycaster();
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const objects=k.parts.map(p=>{
    const mesh=new T.Mesh(p.g,material);
    mesh.matrixWorld.copy(p.m);mesh.name=p.kind;
    return mesh;
  });
  function face(s,y){
    ray.set(new T.Vector3(-3,y,-s),new T.Vector3(-1,0,0));
    return ray.intersectObjects(objects,false).map(hit=>[hit.object.name,hit.point.x]);
  }
  const intact=face(6.42,2.21);
  assert.equal(intact[0][0],'wall');near(intact[0][1],P.left);
  const widths=intact.filter(([type])=>type==='aggregate').map(([,x])=>x);
  assert.ok(widths.length===2&&widths[0]-widths[1]>.45);
  for(const [s,y] of [[7.15,4.24],[8.68,3.32],[8.95,2.16],[9.75,2.16]]){
    const hits=face(s,y);
    assert.equal(hits[0][0],'backfill');near(hits[0][1],rear);
    assert.ok(intact[0][1]-hits[0][1]>1.9);
  }
  // A missing piece of tile reveals the setting bed. The bed and concrete
  // stop independently of the surviving tile and of each other.
  assert.equal(face(7.571,2.797)[0][0],'mortar');
  assert.equal(face(8.41,2.16)[0][0],'mortar');
  assert.equal(face(7.67,3.39)[0][0],'aggregate');
  const bars=k.parts.filter(p=>p.kind==='rebar');
  // Each rod is now one continuous swept mesh including bends and two caps.
  assert.equal(bars.length,7);
  assert.ok(bars.every(p=>p.g.attributes.surfaceUV&&p.g.getIndex().count>=84));
  assert.ok(bars.filter(p=>p.g.attributes.position.count>=80).length>=5);
  // The actual inside and outside surfaces cannot both occupy the left seam.
  near(face(4.147,2.24)[0][1],P.left);
  assert.ok(face(4.147,2.24).filter(([,x])=>Math.abs(x-P.left)<.0001).length===1);
});

test('the reflected camera sees the same water intercept even at a steep angle or with head roll',()=>{
  for(const stop of [STOPS[0],STOPS[3],STOPS[6],STOPS[7]]){
    for(const zoom of [1,1.5,4])for(const roll of [0,.083,-.16]){
      const eye=new T.PerspectiveCamera(50,16/9,.042,125);
      eye.position.set(...stop.p);eye.lookAt(...stop.look);eye.rotateZ(roll);
      eye.zoom=zoom;eye.updateProjectionMatrix();eye.updateMatrixWorld();
      const second=mirrorCamera(eye,new T.PerspectiveCamera());
      near(eye.zoom,second.zoom);
      near(eye.position.y+second.position.y,2*WATER_Y);
      const ground=new T.Vector3(-2.18,WATER_Y,-3.86);
      const reflectedHit=second.position.clone().lerp(ground,3.8);
      const a=ground.clone().project(second),b=reflectedHit.clone().project(second);
      near(a.x,b.x);near(a.y,b.y);
      const point=new T.Vector3(-5.13,2.33,-8.41);
      const mirror=point.clone();mirror.y=2*WATER_Y-point.y;
      const right=point.project(second),left=mirror.project(eye);
      near(left.x,-right.x*1.112);near(left.y,right.y*1.112);
    }
  }
});
test('footstep splashes, impacts and the texture agree on water and dry slabs',()=>{
  const g=makeGround(true);
  for(const [x,z,h,period,phase] of DRIPS){
    assert.ok(h>2&&period>phase&&phase>0);
    assert.ok(waterAt(x,z)>.97);
    const u=Math.floor((x-AREA[0])/AREA[2]*g.w),v=Math.floor((-z-AREA[1])/AREA[3]*g.h);
    assert.ok(g.field[4*(u+v*g.w)]>146);
    const fall=wet=>footfall(x,0,z,{side:-1,power:1,age:.008},wet,3);
    near(fall(true).water,1);near(fall(true).time,2.992);near(fall(false).water,0);
  }
  near(waterAt(-.025,-1.27),0);near(waterAt(2.5,-1.25),0);
  near(waterAt(-3.,-39.),0);
});
test('scattered chips, plants and track ballast share instanced geometry with distance culling',()=>{
  const batch=flock(),ground=makeGround(true);
  scatter(batch,ground,false);growth(batch,ground,false);
  const mesh=batch.upload(new T.MeshBasicMaterial(),false);
  assert.ok(mesh.instances>16000&&mesh.cells<240);
  assert.ok(mesh.tally.FERN>400&&mesh.tally.IVY>180&&mesh.tally.BALLAST>4000);
  assert.ok(mesh.tally.DRY>500&&mesh.tally.GRIT>2800);
  const camera=new T.PerspectiveCamera();
  mesh.cull(camera,true);
  assert.ok(mesh.root.children.some(m=>m.visible));
  const matrix=new T.Matrix4();
  for(const group of mesh.root.children){
    assert.equal(group.isInstancedMesh,true);
    for(let i=0;i<group.count;i++){
      group.getMatrixAt(i,matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      assert.ok(matrix.determinant()>0);
    }
  }
  // At the far side of the wreck, only the rear strip of dry leaves
  // can still subtend a pixel at normal magnification.
  camera.position.z=-72;mesh.cull(camera,true);
  const fringe=mesh.root.children.filter(m=>m.visible);
  assert.ok(fringe.length>0&&fringe.every(m=>m.name==='DRY'));
  camera.position.z=-104;mesh.cull(camera,true);
  assert.ok(mesh.root.children.every(m=>!m.visible));
  camera.zoom=4;mesh.cull(camera,true);
  assert.ok(mesh.root.children.some(m=>m.visible&&m.name==='BALLAST'));
  camera.position.z=-240;mesh.cull(camera,true);
  assert.ok(mesh.root.children.every(m=>!m.visible));
  mesh.cull(camera,false);assert.equal(mesh.root.visible,false);
});
test('the light field for leaves and grit is registered to the same wall and two hemispheres',()=>{
  const quality=process.env.STATION_QUALITY||'full';
  const base=quality==='full'?'assets/':'.work/light/'+quality+'/';
  const v=JSON.parse(readFileSync(base+'volume.json')),m=JSON.parse(readFileSync(base+'bake.json'));
  assert.equal(v.hash,m.hash);
  assert.ok(v.boreLow[2]<-1.22&&v.boreLow[1]+v.boreRange[1]>69);
  assert.ok(v.width%2===0);
  const payload=readFileSync(base+'volume.bin');
  assert.equal(payload.length,v.compressed);
  const raw=gunzipSync(payload);
  assert.equal(raw.length,v.width*v.height*v.depth*16);
  const half=new Uint16Array(raw.buffer,raw.byteOffset,raw.length/2);
  assert.ok(half.every(x=>x<=0x4000));
  assert.ok(half.some(x=>x>0));
  assert.ok(!raw.subarray(0,raw.length/2).equals(raw.subarray(raw.length/2)));
  if(quality==='full')assert.ok(v.spp>=512);
});
