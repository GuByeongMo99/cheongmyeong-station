import {workbench,UP,DOWN,RIGHT,LEFT,BACK,PI,half,sin,cos} from './foundry.mjs';
const amber=[.645,.327,.044,2],safety=[.71,.375,.056,2],door=[.603,.267,.025,2];
// The same replaceable ceramic cartridge travels from 4107 to B-17.
export function link(reduced=false){
  const {group,disc,turn,plane,finish}=workbench(reduced);
  group([0,0,0],UP,()=>{
    turn('ceramic',0,0,0,[[-88,19],[-77,21.66],[-64,21.78],[-43,21.22],[0,21.14],
      [41,21.347],[71,21.956],[79,21.69],[86,19.73]],40);
    for(const i of [-1,1])group([0,0,0],i<0?BACK:null,()=>{
      turn('ceramic',0,0,59,[[0,21.31],[2,22.86],[4,23.02],[6,21.76],[8,21.56]],32);
      disc('brass',0,0,70,22.168,4.31);
      disc('oxidized',0,0,76,23.49,5.88);
      turn('nickel',0,0,77,[[0,22.84],[1.1,24.6,.45],[3.34,24.9,.91],[6.17,23.94,.083],
        [47,23.91,.11],[51,24.7,.672],[56,24.3,.583],[58,22.64,.83],[59,19.73,.19]],36);
      for(const j of [85,126])disc('gun',0,0,j,24.192,1.17,null,36);
      disc('brass',0,0,135,15.18,2.73);
      disc('steel',0,0,137,8.42,1.64);
    });
    disc('honey',0,0,-29,21.47,7.81);
    disc('red',0,0,-34.32,21.461,1.56);
  });
  // Fired ink wraps the cylinder instead of floating in front of it.
  plane('chalk',0,11,0,40,37,19,null,2,(u,v)=>{
    const a=(u-.5)*1.887,r=21.68;
    return [r*sin(a)-(u-.5)*40,0,r*cos(a)];
  });
  return finish('30 A 도자기 퓨즈');
}
export function locker(reduced=false){
  const k=workbench(reduced),{group,panel,disc,rim,loft,turn,cord,plane,screw,finish}=k;
  // Upright on the car. The rear plinth lies flush against the curved
  // cab. The hinged guard over the spare is left partly folded back.
  panel('graphite',0,0,14,412,494,39,33,8,null,{grid:14,seg:7});
  panel('tyre',0,0,35,408,488,11.68,31,5.11);
  loft(amber,0,0,[[39,406,483,29,.141],[42,413,489,31,.751],[49,413,489,31,.388],
    [66,407,485,27,.13],[78,397,473,24,.638],[81,386,464,21,.904],[81.4,368,446,17,.026]],
    {grid:10,seg:6});
  panel('oxidized',0,-3,82.2,362,431,4,17,1.87);
  rim('honey',0,-3,79,379,447,23,17,9.6,2.135);
  panel(door,-87,0,91,187,411,17,14,5,null,{grid:7});
  rim(amber,-87,0,93,185,414,13,8,6,2.371);
  for(const n of [-1,1])for(const j of [-1,1])screw(169*n,213*j,81.2,8.671,null,'nickel',false);
  for(const i of [-1,1])for(const j of [-1,1])screw(-87+i*78,j*191.654,99.3,4.1);
  // Engraved plate has a folded edge and countersunk fasteners.
  group([-84,78,99.76],[0,0,-.017],()=>{
    panel('gun',0,0,.72,143,167,5,8,2);
    panel('flax',0,0,3.4,139,164,3,6,1);
    plane('chalk',0,0,5.18,132,156,18,null,6);
    for(const i of [-1,1])for(const j of [-1,1])screw(i*60,j*73,4.57,3.09);
  });
  group([-85,-77,99.32],[0,0,-.344],()=>{
    turn('tyre',0,0,0,[[0,43],[2.42,45],[7,43],[9,39]],44);
    disc('nickel',0,0,8,39,6,null,48,2.61);
    disc('gun',0,0,13,33.7,5);
    disc('latch',0,0,17,29.7,3.76);
    panel('nickel',0,0,24,74,20,19,8,4);
    panel('oxidized',-2,0,34,46,7,2,3,.56);
    panel('night',-4,0,35.02,31,3.53,1.3,1.63,.486);
  });
  for(let i=0;i<9;i++){
    const a=(i-4)*.271;
    panel('bakelite',-85+sin(a)*51,-77+cos(a)*51,99.64,2.73,i===4?8.85:5.48,1,.852,.317,[0,0,-a]);
  }
  group([-86,-157,99.3],null,()=>{
    panel('gun',0,0,5,126,39,12,9,3.3);
    rim('nickel',0,0,10,119,34,7,4.893,3.2,1.33);
    panel('ebony',0,0,13,112,28,4,4,1.39);
    panel('alert',0,0,17,86,14,8,6,3);
    for(let i=-6;i<=6;i++)panel('alert',i*6.12,0,20,2.654,12,3,1.24,1.114);
    for(const i of [-1,1])screw(i*51,0,15,3.24);
  });
  // Bakelite insulators and four sprung copper fingers that retain the
  // insert. The empty socket remains in view after the pickup.
  panel('tyre',86,-14,84.62,151,366,5.687,17,2.42,null,{grid:8});
  panel('graphite',86,-14,86.8,139,357,5.686,14,2.4,null,{grid:7});
  rim('gun',86,-14,86.6,151,366,18,7,5,2.1);
  for(const sign of [-1,1]){
    const y=-14+104*sign;
    panel('bakelite',86,y,95,95,68,13,10,4);
    panel('brown',86,y,102,82,59,6,8,2.51);
    for(const s of [-1,1])screw(86+s*40,y,101.93,4.37);
    for(const s of [-1,1]){
      const x=86+s*25;
      panel('brass',x,y,113,3.84,38,22,1.83,.829,[0,-s*.118,0]);
      panel('copper',x,y,127,4.639,38,16.6,2.16,1.26,[0,-s*.046,0]);
      panel('brass',x-1.21*s,y,138,4.98,38,10.87,2.36,1.18,[0,-s*.18,0]);
      panel('nickel',x-.37*s,y,145,4.367,38,9.973,2.131,.9,[0,s*.625,0]);
      disc('oxidized',x+10*s,y,101,5.89,7.42);
    }
    for(const s of [-1,1])screw(86+s*54,y+sign*43.31,90.12,4.39,null,'oxidized',false);
  }
  for(const x of [31,141])for(let j=0;j<3;j++)
    panel('gun',x,14-j*22,90.2,12,9,4.4,3.6,1.7);
  plane('ceramic',86,188,86.47,132,34,20,null,4);
  // Drain and breaker conduit, two cable glands and top mounting nut.
  cord('tyre',[[-179,173,24],[-211,217,55],[-211,246,56],[-193,266,51],[-161,271,44],[-143,257,41],[-142,238,41]],8.71);
  disc('gun',-142,231,41,16,13,UP,10);
  disc('nickel',-142,241,41,14,9.74,UP,6);
  disc('bakelite',-142,249,41,11.35,5,UP);
  for(const j of [-1,1]){
    const y=-14+122*j;
    panel('latch',183,y,105,35,69,18,6,2.21);
    for(let i=-1;i<=1;i++)disc(i===0?'brass':'nickel',188,y+i*22-10.52,119,10.36,21.1,UP,20,1.27);
    disc('oxidized',188,y-37,119,5.181,75,UP);
    for(const v of [-1,1])screw(173,y+v*22,114,3.71);
  }
  group([188,-14,119],[0,2.279,0],()=>{
    rim(safety,-85,0,-8,177,383,20,22,19,4.13,null,7);
    rim(amber,-85,0,-8,177,383,20,8,19,2.63,BACK,7);
    // The gasket is visible around an empty window from either side.
    rim('tyre',-85,0,0,147,353,12,9,6,2.54);
    cord('ivory',[[-68,145],[-54,117],[-49,120],[-31,91],[-34,83],[-14,60],[5,52],[16,21],[25,13],
      [27,-14],[39,-38],[28,-34],[24,-56],[9,-69],[3,-85],[-29,-117],[-45,-122],[-68,-104]]
      .map(([x,y])=>[x-85,y,3]),.938,4,1);
    panel('gun',-166,0,3,31,53,14,6,2.71);
    panel('nickel',-174,0,2,33,31,19,6,2.54);
    disc('brass',-176,0,11,11.87,6);
    screw(-176,0,16.83,6.447,null,'gun',false);
    for(const j of [-1,1])for(const n of [-1,1])screw(-85+j*68,n*181,13.66,4.36);
  });
  return finish('4107호 예비품함');
}
