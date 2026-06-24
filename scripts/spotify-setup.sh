#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

echo ""
echo "========================================"
echo "  Spotify OAuth Setup"
echo "========================================"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "  [ERROR] Node.js is not installed."
    echo "  Download it from https://nodejs.org"
    echo ""
    exit 1
fi

# Auto-install deps if missing
if [ ! -d "node_modules" ]; then
    echo "  Dependencies not found. Installing..."
    echo ""
    npm install
fi

# Check .env exists
if [ ! -f ".env" ]; then
    echo "  [ERROR] .env not found."
    echo "  Run ./scripts/setup.sh first."
    echo ""
    exit 1
fi

# Check Spotify credentials in .env
if ! grep -q "^SPOTIFY_CLIENT_ID=.\+" .env; then
    echo "  [ERROR] SPOTIFY_CLIENT_ID not set in .env"
    echo ""
    echo "  1. Go to https://developer.spotify.com/dashboard"
    echo "  2. Create an app"
    echo "  3. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env"
    echo ""
    exit 1
fi

echo "  Starting Spotify OAuth flow..."
echo "  Your browser will open for login."
echo ""

# Run Spotify auth
node scripts/spotify-auth.mjs

echo ""
echo "========================================"
echo "  Done! Add SPOTIFY_REFRESH_TOKEN to .env"
echo "  and set SPOTIFY_ENABLED=true"
echo "========================================"
echo ""
