import {seeded} from './kit.mjs';
import {SURF,add,cross,dark,lerp,sub,unit} from './skyline-mesh.mjs';

function noiseTable(){
  const roll=seeded(319841);
  const tab=Float32Array.from({length:256*256},()=>roll()*2-1);
  const smooth=v=>v*v*(3-2*v);
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y);
    const u=smooth(x-i),v=smooth(y-j);
    const a=(i&255),b=((i+1)&255),s=(j&255)<<8,t=((j+1)&255)<<8;
    return (tab[s+a]*(1-u)+tab[s+b]*u)*(1-v)+(tab[t+a]*(1-u)+tab[t+b]*u)*v;
  };
}

// Several overlapping granite watersheds. Each sample has a distinct
// horizontal location as well as height. Change the eye height or reflect
// the camera below the water and the ridges still occlude in depth.
export function watershed(g,small=false){
  const rand=seeded(3312),n=noiseTable();
  const count=small?1000:1840;
  const steps=[940,1080,1180,1270,1340,1410,1480,1570,1680,1840,2100,
    2240,2360,2490,2600,2730,2940,3190,3460,3730,4100];
  const hill=(r,s,w)=>Math.exp(-((r-s)*(r-s))/(w*w));
  function radialProfile(i){
    // Wrap the skyline all the way round the viewer, concentrating more
    // samples on the river vista. Cartesian noise is periodic at ±pi.
    const theta=2*Math.PI*(i/count-.5);
    const a=theta-.295*Math.sin(theta),c=Math.cos(a),s=Math.sin(a);
    const nearAxis=1430+159*n(c*6,s*6+10),middleAxis=2460+276*n(c*4,s*4+21);
    const farAxis=3530+213*n(c*5,s*5+32),farHeight=437+200*n(c*4,s*4+62);
    return steps.map((radius,j)=>{
      const r=radius+(rand()-.5)*6+68*n(c*5,s*5+j*.07);
      const x=r*s,z=-r*c;
      const m=a+.08*n(x*.0012,z*.0014);
      const gully=1-.69*hill(m,.18,.237);
      const near=73+161*hill(m,-.51,.34)+172*hill(m,.69,.26)+112*hill(m,1.26,.37)+68*hill(m,-1.17,.27);
      const middle=211+313*hill(m,-.68,.27)+224*hill(m,.53,.21)+186*hill(m,1.42,.31);
      const ridge1=hill(r,nearAxis,271)*near;
      const ridge2=hill(r,middleAxis,440)*middle;
      const ridge3=hill(r,farAxis,483)*farHeight;
      const rough=41*n(x*.0032,z*.0043)+23*n(x*.0087,z*.014)+
        11*n(x*.021,z*.031)+4*n(x*.058,z*.077)+3*(rand()-.5);
      const form=(ridge1+ridge2+ridge3)*gully+rough*(.47+.64*gully);
      return [x,Math.max(-8,form*Math.min(1,Math.max(0,(r-980)*.006)))+(j===0?-17:3),z];
    });
  }
  const rows=Array.from({length:count},(_,i)=>radialProfile(i));
  // Erode single-sample spikes along the contour. Preserve the narrow,
  // steeper gullies crossing the contours, where rock remains exposed.
  for(let j=0;j<steps.length;j++){
    const heights=rows.map(row=>row[j][1]);
    for(let i=0;i<count;i++)rows[i][j][1]=.56*heights[i]+.22*(heights[(i+count-1)%count]+heights[(i+1)%count]);
  }
  const ns=rows.map((row,i)=>row.map((_,j)=>unit(cross(
    sub(rows[(i+1)%count][j],rows[(i+count-1)%count][j]),
    sub(row[Math.min(j+1,steps.length-1)],row[Math.max(j-1,0)])))));
  rows.push(rows[0]);ns.push(ns[0]);
  const forest=thickets(g,small);
  for(let i=1;i<=count;i++){
    g.choose(rows[i][0][0],-rows[i][0][2],true);
    for(let j=1;j<steps.length;j++){
      const l=rows[i-1],r=rows[i],nl=ns[i-1],nr=ns[i];
      g.quad(l[j-1],r[j-1],r[j],l[j],0x516046,SURF.RIDGE,1,1,0,
        nl[j-1],nr[j-1],nr[j],nl[j]);
    }
    // Irregular groups of broadleaf trees interrupt the closest ridgeline.
    // The crowns share the sector and material of their parent slope.
    const row=rows[i];
    if(rand()<(small?.29:.54)){
      let best=0,top;
      for(let j=2;j<=9;j++){
        const p=row[j],slope=(p[1]-10)/Math.hypot(p[0],p[2]);
        if(slope>best){best=slope;top=p}
      }
      if(top&&best>.037){
        const span=3.42+3.97*rand();
        const centre=add(top,[2*rand()-1,-span*.166,1-2*rand()]);
        forest.leaves(centre,span,.32*span+rand()*2.13,.91*span,rand()<.54?0x475024:0x566132,4);
      }
    }
  }
}

