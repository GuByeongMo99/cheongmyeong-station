param([Parameter(Mandatory=$true)][string] $Path)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.IO.Compression.FileSystem
$package=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Path).Path)
$hash=[Security.Cryptography.SHA256]::Create()
$items=[ordered]@{}
try {
  foreach ($entry in $package.Entries) {
    if ($items.Contains($entry.FullName)) { throw "Duplicate ZIP entry" }
    $stream=$entry.Open()
    try {
      $items[$entry.FullName]=[BitConverter]::ToString($hash.ComputeHash($stream)).Replace('-','').ToLowerInvariant()
    } finally { $stream.Dispose() }
  }
} finally { $hash.Dispose(); $package.Dispose() }
ConvertTo-Json -InputObject $items -Compress
