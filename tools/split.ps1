# 从 reference/aerial.svg 重新生成 assets/ 下的素材。用法：powershell -ExecutionPolicy Bypass -File tools\split.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge not found' }
$prof = Join-Path ([IO.Path]::GetTempPath()) ('garden-split-' + [guid]::NewGuid())
$dom = Join-Path ([IO.Path]::GetTempPath()) ('garden-split-' + [guid]::NewGuid() + '.html')
$url = 'file:///' + ($PSScriptRoot -replace '\\', '/') + '/split.html'
$p = Start-Process $edge -ArgumentList '--headless=new', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=`"$prof`"", '--virtual-time-budget=20000', '--dump-dom', "`"$url`"" -RedirectStandardOutput $dom -PassThru -Wait
$html = [IO.File]::ReadAllText($dom, [Text.Encoding]::UTF8) -replace "`r`n", "`n"
$utf8 = New-Object Text.UTF8Encoding $false
$found = [regex]::Matches($html, '(?s)<script type="text/plain" data-file="([^"]+)">\n(.*?)\n</script>')
if ($found.Count -ne 3) { throw "expected 3 files, got $($found.Count)" }
foreach ($m in $found) {
  $f = Join-Path $root $m.Groups[1].Value
  [IO.File]::WriteAllText($f, $m.Groups[2].Value, $utf8)
  "{0}  {1:N0} KB" -f $m.Groups[1].Value, ((Get-Item $f).Length / 1KB)
}
Remove-Item $dom, $prof -Recurse -Force -ErrorAction SilentlyContinue
