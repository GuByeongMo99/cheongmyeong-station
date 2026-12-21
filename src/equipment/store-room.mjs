import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
import {paper} from './records.mjs';

const iv=[.462,.39,.292,32],peel=[.395,.305,.143,32],
  blue=[.037,.128,.127,13],sand=[.341,.244,.154,13];

function memo(k,name,x,y,z,angle,w,h,type=0,seed=0){
  const {group,panel,cord,turn,disc}=k;
  group([x,y,z],[0,0,angle],()=>{
    const d=type===1?1.73:1.13,warp=(u,v)=>{
      const q=3.72*sin(9*u+v*4+seed)+.91*cos(31*u-v*13+seed*5);
      const lift=19*Math.exp(-7*(1-u))*(.62+.49*sin(seed));
      return 1.4+d*v*v*(6.7+q+lift)+1.13*sin(v*24+u*7);
    };
    paper(k,ink(name),w,h,warp,20,15);
    // Thumbtacks and yellowed cloth tape. One corner has come loose.
    if(!type)panel(peel,0,h*.463,2.9,w*.47,h*.089,1.71,1.4,.44,[0,0,-.18+.31*cos(seed)]);
    for(const j of [-1,1]){
      const x=j*w*.428,y=h*.444;
      turn(M.zinc,x,y,-6,[[0,2.6],[9,2.6],[10,9],[12,9],[14,6]],10);
      turn(j<0?(seed%2?'blue':'red'):'cream',x,y,7,[[0,6],[8,7],[10,6],[11,3]],12);

    }
  });
}

// The board replaces a missing pane. A channel on either side bears on
// the mullions, leaving an open gap behind the two field guides. The
// attendant could take the key ring without going round to the platform.
function staffSide(k){
  const {panel,group,nut,disc,turn,cord,ring,screw}=k;
  group([0,0,-46.5],BACK,()=>{
    for(const x of [-558,538]){
      for(const y of [-279,242]){
        // 43.919 - 43.805 - 46.5 = 67.5 mm to the old sash axis.
        panel(M.scale,x,y,8,59,123,17,6,2.4);
        panel(M.iron,x-Math.sign(x)*28,y,23,111,66,15,7,2.06);
        nut(x-56*Math.sign(x),y,31,8);
      }
    }
    for(const y of [-342,348]){
      panel(M.iron,0,y,6,1054,32,12,5,1.83);
      panel(M.zinc,0,y-13,12,1056,5,18,2,1.23);
      for(const x of [-433,-167,163,438])screw(x,y,12,6.4);
    }
    group([-157,61,0],[0,0,-.036],()=>{
      const edge=(u,v)=>5.2+4.6*v*v+2.9*sin(13*u+3*v)*sin(3*v)+20*(1-u)**9*v**4;
      paper(k,ink('evac'),513,212,edge,28,13);
      for(const s of [-1,1])panel(peel,s*205,96,6.7,89,29,2.91,2,.81,[0,0,-.134*s]);
      disc(M.scale,214,-85,4,7,8,null,9);
    });
    group([-305,-129,1],[0,0,.131],()=>{
      paper(k,ink('notice'),168,78,(u,v)=>1.9+v*v*(6+7*u),10,5,iv);
      for(const x of [-51,51])disc('brass',x,31,0,5.57,6.41,null,9);
    });
    for(const j of [-1,0,1]){
      const x=301+j*116;
      panel(M.black,x,126,4,47,96,11,7,2.1);
      for(const y of [95,159])screw(x,y,10,5.2);
      cord(M.zinc,[[x,131,8],[x,126,13],[x,103,32],[x,102,46],[x,112,52],[x,129,56]],4.82,8,4);
      panel(iv,x,221,4,71,39,10,5,2,null,{art:402+j});
    }
    ring('steel',185,71,39,34,2.67,null,24,6);
    group([181,38,39],[.021,.13,-.18],()=>{
      ring('brass',0,-9,2,11,3.44,[0,.86,0],14,6);
      panel('brass',0,-42,2,9,52,4.21,2.94,.85);
      for(let j=0;j<4;j++)panel('brass',5,-48-5.4*j,2,8+3*cos(7*j),3.13,4,.8,.73);
    });
    group([204,38,44],[.008,-.57,.235],()=>{
      ring('steel',0,-8,0,9,3.04,[0,.88,0],12,6);
      panel(M.mint,0,-47,0,37,71,7,15,1.79);
      panel(iv,0,-54,4,29,21,1.52,4,.51,null,{art:401});
      disc('brass',0,-22,1,5.39,5,null,9);
    });
    for(const [x,y,a,w] of [[42,249,.197,134],[-88,-210,-.137,86],[295,-109,-.22,51],[358,-146,-.115,37]])
      panel(peel,x,y,1,w,19,2.09,2,.61,[0,0,a]);
  });
}

