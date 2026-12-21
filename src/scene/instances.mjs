import * as T from 'three';
import {railSeat} from './rail-seat.mjs';
import {BORE} from './bore-plan.mjs';
import {spall} from './spall.mjs';
import {facets} from './facets.mjs';
import {seeded} from './kit.mjs';
export const TYPES={
  GRIT:200,CHIP:201,DRY:202,TWIG:203,BALLAST:204,FERN:205,IVY:206,BLADE:207,STALK:208,
  STUD:209,SCREW:210,IRON:211,PLASTER:212,MOSS:213,PETAL:214,RUST:215,PAPER:216,GRAVEL:217,PAD:218
};
function meshData(points,uv){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}
function rock(seed,faces,top){
  const r=seeded(seed);
  let g=faces===0?new T.IcosahedronGeometry(.58,0):new T.CylinderGeometry(top,.53,1,faces,1);
  if(g.index)g=g.toNonIndexed();
  const a=g.getAttribute('position'),cache=new Map();
  for(let i=0;i<a.count;i++){
    let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    const tag=[x,y,z].map(x=>Math.round(x*300)).join(',');
    if(!cache.has(tag))cache.set(tag,[x*(.76+.45*r())+.11*(r()-.5),y*(.79+.32*r()),z*(.65+.57*r())]);
    a.setXYZ(i,...cache.get(tag));
  }
  g.computeVertexNormals();
  return g;
}
function blade(type,compact=false){
  // X spans the leaf, Y runs from petiole to tip. A raised midrib and two
  // separate wing slopes keep a real silhouette when viewed from the side.
  const spec={
    litter:[.016,.276,.41,.609,.583,.824,.958,.895,1,.833,.91,.731,.757,.514,.42,.236,.087,.021],
    ivy:[.09,.91,.87,1.04,.63,.71,.39,.31,.14,.016],
    fern:[.07,.74,1,.91,.86,.78,.57,.39,.025],
    grass:[.89,1,.91,.81,.55,.29,.025],
    petal:[.07,.358,.65,.748,.9,.76,.949,.929,.823,.877,.527,.419,.246,.138],
    paper:[1,1,.98,.95,1]
  };
  const widths=spec[type];
  const vert=[],uv=[];
  function add(j,x){
    const t=j/(widths.length-1);
    let w=widths[j],h=t;
    const left=x<0?-1:1;
    const f=Math.abs(x);
    if(type==='ivy'&&j===1)h-=.194*f;
    if(type==='ivy'&&j===3)h-=.103*f;
    let z=type==='litter'?.052*Math.sin(7*t+.5)+.063*f+.059*x*t:
      type==='fern'?.114*Math.sin(t*3.1)-.053*t*t-.067*w*f:
      type==='grass'?.328*t*t-.044*w*f:
      type==='paper'?.049*Math.sin(5*t-1.46)+.046*f*t:
      .082*Math.sin(t*3.33)-.072*w*f+.026*x*t;
    if(type==='petal')z+=.13*f*t;
    if(type==='litter'||type==='petal'){
      w*=.946+.075*Math.cos(34.*t+left*2.12)+.068*Math.sin(10.*t-left);
      h+=.0241*f*Math.sin(37.*t+left);
      z+=.021*f*Math.sin(t*26.+left)+.017*Math.sin(t*8.+left*2.4);
    }
    const asym=.968+.072*Math.sin(5*t+left);
    vert.push(x*w*.5*asym+.046*Math.sin(t*4.41),h,z);
    uv.push(x*w,t);
  }
  if(compact){
    // Keep both sloping wings of each leaf. Four cross-sections retain its
    // tip and widest point at the smaller output size.
    const intervals=type==='grass'?2:type==='litter'?4:3;
    const cuts=Array.from({length:intervals+1},(_,i)=>Math.round((widths.length-1)*i/intervals));
    for(let i=1;i<cuts.length;i++){
      const j=cuts[i-1],k=cuts[i];
      for(const x of [-1,0]){
        add(j,x);add(j,x+1);add(k,x+1);
        add(j,x);add(k,x+1);add(k,x);
      }
    }
    return meshData(vert,uv);
  }
  for(let j=0;j<widths.length-1;j++)for(const side of [-1,1]){
    if(side===1){
      add(j,0);add(j,1);add(j+1,1);
      add(j,0);add(j+1,1);add(j+1,0);
    }else{
      add(j,-1);add(j,0);add(j+1,0);
      add(j,-1);add(j+1,0);add(j+1,-1);
    }
  }
  return meshData(vert,uv);
}
// Preserve the actual end radii and the taper of the long pieces. Extra
// cross-sections and the underside of a pin are not resolved at distance.
function economyFitting(type){
  if(type==='PAD')return railSeat(true);
  if(type==='STUD')return new T.LatheGeometry([[.497,0],[.471,.37],[.352,.971],[.001,1]]
    .map(p=>new T.Vector2(...p)),6);
  if(type==='STALK')return new T.CylinderGeometry(.4,.56,1,4,1,true);
  if(type==='TWIG')return new T.CylinderGeometry(.31,.56,1,4,1,true);
  if(type==='SCREW')return new T.CylinderGeometry(.49,.48,1,5);
  if(type==='RUST')return new T.CylinderGeometry(.485,.5,1,5);
  return null;
}
function cap(){
  const g=new T.LatheGeometry([[0.,0.],[.497,0.],[.485,.32],[.401,.88],[.324,.97],[.197,1.],[.001,1.]]
    .map(a=>new T.Vector2(...a)),10);
  return g;
}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=vec(0,1,0);
// A reflected camera cannot see through the water. Sort only the mixed
// cells once; both mesh levels and all colours use the very same permutation.
// Keep every above-water vertex, including stones which straddle the line.
export function orderWater(mesh,g,alternate){
  const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array,n=mesh.count;
  const a=g.attributes.position,b=alternate.attributes.position;
  const order=[],submerged=[];
  const level=BORE.water-.001;
  function high(p,i){
    const x=m[i+1],y=m[i+5],z=m[i+9],d=m[i+13];
    for(let j=0;j<p.count;j++)if(x*p.getX(j)+y*p.getY(j)+z*p.getZ(j)+d>=level)return true;
    return false;
  }
  for(let i=0;i<n;i++){
    const j=i*16;
    if(m[j+13]>level+.4||high(a,j)||a!==b&&high(b,j))order.push(i);else submerged.push(i);
  }
  const keep=order.length;
  if(keep>0&&keep<n){
    const x=m.slice(),y=c.slice();
    let index=0;
    for(const group of [order,submerged])for(const i of group){
      m.set(x.subarray(i*16,i*16+16),index*16);
      c.set(y.subarray(i*3,i*3+3),index*3);index++;
    }
  }
  return keep;
}
export function flock(clusters){
  const geometries=new Map(),groups=new Map(),tally={};
  function define(type,geo,range=29){
    const id=TYPES[type];
    geo.setAttribute('itemType',new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(id),1));
    const leaf=({DRY:'litter',FERN:'fern',PETAL:'petal',IVY:'ivy',BLADE:'grass'})[type];
    const stone=['GRIT','BALLAST','GRAVEL','MOSS'].includes(type);
    const light=leaf?blade(leaf,true):stone?new T.OctahedronGeometry(.59):economyFitting(type);
    if(light)light.setAttribute('itemType',new T.BufferAttribute(new Float32Array(light.getAttribute('position').count).fill(id),1));
    geometries.set(type,{geo,range,light});
    tally[type]=0;
  }
  define('PAD',railSeat(),17);
  define('GRAVEL',rock(67202,0),15);
  define('GRIT',rock(233,0),12);
  define('CHIP',rock(217,6,.38),17);
  define('PLASTER',rock(8333,5,.28),20);
  define('BALLAST',rock(5713,0),27);
  define('DRY',blade('litter'),19);
  define('PETAL',blade('petal'),12);
  define('PAPER',blade('paper'),20);
  define('TWIG',new T.CylinderGeometry(.31,.56,1,5),16);
  define('FERN',blade('fern'),22);
  define('IVY',blade('ivy'),28);
  define('BLADE',blade('grass'),18);
  define('MOSS',rock(128,0),16);
  define('STALK',new T.CylinderGeometry(.4,.56,1,6),25);
  define('RUST',new T.CylinderGeometry(.485,.5,1,7),32);
  define('STUD',cap(),22);
  define('SCREW',new T.CylinderGeometry(.49,.48,1,8),13);
  define('IRON',new T.BoxGeometry(1,1,1),28);
  const q=new T.Quaternion(),m=new T.Matrix4(),sc=vec(),loc=vec(),axis=vec(),a=vec(),b=vec();
  function commit(name,position,scale,color,quat){
    const station=-position.z;
    const span=['GRIT','BALLAST','CHIP','DRY','MOSS'].includes(name)?3.24:6.;
    const key=name+'/'+Math.floor(station/span)+(span<4?'/'+Math.floor(position.x/3.9):'');
    if(!groups.has(key))groups.set(key,{name,matrices:[],colors:[]});
    const cluster=groups.get(key);
    m.compose(position,quat,scale);
    cluster.matrices.push(...m.elements);
    cluster.colors.push(color[0],color[1],color[2]);
    tally[name]++;
  }
  function item(name,x,y,s,width,height,depth,color,rx=0,ry=0,rz=0){
    q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    loc.set(x,y,-s);sc.set(width,height,depth);
    commit(name,loc,sc,color,q);
  }
  function rod(name,start,end,diameter,color){
    axis.subVectors(end,start);const d=axis.length();
    if(d<.0001)return;
    q.setFromUnitVectors(up,axis.multiplyScalar(1/d));
    loc.lerpVectors(start,end,.5);sc.set(diameter,d+diameter*.41,diameter);
    commit(name,loc,sc,color,q);
  }
  function plant(name,base,direction,width,length,color,tip=up,roll=0,curl=1){
    axis.copy(direction).normalize();
    a.crossVectors(axis,tip);
    if(a.lengthSq()<.00001)a.crossVectors(axis,vec(1,0,0));
    a.normalize();
    if(roll)a.applyAxisAngle(axis,roll);
    b.crossVectors(a,axis).normalize();
    q.setFromRotationMatrix(m.makeBasis(a,axis,b));
    sc.set(width,length,length*curl);
    commit(name,base,sc,color,q);
  }
  function upload(material,small,solid=material){
    const root=new T.Group(),cells=[];
    const fullTo={GRIT:5.23,GRAVEL:6.74,BALLAST:12.12,MOSS:6.55,STALK:5.09,TWIG:5.11,DRY:7.39,PETAL:5.73,BLADE:7.08,FERN:9.21,IVY:10.72};
    const rendering=new Map([...geometries].map(([k,{geo,range,light}])=>{
      const cut=!small&&(k==='BALLAST'||k==='GRAVEL')?facets(spall(geo,8371+TYPES[k])):null;
      return [k,{geo:facets(geo),range,light:facets(light),cut}];
    }));
    let instances=0,triangles=0;
    for(const {name,matrices,colors} of groups.values()){
      const {geo,range,light,cut}=rendering.get(name);
      const count=matrices.length/16;
      const sealed=['PAD','BALLAST','GRIT','GRAVEL','MOSS','CHIP','PLASTER','IRON','SCREW','TWIG','RUST','STALK'].includes(name);
      const mesh=new T.InstancedMesh(geo,sealed?solid:material,count);
      mesh.name=name;
      if(sealed&&solid!==material)mesh.userData.cutMaterial=material;
      mesh.userData.fullCount=count;
      mesh.userData.fullTo=fullTo[name]??0;
      mesh.userData.normalGeometry=geo;
      mesh.userData.cutGeometry=cut;
      mesh.userData.compactGeometry=light||geo;
      mesh.userData.economy=({GRIT:.21,GRAVEL:.45,BALLAST:.64,CHIP:.57,DRY:.7,MOSS:.65})[name]||1;
      mesh.userData.fitting=['PAD','RUST','SCREW','IRON','STUD'].includes(name);
      mesh.instanceMatrix.array.set(matrices);
      mesh.instanceColor=new T.InstancedBufferAttribute(Float32Array.from(colors),3);
      if(['GRIT','GRAVEL','BALLAST','MOSS','CHIP','PLASTER'].includes(name)){
        mesh.userData.aboveWater=orderWater(mesh,geo,light||geo);
      }
      mesh.computeBoundingSphere();
      mesh.frustumCulled=true;
      mesh.userData.cull=range*(small?.76:1);
      root.add(mesh);cells.push(mesh);
      instances+=count;
      triangles+=count*(geo.index?.count||geo.getAttribute('position').count)/3;
    }
    function cull(camera,enabled,keepFittings=false,eco=false){
      root.visible=enabled||keepFittings;
      if(!root.visible)return;
      for(const mesh of cells){
        if(!enabled&&!mesh.userData.fitting){mesh.visible=false;continue}
        const sphere=mesh.boundingSphere;
        const {cull,fullCount,economy,normalGeometry,compactGeometry}=mesh.userData;
        // Visibility follows angular size. A 4× scope must recover the
        // leaves, fasteners and ballast that are now large enough to see.
        const distance=sphere.distanceToPoint(camera.position)/Math.max(1,camera.zoom||1);
        const fineFitting=mesh.userData.fitting||mesh.name==='TWIG'||mesh.name==='STALK';
        // Measure the projected scale from the closest point on the
        // cell, not its centre. Keep the original draw range and every
        // instance, even where leaf ridges or stone facets go subpixel.
        const reach=mesh.userData.fullTo;
        const nearest=reach&&mesh.boundingBox?mesh.boundingBox.distanceToPoint(camera.position)/Math.max(1,camera.zoom||1):distance;
        const farSmall=reach&&nearest>reach;
        const compact=mesh.name==='PAD'?distance>(eco?3.8:7.87):eco?(distance>2.4||economy===1&&!fineFitting):farSmall||distance>Math.max(6.8,cull*.518);
        const chipped=!eco&&nearest<2.82&&mesh.userData.cutGeometry;
        mesh.geometry=compact?compactGeometry:chipped||normalGeometry;
        mesh.visible=distance<cull*(eco&&economy<1?.55:mesh.userData.fitting?1.54:1.226);
        mesh.count=eco?Math.ceil(fullCount*economy):fullCount;
      }
    }
    return {root,cull,tally,instances,triangles,cells:cells.length};
  }
  function visit(types,consume){
    const mat=new T.Matrix4();
    for(const {name,matrices} of groups.values()){
      if(!types.includes(name))continue;
      for(let i=0;i<matrices.length;i+=16)consume(name,mat.fromArray(matrices,i),geometries.get(name).geo);
    }
  }
  // The contact passes above use full precision. Convert only when the
  // next consumer would upload exactly these 32-bit arrays.
  function collect(buffers){
    const result=[];
    for(const {name,matrices,colors} of groups.values()){
      const transforms=new Float32Array(matrices),paint=new Float32Array(colors);
      buffers.add(transforms.buffer);buffers.add(paint.buffer);
      result.push({name,matrices:transforms,colors:paint});
    }
    return result;
  }
  if(clusters)for(const c of clusters){
    groups.set(groups.size,c);
    tally[c.name]+=c.matrices.length/16;
  }
  return {item,rod,plant,visit,upload,collect};
}
