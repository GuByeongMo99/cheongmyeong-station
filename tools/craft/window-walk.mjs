// Same pixels as the moving-window stability test. The experiment counts
// sudden changes over two frames, and opposite jumps over three. Crossing a
// thin edge can trigger either measure. Keep colour, scale and order intact.
import {readFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha,cmd,home,work} from './io.mjs';

export function framesForWindows(input){
  const pair=['before','after'].map(side=>{
    const t=input[side],q=t.regions.blocks;
    const {frames,returns,roi:[x,y,w,h],sheet}=q,area=w*h;
    assert.equal(t.frames,40);assert.equal(t.step,.022);
    assert.deepEqual([t.info.w,t.info.h],[1280,720]);
    assert.deepEqual([x,y,w,h],[38,165,826,229]);
    assert.equal(sheet.cols,4);
    assert.match(sheet.sha256,/^[a-f0-9]{64}$/);
    assert.equal(returns.length,t.frames-1);
    assert.equal(frames.length,t.frames);
    const changed=frames.map(([,value])=>Math.round(value*area));
    for(const [i,n] of returns.entries()){
      assert.ok(Number.isInteger(n)&&n>=0);
      assert.ok(n<=Math.min(changed[i],changed[i+1]));
    }
    return {asset:'windows-'+side+'.png',sha256:sheet.sha256,changed,returns,
      ratio:100*returns.reduce((a,b)=>a+b,0)/(area*returns.length)};
  });
  assert.notEqual(pair[0].sha256,pair[1].sha256);
  return {width:826,height:229,cols:4,count:41,stepMM:22,pair};
}

// Full verification can independently recover every single measurement
// shown in the player by reading back the uncompressed pixels from PNG.
export function checkPixels(rgb,{width:w,height:h,cols,count},shot){
  const stride=cols*w*3,area=w*h;
  assert.equal(rgb.length,stride*h*Math.ceil(count/cols));
  // Indices within an 826x229 frame fit in 24 bits. Save only the actual
  // hits, in row-major order. file:// can draw a PNG but browser canvas
  // pixel readback is unavailable on that origin on some systems.
  assert.ok(area<=0x1000000);
  const before=new Int16Array(area),prev=new Int16Array(area),markers=[];
  for(let f=0;f<count;f++){
    const origin=(f%cols)*w*3+Math.floor(f/cols)*h*stride;
    let changed=0,reversed=0;
    const selected=[];
    for(let y=0,i=0;y<h;y++)for(let x=0,j=origin+stride*y;x<w;x++,i++,j+=3){
      const l=(54*rgb[j]+183*rgb[j+1]+19*rgb[j+2]+128)>>8;
      const change=l-prev[i];
      if(Math.abs(change)>=12){
        changed++;
        if(f>=2&&Math.abs(prev[i]-before[i])>=12&&change*(prev[i]-before[i])<0){
          reversed++;
          selected.push(i>>>16,(i>>>8)&255,i&255);
        }
      }
      before[i]=prev[i];prev[i]=l;
    }
    if(f>=1)assert.equal(changed,shot.changed[f-1],shot.asset+' step '+f);
    if(f>=2){
      assert.equal(reversed,shot.returns[f-2],shot.asset+' triplet ending at '+f);
      markers.push(Buffer.from(selected).toString('base64'));
    }
  }
  return markers;
}
export function checkSheets(strip,decode=false,dirs=null){
  const masks=[];
  for(const [k,q] of strip.pair.entries()){
    const file=join(home,q.asset);
    if(dirs){
      const src=join(work,dirs[k],'windows.png');
      assert.equal(sha(readFileSync(src)),q.sha256);
      copyFileSync(src,file);
    }
    const bytes=readFileSync(file);
    assert.equal(sha(bytes),q.sha256);
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),strip.width*strip.cols);
    assert.equal(bytes.readUInt32BE(20),strip.height*Math.ceil(strip.count/strip.cols));
    if(decode){
      const pixels=cmd('ffmpeg',['-v','error','-nostdin','-xerror','-i',file,'-pix_fmt','rgb24','-f','rawvideo','pipe:1'],
        {encoding:null,maxBuffer:48*1024*1024});
      masks.push(checkPixels(pixels,strip,q));
    }
  }
  return masks;
}

export function checkMarkers(strip,masks){
  assert.equal(masks.length,strip.pair.length);
  for(const [k,frames]of masks.entries()){
    assert.equal(frames.length,strip.count-2);
    for(const [j,marks]of frames.entries()){
      const data=Buffer.from(marks,'base64');
      assert.equal(data.toString('base64'),marks);
      assert.equal(data.length,3*strip.pair[k].returns[j]);
      let previous=-1;
      for(let i=0;i<data.length;i+=3){
        const id=data.readUIntBE(i,3);
        assert.ok(id>previous&&id<strip.width*strip.height);
        previous=id;
      }
    }
  }
}
