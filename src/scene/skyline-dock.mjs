import {transformer} from './skyline-cargo.mjs';
import {PIER,gangway} from './pier-plan.mjs';
import {seeded} from './kit.mjs';
import {SURF,add,dark,frame,lerp} from './skyline-mesh.mjs';

const rust=0x794d33,iron=0x524237,tar=0x363530,cream=0xb8ad92;
const {METAL,FORT,ENAMEL}=SURF;
const tau=Math.PI*2;

// Folded and chipped riprap. The lower ring is bedded below the tide line.
export function riprap(g,f,r,x,z,h,tone){
  const n=6,angle=r()*tau,aspect=.46+.54*r();
  const crown=f(x+(.31-r())*.34*h,1.89+h*.764,z+(.5-r())*.24*h);
  const ring=Array.from({length:n},(_,i)=>{
    const a=angle+tau*(i+.32*r())/n;
    const dx=Math.sin(a)*h*(.79+.31*r()),dz=Math.cos(a)*h*aspect;
    const t=.23+.691*r();
    return [f(x+dx,1.52,z+dz),f(x+dx*t,1.72+h*(.32+.4*r()),z+dz*t)];
  });
  for(let k=0;k<n;k++){
    const [a,b]=ring[k],[c,d]=ring[(k+1)%n];
    const col=dark(tone,.78+.33*r());
    g.tri(crown,b,d,col,FORT);
    g.tri(a,c,b,col,FORT);
    g.tri(b,c,d,col,FORT);
  }
}

function wire(g,a,b,sag,thickness=.047){
  let p=a;
  for(let j=1;j<=7;j++){
    const t=j/7,next=lerp(a,b,t);
    next[1]-=4*t*(1-t)*sag;
    g.tube(p,next,thickness,0x322a21,METAL,3);
    p=next;
  }
}

// Split flanges and the dark, inset mouth of a concrete outfall. Model
// the thickness of the pipe and the bars across it to retain parallax.
function outlet(g,f,x,h,r){
  const n=14,y=Math.min(h-1.16,2.53),z=1.07+r()*.37;
  const at=(i,r,d)=>f(x+r*Math.cos(tau*i/n),y+r*Math.sin(tau*i/n),d);
  const collar=0x918675;
  const lip=Array.from({length:n},(_,i)=>[at(i,1.21,z),at(i,.923,z),at(i,1.21,-.15),at(i,.923,.15)]);
  for(let i=0;i<n;i++){
    const [a,b,c,d]=lip[i],[e,k,l,m]=lip[(i+1)%n];
    g.quad(a,e,k,b,collar,FORT);
    g.quad(c,l,e,a,0x766e5a,FORT);
    g.quad(d,b,k,m,0x39362d,FORT);
    g.tri(d,m,f(x,y,.15),0x171615,FORT);
  }
  for(let j=-2;j<=2;j++){
    const a=.274*j,b=Math.sqrt(.931*.931-a*a);
    if(r()<.24)continue;
    g.tube(f(x+a,y+b,z-.23),f(x+a+.17*r(),y-b,z-.24+.24*r()),.051,rust,METAL,4);
  }
}

function ladder(g,f,x,h){
  const top=h+.74;
  for(const dir of [-1,1]){
    const s=x+dir*.426;
    g.tube(f(s,1.42,1.014),f(s,top,1.014),.074,cream,METAL,5);
    g.tube(f(s,top,1.014),f(s,top,-.166),.074,cream,METAL,5);
    g.tube(f(s,top,-.166),f(s,h-.17,-.166),.074,cream,METAL,5);
    for(let a=2.62;a<h;a+=1.74)g.tube(f(s,a,1.014),f(s,a,-.11),.058,rust,METAL,4);
  }
  for(let j=h+.19;j>1.83;j-=.362)
    g.tube(f(x-.46,j,1.014),f(x+.46,j,1.014),.047,cream,METAL,5);
}

