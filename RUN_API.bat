@echo off
setlocal

set "API_DIR=%~dp0Task-7(API creation)"
set "PYTHON=%~dp0.venv\Scripts\python.exe"
if not exist "%PYTHON%" set "PYTHON=python"
set "PYTHONUTF8=1"

if not exist "%API_DIR%\main.py" (
    echo ERROR: API project was not found at "%API_DIR%"
    pause
    exit /b 1
)

cd /d "%API_DIR%"
if errorlevel 1 (
    echo ERROR: Could not open the API project directory
    pause
    exit /b 1
)

"%PYTHON%" -c "import fastapi, chromadb, uvicorn" >nul 2>&1
if errorlevel 1 (
    echo ERROR: API dependencies are missing.
    echo Install them with: "%PYTHON%" -m pip install -r requirements.txt
    pause
    exit /b 1
)

echo YouTube Semantic Search API: http://127.0.0.1:8000
echo API documentation: http://127.0.0.1:8000/docs
"%PYTHON%" -m uvicorn main:app --host 127.0.0.1 --port 8000
