param(
  [string]$Version = "26.3",
  [string]$Only = "",
  [string]$MaxHeap = "6g",
  [string]$Root = (Split-Path -Parent $PSScriptRoot)
)
$ErrorActionPreference = "Stop"
$classes = Join-Path $Root "analysis\$Version\classes-only"
if (-not (Test-Path $classes)) { throw "Rode fetch-version.ps1 primeiro: $classes nao existe." }

$jdk = Get-ChildItem (Join-Path $Root "cache\jdk") -Directory -ErrorAction SilentlyContinue |
  Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw "JDK portatil nao encontrado em cache\jdk." }
$java = Join-Path $jdk.FullName "bin\java.exe"

$vine = Get-ChildItem (Join-Path $Root "tools\vineflower") -Filter "vineflower-*.jar" -ErrorAction SilentlyContinue |
  Sort-Object Name -Descending | Select-Object -First 1
if (-not $vine) { throw "Vineflower nao encontrado em tools\vineflower." }

$out = Join-Path $Root "analysis\$Version\src"
New-Item -ItemType Directory -Force -Path $out | Out-Null

$args = @("-Xmx$MaxHeap", "-jar", $vine.FullName)
if ($Only) { $args += "--only=$Only" }
$args += @($classes, $out)

Write-Host "Decompilando $Version com $($vine.Name) (heap $MaxHeap)..."
& $java @args
if ($LASTEXITCODE -ne 0) { throw "Vineflower falhou com exit $LASTEXITCODE." }
$count = (Get-ChildItem $out -Recurse -Filter *.java -File -ErrorAction SilentlyContinue).Count
Write-Host "OK: $count arquivos Java em $out"
