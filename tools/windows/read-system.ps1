# Model and display modes only. No user or device identifiers are saved.
$ErrorActionPreference='Stop'
$os=Get-CimInstance -ClassName Win32_OperatingSystem
$cpu=Get-CimInstance -ClassName Win32_Processor | Select-Object -First 1
$memory=Get-CimInstance -ClassName Win32_PhysicalMemory | Measure-Object -Property Capacity -Sum
$displays=foreach($gpu in (Get-CimInstance -ClassName Win32_VideoController)){
  [ordered]@{
    model=$gpu.Name
    driver=$gpu.DriverVersion
    width=$gpu.CurrentHorizontalResolution
    height=$gpu.CurrentVerticalResolution
    hz=$gpu.CurrentRefreshRate
  }
}
$result=[ordered]@{
  system=$os.Caption.Trim()
  version=$os.Version
  cpu=$cpu.Name.Trim()
  memoryGiB=[Math]::Round($memory.Sum / 1GB)
  displays=@($displays)
}
$dir=Join-Path (Get-Location).Path '.work/win/data'
[IO.Directory]::CreateDirectory($dir) | Out-Null
$json=$result | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText((Join-Path $dir 'opt-system.json'),$json,[Text.UTF8Encoding]::new($false))
$json
