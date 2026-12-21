import assert from 'node:assert/strict';
import {cameraState} from './check-light.mjs';
import {floorAt,EYE} from '../src/engine/navigation.mjs';

export const finishViews=[['1','b','model'],['1','j','no-debris'],['8','r','no-reflections'],['8','v','dry']];
export async function checkFinishes(page,folder,changes){
  const shoot=async name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:95,type:'jpeg'});
  const key=key=>page.keyboard.press(key);
  const camera=()=>cameraState(page);
  for(const [view,button,name] of finishViews){
    await key(view);
    const state=await camera(),before=await page.screenshot();
    await key(button);await shoot(name);
    assert.deepEqual(await camera(),state);
    assert.ok(!before.equals(await page.screenshot()),'no change after '+button);
    await key(button);
    assert.deepEqual(await camera(),state);
  }
  await key('1');
  const fixed=await camera();
  for(const [i,name] of [[1,'albedo'],[2,'normals'],[0,null]]){
    await key('t');
    assert.equal(await page.evaluate(()=>window.review.view.uniforms.stage.value),i);
    if(name)await shoot(name);
    assert.deepEqual(await camera(),fixed);
  }
  await key('7');await key('b');await shoot('breach-model');await key('0');
  await key('j');await shoot('breach-bare');await key('0');
  for(const [view,name] of [['9','stair-ceiling'],['[','fixture'],[']','steel']]){
    await key(view);await key('b');await shoot(name+'-model');await key('0');
  }
  for(const [name,p,look] of [
    ['stair-return',[-9.97,EYE+floorAt(-9.97,-12.8),-12.8],[-6.5,5.27,-12.7]],
    ['pocket',[-2.228,EYE,-10.948],[-3.551,5.32,-9.174]],
    ['bare-tube',[-1.54,EYE,-12.719],[-.41,4.266,-12.7]],
    ['steel-front',[-2.806,EYE,-7.141],[-4.605,4.51,-10.652]],
    ['bench-side',[-2.613,1.63,-5.24],[-5.75,2.25,-8.75]],
    ['stair-side',[-5.97,2.191,-11.67],[-6.18,2.29,-8.164]]
  ]){
    await page.evaluate(({p,look})=>{
      const {walker,draw}=window.review;
      walker.place({p,look});draw(0);
    },{p,look});
    await shoot(name);
    await key('b');await shoot(name+'-model');await key('b');
  }
  await key('4');await key('r');await shoot('pool-no-reflections');await key('0');
  await key('8');
  const stats=await page.evaluate(()=>{
    const {view,draw,walker}=window.review;
    const {mirror,accents,camera,uniforms:u}=view;
    const base=mirror.stats();
    const gl=document.querySelector('canvas').getContext('webgl2');
    const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
    function snap(t){
      draw(t);
      const image=new Uint8Array(4*W*H);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,image);return image;
    }
    function delta(a,b){
      let count=0,peak=0,diff=0;
      for(let j=0;j<W*H*4;j+=4){
        const d=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2]);
        if(d>12)count++;
        diff+=d;peak=Math.max(peak,d);
      }
      return {count,peak,mean:diff/(3*W*H)};
    }
    const A=snap(0),B=snap(.255);
    view.drops.foot(-2.31,-3.61,1.3,.38);
    const C=snap(.255);
    view.drops.reset();
    const after=mirror.stats();
    const mirrorCheck=mirror.mirror.position.y+camera.position.y-2*u.waterY.value;
    u.reflections.value=false;
    const D=snap(0);
    const stopped=mirror.stats();
    u.reflections.value=true;walker.turn(.081,.046);draw(0);
    const turn=mirror.stats();
    return {base,after,stopped,turn,mirrorCheck,
      instances:accents.instances,triangles:accents.triangles,cells:accents.cells,types:accents.tally,
      movement:delta(A,B),footsteps:delta(B,C),reflection:delta(A,D),glError:gl.getError()};
  });
  assert.equal(stats.glError,0);
  assert.equal(stats.after.faces,stats.base.faces,'static probes were rebuilt during movement');
  assert.equal(stats.after.decks,stats.base.decks,'stationary ripples should reuse the reflected scene');
  assert.equal(stats.after.hits-stats.base.hits,3,'all ripple and footfall samples should reuse the mirror');
  assert.equal(stats.stopped.decks,stats.after.decks);
  assert.equal(stats.turn.decks-stats.stopped.decks,1);
  assert.ok(Math.abs(stats.mirrorCheck)<1e-6);
  assert.ok(stats.instances>14000&&stats.cells<250);
  assert.ok(stats.reflection.count>50000&&stats.reflection.mean>1);
  assert.ok(stats.movement.count>40&&stats.footsteps.count>100,'missing ripples');
  const audio=await page.evaluate(async()=>{
    const {sound}=window.review;
    return {silent:!sound.enabled,webAudio:typeof AudioContext==='function'};
  });
  assert.deepEqual(audio,{silent:true,webAudio:true});
  await key('m');await page.waitForFunction(()=>window.review.sound.ctx?.state==='running');
  await key('m');await page.waitForFunction(()=>window.review.sound.ctx?.state==='suspended');
  await key('6');
  const torch=await page.evaluate(()=>{
    const {view,draw,light,setLayers}=window.review;
    const gl=view.renderer.getContext();
    function frame(mask){
      setLayers(mask);draw();
      const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
      const a=new Uint8Array(W*H*4);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;
    }
    light(true);
    const direct=frame(0),bounce=frame(1);
    const map=view.torch.target;
    const values=new Uint16Array(map.width*map.height*4);
    view.renderer.readRenderTargetPixels(map,0,0,map.width,map.height,values);
    let spots=0,gain=0;
    for(let i=3;i<map.width*4;i+=4)if(values[i]>0)spots++;
    for(let j=0;j<direct.length;j+=4)gain+=Math.max(0,bounce[j]-direct[j]);
    light(false);setLayers(7);
    return {spots,gain,glError:gl.getError()};
  });
  assert.equal(torch.glError,0);
  assert.ok(torch.spots>0&&torch.gain>0,'no reflected flashlight samples');
  console.log('Water, comparison switches, instances, sound and torch',JSON.stringify({stats,torch}));
  return {changes,...stats,audio,torch};
}
