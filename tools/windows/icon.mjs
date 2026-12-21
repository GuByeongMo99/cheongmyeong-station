// Platform roundel drawn directly into multi-size Win32 icon bitmaps.
export function stationIcon(){
  const sizes=[16,20,24,32,40,48,64,96,128,256],parts=[],head=Buffer.alloc(6+16*sizes.length);
  head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);
  let offset=head.length;
  const mint=[141,225,190],ivory=[236,232,209],gold=[241,180,76],black=[15,33,36];
  function color(x,y){
    if(Math.hypot(Math.max(0,Math.abs(x)-.55),Math.max(0,Math.abs(y)-.55))>.416)return;
    const d=Math.abs(x),a=Math.hypot(x,Math.min(0,y+.01));
    if(a<.715&&a>.527&&y<.423)return mint;
    if(a<.526&&y<-.035&&y>-.133&&d<.31)return gold;
    if(y>-.024&&y<.717){
      const k=.106+y*.56;
      if(Math.abs(d-k)<.048+y*.041)return ivory;
      if(d<k+.118&&(Math.abs(y-.236)<.038||Math.abs(y-.505)<.048))return mint;
    }
    return black;
  }
  for(const [i,n] of sizes.entries()){
    const data=Buffer.alloc(40+n*n*4+4*n*Math.ceil(n/32));
    data.writeUInt32LE(40,0);data.writeUInt32LE(n,4);data.writeUInt32LE(2*n,8);
    data.writeUInt16LE(1,12);data.writeUInt16LE(32,14);data.writeUInt32LE(n*n*4,20);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let q=0,b=0,g=0,r=0;
      for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const c=color((x+(k+.5)/4)*2/n-1,(y+(j+.5)/4)*2/n-1);
        if(!c)continue;
        r+=c[0];g+=c[1];b+=c[2];q++;
      }
      const id=(n-1-y)*n+x,off=40+id*4;
      if(q){data[off]=b/q;data[off+1]=g/q;data[off+2]=r/q;data[off+3]=Math.round(255*q/16)}
      else data[40+n*n*4+(n-1-y)*Math.ceil(n/32)*4+(x>>3)]|=128>>(x%8);
    }
    let start=6+16*i;
    head[start]=head[start+1]=n&255;head.writeUInt16LE(1,start+4);head.writeUInt16LE(32,start+6);
    head.writeUInt32LE(data.length,start+8);head.writeUInt32LE(offset,start+12);
    offset+=data.length;parts.push(data);
  }
  return Buffer.concat([head,...parts]);
}
