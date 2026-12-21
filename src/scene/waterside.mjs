// Buildings on this bank use the same right handed construction grid as
// the crossing. D grows towards the river, S along the platform.
import {arcade} from './arcade.mjs';
import {stock} from './stock.mjs';
import {floodwall} from './floodwall.mjs';
import {pumpLanding,rootedTree} from './pump-landing.mjs';
import {waterworks} from './waterworks.mjs';
import {quayWall} from './quay-wall.mjs';
import {seeded} from './kit.mjs';
import {apartments,FACADE} from './housing.mjs';
import {QUAY} from './quay-plan.mjs';
import {K,builder,body,world,frame,color,tone,steel,age,stone,dry,tar,char,slate,
  tire,amber,glass,dark,ivory,plus,sin,cos,PI,TAU} from './crossing-kit.mjs';

export const names=['미림여관','연안수리소','다온 문구','우성 사진관','강변시장','생선 · 식료품','한들상회','조은세탁',
  '인쇄 · 제본','가람 약국','푸른의원','청명빌라','저지대 침수 위험','배수장 03','금호맨션','솔섬 103',
  '누리 201','신화 102','도하 105','한울 302','한들 203','송림 305','가온 202','새울 301','청명 수위관측소','자동 수문 · 접근 금지','C M   0 3','출입 금지','소화용수','배수구 · 추락 위험','청명역　1번 출구','해솔호 07','접안 주의','저수로','강변 자재창고','전기실','출항 전 점검'];
export const siding={...K,...FACADE,BRICK:18,LETTER:19,BLINDS:20,PANE:21,WALL:22,SPROUT:23,SHEET:24};
const red=color(K.TIN,[.398,.059,.037]),teal=color(K.IRON,[.032,.257,.203]);
const blue=color(K.TIN,[.056,.149,.242]),beam=color(K.IRON,[.143,.156,.166]);
const coats=[[.381,.311,.238],[.397,.402,.378],[.37,.351,.338],[.488,.442,.349],
  [.442,.399,.345],[.435,.41,.417],[.403,.341,.308],[.436,.425,.353]];
