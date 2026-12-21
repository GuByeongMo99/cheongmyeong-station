import {read,face,dest,tmp,bundle} from './node.mjs'
import {gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
const out=process.argv.includes('--final')?dest:tmp
mkdirSync(out,{recursive:true})
const model=resolve(tmp,'Cheongmyeong.glb')
const html=readFileSync(resolve(face,'page.html'),'utf-8')
const css=readFileSync(resolve(face,'stage.css'),'utf-8')
const js=bundle('app',true).replace(/<\/script/gi,'<\\/script')
const items=[
 ['model',gzipSync(readFileSync(model),{level:7})],
 ['photo-station',read('review/finish/platform.jpg')],
 ['photo-dusk',read('review/craft/after/pierSun.jpg')],
 ['photo-tunnel',read('review/relay/shots/tunnel.jpg')]
]
const packed=items.map(([id,bytes])=>'<script id="'+id+'" type="application/octet-stream">'+bytes.toString('base64')+'</script>').join('\n')
const license=readFileSync(resolve(face,'../../node_modules/three/LICENSE'),'utf8')
const doc=html.replace('/*__STYLE__*/',()=>css).replace('<script>/*__APP__*/</script>',()=>packed+'\n<!--\n'+license+'\n-->\n<script>'+js+'</script>')
writeFileSync(resolve(out,'index.html'),doc)
if(out===dest)copyFileSync(model,resolve(dest,'Cheongmyeong.glb'))
console.log('Offline file',out,(Buffer.byteLength(doc)/1048576).toFixed(2)+' MiB')
