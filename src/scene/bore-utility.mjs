import * as T from 'three';
import {sweep} from './sweep.mjs';

// Work in the fixture's own frame. +Z faces the railway, +X runs to the
// right of someone looking at the fixture. Only the long runs follow the bend.
const V=T.Vector3;
const up=new V(0,1,0);
const rotation=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const cube=new T.BoxGeometry(),plate=new T.BoxGeometry();
cube.setAttribute('surfaceUV',cube.attributes.uv);
const uv=plate.attributes.uv.clone();
for(let i=0;i<uv.count;i++)if(plate.attributes.normal.getZ(i)<.999)uv.setXY(i,-1,-1);
plate.setAttribute('surfaceUV',uv);
const cylinders=new Map();

// Sheet metal with rolled corners. The grille is punched through before
// the hoods are added, so the slits also cast shadows in the CPU light map.
function sheet(f,kind,p,[w,h,t],shade,r,slots=[]){
  const blank=new T.Shape(),x=w*.5,y=h*.5;
  blank.moveTo(-x+r,-y);
  blank.lineTo(x-r,-y);
  blank.quadraticCurveTo(x,-y,x,-y+r);
  blank.lineTo(x,y-r);
  blank.quadraticCurveTo(x,y,x-r,y);
  blank.lineTo(-x+r,y);
  blank.quadraticCurveTo(-x,y,-x,y-r);
  blank.lineTo(-x,-y+r);
  blank.quadraticCurveTo(-x,-y,-x+r,-y);
  for(const v of slots){
    const hole=new T.Path();
    hole.moveTo(-.124,v-.01);
    hole.lineTo(-.124,v+.01);
    hole.lineTo(.124,v+.01);
    hole.lineTo(.124,v-.01);
    hole.closePath();
    blank.holes.push(hole);
  }
  const g=new T.ExtrudeGeometry(blank,{depth:t,bevelEnabled:false,curveSegments:4});
  g.translate(0,0,-t*.5);
  const {position,normal}=g.attributes;
  const front=[];
  for(let i=0;i<position.count;i++){
    if(kind!=='boreBox'&&normal.getZ(i)<.99)front.push(-1,-1);
    else front.push(.5+position.getX(i)/w,.5+position.getY(i)/h);
  }
  g.setAttribute('surfaceUV',new T.Float32BufferAttribute(front,2));
  f.put(kind,g,p,[1,1,1],shade);
}

function frame(k,origin,basis){
  const at=(p)=>new V(...p).applyQuaternion(basis).add(origin);
  const xyz=(p)=>{const v=at(p);return [v.x,v.y,-v.z]};
  function turn(q){return q?basis.clone().multiply(q):basis}
  function sub(p,q){return frame(k,at(p),turn(q))}
  function put(kind,g,p,size,shade=1,q){
    k.tag(kind);k.put(g,...xyz(p),...size,shade,turn(q));
  }
  function box(kind,p,size,shade,q){
    put(kind,kind==='boreHazard'||kind==='boreLabel'?plate:cube,p,size,shade,q);
  }
  function pin(kind,a,b,r,shade=1,sides=8){
    if(!cylinders.has(sides))cylinders.set(sides,new T.CylinderGeometry(.5,.5,1,sides));
    const v=new V(...a),w=new V(...b),d=w.clone().sub(v);
    put(kind,cylinders.get(sides),v.lerp(w,.5),[r*2,d.length(),r*2],shade,
      new T.Quaternion().setFromUnitVectors(up,d.normalize()));
  }
  function line(kind,points,radius,shade=1,sides=6,steps=2){
    sweep(k,kind,points.map(xyz),radius,shade,{sides,steps});
  }
  function block([x,y,z],[w,h,d]){
    const bounds=new T.Box3();
    for(const i of [-.5,.5])for(const j of [-.5,.5])for(const l of [-.5,.5])
      bounds.expandByPoint(at([x+i*w,y+j*h,z+l*d]));
    const c=bounds.getCenter(new V());
    k.block(c.x,c.y,-c.z,...bounds.getSize(new V()));
  }
  return {put,box,pin,line,block,sub,xyz};
}

