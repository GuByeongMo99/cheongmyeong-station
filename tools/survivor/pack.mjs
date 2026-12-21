// Pack the previously approved GLB and the seated uniform once. No glTF parser,
// Python runtime, WASM decoder, CDN or separate model request in the shipped game.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {MeshoptSimplifier as simplify} from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {session} from '../face/node.mjs';

const fast=process.argv.includes('--test');
const player=process.argv.includes('--player');
const tmp=player?'.work/avatar/raw/':'.work/survivor/raw/';
mkdirSync(tmp,{recursive:true});
if(!process.argv.includes('--reuse')){
  const job=spawnSync('python',['-B',player?'tools/avatar/uniform.py':'tools/survivor/tailor.py',...(fast?['--test']:[])],{windowsHide:true,stdio:'inherit'});
  if(job.error||job.status)throw job.error||Error('uniform failed');
}
const glb=readFileSync('review/face/Cheongmyeong.glb');
const headSize=glb.readUInt32LE(12),desc=JSON.parse(glb.subarray(20,headSize+20));
const buf=glb.subarray(headSize+28),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const entries=[],header={source:sha(glb),version:player?2:1,tex:[],parts:[]};
let size=0;
function data(bytes){
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  entries.push(b);const start=size;size+=b.length;
  if(size%4){const n=4-size%4;entries.push(Buffer.alloc(n));size+=n}
  return [start,b.length];
}
function slice(view){
  const v=desc.bufferViews[view];
  return buf.subarray(v.byteOffset,v.byteOffset+v.byteLength);
}
function array(id){
  const a=desc.accessors[id],v=slice(a.bufferView);
  const Type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
  return new Type(v.buffer,v.byteOffset,v.length/Type.BYTES_PER_ELEMENT);
}
function linear(scale=1,limit=1){return x=>Math.round(Math.min(limit,Math.max(-limit,x))*scale)}
const unit=x=>Math.min(1,Math.max(0,x));
const normal=linear(127),small=linear(32767);
const roles=['skin','eye','eye','mouth','stubble','locks','fibres'];
const want={
  skin:[76500,23800,5490,1050],eye:[1700,460,88,0],mouth:[44,44,0,0],
  stubble:[19124,5700,0,0],locks:[57800,15300,4410,1130],fibres:[20000,0,0,0],
  suit:player?[198000,93200,36500,8260]:[135000,59300,21100,5140]
};
await simplify.ready;
function add(role,p,n,idx,fields,side=0){
  // Source vertex displacements remain aligned across all four index buffers.
  // Keep both sides of the lip and eyelid loops when simplifying the close views.
  const count=p.length/3,skin=role==='skin',suit=role==='suit';
  const coords=fields.uv?.[0],color=fields.tint?.[0];
  const lods=[];
  const mask=skin?new Uint8Array(count):null;
  const pivot=new Float32Array(count*6);
  for(let i=0;i<count;i++){
    const x=Math.abs(p[i*3]),y=p[i*3+1],z=p[i*3+2];
    if(mask)mask[i]=Number(z>.059&&((Math.abs(y+.063)<.006&&x<.026)||(Math.abs(y-.006)<.008&&Math.abs(x-.03)<.022)));
    for(let k=0;k<3;k++){
      pivot[i*6+k]=n[i*3+k];
      pivot[i*6+3+k]=suit?Math.sqrt(color[i*4+k]):coords&&k<2?coords[i*2+k]:0;
    }
  }
  for(const [i,target]of want[role].entries()){
    if(!target){lods.push(null);continue}
    const w=skin?.0023:suit?.003:.00027;
    const weights=[w,w,w,...(suit?[.081,.081,.081]:[.003,.003,0])];
    let ix=idx;
    if(target*3<idx.length){
      [ix]=simplify.simplifyWithAttributes(idx,p,3,pivot,6,weights,i<2?mask:null,target*3,1.,skin?[]:['Prune','Permissive']);
    }
    lods.push(ix);
  }
  const remap=new Int32Array(count).fill(-1),used=[];
  for(const ix of lods)if(ix)for(const i of ix){
    if(remap[i]===-1){remap[i]=used.length;used.push(i)}
  }
  const record={role,side,attributes:{},count:used.length,levels:[]};
  const all={
    position:[p,3,Int16Array,x=>Math.round(x*(suit?(player?16000:24000):144000))],
    normal:[n,3,skin?Int16Array:Int8Array,skin?small:normal],...fields
  };
  for(const [key,[values,k,Type,pack]] of Object.entries(all)){
    const out=new Type(used.length*k);
    if(values.length!==count*k)throw Error(role+' '+key+' invalid size');
    for(let j=0;j<used.length;j++)for(let i=0;i<k;i++){
      const a=pack(values[used[j]*k+i],i);
      out[j*k+i]=a;
      if(out[j*k+i]!==a)throw Error(role+' '+key+' out of range '+a);
    }
    record.attributes[key]=[...data(out),k,Type.name];
  }
  const Index=used.length<65536?Uint16Array:Uint32Array;
  for(const ix of lods)record.levels.push(ix?data(Index.from(ix,i=>remap[i])):null);
  console.log(role,used.length,lods.map(v=>v?v.length/3:0));
  header.parts.push(record);
}
for(const [i,role]of roles.entries()){
  const node=desc.nodes[i],prim=desc.meshes[node.mesh].primitives[0],a=prim.attributes;
  if((node.extras?.role||'mouth')!==(role==='skin'?'face':role))throw Error('unexpected GLB layout');
  const p=array(a.POSITION),n=array(a.NORMAL),index=array(prim.indices);
  const fields={};
  if(a.TEXCOORD_0!==undefined)fields.uv=[array(a.TEXCOORD_0),2,Uint16Array,x=>Math.round(unit(x)*65535)];
  if(a.TANGENT!==undefined)fields.tan4=[array(a.TANGENT),4,Int8Array,normal];
  if(a._GROOMFLOW!==undefined)fields.flow=[array(a._GROOMFLOW),3,Int8Array,normal];
  if(a.COLOR_0!==undefined)fields.tint=[array(a.COLOR_0),3,Uint8Array,x=>Math.round(Math.sqrt(unit(x))*255)];
  for(const [j,t] of (prim.targets||[]).entries()){
    fields['move'+j]=[array(t.POSITION),3,Int16Array,x=>Math.round(x*2500000)];
    if(t.NORMAL!==undefined)fields['bend'+j]=[array(t.NORMAL),3,Int8Array,x=>normal(x/[2,.15,.25][j])];
  }
  add(role,p,n,index,fields,node.extras?.side??0);
}
const suit=Object.fromEntries(Object.entries(JSON.parse(readFileSync(tmp+'suit.json'))).map(([key,[h,w]])=>{
  const Type=key==='tri'?Uint32Array:Float32Array,bytes=readFileSync(tmp+key+'.bin');
  if(bytes.length!==h*w*4)throw Error(key);
  return [key,new Type(bytes.buffer,bytes.byteOffset,w*h)];
}));
add('suit',suit.position,suit.normal,suit.tri,{
  tint:[suit.tint,4,Uint8Array,(v,i)=>i===3?v:Math.round(Math.sqrt(unit(v))*255)],
  ...(player?{weights:[suit.weights,4,Uint8Array,x=>Math.round(x)]}:{})
});
// Keep the full resolution skin plate. A lower mip for the auxiliary
// masks avoids two unused 4k levels. Pack the strand alpha without sRGB.
await session(async page=>{
  for(const [i,img] of desc.images.entries()){
    if(i===5)continue; // The new suit uses its own continuous cloth coordinates.
    const bytes=slice(img.bufferView);
    let out=bytes;
    if([1,2,3].includes(i)){
      const width=i===3?512:2048;
      const cache=resolve(tmp,sha(bytes).slice(0,16)+'-'+width+'.jpg');
      try{out=readFileSync(cache)}
      catch{
        const url=await page.evaluate(async ({src,width})=>{
          const bmp=new Image();bmp.src=src;await bmp.decode();
          const canvas=document.createElement('canvas');
          canvas.width=width;canvas.height=width*bmp.height/bmp.width;
          const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
          c.drawImage(bmp,0,0,canvas.width,canvas.height);
          return canvas.toDataURL('image/jpeg',.953);
        },{src:'data:'+img.mimeType+';base64,'+bytes.toString('base64'),width});
        out=Buffer.from(url.split(',')[1],'base64');writeFileSync(cache,out);
      }
    }
    header.tex.push(data(out));
  }
});
const json=Buffer.from(JSON.stringify(header));
const offset=Buffer.alloc(4);offset.writeUInt32LE(json.length);
const pad=Buffer.alloc((4-json.length%4)%4);
const packed=gzipSync(Buffer.concat([offset,json,pad,...entries]),{level:fast?3:9});
writeFileSync(player?'assets/doyun.bin':'assets/survivor.bin',packed);
console.log('Packed to',packed.length,'bytes from',size,sha(packed));
