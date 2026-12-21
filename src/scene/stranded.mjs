// A disabled local electric car. Coordinates below are in its own frame:
// x is across the car, y rises from the wheel contacts, s = -z runs aft.
// The caller moves the complete object with one rigid transform.
import * as T from 'three';
import {seeded} from './kit.mjs';

function round(x,y,w,h,r,n=3){
  const ring=[];
  for(let i=0;i<4;i++){
    const sx=i===1||i===2?-1:1,sy=i>=2?-1:1;
    for(let j=0;j<=n;j++){
      const a=(i+j/n)*Math.PI/2;
      ring.push([x+sx*(w/2-r)+r*Math.cos(a),y+sy*(h/2-r)+r*Math.sin(a)]);
    }
  }
  return ring;
}
const disc=(x,y,r,n=18)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;
  return [x+r*Math.cos(a),y+r*Math.sin(a)];
});
function shop(k){
  const cylinders=new Map();
  const vec=([x,y,s])=>new T.Vector3(x,y,-s);
  const up=new T.Vector3(0,1,0);
  function box(mat,...args){k.tag('car'+mat);k.box(...args)}
  function plate(mat,axis,mid,d,path,holes=[],shade=1){
    k.tag('car'+mat);
    k.shape(path,axis,mid+(axis==='s'?d:-d)*.5,d,shade,holes);
  }
  function rod(mat,a,b,r,shade=1,n=7){
    let g=cylinders.get(n);
    if(!g){
      g=new T.CylinderGeometry(1,1,1,n);
      cylinders.set(n,g);
    }
    const A=vec(a),B=vec(b);
    const v=B.sub(A),L=v.length();
    const c=A.addScaledVector(v,.5);
    k.tag('car'+mat);
    k.put(g,c.x,c.y,-c.z,r,L,r,shade,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function cable(mat,path,r,shade=1,n=9,m=5){
    const spline=new T.CatmullRomCurve3(path.map(vec));
    const g=new T.TubeGeometry(spline,n,r,m,false);
    k.tag('car'+mat);k.put(g,0,0,0,1,1,1,shade);
  }
  function fastener(x,y,s,size=.011,shade=.92){
    rod('Frame',[x,y,s+.001],[x,y,s-.006],size,shade,6);
  }
  function bezel(mat,axis,mid,d,x,y,w,h,r,border,shade=1,n=3){
    const outer=round(x,y,w,h,r,n);
    const inner=round(x,y,w-border*2,h-border*2,Math.max(.004,r-border),n);
    plate(mat,axis,mid,d,outer,[inner],shade);
  }
  function cockDoor(draw,s){
    // The leading shoe stayed in its track as the top roller slipped free.
    const from=k.parts.length;
    draw();
    const hinge=new T.Matrix4().makeTranslation(1.237,1.079,-s)
      .multiply(new T.Matrix4().makeRotationX(.053))
      .multiply(new T.Matrix4().makeTranslation(-1.237,-1.079,s));
    for(const part of k.parts.slice(from))part.m.premultiply(hinge);
  }
  function rolledCorner(contour,dir,aft=false){
    // Collapse the outer skin into the corner stile along two separate
    // impact creases. The ends of the curved panel still meet the jambs.
    const damaged=dir>0&&!aft;
    const cross=new T.Shape(contour.map(([x,s])=>new T.Vector2(x,s)));
    const g=new T.ExtrudeGeometry(cross,{depth:2.346,steps:damaged?30:1,bevelEnabled:false});
    const pos=g.attributes.position;
    if(damaged)for(let i=0;i<pos.count;i++){
      const layer=Math.round(pos.getZ(i)*30/2.346);
      const h=.931+(layer<=26?.035*layer:.91+(layer-26)*.359);
      const u=pos.getX(i)-1.17,v=pos.getY(i)-.255;
      const r=Math.hypot(u,v),t=Math.atan2(u,-v);
      const f=h-1.235-.093*t-.014*Math.sin(8*t);
      const ridge=(d,w)=>Math.exp(-((d/w)**2));
      const w=Math.sin(t*2)**2;
      const dr=w*(.036*ridge(f,.143)+.047*ridge(f,.041)-.017*ridge(f-.103,.034)
        +.016*ridge(f+.251,.046)+.018*ridge(f-.221,.027))*(r>.21?1:.71);
      pos.setXYZ(i,1.17+u*(1-dr/r),.255+v*(1-dr/r),h-.931);
    }
    g.computeVertexNormals();
    // Share the face normals across the rolled skin only. Keep the cut
    // ends and thickness of the sheet sharp, as well as the cap seams.
    const norm=g.attributes.normal,groups=new Map();
    for(let i=0;i<pos.count;i++){
      const point=new T.Vector3().fromBufferAttribute(pos,i);
      const n=new T.Vector3().fromBufferAttribute(norm,i);
      const radial=new T.Vector3(point.x-1.17*dir,point.y-(aft?13.245:.255),0);
      if(Math.abs(n.dot(radial))<.008)continue;
      const key=point.toArray().join('/');
      const group=groups.get(key)||{sum:new T.Vector3(),ids:[]};
      group.sum.add(n);group.ids.push(i);groups.set(key,group);
    }
    for(const {sum,ids} of groups.values()){
      sum.normalize();
      for(const i of ids)norm.setXYZ(i,sum.x,sum.y,sum.z);
    }
    k.tag('carBody');k.put(g,0,.931,0,1,1,1,aft?.74:.958,[-Math.PI/2,0,0]);
  }
  return {box,plate,rod,cable,fastener,bezel,cockDoor,rolledCorner,caster:k.caster};
}

// Full-thickness sheet, window rebates and actual openings. The lower flanks
// curve through 90 degrees between the transverse and longitudinal sheets.
function shell(a){
  const {box,plate,bezel,rod}=a;
  const cab=round(0,2.351,2.382,1.242,.124,5);
  const winds=[-1,1].map(dir=>round(.601*dir,2.354,1.063,1.04,.105,5));
  const lamps=[-1,1].map(dir=>round(.893*dir,1.423,.494,.267,.105,4));
  const top=[[-1.17,.931],[1.17,.931],[1.17,3.266],[1.132,3.382],[1.02,3.465],
    [.78,3.51],[.32,3.551],[-.32,3.551],[-.78,3.51],[-1.02,3.465],[-1.132,3.382],[-1.17,3.266]];
  plate('Body','s',.045,.09,top,[...winds,...lamps]);
  plate('Body','s',13.45,.10,top,[],.62);
  // Shallow dark metal brow behind both rubber windscreen seals.
  plate('Dark','s',-.0125,.025,cab,winds,.66);
  bezel('Frame','s',-.025,.028,0,2.351,2.383,1.244,.132,.019,1.07,5);
  for(const dir of [-1,1]){
    const x=.601*dir;
    bezel('Rubber','s',.013,.10,x,2.354,1.103,1.08,.123,.042,.74,5);
    bezel('Frame','s',-.034,.013,x,2.354,1.078,1.055,.114,.009,.95,5);
    bezel('Rubber','s',-.042,.009,x,2.354,1.05,1.027,.104,.012,.83,5);
    const curve=[];
    const steps=dir>0?15:12;
    for(let i=0;i<=steps;i++){
      const t=Math.PI*.5*i/steps;
      curve.push([dir*(1.17+.255*Math.sin(t)),.255-.255*Math.cos(t)]);
    }
    for(let i=steps;i>=0;i--){
      const t=Math.PI*.5*i/steps;
      curve.push([dir*(1.17+.163*Math.sin(t)),.255-.163*Math.cos(t)]);
    }
    a.rolledCorner(curve,dir);
    a.rolledCorner(curve.map(([x,z])=>[x,13.5-z]),dir,true);
    box('Dark',dir*1.316,1.018,6.754,.196,.138,13.043,.82);
    box('Steel',dir*1.407,3.262,6.718,.069,.106,13.148,.91);
    box('Frame',dir*1.432,3.305,6.735,.033,.022,13.11,.77);
    rod('Steel',[1.44*dir,3.322,.17],[1.44*dir,3.322,13.274],.010,.95,6);
    // Faint longitudinal flutes below the painted belt, interrupted at sills.
    for(const [start,end] of [[.277,2.079],[3.57,6.57],[8.07,10.63],[12.13,13.201]]){
      for(let j=0;j<4;j++){
        const s=(start+end)/2;
        box('Steel',dir*1.429,1.094+j*.051,s,.022,.022,end-start,.67+j*.064,[0,0,.43*dir]);
      }
    }
  }
  const crown=[[-1.432,3.25],[-1.403,3.346],[-1.319,3.435],[-1.169,3.498],
    [-.931,3.55],[-.58,3.582],[-.241,3.596],[.241,3.596],[.58,3.582],[.931,3.55],
    [1.169,3.498],[1.319,3.435],[1.403,3.346],[1.432,3.25]];
  const band=[...crown,...crown.slice().reverse().map(([x,y])=>[x,y-.046])];
  plate('Steel','s',6.75,13.17,band,[],.73);
  for(const [end,flip] of [[.108,-1],[13.392,1]]){
    // Roof end closure stamped down the shoulder of the cab.
    const turned=[...crown,[1.119,3.206],[-1.119,3.206]];
    plate('Body','s',end,.114,turned,[],.9);
    plate('Frame','s',end+flip*.074,.034,band,[],.77);
  }
  for(const x of [-.77,-.52,-.27,.27,.52,.77]){
    box('Frame',x,3.602-.068*Math.abs(x)**2,6.69,.049,.032,12.948,.67);
  }
  for(const s of [1.31,5.54,10.78]){
    box('Dark',0,3.593,s,1.168,.075,1.187,.62);
    box('Steel',0,3.653,s,1.195,.062,1.221,.73);
    for(let j=-6;j<=6;j++)box('Frame',0,3.687,s+j*.076,1.088,.014,.046,.77,[-.38,0,0]);
  }
  box('Dark',0,.967,6.745,2.697,.157,13.252,.79);
  box('Frame',0,1.051,6.773,2.675,.038,13.375,.62);
}

// Front glazing is laminated. One pane retains a hole, the other has torn
// away from the seal. Amber and clear chips occupy different depth planes.
function windshield(a){
  const {plate,box,rod,cable,fastener}=a;
  const outer=round(-.601,2.354,1.036,1.016,.081,5);
  // Lamination tore in connected, uneven flakes. Subdivide the long edges
  // with small inward offsets to give the exposed glass a chipped silhouette.
  const breach=[[-.746,2.562],[-.694,2.544],[-.643,2.582],[-.574,2.577],[-.531,2.589],
    [-.522,2.651],[-.495,2.592],[-.427,2.557],[-.365,2.509],[-.334,2.469],[-.303,2.462],
    [-.342,2.412],[-.311,2.402],[-.341,2.376],[-.281,2.301],[-.41,2.333],
    [-.454,2.215],[-.501,2.26],[-.556,2.231],[-.613,2.184],[-.624,2.304],[-.652,2.351],
    [-.672,2.339],[-.703,2.42],[-.692,2.451],[-.759,2.483],[-.718,2.501]];
  const rnd=seeded(114552),loss=[];
  for(let i=0;i<breach.length;i++){
    const [x,y]=breach[i],[u,v]=breach[(i+1)%breach.length];
    const n=Math.ceil(Math.hypot(u-x,v-y)*63.);
    for(let j=0;j<n;j++){
      const w=j?.009*(rnd()-.5):0;
      loss.push([x+(u-x)*j/n+w,y+(v-y)*j/n-w*.62]);
    }
  }
  plate('Glass','s',.011,.011,outer,[loss],.67);
  // Islands remaining at the driver's gasket. Long points are bluntly chipped.
  const chips=[
    [[.143,2.844],[.276,2.708],[.254,2.764],[.335,2.794],[.334,2.773],[.444,2.716],
      [.486,2.761],[.712,2.641],[.663,2.742],[.747,2.789],[.856,2.804],[.901,2.732],
      [.95,2.774],[1.095,2.684],[1.084,2.831],[1.014,2.866],[.162,2.866]],
    [[.087,2.754],[.164,2.814],[.182,2.681],[.161,2.642],[.211,2.433],[.123,2.496],
      [.155,2.363],[.099,2.169],[.082,2.224]],
    [[1.118,2.608],[1.071,2.42],[1.032,2.49],[1.059,2.307],[1.018,2.198],[1.119,2.031]],
    [[.165,1.845],[.643,1.841],[.53,1.912],[.497,1.88],[.363,1.946],[.344,1.92],[.274,2.127],[.202,1.987]],
    [[.68,1.842],[1.078,1.879],[1.112,2.05],[.965,1.937],[.886,2.008],[.91,1.947],[.772,1.947]]
  ];
  for(const [i,p] of chips.entries())plate('Glass','s',.004+.006*i,.01,p,[],.86+i*.083);
  a.caster(()=>{
    // Wiper arms, link rods, hubs and the separate rubber blade.
    for(const dir of [-1,1]){
      const x0=.857*dir,y0=1.791;
      const x1=dir>0?.37:-.406,y1=dir>0?2.338:1.993;
      const dx=dir>0?.155:.302,dy=dir>0?.296:.063;
      rod('Frame',[x0,y0,.012],[x0,y0,-.077],.036,.78,14);
      rod('Dark',[x0,y0,-.067],[x0,y0,-.095],.026,.62,10);
      rod('Dark',[x0,y0,-.082],[x1,y1,-.094],.012,.56);
      rod('Frame',[x0-.029*dir,y0,.015],[x0-.029*dir,y0,-.085],.012,.7);
      rod('Frame',[x0-.029*dir,y0,-.079],[x1-.036*dir,y1,-.091],.005,.75);
      box('Dark',x1,y1,-.086,.067,.056,.028,.65,[0,0,dir>0?.53:.26]);
      rod('Rubber',[x1-dx,y1-dy,-.063],[x1+dx,y1+dy,-.063],.014,.79,6);
      for(const sign of [-1,1]){
        rod('Dark',[x1,y1,-.098],[x1+sign*.8*dx,y1+sign*.8*dy,-.068],.007,.63,5);
      }
      fastener(x0,y0,-.094,.012,.92);
    }
  });
  cable('Rubber',[[1.067,2.801,.071],[.947,2.778,.064],[.872,2.694,.045],[.834,2.349,.073],[.92,2.265,.054]],.0056,.49,12,5);
  // Guard lip and visor angled down towards the front.
  box('Teal',0,2.997,-.073,2.36,.041,.18,.81,[-.153,0,0]);
  box('Frame',0,2.978,-.161,2.358,.028,.012,1.02,[-.12,0,0]);
  box('Steel',0,1.71,-.032,2.305,.026,.077,.84,[.17,0,0]);
  for(const x of [-1.065,-.931,-.16,.155,.939,1.046])fastener(x,1.712,-.067,.008,.85);
}

// The destination is a physical roller cassette. Lettering comes from narrow
// enamel strokes in car coordinates, with no bitmap or screen-facing layer.
function identity(a){
  const {plate,bezel,fastener,box,rod}=a;
  const y=3.204;
  plate('Dark','s',-.036,.111,round(0,y,1.002,.337,.057,4),[],.42);
  bezel('Steel','s',-.049,.131,0,y,1.051,.38,.068,.032,.69,4);
  bezel('Rubber','s',-.092,.046,0,y,.99,.315,.043,.012,.67,3);
  // Korean '회송', unlit. Each loop has an actual hole.
  let layer=0;
  const stroke=(x0,y0,x1,y1,w=.016)=>{
    const x=(x0+x1)/2,h=(y0+y1)/2;
    box('Mark',x,y+h,-.0933-.00045*(layer++%4),Math.hypot(x1-x0,y1-y0)+.001,w,.004,.9,[0,0,Math.atan2(y1-y0,x1-x0)]);
  };
  const ring=(x,h,rx,ry)=>{
    const oval=(r,t)=>disc(0,0,1,16).map(([a,b])=>[x+a*r,y+h+b*t]);
    plate('Mark','s',-.0933,.004,oval(rx,ry),[oval(rx-.015,ry-.015)],.9);
  };
  // ㅎ + ㅚ
  stroke(-.252,.109,-.199,.109);
  stroke(-.298,.081,-.153,.081);
  ring(-.226,.021,.053,.037);
  stroke(-.226,-.023,-.226,-.064);
  stroke(-.315,-.071,-.134,-.071);
  stroke(-.109,.112,-.109,-.112,.018);
  // ㅅ + ㅗ + ㅇ
  stroke(.191,.111,.171,.073,.018);
  stroke(.171,.074,.098,.04,.018);
  stroke(.184,.081,.268,.041,.018);
  stroke(.185,.034,.185,.002);
  stroke(.08,-.004,.29,-.004);
  ring(.185,-.068,.073,.038);
  a.caster(()=>{
    for(const x of [-.486,.486])for(const h of [-.156,.156])fastener(x,y+h,-.114,.009);
  });
  a.caster(()=>{
    // Upper slotted ventilation on either side of the destination box.
    for(const dir of [-1,1]){
      const x=dir*.82;
      plate('Dark','s',-.011,.026,round(x,3.18,.447,.18,.026,2),[],.32);
      bezel('Frame','s',-.018,.021,x,3.18,.473,.204,.037,.015,.64,2);
      for(let j=-2;j<=2;j++)box('Frame',x,3.181+j*.031,-.033,.409,.012,.031,.9,[-.515,0,0]);
      for(const d of [-1,1])fastener(x+.223*d,3.18,-.028,.008,.86);
      rod('Frame',[dir*1.092,3.07,.003],[dir*1.092,3.07,-.033],.022,.75,8);
    }
  });
  // The low number plate has raised, condensed numerals.
  const y0=1.43;
  plate('Teal','s',-.015,.031,round(0,y0,.872,.292,.041,3),[],.561);
  bezel('Frame','s',-.033,.021,0,y0,.875,.295,.045,.01,.922,3);
  a.caster(()=>{
    for(const x of [-.391,.391])for(const h of [-.102,.102])fastener(x,y0+h,-.035,.012);
  });
  const bar=(x0,y0,x1,y1,w=.027)=>{
    box('Mark',(x0+x1)/2,(y0+y1)/2,-.0324-.00054*(layer++%4),Math.hypot(x1-x0,y1-y0)+.004,w,.0048,.99,[0,0,Math.atan2(y1-y0,x1-x0)]);
  };
  const yT=y0+.087,yB=y0-.087;
  const [A,B,C,D]=[-.251,-.088,.078,.249];
  bar(A+.031,yB,A+.031,yT);bar(A+.019,yT,A-.057,y0-.024);bar(A-.063,y0-.028,A+.069,y0-.028);
  bar(B+.013,yB,B+.013,yT);bar(B-.03,yT-.026,B+.009,yT);
  bezel('Mark','s',-.0324,.0048,C,y0,.124,.204,.051,.027,.993,4);
  bar(D-.062,yT,D+.063,yT);bar(D+.049,yT-.006,D-.026,yB);
}
// Recessed headlamp buckets. One still has fluted glass. In the other the
// reflector has fallen inwards, leaving the socket and a dangling lead.
function signals(a){
  const {plate,bezel,rod,box,cable,fastener}=a;
  for(const dir of [-1,1]){
    const xc=.893*dir,y=1.423,x=dir*.974,m=dir*.765;
    bezel('Dark','s',.03,.109,xc,y,.546,.318,.112,.035,.71,4);
    plate('Rubber','s',.053,.044,round(xc,y,.5,.273,.104,4),[disc(x,y,.114,20),disc(m,y,.061,14)],.78);
    plate('Steel','s',-.001,.061,disc(x,y,.125,22),[disc(x,y,.106,22)],.91);
    plate('Dark','s',.003,.086,disc(x,y,.11,22),[disc(x,y,.098,22)],.81);
    plate('Frame','s',-.003,.075,disc(m,y,.071,16),[disc(m,y,.052,16)],.73);
    rod('Lamp',[m,y,-.032],[m,y,.031],.052,.48,16);
    for(const sign of [-1,1]){
      fastener(m,y+sign*.113,-.015,.009);
      fastener(x+sign*.115,y,-.03,.007);
    }
    if(dir<0){
      rod('Lamp',[x,y,-.022],[x,y,.017],.097,.91,22);
      plate('Frame','s',-.035,.014,disc(x,y,.109,22),[disc(x,y,.096,22)],1.04);
      // Ribbed glass lens. The fine striations are resolved in the material.
      for(let j=-2;j<=2;j++){
        const dx=j*.033,r=Math.sqrt(.095**2-dx**2);
        rod('Lamp',[x+dx,y-r,-.021],[x+dx,y+r,-.021],.0035,.77,5);
      }
    }else{
      rod('Rubber',[x,y,.099],[x,y,.152],.12,.484,18);
      plate('Rust','s',.051,.115,disc(x,y,.102,20),[disc(x,y,.093,20)],.81);
      rod('Frame',[x,y,.151],[x-.025,y-.012,.061],.032,.541,8);
      rod('Dark',[x-.025,y-.012,.073],[x-.022,y-.014,.036],.022,.47,8);
      plate('Glass','s',-.014,.008,[[x-.089,y+.041],[x-.049,y+.089],[x+.015,y+.097],[x-.005,y+.076],[x-.028,y+.079],[x-.018,y+.035],[x-.067,y+.056]],[],1.05);
      cable('Rubber',[[x+.012,y-.036,.089],[x+.056,y-.016,-.054],[x+.058,y-.088,-.078],[x-.013,y-.24,-.051],[x-.071,y-.305,-.073]],.006,.41,12);
      cable('Stripe',[[x+.05,y-.01,.09],[x+.062,y-.019,-.054],[x+.071,y-.084,-.075],[x+.009,y-.23,-.071],[x-.024,y-.23,-.08]],.0036,.75,10);
    }
    // Remnants of the folded valance, and the bolts formerly carrying a logo.
    const left=dir*.541;
    for(const h of [1.291,1.426,1.562])fastener(left,h,0,.012,.82);
    box('Frame',dir*.86,1.125,-.049,.657,.066,.158,.74,[.25,0,0]);
    for(let i=0;i<4;i++)box('Dark',dir*(.64+i*.151),1.123,-.126,.038,.062,.011,.81,[.255,0,0]);
  }
}

function runningGear(a){
  const {rod,plate,box,cable,fastener}=a;
  a.caster(()=>{
    // The shank, knuckle and brake lines stand clear of the crash beam.
    box('Rust',0,.711,-.027,.957,.28,.21,.68);
    box('Steel',0,.692,-.229,.305,.221,.335,.42);
    plate('Dark','s',-.391,.076,round(0,.682,.465,.309,.043,2),[],.83);
    plate('Rust','s',-.445,.091,round(0,.684,.378,.252,.024,2),[disc(-.056,.677,.063,8)],.7);
    plate('Frame','y',.698,.139,[[-.145,-.427],[-.207,-.474],[-.209,-.551],[-.112,-.58],
      [-.038,-.553],[-.041,-.523],[.041,-.523],[.068,-.568],[.179,-.553],[.187,-.438]],[],.614);
    rod('Dark',[-.117,.568,-.514],[-.117,.803,-.514],.041,.76,10);
    box('Frame',0,.506,-.174,.446,.044,.279,.61,[.122,0,0]);
    box('Rubber',0,.883,-.227,.214,.085,.158,.53);
  });
  for(const dir of [-1,1]){
    a.caster(()=>{
      const p=dir*.271;
      for(const y of [.578,.79])fastener(dir*.197,y,-.431,.021,.75);
      box('Frame',p,.787,-.123,.152,.151,.154,.6);
      rod('Steel',[p,.786,-.211],[p,.791,-.133],.055,.71,10);
      rod('Rust',[p,.805,-.187],[p,.664,-.264],.029,.83,7);
      const xn=dir*.833;
      cable('Rubber',[[p,.691,-.25],[dir*.32,.498,-.32],[.524*dir,dir>0?.203:.27,-.264],
        [dir*.716,dir>0?.344:.511,-.122],[xn,.631,.092]],.028,.57,17,7);
      rod('Frame',[.832*dir,.638,.093],[.774*dir,.482,-.042],.047,.738,9);
      // Bent steps. One corner hangs below the other after the derailment.
      const twist=dir<0?.131:-.028;
      box('Dark',dir*.861,.875,-.016,1.042,.15,.274,.98,[.085,0,twist]);
      box('Steel',dir*.884,.873,-.156,.977,.098,.035,.75,[.07,0,twist]);
      for(let j=0;j<3;j++){
        const x=dir*(.513+j*.356);
        fastener(x,.876+twist*(x-dir*.86),-.176,.017,.82);
      }
      const contour=dir>0?
        [[.467,.826],[1.33,.821],[1.29,.578],[1.12,.352],[.803,.368],[.498,.639]]:
        [[-1.281,.768],[-.548,.901],[-.63,.658],[-.792,.467],[-1.036,.396],[-1.174,.279]];
      plate('Dark','s',.076,.107,contour,[],.823);
      for(let i=0;i<4;i++){
        const x=dir*(.801+i*.118);
        box('Frame',x,.605+.037*dir,.02,.021,.224,.026,.51,[0,0,.198*dir]);
      }
      rod('Rust',[dir*1.265,.79,.11],[dir*1.271,.444,-.168],.027,.72,8);
      box('Frame',dir*1.194,.428,-.158,.195,.037,.182,.825,[.212,0,twist*1.3]);
    });
    box('Steel',dir*1.088,.837,6.81,.194,.19,12.593,.633);
    for(const s of [1.063,2.057,3.862,5.34,7.71,9.817,11.635])
      box('Frame',dir*1.226,.884,s,.202,.147,.116,.82);
    // Covered equipment lockers under the side sill.
    for(const [s,d] of [[4.87,1.672],[6.41,1.172],[8.462,2.439]]){
      box('Dark',dir*.91,.596,s,.541,.495,d,.718);
      a.caster(()=>{
        box('Frame',dir*1.191,.607,s,.044,.388,d-.052,.63);
        for(let j=0;j<4;j++)box('Dark',dir*1.22,.618+j*.038,s,.024,.017,d-.197,.84,[0,0,.294*dir]);
        for(const side of [-1,1])box('Rust',dir*1.224,.552,s+side*(.5*d-.12),.026,.34,.034,.81);
      });
    }
  }
  a.caster(()=>{
    for(const [base,tilt] of [[2.28,.051],[11.432,-.014]]){
      // Exposed wheelsets, loosely aligned with the derailed bogie.
      const near=base<4;
      const yaw=(x,s)=>[x*Math.cos(tilt)-(s-base)*Math.sin(tilt),s+(x*Math.sin(tilt))];
      box('Dark',0,.601,base,1.321,.444,2.27,.481,[0,tilt,0]);
      for(const s of [base-.753,base+.753]){
        const axle=(x,y=.336)=>{
          const [u,v]=yaw(x,s);return [u,y,v];
        };
        rod('Steel',axle(-.97),axle(.97),.086,.515,10);
        for(const dir of [-1,1]){
          const c=x=>axle(x*dir);
          const n=near?18:10;
          rod('Rust',c(.638),c(.739),.346,.817,n);
          rod('Frame',c(.664),c(.787),.332,.824,n);
          rod('Dark',c(.757),c(.821),.25,.482,n);
          rod('Steel',c(.742),c(.882),.142,.628,12);
          rod('Rust',c(.845),c(.945),.084,.647,8);
          const [x,,z]=c(1.014);
          box('Dark',x,.418,z,.187,.273,.281,.724);
          box('Steel',x+dir*.095,.403,z,.048,.184,.212,.603);
          if(near&&dir>0)for(const j of [-1,1])for(const l of [-1,1]){
            rod('Frame',[x+.124,.4+.071*j,z+.071*l],[x+.142,.4+.071*j,z+.071*l],.021,.81,6);
          }
        }
      }
      for(const dir of [-1,1]){
        box('Frame',dir*1.003,.578,base+dir*tilt,.192,.164,2.307,.674,[0,tilt,0]);
        rod('Dark',[dir*1.118,.62,base-.461],[dir*1.118,.384,base+.734],.066,.582,8);
        for(const sign of [-1,1]){
          const x=dir*.987,z=base+.481*sign;
          rod('Steel',[x,.597,z],[x,.836,z],.098,.63,8);
          if(near&&dir>0){
            for(let j=0;j<4;j++)rod('Dark',[x,.624+j*.058,z],[x,.651+j*.058,z],.123,.841,10);
          }
        }
      }
    }
  });

}
// The same components build both sides. Exterior is toward sign * x.
// The first door on the exposed side has slipped its rail. Sight lines
// through that opening and the broken windows reach the opposite benches.
function sides(a){
  const {box,plate,rod,cable,bezel}=a;
  const doors=[2.82,7.32,11.38];
  const windows=[[4.34,1.354],[5.807,1.347],[8.745,1.105],[9.974,1.106],[12.675,.872]];
  for(const dir of [1,-1]){
    // Rectangular stroke-drawn seam around the separate driver's door.
    const slot=round(1.542,2.324,.552,.932,.081,3);
    const observation=round(.671,2.346,.581,1.06,.06,3);
    const coat=windows.map(([s,w])=>round(s,2.294,w,1.02,.071,3));
    // Side sheet has actual apertures at the glazed fields. Door casings are
    // full-height cutouts, with uninterrupted rails running above the heads.
    const edge=[[.255,1.01]];
    for(const s of doors){
      edge.push([s-.716,1.01],[s-.716,3.079],[s+.716,3.079],[s+.716,1.01]);
    }
    edge.push([13.245,1.01],[13.245,3.27],[.255,3.27]);
    plate('Body','x',dir*1.383,.084,edge,[slot,observation,...coat],dir>0?.953:.813);
    a.caster(()=>{
      bezel('Frame','x',dir*1.428,.02,1.542,2.026,.871,1.965,.042,.012,.676,2);
    });
    bezel('Rubber','x',dir*1.429,.022,1.542,2.324,.601,.981,.091,.052,.756,3);
    bezel('Steel','x',dir*1.442,.007,1.542,2.324,.576,.957,.082,.009,.741,3);
    bezel('Rubber','x',dir*1.427,.023,.671,2.346,.634,1.113,.099,.047,.708,3);
    bezel('Steel','x',dir*1.442,.011,.671,2.346,.614,1.093,.084,.012,.9,3);
    a.caster(()=>{
      for(const h of [1.276,2.055,2.809]){
        box('Frame',dir*1.43,h,1.104,.027,.153,.08,.78);
        rod('Steel',[dir*1.453,h-.058,1.103],[dir*1.453,h+.058,1.103],.018,.733,6);
      }
      box('Dark',dir*1.432,1.66,1.891,.028,.188,.136,.612);
      box('Steel',dir*1.46,1.699,1.868,.042,.036,.161,.91,[.061,0,0]);
    });
    if(dir<0){
      plate('Glass','x',-1.394,.01,slot,[],.763);
      plate('Glass','x',-1.392,.012,observation,[],.721);
    }else{
      // Shards stay gripped by their gaskets. The gaps are open.
      plate('Glass','x',1.419,.009,[[.392,2.801],[.444,2.874],[.908,2.874],[.948,2.833],
        [.938,2.614],[.797,2.734],[.772,2.611],[.743,2.706],[.618,2.571],[.562,2.679],[.429,2.562]],[],.901);
      plate('Glass','x',1.416,.008,[[.391,2.308],[.523,2.001],[.567,2.072],[.646,1.923],
        [.834,1.984],[.948,2.183],[.962,1.842],[.412,1.839]],[],.66);
      plate('Glass','x',1.392,.011,slot,[[[1.283,2.619],[1.438,2.63],[1.59,2.741],[1.606,2.662],
        [1.731,2.613],[1.768,2.556],[1.723,2.361],[1.779,2.135],[1.652,2.233],[1.635,2.103],
        [1.49,2.046],[1.425,1.943],[1.439,2.129],[1.292,2.276],[1.335,2.487]]],.729);
      rod('Steel',[1.379,2.53,.401],[1.379,2.46,.95],.015,.68,6);
      a.caster(()=>{
        // The grab rail has peeled away at the lower mount.
        for(const s of [.311,1.028]){
          const reach=s<.6?1.539:1.434;
          box('Rust',1.438,1.7,s,.029,.084,.047,.807);
          box('Rust',1.438,1.159,s,.029,.08,.053,.688);
          cable('Frame',[[1.436,1.7,s],[1.506,1.689,s],[1.513,1.633,s-.002],
            [1.511,1.218,s+.011],[reach,1.145,s+(s<.6?.032:.012)]],.013,.936,12,6);
        }
      });
    }
    for(const [j,[s,w]] of windows.entries()){
      const near=dir===1&&j<2;
      bezel('Rubber','x',dir*1.421,.035,s,2.294,w+.046,1.064,.087,.042,.756,near?4:2);
      bezel('Frame','x',dir*1.442,.012,s,2.294,w+.037,1.057,.086,.018,.909,near?4:2);
      if(dir<0||j>1)plate('Glass','x',dir*1.397,.012,coat[j],[],j===3?.716:.552);
      else if(j===0){
        plate('Glass','x',1.403,.01,[[s-.642,2.652],[s-.592,2.785],[s+.59,2.785],
          [s+.651,2.734],[s+.662,2.522],[s+.568,2.397],[s+.052,2.47],[s-.044,2.56],[s-.107,2.472],
          [s-.137,2.614],[s-.204,2.576],[s-.31,2.672],[s-.36,2.582],[s-.594,2.63]],[],.885);
        plate('Glass','x',1.402,.009,[[s-.655,2.002],[s-.566,2.049],[s-.437,1.852],[s-.093,1.866],
          [s-.112,1.829],[s+.117,1.844],[s+.256,1.963],[s+.308,1.875],[s+.557,1.937],
          [s+.652,2.203],[s+.642,1.798],[s-.618,1.798]],[],.78);
      }
      const swing=near&&j===0?.063:0;
      box('Steel',dir*1.419,2.515,s,.036,.057,w+.017,.764,[swing,0,0]);
      box('Frame',dir*1.401,1.774,s,.078,.037,w+.022,.786);
      if(near){
        box('Dark',dir*1.441,2.518,s+.371,.019,.04,.154,.73,[swing,0,0]);
        for(const side of [-1,1])for(const h of [1.832,2.758]){
          const z=s+side*(w/2-.009);
          rod('Steel',[dir*1.434,h,z],[dir*1.451,h,z],.009,.91,5);
        }
      }
    }
    for(const [index,center] of doors.entries()){
      const broken=dir>0&&index===0;
      const single=(sign)=>{
        const loose=broken&&sign===1;
        const s=center+sign*(broken?(loose?.607:.623):.356);
        // These doors slide behind the body, never through the jamb.
        const x=dir*(loose?1.237:broken?1.284:1.371);
        const y=2.042,z=s,hole=round(z,2.419,.452,.914,.069,3);
        const skin=round(z,y,.698,1.951,.015,1);
        plate('Body','x',x,.064,skin,[hole],broken?.78:.874);
        bezel('Rubber','x',x+dir*.032,.022,z,2.419,.486,.946,.083,.041,.683,2);
        if(!loose)plate('Glass','x',x,.009,hole,[],.671);
        box('Rubber',x,2.04,z-sign*.3505,.084,1.955,.011,.589);
        box('Steel',x+dir*.021,1.118,z,.036,.082,.684,.849);
        a.caster(()=>{
          if(index===0){
            box('Steel',x+dir*.034,1.537,z-sign*.25,.015,.214,.073,.847);
            box('Dark',x+dir*.043,1.538,z-sign*.245,.018,.157,.049,.46);
            box('Frame',x+dir*.067,1.539,z-sign*.236,.027,.192,.022,.662);
            for(const d of [-1,1])box('Steel',x+dir*.045,1.539+d*.086,z-sign*.246,.061,.021,.037,.72);
          }
        });
      };
      single(-1);
      if(broken)a.cockDoor(()=>single(1),center+.255);
      else single(1);
      box('Dark',dir*1.373,3.043,center,.145,.11,1.439,.558);
      box('Steel',dir*1.431,3.093,center,.083,.068,1.521,.903);
      box('Steel',dir*1.315,1.034,center,.264,.077,1.504,.806);
      for(const d of [-1,1]){
        box('Rubber',dir*1.376,2.046,center+d*.709,.105,1.985,.026,.737);
        box('Frame',dir*1.424,2.051,center+d*.739,.027,1.979,.028,.811);
      }
      if(broken){
        a.caster(()=>{
          for(let j=0;j<4;j++){
            box('Dark',1.289+j*.036,1.074,center,.012,.007,1.421,.66);
          }
          for(const h of [1.24,1.689,2.716,2.978]){
            for(const d of [-1,1]){
              const s=center+d*.739;
              rod('Steel',[1.43,h,s],[1.445,h,s],.009,.88,6);
            }
          }
          // The emergency release box on the forward jamb lost its cover.
          box('Dark',1.439,2.221,2.037,.033,.203,.071,.58);
          box('Rust',1.453,2.231,2.037,.017,.162,.059,.74);
          box('Rubber',1.466,2.227,2.037,.013,.125,.046,.51);
          rod('Stripe',[1.46,2.236,2.037],[1.497,2.22,2.037],.014,.793,6);
          rod('Dark',[1.497,2.218,2.037],[1.491,2.166,2.037],.013,.74,7);
        });
        const bar=2.764;
        box('Teal',1.45,3.158,bar,.024,.106,.213,.72);
        box('Mark',1.463,3.158,bar-.034,.009,.068,.009,.97);
        box('Mark',1.463,3.157,bar+.039,.009,.066,.011,.97);
        box('Mark',1.463,3.15,bar,.009,.009,.025,.97);
        a.caster(()=>{
          // A torn strip of weather seal curling into the yawning door.
          cable('Rubber',[[1.23,2.991,3.064],[1.284,2.87,3.078],[1.375,2.63,3.033],
            [1.33,2.376,2.931],[1.257,2.297,2.811]],.017,.71,14,6);
        });
        cable('Rust',[[1.335,3.013,2.422],[1.321,2.873,2.436],[1.302,2.816,2.517],
          [1.334,2.882,2.708],[1.326,2.981,2.757]],.007,.56,13,5);
        a.caster(()=>{
          box('Stripe',1.417,1.102,center,.11,.01,1.017,.72,[.047,-.074,0]);
          box('Frame',1.411,1.083,center,.138,.038,1.152,.865,[.047,-.074,0]);
        });
        box('Dark',1.386,.905,center,.242,.077,1.248,.68,[.031,0,-.074]);
      }
    }
  }
}
// Through the missing glass the top of the old speedometer binnacle and
// the brake handle sit above the sill. The cab opens into the saloon.
function cabin(a){
  const {plate,box,bezel,rod,cable,fastener}=a;
  const seat=.574;
  const consoleSide=[[.112,1.075],[.602,1.075],[.592,1.447],[.699,1.633],
    [.673,1.715],[.514,1.719],[.336,1.87],[.161,1.876],[.114,1.787]];
  plate('Dark','x',.041,2.393,consoleSide,[],.74);
  plate('Teal','x',.738,.887,[[.133,1.797],[.173,1.903],[.356,1.901],[.532,1.745],
    [.693,1.737],[.676,1.686],[.113,1.707]],[],.636);
  a.caster(()=>{
    // Shroud, inclined meter faces and two shorter gauges facing the driver.
    box('Rubber',.565,1.888,.286,.509,.077,.251,.69,[-.149,0,0]);
    for(const [x,r,h] of [[.557,.096,1.817],[.739,.055,1.795],[.376,.055,1.795]]){
      rod('Steel',[x,h,.407],[x,h+.027,.455],r,.65,14);
      rod('Dark',[x,h+.028,.455],[x,h+.031,.463],r*.86,.41,14);
      rod('Mark',[x,h+.031,.469],[x-r*.52,h+.031+r*.367,.463-r*.279],.003,.76,5);
    }
    for(const x of [.06,.106,.152,.198,.244]){
      rod('Frame',[x,1.706,.566],[x,1.748,.576],.015,.671);
      box(x===.106?'Stripe':'Rubber',x,1.764,.577,.03,.028,.047,.68,[-.117,0,0]);
    }
    rod('Dark',[.926,1.725,.554],[.926,1.788,.554],.076,.65,11);
    rod('Frame',[.926,1.779,.554],[.921,1.946,.508],.017,.84);
    rod('Rubber',[.881,1.932,.516],[.999,1.959,.498],.026,.66,8);
    box('Frame',-.792,1.901,.295,.422,.092,.264,.663,[.075,-.134,.024]);
    box('Dark',-.79,1.958,.301,.376,.044,.241,.78,[.094,-.131,.029]);
    cable('Rubber',[[-.781,1.923,.283],[-.545,1.875,.26],[-.362,1.917,.158],
      [-.191,1.833,.468],[-.254,1.633,.771],[-.236,1.338,.736]],.01,.63,14);
    // Driver's sprung seat. Seat and back cushions have curved edges.
    rod('Steel',[seat,1.059,1.207],[seat,1.475,1.207],.077,.452,10);
    box('Dark',seat,1.461,1.217,.42,.107,.418,.81);
    plate('Seat','x',seat,.49,round(1.196,1.561,.483,.134,.057),[],.661);
    plate('Dark','s',1.442,.105,round(seat,1.882,.466,.652,.077),[],.637);
    plate('Seat','s',1.388,.076,round(seat,1.914,.461,.617,.085),[],.931);
    for(const sign of [-1,1]){
      const x=seat+sign*.109;
      rod('Steel',[x,2.183,1.407],[x,2.316,1.407],.012,.79,6);
      const side=seat+sign*.269;
      rod('Frame',[side,1.553,1.394],[side,1.736,1.338],.018,.551,6);
      box('Rubber',side,1.753,1.223,.066,.049,.289,.67);
    }
    plate('Seat','s',1.404,.122,round(seat,2.334,.334,.174,.06),[],.753);
  });
  // Half open service passage. The sight line through the partition continues
  // through the length of the car instead of stopping at a false black panel.
  const window=round(-.964,2.257,.471,.647,.042,2);
  const bulkhead=[[-1.338,1.064],[-.62,1.064],[-.62,2.998],[.092,2.998],
    [.092,1.064],[1.181,1.064],[1.181,3.266],[-1.338,3.266]];
  plate('Frame','s',1.934,.068,bulkhead,[window],.633);
  bezel('Dark','s',1.894,.04,-.964,2.257,.523,.703,.065,.042,.712,2);
  plate('Glass','s',1.905,.008,window,[],.525);
  for(const x of [-.621,.097])box('Steel',x,2.032,1.926,.046,1.94,.107,.75);
  box('Teal',.583,2.744,1.885,.899,.18,.051,.689);
  box('Dark',.729,2.343,1.871,.392,.387,.08,.745);
  for(let j=0;j<6;j++)box('Frame',.73,2.267+j*.03,1.811,.277,.014,.05,.746,[-.46,0,0]);
  for(const x of [.561,.896])for(const y of [2.171,2.506])fastener(x,y,1.831,.008,.741);
  cable('Rubber',[[.609,2.532,1.833],[.617,2.699,1.827],[.451,2.88,1.832],[.453,3.263,1.829]],.011,.647);
  box('Steel',0,3.257,6.762,2.688,.063,13.309,.579);
  a.caster(()=>{
    box('Dark',.283,3.194,.701,1.108,.088,.233,.709);
    rod('Mark',[-.194,3.154,.698],[.76,3.154,.698],.024,.683,8);
    for(const x of [-.226,.793])box('Frame',x,3.169,.698,.05,.087,.082,.68);
  });
  // A failed headlining panel exposes the cable loom above the driver.
  for(const [i,m] of ['Rubber','Dark','Stripe'].entries()){
    cable(m,[[.972,3.243,.468+i*.018],[.831,2.967,.709],[.517,2.695-i*.061,.731-i*.014],
      [.347,2.705-i*.04,.647],[.207,3.227,.569+i*.043]],.012-i*.0029,.636,15);
  }
  const random=seeded(4107);
  for(let j=0;j<48;j++){
    const x=(random()-.5)*1.866,s=2.251+1.231*random();
    const r=.009+random()**2*.068;
    plate(j%3?'Glass':j%2?'Rust':'Dark','y',1.073+random()*.006,.005,
      [[x,s],[x+r,s+.23*r],[x+.54*r,s+.73*r],[x-.34*r,s+.5*r]],[],.59+.48*random());
  }
  for(let j=0;j<14;j++){
    const x=random()*.419+.304,s=.182+random()*.217,r=.012+.042*random();
    const h=1.935-(s-.286)*.151;
    box(j%4?'Glass':'Frame',x,h+.006*random(),s,r,.006,r*.521,.96,[.28,random()*4,.098]);
  }
}

function saloon(a){
  const {plate,box,rod,cable}=a;
  const bays=[[3.868,6.386,5],[8.265,10.437,4],[12.253,13.211,2]];
  for(const dir of [-1,1]){
    const x=dir*.725;
    rod('Steel',[x,2.999,2.081],[x,2.999,13.304],.019,.725,7);
    box('Dark',dir*1.213,3.137,7.644,.284,.184,11.396,.79);
    for(const s of [2.109,4.496,6.98,9.394,11.51,13.283])
      rod('Frame',[x,2.989,s],[x,3.24,s],.017,.697,6);
    a.caster(()=>{
      for(const [first,last,count] of bays){
        const width=(last-first)/count;
        box('Dark',dir*1.12,1.303,(first+last)*.5,.438,.394,last-first,.687);
        box('Steel',dir*.882,1.421,(first+last)*.5,.085,.078,last-first-.011,.697);
        for(let i=0;i<count;i++){
          const s=first+(i+.5)*width;
          const shade=.827+.065*Math.sin(44*s);
          // Each seat is made from two pressed cushions with open seams.
          const profile=[[.826,1.457],[.812,1.503],[.839,1.548],[.911,1.561],
            [1.159,1.531],[1.249,1.536],[1.257,1.461]];
          const back=[[1.116,1.516],[1.228,1.969],[1.275,1.998],[1.339,1.984],
            [1.337,1.49],[1.153,1.476]];
          for(const p of [profile,back])
            plate('Seat','s',s,width-(p===profile?.013:.019),p.map(([u,h])=>[dir*u,h]),[],shade);
          box('Teal',dir*1.274,1.994,s,.099,.019,width-.023,.862);
          if(dir===1&&i%2===0&&first>4)continue;
          const drift=.027*Math.cos(s*4.792);
          const h=i%3===2?2.667:2.721;
          box('Rubber',x,(h+3.012)*.5,s+drift*.5,.019,3.012-h,.032,.78,[Math.atan2(-drift,3.012-h),0,0]);
          box('Steel',x,h+.022,s+drift,.028,.047,.047,.78);
          // Triangular grips with rounded handles, clamped to the strap.
          const grip=[[0,0],[-.033,-.008],[-.088,-.093],[-.088,-.12],
            [-.068,-.13],[.068,-.13],[.088,-.12],[.088,-.093],[.033,-.008]];
          const cut=[[0,-.027],[-.017,-.035],[-.065,-.107],[.065,-.107],[.017,-.035]];
          const shift=([u,y])=>[s+drift+u,y+h];
          plate('Mark','x',x,.025,grip.map(shift),[cut.map(shift)],.814);
        }
        for(const s of [first-.046,last+.046]){
          const path=[[dir*1.278,1.339,s],[dir*.838,1.392,s],[dir*.744,1.607,s],
            [dir*.738,2.183,s],[x,2.96,s],[x,3.224,s]];
          cable('Steel',path,.017,.866,first<4?13:8,6);
          box('Frame',dir*1.012,1.568,s,.384,.379,.047,.622);
          rod('Steel',[dir*.731,1.783,s],[dir*1.295,1.783,s],.018,.843,6);
        }
      }
      for(const s of [3.912,6.986,10.086,12.397]){
        box('Frame',dir*.414,3.204,s,.211,.057,1.62,.71);
        box('Mark',dir*.414,3.162,s,.172,.054,1.551,.646);
      }
    });
  }
  cable('Rubber',[[.513,3.188,3.58],[.41,2.83,3.322],[.387,2.489,3.408],[.493,2.332,3.463],
    [.547,2.193,3.433],[.529,2.104,3.424]],.009,.72,13,5);
  box('Teal',.316,1.101,4.161,.301,.061,.817,.716,[.001,-.374,.001]);
}
export function stranded(k){
  const a=shop(k);
  shell(a);
  windshield(a);
  identity(a);
  k.caster(()=>signals(a));
  runningGear(a);
  sides(a);
  cabin(a);
  saloon(a);
}
