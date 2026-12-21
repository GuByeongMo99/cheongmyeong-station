// Profile first-use uploads and shader stages, replaying the river trip at
// fixed time steps. Readback and instrumentation alter timings. No numbers
// from this diagnostic are included in the measured EXE routes.
import {open} from './probe.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [game='index.html',out='.work/craft/arrive.json',quality='eco']=process.argv.slice(2);
const eco=quality==='eco',w=eco?1280:1920;
const {browser,page,errors,info}=await open(game,w,w*9/16,quality,eco?['--force_low_power_gpu']:[]);
try{
  const log=await page.evaluate(async()=>{
    const {relay,draw,walker,view,stepsAt}=review;
    const {r,gl,u}=testView;
    const profile={stage:7,angles:Array(12).fill(0),frequency:1015,seconds:121,leg:-1,home:false,aboard:false,found:0};
    const now=()=>performance.now(),ms=t=>Math.round((now()-t)*100)/100;
    const camera=view.camera;
    const p=new Uint8Array(4),drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    let g='',row=null;
    const log=[],known=new Set(),seen=new Set();
    const direct=r.renderBufferDirect;
    r.renderBufferDirect=function(cam,scene,geometry,material,mesh){
      if(!row)return direct.apply(this,arguments);
      const name=mesh.name||material.name||geometry.name||mesh.id;
      if(!known.has(geometry.id)){known.add(geometry.id);row.buffers.push([name,geometry.index?.count||0])}
      if(!seen.has(material.id)){seen.add(material.id);row.materials.push([name,material.name,material.defines?.PIER_LIT??0])}
      g=name;
      const t=now(),v=direct.apply(this,arguments);
      if(ms(t)>1.2)row.events.push(['submit',name,material.name,ms(t)]);
      g='';return v;
    };
    for(const key of ['bufferData','bufferSubData','texStorage2D','texStorage3D','texImage2D','texImage3D','generateMipmap','getUniformLocation','getActiveUniform','getProgramParameter','getAttribLocation','getActiveAttrib','linkProgram','compileShader','drawArrays','drawElements']){
      const op=gl[key];
      gl[key]=function(...args){
        const t=now(),v=op.apply(this,args);
        if(row&&ms(t)>.75)row.events.push([key,g,ms(t)]);
        if(row&&key==='texStorage2D')row.images.push([g,args[3],args[4]]);
        if(row&&key==='bufferData')row.bytes+=args[1]?.byteLength||0;
        return v;
      };
    }
    const tap=code=>relay.key({code,repeat:false});
    relay.seed(profile);walker.place({p:[-15.58,6.05,-13.015],look:[-23.95,8.94,-13.015]});
    for(let i=0;i<6;i++)draw(i*.112,false);
    const dt=.025;
    drain();
    let aboard=false,shots=0,settled=0,horned=0;
    for(let i=1;i<=95*40;i++){
      const elapsed=i*dt;
      const time=elapsed+3;
      row={time:elapsed,materials:[],buffers:[],events:[],images:[],bytes:0};
      const t=now();
      if(elapsed<7.06){
        walker.pitch=.338-.288*Math.min(1,Math.max(0,elapsed-3.68)/1.4);
        walker.update(dt,1,0,false,false,1,stepsAt(time,null,true));
      }else if(elapsed<17){
        const f=(elapsed-7.06)/9.94;
        walker.yaw=Math.PI*.5+.71*Math.sin(f*Math.PI*2);
        walker.pitch=.044+.068*Math.sin(f*11);
        walker.update(dt,0,0,false,false,1);
        const z=f>.113&&f<.887?4:1;
        if(camera.zoom!==z){camera.zoom=z;camera.updateProjectionMatrix()}
      }else{
        if(!aboard){relay.embark();tap('Space');aboard=true}
        const boat=relay.river.helm;
        if(boat.leg>=1&&shots<1){tap('KeyC');shots++}
        if(boat.leg>=3&&shots<2){tap('KeyC');shots++}
        if(boat.arrived){
          settled+=dt;
          if(settled>1.47&&horned===0||settled>2.32&&horned===1){tap('KeyE');horned++}
        }
      }
      relay.advanceFrame(dt);row.logic=ms(t);
      if(i%5&&!(elapsed>=16.825&&elapsed<18)&&!(elapsed>=70&&elapsed<75))continue;
      draw(time,false);
      row.cpu=ms(t);row.wash=u.wash.value.z;
      row.eye=camera.position.toArray();row.zoom=camera.zoom;
      if(row.cpu>=3||row.events.length||row.buffers.length||row.materials.length||row.images.length)log.push(row);
      row=null;
      // The drain is outside measured work. Keep the command queue shallow.
      drain();
    }
    return {log,error:gl.getError(),lost:gl.isContextLost(),home:relay.snapshot().home,shots,horned};
  });
  writeFileSync(out,JSON.stringify({info,...log},null,2));
  assert.equal(log.error,0);assert.ok(!log.lost&&log.home&&log.shots===2&&log.horned===2);assert.deepEqual(errors,[]);
  for(const z of log.log)if(z.cpu>4||z.materials.length||z.images.length)console.log(z.time.toFixed(3),
    z.cpu,z.logic,Math.round(z.bytes/1024),JSON.stringify([...z.images,...z.materials,...z.events]).slice(0,510));
}finally{await browser.close()}
