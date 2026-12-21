import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
const path=resolve('.work/prop-method/sample');
const {archive:zip}=JSON.parse(readFileSync('.work/prop-method/metrics.json'));
const use=f=>import(pathToFileURL(resolve(path,f+'.mjs')).href);
const {createSections}=await use('scripts/sections');
const {inspectGeometry,verifyLevels,selectLevel,projectedDiameter}=await use('scripts/inspect');
const {bakeContact}=await use('scripts/contact');
const {gauge}=await use('assets/gauge');
const {plate,loft,lathe,tube}=createSections(T);
test('clean copy is the delivered zip',()=>{
 assert.equal(createHash('sha256').update(readFileSync('review/workshop/realistic-3d-props.zip')).digest('hex'),zip);
});
test('mm to m. separate planar faces and side radii. correct front winding',()=>{
 let seed=89583;const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<36;i++){
   const r=5+random()*32,w=r*2+random()*132+1,h=r*2+random()*50+2,z=14+random()*14;
   const segments=1+i%6,edge=r*.09;
   const g=plate(w,h,z,{corner:r,segments,edge,maxStep:i%2===0?7:0});
   const s=inspectGeometry(g,{required:['position','normal','uv','wear']});
   assert.equal(s.degenerate,0);
   for(const [j,n] of [w,h,z].entries())assert.ok(Math.abs(s.max[j]-s.min[j]-n/1000)<1e-6);
   const a=g.index.array;
   for(let j=0;j<a.length;j+=3){
     const pt=(k,n='position')=>new T.Vector3().fromBufferAttribute(g.attributes[n],a[j+k]),u=pt(1).sub(pt(0)).cross(pt(2).sub(pt(0)));
     assert.ok(u.dot(pt(0,'normal').add(pt(1,'normal')).add(pt(2,'normal')))>0);
   }
 }
});
test('returned lips and windows are open in the middle, front caps are filled',()=>{
 const ray=new T.Raycaster(new T.Vector3(.001,.002,1),new T.Vector3(0,0,-1));
 const check=g=>ray.intersectObject(new T.Mesh(g)).length;
 const rows=[[0,20],[5,20],[7,19],[7,15],[4,13],[0,13]];
 assert.equal(check(lathe(rows,{caps:'none'})),0);
 assert.equal(check(loft([[0,160,92,10],[6,160,92,10],[7,159,91,9],[7,148,81,7],[0,148,81,7]],{caps:'none'})),0);
 assert.ok(check(plate(160,92,7,{corner:12,edge:1,maxStep:4}))>0);
});
test('bad profiles or coincident paths are refused',()=>{
 assert.throws(()=>loft([[0,10,10,5],[1,10,10,5]]));
 assert.throws(()=>loft([[10,10,10,2],[10,10,10,2]]));
 assert.throws(()=>plate(80,90,2,{corner:6,edge:1}));
 assert.throws(()=>tube([[1,2,3],[1,2,3]],5));
 assert.throws(()=>lathe([[0,1],[2,0]]));
 assert.throws(()=>createSections(T,{unit:0}));
});
test('real blockage darkens the centre. printed overlays can be skipped. excludes hidden objects',()=>{
 const root=new T.Group();
 const board=new T.Mesh(new T.PlaneGeometry(.3,.3,24,24));
 const cover=new T.Mesh(plate(90,90,14,{corner:12,edge:2}));
 cover.position.z=.009;
 root.add(board,cover);const opts={directions:32,resolution:244};
 const open=bakeContact(T,root,{...opts,include:m=>m===board});
 const blocked=bakeContact(T,root,opts);
 const ink=bakeContact(T,root,{...opts,occludes:m=>m!==cover});
 const j=12*25+12;
 assert.equal(ink.size,2); assert.equal(open.size,1);
 assert.equal(ink.get(board)[j],open.get(board)[j]);
 assert.ok(open.get(board)[j]-blocked.get(board)[j]>160);
 assert.ok(blocked.get(board)[44]>217);
 cover.visible=false;
 assert.deepEqual(bakeContact(T,root,opts).get(board),open.get(board));
});
test('per-instance output does not overwrite shared geometry. translation invariant and deterministic',()=>{
 const root=new T.Group(),g=new T.PlaneGeometry(.1,.1,8,8);
 const x=new T.Mesh(g),y=new T.Mesh(g),z=new T.Mesh(new T.BoxGeometry(.132,.121,.02).toNonIndexed());
 y.position.x=.155;z.position.z=.012;
 root.add(x,y,z);const options={directions:16,resolution:144};
 const a=bakeContact(T,root,options);root.position.set(391,217,181);
 const b=bakeContact(T,root,options);
 assert.deepEqual(a.get(x),b.get(x));assert.notDeepEqual(a.get(x),a.get(y));assert.ok(!g.attributes.contact);
 assert.throws(()=>bakeContact(T,root,{directions:5}));
});
test('LOD detects missing hardware even if vertices are shared',()=>{
 const g=new T.BoxGeometry(.4,.6,.2);
 const small=g.clone();small.attributes=g.attributes;
 small.setIndex(Array.from(g.index.array.slice(0,-6)));
 const z={landmarks:{rear:(g,i)=>g.attributes.normal.getZ(i)<-.95}};
 assert.equal(verifyLevels([g],z)[0].hits.rear,2);
 assert.throws(()=>verifyLevels([g,small],z),/lost rear/);
 const bad=small.clone();bad.index.setX(0,4300);
 assert.throws(()=>inspectGeometry(bad),/index/);
 const corrupt=small.clone();corrupt.attributes.position.setZ(0,NaN);
 assert.throws(()=>inspectGeometry(corrupt),/nonfinite/);
 const d=g.clone();d.index.setX(0,d.index.getX(1));
 assert.equal(inspectGeometry(d).degenerate,1);
 assert.throws(()=>verifyLevels([g,g],{strictlyDecreasing:true}),/reduce/);
});
test('zoom and separate render targets carry the correct detail, with a stable transition band',()=>{
 const c=new T.PerspectiveCamera(55,16/9,.1,300),o=new T.OrthographicCamera(-1,1,1,-1,.1,300);
 for(const cam of [c,o])cam.updateMatrixWorld(true);
 const far=new T.Vector3(0,0,-20),near=far.clone().multiplyScalar(.5);
 const dia=(cam,p,h=1080)=>projectedDiameter(cam,h,p,.41);
 assert.equal(dia(o,near),dia(o,far));assert.equal(dia(c,near),2*dia(c,far));
 const p=dia(c,near);c.zoom=4;c.updateProjectionMatrix();assert.equal(dia(c,near),4*p);
 assert.equal(dia(c,near,270),p);
 assert.equal(dia(c,far.clone().negate()),0);
 const cuts=[296,82,25];
 assert.equal(selectLevel(81,cuts),2);assert.equal(selectLevel(81,cuts,1),1);assert.equal(selectLevel(81,cuts,2),2);
 assert.equal(selectLevel(90,cuts,2),1);assert.equal(selectLevel(0,cuts),3);assert.throws(()=>selectLevel(90,[55,88]));
});
test('meter label angles and real pivot match. move the hand without touching the lens',()=>{
 const m=gauge(T);let triangles=0;
 m.body.traverse(o=>{if(o.isMesh){const row=inspectGeometry(o.geometry);triangles+=row.triangles;assert.equal(row.degenerate,0)}});
 assert.ok(triangles>1000);
 for(let i=0;i<=10;i++){
   m.setReading(i);
   const p=new T.Vector3(0,1,0).applyQuaternion(m.parts.hand.quaternion);
   const angle=(.75+.15*i)*Math.PI;
   assert.ok(Math.hypot(p.x-Math.cos(angle),p.y+Math.sin(angle))<1e-6);
   assert.equal(m.lens.rotation.z,0);
 }
 assert.equal(m.setReading(999),10);
 assert.throws(()=>m.setReading(NaN));
});

