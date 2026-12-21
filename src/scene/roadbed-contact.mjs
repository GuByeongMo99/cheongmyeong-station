// One byte per station ballast contact sample. Four consecutive 14.5 m
// stretches occupy the four channels of the same mipmapped texture. Each
// spans an extra 35 cm at either end to avoid a line across a sleeper.
export function roadbedContact(batch,size,dst){
  const uScale=size/5.28,vScale=size/15.2;
  const m=14.5;
  dst.fill(255);
  batch.visit(['BALLAST'],(_,matrix)=>{
    const e=matrix.elements,x=e[12],y=e[13],s=10-e[14];
    if(x<.28||x>5.1||s<-.5||s>58.5||y> -1.179)return;
    // Half widths of the rotated ellipsoid, expanded by a contact penumbra.
    const rx=.671*Math.hypot(e[0],e[4],e[8])+.008;
    const rz=.671*Math.hypot(e[2],e[6],e[10])+.008;
    const yr=.5*Math.hypot(e[1],e[5],e[9]);
    const strength=.86*Math.max(.096,1-Math.max(0,y-yr+1.335)*12.8);
    const cx=(x-.08)*uScale,dx=rx*uScale,dz=rz*vScale;
    const lo=Math.max(0,Math.floor(cx-dx)),hi=Math.min(size,Math.ceil(cx+dx));
    const a=Math.max(0,Math.floor((s-rz-.35)/m)),b=Math.min(3,Math.floor((s+rz+.35)/m));
    for(let slot=a;slot<=b;slot++){
      const cz=(s-slot*m+.35)*vScale;
      const top=Math.max(0,Math.floor(cz-dz)),bottom=Math.min(size,Math.ceil(cz+dz));
      for(let j=top;j<bottom;j++){
        const z=(j+.5-cz)/dz;
        const bias=1-z*z,row=j*size;
        for(let i=lo;i<hi;i++){
          const t=(i+.5-cx)/dx,fall=bias-t*t;
          if(fall<=0)continue;
          const off=(row+i)*4+slot;
          dst[off]=Math.max(24,Math.round(dst[off]*(1-strength*fall*fall)));
        }
      }
    }
  });
}
