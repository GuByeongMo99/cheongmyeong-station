import * as T from 'three';
import {rails,railLevel,nearestRail} from './grille.mjs';
import {seeded} from './kit.mjs';

// Individual pinnate fronds, heart-shaped ivy and grass are three-dimensional
// instances. They originate at the exposed mortar, soil and real roof lip.
const point=(x,y,s)=>new T.Vector3(x,y,-s);
const up=point(0,1,0);
const green=(color,k)=>color.map(x=>x*k);
export function growth(batch,ground,small){
  const next=seeded(3300845),r=(a=0,b=1)=>a+(b-a)*next();
  const TAU=Math.PI*2;
  const stalk=[.137,.153,.019];
  function fern(x,y,s,size,count,ledge=false){
    const base=point(x,y,s);
    const start=r(0,TAU);
    for(let k=0;k<count;k++){
      const angle=start+k*2.399963;
      const range=size*r(.46,.91);
      const tall=size*r(.53,1.34);
      const reach=point(Math.cos(angle),0,Math.sin(angle)).multiplyScalar(range);
      if(ledge)reach.x=Math.abs(reach.x)*.82+size*.28;
      if(base.x+reach.x< -6.34)reach.x=Math.abs(reach.x)*.52;
      const bend=size*r(.33,.83);
      const bendAxis=point(-Math.sin(angle),0,Math.cos(angle));
      const hue=r(.0,1.);
      const baseColor=[.048+hue*.075,.146+hue*.138,.008+hue*.008];
      function at(t){
        const q=base.clone().addScaledVector(reach,t*(.50+.50*t));
        q.y+=tall*(1.84*t-.952*t*t)-bend*t*t*t;
        q.addScaledVector(bendAxis,size*.044*Math.sin(t*4.9+k));
        return q;
      }
      let a=base;
      const n=Math.max(7,Math.ceil(size*(small?10.2:13.5)));
      const width=r(.123,.203)*size;
      const roll=r(-.72,.72);
      for(let j=1;j<=n;j++){
        const t=j/n,b=at(t);
        batch.rod('STALK',a,b,(.0097-.0065*t)*size,green(stalk,.88+.5*t));
        if(t>.155)for(const side of [-1,1]){
          const h=t-(side===1?.29:.09)/n;
          const p=at(h),tangent=at(h+.026).sub(at(h-.026)).normalize();
          const lateral=bendAxis.clone().applyAxisAngle(tangent,roll+Math.sin(3.79*t+k)*.31);
          const dir=lateral.multiplyScalar(side).addScaledVector(tangent,.37+.46*t);
          dir.y+=.08-.58*t+r(-.13,.135);
          const len=Math.max(.021,width*Math.pow(Math.sin(h*3.121),.75)*(1.26-.47*h)*r(.76,1.18));
          const color=green(baseColor,r(.71,1.21)*(.59+.71*t));
          const face=tangent.clone().cross(dir).normalize().multiplyScalar(-side);
          if(face.y<-.2)face.negate();
          batch.plant('FERN',p,dir,len*r(.19,.327),len,color,face,r(-.35,.24),r(.64,1.55));
        }
        a=b;
      }
      batch.plant('FERN',a,a.clone().sub(at(.94)),size*.026,size*.121,green(baseColor,1.21));
    }
  }
  // The stair remains easy to see between the cascades.
  fern(-6.54,3.534,7.343,1.264,10,true);
  fern(-6.47,3.097,8.162,1.086,7,true);
  fern(-6.476,2.36,8.592,.79,4,true);
  fern(-6.485,1.262,8.805,.891,5,true);
  fern(-5.165,.557,8.784,1.209,8);
  fern(-4.486,.324,9.23,.92,7);
  fern(-4.472,.09,7.264,.377,6);
  fern(-3.453,.026,7.57,.34,5);
  fern(-2.886,.014,8.392,.432,5);
  fern(-5.822,.014,5.286,.248,4);
  fern(-6.71,.342,9.808,1.334,7);
  fern(-4.887,.121,7.51,.453,5);
  fern(-4.01,.119,7.833,.37,6);
  function vine(source,target,joints,spread,density,dark){
    const wave=r(0,TAU);
    const phase=r(-.65,.65);
    let a=source;
    for(let i=1;i<=joints;i++){
      const t=i/joints,pt=source.clone().lerp(target,t);
      const ease=Math.sin(t*Math.PI);
      pt.x+=spread*ease*(.73+.53*Math.cos(7.2*t+wave));
      pt.y+=ease*Math.sin(8.3*t+phase)*.093;
      pt.z+=spread*ease*Math.sin(6.8*t+phase);
      batch.rod('STALK',a,pt,.0127-.007*t,[.113,.082,.024]);
      const v=i*2.399963+wave;
      for(let j=0;j<density;j++){
        const center=a.clone().lerp(pt,r(.19,.97));
        const ang=v+j*2.28419+r(-.23,.23);
        const dir=point(Math.cos(ang),r(-1.3,.15),Math.sin(ang));
        const len=r(.085,.224)*(1.33-t*.63);
        const color=green([.064,.168,.013],r(.64,1.76)*dark);
        color[0]*=r(.57,1.52);color[1]*=r(.867,1.27);
        batch.plant('IVY',center,dir,len*r(.63,.96),len,color,point(.7,.31,-.43),r(-1.22,1.22),r(.66,1.27));
      }
      a=pt;
    }
  }
  for(let i=0;i<10;i++){
    const s=5.67+i*.285;
    const h=s<7.45?3.597:3.077;
    vine(point(-6.49,h-.05,s),point(-6.26,h-r(.69,2.478),s+r(-.26,.46)),14,.121,1,r(.78,1.17));
  }
  for(let i=0;i<8;i++){
    const s=r(6.37,10.862);
    vine(point(rails[1],railLevel-.129,s),point(-6.047+r(-.3,.14),r(3.034,4.33),s+.16),18,.237,1,.97);
  }
  // Backlit canopy above the grille, where the primary shadow casters
  // are the larger leaves and branches already present in the CPU bake.
  for(let i=0;i<23;i++){
    const s=r(6.11,11.742),x=r(-6.448,-3.019);
    if(x> -4.23&&s<9.879&&s>7.1)continue;
    const startX=nearestRail(x,s);
    vine(point(startX,railLevel,s),point(x+r(-.67,.82),r(6.04,6.8),s+r(-.86,.59)),9,.218,2,r(.87,1.41));
  }
  function tuft(x,y,s,H){
    const center=point(x,y,s);
    const n=Math.ceil(r(9,24));
    const col=[r(.023,.106),r(.088,.232),r(.003,.026)];
    for(let j=0;j<n;j++){
      const angle=r(0,TAU),k=r(.08,.98),dir=point(k*Math.sin(angle),r(.48,1.16),k*Math.cos(angle));
      const base=center.clone().addScaledVector(point(dir.x,0,-dir.z),.097*H);
      batch.plant('BLADE',base,dir,r(.025,.089)*H,r(.42,1.37)*H,green(col,r(.42,1.283)),up,r(-.42,.36),r(.36,1.31));
    }
    if(y<.05)ground.stamp(x,s,H*.52,H*.413,0,.74);
  }
  for(let i=0;i<76;i++){
    const angle=r(-2.16,1.67);
    const x=-5.27+2.49*Math.cos(angle),s=8.71+1.651*Math.sin(angle);
    if(x> -6.23&&x< -2.44)tuft(x,.0,s,r(.054,.179));
  }
  for(let i=0;i<21;i++)tuft(r(-6.3,-5.933),.0,r(3.49,7.71),r(.059,.161));
  for(let i=0;i<8;i++)tuft(r(-3.528,-2.81),.0,r(5.91,6.423),r(.068,.167));
  for(const [x,y,s] of [[-6.402,3.543,6.09],[-6.417,3.655,6.833],[-6.398,3.418,7.776],[-6.518,2.756,8.609]]){
    for(let i=0;i<9;i++)tuft(x,y,s+r(-.186,.22),r(.072,.195));
  }
  // Long, naturally backlit fronds rooted on the return of the broken
  // concrete. A rising arch sags under the weight of the outer leaflets.
  function arch(origin,reach,lift,hang,breadth,twist){
    const mid=t=>origin.clone().addScaledVector(reach,t*(.67+.33*t))
      .addScaledVector(up,lift*(1.-(1.-t)**2)-hang*t*t*t);
    const bend=point(-reach.z,0,reach.x).normalize();
    let prev=origin;
    for(let j=1;j<=24;j++){
      const t=j/24,b=mid(t);
      batch.rod('STALK',prev,b,.014-.011*t,green(stalk,1.52-.38*t));
      if(j>3)for(const side of [-1,1]){
        const u=t-(side===1?.011:.027);
        const center=mid(u);
        const tangent=mid(u+.015).sub(mid(u-.015)).normalize();
        const wing=bend.clone().multiplyScalar(side).applyAxisAngle(tangent,twist-.561*u+.26*Math.sin(u*3.46));
        const d=wing.addScaledVector(tangent,.41+.52*u);
        d.y-=.311+.44*u;
        const length=breadth*Math.pow(Math.sin(Math.PI*u),.679)*r(.894,1.083);
        const tone=green([.095,.207,.012],(.83+.35*u)*r(.82,1.17));
        const face=d.clone().cross(tangent).normalize();
        if(face.y<0)face.negate();
        batch.plant('FERN',center,d,length*r(.181,.234),length,tone,face,r(-.16,.16),r(.83,1.33));
      }
      prev=b;
    }
  }
  arch(point(-6.563,2.21,8.633),point(1.359,0,.248),.72,.701,.234,.16);
  arch(point(-6.531,2.247,8.612),point(1.213,0,.736),.545,.919,.248,-.271);
  arch(point(-6.554,1.487,8.772),point(1.129,0,.32),.521,.834,.176,.57);
  arch(point(-5.128,.59,8.654),point(.918,0,.76),.725,.661,.134,.338);
  // Moss breaks the perimeter of the grout near the foot of the wall.
  for(let i=0;i<563;i++){
    const s=r(3.86,8.04),size=r(.012,.084);
    batch.item('MOSS',r(-6.34,-6.19),r(.001,.012),s,size,size*.744,size*r(.68,1.47),
      green([.045,.073,.008],r(.54,1.54)),r(),r(),r());
  }
}
