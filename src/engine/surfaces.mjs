// Adapted from the Haemu pool's texture-array loader. All assets live in the
// offline file. Normals, height and roughness never pass through sRGB decoding.
import * as T from 'three';
import station from 'virtual:station';
import {asset} from './maps.mjs';
import {weather} from './weather.mjs';
const scans=['cracked_concrete_wall','peeling_painted_wall','worn_concrete_floor','rubble'];
const sources=['worn_mossy_plasterwall','rusty_metal_04','concrete_floor_damaged_01','dry_decay_leaves','rough_plaster_broken','weathered_brown_planks'];

function filter(tex,aniso){
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.anisotropy=aniso;tex.needsUpdate=true;
  return tex;
}
async function stack(items,size,large,progress){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});
  ctx.setTransform(1,0,0,-1,0,size);
  const stride=size*size*4;
  const layers=items.length;
  const raw=new Uint8Array(stride*2*layers);
  async function fetchMap(name){
    const bytes=asset(station.textures[name]);
    const bitmap=await createImageBitmap(new Blob([bytes],{type:name.endsWith('.jpg')?'image/jpeg':'image/webp'}),
      {colorSpaceConversion:'none',premultiplyAlpha:'none'});
    ctx.drawImage(bitmap,0,0,size,size);
    bitmap.close();
    progress();
    return ctx.getImageData(0,0,size,size).data;
  }
  for(const [k,name] of items.entries()){
    const col=stride*k,geom=stride*(k+layers);
    // Decode the maps of one surface in parallel. Each draw and readback
    // remains synchronous on the shared canvas. Limit the working set to
    // this layer rather than keeping every 2K image alive until the end.
    const [albedo,normal,har]=await Promise.all([
      fetchMap(name+(large?'_color.webp':'_Diffuse.jpg')),
      fetchMap(name+(large?'_normal.jpg':'_nor_gl.jpg')),
      large?fetchMap(name+'_har.jpg'):null
    ]);
    raw.set(albedo,col);raw.set(normal,geom);
    if(large){
      for(let i=0;i<stride;i+=4){
        raw[col+i+3]=har[i+2]; // roughness
        raw[geom+i+2]=har[i]; // height
        raw[geom+i+3]=har[i+1]; // micro-occlusion
      }
    }
  }
  c.width=c.height=1;
  return filter(new T.DataArrayTexture(raw,size,size,2*layers),4);
}
export async function surfaceMaps(small){
  const status=document.getElementById('phase');
  let count=0;
  function progress(){status.textContent='표면을 불러오는 중  '+(++count)+' / 24'}
  const [large,base]=await Promise.all([
    stack(scans,small?1024:2048,true,progress),stack(sources,small?512:1024,false,progress)
  ]);
  status.textContent='승강장에 빛을 채우는 중';
  return {large,base,weather:weather()};
}
