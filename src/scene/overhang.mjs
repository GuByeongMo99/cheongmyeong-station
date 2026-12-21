import * as T from 'three';
import {nearestRail,railLevel} from './grille.mjs';
import {seeded} from './kit.mjs';

// Folded individual leaves. The local coordinate crosses the midrib from -1
// to +1 and advances from petiole to tip. Both sides participate in the bake.
export function blade(seed){
  const r=seeded(seed),p=[],uv=[];
  const roll=(r()-.5)*.33,tip=.088+r()*.166,twist=(r()-.5)*.29;
  const rows=[0,.167,.372,.581,.781,1.];
  const widths=[0,.674,1,.878,.547,0];
  function vert(v){p.push(v[0],v[1],v[2]);uv.push(v[3],v[4])}
  function tri(a,b,c){vert(a);vert(b);vert(c);vert(c);vert(b);vert(a)}
  const cross=rows.map((t,i)=>{
    const z=Math.sin(Math.PI*t)*.124-t*t*tip;
    const mid=Math.sin(Math.PI*t)*roll+t*t*twist;
    const point=[mid,t,z,0,t];
    const edge=side=>{
      const width=widths[i]*(.439+.076*r());
      if(!width)return point;
      return [mid+side*width,t+(r()-.58)*.069,z-width*(.11+.264*r())+twist*t*side,side,t];
    };
    return [edge(-1),point,edge(1)];
  });
  for(let j=1;j<cross.length;j++)for(const side of [0,2]){
    const a=cross[j-1],b=cross[j];
    if(a[side]!==a[1])tri(a[1],a[side],b[1]);
    if(b[side]!==b[1])tri(a[side],b[side],b[1]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('surfaceUV',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}
export function overhang(k,bore=false){
  const rnd=seeded(bore?88271:593371),leaves=Array.from({length:7},(_,i)=>blade(i*18471+6392));
  const stem=new T.CylinderGeometry(.419,.548,1,6);
  const y=new T.Vector3(0,1,0);
  const pos=(x,h,s)=>new T.Vector3(x,h,-s);
  function branch(a,b,r){
    const p=a.clone().lerp(b,.5),d=b.clone().sub(a);
    const q=new T.Quaternion().setFromUnitVectors(y,d.clone().normalize());
    k.tag('branch');
    k.put(stem,p.x,p.y,-p.z,2*r,d.length()+r*.47,2*r,.5+rnd()*.31,q);
  }
  function shoot(p,d,h,w,twist){
    const axis=d.clone().normalize();
    const side=axis.clone().cross(y).normalize().applyAxisAngle(axis,twist);
    const up=side.clone().cross(axis);
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,axis,up));
    k.tag('leaf');
    k.put(leaves[Math.floor(rnd()*leaves.length)],p.x,p.y,-p.z,w,h,w,.39+rnd()*.57,q);
  }
  // Curved boughs taper to new growth. Alternate smaller twigs in clumps
  // instead of placing regularly spaced straight spokes along the stems.
  function limb(points,radius,density=1){
    const curve=new T.CatmullRomCurve3(points.map(p=>pos(...p)),false,'centripetal');
    const n=Math.ceil(curve.getLength()/.248),count=Math.ceil(curve.getLength()*density/.293);
    let prev=curve.getPoint(0);
    for(let i=1;i<=n;i++){
      const t=i/n,b=curve.getPointAt(t);
      branch(prev,b,radius*(1-.914*t));prev=b;
    }
    for(let j=0;j<count;j++){
      const t=(j+.19+.687*rnd())/count;
      const a=curve.getPointAt(t),tan=curve.getTangentAt(t);
      const out=tan.clone().cross(y).normalize().multiplyScalar(j%2?-1:1);
      const len=(.472+.683*rnd())*(1.-.347*t);
      const delta=out.multiplyScalar(len).addScaledVector(tan,len*(.204+.69*rnd()));
      delta.y=.116+rnd()*.48;
      const mid=a.clone().addScaledVector(delta,.47).addScaledVector(tan,.15*(rnd()-.4));
      const end=a.clone().add(delta);end.y-=.22*rnd();
      branch(a,mid,.014*(1-.52*t));branch(mid,end,.0082*(1-.55*t));
      const num=Math.ceil(len*(7.2+4.93*rnd()));
      const hue=rnd();
      for(let m=0;m<num;m++){
        const u=(m+.33+.62*rnd())/num;
        const origin=u<=.47?a.clone().lerp(mid,u/.47):mid.clone().lerp(end,(u-.47)/.53);
        const side=m%2?-1:1;
        const dir=new T.Vector3(-delta.z*side,.53*rnd()-.31,delta.x*side)
          .addScaledVector(delta,.17+u*.75).normalize();
        const length=(.121+.133*rnd())*(1.18-.37*u);
        const petiole=origin.clone().addScaledVector(dir,.016+.026*rnd());
        branch(origin,petiole,.0033);
        shoot(petiole,dir,length,length*(.342+hue*.24+.13*rnd()),(rnd()-.5)*1.76);
      }
    }
  }
  branch(pos(-6.959,5.72,11.866),pos(-6.9,6.32,11.9),.094);
  branch(pos(-6.9,6.32,11.9),pos(-6.68,6.32,11.65),.062);
  branch(pos(-1.34,5.704,6.88),pos(-1.62,6.21,7.13),.064);
  if(bore){
    // Boughs cross the roadbed above the vaulted tunnel. Positions are
    // world x, y and distance north, not screen-facing cards.
    limb([[-2.23,5.62,64.47],[-1.71,5.87,63.57],[-.71,6.11,62.84],[.38,5.95,62.58]],.052,.98);
    limb([[.194,5.44,62.95],[-.16,5.803,62.03],[-.58,5.61,61.25],[-1.316,5.82,60.56]],.048,1.29);
    limb([[-1.92,5.43,63.21],[-1.784,5.061,63.32],[-1.316,4.78,63.56],[-.91,4.72,64.13]],.033,.94);
    limb([[-1.46,5.8,61.03],[-1.52,5.59,60.96],[-1.375,5.164,60.63],[-.99,4.84,60.49]],.029,.88);
    return;
  }
  branch(pos(-6.4,5.66,11.59),pos(-6.68,6.32,11.65),.073);
  limb([[-6.9,6.32,11.9],[-6.31,6.73,10.57],[-5.65,6.84,9.53],[-5.32,6.81,8.12],[-4.54,6.54,7.27]],.074);
  limb([[-6.68,6.32,11.65],[-5.32,6.68,11.12],[-4.05,6.77,11.28],[-3.53,6.59,10.63],[-2.816,6.716,10.67]],.052,1.17);
  limb([[-1.62,6.21,7.13],[-2.31,6.48,7.47],[-3.17,6.58,7.33],[-3.92,6.51,6.44]],.044,.89);
  limb([[-1.774,5.736,10.678],[-1.937,6.194,10.278],[-2.583,6.418,9.867],[-2.76,6.398,9.222]],.037,1.08);
  limb([[-6.31,6.73,10.57],[-6.74,7.18,10.168],[-7.147,7.233,9.286],[-6.963,6.954,8.492]],.043,1.26);
  const trails=[[-5.91,6.787,3.19],[-5.83,7.42,2.88],[-5.64,8.2,1.82],[-5.77,8.52,3.36],[-5.91,8.95,2.31],
    [-5.54,9.46,1.7],[-5.77,9.92,2.55],[-5.69,10.5,.98],[-4.57,11.371,.737],[-5.31,7.34,.86]];
  for(const [x,s,length] of trails){
    const n=Math.ceil(length/.166);
    let a=pos(x,5.82,s),phi=rnd()*Math.PI*2;
    const rail=nearestRail(x,s);
    const anchor=pos(rail,railLevel-.123,s-.07),join=pos((rail+x)*.5,5.819,s+.03);
    branch(anchor,join,.014);branch(join,a,.012);
    const sway=.061+rnd()*.112,turn=.21*(rnd()-.5);
    for(let j=1;j<=n;j++){
      phi+=2.29+.53*rnd();
      const t=j/n;
      const b=pos(x+sway*Math.sin(t*6)+turn*t,5.82-t*length,s+Math.sin(t*7)*.097);
      branch(a,b,.0093-t*.006);
      const d=pos(Math.cos(phi),-.31-rnd(),Math.sin(phi));
      const len=(.136+rnd()*.192)*(1.14-.46*t);
      shoot(b,d,len,len*(.58+.18*rnd()),(rnd()-.5)*2.375);
      a=b;
    }
  }
}