// A porcelain cut-out on a dark moulded base. One cartridge has been pulled,
// exposing the two spring clips and a broken braided conductor.
function cutout(f,index){
  const missing=index===2;
  f.box('boreInsulator',[0,0,.024],[.112,.358,.048],.75);
  for(const side of [-1,1]){
    const y=side*.108;
    f.pin('boreCeramic',[0,y,.047],[0,y,.126],.034,.84,10);
    for(const z of [.067,.092])f.pin('boreCeramic',[0,y,z],[0,y,z+.012],.044,.91,10);
    f.box('boreMetal',[0,y,.137],[.071,.057,.025],.67);
    for(const x of [-.026,.026])f.box('boreMetal',[x,y,.163],[.009,.047,.049],.79);
    f.pin('boreMetal',[0,side*.153,.043],[0,side*.153,.069],.014,1.17,6);
    f.line('boreCable',[[0,side*.164,.064],[.017,side*.207,.071],
      [side*.027,side*.235,.045],[side*.021,side*.257,.014]],.009,.61+.16*index);
    if(!missing)f.pin('boreMetal',[0,side*.080,.168],[0,side*.138,.168],.024,.98,10);
  }
  if(missing){
    f.line('boreYellow',[[.019,.119,.168],[.023,.076,.184],[.009,.043,.184],
      [.014,.008,.178],[-.004,-.021,.191]],.005,.58,5);
  }else{
    f.pin('boreCeramic',[0,-.082,.168],[0,.082,.168],.022,.85+.13*index,12);
    f.pin('boreYellow',[0,-.017,.168],[0,-.009,.168],.0227,.88,10);
  }
}

function openDoor(f){
  // The lower hinge is pulled out of square. The free edge drops 18 mm.
  const d=f.sub([.496,0,.316],rotation(0,1.24,.031));
  sheet(d,'boreBox',[-.301,0,.0],[.591,1.185,.013],.79,.019);
  for(const sign of [-1,1]){
    d.box('boreBox',[-.3,sign*.581,-.015],[.586,.014,.034],.76);
    d.box('boreInsulator',[-.301,sign*.552,-.012],[.507,.016,.015],.52);
    d.box('boreBox',[-.301+sign*.283,0,-.018],[.012,1.152,.029],.68);
    d.box('boreInsulator',[-.301+sign*.261,0,-.012],[.015,1.12,.015],.62);
    const y=sign*.43;
    f.box('boreMetal',[.491,y,.283],[.033,.113,.052],.6);
    d.box('boreMetal',[-.033,y,0],[.067,.066,.025],.56);
    f.pin('boreMetal',[.496,y-.068,.316],[.496,y+.068,.316],.018,1.11,10);
    f.pin('boreMetal',[.496,y-.036,.316],[.496,y+.036,.316],.021,.57);
  }
  // Folded pocket for the wiring card on the unpainted inside face.
  d.box('boreBox',[-.27,-.338,-.034],[.406,.184,.009],.71);
  d.box('boreMetal',[-.27,-.429,-.023],[.422,.012,.033],.59);
  for(const x of [-.476,-.064])d.box('boreBox',[x,-.338,-.021],[.011,.185,.033],.69);
  const card=d.sub([-.267,-.24,-.019],rotation(.037,Math.PI,-.054));
  card.box('boreLabel',[0,0,0],[.325,.323,.002],.721);
  d.pin('boreMetal',[-.511,.013,-.041],[-.511,.013,.032],.026,.96);
  d.box('boreMetal',[-.543,.012,-.046],[.104,.021,.013],.74,rotation(0,0,-.23));
  d.line('boreMetal',[[-.511,.01,.021],[-.524,-.023,.058],[-.533,-.099,.061],
    [-.534,-.119,.043]],.012,.83,8,3);
  f.pin('boreMetal',[.46,-.344,.26],[.46,-.344,.296],.014,.74,6);
  d.pin('boreMetal',[-.079,-.299,-.039],[-.079,-.299,-.004],.013,.92,6);
  d.line('boreCable',[[-.079,-.299,-.027],[-.089,-.347,-.064],
    [-.046,-.386,-.096],[.001,-.382,-.082],[.028,-.343,-.045]],.007,.93);
  for(let i=0;i<5;i++)d.block([-.06-i*.119,0,-.011],[.119,1.204,.064]);
}

