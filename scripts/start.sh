#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo ""
    echo "  [ERROR] Node.js is not installed."
    echo "  Download it from https://nodejs.org"
    echo ""
    exit 1
fi

# Auto-install deps if missing
if [ ! -d "node_modules" ]; then
    echo ""
    echo "  Dependencies not found. Installing..."
    echo ""
    npm install
fi

# Auto-copy .env if missing
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        echo ""
        echo "  .env not found. Creating from .env.example..."
        cp .env.example .env
        echo ""
        echo "  Please edit .env and add your GEMINI_API_KEY:"
        echo "    nano .env"
        echo ""
        exit 0
    else
        echo ""
        echo "  [ERROR] .env not found and no .env.example available."
        echo "  Run ./scripts/setup.sh first."
        echo ""
        exit 1
    fi
fi

# Start dashboard
npm run lofi
