// Locate first-use stalls at station/river boundary with a GPU readback.
// Writes diagnostic batch data only. Do not use these samples as FPS.
import {open} from './probe.mjs';
import {poses as views} from './views.mjs';
import {floorAt} from '../../src/engine/navigation.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [game='index.html',file='.work/craft/entry.json',width='1920',q='native']=process.argv.slice(2);
const t=performance.now();
const {browser,page,errors,info}=await open(game,+width,Math.round(+width*9/16),q,q==='eco'?['--force_low_power_gpu']:[]);
try{
  const setup=performance.now()-t;
  const stations=[-2,-6,-7.6,-8.5,-9,-10,-10.69,-10.73,-10.82,-10.851,-10.89,-11.1,-11.3,-11.81,-12.3,-13,-14.3,-15.6,-17,-18,-19,-20,-21,-22,-23,-24,-25,-26,-27,-28,-29,-30,-31,-32];
  const poses=stations.map((x,i)=>{
    const y=floorAt(x,-12.75)+1.62,pitch=.13+Math.min(.36,Math.abs(x+11.3)*.18);
    return {story:-1,gate:1,p:[x,y,-12.75],look:[x-10,y+10*Math.tan(x< -12.7?x< -24?.01:.294:pitch),-13.01],t:10+i*.019};
  });
  for(const key of ['daytime','blocks','market','parked','helm','underway','ferryClose','pierApproach','desk','pontoons']){
    if(views[key])poses.push({key,...views[key]});
  }
  const report=await page.evaluate(({poses,detail})=>{
    const {gl,c,r,draw,pose}=testView,now=()=>performance.now();
    const round=t=>Math.round(t*100)/100,buf=new Uint8Array(4);
    function fence(){
      // Read from the resolved default buffer between full frames.
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    }
    let stats,memory,fresh=[],source='';
    // During an optional material-level diagnostic a different framebuffer
    // can be bound. Complete the submitted GL work without changing state.
    const drain=()=>{
      const current=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      if(current)gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      fence();
      if(current)gl.bindFramebuffer(gl.READ_FRAMEBUFFER,current);
    };
    const direct=r.renderBufferDirect;
    const known=new Set();
    r.renderBufferDirect=function(camera,scene,g,m,o){
      const id=m.id,first=!known.has(id);
      const key=m.name||o.name||String(m.id);
      if(first){known.add(id);fresh.push(key)}
      const mark=detail&&first;
      if(mark)drain();
      const start=now();source=key;
      const v=direct.apply(this,arguments);
      if(mark)drain();
      if(mark||now()-start>3.5)stats.push([key,round(now()-start)]);
      source='';
      return v;
    };
    for(const name of ['bufferData','texStorage2D','texStorage3D','texImage2D','texImage3D','generateMipmap']){
      const op=gl[name];
      gl[name]=function(...args){
        if(name==='bufferData')memory.bytes+=args[1]?.byteLength??Number(args[1])??0;
        else if(name.startsWith('texStorage'))memory.textures.push([source,...args.slice(1)]);
        const s=now(),answer=op.apply(this,args);
        if(now()-s>2)stats.push([name,round(now()-s)]);
        return answer;
      };
    }
    const frames=[];
    for(const loop of [0,1])for(const p of poses){
      stats=[];fresh=[];memory={bytes:0,textures:[]};
      pose(p);r.info.reset();fence();
      const t=now();
      draw();
      const cpu=now()-t;fence();
      const ms=now()-t;
      frames.push({loop,x:p.key??c.position.x,ms:round(ms),cpu:round(cpu),memory,stats,fresh,calls:r.info.render.calls,errors:gl.getError()});
    }
    return {frames,boot:window.startupMarks||null};
  },{poses,detail:process.argv.includes('--detail')});
  assert.deepEqual(errors,[]);assert.ok(report.frames.every(d=>!d.errors));
  console.log('setup',Math.round(setup),report.boot||'');
  for(const d of report.frames)if(d.loop===0&&(d.ms>7||d.fresh.length||d.memory.bytes>131072||d.memory.textures.length))console.log(d.x,d.ms,d.cpu,'buffer KiB',Math.round(d.memory.bytes/1024),'images',d.memory.textures.length,d.stats,d.fresh);
  writeFileSync(file,JSON.stringify({info,setup,...report},null,2));
}finally{await browser.close()}