const shades=[slate,blue,teal,red,amber,ivory];
const logos=[red,slate,blue,teal,red,teal];
const bark=color(K.BARK,[.116,.073,.038]),green=color(K.FOLIAGE,[.076,.116,.025]);
export const print=(m,label)=>({paint:[siding.LETTER,...m.slice(1)],uv:[.002,(label+.018)/names.length,.998,(label+.982)/names.length]});
export function watersideModel(small=false){
  const k=builder(),{tube,beam:bar,quad,chunk}=k;
  const r=seeded(41079153),range=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)];
  const box=(m,...args)=>k.box(m,world,...args);
  const berm=24.947;
  const {printFrame,glassPanel,compressor,services,shopDoor}=arcade(k,small,print);
  const {casing}=stock(k,small);
  function mural(T,m,d,y,s,w,h,label){
    const mat=label===undefined?m:[siding.LETTER,...m.slice(1)];
    const rect=label===undefined?null:[.002,(label+.018)/names.length,.998,(label+.982)/names.length];
    quad(mat,T(d,y+h/2,s+w/2),T(d,y+h/2,s-w/2),T(d,y-h/2,s-w/2),T(d,y-h/2,s+w/2),rect);
  }
  function wire(p,q,h,m=char,rad=.016,n=7){
    let last=p;
    for(let j=1;j<=n;j++){
      const t=j/n;
      const at=p.map((x,i)=>x+(q[i]-x)*t);
      at[1]-=h*4*t*(1-t);
      tube(m,last,at,rad,rad,4);last=at;
    }
  }
  // Broken panes are inset behind frames. On the nearest two storeys the
  // remaining glass is triangulated individually and the sills project.
  function glazing(){
    const tint=.28+r()*.945,shown=r()>.218;
    return {m:color(siding.PANE,[.029,.061,.073],tint),shown,
      a:shown?.0:range(.17,.88),b:shown?.0:range(-.5,.5)};
  }
  function window(T,y,s,w,h,salt){
    const {m,shown,a:A,b:B}=glazing(),wide=w>1.1;
    glassPanel(T,y,s,w,h,salt,!shown);
    const u=w*.5,v=h*.5;
    k.box(age,T,.154,y-v,s,.326,.087,w+.152);
    if(wide)k.box(beam,T,.084,y,s,.118,h,.046);
    for(const i of [-1,1])k.box(steel,T,.086,y,s+i*u,.145,h+.069,.063);
    k.box(steel,T,.079,y+v,s,.118,.064,w+.081);
    if(salt%3===0)k.box(beam,T,.074,y+v*.52,s,.091,.043,w);
    if(!shown){
      const a=A*u,b=B*v;
      k.triangle(m,T(.066,y+v,s+u),T(.066,y-b,s+u),T(.066,y+b,s+a));
      k.triangle(m,T(.066,y+v,s+u),T(.066,y+b,s+a),T(.066,y+v,s-.117));
      if(salt%2)k.box(bark,T,.199,y,s,.062,.197,w+.39);
    }else if(salt%5===1){
      mural(T,color(siding.BLINDS,[.235,.22,.19]),.055,y+h*.12,s,w-.023,h*.76);
    }
  }
  function awning(T,i,width){
    const m=logos[i%6];
    printFrame(T,m,i,width);
    k.box(beam,T,.23,3.43,0,.561,.075,width+.092);
    if(i%3===1)return;
    const n=Math.floor(width/.353),dx=width/n;
    for(let j=0;j<n;j++){
      if((i+j*3)%11===2)continue;
      const a=T(.17,2.613,-width*.5+dx*j);
      const b=T(1.341,2.006+r()*.08,-width*.5+dx*j);
      const stain=tone(j%2===1?m:ivory,range(.581,.921));
      quad(stain,a,b,plus(b,[0,0,dx+.01]),plus(a,[0,0,dx+.01]));
      const end=plus(b,[-.028,-.139-r()*.07,.045*r()]);
      quad(stain,b,end,plus(end,[0,0,dx]),plus(b,[0,0,dx]));
    }
    for(const j of [-1,1])bar(steel,T(.031,1.737,j*width*.47),T(1.345,2.038,j*width*.47),.034);
  }
  function aerial(T,y,s,scale){
    const a=T(-1.371,y-.152,s),b=plus(a,[0,3.95*scale,0]);
    tube(age,a,b,.055,.025,6);
    const d=plus(b,[0,-.24,0]);
    bar(beam,plus(d,[-1.24,0,0]),plus(d,[1.77,0,0]),.029);
    for(let j=0;j<6;j++){
      const x=j*.517-1.113,t=.52+.078*j;
      bar(steel,plus(d,[x,0,-t]),plus(d,[x,0,t]),.029);
    }
    for(const j of [-1,1])tube(char,plus(b,[0,-.753,0]),plus(a,[.91,.282,j*1.709]),.013,.013,4);
  }
  function shops(facade,d,s,width,levels,id,j){
    const T=body([d,0,s],0),y0=8.84,floor=3.132,h=y0+3.682+(levels-1)*floor;
    const brick=j%3===1?color(siding.WALL,pick(coats)):color(siding.BRICK,
      pick([[.297,.123,.077],[.213,.098,.055],[.316,.171,.101],[.303,.175,.135]]));
    k.box(brick,T,-4.803,(h+y0)/2,0,9.606,h-y0+.044,width);
    k.box(tone(brush(j),.86),T,-4.812,h+.102,0,10.188,.222,width+.219);
    k.box(dry,T,-.244,h+.405,0,.18,.524,width+.058);
    k.box(tone(brick,.72),T,-5.44,h+1.661,-width*.18,4.86,3.16,3.47);
    k.box(slate,T,-5.451,h+3.321,-width*.18,5.198,.152,3.822);
    if(j%3!==1)aerial(T,h+.327,width*.27,range(.749,1.34));
    // Aerial guy wires terminate on the concrete cap.
    if(j%2){
      const pos=[d-3.145,h+.275,s+width*.313];
      tube(beam,pos,plus(pos,[0,.456,0]),.817,.829,12,true);
      tube(blue,plus(pos,[0,.437,0]),plus(pos,[0,1.783,0]),.848,.856,16,true);
      tube(blue,plus(pos,[0,1.771,0]),plus(pos,[0,2.02,0]),.857,.462,16,true);
      for(const v of [.55,.99,1.462])tube(steel,plus(pos,[0,v,0]),plus(pos,[0,v+.031,0]),.87,.87,16);
    }
    for(const dir of [-1,1]){
      k.box(stone,T,.051,(h+y0)/2,dir*(width*.5-.148),.207,h-y0,.276);
      for(let i=0;i<levels;i++){
        const s0=dir*(width*.5+.006);
        for(let j=0;j<3;j++)k.box(tone(glass,range(.31,1.43)),T,-2.024-j*2.481,y0+1.771+i*floor,s0,1.364,1.509,.025);
      }
    }
    services(T,h,width,id);
    const n=Math.max(2,Math.round((width-.9)/2.7));
    for(let i=1;i<levels;i++){
      const y=y0+1.873+i*floor;
      k.box(stone,T,.097,y-1.419,0,.222,.111,width);
      for(let m=0;m<n;m++){
        const u=(m-(n-1)*.5)*(width-.88)/n;
        const w=(width-.88)*.69/n;
        window(T,y,u,w,1.525,Math.floor(r()*941));
        if(i===1&&j%2===0&&m===0){
          compressor(T,y,u,id);
          wire(T(.281,y-1.116,u+.403),T(.068,y-.331,u+1.095),.513,ivory,.027);
        }
      }
    }
    const frontage=Math.min(5.417,width-.851);
    const R=body([d,8.842,s],0);
    k.box(char,R,.042,1.313,0,.091,2.624,width-.622);
    if(id%4!==2){
      const m=color(siding.BLINDS,[.239,.227,.205]);
      k.box(m,R,.108,1.274,0,.081,2.522,width-.806);
      k.box(age,R,.142,.128,0,.138,.147,width-.768);
      for(const t of [-1,1])k.box(steel,R,.19,1.28,t*(width/2-.446),.24,2.56,.135);
    }
    shopDoor(R,width,id,id%4===2?[glazing(),glazing()]:null);
    awning(R,id,frontage);
    if(j===0||id%2===0){
      const place=s-width*.5+.385;
      const Z=body([d+.919,12.232,place],facade*PI*.5);
      casing(beam,Z,0,0,0,.171,1.016,1.827,.062,.019);
      casing(red,Z,.092,0,0,.046,.935,1.769,.044,.011,2,print(red,id),false);
      for(const h of [11.868,12.617])bar(steel,[d,h,place],[d+1.81,h,place],.048);
    }
  }
  function brush(id){return id%2?steel:stone}
  function district(sign){
    const root=sign<0?QUAY.near:QUAY.far;
    const at=t=>root+sign*t;
    for(let sec=0;sec<5;sec++){
      const t=sec*33,s=at(t+16.5);
      box(tone(stone,.796),berm-41.5,5.098,s,83,7.485,33.);
      box(dry,berm-.357,8.861,s,1.024,.173,32.992);
      box(tone(age,.58),berm+.103,6.728,s,.233,.252,32.991);
      for(let j=0;j<6;j++){
        const v=at(t+1.517+5.5*j),d=berm+.08;
        box(tone(stone,.94),d,5.446,v,.499,6.894,.60);
        box(beam,d-.219,9.482,v,.088,1.109,.086);
        if(j===3&&sec<2){
          const P=d+.29;
          tube(char,[P,5.745,v],[P+.42,5.745,v],.36,.38,12,true);
          tube(tire,[P+.421,5.745,v],[P+.433,5.745,v],.294,.294,12,true);
          for(let g=0;g<4;g++)box(steel,P+.44,5.744,v+(g-1.5)*.116,.044,.528,.024);
        }
      }
      for(const y of [9.536,10.013])box(steel,berm-.138,y,s,.06,.061,33);
      if(sec<2){
        for(let j=0;j<14;j++)box(beam,berm-.107,9.257,at(t+.674+2.291*j),.037,.592,.046);
        for(const dz of [-.29,.29]){
          const s=at(t+8.28)+dz;
          tube(age,[berm+.462,2.472,s],[berm+.462,9.678,s],.035,.035,6);
          for(const h of [3.211,5.193,7.712,8.778])bar(steel,[berm-.01,h,s],[berm+.493,h,s],.053);
        }
        for(let v=0;v<22;v++)bar(steel,[berm+.46,2.53+v*.32,at(t+8.28)-.289],[berm+.46,2.53+v*.32,at(t+8.28)+.289],.049);
      }
      if(sec===0||sec===2)chunk('quay '+sign+' / '+sec);
    }
    chunk('retaining wall '+sign);
    let origin=.777;
    for(let j=0;j<6;j++){
      const width=range(7.431,10.63),s=at(origin+width/2);
      const levels=j===0?(sign<0?2:3):Math.floor(range(2,5));
      shops(-sign,range(17.93,19.76),s,width,levels,sign<0?j:j+6,j);
      origin+=width+range(.491,2.317);
      if(j%2===1)chunk('shop '+sign+' / '+j);
    }
    let from;
    for(let j=0;j<8;j++){
      const s=at(1.24+11.773*j),d=21.19+.26*sin(j*3.91);
      const y=15.9+range(-.672,.713),dz=(r()-.5)*.357;
      tube(stone,[d,8.831,s],[d+.174,y+.23,s+dz],.156,.079,8,true);
      const top=[d+.172,y,s+dz];
      const span=j<3?2.11:1.76;
      for(const h of [-1.52,0])bar(age,plus(top,[-span*.5,h,0]),plus(top,[span*.5,h,0]),.103);
      if(j%3===0){
        tube(steel,plus(top,[.217,-1.599,0]),plus(top,[.217,-.775,0]),.315,.327,8,true);
        tube(beam,plus(top,[.217,-.866,0]),plus(top,[.217,-.802,0]),.358,.358,8);
      }
      for(let m=0;m<5;m++){
        const p=[-.787+.309*m,m<3?.151:-1.36,.0];
        const sp=plus(top,p);
        tube(ivory,plus(sp,[0,-.148,0]),sp,.061,.047,5);
        if(from)wire(plus(from,p),sp,.631+.39*sin(m+j),char,.016+m*.004);
      }
      if(j<3)wire(plus(top,[0,-1.56,0]),[18.432,11.697,s+2.15],1.015,char,.023);
      from=top;
    }
    chunk('powerlines '+sign);
  }
  district(-1);district(1);
  blocks(k,r,box,mural,aerial,small);
  planting(k,box,small,mural,wire);
  bend(k,box,mural,small);
  harbourWall(k,box,mural,wire,small);
  return k.regions;
}

