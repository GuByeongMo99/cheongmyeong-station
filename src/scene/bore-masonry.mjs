import * as T from 'three';
import {seeded} from './kit.mjs';
import {point,yaw,xyz,kitPoint,BORE as b} from './bore-plan.mjs';
import {sweep} from './sweep.mjs';
import {manhole} from './daylight.mjs';

// Modelled in unrolled cross-section / distance coordinates. Inward-facing
// triangles and their cut edges use identical vertices in WebGL and in the BVH.
export function skin(){
  const p=[],n=[];
  function face(a,b,c,na,nb,nc){
    const normal=new T.Vector3().crossVectors(new T.Vector3(...b).sub(new T.Vector3(...a)),new T.Vector3(...c).sub(new T.Vector3(...a)));
    if(normal.lengthSq()<1e-14)return;
    normal.normalize();
    p.push(...a,...b,...c);n.push(...(na||normal),...(nb||normal),...(nc||normal));
  }
  function quad(a,b,c,d){face(a,b,c);face(c,d,a)}
  function finish(k,kind,tint){
    if(!p.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    k.tag(kind);k.put(g,0,0,0,1,1,1,tint);
    p.length=n.length=0;
  }
  return {face,quad,finish};
}
export function place(k,d,u,y,w,h,depth,shade,twist=0,tilt=0,roll=0){
  const [x,s]=point(d,u);
  k.box(x,y,s,w,h,depth,shade,[tilt,yaw(d)+twist,roll,'YXZ']);
}
const half=Math.PI/2,spring=b.spring,R=b.arch;
function cross(d,t,r=R){
  // t is an angle on the arch and an arc length / R on its straight legs.
  const a=Math.max(-half,Math.min(half,t));
  return xyz(d,r*Math.sin(a),spring+r*Math.cos(a)-Math.abs(t-a)*R);
}
function ray(d,t){
  const a=Math.max(-half,Math.min(half,t)),x=-Math.sin(a);
  return [x*Math.cos(yaw(d)),-Math.cos(a),-x*Math.sin(yaw(d))];
}
function archRings(k,rnd){
  // Cast-section arch with an actual rebate, chamfered inner return and
  // exposed cut face on either side of the cave-in.
  const bot=half+(spring-b.bed+.145)/R;
  for(let j=0;j<11;j++){
    const d=b.start+j*2.8;
    const a=j===4?-.99:j===5?-1.17:0,h=j===4?.26:j===5?.82:0;
    const rib=skin();
    const profile=[[-.104,2.409],[-.104,2.293],[-.075,2.257],[.076,2.257],[.104,2.29],[.104,2.409]];
    for(const [lo,hi] of (a?[[-bot,a],[h,bot]]:[[-bot,bot]])){
      const steps=[lo,...Array.from({length:33},(_,i)=>-half+i*Math.PI/32).filter(t=>t>lo+.003&&t<hi-.003),hi];
      const p=(t,i)=>cross(d+profile[i][0],t,profile[i][1]);
      for(let i=1;i<profile.length;i++){
        for(let l=1;l<steps.length;l++){
          const start=steps[l-1],end=steps[l];
          rib.quad(p(start,i-1),p(start,i),p(end,i),p(end,i-1));
        }
      }
      if(a)for(const t of [lo,hi]){
        if(Math.abs(t)>half)continue;
        for(let i=2;i<profile.length;i++){
          if(t===lo)rib.face(p(t,0),p(t,i),p(t,i-1));
          else rib.face(p(t,0),p(t,i-1),p(t,i));
        }
      }
    }
    rib.finish(k,'boreRib',.68+.085*rnd());
    k.tag('boreRib');
    for(const side of [-1,1]){
      place(k,d,side*2.247,-1.07,.285,.55,.54,.58);
      place(k,d,side*2.266,-.797,.246,.095,.379,.61);
      if(j>6)continue;
      // Recessed anchor shoes and studs around the circumferential joints.
      for(const a of [1.35,1.04,.72,.39,.10]){
        if((j===4||j===5)&&a<=Math.abs(side<0?(j===4?-.99:-1.17):(j===4?.26:.82))+.068)continue;
        const t=side*a,r=2.249;
        k.tag('borePlate');
        place(k,d,r*Math.sin(t),spring+r*Math.cos(t),.15,.016,.122,.70+.16*rnd(),0,0,-t);
        for(const v of [-.043,.043]){
          const u=r*Math.sin(t)+v*Math.cos(t),y=spring+r*Math.cos(t)-v*Math.sin(t);
          k.rod(kitPoint(d,u,y),kitPoint(d,u-.026*Math.sin(t),y-.026*Math.cos(t)),.012,.79);
        }
        k.tag('boreRib');
      }
    }
  }
}
function inspection(k,edge){
  // Taper the lining up to the four sides of a rectangular daylight well.
  const {x0,x1,z0,z1,y:top}=manhole;
  const skin0=skin(),high=4.15;
  const corner=(v)=>{
    const a=(v.t+.842)/.933,z=(v.d-53.20)/2.2;
    return [x0+a*(x1-x0),high,z1+z*(z0-z1)];
  };
  for(const [a,c] of edge)skin0.quad(c.p,a.p,corner(a),corner(c));
  skin0.finish(k,'boreRib',.636);
  const x=(x0+x1)/2,s=-(z0+z1)/2,w=x1-x0,L=z1-z0;
  k.tag('boreRib');
  for(const sign of [-1,1]){
    k.box(x+sign*(w/2+.113),(high+top)*.5,s,.226,top-high,L+.45,.64);
    k.box(x,(high+top)*.5,s+sign*(L/2+.112),w,top-high,.224,.58);
  }
  // Two narrow rails carry the rain grille. A few bars are torn out or sagging.
  k.tag('borePlate');
  for(const dz of [-L/2+.046,L/2-.046])k.box(x,4.215,s+dz,w-.008,.142,.089,.69);
  for(let j=0;j<20;j++){
    const xx=x0+.063+j*.12;
    if(j===4||j===6)continue;
    if(j===5||j===7){
      sweep(k,'borePlate',[[xx,4.306,s+L/2],[xx,4.19,s+.24],[xx-.068,3.91,s-.14],[xx-.064,3.84,s-.24]],.021,.69,{sides:7});
    }else k.box(xx,4.306,s,.023,.059,L,.64);
  }
  for(let i=0;i<3;i++)k.box(x,4.344,s-.55+i*.55,w,.022,.024,.73);
}
function wayfinding(k){
  // A bent enamel egress plate. Its local x axis points along increasing d,
  // so the arrow faces back toward the service stairs on the left wall.
  const d=57.683,u=-2.294,y=.608,w=.864,h=.268;
  const path=new T.Shape();
  path.moveTo(-.431,-.098);path.lineTo(-.413,-.134);path.lineTo(.397,-.134);
  path.quadraticCurveTo(.43,-.134,.431,-.101);path.lineTo(.431,.111);
  path.quadraticCurveTo(.43,.134,.404,.134);path.lineTo(-.408,.134);
  path.quadraticCurveTo(-.431,.134,-.431,.111);path.closePath();
  const g=new T.ExtrudeGeometry(path,{depth:.009,bevelEnabled:true,bevelSize:.0022,bevelThickness:.0021,bevelSegments:1,curveSegments:4});
  const uv=[],p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),v=p.getY(i),z=p.getZ(i);
    const curl=Math.max(0,-x-1.27*v-.416);
    if(z>.008)uv.push(.5+x/w,.5+v/h);else uv.push(-1,-1);
    p.setXYZ(i,x+.016*curl,v,z+curl*curl*1.47);
  }
  g.computeVertexNormals();g.setAttribute('surfaceUV',new T.Float32BufferAttribute(uv,2));
  const [x,s]=point(d,u);
  const turn=new T.Quaternion().setFromEuler(new T.Euler(0,yaw(d)+half,-.047,'YXZ'));
  k.tag('waymark');k.put(g,x,y,s,1,1,1,.91,turn);
  const at=(a,h,z)=>{
    const offset=new T.Vector3(a,h,z).applyQuaternion(turn);
    return [x+offset.x,y+offset.y,s-offset.z];
  };
  k.tag('borePlate');
  for(const side of [-1,1]){
    k.box(...at(side*.329,0,-.044),.063,.225,.087,.67,turn);
    for(const j of [-1,1]){
      const a=side*.335,t=j*.098;
      if(side===-1&&j===-1)continue;
      k.rod(at(a,t,-.018),at(a,t,.021),.0082,.82);
    }
  }
}
export function boreMasonry(k){
  const rnd=seeded(270119),inner=skin(),lip=skin(),lower=skin();
  // Row spacing tightens at the shattered crown. Only the chipped lip is
  // irregular. Sealed cast segments stay continuous to both ends of the tube.
  const rows=[50,50.79,51.61,52.4,53.2,53.74,54.4,54.92,55.4,56.15,56.94,57.76,58.51,59.22];
  for(let j=0;j<=25;j++)rows.push(59.61+j*.24);
  rows.push(66,68.52,71,75.5,79.26,b.end);
  const angles=[-half-(spring-b.bed+.17)/R,-half];
  for(let j=1;j<32;j++)angles.push(-half+j*Math.PI/32);
  angles[9]=-.842;angles[18]=.091;
  angles.push(half,half+(spring-b.bed+.17)/R);
  // Match irradiance samples on the shared vertices of the curved lining.
  // Creases at the arch feet retain their own contact charts.
  for(let i=rows.length-1;i>0;i--){
    const start=rows[i-1],span=rows[i]-start;
    const n=Math.ceil(span/(start>=69?.94:.244));
    for(let j=n-1;j>0;j--)rows.splice(i,0,start+span*j/n);
  }
  const leg=(spring-b.bed+.17)/R;
  for(let j=1;j<13;j++){
    angles.splice(1,0,-half-j*leg/13);
    angles.splice(angles.length-1,0,half+j*leg/13);
  }
  const grid=rows.map((d,i)=>angles.map((t,j)=>{
    const rock=d>=59.61&&d<=65.61&&Math.abs(t)<1.42;
    const T=t+(rock?(rnd()-.5)*.064:0);
    const D=d+(rock?(rnd()-.5)*.174:0);
    return {idx:i*100+j,d:D,t:T,p:cross(D,T),n:ray(D,T)};
  }));
  const rim=new Map();
  function triangle(a,c,e){
    const d=(a.d+c.d+e.d)/3,t=(a.t+c.t+e.t)/3;
    if(d>=53.20&&d<=55.4&&t>=-.842&&t<=.091)return;
    // A broad diagonal loss of lining tapering into splinters at either end.
    const q=(d-62.68)/2.795,r=(t+.246-.164*q)/.972;
    if(d>59.68&&d<65.52&&q*q+r*r<1+.116*Math.cos(d*12+t*5)+.08*Math.cos(t*17+d*3.3)+.083*(rnd()-.5))return;
    inner.face(a.p,c.p,e.p,a.n,c.n,e.n);
    for(const [v,w] of [[a,c],[c,e],[e,a]]){
      const tag=Math.min(v.idx,w.idx)*10000+Math.max(v.idx,w.idx);
      if(rim.has(tag))rim.delete(tag);else rim.set(tag,[v,w]);
    }
  }
  for(let i=1;i<grid.length;i++)for(let j=1;j<angles.length;j++){
    const a=grid[i-1][j-1],c=grid[i][j-1],e=grid[i][j],f=grid[i-1][j];
    if(i%2===j%2){triangle(a,c,e);triangle(e,f,a)}
    else{triangle(a,c,f);triangle(f,c,e)}
  }
  inner.finish(k,'boreLiner',.79);
  const open=[];
  for(const [a,c] of rim.values()){
    if(a.d<50.01||c.d>81||Math.abs(a.t)>1.65||Math.abs(c.t)>1.65)continue;
    if(a.d<57){open.push([a,c]);continue}
    for(const v of [a,c]){
      v.u??=cross(v.d+(rnd()-.5)*.16,v.t+(rnd()-.5)*.082,R+.084+.117*rnd());
      v.v??=cross(v.d+(rnd()-.5)*.254,v.t+(rnd()-.5)*.092,R+.344+.18*rnd());
      // Return flange extending away from the opening so the sky is only
      // visible through a solid-edged break even at grazing angles.
      v.w??=cross(v.d+(v.d-62.68)*.082,v.t+.074*(v.t+.24),R+.52+rnd()*.19);
      // Continue up through rubble fill, the collapsed roadbed and asphalt.
      // The daylight opening is much smaller than the missing inner lining.
      if(!v.cut){
        const along=v.d-62.68,across=v.t+.246;
        const x=-.86+1.512*across+.146*along+.143*Math.cos(v.d*3.61-v.t*5);
        const s=62.54+.886*along+.258*across;
        const at=(f,h,r)=>[v.w[0]*(1-f)+x*f+r*(rnd()-.5),h+.184*r*(rnd()-.5),
          v.w[2]*(1-f)-s*f+r*(rnd()-.5)];
        v.cut=[v.w,at(.148,4.61,.255),at(.594,4.984,.357),
          at(.836,5.356,.204),at(.916,5.43,.094),at(1.,5.59,.065),at(1.02,5.79,.069)];
      }
    }
    lip.quad(c.p,a.p,a.u,c.u);
    lower.quad(c.u,a.u,a.v,c.v);lower.quad(c.v,a.v,a.w,c.w);
    for(let j=1;j<a.cut.length;j++){
      const inside=j===4||j===5?lip:lower;
      inside.quad(c.cut[j-1],a.cut[j-1],a.cut[j],c.cut[j]);
    }
  }
  lip.finish(k,'boreScar',.88);lower.finish(k,'boreMud',.88);
  inspection(k,open);
  wayfinding(k);
  archRings(k,rnd);
  k.tag('boreRib');
  place(k,b.end,0,1.07,5.2,5.85,.18,.33);
}
