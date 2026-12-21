import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Mesh,MeshBasicMaterial,DoubleSide,Raycaster} from 'three';
import {QUAY} from '../src/scene/quay-plan.mjs';
import {seeded} from '../src/scene/kit.mjs';
import {launchParts,pierParts} from '../src/scene/patrol.mjs';
import {watersideModel} from '../src/scene/waterside.mjs';
import {crossingModel} from '../src/scene/crossing-model.mjs';
import {skylineData} from '../src/scene/skyline-city.mjs';
import {underway,channel,clearance,floodChart,launch,checkpoint} from '../src/game/channel.mjs';

const shores=[watersideModel(),watersideModel(true)];
const maps=[false,true].map((small,i)=>floodChart([...shores[i],...crossingModel(small),...skylineData(small).geometry]));
test('launch, working instruments, landing and shore use real indexed nondegenerate geometry',()=>{
  const a=new Vector3(),b=a.clone(),c=b.clone();
  for(const small of [false,true]){
    const parts=launchParts(small);
    assert.deepEqual(parts.map(p=>p.geometry.name),['해솔호','키','스로틀','속력','회전수']);
    const site=pierParts(small),vessel=parts.map(p=>p.geometry);
    const count=group=>group.reduce((n,g)=>n+g.index.count/3,0);
    assert.ok(count(vessel)<16000&&count(vessel)>8000);
    assert.ok(count(site)<22000);
    assert.ok(count(shores[Number(small)])<300000);
    for(const g of [...vessel,...site,...shores[Number(small)]]){
      const p=g.attributes.position,id=g.index;
      assert.ok(id.array instanceof Uint16Array,g.name);
      assert.ok(p.array.every(Number.isFinite));
      for(let j=0;j<id.count;j+=3){
        a.fromBufferAttribute(p,id.getX(j));b.fromBufferAttribute(p,id.getX(j+1));c.fromBufferAttribute(p,id.getX(j+2));
        if(!(b.sub(a).cross(c.sub(a)).lengthSq()>1.e-17))assert.fail('degenerate face in '+g.name);
      }
    }
  }
});
test('the road fill leaves both the passage and the view of the sky open above the landing',()=>{
  const twoSides=new MeshBasicMaterial({side:DoubleSide});
  for(const group of shores){
    const blocks=group.map(g=>new Mesh(g,twoSides));
    for(const d of [11.72,12.68,14,15,15.73,16.2,16.65,17,18,19,20,21]){
      for(const side of [-1.75,0,1.75]){
        const h=6.05+Math.max(0,d+QUAY.run)*4.42/7.8;
        const p=new Vector3(-d,h,-QUAY.axis+side);
        const toTop=new Vector3(QUAY.crest,10.241,-QUAY.axis+.641*side).sub(p);
        const ray=new Raycaster(p,toTop.clone().normalize(),.01,toTop.length());
        const hits=ray.intersectObjects(blocks,false);
        assert.equal(hits.length,0,'obstruction at '+d+' '+side+' '+hits[0]?.object.name);
      }
    }
  }
});
test('navigation distinguishes the bridge overhead from pylons and the grounded ferry',()=>{
  for(const map of maps){
    assert.equal(map.margin(147,-16),0);
    assert.equal(map.margin(112,53),0);
    assert.equal(map.margin(65,-130),0);
    assert.equal(map.margin(-176,0),0);
    assert.ok(map.margin(188,-10)>12);
    assert.ok(map.margin(...underway)>clearance);
    let last=underway;
    for(const [i,{goal,marker}] of channel.entries()){
      assert.ok(map.margin(...goal)>clearance,channel[i].name);
      assert.equal(map.margin(...marker),0);
      const route=map.path(last[0],last[1],goal);assert.ok(route.length);
      for(const point of route){
        assert.ok(map.visible(last[0],last[1],...point));last=point;
      }
      assert.deepEqual(last,goal);
      assert.deepEqual(checkpoint(i+1).slice(0,2),goal);
    }
  }
});
test('manual steering brakes, reverses, disengages the pilot and catches the hull on contact',()=>{
  for(const map of maps){
    const b=launch(map);b.pilot();
    b.step(.1,1,.7);assert.ok(!b.automatic&&b.helm>0);
    for(let j=0;j<60;j++)b.step(1/60,1);
    const pos=b.speed;assert.ok(pos>1);
    for(let j=0;j<80;j++)b.step(1/60,-1);
    assert.ok(b.speed<0);
    b.reset();b.yaw=Math.PI;
    for(let j=0;j<125;j++)b.step(.055,1);
    assert.ok(b.limit&&b.d>36.2&&b.d<39);
    assert.ok(map.margin(b.d,b.s)>=clearance);
    b.reset();assert.equal(b.speed,0);assert.equal(b.leg,0);assert.equal(b.turn,0);
    assert.ok(Math.abs(b.d-underway[0])<1e-7);
  }
});
test('both presets steer around real hazards when re-engaged away from a checkpoint',()=>{
  const r=seeded(450131);
  for(const map of maps)for(let k=0;k<25;k++){
    const b=launch(map,k%5);
    if(k>4){
      let d,s;
      do{d=36+241*r();s=-52+156*r()}while(map.margin(d,s)<clearance);
      Object.assign(b,{d,s,yaw:r()*6.283});
    }
    assert.ok(b.pilot());
    const hz=[20,30,48,60,120][k%5];
    for(let j=0;j<130*hz&&!b.arrived;j++){
      const leg=b.leg;b.step(1/hz);
      assert.ok(map.margin(b.d,b.s)>=clearance);
      assert.ok(b.leg===leg||b.leg===leg+1);
    }
    assert.ok(b.arrived,'pilot '+k);assert.equal(b.leg,5);
    assert.equal(b.automatic,false);assert.equal(b.pilot(),false);
    for(let j=0;j<5;j++)b.step(.1,1,-1);
    assert.equal(b.leg,5);
  }
});
