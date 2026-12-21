import workerSource from 'virtual:worker';
import {assembleInBackground} from './assembly-queue.mjs';
import {installEquipment,linkFittings} from '../equipment/parts.mjs';
import * as T from 'three';
import {riverHistory} from './river-history.mjs';
import {sightMeter} from './sight.mjs';
import station from 'virtual:station';
import {optics} from '../game/optics.mjs';
import {canopyGlass} from '../equipment/shelter-glazing.mjs';
import {coastFurniture} from '../equipment/coast.mjs';
import {fittingDepth} from '../equipment/opaque.mjs';
import {stationBatch} from '../equipment/station-batch.mjs';
import {stationProps} from '../game/props.mjs';
import {estuary,skyDome} from './estuary.mjs';
import {riverGarden} from './garden.mjs';
import {families,finishFamily} from './finishes.mjs';
import {compactSections} from './secondary.mjs';
import {solidDepth,landDepth} from './occlusion.mjs';
import {raster} from './display.mjs';
import {lampCoordinates} from '../scene/fixture-plan.mjs';
import {FOV,LIGHT_ROW} from '../scene/plan.mjs';
import {BORE,CAB} from '../scene/bore-plan.mjs';
import {boreShaft} from '../scene/daylight.mjs';
import {groundScene} from './terrain.mjs';
import {IMPACTS as DRIPS,WATER_Y,AREA} from '../scene/ground.mjs';
import {asset,getStation} from './maps.mjs';
import {prepareResident,playerModel} from '../survivor/resident.mjs';
import contact from '../survivor/contact.glsl';
import {stationSections,clipCells} from './sections.mjs';
import {surfaceMaps} from './surfaces.mjs';
import {TYPES} from '../scene/instances.mjs';
import detailVertex from '../shaders/detail.vert.glsl';
import detailFragment from '../shaders/detail.frag.glsl';
import {reflections,waterReceivers} from './reflections.mjs';
import {particles} from './particles.mjs';
import {flashlight} from './torch.mjs';
import vertex from '../shaders/station.vert.glsl';
import common from '../shaders/finish-common.glsl';
import hardware from '../shaders/hardware.glsl';
import shell from '../shaders/structure.glsl';
import bore from '../shaders/bore.glsl';
import utility from '../shaders/bore-utility.glsl';
import car from '../shaders/stranded.glsl';
import ceramic from '../shaders/ceramics.glsl';
import paving from '../shaders/platform.glsl';
import water from '../shaders/mirror.glsl';
import radiance from '../shaders/radiance.glsl';
import flash from '../shaders/flash.glsl';
import secondary from '../shaders/secondary.glsl';
import fragment from '../shaders/station.frag.glsl';
import finish from '../shaders/finish.glsl';
import reserve from '../shaders/reserve.glsl';
import bark from '../shaders/bark.glsl';
import quay from '../shaders/quay.glsl';
import outpost from '../shaders/outpost.glsl';

const quad='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
function layer(name,value){return [name,{value}]}
function events(u){
  const rings=u.rings.value;
  const count=DRIPS.length;
  let head=count;
  let initialized=false;
  function foot(x,z,strength,age=0){
    rings[head].set(x,z,age,strength);
    head=(head+1-count)%(rings.length-count)+count;
  }
  function advance(t){
    const dt=t-u.seconds.value;
    if(initialized&&dt===0)return;
    initialized=true;
    u.seconds.value=t;
    for(let i=0;i<count;i++){
      const [x,z,,period,phase,weight]=DRIPS[i];
      rings[i].set(x,z,(t+phase)%period,weight);
    }
    for(let i=count;i<rings.length;i++)rings[i].z=dt<0?5:rings[i].z+dt;
  }
  function reset(){for(let i=count;i<rings.length;i++)rings[i].set(0,0,7,0)}
  advance(0);
  return {advance,foot,reset};
}

