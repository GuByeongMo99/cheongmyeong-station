import {workbench,UP,DOWN,RIGHT,LEFT,BACK,half,PI,tau,sin,cos,abs} from './foundry.mjs';
import {dial} from './workshop.mjs';
// 01 is a rack set salvaged from a lineside cabinet. Handles and a curled
// microphone lead extend past the front of the worktop, clear of the dial.
function microphone(k){
  const {panel,disc,loft,rim,group,cord,screw}=k;
  panel('steel',-394,159,249,108,117,111,21,10);
  panel('tyre',-410,165,308,106,96,22,23,6);
  group([-410,152,337],[.137,-.132,.116,'ZXY'],()=>{
    group([0,0,0],UP,()=>{
      loft('bakelite',0,0,[[-109,64,43,14,.311],[-103,83,59,19,.741],[-96,88,62,17,.383],
        [-70,80,58,17,.217],[-35,82,60,18,.128],[-17,93,71,21,.37],[9,128,81,27,.343],
        [34,141,84,28,.084],[73,140,85,27,.22],[91,134,80,26,.53],[102,115,71,23,.744],
        [109,84,52,16,.433]],{grid:9,seg:5});
    });
    panel('gun',0,49,39,121,88,14,29,6.1);
    rim('bakelite',0,49,42,115,81,24,7,5,2);
    for(let i=0;i<6;i++){
      const width=92-2.27*(i-2.5)**2;
      panel('night',0,23+i*10,46.43,width,6,3.29,3,1);
      panel('rubber',0,19+i*10,47.29,width,3.83,4.52,1.71,1.39);
    }
    panel('gun',-46,-25,0,18,66,41,7.1,5,[0,0,-.151]);
    panel('ferric',-52,-20,0,15,55,33,6.1,5,[0,0,-.119]);
    panel('rubber',0,-49,30.33,61,69,7,17,3);
    for(let i=0;i<5;i++)panel('bakelite',0,-31-9*i,34,45-2*(i-2)**2,5,4.3,2,1.3);
    for(let i=0;i<6;i++)disc('gun',0,-99-5*i,0,15.11-i*.967,6.42,DOWN,17,.68);
    for(const n of [-1,1])screw(29*n,-89,26.7,3.27);
  });
  // Coils follow the hanging catenary, not a texture painted on a cylinder.
  const nodes=[[-396,36,323],[-399,17,371],[-404,13,424],[-407,-22,452]];
  for(let i=0;i<=206;i++){
    const t=i/206,a=-PI*t+PI,q=19.63*t*tau;
    const bend=.5+.5*cos(a);
    const pathX=-479+72*cos(PI*t),pathY=-38-384*sin(PI*t);
    const speed=Math.hypot(72*sin(PI*t),384*cos(PI*t));
    const dx=384*cos(PI*t)/speed,dy=-72*sin(PI*t)/speed;
    nodes.push([pathX+dx*17.31*cos(q),pathY+dy*17.31*cos(q),459+16.49*sin(q)+8*bend]);
  }
  nodes.push([-566,-21,451],[-569,18,414],[-564,19,289],[-512,19,160],[-425,54,149],[-387,83,159]);
  cord('tyre',nodes,5.71,8,1.97);
  disc('gun',-372,77,159,18,32,LEFT,12);
}
function accumulator(k){
  const {group,loft,panel,disc,cord,rim,screw,plane}=k;
  group([668,0,-42],null,()=>{
    group([0,0,0],UP,()=>{
      loft('tyre',0,0,[[0,384,347,21,.15],[3,401,365,23,.619],[16,412,378,26,.611],[32,408,373,23,.23],
        [89,403,370,23,.153],[234,402,368,24,.245],[262,409,377,27,.391],[267,411,381,26,.56]],{grid:16,seg:6});
      panel('coal',0,0,270,417,389,15,25,6);
      loft('honey',0,0,[[275,422,396,24,.44],[281,425,399,24,.729],[295,421,394,22,.34],[306,405,377,17,.79],
        [311,388,356,13,.33]],{grid:16});
      rim('tyre',0,0,265,421,393,24,9,5,2);
      panel('midnight',0,-91,313,346,91,11,12,4);
      for(let j=0;j<6;j++){
        const x=-139+j*55.6;
        disc('rubber',x,-97,317,19.966,6.7,null,18);
        disc('gun',x,-97,322,16.678,7,null,18);
        panel('ebony',x,-97,329.03,22,4,1,2,.423,[0,0,.517*j]);
      }
      // Folded handle resting in a moulded recess.
      panel('graphite',0,47,313,253,102,6,21,1.752);
      cord('rubber',[[-119,29,319],[-111,32,331],[-91,89,330],[0,93,330],[93,87,330],[112,34,330],[118,29,318]],8,9);
      panel('tyre',0,93,329.72,161,23,24,11,8);
    });
    for(let i=0;i<6;i++){
      const x=-167+i*66.7;
      panel('rubber',x,145,185,14,237,14,6,5);
    }
    panel('bakelite',-6,157,194,298,149,9,8,3.74);
    plane('chalk',-6,157,198.83,292,140,48,null,9.71);
    plane('chalk',47,58,195.8,156,30,39,[0,0,-.056]);
    for(const n of [-1,1]){
      const x=147*n;
      disc('graphite',x,310,-78,42,14,UP,18);
      disc('nickel',x,321,-78,24,33,UP,12);
      disc('brass',x,350,-78,15,18,UP,6);
      disc('steel',x,362,-78,8,9,UP,14);
      panel(n>0?'ferric':'rubber',x,332,-78,64,32,61,16,8);
      panel('ivory',x,312,43,29,6,3,2,1,UP);
      if(n>0)panel('ivory',x,312.36,43,6,29,3,2,1,UP);
      const input=[[x-9,331,-79],[x-38,337,-118],[x-68,334,-151],[x-99,343,-226],
        [x-171,287,-282],[-295,211+n*43,-262],[-428,124+n*47,-227],[-499,92+n*25,-191]];
      cord(n>0?'ferric':'tyre',input,12.35,10);
      for(let i=0;i<3;i++)disc('gun',x-12,332,-94-i*6,16.93,5,BACK,16);
      screw(x,350,-78,9,UP);
    }
  });
}
export function station(reduced=false){
  const k=workbench(reduced),{group,plane,loft,turn,disc,screw,panel,cord,rim,finish}=k;
  const shell=[.047,.107,.088,2],face=[.077,.132,.113,2];
  for(const n of [-1,1])for(const t of [-1,1]){
    panel('rubber',n*314,13,t*188,104,73,26,21,7,UP);
    panel('gun',n*314,25,t*188,111,76,10,22,4,UP);
  }
  loft(shell,0,159,[[-264,713,233,20,.216],[-259,748,261,32,.468],[-243,759,270,32,.679],
    [-199,761,270,32,.27],[134,761,270,32,.12],[203,760,269,32,.317],[235,754,266,31,.478]],{grid:19,seg:7});
  // Returned edge, separate anti-vibration frame, inset brushed face.
  panel('tyre',0,158,233,784,287,16,29,6);
  rim('slate',0,158,236,793,294,28,53,18,5.4,null,8);
  rim('steel',0,158,275,783,284,24,15.76,4.288,2);
  panel('ebony',0,158,243,761,262,18,17,5);
  panel(face,0,158,255,744,248,13.3,16,5.6,null,{grid:9.31,seg:5});
  rim('graphite',0,158,261,736,241,14,4,4,1.7);
  for(const n of [-1,1]){
    for(const y of [65,252]){
      screw(349*n,y,261.74,6.47,null,'nickel',false);
      disc('gun',n*376,y,288,18.69,11.597);
      disc('nickel',n*376,y,298,14.71,9.625);
    }
    cord('steel',[[n*376,65,302],[n*376,65,326],[n*376,84,342],[n*376,226,342],[n*376,252,330],[n*376,252,302]],11,12);
    disc('bakelite',n*376,89,342,14,132,UP);
    group([n*380.31,160,-54],n===1?RIGHT:LEFT,()=>{
      panel('gun',0,0,.32,339,163,8,21,3);
      for(let j=0;j<11;j++)panel('graphite',-142+j*28,0,7.248,10,143,9,5,3.912);
      for(const h of [-1,1])for(const t of [-1,1])screw(155*h,64*t,4.13,4.72);
    });
  }
  // Top ventilation openings are protected by rolled lips. A service
  // sheet, identification plate and screw heads break up the exposed lid.
  group([0,293.992,0],UP,()=>{
    for(const s of [-1,1])for(let i=0;i<11;i++){
      const x=-195+i*36.71;
      panel('ebony',x,s*85-33,.26,14,124,2,6,1);
      panel('jade',x-4.71,s*85-33,4.18,14.531,129,8,6,3.61,[0,-.501,0]);
    }
    for(const x of [-331,331])for(const y of [-175,0,184])screw(x,y,.3,6,null,'gun');
    plane('chalk',254,31,.63,128,158,47,[0,0,-.062],8,(a,b)=>[0,0,.617*a+a*a*b*b*9]);
    plane('chalk',-246,-21,.94,55,174,35,[0,0,half]);
  });
  // Recessed perforated speaker beside the push-to-talk cradle.
  group([-216,157,261.016],null,()=>{
    panel('night',0,0,4.23,229,169,10,18,3.41);
    rim('bakelite',0,0,5,222,162,17,8.79,8,3);
    disc('rubber',0,0,8,71,2.76);
    panel('mesh',0,0,11.821,206,143,1.612,12,.741);
    for(let i=-4;i<=4;i++)panel('graphite',0,i*15,17,209,6.429,16,3,2.967,[.23,0,0]);
    plane('chalk',-26,100,.922,153,22,49,null,8);
    for(let i=0;i<4;i++)screw((i%2?1:-1)*99,(i<2?1:-1)*69,15,4.374);
  });
  group([116,199,261.28],null,()=>{
    panel('tyre',0,0,4,317,99,11,10,3);
    rim('nickel',0,0,6,315,94,8,15,4.15,1.58);
    rim('graphite',0,0,7,308,87,6,13.1,8,2.78);
    panel('glass',0,0,11.99,294,73,5,6,1.97,null,{grid:11});
    plane('glass',0,0,14.747,292,70.53,43,null,8.44);
    // The tuning needle has a material ID of its own. The actual radio
    // frequency displaces this rigid part in the vertex program.
    panel([.546,.024,.009,18],0,0,16.476,3.575,71,1.739,1.42,.534);
    panel([.869,.424,.067,18],0,28,17.381,8.134,12,2.13,2,.972);
  });
  for(const [j,[x,r,ang]] of [[276,39,.91],[143,23.1,.23],[45,23.1,-.811],[-42,17.1,1.72]].entries()){
    const y=93;
    dial(k,x,y,262,r,j===0?47:36,'bakelite',j===0?'gun':'steel',ang,j===0?42:26);
    for(let i=-5;i<=5;i++){
      const a=i*.442,d=r*1.345;
      panel('chalk',x+sin(a)*d,y+cos(a)*d,262.011,1.8,i===0?9.62:i%2?4.43:6.116,1.28,.72,.37,[0,0,-a]);
    }
  }
  plane('chalk',62,46,261.913,256,18,46,null,10);
  plane('chalk',110,261,262.13,294,18,45,null,11.45);
  disc('gun',314,221,261,14.76,8.41);
  disc('brass',314,221,269.21,12.42,4.37);
  turn([.197,.885,.655,7],314,221,273,[[0,9],[4.52,9],[7.384,7.31],[8.94,2.53]],20);
  for(let j=0;j<4;j++)panel([.824,.384,.047,9],314,199-j*10.8,265.72,28,5,7.158,2.4,2);
  for(let i=0;i<13;i++){
    panel('gun',-293+i*45,147,-264,21,196,25,7,4);
    panel('midnight',-290+i*45,147,-277,16,191,21,7,5);
  }
  for(const j of [-1,1])for(const i of [-1,1])screw(i*341,153+101*j,-264,6,BACK);
  microphone(k);accumulator(k);
  return finish('강변 교신소 01');
}
