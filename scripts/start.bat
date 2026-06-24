@echo off
setlocal

cd /d "%~dp0\.."

REM Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo  [ERROR] Node.js is not installed.
    echo  Download it from https://nodejs.org
    echo.
    pause
    exit /b 1
)

REM Auto-install deps if missing
if not exist "node_modules" (
    echo.
    echo  Dependencies not found. Installing...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo  [ERROR] npm install failed. Run scripts\setup.bat instead.
        echo.
        pause
        exit /b 1
    )
)

REM Auto-copy .env if missing
if not exist ".env" (
    if exist ".env.example" (
        echo.
        echo  .env not found. Creating from .env.example...
        copy .env.example .env >nul
        echo.
        echo  Please edit .env and add your GEMINI_API_KEY:
        echo    notepad .env
        echo.
        start notepad .env
        pause
        exit /b 0
    ) else (
        echo.
        echo  [ERROR] .env not found and no .env.example available.
        echo  Run scripts\setup.bat first.
        echo.
        pause
        exit /b 1
    )
)

REM Start dashboard
call npm run lofi
