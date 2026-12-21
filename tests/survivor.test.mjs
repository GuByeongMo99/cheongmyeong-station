import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Walker,validFooting} from '../src/engine/navigation.mjs';
import {detailLevel,encounter,facePoint} from '../src/survivor/seat.mjs';
import {performanceRig,utterance} from '../src/survivor/performance.mjs';
import {scriptFor} from '../src/survivor/dialogue.mjs';
import {prompt,items,blank,loadSave} from '../src/game/mission.mjs';

test('the embedded survivor derives from the approved sculpt and every detail tier has valid indexed data',()=>{
  const packed=readFileSync('assets/doyun.bin'),bytes=gunzipSync(packed);
  const size=bytes.readUInt32LE(0),base=(size+7)&~3;
  const meta=JSON.parse(bytes.subarray(4,4+size));
  assert.equal(meta.version,2);
  // The uncompressed working sculpt stays in the local art archive. A
  // clean checkout still checks the approved input and the exact runtime.
  const approved=JSON.parse(readFileSync('assets/doyun.source.json','utf8'));
  const sha=b=>createHash('sha256').update(b).digest('hex');
  assert.equal(meta.source,approved.sculpt);
  assert.equal(sha(packed),approved.runtime);
  const sculpt='review/face/Cheongmyeong.glb';
  if(existsSync(sculpt))assert.equal(sha(readFileSync(sculpt)),approved.sculpt);
  assert.deepEqual(meta.parts.map(p=>p.role),['skin','eye','eye','mouth','stubble','locks','fibres','suit']);
  assert.equal(meta.tex.length,5);
  const ranges=[];
  const span=([at,n])=>{
    assert.equal(at%4,0);assert.ok(at>=0&&n>0&&base+at+n<=bytes.length);
    ranges.push([at,at+n]);
  };
  meta.tex.forEach(span);
  const tris=[0,0,0,0];
  for(const {role,count,attributes,levels} of meta.parts){
    assert.equal(levels.length,4);
    assert.ok(count>0&&attributes.position&&attributes.normal);
    if(role==='skin')for(const k of ['move0','move1','move2','tan4','bend0','bend1','bend2'])assert.ok(attributes[k]);
    if(role==='suit'){
      const [at,n,channels,type]=attributes.weights;
      assert.equal(channels,4);assert.equal(type,'Uint8Array');
      const joints=bytes.subarray(base+at,base+at+n),seen=new Set(),regions=new Set();
      for(let i=0;i<joints.length;i+=4){
        seen.add(joints[i]);seen.add(joints[i+1]);regions.add(joints[i+3]);
      }
      assert.deepEqual(seen,new Set(Array.from({length:16},(_,i)=>i)));
      assert.deepEqual(regions,new Set([1,2,3,4,5,6,7]));
    }
    for(const v of Object.values(attributes)){
      span(v);
      assert.equal(v[1],count*v[2]*globalThis[v[3]].BYTES_PER_ELEMENT);
    }
    let last=Infinity;
    for(const [i,level] of levels.entries()){
      if(!level){last=0;continue}
      span(level);
      const Type=count>=65536?Uint32Array:Uint16Array;
      const ix=new Type(bytes.buffer,bytes.byteOffset+base+level[0],level[1]/Type.BYTES_PER_ELEMENT);
      assert.equal(ix.length%3,0);assert.ok(ix.length<=last);
      last=ix.length;tris[i]+=last/3;
      assert.ok(ix.every(j=>j<count),role+' invalid triangle index');
    }
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<ranges.length;i++)assert.ok(ranges[i][0]>=ranges[i-1][1]);
  assert.ok(tris[0]>=260000&&tris[1]<tris[0]*.39&&tris[2]<tris[0]*.13&&tris[3]<tris[0]*.031);
  assert.ok(packed.length<10*1024*1024);
});
test('close-up, near, middle and distance tiers have bidirectional hysteresis',()=>{
  assert.deepEqual([600,198,60,12].map(px=>detailLevel(px)),[0,1,2,3]);
  for(const [i,edge] of [310,108,40].entries()){
    assert.equal(detailLevel(.97*edge,i),i);
    assert.equal(detailLevel(1.03*edge,i+1),i+1);
    assert.equal(detailLevel(.82*edge,i),i+1);
    assert.equal(detailLevel(1.17*edge,i+1),i);
  }
});
test('the former encounter never competes with the receiver or blocks the floor',()=>{
  const w=new Walker([]);
  w.place(encounter);
  assert.equal(prompt(0,w)?.key,'bench');
  assert.ok(validFooting(-4.79,-6.39,0,w.blocks));
  for(const p of [encounter.p,[-4.42,1.63,-6.39],[-4.61,1.01,-6.39],[-3.917,1.63,-5.19],[-4.15,1.63,-6.97]]){
    w.place({p,look:items.bench.at});assert.equal(prompt(0,w)?.key,'bench',String(p));
    w.place({p,look:facePoint});
    assert.equal(prompt(0,w)?.key,'bench');
    for(let i=1;i<8;i++)assert.notEqual(prompt(i,w)?.key,'survivor');
  }
});
test('travel notes track the eight story steps and the homecoming without writing game state',()=>{
  const save=blank(),seen=new Set();
  for(let i=0;i<=8;i++){
    const lines=scriptFor(Math.min(i,7),i===8);
    assert.equal(lines.choices.length,2);
    assert.ok(lines.choices.every(q=>q.length===2&&q.every(s=>s.length>4)));
    seen.add(lines.opening);
  }
  assert.equal(seen.size,9);
  assert.equal(scriptFor(-1).opening,scriptFor(0).opening);
  assert.deepEqual(loadSave(JSON.stringify(save)),save);
});
test('breathing and speech evolve in seconds, settle between lines, and respond to the flashlight',()=>{
  const eye={x:-4.2,y:1.328,z:-6.13};
  const rig=performanceRig();
  const s=utterance('아 오 이');
  assert.ok(s.sounds[0][2]>s.sounds[1][2]&&s.sounds[1][3]>s.sounds[2][3]);
  rig.speak('아 오 이',0);
  assert.equal(rig.sample(0,eye,false,0).mouth,0);
  const speak=rig.sample(.30,eye,false,0);
  assert.ok(speak.mouth>.78&&speak.attention>.9);
  rig.speak('',.32);
  assert.equal(rig.sample(.34,eye,true,0).mouth,0);
  assert.ok(rig.sample(.60,eye,true,0).blink>.9);
  rig.reset();
  const a=rig.sample(.6,eye,false,0);assert.ok(a.blink<.22);
  const poses=[30,60,120].map(hz=>{
    const r=performanceRig();let f;
    r.speak('청명역이에요.',.24);
    for(let i=0;i<=hz;i++)f=r.sample(i/hz,eye,false,0);
    return f;
  });
  for(const p of poses){
    assert.ok(Math.abs(p.yaw-poses[0].yaw)<.003);
    assert.equal(p.mouth,poses[0].mouth);
    assert.ok(Object.values(p).every(Number.isFinite));
  }
});
