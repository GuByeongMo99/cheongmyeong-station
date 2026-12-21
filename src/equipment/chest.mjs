import {workbench,UP,RIGHT,LEFT,BACK,half,sin,cos,PI} from './foundry.mjs';

// Riveted steel tool chest. The split in the body is a continuous seal.
// The catch straps, pivots and return spring bridge the split mechanically.
function clasp(k,x,y,z,size=1,tilt=.02){
  const {panel,disc,screw,cord,group}=k;
  group([x,y,z],[0,0,tilt],()=>{
    const b=(m,x,y,z,w,h,t,r,e,rot)=>panel(m,x*size,y*size,z*size,w*size,h*size,t*size,r*size,e*size,rot);
    const c=(m,path,r)=>cord(m,path.map(a=>a.map(v=>v*size)),r*size,12,7);
    b('oxidized',0,-44,4,66,76,9,10,2);
    b('steel',0,-43,8,63,74,5,8,1.4);
    b('nickel',0,35,6,61,45,10,6,2);
    b('gun',0,29,13,52,7,16,2,1);
    b('latch',0,37,16,39,14,16,3,2.41,[.26,0,0]);
    for(const i of [-1,1]){
      for(const v of [-71,-21,49])screw(i*22*size,v*size,10.65*size,3.3*size,null,'nickel',false);
      b('steel',i*15,-41,15,5,47,23,2,1);
    }
    c('nickel',[[-21,-37,22],[-21,-17,25],[-20,12,27],[-19,25,25],[-15,29,24],[15,29,24],[19,25,25],[20,12,27],[21,-17,25],[21,-37,22]],3.73);
    disc('gun',-25*size,-36*size,23*size,5.1*size,50*size,RIGHT,14);
    for(const n of [-1,1])disc('brass',n*24*size,-36*size,23*size,5.62*size,3.9*size,n>0?RIGHT:LEFT,22);
    b('nickel',0,-53,25,32,66,8.6,6,1.9,[.127,0,0]);
    b('gun',0,-45,28,19,24,3,4,1,[.127,0,0]);
    b('latch',0,-46,29.2,13,22,2.6,4,1,[.127,0,0]);
    b('nickel',0,-85,22,34,10,14,5,2,[.57,0,0]);
    b('oxidized',0,-84,29,25,3,3,1,.54);
    disc('brass',0,-70*size,24*size,4.6*size,7*size);
  });
}
function swing(k,x,y,z,w,rot,colour,fold=0){
  const {group,panel,screw,disc,cord}=k;
  group([x,y,z],rot,()=>{
    for(const n of [-1,1]){
      panel('gun',n*w*.5,0,3,45,60,7,9,2);
      panel('steel',n*w*.5,0,7,43,58,6,8,1.39);
      for(const v of [-17,17])screw(n*w*.5,v,10,4.23,null,'nickel',false);
      disc('nickel',n*w*.5-17,0,14,11.74,34,RIGHT,22,1.69);
    }
    group([0,0,14],[fold,0,0],()=>{
      for(const n of [-1,1]){
        const a=n*w*.5;
        cord('nickel',[[a-n*4,0,0],[a+n*15,0,0],[a+n*23,-1.13,0],[a+n*29,-5,1.43],[a+n*31,-12,3.1],
          [a+n*29,-21,6.21],[a+n*15,-44,13.82],[a+n*5,-54,16.36],[a-7*n,-58,17],
          [n*9,-58,17]],6.94,16,8);
      }
      const span=w-8;
      disc('gun',-span*.5,-58,17,12.22,span,RIGHT,24,2);
      disc(colour,3-span*.5,-58,17,15.741,span-6,RIGHT,28,2.498);
      for(const n of [-1,1]){
        disc('steel',n*(.5*span-13),-58,17,16,7,n>0?RIGHT:LEFT,24,1.6);
        for(let i=0;i<3;i++)
          disc('bakelite',n*(.5*span-18-6*i),-58,17,16.24,2.16,n>0?RIGHT:LEFT,24,.716);
      }
    });
  });
}
export function chest(reduced=false){
  const k=workbench(reduced),{panel,rim,disc,group,loft,plane,screw,cord,finish}=k;
  const paint=[.035,.1,.08,2],top=[.048,.112,.086,2],hem=[.046,.078,.063,2];
  for(const i of [-1,1])for(const j of [-1,1]){
    panel('rubber',i*306,7,j*153,92,69,14,9,3,UP);
    panel('gun',i*306,15,j*153,97,74,11,12,3,UP);
  }
  group([0,0,0],UP,()=>{
    loft(paint,0,0,[[13,692,353,23,.07],[15,719,379,33,.47],[25,737,394,37,.96],
      [41,742,399,38,.18],[77,742,400,37,.16],[129,743,400,36,.05],[184,744,401,36,.09],
      [246,745,402,36,.128],[299,747,403,36,.083],[311,750,408,36,.34],[317,747,404,35,.74]],{grid:16,seg:8});
    loft(hem,0,0,[[19,722,384,31,0],[24,742,400,35,.926],[33,749,406,37,.532],[48,749,406,37,.34],
      [54,744,403,35,.74],[55,736,396,34,0]],{cap:false,seg:7});
    loft(paint,0,0,[[300,744,402,33,.05],[305,753,412,35,.67],[309,756,415,36,.683],[314,754,413,35,.718],
      [316,748,407,35,.18]],{cap:false,seg:7});
    panel('tyre',0,0,320,749,406,13,34,2.3);
    loft(hem,0,0,[[322,748,410,34,.16],[324,763,423,39,.696],[329,767,426,42,.94],[338,766,425,41,.467],
      [342,759,419,38,.83],[344,745,403,35,.2]],{cap:false,seg:8});
    loft(top,0,0,[[340,752,411,38,.14],[358,752,410,38,.063],[385,749,408,39,.171],[401,742,402,41,.239],
      [414,725,385,44,.628],[423,694,353,38,.71],[425,669,329,34,.12]],{grid:16,seg:9});
    // Two stamped contact rails support the parcel on top. The lower
    // centre sheet is separated from the carry handle on the end panels.
    for(const j of [-1,1]){
      loft(paint,0,j*107,[[424,585,62,30,0],[426,576,56,27,.12],[432,555,40,20,.63],[436,535,28,14,.81]],
        {cap:'front',grid:16,seg:6});
      for(const m of [-1,1])screw(m*314,j*108,424,5);
    }
    plane('chalk',-85,0,425.85,192,78,17,[0,0,-.048],7.2,(u,v)=>[0,0,.446*v*v*sin(7*u)]);
  });
  // Shallow embossings formed by the press tool. A flat centre is left
  // clear for the depot stencil and two hand-painted inventory numbers.
  for(const flip of [0,PI])group([0,0,0],[0,flip,0],()=>{
    for(const x of [-317,-191,191,317]){
      const y=159.4;
      loft(paint,x,y,[[197,59,193,24,.074],[201,54,188,26,.074],[203,44,178,22,.246],
        [209,35,164,17,.425],[211,22,149,11,.592]],{cap:'front',grid:10});
    }
    for(const i of [-1,1]){
      const x=251*i;
      // A pair of continuous straps loop under the bottom and over the cap.
      loft(hem,x,174,[[198,55,263,9],[203,55,263,9,.233],[205,51,262,8,.564]],{cap:'front',grid:12});
      for(const h of [71,190])for(const j of [-1,1])
        disc('latch',x+j*16,h,204.5,4.722,3.36,null,12,1.4);
    }
  });
  for(const i of [-1,1]){
    clasp(k,251*i,318,205.44,.997,i>0?.022:-.013);
    group([0,0,0],BACK,()=>{
      const x=i*251;
      for(const n of [-1,1]){
        panel('steel',x,319+n*34,208,89,55,6.81,8,2);
        for(const j of [-1,1])screw(x+j*26,319+n*47,211.24,4.59);
      }
      for(let j=0;j<5;j++)disc(j%2?'nickel':'steel',x-43+17*j,320,217,8,16.46,RIGHT,16);
      disc('gun',x-48,320,217,4.64,96,RIGHT,16,.763);
    });
    group([i*369,0,0],i===1?RIGHT:LEFT,()=>{
      loft(hem,0,175,[[0,310,201,39],[4.67,297,188,33,.34],[7.65,284,171,32,.711]],{cap:'front'});
      panel(paint,0,175,7.338,276,166,4,28,1.7,null,{grid:9});
      swing(k,0,204,9.43,133,null,'rubber',i===1?-.058:-.19);
    });
  }
  swing(k,-.6,262,201,165,null,'saddle',-.078);
  plane('chalk',-2,123,201.611,254,92,16,[0,0,.015],11.32);
  plane('chalk',0,377,205.694,192,37,24,[0,0,-.012],9);
  group([0,148,-201.632],BACK,()=>{
    plane('chalk',-12,9,0,251,121,15,[0,0,-.012],10);
    plane('chalk',88,107,1.75,119,43,6,[0,0,-.17]);
  });
  // A partly stripped inspection seal. It passes around the real hasp.
  cord('copper',[[252,269,237],[266,279,241],[279,267,243],[289,239,231],[296,214,221],[296,203,219]],1.74,9,7);
  cord('oxidized',[[296,204,219],[303,228,225],[299,242,231],[277,270,242],[260,284,236]],1.53,9,7);
  disc('brass',296,206,218,7.36,4.34);
  group([297,177,219],[.047,-.025,.211],()=>{
    panel('ferric',0,0,0,31,54,3,5,1);
    disc('brass',0,21,1.42,3.646,2);
    for(let i=0;i<4;i++)panel('chalk',0,7-i*6,1.633,19-2*(i%3),1.443,.5,.52);
  });
  return finish('청명 04 공구함');
}
export {clasp,swing};
