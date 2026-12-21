import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Coatings use linear reflectance, followed by a finish code. Fine lettering
// is rendered on the component, and moves through shadow and mirrors with it.
export const paint={
  steel:[.31,.335,.352,1], zinc:[.507,.503,.43,1], gun:[.115,.126,.128,1],
  worn:[.139,.099,.076,3], ceramic:[.65,.613,.469,0], brass:[.64,.393,.142,1],
  black:[.014,.017,.016,0],rubber:[.036,.033,.029,0],oxide:[.254,.114,.052,3],
  orange:[.878,.269,.031,2],amber:[.876,.502,.079,2],red:[.482,.049,.021,2],
  mint:[.132,.282,.247,2],copper:[.353,.18,.075,1],bone:[.591,.538,.416,2],
  glow:[1.,.337,.036,5], filament:[1.,.49,.131,6],pilot:[.109,.873,.632,7],
  ruby:[.763,.087,.036,8],live:[.949,.613,.113,9],crt:[.538,.731,.514,10]
};
const labels=['강변  /  수신 전용','여 울','비상 퓨즈','4107   ◆   예비품','통행 금지','전원 차단  •  B-17','신호','01   02   03','배수로 · 경보','01 • SOL','101.5','수신 중','교신소   01'];
export function instrumentMask(){
  const c=document.createElement('canvas');c.width=1024;c.height=128*labels.length;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,txt] of labels.entries()){
    const size=i===1?.7:i===4?.53:i===10?.77:1.;
    ctx.setTransform(1/size,0,0,1,0,0);
    ctx.font=(i===1?'italic 800 ':'bold ')+'103px "Malgun Gothic",sans-serif';
    ctx.fillText(txt,512*size,i*128+59,988*size);
  }
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  const alpha=new Uint8Array(pixels.length/4);
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3];
  const mask=new T.DataTexture(alpha,c.width,c.height,T.RedFormat);
  mask.generateMipmaps=true;mask.minFilter=T.LinearMipmapLinearFilter;
  mask.magFilter=T.LinearFilter;mask.anisotropy=2;mask.needsUpdate=true;
  return mask;
}
const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
const caps=new Map();
export function parts(material){
  const points=[],normals=[],colors=[],st=[],index=[];
  const N=new T.Matrix3(),M=new T.Matrix4(),loc=V(0,0,0),axis=V(0,0,0),q=new T.Quaternion();
  const sc=new T.Vector3(),world=new T.Matrix4();
  function piece(m,g,p,sz,turn,letter=-1){
    if(typeof m==='string')m=paint[m];
    if(turn?.isQuaternion)q.copy(turn);
    else if(turn)q.setFromEuler(new T.Euler(...turn));
    else q.identity();
    M.compose(loc.fromArray(p),q,sc.fromArray(sz)).premultiply(world);
    N.getNormalMatrix(M);
    const start=points.length/3,src=g.attributes;
    for(let i=0;i<src.position.count;i++){
      points.push(...loc.fromBufferAttribute(src.position,i).applyMatrix4(M));
      normals.push(...axis.fromBufferAttribute(src.normal,i).applyMatrix3(N).normalize());
      colors.push(...m);
      st.push(letter<0?-1:src.uv.getX(i),letter<0?-1:(letter+.012+.976*(1-src.uv.getY(i)))/labels.length);
    }
    if(g.index)for(const i of g.index.array)index.push(start+i);
    else for(let i=0;i<src.position.count;i++)index.push(start+i);
  }
  function box(m,p,sz,r=0,turn){
    if(!r)piece(m,cube,p,sz,turn);
    else piece(m,new RoundedBoxGeometry(...sz,1,r),p,[1,1,1],turn);
  }
  function label(m,i,p,w,h,turn){piece(m,plane,p,[w,h,1],turn,i)}
  function rod(m,a,b,r,n=10){
    if(!caps.has(n))caps.set(n,new T.CylinderGeometry(1,1,1,n));
    const v=V(...a),w=V(...b),dir=w.clone().sub(v),l=dir.length();
    const rot=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
    piece(m,caps.get(n),v.lerp(w,.5).toArray(),[r,l,r],rot);
  }
  function wire(m,path,radius,n=6){
    const line=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'centripetal');
    const g=new T.TubeGeometry(line,Math.max(10,path.length*3),radius,n,false);
    piece(m,g,[0,0,0],[1,1,1]);
  }
  function front(m,x,y,z,r,t,n=12){rod(m,[x,y,z],[x,y,z+t],r,n)}
  function bolt(x,y,z,r=.004){
    front('steel',x,y,z,r,r*.641,8);
    box('gun',[x,y,z+r*.647],[r*1.34,r*.286,r*.115],0,[0,0,.64]);
  }
  function finish(name,origin){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('alloy',new T.Float32BufferAttribute(colors,4));
    g.setAttribute('uv',new T.Float32BufferAttribute(st,2));
    g.setIndex(index);g.computeBoundingSphere();
    const m=new T.Mesh(g,material);
    m.name=name;m.applyMatrix4(origin);m.matrixAutoUpdate=false;m.updateMatrix();
    return m;
  }
  function group(p,turn,draw){
    const last=world.clone();
    world.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)).setPosition(...p));
    draw();
    world.copy(last);
  }
  return {piece,box,rod,wire,label,front,bolt,finish,group};
}
