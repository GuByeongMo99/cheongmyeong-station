// Build from repository geometry, the distributed skill archive and the
// existing photo textures. No dependency on the author's home directory.
import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {antenna} from './antenna.mjs';
import {instrument} from './partition.mjs';
import {models} from '../../src/equipment/workshop.mjs';
import {original} from '../inspection/original.mjs';
import {bakeContact,distanceMeshes} from '../equipment-light.mjs';
import * as T from 'three';
const out='review/workshop/',work='.work/prop-method/',src='tools/method/';
mkdirSync(work,{recursive:true});
const target=out+'realistic-3d-props.zip', sha=x=>createHash('sha256').update(x).digest('hex');
const bytes=read(target);
const archive=JSON.parse(execFileSync(process.env.PYTHON||'python',['-B','-c',
 "import zipfile,json,sys; z=zipfile.ZipFile(sys.argv[1]); print(json.dumps({k.split('/',1)[1]:z.read(k).decode('utf-8') for k in z.namelist() if k.endswith('.mjs')}))",target],
 {encoding:'utf8',windowsHide:true}));
for(const rel of ['assets/gauge.mjs','scripts/sections.mjs','scripts/inspect.mjs','scripts/contact.mjs','scripts/standard-contact.mjs']){
 assert.ok(archive[rel],rel);
 const path=work+'sample/'+rel;
 mkdirSync(resolve(path,'..'),{recursive:true});write(path,archive[rel]);
}
const pathFor=rel=>pathToFileURL(resolve(work+'sample',rel)).href;
const {gauge}=await import(pathFor('assets/gauge.mjs'));
const {bakeContact:sampleBake}=await import(pathFor('scripts/contact.mjs'));
const checks=await import(pathFor('scripts/inspect.mjs'));
const {inspectGeometry,verifyLevels}=checks;
const example=gauge(T);
const shapes=[];example.body.traverse(o=>{if(o.isMesh)shapes.push(inspectGeometry(o.geometry))});
assert.ok(shapes.length>24&&shapes.every(r=>!r.degenerate));
const ao=sampleBake(T,example.body,{directions:60,resolution:720,include:o=>o!==example.lens&&o.parent!==example.parts.hand});
const pack=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const sample=[];example.body.traverse(o=>{if(o.isMesh)sample.push(ao.has(o)?pack(ao.get(o)):null)});
const names=['harbour','chest','ration'];
const select=(dict,keys)=>Object.fromEntries(keys.map(k=>[k,dict[k]]));
const current=select(models,names);
const old=select(original,names.map(k=>k+'0'));
const tagger={name:'education',setup(b){
  b.onLoad({filter:/[\\/]equipment[\\/](foundry|workshop|freight|chest|handset)\.mjs$/},({path})=>({
    contents:instrument(basename(path,'.mjs'),read(path,'utf8').replaceAll('\r','')),loader:'js'
  }));
}};
const decorated=await build({entryPoints:['src/equipment/workshop.mjs'],platform:'node',packages:'external',format:'esm',bundle:true,write:false,plugins:[tagger]});
write(work+'split.mjs',decorated.outputFiles[0].contents);
const tagged=(await import(pathToFileURL(resolve(work+'split.mjs')).href)).models;
const light=bakeContact({...current,...old});
light.distance=await distanceMeshes(current,light);
const {equipment}=await import('./content.mjs');
const states={};
for(const id of names)for(const t of (id==='ration'?[0]:[.14,1])){
 const make=()=>{const g=tagged[id](),{position:p,partNumber,relaxed,restN}=g.attributes;
 if(id==='ration'){g.setAttribute('position',relaxed);g.setAttribute('normal',restN)}
 else for(let k=0;k<p.count;k++){
    const [x,y,z]=equipment[id].offsets[partNumber.getX(k)];
    p.setXYZ(k,p.getX(k)+x*t*.001,p.getY(k)+y*t*.001,p.getZ(k)+z*t*.001);
 }
 return g};
 states[id+(t<.5?'A':'B')]=make;
}
light.states=bakeContact(states);
const report={antennas:{},archive:sha(bytes),models:{},sample:{meshes:shapes.length,triangles:shapes.reduce((a,x)=>a+x.triangles,0),static:ao.size}};
for(const name of names){
 const src=current[name](), g=tagged[name](), index=g.index.array,part=g.attributes.partNumber;
 assert.deepEqual(index,src.index.array,name+' index');
 for(const [key,a]of Object.entries(src.attributes))assert.deepEqual(a.array,g.attributes[key].array,name+' '+key);
 const counts=[];
 for(let j=0;j<index.length;j+=3){
   const key=part.getX(index[j]);
   assert.equal(key,part.getX(index[j+1]));assert.equal(key,part.getX(index[j+2]));
   counts[key]=(counts[key]||0)+1;
 }
 assert.equal(counts.length,name==='ration'?5:11);
 assert.ok(Array.from(counts).every(x=>x>0));
 const levels=[g,...light.distance[name].map(({bytes,size})=>{
    const raw=Uint8Array.from(Buffer.from(bytes,'base64'));
    const array=size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
    const l=new T.BufferGeometry();l.attributes={...g.attributes};l.setIndex(new T.BufferAttribute(array,1));return l;
 })];
 const rows=verifyLevels(levels,{boundsTolerance:.009,strictlyDecreasing:true});
 report.models[name]={check:true,counts,triangles:rows.map(r=>r.triangles),vertices:src.attributes.position.count};
 console.log(name,counts.length,'parts, identical vertices, triangles',report.models[name].triangles);
}
light.fixes={};
for(const id of ['harbour','receiver']){
  const g=tagged[id](),src=models[id]();
  assert.deepEqual(g.index.array,src.index.array);
  assert.deepEqual(g.attributes.position.array,src.attributes.position.array);
  const distance=id==='harbour'?light.distance.harbour:(await distanceMeshes({receiver:models.receiver},bakeContact({receiver:models.receiver}))).receiver;
  const levels=[g,...distance.map(({bytes,size})=>{
    const raw=Uint8Array.from(Buffer.from(bytes,'base64'));
    const a=size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
    const l=new T.BufferGeometry();l.attributes={...g.attributes};l.setIndex(new T.BufferAttribute(a,1));return l;
  })];
  const {fixes,record}=antenna(id,g,levels,checks);
  report.antennas[id]=record;
  if(id==='harbour')light.fixes[id]=fixes;
  console.log(id,'shaft audit',record.map(x=>[x.count,x.before.length,x.newCount,x.after.length]));
}
console.log('Archive sample',report.sample);
write(work+'metrics.json',JSON.stringify(report,null,2));
if(process.argv.includes('--data-only'))process.exit(0);
const loaders={name:'static',setup(b){
 b.onResolve({filter:/^virtual:(workshop|sample|meter|contact)$/},({path})=>({path:path.slice(8),namespace:'data'}));
 b.onLoad({filter:/.*/,namespace:'data'},({path})=>{
  if(path==='contact')return {contents:archive['scripts/standard-contact.mjs'],loader:'js'};
  if(path==='meter')return {contents:archive['assets/gauge.mjs'],resolveDir:resolve(work+'sample/assets'),loader:'js'};
  return {contents:JSON.stringify(path==='sample'?{sample,report}:light),loader:'json'};
 });
}};
const app=await build({entryPoints:[src+'lesson.mjs'],target:'es2022',format:'iife',charset:'utf8',minify:true,bundle:true,legalComments:'none',
 write:false,loader:{'.glsl':'text'},plugins:[tagger,loaders]});
const insert=app.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const textures=['Diffuse','nor_gl'].map((k,i)=>'<script type="application/octet-stream" id="t'+i+'">'+
  read('assets/surfaces/rusty_metal_04_'+k+'.jpg').toString('base64')+'</script>').join('\n');
const images=['harbour','chest','ration'].map(key=>[key,
 read(out+'after/'+key+'.jpg').toString('base64')]);
const markup=read(src+'lesson.html','utf8').replace('<!--TEXTURES-->',()=>textures)
 .replace('<!--TEXT-->',()=>read(src+'reading.html','utf8')).replace('/*APP*/',()=>insert)
 .replaceAll(/src="pic:(\w+)"/g,(_,key)=>'src="data:image/jpeg;base64,'+new Map(images).get(key)+'"');
const page=markup+'\n<!--\n'+read('node_modules/three/LICENSE','utf8').replaceAll('--','–')+
  '\nRusty Metal 04 • Poly Haven • CC0 • https://polyhaven.com/a/rusty_metal_04\n-->\n';
assert.ok(!page.includes('base64,undefined'));
write(out+'making-of.html',page);
console.log('Viewer size',Math.round(Buffer.byteLength(page)/1024),'KiB');
