import {UP,DOWN,RIGHT,LEFT,BACK,PI,tau,half,cos,sin} from './foundry.mjs';
import {finish as M,ironwork,shade} from './ironwork.mjs';
import {seeded} from '../scene/kit.mjs';
// Workpiece longitudinal axis +Z. The hinge axis remains horizontal: the
// pontoon has fallen away. No fictitious tilted square 'tread' under the rail.
export function pontoon(reduced=false){
  const k=ironwork(reduced),{group,panel,turn,disc,cord,ring,pipe,nut,bar,shoe,gusset}=k;
  const r=seeded(6140279);
  // C-sections: lower flange, recessed web and a chamfered upper edge.
  // The bottom splash plate belongs to the shore collision mesh.
  for(const sign of [-1,1]){
    const x=sign*1432;
    bar(M.iron,[x,-202,-14],[x,-202,10085],171,32,9,2.1);
    bar(M.scale,[x+sign*31,-105,14],[x+sign*31,-105,10084],26,166,4,2);
    bar(M.iron,[x,-53,0],[x,-53,10087],178,38,7,2.61);
    for(let j=0;j<6;j++){
      const z=147+1911*j;
      panel(M.slate,x,-51,z,161,243,89,13,4,UP,{seg:3});
      for(const j of [-1,1])nut(x+sign*48,-5,z+j*78,15,UP);
    }
    // Curved return of the surviving yellow hand rail. The other side was
    // torn through the weld: its burst hollow ends have a visible bore.
    const reach=963;
    for(let j=0;j<6;j++){
      const z=147+1911*j;
      const loss=j===3?177:0;
      const rake=sign*(j===3?73:10);
      turn(M.iron,x,-14,z,[[0,81],[21,81,.64],[29,63,.74],[73,55],[87,46,.86]],14,UP);
      if(sign<0){
        cord(M.ash,[[x,30,z],[x,138,z],[x+.32*rake,313,z],[x+rake,reach-loss,z]],39,13,3);
        disc(M.scale,x,94,z,42,53,UP,13,2.33);
        disc(M.yellow,x+.49*rake,349,z,45,70,UP,13,2);
      }else if(j<5){
        const lean=j===0?34:157+r()*399,bend=r()*114+42;
        const end=461+r()*219;
        const a=[x,56,z],b=[x+8,141,z+13],c=[x+lean*.619,end*.786,z+bend*.58],d=[x+lean,end,z+bend];
        cord(M.rust,[a,b,c,d],38,14,5);
        group(d,axisOf(c,d),()=>{
          let last;
          for(const [t,rad,m] of [[-.65,38,M.rust],[1,38,M.rust],[1,30,M.iron],[-.65,30,'night']]){
            const pts=[];
            for(let i=0;i<14;i++){
              const angle=tau*i/14;
              const tooth=t>0?Math.sin(i*2.713+j)*10+Math.sin(i*3.47)*16+(i===8?29:17):-21;
              const a=cos(angle),b=sin(angle);
              pts.push(k.vertex(m,rad*a,rad*b,tooth,rad>32?a:-a,rad>32?b:-b,t>0?.7:0,.58));
            }
            if(last)for(let i=0;i<14;i++){
              const n=(i+1)%14;k.quad(last[i],last[n],pts[n],pts[i]);
            }
            last=pts;
          }
          disc('night',0,0,-22,30.23,2,null,14,.19);
        });
      }
    }
    if(sign<0){
      const path=[[x,914,145],[x,965,145],[x-12,993,193],[x-12,1002,391],
        [x-10,972,2058],[x-10,963,3969],[x-77,797,5880],[x-9,951,7791],[x-10,926,9583],[x-10,913,9922]];
      cord(M.yellow,path,43,16,4);
      cord(M.zinc,path.slice(2).map(([a,b,c])=>[a,b*.49,c]),24,10,3);
      for(let j=0;j<5;j++){
        const z=147+1911*j,y=j===3?796:j===1?970:974;
        disc(M.slate,x-(j===3?74:9),y,z-46,48,99,null,14,2.43);
      }
    }else{
      const drift=[[x+40,418,131],[x+103,243,468],[x+122,34,1110],[x+162,-78,1378],[x+173,-295,1553],
        [x+159,-392,1758],[x+180,-295,1982],[x+202,70,2142],[x+232,255,2181]];
      cord(M.tow,drift,15,8,4);
      // A broken-off length of handrail still trapped across the gangway.
      cord(M.rust,[[x+64,306,2116],[x-21,103,2447],[x-169,46,2894],[x-377,39,4163],
        [x-403,22,5379],[x-271,54,6014],[x-69,311,6221]],32,11,4);
    }
  }
  // Hinged ears, a solid 132 mm pivot and its two grease covers.
  pipe(M.iron,[-1604,-71,27],[1604,-71,27],63,18,{lip:6});
  for(const x of [-1380,-963,963,1380]){
    disc(M.slate,x-124,-71,27,88,248,RIGHT,20,6);
    for(const s of [-1,1])disc(M.scale,x+s*124-6,-71,27,92,12,RIGHT,18,2);
  }
  for(const x of [-1603,1603])nut(x,-71,27,42,x>0?RIGHT:LEFT);
  for(const s of [-1,1]){
    bar(M.black,[s*434,-129,13],[s*434,-129,9909],87,151,9,4);
  }
  for(let j=0;j<13;j++){
    const z=241+j*817;
    panel(M.slate,0,-139,z,2836,121,114,13,4.2,null,{seg:2});
    for(const i of [-1,1])gusset(M.iron,i*1402,-63,z,178,125,14,[0,i<0?0:PI,PI]);
  }
  return k.finish('부잔교 · 파손된 강관 난간과 힌지');
}

