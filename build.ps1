# ============================================================
# TI3062-05 · Build del sistema de gestión
# Ensambla CSS, JS y JSON en un único index.html autónomo.
# Uso:  powershell -ExecutionPolicy Bypass -File .\build.ps1
# ============================================================

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $root "src"
$dataDir = Join-Path $root "data"

function Read-Utf8([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) { throw "No se encontró: $path" }
  return [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
}

Write-Host "Leyendo fuentes..." -ForegroundColor Cyan
$template = Read-Utf8 (Join-Path $src "index.template.html")
$styles = Read-Utf8 (Join-Path $src "styles.css")
$seedJson = Read-Utf8 (Join-Path $dataDir "proyecto-05.json")

$appParts = @("app.part1.js", "app.part2.js", "app.part3.js", "app.part4.js")
$app = ($appParts | ForEach-Object {
  $path = Join-Path $src $_
  Write-Host "  + $_" -ForegroundColor DarkGray
  Read-Utf8 $path
}) -join "`n`n"

# Validar JSON
try {
  $null = $seedJson | ConvertFrom-Json
  Write-Host "JSON válido." -ForegroundColor Green
} catch {
  throw "El JSON de datos no es válido: $($_.Exception.Message)"
}

# Evitar cierre prematuro de la etiqueta script dentro del JSON
$seedSafe = $seedJson -replace '</', '<\/'

$html = $template
$html = $html.Replace("/*__STYLES__*/", $styles)
$html = $html.Replace("/*__SEED__*/", $seedSafe)
$html = $html.Replace("/*__APP__*/", $app)

$out = Join-Path $root "index.html"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($out, $html, $utf8NoBom)

$sizeKb = [Math]::Round((Get-Item -LiteralPath $out).Length / 1KB, 1)
Write-Host "Generado: $out ($sizeKb KB)" -ForegroundColor Green

# Verificaciones rápidas de integridad
$checks = @{
  "CSS embebido"        = ($html -notmatch "/\*__STYLES__\*/")
  "JS embebido"         = ($html -notmatch "/\*__APP__\*/")
  "Seed embebido"       = ($html -notmatch "/\*__SEED__\*/")
  "Chart.js por CDN"    = ($html -match "chart\.umd\.min\.js")
  "jsPDF por CDN"       = ($html -match "jspdf\.umd\.min\.js")
  "autoTable por CDN"   = ($html -match "jspdf\.plugin\.autotable")
}
$checks.GetEnumerator() | ForEach-Object {
  $mark = if ($_.Value) { "OK " } else { "!! " }
  $color = if ($_.Value) { "Green" } else { "Red" }
  Write-Host ("  {0}{1}" -f $mark, $_.Key) -ForegroundColor $color
}
if ($checks.Values -contains $false) { exit 1 }
Write-Host "Build completado." -ForegroundColor Green
