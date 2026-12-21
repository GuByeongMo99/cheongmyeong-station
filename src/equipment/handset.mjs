import {workbench,UP,RIGHT,LEFT,BACK,half,sin,cos,PI,abs} from './foundry.mjs';
import {mark,dial} from './workshop.mjs';

// Emergency handheld. Split ABS enclosure fits into a compressible boot.
// Front contact plane remains level across the changing grip section.
export function receiver(reduced=false){
  const k=workbench(reduced),{group,plane,panel,loft,rim,turn,disc,cord,screw,finish}=k;
  const resin=[.642,.235,.026,2],grip=[.027,.032,.033,0];
  group([0,0,0],UP,()=>{
    loft('tyre',0,0,[[0,123,79,13,.03],[1.65,134,85,16,.471],[5,141,91,17,.812],
      [11,142,92,17,.21],[19.9,140,90,17,.11],[23,138,88,16,.417],[25,134,84,14,.68]],{grid:5});
    loft('rubber',0,0,[[24,130,82,15],[26,133,86,15,.524],[40,132,86,15,.073],
      [63,125,84,15,.048],[82,124,83,15,.061],[118,127,84,14,.077],[146,137,87,14,.084],
      [160,142,87,14,.108],[192,142,86,14,.093],[212,140,84,14,.24],[222,135,82,14,.63],
      [231,126,73,12,.37]],{grid:5,seg:6});
    for(const s of [-1,1]){
      panel('gun',s*49,0,2.81,24,63,5.15,11,2.18);
      for(let i=0;i<3;i++)panel('brass',s*39,-11+i*11,1.56,7,8,2.72,2.9,.84);
    }
  });
  // The narrow lower section, wide upper collar and split case follow a
  // single mould. The louvres sit well behind two sacrificial guard rails.
  group([0,0,0],UP,()=>{
    const face=(h,w,d,r,wear,fore=45)=>[h,w,d,r,wear,0,d/2-fore];
    loft(resin,0,0,[face(23.98,116,42,12,.17,43.32),face(27,123,48,13,.861),face(44,121,48,13,.227),
      face(61,114,48,13,.27),face(90,113,48,13,.161),face(116,115,48,13,.109),
      face(131,120,48,13,.113),face(151,132,48,15,.096),face(163,136,48,16,.312),
      face(196,136,48,16,.187),face(207,134,48,15,.381),face(217,128,46,14,.541,44.86),
      face(223,117,39,13,.586,42.64),face(226,108,31,10,.312,39)],{grid:4.38,seg:6});
    loft(grip,0,0,[[217,127,73,12,.23],[225,136,82,15,.58],[230,136,82,15,.289],
      [236,133,79,15,.391],[240,124,71,13,.718],[241,118,66,12,.212]],{grid:4,seg:6});
    rim('graphite',0,0,239.41,116,64,12,3.55,2.4,.937);
    for(const x of [-47,47])for(const y of [-22,22])screw(x,y,241,2.81);
    for(let i=0;i<7;i++){
      panel('coal',0,-36,5.86+i*1.99,78,15,1.273,5.87,.51,null,{seg:3});
    }
  });
  for(const j of [-1,1]){
    group([j*61,0,-1],j===1?RIGHT:LEFT,()=>{
      const offset=y=>y<75?1.28:.832+.135*(y-75);
      for(let i=0;i<9;i++){
        const y=58+i*9.134;
        const w=57-abs(i-4)*1.441,x=-2;
        panel(i%2?'rubber':'coal',x,y,offset(y),w,6.49,6.71,3.181,2.167,[.08,0,j*.041]);
      }
      panel('tyre',0,175.42,9.59,57,82,7.56,15,2.63);
      panel('gun',0,174,12,53,79,6.482,13,2.52);
      if(j<0){
        panel('bakelite',1,177,15.231,44,60,5.161,12,2.18);
        panel('ferric',1,177,18,38,55,6,10,2.69,[.044,0,0]);
        for(let i=0;i<5;i++)panel('red',1,162+i*7,20.72,31-abs(i-2),3.211,3.5,1.45,1.32);
      }else{
        panel('rubber',-4,177,15.63,34,61,5.486,7,1.82);
        for(const s of [-1,1])screw(-4,177+s*19.31,18.33,3.748);
      }
      for(const t of [-1,1])screw(t*16,143,15,2.32);
    });
  }
  panel('blackPaint',0,44,44.96,96,34,4.63,8,1.48);
  rim('bakelite',0,44,46.13,94,33,8,3.17,2.3,1);
  plane('chalk',1.4,44,47.8,83,24.81,mark.hand,[0,0,.046],3.1,
    (u,v)=>[.641*sin(v*2.34),0,.286*sin(u*11.342)*sin(v*4.861)+.186*u]);
  for(const s of [-1,1]){
    panel('tyre',s*58,29,28,16,38,34,7,5.26,[0,.13*s,s*.085]);
    panel('rubber',s*57,29,37,14,39,26,6,4.22,[0,.13*s,s*.085]);
    screw(s*56.113,31,50,3.56);
  }
  // Differential-depth acoustic grille. The circular driver sits
  // behind slit rain guards, not a printed stripe on the body.
  panel('night',0,103.8,45.177,94,76,3.18,15,1.424,null,{grid:5});
  rim('honey',0,103.8,43.99,98,80,17,5.447,3.116,1.288);
  disc('ebony',0,104,46.5,34.65,1);
  turn('mesh',0,104,47.06,[[0,35],[.69,31],[.913,15],[1.142,.048]],44,null,false);
  for(let i=-4;i<=4;i++){
    const w=88-1.318*i*i;
    panel(grip,0,103.63+i*7.944,49.568,w,4.44,5.78,2.12,1.29,[.116,0,0],{seg:3});
  }
  for(const s of [-1,1])for(const i of [75,132])screw(s*43.641,i,48.5,2.593);
  for(const s of [-1,1]){
    const x=55.8*s;
    panel('rubber',x,181,40,14.61,77.41,25.19,7,6.22,[0,0,s*.021]);
    panel('rubbed',x,181,49.38,8.78,68.984,7.12,4,2.87);
    for(const y of [152,211])screw(x,y,52.14,3.28,null,'gun');
  }
  // Replaceable acrylic lens, rubber gasket and recessed amber LCD.
  group([0,174,44.3],null,()=>{
    panel('bakelite',0,0,2.083,106,58,6.31,8,1.736);
    rim('graphite',0,0,3.5,104,56,8,5.44,4.86,2);
    rim('ebony',0,0,4.38,95,46,5,3,3,.721);
    panel('glass',0,0,4.872,89,41,2.058,4,.53,null,{grid:4});
    plane('glass',0,0,6.135,87,37.47,mark.receive,null,4);
  });
  plane('chalk',-3,211.634,45.37,67,8.875,mark.car,null,4);
  disc('tyre',39,211.37,44.52,7.16,2.29);
  turn('pilot',39,211.37,46.33,[[0,5.2],[2.26,5.12],[3.86,3.891],[4.45,1.657]],16);
  // Aerial connector, flexible strain relief and a slight permanent bend.
  k.markSection('socket');
  disc('gun',-35,240,-1,17.54,5,UP);
  disc('nickel',-35,244,-1,14.12,10.78,UP,6,1);
  disc('brass',-35,253.4,-1,12.08,3.17,UP);
  turn('bakelite',-35,254,-1,[[0,11.89],[4,13.88,.17],[10,13.13],[25,10.67],[44,8.67],[50,6.59]],22,UP);
  for(let i=0;i<8;i++)disc('rubber',-35,259+5.163*i,-1,14.1-i*.677,2.983,UP,18,.836);
  k.markSection('pole0');
  cord('tyre',[[-35,298,-1],[-35.6,334,-1],[-38,385,.14],[-44.6,462,4.14],[-55.65,510,6.21]],t=>6.699-2.35*t,14,7.5);
  k.markSection('end0');
  disc('rubber',-54.48,505,5.976,5.285,13.337,[-half-.065,0,.231,'ZXY'],20,2.146);
  k.markSection('tip');
  group([34,241,-1],UP,()=>{
    dial(k,0,0,0,18.44,32,'bakelite','gun',-.49,22);
    for(let i=-5;i<=5;i++){
      const a=.4626*i;
      panel('flax',22.7*sin(a),22.7*cos(a),.328,1.48,2.648,.73,.49,.146,[0,0,-a]);
    }
  });
  disc('gun',6,241,21,7.924,5.2,UP);
  turn('pilot',6,245,21,[[0,5.52],[4.68,5.32],[7,4.43],[8.1,.7]],16,UP);
  disc('gun',0,241,-5,9.56,7.178,UP);
  disc('rubber',0,247,-5,7.824,9.158,UP);
  // Battery lock and steel belt clip on the rear. The lanyard threads a
  // metal eyelet; both runs sag until the braid reaches the bench.
  group([0,0,-41.5],BACK,()=>{
    panel('tyre',0,79,1.86,110,134,12,13.1,5.17);
    panel('rubber',0,82,6.9,98,111,6.82,10,2.41,null,{grid:5});
    plane('chalk',0,61,10.437,83,40,mark.battery,null,6);
    for(const n of [-1,1])for(const y of [32,127,205])screw(n*43,y,y>180?2.26:9.396,3.611,null,'gun');
    panel('coal',0,186,2,76,63,9,10,3);
    panel('gun',0,184,9,54,57,9,6,2.8);
    disc('steel',-29,195,15,6.5,59,RIGHT,16);
    panel('graphite',0,151.6,18,41,95,6,7,2.261,[.094,0,0]);
    panel('graphite',0,106.3,13,40,14,8,4,2.261,[-.367,0,0]);
    for(const n of [-1,1])screw(n*12,185,24.19,4);
    for(let i=0;i<7;i++)panel('rubber',0,121+i*8.19,20.17+i*.731,33,3.81,3,1.73,1.473);
  });
  disc('steel',52,204,-39,10.46,13.611,BACK,16);
  cord('nickel',[[55,204,-49],[67,209,-48],[77,208,-46],[80,200,-43],[74,194,-43],[62,196,-46],[55,204,-49]],2.21);
  cord('web',[[75,195,-42],[76,201,-49],[83,197,-50],[91,180,-46],[103,138,-36],[113,75,-26],
    [123,21,-12],[132,5.58,-2],[164,4.86,13],[185,4.21,34],[194,4.58,60],[185,4.39,78],
    [159,4.58,85],[134,4.59,72],[114,4.31,48],[102,6.18,18],[97,20.68,1],[98,69,-19],
    [92,137,-31],[88,174,-40],[83,190,-42],[75,195,-42]],4.02,10,3.7);
  panel('bakelite',94,149,-34,22,22,13,4.8,2.823,[.17,-.16,.241]);
  disc('nickel',94,149,-27,3.163,1.385);
  return finish('여울의 수신기');
}
