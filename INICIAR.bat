@echo off
chcp 65001 > nul
title Sistema Web de Asistencia Escolar
cd /d "%~dp0"

echo ===============================================
echo   SISTEMA WEB DE ASISTENCIA ESCOLAR - V3.1
echo ===============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js no esta instalado o no esta en PATH.
  echo Instala Node.js 22.5 o superior y vuelve a intentarlo.
  pause
  exit /b 1
)

if not exist database\asistencia.db (
  echo [1/2] Creando base de datos SQL...
  call npm run db:init
  if errorlevel 1 goto :error
) else (
  echo [1/2] Base de datos encontrada.
)

echo [2/2] Iniciando servidor...
echo.
echo Abre en tu navegador: http://127.0.0.1:3000
echo.
call npm start
goto :eof

:error
echo.
echo [ERROR] No se pudo iniciar el proyecto.
pause
exit /b 1
