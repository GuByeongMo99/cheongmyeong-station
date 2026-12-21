// Timing diagnostic for *first use* of boat features. A sample at the
// start drains the old image. In-flight samples intentionally leave the GPU
// queue alone. This is a synthetic input, never part of a reported FPS run.
import {open} from './probe.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [game='index.html',out='.work/craft/cast-off.json',quality='eco']=process.argv.slice(2);
const eco=quality==='eco',w=eco?1280:1920;
const {browser,page,errors,info}=await open(game,w,w*9/16,quality,eco?['--force_low_power_gpu']:[]);
try{
  const log=await page.evaluate(async()=>{
    const {relay,draw,walker}=review;
    const {r,gl,u}=testView;
    const profile={stage:7,angles:Array(12).fill(0),frequency:1015,seconds:121,leg:-1,home:false,aboard:false,found:0};
    const now=()=>performance.now(),ms=t=>Math.round((now()-t)*100)/100;
    const wait=()=>new Promise(done=>requestAnimationFrame(done));
    const p=new Uint8Array(4),drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    let g='',row=null;
    const log=[],known=new Set(),seen=new Set();
    const direct=r.renderBufferDirect;
    r.renderBufferDirect=function(cam,scene,geometry,material,mesh){
      if(!row)return direct.apply(this,arguments);
      const name=mesh.name||material.name||geometry.name||mesh.id;
      if(!known.has(geometry.id)){known.add(geometry.id);row.buffers.push(name)}
      if(!seen.has(material.id)){seen.add(material.id);row.materials.push(name)}
      g=name;
      const t=now(),v=direct.apply(this,arguments);
      if(ms(t)>1.2)row.events.push(['submit',name,ms(t)]);
      g='';return v;
    };
    for(const key of ['bufferData','bufferSubData','texStorage2D','texStorage3D','texImage2D','texImage3D','generateMipmap','getUniformLocation','getActiveUniform','getProgramParameter','getAttribLocation','getActiveAttrib','linkProgram','compileShader','drawArrays','drawElements']){
      const op=gl[key];
      gl[key]=function(...args){
        const t=now(),v=op.apply(this,args);
        if(row&&ms(t)>.75)row.events.push([key,g,ms(t)]);
        return v;
      };
    }
    for(let pass=0;pass<=1;pass++){
      row=null;relay.seed(profile);
      walker.place({p:[-30.84,9.1,-13.015],look:[-50,9.94,-13.015]});
      for(let j=0;j<10;j++){draw(19+j*.025,false);await wait()}
      drain();
      for(let j=0;j<65;j++){
        await wait();
        const t=now();row={pass,j,materials:[],buffers:[],events:[]};
        if(!j){relay.embark();relay.key({code:'Space',repeat:false})}
        relay.advanceFrame(.025);
        row.update=ms(t);
        draw(20+(j+1)*.025,false);
        row.cpu=ms(t);row.wash=Number(u.wash.value.z.toFixed(4));
        log.push(row);
      }
      row=null;drain();relay.title();
    }
    return {log,error:gl.getError(),lost:gl.isContextLost()};
  });
  writeFileSync(out,JSON.stringify({info,...log},null,2));
  assert.equal(log.error,0);assert.ok(!log.lost);assert.deepEqual(errors,[]);
  for(const z of log.log)if(z.j===0||z.cpu>4||z.materials.length||z.events.length||z.buffers.includes('물보라')){
    console.log([z.pass,z.j,z.wash,z.cpu,z.update,z.materials.length,z.buffers.length].join(' '),JSON.stringify(z.events).slice(0,250));
  }
}finally{await browser.close()}
