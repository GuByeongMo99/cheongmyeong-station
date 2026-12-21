// Small printable colour transform. Only the finished film uses this curve.
import {writeFileSync} from 'node:fs';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)*clamp(x)*(3-2*clamp(x));
const bell=(x,m,s)=>Math.exp(-Math.pow((x-m)/s,2));
export function makeLook(strength=1){
  const filename='.work/film/daylight.cube';
  const size=41;
  const rows=['TITLE "Cheongmyeong - reflected daylight"','LUT_3D_SIZE '+size,'DOMAIN_MIN 0.0 0.0 0.0','DOMAIN_MAX 1.0 1.0 1.0'];
  for(let k=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const [r,g,b]=[i,j,k].map(x=>x/(size-1));
    const l=.2126*r+.7152*g+.0722*b;
    const toe=1-smooth(l/.142);
    const mid=bell(l,.281,.177);
    const high=bell(l,.737,.213);
    const cool=bell(l,.326,.302);
    const warm=bell(l,.759,.183);
    const white=smooth((l-.901)/.099);
    const offset=.016*toe-.024*mid+.023*high-.017*white;
    const sat=1.00+.033*mid+.019*high;
    const red=(r-l)*(sat-1)+offset-.013*cool+.008*warm;
    const green=(g-l)*(sat-1)+offset+.012*cool+.004*warm+.004*toe;
    const blue=(b-l)*(sat-1)+offset+.018*cool-.009*warm+.002*toe;
    rows.push([r+strength*red,g+strength*green,b+strength*blue].map(v=>clamp(v).toFixed(6)).join(' '));
  }
  writeFileSync(filename,rows.join('\n')+'\n','utf8');
  return filename;
}
export const inputRGB='zscale=matrixin=709:rangein=limited:matrix=gbr:range=full,format=gbrp16le';
export const finish709='zscale=matrixin=gbr:matrix=709:rangein=full:range=limited:dither=error_diffusion,format=yuv444p';
export function grade(prefix='',glow=.088){
  // A soft layer runs only over the very brightest parts of the image.
  // It contributes no light at all to the unlit tunnel.
  const grade='lut3d=file=.work/film/daylight.cube:interp=tetrahedral';
  const lin=(n)=>'['+prefix+n+']';
  if(!glow)return inputRGB+','+grade+','+finish709;
  const roll='lutrgb=r=max(0\\,(val-154)*2.51):g=max(0\\,(val-154)*2.51):b=max(0\\,(val-154)*2.51)';
  return inputRGB+','+grade+',split=2'+lin('primary')+lin('bloom')+';'+
    lin('bloom')+'scale=480:270:flags=area,format=gbrp,'+roll+
    ',gblur=sigma=7.7:steps=2,scale=1920:1080:flags=bicubic,format=gbrp'+lin('spill')+';'+
    lin('primary')+'zscale=dither=ordered,format=gbrp'+lin('film')+';'+lin('film')+lin('spill')+'blend=all_mode=screen:all_opacity='+glow+','+finish709;
}
