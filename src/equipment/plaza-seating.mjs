import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';

const pine=[.233,.092,.034,23],metal=[.118,.154,.134,37],
  zinc=[.362,.368,.324,21],green=[.035,.152,.129,37];
export function parkBench(reduced=false,split=false){
  const k=ironwork(reduced),{panel,bar,pipe,disc,group,nut,shoe,cord,turn,sweep,screw}=k;
  for(const sign of [-1,1]){
    const x=774*sign;
    shoe(x,0,0,137,468,43,17,M.iron);
    // A cast two-way foot, with the compression web picking up the
    // cantilever under the front of the seat.
    panel(M.scale,x,65,0,115,64,431,19,4.1);
    bar(metal,[x,81,-151],[x,364,92],82,86,23,6.26);
    bar(M.iron,[x,84,112],[x,366,-171],62,65,13,4.78);
    panel(M.iron,x,380,0,117,588,61,21,4.78,UP);
    panel('rubber',x,413,0,111,574,12,12,1.9,UP);
    sweep(metal,[[x,382,39],[x,382,-181],[x,391,-214],[x,407,-248],
      [x,448,-270],[x,989,-359],[x,1052,-369]],32,14);
    disc(zinc,x,1042,-369,35,19,UP,14);
    disc(M.scale,x-58,221,-19,27,116,RIGHT,14);
    for(const q of [-1,1])nut(x+q*58,221,-19,16,q>0?RIGHT:LEFT);
    for(const v of [-184,185])nut(x,98,v,12,UP);
    // The worn top land stays in contact with the back post.
    sweep(metal,[[x,401,248],[x,595,248],[x,641,239],[x,671,213],[x,685,171],
      [x,683,-31],[x,665,-109],[x,634,-168],[x,623,-243]],19,14);
    panel(M.iron,x,697,58,73,243,26,21,4.41,UP);
    panel(shade(pine,.867),x,712,62,83,262,28,28,6.11,UP,{seg:5,grid:31});
    for(const q of [-1,1])screw(x,726,62+q*84,6,UP);
  }
  pipe(M.iron,[-824,317,-75],[824,317,-75],22,14);
  function board(i,angle,z,y,isBack=false){
    group([0,y,z],[angle,0,0],()=>{
      const mat=shade(pine,.79+.18*cos(i*31.16+.89));
      panel(mat,1.41*sin(i*4),0,0,2216-i%2*6,109,58,12,5.38,null,{grid:74,seg:4});
      for(const sign of [-1,1]){
        const x=774*sign;
        if(isBack)panel(M.scale,x,0,-61,82,106,64,9,2.87);
        for(const v of [-1,1]){
          const u=x+v*7,yy=v*31;
          disc(M.scale,u,yy,28,10,1.64,null,9);
          disc(zinc,u,yy,29,7.9,3,null,10,.97);
          if(!reduced)panel('coal',u,yy,32,11,1.7,.36,.56,.16,[0,0,x*yy*1.06],{seg:1});
        }
      }
    });
  }
  for(let i=0;i<5;i++){
    const z=(i-2)*117;
    if(split&&i===1){
      // The missing slat leaves two ragged fingers at a single support,
      // together with its old bolts at the now empty end.
      panel(shade(pine,.72),-929,447,z,361,109,54,8,3.9,UP,{grid:51});
      for(let j=0;j<7;j++){
        const h=z-45+15*j;
        bar(shade(pine,.661+.039*j),[-756,446,h],[-693+38*sin(j*37),433+12*cos(j*9),h+3],27,14,2,1.07,half);
      }
      for(const i of [-1,1]){
        nut(-774,474,z+i*30,9,UP);
        nut(774,418,z+i*30,11,UP,M.scale);
      }
    }else board(i,-half,z,448);
  }
  for(let i=0;i<4;i++)board(6+i,-.159,-195-22*i,570+133*i,true);
  return k.finish(split?'강변 벤치  /  빠진 널과 남은 볼트':'강변 벤치  /  목재 팔걸이와 주물 다리');
}

