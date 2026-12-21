// Vegetation follows the old road joints, scour lines and stone bars.
// Tapered stems and folded leaves silhouette against both sky and water.
import {seeded} from './kit.mjs';
import {K,TAU,sin,cos,plus,lerp,minus,body,color,tone,age} from './crossing-kit.mjs';
import {deck,slip,overhang,direction} from './crossing-road.mjs';

const bark=color(K.BARK,[.163,.119,.069]);
const timber=color(K.WOOD,[.253,.151,.072]);
const ivy=color(K.PLANT,[.122,.202,.034]);
const blade=color(K.PLANT,[.152,.196,.049]);
const ochre=color(K.PLANT,[.291,.171,.048]);
const green=color(K.FOLIAGE,[.098,.173,.032]);
const poplar=color(K.FOLIAGE,[.137,.214,.052]);
const moss=color(K.FOLIAGE,[.077,.119,.031]);
const granite=color(K.QUARRY,[.317,.272,.218]);
const soil=color(K.QUARRY,[.133,.113,.056]);

function sprout(k,r,o,len,a,span,m){
  const c=cos(a),s=sin(a);
  const t=plus(o,[len*c,len*(.141-.61*r()),len*s]);
  const width=len*span;
  const h=lerp(o,t,.433);
  h[1]+=len*.192;
  const left=plus(h,[width*s,-.081*len,-width*c]),right=plus(h,[-width*s,-.127*len,width*c]);
  k.triangle(m,o,left,t);k.triangle(tone(m,.768),o,t,right);
}
function thicket(k,r,o,radius,detail=false,shade=1){
  const m=tone(r()>.38?green:moss,shade*(.84+.34*r()));
  k.crown(m,o,radius,radius*(.6+.411*r()),.956*radius,r);
  for(let j=0;j<4;j++){
    const a=TAU*j/4+r(),w=radius*(.382+.312*r()),u=radius*.691;
    const p=plus(o,[u*cos(a),(.54*r()-.06)*radius,u*sin(a)]);
    k.crown(tone(m,.87+.376*r()),p,w,.86*w,w*.914,r);
    if(detail){
      for(let i=0;i<6;i++){
        const tip=plus(p,[(r()-.5)*w,r()*w*.572,(r()-.5)*w]);
        sprout(k,r,tip,.063+.127*r(),a+(r()-.5)*2.94,.261,tone(ivy,.72+r()*.63));
      }
    }
  }
}
function deciduous(k,r,o,h,bent,m=poplar){
  const {tube,crown}=k;
  const trunk=tone(bark,.759+.29*r());
  const section=(t,a,stride)=>plus(o,[bent[0]*h*t*t+cos(a)*h*stride,t*h,bent[1]*h*t*t+sin(a)*h*stride]);
  let p=o;
  const knots=[p];
  for(let j=1;j<=6;j++){
    const t=j/7,next=section(t,1.82*j,.018*r());
    tube(trunk,p,next,h*(.033-.031*(j-1)/7),h*(.033-.031*t),7);
    knots.push(next);p=next;
  }
  for(let j=0;j<10;j++){
    const a=j*2.417+r()*.475,t=Math.max(1,Math.floor(1+j*.466));
    const u=knots[t],span=.398-.231*(t/5);
    const height=Math.min(.941,t/7+.224+.165*r());
    const mid=section(t/7+.118,a,.11+r()*.032);
    const b=section(height,a+.337*r(),span);
    tube(trunk,u,mid,h*(.018-.0018*t),.009*h,5);
    tube(trunk,mid,b,.009*h,.0031*h,4);
    const w=h*(.111+.039*r());
    const stain=tone(m,.668+.339*height+.236*r());
    crown(stain,b,1.223*w,w*.92,1.294*w,r);
    for(let i=0;i<3;i++){
      const ang=a+(i-1)*1.307+r()*.207;
      const tip=plus(b,[w*cos(ang),w*(.879*r()-.327),w*sin(ang)]);
      tube(trunk,lerp(mid,b,.631),tip,.0046*h,.0019*h,4);
      crown(tone(stain,.821+.366*r()),tip,w*.886,w*(.607+.412*r()),w*.919,r);
    }
    for(let i=0;i<5;i++){
      const ang=a+1.224*i;
      const v=plus(b,[w*.746*cos(ang),w*.893,w*.746*sin(ang)]);
      sprout(k,r,v,.18+r()*.244,ang,.281,tone(ivy,.898+.538*r()));
    }
  }
}
function creeper(k,r,T,d,z,length,detail){
  const color=tone(ivy,.677+.414*r());
  const shade=tone(bark,.491+.311*r());
  const h=1.029;
  const top=T(d,h+.043,z-.137);
  const near=T(d+.01,h,z+.133);
  k.string(shade,[T(d-.079,.418,z-.192),top,near],.022);
  for(let stem=0;stem<3;stem++){
    const l=length*(.69+.567*r()),phase=r()*TAU,n=Math.ceil(l/.284);
    let p=near;
    for(let i=1;i<=n;i++){
      const t=i/n;
      const x=d+.264*sin(3.823*t+phase)+.452*(stem-1)*t;
      const b=T(x,h-l*t,z+.221+.089*cos(t*5.42+phase));
      k.tube(shade,p,b,.018-.01*t,.017-.009*t,3);
      for(let j=0;j<(detail?5:3);j++){
        const u=r(),origin=lerp(p,b,u);
        const a=phase+j*2.399+TAU*r();
        const w=(.128+.143*r())*(1.-.443*t);
        sprout(k,r,origin,w,a,.312,tone(color,.67+.793*r()));
      }
      if(i%2===0&&stem===1&&t<.74){
        const w=(.21+.193*r())*(1.-.293*t);
        k.crown(tone(moss,.851+r()*.426),b,w,w*1.292,w*.643,r);
      }
      p=b;
    }
  }
}

