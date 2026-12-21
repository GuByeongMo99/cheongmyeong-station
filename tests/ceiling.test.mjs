import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {kit} from '../src/scene/kit.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {lampFrame,lampCoordinates,fitting} from '../src/scene/fixture-plan.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {rear} from '../src/scene/breach.mjs';
import {ceilingSteel} from '../src/scene/reinforcement.mjs';
import {pocketSteel} from '../src/scene/roof.mjs';
import {EYE,P,UP,STOPS,LIGHT_ROW} from '../src/scene/plan.mjs';
import {floorAt,validFooting,Walker} from '../src/engine/navigation.mjs';
import {coplanar} from '../tools/overlap.mjs';
import {lamps as lampWalk} from '../tools/lamps-route.mjs';
import {overhead} from '../tools/ceiling-route.mjs';

const world=kit();
structure(world);railway(world);fittings(world);
const parts=world.parts;
const shell=parts.slice(0,3);
const hardware=['enamel','trim','reflector','opal','socket','wire'];
function meshes(list,side=T.FrontSide){
  const mat=new T.MeshBasicMaterial({side});
  return list.map(({g,kind,m})=>{
    const mesh=new T.Mesh(g,mat);
    mesh.matrixWorld.copy(m);
    mesh.name=kind;
    return mesh;
  });
}
function up(scene,x,y,s){
  const ray=new T.Raycaster(new T.Vector3(x,y,-s),new T.Vector3(0,1,0));
  return ray.intersectObjects(scene,false);
}

test('no overlapping front faces in the stairwell or between fixture parts',()=>{
  const samePlane=coplanar(parts.filter(p=>!['joint','wetMark','tactile'].includes(p.kind)),.000002);
  assert.deepEqual(samePlane.filter(({a,b,range:[,y,z]})=>
    (y[1]>.015&&z[0]<-UP.near+.24&&z[1]>-UP.far-.26)||
    (hardware.includes(a)&&hardware.includes(b))),[]);
});

test('one continuous underside from the stair entrance to the upper landing',()=>{
  const roof=meshes(parts.filter(p=>p.kind==='ceiling'));
  // The daylight hole extends to s=12.22 over the first few steps. Include
  // the full width of the former overlap, including both sides of the seam.
  for(const s of [10.875,11.2,11.865,12.32,12.59,13.923,14.91,15.15]){
    for(let j=0;j<80;j++){
      const x=-4.918-.1*j;
      if(s<=12.22&&x> -6.23)continue;
      const hits=up(roof,x,EYE+floorAt(x,-s),s);
      assert.equal(hits.length,1,'ceiling coverage at '+[x,s]);
      const t=T.MathUtils.clamp((rear-x)/(rear-UP.top),0,1);
      assert.ok(Math.abs(hits[0].point.y-T.MathUtils.lerp(P.roof,8.06,t))<1e-5);
    }
  }
});

test('the concrete slab, exposed edges and recess form one closed, consistently wound shell',()=>{
  assert.deepEqual(shell.map(p=>p.kind),['ceiling','spall','spall']);
  const edges=new Map();
  for(const {g} of shell){
    const v=g.attributes.position;
    const point=i=>[v.getX(i),v.getY(i),v.getZ(i)].join(',');
    for(let i=0;i<v.count;i+=3){
      for(let j=0;j<3;j++){
        const a=point(i+j),b=point(i+(j+1)%3);
        assert.notEqual(a,b);
        const key=a<b?a+' '+b:b+' '+a;
        const edge=edges.get(key)||{n:0,balance:0};
        edge.n++;
        edge.balance+=a<b?1:-1;
        edges.set(key,edge);
      }
    }
  }
  const failures=[...edges].filter(([,e])=>e.n!==2||e.balance!==0);
  assert.equal(failures.length,0,JSON.stringify(failures.slice(0,6)));
});

test('broken surfaces do not fold across one another',()=>{
  const triangles=[];
  for(const {g} of shell.slice(1)){
    const v=g.attributes.position;
    for(let i=0;i<v.count;i+=3){
      const pts=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(v,i+j));
      assert.ok(new T.Triangle(...pts).getArea()>1e-7);
      triangles.push({pts,box:new T.Box3().setFromPoints(pts)});
    }
  }
  const ray=new T.Ray(),hit=new T.Vector3();
  for(const a of triangles)for(const b of triangles){
    if(a===b||!a.box.intersectsBox(b.box))continue;
    for(let i=0;i<3;i++){
      const x=a.pts[i],y=a.pts[(i+1)%3];
      ray.set(x,y.clone().sub(x).normalize());
      if(!ray.intersectTriangle(...b.pts,false,hit))continue;
      if(x.distanceTo(hit)<1e-5||y.distanceTo(hit)<1e-5||x.distanceTo(hit)>x.distanceTo(y))continue;
      assert.ok(b.pts.some(v=>v.distanceTo(hit)<1e-5),'unexpected intersection at '+hit.toArray());
    }
  }
});

