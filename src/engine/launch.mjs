import * as T from 'three';
import {QUAY} from '../scene/quay-plan.mjs';
import {helmEye} from '../scene/launch-plan.mjs';
import {seatView} from '../equipment/seated.mjs';
import hardware from 'virtual:workshop';
import {fittingDepth,sealedFinish} from '../equipment/opaque.mjs';
import {shipParts} from '../equipment/launch-gear.mjs';
import {wharfParts,wharfSupplies} from '../equipment/works.mjs';
import {wharfSectors} from '../equipment/distance.mjs';
import {equipment,coatingMaterial} from '../equipment/parts.mjs';
import {tickets} from './terminal-print.mjs';
import {dials} from './shipwright.mjs';
import {marine,launchParts,pierParts} from '../scene/patrol.mjs';
import {channel,mooring,floodChart} from '../game/channel.mjs';
import shipLight from '../shaders/ship-light.glsl';
import air from '../shaders/estuary-air.glsl';
import vertex from '../shaders/patrol.vert.glsl';
import fragment from '../shaders/patrol.frag.glsl';
import footContact from '../survivor/contact.glsl';

const {cos,sin,max,min}=Math;
export function launchScene(scene,u,small,groups,waterline){
  const ship=new T.Group(),parts=launchParts(small),ashore=pierParts(small,false);
  const dockside=equipment(u,scene,true);
  // On board, the terrace is re-rendered by the river camera. Keep
  // the radio on its desk in the return view, including the reflected eye.
  const radio=dockside.add('station',new T.Matrix4().makeRotationY(Math.PI*.5).setPosition(...QUAY.radio));
  wharfParts(dockside.add);
  if(dockside.lightBytes!==u.wharfLight.value.length)throw Error('Inconsistent harbour light layout');
  wharfSupplies(dockside.add);
  const updateLanding=wharfSectors(scene,u,air,dockside,radio,hardware.shore);
  const label=dials(),stubs=tickets(),inverse=new T.Matrix4();
  const aboard=equipment(u,ship,false,coatingMaterial({...u,shipArt:{value:label},hullInverse:{value:inverse}},false,{ABOARD:1}));
  shipParts(aboard.add);
  const selectSeat=seatView(aboard.list,hardware.pilot);
  const complete=aboard.list[0].mesh.material,solid=sealedFinish(complete);
  // Both programs are visible to compileAsync, even while the launch
  // is still at its mooring. A reflection can cut a partly immersed leg.
  aboard.list[0].mesh.material=solid;
  fittingDepth(dockside);fittingDepth(aboard);
  const shader=new T.ShaderMaterial({
    glslVersion:T.GLSL3,defines:marine,side:T.DoubleSide,name:'강나루',
    uniforms:{...u,shipArt:{value:label},terminalArt:{value:stubs},hullInverse:{value:inverse}},vertexShader:vertex,fragmentShader:air+'\n'+shipLight+'\n'+footContact+'\n'+fragment
  });
  shader.addEventListener('dispose',()=>{label.dispose();stubs.dispose()});
  const m=parts.map(({geometry,pivot,slope})=>{
    const o=new T.Mesh(geometry,shader);
    o.name=geometry.name;o.position.set(...pivot);o.rotation.order='ZXY';o.rotation.z=-slope;
    ship.add(o);return o;
  });
  ship.name='해솔호';ship.renderOrder=-3;scene.add(ship);
  const wharf=ashore.map(g=>{
    const p=new T.Mesh(g,shader);p.name=g.name;p.matrixAutoUpdate=false;scene.add(p);return p;
  });
  const spindrift=spray(u,small);scene.add(spindrift);
  let chart;
  // The vessel's root is shared between the eye, wake and mirrored lens.
  // Rocking, lateral roll and wave pitch remain small enough to keep a
  // stationary horizon. The camera has independent look angles.
  const local=new T.Vector3(),previous=new T.Vector2(),trail=u.trail.value;
  let lastT=-Infinity,valid=0;
  function track(t,speed,x,z,c,s){
    // Leave samples in the river, not in the boat's rotating frame.
    const tailX=x+2.327*c,tailZ=z+2.327*s;
    const delta=Math.hypot(tailX-previous.x,tailZ-previous.y);
    if(!valid||t<lastT||t-lastT>.61||delta>6.15){
      const stride=Math.max(1.77,speed*.497);
      for(let j=0;j<trail.length;j++)trail[j].set(tailX+c*stride*j,tailZ+s*stride*j,t-j*.52,speed);
      valid=1;
    }else if(Math.hypot(tailX-trail[1].x,tailZ-trail[1].y)>2.28||t-trail[1].z>.57){
      for(let j=trail.length-1;j>0;j--)trail[j].copy(trail[j-1]);
    }
    lastT=t;previous.set(tailX,tailZ);trail[0].set(tailX,tailZ,t,speed);
  }
  const contact=(boat,t,motion=1)=>{
    const d=boat.d,s=boat.s,yaw=boat.yaw;
    const g=min(1,Math.abs(boat.speed)/8.),a=2.718*t-.722*d-1.6*s;
    const h=(.029*sin(a*.79)+.014*sin(a*1.138+.1*d)+.021*sin(1.912*t-.41*d))*motion;
    const pitch=(.012*sin(a*.742)+.009*cos(a*1.121)+.0076*boat.surge+.013*g)*motion;
    const roll=(.016*sin(1.72*t-.29*s)+.01*sin(3.178*t+.121*d)+.0111*boat.turn*boat.speed)*motion;
    ship.position.set(-d,2+h,-s);ship.rotation.set(roll,-yaw,-pitch,'YZX');
    m[1].rotation.x=boat.helm*2.94;
    m[2].rotation.z=boat.throttle*.686;
    m[3].rotation.x=2.331-4.662*min(.98,Math.abs(boat.speed)*.09);
    m[4].rotation.x=2.331-4.662*(.106+boat.rpm*.759);
    ship.updateMatrixWorld(true);inverse.copy(ship.matrixWorld).invert();
    u.vessel.value.set(-d,-s,cos(yaw),sin(yaw));
    u.wash.value.set(boat.speed,boat.turn,g,boat.rpm);
    if(boat.leg>=0)track(t,Math.max(0,boat.speed),-d,-s,cos(yaw),sin(yaw));
    u.buoyStep.value=boat.leg;
    return {h,pitch,roll};
  };
  const idle={d:mooring[0],s:mooring[1],yaw:mooring[2],speed:0,turn:0,rpm:0,leg:-1,surge:0,helm:0,throttle:0};
  function berth(){
    valid=0;contact(idle,0,0);
    u.dusk.value=0;u.homeSignal.value=-1;u.passHeld.value=false;u.flightAge.value=-1;
  }
  berth();
  function frame(boat,camera,look,t,motion=1){
    const {h,pitch,roll}=contact(boat,t,motion);
    const yaw=boat.yaw+look.yaw;
    const nod=.43*motion;
    if(look.chase){
      const chart=route();
      const back=max(2.04,min(8.198,look.range||8.181));
      let reach=back;
      while(reach>2.1&&!chart.visible(boat.d,boat.s,boat.d-reach*cos(yaw),boat.s-reach*sin(yaw),1.37))reach-=.44;
      const dist=min(back,reach);
      camera.position.set(-boat.d+dist*cos(yaw),5.432+h*.53+1.726*(1-dist/back),-boat.s+dist*sin(yaw));
      camera.rotation.set(-.234+look.pitch+pitch*.078,Math.PI*.5-yaw,-roll*.061,'YXZ');
    }else{
      local.fromArray(helmEye).applyMatrix4(ship.matrixWorld);
      camera.position.copy(local);
      const lean=pitch*cos(look.yaw)+roll*sin(look.yaw);
      camera.rotation.set(-.132+look.pitch+lean*nod,Math.PI*.5-yaw,(pitch*sin(look.yaw)-roll*cos(look.yaw))*nod,'YXZ');
    }
  }
  function route(){
    if(!chart)chart=floodChart([...groups.flatMap(g=>g.children.filter(c=>!c.geometry.userData.width).map(c=>c.geometry)),...updateLanding.shoreline]);
    return chart;
  }
  // Place regular swell and the fast, short response to the boat's wake
  // on the same rigid pivot in the direct image and the water reflection.
  const rot=new T.Euler(0,0,0,'ZXY'),hinge=new T.Vector3();
  const pivots=channel.slice(0,-1).map(({marker:[d,s]})=>new T.Vector3(-d,2,-s));
  let markerT=-Infinity;
  function markers(t){
    if(markerT===t)return;
    markerT=t;
    for(let i=0;i<4;i++){
      const at=pivots[i],matrix=u.markerFrame.value[i];
      const a=1.623*t-.129*at.x+.267*at.z,b=2.107*t+.159*at.x+i;
      let chop=0;
      if(u.wash.value.z>.03){
        for(let j=1;j<trail.length;j+=2){
          const e=trail[j],x=e.x-at.x,z=e.y-at.z;
          chop=max(chop,max(0,1-(x*x+z*z)/135)*min(1,e.w*.14));
        }
      }
      const hit=sin(4.944*t+i)*chop;
      const lift=.033*sin(a)+.024*cos(b)+.065*hit;
      rot.set(.034*cos(b)+.063*hit,.043*cos(.412*a),.047*sin(a+.97)+.083*hit);
      matrix.makeRotationFromEuler(rot);
      hinge.copy(at).applyMatrix4(matrix);
      matrix.setPosition(at.x-hinge.x+.032*sin(a),2-hinge.y+lift,at.z-hinge.z-.028*cos(b));
      // The waterline follows the same heave as the tapered float.
      waterline[i].set(at.x+.032*sin(a),at.z-.028*cos(b),.572-lift*.335);
    }
  }
  const boatBounds=new T.Box3(new T.Vector3(-2.722,-.483,-1.371),new T.Vector3(3.076,2.238,1.371));
  const localVP=new T.Matrix4(),frustum=new T.Frustum();
  function before(eye,height){
    updateLanding(eye,height);
    markers(u.seconds.value);
    // The tied-up launch vanishes behind the station wall from all land
    // views except the downward-facing ones directly at the hand rail.
    ship.visible=u.dusk.value>0||eye.position.x< -24.35;
    wharf[2].visible=ship.visible;
    if(ship.visible){
      localVP.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(ship.matrixWorld);
      frustum.setFromProjectionMatrix(localVP);
      ship.visible=frustum.intersectsBox(boatBounds);
      if(ship.visible){
        const pass=u.passID.value;
        for(const e of aboard.list){
          e.mesh.visible=frustum.intersectsBox(e.box);
          e.mesh.material=pass===0?solid:complete;
        }
        // Ripple displacement and the reflection mip chain already filter
        // geometry smaller than a few texels in the indirect image.
        aboard.update(eye,pass===4?height*.49:height,ship.matrixWorld);
        selectSeat(eye,inverse,pass);
      }
    }
    spindrift.visible=u.dusk.value>0&&u.wash.value.z>.182&&u.passID.value===0;
  }
  // Use the real launch materials for both lenses, plus the ladder's
  // 2-channel light attribute for the first close view of the landing.
  // Leave the actors and wake at their original moorings.
  function prime(renderer,eye){
    frame(idle,eye,{yaw:0,pitch:0},0,0);
    eye.updateMatrixWorld();
    before(eye,1080);
    renderer.render(ship,eye);
    u.passID.value=4;
    before(eye,540);
    renderer.render(ship,eye);
    u.passID.value=0;
    const ladder=dockside.list.find(entry=>entry.id==='ladder');
    const sample=new T.Mesh(ladder.row[3],ladder.material);
    sample.matrixAutoUpdate=false;sample.matrix.copy(ladder.mesh.matrix);
    sample.frustumCulled=false;
    renderer.render(sample,eye);
    if(ladder.solid){sample.material=ladder.solid;renderer.render(sample,eye)}
    berth();
  }
  return {frame,route,berth,before,ship,dockside,spindrift,prime,aboard};
}