export function bulletin(reduced=false,small=false){
  const k=ironwork(reduced),{panel,group,nut,disc,rim,pipe,cord}=k;
  const w=small?1122:1636,h=small?884:1249;
  panel(M.oak,0,0,-18,w,h,57,22,2.8,null,{grid:76});
  panel([.221,.14,.063,23],0,0,10,w-37,h-46,19,8,1.62,null,{grid:54});
  rim(M.iron,0,0,6,w+33,h+37,23,59,43,3.5);
  for(const j of [-1,1]){
    if(!small)panel(M.iron,629*j,0,-75,107,1373,86,7,1.8);
    for(const i of [-1,1])nut(j*(w*.5-8),i*(h*.5-8),35,11);
  }
  if(!small){
    for(const [i,s]of [[-587,172,'register',.089,381],[-237,224,'water',-.083,420],
      [130,89,'search',.105,374],[530,260,'register',-.12,455],[514,-231,'search',-.131,360]].entries()){
      const [x,y,code,a,t]=s;
      memo(k,code,x,y,20,a,t*.739,t,i%2,i);
    }
    // Faded scraps remain beneath two pulled notices.
    for(const [i,x] of [-594,-210,105,326].entries()){
      panel([.339,.289,.193,32],x,-188+42*i,20.71,131-i*13,41,2.53,6,.41,[0,0,.09-.17*i]);
      disc('red',x+34,-186+42*i,20,7.46,9.43,null,9);
    }
    group([-321,-364,21],[.078,0,-.162],()=>{
      paper(k,0,205,72,(u,v)=>4+v*(23+17*sin(13*u)),14,6,iv);
      disc('brass',-74,30,1,7.3,14,null,10);
    });
  }else{
    staffSide(k);
    for(let j=0;j<3;j++)memo(k,['register','search','water'][j],(j-1)*337,56*sin(j*3.83),22,.067*j-.084,276,423,0,j+4);
    panel(M.yellow,0,-316,29,1093,51,26,7,1.81);
    for(const x of [-504,504])nut(x,-316,41,8);
  }
  return mountPrint(k.finish(small?'배급소 옆 게시판':'구인·급수 안내  /  게시판'));
}