test('exposed bars are rooted inside real concrete, with the shallow recess closed above them',()=>{
  const concrete=meshes(shell,T.DoubleSide);
  const inside=pt=>up(concrete,...pt).length%2===1;
  assert.equal(ceilingSteel.length,19);
  for(const [,,nodes] of ceilingSteel){
    assert.ok(inside(nodes[0]),'loose start at '+nodes[0]);
    assert.ok(!inside(nodes.at(-1)),'hidden tip at '+nodes.at(-1));
  }
  for(const nodes of pocketSteel){
    assert.ok(inside(nodes[0])&&inside(nodes.at(-1)));
    for(const point of nodes.slice(1,-1)){
      const hits=up(concrete,...point);
      assert.equal(hits.length,2);
      assert.ok(Math.abs(hits[0].point.y-P.roof-.14)<1e-5);
      assert.ok(Math.abs(hits[1].point.y-P.roof-.54)<1e-5);
    }
  }
});

test('rolled ribs and fractured tips keep outward-facing triangles',()=>{
  const bars=parts.filter(p=>p.kind==='rebar').slice(0,pocketSteel.length+ceilingSteel.length);
  assert.equal(bars.length,pocketSteel.length+ceilingSteel.length);
  let rolled=0;
  for(const {g} of bars){
    const {position,normal,surfaceUV}=g.attributes;
    const ix=g.index.array;
    if(surfaceUV.getY(0)>=2){
      rolled++;
      assert.ok(position.count>4000);
    }
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
    for(let i=0;i<ix.length;i+=3){
      a.fromBufferAttribute(position,ix[i]);
      b.fromBufferAttribute(position,ix[i+1]);
      c.fromBufferAttribute(position,ix[i+2]);
      n.fromBufferAttribute(normal,ix[i]);
      const face=b.sub(a).cross(c.sub(a)).normalize();
      assert.ok(face.dot(n)>.1,'folded metal face at '+a.toArray());
    }
  }
  assert.equal(rolled,2);
});

const lamps=meshes(parts.filter(p=>hardware.includes(p.kind)));
function fromLamp(bay,point,direction,far=1.5){
  const m=lampFrame(bay);
  const start=new T.Vector3(...point).applyMatrix4(m);
  const axis=new T.Vector3(...direction).transformDirection(m);
  const ray=new T.Raycaster(start,axis,0,far);
  return ray.intersectObjects(lamps,false);
}

test('all ten fittings have open ends and exposed glass, with three empty positions',()=>{
  assert.equal(parts.filter(p=>p.kind==='opal').length,17);
  const {centres,radius}=fitting;
  const inv=lampCoordinates();
  for(let bay=-1;bay<=8;bay++){
    const single=bay===2||bay===5||bay===8;
    const local=inv[bay+1];
    for(const side of [-1,0,1]){
      const tube=side!==0&&!(side<0&&single);
      // Sample 0.3 mm off the cylinder seam, inside a triangle.
      const [hit]=fromLamp(bay,[side*centres+.0003,-1,.002],[0,1,0]);
      assert.equal(hit.object.name,tube?'opal':'reflector');
      const y=hit.point.applyMatrix4(local).y;
      assert.ok(Math.abs(y-(tube?-radius:side===0?.1005:.094))<.002,'bay '+bay);
    }
    for(const dir of [-1,1]){
      for(const z of [-.45,.001,.45]){
        // A fascia hanging over the tubes would be the first side hit.
        const [hit]=fromLamp(bay,[dir*.4,.0003,z],[-dir,0,0]);
        assert.equal(hit.object.name,'opal');
        const x=hit.point.applyMatrix4(local).x;
        assert.ok(Math.abs(x-((single?1:dir)*centres+dir*radius))<.0008);
      }
      const through=fromLamp(bay,[0,.019,.7*dir],[0,0,-dir]);
      assert.equal(through.length,0,'blocked centre of the yoke');
      const [end]=fromLamp(bay,[centres,.019,.7*dir],[0,0,-dir]);
      assert.equal(end.object.name,'socket');
    }
  }
});
test('roses, suspension rods and junctions meet the roof or the underside of a beam',()=>{
  const roof=meshes(parts.filter(p=>p.kind==='beam'||p.kind==='ceiling'));
  const {x,first,pitch}=LIGHT_ROW;
  for(let bay=-1;bay<=8;bay++){
    const s=first+pitch*bay;
    for(const dir of [-1,1]){
      const z=s+dir*fitting.hanger;
      const [mount]=up(lamps,x+.029,5.05,z);
      assert.equal(mount.object.name,'trim');
      assert.ok(Math.abs(mount.point.y-P.roof+.04)<.001);
      const [roofHit]=up(roof,x,4.5,z);
      assert.ok(Math.abs(roofHit.point.y-P.roof)<1e-6);
      const a=new T.Vector3(0,fitting.top+.023,-dir*fitting.hanger).applyMatrix4(lampFrame(bay));
      const b=new T.Vector3(x,P.roof-.069,-z);
      const mid=a.lerp(b,.5);
      const ray=new T.Raycaster(mid.clone().add(new T.Vector3(.10,0,0)),new T.Vector3(-1,0,0),0,.2);
      const [rod]=ray.intersectObjects(lamps,false);
      assert.equal(rod.object.name,'trim');
      assert.ok(Math.abs(rod.distance-.0911)<.001);
    }
    const px=x-.384,at=s-.855;
    const [base]=up(roof,px,4.5,at);
    const [box]=up(lamps,px+.029,4.5,at);
    assert.equal(box.object.name,'enamel');
    assert.ok(Math.abs(base.point.y-box.point.y-.068)<1e-5);
  }
});

