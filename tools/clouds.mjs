import {gzipSync} from 'node:zlib';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {compile,run} from './compiler.mjs';
import {createHash} from 'node:crypto';
const width=6144,seed=Number(process.argv[2]||9174621);
mkdirSync('.work',{recursive:true});
const exe=compile('clouds'),raw='.work/sky.bin';
run(exe,[raw,String(width),'9',String(seed)]);
const field=readFileSync(raw);
if(field.length!==width*width/2)throw Error('Invalid sky');
const data=gzipSync(field,{level:8});
let sum=0,cover=0;
for(let i=0;i<field.length;i+=2){sum+=field[i];cover+=Number(field[i]>110)}
const checksum=createHash('sha256').update(data).digest('hex');
writeFileSync('assets/sky.bin',data);
const meta={width,height:width/4,seed,sha256:checksum,bytes:data.length};
writeFileSync('assets/sky.json',JSON.stringify(meta,null,2)+'\n');
console.log('Clouds',meta,2*sum/field.length/255,2*cover/field.length);
