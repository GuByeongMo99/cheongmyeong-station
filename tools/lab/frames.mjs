import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
export const home='review/lab',media=home+'/frames';
const ff=(args,input)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error',...args],{input,windowsHide:true,maxBuffer:160*1048576});
export const sha=buf=>createHash('sha256').update(buf).digest('hex');
export function decode(shot){
  const packed=readFileSync(join(media,shot.file));assert.equal(sha(packed),shot.sha);
  const pixels=ff(['-f','webp_pipe','-i','pipe:0','-frames:v','1','-vf','vflip','-pix_fmt','rgba','-f','rawvideo','pipe:1'],packed);
  assert.equal(pixels.length,shot.width*shot.height*4);assert.equal(sha(pixels),shot.raw);
  return pixels;
}
// The test engine reads the lower row first. Store top-down lossless WebP.
// Verify a full decoder round trip, including the row order and alpha byte.
export function encode(pixels,width,height,known){
  assert.equal(pixels.length,width*height*4);
  mkdirSync(media,{recursive:true});
  const raw=sha(pixels),key=raw.slice(0,20);
  if(known[key]){assert.equal(known[key].raw,raw);return key}
  const name=key+'.webp',file=join(media,name);
  if(!existsSync(file)){
    const bytes=ff(['-f','rawvideo','-pix_fmt','rgba','-video_size',width+'x'+height,'-i','pipe:0',
      '-frames:v','1','-vf','vflip,format=bgra','-c:v','libwebp','-lossless','1','-compression_level','2','-f','webp','pipe:1'],pixels);
    writeFileSync(file,bytes);
  }
  const packed=readFileSync(file),row={file:name,raw,sha:sha(packed),width,height,bytes:packed.length};
  decode(row);
  known[key]=row;return key;
}
// RGB differences in the same fixed city crop. Count large changes and
// three-frame reversals separately. Real moving edges can also cause both.
export function cityStats(bytes,geometry){
  const {w,h,count,cols,rows}=geometry,n=w*h;
  assert.equal(bytes.length,n*cols*rows*4);
  const prior=new Int16Array(n),last=new Int16Array(n);
  const changes=[],reversals=[],gradient=[];
  for(let f=0;f<count;f++){
    const x0=(f%cols)*w,y0=(rows-1-Math.floor(f/cols))*h;
    let moved=0,blink=0,slope=0;
    for(let y=0;y<h;y++){
      let left=0;
      for(let x=0;x<w;x++){
        const i=((y0+y)*cols*w+x0+x)*4,slot=y*w+x;
        const l=(54*bytes[i]+183*bytes[i+1]+19*bytes[i+2]+128)>>8;
        const diff=l-last[slot],before=last[slot]-prior[slot];
        if(x)slope+=Math.abs(l-left);
        if(Math.abs(diff)>=12){moved++;if(f>=2&&Math.abs(before)>=12&&before*diff<0)blink++}
        prior[slot]=last[slot];last[slot]=l;left=l;
      }
    }
    gradient.push(slope/(h*(w-1)));
    if(f)changes.push(moved);
    if(f>=2)reversals.push(blink);
  }
  const avg=v=>v.reduce((a,b)=>a+b,0)/v.length;
  return {changes,reversals,gradient,changed:100*avg(changes)/n,blink:100*avg(reversals)/n,edge:avg(gradient)};
}
export function citySheet(list,layout){
  const {w,h,count,rows,cols}=layout;
  assert.equal(list.length,count);
  const image=Buffer.alloc(w*cols*h*rows*4,255);
  for(const [f,row] of list.entries()){
    const x0=(f%cols)*w,y0=(rows-1-Math.floor(f/cols))*h;
    assert.equal(row.length,w*h*4);
    for(let y=0;y<h;y++)row.copy(image,4*((y0+y)*cols*w+x0),4*y*w,4*(y+1)*w);
  }
  return image;
}
