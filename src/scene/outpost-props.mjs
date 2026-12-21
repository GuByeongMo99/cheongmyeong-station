import * as T from 'three';
import {back,right} from './outpost-kit.mjs';
import {plates} from './outpost-signs.mjs';

// Turned and rolled metal, from a millimetre profile in (radius,height).
function spun(m,kind,profile,x,y,s,scale,shade=1,n=10){
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
  m.put(kind,g,x,y,s,scale,scale,scale,shade);
}
function printOn(geom,code){
  const [x,v,w,h]=plates[code];
  const a=geom.getAttribute('uv'),coords=[];
  for(let i=0;i<a.count;i++)coords.push((x+w*a.getX(i))/2048,1-(v+h*(1-a.getY(i)))/1024);
  geom.setAttribute('surfaceUV',new T.Float32BufferAttribute(coords,2));
}
function label(m,code,radius,y,height,angle,size){
  const geom=new T.CylinderGeometry(radius,radius,height,6,1,true,-angle/2,angle);
  printOn(geom,code);
  m.put('Paper',geom,0,y*size,0,size,size,size,.88);
}
// Torn-off notices have buckled on the wet floor. The top corner lifts,
// and small creases catch light even at a shallow viewing angle.
export function looseSheet(m,x,s,yaw,code,scale=1){
  const geom=new T.PlaneGeometry(.21*scale,.297*scale,4,5);
  const {position:p,uv}=geom.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    const curl=Math.max(0,u+v-1.55)**2*.151;
    const crease=Math.max(0,.41-Math.abs(u-.25))*.014*(1-v*.84);
    const fold=.0016*(1+Math.sin(x*8+u*12+v*9));
    p.setXYZ(i,p.getX(i)-curl*.39,p.getY(i)-curl*.22,curl+crease+fold);
  }
  geom.computeVertexNormals();
  printOn(geom,code);
  m.group(x,.0019,s,yaw,()=>m.put('Paper',geom,0,0,0,1,1,1,.774,[-right,0,0]));
}
export function openTin(m,x,s,yaw){
  // The crimped lip is the floor contact on a rolled, hollow ration tin.
  m.group(x,.054,s,yaw,()=>{
    spun(m,'Vermilion',[[0,0],[53,0],[53,4],[50,5],[50,116],[53,117],[53,122],
      [48,122],[47,9],[0,7]],0,0,0,.001,.73,16);
    label(m,'supply',.0512,.06,.039,2.37,1);
    m.round('Zinc',-.024,.1595,0,.091,.003,.58,14,[0,0,.991]);
  },-right);
}
export function cup(m,x,y,s,angle){
  m.group(x,y,s,angle,()=>{
    spun(m,'Porcelain',[[0,2],[39,0],[42,7],[44,94],[42,96],[40,95],[37,12],[0,9]],0,0,0,.001,.97,22);
    spun(m,'Porcelain',[[40,95],[44,92],[46,95],[44,98],[40,97],[40,95]],0,0,0,.001,.34,22);
    m.wire('Porcelain',[[.041,.076,0],[.074,.078,0],[.08,.048,0],[.069,.028,0],[.04,.016,0]],.0046,.97,6,3);
  });
}
export function can(m,x,y,s,kind='Light',size=1){
  m.group(x,y,s,.803,()=>{
    m.round(kind,0,.062*size,0,.1*size,.123*size,.89,16);
    for(const i of [0,1])m.round('Zinc',0,(.003+.119*i)*size,0,.105*size,.007*size,.77,16);
    m.box('Frame',.008*size,.127*size,0,.022*size,.0032*size,.012*size,.61,[0,.34,0]);
    label(m,'supply',.051,.063,.037,Math.PI*.75,size);
  });
}
export function flask(m,x,y,s,code='potable',size=1){
  m.group(x,y,s,right-.09,()=>{
    spun(m,'Porcelain',[[0,0],[67,0],[72,7],[72,84],[68,96],[68,203],[72,209],
      [72,248],[62,276],[32,301],[32,315],[0,315]],0,0,0,size*.001,.34,18);
    m.round('Frame',0,.321*size,0,.084*size,.021*size,.79,15);
    label(m,code,.069,.149,.05,2*Math.PI/3,size);
    m.wire('Zinc',[[.022*size,.322*size,0],[.03*size,.356*size,0],
      [-.032*size,.344*size,0],[-.022*size,.322*size,0]],.0035,.82,5,1);
  });
}