export async function study(canvas,prepareAudio){
  const small=matchMedia('(pointer:coarse)').matches;
  const stationMaps=getStation();
  const portrait=prepareResident(asset('survivor'));
  const loadingJobs=assembleInBackground(workerSource,small,stationMaps);
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR rendering unavailable');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(FOV,1,.042,125);
  const u={};
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:small?2:4});
  const defines=Object.fromEntries(station.meta.materials.map((s,i)=>[s.toUpperCase(),i]));
  Object.assign(defines,{ROW_X:LIGHT_ROW.x,ROW_FIRST:LIGHT_ROW.first,ROW_PITCH:LIGHT_ROW.pitch});
  const program={
    defines:{...defines,LAMP_SAMPLES:1},uniforms:u,glslVersion:T.GLSL3,vertexShader:vertex,
    fragmentShader:[common,ceramic,paving,bore,shell,hardware,utility,car,water,radiance,flash,bark,quay,reserve,outpost,contact,fragment].join('\n')
  };
  // Opaque sleepers and gravel must be resolved before the shallow water.
  // Every section shares the vertex buffer. Water stays a single draw.
  const shaders=families.map(family=>new T.ShaderMaterial({
    ...program,defines:{...program.defines,['FAMILY_'+family]:1},
    name:'station '+family,transparent:family==='WATER',depthWrite:true
  }));
  const detailMaterial=new T.ShaderMaterial({
    defines:{...defines,...TYPES},uniforms:u,glslVersion:T.GLSL3,vertexShader:detailVertex,side:T.DoubleSide,
    fragmentShader:[common,water,radiance,flash,reserve,contact,detailFragment].join('\n')
  });
  const solidDetail=new T.ShaderMaterial({
    defines:detailMaterial.defines,uniforms:u,glslVersion:T.GLSL3,vertexShader:detailVertex,
    fragmentShader:detailMaterial.fragmentShader
  });
  // Let the GPU driver link the station programs during gzip inflation,
  // texture decoding and scene assembly. Uniform objects are populated in
  // place and geometry is never uploaded by this compile-only scene.
  const early=new T.Scene(),empty=new T.BufferGeometry();
  empty.setAttribute('position',new T.Float32BufferAttribute([],3));
  empty.setAttribute('normal',new T.Float32BufferAttribute([],3));
  for(const shader of shaders)early.add(new T.Mesh(empty,shader));
  // Skip discard on a solid surface in the main eye only. The water
  // line, damaged tactile panels and perforations still need a cut.
  for(const shader of shaders){
    const {defines}=shader;
    if(defines.FAMILY_BANK||defines.FAMILY_WATER)continue;
    shader.direct=new T.ShaderMaterial({...program,defines:{...defines,DIRECT_SOLID:1},name:shader.name+' · 불투명'});
    early.add(new T.Mesh(empty,shader.direct));
  }
  const sample=new T.InstancedMesh(empty,detailMaterial,1);
  sample.setColorAt(0,new T.Color());early.add(sample);
  const closed=new T.InstancedMesh(empty,solidDetail,1);
  closed.setColorAt(0,new T.Color());early.add(closed);
  renderer.setRenderTarget(target);
  const linked=renderer.compileAsync(early,camera);
  renderer.setRenderTarget(null);
  const phase=document.getElementById('phase');
  async function loading(message){
    if(!phase)return;
    phase.textContent=message;
    // Offer the browser a frame between assembly steps. Background tabs
    // must still be able to finish booting when rAF is suspended.
    if(!document.hidden)await new Promise(done=>setTimeout(done,0));
  }
  const [maps,materials]=await Promise.all([stationMaps,surfaceMaps(small)]);
  await loading('승강장과 터널을 잇는 중');
  // Queue the two largest arrays first. Mipmap generation then runs
  // in parallel with the CPU's contact maps and mechanical assemblies.
  renderer.initTexture(materials.large);
  renderer.initTexture(materials.base);
  // Link the finish variants once the driver has received the two
  // largest texture arrays, while workers finish the instance fields.
  const pending=new T.Scene();
  const release=linkFittings(pending,empty,renderer.extensions.has('WEBGL_multi_draw'));
  renderer.setRenderTarget(target);
  const fittings=renderer.compileAsync(pending,camera);
  renderer.setRenderTarget(null);
  const {shaft,sun,sunlight,skylight}=maps.meta;
  const projectors=[maps.meta.projectors.platform,maps.meta.projectors.track,maps.meta.projectors.bore];
  const origins=i=>projectors.map(a=>new T.Vector4(a[i][2],a[i][0],a[i][5],a[i][6]));
  const charts=i=>projectors.map(a=>new T.Vector4(...a[i].slice(9,13)));
  const lawn=maps.meta.plazaGrid;
  const values={
    plazaLight:maps.plaza,plazaGrid:new T.Vector4(lawn.x,lawn.z,lawn.plane,lawn.density),
    plazaHeight:new T.Vector2(lawn.floor,lawn.quant),
    lampBasis:lampCoordinates(),
    carInverse:new T.Matrix4().makeRotationFromEuler(new T.Euler(0,CAB.yaw,CAB.roll,'YXZ')).setPosition(CAB.x,CAB.y,-CAB.s).invert(),
    boreMin:new T.Vector3(boreShaft.x0,boreShaft.z0,-1.36),
    boreSize:new T.Vector3(boreShaft.x1-boreShaft.x0,boreShaft.z1-boreShaft.z0,boreShaft.y+1.36),
    trackWaterLevel:BORE.water,
    field:maps.volume,fieldBase:new T.Vector3(...maps.meta.volume.low),fieldExtent:new T.Vector3(...maps.meta.volume.range),
    trackBase:new T.Vector3(...maps.meta.volume.boreLow),trackExtent:new T.Vector3(...maps.meta.volume.boreRange),
    slabOrigin:origins(0),slabChart:charts(0),sunOrigin:origins(1),sunChart:charts(1),
    layers:new T.Vector3(1,1,1),exposure:48,stage:0,passID:0,seconds:0,
    wharfLight:maps.wharf,pierField:maps.pier,deckLight:maps.walkway,pierGrid:new T.Vector4(...maps.meta.pierGrid.low,maps.meta.pierGrid.unit),
    hullField:maps.hull,hullGrid:new T.Vector4(...maps.meta.boatGrid.low,maps.meta.boatGrid.unit),
    actorGround:new T.Vector4(0,0,0,0),soles:[new T.Vector4(),new T.Vector4()],stance:new T.Vector2(),soleHeight:new T.Vector2(),
    dusk:0,homeSignal:-1,passHeld:false,flightAge:-1,vessel:new T.Vector4(),wash:new T.Vector4(),trail:Array.from({length:12},()=>new T.Vector4()),buoyStep:-1,
    markerFrame:Array.from({length:4},()=>new T.Matrix4()),
    economy:false,gateTravel:1,gridPower:0,tunedNumber:997,storyStep:-1,answerAge:-1,cloudField:maps.clouds,
    reflections:true,wet:true,showLitter:true,clayView:false,waterY:WATER_Y,
    rings:Array.from({length:16},()=>new T.Vector4(0,0,7,0)),
    bounds:new T.Vector4(...AREA),groundTex:null,breachMap:null,letters:maps.plate,weatherTex:materials.weather,
    stoneTex:materials.large,materialTex:materials.base,
    diffuseAtlas:maps.diffuse,formAtlas:maps.shape,contactAtlas:maps.contact,solarAtlas:maps.sun,
    sun:new T.Vector3(...sun).normalize(),solarTint:new T.Vector3(...sunlight),skyTint:new T.Vector3(...skylight),
    apertureMin:new T.Vector3(shaft.x0,shaft.z0,0),
    apertureSize:new T.Vector3(shaft.x1-shaft.x0,shaft.z1-shaft.z0,shaft.y),shaftTex:maps.airMap
  };
  Object.assign(u,Object.fromEntries(Object.entries(values).map(([k,v])=>layer(k,v))));
  const torch=flashlight(renderer,scene,u,small);
  await loading('열차와 역사 설비를 준비하는 중');
  if(loadingJobs.kit)installEquipment((await loadingJobs.kit).fittings);
  const valley=estuary(renderer,u,small);
  // The river shaders can compile before the station and terrace are
  // assembled. The final compile below also covers the shared terrace.
  valley.prepare(await loadingJobs.world);
  renderer.setRenderTarget(target);
  const hull=renderer.compileAsync(valley.background,camera);
  renderer.setRenderTarget(null);
  const props=stationProps(u);
  stationBatch(props.gear,props.root,renderer,props.terrace);
  fittingDepth(props.gear);
  scene.add(props.root,optics(u));
  const sky=skyDome(u),drops=events(u);
  scene.add(sky);
  let garden;
  const mirror=reflections(renderer,scene,u,small,waterReceivers(maps.geometry,defines));
  const surfaceMaterial=maps.meta.materials.map((_,id)=>shaders[finishFamily(id,defines)]);
  const floodMaterial=surfaceMaterial[defines.FLOOD];
  const surface=stationSections(maps.geometry,defines.FLOOD,surfaceMaterial,floodMaterial,null,defines);
  const glass=canopyGlass(u);scene.add(glass);
  const outer=surface.children.filter(m=>m.userData.terrace);
  const flood=surface.children.find(m=>m.material===floodMaterial);
  const depth=solidDepth(maps.geometry,defines,u,.12);scene.add(depth);
  const banks=landDepth();scene.add(banks);
  const black=new T.Color(0,0,0);
  scene.background=black;
  scene.add(surface);
  const compact=new T.ShaderMaterial({...program,fragmentShader:secondary});
  let setPass;
  const {ground,items,breachMap}=(await loadingJobs.bed)?.terrain??groundScene(maps,small);
  const groundTex=new T.DataTexture(ground.field,ground.w,ground.h);
  groundTex.minFilter=T.LinearMipmapLinearFilter;groundTex.magFilter=T.LinearFilter;
  groundTex.generateMipmaps=true;groundTex.needsUpdate=true;
  u.groundTex.value=groundTex;
  u.breachMap.value=breachMap;
  const accents=items.upload(detailMaterial,small,solidDetail);
  scene.add(accents.root);
  const survivor=playerModel(await portrait,u,defines,small,props.gear.list.find(x=>x.id==='receiver'));
  scene.add(survivor.root);
  const beforeWater=valley.background.onBeforeRender;
  valley.background.onBeforeRender=(r,s,c)=>{
    beforeWater(r,s,c);
    if(survivor.root.parent===s)survivor.select(c,u.passID.value,null,r.getRenderTarget()?.height??r.domElement.height);
  };
  clipCells(scene,surface,accents.root,u,props.gear,survivor);
  const motes=particles(u,small);scene.add(motes);
  const post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const sight=sightMeter(renderer,target,camera,flat);
  const size=new T.Vector2();
  const distant=riverHistory(renderer,camera,u,size,!small);
  const shader=new T.ShaderMaterial({
    uniforms:{...distant.uniforms,...survivor.cast.params,actorGround:u.actorGround,colorMap:{value:target.texture},zMap:{value:target.depthTexture},size:{value:size},
      inv:{value:camera.projectionMatrixInverse},world:{value:camera.matrixWorld},focus:{value:new T.Vector2(0,1)},
      exposure:u.exposure,layers:u.layers,stage:u.stage,clayView:u.clayView,
      boreMin:u.boreMin,boreSize:u.boreSize,shaftMin:u.apertureMin,shaftSize:u.apertureSize,sun:u.sun,solarTint:u.solarTint,
      airMap:u.shaftTex,dust:{value:.00245},economy:u.economy},
    vertexShader:quad,fragmentShader:finish
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  let eco=false;
  function resize(w,h,mode='auto'){
    distant.reset();eco=mode==='eco';
    depth.userData.quality(eco);
    shader.uniforms.economy.value=eco;
    if(eco)setPass??=compactSections(surface.children.filter(m=>m.material!==floodMaterial),defines,compact);
    else if(setPass)setPass(false);
    const [x,y]=raster(w,h,devicePixelRatio,small,mode);
    const samples=eco?0:small?2:4;
    if(target.samples!==samples){
      target.dispose();
      target.samples=samples;
    }
    torch.economy(eco);
    renderer.setSize(x,y,false);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);mirror.resize(size.x,size.y,eco);
    valley.resize(size.x,size.y,eco);
    camera.aspect=w/h;
    camera.fov=Math.min(114,Math.max(FOV,2*Math.atan(.67/camera.aspect)*180/Math.PI));
    camera.updateProjectionMatrix();
  }
  function prepareRiver(){
    if(!garden){
      garden=riverGarden(u);scene.add(garden);
      // Viewed from open water the original terrace shares the far lens.
      // Reuse its baked buffers, including the shelter and real guardrails.
      const shore=new T.Group();
      for(const mesh of outer)shore.add(new T.Mesh(mesh.geometry,mesh.material));
      shore.add(garden.clone(true),new T.Mesh(glass.geometry,glass.material));
      shore.userData.cull=coastFurniture(shore,u,props.terrace);
      valley.quay(shore);
    }
  }
  function draw(){
    camera.updateMatrixWorld();
    const world=u.dusk.value>0?valley.background:scene;
    if(survivor.root.parent!==world)world.add(survivor.root);
    if(survivor.enabled)survivor.shade.update(renderer,camera,u);
    survivor.cast.update(renderer,u,survivor.enabled,survivor.revision);
    shader.uniforms.dust.value=camera.position.x<=-24.851?0:.00245;
    // The indoor light shafts reconstruct an exact depth (including the
    // water). Outdoors the postprocess and the binoculars use distance in
    // HDR alpha, so keep hardware depth tests but skip their MSAA copy.
    target.resolveDepthBuffer=shader.uniforms.dust.value!==0&&u.stage.value===0&&(u.layers.value.x>0||shader.uniforms.focus.value.x>0);
    if(u.dusk.value>0.){
      // On board, none of the station's underground passes are in sight.
      valley.render(camera,target);
      distant.present(post,flat);
      return;
    }
    props.update();
    const outside=valley.visible(camera,u.gateTravel.value);
    const atExit=camera.position.x< -15.543;
    if(outside)prepareRiver();
    banks.visible=outside;glass.visible=outside;
    if(garden)garden.visible=outside&&u.showLitter.value&&!u.clayView.value;
    for(const m of outer)m.visible=outside||m.userData.flight&&u.gateTravel.value>0;
    sky.visible=u.layers.value.y>0;
    if(!eco)accents.cull(camera,u.showLitter.value&&!u.clayView.value,!u.clayView.value);
    else accents.root.visible=false;
    motes.visible=false;
    flood.visible=false;
    if(eco)setPass(true);
    // The shadow pass already has a cheap depth-only path outside the
    // 16 bounce patches. Leave the seed for material-heavy colour passes.
    depth.visible=sky.visible=false;
    torch.update(camera,survivor);
    depth.visible=true;sky.visible=u.layers.value.y>0;
    if(!atExit)mirror.update(camera,eco?undefined:accents.cull,survivor);
    else{u.useProbes.value=false;u.mirrorMap.value=null;u.waterY.value=WATER_Y}
    if(eco){
      setPass(false,camera);
      accents.cull(camera,u.showLitter.value&&!u.clayView.value,!u.clayView.value,true);
    }
    u.passID.value=0;
    flood.visible=u.wet.value&&!u.clayView.value;
    motes.visible=!u.clayView.value&&u.stage.value===0;
    if(outside){
      // Render the long lens first with its own near plane. The station then
      // takes a fresh depth range, preserving millimetre-scale stair details.
      valley.render(camera,target);
      sky.visible=false;scene.background=null;renderer.autoClear=false;
      renderer.clearDepth();renderer.render(scene,camera);
      renderer.autoClear=true;scene.background=black;
    }else{
      renderer.setRenderTarget(target);renderer.render(scene,camera);
    }
    distant.present(post,flat);
  }
  // Compile the remaining interior, optics and shared terrace materials.
  await loading('강변의 빛과 물결을 준비하는 중');
  renderer.setRenderTarget(target);
  const nearby=renderer.compileAsync(scene,camera);
  const faceShade=renderer.compileAsync(survivor.shade.scene,survivor.shade.lamp);
  const bodyShade=renderer.compileAsync(survivor.cast.scene,survivor.cast.lamp);
  const beam=renderer.compileAsync(torch.source,flat);
  renderer.setRenderTarget(null);
  const lens=Promise.all([renderer.compileAsync(post,flat),renderer.compileAsync(sight.scene,flat)]);
  prepareRiver();
  renderer.setRenderTarget(target);
  const far=renderer.compileAsync(valley.background,camera);
  renderer.setRenderTarget(null);
  // Derive the boat's clearance map from the original shoreline once
  // while the GPU links its programs, before a player can start a voyage.
  valley.boat.route();
  prepareAudio?.();
  await loading('조명과 반사를 준비하는 중');
  await Promise.all([linked,nearby,far,beam,lens,hull,fittings,faceShade,bodyShade]);
  release();
  // A wide 1-pixel pass from the landing covers both side streets and
  // the stair skylight. Looking only across the water misses both banks.
  // Use a temporary camera so no preparation pose ever reaches the player.
  const lensWarm=new T.PerspectiveCamera(81,2.28,.15,170);
  lensWarm.position.set(-11.3,5.48,-13);
  lensWarm.lookAt(-32,9.64,-13);lensWarm.updateMatrixWorld();
  valley.render(lensWarm,target);
  renderer.render(garden,lensWarm);
  renderer.render(glass,lensWarm);
  renderer.render(banks,lensWarm);
  // Exercise the particle program before accelerating through 1.46 m/s.
  // At rest the vertex shader clips every drop, preserving a dry deck.
  const spray=valley.boat.spindrift;
  spray.visible=true;renderer.render(spray,lensWarm);spray.visible=false;
  lensWarm.position.set(-32.36,10.45,-13.1);lensWarm.lookAt(-97,16,-15);lensWarm.updateMatrixWorld();
  valley.render(lensWarm,target);
  // Exercise the actual seat and dock programs, then the tiny scope
  // target. Nothing has yet been drawn to the player's framebuffer.
  valley.boat.prime(renderer,lensWarm);
  sight.prime();
  renderer.setRenderTarget(target);
  survivor.prime(renderer,lensWarm);
  renderer.setRenderTarget(null);
  if(phase)phase.textContent='승강장에 들어가는 중';
  const assembly=loadingJobs.completed?.sort()??[];
  return {assembly,scene,camera,resize,draw,props,survivor,torch,canSee:sight.measure,uniforms:u,finish:shader.uniforms,meta:maps.meta,mirror,drops,renderer,accents,valley,prepareRiver};
}
