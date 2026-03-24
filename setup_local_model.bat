@echo off
setlocal enabledelayedexpansion

REM ========================================
REM Qwen 3.5 Local Model Setup for Windows
REM ========================================

echo.
echo ===================================
echo Qwen 3.5 Local Model Setup
echo ===================================
echo.

REM Check if Ollama is installed
echo [1/5] Checking Ollama installation...
where ollama >nul 2>nul
if errorlevel 1 (
    echo Ollama not found. Installing...
    echo.
    echo Please download and install Ollama from: https://ollama.ai
    echo After installation, run this script again.
    echo.
    pause
    exit /b 1
) else (
    echo Ollama found ✓
    for /f "tokens=*" %%A in ('ollama --version') do (
        echo %%A
    )
)

echo.
echo [2/5] Pulling Qwen 3.5 0.5B model...
echo This may take 5-10 minutes on first run...
echo.
call ollama pull qwen2.5:0.5b
if errorlevel 1 (
    echo Failed to pull model.
    echo Make sure Ollama is properly installed.
    pause
    exit /b 1
)

echo.
echo [3/5] Creating environment configuration...
cd /d "%~dp0client"
if not exist ".env.local" (
    (
        echo # Local Model Configuration
        echo LOCAL_MODEL_SERVER=http://localhost:11434
        echo LOCAL_MODEL_NAME=qwen2.5:0.5b
        echo.
        echo # Application Configuration
        echo NEXT_PUBLIC_API_URL=http://localhost:3000
    ) > .env.local
    echo Environment file created: .env.local ✓
) else (
    echo Environment file already exists: .env.local
    echo Please verify LOCAL_MODEL_SERVER and LOCAL_MODEL_NAME are set.
)

echo.
echo [4/5] Installing Node.js dependencies...
call npm install
if errorlevel 1 (
    echo Failed to install dependencies.
    echo Make sure Node.js is installed: https://nodejs.org
    pause
    exit /b 1
)

echo.
echo [5/5] Setup complete! ✓
echo.
echo ===================================
echo Next Steps:
echo ===================================
echo.
echo 1. Start the Model Server (Terminal 1):
echo    $ ollama serve
echo.
echo 2. Start Next.js Development Server (Terminal 2):
echo    $ cd client
echo    $ npm run dev
echo.
echo 3. Open browser:
echo    http://localhost:3000
echo.
echo ===================================
echo.
pause
