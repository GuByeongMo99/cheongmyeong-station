import {seeded} from './kit.mjs';
import {add,dark,lerp,SURF} from './skyline-mesh.mjs';

// Jagged slab, including its underside and the return along the missing
// corner. The plan stays star-shaped about the slab's mid-span, so both
// sides can be fanned without laying a second face on top of the break.
function shelf(g,f,r,x,y,sign,length,d,sag,coat){
  const path=[[0,-1],[.46,-1],[.48,-.94],[.74,-.98],[.8,-.91],[.99,-.95],
    [1,-.41],[.88,-.29],[.961,-.18],[.918,.02],[.97,.09],[.838,.21],
    [.952,.251],[.919,.419],[.944,.625],[.871,.654],[.937,.728],
    [.833,.789],[.736,.773],[.706,.883],[.674,.854],[.661,.928],[.568,.895],
    [.572,.961],[.417,.944],[.362,1],[.26,.981],[.268,.947],[.188,1],[0,1]];
  const base=.24+.117*r(),start=sign*length;
  const seat=(u,z)=>y-sag*u*u*(.77+.23*z);
  function point(u,z){
    return f(x+start*u,seat(u,z)+base,z*d);
  }
  const top=point(.43,0),lower=add(top,[0,-base,0]);
  const o=f(0,0,0),xDir=f(1,0,0),zDir=f(0,0,1);
  const rows=path.map(([u,v])=>{
    const offset=u>0?(r()-.5)*.043:0;
    const along=v>.3&&u>.21&&u<.91?(r()-.5)*.056:0;
    const a=point(u+offset,v+along);
    const b=add(a,[0,-base*(.619+.761*r()),0]);
    const dx=a[0]-top[0],dz=a[2]-top[2];
    const angle=Math.atan2(dx*(zDir[0]-o[0])+dz*(zDir[2]-o[2]),
      sign*(dx*(xDir[0]-o[0])+dz*(xDir[2]-o[2])));
    return [a,b,angle];
  }).sort((a,b)=>a[2]-b[2]);
  // A leaning building's local plan changes as the floor sags. Sort the
  // actual projected breaks, so a displaced tooth cannot fold over another.
  if(sign>0)rows.reverse();
  for(let i=0;i<rows.length;i++){
    const [a,b]=rows[i],[p,q]=rows[(i+1)%rows.length];
    g.tri(top,a,p,coat,SURF.BROKEN);
    g.tri(lower,q,b,dark(coat,.39),SURF.BROKEN);
    g.quad(a,b,q,p,dark(coat,.86+.52*r()),SURF.BROKEN);
    if(i%2===0&&r()>.47&&Math.abs(a[2]-p[2])<1.3){
      const stem=lerp(a,p,r()),end=add(stem,[sign*.08,r()*.34-.27,.886*r()]);
      g.tube(stem,end,.057,0x664435,SURF.METAL,3);
      g.tube(end,add(end,[r()-.5,-r()*1.32,.37*r()]),.052,0x543325,SURF.METAL,3);
    }
  }
  return point;
}

function hangingCable(g,a,b,col,sag){
  let p=a;
  for(let k=1;k<=8;k++){
    const t=k/8,q=lerp(a,b,t);
    q[1]-=sag*4*t*(1-t);
    q[2]+=.118*Math.sin(t*3.14159);
    g.tube(p,q,.056,col,SURF.METAL,4);
    p=q;
  }
}

function spall(g,a,r,size,tone){
  const u=add(a,[-.54*size,-.07*size,-.15*size]);
  const v=add(a,[.48*size,-.14*size,-.12*size]);
  const w=add(a,[(r()-.5)*size,-.08*size,.66*size]);
  const top=add(a,[(r()-.5)*size,.773*size*r(),-.103*size]);
  g.tri(top,w,v,tone,SURF.BROKEN);
  g.tri(top,u,w,dark(tone,.87),SURF.BROKEN);
  g.tri(top,v,u,dark(tone,1.06),SURF.BROKEN);
  g.tri(u,v,w,dark(tone,.41),SURF.BROKEN);
}