function cabinet(f){
  // Real return flanges, air gap to the liner and a recessed mounting board.
  for(const x of [-.413,.413])for(const y of [-.516,.516])
    f.box('boreMetal',[x,y,-.039],[.094,.12,.106],.57);
  f.box('boreBox',[0,0,.013],[.984,1.195,.026],.46);
  for(const x of [-.484,-.111,.484])f.box('boreBox',[x,0,.151],[.021,1.193,.273],.75);
  for(const y of [-.596,.596]){
    f.box('boreBox',[0,y,.151],[.99,.024,.278],.82);
    f.box('boreBox',[.182,y*.963,.283],[.586,.036,.018],.71);
  }
  f.box('boreBox',[0,.619,.155],[1.023,.016,.344],.72,rotation(.025));
  f.box('boreMetal',[0,.607,.325],[1.025,.024,.008],.76);
  f.block([0,.002,.117],[1.007,1.241,.401]);

  // Fixed bay. The louvres have individual open throats and bent hoods.
  const slots=Array.from({length:6},(_,i)=>-.418+.037*i);
  sheet(f,'boreBox',[-.299,0,.29],[.372,1.178,.023],.9,.016,slots);
  sheet(f,'boreMetal',[-.298,.123,.308],[.286,.374,.013],.63,.024);
  sheet(f,'boreHazard',[-.298,.123,.317],[.275,.362,.007],1,.018);
  for(const x of [-.416,-.18])for(const y of [-.038,.283])
    f.pin('boreMetal',[x,y,.319],[x,y,.325],.007,.85,6);
  for(const x of [-.45,-.14])for(const y of [-.545,.545])
    f.pin('boreMetal',[x,y,.299],[x,y,.311],.012,.91,6);
  f.box('boreInsulator',[-.299,-.326,.235],[.287,.256,.019],.34);
  for(const x of [-.436,-.162])f.box('boreMetal',[x,-.326,.26],[.012,.239,.047],.46);
  for(const [i,y] of slots.entries()){
    f.box('boreBox',[-.298,y+.006,.315],[.262,.008,.037],.82,rotation(.48,0,i===2?.027:0));
    for(const x of [-.427,-.169])f.box('boreBox',[x,y,.312],[.005,.018,.027],.69,rotation(.23));
  }
  f.box('boreLabel',[-.298,.422,.306],[.185,.067,.01],.9,rotation(0,0,.023));

  // Fuse row, two DIN channels, knife switch and terminal strip.
  f.box('boreMetal',[.184,.025,.041],[.533,1.066,.029],.49);
  for(const x of [-.063,.431])for(const y of [-.484,.534])
    f.pin('boreMetal',[x,y,.054],[x,y,.068],.012,1.17,6);
  for(const y of [.412,.158,-.165,-.39])
    f.box('boreMetal',[.18,y,.071],[.511,.047,.031],.96);
  for(let i=0;i<3;i++){
    const x=.014+.164*i;
    cutout(f.sub([x,.285,.086]),i);
    for(const y of [.03,.533]){
      const u=x+(y<.1?-.021:.021);
      f.box('boreInsulator',[u,y,.081],[.066,.038,.056],.71);
      f.pin('boreMetal',[u,y,.105],[u,y,.123],.011,.89,6);
    }
  }
  for(let i=0;i<4;i++){
    const x=.025+.064*i;
    f.box('boreCeramic',[x,-.16,.133],[.061,.198,.104],.61+.055*(i%3));
    f.box('boreInsulator',[x,-.155,.194],[.044,.101,.02],.5);
    f.box('boreMetal',[x,-.105,.207],[.035,.019,.007],1.);
    f.box(i===3?'boreYellow':'boreInsulator',[x,i===3?-.164:-.191,.217],[.046,.029,.045],
      .83,rotation(i===3?.36:-.34));
    const t=[-.007,.142,.17,.313][i];
    f.line('boreCable',[[x,-.08,.156],[x+.007,-.041,.18],[t,-.012,.151],
      [t,.022,.105]],.0066,.81,6,3);
    f.line(i===1?'boreYellow':'boreCable',[[x,-.241,.149],[x+.012,-.309,.186],
      [x-.01,-.357,.124],[x-.025,-.381,.128]],.006,.64);
  }
  f.box('boreInsulator',[.345,-.171,.131],[.128,.238,.088],.54);
  f.box('boreMetal',[.345,-.165,.19],[.116,.094,.044],.74);
  f.pin('boreYellow',[.302,-.165,.223],[.39,-.165,.223],.017,.8);
  f.line('boreCable',[[.37,-.093,.151],[.402,-.029,.194],[.389,.021,.172],[.337,.034,.098]],.008,.8);
  f.line('boreCable',[[.369,-.278,.15],[.351,-.316,.211],[.291,-.337,.176],[.332,-.388,.131]],.008,.79);
  f.box('boreInsulator',[.177,-.39,.107],[.474,.078,.052],.83);
  for(let i=0;i<9;i++){
    const x=-.021+.05*i;
    f.box('boreMetal',[x,-.39,.141],[.031,.046,.019],.96);
    f.pin('boreMetal',[x,-.39,.149],[x,-.39,.158],.011,.6,6);
    if(i%2===0){
      const t=i>5?.383:.227;
      f.line('boreCable',[[x,-.402,.131],[x+.012,-.458,.156],
        [t*.71+x*.29,-.512,.181],[t+(i%6-2)*.005,-.578,.175]],.0055,.8);
    }
  }
  for(const x of [-.199,.227,.383]){
    f.pin('boreInsulator',[x,-.593,.173],[x,-.557,.173],.032,.59,9);
    f.pin('boreMetal',[x,-.599,.173],[x,-.642,.173],.043,.78,6);
    f.pin('boreInsulator',[x,-.642,.173],[x,-.684,.173],.029,.61,10);
  }
  openDoor(f);
}

