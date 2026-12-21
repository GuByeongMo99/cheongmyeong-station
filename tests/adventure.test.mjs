import test from 'node:test';
import assert from 'node:assert/strict';
import {kit} from '../src/scene/kit.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {overhang} from '../src/scene/overhang.mjs';
import {quay} from '../src/scene/quay.mjs';
import {outpost} from '../src/scene/outpost.mjs';
import {maintenance} from '../src/scene/maintenance.mjs';
import {SURFACE_VIEWS,QUAY} from '../src/scene/quay-plan.mjs';
import {xyz} from '../src/scene/bore-plan.mjs';
import {Walker,validFooting} from '../src/engine/navigation.mjs';
import {spawns,waypoint,blank,loadSave,sequence,prompt,items,CALL} from '../src/game/mission.mjs';
import {circuit,initial,hint,fixed,validLinks,WIRES} from '../src/game/circuit.mjs';
import {reception,panorama} from '../src/game/transmission.mjs';

const k=kit();
for(const generate of [structure,railway,fittings,overhang,quay,outpost,maintenance])generate(k);
const zero=Array(12).fill(0);
function follow(w,stage,stride=.063){
  const goal=stage===7?'boat':sequence[stage];
  let stuck=0;
  for(let t=0;t<5000;t++){
    const dest=waypoint(stage,w.x,w.z);
    assert.ok(dest,'missing waypoint at '+stage);
    const [x,,z]=dest.at;
    w.yaw=Math.atan2(w.x-x,w.z-z);
    if(prompt(stage,w)?.key===goal)return;
    const before=[w.x,w.z];
    const step=Math.min(stride,Math.hypot(x-w.x,z-w.z));
    w.walk(-Math.sin(w.yaw)*step,-Math.cos(w.yaw)*step);w.eyeY=w.floor+1.63;
    if(before[0]===w.x&&before[1]===w.z)stuck++;else stuck=0;
    if(stuck>2)break;
  }
  throw Error('stuck at '+[w.x,w.z]+' approaching '+goal+' via '+waypoint(stage,w.x,w.z).point);
}
test('normal play can reach every item, without jumps, from the entrance to the ladder',()=>{
  for(const stride of [.029,.063,.114,.189]){
    const w=new Walker(k.blocks);w.place(spawns[0]);
    for(let i=0;i<8;i++){w.shutter(i>=6?1:0);follow(w,i,stride)}
    assert.ok(w.x< -31&&Math.abs(w.z+10.98)<2);
  }
});
test('each checkpoint and all outdoor positions have footing and a reachable next task',()=>{
  for(const [i,stop] of spawns.entries()){
    const w=new Walker(k.blocks);w.shutter(i>=6?1:0);w.place(stop);
    assert.ok(validFooting(w.x,w.z,w.floor,w.blocks),'stage '+i);
    assert.ok(Math.abs(w.eyeY-w.floor-1.63)<.002,'eye height '+i);
    follow(w,i);
  }
  for(const stop of SURFACE_VIEWS){
    const w=new Walker(k.blocks);w.shutter(1);w.place(stop);
    assert.ok(validFooting(w.x,w.z,w.floor,w.blocks),stop.name);
  }
});
test('the shutter blocks passage until its lower rim has cleared the player',()=>{
  const w=new Walker(k.blocks);
  w.place(spawns[6]);w.shutter(0);
  for(let i=0;i<17;i++)w.walk(-.2,0);
  assert.ok(w.x>QUAY.gate);
  w.shutter(.2);
  for(let i=0;i<13;i++)w.walk(-.2,0);
  assert.ok(w.x>QUAY.gate);
  w.shutter(1);
  for(let i=0;i<33;i++)w.walk(-.2,0);
  assert.ok(w.x< -20&&w.floor>6);
});
test('items cannot be taken through the train nose, the panel door or station walls',()=>{
  const test=(stage,p,key)=>{
    const w=new Walker(k.blocks);w.place({p,look:items[key].at});
    assert.notEqual(prompt(stage,w)?.key,key);
  };
  test(2,xyz(65.04,1.55,.41),'train');
  test(3,xyz(54.987,-1.112,.41),'fuse');
  test(1,[-3.971,1.63,-42.45],'desk');
  test(5,[-15.91,6.05,-13.477],'gate');
  test(6,[-32.114,10.47,-16.57],'radio');
});
test('only a fully wired circuit is accepted, and all reachable rotations have a hint',()=>{
  const moving=initial.map((_,i)=>i).filter(i=>!fixed.includes(i));
  const a=[...initial];let solved=0;
  for(let word=0;word<4**moving.length;word++){
    moving.forEach((i,j)=>a[i]=(word>>(2*j))&3);
    const result=circuit(a);
    if(result.complete){
      assert.deepEqual(result.masks,WIRES);
      assert.equal(result.seen.size,12);assert.equal(result.ends,3);assert.equal(result.leaks,0);
      assert.equal(hint(a),undefined);solved++;
    }else{
      const j=hint(a);assert.ok(moving.includes(j));assert.notEqual(result.masks[j],WIRES[j]);
    }
  }
  assert.equal(solved,4);assert.equal(circuit(initial).complete,false);
  const incomplete=[...zero];incomplete[7]=1;
  assert.ok(!circuit(incomplete).complete);
  assert.equal(validLinks(once(0)),false);
  function once(i){const a=[...zero];a[i]=1;return a}
});
test('save migration, malformed inputs and stage invariants',()=>{
  const data=blank(),read=s=>loadSave(JSON.stringify(s));
  assert.deepEqual(read(data),data);
  const older={stage:7,angles:zero,found:7,frequency:CALL,seconds:25.5};
  assert.deepEqual(read(older),{...blank(),...older});
  assert.deepEqual(read({...older,aboard:true,leg:4}),{...blank(),...older,aboard:true,leg:4});
  for(const patch of [{stage:8},{stage:-1},{stage:5},{stage:1.37},{leg:0},{leg:6},{home:true},
    {aboard:true},{found:-1},{found:16},{frequency:1402},{frequency:998.5},{seconds:-1},
    {angles:zero.slice(1)},{angles:[3,...zero.slice(1)]},{seconds:Infinity},{angles:null}])
    assert.equal(read({...data,...patch}),null,JSON.stringify(patch));
  for(const raw of [null,'','{','[0,1]','null'])assert.equal(loadSave(raw),null);
});
test('tower must be in the finder at precisely the carrier frequency',()=>{
  const sample=reception(.008,.004,CALL,.017);
  assert.ok(sample.locked&&sample.bearing&&sample.level===1);
  for(const q of [reception(0,0,CALL-1,.018),reception(.11,.06,CALL,.017),reception(.018,0,CALL,.018)]){
    assert.ok(!q.locked&&q.level>0&&q.level<1);
  }
  const w=new Walker(k.blocks);w.shutter(1);w.place(spawns[7]);
  const cam=panorama(w);
  assert.equal(cam(0,4),4);assert.equal(cam(13,4),1);
  assert.ok(w.pitch>-.06&&w.pitch<.21&&Number.isFinite(w.yaw));
});