export function binders(reduced=false){
  const k=ironwork(reduced),{panel,group,turn,screw,disc,ring,nut}=k;
  for(let i=0;i<7;i++){
    const x=-1223+116*i+(i===6?61:0),j=i===6?-.158:.012*cos(i*8);
    const m=i<3?shade(blue,.88+.12*i):i===4?[.264,.037,.015,13]:shade(sand,.57+.059*i);
    group([x,988,52],[0,.02*sin(i*5),j,'ZXY'],()=>{
      const d=131+cos(i*3)*7;
      panel(m,0,208,d,89,416,24,11,2.9,null,{grid:46,seg:3});
      for(const sign of [-1,1]){
        panel(m,42*sign,208,-4,272,414,6,6,2.54,sign>0?RIGHT:LEFT);
        for(const y of [11,405])panel(M.iron,42*sign,y,119,46,21,9,4,.78,sign>0?RIGHT:LEFT);
      }
      panel(iv,0,211,-3,76,381,236,7,1.87);
      panel(M.zinc,0,298,d+12,78,106,11,5,1.6);
      panel([.613,.545,.385,32],0,303,d+19,67,56,7,3,.96,null,{art:ink('number'+i)});
      for(const y of [254,265])panel('bakelite',0,y,d+18,50,2,1,1,.3);
      turn(M.zinc,0,93,d+12,[[0,22],[4,24,.74],[8,21],[9,16],[4,15],[2,15]],16,null,false);
      disc('night',0,93,d+12,16,2,null,16);
      for(const y of [148,198])screw(0,y,d+12,5);
    });
  }
  return mountPrint(k.finish('철제 서가  /  제본된 물품 대장'));
}
export function shelves(reduced=false){
  const k=ironwork(reduced),{panel,group,disc,nut,pipe,gusset}=k;
  for(const x of [-1366,-69,1367])for(const z of [-221,209]){
    panel(M.iron,x,1128,z,41,1866,39,6,2.12);
    panel(M.zinc,x,208,z,77,77,25,8,3,UP);
    if(z>0){
      for(const y of [342,964,1482,2002]){
        panel(M.iron,x,y-29,z+34,61,113,19,7,1.3);
        nut(x,y-52,z+43,9);
        if(x<-1266)gusset(M.iron,x+18,y+20,z+22,136,121,15,[PI,0,0]);
      }
    }
  }
  for(const y of [342,964,1482,2002]){
    panel(M.zinc,0,y-1,0,2937,534,49,8,2.6,UP,{grid:73});
    panel(M.iron,0,y,268,2932,47,13,6,1.62,null,{grid:93});
    for(const x of [-756,623]){
      panel(M.zinc,x,y,276,142,43,7,4,1.46);
      panel(iv,x,y,281,126,33,4,2,1.01,null,{art:ink('supply')});
    }
  }
  panel(M.cedar,-527,1746,-240,991,531,107,18,2.17);
  for(let i=0;i<3;i++)memo(k,i===0?'search':'register',-843+i*312,1746+26*cos(i),-186,-.08+.11*i,258,394,1,i);
  // One worn vinyl stool. The foot ring springs onto the splayed legs
  // and its unequal rubber ferrules meet the raised wooden floor.
  group([384,0,969],null,()=>{
    k.turn(M.iron,0,692,0,[[0,174],[6,202],[19,216],[27,217],[35,204]],32,UP);
    k.turn(blue,0,715,0,[[0,194],[7,202],[29,206],[53,202],[68,182],[77,121],[78,61]],36,UP);
    k.ring('rubbed',0,742,0,201,5,UP,37);
    k.ring(M.zinc,0,373,0,201,12,UP,28);
    for(let j=0;j<4;j++){
      const a=j*half+.327;
      const q=(r,y)=>[r*cos(a),y,r*sin(a)];
      pipe(M.zinc,q(228,204),q(139,704),18,12);
      pipe('rubber',q(230,195),q(223,243),23,12,{lip:4});
      disc(M.iron,...q(139,663),23,32,UP,12);
    }
  });
  return mountPrint(k.finish('구호소  /  아연도금 조립식 서가'));
}

export function intercom(reduced=false){
  const k=ironwork(reduced),{panel,disc,screw,cord,ring,nut,turn,pipe,sweep}=k;
  panel(M.iron,0,0,0,231,347,82,23,5.42);
  panel([.56,.489,.401,20],0,0,49,217,329,52,15,5.67,null,{grid:32});
  for(const x of [-89,89])for(const y of [-141,141])screw(x,y,75,6);
  panel('rubber',0,81,78,172,103,11,13,2.3);
  panel('mesh',0,81,84,158,91,7,12,1.6);
  for(let i=-3;i<=3;i++)panel(M.ash,0,81+12*i,90,147,4,13,2,1.37,[.26,0,0],{seg:2});
  turn('rubber',0,-59,74,[[0,49],[7,48],[10,45]],24);
  turn(M.iron,0,-59,83,[[0,42],[4,42,.78],[8,38],[8,29],[1,28]],24);
  turn('red',0,-59,85,[[0,29],[9,29],[13,25],[15,15]],24);
  panel(M.iron,-62,-58,77,21,88,11,6,1.66);
  for(const y of [-28,-53,-78])disc(y===-28?'ferric':'bakelite',-62,y,82,6,4,null,10);
  for(const x of [50,62,74])for(let j=0;j<5;j++)disc('ebony',x,-31-j*12,75,3.5,2,null,8);
  panel('brass',0,-133,76,117,42,9,6,1.69,null,{art:0});
  panel(M.iron,0,-133,82,107,36,5,4,1.03,null,{art:128});
  disc(M.scale,22,-143,56,18,43,DOWN,6);
  cord('rubber',[[22,-174,56],[-11,-247,178],[-33,-334,331],[1,-351,441],[77,-357,439],[158,-357,358]],9,9,6);
  turn(M.zinc,158,-356,357,[[0,14],[22,14],[27,9],[47,8]],14,[0,2.19,0]);
  return k.finish('창구 인터폰  /  호출 스위치와 빠진 단자');
}