// A branch from the wall penetrates through two glands above the fuse panel.
// The severed return cable has lost its clips and rests on the ballast.
function cableDrop(k,wall,at,f){
  const entry=wall(51.84,-2.356,1.434);
  entry.box('boreMetal',[0,0,.032],[.206,.213,.092],.69);
  entry.pin('boreMetal',[0,0,.074],[0,0,.126],.079,.84,10);
  for(const i of [-1,1]){
    const x=-.265+i*.059;
    f.pin('boreMetal',[x,.622,.128],[x,.662,.128],.046,.83,6);
    f.pin('boreInsulator',[x,.661,.128],[x,.714,.128],.032,.62,8);
    sweep(k,'boreCable',[entry.xyz([0,i*.027,.112]),entry.xyz([.043,i*.027,.186]),
      at(52.107,-2.114,1.419+.041*i),at(52.774,-2.113,1.383+.044*i),
      at(53.21,-2.116,1.427+.044*i),at(53.56,-2.091,1.389+.088*i),
      f.xyz([x-.114,.827+.089*i,.14]),f.xyz([x,.739,.128]),f.xyz([x,.696,.128])],
      .021,.72+.19*i,{sides:8,steps:3});
  }
  for(const d of [52.163,53.206]){
    const h=wall(d,-2.35,1.424);
    h.box('boreMetal',[0,0,.009],[.079,.23,.051],.8);
    h.box('boreMetal',[0,-.068,.154],[.061,.022,.287],.91);
    h.box('boreMetal',[0,.01,.279],[.042,.164,.016],1.16);
    h.pin('boreMetal',[0,.033,.014],[0,-.068,.211],.014,.64,6);
  }
  const start=x=>f.xyz([x,-.667,.173]);
  sweep(k,'boreCable',[start(-.199),f.xyz([-.198,-.849,.174]),at(54.15,-2.032,-.687),
    at(54.234,-1.952,-.891),at(54.423,-1.855,-.97),at(54.58,-1.845,-.856),
    at(54.655,-1.915,-.524),f.xyz([.383,-.755,.173]),start(.383)],.019,.82,{sides:8,steps:3});
  sweep(k,'boreCable',[start(.227),f.xyz([.227,-.808,.183]),at(54.498,-1.88,-.637),
    at(54.481,-1.724,-.907),at(54.543,-1.581,-1.105),at(54.69,-1.528,-1.173),
    at(55.034,-1.582,-1.18),at(55.431,-1.862,-1.174),at(55.83,-1.852,-1.177),
    at(56.14,-1.612,-1.179),at(56.2,-1.39,-1.168),at(56.14,-1.161,-1.171)],
    .025,.63,{sides:9,steps:4,fractured:true});
  // The hanging loops are solid only above ankle height. The last length
  // snakes out past the edge of the maintenance walk and can be stepped over.
  wall(54.362,-2.002,-.632).block([0,0,0],[.599,.774,.348]);
  wall(54.523,-1.771,-.868).block([0,0,0],[.155,.451,.322]);
  for(let i=-1;i<=1;i++){
    const u=-1.16,y=-1.174+i*.009;
    const p=[56.124+i*.069,u+.081,y+.012];
    sweep(k,i===0?'boreYellow':'boreInsulator',[at(56.145,u-.025,y),at(56.13+i*.02,u+.028,y+.01),at(...p)],
      .006,.75,{sides:6,steps:3});
    sweep(k,'boreYellow',[at(...p),at(p[0]+.019*i,p[1]+.027,y+.013),at(p[0]-.021+.026*i,p[1]+.058,-1.175)],
      .0028,.61,{sides:5,steps:2});
  }
}

