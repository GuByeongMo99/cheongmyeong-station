import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Vector3,DataUtils,Triangle} from 'three';
import {lightingInput,profiles} from '../tools/light-input.mjs';
import {stationMesh,stride} from '../tools/station-mesh.mjs';
import {SUN,solarRadius,vents,shaft} from '../src/scene/daylight.mjs';

const name=process.env.STATION_QUALITY||'full';
const profile=profiles[name];
const base=name==='full'?'assets':'.work/light/'+name;
const saved=JSON.parse(readFileSync(base+'/bake.json'));
const compressed=readFileSync(base+'/light.bin');
const bytes=gunzipSync(compressed);
const {a,b,c,ambient,direct,close,faces,verts,probes}=stationMesh(profile);
const n=a.width*a.height;
const skyAndBounce=new Uint16Array(bytes.buffer,bytes.byteOffset,n*4);
const sun=bytes.subarray(n*12,n*12+b.width*b.height);
const contact=bytes.subarray(n*12+sun.length,n*12+sun.length+c.width*c.height);
const volume=bytes.subarray(n*12+sun.length+contact.length);
const value=(i,ch)=>DataUtils.fromHalfFloat(skyAndBounce[4*i+ch]);
const floor=faces.find(f=>f.kind==='platform'&&f.n.y>.999&&Math.abs(f.p.y)<1e-5);
function at(t,x,s,w){
  const q=new Vector3(x,0,-s).sub(t.p);
  const u=q.dot(t.du)/t.du.lengthSq(),v=q.dot(t.dv)/t.dv.lengthSq();
  if(u<0||u>1||v<0||v>1)return -1;
  return t.x+Math.round((t.w-1)*u)+(t.y+Math.round((t.h-1)*v))*w;
}

test('the offline light data belongs to these triangles, materials, sun and solver',()=>{
  const {meta,vertex}=lightingInput(profile);
  assert.equal(meta.hash,saved.hash);
  assert.equal(saved.compressed,compressed.length);
  assert.deepEqual(saved.profile,profile);
  assert.ok(Buffer.from(verts.buffer).equals(vertex),'geometry must be reproducible');
  assert.ok(skyAndBounce.every(x=>x<=0x4000),'expected finite, non-negative half floats up to 2');
  const {width,height,depth}=profile.air;
  assert.equal(volume.length,2*width*height*depth);
  const second=volume.subarray(width*height*depth);
  assert.ok(second.some(x=>x===255)&&second.some(x=>x===0),'the tunnel volume needs both sunshine and fully blocked shafts');
  assert.ok(volume.some(x=>x===255)&&volume.some(x=>x===0));
  assert.equal(contact[0],255,'empty texel reserved for a surface without contact data');
  assert.equal(sun[0],0);
});

test('lightmap rectangles stay separate and sample centres remain in bounds',()=>{
  for(const [atlas,charts] of [[a,ambient],[b,direct],[c,close]]){
    const cells=new Uint8Array(atlas.width*atlas.height);
    let count=0;
    for(const {x,y,w,h} of charts){
      assert.ok(y>0&&x>=0&&x+w<=atlas.width&&y+h<=atlas.height);
      count+=w*h;
      for(let j=y;j<y+h;j++){
        const off=j*atlas.width+x;
        for(let i=off;i<off+w;i++)if(cells[i]++)assert.fail('overlapping charts at '+i);
      }
    }
    assert.equal(count,atlas.used);
  }
  const small=faces.filter(f=>['bolt','branch','leaf'].includes(f.kind));
  assert.ok(probes>=small.length&&small.length>100);
  assert.ok(small.every(f=>f.broad.w===1&&f.broad.h===1));
});

test('smooth lamp, curved tunnel and damaged car vertices share light samples across triangles but keep cap seams sharp',()=>{
  const samples=new Set(),corners=new Map();
  let offset=0,shared=0;
  for(const f of faces)for(const {p,normal,probe} of f.vertices){
    const lamp=['wire','socket','enamel','trim','opal','reflector','carBody','boreLiner','outCanvas','outPorcelain'].includes(f.kind);
    assert.equal(!!probe,lamp);
    const u=verts[offset+9],v=verts[offset+10];
    offset+=stride;
    if(!lamp){assert.ok(u>=.5);continue}
    assert.equal(u,-probe.x-.5);
    assert.equal(v,probe.y+.5);
    assert.equal(probe.w*probe.h,1);
    assert.ok(normal.dot(probe.n)>.9999);
    assert.ok(p.distanceTo(probe.p)<2e-6);
    const key=[...p,...normal].map(x=>Math.round(x*1e6)).join('/');
    if(corners.has(key)){assert.equal(corners.get(key),probe);shared++}
    corners.set(key,probe);samples.add(probe);
  }
  assert.equal(offset,verts.length);
  assert.ok(shared>samples.size&&samples.size>1000);
  const occupied=new Set(ambient);
  assert.ok([...samples].every(t=>occupied.has(t)));
});

