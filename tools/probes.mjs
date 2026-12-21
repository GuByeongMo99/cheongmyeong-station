// Direct-light blockers stay exactly as approved. Sample both hemispheres
// of a regular 3D field for lightweight plants, moss and scattered pieces.
import {existsSync,mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {DataUtils} from 'three';
import {availableParallelism} from 'node:os';
import {compile,run} from './compiler.mjs';
import {lightingInput,profiles} from './light-input.mjs';
const name=process.argv[2]||'full';
if(!Object.hasOwn(profiles,name))throw Error('Expected test, detail or full');
const base=name==='full'?'assets':'.work/light/'+name;
const {input,meta}=lightingInput(profiles[name]);
const {hash}=JSON.parse(readFileSync(base+'/bake.json'));
if(hash!==meta.hash)throw Error('The light study and probe geometry must agree');
const [width,height,depth,spp]=name==='full'?[64,128,28,512]:name==='detail'?[40,84,20,96]:[24,52,14,32];
const low=[-6.48,-.51,.028],range=[7.73,18.84,7.98];
// Pack a matching pair of tunnel hemispheres beside the originals. Keep
// the active 3D sampler count fixed and preserve full resolution in each.
const boreLow=[-2.54,49.42,-1.287],boreRange=[7.62,20.69,4.916];
const offset=104+input.readUInt32LE(72)*20;
const header=Buffer.from(input.subarray(0,offset));
const chartCount=4*depth;
const start=offset+64*(header.readUInt32LE(20)+header.readUInt32LE(24)+header.readUInt32LE(84));
for(const [at,x] of [[4,width*2],[8,height*chartCount/2],[12,1],[16,1],[20,chartCount],[24,0],
  [76,1],[80,1],[84,0],[88,2],[92,2],[96,2],[100,1]])header.writeUInt32LE(x,at);
const rects=new Float32Array(chartCount*16);
for(let i=0;i<chartCount;i++){
  const tunnel=i>=depth*2,slot=i%(depth*2);
  const origin=tunnel?boreLow:low,span=tunnel?boreRange:range;
  const y=origin[2]+slot%depth*span[2]/(depth-1);
  rects.set([tunnel?width:0,slot*height,width,height,origin[0],y,-origin[1],span[0],0,0,0,0,-span[1],0,slot<depth?1:-1,0],i*16);
}
mkdirSync('.work',{recursive:true});
const file='.work/'+name+'-plants.bin',out='.work/'+name+'-plants-raw.bin';
writeFileSync(file,Buffer.concat([header,Buffer.from(rects.buffer),input.subarray(start)]));
const binary=process.platform==='win32'?'.work/baker.exe':'.work/baker';
const build=!existsSync(binary)||['tools/compiler.mjs','tools/irradiance.cpp'].some(p=>statSync(p).mtimeMs>statSync(binary).mtimeMs);
const workers=Math.min(12,Math.max(1,Number(process.argv[3]||availableParallelism()-3)));
run(build?compile():binary,[file,out,String(spp),String(profiles[name].bounces),String(workers),'1']);
const raw=readFileSync(out);
const values=new Float32Array(raw.buffer,raw.byteOffset,width*height*chartCount*4);
if(!values.every(x=>Number.isFinite(x)&&x>=0&&x<=2))throw Error('Unexpected probe energy');
const compressed=gzipSync(Buffer.from(Uint16Array.from(values,DataUtils.toHalfFloat).buffer),{level:8});
writeFileSync(base+'/volume.bin',compressed);
writeFileSync(base+'/volume.json',JSON.stringify({width:2*width,height,depth,low,range,boreLow,boreRange,spp,hash,compressed:compressed.length},null,2)+'\n');
console.log('Volume bytes',compressed.length);
