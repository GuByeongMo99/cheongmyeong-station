import * as T from 'three';

// Resolve subpixel motion in the distant city, in display space. No jitter,
// no second colour pass, no history allocation indoors. Invalidations must
// work on deterministic review cuts as well as real movement. A held view
// renders the same pixels even if it followed a completely unrelated shot.
export function riverHistory(renderer,camera,u,size,enabled=true){
  const old=new T.Matrix4(),vp=new T.Matrix4(),position=new T.Vector3(),orientation=new T.Quaternion();
  const lastCity={value:null},lastProject={value:vp},hasHistory={value:false};
  let zoom=0,late=0,valid=false,moving=false,priorMove=false,signature=-1;
  const reset=()=>{valid=false;priorMove=false;hasHistory.value=false};
  function present(post,flat){
    renderer.setRenderTarget(null);
    if(!enabled||(u.dusk.value===0&&camera.position.x> -24.851)||u.stage.value!==0||u.clayView.value){
      reset();renderer.render(post,flat);return;
    }
    const w=size.x,h=size.y;
    if(lastCity.value?.image.width!==w||lastCity.value?.image.height!==h){
      lastCity.value?.dispose();
      const history=new T.FramebufferTexture(w,h);
      history.name='강 건너 윤곽';history.magFilter=history.minFilter=T.LinearFilter;
      lastCity.value=history;reset();
    }
    const t=u.layers.value;
    const tag=Number(u.reflections.value)+2*Number(u.wet.value)+4*t.x+8*t.y+16*t.z;
    const same=valid&&tag===signature&&late===u.dusk.value&&zoom===camera.zoom;
    moving=same&&!old.equals(camera.matrixWorld);
    hasHistory.value=moving&&position.distanceToSquared(camera.position)<.72&&
      Math.abs(orientation.dot(camera.quaternion))>.99996;
    renderer.render(post,flat);
    // One GPU copy after a change. A stationary camera needs no history
    // transfer after settling, even when animated water fills the frame.
    if(!same||moving||priorMove){
      renderer.copyFramebufferToTexture(lastCity.value);
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      position.copy(camera.position);orientation.copy(camera.quaternion);
      old.copy(camera.matrixWorld);zoom=camera.zoom;late=u.dusk.value;
      valid=true;signature=tag;
    }
    priorMove=moving;
  }
  return {uniforms:{lastCity,lastProject,hasHistory},present,reset};
}