// Flap curls and folds have a back surface as well. A sheet has one set of
// knots, its two sides have opposed normals and independent bake samples.
export function cloth(m,kind,columns,rows,sample,shade=.95,twoSides=true){
  const points=[],index=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const [x,y,s]=sample(i/columns,j/rows);
    points.push(x,y,-s);
    if(i&&j){
      const a=j*(columns+1)+i,b=a-1,c=b-columns,d=c-1;
      index.push(d,c,b,c,a,b);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);g.computeVertexNormals();
  m.put(kind,g,0,0,0,1,1,1,shade);
  if(twoSides){
    const h=g.clone();h.setIndex([...index].reverse());h.computeVertexNormals();
    m.put(kind,h,0,0,0,1,1,1,shade*.87);
  }
}
export function parcel({box,group,plate},x,y,s,yaw,w,h,d,code,shade=.89){
  group(x,y+h/2,s,yaw,()=>{
    box('Ash',0,0,0,w,h,d,shade);
    for(const j of [-1,1]){
      const o=j*w*.369;
      box('Canvas',o,0,0,.032,h+.008,d+.01,1.14);
      box('Wood',j*(w/2-.034),.5*h+.006,0,.056,.009,d-.023,.84);
    }
    const label=code==='case'?'Print':'Paper';
    plate(label,code,0,.061*h,-d/2-.004,w*.561,h*.37,.012,.97,[0,0,-.023]);
    box('Canvas',0,.5*h+.001,-.021,.041,.005,d-.019,.55);
  });
}
export function trunk(m,x,y,s,yaw,shade=.83){
  const {group,box,plate,wire}=m;
  group(x,y,s,yaw,()=>{
    box('Teal',0,.187,0,.747,.351,.406,shade);
    box('Frame',0,.393,0,.767,.061,.423);
    box('Teal',0,.429,0,.731,.015,.397,shade);
    for(const j of [-1,1]){
      const a=.262*j;
      box('Zinc',a,.214,0,.045,.431,.417,.74);
      box('Frame',a,.322,-.213,.063,.126,.023);
      box('Zinc',a,.307,-.236,.041,.078,.032);
      for(const c of [-1,1]){
        box('Frame',.346*j,.048,.179*c,.073,.096,.062);
        box('Zinc',.346*j,.394,.179*c,.088,.078,.077,.63);
      }
    }
    wire('Frame',[[-.096,.274,-.201],[-.081,.292,-.26],[.084,.292,-.26],[.096,.274,-.201]],.011,.77,6,2);
    plate('Print','stencil',0,.143,-.205,.308,.13,.013);
  });
}
export function caseBag(m,x,y,s,yaw,material='Ash'){
  const {group,shape,box,wire,plate}=m;
  group(x,y,s,yaw,()=>{
    shape(material,[[-.302,.029],[-.27,.0],[.27,0],[.302,.029],[.302,.404],
      [.28,.429],[.254,.441],[-.257,.441],[-.302,.401]],'s',.116,.232,.77);
    box('Rubber',0,.212,0,.611,.412,.024,.68);
    for(const j of [-1,1]){
      box('Rubber',j*.196,.221,0,.026,.447,.241,.9);
      box('Zinc',j*.196,.333,-.123,.038,.042,.011,.74);
      box('Frame',j*.143,.443,0,.059,.02,.069);
      for(const b of [-1,1])box('Zinc',j*.261,.054,b*.105,.046,.051,.035,.58);
    }
    wire('Rubber',[[-.139,.438,0],[-.101,.5,0],[0,.509,0],[.107,.501,0],[.14,.438,0]],.013,.91);
    plate('Paper','bay',-.031,.253,-.12,.132,.055,.013,.91,[0,0,.214]);
  });
}
export function bedding(m,x,y,s,shade=.95){
  // A tied roll on the perforated bench. The binding compresses the cloth
  // at each strap, and the hems are gathered rather than straight cylinders.
  const turns=Math.PI*2;
  function shell(t,v,outside=0){
    const a=t*turns;
    const gather=1-.149*Math.exp(-415*(Math.abs(v-.5)-.312)**2);
    const r=gather*(.923+.049*Math.sin(a*4+v*5)+.063*Math.cos(a*3-2.52*v)+.029*Math.sin(a*6-13*v))+outside;
    const end=.061*Math.sin(3*a-2*v)*Math.max(0,Math.abs(v-.5)*2-.51);
    return [x+.151*r*Math.sin(a),y+.142+.149*r*Math.cos(a),s+(v-.5)*1.039+end];
  }
  cloth(m,'Canvas',14,17,(t,v)=>shell(t,v),shade,false);
  for(const [v,at] of [[0,-1],[1,1]]){
    m.round('Canvas',x,y+.142,s+at*.48,.264,.096,shade*.82,13,[right,0,0]);
    const c=.5+at*.312;
    cloth(m,'Frame',14,2,(t,u)=>shell(t,c+(u-.5)*.036,.054),.73,false);
    m.box('Zinc',x+.129,y+.147,s+at*.325,.033,.046,.057,.68);
  }
}
export function barrier(m,x,s,yaw){
  const {box,group,rod,plate}=m;
  group(x,0,s,yaw,()=>{
    for(const j of [-1,1]){
      for(const c of [-1,1]){
        box('Zinc',j*.57+c*.006,.503,c*.156,.064,1.032,.043,.74,[c*.293,0,0]);
        box('Rubber',j*.57,.021,c*.294,.086,.062,.091);
      }
      rod('Frame',[.57*j-.061,.964,0],[.57*j+.061,.964,0],.028,.86,8);
      box('Frame',j*.571,.271,0,.032,.031,.493,.76);
    }
    for(const a of [0,back])group(0,0,0,a,()=>{
      box('Safety',0,.777,-.122,1.468,.231,.036,.95,[.29,0,0]);
      for(let i=-4;i<=4;i++){
        const u=i*.154;
        const g=[[-.086,.664],[-.014,.664],[.08,.889],[.006,.889]].map(([a,b])=>[a+u,b]);
        group(0,.777,-.143,0,()=>m.shape('Frame',g.map(([a,b])=>[a,b-.777]),'s',0,.009),0,.29);
      }
      plate('Vermilion','danger',0,.484,-.216,.761,.213,.028,.88,[.285,0,0]);
      box('Light',0,.487,-.187,1.337,.197,.045,.84,[.285,0,0]);
    });
  });
}