// Full-height apartment slabs, stair cores and balconies frame the station.
// The upper rows still have individual panes when viewed through the scope.
function blocks(k,r,box,mural,aerial,small){
  const {bank,tree}=floodwall(k,small,print);
  const {chunk}=k,tower=apartments(k,r,mural,aerial,siding.WALL,coats,shades);
  // Keep the service road's original footprint, but cut an actual
  // opening through the fill. Looking up from the landing at d=14,
  // a single slab used to block the skylight until the fifth metre.
  const inner=QUAY.axis-QUAY.half,outer=QUAY.axis+QUAY.half;
  const pour=(a,b,x,z,top=8.838)=>box(stone,(a+b)*.5,(1.638+top)*.5,(x+z)*.5,
    b-a,top-1.638,z-x);
  pour(-53.892,9.86,2.229,23.821);
  pour(9.86,17.508,2.229,inner);
  pour(9.86,17.508,outer,23.821);
  pour(9.86,17.508,inner,outer,2.661);
  for(const sign of [-1,1]){
    for(let ring=0;ring<3;ring++){
      const pos=13.01+sign*(62.016+ring*32.418);
      const edge=ring<1?-4:sign>0?11.37:4.28;
      tower(edge,pos,26.43+2*ring,11+Math.floor(r()*11),sign*r()*.192,ring+(sign<0?0:4));
    }
    chunk('flats '+sign);
    for(let i=0;i<3;i++){
      const s=sign*(171.9+120*i)+13;
      const cut=sign<0&&i===0?24.921:sign<0?55+i*16:89+17*sin(i*2.62);
      const landMax=sign<0&&i===0?-16:cut-60;
      box(tone(stone,.693),landMax,4.768,s,120,7.99,120);
      if(sign<0&&i===0)box(stone,3.92,4.74,s-24,41.81,7.87,78);
      for(let j=0;j<3;j++){
        const D=landMax+31.+r()*14;
        tower(D,s+sign*(j-1)*34.6,28-r()*3,6+Math.floor(21*r()),-sign*rangeAngle(j),2*i+j,8.77,true);
      }
      const front=landMax+60;
      if(sign<0)bank(body([front,0,s],0),119.99,1447+i);
      const last=sign<0?[24.947,44,71][i]:[24.947,89,89+17*sin(2.62)][i];
      const turn=s-60*sign,span=front-last;
      if(span>2.91&&!(sign>0&&i===0)){
        bank(body([front-span*.5,0,turn],-sign*PI*.5),span-.02,761+i+sign*7,2);
      }
      if(sign<0)for(let j=0;j<7;j++)
        tree([front-2.98+.88*sin(j*2.54),8.631,s-53+j*17.234],4.62+(j*3+i*11)%5,3179+16*i+j,false);
      chunk('estates '+sign+' / '+i);
    }
  }
  for(let i=0;i<7;i++){
    tower(-27-25*r(),i*30.438-82,24.149,5+Math.floor(r()*12),r()*.412-.206,i+1);
    if(i%2===1)chunk('inner street '+i);
  }
  chunk('high street');
  for(let j=0;j<3;j++){
    for(let i=0;i<7;i++){
      const d=-83-j*81-r()*21,s=i*64.188-184;
      tower(d,s,41.45,9+Math.floor(r()*18),r()-.5,3*j+i,7.79,true);
    }
    chunk('hill district '+j);
  }
  function rangeAngle(j){return j===0?.81:.246+r()*.569}
}
function planting(k,box,small,mural,wire){
  const r=seeded(9041),{tube,crown,chunk}=k;
  const range=(a,b)=>a+r()*(b-a);
  const {tree:canopy}=floodwall(k,small,print);
  function tree(d,y,s,h,near){
    const seed=Math.floor(d*731+s*17554);
    if(y<4||near)rootedTree(k,[d,y<4?3.6305:8.835,s],h,seed,small,y<4);
    canopy([d,y-.126,s],h,seed,near);
  }
  for(const sign of [-1,1]){
    const at=t=>sign<0?QUAY.near-t:QUAY.far+t;
    for(let i=0;i<18;i++){
      const d=range(22.292,23.522),s=at(19.487+i*7.94);
      if(r()<.259)continue;
      tree(d,8.834,s,range(4.687,9.965),i<5);
    }
    for(let i=0;i<65;i++){
      const s=at(range(4.73,82.12)),d=24.02+.81*r(),h=.157+r()*.768;
      const shade=tone(green,.734+r()*.781);
      crown(shade,[d,8.94,s],.64,h,.847,r);
      if(i%2){
        const v=seeded(231823+i+8139*sign),gap=Math.min(Math.abs(Math.abs(s-(sign<0?QUAY.near:QUAY.far))%33-8.28),30);
        const reach=.414+v()**2*2.958;
        const bend=(v()-.5)*.557;
        if(gap>.68){
          for(let j=0;j<5;j++){
            const t=j*.203;
            const radius=(1.-t*.681)*(.226+.231*v());
            const x=25.088+.14*(1.-t)+.103*v();
            crown(tone(shade,.914-.44*t),[x,8.966-t*reach*.658,s+bend*t],radius,.254+.115*reach,radius*1.31,r);
          }
          if(Math.abs(s-13)<51)climber(k,v,s,bend,reach,small);
        }
      }
    }
    chunk('verges '+sign);
  }
  // A small derelict pump dock. Vertical gauge and aged wales reach all
  // the way to flood level, where screw piles disappear into the water.
  const top=3.619;
  box(stone,31.041,top-.381,59.24,12.46,.762,23.661);
  box(tone(stone,.66),32.64,top-.514,80.54,15.586,1.051,19.);
  for(let j=0;j<6;j++){
    const s=48.722+4.197*j;
    for(const d of [28.399,36.28])tube(tone(stone,.73),[d,.26,s],[d,3.13,s],.579,.527,10);
    box(age,37.261,2.594,s,.204,2.173,.319);
    box(tire,37.452,2.735,s,.217,1.642,.381);
    for(const h of [2.251,2.521,3.128,3.445])box(steel,37.582,h,s,.062,.102,.137);
  }
  for(const z of [54.41,64.91]){
    for(const d of [27.36,31.92]){
      tube(age,[d,3.511,z],[d,7.43,z],.126,.127,7);
      box(amber,d,4.579,z,.272,.195,.271);
    }
    box(beam,29.524,7.14,z,5.925,.195,.227);
  }
  pumpHouse(k,box,mural,wire,small);
  const {control}=waterworks(k,small,print);
  for(let i=0;i<9;i++)control(30.478,top,55+i*.983,i,1.33+r()*.825);
  for(let side=0;side<2;side++){
    const sign=side===0?-1:1;
    for(let j=0;j<9;j++){
      const d=25.483+j*1.41,s=sign<0?47.761:70.54;
      box(steel,d,4.134,s,.061,1.137,.076);
    }
  }
  pumpLanding(k,small,print);
  for(let j=0;j<11;j++)tree(range(27.815,38.092),3.631,range(72.22,88.14),range(1.47,6.693),j<3);
  for(let i=0;i<56;i++){
    const s=43.814+r()*45.818,d=(s<47.414?25.03:37.596)+r()*2.027;
    crown(tone(green,range(.359,1.216)),[d,2.019,s],.71+r()*.44,.45+r()*.467,.762,r);
    for(let j=0;j<(small?2:9);j++){
      const p=[d+.558+r(),1.866,s-.213+r()*.959];
      k.triangle(tone(green,range(.738,2.119)),p,plus(p,[.102,0,.127]),plus(p,[.254,r()*.731+.44,.431]));
    }
  }
  chunk('pump landing');
  for(const sign of [-1,1]){
    for(let j=0;j<105;j++){
      const s=13+sign*(149.9+3.873*j);
      const d=sign<0&&j<23?19:sign<0?52+j*.27:83+5*sin(.026*j);
      crown(tone(green,range(.41,1.217)),[d-3.7,8.13,s],6.6,3.342,6.921,r);
    }
    chunk('far bank '+sign);
  }
}

