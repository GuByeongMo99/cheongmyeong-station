import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
export const white=[.756,.722,.595,20],green=[.049,.139,.118,20],
  gold=[.769,.437,.044,20],red=[.553,.074,.031,20];

// Rolled enamel, a dark gasket, a pressed seat and spun fasteners. One
// metrology convention for wall maps, emergency labels and platform signs.
export function face(k,w,h,d,code,finish=white,frame=M.iron,negative=false,wall=20,bolts=true){
  const {panel,rim,nut}=k;
  const r=Math.min(29,.086*h),b=Math.min(wall*.184,3.6);
  const grid=Math.max(32,Math.min(81,w/29));
  panel(frame,0,0,-.063*d,w+2*wall,h+2*wall,d*.88,r+wall*.57,b,null,{grid:grid*1.7,seg:3});
  rim(frame,0,0,.134*d,w+2*wall-2,h+2*wall-2,r+wall*.57,.436*d,wall*.787,b,null,4);
  panel('rubber',0,0,.374*d,w+wall*.521,h+wall*.521,d*.129,r,b*.69);
  panel(finish,0,0,.433*d,w,h,d*.137,r,Math.min(b,d*.05),null,{art:ink(code,negative),grid,seg:4});
  if(bolts)for(const i of [-1,1])for(const j of [-1,1]){
    const a=Math.min(w*.055,h*.076,41);
    nut(i*(w*.5-a),j*(h*.5-a),d*.5,Math.min(12,h*.025),null,M.iron);
  }
}

export function nameRim(reduced=false){
  const k=ironwork(reduced),{nut,disc,panel,rim,turn}=k;
  // Preserve the original enamel, chipped border and illumination of
  // the approved opening. A rolled lip returns to its own backing plate.
  rim(M.scale,0,0,-26,818,384,15,56,10,2.92);
  rim(M.iron,0,0,-28,824,390,16,8,14,2.53);
  for(const x of [-370,370])for(const y of [-150,150]){
    turn(M.scale,x,y,25.1,[[0,20],[1.4,19,.69],[2.9,17]],18);
    nut(x,y,28,11.9,null,M.iron,false);
    disc(M.iron,x,y,-26,25,9,BACK,14);
  }
  return k.finish('청명역  /  법랑 역명판 테두리');
}

export function hanging(reduced=false,shelter=false){
  const k=ironwork(reduced),{group,panel,turn,disc,screw,ring,nut,cord,rim}=k;
  const w=shelter?2960:2570,h=shelter?700:650,roll=shelter?-.009:-.066;
  const y=shelter?3290:3082;
  group([0,0,0],[0,0,roll],()=>{
    panel(M.iron,0,0,0,w+42,h+42,151,38,6.36,null,{grid:93});
    for(const j of [-1,1]){
      group([0,0,0],j<0?BACK:null,()=>{
        const code=j<0?'exit':shelter?'shelter':'track';
        rim(M.zinc,0,0,52,w+57,h+57,41,51,23,4.42);
        panel('rubber',0,0,73,w+12,h+12,19,14,2.29);
        panel(j<0?green:shelter?white:gold,0,0,81,w-11,h-11,21,14,2.3,null,{grid:62,art:ink(code,j<0)});
        for(const q of [-1,1]){
          panel(j<0?gold:shelter?green:M.iron,0,q*(h*.5-16),92,w-11,13,11,4,2.13);
          for(const a of [-1,1])screw(q*(w*.5-41),a*(h*.5-49),92,9,null,'steel');
        }
      });
      const x=j*w*.32;
      panel(M.iron,x,h*.5+59,0,182,86,143,14,3.83);
      for(const f of [-1,1]){
        panel(M.iron,x,h*.5+49,f*99,148,147,24,13,3.3);
        for(const u of [-1,1])nut(x+u*43,h*.5+49,f*111,12,f<0?BACK:null);
      }
      panel(M.scale,0,j*(h*.5+25),0,w-68,12,82,4,1.2);
    }
  });
  for(const j of [-1,1]){
    const a=j*w*.32,b=h*.5+78,x=a*cos(roll)-b*sin(roll),lo=a*sin(roll)+b*cos(roll),hi=5013-y;
    // Threaded rod, lock nuts, clevis and anchor into the ceiling.
    turn(M.iron,x,lo,0,[[0,31],[41,31],[49,25],[74,22],[78,19],[hi-lo-63,19],
       [hi-lo-55,29],[hi-lo-31,35]],16,UP);
    for(let i=0;i<4;i++)disc(M.zinc,x,lo+72+i*10,0,22,6,UP,14);
    for(const y of [lo+31,lo+121,hi-84])disc(M.iron,x,y,0,34,26,UP,6);
    panel(M.zinc,x,hi,0,186,159,68,17,4.5,UP);
    for(const q of [-1,1])nut(x+55*q,hi-34,0,14,DOWN);
    for(const z of [-46,46])panel(M.iron,x,hi+(5270-5013)*.5,z,46,317,26,6,2.81);
    panel(M.iron,x,5247-y,0,163,171,52,18,3.73,UP);
  }
  turn(M.iron,361,h*.5+19,0,[[0,35],[27,36],[37,28],[52,26]],6,UP);
  cord('rubber',[[361,h*.5+49,0],[437,h*.5+310,64],[605,h*.5+270,110],[820,968,74],[827,5247-y,45]],15,9,7);
  disc(M.zinc,827,5215-y,45,38,55,UP,12);
  return mountPrint(k.finish(shelter?'천장 안내판  /  임시 구호소':'천장 안내판  /  선로 B-17'));
}

export function wallSign(reduced=false,code='station'){
  const k=ironwork(reduced),{panel,nut,screw,gusset,disc,pipe}=k;
  const [w,h,d,b,c,key]={
    station:[3395,836,92,44,1411,'청명역'],evac:[2463,1014,76,28,992,'비상 대피도'],
    smallEvac:[1430,589,44,22,548,'비상 대피도'],danger:[1919,562,46,22,752,'접근금지']
  }[code];
  face(k,w,h,d,code==='smallEvac'?'evac':code,white,code==='danger'?M.yellow:green,false,b);
  for(const i of [-1,1]){
    const x=i*c;
    panel(M.iron,x,0,-d*.75,99,h+208,d*.65,12,3.96);
    for(const y of [-1,1]){
      const Y=(h*.5+63)*y;
      panel(M.zinc,x,Y,-21,111,52,128,12,3.24);
      nut(x,Y,43,13);
    }
    if(code==='station'||code==='evac'){
      panel(M.scale,x,h*.5+64,58,51,84,69,7,2.13);
      nut(x,h*.5+64,92,11);
    }
  }
  if(code==='station'||code==='evac'){
    panel(M.zinc,0,h*.5+83,33,w+161,199,48,18,4.12,[-half+.089,0,0]);
    panel(M.iron,0,h*.5+68,126,w+161,38,18,6,1.78);
  }
  return mountPrint(k.finish(key+'  /  빗물받이와 고정 새들'));
}
