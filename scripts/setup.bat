@echo off
setlocal

cd /d "%~dp0\.."

echo.
echo  ========================================
echo   lofi-dashboard Setup
echo  ========================================
echo.

REM Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js is not installed.
    echo  Download it from https://nodejs.org
    echo.
    pause
    exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -v') do set NODE_MAJOR=%%v
set NODE_MAJOR=%NODE_MAJOR:v=%
if %NODE_MAJOR% lss 18 (
    echo  [ERROR] Node.js 18+ required. Current:
    node -v
    echo.
    pause
    exit /b 1
)

echo  [1/3] Installing dependencies...
echo.
call npm install
if %errorlevel% neq 0 (
    echo.
    echo  [ERROR] npm install failed. Check the errors above.
    pause
    exit /b 1
)
echo.
echo  [OK] Dependencies installed.

REM Copy .env if missing
if not exist ".env" (
    copy .env.example .env >nul
    echo.
    echo  [2/3] Created .env from .env.example
    echo        Opening .env in Notepad...
    echo        Add your GEMINI_API_KEY and save the file.
    echo.
    start notepad .env
    echo  Waiting for you to save .env...
    echo  Press any key when done.
    echo.
    pause >nul
) else (
    echo.
    echo  [2/3] .env already exists, skipping.
)

echo.
echo  [3/3] Setup complete!
echo.
echo  ========================================
echo   Next steps:
echo  ========================================
echo.
echo    Start the dashboard:  scripts\start.bat
echo    Or:                   npm run lofi
echo.
echo    Spotify setup:        scripts\spotify-setup.bat
echo.
echo  ========================================
echo.
pause
