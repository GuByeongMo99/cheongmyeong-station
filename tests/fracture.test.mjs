import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {profiles} from '../tools/light-input.mjs';
import {stationMesh,stride} from '../tools/station-mesh.mjs';
import {P} from '../src/scene/plan.mjs';
import {surfaces} from '../src/scene/daylight.mjs';
import {flock} from '../src/scene/instances.mjs';
import {scree} from '../src/scene/scree.mjs';
import {roofWear} from '../src/scene/roof-wear.mjs';
import {ceilingSteel} from '../src/scene/reinforcement.mjs';

// Use the actual packed model that is uploaded to WebGL. These checks do
// not read the control points used by the wall or by the fallen slabs.
const {verts}=stationMesh(profiles.test);
const materials=Object.keys(surfaces);
const buffer=new T.InterleavedBuffer(verts,stride);
const geometry=new T.BufferGeometry();
const position=new T.InterleavedBufferAttribute(buffer,3,0);
const surface=new T.InterleavedBufferAttribute(buffer,1,19);
geometry.setAttribute('position',position);
geometry.setAttribute('surfaceID',surface);
const maps={geometry,meta:{materials}};
const faces=[],roofFaces=[],trackBins=new Map();
const key=(x,s)=>Math.floor(x*4)+1000*Math.floor(s*4);
for(let i=0;i<position.count;i+=3){
  const kind=materials[surface.getX(i)];
  if(['boreBed','boreScar','boreMud','boreRib','trackBed','rail','sleeper','borePlate'].includes(kind)){
    const verts=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,i+j));
    const box=new T.Box3().setFromPoints(verts);
    if(box.min.z> -59.3||box.max.z< -66||box.min.y>1.1||box.max.y< -1.2)continue;
    const tri=new T.Triangle(...verts);
    for(let x=Math.floor(box.min.x*4);x<=Math.floor(box.max.x*4);x++)
      for(let s=Math.floor(-box.max.z*4);s<=Math.floor(-box.min.z*4);s++){
        const idx=x+s*1000;
        if(!trackBins.has(idx))trackBins.set(idx,[]);
        trackBins.get(idx).push(tri);
      }
    continue;
  }
  if(kind!=='aggregate'&&kind!=='spall')continue;
  const vertices=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,i+j));
  if(kind==='spall'){
    const tri=new T.Triangle(...vertices);
    roofFaces.push({tri,box:new T.Box3().setFromPoints(vertices)});
  }else if(vertices.every(p=>p.x<=P.left+.001&&p.x>=P.left-.521&&p.y>=.695&&p.y<=5.286)){
    faces.push(new T.Triangle(...vertices));
  }
}
const desktop=flock(),touch=flock();
for(const [device,batch,small] of [['desktop',desktop,false],['touch',touch,true]]){
  const map=scree(maps,batch,small);
  const {width:w,height:h,depth,data}=map.image;
  const k=w/6;
  test(device+' places loose tunnel pieces on the physical spoil and keeps them inside the contact map',()=>{
    const p=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),q=new T.Vector3();
    let count=0;
    batch.visit(['GRIT','GRAVEL','MOSS'],(type,m)=>{
      m.decompose(p,rot,scale);
      if(p.z> -46.5)return;
      const bin=trackBins.get(key(p.x,-p.z));
      assert.ok(bin&&bin.some(t=>t.closestPointToPoint(p,q).distanceTo(p)<=.113*scale.x+.00004),'unsupported '+type+' '+p.toArray());
      const x=Math.floor((p.x+2.91)*w/8),s=Math.floor((-p.z-46.5)*w/8);
      const idx=4*(x+s*w+3*w*h);
      const y=(data[idx]*256+data[idx+1])/26112-1.36;
      assert.ok(y>=p.y-scale.y*.19-.0001);
      count++;
    });
    assert.ok(count>(small?1450:2900));
  });
  test(device+' traces every roof bar to the fracture and keeps the gravel on the cut',()=>{
    const field=new Uint8Array(w*h*4).fill(255);
    const {cuts,edges}=roofWear(maps,flock(),w,field);
    assert.equal(cuts.length,ceilingSteel.length);
    assert.ok(edges>200);
    for(const p of cuts){
      const col=Math.floor(w*(p.x+9.24)/8.5),row=Math.floor(w*(-p.z-4.75)/8.5);
      assert.ok(data[(w*h*2+row*w+col)*4+1]<40,'missing rust at '+p.toArray());
    }
    let gravel=0;
    const pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),nearest=new T.Vector3();
    batch.visit(['GRAVEL'],(_,m)=>{
      m.decompose(pos,rot,scale);
      if(pos.z< -46.5)return; // Checked on the tunnel rubble above.
      const reach=scale.x*.188+2e-5;
      assert.ok(roofFaces.some(({tri,box})=>box.distanceToPoint(pos)<=reach&&
        tri.closestPointToPoint(pos,nearest).distanceTo(pos)<=reach),'unattached gravel at '+pos.toArray());
      gravel++;
    });
    assert.ok(gravel>(small?200:500));
  });
  test(device+' coats the three distinct contours of the cut instead of outlining the whole wall',()=>{
    assert.equal(w,h);assert.equal(depth,7);
    assert.equal(data.length,w*h*28);
    const distance=(s,y,ch)=>data[4*(Math.floor((s-4)*k)+w*Math.floor((y+.24)*k)+w*h)+ch]*.18/255;
    assert.ok(distance(8.341,2.151,0)<.017);
    assert.ok(distance(8.341,2.151,1)>.042);
    assert.ok(distance(8.341,2.151,2)>.132);
    assert.ok(distance(8.65,2.14,2)<.017);
    assert.ok(distance(7.60,2.78,0)<.022,'edge of missing individual tile');
    for(let c=0;c<3;c++){
      assert.ok(distance(5.35,1.42,c)>.175);
      assert.ok(distance(9.52,3.34,c)>.175);
    }
  });
  test(device+' keeps loose fragments on top of the rubble and grains within the thickness of the wall',()=>{
    let loose=0,embedded=0;
    const p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),closest=new T.Vector3();
    batch.visit(['GRIT','CHIP','PLASTER'],(name,m)=>{
      m.decompose(p,q,scale);
      if(p.z< -46.5)return;
      if(p.x<P.left-.055&&p.y>.7&&name==='GRIT'){
        assert.ok(p.x>P.left-.52);
        const limit=scale.x*.224+.00002;
        if(faces.some(t=>t.closestPointToPoint(p,closest).distanceTo(p)<limit)){
          embedded++;
          return;
        }
      }
      const j=Math.floor((p.x+8)*k),l=Math.floor((-p.z-6)*k);
      assert.ok(j>=0&&l>=0&&j<w&&l<h);
      const off=4*(l*w+j);
      const top=data[off+1]*1.65/255;
      assert.ok(Math.abs(p.y-scale.y*.193-top)<.0033,'chip does not touch the highest slab');
      assert.ok(data[off+3]<=150,'missing contact beneath chip');
      loose++;
    });
    assert.ok(loose>(small?600:1200),'too few surface fragments');
    assert.ok(embedded>(small?210:510),'too little exposed gravel');
  });
}
