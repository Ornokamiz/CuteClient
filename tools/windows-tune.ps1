# Optional Windows tuning for CuteClient.
# Dry-run by default. Use -Apply to change the current user's settings.
#
#   powershell -ExecutionPolicy Bypass -File tools/windows-tune.ps1
#   powershell -ExecutionPolicy Bypass -File tools/windows-tune.ps1 -Apply
#
# - GPU preference is written to HKCU (high performance for the bundled Java).
# - Power plan is switched to High Performance when available.
# - Re-run with -Revert to remove the GPU preference.

param(
    [switch]$Apply,
    [switch]$Revert,
    [string]$JavaPath
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot

if (-not $JavaPath) {
    $jdkRoot = Join-Path $repo "cache\jdk"
    if (Test-Path $jdkRoot) {
        $jdk = Get-ChildItem $jdkRoot -Directory |
            Where-Object { Test-Path (Join-Path $_.FullName "bin\java.exe") } |
            Sort-Object Name -Descending |
            Select-Object -First 1
        if ($jdk) { $JavaPath = Join-Path $jdk.FullName "bin\java.exe" }
    }
}
if (-not $JavaPath -or -not (Test-Path $JavaPath)) {
    throw "Java nao encontrado. Passe -JavaPath 'C:\...\bin\java.exe'."
}

$javaExes = @($JavaPath)
$javaw = Join-Path (Split-Path -Parent $JavaPath) "javaw.exe"
if (Test-Path $javaw) { $javaExes += $javaw }

$gpuKey = "HKCU:\Software\Microsoft\DirectX\UserGpuPreferences"
$highPerformanceGuid = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c"

Write-Host "CuteClient Windows tuning"
Write-Host "Java: $JavaPath"
Write-Host ""

if ($Revert) {
    if (Test-Path $gpuKey) {
        foreach ($exe in $javaExes) {
            Remove-ItemProperty -Path $gpuKey -Name $exe -ErrorAction SilentlyContinue
            Write-Host "[revert] GPU preference removida: $exe"
        }
    }
    Write-Host "[revert] Pronto. O plano de energia nao foi alterado."
    exit 0
}

Write-Host "[plan] Plano de energia: High Performance (GUID $highPerformanceGuid)"
foreach ($exe in $javaExes) {
    Write-Host "[gpu]  $exe -> GpuPreference=2 (high performance)"
}

if (-not $Apply) {
    Write-Host ""
    Write-Host "Dry-run. Rode novamente com -Apply para aplicar."
    exit 0
}

try {
    powercfg /setactive $highPerformanceGuid | Out-Null
    Write-Host "[ok] Plano de energia: High Performance"
} catch {
    Write-Warning "Nao foi possivel trocar o plano de energia: $($_.Exception.Message)"
}

New-Item -Path $gpuKey -Force | Out-Null
foreach ($exe in $javaExes) {
    Set-ItemProperty -Path $gpuKey -Name $exe -Value "GpuPreference=2;"
    Write-Host "[ok] Preferencia de GPU: $exe"
}

Write-Host ""
Write-Host "Pronto. Feche e abra o CuteClient para o Windows usar a GPU dedicada."
