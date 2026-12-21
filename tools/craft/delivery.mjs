// A seekable copy for the gallery, keeping the native comparison master.
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {home,cmd,videoName,read,json,digest} from './io.mjs';
const film=read(join(home,'film.json')),src=join(home,videoName);
assert.equal(film.sha256,digest(src));
const name='Cheongmyeong-1080p.mp4',target=join(home,name);
cmd('ffmpeg',['-hide_banner','-y','-v','error','-threads','4','-i',src,'-vf','scale=1920:1080:flags=lanczos',
  '-force_key_frames',film.chapters.map(c=>c.frame/film.fps).join(','),'-c:v','libx264','-threads','8','-preset','medium',
  '-crf','18','-maxrate','14M','-bufsize','18M','-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709',
  '-color_trc','bt709','-c:a','copy','-movflags','+faststart',target]);
const {streams}=JSON.parse(cmd('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,channels,duration','-of','json',target]));
assert.ok(streams.some(v=>v.codec_name==='h264'&&v.width===1920&&v.height===1080&&+v.nb_frames===film.frames));
assert.ok(streams.some(v=>v.codec_name==='aac'&&v.channels===2&&Math.abs(+v.duration-film.seconds)<.04));
cmd('ffmpeg',['-hide_banner','-v','error','-y','-ss','1.62','-i',target,'-frames:v','1','-q:v','2',join(home,'cover.jpg')]);
cmd('ffmpeg',['-loglevel','error','-y','-i',join(home,'before/pontoons.jpg'),'-i',join(home,'after/pontoons.jpg'),
  '-filter_complex','[0:v]scale=1280:720[a];[1:v]scale=1280:720[b];[a]pad=1284:720:0:0:color=0x17211f[c];[c][b]hstack',
  '-frames:v','1','-q:v','2',join(home,'pier-comparison.jpg')]);
film.compact={name,streams,sha256:digest(target)};
json(join(home,'film.json'),film);console.log(name,film.compact.sha256);
