import {workbench,UP,RIGHT,LEFT,BACK,sin,cos,abs,half,PI,min,max} from './foundry.mjs';
const {exp}=Math;
const sq=x=>x*x;
function crumple(g,side){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000;
    const a=x*side;
    // Pressure follows the straps, including the flap above and the
    // printed sheet. A wet, collapsed corner records the direction of load.
    const left=exp(-sq((a+239+.021*y)/21)),right=exp(-sq((a-241-.016*y)/26));
    const bound=left+right,f=min(1,max(0,y/376)),s=min(1,abs(z)/200);
    const crush=exp(-sq((a-321)/63)-sq((z-189)/74));
    const fold=exp(-sq((y-57+.61*(a-287))/13))*exp(-sq((a-289)/103));
    const top=exp(-sq((y-342+.3*(a+244))/12))*exp(-sq((a+271)/101));
    const face=sin(PI*f),bruise=3.6*sin(.044*a+.014*y)*cos(.0153*y+.001*z);
    const bulge=face*(2.431+2.8*cos(x*.013)+bruise*.556);
    const dx=side*(-16.941*crush*(1.321-f)+sin(y*.021)*2.02+f*2.33)+x/330*face*(3.82+2.566*sin(z*.034));
    const dy=-(f**4)*(4.731*bound+2.367*cos(a*.034)+7.55*crush+1.105*cos(z*.052))+(1-f)**6*crush*15;
    const dz=z*.005*(bulge-4.12*bound-14.644*crush*(1.147-f)-s*(9.46*fold+5.37*top)+2.066*sin(.037*a+.0076*y));
    p.setXYZ(i,(x+dx)*.001,(y+dy)*.001,(z+dz)*.001);
  }
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
}
export function reliefParcel(reduced=false,food=true){
  const k=workbench(reduced),{plane,panel,loft,group,finish,cord}=k;
  const carton=food?[.33,.183,.086,15]:[.28,.142,.054,15],lid=food?[.352,.192,.101,15]:[.343,.171,.074,15];
  const tape=food?[.219,.115,.047,13]:[.228,.107,.049,13];
  // Double-wall carton with overlapped flaps. The narrow end flaps
  // remain visible beneath the centre seam and the frayed corner.
  group([0,0,0],UP,()=>{
    const base=[[1,631,372,18,.41],[3,649,387,22,.71],[10,659,397,23,.927]];
    for(let i=0;i<24;i++)base.push([17+i*15,660,400,20,i===0?.327:.07]);
    base.push([367,658,398,19,.73],[372,653,394,17,.71]);
    loft(carton,0,0,base,{grid:13,seg:5});
    for(const n of [-1,1]){
      panel(carton,n*199,0,372,245,360,4,5,1.836,null,{grid:18});
      panel(lid,0,n*99.363,374,651,196.42,6,6,2.768,[0,0,n*.0029],{grid:14});
    }
    plane('chalk',67,-91,378.324,206,101,36,[0,0,-.086],9.84,(u,v)=>[0,0,.923*sin(u*33)*v]);
  });
  // Wax packing tape over the seam with a curled end on one face.
  panel(tape,0,378.17,1,643,63,1.896,3,.825,UP,{grid:11});
  for(const n of [-1,1]){
    panel(tape,n*329.963,330,-1,62,92,1.968,3,.927,n>0?RIGHT:LEFT,{grid:11});
    cord(tape,[[n*313,378.65,-28],[n*329,373.42,-28],[n*330,352,-28],[n*330,284,-28]],1.071,5,3);
    group([n*331.24,176,0],n>0?RIGHT:LEFT,()=>{
      plane('bakelite',-73,13,1,119,78,37,null,10);
      plane('bakelite',11,-60,1.68,232,51,35,null,10);
      plane('chalk',87,54,1.2,143,65,36,[0,0,.078],8.36);
    });
  }
  // Continuous polypropylene banding bends around the four edges. Folded
  // buckles, pressed seams and a short loose tail sit over the band.
  for(const i of [-1,1]){
    const x=i*(i<0?239:241),angle=i<0?.021:-.016;
    group([x,188,0],[0,0,angle],()=>{
      const belt=food?'canvas':'web';
      for(const j of [-1,1]){
        const cy=j>0?190.34:-186.168;
        plane(belt,0,cy,0,25.496,387,0,j>0?UP:[half,0,0],9.93);
        for(const s of [-1,1]){
          cord(belt,[[s*11,j<0?-184:186,194],[s*11,cy,172],[s*11,cy,0],[s*11,cy,-172],[s*11,j<0?-184:186,-194]],1.34,5,5);
          cord(belt,[[s*11,j<0?-184:186,194*j],[s*11,j<0?-179:181,201*j]],1.23,5);
        }
        plane(belt,0,0,j*201.48,25.48,360,0,j>0?null:BACK,11);
        for(const s of [-1,1]){
          cord(belt,[[s*11,-180,201.611*j],[s*11,0,201.611*j],[s*11,180,201.611*j]],1.24,5,8);
        }
        for(const up of [-1,1]){
          const cy2=up>0?189.672:-186.563;
          plane(belt,0,0,0,25.49,23,0,null,3.91,(u,v)=>[0,up*177.64+(cy2-up*177.64)*v-(v-.5)*23,j*(201.68-9.17*v*v)]);
        }
      }
      const leg=i>0?97:-76;
      panel('oxidized',0,leg,202.37,30,39,4.828,4,1.941);
      for(let j=0;j<4;j++)panel('steel',0,leg-13+j*8.47,205,24,2.39,1.882,1,.522);
      panel(belt,2,leg+34,206,24,36,1.968,2,.964,[.134,0,-.116]);
    });
  }
  plane('chalk',food?-22:24,195,202.172,311,135,food?33:34,[0,0,food?.038:-.071],7.212,
    (u,v)=>[.746*sin(13.13*v)*u,.453*sin(u*23),7.14*exp(-sq((u-.996)/.066)-sq((v-.079)/.224))+.529*sin(23*u+1.473*v)]);
  plane('chalk',6,86,203.228,219,42,35,null,11);
  if(!food)plane('chalk',83,304,202.31,172,36,39,[0,0,.129],8);
  plane('chalk',-27,231,-202.65,247,120,food?34:33,[0,PI,.023],11);
  return crumple(finish(food?'비상식량':'나룻짐'),food?1:-1);
}