// A shallow, collapsing bank in front of the pumping station. The wet
// retaining steps, landing, steel ladders and vegetation have actual returns.
function bend(k,box,mural,small){
  const {tube,crown,chunk}=k,r=seeded(7980342);
  const edge=i=>[26.35+3.42*i,8.812,121.71-Math.sin(i*.129)*13.6+.51*Math.cos(i*.83)];
  for(let j=0;j<19;j++){
    const [d,h,s]=edge(j);
    box(tone(stone,.754),d,5.231,(s+124.992)/2,3.429,7.157,124.992-s);
    box(tone(dry,.754),d,8.852,s,3.418,.204,.461);
    box(age,d+1.331,5.211,s-.142,.218,7.271,.287);
    for(const x of [-1.481,1.426]){
      box(tone(steel,.661),d+x,9.359,s,.073,1.063,.077);
      for(let f=0;f<4;f++)box(steel,d+x,3.226+f*1.411,s-.293,.208,.137,.227);
    }
    for(const y of [9.362,9.88])box(age,d,y,s,3.409,.053,.053);
    for(let i=0;i<4;i++){
      const x=d-1.17+i*.79,p=s+1.7+r()*4.82;
      const end=[x+(r()-.5)*1.313,11.541+r()*3.32,p+.573];
      tube(bark,[x,8.69,p],end,.13,.071,5);
      for(let n=0;n<4;n++){
        const tip=plus(end,[(r()-.5)*3.372,r()*2.22-1.032,(r()-.5)*3.32]);
        crown(tone(green,.52+1.031*r()),tip,1.952,1.285,1.45,r);
      }
    }
    if(j===9||j===12||j===18)continue;
    for(let i=0;i<7;i++){
      const x=d+(r()-.5)*4.713;
      const q=body([x,2.018,s-.321-r()*3.121],r()*2.,(r()-.5)*.76,r()*.64);
      k.box(tone(stone,.468+r()*.584),q,0,0,0,1.311,.717+r()*.871,1.678);
      if(i%2)crown(tone(green,.511+r()*.859),q(0,.7,0),.912,.712,.836,r);
    }
  }
  const Z=body([60.21,0,104.66],-PI/2);
  const piece=(m,...a)=>k.box(m,Z,...a);
  piece(stone,-1.118,5.347,0,5.416,7.159,13.613);
  for(let j=-1;j<=1;j++){
    piece(dark,1.603,4.793,j*4.312,.176,5.96,3.637);
    for(let i=0;i<13;i++)piece(tone(steel,.517),1.794,2.378+i*.408,j*4.312,.167,.343,3.573);
    for(const sign of [-1,1])piece(age,1.749,5.318,j*4.312+sign*1.867,.518,7.372,.127);
  }
  piece(tone(ivory,.71),-.56,10.891,0,3.517,4.073,14.346);
  piece(slate,-.714,13.143,0,4.441,.459,15.144);
  for(let j=0;j<7;j++)piece(tone(glass,.316+r()),1.217,10.351,(j-3)*1.983,.135,1.862,1.601);
  for(const x of [-6.651,6.651]){
    tube(age,Z(2.101,2,x),Z(2.101,15.394,x),.121,.093,7);
    for(let j=0;j<11;j++)piece(j%2?red:ivory,2.114,2.44+j*.484,x,.282,.482,.335);
  }
  for(const h of [14.428,15.194])piece(beam,2.095,h,0,.111,.117,13.57);
  waterworks(k,small,print).floodPlant(Z);
  chunk('배수장 03');
}

