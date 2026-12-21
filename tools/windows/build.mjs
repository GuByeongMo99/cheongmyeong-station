import {build} from 'esbuild';
import {readFileSync,writeFileSync,existsSync,copyFileSync,mkdirSync,statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {stationIcon} from './icon.mjs';
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Use x64 Node on Windows.');
const stage='.work/win',version='1.0.4402.50',sdk=stage+'/sdk';
const bin='microsoft.web.webview2.'+version+'.nupkg',file=stage+'/'+bin;
const digest=name=>createHash('sha256').update(readFileSync(name)).digest('hex');
const exe='Cheongmyeong.exe';
const expected='ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b';
function run(cmd,args){
  const q=spawnSync(cmd,args,{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','inherit']});
  if(q.error||q.status!==0){console.log(q.stdout);throw q.error||Error(cmd+' failed '+q.status)}
  return q.stdout.trim();
}
mkdirSync(stage,{recursive:true});
if(!existsSync(file)){
  const url='https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/'+version+'/'+bin;
  const res=await fetch(url);if(!res.ok)throw Error('Microsoft.Web.WebView2 package download failed');
  writeFileSync(file,Buffer.from(await res.arrayBuffer()));
}
if(digest(file)!==expected)throw Error('WebView2 SDK digest does not match Microsoft signed package.');
if(!existsSync(sdk+'/build/native/x64/WebView2LoaderStatic.lib')){
  run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path '"+file+"').Path, (Join-Path (Get-Location) '"+sdk+"'))"]);
}
const notices=['THIRD_PARTY.md','node_modules/three/LICENSE','licenses/earcut.txt',sdk+'/LICENSE.txt',sdk+'/NOTICE.txt']
  .map((p,i)=>['청명역','Three.js','Mapbox Earcut 3.0.2','Microsoft.Web.WebView2 SDK '+version,'Notices'][i]+'\r\n\r\n'+readFileSync(p,'utf8')).join('\r\n\r\n');
writeFileSync(stage+'/notices.txt',notices);
writeFileSync(stage+'/station.ico',stationIcon());
const probe=await build({entryPoints:['tools/windows/measure.mjs'],format:'iife',globalName:'perf',bundle:true,minify:true,write:false});
writeFileSync(stage+'/probe.js',probe.outputFiles[0].contents);
const where=process.env['ProgramFiles(x86)']+'/Microsoft Visual Studio/Installer/vswhere.exe';
const installation=run(where,['-utf8','-latest','-products','*','-requires','Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-property','installationPath']);
if(!installation)throw Error('Install MSVC x64 with the Windows SDK');
const vc=installation+'\\VC\\Auxiliary\\Build\\vcvars64.bat';
const commands=[
  '@echo off','chcp 65001 >nul','set "PATH=%ProgramFiles(x86)%\\Microsoft Visual Studio\\Installer;%PATH%"','call "'+vc+'" >nul','if errorlevel 1 exit /b 1',
  'rc /nologo /c65001 /fo .work\\win\\player.res windows\\player.rc','if errorlevel 1 exit /b 1',
  'cl /nologo /utf-8 /std:c++17 /O2 /EHsc /MT /W4 /guard:cf /D_WIN32_WINNT=0x0A00 /I.work\\win\\sdk\\build\\native\\include /Fo.work\\win\\player.obj windows\\host.cpp .work\\win\\player.res /link /SUBSYSTEM:WINDOWS /DYNAMICBASE /NXCOMPAT /highentropyva /GUARD:CF /CETCOMPAT /OPT:REF /OPT:ICF /out:.work\\win\\Cheongmyeong.exe .work\\win\\sdk\\build\\native\\x64\\WebView2LoaderStatic.lib user32.lib gdi32.lib ole32.lib shell32.lib shlwapi.lib advapi32.lib version.lib oleaut32.lib uuid.lib',
  'if errorlevel 1 exit /b 1','dumpbin /nologo /dependents .work\\win\\Cheongmyeong.exe >.work\\win\\dependencies.txt'];
writeFileSync(stage+'/link.cmd',commands.join('\r\n')+'\r\n');
const out=run('cmd.exe',['/d','/c','.work\\win\\link.cmd']);
if(out)console.log(out);
const deps=readFileSync(stage+'/dependencies.txt','utf8');
if(/WebView2Loader\.dll|VCRUNTIME\w*\.dll|MSVCP\d+\.dll/i.test(deps))throw Error('unexpected dynamic runtime');
const embedded=readFileSync(stage+'/'+exe);
if(embedded.indexOf(readFileSync('index.html'))<0)throw Error('offline game payload does not match');
if(embedded.indexOf(Buffer.from(notices,'utf8'))<0)throw Error('Missing embedded third-party notices');
if(!process.argv.includes('--stage'))copyFileSync(stage+'/'+exe,exe);
const data={file:exe,size:statSync(stage+'/'+exe).size,sha256:digest(stage+'/'+exe),html:digest('index.html'),sdk:version};
writeFileSync(stage+'/build.json',JSON.stringify(data,null,2)+'\n');
console.log(data);
