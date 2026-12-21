import {ironwork,shade} from './ironwork.mjs';
import {UP,tau,cos,sin,half} from './foundry.mjs';
import {seeded} from '../scene/kit.mjs';
import {treeSkeleton} from '../scene/quay-trees.mjs';

const soil=[.087,.058,.033,43],bark=[.186,.129,.071,44],stone=[.394,.352,.273,29];
export function treeBed(reduced=false,other=false){
  const k=ironwork(reduced),{panel,group,vertex,quad,sweep}=k;
  const rand=seeded(other?723765:442815),r=(a,b)=>a+(b-a)*rand();
  // Separate courses of granite blocks, returned corners and drainage
  // gaps. A pair of capstones is out of square over the spreading roots.
  panel(shade(stone,.46),0,178,0,1656,1619,347,36,6.14,UP,{grid:151});
  for(let i=0;i<4;i++){
    const side=i%2===0,d=side?772:792,w=(side?1684:1376);
    group([0,0,0],[0,i*half,0],()=>{
      for(let j=0;j<3;j++){
        for(let s=0;s<=3;s++){
          const n=(s-1.5)*w/4;
          const tint=.67+rand()*.195;
          panel(shade(stone,tint),n,j*117+61,d,w/4-3,115,116,11,3.44,[0,0,.009*(rand()-.5)],{seg:2});
        }
      }
      for(let j=0;j<3;j++){
        const offset=(i===3&&j===1?other?4:14:0),n=(j-1)*w/3;
        const y=408+rand()*5+offset;
        panel(shade(stone,.73+.16*rand()),n,y,d,w/3-4,133,119,17,5.34,
          [-half+offset*.0023,0,.012*(rand()-.5)],{seg:3,grid:74});
      }
    });
  }
  // A fixed irregular surface with a crossfall into the corners. Keep
  // the first bifurcation inside the actual leaning trunk, not at its base.
  const h=(x,z)=>397+42*Math.exp(-(x*x+z*z)*.000006)+8*sin(z*.019+x*.013)+6*cos(x*.027-z*.027);
  const count=reduced?12:33;
  for(let v=0;v<=count;v++)for(let u=0;u<=count;u++){
    const x=(u/count-.5)*1472,z=(v/count-.5)*1448;
    const y=h(x,z)+r(-8,8);
    const j=vertex(shade(soil,r(.629,1.27)),x,y,z,(h(x-8,z)-h(x+8,z))/16,1,(h(x,z-8)-h(x,z+8))/16,.01);
    if(u*v)quad(j-count-2,j-1,j,j-count-1);
  }
  const {height:H,at,shoulders}=treeSkeleton(other);
  const knots=other?[[2.37,1049,45,92],[-.67,1951,38,55]]:[[.857,1494,37,78],[-1.23,1063,29,56],[2.872,1822,47,81]];
  // At the soil line the trunk spreads out in nine flutes. The folds
  // carry up the trunk, winding slightly as the cross-section narrows.
  // Use one connected skin for the full reach of a standing visitor.
  const roots=[];
  for(let j=0;j<9;j++){
    roots.push({a:j*tau/9+r(-.172,.172),w:r(.114,.229),toe:r(207,346),
      roll:r(-.121,.131),rise:r(158,283),veer:r(-95,95)});
  }
  const sq=x=>x*x,gauss=x=>Math.exp(-sq(x)),clamp=x=>Math.min(1,Math.max(0,x));
  function sample(a,y){
    const t=(y-120)/H;
    const [u,,v]=at(t);
    const theta=a+.127*sin(11*t+a)+.089*sin(y*.00231-1.25);
    const f=Math.max(0,y-381);
    let flute=0;
    for(const root of roots){
      const d=(a-root.a-(theta-a)*clamp(f/365)-root.roll*sin(f*.0071))*.5;
      flute+=root.toe*Math.exp(-f/root.rise)*gauss(1.596*sin(d)/(root.w+f*.00019));
    }
    let wound=0,scar=0;
    for(const [q,y0,dx,dy] of knots){
      const l=Math.hypot((y-y0)/dy,414*sin((theta-q)*.5)/dx);
      wound+=12*gauss((l-1.157)*3.48)-21*gauss(l*1.08);
      scar+=gauss(l*1.06);
    }
    const rad=H*(.038-.0335*t);
    const grooves=9.84*cos(theta*3+.28)+6.7*sin(theta*5)+5.91*sin(11*theta+3*t)
      +2.872*sin(19*a+sin(6*a+t*8)+t*4.65)+1.814*cos(27*a-t*8);
    const r=rad+wound+grooves*clamp(rad/148)+flute+63*Math.exp(-f/206);
    return [u+cos(a)*r,y,v+sin(a)*r,scar];
  }
  const rings=reduced?36:92;
  const ys=[332,381,407,433,459,487,528,579,648,735,846];
  for(let y=946;y<120+.477*H;y+=reduced?147:122)ys.push(y);
  if(!reduced)for(const [,y0,,dy] of knots){
    for(let j=-5;j<=5;j++){
      const y=y0+j*dy*.334;
      if(!ys.some(v=>Math.abs(v-y)<8))ys.push(y);
    }
  }
  for(let i=0;i<=16;i++)ys.push(120+H*(.48+i*.0325));
  ys.sort((a,b)=>a-b);
  let lower;
  for(const y of ys){
    const next=[],m=y<120+H*.51?rings:y<120+H*.77?rings/2:rings/4;
    for(let j=0;j<m;j++){
      const a=j*tau/m;
      const [x,,z,scar]=sample(a,y);
      const l=sample(a-tau/rings*.44,y),p=sample(a+tau/rings*.44,y);
      const b=sample(a,y-11),t=sample(a,y+11);
      const dx=p[0]-l[0],dz=p[2]-l[2];
      const tilt=(t[2]-b[2])*dx-(t[0]-b[0])*dz;
      const section=clamp((y-411)/427),band=section*.193+.807;
      // Encode a continuous circular coordinate for the longitudinal grain.
      // No atan seam. A dark callus is sculpted into the wood at each knot.
      next.push(vertex(shade(bark,band),x,y,z,22*dz,tilt,-22*dx,clamp(scar),
        -1+.23*cos(a),.23*sin(a)));
    }
    if(lower)for(let j=0;j<m;j++){
      const b=(j+1)%m;
      if(m===lower.length)quad(lower[j],next[j],next[b],lower[b]);
      else{
        k.ids.push(lower[2*j],next[j],lower[2*j+1]);
        quad(lower[2*j+1],next[j],next[b],lower[2*b]);
      }
    }
    lower=next;
  }
  const top=at(1);
  const peak=vertex(bark,top[0],top[1]+14,top[2],0,1,0,0,-1,0);
  for(let j=0;j<lower.length;j++)k.ids.push(lower[j],peak,lower[(j+1)%lower.length]);
  // Branch collars widen at the crotch and then taper inside the limb.
  // End them inside the old wood, including on the low side of a fork.
  for(const [origin,joint,radius] of shoulders){
    const d=joint.map((v,i)=>v-origin[i]),length=Math.hypot(...d);
    const t=(origin[1]-120)/H;
    const trunkRadius=H*(.038-.0335*t);
    const reach=trunkRadius*length/Math.hypot(d[0],d[2]);
    const along=[.21,.46,.73,.94,1.18,1.49,1.76];
    const path=along.map(f=>origin.map((v,i)=>v+d[i]*f*reach/length));
    sweep(bark,path,i=>radius*[.99,1.37,1.496,1.239,1.076,.92,.596][i],15);
  }
  // The main ribs fork into thinner, crooked surface roots. Both ends of
  // every branch terminate in solid wood or under the local soil height.
  for(const [j,root] of roots.entries()){
    const a=root.a,x=cos(a),z=sin(a),sign=j%2?1:-1;
    const start=at(.055),bias=root.veer;
    const along=(l,b,y)=>{
      const px=start[0]*(1-l/783)+x*l+z*b,pz=start[2]*(1-l/801)+z*l-x*b;
      return [px,h(px,pz)+y,pz];
    };
    const path=[along(177,0,34),along(276,bias*.06,12),along(354,bias*.33,-3),
      along(426,bias*.7,-2),along(494,bias*.86,5),along(555,bias*.77,4),
      along(608,bias*.48,-9),along(662,bias,-45)];
    const material=shade(bark,.77+.17*rand());
    sweep(material,path,i=>[16,26,36,42,34,26,16,8][i],11);
    sweep(shade(material,.91),[path[1],along(365,bias*.3,3),along(418,bias*.41+44*sign,7),
      along(478,bias*.53+113*sign,8),along(522,bias*.72+156*sign,-2),along(562,bias*.71+202*sign,-38)],
      i=>[14,17,24,18,11,4][i],8);
  }
  // Gravel, old mulch and fallen leaves accumulate against the stones.
  for(let i=0;i<173;i++){
    const x=r(-717,717),z=r(-699,699),y=h(x,z);
    const w=r(7,36),len=r(.69,1.36)*w;
    const material=shade(i%3?soil:stone,r(.29,.85));
    const n=5,vs=[];
    for(let j=0;j<n;j++){
      const a=j*tau/n;
      vs.push(vertex(material,x+cos(a)*w,y+r(-13,3),z+sin(a)*len,cos(a),.43,sin(a),.24));
    }
    const top=vertex(material,x+w*.3,y+w*r(.32,.95),z+len*.14,0,1,0,.28);
    for(let j=0;j<n;j++)k.ids.push(top,vs[(j+1)%n],vs[j]);
  }
  const bed=k.finish('광장 수목  /  노출된 뿌리와 화강석 두겁');
  // Quarter turns of the capstones meet on the axes. Chrome and the
  // offline reducer can otherwise disagree on the last bit of sin(π).
  const pointsXYZ=bed.attributes.position.array;
  for(let i=0;i<pointsXYZ.length;i++)if(Math.abs(pointsXYZ[i])<1e-12)pointsXYZ[i]=0;
  return bed;
}