export function exposedFloors(g,plants,f,{cut,stories,stride,w,front,length,side,color,seed,small}){
  const box=(...a)=>g.box(f,...a);
  const r=seeded(73693879+seed*211);
  const x0=side*(w*.5-length),plate=dark(color,.84);
  const rib=dark(color,.687);
  const pattern=Array.from({length:stories},(_,j)=>{
    const h=j/(stories-1||1),corner=r()>.36;
    // Punch-in damage progresses across the bay, occasionally leaving
    // an overhang above the collapsed storey below.
    const width=Math.max(.18,.985-.26*h-.54*h*h+(r()-.34)*.25+(corner?.09:0));
    const sag=h>.14&&h<.99&&r()>.66?stride*(.32+.59*r()):.036+r()*.19;
    return {width:Math.min(1,width),sag};
  });
  for(const [j,{width,sag}] of pattern.entries()){
    const extent=width*length,y=cut+j*stride;
    const point=shelf(g,f,r,x0,y+.015,side,extent,front,sag,plate);
    const next=pattern[j+1];
    const fixed=next?Math.min(next.width,width):width;
    if(j<stories-1){
      const lengthBack=fixed*length*.72;
      // Concrete core and the partition walls remaining in its lee.
      box(x0+side*lengthBack*.5,y+stride*.5,-front*.53,lengthBack,stride,front*.723,
        0x3d3733,SURF.FACTORY,3,1,seed+j);
      if(j%3!==2){
        const h=stride*(j%3===0?.79:.46);
        box(x0+side*lengthBack*.372,y+h*.5+.082,front*.211,.38,h,front*.82,0x695342);
      }
    }
    for(const u of [.211,.582,.884]){
      if(u>=width*1.04)continue;
      const a=u/width;
      const post=u<=fixed*.91&&next;
      const z=post?.81:.74;
      const base=add(point(Math.min(.87,a),z),[0,-.062,0]);
      const nextSeat=post?y+stride+.089-next.sag*(u/next.width)**2*(.77+.23*z):0;
      const top=post?f(x0+side*u*length,nextSeat,z*front):
        add(base,[side*(r()-.31)*1.18,(.226+.43*r())*stride,.47*(r()-.5)]);
      g.tube(base,top,.39,rib,SURF.BROKEN,4,post?.39:.24,true);
      if(post)continue;
      for(let k=0;k<3;k++){
        const v=add(top,[.32*r()-.16,-.21,.19*r()]);
        g.tube(v,add(v,[.76*(r()-.42),.29+1.32*r(),.62*r()]),.057,0x493932,SURF.METAL,3);
      }
    }
    // Changing the rubble budget must not re-roll the floors above it.
    const chips=seeded(342193+seed*101+j*377),rubbleCount=small?5:14;
    for(let i=0;i<rubbleCount;i++){
      const u=chips()*.65+.013;
      const p=point(u,.922-.27*chips());
      spall(g,p,chips,.21+chips()**1.44*1.32,dark(plate,.52+.53*chips()));
    }
    if(j%2===0){
      const a=point(.18,.984),b=point(.851,.71);
      hangingCable(g,a,b,0x322622,stride*(.41+.56*r()));
    }
    if(r()>.37){
      const a=point(.37+r()*.177,.951);
      plants.leaves(a,1.43,1.19,1.21,0x4a5527);
    }
    if(!small&&j%3===1){
      const end=point(.724,.821);
      for(let i=0;i<5;i++){
        const u=i*.08+.308;
        const start=point(u,.957),lower=add(end,[side*(i-2)*.751,-1.288,.54]);
        g.tube(start,lower,.104,0x847b69,SURF.METAL,4);
        if(i===0||i===4)g.tube(lower,add(lower,[.08,-1.47,-.46]),.068,0x4b4033,SURF.METAL,3);
      }
    }
  }
}
