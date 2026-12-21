// Independent diagnostic for an intermittent framebuffer hash mismatch.
// Replay the same transition from boat to quay. Keep the exact comparisons
// in installed.mjs intact. Do not feed these frames back into that audit.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {sha,digest,json,work} from './io.mjs';

const file=process.argv[2]||'index.html';
const sequence=['stop0','floodgate','train','whiteout','lowFlood','blocks','estate','helm',
                'pierSun','pontoons','desk','pierSun','desk'];
const cases=sequence.map((name,i)=>({key:name+'-'+i,pose:poses[name],watch:i>=8}));
const reference=new Map();
const log={html:digest(file),runs:[]};

function compare(base,now){
  assert.equal(base.length,now.length);
  let pixels=0,max=0,alpha=0;
  for(let i=0;i<now.length;i+=4){
    const d=Math.max(Math.abs(base[i]-now[i]),Math.abs(base[i+1]-now[i+1]),Math.abs(base[i+2]-now[i+2]));
    if(d)++pixels;
    if(base[i+3]!==now[i+3])++alpha;
    max=Math.max(max,d);
  }
  return {pixels,max,alpha};
}

for(const disable of [false,false,true,true]){
  const {page,info,browser,errors}=await open(file,1280,720,'native',[],disable?()=>{
    Object.defineProperty(window,'Worker',{value:undefined});
  }:null);
  try{
    const result=await page.evaluate(entries=>{
      const {a,r,c,u,gl,valley,draw,pose,w,h}=testView;
      const parts=new Map(valley.boat.dockside.list.map(row=>[row.mesh,row]));
      const render=r.renderBufferDirect,shots=[];
      let trace;
      r.renderBufferDirect=function(camera,scene,g,m,o,group){
        if(trace){
          const row=parts.get(o);
          trace.push([u.passID.value,row?.id||o.name||g.name||'-',m.name,!!m.defines?.SEALED_PARTS,
            row?.row.indexOf(g),g.drawRange.start,g.drawRange.count,g.index?.count,...o.matrix.elements]);
        }
        return render.apply(this,arguments);
      };
      try{
        for(const entry of entries){
          trace=null;
          pose(entry.pose);draw();
          if(entry.watch)trace=[];
          draw();
          const rgba=new Uint8Array(w*h*4);
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
          if(!trace)continue;
          let s='';
          for(let i=0;i<rgba.length;i+=4096)s+=String.fromCharCode(...rgba.subarray(i,i+4096));
          shots.push({key:entry.key,trace,camera:[...c.matrixWorld.elements,...c.projectionMatrix.elements],data:btoa(s)});
        }
      }finally{r.renderBufferDirect=render}
      return {shots,assembly:a.assembly,error:gl.getError(),lost:gl.isContextLost()};
    },cases);
    assert.deepEqual(errors,[]);
    assert.ok(!result.error&&!result.lost);
    if(disable)assert.deepEqual(result.assembly,[]);
    else assert.ok(result.assembly.length);
    if(log.runs.length)assert.deepEqual(info,log.runs[0].info);
    const row={info,assembly:result.assembly,views:{}};
    for(const {key,data,trace,camera} of result.shots){
      const bytes=Buffer.from(data,'base64'),draws=sha(JSON.stringify(trace));
      assert.equal(bytes.length,info.w*info.h*4);
      assert.ok(trace.length);
      if(!reference.has(key))reference.set(key,{bytes,draws,camera});
      const base=reference.get(key);
      assert.deepEqual(camera,base.camera,'camera '+key);
      assert.equal(draws,base.draws,'draw order, placement or draw range '+key);
      row.views[key]={hash:sha(bytes),draws,submissions:trace.length,...compare(base.bytes,bytes)};
    }
    assert.deepEqual(Object.keys(row.views),cases.filter(c=>c.watch).map(c=>c.key));
    log.runs.push(row);
    console.log(disable?'serial':'workers',log.runs.length,
      Object.entries(row.views).map(([k,v])=>k+' '+v.pixels+'px / max '+v.max).join(', '));
  }finally{await browser.close()}
}
assert.equal(digest(file),log.html);
mkdirSync(work,{recursive:true});
json(join(work,'repeat.json'),log);
console.log('Equal view transforms and draw order. Measured colour differences saved in repeat.json.');
