import {toWorld,toWorldNormal,toWorldVector} from './read.mjs'
export function groom({streams,material,addPart,apply,map,png}){
 const a=streams('groom')
 const base={doubleSided:true}
 const mat=material('Brow, lashes and stubble',{roughnessFactor:.82},base)
 const targets=Object.fromEntries(['blink','focus','calm'].map(n=>[n,{pos:apply(a['vellum'+n],toWorldVector)}]))
 function part(prefix,name,role,mat,targets){
  addPart(name,{pos:apply(a[prefix+'p'],toWorld),nrm:apply(a[prefix+'n'],toWorldNormal),tex:a[prefix+'uv'],tri:a[prefix+'tri'],color:a[prefix+'c'],flow:a[prefix+'flow']?apply(a[prefix+'flow'],toWorldNormal):null,mat,targets,props:{role}})
 }
 part('vellum','Brow_Lash_Beard','stubble',mat,targets)
 if(a.lockp){
  const mask=map(hairTexture(png),'Tapered strands','image/png')
  part('lock','Swept_locks','locks',material('Black hair',{baseColorTexture:mask,roughnessFactor:.72},{doubleSided:true,alphaMode:'MASK',alphaCutoff:.29}))
 }
 if(a.strandp)part('strand','Flyaway','fibres',material('Wisps',{roughnessFactor:.65},base))
}

function hairTexture(png){
 const r=a=>{const v=Math.sin(a*123.435+737.3)*4358.541;return v-Math.floor(v)}
 const size=256,H=1024
 const rgba=new Uint8Array(size*H*4*4)
 for(let j=0;j<4;j++){
   for(let a=0;a<86;a++){
    const b=a+j*216,t0=(r(b)-.5)*.94
    const length=.43+.569*(1-Math.pow(r(b+4.52),2.7))
    const base=76+173*r(b+4)
    const amp=.02+.056*r(b+2.5)
    const freq=4.+6.*r(b+7.2)
    const phase=6.28*r(b*3+3.)
    const width=(.76+1.15*r(b+4.18))
    for(let y=0;y<H*length;y++){
     const t=y/H
     const strand=.5+t0*(1.-.35*t)+amp*Math.sin(freq*t+phase)*Math.sin(3.14*t)+.024*Math.sin(9*t+j)
     const center=strand*size
     const rad=width*Math.min(1,(length-t)*4)
     const lum=base*(.94+.06*Math.cos(32.*t+phase*4))
     for(let i=Math.max(0,Math.floor(center-rad));i<Math.min(size,center+rad+1);i++){
      const k=4*(4*size*y+j*size+i)
      const alpha=Math.max(0,Math.min(1,rad+.5-Math.abs(i-center)))
      const prior=rgba[k+3]/255
      const w=alpha/(alpha+prior*(1-alpha)+1e-6)
      const value=Math.round(rgba[k]*(1-w)+w*lum)
      rgba[k]=rgba[k+1]=rgba[k+2]=value
      rgba[k+3]=Math.round((prior+(1-prior)*alpha)*255)
     }
    }
   }
 }
 return png(size*4,H,(x,y)=>{const i=(Math.floor(x*size*4)+Math.floor(y*H)*4*size)*4;return rgba.subarray(i,i+4)})
}
