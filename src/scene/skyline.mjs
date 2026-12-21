import {sliceStrip,clipStrip} from './visible-range.mjs';
import * as T from 'three';
import {skylineData} from './skyline-city.mjs';
import {SURF} from './skyline-mesh.mjs';
import {basin,basins,facingRows} from './waterfront-faces.mjs';
import {clipSkyline} from './skyline-frustum.mjs';
import vertexShader from '../shaders/skyline.vert.glsl';
import trees from '../shaders/boughs.glsl';
import fragment from '../shaders/skyline.frag.glsl';
import atmosphere from '../shaders/estuary-air.glsl';

// Single-channel paint masks. The signboards in the city still have a
// thickness and a weathered ground coat. The lettering emits no light.
function districtNames(){
  const names=['청명방송국','강빛마을','105','207','강나루','제2보관창고','↑ 청명동 ↗','한솔상가',
    '강변상회','유림시장','늘빛마을','강나루 선착장','청명열병합','동강물산',
    '제2창고 하역장','강변관리실','정문 상가','강빛문구','정비 작업장','경비실','대성철물','관리동','청명해운','하역 1반','강하운송','강빛물류'];
  const c=document.createElement('canvas');
  c.width=768;c.height=128*names.length;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,name] of names.entries()){
    const n=[...name].length;
    const step=Math.min(174,640/n);
    const scaleX=n===3?1.66:1.13;
    ctx.setTransform(scaleX,0,0,1,0,0);
    ctx.font='bold '+(n===3?104:88)+'px "Malgun Gothic",sans-serif';
    [...name].forEach((letter,j)=>ctx.fillText(letter,(384+step*(j-(n-1)*.5))/scaleX,
      128*i+62,step*.914/scaleX));
  }
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  const alpha=new Uint8Array(c.width*c.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3];
  const t=new T.DataTexture(alpha,c.width,c.height,T.RedFormat);
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
  t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;
  return t;
}
export function makeSkyline(u,small=false,prepared){
  const {geometry,shadow}=prepared??skylineData(small);
  const group=new T.Group();
  group.name='청명강 건너편';
  const heights=new T.DataTexture(shadow.data,shadow.width,shadow.height,T.RGFormat);
  heights.magFilter=heights.minFilter=T.LinearFilter;heights.needsUpdate=true;
  const defines=Object.fromEntries(Object.entries(SURF).map(([k,v])=>['DISTRICT_'+k,v]));
  const shader=new T.ShaderMaterial({
    glslVersion:T.GLSL3,defines,uniforms:{...u,districtNames:{value:districtNames()},cityHeights:{value:heights}},
    vertexShader,fragmentShader:atmosphere+'\n'+trees+'\n'+fragment
  });
  shader.name='Riverfront';
  for(const g of geometry){
    const mesh=new T.Mesh(g,shader);
    mesh.name='Estuary '+g.name;
    mesh.matrixAutoUpdate=false;
    group.add(mesh);
  }
  const clip=clipSkyline(group.children);
  const entries=group.children.map(m=>({m,g:m.geometry,rows:facingRows(m.geometry)})).filter(e=>e.rows);
  const areas=new Map();
  for(const {g,rows} of entries)if(g.name.startsWith('quay/')){
    for(const [i,o] of [g,...rows].entries())if(!areas.has(o))
      areas.set(o,sliceStrip(o,16,17,14,o===g?null:basins[i-1]));
  }
  group.userData.cull=camera=>{
    const frustum=clip(camera);
    const row=basin(camera.position);
    for(const {m,g,rows} of entries)if(m.visible){
      m.geometry=row<0?g:rows[row];
      m.visible=clipStrip(frustum,m.geometry,areas.get(m.geometry));
    }
  };
  return group;
}
