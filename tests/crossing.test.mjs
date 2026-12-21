import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {K,LETTERING,builder,world,steel} from '../src/scene/crossing-kit.mjs';
import {crossingModel,CROSSING_WASH} from '../src/scene/crossing-model.mjs';
import {deck,direction,station,slip,mount,SHORE} from '../src/scene/crossing-road.mjs';
import {BUS_BODY} from '../src/scene/crossing-traffic.mjs';
import {HULL} from '../src/scene/crossing-ferry.mjs';
import {castCrossing,SUN_WIDTH,SUN_HEIGHT,SKY_WIDTH,SKY_HEIGHT} from '../src/scene/crossing-sun.mjs';
import {QUAY,SURFACE_VIEWS} from '../src/scene/quay-plan.mjs';

const zones=crossingModel();
const packed=crossingModel(true);
const material=new MeshBasicMaterial({side:DoubleSide});
const meshes=zones.map(g=>new Mesh(g,material));
const at=([d,y,s])=>new Vector3(-d,y,-s);
const count=regions=>regions.reduce((n,g)=>n+g.index.count/3,0);

test('the crossing fits indexed 16-bit batches and contains no invalid attributes or collapsed triangles',()=>{
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const regions of [zones,packed]){
    let bytes=0;
    assert.ok(regions.length<=14);
    assert.ok(count(regions)<180000);
    for(const g of regions){
      const {position,normal,pigment,printing}=g.attributes;
      assert.ok(g.index.array instanceof Uint16Array);
      assert.ok(position.array.every(Number.isFinite),g.name);
      for(const attr of [position,normal,pigment,printing]){
        assert.equal(attr.count,position.count);
        bytes+=attr.array.byteLength;
      }
      bytes+=g.index.array.byteLength;
      for(let j=0;j<position.count;j++){
        const n=a.fromBufferAttribute(normal,j).length();
        if(!(n>.99&&n<1.01))assert.fail(g.name+' normal '+j);
      }
      for(let i=0;i<g.index.count;i+=3){
        a.fromBufferAttribute(position,g.index.getX(i));
        b.fromBufferAttribute(position,g.index.getX(i+1));
        c.fromBufferAttribute(position,g.index.getX(i+2));
        if(!(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18))assert.fail(g.name+' triangle '+i/3);
      }
    }
    assert.ok(bytes<8*1024*1024,bytes+' bytes');
  }
  assert.ok(count(packed)<count(zones));
});

test('compact detail only thins folded leaves, without relocating the deck, vehicles, trees or island',()=>{
  assert.equal(zones.length,packed.length);
  for(let j=0;j<zones.length;j++){
    const full=zones[j],low=packed[j];
    assert.equal(full.name,low.name);
    const a=full.attributes,b=low.attributes;
    let n=0;
    for(let i=0;i<a.position.count;i++){
      const k=a.pigment.array[i*4+3];
      if(k===K.PLANT)continue;
      while(b.pigment.array[n*4+3]===K.PLANT)n++;
      if(k!==b.pigment.array[n*4+3])assert.fail(full.name+' material '+i);
      for(let p=0;p<3;p++){
        if(a.position.array[3*i+p]!==b.position.array[3*n+p])assert.fail(full.name+' vertex '+i);
      }
      n++;
    }
    while(b.pigment.array[n*4+3]===K.PLANT)n++;
    assert.equal(n,b.position.count);
  }
});

test('the approach clears the playable terrace, joins the west road and leaves the transmitter in view',()=>{
  const origin=at(deck(320,0,0));
  assert.ok(origin.distanceTo(new Vector3(...SHORE))<1e-7);
  assert.ok(origin.distanceTo(new Vector3(-320,14,-24))<1e-7);
  assert.ok(Math.abs(Math.tan(direction(320))-.26482051282)<1e-8);
  assert.ok(Math.abs(at(deck(320,0,-8.1)).distanceTo(at(deck(320,0,8.1)))-16.2)<1e-7);
  assert.ok(deck(-220,0,0)[1]<QUAY.tide);
  const terrace=new Box3(new Vector3(QUAY.face,0,-QUAY.far),new Vector3(QUAY.crest,22,-QUAY.near));
  for(const g of zones){
    assert.ok(g.boundingBox.max.x< -25.4);
    assert.ok(!g.boundingBox.intersectsBox(terrace),g.name);
  }
  const target=new Vector3(...QUAY.beacon);
  for(const eye of [[-31,10.63,-13],...SURFACE_VIEWS.filter(v=>v.p[0]<QUAY.crest).map(v=>v.p)]){
    const position=new Vector3(...eye),ray=target.clone().sub(position);
    const cast=new Raycaster(position,ray.clone().normalize(),.35,ray.length());
    assert.equal(cast.intersectObjects(meshes).length,0);
  }
});

