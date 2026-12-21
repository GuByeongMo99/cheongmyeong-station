import assert from 'node:assert/strict';

// A camera change and a one-code-value GPU rounding difference are separate.
export function cameraState(page){
  return page.evaluate(()=>{
    const {camera,uniforms,torch}=window.review.view;
    return {layers:uniforms.layers.value.toArray(),fixed:[
      ...camera.matrixWorld.elements,...camera.projectionMatrix.elements,
      uniforms.exposure.value,torch.intensity
    ]};
  });
}
// Exercise the actual key handlers again in a single WebGL readback sequence.
// A browser screenshot between renders may change the rounding of subpixel
// edges, even when the camera is stationary and no controls were pressed.
// Take the human-readable screenshots separately. No encoding, resizing or
// waiting for another composited browser frame inside this comparison.
export async function checkCycle(page,key,label=key){
  const change=await page.evaluate(key=>{
    const {view}=window.review,{camera,uniforms:u}=view;
    const gl=view.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const first=new Uint8Array(w*h*4),other=new Uint8Array(w*h*4);
    const read=buf=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    function delta(){
      read(other);
      let different=0,maximum=0;
      for(let i=0;i<first.length;i+=4){
        const d=Math.max(Math.abs(first[i]-other[i]),Math.abs(first[i+1]-other[i+1]),Math.abs(first[i+2]-other[i+2]));
        if(d>0){different++;maximum=Math.max(maximum,d)}
      }
      return {different,maximum,fraction:different/(w*h)};
    }
    const options=()=>[u.stage.value,u.wet.value,u.showLitter.value,u.clayView.value,u.reflections.value,...u.layers.value.toArray()];
    const prior=JSON.stringify(options());
    const pose=()=>JSON.stringify([...camera.matrixWorld.elements,...camera.projectionMatrix.elements,u.exposure.value,view.torch.intensity,u.seconds.value]);
    // Silent setters only change the uniforms. Render the intermediate
    // light state so both reference and restored captures follow the same
    // probe rebuild, then the same fixed-pose draw. No tolerance changes.
    window.review.setLayers(6,false);view.draw();
    window.review.setLayers(7,false);view.draw();
    view.draw();read(first);
    const fixed=pose(),steps=key==='L'?4:2,changes=[];
    for(let i=0;i<steps;i++){
      const data={code:'Key'+key,key:key.toLowerCase(),bubbles:true};
      window.dispatchEvent(new KeyboardEvent('keydown',data));
      window.dispatchEvent(new KeyboardEvent('keyup',data));
      view.draw();
      if(pose()!==fixed)throw Error('pose, light exposure or time changed');
      changes.push(delta());
    }
    const restored=changes.pop();
    if(JSON.stringify(options())!==prior)throw Error('controls failed to reset');
    return {...restored,glError:gl.getError(),minimumChange:Math.min(...changes.map(c=>c.different))};
  },key.toUpperCase());
  assert.equal(change.glError,0);
  assert.ok(change.minimumChange>100,'no visible change from '+label);
  assert.ok(change.maximum<=1&&change.fraction<.001,label+' did not return to the initial frame '+JSON.stringify(change));
  return {label,...change};
}

// Use the framebuffer of the actual offline viewer. No denoising, rescaling,
// browser controls or screenshot compression should enter these comparisons.
export async function checkLight(page,folder){
  await page.keyboard.press('1');
  const capture=async filename=>{
    const name=folder+'/'+filename+'.jpg';
    await page.screenshot({path:name,quality:95,type:'jpeg'});
  };
  const state=()=>cameraState(page);
  const initial=await state();
  assert.deepEqual(initial.layers,[1,1,1]);
  const before=await page.screenshot();
  async function key(k,layers,filename){
    await page.keyboard.press(k);
    assert.deepEqual(await state(),{layers,fixed:initial.fixed});
    if(filename)await capture(filename);
  }
  await key('g',[1,1,0],'no-bounce');
  const off=await page.screenshot();
  assert.ok(!off.equals(before),'switch has no visible effect');
  await key('g',[1,1,1]);
  await key('l',[1,0,0],'sun');
  await key('l',[0,1,0],'sky');
  await key('l',[0,0,1],'bounce');
  await key('l',[1,1,1]);
  await key('l',[1,0,0]);
  await key('g',[1,0,1]);
  await key('g',[1,0,0]);
  await key('0',[1,1,1]);

  const stats=await page.evaluate(()=>{
    const {setLayers,draw}=window.review;
    const gl=document.getElementById('scene').getContext('webgl2');
    const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
    const shot=mask=>{
      setLayers(mask);
      const data=new Uint8Array(W*H*4);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return data;
    };
    const nothing=shot(0),sun=shot(4),sky=shot(2),indirect=shot(1),off=shot(6),on=shot(7);
    const level=(d,i)=>(54*d[i]+183*d[i+1]+19*d[i+2])/256;
    let blackout=0,brightN=0,brightChange=0,clipped=0,nan=0,shadowN=0,shadowChange=0;
    const mean=[0,0,0,0,0];
    const frames=[sun,sky,indirect,off,on];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=4*((H-y-1)*W+x);
      blackout=Math.max(blackout,nothing[i],nothing[i+1],nothing[i+2]);
      for(let j=0;j<frames.length;j++)mean[j]+=level(frames[j],i);
      if(Math.min(on[i],on[i+1],on[i+2])===255)clipped++;
      const delta=level(on,i)-level(off,i);
      if(!Number.isFinite(delta))nan++;
      // Directly sunlit paving and the shaded face of the near column.
      if(x>W*.46&&x<W*.81&&y>H*.68&&y<H*.85&&level(sun,i)>210){
        brightN++;brightChange+=Math.abs(delta);
      }
      if(x>W*.089&&x<W*.187&&y>H*.56&&y<H*.79){
        shadowN++;shadowChange+=delta;
      }
    }
    draw();
    return {width:W,height:H,blackout,clipped,nan,brightN,shadowN,
      sunlightChange:brightChange/brightN,shadowChange:shadowChange/shadowN,
      mean:mean.map(n=>n/(W*H)),glError:gl.getError()};
  });
  assert.equal(stats.glError,0);
  assert.equal(stats.nan,0);
  assert.equal(stats.blackout,0,'all lights disabled must be black');
  assert.ok(stats.mean.slice(0,3).every(n=>n>5),'a lighting layer is missing');
  assert.ok(stats.clipped<stats.width*stats.height*.002,'white clipping');
  assert.ok(stats.brightN>10000,'sun patch missing');
  assert.ok(stats.sunlightChange<3,'sunlit floor changes too much when G toggles');
  assert.ok(stats.shadowChange>50,'the shadowed column is too dark');
  console.log('Lighting checks',JSON.stringify(stats));
  return stats;
}
