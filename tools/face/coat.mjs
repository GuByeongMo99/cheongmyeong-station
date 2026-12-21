import {toWorld,toWorldNormal} from './read.mjs'
function weave(png){
 const seed=(x,y)=>{const k=Math.sin(21.876*x+y*15.238+.87)*43235.892;return k-Math.floor(k)}
 function fbm(x,y,n){
  const i=Math.floor(x*n),j=Math.floor(y*n)
  let u=x*n-i,v=y*n-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  const s=(a,b)=>seed((a+n)%n,(b+n)%n)
  return (1-v)*(s(i,j)*(1-u)+s(i+1,j)*u)+v*(s(i,j+1)*(1-u)+s(i+1,j+1)*u)
 }
 return png(512,512,(u,v)=>{
  const rough=seed(u*512,v*512)
  const broad=fbm(u,v,6)*.31+fbm(u,v,14)*.31+fbm(u,v,39)*.23+fbm(u,v,91)*.15
  const a=Math.sin(2*Math.PI*74*u),b=Math.sin(2*Math.PI*77*v)
  const twill=.5+.25*Math.cos(2*Math.PI*(37*u-39*v))+.16*a+.09*b
  const fleck=fbm(u,v,125)>.79?17:0
  const sum=160+58*broad+42*rough+22*twill+fleck
  return [sum,sum-1,sum-2]
 })
}
export function coat({streams,material,addPart,apply,map,png}){
 const a=streams('coat')
 const diffuse=map(weave(png),'Cotton weave','image/png')
 const mat=material('Ripstop cotton',{baseColorTexture:diffuse,roughnessFactor:.86},{doubleSided:true})
 const trim=material('Stitching',{roughnessFactor:.94},{doubleSided:true})
 const metal=material('Blackened brass',{roughnessFactor:.395,metallicFactor:.61},{doubleSided:true})
 for(const [key,name,idx] of [['cloth','Jacket_Collar_Webbing',mat],['metal','Fasteners',metal],['trim','Lockstitches',trim]]){
  addPart(name,{pos:apply(a[key+'p'],toWorld),nrm:apply(a[key+'n'],toWorldNormal),tex:idx===mat?a[key+'uv']:null,tri:a[key+'tri'],color:a[key+'c'],mat:idx,props:{role:key}})
 }
}
