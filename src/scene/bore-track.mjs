import {BORE as b,xyz,kitPoint,point,yaw,boreWater} from './bore-plan.mjs';
import {skin,place} from './bore-masonry.mjs';
import {seeded} from './kit.mjs';
import {sweep} from './sweep.mjs';
const {bed}=b;
const clamp=x=>Math.min(1,Math.max(0,x));
const twist=(d,side)=>{
  const w=clamp((d-62.3)/2.33);
  return [-w*w*(side>0?.124:.25),w*w*(side>0?.132:-.052),w*w*(side>0?-.56:.17)];
};
// Flanged rail section. A wheel gouged the right rail upwards on its way
// over the end of the sleeper. The twisted, snapped end has a solid cap.
function track(k,side){
  const outline=[[-.079,.02],[-.079,.029],[-.065,.036],[-.022,.043],[-.011,.058],[-.011,.118],[-.018,.124],
    [-.035,.132],[-.037,.161],[-.032,.169],[-.017,.172],[.019,.172],[.033,.17],[.037,.161],
    [.035,.132],[.019,.124],[.011,.117],[.011,.058],[.022,.043],[.066,.036],[.079,.029],[.079,.02]];
  for(const [lo,hi] of [[50,56.02],[56.032,62.284],[62.297,side<0?64.76:64.53],[65.34,70.9]]){
    const m=skin();
    const count=Math.ceil((hi-lo)/(lo>62&&lo<65?.18:.54));
    function row(d){
      const [x,y,a]=d<65?twist(d,side):[0,0,0];
      return outline.map(([u,v])=>xyz(d,side*.7175+x+u*Math.cos(a)-v*Math.sin(a),bed+y+v*Math.cos(a)+u*Math.sin(a)));
    }
    let p=row(lo);
    for(let j=1;j<=count;j++){
      const q=row(lo+(hi-lo)*j/count);
      for(let i=0;i<p.length;i++){
        const l=(i+1)%p.length;
        m.quad(p[i],p[l],q[l],q[i]);
      }
      p=q;
    }
    if(hi<65){
      for(const [a,c] of [[0,5],[5,9],[9,11]]){
        for(let i=a;i<c;i++)m.quad(p[i],p[i+1],p[20-i],p[21-i]);
      }
    }
    m.finish(k,'rail',.47);
  }
  for(const d of [56.025,62.29]){
    const u=side*.7175;
    k.tag('borePlate');
    for(const l of [-1,1]){
      place(k,d,u+l*.021,bed+.079,.023,.068,.594,.74);
      for(const dx of [-.229,-.09,.085,.207]){
        k.rod(kitPoint(d+dx,u+l*.027,bed+.079),kitPoint(d+dx,u+l*.055,bed+.079),.019,.65);
      }
    }
  }
}
function bedding(k){
  const rnd=seeded(2345196);
  // A continuous, buried backing also provides the diffuse projector for
  // aggregate instances. The uneven visible bed rises above the water at both banks.
  k.tag('boreBed');k.box(-2.14,bed-.245,66.95,14.8,.26,33.9,.55);
  const gravel=skin(),lake=skin();
  let prev;
  const rows=[50,51.13,52.45,53.82,54.37];
  for(let d=54.84;d<=65.29;d+=.184)rows.push(d);
  rows.push(65.75,66.45,67.53,69.75,70.54);
  for(const d of rows){
    const bedRow=[];
    for(let j=0;j<=23;j++){
      const u=-2.429+4.858*j/23;
      const a=u+(j!==0&&j!==23?(rnd()-.5)*.126:0);
      const t=d+(d>50?(rnd()-.5)*.107:0);
      const h=boreWater(t,a);
      const crest=.121*clamp(1-Math.abs(h+.14)*1.9);
      const wall=.104*clamp((Math.abs(a)-1.58)*1.48);
      const height=bed-.084+crest+wall+rnd()*.042+.016*Math.sin(7.03*t-8*a);
      bedRow.push(xyz(t,a,Math.max(-1.33,height)));
    }
    if(prev)for(let j=1;j<bedRow.length;j++)gravel.quad(prev[j-1],prev[j],bedRow[j],bedRow[j-1]);
    prev=bedRow;
  }
  gravel.finish(k,'boreBed',.59);
  for(let d=55;d<64.91;d+=.33)lake.quad(xyz(d,-2.43,b.water),xyz(d,2.43,b.water),xyz(d+.33,2.43,b.water),xyz(d+.33,-2.43,b.water));
  lake.finish(k,'flood',.61);
}
export function boreTrack(k){
  const rnd=seeded(118609);
  bedding(k);
  for(const side of [-1,1])track(k,side);
  for(let j=0;j<33;j++){
    const d=50.4+.62*j;
    const displaced=d>62.6&&d<65.3;
    const skew=(rnd()-.5)*(displaced?.56:.045),shift=(rnd()-.5)*(displaced?.64:.07);
    k.tag('sleeper');
    if(j===22||j===15){
      place(k,d,-.69,bed-.067,1.04,.153,.223,.66,skew-.038);
      place(k,d+.09,.569,bed-.088,1.28,.154,.235,.57,skew+.13,0,-.051);
      continue;
    }
    place(k,d,shift,bed-.067,2.42,.154,.234,.53+rnd()*.26,skew);
    if(d>65.3)continue;
    k.tag('borePlate');
    for(const side of [-1,1]){
      const x=.7175*side+shift,s=d+side*skew*.692;
      place(k,s,x,bed+.014,.325,.012,.195,.48,skew);
      const clamp=()=>{
        for(const r of [-1,1]){
          const u=x+r*.117;
          place(k,s,u,bed+.039,.054,.04,.13,.69,skew);
          if(rnd()<.077)continue;
          k.rod(kitPoint(s,u,bed+.054),kitPoint(s,u,bed+.076),.0181,.64);
          if(j<17||j===20){
            const path=[[-.047,.129,.051],[-.069,.09,.067],[-.039,.066,.049],[.022,.073,.045],[.057,.123,.076],[.035,.145,.057]];
            sweep(k,'borePlate',path.map(([ds,v,y])=>kitPoint(s+ds,x+r*v,bed+y)),.0081,.81,{steps:1,sides:6});
          }
        }
      };
      if(j<20)k.caster(clamp);else clamp();
    }
  }
}