// Spawn drops at either chine or the propeller. Velocity is fixed at the
// instant of release and gravity brings the droplets back to y = 2.
function spray(u,small){
  const count=small?320:980;
  const geometry=new T.BufferGeometry(),points=new Float32Array(3*count);
  for(let j=0;j<count;j++){
    points[j*3]=(j*.618033989)%1;
    points[j*3+1]=(j*.414213562)%1;
    points[j*3+2]=(j*.303530223)%1;
  }
  geometry.setAttribute('position',new T.BufferAttribute(points,3));
  const mat=new T.ShaderMaterial({
    glslVersion:T.GLSL3,uniforms:u,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      uniform vec4 vessel,wash;
      uniform float seconds;
      uniform int passID;
      out float opacity;
      void main(){
        vec3 seed=position;
        float gas=wash.z;
        float j=float(gl_VertexID%2)*2.-1.;
        float time=seconds*(1.45+.977*seed.z)+seed.x;
        float i=floor(time);
        float a=fract(time)*.714;
        float h=fract(.231*i+seed.y);
        bool prop=seed.z<.4;
        float rise=(prop?1.05:1.58)*(.46+h)*gas;
        float y=.063+rise*a-4.905*a*a;
        float stern=prop?2.726+seed.y*.246:seed.y*2.64-.84;
        float outboard=prop?.325*seed.x:.957;
        float d=stern+(abs(wash.x)*.86+2.27*h)*a;
        float s=j*(outboard+(1.74+2.319*seed.x)*a*gas)-.38*wash.y*d*a;
        vec2 p=vessel.xy+vessel.zw*d+vec2(-vessel.w,vessel.z)*s;
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,2.+y,p.y,1.);
        gl_PointSize=clamp((5.+12.*h)/max(gl_Position.w,.17),1.,7.);
        opacity=(.29+.44*seed.y)*smoothstep(.194,.856,gas)*(1.-smoothstep(.066,.572,a));
        if(passID!=0||y<.006||gas<.194)gl_Position=vec4(3.,3.,3.,1.);
      }`,
    fragmentShader:`
      in float opacity;
      out vec4 frag;
      void main(){
        vec2 t=gl_PointCoord-.5;
        float weight=opacity*(1.-smoothstep(.012,.251,dot(t,t)));
        frag=vec4(vec3(.829,.742,.638),weight);
      }`
  });
  const p=new T.Points(geometry,mat);p.frustumCulled=false;p.renderOrder=28;p.name='물보라';
  return p;
}
