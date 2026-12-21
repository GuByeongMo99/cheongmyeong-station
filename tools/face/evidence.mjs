import {dest,tmp} from './node.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const json=name=>JSON.parse(readFileSync(resolve(tmp,name+'.json'),'utf8'))
const hash=name=>createHash('sha256').update(readFileSync(resolve(dest,name))).digest('hex')
const ui=json('verification'), hd=json('performance'), uhd=json('performance-4k')
for(const log of [ui,hd,uhd]){
 assert.equal(log.html,hash('index.html'))
 assert.equal(log.glb,hash('Cheongmyeong.glb'))
 assert.equal(log.errors.length,0)
}
const clip=resolve(dest,'portrait.mp4')
const video=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,duration','-of','json',clip],{windowsHide:true})).streams[0]
assert.equal(video.nb_frames,'540')
assert.equal(video.duration,'18.000000')
assert.ok(video.width===1920&&video.height===1080)
execFileSync('ffmpeg',['-v','error','-xerror','-i',clip,'-f','null','-'],{windowsHide:true})
const evidence={note:'청명역 인물 단독 뷰어만 검사. 배경은 게임에서 렌더한 스틸. FPS는 브라우저 프레임 콜백 간격 측정치이며 게임 전체 속도와 다름. GPU 질의는 반복 간 편차가 커 원시 수치만 제공.',protocol:'Chrome headless. WebGL 2 via ANGLE. One portrait, one station background plate. Per resolution, two consecutive sweeps from -27 to +28 degrees. Each sweep has 36 warm-up frames and 150 timed frames with a fixed pose function. No concurrent video capture. Frame pacing is refresh limited.',ui,frameTests:[...hd.perf,...uhd.perf],video,mediaSHA256:Object.fromEntries(['portrait.jpg','angles.jpg','portrait.mp4'].map(name=>[name,hash(name)]))}
writeFileSync(resolve(dest,'verification.json'),JSON.stringify(evidence,null,2)+'\n')
console.log('Published evidence. Browser checks',ui.actions.length,'layouts',ui.layouts.length,'validation',ui.validation?.numErrors,ui.validation?.numWarnings,'video frames',video.nb_frames)
