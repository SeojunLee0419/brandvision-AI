#!/bin/bash
# Start the BrandVision AI backend API server

cd "$(dirname "$0")/backend"

echo "🚀 Starting BrandVision AI Backend Server..."
echo "📍 Server will run on http://localhost:5001"
echo "📊 Frontend should be running on http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

if [ -d "venv" ]; then
    source venv/bin/activate
fi

python3 server.py
