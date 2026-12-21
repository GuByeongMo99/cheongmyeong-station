// Build from local player HTML and the archived original. No file:// fetches.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {items,keys,views} from './catalogue.mjs';
import {home,original,playerStamp,read,json,digest,videoName} from './io.mjs';
import {shoot} from './probe.mjs';
import {manifest} from './manifest.mjs';
import {featured} from './register.mjs';

export function checkViews(){
  const before=read(join(home,'before/cameras.json')),after=read(join(home,'after/cameras.json'));
  const log={source:playerStamp(),info:after.info,views:{}};
  assert.deepEqual(after.info,before.info);
  for(const side of [before,after])assert.equal(side.html,log.source[side===before?'before':'after']);
  for(const capture of [before,after]){
    assert.equal(capture.quality,'native');
    assert.deepEqual(Object.keys(capture.views),keys);
    for(const [id,{pose,snapshot:q}]of Object.entries(capture.views)){
      assert.deepEqual(pose,JSON.parse(JSON.stringify(views[id])));
      assert.ok(q.w===1920&&q.h===1080&&!q.lost&&!q.gl);
    }
  }
  for(const id of keys){
    const a=before.views[id].snapshot,b=after.views[id].snapshot;
    assert.deepEqual(a.eye,b.eye,id);
    assert.deepEqual(a.q,b.q,id);assert.equal(a.zoom,b.zoom);
    const pair=['before','after'].map(side=>digest(join(home,side,id+'.jpg')));
    assert.notEqual(pair[0],pair[1],id+' identical photographs');
    log.views[id]=pair;
  }
  return log;
}
function thumbs(){
  const {cmd}=io;
  const dir=join(home,'thumb');
  mkdirSync(dir,{recursive:true});
  // Orient previews to the same crop without touching full-size photographs.
  const bytes=Buffer.concat(keys.map(id=>readFileSync(join(home,'after',id+'.jpg'))));
  cmd('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-i','pipe:0',
    '-vf','scale=320:180:flags=lanczos','-q:v','4','-start_number','0',join(dir,'%03d.jpg')],{input:bytes});
}
import * as io from './io.mjs';
if(process.argv[1]&&process.argv[1].endsWith('gallery.mjs')){
  const mode=process.argv[2]||'page';
  mkdirSync(home,{recursive:true});
  if(mode==='shots'){
    const source=playerStamp();
    await shoot(original(),join(home,'before'),views,1920,1080);
    await shoot('index.html',join(home,'after'),views,1920,1080);
    const log=checkViews();
    assert.deepEqual(log.source,source);
    thumbs();json(join(home,'plates.json'),log);
    console.log('same lens, pose, size and time verified for',keys.length,'pairs');
  }else if(mode==='page'){
    const report=read(join(home,'results.json'));
    const film=read(join(home,'film.json'));
    assert.deepEqual(report.source,playerStamp());
    assert.deepEqual(film.source,report.source);
    const data=JSON.stringify({report,items,film,videoName,featured}).replaceAll('<','\\u003c');
    const part=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
    const template=part('gallery.html')
      .replace('/*WINDOW_STYLE*/',()=>part('window-player.css'))
      .replace('<!--WINDOW_WALK-->',()=>part('window-player.html'))
      .replace('/*WINDOW_PLAYER*/',()=>part('window-player.js'));
    assert.equal(template.split('<!--DATA-->').length,2);
    writeFileSync(join(home,'index.html'),template.replace('<!--DATA-->',()=>data));
    console.log('offline gallery ready, checked',Object.keys(manifest(true)).length,'files');
  }else throw Error('expected shots or page');
}
