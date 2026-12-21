import * as T from 'three';
import {seeded} from './kit.mjs';
import {point,yaw,kitPoint,xyz} from './bore-plan.mjs';
import {skin} from './bore-masonry.mjs';
import {sweep} from './sweep.mjs';

const clamp=n=>Math.min(1,Math.max(0,n));
// Rounded sand, chunks of broken concrete and earth each have their own
// silhouette. A rough ring around each broken edge catches grazing light.
function chunk(rnd,sides,fine){
  const a=[],s=rnd()*1.71+.72;
  const ring=Array.from({length:sides},(_,j)=>{
    const t=(j+rnd()*.65)*Math.PI*2/sides,r=.379+rnd()*.167;
    return [r*Math.cos(t),r*Math.sin(t),1-.17*rnd()];
  });
  function face(x,y,z){a.push(...x,...y,...z)}
  const rows=(fine?[[-.42,.71],[-.24,.98],[.162,.989],[.37,.82],[.437,.477]]:[[-.36,.75],[.07,1],[.393,.59]])
    .map(([h,f])=>ring.map(([x,z,n])=>[x*(f+rnd()*.21)+h*.122,(h+(rnd()-.5)*.243)*n+.113*z*s,z*(f+rnd()*.22)+h*.143]));
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    face([0,-.39,0],rows[0][i],rows[0][j]);
    face([0,.414,0],rows.at(-1)[j],rows.at(-1)[i]);
    for(let t=1;t<rows.length;t++){
      const q=rows[t-1],w=rows[t];
      face(q[i],w[i],q[j]);face(q[j],w[i],w[j]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  g.computeVertexNormals();
  return g;
}
function plate(k,rnd,d,u,y,width,depth,thick,roll,pitch,angle){
  const face=skin(),rim=skin();
  const [x,s]=point(d,u);
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw(d)+angle,roll,'YXZ'));
  function toWorld(l,h,t){
    const p=new T.Vector3(l,h-l*l/4.72,t).applyQuaternion(rotation);
    return [p.x+x,p.y+y,p.z-s];
  }
  // Broad surfaces retain the curvature of a piece of the vault. The end
  // grain has a chipped aggregate core between two thinner cement skins.
  const turns=42;
  const outline=Array.from({length:turns},(_,i)=>{
    const a=Math.PI*2*(i+rnd()*.466)/turns;
    const r=(.373+.125*rnd()+.071*Math.sin(3*a+.71))/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
    return [width*r*Math.cos(a),depth*r*Math.sin(a)];
  });
  const slices=[[-.48,.016,.875],[-.4,.041,.978],[-.068,.067,.986],[.196,.065,1.],
    [.366,.04,.98],[.472,.024,.91],[.489,.009,.68],[.49,.006,.397],[.5,.004,.194]];
  const rows=slices.map(([h,jitter,f])=>outline.map(([l,t])=>
    toWorld(l*f+jitter*(rnd()-.5),h*thick+jitter*(rnd()-.5),t*f+jitter*(rnd()-.5))));
  for(let i=0;i<turns;i++){
    const j=(i+1)%turns;
    face.face(toWorld(0,-.48*thick,0),rows[0][i],rows[0][j]);
    face.face(toWorld(0,.5*thick,0),rows.at(-1)[j],rows.at(-1)[i]);
    for(let a=1;a<rows.length;a++){
      const q=rows[a-1],w=rows[a];
      (a<6?rim:face).quad(q[i],w[i],w[j],q[j]);
    }
  }
  face.finish(k,'boreRib',.692);
  rim.finish(k,'boreScar',.891);
  return toWorld;
}
function heapHeight(d,u){
  const body=Math.max(0,1-Math.abs((d-62.94)/2.55)**1.64);
  const slope=clamp((-u-.267-.139*Math.sin(d*4.73))/1.82);
  return -1.324+body*(1.611*slope**1.36+.071*Math.sin(d*9.74+u*4.27));
}
function terrain(k,rnd){
  const soil=skin();
  let prev;
  for(let i=0;i<=32;i++){
    const row=[];
    for(let j=0;j<=15;j++){
      const d=60.21+.162*i+.124*(rnd()-.5),u=-2.513+.151*j+.09*(rnd()-.5);
      row.push(xyz(d,u,heapHeight(d,u)+.166*(rnd()-.43)));
      if(prev&&j)soil.quad(prev[j-1],prev[j],row[j],row[j-1]);
    }
    prev=row;
  }
  soil.finish(k,'boreMud',.731);
}
function beam(k,d,u,y,w,h,depth,twist,pitch,roll){
  const [x,s]=point(d,u);
  const r=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw(d)+twist,roll,'YXZ'));
  k.tag('borePlate');
  for(const v of [-1,1]){
    const shift=new T.Vector3(0,v*h*.485,0).applyQuaternion(r);
    k.box(x+shift.x,y+shift.y,s-shift.z,w,.024,depth,.67,r);
  }
  k.box(x,y,s,.021,h,depth-.006,.48,r);
}
export function spoil(k){
  const rnd=seeded(77116841);
  const rocks=Array.from({length:24},(_,j)=>chunk(rnd,j<9?10:4+j%3,j<9));
  function stone(d,u,y,w,h,z,rx,ry,rz,kind='boreScar'){
    const [x,s]=point(d,u),idx=w>.295?Math.floor(9*rnd()):9+Math.floor(15*rnd());
    k.tag(kind);
    k.put(rocks[idx],x,y,s,w,h,z,.479+rnd()*.427,[rx,yaw(d)+ry,rz,'YXZ']);
  }
  terrain(k,rnd);
  for(let i=0;i<14;i++){
    const d=60.67+.277*i,weight=clamp((d-60.63)/1.67);
    const [x,s]=point(d,-1.865+weight*.48);
    k.block(x,-.54,s,.517+.732*weight,1.686,.422);
  }
  // Slide three large cracked slabs down the bank at different angles.
  for(const [d,u,w] of [[61.58,-1.71,.73],[63.46,-1.88,.829],[62.34,-1.4,.65],
    [63.75,-1.23,.62],[64.72,-1.3,.61],[61.27,-1.23,.41],[63.08,-.94,.48]]){
    stone(d,u,heapHeight(d,u)-.074,w,.936*w,w*1.46,.174-rnd()*.51,rnd()*1.34,-.59);
  }
  plate(k,rnd,62.21,-1.363,-.416,1.13,1.89,.258,-.642,.228,-.238);
  plate(k,rnd,63.91,-1.263,-.511,1.46,1.41,.264,-.78,-.48,.243);
  const tip=plate(k,rnd,62.963,-1.694,.118,1.18,1.36,.282,-.53,.313,-.259);
  plate(k,rnd,61.56,-1.429,-.868,.887,.994,.201,-.312,-.14,.327);
  plate(k,rnd,63.65,-.731,-.956,.612,.969,.224,-.45,.216,-.55);
  // Rod ends emerge *through* the cut face of the foremost piece. The
  // deformations carry on past the edge before the steel buckles.
  for(const [j,offset] of [-.334,-.118,.123,.305].entries()){
    const far=1.08+.24*rnd();
    const path=[[offset,.025,.216],[offset,.022,.524],[offset-.024,.013,.732],
      [offset+.038*j,.106*j-.205,.914],[offset+.146*j-.124,.095*j-.28,far]];
    const p=path.map(v=>{const [x,y,z]=tip(...v);return [x,y,-z]});
    sweep(k,'rebar',p,.012+.003*rnd(),.74,{steps:4,sides:9,fractured:true});
  }
  // Project loose pieces onto the final solid geometry. Sampling only the
  // base heap avoids a chain of stones being balanced on increasingly tiny tips.
  const solids=k.parts.filter(p=>['boreRib','boreMud','boreScar'].includes(p.kind)).map(p=>{
    const mesh=new T.Mesh(p.g);
    mesh.matrixWorld.copy(p.m);mesh.geometry.computeBoundingBox();return mesh;
  });
  const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),.01,3.09);
  for(let i=0;i<294;i++){
    const d=60.46+4.38*rnd(),u=-2.324+rnd()*2.12;
    const [x,s]=point(d,u);
    down.ray.origin.set(x,1.07,-s);
    const hit=down.intersectObjects(solids,false)[0];
    const ground=hit?hit.point.y:heapHeight(d,u);
    if(ground< -1.22&&u>-.69&&rnd()<.8)continue;
    let w=.043+.187*rnd()**2.08;
    if(ground>-.366&&u> -1.981)w*=.64;
    const h=w*(.603+rnd()*.43);
    stone(d,u,Math.max(ground,-1.28)+h*.034,w,h,w*(.79+rnd()*.92),rnd()*.65-.356,rnd()*6,-.387-rnd()*.431,rnd()<.187?'boreMud':'boreScar');
  }
  // Behind the passenger door the soil plugs the service gap. Slabs here
  // incline towards the back wall, so the visible closure has real cavities.
  stone(70.874,1.863,.56,2.07,4.621,1.906,.178,.12,-.127,'boreMud');
  stone(70.669,1.87,2.19,1.963,1.511,1.938,.029,.14,-.18,'boreMud');
  plate(k,rnd,69.916,1.83,.296,1.42,2.942,.262,.195,-1.01,-.18);
  plate(k,rnd,70.167,1.96,1.362,1.3,2.216,.184,.569,1.22,.57);
  plate(k,rnd,69.688,1.954,-.811,1.446,1.249,.208,.439,.154,.405);
  for(let j=0;j<107;j++){
    const w=.061+.342*rnd()**1.56,f=rnd();
    stone(68.772+f*1.296,1.312+1.014*rnd(),-1.248+f*.788,w*1.418,w*1.811,w,.68*rnd(),rnd()*4,rnd(),j%3?'boreScar':'boreMud');
  }
  beam(k,69.695,1.842,.44,.139,.196,3.862,-.421,1.307,.16);
  // Twisted emergency ladder support and a loop of wire in front of the plug.
  for(const j of [0,1,2]){
    const a=j*.061;
    const p=[[70.18,2.05,2.656],[69.55,2.104,1.872+a],[69.14,2.094-a,.329],
      [69.294,1.968-a,.133-j*.11],[69.487,1.847-a,.956],[70.38,1.583,1.351+a]];
    sweep(k,'boreCable',p.map(v=>kitPoint(...v)),.016-j*.0029,.77,{steps:4,sides:8});
  }
}
