@echo off
echo ========================================
echo  YouTube Semantic Search
echo  React UI Startup Script
echo ========================================
echo.

REM Check Node.js
echo Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)
echo OK: Node.js found
echo.

REM Navigate to UI directory
cd /d "%~dp0\Youtube_semantic_searchtube_UI\youtube_semantic_searchtube_UI"

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo Starting React Development Server...
echo ========================================
echo UI will be available at: http://localhost:3000
echo.
echo Make sure the FastAPI backend is running on port 8000
echo Backend: http://localhost:8000
echo.
echo Press Ctrl+C to stop the server
echo.

call npm start

pause
