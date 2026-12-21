@echo off
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
echo Starting Shimmy Browser development stack...
bun run dev
pause
