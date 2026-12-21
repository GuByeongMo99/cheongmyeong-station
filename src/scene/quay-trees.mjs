import * as T from 'three';
import {seeded} from './kit.mjs';
import {QUAY as Q} from './quay-plan.mjs';

const Y=Q.rise,pi=Math.PI,tau=pi*2;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const up=V(0,1,0);
const trees=[
  // x, s, mature height, lateral lean, seed
  [-29.98,3.91,6.24,.248,41992],[-29.74,21.73,6.86,-.234,738441],
  [-23.42,-1.22,6.76,-.134,71641],[-22.92,26.77,6.68,-.13,6422],
  [-22.85,35.91,6.26,.018,66764],[-22.2,-10.74,7.64,-.13,46433]
];
function plantTree(index,stem,crown,guide){
  const [x,s,H,lean,key]=trees[index];
  const rand=seeded(key),r=(a,b)=>a+rand()*(b-a);
  const original=V(x,Y+.12,-s),reach=H*.475;
  const axis=r(.4,1);
  const p=t=>original.clone().add(V((-lean*t+.018*Math.sin(t*13))*H,t*H,
    (Math.sin(t*6)*.046-axis*t*lean*.48)*H));
  if(guide){
    guide.height=H*1000;
    guide.toBed=v=>[1000*(v.x-x),1000*(v.y-Y),1000*(v.z+s)];
    guide.at=t=>guide.toBed(p(t));
  }
  const bole=Array.from({length:11},(_,j)=>p(j*.1));
  bole[0].y-=.28;
  // The two reachable trees grow out of one continuous fluted root collar.
  // The original sections are still needed by the approved light transport bake.
  for(let i=0;i<10;i++)stem(bole[i],bole[i+1],H*(.038-.00335*i),H*(.035-.00329*i),i<5?10:6,index<2);
  if(index<2){
    for(let i=0;i<6;i++){
      const a=i*2.4,node=original.clone().add(V(.665*Math.cos(a),.12,.546*Math.sin(a)));
      stem(p(.124),node,.072,.034,7,true);
    }
  }
  for(let j=0;j<16;j++){
    const a=j*2.39996+rand()*.57;
    const t=r(.275,.393)+j*.0365,h=H*(1.-t);
    const w=reach*(.78+.37*rand())*Math.sqrt(1.-Math.pow(Math.abs(t-.47)*1.83,2));
    const e=p(t),ray=V(Math.sin(a),0,Math.cos(a));
    const joint=e.clone().addScaledVector(ray,.34*w).addScaledVector(up,r(.14,.31)*h);
    const fork=e.clone().addScaledVector(ray,.67*w).addScaledVector(up,r(.265,.527)*h);
    const tip=e.clone().addScaledVector(ray,w).addScaledVector(up,r(.42,.81)*h);
    const rad=r(.01,.018)*H*(1.11-t*.61);
    if(guide&&t<.485)guide.shoulders.push([guide.toBed(e),guide.toBed(joint),rad*1000]);
    stem(e,joint,rad,rad*.693,7);stem(joint,fork,rad*.754,rad*.43,6);
    stem(fork,tip,rad*.47,rad*.213,5);
    for(let j=0;j<6;j++){
      const start=j<2?joint:j<4?fork:tip;
      const angle=a+r(.405,1.41)*(j%2===0?1:-1);
      const d=V(Math.sin(angle),r(.117,1.46),Math.cos(angle)).normalize();
      const l=H*r(.082,.183);
      const top=start.clone().addScaledVector(d,l);
      stem(start,top,rad*.303,rad*.098,4);
      crown(top,d,index<2?r(.37,.782):r(.506,1.16),.37+.58*(top.y-Y)/H,key+j*7397+Math.round(t*703));
    }
  }
}
// The detailed root collar and the first branch sleeves use the exact
// centreline, lean and attachment points of the precomputed tree.
export function treeSkeleton(other=false){
  const guide={shoulders:[]};
  plantTree(other?1:0,()=>{},()=>{},guide);
  return guide;
}
// Each bend is a tapered solid, with a rough section instead of a stack
// of identical poles. Only the first few big trunks need collision.
function trunk(k){
  const shapes=new Map();
  return (a,b,r1,r2,n,proxy)=>{
    const ratio=Math.round(r2/r1*9)/9,id=n+'/'+ratio;
    if(!shapes.has(id)){
      const g=new T.CylinderGeometry(ratio,1,1,n,1,false);
      const pv=g.getAttribute('position');
      for(let i=0;i<pv.count;i++){
        const x=pv.getX(i),z=pv.getZ(i),u=Math.atan2(x,z);
        const w=.99+.081*Math.cos(u*3)+.033*Math.sin(u*5);
        pv.setXYZ(i,x*w,pv.getY(i),z*w);
      }
      g.computeVertexNormals();shapes.set(id,g);
    }
    const v=b.clone().sub(a),h=v.length(),q=new T.Quaternion().setFromUnitVectors(up,v.multiplyScalar(1/h));
    const c=a.clone().lerp(b,.5);
    const put=()=>k.put(shapes.get(id),c.x,c.y,-c.z,r1,h+.97*r2,r1,.91,q);
    k.tag('quayBark');
    if(proxy)k.caster(put);
    else put();
  };
}
function ivy(origin,radius,n,key,emit,twig){
  const rand=seeded(key);
  for(let j=0;j<n;j++){
    // Roots sit on the cap, then bend over its edge instead of floating
    // under an open pane of the shelter.
    const stair=origin.x> -25.;
    const x=origin.x+(rand()-.5)*radius;
    const s=stair?(origin.z< -13?-15.11:-10.915):origin.z+(rand()-.5)*.517;
    const high=stair?8.222+(x-Q.run)*3.97/(Q.crest-Q.run):origin.y;
    const root=V(x,high,s);
    const length=rand()*1.241+.51,phase=rand()*tau,drift=rand()*.224-.112;
    let p=stair?root.clone().add(V(0,-.071,s< -13?-.19:.19)):V(-24.99,high-.043,s);
    for(let j=0;j<length*13;j++){
      const t=j*.081,z=Math.cos(phase+t*4.15);
      const end=root.clone().add(V(drift*t+.062*Math.sin(3.5*t+phase),-t-.079,.081*z+(stair?(s< -13?.04:-.04):0)));
      twig(p,end,.009,.007,4);
      const width=.085+rand()*.113;
      emit(end,V(.715*(rand()-.46),-.47+rand()*.231,(j%2===1?1:-1)*(.52+rand()*.62)).normalize(),
        width*.81,width,.82,rand(),1);
      p=end;
    }
  }
}
// The same leaf and stem placements feed the CPU sun test and the GPU
// canopy. A single opaque diamond approximates the projected leaf area
// in the baker, while the visible leaf has two independently curved wings.
export function gardenScatter(leaf,stem,lightOnly=false){
  const rand=seeded(2476615),r=(a,b)=>a+rand()*(b-a);
  for(let i=0;i<trees.length;i++){
    plantTree(i,stem,(top,d,R,tone,seed)=>{
      const rng=seeded(seed);
      const sprigs=i<2?9:4;
      for(let j=0;j<sprigs;j++){
        const angle=rng()*tau+j*2.36;
        const ray=V(Math.cos(angle),rng()*1.61-.724,Math.sin(angle)).addScaledVector(d,.54).normalize();
        const length=R*(.55+rng()*.57);
        const start=top.clone().addScaledVector(ray,.05);
        const end=top.clone().addScaledVector(ray,length);
        const count=i<2?10:7;
        if(!lightOnly)stem(top,end,.0057,.0018,3);
        for(let k=0;k<count;k++){
          const place=start.clone().lerp(end,.09+.91*k/(count-1)),spin=angle+2.39996*k;
          const dir=V(Math.cos(spin),rng()*.73-.49,Math.sin(spin)).addScaledVector(ray,.49).normalize();
          const size=R*(i<2?.263+rng()*.229:.265+rng()*.242);
          leaf(place,dir,size*(.35+.282*rng()),size,tone*(.64+rng()*.46),rng(),0);
        }
      }
    });
  }
  for(const [x,y,s,radius,num,seed] of [[-21.27,10.73,11.07,2.21,10,836],[-23.67,11.96,14.96,1.138,9,4886],
    [-25.197,12.50,6.366,1.546,11,123],[-25.21,13.095,18.09,3.36,21,7354],[-25.23,13.092,22.76,1.18,6,421],
    [-25.22,12.245,15.13,.68,9,352],[-22.83,11.42,11.182,1.057,6,51]]){
    ivy(V(x,y,-s),radius,num,seed,leaf,lightOnly?()=>{}:stem);
  }
  // Marsh grasses thrive in wind-blown soil trapped in cracks and curbs.
  for(let k=0;k<327;k++){
    let x=r(-33.22,-25.47),s=r(2.64,23.514);
    if(k<85)x=-33.167+r(-.074,.099);
    else if(k<144)s=r(.1,1.43)+(k<119?2.51:21.938);
    else if(k<231){
      const p=trees[k%2],a=r(0,tau),d=r(.66,2.48);x=p[0]+Math.cos(a)*d;s=p[1]+Math.sin(a)*d;
    }else if(k<304){x=r(-25.73,-25.346);if(s>10.55&&s<15.55)continue}
    else s=(k%2?8.587:17.47)+r(-.021,.023);
    if(x< -33.18||x> -25.13||s<2.683||s>23.36)continue;
    const size=r(.127,.711)*(s>9.01&&s<15.52?.32:1);
    const place=V(x,Y-.027,-s);
    for(let i=0;i<18;i++){
      const a=2.39996*i+r(-.32,.41),slant=r(.055,1.279);
      const dir=V(Math.cos(a)*slant,1,Math.sin(a)*slant).normalize();
      const start=place.clone().addScaledVector(V(Math.cos(a),0,Math.sin(a)),r(.01,.155));
      const l=size*r(.49,1.27);
      leaf(start,dir,r(.014,.043),l,r(.47,1),rand(),2);
      if(l>.421&&i%7===0)leaf(start,dir,.015,l*1.49,.89,rand(),3);
    }
  }
  // Small tufts grow inside the two beds, just above the heaped soil.
  if(!lightOnly){
    const local=seeded(43981);
    for(const [x,s] of trees.slice(0,2)){
      for(let i=0;i<84;i++){
        const u=1.36*(local()-.5),v=1.329*(local()-.5);
        if(Math.hypot(u,v)<.39)continue;
        const start=V(x+u,Y+.373,-s+v),l=.054+.196*local();
        for(let j=0;j<8;j++){
          const angle=local()*tau;
          const d=V(Math.cos(angle),.55+1.24*local(),Math.sin(angle)).normalize();
          leaf(start,d,.011+.031*local(),l*(.77+.61*local()),.37+.48*local(),local(),2);
        }
      }
    }
  }
  // Fallen curled leaves collect on the shaded side of both flights.
  for(let i=0;i<936;i++){
    const atStairs=i<255,idx=Math.floor(rand()*26);
    let x=atStairs?Q.run-.113-idx*.30-r(.024,.125):r(-33.14,-25.098);
    let s=atStairs?Q.axis+(i%2?1:-1)*(Q.half-.177-1.83*rand()**4):r(2.64,23.52);
    if(i>517){
      const p=trees[i%2];x=p[0]+r(-2.36,2.84);s=p[1]+r(-1.286,1.78);
    }
    const y=atStairs?4.42+.17*(idx+1):Y;
    if(!atStairs&&(x< -33.2||s<2.51||s>23.4))continue;
    const foot=V(x,y+.0042,-s);
    const size=r(.058,.158),a=r(0,tau);
    leaf(foot,V(Math.sin(a),.006,Math.cos(a)),size*.52,size,.736,rand(),4);
  }
}
export function watersideTrees(k){
  for(const [x,s] of trees.slice(0,2)){
    k.block(x,Y+1,s,1.72,2.12,1.654);
    k.caster(()=>{
      k.tag('quayMortar');
      k.box(x,Y+.184,s,1.68,.368,1.64,.659);
      k.tag('quayStone');
      for(const n of [-1,1]){
        k.box(x+n*.791,Y+.414,s,.127,.12,1.686);
        k.box(x,Y+.414,s+n*.778,1.455,.119,.131);
      }
      k.tag('quayBark');k.box(x,Y+.36,s,1.472,.126,1.43,.67);
    });

  }
  k.canopy=[];
  const side=V(0,0,0);
  function shade(p,d,w,l,tone,seed,type){
    if(type===3||type===4)return;
    const a=p.clone().addScaledVector(d,l*.403),tip=p.clone().addScaledVector(d,l*.919);
    side.crossVectors(d,up).normalize().applyAxisAngle(d,(seed-.5)*1.724).multiplyScalar(w*.418);
    const b=a.clone().add(side),c=a.sub(side);
    k.canopy.push(...p,...b,...c,-.066,.143,.027,...b,...tip,...c,-.066,.143,.027);
  }
  gardenScatter(shade,trunk(k),true);
}
