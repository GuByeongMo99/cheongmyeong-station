// collect.glsl reads the first hit colour only at sixteen fixed locations.
// Preserve the depth of every texel. Keep whole 8x8 shading tiles and a halo
// for derivatives, trigonometric rounding and nearest-sampler tie breaking.
export function bounceMask(side){
  const tiles=Math.ceil(side/8),data=new Uint8Array(tiles*tiles);
  for(let i=0;i<16;i++){
    const radius=.468*Math.sqrt((i+.4)/16),angle=2.39996323*i;
    const x=Math.floor((.5+Math.cos(angle)*radius)*side/8);
    const y=Math.floor((.5+Math.sin(angle)*radius)*side/8);
    for(let j=Math.max(0,y-1);j<=Math.min(tiles-1,y+1);j++)
      for(let k=Math.max(0,x-1);k<=Math.min(tiles-1,x+1);k++)data[j*tiles+k]=255;
  }
  return data;
}
