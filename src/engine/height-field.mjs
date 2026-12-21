// Rasterize the immutable city geometry once. Long shadows are expressed as
// heights along the fixed sun vector, with a second projection from above.
export function castField(regions,W,H,windows,sky=false,frame=null){
  const depth=sky?new Uint8Array(W*H):new Uint16Array(W*H);
  const slopeX=sky?0:.63,slopeZ=sky?0:.25,scaleY=sky?8:1024,ceiling=sky?255:65535;
  const xyz=new Float32Array(regions.reduce((n,g)=>Math.max(n,g.attributes.position.array.length),0));
  for(const [d0,s0,scale,left,top,w,h] of windows){
    const right=left+w,bottom=top+h;
    for(const g of regions){
      const {min,max}=g.boundingBox;
      if(!frame&&(-min.x-slopeX*min.y<d0||-max.x-slopeX*max.y>d0+w/scale||
        -min.z-slopeZ*min.y<s0||-max.z-slopeZ*max.y>s0+h/scale))continue;
      const p=g.attributes.position.array,I=g.index.array;
      // Pixel centres are at integers in this scratch buffer.
      if(frame){
        // A grazing sun needs an orthogonal plane. Projecting down onto
        // the ground here would stretch one texel over an entire car door.
        const {right:u,up:v,light:l,bias,units}=frame;
        for(let i=0;i<p.length;i+=3){
          const x=p[i],y=p[i+1],z=p[i+2];
          xyz[i]=(u[0]*x+u[1]*y+u[2]*z-d0)*scale+left-.5;
          xyz[i+1]=(v[0]*x+v[1]*y+v[2]*z-s0)*scale+top-.5;
          xyz[i+2]=Math.max(0,Math.min(ceiling,(l[0]*x+l[1]*y+l[2]*z+bias)*units));
        }
      }else for(let i=0;i<p.length;i+=3){
        const y=p[i+1];
        xyz[i]=(-p[i]-slopeX*y-d0)*scale+left-.5;
        xyz[i+1]=(-p[i+2]-slopeZ*y-s0)*scale+top-.5;
        xyz[i+2]=Math.max(0,Math.min(ceiling,y*scaleY));
      }
      for(let j=0;j<I.length;j+=3){
        let a=3*I[j],b=3*I[j+1],c=3*I[j+2],v;
        if(xyz[b+1]<xyz[a+1]){v=a;a=b;b=v}
        if(xyz[c+1]<xyz[b+1]){v=b;b=c;c=v}
        if(xyz[b+1]<xyz[a+1]){v=a;a=b;b=v}
        const y0=xyz[a+1],y1=xyz[b+1],y2=xyz[c+1];
        const start=Math.max(top,Math.ceil(y0)),end=Math.min(bottom,Math.ceil(y2));
        if(start>=end)continue;
        const x0=xyz[a],z0=xyz[a+2],x1=xyz[b],z1=xyz[b+2];
        const dx=(xyz[c]-x0)/(y2-y0),dz=(xyz[c+2]-z0)/(y2-y0);
        const width=x1-x0-dx*(y1-y0);
        if(Math.abs(width)<.00001)continue;
        const step=(z1-z0-dz*(y1-y0))/width;
        const topDx=(x1-x0)/(y1-y0||1),bottomDx=(xyz[c]-x1)/(y2-y1||1);
        for(let y=start;y<end;y++){
          const l=x0+dx*(y-y0),r=y<y1?x0+topDx*(y-y0):x1+bottomDx*(y-y1);
          const lo=Math.max(left,Math.ceil(Math.min(l,r))),hi=Math.min(right,Math.ceil(Math.max(l,r)));
          const offset=y*W;
          let raw=z0+dz*(y-y0)+step*(lo-l);
          for(let x=lo;x<hi;x++,raw+=step)if(depth[offset+x]<raw)depth[offset+x]=raw;
        }
      }
    }
  }
  return depth;
}