test('the middle of the shaft is missing even with both ends intact. a four-sided proxy restores axial coverage',async()=>{
 const {bridgeRings,uncoveredSpans}=await use('scripts/inspect');
 const shaft=lathe([[0,6],[40,5.9],[80,5.3],[120,4.8]],{segments:12,caps:'none'});
 const band={axis:[0,0,1],from:.001,to:.119,tolerance:.0003};
 const stages=[0,13,26,39].map(i=>Array.from({length:12},(_,j)=>i+j));
 const broken=shaft.clone();broken.setIndex([...shaft.index.array.slice(0,72),...shaft.index.array.slice(-72)]);
 assert.deepEqual(inspectGeometry(shaft).max,inspectGeometry(broken).max);
 assert.deepEqual(inspectGeometry(shaft).min,inspectGeometry(broken).min);
 assert.deepEqual(uncoveredSpans(shaft,band),[]);
 const missing=uncoveredSpans(broken,band);
 assert.equal(missing.length,1);assert.ok(Math.abs(missing[0][1]-missing[0][0]-.04)<1e-6);
 const proxy=shaft.clone();proxy.setIndex(bridgeRings(stages,4));
 assert.deepEqual(uncoveredSpans(proxy,band),[]);
 assert.equal(inspectGeometry(proxy).triangles,24);
 assert.throws(()=>bridgeRings([[],[]],4));
 assert.throws(()=>uncoveredSpans(shaft,{axis:[0,0,0],from:0,to:1}));
});

