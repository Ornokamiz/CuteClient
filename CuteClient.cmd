@echo off
setlocal
title CuteClient
cd /d "%~dp0"
if exist "CuteClient.exe" (
  start "" "CuteClient.exe"
  exit /b 0
)
cd /d "%~dp0launcher"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Instalando dependencias do CuteClient...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo Falha ao instalar. Instale o Node.js 24+ e tente novamente.
    pause
    exit /b 1
  )
)
start "" "node_modules\electron\dist\electron.exe" .