import { spawnSync } from 'node:child_process';
import { existsSync,writeFileSync } from 'node:fs';

export function run(command,args) {
  const r=spawnSync(command,args,{stdio:'inherit'});
  if (r.error || r.status!==0) throw r.error || new Error(command+' returned '+r.status);
}
export function compile(name='baker') {
  if(!['baker','clouds'].includes(name))throw Error('Unknown baker');
  const source=name==='baker'?'irradiance':'clouds';
  if(process.platform==='win32') {
    const where=(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)')+'/Microsoft Visual Studio/Installer/vswhere.exe';
    if(existsSync(where)){
      const vs=spawnSync(where,['-latest','-products','*','-requires','Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-property','installationPath'],{encoding:'utf8'}).stdout?.trim();
      if(vs){
        const vc=vs+'\\VC\\Auxiliary\\Build\\vcvars64.bat';
        writeFileSync('.work/compile-'+name+'.cmd','@echo off\r\nset "PATH=%ProgramFiles(x86)%\\Microsoft Visual Studio\\Installer;%PATH%"\r\ncall "'+vc+'" >nul\r\nif errorlevel 1 exit /b 1\r\ncl /nologo /std:c++17 /O2 /EHsc /fp:fast /arch:AVX2 /Fo:.work\\'+name+'.obj /Fe:.work\\'+name+'.exe tools\\'+source+'.cpp\r\n');
        run('cmd.exe',['/d','/c','.work\\compile-'+name+'.cmd']);
        return '.work/'+name+'.exe';
      }
    }
  }
  run(process.env.CXX||'c++',['-O3','-march=native','-std=c++17','-pthread','tools/'+source+'.cpp','-o','.work/'+name]);
  return '.work/'+name;
}
