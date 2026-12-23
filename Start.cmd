@echo off
setlocal
cd /d "%~dp0"
set NEXT_TELEMETRY_DISABLED=1
set OLLAMA_HOST=127.0.0.1:11434
if not exist .next\BUILD_ID (echo Run Setup.cmd first. & pause & exit /b 1)
node local.mjs || pause
