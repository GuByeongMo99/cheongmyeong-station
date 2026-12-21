import {container,freightEdge} from './skyline-cargo.mjs';
import {seeded} from './kit.mjs';
import {SURF,frame,dark} from './skyline-mesh.mjs';
import {crane} from './skyline-signal.mjs';
import {floodworks,landing,riprap,utilityRow} from './skyline-dock.mjs';

// The other stretch of the viaduct ends at this bearing. Both its kerbs
// and its box girders continue past the flood wall before descending.
function approach(g){
  g.choose(24,320);
  const base=frame(24,320,-Math.atan(.26482051282),14);
  const f=(x,y,z)=>base(x-.008*Math.max(0,-104-z)**2,y+z*.068,z);
  const concrete=0x959084;
  // Continue the exact cross section at the expansion joint. Extruding
  // open profiles prevents a pair of coplanar end faces at the join.
  const spans=[0,104,114,124,134,144,154,165];
  for(let i=1;i<spans.length;i++){
    const a=-spans[i-1],b=-spans[i],z=.5*(a+b),length=a-b;
    function skin(pairs,tone,id=SURF.CAST){
      for(let k=1;k<pairs.length;k++){
        const p=pairs[k-1],q=pairs[k];
        g.quad(f(...p,a),f(...q,a),f(...q,b),f(...p,b),tone,id);
      }
    }
    skin([[-8.1,-.48],[-8.1,-.052],[-7.715,-.052],[-7.715,0]],concrete);
    skin([[-7.715,0],[7.715,0]],0x403f3b,SURF.DECK);
    skin([[7.715,0],[7.715,-.052],[8.1,-.052],[8.1,-.48],[-8.1,-.48]],concrete);
    skin([[-.243,-.015],[-.243,.18],[-.117,.46],[-.094,.846],
      [.094,.846],[.117,.46],[.243,.18],[.243,-.015]],0x767168);
    if(i===1){
      for(const x of [-4.98,0,4.98])
        skin([[x+1.72,-.479],[x+1.31,-1.78],[x+1.29,-1.9],
          [x-1.29,-1.9],[x-1.31,-1.78],[x-1.72,-.479]],0x6b7672,SURF.METAL);
      g.tube(f(8.167,-.376,a),f(8.167,-.376,b),.083,0x70513e,SURF.METAL,5);
    }else{
      g.box(f,0,-2.87,z,16.73,4.81,length,0x746d5b,SURF.FORT);
    }
    for(const dir of [-1,1]){
      const rail=[[7.682,-.048],[7.682,.212],[7.847,.406],[7.847,.683],
        [7.882,.701],[8.1,.701],[8.1,-.049]].map(([x,y])=>[x*dir,y]);
      skin(dir===1?rail:rail.reverse(),concrete);
      if(i<=4){
        for(const y of [.79,1.019])g.box(f,dir*7.99,y,z,.113,.117,length,0x66625b,SURF.METAL);
        for(let j=a-2.02;j>b;j-=5.53)g.box(f,dir*8.016,.873,j,.155,.421,.136,0x847d6d,SURF.METAL);
      }
    }
  }
  for(let j=0;j<3;j++){
    const z=-12-j*32;
    g.box(f,0,-2.55,z,13.8,1.3,2.81,concrete);
    for(const x of [-4.5,4.5]){
      g.box(f,x,-6.76,z,2.07,8.18,2.4,concrete);
      g.box(f,x,-3.18,z,3.52,1.42,2.63,concrete);
    }
  }
  const pole=(a,b,r)=>g.tube(f(...a),f(...b),r,0x66605a,SURF.METAL,6);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=7.88*side,z=-14-27*i;
      const drift=(i===2&&side===1)?3.2:0;
      pole([x,.5,z],[x,8.8,z+drift],.112);
      pole([x,8.8,z+drift],[x-side*2.45,9.32,z+drift],.074);
      g.box(f,x-side*2.42,9.26,z+drift,.96,.22,.428,0x605446,SURF.METAL);
    }
    pole([7.81*side,0,-28],[7.81*side,8.24,-28],.151);
  }
  for(const y of [6.18,7.99])pole([-7.88,y,-28],[7.88,y,-28],.116);
  g.box(f,1.48,6.98,-27.79,7.22,2.22,.24,0x2f5445,SURF.ENAMEL,1,1,6,0);
  g.box(f,0,-2.88,-102,19.82,4.9,12,0x75705e);
}

const boxes=[0x844632,0x96563a,0x305459,0x555547,0x7d7d67,0x4a5565];
function yard(g,plant,s,d,angle,abandoned,small){
  g.choose(s,d);
  const f=frame(s,d,angle),rng=seeded(7721+Math.floor(s));
  g.box(f,0,2.5,0,59.5,1.28,22.4,0x96917e,SURF.FORT);
  for(let j=0;j<11;j++){
    const x=-28+5.6*j;
    g.tube(f(x,1.3,10.5),f(x,4.12,10.5),.34,0x524737,SURF.METAL,6,.37,true);
    freightEdge(g,f,j,x,rng()<.54,small);
  }
  for(const a of [-1,1])for(let j=0;j<4;j++){
    const n=Math.floor(rng()*3.1)+1;
    if(!abandoned&&j===1)continue;
    for(let k=0;k<n;k++){
      const x=-23.1+j*14.1+k*.078;
      const c=boxes[Math.floor(rng()*boxes.length)];
      container(g,f,s,x,4.45+k*2.61,5*a,c,80+j*41+k,small);
    }
  }
  for(let j=0;j<8;j++)plant.leaves(f(-29+rng()*57,3.2,8.72),.78+rng(),.57+rng()*.78,1.06,0x5f632d);
}

