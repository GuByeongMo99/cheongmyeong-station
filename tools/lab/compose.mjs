import {build} from 'esbuild';
import {generate} from './refine-mesh.mjs';
import {refinedPlan} from './refine-spec.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const read=f=>readFileSync(f,'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const js=s=>s.replaceAll(/<\/script/gi,'<\\/script');
export async function compose(){
 const cache='.work/lab/',home='tools/lab/',files='review/lab/';
 const engine=read(cache+'engine.js'),source=JSON.parse(read(cache+'engine.json'));
 if(sha(engine)!==source.core)throw Error('Invalid cache, rerun lab:build');
 const compile=async name=>(await build({entryPoints:[home+name+'.mjs'],bundle:true,write:false,charset:'utf8',legalComments:'none',minify:true,format:'iife',target:'es2022',define:{LAB_CORE:JSON.stringify(source.core)}})).outputFiles[0].text;
 const rt=await compile('runtime'),rtHash=sha(rt);
 const app=await compile('main');
 const preset=JSON.stringify(await generate(refinedPlan));
 const embedded='<script id="trim-index" type="application/json">'+preset+'</script>';
 const prefix=js(engine)+'</script><script id="runner">'+js(rt)+'</script><script>globalThis.cmProtocol="'+rtHash+'";';
 console.log('Runtime',rtHash);
 const html=read(home+'bench.html').replace('/*CSS*/',()=>read(home+'theme.css'))
 .replace('<!--ASSETS-->',()=>read(cache+'assets.html'))
 .replace('/*ENGINE*/',()=>prefix).replace('/*APP*/',()=>js(app)).replace('<!--TRIM-->',()=>embedded);
 const output=files+'bench.html';
 writeFileSync(output,html);
 console.log(output,(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB',sha(html));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)await compose();
