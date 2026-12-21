import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {measure,simulate,stats} from './measure.mjs';
import {extraPaths} from './path.mjs';

const [base='.work/motion/base',left='.work/motion/before_hd',right='.work/motion/after_hd',
  out='review/motion']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const json=file=>JSON.parse(readFileSync(file,'utf8'));
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const run=(bin,opts)=>execFileSync(bin,opts,{encoding:'utf8',windowsHide:true});
const clip=join(out,'Doyun-before-after.mp4');
const [old,current]=[left,right].map(d=>json(join(d,'frames.json')));
assert.equal(old.html,hash(join(base,'index.html')));
assert.equal(current.html,hash('index.html'));
assert.notEqual(old.html,current.html);
for(const f of [old,current]){
  assert.deepEqual([f.fps,f.width,f.height,f.frames],[60,960,1080,1380]);
  assert.equal(f.scenes.length,6);
}
const title={walk:'걷기',sprint:'달리기',brake:'급정지와 방향 전환',stairs:'계단 오르기',torch:'손전등과 낮은 자세',breath:'시선과 호흡'};
const font=resolve(process.env.CM_FONT||'C:/Windows/Fonts/malgunbd.ttf').replaceAll('\\','/').replace(':','\\:');
const caption=(label,x,y,size,color,condition='')=>
  "drawtext=fontfile='"+font+"':text='"+label+"':fontsize="+size+':fontcolor='+color+':x='+x+':y='+y+':expansion=none'+condition;
const effects=['drawbox=x=959:y=0:w=2:h=ih:c=0x101D1F@0.87:t=fill',
  'drawbox=x=0:y=0:w=iw:h=76:c=0x0C1517@0.89:t=fill',
  'drawbox=x=0:y=74:w=iw:h=2:c=0xDED5BD@0.29:t=fill',
  'drawbox=x=39:y=26:w=5:h=25:c=0xB7C1C4:t=fill',
  'drawbox=x=1876:y=26:w=5:h=25:c=0xF2B669:t=fill',
  caption('수정 전   '+json(join(base,'package.json')).version,60,'(76-th)/2',26,'0xD7E2E2'),
  caption('수정 후   '+json('package.json').version,'w-tw-60','(76-th)/2',26,'0xFFD39C')];
const cuts=[];
for(const [i,scene] of current.scenes.entries()){
  const {name,first,frames,marks}=scene;
  const last=first+frames-1,past=old.scenes[i];
  assert.deepEqual([name,first,frames],[past.name,past.first,past.frames]);
  assert.equal(marks.length,past.marks.length);
  for(const [j,m] of marks.entries()){
    assert.equal(m.i,past.marks[j].i);
    if(name!=='stairs'){
      const delta=m.pos.map((x,k)=>Math.abs(x-past.marks[j].pos[k]));
      assert.ok(Math.max(...delta)<.0001,name+' moved off path');
    }
  }
  const enable=":enable='between(n,"+first+','+last+")'";
  effects.push(caption('0'+(i+1)+'    '+title[name],'(w-tw)/2','(76-th)/2',29,'0xFCF8EB',enable));
  cuts.push({name,title:title[name],first,frames,before:past.marks.at(-1).pos,after:marks.at(-1).pos});
}
const input=d=>['-framerate','60','-start_number','0','-i',join(d,'%05d.jpg')];
const filter='[0:v][1:v]hstack=inputs=2:shortest=1,'+effects.join(',')+',format=yuv420p[v]';
run('ffmpeg',['-loglevel','error','-y',...input(left),...input(right),'-filter_complex',filter,
  '-map','[v]','-an','-c:v','libx264','-crf','16','-threads','7','-preset','medium','-movflags','+faststart',clip]);
const stream=jsonProbe();
function jsonProbe(){
  return JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,avg_frame_rate,nb_frames,width,height,duration','-of','json',clip])).streams[0];
}
assert.deepEqual([stream.nb_frames,stream.width,stream.height,stream.avg_frame_rate],['1380',1920,1080,'60/1']);
run('ffmpeg',['-v','error','-xerror','-i',clip,'-f','null','-']);
for(const [file,sec] of [['walk',1.94],['stairs',14.37],['run',5.68],['portrait',20.05]]){
  run('ffmpeg',['-v','error','-y','-ss',String(sec),'-i',clip,'-frames:v','1','-q:v','1',join(out,file+'.jpg')]);
}
const record={before:old.html,after:current.html,video:hash(clip),stream,cuts,
  input:hash('tools/motion/path.mjs'),technique:'Same input. Player-relative side camera for movement. Stair pace changes with actual treads. No frame interpolation. Gait is measured separately at 120 Hz in a fixed contact window.',comparison:{},stress:{}};
for(const hz of [30,60,120]){
  record.comparison[hz]={before:await measure(base,hz),after:await measure('.',hz)};
  record.stress[hz]=[];
  for(const a of extraPaths)record.stress[hz].push(stats(await simulate('.',a,hz),a[0],hz));
}
for(const [i,s] of record.comparison[120].after.entries()){
  assert.ok(s.meanSlipCmPerSec<record.comparison[120].before[i].meanSlipCmPerSec);
}
for(const [source,target] of [[left,'before.json'],[right,'after.json']])
  copyFileSync(join(source,'frames.json'),join(out,target));
writeFileSync(join(out,'motion.json'),JSON.stringify(record,null,2)+'\n');
console.log(stream,record.video);