test('the bent sheet, rolled edges, casing and sockets are closed outward-facing solids',()=>{
  let checked=0;
  for(const {g,kind} of parts){
    if(!hardware.includes(kind)||g.type!=='BufferGeometry'||kind==='wire')continue;
    const vertices=g.attributes.position,indices=g.index.array,edges=new Map();
    const points=Array.from({length:vertices.count},(_,i)=>new T.Vector3().fromBufferAttribute(vertices,i));
    const keys=points.map(p=>p.toArray().join(','));
    let volume=0;
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=[0,1,2].map(j=>points[indices[i+j]]);
      volume+=a.dot(new T.Vector3().crossVectors(b,c))/6;
      for(let j=0;j<3;j++){
        const x=keys[indices[i+j]],y=keys[indices[i+(j+1)%3]];
        const key=x<y?x+' '+y:y+' '+x;
        const edge=edges.get(key)||[0,0];
        edge[0]++;edge[1]+=x<y?1:-1;
        edges.set(key,edge);
      }
    }
    assert.ok(volume>1e-9,'inverted '+kind);
    assert.ok([...edges.values()].every(([count,balance])=>count===2&&balance===0),'open '+kind);
    checked++;
  }
  assert.equal(checked,68);
});

test('the inspection walk passes under both fittings and steps onto the stair without clipping',()=>{
  const {frames,fps}=lampWalk(),walker=new Walker(world.blocks);
  assert.equal(frames.length,22*fps);
  let zoom=1;
  const near=new Set();
  for(const {input,target,zoom:z} of frames){
    const [fw,side,yaw,pitch,low]=input;
    walker.yaw=yaw;walker.pitch=pitch;
    walker.update(1/fps,fw,side,false,low,1);
    const {x,z:depth,floor}=walker;
    assert.ok(validFooting(x,depth,floor,world.blocks));
    assert.ok(Math.hypot(x-target[0],depth+target[1])<.14);
    assert.ok(z>=1&&z<2.5&&Math.abs(zoom-z)<.016);
    zoom=z;
    for(const i of [1,2]){
      const distance=Math.hypot(x-LIGHT_ROW.x,depth+LIGHT_ROW.first+i*LIGHT_ROW.pitch);
      if(distance<1.35)near.add(i);
    }
  }
  assert.equal(near.size,2);
  assert.ok(walker.floor>1.2&&walker.floor<1.3);
});

test('the filmed walk reaches all three inspection positions without clipping or teleportation',()=>{
  const {frames,fps}=overhead(),walker=new Walker(world.blocks);
  const stops=new Map([[6.04,9],[18.07,8],[22.3,10]].map(([t,j])=>[Math.round(t*fps),STOPS[j]]));
  assert.equal(frames.length,825);
  for(const [i,{input,target}] of frames.entries()){
    const [fw,side,yaw,pitch,low]=input;
    walker.yaw=yaw;walker.pitch=pitch;
    walker.update(1/fps,fw,side,false,low,1);
    const {x,z,floor}=walker;
    assert.ok(validFooting(x,z,floor,world.blocks));
    assert.ok(Math.hypot(x-target[0],z+target[1])<.14,'blocked at frame '+i);
    if(stops.has(i)){
      const {p,name}=stops.get(i);
      assert.ok(Math.hypot(x-p[0],z-p[2])<.1,name);
    }
  }
});
