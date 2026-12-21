import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Raycaster,MeshBasicMaterial,DoubleSide,Mesh} from 'three';
import {kit} from '../src/scene/kit.mjs';
import {bore} from '../src/scene/bore.mjs';
import {point,local,carLocal,BORE,BORE_STOPS,xyz} from '../src/scene/bore-plan.mjs';
import {tunnelRoute,tunnelWalk} from '../tools/tunnel-route.mjs';
import {coplanar} from '../tools/overlap.mjs';
import {Walker,validFooting} from '../src/engine/navigation.mjs';
import {TRACK_DRIPS,trackWater} from '../src/scene/ground.mjs';
import {footfall} from '../src/engine/audio.mjs';

const k=kit();bore(k);
const opaque=new MeshBasicMaterial({side:DoubleSide});
const meshes=k.parts.map(({g,m,kind},id)=>{
  const item=new Mesh(g,opaque);item.name=kind;item.userData.id=id;item.matrixWorld.copy(m);
  g.computeBoundingBox();return item;
});
const solid=meshes.filter(m=>!['leaf','branch','flood'].includes(m.name));
const cast=new Raycaster();
function ray(start,end,objects=solid){
  const dir=end.clone().sub(start);
  cast.ray.origin.copy(start);cast.near=1e-5;cast.far=dir.length();cast.ray.direction.copy(dir.normalize());
  return cast.intersectObjects(objects,false)[0];
}
test('true arc, both tangents and gauge are shared by the lining, rails and walker',()=>{
  for(let j=0;j<=315;j++){
    const d=49.8+.1*j;
    for(const u of [-2.2,-.7175,0,.7175,2.2]){
      const [along,offset]=local(...point(d,u));
      assert.ok(Math.hypot(along-d,offset-u)<1e-9);
    }
    const [x,s]=point(d,-.7175),[y,t]=point(d,.7175);
    assert.ok(Math.abs(Math.hypot(x-y,s-t)-1.435)<1e-9);
  }
  assert.ok(point(66)[0]<0);
  assert.deepEqual(carLocal(...point(BORE.nose,BORE.offset)),[0,0]);
});
test('no equally oriented coplanar triangles over the entire extension',()=>{
  assert.deepEqual(coplanar(k.parts),[]);
});
test('an actual body has clearance on the right up to the slipped passenger door',()=>{
  const w=new Walker(k.blocks);w.place(BORE_STOPS[0]);
  for(let j=1;j<tunnelRoute.length;j++){
    const [x0,s0]=tunnelRoute[j-1],[x,s]=tunnelRoute[j];
    w.walk(x-w.x,-s-w.z);
    assert.ok(Math.hypot(w.x-x,w.z+s)<.001);
    for(const h of [.37,1.09,1.67])for(const shift of [-.18,0,.18]){
      const dist=Math.hypot(x-x0,s-s0),u=shift*(s-s0)/dist,v=shift*(x-x0)/dist;
      const hit=ray(new Vector3(x0+u,BORE.bed+h,-s0+v),new Vector3(x+u,BORE.bed+h,-s+v));
      assert.ok(!hit,'segment '+j+', height '+h+', offset '+shift+' hit '+hit?.object.name+' at '+hit?.point.toArray());
    }
  }
  for(const [d,u] of [[65.7,0],[64.86,-.38],[67.2,.8],[70.1,1.77],[62.9,-1.68],[54.37,-1.923],[58.65,1.81]]){
    const [x,s]=point(d,u);
    assert.equal(validFooting(x,-s,BORE.bed,k.blocks),false,'obstruction '+[d,u]);
  }
});
test('solid obstructions at shin, crouch and eye height are outside the walkable area',()=>{
  const heights=[.31,.67,1.01,1.3,1.63,1.788].map(h=>h+BORE.bed);
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const m of solid){
    if(['boreBed','boreLiner'].includes(m.name))continue;
    const {geometry:g,matrixWorld:world}=m;
    const p=g.getAttribute('position'),ids=g.index?.array;
    const pts=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(world));
    for(let i=0;i<(ids?.length||p.count);i+=3){
      const tri=[0,1,2].map(j=>pts[ids?ids[i+j]:i+j]);
      const lo=Math.min(tri[0].y,tri[1].y,tri[2].y),hi=Math.max(tri[0].y,tri[1].y,tri[2].y);
      if(hi<heights[0]||lo>heights.at(-1))continue;
      for(const h of heights){
        if(lo>h||hi<h)continue;
        let hits=0;
        for(let e=0;e<3;e++){
          const p=tri[e],q=tri[(e+1)%3];
          if((p.y<=h)!==(q.y<=h))(hits++?b:a).lerpVectors(p,q,(h-p.y)/(q.y-p.y));
        }
        if(hits!==2)continue;
        const n=Math.max(1,Math.ceil(a.distanceTo(b)/.08));
        for(let j=0;j<=n;j++){
          c.lerpVectors(a,b,j/n);
          if(c.z> -50.03||c.z< -70.3)continue;
          if(validFooting(c.x,c.z,BORE.bed,k.blocks))assert.fail('walkable '+m.name+' at '+c.toArray());
        }
      }
    }
  }
});
test('film inputs stay below walking speed and cross both banks without teleporting',()=>{
  const w=new Walker(k.blocks),take=tunnelWalk();
  w.place(take.start);
  let wet=0,dry=0;
  for(const {input:[f,g,yaw,pitch,low],target:[x,s]} of take.frames){
    assert.ok(Math.hypot(f,g)<=1);
    w.yaw=yaw;w.pitch=pitch;
    const prevY=w.eyeY;
    w.update(1/take.fps,f,g,false,low,1,(x,y,z)=>{if(trackWater(x,z)>.08)wet++;else dry++});
    assert.ok(Math.abs(w.eyeY-prevY)<.05,'abrupt change in camera height');
    assert.ok(Math.hypot(w.x-x,w.z+s)<.15&&w.floor===BORE.bed);
  }
  assert.ok(wet>4&&dry>6);
});
test('dry gravel and the flooded section respond to walking independently',()=>{
  const hit={age:.01,power:.94,side:1};
  for(const [d,u,wet] of [[53,.28,false],[55.13,.021,false],[56.93,-.43,true],[60.36,.08,true],[63.2,.81,true],[64.46,1.51,false],[66.7,1.793,false]]){
    const p=xyz(d,u,BORE.bed);
    const a=footfall(...p,hit,true,1),b=footfall(...p,hit,false,1);
    assert.equal(a.surface,'track');assert.equal(a.water>.5,wet);assert.equal(b.water,0);
  }
  const water=meshes.filter(m=>m.name==='flood');
  for(const [x,z,y,interval,,power,h] of TRACK_DRIPS){
    assert.ok(Math.sqrt(2*(y-h)/9.81)<interval&&power>0);
    const impact=ray(new Vector3(x,y,z),new Vector3(x,-1.33,z),water);
    assert.ok(impact&&Math.abs(impact.point.y-h)<1e-6);
    assert.ok(trackWater(x,z)>.77);
    const obstacle=ray(new Vector3(x,y-.01,z),new Vector3(x,h+.016,z));
    assert.ok(!obstacle,'falling water hit '+obstacle?.object.name+' before the pool at '+obstacle?.point.toArray());
  }
});
test('sky enters through the two real openings while adjacent intact segments block it',()=>{
  const vault=meshes.filter(m=>m.name==='boreLiner');
  for(const [d,u,open] of [[51.51,-.74,false],[54.12,-1.04,true],[57.811,.03,false],[62.26,-.69,true],[67.4,.76,false]]){
    const start=new Vector3(...xyz(d,u,1.57)),end=start.clone();end.y=7;
    assert.equal(!ray(start,end,vault),open,'ceiling at '+d);
  }
});
