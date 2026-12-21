import {SURF,add,cross,frame,lerp,mul,unit} from './skyline-mesh.mjs';
import {seeded} from './kit.mjs';
import {QUAY} from './quay-plan.mjs';

export const SIGNAL_TIP=QUAY.beacon;
const oxide=0xc94b26,cream=0xe1d7bf,tar=0x393638,iron=0x695750,steel=0xa5a29b;
const aerial=SURF.SIGNAL;
const pi=Math.PI;

// A spun parabolic reflector with a rear casting, feed struts and a receiver
// in front of the dish. Faces are sloped toward their respective stations.
function dish(g,centre,aim,r){
  const n=unit(aim),u=unit(cross([0,1,0],n)),v=cross(n,u);
  const at=(x,y,z)=>add(centre,add(mul(n,z*r),add(mul(u,x*r),mul(v,y*r))));
  const rim=(i,f,depth)=>at(Math.cos(i*pi/9)*f,Math.sin(i*pi/9)*f,depth);
  const feed=at(0,0,.827);
  for(let j=0;j<18;j++){
    const a=rim(j,1,.23),b=rim(j+1,1,.23),c=rim(j+1,.52,.06),d=rim(j,.52,.06);
    g.quad(a,b,c,d,0xe5ddce,aerial);
    g.tri(d,c,centre,0xc1bdb6,aerial);
    g.quad(b,a,rim(j,.99,.149),rim(j+1,.99,.149),steel,SURF.METAL);
    g.tri(rim(j+1,.99,.149),rim(j,.99,.149),at(0,0,-.238),0x746e65,aerial);
    if(j%6===0)g.tube(a,feed,r*.024,iron,aerial,4);
    if(j%3===0)g.tube(rim(j,.96,.142),at(0,0,-.27),r*.035,steel,aerial,4);
  }
  g.tube(at(0,0,.67),feed,r*.152,tar,aerial,8,.115*r,true);
  g.tube(at(0,0,-.12),at(0,0,-.4),r*.22,iron,aerial,8);
}
function anchor(g,a,b,thickness){
  const bend=lerp(a,b,.515);
  bend[1]-=.586;
  g.tube(a,bend,thickness,iron,SURF.METAL,3);
  g.tube(bend,b,thickness,iron,SURF.METAL,3);
  for(const t of [.21,.236,.262,.288]){
    g.tube(lerp(a,bend,t),lerp(a,bend,t+.018),.096,cream,aerial,5);
  }
}
export function relay(g,plants){
  const [beaconX,beaconY,beaconZ]=SIGNAL_TIP;
  const f=frame(-beaconZ,-beaconX,-.108);
  g.choose(-beaconZ,-beaconX);
  const plate=(...args)=>g.box(f,...args);
  const tube=(a,b,r,col,parts=4)=>g.tube(f(...a),f(...b),r,col,aerial,parts,r,true);
  // A concrete switchhouse with a recessed window wall, projecting piers,
  // loading floor and an armoured, windowless equipment storey at the top.
  plate(0,16.6,0,54,32.8,31,0xbdad94,SURF.FACTORY,15,9,137);
  plate(0,34.2,0,55,2.6,32,0x564939,SURF.METAL);
  plate(0,36.84,0,54.5,2.98,31.7,0xb8b6a4,SURF.MALL,19,1,51);
  plate(0,38.6,0,55.2,.55,32.4,0xa69e8b);
  for(let j=-4;j<=4;j++){
    plate(j*5.4,17.38,15.95,.79,34.57,1.12,0xbab09b);
  }
  for(const side of [-1,1]){
    plate(25.66*side,19.4,15.78,3.71,38.8,2.15,0xa39a85);
    plate(20.05*side,40.1,-6,7.1,3.1,12.5,0x6e675b,SURF.MALL,5,1,99);
    for(const i of [0,1,2]){
      const x=side*(18+i*2.05);
      plate(x,40.07,4.21,1.66,2.31,4.75,0x99998e,SURF.METAL);
      tube([x,41.2,3],[x,42,3],.67,tar,7);
    }
    for(const x of [24.6,22.1]){
      tube([x*side,38,10.45],[x*side,41.2,10.45],.12,iron);
      anchor(g,f(x*side,41.1,10.45),f(2.55*side,72,2.55),.043);
    }
  }
  for(const y of [6.3,25.5,31.66]){
    plate(0,y,16.48,47.2,.64,1.33,0xa59b8d);
  }
  const rng=seeded(4217);
  for(let j=0;j<20;j++){
    const x=-21.8+43*rng();
    plants.leaves(f(x,38.89,15.7),.58+rng(),.37+rng()*1.27,.84,0x5b5d2d);
  }
  plate(-19.13,28.47,16.94,10.18,16.3,.5,0x454543,SURF.MALL,6,5,61);
  plate(0,29.011,17.09,21.52,3.78,.574,0x474e4a,SURF.ENAMEL,1,1,0,0);
  plate(0,40.1,0,15.3,2.44,15.3,0x928977);
  plate(0,41.3,0,15.65,.45,15.65,0xcdc8b7);
  plate(-10.41,40.2,-8,4.9,2.7,6.22,0xafaa98);
  // Alternating rusted signal bands continue all the way up the taper.
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]];
  const levels=[42.2,47.9,53.6,59.3,65,70.2,75.4,80,84.6,89.2,93.2,97.2,101.2];
  const widths=[5.3,4.69,4.08,3.51,3,2.56,2.15,1.81,1.53,1.28,1.08,.97,.88];
  const at=(i,j)=>f(widths[i]*corners[j%4][0],levels[i],widths[i]*corners[j%4][1]);
  for(let j=0;j<4;j++){
    const [x,z]=corners[j];
    plate(x*5.3,41.93,z*5.3,1.58,1.,1.58,0x999587);
    plate(x*5.3,42.46,z*5.3,1.22,.18,1.22,iron,SURF.METAL);
  }
  for(let i=0;i<levels.length-1;i++){
    const contrast=Math.floor(i/2)%2?cream:oxide;
    const leg=.094+widths[i]*.035,bar=.067+widths[i]*.009;
    const inset=bar*.56/widths[i];
    for(let j=0;j<4;j++){
      const a=at(i,j),b=at(i,j+1),c=at(i+1,j+1),d=at(i+1,j);
      g.tube(a,d,leg,contrast,aerial,6,leg*.94);
      g.tube(lerp(a,b,inset),lerp(b,a,inset),bar*1.36,contrast,aerial,4);
      g.tube(a,c,bar,contrast,aerial,4);
      g.tube(d,b,bar*.83,contrast,aerial,4);
      g.tube(a,lerp(a,d,.064),leg*1.4,iron,aerial,5);
      if(i<6){
        const l=lerp(a,d,.5),r=lerp(b,c,.5);
        g.tube(lerp(l,r,inset),lerp(r,l,inset),bar*.69,contrast,aerial,4);
      }
    }
  }
  // Service ladder and coaxial trunk disappear behind the forward truss.
  for(const x of [-.32,.32,-.61])
    tube([x,41.52,-.01],[x,101.17,-.01],x<-.6?.126:.056,x<-.6?tar:steel);
  for(let j=0;j<108;j++)tube([-.32,42.3+j*.545,0],[.32,42.3+j*.545,0],.043,steel);
  for(const i of [2,6,10,12]){
    const half=widths[i]+(i===12?.52:1.37),y=levels[i];
    plate(0,y,0,2*half,.382,2*half,0x705945,SURF.METAL);
    for(const k of [-1,1]){
      for(const rise of [.32,1.12]){
        plate(k*half,y+rise,0,.117,.123,2*half+.117,cream,aerial);
        plate(0,y+rise,k*half,2*half-.117,.123,.117,cream,aerial);
      }
      for(let j=-2;j<=2;j++){
        plate(k*half,y+.68,j*.5*half,.105,1.09,.105,steel,aerial);
        if(Math.abs(j)<2)plate(j*.5*half,y+.68,k*half,.105,1.09,.105,steel,aerial);
      }
      tube([k*widths[i-1],levels[i-1],widths[i-1]],[k*half,y,half],.088,iron);
      tube([k*half,y,half],[k*half,y+3.48,half],.063,iron);
    }
  }
  for(const [x,y,z,r,direction] of [[-5.86,63,2,2.93,[-.55,.16,1]],[5.3,69,1.74,2.19,[.7,.14,.75]],
    [3.8,79.22,1.1,1.47,[.92,.04,.64]],[-2.66,87,1,1.3,[-1,.18,.51]]]){
    const a=Math.sign(x);
    tube([a*2.31,y-2.3,z],[x*.81,y,z],.173,iron);
    tube([a*1.65,y+1.9,z],[x*.81,y,z],.174,steel);
    dish(g,f(x,y,z),direction,r);
  }
  for(const side of [-1,1])for(const [x,y,z] of [[3,85,0],[2.16,96,.65],[1.54,104,1]]){
    tube([0,y,z],[side*x,y,z],.107,iron);
    tube([side*x,y-1.56,z],[side*x,y+1.76,z],.313,cream,8);
    tube([side*x,y+1.76,z],[side*x,y+3.28,z],.062,iron);
  }
  for(let j=0;j<5;j++){
    const y=101+j*2.2;
    tube([0,y,0],[0,Math.min(beaconY-.19,y+2.2),0],.302-j*.046,j%2?cream:oxide,8);
  }
  // The lamp housing ends at the same world coordinate as the game signal.
  tube([0,beaconY-.35,0],[0,beaconY,0],.284,0xe74723,8);
}

