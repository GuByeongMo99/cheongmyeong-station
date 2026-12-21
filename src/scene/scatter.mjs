import * as T from 'three';
import {seeded} from './kit.mjs';
import {pileAt} from './fittings.mjs';
import {waterField,WATER_Y} from './ground.mjs';
const whole=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const P=(x,y,s)=>new T.Vector3(x,y,-s);
const scale=(rgb,k)=>rgb.map(v=>v*k);
const browns=[[.158,.052,.007],[.108,.042,.006],[.212,.084,.009],[.32,.156,.028],[.211,.068,.013],[.045,.026,.012],[.292,.158,.038],[.16,.119,.025]];
const greens=[[.062,.089,.017],[.103,.134,.012],[.209,.196,.019]];
const grit=[[.147,.128,.105],[.224,.205,.174],[.179,.17,.15],[.065,.059,.053],[.325,.302,.251],[.209,.166,.123]];
const plaster=[[.644,.589,.461],[.337,.312,.252],[.043,.126,.099],[.383,.359,.326],[.566,.523,.425]];
function samples(seed){
  const rnd=seeded(seed);
  const r=(a=0,b=1)=>a+(b-a)*rnd();
  const one=A=>A[Math.floor(r()*A.length)];
  const stain=A=>scale(one(A),r(.61,1.13));
  return {r,one,stain};
}
function ballast(batch,small){
  const {r}=samples(76289);
  const aggregates=[[.108,.114,.123],[.142,.125,.103],[.096,.085,.066],[.057,.052,.057],[.083,.073,.066],[.119,.116,.111]];
  const field=small?8560:14121;
  for(let j=0;j<field+(small?2386:3891);j++){
    const x=r(.728,4.89),s=j<field?r(-2.85,22.7):r(-9.96,-2.85);
    const beam=Math.abs(((s+9.74+.31)% .62)-.31)<.106&&Math.abs(x-2.55)<1.23;
    if(beam&&r()<.96)continue;
    const lane=Math.min(Math.abs(x-1.8325),Math.abs(x-3.2675));
    const width=r(.052,.183),h=width*r(.376,.91);
    const bank=clamp(1-Math.min(x-.68,4.92-x)*1.51,0,1);
    const y=-1.333+h*.421+bank*r(.004,.031);
    if(bank>.19&&r()<.743){
      const w=width*(1.15+bank*.47);
      batch.item('BALLAST',x,-1.336,s,w,h*1.41,w*1.16,scale(aggregates[3],r(.72,1.27)),r(-.27,.34),r(0,whole),r());
    }
    if(lane<.118&&y> -1.26)continue;
    const side=aggregates[Math.floor(r(0,aggregates.length))];
    batch.item('BALLAST',x,y,s,width,h,width*r(.58,1.12),scale(side,r(.47,1.34)),r(-.28,.28),r(0,whole),r(-.4,.33));
  }
}
function hardware(k){
  const {r}=samples(5290);
  // Real steel studs sit on the platform edge. The long narrow ribs behind
  // them belong to the original geometry and retain their baked coordinates.
  const rubber=[.806,.449,.042];
  for(let row=-6;row<9;row++)for(let j=0;j<5;j++)for(let c=0;c<4;c++){
    const s=.35+row*.45+.049+j*.088,x=-.159+c*.088;
    if(s>4.39||s< -1.9||r()<.014)continue;
    k.item('STUD',x,.0173,s,.039,.0085,.039,scale(rubber,r(.71,1.04)),0,r(0,.65),0);
  }
}
export function scatter(batch,ground,small){
  const {r,one,stain}=samples(7301831);
  const sample=()=>{
    const k=r();
    if(k<.47){
      const t=r(0,whole),rad=Math.sqrt(r());
      return [-4.41+rad*3.39*Math.cos(t),8.32+rad*2.638*Math.sin(t)];
    }
    if(k<.62)return [r(-6.29,-4.363),r(4.33,7.616)];
    if(k<.78){
      const t=r(0,whole),rad=r(.74,1.24);
      return [-2.48+1.38*rad*Math.cos(t),4.11+1.75*rad*Math.sin(t)+.36*Math.cos(t)];
    }
    if(k<.835)return [r(-3.65,.15),r(9.5,16.5)];
    if(k<.90)return [r(-.17,.63),r(1.03,16.53)];
    return [r(-5.96,.48),r(.8,10.72)];
  };
  for(let j=0;j<(small?4200:8650);j++){
    const [x,s]=sample();
    if(x< -6.31||x>.628)continue;
    const h=pileAt(x,s),size=.0053+.033*r()**2;
    if(h>.117)continue;
    const a=r(0,whole),d=size*r(.43,1.28),rise=size*r(.19,.74);
    const y=x>-.212?.01:0;
    batch.item('GRIT',x,y+rise*.318,s,size,rise,d,stain(grit),r(-.241,.33),a,r(-.352,.35));
    if(y<.002)ground.stamp(x,s,size*.96,d*.94,a,.564);
  }
  for(let j=0;j<811;j++){
    const [x,s]=sample();
    if(x< -6.26||x>-.27)continue;
    const h=pileAt(x,s);
    if(h>.051)continue;
    const delta=waterField(x,s);
    if(delta>.12&&r()<.91)continue;
    const w=r(.03,.114)*r(.64,1.21),d=w*r(.41,1.12),rise=w*r(.14,.47),a=r(0,whole);
    const solid=r()>.54;
    batch.item(solid?'PLASTER':'CHIP',x,rise*.424,s,w,rise,d,stain(solid?grit:plaster),r(-.19,.19),a,r(-.23,.24));
    ground.stamp(x,s,w*.925,d*.94,a,.72);
  }
  // Leaf drifts collect on the bank, in grout and under the bench. Keep
  // the centre of the puddle open, with only a few leaves resting on water.
  for(let j=0;j<1367;j++){
    const [x,s]=sample();
    if(x< -6.21||x>.622||pileAt(x,s)>.06)continue;
    const depth=waterField(x,s);
    if(depth>.09&&r()<.89)continue;
    const a=r(0,whole),len=.037+.119*r()**1.43,w=r(.31,.59)*len;
    const y=x>-.22?.0228:depth>.04?WATER_Y+.0036:.0032;
    const start=P(x,y+len*.023,s);
    const dir=P(Math.cos(a),.011+r()*.033,Math.sin(a));
    const color=stain(r()<.068?greens:browns);
    batch.plant(r()<.84?'DRY':'PETAL',start,dir,w,len,color,undefined,r(-.125,.125),r(.41,1.36));
    if(x<-.22)ground.stamp(x+Math.cos(a)*len*.48,s+Math.sin(a)*len*.48,len*.794,w*.926,a,.6);
    if(r()<.42)batch.rod('TWIG',start,start.clone().addScaledVector(dir,-len*.16),.0021,scale(color,.88));
  }
  for(let i=0;i<177;i++){
    const [x,s]=sample();
    if(x< -6.24||x>.0||pileAt(x,s)>.06)continue;
    const angle=r(0,whole);
    let start=P(x,.005,s);
    const length=r(.066,.36),dr=r(.002,.012),col=stain(browns);
    for(let j=0;j<3;j++){
      const a=angle+r(-.22,.22);
      const end=start.clone().addScaledVector(P(Math.cos(a),r(-.001,.063),Math.sin(a)),length/3);
      batch.rod('TWIG',start,end,dr*(1.-.16*j),scale(col,.47));
      start=end;
    }
    ground.stamp(x+.5*length*Math.cos(angle),s+.5*length*Math.sin(angle),length*.84,dr*1.53,angle,.53);
  }
  ballast(batch,small);hardware(batch);
  drifts(batch,small);
}