const leafTones=[0x475121,0x485424,0x5f612f,0x455729,0x565227,0x435331,0x3a4827,0x686337,0x4e6230];
const oldBark=0x584732;
export function thickets(g,small=false){
  const rand=seeded(39349729),tangle=seeded(9001463);
  // Lobed crowns with separate branches catch the light from behind. Leaves
  // are cut into each 3D crown in the fragment pass and respond to sunlight.
  function leaves(p,w,h,d,color,n=6){
    const theta=rand()*6.2832;
    const low=add(p,[.027*w,-h,.08*d]),cap=add(p,[.12*w,h,-.037*d]);
    function ring(upper){
      return Array.from({length:n},(_,i)=>{
        const a=theta+(i+.271*upper)*(6.283185/n),r=.68+.55*rand();
        const m=.439+(rand()-.5)*.431;
        return [p[0]+w*r*Math.cos(a),p[1]+upper*h*m,p[2]+d*r*Math.sin(a)];
      });
    }
    const lower=ring(-1),upper=ring(1);
    const norms=row=>row.map(a=>unit([(a[0]-p[0])/w,(a[1]-p[1])/h,(a[2]-p[2])/d]));
    const nl=norms(lower),nu=norms(upper);
    for(let j=0;j<n;j++){
      const q=(j+1)%n;
      g.tri(cap,upper[q],upper[j],color,SURF.THICKET,[0,1,0],nu[q],nu[j]);
      g.quad(upper[j],upper[q],lower[q],lower[j],color,SURF.THICKET,1,1,0,nu[j],nu[q],nl[q],nl[j]);
      g.tri(low,lower[j],lower[q],color,SURF.THICKET,[0,-1,0],nl[j],nl[q]);
    }
  }
  function tree(a,h,r,dead=false){
    const start=add(a,[h*.146*(rand()-.5),h*(.21+.21*rand()),.14*(rand()-.5)*h]);
    const stem=Math.max(.016*h,.054);
    g.tube(a,start,stem*1.49,oldBark,SURF.BARK,5,stem);
    const trunk=add(start,[(rand()-.5)*r*.47,.381*h,(rand()-.5)*r*.47]);
    const c=leafTones[Math.floor(rand()*leafTones.length)];
    g.tube(start,trunk,stem,oldBark,SURF.BARK,4,h*.006);
    if(!dead)leaves(trunk,1.164*r,h*.307,1.028*r,c);
    for(let j=0;j<(dead?7:small?4:6);j++){
      const theta=j*2.39+rand()*.58,f=.76+.72*rand();
      const offset=[Math.cos(theta)*r*f,h*(.071+.358*rand()),Math.sin(theta)*r*f];
      const end=add(start,offset);
      const crotch=lerp(start,end,.641);
      crotch[1]-=h*.059;
      g.tube(start,crotch,h*.012,oldBark,SURF.BARK,3,h*.008);
      g.tube(crotch,end,h*.008,oldBark,SURF.BARK,3,h*.005);
      if(!dead){
        leaves(end,(.759+.4*rand())*r,(.14+.14*rand())*h,1.11*r,dark(c,.73+.458*rand()),5);
        if(!small&&h>=6&&j<4){
          const offshoot=add(crotch,[.84*r*Math.cos(theta+1),(.047+.15*tangle())*h,.67*r*Math.sin(theta+1)]);
          g.tube(crotch,offshoot,h*.006,oldBark,SURF.BARK,3,h*.004);
          leaves(offshoot,.67*r,.142*h,.61*r,dark(c,.72+.43*rand()),5);
        }
      }else{
        for(let i=0;i<2;i++){
          const tip=add(end,[r*(.61*Math.cos(theta+i)-.2),h*(.071+.24*rand()),r*(.51*Math.sin(theta+i)-.2)]);
          g.tube(end,tip,h*.004,oldBark,SURF.BARK,3,h*.0013);
        }
      }
    }
  }
  return {leaves,tree};
}
