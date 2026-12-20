# Static server for local use only (localhost). Usage: serve.ps1 [-Port 5173] [-NoBrowser]
param([int]$Port = 5173, [switch]$NoBrowser)
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$url = "http://localhost:$Port/"
$mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.json' = 'application/json'; '.webmanifest' = 'application/manifest+json' }
$server = New-Object Net.HttpListener
$server.Prefixes.Add($url)
try { $server.Start() } catch {
  Write-Host "Port $Port is already in use. If the garden is already running, just open $url"
  if (-not $NoBrowser) { Start-Process $url }
  exit 1
}
Write-Host "Digital Garden: $url   (close this window to stop)"
if (-not $NoBrowser) { Start-Process $url }
while ($server.IsListening) {
  $ctx = $server.GetContext(); $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $rel -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $rel))
    if ($file.StartsWith($root + '\') -and (Test-Path -LiteralPath $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $mime[[IO.Path]::GetExtension($file).ToLower()]
      $res.ContentType = $(if ($type) { $type } else { 'application/octet-stream' })
      $res.Headers['Cache-Control'] = 'no-cache'
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $res.StatusCode = 404 }
  } catch { } finally { try { $res.Close() } catch { } }
}
