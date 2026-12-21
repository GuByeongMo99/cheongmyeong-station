import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {scree} from '../src/scene/scree.mjs';
import {P} from '../src/scene/plan.mjs';
import {xyz} from '../src/scene/bore-plan.mjs';

function fixture(){
  const g=new BufferGeometry();
  // The second triangle of each quad must follow the indices, including
  // the diagonals at the boundary between debris and unbroken surfaces.
  const triplets=[
    [[-6.1,.29,-7.6],[-4.7,.35,-7.6],[-4.7,.39,-9.05],[-6.1,.26,-9.05]],
    [[-6.4,P.roof,-8],[-4.65,P.roof,-8],[-4.7,P.roof+.32,-8.53],[-6.42,P.roof+.6,-8.53]],
    [xyz(61.4,-1.74,-.97),xyz(61.4,-.52,-.97),xyz(63.96,-.52,-1.07),xyz(63.96,-1.74,-1.06)]
  ];
  g.setAttribute('position',new Float32BufferAttribute(triplets.flat(2),3));
  g.setAttribute('surfaceID',new Float32BufferAttribute([0,1,2].flatMap(t=>[t,t,t,t]),1));
  g.setIndex([0,4,8].flatMap(i=>[i,i+1,i+2,i,i+2,i+3]));
  return g;
}
function sample(geometry,small){
  const meta={materials:['rubble','spall','boreBed']};
  const debris=[],batch={visit(){},item:(...args)=>debris.push(args)};
  const map=scree({meta,geometry},batch,small);
  const {data,width,depth}=map.image;
  assert.equal(depth,7);
  const channels=[];
  for(let i=0;i<7;i++)channels.push(data.subarray(i*4*width*width,(i+1)*4*width*width));
  map.dispose();
  return {debris,channels};
}
for(const small of [true,false]){
  test('indexed collapse, roof edge, tunnel and supporting fragments match original triangle order at '+(small?288:576)+'px',()=>{
    const g=fixture(),expected=sample(g.toNonIndexed(),small),actual=sample(g,small);
    for(const layer of [0,2,4,5])assert.ok(expected.channels[layer].some(d=>d!==255));
    for(const height of [y=>y>.2&&y<.5,y=>y>P.roof-.05,y=>y<-.8]){
      assert.ok(expected.debris.some(r=>height(r[2])));
    }
    assert.deepEqual(actual.debris,expected.debris);
    for(const [i,bytes]of expected.channels.entries()){
      assert.ok(Buffer.from(bytes).equals(actual.channels[i]),'mismatched layer '+i);
    }
  });
}
