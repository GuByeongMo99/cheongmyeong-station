import {UP,DOWN,RIGHT,LEFT,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {art,wheelAt,wheelSlope,gauges} from '../scene/launch-plan.mjs';

const dial=[.012,.016,.015,34],lamp=[.016,.654,.275,35];
const cockpit=[.031,.109,.119,20],darkTeal=[.019,.063,.079,20];
const label=[.055,.106,.107,36];
export const number=id=>301+Object.keys(art).indexOf(id);
export function withDials(g){
  const {uv,stamp}=g.attributes;
  const keys=Object.values(art);
  for(let i=0;i<uv.count;i++){
    const id=stamp.getY(i);
    if(id<301)continue;
    const [x,y,a,b]=keys[id-301];
    uv.setXY(i,(x+2+(a-x-4)*uv.getX(i))/2048,(y+2+(b-y-4)*uv.getY(i))/1024);
  }
  return g;
}

// The bezels, face and needle pivot are concentric in the same inclined
// frame. A ring of machined brass, two seals and rolled chrome sit proud
// of the dial. The needle itself moves independently in launchScene.
function gauge(k,r,id){
  const {disc,ring,turn,vertex,nut,panel}=k;
  const a=number(id),m=r>60?48:36,n=k.reduced?18:m;
  disc('rubber',0,0,27,r+17,25,null,m,3.71);
  turn('brass',0,0,0,[[49,r+14],[53,r+16,.819],[57,r+15,.718],[60,r+11],[69,r+11],[74,r+8,.92],[76,r+4,.235]],m,null,false);
  turn('rubber',0,0,0,[[64,r+6],[78,r+6,.61],[79,r+.1],[66,r-.71]],m,null,false);
  ring('chrome',0,0,78,r+6,2.614,null,m,6);
  ring('copper',0,0,65,r,2.31,null,m);
  const center=vertex(dial,0,0,68,0,0,1,.0,.5,.5,a);
  for(let i=0;i<n;i++){
    const t=tau*i/n,x=cos(t),y=sin(t);
    vertex(dial,x*r,y*r,68,0,0,1,.0,.5+.496*x,.5-.496*y,a);
    k.ids.push(center,center+1+i,center+1+(i+1)%n);
  }
  // Lens retaining screws outside the sweep of the pointer.
  for(let i=0;i<4;i++){
    const t=PI*.25+i*half;
    k.screw((r+9)*cos(t),(r+9)*sin(t),73.94,3.18,null,'steel',false);
  }
  if(r<60){
    const oil=id==='oil';
    disc('steel',0,0,68,8,11,null,12,1.54);
    k.bar('red',[0,-8,76],[r*(oil?-.31:.507),r*.705,76],4.1,3.27,1.13,.441);
    disc('brass',0,0,78,6.5,5,null,14);
    const y=117;
    disc('rubber',0,y,32,24,21,null,18,2.5);
    disc('nickel',0,y,51,22,9,null,22,2);
    turn(oil?M.plum:lamp,0,y,0,[[58,18],[65,17],[69,15],[72,7]],20);
    panel(M.black,0,151,40,77,18,12,6,1.);
  }
}
function throttleHousing(k){
  const {disc,turn,group,panel,bar,pipe,nut,ring}=k;
  group([527,1029,184],null,()=>{
    panel(darkTeal,0,-224,-4,197,479,358,39,11,null,{grid:79});
    panel('rubber',0,-26,0,213,316,63,50,7,UP);
    panel(M.zinc,0,14,0,222,344,36,52,9,UP,{seg:5});
    // An arc in the quadrant follows the lever throughout its travel.
    turn('latch',0,0,0,[[-94,106],[-82,116,.68],[71,116],[84,111],[88,93]],34,RIGHT);
    for(const d of [-1,1]){
      disc(M.iron,d*86,0,0,88,9,d>0?RIGHT:LEFT,22,3);
      disc('brass',d*95,0,0,51,14,d>0?RIGHT:LEFT,18,4);
    }
    turn('rubber',0,0,0,[[-25,116],[-19,120],[39,120],[43,116]],34,RIGHT);
    for(let i=-5;i<=5;i++){
      const a=i*.127;
      const pt=r=>[64,r*cos(a),r*sin(a)];
      pipe(i>2?M.signal:M.chalk,pt(116),pt(120),i===0?6:3,8);
    }
    for(const x of [-78,78])for(const s of [-1,1])nut(x,31,s*133,9.63,UP);
    panel(label,0,-86,179,163,41,13,8,2,null,{art:number('handle')});
    for(let i=0;i<5;i++)panel(M.iron,0,-228+i*18,179,131,8,14,3,1.2);
    k.sweep('tyre',[[0,-458,-10],[-11,-587,-13],[-41,-645,15],[-133,-719,28],[-146,-736,157]],18,10);
  });
}
function coaming(k){
  const {sweep,nut,group,panel,ring,disc,pipe,cord}=k;
  // Rolled hand holds with two bolted feet each, feet conform to the lid.
  for(const x of [-379,379]){
    for(const z of [-239,115]){
      panel(M.iron,x,1346,z,59,86,15,17,2.5,UP);
      for(const s of [-1,1])nut(x,1353,z+29*s,6.1,UP);
      disc(M.zinc,x,1351,z,19,24,UP,16,2.81);
    }
    sweep('nickel',[[x,1366,-239],[x,1406,-239],[x,1426,-228],[x,1432,-207],[x,1432,80],[x,1426,101],[x,1411,114],[x,1365,115]],12,14);
  }
  // Removable marine VHF microphone in its cradle, coiled lead and
  // strain relief. Restrained height keeps the course line visible.
  group([-174,1343,-84],[0,-.061,0],()=>{
    panel('rubber',0,5,0,294,187,14,39,4,UP);
    panel('steel',0,16,-8,263,166,17,28,4,UP);
    panel('ebony',-4,33,-8,247,143,39,32,9,UP);
    panel('rubber',-61,53,-8,127,131,36,35,9,UP);
    panel('rubber',81,44,-8,82,106,33,24,8,UP);
    for(let i=-3;i<=3;i++){
      panel('night',-62,71,-8+i*13,86,7,3,3,.82,UP,{seg:2});
      panel('rubbed',-62,72,-4+i*13,83,4,3,2,.52,UP,{seg:1});
    }
    for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)disc('night',79+i*12,60,-8+j*11,3.4,2,UP,8);
    panel(M.plum,-28,38,68,80,22,13,6,2.14);
    disc('rubber',-122,39,0,19,43,LEFT,12);
    const lead=[];
    for(let i=0;i<=124;i++){
      const t=i/124,a=t*11*tau;
      lead.push([-166-42*t+16*cos(a),39-8*t+16*sin(a),197*t]);
    }
    sweep('tyre',lead,5.5,7);
    cord('rubber',[[-164,39,0],lead[0]],5.86,8,2);
    cord('tyre',[lead.at(-1),[-196,27,216],[-183,0,233],[-167,-33,234],[-142,-55,211]],5.87,8);
  });
  // Rolled chart clip and embossed name on the hinged binnacle.
  group([157,1343,-64],[0,.038,0],()=>{
    panel(M.iron,0,7,0,302,236,16,29,4.2,UP);
    panel('saddle',0,18,0,285,216,21,24,6,UP);
    panel(label,0,29,6,241,75,5,13,1.48,UP,{art:number('maker')});
    for(const dir of [-1,1]){
      k.screw(dir*114,29,71,6,UP);
      pipe(M.zinc,[-46,24,dir*106],[46,24,dir*106],9.7,12);
    }
  });
}
export function consoleDesk(reduced=false){
  const k=ironwork(reduced),{panel,disc,group,nut,rim,bar,turn,ring}=k;
  panel(cockpit,0,541,-51,826,618,646,61,19,null,{seg:6,grid:98});
  panel('rubber',0,258,-47,847,684,68,45,12,UP);
  panel(M.chalk,0,584,276,747,474,37,31,7.4,null,{grid:97,seg:4});
  rim(M.zinc,0,584,289,759,484,32,26,18,4.3);
  panel('ebony',0,619,295,514,196,14,22,4);
  for(let j=0;j<7;j++)panel(M.slate,0,539+j*27,314,496,18,36,7,2.82,[-.463,0,0],{seg:3});
  for(const x of [-326,326])for(const y of [402,766])nut(x,y,296,11.9);
  // Tapered cockpit hood and a compressible peripheral seal.
  group([0,0,0],UP,()=>{
    k.loft(cockpit,0,0,[[788,863,656,36,.16,0,44],[816,866,658,36,.39,0,44],[904,866,618,34,.21,0,61],
      [1034,858,512,39,.117,0,96],[1298,846,398,36,.128,0,126],[1323,834,369,33,.674,0,117]],{seg:6});
  });
  panel(M.mint,0,1328,-83,871,451,33,64,9.83,UP,{seg:6,grid:66});
  rim('rubber',0,1336,-83,871,452,63,13,14,2,UP);
  group([0,1149,128],[-.286,0,0],()=>{
    panel(M.slate,0,22,14,859,342,33,32,7.1,null,{grid:72});
    panel('rubber',0,22,33,847,332,23,31,7.31);
    panel(darkTeal,0,22,43,827,312,17,26,5,null,{grid:43,seg:4});
    rim('rubber',0,22,46,852,338,37,17,15,4);
    for(const d of [-1,1])for(const y of [-99,149])k.screw(385*d,y,51.631,10.7,null,'nickel',false);
  });
  for(const [d,y,s,r,id]of gauges)group([s*1000,y*1000,-d*1000],[-.286,0,0],()=>gauge(k,r*1000,id));
  group([0,899,287],[-.565,0,0],()=>{
    panel(cockpit,0,0,-32,834,193,84,32,9,null,{grid:67});
    panel(label,-4,82,22,699,59,12,12,3,null,{art:number('notice'),seg:4});
    panel('rubber',238,-18,23,367,123,25,18,4);
    panel(M.iron,238,-18,39,355,112,14,17,3.33);
    for(let j=0;j<4;j++){
      const x=113+j*83;
      disc('rubber',x,-16,47,27,9,null,20);
      disc('nickel',x,-16,54,22,13,null,8);
      if(j===3){
        disc(M.yellow,x,-16,64,32,13,null,20,2.6);
        disc(M.plum,x,-16,75,28,42,null,22,6.8);
        disc('red',x,-16,116,26,4,null,22,1.94);
      }else{
        const p=[x,-16,65],q=[x,j===1?-39:7,93];
        k.pipe('nickel',p,q,6,10);
        k.pipe('ebony',q,[x,j===1?-57:26,114],9.7,12,{r2:12.43,lip:2.1});
      }
      disc(j===0?lamp:M.plum,x,21,49,5,4,null,9);
    }
    for(const s of [-1,1]){
      k.screw(s*330,82,29,5.28);
      k.screw(s*160+238,-61,46,5.4);
    }
  });
  // Non-rotating bearing and bellows. Shaft is exactly coaxial with wheel.
  group([wheelAt[2]*1000,wheelAt[1]*1000,-wheelAt[0]*1000],[wheelSlope,0,0],()=>{
    turn(M.iron,0,0,0,[[-311,103],[-238,93],[-192,93],[-151,78],[-51,66],[-33,43]],24);
    for(let i=0;i<6;i++)disc('rubber',0,0,-157+i*17,81-i*2.71,10,null,24,2);
    disc('brass',0,0,-69,78,19,null,28,3);
  });
  // Front access panel with a gasket, service vent, a fuel-line grommet
  // and folded handles. Inspection is possible from the bow, too.
  group([0,619,-371],BACK,()=>{
    panel('tyre',0,0,0,635,273,22,29,5);
    panel(M.mint,0,0,14,621,261,17,23,5,null,{grid:58});
    for(const h of [-1,1])for(const v of [-1,1])nut(h*279,v*103,22,9.3);
    panel('rubber',102,0,24,265,179,18,29,3);
    for(let i=0;i<6;i++)panel(M.slate,102,-61+i*25,36,241,16,38,6,2,[-.46,0,0],{seg:2});
    panel(label,-143,22,26,181,67,11,17,2,null,{art:number('number')});
    disc(M.zinc,-143,-54,22,25,8,null,16);
    disc('gun',-143,-54,29,18,13,null,8);
  });
  for(const side of [-1,1])group([411*side,616,-61],side<0?LEFT:RIGHT,()=>{
    panel('rubber',0,-32,1,287,206,16,26,4);
    panel(darkTeal,0,-32,11,273,194,19,23,4);
    for(const s of [-1,1])k.screw(s*112,-32,21,8.9);
    for(let i=0;i<6;i++)panel(M.iron,0,-88+i*22,22,168,11,22,4,2,[-.52,0,0],{seg:2});
    for(const j of [-1,1]){
      disc('steel',j*146,101,0,29,17,null,18,4);
      nut(j*146,101,18,12);
    }
    k.sweep('nickel',[[-146,101,9],[-146,101,43],[-126,101,62],[126,101,62],[146,101,43],[146,101,9]],11,12);
  });
  throttleHousing(k);coaming(k);
  return withDials(k.finish('해솔호 · 조타대와 방수 계기'));
}
