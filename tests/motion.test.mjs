import test from 'node:test';
import assert from 'node:assert/strict';
import {attention} from '../src/survivor/attention.mjs';
import {simulate,stats} from '../tools/motion/measure.mjs';
import {scenes,extraPaths} from '../tools/motion/path.mjs';
import {Walker} from '../src/engine/navigation.mjs';
import {turns,bounds} from '../tools/motion/pivot.mjs';

test('a runner can reverse over either foot without relocating a descending boot',async()=>{
  for(const hz of [30,60,120,144]){
    const s=bounds(await turns('.',hz));
    assert.equal(s.count,25);
    assert.ok(s.minContacts>0);
    assert.equal(s.buried,0);
    assert.equal(s.floating,0);
    assert.ok(s.driftMm<12&&s.peakAnkle3dMps<10&&s.longestSegmentMm<428,JSON.stringify(s));
  }
});

for(const hz of [30,60,120]){
  test('grounded footsteps, stair clearance and connected motion at '+hz+' Hz',async()=>{
    for(const path of [...scenes.slice(0,-1),...extraPaths]){
      const name=path[0],frames=await simulate('.',path,hz),s=stats(frames,name,hz);
      assert.ok(s.steps>0&&s.stanceFrames>0,name+' lacks contacts');
      assert.ok(s.peakStanceDriftMm<12,JSON.stringify(s));
      assert.ok(s.meanSlipCmPerSec<1.25,JSON.stringify(s));
      assert.ok(s.p95StanceGapMm<(name==='brake'&&hz===30?20:6),JSON.stringify(s));
      assert.equal(s.buriedFrames,0,JSON.stringify(s));
      assert.equal(s.floatingFrames,0,JSON.stringify(s));
      for(let i=1;i<frames.length;i++){
        const u=frames[i],p=frames[i-1];
        assert.ok(u.head.distanceTo(p.head)*hz<5.9,name+' head jump');
        for(let j=0;j<2;j++){
          const a=u.feet[j],b=p.feet[j];
          assert.ok(a.ankle.distanceTo(b.ankle)*hz<14,name+' ankle jump');
          assert.ok(a.hand.distanceTo(b.hand)*hz<10,name+' wrist jump');
          assert.ok(a.hip.distanceTo(a.knee)<.428&&a.ankle.distanceTo(a.knee)<.428,name+' stretched leg');
        }
      }
      if(name==='stairs'){
        assert.ok(s.steps>=11&&s.steps<=13);
        assert.ok(frames.at(-1).y>1.8&&frames.at(-1).y<2.1);
      }
      if(name==='track'||name==='downstairs')assert.ok(frames[0].y-frames.at(-1).y>1);
      if(name==='sprint')assert.ok(frames.at(-1).z< -17,'did not run full distance');
    }
  });
}
test('new climbing cadence leaves the flat route, collision and footfall clock alone',()=>{
  const a=new Walker([]),b=new Walker([]),p={p:[-2,1.63,-3],look:[-2,1.63,-4]};
  a.place(p);b.place(p);
  const left=[],right=[];
  for(let i=0;i<420;i++){
    const run=i>128&&i<301;
    a.update(1/120,1,0,run,0,1,(x,y,z,hit)=>left.push([x,y,z,hit.side]));
    b.control(1/120,1,0,run,0,1,(x,y,z,hit)=>right.push([x,y,z,hit.side]));
  }
  assert.deepEqual(right,left);
  assert.equal(a.rig.gait,b.rig.gait);
  assert.equal(a.z,b.z);
});
test('fixations precede neck turns, lids return to rest, breathing responds to effort',()=>{
  const face=attention(),rig={gain:0,run:0,air:0,effort:0};
  const play=t=>{
    face.update(t,rig,{display:true,look:0},{turn:0,bank:0,brake:0},0,0);
    const {gaze,emotion,yaw,nod,cloth,say}=face;
    assert.ok([...gaze,...emotion,...say,...cloth,yaw,nod].every(Number.isFinite));
    assert.equal(gaze.z,emotion.x);
    return {x:gaze.x,closed:gaze.z,yaw,jaw:say.x};
  };
  const still=play(1.9),glance=play(2),follow=play(2.47);
  assert.ok(still.x-glance.x>5&&Math.abs(still.yaw-glance.yaw)<.0001);
  assert.ok(follow.yaw<glance.yaw-.03);
  assert.ok(play(1.965).closed>.99&&play(2.27).closed<.2);
  assert.deepEqual(play(1.9),still);
  rig.run=rig.gain=rig.effort=1;
  assert.ok(play(1.9).jaw>still.jaw+.1);
});
