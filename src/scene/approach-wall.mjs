import {body,plus,K,color,tone,stone,steel,ivory,tire,age,amber,char,slate,TAU,sin,cos,label} from './crossing-kit.mjs';
import {stock} from './stock.mjs';
import {seeded} from './kit.mjs';
export function serviceGallery(k,deck){
  const {tube,beam,box,crown}=k,r=seeded(42978);
  const {pipe,lathe}=stock(k);
  const p=(d,y,x=.0)=>deck(d,y,-8.085-x);
  const low=(d,y,x=.0)=>{const a=p(d,0,x);a[1]=y;return a};
  const zinc=tone(steel,.843),old=tone(steel,.377),green=color(K.FOLIAGE,[.069,.112,.021]);
  // Facing the river along the sloping approach. Service mains, brackets
  // and a separate, level catwalk terminate at the bend's expansion gap.
  for(let j=0;j<13;j++){
    const d=-49+j*5.5,a=d+5.5;
    beam(tone(age,.597),p(d,-1.56,.146),p(a,-1.56,.146),.348,.19);
    beam(zinc,p(d,-.621,.22),p(a,-.621,.22),.465,.14);
    box(tone(stone,.666),deck,d,-3.997,-8.193,.61,6.807,.42);
    beam(steel,low(d,2.17,.327),p(d,-.591,.327),.149,.091);
    tube(slate,p(d,-2.676,.711),p(a,-2.676,.711),.192,.192,8);
    tube(age,p(d,-3.279,.664),p(a,-3.279,.664),.116,.116,7);
    for(const v of [-2.676,-3.279]){
      beam(old,p(d,v-.183,.226),p(d,v-.183,.993),.102);
      const x=v===-2.676?.711:.664;
      tube(zinc,p(d-.144,v,x),p(d+.146,v,x),x*.33,x*.332,7);
    }
    beam(age,p(d,-4.195,.256),p(d,-3.437,.923),.088);
    if(j%3!==0&&j!==1){
      const q=p(d+2.37,-4.627,.0);
      const T=body(q,0);
      lathe(old,q,[1,0,0],[[-.067,.523],[.393,.514],[.437,.567],[.488,.562],[.493,.434],[.26,.429]],13,false);
      tube(tire,T(.22,0,0),T(.239,0,0),.469,.469,11,true);
      for(let n=-2;n<3;n++)box(steel,T,.343,0,.153*n,.048,.855-.089*Math.abs(n),.047);
      box(tone(stone,.436),T,.069,-.976,0,.149,1.57,.694);
    }
    if(j%4===2){
      const s=d+1.61;
      for(let i=0;i<2;i++)tube(age,low(s+i*.714,1.641,1.17),p(s+i*.714,-.132,1.17),.046,.046,6);
      for(let v=2.71;v<p(s,-.18)[1];v+=.448)
        tube(steel,low(s,v,1.17),low(s+.714,v,1.17),.034,.034,5);
      for(let a=0;a<3;a++)for(let i=0;i<2;i++){
        const t=s+i*.714,h=-.741-a*3.73;
        beam(age,p(t,h,.0),p(t,h,1.226),.084);
      }
    }
    if(j%2===1){
      for(let i=0;i<3;i++){
        const x=d+2+i*.829;
        crown(tone(green,.787+.611*r()),p(x,-.424,.251),.874,.923,1.123,r);
        if(i===1)for(let n=1;n<4;n++)
          crown(tone(green,.717),p(x+n*.297,-.389-n*.65,.433),.514,.636,.68,r);
      }
    }
    if(j%3!==1)for(let i=0;i<4;i++){
      const t=d+r()*3.94,x=.423+.923*r();
      crown(tone(green,.541+.752*r()),low(t,2.042,x),.672,.331+.396*r(),1.296,r);
    }
  }
  for(const d of [-49,22.5]){
    const bend=d>0?.653:-.763;
    for(const [y,x,n]of [[-2.676,.711,.192],[-3.279,.664,.116]]){
      const s=d+bend*(n>.16?1:2);
      pipe(age,[p(d,y,x),p(s,y,x),low(s,4.696,x),low(s,4.696,-.087)],n,.41,9);
      for(const h of [5.631,6.773])beam(old,low(s,h,.071),low(s,h,x+.13),.103);
    }
  }
  for(let j=0;j<6;j++){
    const d=-13+3.647*j;
    const T=body(low(d,5.119,0),0);
    box(steel,T,.864,-.113,0,1.857,.191,.221);
    beam(age,T(.068,-1.771,0),T(1.601,-.161,0),.151);
    box(old,T,1.71,.567,0,.098,1.321,.098);
    if(j<5){
      box(slate,T,.858,.0,1.82,1.737,.093,3.623);
      for(const h of [.642,1.143])tube(zinc,T(1.707,h,0),T(1.707,h,3.647),.04,.04,6);
    }
    if(j===2){
      box(age,T,1.741,.862,1.694,.113,.761,3.514);
      label(k,T,color(K.SIGN,[.405,.04,.021]),'B',[1.839,.858,1.694],3.271,.632,'warning');
    }
  }
  // Tensioned conduit cleats carry the low-voltage service line to the
  // nearest inspection platform. Cable dips stay aligned across supports.
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const h=5.411+j*.29,d=-49+i*11;
    beam(old,low(d,h,.0),low(d,h,.587),.083);
    const path=[];
    for(let n=0;n<=5;n++){
      const t=n/5;
      path.push(low(d+11*t,h-(1.188+j*.763)*4*t*(1-t),.536));
    }
    k.string(char,path,.036,4);
    if(i===5)beam(old,low(d+11,h,.0),low(d+11,h,.587),.083);
  }
}