function reflector(k){
  // An elliptical enamel shade and rolled metal lip. The reflector,
  // gasket and cloudy glass all follow the same asymmetric section.
  const {vertex,quad}=k,n=k.reduced?20:40;
  function spin(rows){
    let prev;
    for(const [i,[y,u,v,m,wear=0]]of rows.entries()){
      const a=rows[Math.max(0,i-1)],b=rows[Math.min(i+1,rows.length-1)];
      const dy=b[0]-a[0],dr=b[1]-a[1],dz=b[2]-a[2];
      const r=[];
      for(let j=0;j<n;j++){
        const f=tau*j/n,x=cos(f),z=sin(f);
        const yp=-dr*v*x*x-dz*u*z*z;
        r.push(vertex(m,u*x,y,v*z,dy*x*v,yp,dy*z*u,wear));
      }
      if(prev)for(let j=0;j<n;j++){
        const h=(j+1)%n;quad(prev[j],r[j],r[h],prev[h]);
      }
      prev=r;
    }
  }
  spin([[-69,365,164,M.iron],[-68,425,191,metal],[-59,459,213,metal,.36],[-45,469,221,zinc,.94],
    [-33,464,216,green,.48],[-24,453,208,green],[7,446,204,green],[61,391,178,green],
    [93,306,141,green],[116,182,94,green],[126,92,48,green],[127,.1,.1,green]]);
  const glass=[.51,.473,.354,28];
  spin([[-145,.1,.1,glass],[-142,81,51,glass],[-130,212,105,glass],[-116,284,134,glass],[-93,348,158,glass],
    [-79,362,163,glass],[-73,364,164,M.iron],[-69,385,177,'rubber']]);
  // Reflector ribs stop before the skirt. Each keeper is fastened on
  // the metal, not embedded in the glass.
  for(let j=-4;j<=4;j++){
    const t=j*.186,h=Math.sqrt(1-t*t),x=356*t;
    k.sweep(zinc,[[x,-67,-182*h],[x,-96,-157*h],[x,-119,-119*h],[x,-143+62*t*t,-67*h],
      [x,-149+57*t*t,0],[x,-143+62*t*t,67*h],[x,-119,119*h],[x,-96,157*h],[x,-67,182*h]],4.3,7);
  }
  for(const q of [-1,1])for(const i of [-1,1]){
    k.panel(M.iron,i*243,-37,q*179,53,97,28,11,2.63,[0,.217*i*q,0]);
    k.nut(i*243,-48,q*193,9,q<0?BACK:null);
  }
  for(let j=-2;j<=2;j++)k.panel(metal,-133,115,28*j,286,13,21,4,1.41,UP,{seg:2});
}
export function streetlight(reduced=false,lean=.054){
  const k=ironwork(reduced),{panel,turn,disc,screw,ring,nut,group,bar,pipe,cord,sweep}=k;
  panel(M.crete,0,146,0,456,447,302,38,12,UP,{grid:72});
  panel(M.iron,0,312,0,384,377,46,28,5.11,UP);
  for(const x of [-137,137])for(const z of [-137,137])nut(x,335,z,22,UP);
  const f=y=>[y*lean,y,-4*y/1000];
  group([0,0,0],[-.004,0,-Math.atan(lean)],()=>{
    turn(M.iron,0,333,0,[[0,162],[24,161],[32,154],[47,153],[54,138],[85,137]],24,UP);
    turn(green,0,398,0,[[0,134],[56,136],[74,132],[619,124],[663,123],[673,127],[697,128,.59],
      [734,117],[797,96],[810,83]],22,UP);
    turn(M.zinc,0,1205,0,[[0,85],[27,87],[31,81],[107,78],[2923,68],[3563,64],[3767,62],[3778,44]],22,UP);
    for(const [y,r]of [[1152,119],[1434,82],[4297,72],[4901,67]]){
      disc(M.yellow,0,y,0,r,74,UP,22);disc(edge,0,y,0,r+1,9,UP,22);
    }
    group([117,808,0],RIGHT,()=>{
      panel(M.iron,0,0,-2,174,386,62,22,4.65,null,{grid:57});
      panel(green,0,0,33,153,348,31,18,3.76,null,{grid:44});
      for(const x of [-49,49])for(const y of [-133,133])screw(x,y,49,8);
      for(const y of [-64,-21,22])panel(M.iron,0,y,48,84,18,23,6,2.46,[.291,0,0]);
    });
  });
  const [x,y,z]=f(4824);
  disc(edge,x,y-97,z,87,203,UP,18);
  disc(green,x+43,y,z,63,124,RIGHT,18);
  sweep(zinc,[[x+134,y,z],[x+202,y+55,z],[x+291,y+179,z],[x+373,y+251,z],
    [x+480,y+310,z],[x+611,y+344,z],[x+833,y+369,z],[x+1123,y+376,z]],39,14);
  group([x+1369,5200,z],[0,.091,.054],()=>reflector(k));
  bar(edge,[x,4537,z],[x+509,5131,z],31,34,6,1.76);
  turn(M.iron,x,4481,z,[[0,75],[8,82],[52,81],[61,75]],16,UP);
  cord('rubber',[[142,636,21],[217,568,31],[239,446,41],[194,415,50],[115,495,28]],10,8,4);
  return k.finish('강변 가로등  /  타원 반사갓과 렌즈 보호대');
}
const edge=[.137,.147,.138,21];
export function trench(reduced=false){
  const k=ironwork(reduced),{panel,bar,disc,nut}=k;
  panel('night',0,1,0,1049,224,3,7,.4,UP);
  for(const z of [-105,105]){
    panel(M.iron,0,5,z,1044,21,12,6,1.38,UP);
    for(const x of [-467,467])nut(x,11,z,6,UP,M.scale,false);
  }
  for(let i=0;i<19;i++){
    const x=56*(i-9),m=i%7===4?M.scale:shade(M.iron,.77+.046*(i%5));
    panel(m,x,7,0,24,212,13,9,3.12,UP,{seg:2});
    if(i%3===1)panel(M.scale,x,13,0,6,108,2.34,2,1,UP,{seg:1});
  }
  return k.finish('광장  /  배수로와 주철 그레이팅');
}
