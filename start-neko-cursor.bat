@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   NekoCursor 貓咪游標夥伴 — 啟動中...
echo ==========================================
if not exist "node_modules" (
  echo 首次執行，正在安裝套件，請稍候...
  call npm install
)
call npm start
