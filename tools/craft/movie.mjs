// Each half is a render of the corresponding unmodified shipping game.
// Encode off-line. The number of frames in this film does not measure FPS.
import {mkdirSync,readFileSync,writeFileSync,openSync,closeSync,writeSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {open} from './probe.mjs';
import {chapters,move,width,height,frameW,frameH,top,frames,seconds,fps} from './tour.mjs';
import {original,home,work,videoName,read,json,sha,playerStamp,digest,cmd} from './io.mjs';
import assert from 'node:assert/strict';

const root=join(work,'film'),output=join(home,videoName);
const file=name=>join(root,name);
const tour=digest(fileURLToPath(new URL('./tour.mjs',import.meta.url)));
const source=playerStamp();
const track=(name,ext='mjpg')=>file(name+'.'+ext);
const save=(fd,b)=>assert.equal(writeSync(fd,b),b.length);
mkdirSync(root,{recursive:true});
mkdirSync(home,{recursive:true});

async function plates(page){
  const fd=openSync(track('overlay','pngs'),'w');
  try{
    for(let i=0;i<chapters.length;i++){
      const encoded=await page.evaluate(({chapters,i,width:W,height:H,frameW,frameH,top})=>{
        const p=chapters[i],c=document.createElement('canvas');c.width=W;c.height=H;
        const g=c.getContext('2d');
        const ink='#f4eee0',sand='#eaca87',dark='#111919',soft='#b6c4bf',sea='#83d7c1';
        function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
        function caption(x,y,text,size,color,weight=600,font='Malgun Gothic',align='left'){
          g.font=weight+' '+size+'px "'+font+'",sans-serif';
          g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';
          const w=g.measureText(text).width;
          g.fillText(text,x,y);return w;
        }
        const lower=top+frameH,dx=W*.5+2;
        rect(dark,0,0,W,top);rect(dark,0,lower,W,H-lower);rect(dark,frameW,top,W-frameW*2,frameH);
        for(const side of [0,1]){
          const x=side*dx;
          const tone=side?sea:sand;
          rect(tone,x+46,34,8,39);
          caption(x+82,51,side?'수정 후':'수정 전',39,ink,700);
          caption(x+249,56,side?'0.8.0':'0.7.0',32,tone,500,'Consolas');
          caption(x+frameW-46,53,side?'두 번의 불빛':'청명역',30,soft,600,'Malgun Gothic','right');
        }
        const pad=n=>String(n).padStart(2,'0');
        caption(46,lower+84,pad(i+1),53,sea,500,'Consolas');
        const length=caption(165,lower+81,p.title,50,ink,700);
        const start=165+length+81;
        rect('#516360',start-43,lower+59,2,51);
        if(start+caption(start,lower+85,p.caption,35,soft,500)>W-78)throw Error('Caption overflow '+p.id);
        let x=0;
        for(let j=0;j<chapters.length;j++){
          const l=W*chapters[j].count/chapters.reduce((n,v)=>n+v.count,0);
          rect(j===i?sea:j<i?'#417466':'#253433',Math.round(x),H-10,Math.floor(l)-4,10);x+=l;
        }
        return c.toDataURL('image/png').split(',')[1];
      },{chapters,i,width,height,frameW,frameH,top});
      const b=Buffer.from(encoded,'base64');
      for(let j=0;j<chapters[i].count;j++)save(fd,b);
    }
  }finally{closeSync(fd)}
}
async function render(side){
  const record={source,side,tour,poses:[]};
  const {page,browser,info,errors}=await open(side==='before'?original():'index.html',frameW,frameH);
  assert.deepEqual([info.w,info.h],[frameW,frameH]);
  const fd=openSync(track(side),'w');
  try{
    for(const segment of chapters){
      for(let j=0;j<segment.count;j++){
        const p=move(segment,j);
        const {jpg,pose,gl}=await page.evaluate(({p,first})=>{
          const {draw,pose,c,ctx,canvas,r,u,gl}=testView;
          pose(p);
          // Settle reflection caches on a cut. Each moving frame is
          // rendered once so distant edge movement remains observable.
          if(first){draw();draw()}
          draw();
          ctx.drawImage(r.domElement,0,0);
          const {x,y,z}=c.position;
          return {jpg:canvas.toDataURL('image/jpeg',.984).split(',')[1],
            pose:{x,y,z,yaw:c.rotation.y,rotation:c.quaternion.toArray(),zoom:c.zoom,time:p.t,
              story:p.story,grid:u.gridPower.value,wet:true,boat:p.boat,
              tune:Math.abs(x+31.9)<3.4&&Math.abs(z+16.73)<4?.76:0},
            gl:gl.getError()||gl.isContextLost()};
        },{p,first:j===0});
        if(gl||errors.length)throw Error('Capture '+segment.id+' '+gl+' '+errors.join(' '));
        assert.ok(Number.isFinite(pose.x+pose.y+pose.z+pose.time+pose.zoom));
        record.poses.push(pose);
        save(fd,Buffer.from(jpg,'base64'));
      }
      console.log(side,segment.id,record.poses.length);
    }
    assert.equal(record.poses.length,frames);
    if(side==='after'){
      await plates(page);
      const audio=await page.evaluate(({poses,seconds})=>review.offlineAudio(poses,[],seconds,[]),
        {poses:record.poses,seconds});
      const data=Buffer.from(audio.data,'base64');
      delete audio.data;
      assert.equal(data.length,Math.round(audio.rate*seconds)*4);
      assert.ok(audio.rms>.0001&&audio.peak<1&&audio.stereo>.0001,JSON.stringify(audio));
      writeFileSync(track('room','pcm'),data);
      record.audio=audio;
    }
    assert.deepEqual(errors,[]);
    record.browser=browser.version();record.info=info;
    json(track(side,'json'),record);
  }finally{closeSync(fd);await browser.close()}
}
function encode(){
  const a=read(track('before','json')),b=read(track('after','json'));
  for(const r of [a,b]){
    assert.equal(r.tour,tour);
    assert.deepEqual(r.source,playerStamp());
    assert.equal(r.poses.length,frames);
  }
  assert.deepEqual(a.info,b.info);assert.equal(a.browser,b.browser);
  // Do not compare game-state values by inference from the images.
  // Verify both camera transforms for every displayed frame.
  for(let i=0;i<frames;i++){
    const p=a.poses[i],q=b.poses[i];
    for(const k of ['x','y','z','yaw','zoom','time','story','grid'])assert.ok(Math.abs(p[k]-q[k])<1e-6,i+' '+k);
    assert.ok(p.rotation.every((v,j)=>Math.abs(v-q.rotation[j])<1e-6));
  }
  const raw=(name,codec='mjpeg')=>['-f','image2pipe','-framerate',String(fps),'-c:v',codec,
    '-threads','3','-i',track(name,codec==='png'?'pngs':'mjpg')];
  const layer='scale=iw:ih:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1/1';
  const filters=['[0:v]'+layer+',pad='+String(width-frameW)+':ih:0:0[l]',
    '[1:v]'+layer+'[r]','[l][r]hstack=inputs=2,pad='+width+':'+height+':0:'+top+'[pair]',
    '[pair][2:v]overlay=shortest=1:format=yuv420[out]'].join(';');
  cmd('ffmpeg',['-hide_banner','-loglevel','error','-y',...raw('before'),...raw('after'),...raw('overlay','png'),
    '-f','s16le','-ar',String(b.audio.rate),'-ac','2','-i',track('room','pcm'),
    '-filter_complex_threads','5','-filter_complex',filters,'-map','[out]','-map','3:a:0',
    '-c:v','libx264','-preset','medium','-crf','15','-threads','8','-pix_fmt','yuv420p',
    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-c:a','aac','-b:a','224k','-af','alimiter=limit=0.94:level=0:latency=1',
    '-metadata','title=청명역 · 두 번의 불빛 | 0.7.0과 0.8.0 실제 화면',
    '-movflags','+faststart',output]);
  const {streams}=JSON.parse(cmd('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,width,height,nb_frames,channels,duration,sample_rate','-of','json',output]));
  assert.ok(streams.some(v=>v.codec_name==='h264'&&v.width===width&&v.height===height&&Number(v.nb_frames)===frames));
  assert.ok(streams.some(v=>v.codec_name==='aac'&&v.channels===2&&Math.abs(+v.duration-seconds)<.04));
  const meta={source,tour,poses:sha(JSON.stringify(b.poses)),info:b.info,browser:b.browser,
    fps,frames,seconds,chapters,streams,audio:b.audio,sha256:digest(output)};
  json(join(home,'film.json'),meta);
  console.log('encoded',frames,seconds,b.audio,meta.sha256);
}
const mode=process.argv[2]||'full';
assert.ok(['full','before','after','encode','plates'].includes(mode));
if(mode==='plates'){
  const {page,browser}=await open('index.html',848,480);
  try{await plates(page)}finally{await browser.close()}
}
for(const side of ['before','after'])if(mode===side||mode==='full')await render(side);
if(mode==='encode'||mode==='full')encode();
