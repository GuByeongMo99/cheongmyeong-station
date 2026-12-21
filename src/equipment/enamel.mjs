import {workbench,UP,RIGHT,LEFT,half,PI,sin,cos} from './foundry.mjs';
import * as T from 'three';
// A folded metal or leather handle. Each return is curved and the thumb
// side is wider than the narrow edge that one sees from the front.
export function strap(k,m,path,width,thickness=1.5,segments=27){
  const p=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
  let last;
  const z=new T.Vector3(0,0,1),a=z.clone(),b=z.clone(),pt=z.clone(),normal=z.clone();
  for(let j=0;j<=segments;j++){
    const v=j/segments,o=p.getPointAt(v),d=p.getTangentAt(v);
    a.crossVectors(z,d).normalize();b.crossVectors(d,a).normalize();
    const row=[];
    for(let i=0;i<12;i++){
      const ang=(i+.5)/12*2*PI;
      const s=Math.sign(sin(ang)),f=.5*(width-thickness);
      pt.copy(o).addScaledVector(a,cos(ang)*thickness*.5).addScaledVector(b,f*s+sin(ang)*thickness*.5);
      normal.copy(a).multiplyScalar(cos(ang)).addScaledVector(b,sin(ang));
      row.push(k.vertex(m,...pt,...normal,Math.abs(sin(ang))*.93,i/12,v));
    }
    if(last)for(let i=0;i<12;i++){const l=(i+1)%12;k.quad(last[i],last[l],row[l],row[i])}
    last=row;
  }
}
function mug(k,x,z,angle,scale,colour,stain){
  const {group,turn,disc,cord}=k;
  group([x,0,z],[0,angle,0],()=>{
    const spin=(m,row)=>turn(m,0,0,0,row.map(([h,r,w=0])=>[h*scale,r*scale,w]),44,UP,false);
    // Thin deep-drawn steel rolls back into itself around the top. The
    // stain line and tea residue are lower than the rolled rim.
    spin(colour,[[4,.1],[2,29],[0,33.4,.79],[.2,37.2,.921],[2.6,39.39,.722],
      [5.6,40,.32],[9,40.12],[24,40.92,.15],[49,42],[78,43.4,.124],[95,44.32,.54],[100,44.56,.72]]);
    spin('midnight',[[95.3,44],[96,44.9,.833],[98,46.28,.523],[99,47.131,.384],
      [101.7,47.081,.92],[103.773,45.784,.83],[104,43.312,.488],[103.4,42.469,.461],[100,41.628,.19],[97,41.711]]);
    spin('cream',[[98,42],[77,40.75,.032],[63,40.11],[49,39.41,.31],[19,38.301,.45],
      [14,38.013],[11,37.186,.483],[8,32.44,.378],[8,22,.991],[7,.03]]);
    if(stain){
      spin('oxidized',[[34.76,38.94],[32.63,38.94,.356],[31.91,38.733]]);
      disc([.073,.029,.011,4],0,9,0,38.56*scale,16*scale,UP,40,.67);
    }
    const trace=[[42,81],[56,86],[70,83],[78,72],[77,58],[70,41],[57,29],[39,23]].map(([x,y])=>[scale*x,scale*y,0]);
    strap(k,colour,trace,16.31*scale,3.461,23);
    for(const s of [-1,1])cord(colour,trace.map(([a,b])=>[a,b,6.93*s*scale]),1.551,6,3);
    for(const y of [24,80])disc('nickel',(y===80?42:39)*scale,y*scale,0,4.116*scale,4,RIGHT,16);
    spin('jade',[[87,44.064],[84,43.99,.61],[83.544,43.83]]);
  });
}
export function set(reduced=false,single=null){
  const k=workbench(reduced),{group,panel,turn,disc,plane,cord,screw,finish}=k;
  if(single==='cup'){
    mug(k,0,0,0,.981,'cream',true);
    return finish('구호소  /  물때가 남은 법랑 컵');
  }
  group([single?0:38,0,0],[0,single?0:-.221,0],()=>{
    const body=[.037,.131,.113,2];
    // Recessed foot, steel bottom seam and double-walled shoulders.
    turn('rubber',0,0,0,[[0,49],[.9,54,.51],[4,56,.71],[12,56.98],[17,55.9]],40,UP);
    turn('steel',0,0,0,[[9,56],[11,57,.711],[19,57,.36],[21,55,.85]],42,UP);
    turn(body,0,0,0,[[20,54],[22,56,.84],[29,56.337,.14],[49,55.78],[82,54.711],[155,54.429],
      [219,54.917],[253,55.641],[267,56.27,.183],[275,55.598,.412],[283,53.21,.56],
      [292,46.651,.382],[298,39.53,.478],[304,33.1,.92],[312,31.669]],48,UP);
    for(const y of [28,32,260,264])disc('jade',0,y,0,56.782,1.613,UP,44,.682);
    for(const y of [61,247]){
      disc('steel',0,y-7,0,56.57,15.639,UP,48,.847);
      disc('nickel',0,y-5.73,0,56.98,1.321,UP,48);
      panel('gun',-55,y,0,24,25,15,5,2.79,LEFT);
      panel('nickel',-62,y,0,21,16,9,4,1.68,LEFT);
      screw(-67,y,0,4.43,LEFT);
    }
    // Hinged resin side handle running up to the two band clamps.
    const trace=[[-57,61,0],[-71,61,0],[-85,66,0],[-91,85,0],[-89,138,0],[-88,210,0],[-84,236,0],[-73,245,0],[-56,247,0]];
    strap(k,'bakelite',trace,23,10.611,37);
    for(const n of [-1,1])cord('rubber',trace.map(([x,y,z])=>[x-2,y,n*8.81]),1.79,7);
    for(let i=0;i<6;i++)panel('coal',-84.786,123+i*13,0,19,3,3,1,.866,RIGHT);
    // The screw-on drinking cap covers the neck and tapers to a broad base.
    disc('nickel',0,304,0,36,9,UP,32);
    turn('blackPaint',0,0,0,[[307,38.29],[308,46.13,.791],[313,47.695],[321,47.681,.573],
      [323,46.813,.84],[350,46.118],[378,43.242],[384,41.42,.436],[390,36.862,.47],[391,30.142,.912]],42,UP);
    disc('nickel',0,312,0,48.643,7.61,UP,44,.646);
    for(let i=0;i<4;i++)disc('coal',0,329+i*5,0,47.6-.127*i,2.26,UP,44,.853);
    disc('steel',0,390,0,29.111,1.913,UP,42,.76);
    disc('gun',0,391.72,0,25.83,1.31,UP,42,.362);
    const label=(id,y,w,h,tilt)=>plane('chalk',0,y,0,w,h,id,null,2.7,(u,v)=>{
      const a=((u-.5)*w+(v-.5)*h*tilt)/55.113,r=55.3+.233*sin(18*u);
      return [sin(a)*r-w*(u-.5),-tilt*(u-.5)*w,r*cos(a)];
    });
    label(41,167,86,28,.08);label(42,211,78,12,0);
  });
  if(single)return finish('음용수용 보온병');
  mug(k,-131,24,2.899,1.047,'cream',true);
  mug(k,167,18,-.371,.936,'blue',false);
  return finish('첫 배를 기다린 두 사람');
}
