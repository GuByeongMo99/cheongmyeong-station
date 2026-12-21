import * as T from 'three';
import {detailHistory} from './screen.mjs';
import {pierLocal} from '../scene/pier-plan.mjs';

// A strip of the wharf costs one draw once all its small fittings are
// below their final LOD. Keep the real end-of-chain meshes, including
// hollow members. Only gather referenced vertices. No 2D cards or depth
// bias; the shipping collision and occlusion fields stay in world space.
export function collectStrip(entries,level=3,distant=null){
  const g=new T.BufferGeometry(),vertices=[],normals=[],colors=[],mark=[],uv=[],idx=[];
  const p=new T.Vector3(),n=p.clone(),matrix=new T.Matrix3();
  for(const {row,mesh,radius,id:key} of entries){
    const {index,attributes:a}=row[radius<.31?3:level],remap=new Int32Array(a.position.count);
    matrix.getNormalMatrix(mesh.matrix);
    for(const i of distant?.[key]??index.array){
      if(remap[i]===0){
        p.fromBufferAttribute(a.position,i).applyMatrix4(mesh.matrix);
        n.fromBufferAttribute(a.normal,i).applyNormalMatrix(matrix);
        vertices.push(p.x,p.y,p.z);
        normals.push(Math.round(127*n.x),Math.round(127*n.y),Math.round(127*n.z));
        const id=a.alloy.getW(i),occlusion=.15+.85*a.contact.getX(i);
        const energy=id===21?.683:id===25?.688:id===23?.867:.898;
        for(const v of [a.alloy.getX(i),a.alloy.getY(i),a.alloy.getZ(i)])
          colors.push(Math.min(255,Math.round(255*Math.sqrt(Math.max(0,v*energy)))));
        colors.push(Math.round(occlusion*255));
        const badge=a.stamp.getY(i);
        let x=a.uv.getX(i),y=a.uv.getY(i);
        const ticket=badge>=201,plate=badge>=101&&!ticket;
        const label=badge>=501?(badge>=601?5:3)+Number(!(badge&1)):0;
        if(plate){
          const big=badge<=104,n=badge-(big?101:105),cols=big?2:4,w=2048/cols;
          x=(w*(n%cols)+8+x*(w-16))/2048;
          y=((big?0:512)+Math.floor(n/cols)*256+8+y*240)/2048;
        }
        uv.push(plate||ticket?Math.round(x*65535):0,plate||ticket?Math.round(y*65535):0);
        mark.push(id,label||(ticket?2:plate?1:0),a.visibility?.array[2*i]??255,a.visibility?.array[2*i+1]??255);
        remap[i]=vertices.length/3;
      }
      idx.push(remap[i]-1);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
  g.setAttribute('farPaint',new T.Uint8BufferAttribute(colors,4,true));
  g.setAttribute('indexInfo',new T.Uint8BufferAttribute(mark,4,true));
  g.setAttribute('uv',new T.Uint16BufferAttribute(uv,2,true));
  g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
export function wharfSectors(scene,u,air,dockside,radio,shore){
  const continuous=detailHistory(),distant={};
  for(const [id,{size,bytes}] of Object.entries(shore)){
    const start=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),b=>b.charCodeAt(0));
    distant[id]=size===2?new Uint16Array(start.buffer):new Uint32Array(start.buffer);
  }
  const look=dockside.list.find(e=>e.mesh!==radio).mesh.material;
  const material=new T.ShaderMaterial({uniforms:look.uniforms,defines:{PIER_LIT:1},glslVersion:T.GLSL3,side:T.DoubleSide,name:'강나루 원경',
    vertexShader:`
      in vec4 farPaint,indexInfo;
      out vec2 occluders,st;
      flat out ivec2 type;
      out vec4 color;
      out vec3 P,N;
      void main(){
        occluders=indexInfo.zw;st=uv;
        type=ivec2(indexInfo.xy*255.+.5);
        color=vec4(farPaint.rgb*farPaint.rgb,farPaint.a);
        P=position;N=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:air+`
      in vec4 color;
      uniform sampler2D weatherTex,stencilSheet,ticketSheet;
      flat in ivec2 type;
      in vec2 st;
      in vec3 P,N;
      uniform int buoyStep,passID;
      uniform bool clayView;
      out vec4 frag;
      void main(){
        if(passID==4&&P.y<2.)discard;
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 col=clayView?vec3(.444,.427,.397):color.rgb;
        vec3 E=eveningLight(n,.357,1.)+vec3(.032,.041,.051)+harbourSpill(P,n);
        if(!clayView){
          vec2 s=abs(n.y)>.65?P.xz:abs(n.x)>.71?P.zy:P.xy;
          vec4 grain=texture(weatherTex,s*1.16);
          if(type.y!=0){
            vec3 ink=type.y==2?texture(ticketSheet,st).rgb:texture(stencilSheet,st).rgb;
            col=ink*ink;
          }else if(type.x==30){
            float fw=fwidth(P.y)*.51;
            if(P.y>5.417&&P.y<5.462)col=vec3(.024,.031,.031);
            float lo=smoothstep(5.254-fw,5.254+fw,P.y)-smoothstep(5.411-fw,5.411+fw,P.y);
            float hi=smoothstep(5.471-fw,5.471+fw,P.y)-smoothstep(5.532-fw,5.532+fw,P.y);
            col=mix(col,vec3(.817,.421,.033),clamp(lo+hi,0.,1.));
          }
          if(type.x==26&&buoyStep>=4)E+=5.24;
          col*=.818+.351*grain.b;
          if(type.y==0&&(type.x==20||type.x==21)){
            col=mix(col,vec3(.132,.046,.028),smoothstep(.637,.829,.537*grain.r+.463*grain.b+.143*(1.-color.a))*.557);
          }
        }
        if(!clayView&&type.x==24){
          float facing=max(0.,reflect(normalize(P-cameraPosition),n).y);
          E+=vec3(.192,.177,.153)*(.37+.78*facing);
        }
        E*=color.a;
        frag=vec4(estuaryAir(col*E,P),distance(P,cameraPosition));
      }`});
  const groups=[[],[],[]],frustum=new T.Frustum(),vp=new T.Matrix4();
  const device=dockside.list.find(e=>e.mesh===radio);
  for(const e of dockside.list){
    if(e===device)continue;
    // From the deck the floor occludes the reflected image of all
    // inboard fittings. Keep the ladder, rubbing strakes and gangway.
    const pt=e.mesh.matrix.elements;
    const origin=pierLocal(pt[12],pt[13],pt[14]);
    e.outboard=origin[2]>=4.86||e.id==='ladder'||e.id==='safetyChain'||e.id==='shortChain';
    groups[e.center.z< -93.4?0:e.center.z> -82.6?2:1].push(e);
  }
  const strips=groups.filter(g=>g.length).map(entries=>{
    const g=collectStrip(entries),mesh=new T.Mesh(g,material);
    mesh.name='강나루 설비 원경';mesh.visible=false;mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    const middle=new T.Mesh(collectStrip(entries,2),material);
    middle.name='강나루 설비 중경';middle.visible=false;middle.matrixAutoUpdate=false;
    scene.add(middle);
    const outer=collectStrip(entries,3,distant);
    return {entries,mesh,middle,g,outer,box:g.boundingBox,
      usesOuter:new Uint8Array(5),usesFar:new Uint8Array(5),usesMid:new Uint8Array(5)};
  });
  function refresh(eye,height){
    vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    const pass=u.passID.value;
    radio.visible=u.dusk.value>0&&frustum.intersectsBox(device.box);
    const overDeck=pass===4&&u.buoyStep.value>=5&&eye.position.x< -268&&eye.position.y<-.4;
    let sheltered=false;
    if(overDeck){
      const [x,,z]=pierLocal(eye.position.x,eye.position.y,eye.position.z);
      sheltered=Math.abs(x)<15.84&&z>=-2.68&&z<4.81;
    }
    const keep=continuous(pass,eye,height);
    const lens=height*Math.abs(eye.projectionMatrix.elements[5]);
    const reach=Math.max(pass===4?16:49,lens*(pass===4?.018:.044));
    const medium=Math.max(13.5,lens*.00546);
    const outside=Math.max(pass===4?23:58,lens*(pass===4?.036:.077));
    for(const {entries,mesh,middle,g,outer,box,usesOuter,usesFar,usesMid} of strips){
      const visible=frustum.intersectsBox(box);
      const distance=visible?box.distanceToPoint(eye.position):0;
      const far=visible&&distance>reach*(keep&&usesFar[pass]?.959:1.041);
      const mid=!far&&visible&&distance>medium*(keep&&usesMid[pass]?.95:1.05);
      const remote=far&&distance>outside*(keep&&usesOuter[pass]?.941:1.059);
      usesMid[pass]=mid;
      middle.visible=mid;
      usesFar[pass]=far;usesOuter[pass]=remote;
      mesh.visible=far;
      if(far)mesh.geometry=remote?outer:g;
      const nearby=visible&&!far&&!mid;
      for(const f of entries)f.mesh.visible=nearby&&(!sheltered||f.outboard)&&frustum.intersectsBox(f.box);
    }
    dockside.update(eye,height);
  }
  // The fixed shore used for navigation never depends on the last eye.
  refresh.shoreline=strips.map(s=>s.g);
  return refresh;
}