// Natural spill at the vents. Keep the service stair and the narrow lane
// beside the counter clear, including the step down to the lower bed.
function drifts(batch,small){
  const {r,stain}=samples(4768241);
  for(const [x,s,w,d] of [[-3.143,-2.41,2.743,3.411],[-1.88,20.741,2.31,3.814],
    [-5.142,25.58,1.273,3.77],[-1.036,31.654,1.67,3.782],[-2.323,42.915,1.532,3.915],
    [-2.44,47.371,1.334,3.634],[-5.473,-5.282,1.171,2.686],[-4.89,18.537,1.036,3.257]]){
    for(let j=0;j<(small?136:249);j++){
      const angle=r(0,whole),radius=Math.sqrt(r());
      const a=x+Math.cos(angle)*radius*w,b=s+Math.sin(angle)*radius*d;
      if(a< -6.264||a>-.338||b>49.942||b< -9.913||b>43.5&&a> -1.246)continue;
      const dir=r(0,whole),size=.031+.091*r()**1.61;
      if(j%3===1){
        const shoot=P(Math.cos(dir),.018,Math.sin(dir));
        batch.plant(j%7?'DRY':'PETAL',P(a,.0041,b),shoot,size*.51,size,stain(browns),undefined,r(-.14,.14),.71);
      }else{
        const exposed=r()>.739,chip=size*(exposed?.834:.369),height=chip*r(.214,.583);
        batch.item(exposed?'CHIP':'GRIT',a,height*.427,b,chip,height,chip*r(.354,1.143),stain(exposed?plaster:grit),r(-.23,.23),dir,r(-.223,.223));
      }
    }
  }
}