test('the solid ceiling can receive bounce but no direct sky or sun on its underside',()=>{
  const ceiling=faces.find(f=>f.kind==='ceiling'&&f.n.y<-.99999&&f.length>50);
  assert.ok(ceiling);
  assert.ok(!ceiling.fine);
  const t=ceiling.broad;
  let lit=0,total=0;
  for(let j=0;j<t.h;j++)for(let k=0;k<t.w;k++){
    const i=t.x+k+(t.y+j)*a.width;
    if(value(i,3)!==0)assert.fail('direct skylight leaked onto the underside');
    if(value(i,1)>1e-5)lit++;
    total++;
  }
  assert.ok(lit/total>.7,'too little reflected light on the ceiling');
  // Even the most oblique ray from the edge of the solar disk hits a duct wall.
  for(const {base,top,w} of vents){
    const slope=Math.tan(Math.atan(Math.abs(SUN[0]/SUN[1]))-solarRadius*1.2);
    assert.ok((top-base)*slope>w);
  }
  // The lintel's rectangular map includes the air inside the arch.
  // Require exact black on the wall, including every texel that can
  // contribute to it through bilinear filtering. Sunlight through the empty
  // opening is valid, but even a single nonzero tap on the wall is not.
  const portal=faces.filter(f=>f.kind==='tunnel'&&f.fine);
  assert.ok(portal.some(f=>f.n.z<-.999&&f.vertices.length>6));
  const tri=new Triangle(),point=new Vector3(),nearest=new Vector3();
  for(const f of portal){
    const t=f.fine,dx=Math.max(1,t.w-1),dy=Math.max(1,t.h-1);
    const support=Math.hypot(t.du.length()/dx,t.dv.length()/dy)+1e-6;
    for(let row=0;row<t.h;row++)for(let ix=0;ix<t.w;ix++){
      if(sun[t.x+ix+(t.y+row)*b.width]===0)continue;
      point.copy(t.p).addScaledVector(t.du,ix/dx).addScaledVector(t.dv,row/dy);
      for(let i=0;i<f.vertices.length;i+=3){
        tri.set(f.vertices[i].p,f.vertices[i+1].p,f.vertices[i+2].p);
        tri.closestPointToPoint(point,nearest);
        assert.ok(point.distanceTo(nearest)>support,'direct sun on portal at '+point.toArray());
      }
    }
  }
});

test('independent sky, bounce and direct light reach the tunnel around a real occluder',()=>{
  const v=faces.filter(f=>f.kind==='boreLiner').flatMap(f=>f.vertices);
  const hemispheres=v.filter(({p})=>p.z< -54&&p.z> -64&&p.y>-.7&&p.y<1.63);
  assert.ok(hemispheres.length>1000);
  assert.ok(hemispheres.some(({probe:t})=>value(t.x+t.y*a.width,3)>.005));
  assert.ok(hemispheres.some(({probe:t})=>value(t.x+t.y*a.width,1)>.0001));
  const lake=faces.find(f=>f.kind==='flood');
  assert.ok(lake&&lake.fine&&lake.n.y>.999);
  let lit=0,blocked=0;
  const t=lake.fine;
  for(let row=0;row<t.h;row++)for(let i=0;i<t.w;i++){
    const x=sun[t.x+i+(t.y+row)*b.width];if(x>88)lit++;else if(!x)blocked++;
  }
  assert.ok(lit>22&&blocked>lit);
});
test('sunlight, the grille shadow, penumbra and sky exist independently on the same slab',()=>{
  const hits=[];
  for(let i=0;i<=350;i++){
    const s=4.7+i*.018,x=-1.39;
    const p=at(floor.fine,x,s,b.width);
    const q=at(floor.broad,x,s,a.width);
    if(p<0)continue;
    hits.push(sun[p]);
    assert.ok(value(q,3)>.001&&value(q,1)>.0001,'missing diffuse light below the opening');
  }
  assert.ok(hits.some(x=>x===0)&&hits.some(x=>x>=200)&&hits.some(x=>x>20&&x<170));
  assert.ok(at(floor.fine,-1,37,b.width)<0);
  const far=at(floor.broad,-1,37,a.width);
  assert.ok(value(far,3)>0&&value(far,1)>0&&value(far,1)<.003);
  assert.equal(faces.filter(f=>f.kind==='platform'&&f.n.y>.999&&Math.abs(f.p.y)<1e-5)
    .every(f=>f.broad===floor.broad&&f.fine===floor.fine&&f.near===floor.near),true);
});

test('light beams in the air line up with bright patches on the ground',()=>{
  const {width,height}=profile.air;
  let tested=0,agree=0;
  for(let ix=0;ix<width;ix++)for(let iz=0;iz<height;iz++){
    const x=shaft.x0+(ix+.5)/width*(shaft.x1-shaft.x0)-shaft.y*SUN[0]/SUN[1];
    const s=-shaft.z0-(iz+.5)/height*(shaft.z1-shaft.z0)+shaft.y*SUN[2]/SUN[1];
    if(x< -2.5||x>.15||s<4.6||s>10.8)continue;
    const i=at(floor.fine,x,s,b.width);
    const v=volume[ix+iz*width];
    if(i<0||(v>12&&v<243))continue;
    tested++;
    if((sun[i]>104)===(v>128))agree++;
  }
  assert.ok(tested>500&&agree/tested>.97,'floor and air disagree at '+(tested-agree)+' of '+tested+' samples');
});