export function floodworks(g,f,h,length,i,small){
  const r=seeded(i*237+21838);
  if(h<3.6)return;
  if(i%3===0){
    for(let k=0;k<2;k++)outlet(g,f,(k-1)*length*.25,h,r);
    const x=length*.25;
    // Flood gauge, alternating strips set into a white enamel backing.
    g.box(f,x,h*.5,.13,.64,h+.33,.229,cream,METAL);
    for(let j=2;j<h;j+=.53)
      g.box(f,x-.067,j,.286,.453,.243,.113,0xa53f29,METAL);
  }
  if(i%3!==1)ladder(g,f,length*.423-.3,h);
  if(small||r()>.76)return;
  const bend=i%5===1||i%3===2;
  const coat=i%4===3?cream:0x686659;
  const points=[];
  for(let j=0;j<=9;j++){
    const x=(j/9-.5)*(length-.495),loss=bend?Math.max(0,1-Math.abs(6-j)*.49):0;
    const a=f(x,h+.22,-.81),b=f(x+.27*loss,h+1.457-1.57*loss,-.81+1.28*loss);
    points.push([a,b]);
    g.tube(a,b,.063,coat,METAL,4);
    if(!j||bend&&j===6)continue;
    const [c,d]=points[j-1];
    for(const t of [.74,1])g.tube(lerp(a,b,t),lerp(c,d,t),.056,coat,METAL,4);
  }
}

// A small river-bus landing on piles. Keep the gap below the deck open,
// including in reflection. Wind has peeled the roof at the ticket end.
export function landing(g,plants,small){
  const {s,d}=PIER,f=frame(s,d,-PIER.tilt),r=seeded(4867);
  g.choose(s,d);
  const box=(...params)=>g.box(f,...params);
  const strut=(a,b,size,col=iron)=>g.tube(f(...a),f(...b),size,col,METAL,5);
  for(let i=0;i<=7;i++){
    const x=(i-3.5)*4.41;
    box(x,3.72,-.086,.64,.58,9.867,0x867962,FORT);
    for(const z of [-3.91,3.91]){
      const y=i%3===1&&z>0&&Math.abs(x)>14?5.72:3.93;
      g.tube(f(x,.63,z),f(x,y,z),.445,0x605648,METAL,small?9:16,.35,true);
      if(i<7)strut([x,1.4,z],[x+4.41,3.71,z],.129,rust);
      if(z>0&&i%3!==1&&Math.abs(x)>14)g.tube(f(x,3.6,z),f(x,7.72,z),.115,cream,METAL,small?7:14);
    }
  }
  for(const z of [-4.1,3.96])box(0,3.64,z,33.6,.73,.76,iron,METAL);
  box(0,4.07,0,33.42,.4,9.79,0xa5967a,FORT);
  box(0,5.953,-3.44,32.73,3.443,1.24,0x7b806d,SURF.MALL,13,1,141);
  // A genuine booth with an open ticket window, back, sides and sill.
  box(-11.03,5.93,-2.45,6.53,3.43,.212,0x48534e);
  for(const side of [-1,1])box(-11.03+side*3.182,5.93,-.27,.166,3.44,4.62,0x718481);
  box(-11.03,7.416,1.924,6.364,.494,.232,0x788583);
  box(-11.03,4.746,2.051,6.63,.987,.415,0x495f56);
  for(let i=0;i<=8;i++){
    const x=(i-4)*4.13;
    box(x,6.024,-2.83,.311,3.94,.37,iron,METAL);
    strut([x,6.91,-2.83],[x,7.71,-.16],.132,cream);
    strut([x,7.69,-5.1],[x,7.88,5.34],.126,iron);
    if(i<1||i>7)strut([x,4.31,3.91],[x,7.89,3.91],.144,cream);
  }
  box(-2.34,7.87,0,29.67,.421,10.93,0x435858,METAL);
  box(-2.34,8,5.38,29.92,.666,.439,0x556966,METAL);
  box(-4.81,8.29,5.79,14.24,2.09,.353,0x375357,ENAMEL,1,1,11,0);
  for(let i=0;i<4;i++){
    const x=12.56+i*1.04;
    const base=8.12-1.077*(i/3)**2;
    const fall=i===3?2.47:1.174*i/3;
    const sheet=(u,y,z)=>f(x+u,base+y-fall*(.5+z*.09),z);
    g.box(sheet,.5,0,0,.977,.147,10.3,i===3?rust:0x475656,METAL);
    if(!small)for(const u of [.102,.811])
      g.tube(sheet(u,.08,-5.11),sheet(u,.08,5.11),.072,iron,METAL,4);
  }
  // The gangway's submerged kick plates belong to the chart as well as
  // the image. The open channels, hinged deck and pipework live above.
  const t=gangway,c=Math.cos(t.pitch),sn=Math.sin(t.pitch);
  const tram=(x,h,z)=>f(t.x+x,t.y+c*h-sn*z,t.z+c*z+sn*h);
  for(const dir of [-1,1])g.box(tram,dir*.974,-.213,5.041,.874,.036,10.082,0x635944,METAL);
  // The equipment's world-space LOD also contributes the lashings,
  // piles and tyres to the navigation chart in launchScene().
  weeds(g,f,small);
}

