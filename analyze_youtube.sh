#!/bin/bash
# Analyze YouTube video for brand detection
# Usage: ./analyze_youtube.sh <youtube_url>

if [ -z "$1" ]; then
    echo "❌ Error: YouTube URL required"
    echo ""
    echo "Usage: ./analyze_youtube.sh <youtube_url>"
    echo ""
    echo "Example:"
    echo "  ./analyze_youtube.sh 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'"
    exit 1
fi

cd "$(dirname "$0")/backend"

echo "🎬 Starting YouTube video analysis..."
echo "URL: $1"
echo ""

python3 download_youtube.py "$1"

echo ""
echo "✅ Done! Refresh your browser to see results."
