import {seeded} from './kit.mjs';
import {SURF,dark,district,frame} from './skyline-mesh.mjs';
import {crane,relay} from './skyline-signal.mjs';
import {embankment} from './skyline-bank.mjs';
import {thickets,watershed} from './skyline-relief.mjs';
import {exposedFloors} from './skyline-collapse.mjs';
import {rooftop,signBoard} from './skyline-roofs.mjs';
import {streetFront} from './skyline-fronts.mjs';
import {westernSpire} from './skyline-spire.mjs';

const {CAST,FLATS,GLASS,MALL,FACTORY,METAL}=SURF;
const roofs=[0x6c6155,0x767267,0xbdaf98,0x7c8582,0x79766e];
const plaster=[0xc8b8a4,0xcac3af,0xbba88f,0xd2c7af,0xb6ad97,0xaaa697,0xaa9e8d,0xc8c5b9];
const office=[0x747877,0x85877d,0x768386,0x6d7978,0x65675e,0x899497,0x595f64,0x768385];
const sheds=[0x926b57,0x98897a,0x666457,0x775144,0x9c7162,0x998f81];
const lift=[0x7f8167,0x87725e,0x726460,0x736356,0x857965];
const roofSigns=new Map([[-87,12],[11,8],[208,9],[249,10],[293,13]]);

// The riverfront is laid out by hand. A missing portion of a block is
// absent through its full depth. Floors and fins remain as separate solids
// so sky, neighbouring walls and treetops can show through them.
function architecture(g,plants,small){
  function block(s,d,w,thickness,stories,type,angle=0,coat,damage=0,lean=0,sign=0,level=0){
    const rng=seeded(125709+Math.floor(s*331)*291+Math.floor(d*1001)*771);
    const item=a=>a[Math.floor(rng()*a.length)];
    const detail=level===0;
    const f=frame(s,d,angle,2.31,lean),box=(...a)=>g.box(f,...a);
    g.choose(s,d);
    const glass=type===GLASS,apt=type===FLATS,brick=type===FACTORY;
    const stride=apt?2.966:glass?3.84:brick?4.38:3.66;
    const bay=apt?4.26:glass?1.68:brick?3.55:2.91;
    const swatch=coat||item(apt?plaster:glass?office:sheds);
    const seed=Math.floor(255*rng());
    const H=stories*stride,front=thickness*.5;
    const hair=detail?.29:.73;
    const blank=apt&&thickness<.85*w;
    const side=blank?CAST:type;
    const edge=dark(swatch,glass?1.31:.82);
    const direction=damage<0?-1:1;
    const torn=Math.abs(damage);
    const missing=torn?Math.ceil(w*.33/bay)*bay:0;
    const cut=H-torn*stride;
    const core=w-missing;
    if(cut>0)box(0,cut*.5,0,w,cut,thickness,swatch,type,Math.round(w/bay),stories-torn,seed,side);
    if(torn){
      box(-direction*missing*.5,cut+.5*torn*stride,0,core,torn*stride,thickness,swatch,type,
        Math.max(2,Math.round(core/bay)),torn,seed,side);
      exposedFloors(g,plants,f,{cut,stories:torn,stride,w,front,length:missing,side:direction,color:swatch,seed,small:small||!detail});
    }
    const mid=-direction*missing*.5;
    box(mid,H+.45,0,core+hair*2,.91,thickness+hair*2,edge);
    const style=seed%5;
    const capW=core*(.36+.29*rng());
    const capH=glass?4.26+rng()*6.4:Math.min(2.95+2*rng(),H*.223);
    const center=mid+(rng()-.5)*(core-capW)*.79;
    const machine=apt?dark(swatch,.87):item(roofs);
    box(center,H+capH*.5+.73,-.076*thickness,capW,capH,.64*thickness,machine,
      glass?FACTORY:CAST,6,glass?2:1,seed);
    if(level===2)return;
    box(center,H+capH+.85,-.076*thickness,capW+.94,.41,.67*thickness,dark(machine,.72));
    if(apt){
      // Off-centre fire stair, external lift overrun and projecting enclosed
      // balconies. Window divisions remain in the local coordinates of each bay.
      const shift=-direction*(w*.5-3.72);
      box(shift,(H+3.58)*.5,-front,5.15,H+3.58,5.25,dark(swatch,.82),FACTORY,2,stories+1,seed);
      const strideX=Math.max(2,Math.round(w/8.1));
      for(let i=0;i<=strideX;i++){
        const x=(i/strideX-.5)*(w-.36);
        const h=torn&&x*direction>w*.5-missing?cut:H;
        if(h>.1)box(x,h*.5,front+.18,.43,h+.34,.65,i%3===1?item(lift):edge);
      }
      for(const side of [-1,1]){
        const end=side===direction?cut:H;
        if(end>.5)box(side*w*.5,end*.5,front*.4,.65,end+.119,thickness*.17,item(lift));
      }
      if(detail){
        for(let j=1;j<stories;j++){
          const top=j*stride>=cut;
          const span=top?core:w;
          box(top?mid:0,j*stride+.02,front+.29,span,.22,.67,dark(swatch,.673));
        }
        box(-direction*(w*.5-2.58),H*.357,front+.66,4.56,.7*H,1.88,0x787771,MALL,2,Math.ceil(stories*.7),seed);
      }
    }else if(glass){
      const flank=-direction*(w*.5-1.84);
      box(flank,H*.5+1.24,front,2.84,H+2.8,2.65,edge);
      const splits=Math.max(2,Math.round(stories/11));
      for(let j=1;j<splits;j++){
        const y=Math.floor(j*stories/splits)*stride;
        const split=y>=cut;
        box(split?mid:0,y,0,(split?core:w)+1.45,1.34,thickness+.96,0x353636,METAL);
      }
      if(stories>29||detail&&style===2){
        const h=Math.min(H*.104,15.25);
        const bed=center-.065*core;
        const width=Math.min(core*.35,capW*.873);
        box(bed,H+capH+.94+h*.5,0,width,h,thickness*.314,edge,GLASS,5,Math.ceil(h/3.2),seed);
        g.tube(f(bed,H+capH+h,0),f(bed,H+capH+h*1.76,0),.336,0x887264,METAL,5,.23);
      }else if(detail){
        const start=mid-.409*core;
        for(let j=0;j<=6;j++){
          const x=start+j*core*.134;
          const rise=style===0||style===3?1.62:2.4+.32*j;
          box(x,H+rise*.5,front,.321,rise,.34,0x75634c,METAL);
        }
      }
    }else{
      box(0,2.13,front+.19,w+.72,4.37,1.32,dark(swatch,.73),MALL,Math.max(4,Math.round(w/3.8)),1,seed);
      for(let j=0;j<4;j++){
        const x=(j/3-.5)*(w-.72);
        const h=x*direction>w*.5-missing?cut:H;
        if(h>.25)box(x,h*.5,front+.17,1.01,h+.147,.72,dark(swatch,1.07));
      }
    }
    if(!detail)return;
    streetFront(g,f,{s,d,w,H,front,seed,cut,core,mid,stride,apt,brick,glass,small});
    rooftop(g,plants,f,{mid,core,H,front,center,capW,capH,seed,style,glass,small,poster:roofSigns.get(s)});
    const growth=s===74?0:Math.floor(3+7*rng());
    for(let j=0;j<growth;j++){
      const x=mid+core*(rng()-.5)*.89,z=front*(.73+rng()*.25),y=H+.847;
      if(rng()<.17)plants.tree(f(x,y-.22,z),1.6+rng()*3.64,.45+rng()*.76);
      else plants.leaves(f(x,y,z),1.27*rng()+.81,.67+rng()*.81,1.55,0x565f2c);
    }
    if(sign)signBoard(g,f,{sign,mid,core,H,front});
  }
  return block;
}