function lightFixture(f){
  // Deep enamel rain hood and a cold, dust-caked oval lens. The cage has
  // a dent in the upper left bar and is mounted independently of the lens.
  f.box('boreMetal',[0,0,0],[.154,.394,.064],.76);
  f.box('boreBox',[0,0,.049],[.203,.313,.065],.58);
  f.box('boreMetal',[0,0,.092],[.189,.286,.026],.88);
  for(const y of [-.173,.173])f.pin('boreMetal',[0,y,.029],[0,y,.053],.016,.99,6);
  sheet(f,'boreMetal',[0,0,.1],[.202,.348,.066],.64,.099);
  f.box('boreInsulator',[0,0,.117],[.194,.157,.034],.58);
  f.put('boreCeramic',new T.SphereGeometry(1,16,10),[0,0,.117],[.089,.158,.097],.67);
  for(const i of [-1,0,1]){
    const x=i*.055,z=.231-.024*Math.abs(i);
    f.line('boreMetal',[[x,-.149,.109],[x,-.143,.16],[x,-.081,z-.014],
      [x,0,z],[x,i<0?.046:.081,z-(i<0?.028:.014)],[x,-.005+.149,.156],[x,.143,.112]],.005,.85,6,3);
  }
  for(const y of [-.063,.061]){
    f.line('boreMetal',[[-.094,y,.114],[-.09,y,.164],[-.058,y,.204],
      [0,y,.223],[.058,y,.204],[.09,y,.164],[.094,y,.114]],.004,.76,6,2);
  }
  f.box('boreBox',[0,.194,.107],[.281,.018,.269],.62,rotation(.092));
  f.box('boreBox',[0,.168,.239],[.284,.035,.011],.65,rotation(.117));
  f.pin('boreInsulator',[0,-.199,0],[0,-.236,0],.032,.82,8);
  f.line('boreCable',[[0,-.225,0],[0,-.322,.016],[.015,-.457,.018],[.103,-.533,-.028],
    [.206,-.546,-.116]],.012,.71,6,3);
}