import {axis as axisOf} from './ironwork.mjs';
// Each removable deck panel has a folded side lip, two non-slip kick
// strips and recessed fixings, including the two slipped battens.
export function tread(reduced=false){
  const k=ironwork(reduced),{group,pipe,panel,nut}=k,r=seeded(3206159);
  for(let j=0;j<12;j++){
    const z=241+j*817;
    for(const sign of [-1,1]){
      if(j===8&&sign<0)continue;
      const buckled=(j===4&&sign>0)||(j===9&&sign<0);
      const lateral=j===6&&sign>0;
      group([sign*665,buckled?10:-14,z+405],[buckled?-.062:0,0,lateral?.022:0],()=>{
        panel(shade(M.tread,.724+.421*r()),0,-15,0,1316,805,48,15,4.8,UP,{grid:173,seg:2});
        for(const h of [-164,199]){
          const y=j===4&&sign<0&&h>0?43:16;
          panel(j%3?M.iron:M.scale,0,y,h,1237,52,19,5.3,4.21,[0,y>30?.11:0,y>30?.037:0],{seg:2});
          for(const a of [-524,524])nut(a,y+9,h,8,UP,M.zinc,false);
        }
        for(const s of [-1,1])for(const t of [-1,1])nut(s*585,9,t*349,12.3,UP,M.iron,false);
        if(j===0||j===5||j===10)
          panel(M.yellow,0,10,-349,930,48,2.34,4,.47,UP,{seg:2});
      });
    }
  }
  for(const dir of [-1,1]){
    const x=dir*1361;
    panel(M.yellow,x,28,4971,43,117,9908,11,4.12,null,{seg:2});
    for(let j=0;j<6;j++){
      const z=1630*j+391;
      panel(M.zinc,x,47,z,63,97,78,7,4);
      nut(x,99,z,11.2,UP);
    }
  }
  panel(M.slate,0,-12,134,2663,174,31,10,4,UP,{seg:2});
  for(const s of [-1,1])for(let i=0;i<6;i++)nut(s*(185+i*195),4.5,161,10.5,UP);
  return k.finish('부잔교 · 개별 미끄럼방지 발판');
}
