// Validate frames, cut positions, audio alignment and chapter navigation.
// A full decode is forced so broken inter frames cannot pass metadata checks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {shots,total,FPS} from './sequence.mjs';

const base='.work/film/';
const trial=process.argv.includes('--trial'),name=trial?'trial':'master';
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||base+name+'.mp4';
const frames=trial?shots[2].start+shots[2].frames:total;
const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-show_chapters','-of','json',file],{windowsHide:true}));
const v=meta.streams.find(s=>s.codec_type==='video'),a=meta.streams.find(s=>s.codec_type==='audio');
assert.deepEqual([v.codec_name,v.profile,v.pix_fmt,v.width,v.height,v.avg_frame_rate,v.color_space,v.color_range,+v.nb_frames],
  ['h264','High','yuv420p',1920,1080,'30/1','bt709','tv',frames]);
assert.deepEqual([a.codec_name,a.sample_rate,a.channel_layout],['aac','48000','stereo']);
assert.ok(Math.abs(+v.duration-frames/FPS)<.0001&&Math.abs(+a.duration-frames/FPS)<.0015);
assert.ok(+v.start_time===0&&+a.start_time===0);
assert.equal(meta.chapters.length,trial?2:10);
const bytes=readFileSync(file);
const sha256=createHash('sha256').update(bytes).digest('hex');
assert.ok(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),'First playback requires the whole file');
const src=JSON.parse(readFileSync(base+'events.json','utf8'));
const audioRef=JSON.parse(readFileSync(base+'audio-check.json','utf8'));
const cuts=shots.map(s=>s.start).filter(x=>x<frames);
const flash=shots.find(s=>s.id==='torch');
const switched=flash.start+flash.flash;
const w=256,h=144,pixels=w*h;
const pc=base+name+'-decode.f32';
const cmd=['-v','info','-nostats','-nostdin','-xerror','-err_detect','explode','-y','-threads','5','-i',file,
   '-map','0:v:0','-an','-vf','scale='+w+':'+h+':flags=area,format=gray','-pix_fmt','gray',
   '-fps_mode','passthrough','-f','rawvideo','pipe:1',
   '-map','0:a:0','-vn','-af','ebur128=peak=true:framelog=verbose','-f','f32le',pc];
const decode=spawn('ffmpeg',cmd,{windowsHide:true,stdio:['ignore','pipe','pipe']});
const done=once(decode,'close');
let info='',buffer=Buffer.alloc(0),last;
decode.stderr.on('data',chunk=>info+=chunk.toString());
const track=[];
for await(const batch of decode.stdout){
  buffer=Buffer.concat([buffer,batch]);
  while(buffer.length>=pixels){
    const x=buffer.subarray(0,pixels);
    let mean=0,bright=0,lit=0,diff=0;
    for(let j=0;j<pixels;j++){
      mean+=x[j];
      if(x[j]>bright)bright=x[j];
      if(x[j]>18)lit++;
      if(last)diff+=Math.abs(x[j]-last[j]);
    }
    track.push({frame:track.length,y:mean/pixels,bright,lit:lit/pixels,diff:diff/pixels});
    last=x;
    buffer=buffer.subarray(pixels);
  }
}
assert.equal((await done)[0],0,info.slice(-1300));
assert.equal(track.length,frames);assert.equal(buffer.length,0);
const measure=info.slice(info.lastIndexOf('Summary:'));
const measuredLUFS=Number(measure.match(/I:\s*([0-9.-]+) LUFS/)?.[1]);
const truePeakDb=Number(measure.match(/Peak:\s*([0-9.-]+) dBFS/)?.[1]);
assert.ok(measuredLUFS>-20.5&&measuredLUFS<-13&&truePeakDb<=-1.0,measure);
const pcm=readFileSync(pc);
const expected=execFileSync('ffmpeg',['-v','error','-i',base+'mix.wav','-f','f32le','pipe:1'],{windowsHide:true,maxBuffer:48000*2*4*101});
const mixer=new Float32Array(expected.buffer,expected.byteOffset,expected.length/4);
const actual=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4);
assert.ok(Math.abs(actual.length/2-frames*1600)<1025);
// A comparison to the source wave catches an audio offset introduced by AAC
// priming, accidental cuts or silent tracks. Both channels are compared.
const align=[];
for(const t of [1.12,7.5,18,36,53,63.47,switched/FPS,89.12,95.22]){
  if(t>=frames/FPS-.5)continue;
  const pos=Math.round((t-.25)*48000)*2;
  let ab=0,aa=0,bb=0;
  for(let j=pos;j<pos+48000;j++){
    ab+=mixer[j]*actual[j];aa+=mixer[j]**2;bb+=actual[j]**2;
  }
  const correlation=ab/Math.sqrt(aa*bb);
  assert.ok(correlation>.96,'Audio does not align at '+t);
  align.push({time:t,correlation});
}
const body=track.filter(m=>m.frame>18&&m.frame<total-48);
const dark=body.filter(t=>t.lit<.005);
const repeated=body.filter(t=>t.diff===0);
const byDifference=(x,y)=>y.diff-x.diff;
const jump=body.filter(t=>!cuts.includes(t.frame)&&t.frame!==switched).sort(byDifference);
const shotReport=[];
for(const scene of shots){
  if(scene.start>=frames)continue;
  const members=track.slice(scene.start,scene.start+scene.frames);
  const inside=members.filter(t=>t.frame>scene.start&&t.frame!==switched);
  const average=members.reduce((a,b)=>a+b.y,0)/members.length;
  const key={id:scene.id,start:scene.start,frames:members.length,yAverage:average,
    changeAtCut:members[0].diff,maxMove:Math.max(...inside.map(t=>t.diff))};
  shotReport.push(key);
  console.log(scene.id.padEnd(10),(''+key.frames).padStart(4),
    'average',average.toFixed(1).padStart(6),'cut',key.changeAtCut.toFixed(2).padStart(6),
    'max within shot',key.maxMove.toFixed(2).padStart(6));
}
const summary={file,sha256,bytes:bytes.length,frames,chapters:meta.chapters.map(c=>[c.start_time,c.tags.title]),shotReport,
  audio:{measuredLUFS,truePeakDb,align,source:audioRef.measurement,steps:src.tracks.reduce((a,b)=>a+b.steps.length,0),drops:src.report.drops},
  dark:dark.map(t=>t.frame),repeats:repeated.map(t=>t.frame),largestChanges:jump.slice(0,12),
  flashlight:track.slice(switched-2,switched+3)};
writeFileSync(base+name+'-check.json',JSON.stringify(summary,null,2)+'\n');
writeFileSync(base+name+'-frame-stats.json',JSON.stringify(track));
console.log('Dark inner frames',dark.length,'frozen',repeated.length,
  'mix',measuredLUFS,'LUFS',truePeakDb,'dBTP, lowest sound correlation',Math.min(...align.map(a=>a.correlation)).toFixed(4));
console.log('Changes inside shots',jump.slice(0,5).map(d=>d.frame+' '+d.diff.toFixed(2)));
if(!trial)console.log('Switch',summary.flashlight.map(x=>x.frame+' '+x.y.toFixed(1)));
console.log(sha256);
assert.ok(dark.length===0&&repeated.length===0);
if(!trial)assert.ok(track[switched].y>track[switched-1].y+6);
assert.ok(jump[0].diff<25);
