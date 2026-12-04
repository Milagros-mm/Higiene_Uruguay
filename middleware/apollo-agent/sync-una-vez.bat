@echo off
cd /d "%~dp0"
echo ======================================================
echo   Higiene Uruguay - Prueba de Sincronizacion Apolo
echo ======================================================
echo.

if not exist node_modules (
  echo Instalando dependencias de produccion...
  call npm install --omit=dev
  if errorlevel 1 (
    echo Error instalando dependencias.
    pause
    exit /b 1
  )
)

if not exist dist\index.js (
  echo Compilando agente TypeScript...
  call npm install
  call npm run build
  if errorlevel 1 (
    echo Error compilando el agente.
    pause
    exit /b 1
  )
)

echo Ejecutando sincronizacion unica (--cli)...
node dist\index.js --cli
echo.
echo Proceso finalizado. Revisa el resultado arriba o en la carpeta logs\.
pause
