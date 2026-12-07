# Servidor HTTP estático mínimo para probar el sistema en local.
# Uso: powershell -ExecutionPolicy Bypass -File .\serve.ps1 [-Port 8085]
param(
  [int]$Port = 8085,
  [string]$Root = $PSScriptRoot
)

$ErrorActionPreference = "Stop"
$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "Sirviendo $Root en $prefix"

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".ico"  = "image/x-icon"
  ".pdf"  = "application/pdf"
  ".md"   = "text/markdown; charset=utf-8"
  ".txt"  = "text/plain; charset=utf-8"
}

while ($listener.IsListening) {
  try {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    $relative = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart("/")
    if ([string]::IsNullOrWhiteSpace($relative)) { $relative = "index.html" }
    $path = Join-Path $Root $relative
    if (Test-Path -LiteralPath $path -PathType Container) {
      $path = Join-Path $path "index.html"
    }
    if (Test-Path -LiteralPath $path -PathType Leaf) {
      $ext = [System.IO.Path]::GetExtension($path).ToLowerInvariant()
      $type = $mime[$ext]; if (-not $type) { $type = "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($path)
      $response.ContentType = $type
      $response.ContentLength64 = $bytes.Length
      $response.Headers.Add("Cache-Control", "no-store")
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $response.StatusCode = 404
      $msg = [System.Text.Encoding]::UTF8.GetBytes("404 - No encontrado: $relative")
      $response.ContentType = "text/plain; charset=utf-8"
      $response.OutputStream.Write($msg, 0, $msg.Length)
    }
    $response.Close()
  } catch {
    Write-Host "Error en petición: $($_.Exception.Message)" -ForegroundColor Red
    try { $response.StatusCode = 500; $response.Close() } catch { }
  }
}