// The individual trailing stems sit in front of the coarse vegetation, so
// light can pass between their tips even when looking along the floodwall.
function climber(k,r,s,bend,reach,small){
  const foliage=color(siding.SPROUT,[.122,.167,.036]),stem=color(K.WOOD,[.063,.072,.019]);
  const length=reach+.607;
  const strands=(small?2:4)+Math.floor(r()*3);
  for(let i=0;i<strands;i++){
    const spread=(r()-.5)*.642,off=r()*.154;
    const count=Math.ceil((.641+r()*.624)*length/(small?.16:.114));
    let a=[24.992,9.126,s+spread*.209];
    for(let j=1;j<=count;j++){
      const t=j/count,dy=t*length*(1.-i/strands*.383);
      const b=[25.364+off+.051*sin(j*.637+i)-.209*t,9.104-dy,
        s+spread+.137*sin(t*8.+i)+bend*t];
      // These millimetre stems are beyond the navigable border. Angle
      // each short ribbon to follow the next leaf instead of 3 closed sides.
      const stemW=.013-.007*t;
      k.quad(stem,plus(a,[-.42*stemW,0,-stemW]),plus(a,[.42*stemW,0,stemW]),
        plus(b,[.42*stemW,0,stemW]),plus(b,[-.42*stemW,0,-stemW]));
      const branch=(j%2?-1:1),angle=branch*(.721+r()*1.242);
      const u=cos(angle),v=sin(angle),h=.022+r()*.13;
      const y=.026+r()*.148,l=(1.-.32*t)*(.12+r()*.156),w=l*(.346+r()*.18);
      const dir=plus(b,[u*l*.55,h*.12,v*l*.55]);
      const end=plus(b,[u*l,-y,v*l]);
      const m=tone(foliage,.641+r()*.799);
      k.quad(m,b,plus(dir,[-v*w,.027,u*w]),end,plus(dir,[v*w,-.028,-u*w]),[0,0,1,1]);
      a=b;
    }
  }
}