function conduits(k,wall,at){
  // The metre marks align with the three ducts coming from the platform.
  for(const [i,y] of [.24,.33,.43].entries()){
    const path=[[50,2.24,y],[50.139,2.197,y],[50.4,2.158,y],[51.49,2.157,y-.018+i*.006],
      [52.308,2.158,y],[52.822,2.159,y-.009],[53.218,2.157,y-.013],[54.448,2.157,y]];
    if(i===0)path.push([54.741,2.14,.23],[55.007,2.132,.199]);
    if(i===1)path.push([55.368,2.109,.24],[55.826,2.082,.163],[56.194,2.136,.142]);
    if(i===2)path.push([55.212,2.16,.411],[56.523,2.158,.411],[56.941,2.192,.421],[57.11,2.389,.43]);
    sweep(k,'boreMetal',path.map(v=>at(...v)),.023,.67+.042*i,{sides:8,steps:2});
  }
  for(const d of [50.4,52.308,54.448,56.523]){
    const mount=wall(d,2.37,.335);
    const single=d>56;
    const y=single?.076:0;
    mount.box('boreMetal',[0,y,.021],[.078,single?.222:.405,.056],.71);
    mount.box('boreMetal',[0,y,.125],[.041,single?.098:.267,.131],.68);
    for(const v of single?[.076]:[-.095,-.005,.095]){
      mount.pin('boreMetal',[-.033,v,.212],[.033,v,.212],.033,.88,10);
      mount.pin('boreMetal',[0,v,.239],[0,v,.256],.011,.71,6);
    }
    for(const sign of [-1,1]){
      const v=y+(single?.082:.177)*sign;
      mount.pin('boreMetal',[0,v,.045],[0,v,.062],.014,.81,6);
    }
  }
  const bell=wall(57.11,2.37,.43);
  bell.pin('boreMetal',[0,0,-.013],[0,0,.066],.064,.93,10);
  bell.pin('boreInsulator',[0,0,.06],[0,0,.084],.039,.56);
  for(const [d,u,y,angle] of [[55.007,2.132,.199,.125],[56.194,2.136,.142,.046]]){
    const end=wall(d,u,y).sub([0,0,0],rotation(0,d<56?-.031:.142,angle));
    end.pin('boreMetal',[.063,0,0],[.023,0,0],.03,.73,10);
    end.pin('boreMetal',[.023,0,0],[-.002,0,0],.028,.94,6);
    end.pin('boreInsulator',[0,0,0],[-.012,0,0],.021,.39,10);
  }
  // One length of unsupported cable is sagging below the broken retaining clamp.
  sweep(k,'boreCable',[[54.96,2.132,.207],[55.142,2.11,.15],[55.316,2.067,-.031],
    [55.543,1.928,-.429],[55.791,1.901,-.61],[56.084,1.943,-.626],[56.45,2.054,-.423],
    [56.665,2.112,-.146],[56.824,2.29,.047],[56.82,2.393,.061]].map(v=>at(...v)),
    .0165,.79,{sides:8,steps:3});
  wall(55.63,1.963,-.382).block([0,0,0],[.42,.558,.153]);
  wall(56.072,1.981,-.493).block([0,0,0],[.484,.338,.178]);
  const pin=wall(56.812,2.355,.048);
  pin.box('boreMetal',[0,0,.019],[.102,.103,.069],.58,rotation(0,0,.192));
  for(const i of [-1,1])sweep(k,i<0?'boreCable':'boreYellow',[[56.16,2.135,.149],
    [56.249,2.125,.138+i*.013],[56.337,2.096,.11+i*.024],[56.353,2.088,.053+i*.022]].map(v=>at(...v)),
    .007,.61,{sides:6,steps:3,fractured:true});
  k.caster(()=>lightFixture(wall(51.542,2.302,1.642)));
}

