// Render the graded master from the station takes. Run from project root.
// --sample title makes a short cut ending at the specified shot for review.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync,renameSync,statSync} from 'node:fs';
import {shots,total,FPS,digest} from './sequence.mjs';
import {makeLook,grade} from './look.mjs';
const base='.work/film/';
const sample=process.argv.indexOf('--sample');
const takeCount=sample===-1?shots.length:1+shots.findIndex(s=>s.id===process.argv[sample+1]);
assert.ok(takeCount>0);
const timeline=shots.slice(0,takeCount);
const frames=timeline.reduce((acc,s)=>acc+s.frames,0);
const sampleCount=frames*48000/FPS;
const stem=sample===-1?'master':'trial';
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const probe=path=>JSON.parse(execFileSync('ffprobe',
  ['-v','error','-show_format','-show_streams','-show_chapters','-of','json',path],{windowsHide:true}));
const hash=json('assets/bake.json').hash;
const audio=json(base+'audio-check.json');
const art=json(base+'cues.json');
const sound=json(base+'events.json');
assert.equal(sound.hash,hash);
assert.deepEqual(audio.tracks,shots.map(s=>digest(s)),'The soundtrack and camera paths have diverged');
assert.deepEqual([art.w,art.h,art.total,art.FPS],[1920,1080,total,FPS]);
assert.equal(+probe(base+'words.mov').streams[0].nb_frames,total);
assert.equal(+probe(base+'mix.wav').streams[0].duration_ts,total*48000/FPS);
for(const shot of timeline){
  const clip=base+'clips/'+shot.id;
  const meta=json(clip+'.json');
  const video=probe(clip+'.mp4').streams[0];
  assert.deepEqual([meta.hash,meta.sequence,meta.position,meta.steps],
    [hash,digest(shot),shot.start,sound.tracks[shot.number-1].steps.length],shot.id+' was changed since recording');
  assert.deepEqual([video.codec_name,video.width,video.height,video.pix_fmt,video.avg_frame_rate,+video.nb_frames],
    ['h264',1920,1080,'yuv444p',FPS+'/1',shot.frames]);
}
const names=[
  ['pool','물에 비친 천장'],['title','청명역'],['walk','승강장 걷기'],['layers','회색 모형에서 빛과 재질까지'],
  ['breach','무너진 벽과 철근'],['glass','꺼진 형광등'],['ascent','계단 위의 철문'],
  ['distance','선로로 내려가는 길'],['torch','손전등과 터널'],['return','다시 승강장으로']
];
const chapters=names.map(([id,name])=>({from:shots.find(s=>s.id===id).start,name})).filter(m=>m.from<frames);
const metadata=[';FFMETADATA1','title=청명역 · 직접 걸어 보는 3D 폐지하철역',
  'comment=브라우저에서 걸을 수 있는 가상의 폐지하철역 청명역을 소개합니다.'];
for(const [i,c] of chapters.entries()){
  metadata.push('[CHAPTER]','TIMEBASE=1/'+FPS,'START='+c.from,'END='+(chapters[i+1]?.from??frames),'title='+c.name);
}
writeFileSync(base+stem+'.ffmeta',metadata.join('\n')+'\n','utf8');
writeFileSync(base+stem+'.ffconcat','ffconcat version 1.0\n'+timeline.map(s=>'file clips/'+s.id+'.mp4\n').join(''),'utf8');
console.log('Matched',timeline.length,'shots,',frames,'frames,',sampleCount,'sound samples with',chapters.length,'chapter marks.');
makeLook(.86);
const graph=[
  '[0:v]settb=1/'+FPS+',setpts=N,setsar=1,'+grade('day',.105)+'[plate]',
  '[1:v]trim=end_frame='+frames+',settb=1/'+FPS+',setpts=N,scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[letters]',
  '[plate][letters]overlay=x=0:y=0:format=yuv444:alpha=straight:shortest=1,'+
    'fade=t=in:s=0:n=19,fade=t=out:s='+(total-46)+':n=44,'+
    'zscale=filter=lanczos:dither=ordered,format=yuv420p,setsar=1[film]',
  '[2:a]atrim=end_sample='+sampleCount+',asetpts=PTS-STARTPTS[sound]'
].join(';');
const args=[
  '-hide_banner','-loglevel','error','-nostdin','-nostats','-y',
  '-progress',base+stem+'.progress','-stats_period','4',
  '-threads','4','-f','concat','-safe','0','-i',base+stem+'.ffconcat',
  '-threads','2','-i',base+'words.mov','-i',base+'mix.wav','-f','ffmetadata','-i',base+stem+'.ffmeta',
  '-filter_complex_threads','6','-filter_complex',graph,'-map','[film]','-map','[sound]',
  '-map_metadata','3','-map_chapters','3',
  '-c:v','libx264','-profile:v','high','-level:v','4.1','-g','90','-keyint_min','12',
  '-force_key_frames',timeline.map(s=>(s.start/FPS).toFixed(7)).join(','),
  '-preset','slow','-threads','10','-refs','4','-crf','17.5','-maxrate','26M','-bufsize','44M',
  '-x264-params','aq-mode=3:aq-strength=0.84:deblock=-1,-1:rc-lookahead=55',
  '-r',String(FPS),'-fps_mode','cfr','-pix_fmt','yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
  '-metadata:s:v','language=kor','-metadata:s:v','handler_name=청명역',
  '-c:a','aac','-ar','48000','-b:a','256k','-ac','2',
  '-metadata:s:a','language=kor','-metadata:s:a','handler_name=음악과 역 안의 소리',
  '-movflags','+faststart','-video_track_timescale','30000',base+stem+'-render.mp4'
];
const started=Date.now();
const processMovie=spawn('ffmpeg',args,{windowsHide:true,stdio:['ignore','ignore','inherit']});
const [result]=await once(processMovie,'exit');
assert.equal(result,0,'ffmpeg render failed');
const file=base+stem+'-render.mp4';
const info=probe(file);
const V=info.streams.find(s=>s.codec_type==='video');
const A=info.streams.find(s=>s.codec_type==='audio');
assert.equal(+V.nb_frames,frames);
assert.deepEqual([V.width,V.height,V.pix_fmt,V.avg_frame_rate,V.color_space],[1920,1080,'yuv420p','30/1','bt709']);
assert.deepEqual([A.codec_name,+A.sample_rate,+A.channels],['aac',48000,2]);
assert.ok(Math.abs(Number(A.duration)-frames/FPS)<.002);
assert.equal(info.chapters.length,chapters.length);
for(const [i,c] of chapters.entries()){
  assert.equal(info.chapters[i].tags.title,c.name);
  assert.ok(Math.abs(Number(info.chapters[i].start_time)-c.from/FPS)<.002);
}
console.log((statSync(file).size/1e6).toFixed(2),'MB,',V.nb_frames,'frames,',A.duration,'seconds,',info.chapters.length,
  'chapters, elapsed',Math.round((Date.now()-started)/1000),'seconds');
renameSync(file,base+stem+'.mp4');
writeFileSync(base+stem+'-media.json',JSON.stringify(info,null,2)+'\n');