// The closed end of the landing is within arm's reach. Make individual
// leaves with petioles, arching seed heads and blades growing through the
// slipped timbers. Everything shares the quay material and sector.
function weeds(g,f,small){
  const r=seeded(188919),sin=Math.sin,cos=Math.cos;
  // Two faces, each with its own geometric normal, are needed because
  // the player can see both sides of a leaf from the boat or mirror.
  function leaf(origin,tip,theta,width,color,reed=0){
    const twist=r()-.5,arch=(reed?.249:.087)+.052*r(),edges=[];
    const span=Math.hypot(...tip.map((x,i)=>x-origin[i]));
    const n=small?3:reed?4:3;
    for(let j=0;j<=n;j++){
      const t=j/n;
      const p=lerp(origin,tip,reed?t*(.49+.51*t):t);
      p[1]=origin[1]+(tip[1]-origin[1])*t+4*arch*t*(1.-t)*span;
      const a=theta+twist*t*1.41;
      const w=width*(reed?.72-.53*t:.397+.603*sin(t*Math.PI));
      const edge=d=>f(p[0]+d*w*sin(a),p[1]+d*w*twist*(.49+t),p[2]-d*w*cos(a));
      edges.push([edge(-1),edge(1)]);
    }
    g.blade(edges,color,reed);
  }
  function stem(a,b,radius,tone){
    g.tube(f(...a),f(...b),radius,tone,SURF.BARK,4,radius*.69);
  }
  // Cracks in the substrate collect silt and seeds. Keep wet roots on
  // the actual board or slab joints, not in the centre of clean timber.
  const soil=seeded(352284),pitch=(4.892-2.44)/13;
  function root(x,z){
    const oak=z>2.419;
    if(oak)z=2.44+pitch*Math.max(1,Math.round((z-2.44)/pitch))-.0022;
    else{
      const u=.191+1.751*Math.round((x-.191)/1.751);
      const v=.472+1.32*Math.round((z-.472)/1.32);
      if(Math.abs(x-u)<Math.abs(z-v)*.82)x=u+(soil()-.5)*.043;
      else z=v+(soil()-.5)*.044;
    }
    const level=oak?4.291:4.27;
    const base=f(x,level+.022+.034*soil(),z);
    const a=.138+.157*soil(),b=.058+.042*soil(),tone=soil()>.43?0x4e4625:0x605335;
    const count=small?4:6;
    const ring=Array.from({length:count},(_,i)=>{
      const t=tau*(i+soil()*.36)/count;
      return f(x+a*sin(t)*(.672+.637*soil()),level-.004-.006*soil(),z+b*cos(t)*(.59+.838*soil()));
    });
    for(let i=0;i<count;i++)g.tri(base,ring[i],ring[(i+1)%count],dark(tone,.86+soil()*.32),SURF.BARK);
    return [x,z];
  }
  const count=small?27:51;
  for(let i=0;i<count;i++){
    const [x,z]=root(10.86+3.842*r(),-2.264+r()*5.513);
    const height=.42+r()**1.5*1.497+(i%9===1?.68:0);
    const tone=i%8===4?0x968041:i%3===1?0x697835:0x546729;
    const start=[x,4.241,z],end=[x+(r()-.5)*height*.71,4.25+height,z+(r()-.5)*.627];
    const mid=lerp(start,end,.418);mid[0]+=r()*.223-.1;
    stem(start,mid,.011,0x414128);stem(mid,end,.0073,0x50552a);
    let theta=tau*r();
    const levels=small?6:10;
    for(let j=0;j<levels;j++){
      const t=(j+.31+r()*.67)/levels;
      theta+=2.399+.543*r();
      const from=t<.418?lerp(start,mid,t/.418):lerp(mid,end,(t-.418)/.582);
      const len=(.179+r()*.261)*(1.12-t*.47),lift=len*(t-.39+.41*r());
      const to=[from[0]+cos(theta)*len,from[1]+lift,from[2]+sin(theta)*len];
      leaf(from,to,theta,len*(.157+.186*r()),dark(tone,.62+.52*t+.22*r()));
    }
  }
  for(let j=0;j<(small?19:42);j++){
    const [x,z]=root(10.77+r()*3.47,-2.22+r()*6.63);
    const o=[x,4.258,z],height=.24+r()*.78;
    for(let k=0;k<(small?6:11);k++){
      const a=r()*tau,len=height*(.47+r()*.64),reach=len*(.29+.71*r());
      const v=[x+cos(a)*reach,4.267+len,z+sin(a)*reach];
      const color=r()<.345?0xa7843d:0x778632;
      leaf(o,v,a,.013+r()*.021,dark(color,.71+r()*.52),1);
    }
    if(j%2)continue;
    const top=[x+r()*.34,4.391+height*1.28,z+r()*.21];
    stem(o,top,.01,0x887041);
    const end=[top[0]+.023,top[1]+.036,top[2]-.015];
    g.tube(f(...lerp(o,top,.81)),f(...top),.014,0xaf7e39,SURF.BARK,4,.019);
    g.tube(f(...top),f(...end),.019,0xd0ab61,SURF.BARK,4,.002);
  }
}

