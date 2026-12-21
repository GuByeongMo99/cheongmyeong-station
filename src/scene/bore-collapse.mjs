import * as T from 'three';
import {spoil} from './bore-spoil.mjs';
import {seeded} from './kit.mjs';
import {blade,overhang} from './overhang.mjs';
import {BORE as b,xyz,kitPoint,point,yaw} from './bore-plan.mjs';
import {sweep} from './sweep.mjs';
import {place} from './bore-masonry.mjs';

function ivy(k,rnd){
  const leaves=Array.from({length:5},(_,i)=>blade(417480+i*317));
  const up=new T.Vector3(0,1,0);
  function stem(d,u,y,length,w,angle){
    const pts=[kitPoint(d-.247,u+Math.sign(u)*.451,Math.max(4.32,y+.93)),kitPoint(d-.17,u+.139*Math.sign(u),y+.24)];
    for(let j=0;j<7;j++){
      const f=j/6;
      pts.push(kitPoint(d+.094*Math.sin(f*6+angle),u+f*w+.048*Math.cos(f*8+angle),y-f*length));
    }
    const {line}=sweep(k,'branch',pts,.004+length*.0026,.62,{sides:5,steps:2});
    const n=Math.ceil(length*15+rnd()*5);
    k.tag('leaf');
    for(let j=0;j<n;j++){
      if(rnd()<.119)continue;
      const p=line.getPointAt((j+rnd()*.8)/n);
      const l=angle+j*2.4+rnd()*.8;
      const dir=new T.Vector3(Math.cos(l),.23-.99*rnd(),Math.sin(l)).normalize();
      const right=dir.clone().cross(up).normalize().applyAxisAngle(dir,(rnd()-.5)*1.37);
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,dir,right.clone().cross(dir)));
      const len=(.117+rnd()*.109)*(1-.5*j/n);
      k.put(leaves[Math.floor(rnd()*leaves.length)],p.x,p.y,-p.z,len*.814,len,len,.47+.39*rnd(),q);
    }
  }
  // The vines begin inside the broken lip, then crawl down the eastern wall.
  for(const [d,u,h,len,z] of [[60.82,-1.47,3.53,1.29,-.36],[61.06,-1.55,3.54,1.98,-.59],
    [62.34,-2.11,2.75,1.16,.20],[63.82,1.74,3.25,1.14,-.32],[64.13,1.49,3.61,1.59,.41],
    [64.26,1.56,3.54,.88,.18],[60.02,.36,3.97,.68,-.12],[55.24,-1.56,3.89,.91,-.29]]){
    stem(d,u,h,len,z,rnd()*6);
    stem(d+.086,u+.075,h+.027,len*.68,z*.82,rnd()*6);
  }
}
function reinforcement(k,rnd){
  // Individual failed bars follow the arch before bending under their own
  // weight. Stirrups and snapped tie wires break up the long silhouettes.
  for(const [d,len,sgn,sag,drift] of [[60.34,1.27,1,.48,.26],[60.57,2.22,1,.91,-.14],
    [60.85,1.32,-1,.82,.34],[61.34,1.18,1,.57,.068],[61.56,1.63,1,.54,-.037],
    [62.08,1.78,-1,.31,.21],[63.25,1.18,-1,.72,-.22],[63.87,1.54,1,.85,.33],
    [64.25,.87,1,.69,.27],[64.84,2.19,-1,.95,.07],[65.15,1.43,-1,.29,-.11]]){
    const p=[];
    for(let j=0;j<=6;j++){
      const t=j/6,a=sgn*((sgn>0?.92:1.34)-t*len/2.1);
      p.push(kitPoint(d+drift*t*t+.07*Math.sin(t*4),2.516*Math.sin(a)+.16*sgn*Math.pow(t,2),
        b.spring+2.49*Math.cos(a)-sag*Math.pow(t,2.4)));
    }
    sweep(k,'rebar',p,.0126+.004*rnd(),.83,{sides:8,steps:2,fractured:true,phase:5*rnd()});
  }
  for(const [d,u,v,h] of [[59.53,-.92,1.74,.63],[59.59,-.61,2.32,.84],
    [59.73,.45,1.71,1.22],[65.58,.58,-2.31,.79],[65.52,.73,-1.72,.38],[65.62,-1.41,-1.19,.34]]){
    const p=[];
    for(let j=0;j<=5;j++){
      const t=j/5;
      p.push(kitPoint(d+v*t,u+.074*Math.sin(t*6.8)+.19*t*t,3.88-u*u*.223-h*t*t));
    }
    sweep(k,'rebar',p,.0132,.73,{sides:8,steps:2,fractured:true});
  }
  for(let i=0;i<5;i++){
    const u=i<3?1.92:-1.92,d=61.03+.59*i,h=2.98+rnd()*.32;
    const path=[[0,u,h],[.04,.9*u,h-.55],[.05,.79*u,h-.87],[.18,.76*u,h-.88],[.225,.77*u,h-.63]];
    sweep(k,'tie',path.map(([v,x,y])=>kitPoint(d+v,x,y)),.006,.68,{sides:6,steps:3,fractured:true});
  }
}
function overhead(k,rnd){
  // A torn service rack continues from the chamber into the dark. The
  // sheaths sit on anchor brackets, dipping where the hangers gave way.
  const supports=[[52.794,1.842,2.473],[55.602,1.842,2.473],[58.392,1.842,2.473],
    [61.20,1.846,2.437],[64.002,1.847,2.434],[66.796,1.837,2.48]];
  for(const [d,u,y] of supports){
    k.tag('borePlate');
    place(k,d,u+.081,y+.047,.109,.447,.069,.72,0,0,-1.012);
    place(k,d,u-.117,y-.081,.432,.052,.09,.62);
    place(k,d,u-.325,y-.012,.03,.153,.067,.69);
    k.tag('boreMetal');
    for(const v of [-1,1])k.rod(kitPoint(d,u+.13*v,y-.094),kitPoint(d,u+.13*v,y-.117),.019,.751);
  }
  for(let i=0;i<4;i++){
    const path=[[51.17,2.124,2.571],[51.334,1.91,2.416]];
    const offset=-.24+i*.067;
    for(const [j,[d,u,y]] of supports.entries()){
      if(j){
        const [back]=supports[j-1],middle=(back+d)*.5;
        let fall=([0,.039,.081,.582,.881,.213][j])*(.58+rnd()*.48);
        if(i===1&&j===3)fall=1.23;
        const sag=j===3||j===4?-.263-.063*i:0;
        path.push([back+.449,u+offset+.49*sag,y-.39*fall-.036],
          [middle-.149,u+offset+sag,y-fall-.029],[d-.41,u+offset+.39*sag,y-.407*fall-.029]);
      }
      path.push([d,u+offset,y-.029]);
    }
    path.push([68.24,1.906+offset,2.45],[68.61,2.468,2.32]);
    sweep(k,i===2?'borePipe':'boreCable',path.map(v=>kitPoint(...v)),[.031,.019,.012,.023][i],.83,{sides:8,steps:3});
  }
  // The feeder and its opened jacket hang from the broken lip, with the
  // loose ends at least a head's height above the walkable strip.
  const points=[[59.33,-1.33,3.438],[59.713,-1.29,3.114],[60.52,-1.108,2.416],
    [61.42,-.893,2.207],[62.16,-.467,2.469],[63.77,-.832,3.812],[64.326,-1.09,4.183]];
  sweep(k,'boreCable',points.map(v=>kitPoint(...v)),.021,.74,{steps:6,sides:9});
  const wire=[[59.54,-1.22,3.618],[59.72,-1.16,3.22],[60.51,-1.061,2.409],[61.45,-.93,2.152],[62.41,-.854,2.51],
    [62.73,-.78,2.48],[62.69,-.83,2.394],[62.505,-.767,2.403],[62.57,-.716,1.943],[62.83,-.572,1.718]];
  sweep(k,'boreCable',wire.map(v=>kitPoint(...v)),.011,.81,{steps:5,sides:7,fractured:true});
  for(let j=0;j<3;j++){
    const path=[[62.819,-.576,1.73],[62.84+.062*j,-.561-.016*j,1.66-j*.034],
      [62.844+.091*j,-.582-.037*j,1.57+.055*j]];
    sweep(k,j===2?'boreYellow':'borePipe',path.map(v=>kitPoint(...v)),.0039,.61,{sides:5,steps:3});
  }
  // Rusted beams of an earlier maintenance opening, partly buried in soil.
  k.tag('borePlate');
  for(const [s,t,h] of [[61.384,.197,4.637],[63.83,-.125,4.854]]){
    for(const dir of [-1,1])k.box(-.216,h+.104*dir,s,4.514,.022,.164,.61,[.031,t,-.083,'YXZ']);
    k.box(-.216,h,s,4.514,.19,.018,.57,[.031,t,-.083,'YXZ']);
  }
}
export function collapse(k){
  const rnd=seeded(674266);
  spoil(k);
  reinforcement(k,rnd);
  overhead(k,rnd);
  ivy(k,rnd);
  overhang(k,true);
}
