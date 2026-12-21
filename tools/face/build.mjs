import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const buildDir=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(buildDir,'../..')
const final=process.argv.includes('--final')
const output=final?['--final']:[]
const run=(name,...args)=>{
 const cmd=name.endsWith('.py')?(process.env.FACE_PYTHON||'python'):process.execPath
 const result=spawnSync(cmd,[resolve(buildDir,name),...args],{cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1'}})
 if(result.error)throw result.error
 if(result.status!==0)throw Error(name+' exited with '+result.status)
}
run('build_mesh.py','2','128')
run('bake.mjs','4096')
run('groom.py','hair')
run('coat.py')
run('glb.mjs')
run('publish.mjs',...output)
run('check.mjs',...output)
run('media.mjs',...output)
if(final){
 run('check.mjs','--final','--perf')
 run('check.mjs','--final','--perf','--4k')
 run('media.mjs','--final','--film')
 run('evidence.mjs')
}