export function utilityRow(g,plants,small){
  const r=seeded(7824925);
  let last=null;
  for(let j=-11;j<13;j++){
    const s=j*25-8,d=302+4.75*Math.sin(j*.48),h=12.41+1.387*r();
    if(j===1){last=null;continue}
    g.choose(s,d);
    const f=frame(s,d,.129*Math.sin(j*.61));
    const lean=j===-4||j===5?2.614:.24*r();
    const head=f(lean,h,0);
    g.tube(f(0,1.44,0),head,.246,0x8a8070,FORT,6,.159,true);
    g.box(f,lean,h-.337,0,.233,.247,3.36,tar,METAL);
    transformer(g,f,j,lean,h,head,small);
    const cable=[];
    for(const u of [-1.425,0,1.425]){
      const end=add(head,[0,.18,u]);
      g.tube(add(head,[0,-.404,u]),end,.125,0xb6afa1,METAL,5);
      if(last&&j!==1&&j!==2&&j!==-5&&j!==8&&!small)
        wire(g,last[cable.length],end,1.442+(j===5?6:.57)*r()+.12*u);
      cable.push(end);
    }
    last=cable;
    // Omit the actual bridge corridor.
    if(j===0)continue;
    const l=3+j%4;
    for(let i=0;i<l;i++){
      const y=3.2+r(),x=(r()-.5)*23;
      plants.leaves(f(x,y,-5-r()*8),2.21+r()*3.4,.97+r()*2.63,2.18,0x485228);
    }
    if(small||j%2)continue;
    g.box(f,0,3.85,5.31,23.71,.352,.243,0x787668,METAL);
    for(let i=-3;i<=3;i++)g.box(f,i*3.73,3.41,5.1,.164,1.261,.213,0x686254,METAL);
  }
}
