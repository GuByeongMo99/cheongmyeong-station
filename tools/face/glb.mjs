import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {dest,tmp} from './node.mjs'
import {scale,toWorld,toWorldVector,toWorldNormal} from './read.mjs'
import {deflateSync} from 'node:zlib'
import {BufferGeometry,BufferAttribute,Vector3} from 'three'

const gl={asset:{version:'2.0',generator:'Cheongmyeong • Portrait study'},scene:0,scenes:[{name:'Cheongmyeong',nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],materials:[],textures:[],images:[],buffers:[]}
const binary=[]
let cursor=0
export function view(buf,target){
 const byteLength=buf.byteLength
 const padded=Buffer.alloc((byteLength+3)&~3)
 Buffer.from(buf.buffer,buf.byteOffset,byteLength).copy(padded)
 binary.push(padded)
 const h=gl.bufferViews.push({buffer:0,byteOffset:cursor,byteLength,target})-1
 cursor+=padded.length
 return h
}
function acc(arr,width,requireBounds=false,target=34962){
 const bufferView=view(arr,target)
 const a={bufferView,componentType:arr instanceof Uint16Array?5123:arr instanceof Uint32Array?5125:5126,count:arr.length/width,type:['','SCALAR','VEC2','VEC3','VEC4'][width]}
 if(requireBounds){
  const max=Array(width).fill(-Infinity),min=Array(width).fill(Infinity)
  for(let i=0;i<arr.length;i++){
   const j=i%width
   max[j]=Math.max(max[j],arr[i]);min[j]=Math.min(min[j],arr[i])
  }
  a.max=max;a.min=min
 }
 if(!Number.isInteger(a.count)||!a.count)throw Error('invalid array')
 return gl.accessors.push(a)-1
}
export function map(rgb,name,mimeType='image/jpeg'){
 const source=gl.images.push({name,mimeType,bufferView:view(rgb)})-1
 return {index:gl.textures.push({source})-1}
}
export function material(name,pbr,extra={}){
 return gl.materials.push({name,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.7,...pbr},...extra})-1
}
export function addPart(name,{pos,nrm,tex,tri,color,targets,mat,flow,props={}}){
 const attributes={POSITION:acc(pos,3,true),NORMAL:acc(nrm,3)}
 if(tex)attributes.TEXCOORD_0=acc(tex,2)
 if(color)attributes.COLOR_0=acc(color,3)
 if(flow)attributes._GROOMFLOW=acc(flow,3)
 if(gl.materials[mat].normalTexture&&tex){
  const geom=new BufferGeometry()
  geom.setAttribute('position',new BufferAttribute(pos,3))
  geom.setAttribute('normal',new BufferAttribute(nrm,3))
  geom.setAttribute('uv',new BufferAttribute(tex,2))
  geom.setIndex(new BufferAttribute(new Uint32Array(tri),1))
  geom.computeTangents()
  const tan=geom.getAttribute('tangent')
  const a=new Vector3()
  for(let i=0;i<tan.count;i++){
    const q=tan.getX(i)**2+tan.getY(i)**2+tan.getZ(i)**2
    if(!(q>.99)){
      a.fromBufferAttribute(geom.attributes.normal,i)
      a.cross(Math.abs(a.y)<.93?new Vector3(0,1,0):new Vector3(1,0,0)).normalize()
      tan.setXYZW(i,a.x,a.y,a.z,1)
    }
  }
  attributes.TANGENT=acc(tan.array,4)
 }
 const indices=acc(pos.length/3<65536?new Uint16Array(tri):new Uint32Array(tri),1,false,34963)
 const primitive={attributes,indices,material:mat}
 const item={name,primitives:[primitive]}
 if(targets){
  item.weights=Object.keys(targets).map(()=>0)
  item.extras={targetNames:Object.keys(targets)}
  primitive.targets=Object.values(targets).map(({pos,nrm})=>{
   const a={POSITION:acc(pos,3,true)}
   if(nrm)a.NORMAL=acc(nrm,3)
   return a
  })
 }
 const mesh=gl.meshes.push(item)-1
 const id=gl.nodes.push({name,mesh,extras:props})-1
 gl.scenes[0].nodes.push(id)
 return id
}
export function streams(dir){
 const base=resolve(tmp,dir)
 const config=JSON.parse(readFileSync(resolve(base,'config.json')))
 return Object.fromEntries(Object.entries(config).map(([k,[n,c,t]])=>{
  const a=readFileSync(resolve(base,k+'.bin'))
  return [k,new ({float32:Float32Array,uint32:Uint32Array,uint16:Uint16Array,uint8:Uint8Array}[t])(a.buffer,a.byteOffset,n*c)]
 }))
}
function apply(array,fn){
 const out=new Float32Array(array.length)
 for(let i=0;i<array.length;i+=3)out.set(fn(array.subarray(i,i+3)),i)
 return out
}
function head(){
 const d=streams('sculpt')
 const col=map(readFileSync(resolve(tmp,'skin.jpg')),'Epidermis')
 const mask=map(readFileSync(resolve(tmp,'masks.jpg')),'Occlusion warmth roughness')
 const pores=map(readFileSync(resolve(tmp,'pores.jpg')),'Skin relief')
 const mat=material('Skin',{baseColorTexture:col,metallicRoughnessTexture:mask,roughnessFactor:1},{normalTexture:{...pores,scale:.75},occlusionTexture:{...mask,strength:.86}})
 const targets={}
 for(const name of ['blink','focus','calm'])targets[name]={pos:apply(d[name],toWorldVector),nrm:apply(d['n'+name],toWorldNormal)}
 const id=addPart('Face',{pos:apply(d.loc,toWorld),nrm:apply(d.normal,toWorldNormal),tex:d.tex,tri:d.tri,targets,mat,props:{role:'face'}})
 return id
}

