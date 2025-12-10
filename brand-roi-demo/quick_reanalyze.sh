#!/bin/bash
# Quick re-analysis script with improved detection settings

cd "$(dirname "$0")/backend"

echo "🔍 Re-analyzing video with improved small object detection..."
echo "   - Using imgsz=1280 (2x resolution)"
echo "   - Using iou=0.3 (lower threshold)"
echo ""

python3 analyze_video.py ../nike_commercial.mp4

echo ""
echo "✅ Done! Refresh your browser to see updated results."
