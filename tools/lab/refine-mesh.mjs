// Keep the authored vertices. A compact index list with a millimetre-scale
// stop criterion is enough to test an intermediate level on thin assemblies.
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js';
import {equipmentModels} from '../../src/equipment/works.mjs';
import {opaqueFaces} from '../../src/equipment/opaque.mjs';
import {eliminateFlat} from '../../src/equipment/packing.mjs';
import {bakeContact} from '../equipment-light.mjs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const toWire=x=>bytes(x).toString('base64');
export const panels=['servingDesk','stallHead','boothEnds','notices','shelves'];
export const extras=['journal','receipt','intercom','cup','canteen','plainTin','sealed','openTin'];
const source=new Map();
function load(name){
 if(source.has(name))return source.get(name);
 const g=equipmentModels[name](),{position:p,normal:n,uv,stamp}=g.attributes;
 const a=new Float32Array(p.count*6),lock=new Uint8Array(p.count);
 for(let j=0;j<p.count;j++){
   const ink=stamp.getY(j)>0;
   const x=ink?uv.getX(j):0,y=ink?uv.getY(j):0;
   if(ink&&Math.abs(x-.5)>.499&&Math.abs(y-.5)>.499)lock[j]=1;
   a.set([n.getX(j),n.getY(j),n.getZ(j),x,y,stamp.getX(j)],j*6);
 }
 const origin=hash(p.array);
 source.set(name,{g,p,a,lock,origin});return source.get(name);
}
export async function generate(plan){
 await reduce.ready;
 const {names,mm,norm=1}=plan,out={};
 for(const name of names){
   const {g,p,a,lock:base,origin}=load(name);
   const lock=base.slice();
   if(plan.lock){
     const {stamp,normal}=g.attributes;
     const front=plan.lock==='front',ink=plan.lock==='ink',sheet=plan.lock==='sheet';
     for(let i=0;i<p.count;i++){
       const flat=stamp.getX(i)<.003;
       const exposed=normal.getZ(i)>.92||normal.getY(i)>.96;
       if(stamp.getY(i)>0||(!ink&&flat&&(!front||exposed))||(sheet&&exposed))lock[i]=1;
     }
   }
   const n=g.index.count;
   const limit=mm*.001;
   const scale=norm*.001;
   let attributes=a,weights=[scale,scale,scale,.002,.002,.00045];
   if(plan.shading){
     const record=load(name);
     record.ao??=Buffer.from(bakeContact({[name]:equipmentModels[name]})[name],'base64');
     attributes=new Float32Array(p.count*7);
     for(let j=0;j<p.count;j++){
       attributes.set(a.subarray(j*6,j*6+6),j*7);
       attributes[j*7+6]=record.ao[j]/255;
     }
     const q=plan.shading*limit;
     weights=[q,q,q,q,q,q,q];
   }
   const [indices,error]=reduce.simplifyWithAttributes(g.index.array,p.array,3,
      attributes,weights.length,weights,lock,3*Math.ceil(.06*n/3),limit,['ErrorAbsolute','RegularizeLight']);
   const trim=eliminateFlat(indices,p.array);
   if(!trim.length||trim.length>n||!Number.isFinite(error))throw Error('invalid reduction '+name);
   const simple={index:{array:trim},attributes:g.attributes};
   const depth=new trim.constructor(opaqueFaces(simple,g.userData.structural?.0011:.00025));
   out[name]={origin,vertices:p.count,size:trim.BYTES_PER_ELEMENT,faces:toWire(trim),seed:toWire(depth),
     lod0:n/3,reduced:trim.length/3,depthFaces:depth.length/3,error,hash:hash(bytes(trim)),seedHash:hash(bytes(depth))};
 }
 return out;
}
export const details=mesh=>Object.fromEntries(Object.entries(mesh).map(([name,{faces,seed,...meta}])=>[name,meta]));