function bankBlocks(block,g,plants){
  // Lots on both sides of the bridge line. The sight line to the transmitter
  // passes over low offices and a roof garden between the two developments.
  block(-323,343,31,23,14,FLATS,.226,0xb9b19e);
  block(-282,353,34,27,20,FLATS,-.18,0xcfb79d,4);
  block(-232,350,36,28,15,MALL,-.34,0x9d8878,-6,.061,7);
  block(-190,346,28,26,8,FACTORY,.13,0x87715c);
  block(-143,333,38,29,5,FACTORY,.01,0x956850,0,0,5);
  block(-105,352,22,27,12,MALL,.14,0x958573,3);
  block(-66,340,37,19,16,FLATS,-.243,0xd1c6b1,-5,-.013,2);
  block(-15,344,32,25,6,MALL,.39,0x979282,-2);
  block(74,331,24,19,3,MALL,-.18,0xbeb397);
  block(115,328,32,25,8,FACTORY,.18,0x92614d,-3);
  block(155,337,31,22,14,FLATS,.094,0xc7b399,8,-.052,3);
  block(208,354,37,28,11,MALL,-.16,0x8c7b67);
  block(249,344,31,21,17,FLATS,.212,0xc8c0ad,-6);
  block(293,353,34,24,13,GLASS,-.25,0x667374);
  block(338,339,34,25,4,FACTORY,.4,0x885a49);
  block(-320,454,42,27,24,FLATS,-.21,0xb3a997);
  block(-268,443,39,28,9,MALL,.29,0x847a70);
  block(-202,456,45,29,25,GLASS,.26,0x758186,6);
  block(-143,447,43,28,23,FLATS,.06,0xbbac95,0,0,1);
  block(-87,452,40,31,13,FACTORY,-.14,0x896d5c);
  block(-35,440,39,24,10,GLASS,.3,0x8b8a85);
  block(11,433,32,26,9,FLATS,-.16,0xcac2b1);
  relay(g,plants);
  block(147,453,30,22,21,GLASS,.19,0x798480,-5);
  block(192,451,33,23,17,MALL,-.19,0x9f9e8d,6);
  block(241,429,43,32,16,FLATS,-.12,0xc4b59e);
  block(296,438,35,24,20,GLASS,.179,0x84938f,6);
  // A second, taller jib has stopped over an unfinished block.
  crane(g,187,408,2.77,73.11,53.2,-.106,5.17);
  // Remains of a municipal heating plant, with painted bands, ladders
  // and concrete ducts still linking the stacks to the turbine building.
  for(const [s,h] of [[-157,58.1],[-134,72.7]]){
    g.choose(s,382);
    const f=frame(s,382);
    for(let j=0;j<7;j++){
      const r=3.44-.237*j,y=h*j/7;
      const c=j<4?0x8f6e5a:j%2===0?0xae4930:0xdbd4bd;
      g.tube(f(0,y,0),f(0,h*(j+1)/7,0),r,c,METAL,14,r-.237);
      g.tube(f(0,y,0),f(0,y+.238,0),r+.21,0x594738,METAL,14);
    }
    g.tube(f(0,h-.5,0),f(0,h,0),2.21,0x564539,METAL,14);
    g.tube(f(0,11,0),f(0,11,37),1.96,0x6b5b48,METAL,10);
    for(const u of [-.34,.34])g.tube(f(u,1,3.73),f(u,h+.31,2.17),.076,0x463b36,METAL,4);
    for(let j=0;j<Math.floor(h);j+=2){
      const w=3.7-1.54*j/h;
      g.tube(f(-.32,j,w),f(.32,j,w),.057,0x695540,METAL,3);
    }
  }
}