// Deck-mounted luffing derrick. A broken hoist still carries its bottom block.
export function crane(g,s,d,base,h,length,angle,tilt,col){
  const f=frame(s,d,angle,base);
  g.choose(s,d);
  const paint=col||0xd39536;
  const box=(...args)=>g.box(f,...args);
  const bar=(a,b,r,color=paint)=>g.tube(f(...a),f(...b),r,color,SURF.METAL,4);
  // Struts stop inside the vertical corner post. Flat faces of adjoining
  // welds must not occupy the same plane as the player changes zoom.
  const tie=(a,b,r)=>bar(lerp(a,b,.04),lerp(b,a,.04),r);
  const segments=Math.ceil(h/3.4);
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]];
  for(let i=0;i<4;i++){
    const [a,b]=corners[i],[c,d]=corners[i+1];
    bar([a,0,b],[a,h,b],.177);
    for(let j=0;j<segments;j++){
      const y=h*j/segments;
      tie([a,y,b],[c,y,d],.096);
      tie([a,y,b],[c,y+h*.5/segments,d],.083);
      tie([c,y+h*.5/segments,d],[a,y+h/segments,b],.083);
    }
  }
  box(0,h+.4,0,4,.89,3.33,iron,SURF.METAL);
  box(1.91,h+1.95,1,2.65,2.4,2.27,0xb6ad8a,SURF.MALL,3,1,116);
  box(1.91,h+3.4,1,3.12,.35,2.47,paint,SURF.METAL);
  box(-5.7,h+1.67,0,12,1.53,2.61,paint,SURF.METAL);
  for(let i=0;i<4;i++)box(-11.1+i*.86,h+1.66,0,.76,3.44,3.08,0x747068);
  for(const side of [-1,1]){
    bar([-4,h,side],[0,h+9,side],.16);
    bar([2,h,side],[0,h+9,side],.145);
    bar([0,h+9,side],[-11.2,h+2.39,side],.078,iron);
    bar([0,h+9,side],[length,h+2+tilt,side],.063,tar);
    bar([0,h+9,side],[length*.67,h+2+tilt*.67,side],.077,tar);
    bar([0,h+1.2,side],[length,h+1.2+tilt,side],.124);
    const steps=Math.round(length/2.5),extent=length/steps;
    for(let j=0;j<steps;j++){
      const y=h+1.2+tilt*j/steps;
      const top=[(j+.5)*extent,y+1.89+.5*tilt/steps,0];
      bar([j*extent,y,side],top,.082);
      bar(top,[(j+1)*extent,y+tilt/steps,side],.082);
    }
  }
  bar([0,h+3.09,0],[length,h+3.09+tilt,0],.154);
  const x=length*.79,y=h+1.32+tilt*.79;
  box(x,y,0,2.66,.72,2.63,0x634333,SURF.METAL);
  for(const a of [-1,1])bar([x+.61*a,y,0],[x+.24*a,y-h*.39,.1],.045,tar);
  box(x,y-h*.39,0,.76,1.18,.59,steel,SURF.METAL);
}
