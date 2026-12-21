import * as T from 'three';
import {weather} from '../../src/engine/weather.mjs';
import {coatingMaterial} from '../../src/equipment/parts.mjs';
const vec=(...v)=>new T.Vector3(...v);
export async function samples(){
 const n=1024,pixels=new Uint8Array(n*n*4*8),canvas=document.createElement('canvas');
 canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.setTransform(1,0,0,-1,0,n);
 for(let i=0;i<2;i++){
  const el=document.getElementById('t'+i);
  const bytes=Uint8Array.from(atob(el.textContent),x=>x.charCodeAt(0));
  const img=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),{colorSpaceConversion:'none'});
  ctx.drawImage(img,0,0,n,n);
  pixels.set(ctx.getImageData(0,0,n,n).data,(i?7:1)*n*n*4);
  img.close();el.remove();
 }
 const m=new T.DataArrayTexture(pixels,n,n,8);m.generateMipmaps=true;
 m.wrapS=m.wrapT=T.RepeatWrapping;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
 m.needsUpdate=true;return m;
}
export function studyMaterial(texture){
 const u=Object.fromEntries(Object.entries({
   tunedNumber:997,weatherTex:weather(),materialTex:texture,seconds:2,passID:0,storyStep:2,stage:0,
   clayView:false,reflections:true,layers:vec(1,1,1),warm:0,key:vec(-.585,.813,.537),sun:vec(0,1,0),
   spread:0,press:1,highlightPart:-1,contactMix:1,showPrint:true,probe:0,
 }).map(([k,value])=>[k,{value}]));
 const m=coatingMaterial(u,true);
 function alter(kind,key,src){
    const shader=kind+'Shader';
    if(!m[shader].includes(key))throw Error('Missing shader anchor '+key);
    m[shader]=m[shader].replace(key,()=>src);
 }
 // The study moves complete parts along the Z/Y/X directions; weathering
 // stays fixed to original local coordinates. Carton rest data come from
 // the construction function just before the crumple deformation.
 alter('vertex','in vec4 alloy;',`in vec4 alloy;
   uniform float spread,press,contactMix;
   in float partNumber;
   in vec2 contactPhases;
   in vec3 lift,relaxed,restN;
   flat out float piece;`);
 alter('vertex','vec3 pt=position;',`vec3 pt=mix(relaxed,position,press);
   vec3 originN=mix(restN,normal,press);
   piece=partNumber;`);
 alter('vertex','vec4(pt,1.)','vec4(pt+spread*lift,1.)');
 alter('vertex','normalMatrix*normal','normalMatrix*originN');
 alter('vertex','localN=normal;','localN=originN;');
 alter('vertex','room=contact;',`float shifted = mix(contact,contactPhases.x,smoothstep(0.,.14,spread));
   shifted = mix(shifted,contactPhases.y,smoothstep(.14,1.,spread));
   room=mix(1.,mix(contactPhases.x,shifted,press),contactMix);`);
 alter('fragment','flat in int item;',`flat in int item;
   flat in float piece;
   uniform bool showPrint;
   uniform int probe;
   uniform float highlightPart;`);
 alter('fragment','if(clayView)discard;','if(clayView||!showPrint)discard;');
 alter('fragment','if(clayView){base=',`
   if(probe==1 && item==0 && id!=11) {
     base=paint.rgb;
     metal=id==1?.881:id==3?.46:0.;
     gloss=id==1?.291:id==4?.192:id==2?.348:id==3?.72:id==12?.84:.558;
     n=normalize(N)*(gl_FrontFacing?1.:-1.);
   }
   if(probe==2 || probe==3){
     float k=.55+.45*unit(dot(normalize(N),normalize(vec3(-.3,.71,.6))));
     vec3 mask=mix(vec3(.047,.069,.081),vec3(1.,.528,.079),pow(unit(wear),1.24))*k;
     frag=vec4(probe==2?vec3(room):mask,1.);
     frag=linearToOutputTexel(frag);
     return;
   }
   if(clayView){base=`);
 alter('fragment','frag=vec4(toFilm(radiance*.955),1.);',`
    if(highlightPart>=-.1&&abs(piece-highlightPart)>.4){
      radiance=mix(radiance,vec3(dot(radiance,vec3(.2,.7,.1))),.88)*.123;
    }
    frag=vec4(toFilm(radiance*.955),1.);`);
 return m;
}
