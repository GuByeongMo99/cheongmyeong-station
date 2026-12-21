// Trees have split the old service court near the sluice. Paving pieces,
// earth, roots and short weeds share the measured surface of the concrete.
import {K,plus,lerp,world,color,tone,steel,age,stone,amber,tire,TAU,sin,cos} from './crossing-kit.mjs';
import {stock} from './stock.mjs';
import {seeded} from './kit.mjs';
const mBark=color(K.BARK,[.102,.063,.031]),turf=color(K.QUARRY,[.081,.075,.033]);
const asphalt=color(K.ASPHALT,[.044,.038,.029]),slate=color(K.TIN,[.094,.169,.147]);
const ground=color(K.FOLIAGE,[.043,.071,.015]),blades=color(23,[.119,.171,.037]);
const concrete=tone(stone,.786),soot=tone(tire,.586);
const Y=3.6305;
export function rootedTree(k,p,h,seed,small=false,works=false){
  const {quad,tube,triangle,crown}=k,r=seeded(seed+50029);
  const R=Math.min(h*.224,1.154);
  const rad=h*.039,n=works?12:6;
  const point=(a,z,y)=>plus(p,[cos(a)*z,y,sin(a)*z]);
  const cracks=[];
  for(let i=0;i<n;i++){
    const t=TAU*i/n+.18*r(),distance=R*(.691+.427*r());
    const a=point(t,rad*.817,R*(.12+.164*r()));
    const b=point(t,distance*.579,R*(.026+.149*r()));
    const c=point(t,distance,.004);
    cracks.push([t,a,b,c]);
  }
  for(let i=0;i<n;i++){
    const [t,a,b,c]=cracks[i],[,d,e,f]=cracks[(i+1)%n];
    // The exposed soil slopes away from the trunk. Detached plates sit
    // on the outside lip with a different amount of uplift per crevice.
    quad(tone(turf,.576+.514*r()),a,b,e,d);
    quad(tone(asphalt,.691+.376*r()),b,c,f,e);
    triangle(turf,a,d,p);
    triangle(turf,c,f,plus(p,[0,-.12,0]));
    if(works&&i%3!==1){
      const b0=plus(lerp(b,e,.047),[0,.012,0]),b1=plus(lerp(b,e,.939),[0,.011,0]);
      const C=lerp(p,lerp(c,f,.051),1.405),F=lerp(p,lerp(c,f,.968),1.11);
      const m=tone(stone,.504+.403*r());
      quad(m,b0,C,F,b1);
      quad(tone(m,.548),b0,b1,plus(b1,[0,-.073,0]),plus(b0,[0,-.067,0]));
      triangle(soot,c,C,lerp(p,C,1.147));
      const fork=point(t-.081,R*(1.04+.127*r()),.007);
      triangle(tire,plus(c,[-.014,0,-.026]),plus(c,[.023,.002,.019]),fork);
      triangle(tone(tire,.63),plus(fork,[.016,.001,-.012]),plus(fork,[-.016,.001,.011]),point(t+.047,R*(1.32+.38*r()),.003));
    }
    if(i%2===1||!works){
      const root=point(t,rad*.573,R*(.291+.214*r()));
      tube(mBark,root,b,rad*.613,rad*.281,small?4:6,true);
      tube(tone(mBark,.747),b,plus(c,[0,-.027,0]),rad*.297,rad*.057,5);
      if(works&&!small){
        const s=point(t+.35,R*.727,.029),j=point(t+.28,R*.978,.004);
        tube(mBark,b,s,rad*.171,rad*.127,4);
        tube(mBark,s,j,rad*.129,rad*.033,4);
      }
    }
    if(works&&i%3===0){
      const edge=point(t+.338,R*.67,.034);
      const extent=.124+r()*.203;
      crown(tone(ground,1.162+r()*.639),edge,extent,.227+.136*r(),extent*1.287,r);
      for(let j=0;j<(small?5:13);j++){
        const X=plus(edge,[.298*(r()-.566),.0,.437*(r()-.5)]),a=r()*TAU;
        const b=plus(X,[.029*sin(a),-.021,.026*cos(a)]);
        const m=plus(X,[.133*cos(a),.201+.238*r(),.119*sin(a)]);
        const w=plus(m,[.04*sin(a),-.011,.042*cos(a)]);
        const end=plus(m,[.219*cos(a),.251*r()-.122,.181*sin(a)]);
        quad(blades,X,b,w,m,[0,0,1,.64]);triangle(tone(blades,1.12),m,w,end);
      }
    }
  }
}

