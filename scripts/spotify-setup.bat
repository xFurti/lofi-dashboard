@echo off
setlocal

cd /d "%~dp0\.."

echo.
echo  ========================================
echo   Spotify OAuth Setup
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

REM Auto-install deps if missing
if not exist "node_modules" (
    echo  Dependencies not found. Installing...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo  [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

REM Check .env exists
if not exist ".env" (
    echo  [ERROR] .env not found.
    echo  Run scripts\setup.bat first.
    echo.
    pause
    exit /b 1
)

REM Check Spotify credentials in .env
findstr /C:"SPOTIFY_CLIENT_ID=" .env | findstr /V /C:"SPOTIFY_CLIENT_ID=$" >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] SPOTIFY_CLIENT_ID not set in .env
    echo.
    echo  1. Go to https://developer.spotify.com/dashboard
    echo  2. Create an app
    echo  3. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env
    echo.
    pause
    exit /b 1
)

echo  Starting Spotify OAuth flow...
echo  Your browser will open for login.
echo.

REM Run Spotify auth
node scripts/spotify-auth.mjs

echo.
echo  ========================================
echo  Done! Add SPOTIFY_REFRESH_TOKEN to .env
echo  and set SPOTIFY_ENABLED=true
echo  ========================================
echo.
pause
