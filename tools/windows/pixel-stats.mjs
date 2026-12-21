import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';

// Compare the decoded 8-bit backbuffers before preview JPEG encoding.
// Non-overlapping 8x8 luma windows for SSIM, absolute RGB differences for
// colour changes and per-pixel max-channel thresholds for local defects.
export function compare(packedA,packedB,width,height){
 const n=width*height,A=gunzipSync(packedA),B=gunzipSync(packedB);
 assert.equal(A.length,n*4);assert.equal(A.length,B.length);
 const luma=(p,k)=>p[k]*.2126+p[k+1]*.7152+p[k+2]*.0722;
 let mean=0,max=0,err=0,over2=0,over8=0,over24=0,ssim=0,tiles=0,lit=0,worst=0,at=[];
 for(let y=0;y<height;y+=8)for(let x=0;x<width;x+=8){
   let a=0,b=0,a2=0,b2=0,ab=0,count=0,diff=0;
   for(let j=y;j<Math.min(y+8,height);j++)for(let i=x;i<Math.min(x+8,width);i++){
     const k=(j*width+i)*4,u=luma(A,k),v=luma(B,k);
     a+=u;b+=v;a2+=u*u;b2+=v*v;ab+=u*v;count++;
     const r=Math.abs(A[k]-B[k]),g=Math.abs(A[k+1]-B[k+1]),z=Math.abs(A[k+2]-B[k+2]);
     const peak=Math.max(r,g,z);max=Math.max(peak,max);
     diff+=r+g+z;err+=r*r+g*g+z*z;
     if(peak>2)over2++;if(peak>8)over8++;if(peak>24)over24++;
   }
   lit+=b;mean+=diff;
   if(diff/(count*3)>worst){worst=diff/(count*3);at=[x,y]}
   const ma=a/count,mb=b/count,d=a2/count-ma*ma,e=b2/count-mb*mb,cov=ab/count-ma*mb;
   ssim+=((2*ma*mb+6.5025)*(2*cov+58.5225))/((ma*ma+mb*mb+6.5025)*(d+e+58.5225));tiles++;
 }
 assert.ok(lit/n>3&&lit/n<248,'empty image');
 const fmt=v=>Math.round(v*1e8)/1e8;
 return {mean:fmt(mean/(3*n)),ssim:fmt(ssim/tiles),max,rmse:fmt(Math.sqrt(err/(3*n))),over2,over8,over24,pixels:n,
         worstTile:fmt(worst),at,gray:fmt(lit/n)};
}
