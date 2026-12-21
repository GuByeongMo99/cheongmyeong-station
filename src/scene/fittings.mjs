import * as T from 'three';
import {COLUMN as C,PIERS} from './plan.mjs';
import {ribbed} from './sweep.mjs';
import {seeded} from './kit.mjs';

function signs({box,rod,tag,caster}){
  for(const s of PIERS){
    tag("sign");
    const x=C.x+C.size/2+.033;
    box(x,2.302,s,.051,.37,.804,.86);
    tag("bolt");
    caster(()=>{
      for(const a of [-1,1])for(const b of [-1,1]){
        const y=2.302+a*.15,ss=s+b*.37;
        rod([x+.018,y,ss],[x+.034,y,ss],.014,.31);
      }
    });
  }
}

function bench({box,rod,shape,block},at){
  const x=-5.57;
  for(const s of [at-.88,at+.88]){
    box(x,.223,s,.138,.43,.09,.67);box(x,.035,s,.52,.065,.146,.63);
  }
  for(const x1 of [x-.16,x+.13])box(x1,.39,at,.05,.075,2.52,.54);
  const section=[[-.39,1.063],[-.31,1.078],[-.2,.615],[-.163,.534],[-.07,.488],[.31,.51],[.364,.487],[.369,.431],[.285,.453],[-.096,.433],[-.2,.47],[-.264,.549]].map(([a,b])=>[a+x,b]);
  for(let j=0;j<4;j++){
    const s=at-.96+j*.64;
    shape(section,'s',s+.30,.6,.82);
    rod([x-.36,1.07,s-.28],[x-.36,1.07,s+.28],.024,.77);
  }
  block(x,.522,at,.78,1.077,2.54);
}
export function pileAt(x,s){
  const u=(x+5.87)*.334;
  const line=8.82+.14*Math.sin(3.8*x)-u*.32;
  const across=(s-line)/1.55;
  return Math.max(0,1.16-.97*Math.sqrt(u*u+across*across)-Math.max(.0,-u-.10)*1.2-.14*u);
}
// Continuous, uneven fine fill under the individual rocks. The lower
// perimeter cuts below floor level, including inside the exposed recess.
function bank({put,tag}){
  const rand=seeded(876502),points=[];
  const W=23,H=18;
  function node(i,j){
    const x=-7.36+4.83*(i+(rand()-.5)*.59)/W;
    const s=7.125+3.459*(j+(rand()-.5)*.57)/H;
    const core=pileAt(x,s);
    const fade=Math.min(1,i,j,W-i,H-j,Math.max(0,(s-7.359)*3.6));
    const h=core*(.58+.149*rand())+.023+.039*(rand()-.4);
    return [x,(h+.085)*fade-.085,-s];
  }
  const row=Array.from({length:H+1},(_,j)=>Array.from({length:W+1},(_,i)=>node(i,j)));
  for(let j=1;j<=H;j++)for(let i=1;i<=W;i++){
    const a=row[j-1][i-1],b=row[j-1][i],c=row[j][i],d=row[j][i-1];
    if(rand()>.5)points.push(...a,...b,...d,...b,...c,...d);
    else points.push(...a,...b,...c,...a,...c,...d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();
  tag('aggregate');put(g,0,0,0,1,1,1,.47);
}
function collapse(k){
  const {box,block,put,shape,tag}=k;
  bank({tag,put});
  const rand=seeded(90358),rock=new T.IcosahedronGeometry(.54,0);
  const stone=Array.from({length:7},()=>{
    const g=rock.clone(),a=g.getAttribute('position'),v=new Map();
    for(let i=0;i<a.count;i++){
      const p=[a.getX(i),a.getY(i),a.getZ(i)],key=p.join('_');
      if(!v.has(key))v.set(key,p.map(x=>x*(.74+.53*rand())+.154*(rand()-.5)));
      a.setXYZ(i,...v.get(key));
    }
    g.computeVertexNormals();
    return g;
  });
  // Only fallen material lives here. The cut itself is the station wall.
  function slab(x,y,s,w,h,d,tilt,yaw,k,tile=false,bank=.08){
    tag(tile?'tileShard':'aggregate');
    const outline=[[-.5,-.24],[-.44,-.5],[-.24,-.46],[-.053,-.52],[.077,-.36],[.101,-.416],
      [.282,-.39],[.336,-.47],[.49,-.29],[.447,-.109],[.51,.021],[.422,.174],
      [.453,.308],[.2,.5],[.069,.49],[-.103,.37],[-.233,.42],[-.284,.25],[-.485,.324]];
    const poly=new T.Shape(outline.map(([u,v])=>new T.Vector2(w*(u+(rand()-.5)*.08),d*(v+(rand()-.5)*.09))));
    const g=new T.ExtrudeGeometry(poly,{depth:h,bevelEnabled:true,bevelSegments:1,bevelSize:Math.min(.016,h*.121),bevelThickness:Math.min(.011,h*.112)});
    g.translate(0,0,-h/2);g.rotateX(-Math.PI/2);
    const q=new T.Quaternion().setFromEuler(new T.Euler(bank,yaw,tilt,'YXZ'));
    put(g,x,y,s,1,1,1,k,q);
  }
  // Irregular, ground-supported scree falls away from the breach. No tall
  // freestanding sheet remains between the bench and the stairs.
  for(let i=0;i<188;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=-5.42+2.56*r*Math.cos(a),s=8.78+1.57*r*Math.sin(a);
    if(x< -6.27&&s<8.86||x< -7.21||x< -5.14&&s<7.41)continue;
    const pile=pileAt(x,s);
    const w=.12+(.18+.32*pile)*rand();
    const h=Math.max(.087,pile*(.39+.74*rand()));
    const width=w*(1.04+.63*rand());
    tag(i%3===2?'rubble':'aggregate');
    put(stone[i%7],x,h*.391,s,width,h*1.18,w,.48+.58*rand(),[(rand()-.5)*.51,rand()*3.13,(rand()-.5)*.42]);
  }
  slab(-5.88,.879,8.79,.82,.21,.64,-.51,-.323,.67,false,.13);
  slab(-5.52,.73,8.12,1.04,.177,.68,-.41,.86,.78,false,.4);
  slab(-5.09,.55,8.11,1.052,.174,.736,-.691,.218,.68,true,-.128);
  slab(-4.41,.512,8.955,1.34,.215,.81,-.37,-.22,.78,false,.145);
  slab(-4.08,.431,8.42,1.285,.177,.821,-.385,.042,.84,true,.231);
  slab(-3.57,.235,8.44,.831,.122,.77,-.276,-.17,.769,false,.14);
  slab(-4.64,.197,7.55,.54,.09,.376,-.616,.282,.81,true,.344);
  slab(-5.27,.148,7.514,.553,.138,.51,-.13,.77,.57,false,.21);
  slab(-4.76,.038,6.97,.42,.046,.38,-.032,-.35,.83,true,.07);
  slab(-3.47,.08,7.81,.444,.058,.438,-.112,.13,.81,false,.121);
  // Bent rod ends remain anchored in the fallen, reinforced slabs.
  tag("rebar");
  for(const [s,dr] of [[8.28,.045],[8.58,-.017]]){
    ribbed(k,[[-3.74,.311,s],[-3.315,.162,s+.039],[-3.008,.127+dr,s+.164],[-2.835,.029,s+.251]],.011,.81,s);
  }
  ribbed(k,[[-4.79,.65,8.01],[-4.73,.625,7.654],[-4.535,.412,7.597]],.014,.78);
  tag('rubble');
  block(-6.035,.53,9.09,.62,1.06,2.63);
  block(-5.14,.62,8.96,2.33,1.24,2.86);block(-3.78,.33,8.69,1.6,.66,1.71);
  for(let i=0;i<79;i++){
    const a=rand()*6.28,r=rand(),x=-4.05+2.41*r*Math.cos(a),s=8.4+2.63*r*Math.sin(a);
    if(x< -6||x< -4.94&&s>9.8)continue;
    const size=.09+.16*rand();
    if(i%3===0)box(x,.024,s,size,.054,size*.75,.56+rand()*.36,[0,a,.09]);
    else put(stone[i%7],x,.027,s,size,.084,size*(.38+.32*rand()),.61+.27*rand(),[.15,a,.16]);
  }
  tag("wetMark");
  // Shallow, matte footprint guides, to be replaced with water in the finish pass.
  const wet=[[-3.68,2.45],[-3.08,2.57],[-2.34,3.32],[-2.18,3.85],[-1.62,4.36],[-1.86,4.63],[-1.44,5.24],[-2.37,5.01],[-2.62,5.88],[-3.31,5.27],[-3.05,4.87],[-3.54,4.61],[-3.76,3.19]];
  // Vary the edges but retain a visible distinction from the finished water.
  const shoreline=[];
  for(let i=0;i<wet.length;i++){
    const a=wet[i],b=wet[(i+1)%wet.length];
    for(let j=0;j<6;j++){
      const f=j/6;
      shoreline.push([a[0]+(b[0]-a[0])*f+.13*(rand()-.5),a[1]+(b[1]-a[1])*f+.13*(rand()-.5)]);
    }
  }
  shape(shoreline,'y',.001,.003,.71);
  shape([[-2.8,13],[-1.3,12.1],[-.64,13.8],[-.94,15],[-.4,15.84],[-.84,18.33],[-2.2,17.1],[-2.9,15.3]],'y',.001,.003,.72);
}
export function fittings(k){
  signs(k);
  k.tag("bench");
  for(const s of [6.07,19.72,30.87])k.caster(()=>bench(k,s));
  k.tag("rubble");
  collapse(k);
}
