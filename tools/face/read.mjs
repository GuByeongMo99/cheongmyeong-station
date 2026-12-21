import * as T from 'three'
export function parse(streams){
 const result={}
 for(const [k,[n,c,t,b64]] of Object.entries(streams)){
   const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
   const value=new ({float32:Float32Array,uint32:Uint32Array,uint16:Uint16Array,uint8:Uint8Array}[t])(u.buffer)
   if(value.length!==n*c)throw Error(k+' invalid')
   result[k]=new T.BufferAttribute(value,c)
 }
 return result
}
export async function texture(url,flip=false){
 const t=await new T.TextureLoader().loadAsync(url)
 t.flipY=flip
 t.anisotropy=4
 return t
}
export function geo(a,names){
 const g=new T.BufferGeometry()
 for(const [name,key] of Object.entries(names))g.setAttribute(name,a[key])
 g.setIndex(new T.BufferAttribute(a.tri.array,1))
 return g
}
export const scale=0.000216
export const toWorld=([x,y,z])=>[x*scale,(600-y)*scale,(590-z)*scale]
export const toWorldVector=([x,y,z])=>[x*scale,-y*scale,-z*scale]
export const toWorldNormal=([x,y,z])=>[x,-y,-z]
