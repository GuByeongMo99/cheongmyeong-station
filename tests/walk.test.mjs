import test from 'node:test';
import assert from 'node:assert/strict';
import {kit} from '../src/scene/kit.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {overhang} from '../src/scene/overhang.mjs';
import {P,UP,COLUMN,PIERS,STOPS,EYE} from '../src/scene/plan.mjs';
import {returnTrip} from '../tools/tunnel-route.mjs';
import {Walker,validFooting} from '../src/engine/navigation.mjs';

const world=kit();
structure(world);railway(world);fittings(world);overhang(world);
function walkTo(w,x,s){
  w.walk(x-w.x,-s-w.z);
  assert.ok(Math.abs(w.x-x)<.002&&Math.abs(w.z+s)<.002,`stuck at ${w.x},${-w.z} targeting ${x},${s}`);
}
test('all saved views are safe to resume',()=>{
  const w=new Walker(world.blocks);
  for(const stop of STOPS){
    w.place(stop);
    assert.ok(validFooting(w.x,w.z,w.floor,w.blocks),stop.name);
    assert.ok(Math.abs(w.floor+(stop.low?1.01:EYE)-w.eyeY)<1e-6,stop.name);
  }
});
test('walk from the reference through both staircases, to the tunnel and back',()=>{
  const w=new Walker(world.blocks);
  for(const [x,s] of [[-1,2.5],[-1.8,7],[-1.8,12.8],[-14,12.8]])walkTo(w,x,s);
  assert.equal(w.floor,UP.rise);
  walkTo(w,-.35,12.8);assert.equal(w.floor,0);
  walkTo(w,-.35,47.2);assert.equal(w.floor,P.bed);
  for(const [x,s] of [...returnTrip,[-.35,47.2],[-.35,0],[0,0]])walkTo(w,x,s);
  assert.equal(w.floor,0);
});
test('a standing walker cannot walk off the edge or through a pillar, bench or rubble',()=>{
  const w=new Walker(world.blocks);
  w.walk(7,0);assert.ok(w.x<P.edge-.21&&w.x>.38);
  // All seats share their leading edge now the worker is the player.
  for(const [s,edge] of [[PIERS[1],COLUMN.x+COLUMN.size/2],[5.748,-5.18],[6,-5.18],[6.39,-5.18],[8.6,-2.98]]){
    w.place(STOPS[0]);w.walk(0,-s);w.walk(-9,0);
    assert.ok(w.x>edge+.209&&w.x<edge+.29,String([s,w.x,edge]));
  }
});
test('approach and release a wall, no false gait when blocked',()=>{
  const w=new Walker(world.blocks);
  w.place({p:[0,EYE,0],look:[1,EYE,0]});
  for(let i=0;i<120;i++)w.update(1/60,1,0,true,false,1);
  const g=w.rig.gait;
  for(let i=0;i<120;i++)w.update(1/60,1,0,true,false,1);
  assert.equal(w.speed,0);assert.equal(g,w.rig.gait);
  w.update(.21,-1,0,false,false,1);
  assert.ok(w.speed>0);
});
test('same speed and footfalls at 30, 60, 120 Hz, crouch then stand',()=>{
  const travel=[];
  for(const hz of [30,60,120]){
    const w=new Walker(world.blocks);
    w.place({p:[-1.35,EYE,0],look:[-1.35,EYE,-1]});
    let count=0;
    for(let i=0;i<5*hz;i++)w.update(1/hz,1,0,i>=hz&&i<3*hz,false,1,()=>count++);
    travel.push([Number(w.z.toFixed(3)),count]);
    for(const low of [true,false]){
      for(let i=0;i<hz;i++)w.update(1/hz,0,0,false,low,1);
      assert.ok(Math.abs(w.eyeY-(low?1.01:EYE))<.001);
    }
  }
  assert.deepEqual(travel[0],travel[2]);assert.deepEqual(travel[1],travel[2]);
});
