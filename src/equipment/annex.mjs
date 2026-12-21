import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
import {face,white,green} from './wayfinding.mjs';

const zinc=[.376,.374,.33,21],frame=[.147,.149,.133,37],board=[.26,.127,.053,23],sea=[.044,.16,.131,37];
// Origin at the curtain centre line. Two sets of glass channels and the
// rebated corner trims, with the same sill and shutter heights at both ends.
export function boothEnds(reduced=false){
  const k=ironwork(reduced),{panel,bar,group,nut,pipe,disc,turn,rim}=k;
  for(const s of [-1,1])group([0,0,1698*s],null,()=>{
    const plate=(m,x,y,z,w,h,t,r=9,b=2.4,opt={})=>panel(m,x,y,z*s,w,h,t,r,b,null,opt);
    const bolt=(x,y,z,r)=>nut(x,y,s*z,r,s>0?null:BACK);
    for(const x of [-1151,1156]){
      plate(frame,x,1350,0,129,2479,126,13,2.72,{grid:151});
      plate(zinc,x+37,1303,65,56,2371,31);
      for(const y of [242,1046,2258]){
        plate(M.scale,x,y,71,144,102,31);
        for(const i of [-1,1])bolt(x+44*i,y,87,9);
      }
    }
    plate(frame,0,180,0,2197,78,103);
    plate(sea,0,558,0,2183,762,74,16,3.78,{grid:76});
    plate(zinc,0,966,0,2182,69,157);
    plate(M.scale,0,1003,0,2174,14,159,4,1.9);
    for(let j of [-798,-37,779]){
      plate(frame,j,545,52,47,724,55);
      for(const y of [222,541,879])bolt(j,y,80,10);
    }
    plate(frame,0,2411,0,2171,216,113,16,2.31,{grid:87});
    plate(zinc,0,2314,0,2170,42,128);
    for(const x of [-428,668]){
      plate(M.black,x,1652,0,81,1322,95);
      plate(zinc,x,1652,38,68,1313,33,6,2.38);
      plate(shade(white,.81),x,1652,46,31,1302,16,4,1.64);
      for(let j of [1077,1486,1893,2251])bolt(x,j,54,7.3);
    }
    for(const [x,w]of [[-783,637],[120,1010],[893,371]]){
      for(let j of [-1,1]){
        plate('rubber',x+w*.5*j,1657,1,18,1303,48,5);
        plate(zinc,x+w*.5*j,1657,22,27,1284,23,5);
      }
      plate('rubber',x,1017,0,w,26,65,5);
      plate('rubber',x,2284,0,w,26,65,5);
      plate(zinc,x,1028,38,w,23,26,6);
    }
    plate(zinc,384,1028,68,1320,51,96,8);
  });
  // Sill panel screws and side trim reach the last physical roof channel.
  for(let i of [-1,1]){
    panel(M.iron,-36,2597,1888*i,2744,174,72,14,3.42);
    panel(sea,-36,2642,1900*i,2727,147,97,11,3.36,null,{grid:97});
    for(let x=-1250;x<=1251;x+=500)nut(x,2671,1949*i,10,i>0?null:BACK);
    panel(zinc,16,2772,1935*i,2753,51,51,7,2.51);
    for(const x of [-879,851]){
      bar(frame,[x,2431,1731*i],[x,2542,1844*i],32,39,7,1.76);
      panel(M.scale,x,2453,1763*i,123,76,39,7,2.46);
      nut(x,2449,1783*i,13,i>0?null:BACK);
    }
  }
  return k.finish('구호소 양 끝  /  창틀 섀시와 접힌 철판');
}

