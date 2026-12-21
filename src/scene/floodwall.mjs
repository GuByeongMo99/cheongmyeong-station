// Upper and lower maintenance levels of the residential flood defences.
// A long stretch is poured in separate bays. At bends the return wall
// receives the same cap, pipe guards, tidal stains and access fittings.
import {seeded} from './kit.mjs';
import {K,body,color,tone,age,steel,stone,dry,char,slate,tire,ivory,amber,dark,plus,sin,cos,PI,TAU} from './crossing-kit.mjs';
const green=color(K.FOLIAGE,[.077,.117,.031]),bark=color(K.BARK,[.118,.066,.029]);
const red=color(K.TIN,[.481,.076,.041]),teal=color(K.TIN,[.048,.184,.154]),old=tone(steel,.416);
export function floodwall(k,small,print){
  const {box,tube,crown,beam,quad}=k;
  function bank(T,length,seed,service=0){
    const r=seeded(seed),n=Math.max(1,Math.round(length/5.9)),w=length/n;
    const L=length/2;
    const cap=tone(dry,.796);
    // Keep the water mark continuous over a corner without stacking a
    // second, full-height face over the block's structural concrete.
    box(old,T,.085,7.821,0,.271,.289,length-.052);
    box(cap,T,.0,8.703,0,.86,.393,length+.088);
    if(service!==1)for(const h of [9.39,9.892])tube(old,T(.086,h,-L),T(.086,h,L),.044,.044,5);
    for(let j=0;j<n;j++){
      const z=w*(j+.5)-L,s=z-w*.46;
      if(service!==1){
        box(steel,T,.08,9.414,s,.119,1.145,.13);
        box(tone(stone,.806+.231*r()),T,.105,5.198,s,.314,6.414,.363);
        if(j%2===1){
          box(tone(age,.872),T,.263,4.519,s,.133,5.347,.196);
          for(const y of [3.035,5.07,6.79])box(steel,T,.328,y,s,.177,.163,.331);
        }
      }
      const full=service!==1;
      if(j%7===1&&full){
        for(const x of [-.361,.361]){
          tube(age,T(.571,2.056,z+x),T(.571,9.962,z+x),.061,.061,6);
          for(const y of [2.762,5.531,8.66,9.919])beam(old,T(-.098,y,z+x),T(.604,y,z+x),.093);
        }
        for(let i=0;i<17;i++){
          const h=2.261+i*.406;
          tube(i%4===2?amber:steel,T(.586,h,z-.363),T(.586,h,z+.363),.041,.041,4);
        }
      }else if(j%5===2){
        const x=.0;
        const y=4.037+.556*r();
        tube(age,T(x-.181,y,z),T(x+.392,y,z),.62,.662,10,true);
        tube(dark,T(x+.327,y,z),T(x+.436,y,z),.515,.521,10,true);
        for(let i=-2;i<=2;i++){
          const s=z+i*.177;
          box(old,T,x+.463,y,s,.096,1.013-.069*Math.abs(i),.053);
        }
        box(tone(steel,.718),T,x+.052,y-1.276,z,.351,1.643,1.054);
        if(!small)for(let j=0;j<3;j++){
          const end=T(x+.641,2.27,z-.644+.681*j);
          crown(tone(green,.66+.535*r()),end,.437,.633,.694,r);
        }
      }else if(j%3!==0||r()>.487){
        const p=T(.323,8.689,z+.261);
        for(let a=0;a<(small?1:3);a++){
          const end=plus(p,[.071+.188*r(),.581-.58*a,r()*1.09-.643]);
          crown(tone(green,1.038-.112*a),end,.631,.876+r()*.374,1.61-.399*a,r);
        }
        if(full&&j%2){
          const x=.557+.633*r();
          for(let a=0;a<(small?1:3);a++){
            const q=z+(a-1)*1.045;
            crown(tone(green,.537+.488*r()),T(x,2.115,q),.74,.581+r()*.541,.964,r);
          }
        }
      }
    }
    if(service!==1&&n>7){
      // A light maintenance catwalk, a corroded trunk main that dives at
      // the end and a cabinet bridge, tied into the wall on struts.
      const w=L*.82;
      for(let j=0;j<=5;j++){
        const z=(j/5-.5)*w;
        box(old,T,.83,5.304,z,1.912,.186,.204);
        beam(age,T(.126,3.986,z),T(1.693,5.314,z),.123);
        box(steel,T,1.616,5.926,z,.091,1.311,.117);
      }
      box(tone(stone,.576),T,.816,5.453,0,1.676,.156,w+.417);
      for(const h of [5.892,6.46])tube(old,T(1.616,h,-w*.51),T(1.616,h,w*.51),.041,.041,5);
      for(const dy of [0,.537]){
        const y=4.116+dy,x=.615+.273*dy;
        tube(dy?age:teal,T(x,y,-w*.62),T(x,y,w*.62),.156,.161,7);
        for(const s of [-1,1])tube(old,T(x,1.71,s*w*.62),T(x,y+.04,s*w*.62),.161,.161,7,true);
        for(let a=0;a<10;a++){
          const z=(a-4.5)*w*.127;
          tube(old,T(x,y,z),T(x,y,z+.112),.219,.219,7);
          box(tone(age,.68),T,x*.5,y-.22,z,x+.33,.122,.135);
        }
      }
      const sign=body(T(1.694,6.039,-w*.14),Math.atan2(T(1,0,0)[2]-T(0,0,0)[2],T(1,0,0)[0]-T(0,0,0)[0]));
      box(service?red:teal,sign,0,0,0,.094,1.006,6.323);
      const data=print(service?red:teal,service?25:29);
      quad(data.paint,sign(.133,.457,3.032),sign(.133,.457,-3.032),sign(.133,-.457,-3.032),sign(.133,-.457,3.032),data.uv);
    }
  }
  // Varied crowns and an actual branch for every offset clump. Thin
  // stalks are projected as coarse stems in the furthest estate.
  function tree(root,h,seed,near=true){
    const r=seeded(seed);
    const side=r()<.5?-1:1;
    const elbow=plus(root,[h*.031*side,h*.394,h*.029]);
    const top=plus(root,[h*.095*side,h*.661,-h*.059]);
    const joint=plus(elbow,[0,h*.011,0]);
    tube(bark,root,joint,h*.039,h*.024,6);
    tube(bark,plus(elbow,[0,-h*.009,0]),top,h*.025,h*.016,6);
    const pieces=near?(small?5:8):4;
    for(let i=0;i<pieces;i++){
      const a=i*2.401+.76*r(),q=h*(.123+.091*r())*(i%4===0?.273:1.14);
      const start=i%3===0?elbow:top;
      const tip=plus(top,[q*cos(a),h*(i%4===0?.289:.171*r()-.071),q*sin(a)]);
      const foot=plus(start,[(tip[0]-start[0])*.541,(tip[1]-start[1])*.69,(tip[2]-start[2])*.478]);
      if(near&&!small){
        tube(bark,start,foot,h*.014,h*.011,5);
        tube(bark,foot,tip,h*.011,h*.005,4);
      }else tube(bark,start,tip,h*.013,h*.006,4);
      const g=tone(green,.793+.712*r()),w=h*(.13+.085*r());
      crown(g,tip,w,h*(.135+.105*r()),w*(.851+.539*r()),r);
      if(near&&!small&&i%2===1){
        const a=plus(tip,[w*.611,w*.573,w*.31]);
        crown(tone(g,1.191),a,.71*w,.64*w,.716*w,r);
      }
    }
  }
  return {bank,tree};
}
