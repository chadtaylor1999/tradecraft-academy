@echo off
cd /d "%~dp0"
echo Starting TradeCraft Academy at http://localhost:5173 ...
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:5173"
if exist "dist\index.html" (
  node server/prodServer.mjs
) else (
  npm run dev
)
