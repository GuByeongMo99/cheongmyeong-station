// Window sashes behind the balcony slab are shaded by the glazing pass.
// Anything deep enough for parallax is attached to the bank-side building.
import {SURF,dark} from './skyline-mesh.mjs';
import {seeded} from './kit.mjs';
const {LOADING,CAST,METAL,ENAMEL}=SURF;
const frame=0x453e39,steel=0x8a8676,aluminium=0xa19a8a,rust=0x7b4836;
const drab=0x596358,shade=0x373936,concrete=0xa69683;
const signs=new Map([[-143,14],[-66,15],[-15,16],[74,17],[115,18],[155,19],[208,20],[249,21]]);
export function streetFront(g,f,{s,d,w,H,front,seed,cut,core,mid,stride,apt,brick,glass,small}){
  if(d>380||s>304||s< -307)return;
  const box=(...args)=>g.box(f,...args);
  const tube=(a,b,r,c=steel,n=5)=>g.tube(f(...a),f(...b),r,c,METAL,n);
  const rng=seeded(seed+12011);
  const pipe=(p,r,c)=>{for(let i=1;i<p.length;i++)tube(p[i-1],p[i],r,c)};
  const wide=signs.has(s);
  if(s===115||s===-143||s===74)serviceYard(g,f,s,w,front,small);
  const edge=front+(apt?.53:glass?.19:.907),z=edge+.047;
  const side=mid>0?-1:1;
  const x=(apt?side:-side)*(.5*w-6.2);
  const b=apt?3.18:4.41;
  const paint=brick?0x63473b:apt?0x4e6155:0x484745;
  // Two steps, bevel flashing and a front lower fascia. The interior
  // occupies the old wall. Do not project a shutter in front of windows.
  box(x,1.583,z,6.49,3.237,.527,frame,METAL);
  box(x,.283,z+1.529,7.168,.231,2.317,concrete);
  box(x,.541,z+1.192,6.748,.291,1.972,0x8a7865);
  box(x,1.864,z+.294,5.819,2.887,.156,paint,LOADING,1,1,seed);
  for(const q of [-1,1]){
    box(x+q*3.172,1.89,z+.471,.276,3.116,.417,frame,METAL);
    tube([x+q*2.927,3.489,z+2.423],[x+q*2.927,4.297,z-.187],.057,rust);
    box(x+q*2.887,3.492,z+1.401,.091,.169,2.369,shade,METAL);
  }
  box(x,3.369,z+1.114,7.318,.231,2.73,steel,METAL);
  box(x,3.404,z+2.466,7.446,.41,.17,paint,METAL);
  if(wide){
    const sign=signs.get(s),ink=[0x694837,drab,0x583b2d,0x325756,0x674533,0x534331,0x3a565b,0x4a5046][sign-14];
    box(x,4.089,z+.386,6.939,1.089,.809,frame,METAL);
    box(x,4.093,z+.832,6.763,.988,.146,ink,ENAMEL,1,1,sign,CAST);
    for(const d of [-1,0,1])box(x+d*2.57,4.723,z+1.023,.512,.164,.564,steel,METAL);
  }
  const trunk=mid+core*(rng()>.5?.429:-.431);
  pipe([[trunk,H-.258,front-.074],[trunk,H-.57,z+.211],[trunk,.987,z+.241],[trunk,.391,z+.583]],.122,rust);
  if(!small)for(let i=1;i*stride<H-.41;i+=2){
    const y=i*stride;
    box(trunk,y,front+.641,.387,.221,1.36,steel,METAL);
  }
  if(apt){
    // Shallow external loggias. Use the actual surviving length of the
    // storey, leaving interrupted trays below the fractured corner.
    const columns=Math.max(2,Math.round(w/8.1));
    for(let j=2;j*stride<H-.211;j++){
      const y=j*stride,short=y>=cut;
      const shift=short?mid:0,length=short?core:w;
      for(let i=0;i<columns;i++){
        const x=((i+.5)/columns-.5)*(w-.36),l=(w-.36)/columns-.71;
        if(Math.abs(x-shift)+l/2>length/2||i===(side>0?0:columns-1))continue;
        if((i+j+seed)%3===0){
          box(x,y+.098,front+.736,l,.212,.628,steel,METAL);
          box(x,y+.64,front+1.011,l,.098,.082,frame,METAL);
          for(const q of [-1,1])box(x+q*l*.469,y+.394,front+.957,.094,.617,.138,frame,METAL);
        }else if(!small&&(i+j)%5===2){
          const v=x-.237*l;
          box(v,y+.547,front+.564,1.237,.842,.723,aluminium,METAL);
          box(v,y+.561,front+.947,.758,.572,.081,shade,LOADING,1,1,seed+3);
          box(v,y+.157,front+.595,1.423,.119,.866,frame,METAL);
        }
      }
    }
    // A damaged gable leaves a narrow service spine with a precast cap.
    const far=side*w*.5,L=Math.min(cut,H);
    for(const i of [.184,.691])box(far,L*.5,front*(i-.28),.571,L,.571,0x705f4e);
    if(L>1)box(far,L-.51,0,.81,.431,front*1.65,steel);
  }else{
    const prime=brick&&Math.abs(s)<=154;
    for(let j=1;j*stride<H-.12;j++){
      const y=j*stride,shift=y>=cut?mid:0,length=y>=cut?core:w;
      if(y>=cut&&cut>0&&j%2===0)continue;
      const awning=prime&&j%3===1;
      box(shift,y+.021,front+.176,length-.318,.288,.643,brick?0x785849:0x756557);
      if(awning)box(shift,y-.211,front+.521,length-.437,.151,.938,0x6d6660,METAL);
      if(!prime||small)continue;
      const m=Math.floor(length/4.811);
      for(let i=1;i<m;i++){
        const x=shift+(i/m-.5)*(length-.131);
        box(x,y+.26,front+.474,.145,.583,.214,frame,METAL);
        if(awning)tube([x,y-.754,front-.04],[x,y-.221,front+.962],.044,rust,4);
      }
    }
    if(prime){
      // Exterior maintenance platforms joined by sloping stairs. Side
      // rails follow each landing even above the partial collapse.
      const x=mid+.293*core,z=front+1.611;
      let last=null;
      for(let j=1;j*stride<H-.221;j++){
        const y=j*stride;
        box(x,y,z,4.837,.221,2.179,frame,METAL);
        for(const q of [-1,1]){
          tube([x+2.247*q,y,z+.873],[x+2.247*q,y+1.122,z+.873],.063,steel);
          tube([x+2.247*q,y-.077,front-.014],[x+2.247*q,y-.077,z+.889],.116,steel);
        }
        for(const h of [.528,1.046])tube([x-2.316,y+h,z+.874],[x+2.316,y+h,z+.874],.059,steel);
        const q=j%2===1?1:-1;
        if(last!==null){
          for(const a of [-.312,.339]){
            tube([x-1.866*q,last,z+a],[x+1.866*q,y,z+a],.119,rust);
            tube([x-1.866*q,last+.931,z+a],[x+1.866*q,y+.93,z+a],.061,steel);
          }
          if(!small)for(let i=1;i<13;i++){
            const t=i/13;
            box(x+(2*t-1)*1.866*q,last+stride*t,z,.329,.087,.864,0x605951,METAL);
          }
        }
        last=y;
      }
    }
  }
  // Protect the low floors from intermittent flooding with twin risers
  // and a cage over the fan. Keep loading signs exposed at street level.
  if(!wide)return;
  const t=-Math.sign(x)*(.5*w-4.146),Z=front+.916;
  if(Math.abs(t-x)<5.8)return;
  const Y=Math.min(b+1.383,H-.5,cut-.369);
  if(Y<1.5)return;
  for(const q of [-1,1])pipe([[t+.32*q,.22,Z+.473],[t+.32*q,Y-.58,Z+.446],[t+.32*q,Y,Z-.936]],.199,q<0?steel:paint);
  box(t,1.737,Z+.444,1.761,1.326,1.134,paint,METAL);
  box(t,1.826,Z+1.056,1.514,.861,.136,shade,LOADING,1,1,seed+7);
  for(const a of [-.567,.58])box(t+a,.682,Z+.472,.189,1.371,.693,0x615854,METAL);
}

