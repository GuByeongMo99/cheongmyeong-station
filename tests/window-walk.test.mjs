import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPixels,framesForWindows,checkMarkers} from '../tools/craft/window-walk.mjs';

test('the moving-window comparison distinguishes a pulse from a steady edge, even across atlas rows',()=>{
  // Fixed pixel tracks. Four frames are arranged in a 2 by 2 atlas.
  // An exact change of 12 counts, while 11 is too small.
  const frames=[[100,10,12,50],[112,21,0,62],[100,39,12,74],[110,26,25,48]];
  const strip={width:2,height:2,cols:2,count:4};
  const buf=Buffer.alloc(4*4*3);
  frames.forEach((values,f)=>values.forEach((v,i)=>{
    const start=((f%2)*2+Math.floor(f/2)*8+(i%2)+Math.floor(i/2)*4)*3;
    buf.fill(v,start,start+3);
  }));
  const shot={changed:[3,4,3],returns:[2,2],asset:'test'};
  const marks=checkPixels(buf,strip,shot);
  // Pixels 0 and 2 pulse on the second frame, then 1 and 3 on the third.
  assert.deepEqual(marks.map(s=>[...Buffer.from(s,'base64')]),[[0,0,0,0,0,2],[0,0,1,0,0,3]]);
  const atlas={...strip,pair:[shot]};
  checkMarkers(atlas,[marks]);
  assert.throws(()=>checkMarkers(atlas,[[Buffer.from([0,0,2,0,0,2]).toString('base64'),marks[1]]]));
  assert.throws(()=>checkMarkers(atlas,[[Buffer.from([0,0,1,0,0,4]).toString('base64'),marks[1]]]));
  assert.throws(()=>checkPixels(buf,strip,{...shot,returns:[2,3]}),/triplet ending at 3/);
  assert.throws(()=>checkPixels(buf.subarray(0,45),strip,shot));
});

test('the 41-frame window test keeps both builds and validates pulse counts against their neighbours',()=>{
  function profile(sha,n){
    const frames=Array.from({length:40},()=>[0,n/(826*229)]);
    const sheet={cols:4,sha256:sha.repeat(64)};
    const blocks={roi:[38,165,826,229],frames,sheet,returns:Array(39).fill(n-1)};
    return {frames:40,step:.022,info:{w:1280,h:720},regions:{blocks}};
  }
  const input={before:profile('a',4),after:profile('b',1)};
  const {pair}=framesForWindows(input);
  assert.equal(pair[0].ratio,100*117/(826*229*39));
  assert.equal(pair[1].ratio,0);
  input.after.regions.blocks.returns[38]=2;
  assert.throws(()=>framesForWindows(input));
});
