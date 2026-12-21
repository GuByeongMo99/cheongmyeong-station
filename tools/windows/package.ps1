$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$build=Get-Content -Encoding UTF8 '.work/win/build.json' -Raw | ConvertFrom-Json
$hash=(Get-FileHash -LiteralPath 'Cheongmyeong.exe' -Algorithm SHA256).Hash
if ($hash -ne $build.sha256 -or (Get-FileHash -LiteralPath 'index.html').Hash -ne $build.html) {throw 'Rebuild the current player first.'}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stage=Join-Path $root '.work/win/package'
[IO.Directory]::CreateDirectory($stage) | Out-Null
[IO.Directory]::CreateDirectory((Join-Path $root 'review/doyun'))|Out-Null
Copy-Item -LiteralPath (Join-Path $root 'Cheongmyeong.exe') -Destination (Join-Path $stage 'Cheongmyeong.exe') -Force
Copy-Item -LiteralPath (Join-Path $root '.work/win/notices.txt') -Destination (Join-Path $stage 'NOTICES.txt') -Force
$guide=Get-ChildItem -LiteralPath (Join-Path $root 'windows') -Filter '*.txt' -File
if(@($guide).Count -ne 1 -or $guide.Length -lt 600){throw 'Missing guide'}
$guideName=$guide.Name
$enc=New-Object System.Text.UTF8Encoding($true)
[IO.File]::WriteAllText((Join-Path $stage $guideName),([IO.File]::ReadAllText($guide.FullName) -replace '\r?\n',"`r`n"),$enc)
$files=@('Cheongmyeong.exe','NOTICES.txt',$guideName)
$manifest=foreach($file in $files){
  (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $stage $file)).Hash.ToLowerInvariant()+'  '+$file
}
[IO.File]::WriteAllLines((Join-Path $stage 'SHA256SUMS.txt'),$manifest,[Text.UTF8Encoding]::new($false))
$files+='SHA256SUMS.txt'
$release=Join-Path $root 'review/doyun/Cheongmyeong-Windows-x64.zip'
$tmp=Join-Path $root ('.work/win/'+[guid]::NewGuid().ToString()+'.zip')
$archive=[IO.Compression.ZipFile]::Open($tmp,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try{
  foreach($file in $files){
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $stage $file),$file,[IO.Compression.CompressionLevel]::Optimal)|Out-Null
  }
}finally{$archive.Dispose()}
$extra=Join-Path $root ('.work/win/unpacked '+$build.sha256.Substring(0,10))
if(Test-Path -LiteralPath $extra){$extra+='-'+[guid]::NewGuid().ToString()}
[IO.Compression.ZipFile]::ExtractToDirectory($tmp,$extra,[Text.Encoding]::UTF8)
foreach($file in $files){
  if((Get-FileHash -LiteralPath (Join-Path $stage $file)).Hash -ne (Get-FileHash -LiteralPath (Join-Path $extra $file)).Hash){throw 'Checksum mismatch on extract'}
}
[IO.File]::WriteAllText((Join-Path $root '.work/win/standalone.txt'),(Join-Path $extra 'Cheongmyeong.exe'),[Text.UTF8Encoding]::new($false))
if(Test-Path -LiteralPath $release){[IO.File]::Replace($tmp,$release,($tmp+'.previous'))}else{[IO.File]::Move($tmp,$release)}
Get-Item -LiteralPath $release|Select-Object Name,Length
