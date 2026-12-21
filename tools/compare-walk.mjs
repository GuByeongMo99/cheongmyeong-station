// Two actual walks rendered by the viewer. Verify the camera paths before
// intercutting the approach, side, and stair views. Audio follows the current walk.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import assert from 'node:assert/strict';
const folder='review/fixtures';
const load=file=>JSON.parse(readFileSync(file+'.json','utf8'));
const old=load('.work/before-lamp/lamps'),current=load(folder+'/lamps');
const a=load('.work/previous-lamps-camera'),b=load('.work/lamps-camera');
const fps=current.fps;
for(const k of ['fps','width','height','frames','samplesPerFrame'])assert.equal(old[k],current[k]);
assert.ok(a.length===b.length&&a.length===current.frames);
assert.equal(fps,30);
assert.notEqual(old.hash,current.hash);
assert.equal(current.hash,load('assets/bake').hash);
let metres=0,degrees=0,zoomError=0;
for(let i=0;i<a.length;i++){
  const [x,y,z,...u]=a[i],[X,Y,Z,...v]=b[i];
  assert.equal(u.length,5);assert.equal(v.length,5);
  zoomError=Math.max(zoomError,Math.abs(u.pop()-v.pop()));
  metres=Math.max(metres,Math.hypot(x-X,y-Y,z-Z));
  const dot=Math.abs(u.reduce((t,n,j)=>t+n*v[j],0));
  degrees=Math.max(degrees,2*Math.acos(Math.min(1,dot))*180/Math.PI);
}
assert.ok(metres<.0001&&degrees<.0001&&zoomError===0,'the cameras diverge');
const shots=[['형광등 아래',89,114],['옆에서 본 두 관',203,97],['한 관이 빠진 자리',383,120],['계단에서 본 모습',503,157]];
const n=shots.length;
const font="fontfile='C\\:/Windows/Fonts/malgunbd.ttf'";
function title(text,x,size=30,color='white'){
  return 'drawtext='+font+':text='+text+':fontsize='+size+':x='+x+':y=(70-text_h)/2:fontcolor='+color;
}
const pieces=[
  '[0:v]crop=960:1080:480:0[left]',
  '[1:v]crop=960:1080:480:0[right]',
  '[left][right]hstack=inputs=2,drawbox=x=958:y=0:w=4:h=ih:c=0x101616:t=fill,'+
  'drawbox=x=0:y=0:w=iw:h=70:c=0x101718@0.88:t=fill,'+
  title('수정 전','38',30,'0xF2EEE4')+','+title('수정 후','w-text_w-38',30,'0xA8E8D2')+
  ',split='+n+shots.map((_,i)=>'[v'+i+']').join(''),
  '[1:a]asplit='+n+shots.map((_,i)=>'[a'+i+']').join('')
];
let frames=0;
for(const [i,[label,first,count]] of shots.entries()){
  const t=first/fps,duration=count/fps;
  pieces.push('[v'+i+']trim=start_frame='+first+':end_frame='+(first+count)+
    ',setpts=PTS-STARTPTS,'+title(label,'(w-text_w)/2',33)+'[outv'+i+']',
    '[a'+i+']atrim=start='+t+':duration='+duration+',asetpts=PTS-STARTPTS,'+
    'afade=t=in:d=0.08,afade=t=out:st='+(duration-.12)+':d=0.12[outa'+i+']');
  frames+=count;
}
pieces.push(shots.map((_,i)=>'[outv'+i+'][outa'+i+']').join('')+'concat=n='+n+':v=1:a=1[v][a]');
const dest='.work/lamps-synchronized.mp4';
execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-i','.work/before-lamp/lamps.mp4',
  '-i',folder+'/lamps.mp4','-filter_complex',pieces.join(';'),'-map','[v]','-map','[a]',
  '-c:v','libx264','-threads','7','-preset','medium','-crf','17','-pix_fmt','yuv420p',
  '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
  '-c:a','aac','-b:a','192k','-movflags','+faststart',dest],{windowsHide:true});
const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',dest],{windowsHide:true})).streams;
assert.ok(streams.some(s=>s.codec_type==='video'&&+s.nb_frames===frames&&s.width===1920&&s.height===1080));
assert.ok(streams.some(s=>s.codec_type==='audio'&&s.channels===2&&Math.abs(+s.duration-frames/fps)<.04));
renameSync(dest,folder+'/comparison.mp4');
const summary={previousHash:old.hash,hash:current.hash,framesCompared:a.length,metres,degrees,zoomError,shots,
  frames,fps,seconds:frames/fps,source:'../../tools/compare-walk.mjs'};
writeFileSync(folder+'/comparison.json',JSON.stringify(summary,null,2)+'\n');
console.log(summary);