test('three bus wheels sit on the actual sloped roadway and the front outer tyre is beyond the broken edge',()=>{
  const T=mount(slip,...BUS_BODY),down=new Vector3(0,-1,0);
  const onRoad=[];
  for(const x of [-3.077,2.947])for(const side of [-1,1]){
    const p=at(T(x,0,1.075*side));
    const cast=new Raycaster(p.clone().addScaledVector(down,-.086),down,0,.115);
    const hits=cast.intersectObjects(meshes).filter(hit=>hit.object.geometry.attributes.pigment.array[hit.face.a*4+3]===K.ASPHALT);
    onRoad.push(hits.length>0);
    if(hits.length)assert.ok(hits[0].point.distanceTo(p)<.001);
  }
  assert.deepEqual(onRoad,[true,false,true,true]);
});

test('the collapsed deck, ferry, stone bars and every pier have a corresponding water contact',()=>{
  assert.ok(slip(89,0,1)[1]>QUAY.tide&&slip(91.8,0,1)[1]<QUAY.tide);
  const ferry=at(HULL);
  assert.ok(CROSSING_WASH.some(([x,z])=>x===ferry.x&&z===ferry.z));
  assert.ok(CROSSING_WASH.some(([x,z])=>Math.abs(x+89.5)<1&&Math.abs(z+station(89.5))<1));
  const wet=CROSSING_WASH.map(([x,z,rx,rz])=>new Box3(
    new Vector3(x-rx,QUAY.tide-.001,z-rz),new Vector3(x+rx,QUAY.tide+.001,z+rz)));
  for(const g of zones){
    const p=g.attributes.position;
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),bounds=new Box3();
    for(let i=0;i<g.index.count;i+=3){
      a.fromBufferAttribute(p,g.index.getX(i));
      b.fromBufferAttribute(p,g.index.getX(i+1));
      c.fromBufferAttribute(p,g.index.getX(i+2));
      if(Math.min(a.y,b.y,c.y)>QUAY.tide||Math.max(a.y,b.y,c.y)<QUAY.tide)continue;
      bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
      for(let j=0;j<wet.length;j++)if(wet[j]?.intersectsBox(bounds))wet[j]=null;
    }
  }
  assert.ok(wet.every(b=>b===null));
});

test('the Korean signs and vehicle marks sample isolated, non-overlapping atlas regions',()=>{
  const plates=Object.entries(LETTERING),seen=new Set();
  for(const [i,[, [x,y,r,b]]] of plates.entries()){
    assert.ok(0<x&&x<r&&r<2048&&0<y&&y<b&&b<1024);
    for(let j=0;j<i;j++){
      const [u,v,s,t]=plates[j][1];
      assert.ok(x>s||r<u||y>t||b<v);
    }
  }
  for(const g of zones){
    const {printing,pigment}=g.attributes;
    for(let i=0;i<printing.count;i++){
      const id=pigment.array[4*i+3];
      if(id!==K.SIGN&&id!==K.INSTRUMENT)continue;
      const x=printing.getX(i)*2048,y=printing.getY(i)*1024;
      const found=plates.find(([, [a,b,c,d]])=>x>=a-.02&&x<=c+.02&&y>=b-.02&&y<=d+.02);
      assert.ok(found,g.name+' sign '+i);
      seen.add(found[0]);
    }
  }
  assert.equal(seen.size,plates.length);
});

test('the shadow bake keeps the upper surface in sunlight and zenith projections',()=>{
  const k=builder();
  k.box(steel,world,36,5,-18,8,2,8);
  k.box(steel,world,36,1,-18,8,2,8);
  k.chunk('stacked test slabs');
  const sun=castCrossing(k.regions),sky=castCrossing(k.regions,true);
  assert.equal(sun.length,SUN_WIDTH*SUN_HEIGHT);
  assert.equal(sky.length,SKY_WIDTH*SKY_HEIGHT);
  assert.equal(sun[283*SUN_WIDTH+200],6*1024);
  assert.equal(sky[152*SKY_WIDTH+64],6*8);
  assert.equal(sun[0],0);assert.equal(sky[0],0);
});
