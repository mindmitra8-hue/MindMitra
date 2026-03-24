#!/bin/bash

# ========================================
# Qwen 3.5 Local Model Setup for Linux/macOS
# ========================================

set -e

echo ""
echo "==================================="
echo "Qwen 3.5 Local Model Setup"
echo "==================================="
echo ""

# Check if Ollama is installed
echo "[1/5] Checking Ollama installation..."
if ! command -v ollama &> /dev/null; then
    echo "❌ Ollama not found."
    echo ""
    echo "Please install Ollama from: https://ollama.ai"
    echo ""
    echo "For macOS:"
    echo "  brew install ollama"
    echo ""
    echo "For Linux:"
    echo "  curl https://ollama.ai/install.sh | sh"
    echo ""
    exit 1
else
    echo "✓ Ollama found"
    ollama --version
fi

echo ""
echo "[2/5] Pulling Qwen 3.5 0.5B model..."
echo "This may take 5-10 minutes on first run..."
echo ""
ollama pull qwen2.5:0.5b

echo ""
echo "[3/5] Creating environment configuration..."
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR/client"

if [ ! -f ".env.local" ]; then
    cat > .env.local << EOF
# Local Model Configuration
LOCAL_MODEL_SERVER=http://localhost:11434
LOCAL_MODEL_NAME=qwen2.5:0.5b

# Application Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000
EOF
    echo "✓ Environment file created: .env.local"
else
    echo "Environment file already exists: .env.local"
    echo "Please verify LOCAL_MODEL_SERVER and LOCAL_MODEL_NAME are set."
fi

echo ""
echo "[4/5] Installing Node.js dependencies..."
if ! command -v npm &> /dev/null; then
    echo "❌ npm not found. Please install Node.js from: https://nodejs.org"
    exit 1
fi

npm install

echo ""
echo "[5/5] Setup complete! ✓"
echo ""
echo "==================================="
echo "Next Steps:"
echo "==================================="
echo ""
echo "1. Start the Model Server (Terminal 1):"
echo "   \$ ollama serve"
echo ""
echo "2. Start Next.js Development Server (Terminal 2):"
echo "   \$ cd client"
echo "   \$ npm run dev"
echo ""
echo "3. Open browser:"
echo "   http://localhost:3000"
echo ""
echo "==================================="
echo ""
