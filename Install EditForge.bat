@echo off
title EditForge installer
echo Installing EditForge for After Effects...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\install.ps1"
echo.
pause
