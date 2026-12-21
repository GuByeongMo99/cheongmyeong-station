import {UP} from './plan.mjs';
import {seeded} from './kit.mjs';
import {QUAY as Q} from './quay-plan.mjs';
import {sweep} from './sweep.mjs';
import {printOn} from './quay-ink.mjs';
import {quayFittings} from './quay-fittings.mjs';
import {watersideTrees} from './quay-trees.mjs';

const {near:a,far:b,axis:mid,face,crest,run,base,half,steps,rise:Y,gate}=Q;
const near=mid-half,far=mid+half,H=UP.rise,pi=Math.PI;
const width=2*half;
const r=seeded;
function stairwell(k){
  const {box,tag,block,rod,shape}=k;
  const h=(Y-H)/steps,dx=(run-crest)/steps;
  tag('quayPaver');
  box((run+base)/2,H-.193,mid,base-run,.386,width);
  for(let i=0;i<steps;i++){
    const x=run-i*dx,y=H+(i+1)*h;
    tag('quayPaver');
    // The exposed lip holds a terrazzo tread and a separate, worn anti-slip bar.
    shape([[x-dx,H-.4],[x,H-.4],[x,y-.019],[x-.042,y-.019],[x-.042,y],[x-dx,y]],'s',far,width,.79+.072*(i%3));
    tag('quaySteel');
    k.caster(()=>box(x-.019,y-.007,mid,.046,.024,width-.008,.76));
  }
  for(const dir of [-1,1]){
    const s=mid+dir*(half+.113),ss=mid+dir*(half-.201);
    tag('quayStucco');
    shape([[base,H-.424],[base,8.06],[run,8.06],[crest,12.03],[crest,H-.424]],'s',s+.113,.226);
    tag('quayStone');
    shape([[run+.021,H],[run+.021,H+.29],[crest-.012,Y+.29],[crest-.012,Y]],'s',mid+dir*(half-.012)+.016,.032,.61);
    tag('quayGreen');
    shape([[run,H+1.29],[run,H+1.458],[crest,Y+1.458],[crest,Y+1.29]],'s',mid+dir*(half-.006)+.006,.012,.89);
    block((run+crest)/2,H+2.6,ss,run-crest+.61,5.65,.068);
    block(run+.108,H+.56,ss,.56,1.12,.074);
    block(crest-.355,Y+.56,ss,.461,1.12,.074);
    tag('quaySteel');
    k.caster(()=>{
      for(const y of [.17,.965]){
        sweep(k,'quaySteel',[[run+.42,H+y,ss],[run+.086,H+y,ss],[run-.13,H+.074+y,ss],
          [crest+.146,Y+y-.077,ss],[crest-.06,Y+y,ss],[crest-.39,Y+y,ss]],.029,.96,{sides:10,steps:2});
      }
      for(let i=0;i<=steps;i+=2){
        const x=run-.096-i*dx;
        const ground=H+Math.min(steps,i+1)*h;
        rod([x,ground-.013,ss],[x,H+i*h+1.032,ss],.024,.82);
        box(x,ground+.014,ss,.116,.035,.099,.74);
      }
    });
    tag('quayStone');
    shape([[run+.012,8.06],[run+.012,8.228],[crest-.022,12.198],[crest-.022,12.03]],'s',s+.146,.292);
    tag('quayRubber');
    sweep(k,'quayRubber',[[base-.02,7.72,ss],[run,7.74,ss],[run-.74,7.93,ss],
      [-21.35,9.92,ss],[-23.46,10.48,ss],[crest,11.71,ss]],.018,.71,{sides:6});
  }
  tag('quayMortar');
  box((base+run)/2,8.278,mid,base-run,.436,width);
  shape([[run,8.06],[run,8.42],[-18.72,9.27],[-18.72,8.91]],'s',far,width,.8);

  // Partly torn shelter. No flat glass cover over the sky gaps.
  k.caster(()=>{
    const edgeAt=x=>8.034+(x-run)*3.97/(crest-run);
    for(const side of [-1,1]){
      const ss=mid+side*(half-.072);
      for(const y of [0,.158]){
        tag('quayRust');
        box(-21.746,edgeAt(-21.746)+y,ss,6.85,.107,.136,.79,[0,0,-.471]);
      }
    }
    for(let i=0;i<6;i++){
      const x=-18.86-i*1.157,y=edgeAt(x),d=i!==4?1:.54;
      tag('quaySteel');
      box(x,y+.134,mid-(1-d)*half,.112,.154,width*d,.78,[0,0,-.471]);
      box(x+.038,y+.209,mid-(1-d)*half,.201,.018,width*d-.021,.74,[0,0,-.471]);
      if(i===0||i===1||i===3){
        tag('quayGlass');
        for(const dir of [-1,1]){
          if(dir===1&&i===3)continue;
          const s=mid+dir*(half-.54);
          box(x-.543,y+.522,s,1.28,.019,1.02,.68,[0,0,-.471]);
        }
      }
    }
  });
  k.caster(()=>{
    for(let j=0;j<3;j++)sweep(k,'quayRubber',[[-19,8.93,mid-1.36],[-20.86,8.83-.24*j,mid-.63-.06*j],
      [-21.19,8.87-.285*j,mid-.371],[-22.32,10.06,mid+.04]],.008+.0023*j,.69,{sides:5});
  });

}
function gateHousing(k){
  const {box,tag,rod,block}=k;
  k.caster(()=>{
    tag('quaySteel');
    box(gate,H+3.322,mid,.487,.542,width);
    tag('quayGreen');
    box(gate+.246,H+3.337,mid,.062,.421,width-.132);
    printOn(k,'exit',gate+.279,H+3.34,mid,1.74,.361,pi/2,true);
  });
  for(const side of [-1,1]){
    const s=mid+side*(half-.25);
    tag('quayStone');
    box(gate,H+1.518,s,.47,3.062,.508,.8);
    block(gate,H+1.53,s,.51,3.06,.61);
    k.caster(()=>{
      tag('quayRust');
      box(gate+.251,H+1.49,s,.032,2.98,.476,.76);
      for(const i of [-1,1]){
        tag('quaySteel');
        box(gate+.066*i,H+1.511,s-side*.263,.069,3.028,.096);
        box(gate+.093*i,H+1.514,s-side*.25,.048,3.042,.19,.81);
        for(let j=0;j<6;j++)rod([gate+.255*i,H+.15+j*.505,s+side*.17],
          [gate+.279*i,H+.15+j*.505,s+side*.17],.021,.71);
      }
      if(side===1){
        tag('quayGreen');box(gate+.329,H+1.235,s,.141,.578,.347,.79);
        tag('quaySteel');box(gate+.409,H+1.235,s,.039,.52,.306);
        tag('quayRubber');box(gate+.434,H+1.161,s,.02,.233,.181,.86);
        tag('quayAmber');
        rod([gate+.442,H+1.17,s],[gate+.478,H+1.17,s],.065,.81);
        tag('quayRubber');
        rod([gate+.29,H+1.48,s],[gate+.29,7.5,s],.023);
        printOn(k,'gate',gate+.431,H+1.417,s,.141,.109,pi/2);
      }
    });
  }
  k.caster(()=>{
    tag('quayGreen');
    box(crest-.087,Y+3.044,mid,.281,.754,width+.676,.93);
    tag('quaySteel');
    for(const y of [2.667,3.427])box(crest-.096,Y+y,mid,.306,.029,width+.731);
    printOn(k,'concourse',crest-.23,Y+3.04,mid,3.702,.649,-pi/2,true);
    printOn(k,'exit',crest+.056,Y+3.038,mid,2.72,.557,pi/2,true);
  });
}
function shore(k){
  const {box,tag,rod,block,shape}=k;
  const rand=r(482191);
  const length=crest-face,depth=b-a,xm=(face+crest)/2;
  tag('quayPaver');
  // Pairs of slabs with real expansion-joint cover strips in the seams.
  for(const [p,q] of [[a,8.58],[8.593,17.463],[17.476,b]])
    box(xm,Y-.354,(p+q)*.5,length,.708,q-p,.928+.035*rand());
  tag('quaySteel');
  for(const s of [8.5865,17.4695])box(xm,Y-.36,s,length-.011,.71,.013,.69);
  tag('quayStone');
  box(xm,4.71,(a+b)*.5,length+.016,6.842,depth+.024,.79);
  // The flanking terminal walls close the riverside entrance. No exposed
  // view through the underside of the plaza from the open rail.
  for(const sign of [-1,1]){
    const ip=sign<0?near-.226:far+.226;
    const span=sign<0?ip-a:b-ip,sm=ip+sign*span*.5;
    const XX=crest+3.53;
    const height=sign===1?4.04:3.453;
    tag('quayBrick');
    box(XX,Y-.317+height*.5,sm,7.06,height+.634,span,.86);
    block(crest+.05,Y+1.4,sm,.1,2.86,span);
    tag('quayMortar');
    for(const y of [.17,height-.42,height-.07])box(crest-.04,Y+y,sm,.089,.113,span+.021);
    // Centre columns used to run through the shutters. The four piers
    // now flank the clear 2.9 m openings, including their collision boxes.
    const columns=sign<0?[2.56,5.207,8.434,10.406]:[15.66,17.422,20.62,23.48];
    for(const s of columns){
      tag('quayStone');box(crest-.11,Y+height*.5,s,.25,height-.03,.266,.79);
      block(crest-.094,Y+1.49,s,.284,3.06,.28);
    }
    tag('quayStone');box(XX,Y+height+.11,sm,7.68,.22,span+.16);
    // Close the brick building down to the water. The flanking districts
    // beyond this joint belong to the reflection scene, not the sun atlas.
    tag('quayStone');
    box(XX,4.844,sm,7.038,7.721,span-.014,.84);
  }
  for(const s of [near-.113,far+.113]){
    tag('quayMortar');
    box(crest-.111,Y+1.344,s,.245,2.688,.443);
    block(crest-.111,Y+1.34,s,.245,2.68,.443);
  }
}
// Thin hollow pipe rails. Uprights meet the curb at real mounting plates.
function barriers(k){
  const {tag,box,rod}=k;
  const runs=[[face+.16,a+.175,0,1,b-a-.35,14],[face+.16,a+.175,1,0,crest-face-.28,6],
    [face+.16,b-.175,1,0,crest-face-.28,6]];
  for(const [x,s,u,v,length,count] of runs){
    const S=(d,h)=>[x+u*d,Y+h,s+v*d];
    tag('quayMortar');
    box(...S(length*.5+(u?.0705:0),.083),u?length-.141:.281,.166,u?.293:length,.918);
    k.caster(()=>{
      for(let i=0;i<=count;i++){
        if(u&&i===0)continue;
        const d=i*length/count;
        tag('quaySteel');
        box(...S(d,.181),.156,.031,.156,.69);
        box(...S(d,.64),.06,.91,.056,.88);
        tag('quayRust');
        for(const n of [-1,1])box(...S(d+n*.052,.2),.023,.02,.023,.78);
      }
      for(const [h,size] of [[1.106,.034],[.64,.0185],[.394,.0165]]){
        tag(h===1.106?'quaySteel':'quayRust');
        rod(S(-.02,h),S(length+.02,h),size,.74);
      }
      for(let i=0;i<count;i++){
        if(!u&&[5,6,7,8].includes(i))continue;
        tag('quaySteel');
        for(let j=1;j<5;j++)box(...S((i+.2*j)*length/count,.64),.015,.922,.014,.62);
      }
    });

  }
  k.caster(()=>{
    for(const s of [6.27,20.07]){
      tag('quayEnamel');box(face+.226,Y+.793,s,.039,.253,.907,.861);
      printOn(k,'danger',face+.248,Y+.793,s,.842,.216,pi/2);
    }
    tag('quayAmber');
    for(const s of [a,b]){
      const dir=s===a?1:-1;
      box(-30.51,Y+.74,s+dir*.233,1.41,.301,.025);
      printOn(k,'rail',-30.51,Y+.74,s+dir*.248,1.29,.244,dir<0?0:pi);
    }
  });

}
export function quay(k){
  stairwell(k);gateHousing(k);shore(k);barriers(k);
  quayFittings(k);watersideTrees(k);
}
