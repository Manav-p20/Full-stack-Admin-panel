@echo off
cd /d "%~dp0backend"
if not exist .env (
  echo Please copy .env.example to .env and configure MongoDB and admin credentials first.
  pause
  exit /b 1
)
npm install
npm run dev
