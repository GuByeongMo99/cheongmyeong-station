import {ironwork,finish as M,shade,axis} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
const straw=[.594,.479,.275,32],card=[.503,.428,.314,32],leaf=[.76,.67,.481,32];
const green=[.051,.103,.085,13],tan=[.16,.091,.042,13];

// Surface in local XY, with a rolled edge towards the viewer. Normals
// follow both creases. Turn the assembly up for a book or a loose list.
export function paper(k,art,w,h,rise,nx=20,ny=16,m=leaf){
  if(k.reduced){nx=nx>>1;ny=ny>>1}
  for(const face of [1,-1]){
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny;
      const p=rise(u,v);
      const dx=(rise(u+.001,v)-rise(u-.001,v))/(.002*w);
      const dy=(rise(u,v+.001)-rise(u,v-.001))/(.002*h);
      const n=k.vertex(face>0?m:card,w*(u-.5),h*(.5-v),p+face*.24,
        -face*dx,face*dy,face,0,u,v,face>0?art:0);
      if(i*j){
        if(face===1)k.quad(n-1,n,n-nx-1,n-nx-2);
        else k.quad(n-1,n-nx-2,n-nx-1,n);
      }
    }
  }
}
function pencil(k,x,y,z,turn,r=4.63){
  k.group([x,y,z],[0,turn,0],()=>{
    k.turn('red',0,0,-83,[[14,r],[141,r],[142,r-.2,.72]],6);
    k.turn('wood',0,0,-83,[[2.2,.86],[6,2.27],[14,r]],6);
    k.turn('graphite',0,0,-83,[[0,.12],[1.23,.68],[2.7,.95]],8);
    k.turn('nickel',0,0,59,[[0,r],[2,r+.24,.91],[3,r],[6,r],[7,r+.24,.67],[8,r],[12,r]],12);
    k.turn('gum',0,0,71,[[0,r-.16],[5,r-.16],[7,r-.62],[7.2,r-1.1]],12);
    for(let i=0;i<3;i++)k.disc(i===1?'yellow':'cream',0,0,42+i*2,r+.101,.92,null,6);
  });
}

export function journal(reduced=false){
  const k=ironwork(reduced),{group,panel,turn,disc,cord,sweep}=k;
  panel(green,0,1.93,0,406,288,3.86,7,1.49,UP,{grid:25});
  panel(tan,0,7.1,0,32,288,13,6,2.3,UP);
  for(const j of [-1,1]){
    const x=j*99;
    for(let t=0;t<4;t++){
      panel(t===2?card:leaf,x+.3*cos(t),5.05+2.11*t,.65*sin(t*8.1),
        190+t%2,275.6+1.13*cos(t),2.09,3,.42,[-half,.0033*sin(t),0,'YXZ'],{seg:2});
    }
    // The outer sheet swells above the glued spine and falls back.
    group([x,12.49,0],UP,()=>paper(k,j<0?125:126,191.6,275,(u,v)=>{
      const s=j<0?1-u:u;
      const folded=j<0?0:14*Math.pow(Math.max(0,5*(s+v-1.8)),2);
      return .67+.8*sin(12.18*v+6*u)**2+6.7*Math.exp(-s*6)*(1-Math.exp(-s*32))+
        1.39*sin(s*3.16)*sin(3.17*v)+folded;
    },32,26));
    panel(tan,3.9*j,13.18,-15,2.9,240,2,1.26,.5,UP);
  }
  // Waxed marker lying in the gutter. The loose end turns over the lip.
  for(const x of [-1.4,1.4])cord('ferric',[[x,13,-136],[x+.3,14.3,39],[x-.3,14.1,125],
    [x-1.1,12.7,140],[x-2.4,5.8,145],[x-9,2.91,159]],1.51,5,3);
  // A small, curling pencil note tucked under the right page.
  group([115,16,92],[-half,.077,-.011,'YXZ'],()=>{
    paper(k,127,137,80,(u,v)=>.71+3*u*u+2.1*v*v+3.1*sin(5*u)*sin(3*v),16,7,straw);
    sweep('nickel',[[35,-42,1],[39,-42,7],[40,-37,8],[41,-17,8],[39,-12,7],[33,-12,7],
      [31,-18,7],[30,-42,7],[32,-47,5],[41,-47,4],[44,-44,3],[44,-23,2]],.78,6);
  });
  pencil(k,-127,19.81,12,.38);
  return k.finish('마지막 근무 일지  /  인계 명세와 여울의 메모');
}
export function receipt(reduced=false){
  const k=ironwork(reduced),{group,panel,disc,screw,turn}=k;
  panel(tan,0,3.04,0,231,349,6.08,11,2.23,UP,{grid:27});
  for(const q of [0,1])panel(card,-1+q*1.7,6.9+q*1.6,4,215,319,1.6,3,.42,[-half,.008-.016*q,0,'YXZ']);
  group([0,9.86,4],UP,()=>paper(k,ink('register'),215,319,(u,v)=>
    .66+1.4*v*v+.57*cos(12*v-8*u)+(.97+3.23*u)*Math.pow(v,8),24,21));
  pencil(k,-69,16.84,28,-.184);
  panel(M.iron,0,10.15,-158,104,29,11,8,1.89,UP);
  panel(M.zinc,0,16.2,-145,112,40,6,6,1.6,[-half-.088,0,0]);
  disc('rubber',-55,13.46,-125,2.8,110,RIGHT,8);
  disc('nickel',-45,20,-156,5,90,RIGHT,12);
  for(const j of [-1,1])screw(38*j,19.23,-137,3.9,UP);
  k.sweep('steel',[[-24,21,-157],[-23,26,-169],[-19,28,-178],[-12,28,-183],[12,28,-183],
    [19,28,-178],[23,26,-169],[24,21,-157]],2.6,8);
  return mountPrint(k.finish('수령 대장  /  용수철 클립과 깎은 연필'));
}