const {useStandardContact}=await use('scripts/standard-contact');
test('standard material adapter maps both endpoints and preserves shared mesh data, textures and disposal',()=>{
 const g=new T.PlaneGeometry(.2,.1),m=new T.MeshStandardMaterial({color:0xcdbc11,map:new T.Texture()});
 const a=new T.Mesh(g,m), b=new T.Mesh(g,m), neighbour=new T.Mesh(g,m);
 const A=new Uint8Array([0,50,150,255]),B=Uint8Array.of(255,0,0,255);
 const ad=useStandardContact(T,new Map([[a,A],[b,B]]),{channel:2,intensity:.85});
 assert.equal(a.material,b.material);assert.equal(b.material.map,m.map);
 assert.equal(neighbour.material,m);assert.equal(neighbour.geometry,g);assert.ok(!g.attributes.uv2);
 assert.notEqual(a.geometry,b.geometry);assert.equal(a.material.aoMapIntensity,.85);
 const ramp=a.material.aoMap;assert.equal(ramp.channel,2);assert.equal(ramp.minFilter,T.LinearFilter);
 for(const [mesh,list] of [[a,A],[b,B]]){
   for(let j=0;j<4;j++){
     const uv=new T.Vector2().fromBufferAttribute(mesh.geometry.attributes.uv2,j);
     const p=ramp.transformUv(uv);
     assert.ok(Math.abs(p.x-(.25+.5*list[j]/255))<1e-6);assert.equal(p.y,.5);
   }
 }
 ad.setIntensity(.24);assert.equal(a.material.aoMapIntensity,.24);
 assert.throws(()=>ad.setIntensity(-1));assert.throws(()=>ad.setIntensity(NaN));
 let n=0;
 for(const o of [a.geometry,b.geometry,a.material,ramp])o.addEventListener('dispose',()=>n++);
 const replacement=new T.MeshStandardMaterial();b.material=replacement;
 ad.dispose();ad.dispose();
 assert.equal(a.geometry,g);assert.equal(a.material,m);
 assert.equal(b.geometry,g);assert.equal(b.material,replacement);
 assert.equal(n,4);assert.throws(()=>ad.setIntensity(0));
});
test('standard contact refuses conflicting UVs, materials, attributes and callbacks before touching the scene',()=>{
 const g=new T.PlaneGeometry(1,1),m=new T.MeshPhysicalMaterial(),bytes=Uint8Array.of(0,0,255,255);
 const x=new T.Mesh(g,m),y=new T.Mesh(g.clone(),m.clone());
 const values=new Map([[x,bytes],[y,bytes]]);
 const add=()=>useStandardContact(T,values);
 assert.throws(()=>useStandardContact(T,new Map([[x,new Uint8Array(3)]])),/byte/);
 y.geometry.setAttribute('uv1',g.attributes.uv.clone());assert.throws(add,/UV/);
 y.geometry.deleteAttribute('uv1');y.material.aoMap=new T.Texture();
 assert.throws(add,/aoMap/);y.material.aoMap=null;
 y.material.onBeforeCompile=()=>{};assert.throws(add,/callback/);
 y.material=[m];assert.throws(add,/static mesh/);
 y.material=m;
 assert.equal(x.geometry,g);assert.equal(x.material,m);assert.ok(!m.aoMap);
 const app=add();
 assert.ok(y.material.isMeshPhysicalMaterial);app.dispose();
});
test('portable bake reproduces the original game visibility for every workshop vertex',async t=>{
 const {models}=await import('../../src/equipment/workshop.mjs');
 const {bakeContact:gameBake}=await import('../equipment-light.mjs');
 const original=gameBake(models);
 let total=0;
 for(const [id,make] of Object.entries(models)){
   const g=make(),m=new T.Mesh(g);
   const reference=Buffer.from(original[id],'base64');
   const values=bakeContact(T,m,{
     directions:84,resolution:912,
     occludes:(o,j)=>o.geometry.attributes.stamp.getY(j)<.5
   }).get(m);
   assert.equal(values.length,reference.length,id);
   const bad=values.findIndex((v,i)=>v!==reference[i]);
   assert.equal(bad,-1,id+' differs at vertex '+bad);
   total+=values.length;
   g.dispose();m.material.dispose();
 }
 assert.ok(total>0);
 t.diagnostic(Object.keys(models).length+' meshes, '+total+' identical visibility values');
});
