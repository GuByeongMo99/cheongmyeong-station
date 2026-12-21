# Exercise the portable copy without --profile, keyboard injection or browser debugging.
# Query only the HWND created by our new executable. Never close a pre-existing window.
[CmdletBinding()]
param([string]$Executable, [string]$Label='launch',[switch]$Show=$true)
$ErrorActionPreference='Stop'
if (!$Show){throw 'A visible game window is required for the normal launch check.'}
if (!$Executable){
  $Executable=if (Test-Path -LiteralPath '.work/win/standalone.txt'){Get-Content -LiteralPath '.work/win/standalone.txt' -Encoding utf8 -Raw} else {'Cheongmyeong.exe'}
}
if ($Label -notmatch '^[a-z0-9-]+$') {throw 'Please give this test a short name.'}
$target=(Resolve-Path -LiteralPath $Executable.Trim()).Path
$hash=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
$build=Get-Content -LiteralPath .work/win/build.json -Raw -Encoding UTF8 | ConvertFrom-Json
if ($hash -ne $build.sha256){throw 'Wrong executable checksum'}
if (Get-Process -Name Cheongmyeong -ErrorAction SilentlyContinue){throw 'Another instance is running. Skipping this test.'}
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Text;
using System.Runtime.InteropServices;
public static class StationQA {
    delegate bool EnumCB(IntPtr h,IntPtr p);
    [DllImport("user32.dll")] static extern bool EnumThreadWindows(uint id,EnumCB fn,IntPtr v);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassName(IntPtr h,StringBuilder s,int n);
    [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out int pid);
    [DllImport("user32.dll")]public static extern bool ShowWindowAsync(IntPtr h,int what);
    [DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint code,IntPtr a,IntPtr b);
    public static IntPtr Find(int pid) {
      IntPtr result=IntPtr.Zero;
      foreach(ProcessThread thread in Process.GetProcessById(pid).Threads){
         EnumThreadWindows((uint)thread.Id,delegate(IntPtr h,IntPtr l){
          int owner;GetWindowThreadProcessId(h,out owner);
          if(owner!=pid)return true;
          var name=new StringBuilder(128);GetClassName(h,name,128);
          if(name.ToString()=="CheongmyeongStation"){result=h;return false;}return true;
         },IntPtr.Zero);
         if(result!=IntPtr.Zero)break;
      }
      return result;
    }
}
'@
function Find-StationElement([string]$Id) {
  $doc=[System.Windows.Automation.AutomationElement]::FromHandle($hwnd)
  $condition=New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, $Id)
  $doc.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$condition)
}
function Invoke-StationButton([string]$Id) {
  $button=Find-StationElement $Id
  if (!$button){throw "Button unavailable $Id"}
  $patterns=@($button.GetSupportedPatterns()|ForEach-Object{$_.ProgrammaticName})
  Write-Output ($Id+' '+($patterns -join ' '))
  if ($patterns -contains 'InvokePatternIdentifiers.Pattern'){
    $button.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
  } elseif ($patterns -contains 'TogglePatternIdentifiers.Pattern'){
    $button.GetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern).Toggle()
  } elseif ($patterns -contains 'ExpandCollapsePatternIdentifiers.Pattern'){
    $button.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand()
  } else {throw ('Unexpected button patterns '+($patterns -join ' '))}
}
function Read-StationMeter {
  $deadline=$clock.ElapsedMilliseconds+4800
  do {
    $meter=Find-StationElement 'rate'
    if ($meter){
      $labels=@($meter.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition) | ForEach-Object { $_.Current.Name })
      $pixels=$labels | Where-Object {$_ -match '([0-9]+)\s*\u00D7\s*([0-9]+)'} | Select-Object -First 1
      $rate=$labels | Where-Object {$_ -match '^[1-9][0-9]*$'} | Select-Object -First 1
      if ($pixels -and $rate) {return [ordered]@{mode=$pixels;meter=[int]$rate}}
    }
    Start-Sleep -Milliseconds 180
  } while ($clock.ElapsedMilliseconds -lt $deadline)
  throw 'The live FPS counter was not readable.'
}
$clock=[Diagnostics.Stopwatch]::StartNew()
$report=[ordered]@{sha256=$hash;args=@();display=$Show.IsPresent;checks=@()}
$hwnd=[IntPtr]::Zero
$player=Start-Process -FilePath $target -WorkingDirectory (Split-Path -LiteralPath $target) -WindowStyle Hidden -PassThru
try {
  while ($hwnd -eq [IntPtr]::Zero -and !$player.HasExited -and $clock.ElapsedMilliseconds -lt 8000){
    Start-Sleep -Milliseconds 80
    $hwnd=[StationQA]::Find($player.Id)
  }
  if ($hwnd -eq [IntPtr]::Zero) {throw 'Main player window not found'}
  $report.windowMs=$clock.ElapsedMilliseconds
  if ($Show){ [void][StationQA]::ShowWindowAsync($hwnd,4) }
  $titleButton=$null
  while (!$titleButton -and !$player.HasExited -and $clock.ElapsedMilliseconds -lt 72000) {
    Start-Sleep -Milliseconds 290
    try { $titleButton=Find-StationElement 'wander' } catch [System.Windows.Automation.ElementNotAvailableException] {}
  }
  if (!$titleButton){throw 'Title screen did not appear'}
  $report.checks+='title'
  Invoke-StationButton 'wander'
  $report.checks+='free exploration'
  $menu=$null
  while (!$menu -and !$player.HasExited -and $clock.ElapsedMilliseconds -lt 80000) {
    Start-Sleep -Milliseconds 400
    try { $menu=Find-StationElement 'graphics' } catch [System.Windows.Automation.ElementNotAvailableException] {}
  }
  if (!$menu) {
    $doc=[System.Windows.Automation.AutomationElement]::FromHandle($hwnd)
    $list=$doc.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
    $list | Select-Object -First 32 | ForEach-Object { Write-Output ($_.Current.AutomationId+' '+$_.Current.ControlType.ProgrammaticName+' '+$_.Current.Name) }
    throw 'The display settings button did not appear'
  }
  $report.menuMs=$clock.ElapsedMilliseconds
  $report.checks+='game menu'
  $report.menu=$menu.Current.Name
  $report.visible=[StationQA]::IsWindowVisible($hwnd)
  while ($clock.ElapsedMilliseconds -lt 5150 -or ((Find-StationElement 'loading') -and $clock.ElapsedMilliseconds -lt 72000)){
    Start-Sleep -Milliseconds 250
  }
  for ($trial=0;$trial -lt 4;$trial++){
    Invoke-StationButton 'graphics'
    Start-Sleep -Milliseconds 450
    if (Find-StationElement 'bench-button'){break}
  }
  if (!(Find-StationElement 'bench-button')){throw 'Game menu did not open'}
  $report.checks+='open settings'
  $report.benchmark=(Find-StationElement 'bench-button').Current.Name
  Invoke-StationButton 'meter-button'
  Start-Sleep -Milliseconds 850
  $report.checks+='FPS button'
  $report.before=Read-StationMeter
  if ($Show){
    [void][StationQA]::ShowWindowAsync($hwnd,7)
    Start-Sleep -Milliseconds 900
    if (![StationQA]::IsIconic($hwnd)){throw 'window did not minimize'}
    [void][StationQA]::ShowWindowAsync($hwnd,4)
    Start-Sleep -Milliseconds 900
    if ([StationQA]::IsIconic($hwnd) -or !(Find-StationElement 'graphics')){throw 'window did not restore'}
    $report.after=Read-StationMeter
    if ($report.before.mode -ne $report.after.mode){throw 'The rendering size changed after restore.'}
    $report.checks+='minimize/restore'
  }
  if (!$player.Responding){throw 'unresponsive window'}
  $report.checks+='responsive'
} finally {
  if ($hwnd -ne [IntPtr]::Zero -and !$player.HasExited){
    $owner=0
    [void][StationQA]::GetWindowThreadProcessId($hwnd,[ref]$owner)
    if ($owner -eq $player.Id){[void][StationQA]::PostMessage($hwnd,0x10,[IntPtr]::Zero,[IntPtr]::Zero)}
  }
  $report.closed=$player.WaitForExit(8000)
  $report.exitCode=$player.ExitCode
  $report.totalMs=$clock.ElapsedMilliseconds
  $report | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath ".work/win/data/$Label.json" -Encoding UTF8
  $report | ConvertTo-Json -Compress
  if (!$report.closed -or $player.ExitCode -ne 0){ throw 'Bad player exit' }
}
