import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {equipmentModels as models} from '../src/equipment/works.mjs';
import {equipmentPlugin} from './equipment-light.mjs';
import {hullField,pierField} from './hull-field.mjs';
import {plazaLight} from './craft/plaza-light.mjs';
import {stationStream} from './craft/station-stream.mjs';
import {lightingInput,profiles} from './light-input.mjs';
const get=p=>readFileSync(p,'utf8').replace(/\r\n?/g,'\n');
const name=process.argv[2]||'full';
if(!['test','detail','full'].includes(name))throw Error('Expected test, detail or full.');
mkdirSync('.work',{recursive:true});
const base=name==='full'?'assets':'.work/light/'+name;
const info=JSON.parse(get(base+'/bake.json'));
const {meta,vertex,projectors,casters,canopy}=lightingInput(profiles[name]);
if(meta.hash!==info.hash)throw Error('The model or tracer has changed. Rebuild the CPU lightmaps.');
const light=readFileSync(base+'/light.bin');
if(info.compressed!==light.length||gunzipSync(light).length!==meta.a.width*meta.a.height*12+meta.b.width*meta.b.height+meta.c.width*meta.c.height+meta.air.width*meta.air.height*meta.air.depth)
  throw Error('Wrong lightmap size');
// Keep the large binary payload out of the JavaScript parser. Each base64
// block is inert and removed from the DOM as soon as it has been decoded.
const blocks=[];
function embed(id,bytes){
  blocks.push('<script type="application/octet-stream" id="asset-'+id+'">'+bytes.toString('base64')+'</script>');
  return id;
}
const textures={};
for(const line of get('assets/surfaces.sha256').trim().split('\n')){
  const [sum,file]=line.trim().split(/ +/);
  if(!/^[a-zA-Z0-9_]+\.(webp|jpg)$/.test(file))throw Error('Unexpected asset name '+file);
  const bytes=readFileSync('assets/surfaces/'+file);
  if(createHash('sha256').update(bytes).digest('hex')!==sum)throw Error('Changed surface '+file);
  textures[file]=embed(file,bytes);
}
const cloudInfo=JSON.parse(get('assets/sky.json'));
const cloudBytes=readFileSync('assets/sky.bin');
if(createHash('sha256').update(cloudBytes).digest('hex')!==cloudInfo.sha256||
    gunzipSync(cloudBytes).length!==cloudInfo.width*cloudInfo.height*2)throw Error('Invalid cloud field');
const sky=embed('clouds',cloudBytes);
embed('survivor',readFileSync('assets/doyun.bin'));
const volume=JSON.parse(get(base+'/volume.json'));
const irradiance=readFileSync(base+'/volume.bin');
if(!volume.boreLow||!volume.boreRange||volume.hash!==meta.hash||volume.compressed!==irradiance.length||gunzipSync(irradiance).length!==volume.width*volume.height*volume.depth*16)
  throw Error('Rebuild the detail probe field for this geometry.');
const hull=hullField(),pier=pierField();
const stream=stationStream(vertex,meta.stride,casters);
const plaza=plazaLight(stream.raw,meta.stride,canopy);
const data={meta:{...meta,plazaGrid:plaza.grid,bakeVertices:meta.vertices,vertices:stream.vertices,corners:stream.corners,projectors,volume,cloudInfo,boatGrid:hull.grid,pierGrid:pier.grid,deckGrid:pier.lights.grid},plazaLight:embed('plazaLight',gzipSync(plaza.bytes,{level:6})),wharfLight:embed('wharfLight',gzipSync(pier.visibility,{level:6})),walkLight:embed('walkLight',gzipSync(pier.lights.bytes,{level:6})),landing:embed('landing',gzipSync(pier.bytes,{level:6})),clearance:embed('hull',gzipSync(hull.bytes,{level:6})),sky,field:embed('volume',irradiance),mesh:embed('mesh',stream.mesh),elements:embed('elements',stream.elements),light:embed('light',light),textures};
// Keep the optional assembly worker inside the same offline document.
// No dependent chunks, imports, requests or worker files at runtime.
const worker=await build({entryPoints:['src/engine/stock-worker.mjs'],bundle:true,write:false,
  minify:true,format:'iife',target:'es2022',charset:'utf8',legalComments:'none'});
const options={entryPoints:['src/main.mjs'],bundle:true,minify:true,format:'iife',target:'es2022',
  write:false,legalComments:'none',charset:'utf8',loader:{'.glsl':'text'},plugins:[
    equipmentPlugin(models,false,true),
    {name:'station',setup(b){
      b.onResolve({filter:/^virtual:worker$/},()=>({path:'worker',namespace:'assembly'}));
      b.onLoad({filter:/.*/,namespace:'assembly'},()=>({contents:worker.outputFiles[0].text,loader:'text'}));
      b.onResolve({filter:/^virtual:station$/},()=>({path:'station',namespace:'frozen'}));
      b.onLoad({filter:/.*/,namespace:'frozen'},()=>({contents:JSON.stringify(data),loader:'json'}));
    }}
  ]};
const bundle=await build(options);
const js=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const doc=get('src/page.html').replace('/*STYLE*/',()=>get('src/style.css')+'\n'+get('src/game/relay.css')).replace('<!--GAME-->',()=>get('src/game/relay.html')).replace('<!--ASSETS-->',()=>blocks.join('\n')).replace('/*APP*/',()=>js);
const output=process.argv.includes('--preview')?'.work/finish.html':name==='full'?'index.html':'.work/'+name+'.html';
const licence='\n<!--\n'+['node_modules/three/LICENSE','licenses/earcut.txt'].map(get).join('\n').replaceAll('--','–')+'\n-->\n';
if(process.argv.includes('--lab')){
  // Fail closed if the uninstrumented scene no longer reproduces the release.
  if(name!=='full'||!Buffer.from(doc+licence).equals(readFileSync('index.html')))
    throw Error('The A/B harness requires a byte-identical local full build.');
  const sha=createHash('sha256').update(doc+licence).digest('hex');
  const {buildLab}=await import('./lab/build.mjs');
  await buildLab({options,blocks,licence,sha});
}else{
  writeFileSync(output,doc+licence);
  console.log(output,(doc.length/1048576).toFixed(2),'MiB',meta.hash.slice(0,12));
}