// Repaired sheet metal, a snagged rescue ring and paired delivery mains.
// Caps and brackets are separate pieces even in the water reflection.
function pumpHouse(k,box,mural,wire,small){
  const r=seeded(116452),{tube,beam:bar,quad}=k;
  const lid=color(siding.SHEET,[.118,.206,.217]),oxide=color(siding.SHEET,[.178,.096,.053]);
  const orange=color(K.PAINT,[.788,.135,.028]);
  const roof=body([29.633,7.61,59.667],0,.063);
  // Shallow mono-pitch roof. The curled corner and missing third panel
  // expose the actual pair of joists underneath instead of painting holes.
  for(const x of [-2.688,-1.105,1.183,2.681]){
    k.box(age,roof,x,-.177,.0,.088,.146,11.949);
    k.box(steel,roof,x,-.244,.0,.153,.034,11.907);
  }
  for(let j=0;j<13;j++){
    const s=(j-6)*.92;
    const m=tone([8,2,6].includes(j)?oxide:lid,.733+r()*.437);
    const min=j===2?-.94:-3.248,max=j===1?1.76:3.257;
    k.box(m,roof,(max+min)/2,-r()*.024,s,max-min,.067,.924);
    k.box(age,roof,(max+min)/2,.038,s-.436,max-min,.056,.054);
    if(j===1||j===2){
      const x=j===1?max:min,dx=j===1?.549:-.763;
      quad(m,roof(x,.006,s-.457),roof(x,.006,s+.457),
        roof(x+dx,j===1?.394:-.36,s+.45),roof(x+dx*.837,.111,s-.452));
    }
  }
  for(const j of [-1,1]){
    const s=59.66+j*5.245;
    for(const d of [27.36,31.92]){
      bar(age,[d,6.086,s],[d,7.119,s-1.378*j],.078);
      bar(beam,[d,6.381,s],[d+(d>30?-1:1)*.967,7.121,s],.083);
    }
  }
  const sign=body([29.52,6.672,53.965],-PI/2);
  k.box(teal,sign,0,0,0,.137,.796,5.01);
  mural(sign,teal,.081,0,0,4.956,.75,24);
  for(const d of [-1.969,1.969])k.box(age,sign,-.102,.322,d,.096,.847,.065);
  k.box(beam,sign,0,.415,0,.25,.058,5.162);
  const smallSign=body([34.212,4.34,47.673],-PI/2);
  k.box(red,smallSign,0,0,0,.077,.479,2.035);
  mural(smallSign,red,.051,0,0,1.967,.434,27);
  function ring(p,radius,rad,m,kind=0){
    const N=small?12:24;
    for(let j=0;j<N;j++){
      const at=a=>plus(p,[cos(a)*radius,sin(a)*radius,0]);
      const paint=kind===1&&j%(N/4)===0?ivory:m;
      tube(paint,at(j*TAU/N),at((j+1)*TAU/N),rad,rad,6);
    }
  }
  const life=[36.68,4.208,47.619];
  ring(life,.323,.079,orange,1);
  wire(plus(life,[-.28,.201,-.076]),[36.67,4.661,47.762],.171,ivory,.018,5);
  wire(plus(life,[.25,.203,-.084]),[36.67,4.661,47.762],.285,ivory,.017,5);
  const {manifold}=waterworks(k,small,print);
  for(let j=0;j<3;j++)manifold(j);
  for(let i=0;i<4;i++){
    const z=53.771+i*2.15;
    bar(beam,[33.895,3.561,z],[33.895,5.073,z],.073);
    bar(beam,[30.851,5.003,z],[33.996,5.003,z],.107);
    if(i>0)wire([33.881,4.831,z-2.15],[33.881,4.831,z],.31+.27*r(),char,.031);
  }
  const wall=body([25.26,6.172,34.41],0);
  k.box(teal,wall,0,0,0,.172,.733,4.461);
  mural(wall,teal,.107,0,0,4.334,.658,29);
  for(const dx of [-1.635,1.635])k.box(age,wall,-.113,.015,dx,.328,1.049,.074);
  for(let j=0;j<7;j++){
    const z=49.641+3.027*j;
    box(steel,36.641,3.655,z,.482,.077,.438);
    tube(age,[36.644,3.681,z],[36.644,3.944,z],.109,.121,8);
    tube(steel,[36.644,3.923,z],[36.644,3.971,z],.17,.163,9,true);
    if(j<6)wire([36.641,3.833,z],[36.641,3.836,z+3.023],.174+r()*.126,tire,.028);
  }
  for(let j=0;j<5;j++){
    const d=26.26+j*.501,z=49.728+(j%2)*.257;
    tube(j===2?amber:slate,[d,3.621,z],[d,4.349,z],.237,.237,12,true);
    for(const h of [3.682,3.856,4.162,4.331])tube(age,[d,h,z],[d,h+.025,z],.252,.252,12);
  }
  for(const y of [3.855,4.543]){
    tube(age,[24.968,y,32.861],[25.473,y,33.183],.082,.082,8);
    tube(age,[25.473,y,33.183],[25.473,y,53.618],.082,.082,8);
    tube(age,[25.473,y,53.618],[28.128,y,53.88],.083,.083,8);
    for(let j=0;j<7;j++){
      const z=33.761+j*3.121;
      box(steel,25.27,y-.134,z,.684,.065,.082);
      tube(age,[25.473,y,z],[25.473,y,z+.111],.123,.123,8);
    }
  }
  for(let j=0;j<30;j++){
    const d=25.698+r()*10.292,z=48.562+r()*21.442;
    if(z>50&&z<64&&d>27)continue;
    k.box(tone(stone,.342+.554*r()),body([d,3.66,z],r()*TAU,-.174*r(),.21*r()),0,0,0,.28+r()*.396,.203,.157+r()*.617);
  }
}