export function embankment(g,plants,small){
  const r=seeded(62214),rubble=seeded(838959);
  const tone=[0x898478,0x716f67,0x727067,0x545243,0x8d8676,0x868375,0x46473a];
  const bank=[];
  for(let i=-14;i<=14;i++){
    const s=i*25;
    const dock=s>=-200&&s<=-150||s>=175&&s<=225;
    const walk=s>=75&&s<=100;
    bank.push([s,walk?292.7-.108*(s-88):dock?295:286+7.81*Math.sin(i*.948)+4*r()]);
  }
  for(let i=1;i<=12;i++){
    const d=280-i*23.5;
    const s=350+91*Math.sin(i/12*1.45)+4*r();
    bank.push([s,d]);bank.unshift([-s-13,d]);
  }
  // Join each surveyed bank vertex to the next. A continuous terrace
  // avoids overlapping rectangles in the bends and closes the tidal edge
  // where a low, damaged section of flood wall falls below grade.
  const toe=bank.map(([s,d])=>[s*1.002,1.54,-d*1.002]);
  const lip=bank.map(([s,d])=>[s*1.012,2.918,-d*1.012]);
  const ground=bank.map(([s,d])=>[s*1.36,2.647,-d*1.36]);
  for(let i=1;i<bank.length;i++){
    const [a,b]=bank[i-1],[x,z]=bank[i];
    const length=Math.hypot(x-a,z-b),s=.5*(a+x),d=.5*(b+z);
    const f=frame(s,d,Math.atan2(z-b,x-a));
    g.choose(s,d);
    const dock=s>=-207&&s<=-145||s>=171&&s<=233;
    const walk=s>=71&&s<=108;
    const h=dock?2.71:walk?3.92:r()>.295?4.46+r()*1.36:2.3+r();
    const coat=tone[Math.floor(r()*tone.length)];
    const thick=2.5+1.52*r();
    const side=Math.abs(s)>325;
    const gate=h<3.18;
    g.box(f,0,h*.5,-thick*.5,dock?length:length+.91,h,thick,coat,SURF.FORT,1,1,i);
    g.box(f,0,h+.11,-.58,dock?length-.063:length+.57,.38,1.34,dark(coat,1.16));
    g.quad(toe[i-1],toe[i],lip[i],lip[i-1],0x393b27);
    g.quad(lip[i-1],lip[i],ground[i],ground[i-1],0x464932);
    if(dock||walk)continue;
    if(!side)floodworks(g,f,h,length,i,small);
    for(let j=0;j<4;j++){
      const dx=(j-1.5)*length*.25;
      g.box(f,dx,h*.47,.15,1.34,h*.941,.886,dark(coat,.79),SURF.FORT);
      if(r()<.46){
        const pos=f(dx+r()-.5,h-.47,.57);
        plants.leaves(pos,1.72,r()*1.42+.91,.81,0x536129);
      }
    }
    for(let j=0;j<(side?3:7);j++){
      const dx=(r()-.5)*length;
      const y=h+.444*r()-.27;
      const p=f(dx,y,-1.3);
      plants.leaves(p,1.96+r()*1.64,.75+r()*(gate?.46:2.01),1.84,0x657038);
    }
    if(!side){
      for(let j=0;j<5;j++){
        const dx=(j-2)*4.67;
        if(Math.abs(s+dx-16)<12)continue;
        const z=-6-r()*5;
        const ht=4.31+r()**1.6*10;
        plants.tree(f(dx,2.8,z),ht,ht*(.15+r()*.149),r()<.134);
      }
    }else if(r()<.78){
      for(let j=0;j<3;j++)plants.tree(f((r()-.5)*length,2.84,-8-r()*7),6.13+r()*12,r()*1.8+1.78);
    }
    if(!small||!side)for(let j=0;j<(small?6:side?7:13);j++){
      const dx=(rubble()-.5)*length,t=rubble()**1.71*2.24+.33;
      const z=.219+rubble()*3.274;
      if(i%3===0&&dx<.94&&dx>-8.61&&z<2.73)continue;
      riprap(g,f,rubble,dx,z,t,tone[j%6]);
      if(!small&&rubble()<.23)plants.leaves(f(dx,2.114,z),.516+t*.44,.31+.558*rubble(),.788,0x726f33,5);
    }
    if(gate&&!side)for(let j=0;j<6;j++){
      const dx=-9+j*3.62,w=.54*r();
      g.tube(f(dx,0,1.23),f(dx+w,4.3-w*3,1.46),.16,0x473226,SURF.METAL,5,.17,true);
    }
    if(!side&&!gate&&i%3!==1){
      const base=f(3,4.1,-4),cap=f(3,14.1,-4);
      g.tube(base,cap,.168,0x5b5548,SURF.METAL,6,.092);
      const a=f(3,14.39,-1.45);
      g.tube(cap,a,.089,0x5b5548,SURF.METAL,5);
      g.box(f,3,14.4,-1.5,.5,.221,1.26,0x777871,SURF.METAL);
    }
  }
  // Floodplain under the city, with unobstructed water in front of the wall.
  for(const s of [-1020,-340,340,1020]){
    g.choose(s,925);
    g.box(frame(s,925),0,1,0,680,3.54,1240,0x434537);
  }
  for(const side of [-1,1]){
    g.choose(side*912,154);
    g.box(frame(side*912,154),0,1,0,896,3.37,318,0x444831);
  }
  approach(g);
  utilityRow(g,plants,small);
  landing(g,plants,small);
  yard(g,plants,-176,288,-.163,false,small);
  yard(g,plants,202,288,-.098,true,small);
  crane(g,-184.7,288.6,3.1,21.2,38,.546,8.78,0xb26631);
}
