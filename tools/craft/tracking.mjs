import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [file='index.html',destination='.work/craft/tracks',wide='1280']=process.argv.slice(2);
const {page,browser,errors,info}=await open(file,+wide,Math.round(+wide*.5625));
mkdirSync(destination,{recursive:true});
const results={info,views:{}};
try{
  for(const id of ['blocks','apartments','farBank','tall','daytime']){
    const checks=await page.evaluate(p=>{
      const {gl,c,a,draw,w,h,pose}=testView;
      const frame=new Uint8Array(w*h*4),held=new Uint8Array(frame.length);
      const history=a.finish.hasHistory;
      const read=t=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,t);
      const delta=()=>{
        let count=0,max=0,sum=0;
        for(let i=0;i<frame.length;i+=4){
          const d=Math.max(Math.abs(frame[i]-held[i]),Math.abs(frame[i+1]-held[i+1]),Math.abs(frame[i+2]-held[i+2]));
          if(d>max)max=d;
          if(d>0)count++;
          sum+=d;
        }
        return {count,peak:max,mean:sum/(w*h)};
      };
      pose(p);draw();draw();
      const right=c.position.clone().set(1,0,0).applyQuaternion(c.quaternion).toArray();
      const shift=(d,z=1)=>{const move=q=>q.map((k,i)=>k+right[i]*d);return {...p,p:move(p.p),look:move(p.look),zoom:p.zoom*z}};
      const cases={};
      for(const [name,travel,zoom,turn] of [
        ['walk',.026,1,0],['reverse',.001,1,0],['cameraJump',1.013,1,0],
        ['zoom',1.019,.86,0],['turn',1.019,.86,.107],['return',.02,1,0],
        ['slowPan',.02,1,.00072],['rest',.02,1,.00072]
      ]){
        pose(shift(travel,zoom));
        c.rotation.y+=turn;c.updateMatrixWorld();
        draw();read(frame);
        const reused=history.value;
        draw();read(held);
        const afterHold=history.value;
        const change=delta();
        draw();read(frame);
        cases[name]={reused,afterHold,change,rest:delta()};
      }
      return {cases,error:gl.getError(),lost:gl.isContextLost()};
    },poses[id]);
    assert.equal(checks.error,0);assert.equal(checks.lost,false);assert.deepEqual(errors,[]);
    for(const [name,q] of Object.entries(checks.cases)){
      assert.equal(q.reused,['walk','reverse','slowPan'].includes(name),id+' '+name);
      assert.equal(q.afterHold,false);
      if(!q.reused)assert.equal(q.change.peak,0,id+' '+name+' cut must equal the same frame at rest');
      assert.equal(q.rest.peak,0,id+' '+name+' must settle');
      assert.ok(q.change.peak<=15,id+' '+name+' difference exceeded the history clamp');
    }
    results.views[id]=checks.cases;
    console.log(id,'ok, pan peak',checks.cases.slowPan.change.peak,'walk peak',checks.cases.walk.change.peak);
  }
  writeFileSync(resolve(destination,'tracking.json'),JSON.stringify(results,null,2));
}finally{await browser.close()}
