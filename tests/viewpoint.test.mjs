import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Quaternion} from 'three';
import {viewpoint} from '../src/engine/viewpoint.mjs';
import {parseView} from '../tools/replay-view.mjs';
import {STOPS,Walker} from '../src/engine/navigation.mjs';

const view={camera:new PerspectiveCamera(),uniforms:Object.fromEntries(Object.entries({
  stage:0,clayView:false,reflections:true,wet:true,showLitter:true,lampOn:false
}).map(([k,value])=>[k,{value}]))};
test('a position report keeps all saved viewpoints to a tenth of a millimetre and the same angle',()=>{
  const w=new Walker([]);
  for(const stop of STOPS){
    w.place(stop);w.apply(view.camera);
    const {text}=viewpoint(view,stop.name,1672,941,7);
    const shot=parseView(text);
    assert.ok(shot.pos.every((v,i)=>Math.abs(v-stop.p[i])<.0001));
    assert.deepEqual(shot.state,[7,0,0,1,1,1,0]);
    const old=new Quaternion().copy(view.camera.quaternion);
    const [yaw,pitch,roll]=shot.angles.map(v=>v*Math.PI/180);
    view.camera.rotation.set(pitch,yaw,roll,'YXZ');
    assert.ok(old.angleTo(view.camera.quaternion)<.000003);
    assert.ok(!text.includes('file:')&&!text.includes('Users'));
  }
});

test('the lamp magnifier round-trips with the position, including old reports without a lens setting',()=>{
  for(const zoom of [1,1.5,4]){
    const camera=view.camera.clone();
    camera.zoom=zoom;camera.updateProjectionMatrix();
    const {text}=viewpoint({...view,camera},'형광등 아래',1672,941,7,true);
    assert.equal(parseView(text).zoom,zoom);
    assert.equal(text.includes('배'),zoom>1);
    if(zoom>1)assert.throws(()=>parseView(text.replace(zoom+'배','45배')));
  }
});

test('a moving touch camera can describe bank and repeated turns without exposing the local file',()=>{
  view.camera.rotation.set(.637,6*Math.PI-.314,.02,'YXZ');
  view.uniforms.reflections.value=false;
  view.uniforms.lampOn.value=true;
  const {text,facing}=viewpoint(view,'자유 이동',390,844,5,true);
  assert.match(facing,/오른쪽.*위/);
  const shot=parseView(text);
  assert.ok(shot.touch&&shot.angles[2]>1&&shot.angles[0]<0);
  assert.deepEqual(shot.state,[5,0,0,0,1,1,1]);
  assert.throws(()=>parseView(text.replace('390×844','0×0')));
  assert.throws(()=>parseView(text.replace('390×844','20000×10000')));
  assert.throws(()=>parseView('file:///other-project'));
});
