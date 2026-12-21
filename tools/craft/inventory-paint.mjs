import * as T from 'three';
import {stencils} from '../../src/equipment/stencils.mjs';
import {coatingMaterial} from '../../src/equipment/parts.mjs';
import {weather} from '../../src/engine/weather.mjs';
import {typePlate} from '../../src/engine/maps.mjs';
import {dials} from '../../src/engine/shipwright.mjs';
import {tickets} from '../../src/engine/terminal-print.mjs';

async function layers(){
  // The prop shader samples only four of the station texture layers.
  const n=1024,stride=n*n*4,raw=new Uint8Array(8*stride);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  ctx.setTransform(1,0,0,-1,0,n);
  await Promise.all([0,1,5,7].map(async(j,i)=>{
    const el=document.getElementById('t'+i);
    const b=el.textContent,bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b):Uint8Array.from(atob(b),c=>c.charCodeAt(0));
    const pic=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
    el.remove();ctx.drawImage(pic,0,0,n,n);pic.close();
    raw.set(ctx.getImageData(0,0,n,n).data,j*stride);
  }));
  const tex=new T.DataArrayTexture(raw,n,n,8);
  tex.generateMipmaps=true;tex.anisotropy=4;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
export async function palette(){
  const u=Object.fromEntries(Object.entries({
    tunedNumber:1015,weatherTex:weather(),materialTex:await layers(),seconds:3,passID:0,storyStep:5,
    stage:0,clayView:false,reflections:true,layers:new T.Vector3(1,1,1),warm:0,
    key:new T.Vector3(-.56,.74,.537),sun:new T.Vector3(0,1,0),
    letters:typePlate(),shipArt:dials(),ticketSheet:tickets(),inspectAO:false,dusk:0
  }).map(([k,value])=>[k,{value}]));
  const instance=new Map();
  function material(type){
    if(instance.has(type))return instance.get(type);
    const transit=type==='transit';
    const m=coatingMaterial({...u,stencilSheet:{value:stencils(transit)}},true,
      transit?{TRANSIT:1}:type==='ship'?{ABOARD:1}:{});
    // Enable the actual screen printing on sheet metal under neutral
    // studio lighting. The production TABLE shader normally serves only
    // the hand-held props, whose words live in a separate texture.
    const edit=(anchor,replacement)=>{
      if(!m.fragmentShader.includes(anchor))throw Error('missing material block '+anchor);
      m.fragmentShader=m.fragmentShader.replace(anchor,()=>replacement);
    };
    edit('uniform float warm;','uniform float warm,dusk;\n  uniform bool inspectAO;\n  uniform sampler2D letters,stencilSheet,ticketSheet;');
    edit('#ifndef TABLE\n    #ifdef ABOARD\n    if(item>=301)', '#if 1\n    #ifdef ABOARD\n    if(item>=301)');
    edit('if(clayView){base=',`if(inspectAO){
      frag=linearToOutputTexel(vec4(vec3(room),1.));return;
    }
    if(clayView){base=`);
    instance.set(type,m);
    return m;
  }
  return {u,material};
}
