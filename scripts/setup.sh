#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

echo ""
echo "========================================"
echo "  lofi-dashboard Setup"
echo "========================================"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "  [ERROR] Node.js is not installed."
    echo "  Download it from https://nodejs.org"
    echo ""
    exit 1
fi

NODE_MAJOR=$(node -v | cut -d. -f1 | tr -d 'v')
if [ "$NODE_MAJOR" -lt 18 ]; then
    echo "  [ERROR] Node.js 18+ required. Current: $(node -v)"
    echo ""
    exit 1
fi

echo "  [1/3] Installing dependencies..."
echo ""
npm install
echo ""
echo "  [OK] Dependencies installed."

# Copy .env if missing
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo ""
    echo "  [2/3] Created .env from .env.example"

    # Try to open in editor
    if [ -n "$EDITOR" ]; then
        echo "        Opening .env in $EDITOR — add your GEMINI_API_KEY and save."
        echo ""
        $EDITOR .env
    elif command -v nano &> /dev/null; then
        echo "        Opening .env in nano — add your GEMINI_API_KEY and save."
        echo "        Press Ctrl+X to save and exit."
        echo ""
        nano .env
    elif command -v vi &> /dev/null; then
        echo "        Opening .env in vi — add your GEMINI_API_KEY and save."
        echo "        Type :wq to save and exit."
        echo ""
        vi .env
    else
        echo ""
        echo "        Please edit .env and add your GEMINI_API_KEY:"
        echo "          nano .env"
        echo ""
    fi
else
    echo ""
    echo "  [2/3] .env already exists, skipping."
fi

echo ""
echo "  [3/3] Setup complete!"
echo ""
echo "========================================"
echo "  Next steps:"
echo "========================================"
echo ""
echo "    Start the dashboard:  ./scripts/start.sh"
echo "    Or:                   npm run lofi"
echo ""
echo "    Spotify setup:        ./scripts/spotify-setup.sh"
echo ""
echo "========================================"
echo ""