// Minimal lossless writer for a procedurally synthesized iris and sclera.
export function png(w,h,paint){
 const be=n=>{const a=Buffer.alloc(4);a.writeUInt32BE(n>>>0);return a}
 const chunk=(name,data)=>{
  let a=Buffer.concat([Buffer.from(name),data]),v=-1
  for(const b of a){v^=b;for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0)}
  return Buffer.concat([be(data.length),a,be(~v)])
 }
 const rows=Buffer.alloc((w*4+1)*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const rgba=paint((x+.5)/w,(y+.5)/h)
  const i=1+y*(w*4+1)+4*x
  for(let k=0;k<4;k++)rows[i+k]=Math.min(255,Math.max(0,Math.round(rgba[k]??255)))
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([be(w),be(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function eyePaint(u,v){
 const x=(u-.5)*180,y=(v-.5)*120,angle=Math.atan2(y,x)
 const r=Math.hypot(x,y)/26.4,cos=Math.cos,sin=Math.sin
 const noise=(sin(x*121.2-y*95.3)*4312.6)%1
 const venule=Math.pow(Math.max(0,cos(42*angle+sin(y*.38+x*.073)+.2*sin(x+y))),21)*smooth(1.45,2.75,r)*.22
 const edge=smooth(1.08,2.96,r),occlusion=.82+.18*smooth(-24,12,y)
 const outer=occlusion*(1-.28*edge)
 const sclera=[187*outer,178*outer-38*edge-venule*132,175*outer-36*edge-venule*120]
 const radial=angle+.008*sin(6*r+4*angle)+.003*sin(angle*16+r*16)
 const fibers=(cos(radial*76)*.45+cos(radial*157+sin(r*14))*.31+sin(radial*55+cos(r*6))*.41+sin(radial*278)*.23+cos(radial*29)*.47)
 const collarette=Math.exp(-Math.pow((r-.53-.034*sin(22*angle)-fibers*.02)/.04,2))
 const f=(1+.24*fibers+.09*noise+.16*collarette)*(.87+.3*smooth(-.55,.82,y/25))*(.23+.77*smooth(1,.81,r))
 const iris=[61*f+7,39*f+7,24*f+10]
 const limb=smooth(.955,1.082,r+noise*.013),pupil=smooth(.392,.445,r+fibers*.008)
 return iris.map((m,i)=>((m-6)*pupil+6)*(1-limb)+sclera[i]*limb+noise*2)
}
function eyes(){
 const iris=map(png(1024,512,eyePaint),'Umber iris','image/png')
 const mat=material('Cornea',{baseColorTexture:iris,roughnessFactor:.285})
 const n=64,m=36
 for(const side of [-1,1]){
  const pos=[],tex=[],tri=[],nrm=[],color=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const x=i/n*152-76, y=j/m*92-43
   const h=x*side
   const r=3.3*Math.exp(-((h/28)**2+((y-2)/24)**2))
   const z=180.8+h*.267+h*h*.0059+y*y*.0065-r
   const margin=Math.max(0,Math.abs(x)-68)
   const rim=Math.max(0,Math.abs(y)-26)
   pos.push(...toWorld([139*side+x,570+y,z+margin*.41+rim*.35]))
   const nx=side*(.016+.0139*h+1.1*r*h/(28*28)),ny=-(.0148*y+1.1*r*(y-2)/(24*24))
   const top=-18+.0062*h*h-.095*h-1.35*side
   const low=16.2-.0033*h*h-.024*h-1.25*side
   const shadow=smooth(-3,19,y-top),wet=smooth(-2,6,low-y)
   const corner=smooth(25,62,Math.abs(h)),red=smooth(35,61,-h)+.72*smooth(37,63,h)
   const oc=(.25+.75*shadow)*(.55+.45*wet)*(1-.54*corner)
   color.push(oc*(1+red*.56),oc*(1-red*.46),oc*(1-red*.44))
   const l=Math.hypot(nx,ny,1)
   nrm.push(nx/l,ny/l,1/l)
   tex.push(.5+(x-.8*side)/180,.5+(y+2.)/120)
   if(i<n&&j<m){const a=i+j*(n+1);tri.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
  }
  addPart('Eye_'+(side<0?'R':'L'),{pos:new Float32Array(pos),nrm:new Float32Array(nrm),tex:new Float32Array(tex),color:new Float32Array(color),tri,mat,props:{role:'eye',side}})
 }
}
function mouth(){
 const pos=[],nrm=[],tri=[]
 for(let i=0;i<=22;i++){
  const x=(i/22-.5)*246
  for(const y of [857,933]){
   pos.push(...toWorld([x,y,133+x*x*.003]))
   nrm.push(0,0,1)
  }
  if(i<22){const j=i*2;tri.push(j,j+1,j+2,j+2,j+1,j+3)}
 }
 addPart('Oral_cavity',{pos:new Float32Array(pos),nrm:new Float32Array(nrm),tri,mat:material('Inside mouth',{baseColorFactor:[.035,.009,.007,1]})})
}
function animate(id,times,values,name){
 const input=acc(new Float32Array(times),1,true,null)
 const output=acc(new Float32Array(values.flat()),1,false,null)
 delete gl.bufferViews[gl.accessors[input].bufferView].target
 delete gl.bufferViews[gl.accessors[output].bufferView].target
 const channels=gl.nodes.map((item,node)=>gl.meshes[item.mesh].weights?.length===3?{sampler:0,target:{node,path:'weights'}}:null).filter(Boolean)
 ;(gl.animations??=[]).push({name,channels,samplers:[{input,output,interpolation:'LINEAR'}]})
}
function write(path){
 gl.buffers.push({byteLength:cursor})
 const json=Buffer.from(JSON.stringify(gl))
 const meta=Buffer.alloc((json.length+3)&~3,32);json.copy(meta)
 const le=n=>{const buf=Buffer.alloc(4);buf.writeUInt32LE(n>>>0);return buf}
 const bytes=Buffer.concat([Buffer.from('glTF'),le(2),le(28+meta.length+cursor),le(meta.length),Buffer.from('JSON'),meta,le(cursor),Buffer.from('BIN\0'),...binary])
 writeFileSync(path,bytes)
 console.log('GLB',(bytes.length/1048576).toFixed(2),'MiB',gl.meshes.length,'primitives',gl.meshes.reduce((a,m)=>a+gl.accessors[m.primitives[0].indices].count/3,0),'triangles')
}
const faceNode=head();eyes();mouth()
if(existsSync(resolve(tmp,'groom','config.json'))){
 const {groom}=await import('./groom.mjs')
 groom({material,streams,addPart,apply,map,png})
}
if(existsSync(resolve(tmp,'coat','config.json'))){
 const {coat}=await import('./coat.mjs')
 coat({material,streams,addPart,apply,map,png})
}
animate(faceNode,[0,.7,.76,.797,.825,.895,1.01,1.52,2],[[0,0,0],[0,0,0],[.58,0,0],[1,0,0],[1,0,0],[.4,0,0],[0,0,0],[0,0,0],[0,0,0]],'Blink')
animate(faceNode,[0,.54,1.35,2.1,2.95,3.42,4],[[0,0,0],[.14,.83,0],[.19,1,0],[0,.2,0],[0,0,.72],[.08,0,.9],[0,0,0]],'Listen')
write(resolve(tmp,'Cheongmyeong.glb'))
