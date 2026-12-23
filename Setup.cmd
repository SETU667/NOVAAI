@echo off
setlocal
cd /d "%~dp0"
set NEXT_TELEMETRY_DISABLED=1
set OLLAMA_HOST=127.0.0.1:11434
node -e "if(process.versions.node.split('.')[0]!== '24') process.exit(1)" || (echo Install Node.js 24 from https://nodejs.org then reopen Setup.cmd & pause & exit /b 1)
where ollama >nul || (echo Install Ollama from https://ollama.com/download/windows then reopen Setup.cmd & pause & exit /b 1)
node local.mjs setup || goto failed
call npm.cmd ci --include=dev --no-audit --no-fund || goto failed
call npm.cmd run build || goto failed
echo Ready. Next time open Start.cmd directly.
call Start.cmd
exit /b
:failed
echo Setup failed. Check the message above and retry while online.
pause
exit /b 1
