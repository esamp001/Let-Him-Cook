@echo off
rem Builds the frontend and deploys it to the live site on Cloudflare Workers.
rem It deploys the files in this folder as they are now, on any branch.
rem The backend is deployed separately: see section 14.5 of README.md.
rem Usage: deploy-production.bat [--no-pause]

setlocal
cd /d "%~dp0"

echo Deploying the frontend to the live site from this branch:
git branch --show-current
git status --short

call npm run build
if errorlevel 1 (
  echo [FAILED] The build failed, so nothing was deployed.
  set "exitCode=1"
  goto finish
)

call npx --yes wrangler@4 deploy
if errorlevel 1 (
  echo [FAILED] The deploy failed. Read the message above.
  set "exitCode=1"
  goto finish
)

echo [OK] The frontend is live.
set "exitCode=0"

:finish
if /i not "%~1"=="--no-pause" pause
exit /b %exitCode%