function serviceYard(g,f,s,w,front,small){
  // Broken paving follows the bottom of the first row of brick windows.
  // A return along the gable makes a distinct alley between the workshops.
  const box=(...a)=>g.box(f,...a),left=-.5*w,z=front+1.018;
  const tube=(a,b,r,c=steel,n=5)=>g.tube(f(...a),f(...b),r,c,METAL,n);
  const random=seeded(32333+s),count=Math.round(w/2.279),span=(w+2.827)/count;
  const slab=[0x7b7b72,0x777369,0x7b736b,0x807971,0x787463];
  for(let i=0;i<count;i++){
    const x=left-1.414+span*(i+.5);
    const step=.872-random()*.041;
    box(x,step-.236,z+.726,span-.036,.472,3.226,slab[i%5],CAST);
    if((i+Math.abs(s))%7!==3){
      box(x,step-.318,z+3.366,span-.045,.524,1.962,slab[(i+3)%5],CAST);
      box(x,step-.069,z+4.186,span-.064,.193,.315,0x978c78);
    }
    if(i%3===2){
      box(x,step+.013,z+.043,.674,.075,.746,shade,METAL);
      if(!small)for(let j=-2;j<=2;j++)box(x+.129*j,step+.041,z+.043,.058,.052,.753,steel,METAL);
    }
  }
  const end=left-1.128;
  box(end,.602,-.274,2.547,.43,2*front-1.189,0x67645a);
  for(let i=0;i<2*front-.617;i+=2.24)box(end-1.203,.803,front-i-1.942,.193,.277,2.179,0x927e69);
  for(const q of [-1,1]){
    tube([left+.054,1.456,q*front*.611],[left-.59,2.122,q*front*.611],.179,steel);
    tube([left-.59,2.101,q*front*.611],[left-.58,6.34,q*front*.611],.174,steel);
    tube([left-.58,6.34,q*front*.611],[left+.124,6.34,q*front*.611],.167,steel);
    box(left-.238,4.361,q*front*.611,.947,.119,.439,shade,METAL);
  }
  box(left-.6,4.219,0,1.419,.152,front*1.914,frame,METAL);
  for(const dz of [-.632,.044,.706]){
    const c=dz*front;
    tube([left-.079,3.157,c],[left-1.214,4.123,c],.094,rust);
    box(left-.074,2.401,c,.471,3.836,.846,0x826154);
  }
  for(const k of [0,1,2]){
    const x=left+1.23+k*1.211,cz=z+1.273;
    const y=.858+(k===1?.074:0),barrel=k!==2||s===74;
    if(barrel){
      const tone=k===0?drab:rust;
      g.tube(f(x,.84,cz),f(x,y+1.247,cz),.44,tone,METAL,9,.444,true);
      for(const h of [.16,.816,1.167])g.tube(f(x,y+h,cz),f(x,y+h+.067,cz),.479,dark(tone,1.32),METAL,9,.474,true);
    }else{
      box(x,1.413,cz,1.207,1.169,1.268,0x866d4b);
      for(const v of [-1,1])box(x+.407*v,1.413,cz,.134,1.23,1.322,0x4b4739,METAL);
    }
  }
  if(s!==115)return;
  // Vented cabinets along the back lane. A cracked wall keeps the
  // receding alley legible through the gap between the two blocks.
  for(let j=0;j<6;j++){
    const c=-front-2.37-j*4.74;
    box(left+.513,1.491,c,.257,j===2?.682:1.67,4.708,0x847566);
    box(left+.513,1.568,c+2.318,.572,2.336,.493,0x746451);
    if(j%3===1){
      box(left-.176,1.791,c,1.153,2.018,2.432,0x6c766a,METAL);
      for(const p of [-.5,.676])box(left-.777,1.951,c+p,.096,.748,.917,shade,METAL);
    }
  }
}
