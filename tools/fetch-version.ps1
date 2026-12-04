param(
  [string]$Version = "26.3",
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [switch]$NoExtract
)
$ErrorActionPreference = "Stop"
$cache = Join-Path $Root "cache"
$manifestPath = Join-Path $cache "version_manifest_v2.json"
New-Item -ItemType Directory -Force -Path $cache | Out-Null

if (-not (Test-Path $manifestPath)) {
  Write-Host "Baixando version_manifest_v2.json..."
  Invoke-RestMethod "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json" |
    ConvertTo-Json -Depth 10 | Set-Content $manifestPath -Encoding UTF8
}
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$entry = $manifest.versions | Where-Object { $_.id -eq $Version } | Select-Object -First 1
if (-not $entry) { throw "Versao '$Version' nao encontrada no manifest." }

$metaPath = Join-Path $cache "$Version.json"
if (-not (Test-Path $metaPath)) {
  Write-Host "Baixando metadata de $Version..."
  Invoke-RestMethod $entry.url | ConvertTo-Json -Depth 12 | Set-Content $metaPath -Encoding UTF8
}
$meta = Get-Content $metaPath -Raw | ConvertFrom-Json

$jarPath = Join-Path $cache "$Version-client.jar"
if (-not (Test-Path $jarPath)) {
  Write-Host "Baixando client.jar de $Version..."
  & curl.exe -sS -L --fail --retry 3 -o $jarPath $meta.downloads.client.url
}

if ($meta.downloads.client_mappings) {
  $mapPath = Join-Path $cache "$Version-client-mappings.txt"
  if (-not (Test-Path $mapPath)) {
    Write-Host "Baixando mappings de $Version..."
    & curl.exe -sS -L --fail --retry 3 -o $mapPath $meta.downloads.client_mappings.url
  }
}

if (-not $NoExtract) {
  $extract = Join-Path $Root "analysis\$Version\extracted"
  $classes = Join-Path $Root "analysis\$Version\classes-only"
  New-Item -ItemType Directory -Force -Path $extract, $classes | Out-Null
  Write-Host "Extraindo client.jar..."
  & tar -xf $jarPath -C $extract
  Get-ChildItem $extract -Recurse -Filter *.class -File | ForEach-Object {
    $rel = $_.FullName.Substring($extract.Length + 1)
    $target = Join-Path $classes $rel
    $dir = Split-Path -Parent $target
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Copy-Item $_.FullName $target
  }
  $classCount = (Get-ChildItem $classes -Recurse -Filter *.class -File).Count
  Write-Host "OK: $Version -> $extract ($classCount classes)"
} else {
  Write-Host "OK: $Version (sem extracao)"
}

[pscustomobject]@{
  version = $Version
  java = $meta.javaVersion.majorVersion
  clientBytes = $meta.downloads.client.size
  hasMappings = [bool]$meta.downloads.client_mappings
  jar = $jarPath
} | Format-List
