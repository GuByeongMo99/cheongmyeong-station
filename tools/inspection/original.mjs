// Keep the old models in the comparison only. These are the original
// construction calls in their original local frames, including the studs
// serving as tuning knobs on the portable. No review camera compensation.
import * as T from 'three';
import {builder,tire,dark,amber,char,steel,plus,color,K,ivory,slate,age,sin,cos} from '../../src/scene/crossing-kit.mjs';
import {PIER,dock,pierWorld} from '../../src/scene/pier-plan.mjs';
import {fieldCaster} from '../../src/scene/quay-fittings.mjs';
import {QUAY,quayKinds} from '../../src/scene/quay-plan.mjs';
import {kit} from '../../src/scene/kit.mjs';
import {stock} from '../../src/scene/outpost-kit.mjs';
import {trunk,parcel} from '../../src/scene/outpost-props.mjs';
import {outpostMaterials} from '../../src/scene/outpost.mjs';
import {receiver,cartridge,locker} from './legacy-props.mjs';
import {parts} from '../../src/game/prop-kit.mjs';
export function originalRadio(){
  const k=builder(),{tube}=k,b=(m,...args)=>k.box(m,dock,...args);
  const navy=color(K.PAINT,[.043,.159,.146]),beacon=color(36,[.998,.483,.037]);
  const bolt=(x,y,v,r=.016,m=steel)=>tube(m,dock(x,y,v),dock(x,y,v+.024),r,r*.92,6,true);
  const rx=1.375;
  b(tire,rx,4.926,.598,.346,.26,.146);
  b(amber,rx,4.931,.61,.33,.239,.15);
  b(navy,rx,4.947,.691,.29,.17,.012);
  b(dark,rx-.056,4.968,.7,.131,.068,.016);
  b(amber,rx-.055,4.965,.709,.116,.044,.004);
  b(tire,rx-.031,4.963,.713,.004,.047,.006);
  for(let j=0;j<9;j++)b(char,rx-.109+j*.022,4.908,.705,.008,.029,.009);
  for(const y of [4.978,4.9])bolt(rx+.092,y,.688,.032,char);
  tube(steel,dock(rx+.122,5.04,.595),dock(rx+.193,5.493,.566),.006,.004,6);
  tube(char,dock(rx-.12,5.03,.61),dock(rx-.12,5.076,.61),.024,.022,8,true);
  tube(beacon,dock(rx+.043,5.051,.613),dock(rx+.043,5.09,.613),.021,.018,12,true);

  const nickel=color(18,[.62,.336,.104]);
  for(const x of [rx-.144,rx+.144])for(const y of [4.831,5.023])bolt(x,y,.683,.006,steel);
  b(char,rx+.165,4.902,.602,.027,.034,.069);
  for(let j=0;j<6;j++)b(nickel,rx-.094+j*.014,4.956,.713,.0016,.012,.004);
  return displayPier(k,[rx,4.796,.598],'나루 단파 라디오');
}
function drinkKit(){
  const k=builder(),{tube}=k,navy=color(K.PAINT,[.043,.159,.146]),wood=color(25,[.241,.118,.052]);
  for(const [x,h,m,r] of [[1.865,.346,navy,.061],[1.696,.11,ivory,.048],[1.968,.099,slate,.045]]){
    const at=y=>dock(x,4.796+y,.598);
    tube(m,at(0),at(h),r*.919,r,14,true);
    tube(steel,at(h-.021),at(h+.006),r*1.04,r*1.04,14,true);
    if(h>.2)tube(tire,at(h),at(h+.062),r*.843,r*.78,12,true);
    else tube(wood,at(h+.006),at(h+.009),r*.912,r*.921,14,true);
  }

  for(const x of [1.696,1.968]){
    const side=x>1.8?1:-1;
    let p=dock(x+.031*side,4.891,.598);
    for(let i=1;i<=7;i++){
      const t=i*Math.PI/7,next=dock(x+(.031+sin(t)*.058)*side,4.854+.037*cos(t),.598);
      tube(steel,p,next,.005,.005,5);p=next;
    }
  }

  return displayPier(k,[1.827,4.796,.598],'보온병');
}
function luggage(){
  const k=builder(),b=(m,...a)=>k.box(m,dock,...a),x=.113,h=.328,y=4.794+h*.5,z=.558;
  const nickel=color(18,[.62,.336,.104]);
  b(age,x,y,z,.546,h,.31);
  b(char,x,y,z+.097,.555,h+.009,.026);
  for(const side of [-1,1]){
    b(steel,x+.197*side,y,z,.032,h+.019,.32);
    b(tire,x+.069*side,y+h*.5+.026,z,.027,.062,.042);
    b(nickel,x+.093*side,y+h*.5,z+.102,.059,.027,.108);
  }
  b(tire,x,y+h*.5+.062,z,.171,.029,.04);
  const face=(a,b)=>dock(x+a,y+b,z+.158);
  k.quad(color(34,[.7,.7,.7]),face(-.127,.0645),face(.127,.0645),face(.127,-.0645),face(-.127,-.0645),[0,0,1,1]);
  return displayPier(k,[x,4.7845,z],'개인 휴대품');
}
function displayPier(k,pivot,name){
  k.chunk(name);
  const g=k.regions[0],{pigment:p}=g.attributes,colors=[];
  for(let i=0;i<p.count;i++){
    const kind=Math.round(p.getW(i)*255);
    colors.push(p.getX(i)**2,p.getY(i)**2,p.getZ(i)**2,kind===1||kind===18?1:kind===4?2:kind===36?5:0);
  }
  g.setAttribute('normal',new T.Float32BufferAttribute(Array.from(g.attributes.normal.array,x=>x/127),3));
  const center=new T.Matrix4().makeRotationY(Math.PI*.5-PIER.tilt).setPosition(...pierWorld(...pivot));
  g.applyMatrix4(center.invert());
  g.setAttribute('alloy',new T.Float32BufferAttribute(colors,4));
  g.setAttribute('stamp',new T.Float32BufferAttribute(new Float32Array(p.count*2),2));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.count*2),2));
  for(let i=0;i<p.count;i++)if(Math.round(p.getW(i)*255)===34){
    g.attributes.stamp.setY(i,54);
    g.attributes.uv.setXY(i,g.attributes.printing.getX(i),g.attributes.printing.getY(i));
  }
  return g;
}
function convert(g,print){
  const uv=g.attributes.uv,a=new Float32Array(uv.count*2);
  for(let i=0;i<uv.count;i++)if(uv.getX(i)>=0){
    const v=uv.getY(i)*13;
    a[2*i+1]=print[Math.floor(v)]||0;
    uv.setY(i,(v-Math.floor(v)-.012)/.976);
  }
  g.setAttribute('stamp',new T.Float32BufferAttribute(a,2));return g;
}
function originalCrate(supply=false){
  const k=kit(),b=parts(null);
  if(supply)parcel(stock(k),0,0,0,0,.563,.345,.348,'supply');
  else trunk(stock(k),0,0,0,0);
  for(const {g,m,kind,shade} of k.parts){
    const p=new T.Vector3(),q=new T.Quaternion(),s=p.clone();
    m.decompose(p,q,s);
    const material=[...outpostMaterials[kind].map(t=>t*shade),kind==='outZinc'||kind==='outFrame'?1:2];
    b.piece(material,g,p.toArray(),s.toArray(),q);
  }
  if(supply){
    b.label('gun',0,[0,.19355,.185],.308,.126,[0,0,-.023]);
    return convert(b.finish('비상 식량',new T.Matrix4()).geometry,{0:53});
  }
  b.label('gun',0,[0,.143,.212],.301,.126);
  return convert(b.finish('청명 04',new T.Matrix4()).geometry,{0:27});
}
// Split flat faces in place for integration only. At the eight original
// corners of a suitcase the light field is inside the protectors. Using
// only those samples for the entire face would make it falsely black.
function samples(model,spacing){
  return ()=>{
    const g=model(),indices=[],field=Object.entries(g.attributes).map(([k,a])=>[k,a.itemSize,Array.from(a.array)]);
    const p=field.find(e=>e[0]==='position')[2],cuts=new Map();
    const length=(a,b)=>(p[3*a]-p[3*b])**2+(p[3*a+1]-p[3*b+1])**2+(p[3*a+2]-p[3*b+2])**2;
    function split(a,b,c){
      const x=length(a,b),y=length(b,c),z=length(c,a),longest=Math.max(x,y,z);
      if(longest<spacing**2){indices.push(a,b,c);return}
      if(y>x&&y>=z)[a,b,c]=[b,c,a];else if(z>x&&z>y)[a,b,c]=[c,a,b];
      const key=Math.min(a,b)*1048576+Math.max(a,b);
      let id=cuts.get(key);
      if(id===undefined){
        id=p.length/3;cuts.set(key,id);
        for(const [,d,v] of field)for(let j=0;j<d;j++)v.push(.5*(v[a*d+j]+v[b*d+j]));
      }
      split(a,id,c);split(id,b,c);
    }
    const ii=g.index.array;for(let j=0;j<ii.length;j+=3)split(ii[j],ii[j+1],ii[j+2]);
    for(const [k,d,v] of field)g.setAttribute(k,new T.Float32BufferAttribute(v,d));
    g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  };
}
function originalStation(){
  const k=kit(),b=parts(null);
  fieldCaster(k,0,0);
  const matrix=new T.Matrix4().makeRotationY(Math.PI*.5).setPosition(-.031,QUAY.rise+.95,.19).invert();
  for(const {g,m,kind,shade} of k.parts){
    const p=new T.Vector3(),q=new T.Quaternion(),s=p.clone();
    m.premultiply(matrix).decompose(p,q,s);
    const material=[...quayKinds[kind].map(t=>t*shade),kind==='quaySteel'?1:kind==='quayRubber'?0:2];
    b.piece(material,g,p.toArray(),s.toArray(),q);
  }
  b.front('pilot',.147,.199,.291,.006,.011);
  b.label('bone',12,[-.202,.231,.299],.159,.029);
  for(let i=0;i<9;i++)b.box('live',[-.081+i*.011,.193,.302],[.006,.008+.002*i,.004]);
  return convert(b.finish('교신소 수신기',new T.Matrix4()).geometry,{12:49});
}
function originalReceiver(){
  return convert(receiver(null).geometry,{0:10,1:11,11:7});
}
const originalLocker=()=>convert(locker(null).geometry,{2:29,3:30});
const originalLink=()=>convert(cartridge(null,'예비품',new T.Matrix4(),[0,0,0]).geometry,{7:31});
export const original={station0:samples(originalStation,.032),thermos0:samples(drinkKit,.012),case0:samples(luggage,.017),locker0:samples(originalLocker,.017),link0:samples(originalLink,.008),receiver0:samples(originalReceiver,.009),harbour0:samples(originalRadio,.011),chest0:samples(originalCrate,.023),ration0:samples(()=>originalCrate(true),.019)};