function suburbs(block,g,plants,small){
  const rng=seeded(125771);
  // Organised into blocks sharing a bearing and a construction era. Set
  // back the tallest districts to either side of the transmitter valley.
  const mass=(x,y,dx,dy)=>Math.exp(-x*x/(dx*dx)-y*y/(dy*dy));
  for(let i=0;i<21;i++){
    const d=38+i*65;
    for(let j=-20;j<=20;j++){
      const s=j*65+8*Math.sin(i*.55)+(rng()-.5)*7;
      const distance=Math.hypot(s,d);
      if((d<300&&Math.abs(s)<486)||(d<500&&Math.abs(s)<378)||distance>1660||rng()<.163)continue;
      if(s> -426&&s<490&&d>634&&d<900&&Math.abs(s+202)<83)continue;
      const a=.41*Math.sin(Math.floor(j/4)*2.62+Math.floor(i/4)*1.42)+(rng()-.5)*.1;
      const w=21+Math.floor(rng()*22),size=16+Math.floor(rng()*16);
      const height=mass(s+284,d-810,211,254)+mass(s-419,d-813,184,275)+
        .84*mass(Math.abs(s)-796,d-291,320,251);
      const zone=rng()+.35*height;
      const kind=zone<.46?FLATS:zone<.726?MALL:GLASS;
      const direction=(s-13)/(d-31);
      const limit=Math.abs(direction-.182)<.115?.062*(d-31):1e5;
      const floors=Math.floor(Math.min(limit/3.84,4+rng()*16+height*(4+rng()*24)));
      const type=distance<814&&(rng()<.32||height>.4)?1:2;
      block(s,d+(rng()-.5)*5,w,size,floors,kind,a,0,
        type===1&&rng()<.12?Math.min(floors-3,5):0,0,0,type);
      if(distance<830&&rng()<.33){
        for(let k=0;k<3;k++){
          const h=6.8+rng()*12,r=1.21+rng()*2.62;
          if(!small)plants.tree([s-12+k*9,2.61,-d+26],h,r);
        }
      }
    }
  }
  block(-236,722,42,39,33,GLASS,-.4,0x72808a,5,-.014,0,1);
  westernSpire(g);
  block(-205,807,40,35,19,FLATS,-.1,0xd1bda7,0,0,0,1);
}

export function skylineData(small=false){
  const g=district(),plants=thickets(g,small);
  const build=architecture(g,plants,small);
  embankment(g,plants,small);
  bankBlocks(build,g,plants);
  suburbs(build,g,plants,small);
  watershed(g,small);
  return g.result();
}
