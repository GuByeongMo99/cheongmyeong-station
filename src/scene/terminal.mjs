// Equipment still in use on the landing. All pieces in this batch
// have a fixed world pose, including the paper behind the shutters.
import {K,color,tone,slate,steel,age,char,tire,amber,ivory,dark,plus,cos,sin} from './crossing-kit.mjs';
import {PIER,dock,posts} from './pier-plan.mjs';
import {seeded} from './kit.mjs';
export const imprints={
  times:[2,2,776,886],route:[780,2,2045,540],notice:[780,544,1344,888],
  tickets:[1348,544,2045,891],rations:[2,891,502,1149],letter:[506,891,1522,1150],
  one:[1527,896,1689,1149],two:[1697,896,1864,1149],three:[1871,896,2045,1149],
  danger:[2,1160,973,1318],line:[980,1160,2045,1318]
};
const navy=color(K.PAINT,[.043,.159,.146]),salmon=color(K.PAINT,[.621,.118,.041]);
const cream=color(K.PAINT,[.629,.529,.408]),enamel=color(K.PAINT,[.161,.278,.235]);
export function terminal(k,M,small,drawEquipment=true){
  const rand=seeded(1015712);
  const {tube}=k,b=(m,...args)=>k.box(m,dock,...args);
  const wood=color(M.OAK,[.241,.118,.052]),nickel=color(M.BRASS,[.62,.336,.104]);
  const paper=color(M.STAMP,[.7,.7,.7]),memo=color(M.MAIL,[.77,.738,.64]),beacon=color(M.BULB,[.998,.483,.037]);
  const bolt=(x,y,v,r=.016,m=steel)=>tube(m,dock(x,y,v),dock(x,y,v+.024),r,r*.92,6,true);
  const plaque=(m,origin,x,y,z,w,h,id)=>{
    const a=imprints[id].map((c,i)=>c/(i%2?1320:2048));
    k.quad(m,origin(x-w/2,y+h/2,z),origin(x+w/2,y+h/2,z),origin(x+w/2,y-h/2,z),origin(x-w/2,y-h/2,z),a);
  };
  const sign=(x,y,z,w,h,id)=>{
    b(navy,x,y,z,w+.048,h+.047,.049);
    plaque(paper,dock,x,y,z+.026,w,h,id);
    if(!small)for(const i of [-1,1])bolt(x+i*(w/2-.037),y+h/2-.037,z+.024,.012);
  };
  const desk=(turn,x0,y0,v0)=>(x,y,z)=>dock(x0+cos(turn)*x+sin(turn)*y,y0+z,v0+sin(turn)*x-cos(turn)*y);
  // Planks and the mounting feet of the benches. The centre one has
  // a pair of stamped ferry tickets, waiting under the short-wave set.
  for(const [j,x]of PIER.seats.entries()){
    const z=.106;
    b(slate,x,5.329,z,.166,.192,.037);
    plaque(paper,dock,x,5.329,z+.021,.109,.166,['one','two','three'][j]);
    bolt(x-.068,5.33,z+.018,.007);bolt(x+.068,5.33,z+.018,.007);
  }
  const rx=1.375;
  if(drawEquipment){
    b(tire,rx,4.926,.598,.346,.26,.146);
    b(amber,rx,4.931,.61,.33,.239,.15);
    b(navy,rx,4.947,.691,.29,.17,.012);
    b(dark,rx-.056,4.968,.7,.131,.068,.016);
    b(amber,rx-.055,4.965,.709,.116,.044,.004);
    b(tire,rx-.031,4.963,.713,.004,.047,.006);
    for(let j=0;j<9;j++)b(char,rx-.109+j*.022,4.908,.705,.008,.029,.009);
    for(const y of [4.978,4.9])bolt(rx+.092,y,.688,.032,char);
    tube(steel,dock(rx+.122,5.04,.595),dock(rx+.193,5.493,.566),.006,.004,6);
    tube(char,dock(rx-.12,5.03,.61),dock(rx-.12,5.076,.61),.024,.022,8,true);
    tube(beacon,dock(rx+.043,5.051,.613),dock(rx+.043,5.09,.613),.021,.018,12,true);
  }
  for(let i=0;i<2;i++){
    const top=desk(i?.175:-.144,1.086-.098*i,4.799+i*.002,.681+.054*i);
    k.box(color(M.PLATE,cream.slice(1)),top,0,0,-.003,.293,.137,.005);
    plaque(memo,top,0,0,.001,.29,.134,'tickets');
  }
  // Left luggage. Webbing, hard corners, zipper tracks and handle.
  if(drawEquipment)for(const [i,x] of [-5.12,.113,7.34].entries()){
    const h=i===1?.328:.409;
    const z=.558,y=4.794+h*.5;
    b(i===0?enamel:i===1?age:wood,x,y,z,.546,h,.31);
    b(char,x,y,z+.097,.555,h+.009,.026);
    for(const side of [-1,1]){
      b(steel,x+.197*side,y,z,.032,h+.019,.32);
      b(tire,x+.069*side,y+h*.5+.026,z,.027,.062,.042);
      b(nickel,x+.093*side,y+h*.5,z+.102,.059,.027,.108);
    }
    b(tire,x,y+h*.5+.062,z,.171,.029,.04);
    plaque(paper,dock,x,y,z+.158,.254,.129,'rations');
  }
  // Enamel flasks and two chipped cups for the first crossing.
  if(drawEquipment)for(const [x,h,m,r] of [[1.865,.346,navy,.061],[1.696,.11,ivory,.048],[1.968,.099,slate,.045]]){
    const at=y=>dock(x,4.796+y,.598);
    tube(m,at(0),at(h),r*.919,r,14,true);
    tube(steel,at(h-.021),at(h+.006),r*1.04,r*1.04,14,true);
    if(h>.2)tube(tire,at(h),at(h+.062),r*.843,r*.78,12,true);
    else tube(wood,at(h+.006),at(h+.009),r*.912,r*.921,14,true);
  }
  sign(-9.577,5.72,-2.261,3.142,1.324,'route');
  // Hanging conduit and the enameled trim are carried on the rafters.
  for(let j=-3;j<=3;j++){
    const x=4.13*j;
    b(tone(steel,.761),x,7.579,1.31,.084,.152,8.045);
    b(slate,x,7.514,1.31,.197,.028,8.055);
    b(ironGrey,x,7.646,3.32,.255,.243,.253);
  }
  for(let j=0;j<15;j++)b(tone(slate,.872+.187*rand()),-2.39,7.639,-3.437+j*.598,29.554,.041,.064);
  for(let j=0;j<3;j++)tube(steel,dock(-13.64,7.45,1.664+j*.097),dock(10.966,7.45,1.664+j*.097),.028,.027,6);
  if(small)return;
  // Lid hinge, reception grille, screws and bent mug handles.
  if(drawEquipment){
    for(const x of [rx-.144,rx+.144])for(const y of [4.831,5.023])bolt(x,y,.683,.006,steel);
    b(char,rx+.165,4.902,.602,.027,.034,.069);
    for(let j=0;j<6;j++)b(nickel,rx-.094+j*.014,4.956,.713,.0016,.012,.004);
  }
  if(drawEquipment)for(const x of [1.696,1.968]){
    const side=x>1.8?1:-1;
    let p=dock(x+.031*side,4.891,.598);
    for(let i=1;i<=7;i++){
      const t=i*Math.PI/7,next=dock(x+(.031+sin(t)*.058)*side,4.854+.037*cos(t),.598);
      tube(steel,p,next,.005,.005,5);p=next;
    }
  }
}
const ironGrey=tone(steel,.55);