// A late addition to the pump house. An interrupted railing, damaged
// ladder, tide marks, impact rubbers and a drain at the low corner.
export function pumpLanding(k,small,print){
  const {casing,lathe,pipe,bolt}=stock(k,small),{box,tube,quad}=k;
  const steelEdge=tone(steel,.723),rub=tone(steel,.431),up=[0,1,0];
  const fwd=[1,0,0],F=(x,y,z)=>[40.433+x,Y+y,71.04+z];
  const E=18.97;
  // The old extension used a solid slab edge. A battered base closes
  // the space below it and carries pressure from the vertical fenders.
  box(tone(stone,.447),F,-7.923,-1.601,E*.5,15.364,1.271,E-.158);
  for(const s of [1.22,6.05,10.78,15.87,18.214]){
    box(tone(age,.583),F,-.008,-.75,s,.319,2.292,.362);
    box(soot,F,.193,-.77,s,.172,2.452,.403);
    for(const y of [-1.236,-.749,-.269,.227]){
      box(steelEdge,F,.281,y,s,.06,.134,.246);
      if(!small)for(const w of [-.086,.086])bolt(age,F(.31,y,s+w),fwd,.03);
    }
    box(steelEdge,F,.048,.399,s,.381,.061,.417);
  }
  // Service rails on two surviving corners. Leave the impact gap open,
  // with the post and top tube buckled in the same direction.
  for(const [lo,hi] of [[.122,6.286],[11.049,15.247],[16.351,18.491]]){
    const n=Math.round((hi-lo)/1.552);
    for(let j=0;j<=n;j++){
      const z=lo+(hi-lo)*j/n;
      tube(rub,F(-.351,-.047,z),F(-.351,1.063,z),.055,.051,7);
      box(steelEdge,F,-.35,.036,z,.247,.061,.26);
      lathe(age,F(-.351,.04,z),up,[[.011,.098],[.041,.093],[.087,.058]],8,false);
      for(const y of [.48,1.034])tube(steelEdge,F(-.351,y-.076,z),F(-.351,y+.041,z),.078,.079,7,true);
    }
    for(const y of [.48,1.033])tube(y>.9?slate:steelEdge,F(-.358,y,lo),F(-.358,y,hi),.041,.041,6);
    for(const s of [lo+.439,hi-.423]){
      box(slate,F,-.131,-.055,s,.256,.163,.412);
      tube(tire,F(-.137,.046,s-.157),F(-.137,.049,s+.161),.079,.082,7);
    }
  }
  for(const y of [.48,1.033]){
    pipe(y>.9?slate:steelEdge,[F(-.351,y,6.287),F(-.248,y-.041,6.642),F(.784,y-.669,7.815),
      F(1.083,y-1.149,8.267)],.043,.104,6,true);
    pipe(y>.9?slate:steelEdge,[F(-.351,y,11.049),F(-.331,y,10.441),F(.28,y-.203,9.832)],.043,.145,6,true);
  }
  for(const z of [15.441,16.124]){
    pipe(slate,[F(-.639,0,z),F(-.639,.787,z),F(.287,.787,z),F(.287,-1.933,z)],.053,.26,7);
    for(const y of [-1.241,-.123])tube(rub,F(-.212,y,z),F(.31,y,z),.039,.039,6);
  }
  for(let j=0;j<8;j++){
    const y=.434-j*.319;
    tube(j%2?age:steelEdge,F(.281,y,15.438),F(.281,y,16.138),.033,.033,5);
  }
  const letter=print(slate,27);
  casing(rub,F,-.31,.752,13.047,.066,.516,1.653,.046,.021,2);
  casing(amber,F,-.271,.752,13.047,.043,.47,1.572,.034,.012,1,letter,false);
  for(const a of [-1,1])for(const s of [-1,1])bolt(age,F(-.252,.751+.18*a,13.047+s*.709),fwd,.013);
  for(const z of [1.179,5.578,12.526,17.927]){
    const A=F(-.937,.0,z);
    box(rub,world,A[0],A[1]+.066,A[2],.416,.132,.611);
    lathe(age,A,up,[[.089,.196],[.149,.19],[.217,.139],[.394,.134],[.423,.208],[.481,.211],[.518,.174]],11,'front');
    tube(steelEdge,plus(A,[0,.324,-.301]),plus(A,[0,.324,.304]),.049,.051,7,true);
  }
  for(let i=0;i<8;i++){
    const z=1.188+i*2.272;
    box(concrete,F,-.074,-.427,z,.231,.689,2.249);
    box(rub,F,.041,-.095,z,.07,.232,2.178);
    for(let j=-2;j<=2;j++)bolt(steelEdge,F(.078,-.101,z+j*.438),fwd,.032);
    const d=-1.407;
    box(asphalt,F,d,.001,z,.134,.021,2.222);
    // Only the top and two long sides are exposed between concrete lips.
    if(!small)for(let j=0;j<21;j++){
      const v=z-1.077+.104*j;
      const side=x=>[F(x,.011,v-.019),F(x,.028,v-.019),F(x,.028,v+.019),F(x,.011,v+.019)];
      k.strip(steelEdge,side(d-.063),side(d+.063));
    }
  }
  // The entrance to the control boards is framed with bent steel pipe.
  for(const x of [25.483,36.763])for(const z of [47.761,70.54]){
    tube(steelEdge,[x,3.611,z],[x,3.791,z],.119,.083,7,true);
    box(rub,world,x,3.642,z,.277,.06,.287);
  }
  for(const z of [47.761,70.54]){
    pipe(tone(age,.756),[[25.483,4.181,z],[25.483,4.679,z],[36.763,4.679,z],[36.763,4.181,z]],.043,.174,7);
    tube(steelEdge,[25.483,4.192,z],[36.763,4.192,z],.031,.031,6);
  }
  for(let j=0;j<7;j++){
    const z=72.273+2.409*j;
    // Narrow creepers and tide debris at the battered edge.
    const r=seeded(51611+j);
    for(let i=0;i<4;i++){
      const root=F(-.102,.078,z-71.282+r()*.767);
      const b=plus(root,[.373,-.241,.132*r()]);
      const c=plus(b,[.063,-.231-r()*1.033,-.231+.39*r()]);
      tube(mBark,root,b,.024,.018,4);
      tube(mBark,b,c,.018,.007,3);
      for(let t=0;t<(small?3:7);t++){
        const o=lerp(b,c,r());
        const a=r()*TAU;
        const p=plus(o,[.079+.094*cos(a),-.12,.129*sin(a)]);
        quad(tone(blades,.776+.433*r()),o,plus(o,[.04,.021,.047]),p,plus(p,[-.043,.051,-.063]),[0,0,1,1]);
      }
    }
  }
}