// A broken brace is one solid with a torn end. Front and back split
// at different depths. Their common grain coordinates continue through
// the entire break, including each narrow tip and its short exposed edge.
function splitBoard(k,lower,w,h,d,col){
  const side=lower?-1:1;
  const s=lower?-.214:.381,t=lower?.329:-.284;
  const marks=lower?[0,29,43,-69,-81,-76,15,28,34,-99,5,19,16,-14,-28,-16,-77,-103,-24,14,21]:
    [7,12,-43,-79,4,73,82,11,-97,-66,6,15,7,-51,-87,-67,28,52,39,-29,-39,26,-23];
  const count=marks.length-1;
  const stripes=marks.map((mark,j)=>{
    const y=(j/count-.5)*h;
    const split=mark+9.3*sin(j*12.31);
    const x=w*.5+split,slip=sin(3.591*j);
    const crown=j===0||j===count?2.8:0;
    // Both ends are parameterised toward the break, independent of
    // the orientation of the beam. Stop the penultimate strip short.
    const top=[],bottom=[];
    function row(u,f,hint=0,bend=0,a=0){
      const depth=(d*.5-crown)*f;
      const xv=side*u;
      top.push([xv,y,depth+bend,hint]);
      bottom.push([xv-side*a,y,bend-depth,hint]);
    }
    row(-w*.5,.884,.78);row(-w*.5+2.41,1,.512);
    const spans=k.reduced?2:Math.ceil((w-199)/105);
    for(let l=1;l<=spans;l++){
      const u=-w*.5+2.41+(w-201.41)*l/spans;
      row(u,1,crown?.72:.03);
    }
    row(x-51-.23*(x-w*.5),.937,.17,slip*.83);
    row(x,.132+.177*Math.abs(slip),.331,4.6*slip,8.4+9.1*slip);
    return {top,bottom};
  });
  function end(A,B,C,D,strength){
    if(side<0)[B,D]=[D,B];
    const u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2];
    const x=D[0]-A[0],y=D[1]-A[1],z=D[2]-A[2];
    const face=shade(col,strength);
    const add=([a,b,c,f])=>k.vertex(face,a,b,c,v*z-w*y,w*x-u*z,u*y-v*x,f,s+.001*a,t+.001*(b+.323*c));
    k.quad(add(A),add(B),add(C),add(D));
  }
  function plane(key,front){
    let prev;
    for(let j=0;j<=count;j++){
      const pos=stripes[j][key];
      const ring=pos.map(([x,y,z,f],i)=>{
        const crown=j===0?-.49:j===count?.49:0;
        const tip=i===pos.length-1?.437:i===0?-.563:0;
        return k.vertex(col,x,y,z,side*tip,crown,front,f,s+.001*x,t+.001*(y+.323*z));
      });
      if(prev)for(let i=1;i<ring.length;i++){
        if(side*front>0)k.quad(prev[i-1],prev[i],ring[i],ring[i-1]);
        else k.quad(prev[i-1],ring[i-1],ring[i],prev[i]);
      }
      prev=ring;
    }
  }
  plane('top',1);plane('bottom',-1);
  for(let j=0;j<count;j++){
    const a=stripes[j],b=stripes[j+1];
    end(a.top[0],b.top[0],b.bottom[0],a.bottom[0],.714);
    end(a.top.at(-1),a.bottom.at(-1),b.bottom.at(-1),b.top.at(-1),.642+.257*sin(11.7*j));
  }
  for(const j of [0,count]){
    const {top,bottom}=stripes[j];
    for(let i=1;i<top.length;i++){
      if(j)end(top[i-1],top[i],bottom[i],bottom[i-1],.913);
      else end(top[i-1],bottom[i-1],bottom[i],top[i],.809);
    }
  }
}

export function hatchBoards(reduced=false){
  const k=ironwork(reduced),{panel,turn,bar,group,disc,pipe,nut}=k;
  const nails=[-428,668],rough=[.174,.086,.039,23];
  function nail(x,y,z,a){
    disc(M.scale,x,y,z,8.31,1.17,null,11);
    group([x,y,z],[a*.31,a,0],()=>{
      turn(M.iron,0,0,0,[[-29,3.48],[2,3.55],[3,7.43],[5,7.48],[6.9,6.3]],11);
    });
  }
  // The lower brace clears the upper brace at the crossing. Each bears
  // against a spacer directly over the upright, not the fragile glazing.
  for(const [i,[x,y,angle,w,h,z,d]] of [[122,1695,-.353,1984,173,84,51],[99,1366,.16,1743,124,148,60]].entries()){
    for(const u of nails){
      const Y=y+(u-x)*Math.tan(angle);
      panel(M.scale,u,Y,44+(z-d*.5-44)*.5,71,148,z-d*.5-44,7,2.01);
      if(i){
        panel(rough,u,Y,89,81,149,65,4,2.24,[0,0,.06]);
      }
    }
    group([x,y,z],[0,0,angle],()=>{
      splitBoard(k,i,w,h,d,i?rough:board);
      for(const u of nails)for(let j of [-1,1]){
        nail((u-x)/cos(angle)+j*6,j*h*.302,d*.5,.028*(u>0?1:-1)+.019*i);
      }
      const side=i?-1:1;
      for(const j of [-1,1]){
        const y=h*(i?.176:.114)*j;
        bar(shade(rough,.304),[side*(w*.5-315),y,d*.5],
          [side*(w*.5-161),y+2.1*j,d*.5],1.3,.887,.41,.213);
      }
    });
  }
  group([31,531,96],[0,0,-.046],()=>face(k,1056,424,57,'case',white,green,false,21));
  return mountPrint(k.finish('보급 창구  /  못으로 덧댄 판자와 쪼개진 단면'));
}
