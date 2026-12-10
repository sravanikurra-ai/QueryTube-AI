#!/bin/bash
# YouTube Semantic Search - Linux/Mac Startup Script

echo "========================================"
echo " YOUTUBE SEMANTIC SEARCH - API SERVER"
echo "========================================"
echo ""

# Navigate to API directory
cd "c:\Users\Admin\Desktop\Youtube_semantic_searchtube\Task-7(API creation)"

echo "[STEP 1] Installing dependencies..."
echo ""
pip install -q fastapi uvicorn chromadb pydantic requests python-multipart numpy pandas

if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install dependencies"
    exit 1
fi
echo "✓ Dependencies installed"
echo ""

echo "[STEP 2] Starting API Server..."
echo ""
echo "========================================"
echo "API STARTUP OUTPUT:"
echo "========================================"
echo ""

python main.py