// Hollow return, with both faces of the split and the thickness of the iron
// modelled. The first tooth of the break is the low point feeding the drip.
function brokenReturn(f){
  const teeth=[0,.034,.027,.066,.079,.058,.083,.084,.076,.102,.063,.093,.09,.052,.049,.031,.05,.008];
  const p=[],indices=[];
  for(const [ring,r] of [.055,.053,.043,.043].entries()){
    for(const [i,cut] of teeth.entries()){
      const a=i*2*Math.PI/teeth.length;
      const y=ring===0?.238:ring===3?.211:cut+(ring===2?.007:0);
      const radius=r+(i>0&&ring===1?.003*Math.sin(4*a+1):0);
      p.push(Math.sin(a)*radius,y,Math.cos(a)*radius);
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<teeth.length;i++){
    const n=teeth.length,a=j*n+i,b=j*n+(i+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setIndex(indices);
  const skin=geometry.toNonIndexed();
  skin.computeVertexNormals();
  f.put('borePipe',skin,[0,0,0],[1,1,1],.83);
  f.pin('boreInsulator',[0,.203,0],[0,.224,0],.044,.41,14);
  f.pin('borePipe',[0,.217,0],[0,.246,0],.062,1.05,14);
}

function valve(f){
  f.pin('borePipe',[-.126,0,0],[.126,0,0],.081,.95,14);
  for(const side of [-1,1]){
    for(const t of [.101,.143])f.pin('borePipe',[t*side,0,0],[(t+.033)*side,0,0],.113,.86,16);
    f.pin('boreInsulator',[.13*side,0,0],[.147*side,0,0],.105,.49,14);
    f.pin('borePipe',[.162*side,0,0],[.21*side,0,0],.068,1.17,12);
    for(let i=0;i<6;i++){
      const a=Math.PI/3*(i+.24),y=.089*Math.sin(a),z=.089*Math.cos(a);
      f.pin('boreMetal',[.089*side,y,z],[.19*side,y,z],.01,.86,6);
      f.pin('boreMetal',[.174*side,y,z],[.188*side,y,z],.016,.77,6);
    }
  }
  f.pin('borePipe',[0,0,.018],[0,0,.12],.068,.79,12);
  f.pin('borePipe',[0,0,.109],[0,0,.142],.085,1.02,12);
  f.pin('boreMetal',[0,0,.14],[0,0,.183],.046,.71,6);
  f.pin('boreMetal',[0,0,.18],[0,0,.288],.023,.96);
  for(const z of [.197,.216,.235])f.pin('boreMetal',[0,0,z],[0,0,z+.008],.026,.74,10);
  for(const sign of [-1,1]){
    f.pin('boreMetal',[.056*sign,0,.132],[.056*sign,0,.157],.012,1.06,6);
    f.pin('boreMetal',[0,.056*sign,.132],[0,.056*sign,.158],.012,.81,6);
  }
  const handle=f.sub([0,0,.282],rotation(-.048,0,.32));
  handle.put('boreYellow',new T.TorusGeometry(.132,.0145,8,24),[0,0,0],[1,1,1],1.04);
  handle.pin('boreYellow',[0,0,-.032],[0,0,.011],.035,.94,12);
  handle.pin('boreMetal',[0,0,.008],[0,0,.026],.02,1.07,6);
  for(let i=0;i<5;i++){
    const a=2*i*Math.PI/5;
    const spoke=handle.sub([0,0,0],rotation(0,0,a));
    spoke.line('boreYellow',[[0,.022,-.013],[-.012,.06,-.014],[-.015,.088,-.008],
      [0,.134,0]],.0095,.91,7,2);
  }
  f.block([0,0,.146],[.383,.33,.36]);
}

function hydrant(k,wall,at){
  const feed=wall(56.026,2.365,1.07);
  feed.pin('borePipe',[0,0,-.026],[0,0,.053],.118,.74,14);
  feed.pin('borePipe',[0,0,.047],[0,0,.101],.076,.92,12);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=.094*Math.sin(a),y=.094*Math.cos(a);
    feed.pin('boreMetal',[x,y,.05],[x,y,.067],.014,.78,6);
  }
  const path=[[56.026,2.298,1.07],[56.026,2.201,1.07],[56.059,2.117,1.07],
    [56.125,2.075,1.07],[56.401,2.075,1.07],[57.209,2.075,1.07],[57.772,2.075,1.07],
    [58.201,2.075,1.07],[58.362,2.075,1.07],[58.485,2.043,1.07],[58.571,1.985,1.07],
    [58.6,1.899,1.045],[58.6,1.819,.979],[58.6,1.785,.88],[58.6,1.785,.732]];
  sweep(k,'borePipe',path.map(v=>at(...v)),.053,.93,{sides:14,steps:3});
  for(const d of [56.52,57.386,58.203]){
    const mount=wall(d,2.365,1.07);
    mount.box('boreMetal',[0,0,.019],[.122,.297,.048],.61);
    mount.box('borePipe',[0,0,.142],[.06,.065,.218],.82);
    mount.pin('boreMetal',[-.024,0,.29],[.024,0,.29],.064,.87,12);
    mount.box('boreMetal',[0,.064,.289],[.047,.036,.089],.73);
    for(const y of [-.112,.112])mount.pin('boreMetal',[0,y,.039],[0,y,.059],.016,.93,6);
    mount.pin('boreMetal',[0,.066,.323],[0,.066,.349],.012,.91,6);
  }
  for(let i=0;i<5;i++)wall(56.301+i*.448,2.235,1.07).block([0,0,0],[.498,.135,.432]);
  k.caster(()=>valve(wall(57.77,2.075,1.07)));
  const tip=wall(58.6,1.785,.517);
  brokenReturn(tip);
  tip.block([.023,.296,-.026],[.185,.592,.201]);
  tip.block([.109,.515,-.191],[.346,.177,.312]);
}

export function boreUtilities(k,point,yaw){
  const at=(d,u,y)=>{const [x,s]=point(d,u);return [x,y,s]};
  function wall(d,u,y){
    const [x,s]=point(d,u);
    return frame(k,new V(x,y,-s),rotation(0,yaw(d)-Math.sign(u)*Math.PI*.5));
  }
  const panel=wall(54.31,-2.289,.392);
  // Preserve the measured fall of light behind the replacement assembly.
  // Collision, hinge angle and cable entries remain in this survey frame.
  k.caster(()=>cabinet(panel));
  cableDrop(k,wall,at,panel);
  conduits(k,wall,at);
  hydrant(k,wall,at);
}
