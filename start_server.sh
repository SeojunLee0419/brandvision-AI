#!/bin/bash
# Start the BrandVision AI backend API server

cd "$(dirname "$0")/backend"

echo "🚀 Starting BrandVision AI Backend Server..."
echo "📍 Server will run on http://localhost:5000"
echo "📊 Frontend should be running on http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python3 server.py
