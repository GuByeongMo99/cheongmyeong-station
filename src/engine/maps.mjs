import * as T from 'three';
import data from 'virtual:station';
import {joinMesh,decodeCorners} from './mesh-stream.mjs';
import {drawQuayInk} from '../scene/quay-ink.mjs';
import {drawOutpostSigns} from '../scene/outpost-signs.mjs';

export function asset(id){
  const el=document.getElementById('asset-'+id);
  if(!el)throw Error('Missing local asset '+id);
  const b64=el.textContent;
  el.remove();
  let bytes;
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(b64);
  else{
    const bin=atob(b64);
    bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  }
  return bytes;
}
async function unzip(id){
  const bytes=asset(id);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
function texture(bytes,grid,format=T.RGBAFormat,type=T.UnsignedByteType){
  const t=new T.DataTexture(bytes,grid.width,grid.height,format,type);
  t.minFilter=t.magFilter=T.LinearFilter;
  t.generateMipmaps=false;t.needsUpdate=true;
  return t;
}
function typePlate(){
  const label=document.createElement('canvas');label.width=768;label.height=288;
  const ctx=label.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 210px "Malgun Gothic", sans-serif';
  [...'청명역'].forEach((ch,i)=>ctx.fillText(ch,133+i*251,139));
  // Two separate masks in one texture. Keep the station name in alpha.
  // Red carries a small generic 40 W ink stamp for the glass, leaving the
  // number of texture units used by the station material unchanged.
  const {width,height}=label;
  const b=ctx.getImageData(0,0,width,height).data;
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle='#fff';
  ctx.font='bold 89px Arial, sans-serif';
  ctx.fillText('FL40S  /  D',width*.5,89);
  ctx.font='bold 58px "Malgun Gothic", sans-serif';
  ctx.fillText('주광색   40 W',width*.5,185);
  ctx.fillRect(151,139,465,6);
  const ink=ctx.getImageData(0,0,width,height).data;
  // A third independent mask for the enamel wayfinding plate. The
  // station is about 12 metres away along the track from this sign.
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle='#fff';
  ctx.beginPath();
  for(const [i,[x,y]] of [[37,142],[116,52],[116,105],[186,105],[186,179],[116,179],[116,232]].entries()){
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fill();
  ctx.font='bold 108px "Malgun Gothic",sans-serif';
  ctx.fillText('청명역',367,138);
  ctx.font='bold 82px Arial,sans-serif';
  ctx.fillText('12 m',639,144);
  const atlas=document.createElement('canvas');
  const w=atlas.width=2048,h=atlas.height=1024;
  const g=atlas.getContext('2d',{willReadFrequently:true});
  const read=()=>g.getImageData(0,0,w,h).data;
  // G holds a full-resolution copy of the waymark and the exterior signs.
  g.drawImage(label,0,0);drawQuayInk(g);
  const way=read();
  drawOutpostSigns(g,w,h);
  const posters=read();
  function fit(pixels){
    ctx.putImageData(new ImageData(pixels,width,height),0,0);
    g.clearRect(0,0,w,h);g.drawImage(label,0,0,w,h);
    return read();
  }
  const tubes=fit(ink),name=fit(b);
  const bytes=new Uint8Array(name.buffer,name.byteOffset,name.byteLength);
  for(let i=0;i<bytes.length;i+=4){bytes[i]=tubes[i+3];bytes[i+1]=way[i+3];bytes[i+2]=posters[i]}
  const t=new T.DataTexture(bytes,w,h,T.RGBAFormat);
  t.flipY=true;t.generateMipmaps=true;t.needsUpdate=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.anisotropy=4;return t;
}
export async function getStation(){
  const [shapes,light,field,sky,vessel,landing,walk,wharf,elements,shade]=await Promise.all([unzip(data.mesh),unzip(data.light),unzip(data.field),unzip(data.sky),unzip(data.clearance),unzip(data.landing),unzip(data.walkLight),unzip(data.wharfLight),unzip(data.elements),unzip(data.plazaLight)]);
  const grid=data.meta.boatGrid;
  if(vessel.byteLength!==grid.width*grid.height*grid.depth)throw Error('Invalid hull field');
  const hull=new T.Data3DTexture(new Uint8Array(vessel),grid.width,grid.height,grid.depth);
  hull.format=T.RedFormat;hull.minFilter=hull.magFilter=T.LinearFilter;hull.needsUpdate=true;
  const cell=data.meta.pierGrid;
  if(landing.byteLength!==cell.width*cell.height*cell.depth)throw Error('Invalid landing field');
  const pier=new T.Data3DTexture(new Uint8Array(landing),cell.width,cell.height,cell.depth);
  pier.format=T.RedFormat;pier.minFilter=pier.magFilter=T.LinearFilter;pier.needsUpdate=true;
  const deckGrid=data.meta.deckGrid;
  if(walk.byteLength!==deckGrid.width*deckGrid.height*2)throw Error('Invalid floor-light map');
  const walkway=texture(new Uint8Array(walk),deckGrid,T.RGFormat);
  walkway.generateMipmaps=true;walkway.minFilter=T.LinearMipmapLinearFilter;walkway.anisotropy=2;
  const lawn=data.meta.plazaGrid;
  if(shade.byteLength!==lawn.width*lawn.height*2)throw Error('Invalid plaza solar map');
  const plaza=texture(new Uint8Array(shade),lawn,T.RGFormat);
  plaza.minFilter=plaza.magFilter=T.NearestFilter;
  const clouds=texture(new Uint8Array(sky),data.meta.cloudInfo,T.RGFormat);
  clouds.wrapS=T.RepeatWrapping;clouds.generateMipmaps=true;clouds.minFilter=T.LinearMipmapLinearFilter;
  const {width,height,depth}=data.meta.volume;
  if(field.byteLength!==width*height*depth*16)throw Error('Invalid 3D probe field');
  const volume=new T.Data3DTexture(new Uint16Array(field),width,height,2*depth);
  volume.type=T.HalfFloatType;volume.format=T.RGBAFormat;
  volume.minFilter=volume.magFilter=T.LinearFilter;volume.needsUpdate=true;
  const {a,b,c,air,vertices,stride}=data.meta;
  const n=a.width*a.height;
  const solarEnd=n*12+b.width*b.height;
  const nearEnd=solarEnd+c.width*c.height;
  const byteCount=nearEnd+air.width*air.height*air.depth;
  if(shapes.byteLength!==vertices*stride*4||light.byteLength!==byteCount)
    throw Error('Unexpected station asset length');
  const buffer=new T.InterleavedBuffer(joinMesh(shapes,stride),stride);
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(decodeCorners(elements,data.meta.corners,vertices),1));
  const add=(name,count,at)=>g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,count,at));
  add('position',3,0);add('normal',3,3);add('baseColor',3,6);
  add('ambientCoord',2,9);add('sunCoord',2,11);add('sunRect',4,13);
  add('typeCoord',2,17);add('surfaceID',1,19);add('nearCoord',2,20);
  const airMap=new T.Data3DTexture(new Uint8Array(light,nearEnd),air.width,air.height,air.depth);
  airMap.format=T.RedFormat;airMap.minFilter=airMap.magFilter=T.LinearFilter;airMap.needsUpdate=true;
  return {geometry:g,airMap,volume,clouds,hull,pier,walkway,plaza,wharf:new Uint8Array(wharf),meta:data.meta,
    diffuse:texture(new Uint16Array(light,0,n*4),a,T.RGBAFormat,T.HalfFloatType),
    shape:texture(new Uint8Array(light,n*8,n*4),a),
    sun:texture(new Uint8Array(light,n*12,b.width*b.height),b,T.RedFormat),
    contact:texture(new Uint8Array(light,solarEnd,c.width*c.height),c,T.RedFormat),
    plate:typePlate()};
}