function crackBed(k,r,p,size,count,lean=0){
  for(let j=0;j<count;j++){
    const u=r()*TAU,l=size*(.088+.293*r());
    const q=plus(p,[size*.692*cos(u)*r(),.17*l,size*.578*sin(u)*r()]);
    const local=body(q,u,.49*r()+lean,.63*r()-.348);
    k.box(tone(r()>.493?soil:granite,.487+.478*r()),local,0,0,0,l,.536*l,.856*l);
  }
}
function reedPatch(k,r,root,w,h,count,density=1){
  for(let j=0;j<count;j++){
    const p=plus(root,[w*(r()-.5),-.09,w*.761*(r()-.5)]);
    const height=h*(.521+.883*r());
    const m=tone(r()>.711?ochre:blade,.632+.64*r());
    for(let i=0;i<Math.round(6*density);i++){
      const a=TAU*r(),len=height*(.531+.438*r()),bend=.127+.439*r();
      const width=.011+.023*r();
      const left=[width*sin(a),0,-width*cos(a)];
      const knee=plus(p,[cos(a)*len*bend*.293,.509*len,sin(a)*len*bend*.293]);
      const tip=plus(p,[cos(a)*len*bend,len*(1.054-.718*bend),sin(a)*len*bend]);
      const leaf=tone(m,.474+r()*.649);
      const a0=plus(p,[-.791*left[0],0,-.791*left[2]]),a1=plus(p,[.798*left[0],0,.798*left[2]]);
      const b0=minus(knee,left),b1=plus(knee,left);
      // A planted blade is wide at the stem and narrows up to the tip.
      // Keep its edges on the same arc even when running the compact preset.
      if(k.blade)k.blade(leaf,a0,a1,b0,b1,tip);
      else{
        k.quad(leaf,a0,a1,b1,b0);
        k.triangle(tone(leaf,1.209),b0,b1,tip);
      }
    }
    if(j%6===2){
      const end=plus(p,[.076,height,.084]);
      k.tube(ochre,p,end,.013,.009,3);
      k.tube(tone(ochre,1.314),end,plus(end,[.026,.183,.039]),.038,.021,4);
    }
  }
}
function bank(k,r,x,s,w,l,h){
  const n=21,points=[];
  const material=tone(soil,.67);
  for(let i=0;i<n;i++){
    const t=TAU*i/n,scale=.726+.477*r();
    const dx=w*cos(t)*scale,dz=l*sin(t)*scale;
    points.push([[x+dx,1.719,s+dz],[x+dx*.677,h- .081+.34*r(),s+dz*.677],[x+dx*.31,h+.123+.171*r(),s+dz*.31]]);
  }
  for(let i=0;i<n;i++){
    const a=points[i],b=points[(i+1)%n];
    k.strip(material,a,b);
    k.triangle(tone(material,.84+.316*r()),a[2],b[2],[x,h+.274,s]);
    const slab=tone(granite,.361+.613*r());
    for(let j=0;j<3;j++){
      const anchor=lerp(a[0],a[1],.294+.582*r());
      const position=plus(anchor,[r()-.549,-.172,r()-.511]);
      const t=body(position,.103+TAU*i/n,r()*.88-.293,r()*.485-.18);
      const span=.619+1.234*r();
      const dy=.411+r()*.666,dz=.467+span*.526;
      const top=[],bottom=[];
      for(let i=0;i<5;i++){
        const angle=i*TAU/5,scale=.461+.119*sin(i*5.74+x+j+s);
        const u=span*scale*cos(angle),v=dz*scale*sin(angle);
        top.push(t(u*.716,dy*(.476+.209*cos(i*4.59+x)),v*.781));
        bottom.push(t(u,-dy*.736,v));
      }
      k.strip(slab,bottom,top,true);
      for(let i=1;i<=3;i++)k.triangle(tone(slab,1.211),top[0],top[i],top[i+1]);
    }
  }
}
function knottedPier(k,d,r,isTall=false,small=false){
  const q=deck(d,-14,0),F=body(q,direction(d));
  const a=isTall?9.71:7.429;
  const h=2.837;
  for(const side of [1,-1]){
    const s=side*a;
    crackBed(k,r,F(0,h,s),1.806,13);
    for(let j=0;j<3;j++){
      thicket(k,r,F((j-1)*1.224,3.079,s+.281*side),.479+.224*r(),!small,.707);
    }
    reedPatch(k,r,F(-1.082,2.777,s+.247),2.614,.761,9,small?.549:1);
  }
  for(const s of [1.04,-1.74]){
    const x=isTall?-4.204:-2.886;
    thicket(k,r,F(x,2.985,s),.496+.463*r(),!small,.572);
  }
}
export function crossingGrowth(k,compact){
  // Consume the exact same seed sequence in both presets. Folded leaves
  // and reeds are triangle pairs. Halve those pairs on compact devices
  // without moving any branches, saplings or stones between presets.
  if(compact){
    const emit=k.triangle;
    let count=0;
    const {quad}=k;
    k={...k,triangle(m,a,b,c){if(m[0]!==K.PLANT||!(count++&2))emit(m,a,b,c)},
      blade(m,a,b,c,d,end){
        count+=2;
        if((count-2)&2)return;
        quad(m,a,b,d,c);emit(tone(m,1.209),c,d,end);
      }
    };
  }
  const r=seeded(872814);
  const ramps=[[deck,32.67,3.4],[deck,34.213,4.256],[deck,35.918,2.048],
    [deck,43.273,2.56],[deck,46.831,5.317],[deck,47.417,3.315],[deck,49.681,2.213],
    [deck,57.517,4.884]];
  for(const [T,d,h] of ramps){
    creeper(k,r,T,d,8.068,h,true);
    thicket(k,r,T(d,1.061,7.924),.441+.393*r(),true,.912);
  }
  for(const [d,z,height] of [[29.067,-2.101,7.692],[33.184,2.871,5.544],[45.829,6.692,3.573]]){
    const p=deck(d,.027,z);
    // Keep the split paving inside the crash barrier, including on bends.
    crackBed(k,r,p,Math.min(2.569,7.71-Math.abs(z)),18);
    deciduous(k,r,p,height,[-.042,.021]);
    thicket(k,r,plus(p,[.12,.429,.036]),1.043,false,.898);
  }
  // The support pads collect silt and roots where the runoff slows down.
  knottedPier(k,43,r,false,false);
  knottedPier(k,58.85,r,false,false);
  const abutment=body(deck(29.684,0,0),direction(29.684));
  for(const z of [-6.76,-2.886,1.412,5.881]){
    thicket(k,r,abutment(1.653,-10.106,z),.497+.184*r(),true,.632);
    reedPatch(k,r,abutment(2.361,-11.955,z),1.831,1.36,9,1);
  }
  k.chunk('Outfall • river weeds and hanging creepers');

  for(const [T,d,h,z] of [[slip,61.681,3.922,8.086],[overhang,121.233,4.581,8.068],
    [overhang,122.471,2.194,8.068],[deck,142.327,6.047,8.068],[deck,164.856,3.412,8.104]]){
    creeper(k,r,T,d,z,h,false);
    thicket(k,r,T(d,.992,z-.204),.574+.566*r(),false,.886);
  }
  for(const [T,d,z,h] of [[slip,69.217,5.921,1.634],[slip,86.332,6.591,2.919],
    [overhang,114.581,-7.279,1.418],[overhang,114.729,7.393,2.138],
    [overhang,125.838,.287,1.49],[deck,142.27,6.951,2.289],
    [deck,189.451,6.384,3.739],[deck,219.473,7.401,5.392],[deck,262.24,-6.481,4.669]]){
    const p=T(d,.059,z);
    crackBed(k,r,p,Math.min(1.281,7.858-Math.abs(z)),10);
    if(h>2.4)deciduous(k,r,p,h,[.019,.139],green);
    thicket(k,r,plus(p,[0,h*.196,0]),Math.min(.981,h*.373),false,.853);
    thicket(k,r,plus(p,[.573,h*.102,.191]),.717,false,.72);
  }
  for(const [d,s] of [[112.14,1.024],[113.916,5.961],[116.31,7.054],[122.848,-6.662],[128.74,-1.33]]){
    reedPatch(k,r,overhang(d,.038,s),1.671,.638,10,1);
  }
  knottedPier(k,98,r,false,true);
  knottedPier(k,147,r,true,true);
  k.chunk('Bridge colonisation • saplings on the broken lane');

  // The bow was pushed against the stony end of the shoal while the stern
  // sank into silt. Its higher bank remains visible beyond the upper deck.
  bank(k,r,120.786,60.632,8.742,13.773,2.541);
  bank(k,r,114.357,68.571,6.87,7.179,2.429);
  for(const [d,s,h,bend] of [[120.76,67.196,10.43,[.039,.109]],[116.97,66.81,6.79,[-.093,.058]],
    [121.683,58.821,5.773,[.126,-.064]],[121.75,53.353,4.28,[.116,-.091]]]){
    deciduous(k,r,[d,2.678,s],h,bend,poplar);
  }
  for(let i=0;i<17;i++){
    const a=TAU*i/17;
    const p=[120.226+5.736*cos(a),2.876,60.419+8.6*sin(a)];
    thicket(k,r,p,.913+.935*r(),false,1.031);
  }
  for(const [x,s] of [[112.046,66.624],[110.61,66.262],[109.124,69.774],[112.55,71.04],
    [109.621,63.481],[108.699,68.424],[116.447,49.719],[121.397,48.788]]){
    reedPatch(k,r,[x,2.027,s],2.633,1.172+.726*r(),20,1);
  }
  const ruin=body([114.077,2.84,67.819],-.21,.071,-.162);
  for(const d of [0,1.06])for(const side of [-1,1]){
    k.tube(age,ruin(d,-1.96,1.164*side),ruin(d,3.24,1.164*side),.117,.091,7);
    k.beam(timber,ruin(d,-.198,1.164*side),ruin(d,1.677,-1.164*side),.167,.124);
  }
  for(let i=0;i<7;i++)k.box(tone(timber,.63+r()*.341),ruin,.47,1.638,-1.168+i*.358,2.017,.142,.289);
  for(const s of [-1,1])k.tube(age,ruin(.36,1.696,.83*s),ruin(.36,3.156,.83*s),.048,.046,5);
  k.chunk('Solseom shoal • bank, alders and landing');
}