// The promenade is also seen from below on the return view. Individual
// worn precast panels cover the buried masonry at the back of the station.
function harbourWall(k,box,mural,wire,small){
  const {tube,beam:bar,crown,chunk}=k,r=seeded(637183);
  const {tree,bank}=floodwall(k,small,print);
  const base=33.643,join=2.25,L=(23.8-join)/12;
  for(let j=0;j<12;j++){
    const s=join+(j+.5)*L;
    const shade=tone(stone,.574+.136*r());
    box(shade,base,5.106,s,.112,6.886,L-.012);
    box(age,base+.066,7.96,s,.063,.154,L-.021);
    box(dry,base+.057,8.604,s,.132,.431,L-.021);
    for(const z of [-.669,.681]){
      for(let i=0;i<5;i++){
        const h=2.886+i*1.071;
        tube(tone(age,.628),[base+.054,h,s+z],[base+.071,h,s+z],.032,.032,6,true);
      }
    }
  }
  quayWall(k,small,print);
  for(let j=0;j<3;j++){
    const h=4.948+j*.083;
    wire([base+.169,h,22.811],[base+.169,h-.119,13.046],.62+.289*j,char,.026);
    wire([base+.169,h,8.913],[base+.169,h+.681,2.571],.273+.096*j,char,.025);
  }
  // Green growth hangs across the returns where the sideways ladders meet
  // the main wall. The projection into the river stays within the kerb.
  for(const z of [22.811,13.046,8.913,2.571]){
    const y=z===2.571?5.728:4.987;
    box(age,base+.119,y,z,.14,.636,.119);
    box(steel,base+.188,y,z,.037,.271,.163);
  }
  for(const s of [2.5,3.391,4.013,22.532,23.34]){
    climberAt(s);
  }
  function climberAt(s){
    const tip=7.962+r()*.438;
    const height=1.221+1.93*r();
    for(let i=0;i<7;i++){
      const t=i*.138;
      crown(tone(green,1.093-.573*t),[33.774,tip-t*height,s+sin(i)*.107],.238,.468,.56-.419*t,r);
    }
  }
  for(const offset of [2.181,23.836]){
    for(let j=0;j<4;j++){
      const d=25.847+2.206*j;
      box(tone(dry,.693),d,5.224,offset,2.191,6.77,.085);
      box(tone(steel,.472),d+.893,5.263,offset,.173,6.723,.186);
      box(age,d,7.836,offset,2.202,.163,.169);
    }
  }
  chunk('청명역 외벽');
  // Sheet pile anchors and disused sheds continue around the bend.
  const limit=small?2:3;
  for(let q=0;q<limit;q++){
    const d=89+17*sin(q*2.62),start=124.9+q*120;
    const wall=body([d,0,start],0);
    for(let j=0;j<20;j++){
      const s=start+3+j*6,x=d+.17;
      box(tone(stone,.574+.183*r()),x,4.938,s,.363,7.561,5.978);
      box(dry,x+.018,8.771,s,.761,.266,5.989);
      box(beam,x+.031,9.473,s,.076,1.169,.096);
      for(const h of [9.456,9.994])box(age,x,h,s,.054,.059,6.013);
      box(age,x+.225,5.226,s+2.477,.239,7.247,.171);
      if(j%3===1){
        tube(steel,[x+.387,1.41,s],[x+.387,10.397,s],.116,.098,6);
        for(let i=0;i<5;i++)bar(steel,[x,2.071+1.47*i,s],[x+.553,2.071+1.47*i,s],.115);
        for(let i=0;i<8;i++)box(i%2?red:ivory,x+.52,2.192+i*.479,s,.174,.477,.362);
      }
      for(let i=0;i<5;i++){
        if(r()<.138)continue;
        const by=s-3+r()*6.3;
        const rock=body([d+.921+1.292*r(),2.039,by],TAU*r(),.27*r(),.49*r());
        k.box(tone(stone,.413+r()*.39),rock,0,0,0,2.261*r()+.428,.542+1.26*r(),1.371+r()*2.89);
        if(r()>.724)crown(tone(green,.591+.833*r()),rock(0,.724,0),1.761,1.52,.744,r);
      }
      if(j%4===2||j===0){
        tree([d-2.82,8.638,s-1.71],5.743+3.881*r(),q*123+j*1111+236,q===0);
      }
    }
    bank(body([d+.342,0,start+60],0),119.927,q*17+711,1);
    for(let j=0;j<3;j++){
      const s=11.462+j*36.179;
      const h=4.2+1.179*r(),w=12.43+7.24*r();
      const coat=[blue,slate,red][(q+j)%3];
      k.box(tone(stone,.76),wall,-9.149,8.811+h*.5,s,9.893,h,w);
      k.box(coat,wall,-9.136,8.885+h,s,10.71,.363,w+1.324);
      k.box(color(siding.BLINDS,[.126,.146,.151]),wall,-4.141,10.317,s-2.089,.16,3.072,4.392);
      for(let i=0;i<3;i++){
        k.box(tone(glass,.461+.832*r()),wall,-4.183,10.862,s+1.229+i*2.13,.153,1.561,1.661);
      }
      k.box(coat,wall,-4.114,8.26+h,s,.239,.865,w-.722);
      if(j===1)mural(wall,coat,-3.97,8.26+h,s,6.404,.78,34);
      if(j===2)mural(wall,coat,-3.97,8.26+h,s,4.147,.743,35);
    }
    chunk('강변 창고 '+q);
  }
}
