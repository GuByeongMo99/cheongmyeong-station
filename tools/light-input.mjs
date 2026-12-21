import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {stationMesh,stride} from './station-mesh.mjs';
import {SUN,skylight,sunlight,solarRadius,shaft,surfaces,apertures} from '../src/scene/daylight.mjs';
export function lightingInput(profile){
  const {a,b,c,ambient,direct,close,verts,rays,blocks,probes,faces,canopy}=stationMesh(profile);
  const header=Buffer.alloc(104+apertures.length*20);
  [0x434D0004,a.width,a.height,b.width,b.height,ambient.length,direct.length,rays.length/12].forEach((n,i)=>header.writeUInt32LE(n,4*i));
  [...SUN,...sunlight,...skylight,solarRadius].forEach((n,i)=>header.writeFloatLE(n,32+4*i));
  header.writeUInt32LE(apertures.length,72);
  const air={...profile.air,depth:2*profile.air.depth};
  [c.width,c.height,close.length,air.width,air.height,air.depth,profile.nearSamples].forEach((v,i)=>header.writeUInt32LE(v,76+i*4));
  apertures.forEach(({y,x0,x1,z0,z1},j)=>[y,x0,x1,z0,z1].forEach((n,i)=>header.writeFloatLE(n,104+20*j+4*i)));
  const charts=new Float32Array((ambient.length+direct.length+close.length)*16);
  for(const [i,t] of [...ambient,...direct,...close].entries()){
    charts.set([t.x,t.y,t.w,t.h,...t.p,...t.du,...t.dv,...t.n],16*i);
  }
  if(!charts.every(Number.isFinite)||!rays.every(Number.isFinite))throw Error('Non-finite light input');
  const input=Buffer.concat([header,Buffer.from(charts.buffer),Buffer.from(rays.buffer)]);
  const vertex=Buffer.from(verts.buffer);
  const meta={a,b,c,air,stride,blocks,probes,materials:Object.keys(surfaces),vertices:verts.length/stride,
    sunlight,skylight,sun:SUN,solarRadius,shaft,apertures,profile};
  meta.hash=createHash('sha256').update(input).update(vertex).update(JSON.stringify(meta))
    .update(readFileSync('tools/irradiance.cpp','utf8').replaceAll('\r','')).digest('hex');
  // Derived coordinates for instanced, non-occluding details. The original
  // baker input and its checksum remain identical to the approved study.
  const projectors={};
  for(const [key,kind] of [['platform','platform'],['track','trackBed'],['bore','boreBed']]){
    const plane=faces.find(f=>f.kind===kind&&f.n.y>.999&&f.length>(kind==='boreBed'?30:50));
    const pack=t=>t?[...t.p,...t.du,...t.dv,t.x+.5,t.y+.5,t.w-1,t.h-1]:null;
    projectors[key]=[pack(plane.broad),pack(plane.fine)];
  }
  // The original proxy triangles and vertex packing remain byte for byte
  // the same for the tracer. The renderer omits their ranges so the new
  // cases cannot intersect a duplicate shell, including the depth pass.
  const casters=[];
  let base=0;
  for(const f of faces){
    const end=base+f.vertices.length;
    if(f.caster){
      if(casters.at(-1)?.[1]===base)casters.at(-1)[1]=end;
      else casters.push([base,end]);
    }
    base=end;
  }
  return {input,vertex,meta,projectors,casters,canopy};
}
export const profiles={
  test:{quality:.48,sharp:48,paths:24,bounces:2,sunSamples:12,nearSamples:12,air:{width:96,height:144,depth:12}},
  detail:{quality:.74,sharp:88,paths:96,bounces:3,sunSamples:28,nearSamples:32,air:{width:160,height:240,depth:20}},
  full:{quality:1,sharp:128,paths:768,bounces:5,sunSamples:100,nearSamples:96,air:{width:224,height:336,depth:32}}
};
