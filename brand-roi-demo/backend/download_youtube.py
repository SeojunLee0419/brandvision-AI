#!/usr/bin/env python3
"""
YouTube Video Downloader for Brand Detection

Downloads YouTube videos and automatically analyzes them for brand logos.
Requires: yt-dlp (pip install yt-dlp)
"""

import os
import sys
import subprocess
import json
from pathlib import Path

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOAD_DIR = os.path.join(BASE_DIR, "../downloads")
os.makedirs(DOWNLOAD_DIR, exist_ok=True)


def check_ytdlp():
    """Check if yt-dlp is installed"""
    try:
        result = subprocess.run(['yt-dlp', '--version'],
                              capture_output=True, text=True)
        print(f"✓ yt-dlp version: {result.stdout.strip()}")
        return True
    except FileNotFoundError:
        print("❌ yt-dlp not found!")
        print("   Install with: pip install yt-dlp")
        return False


def download_video(url, output_path=None):
    """
    Download YouTube video using yt-dlp

    Args:
        url: YouTube URL
        output_path: Optional custom output path

    Returns:
        Path to downloaded video file
    """
    if not check_ytdlp():
        return None

    print(f"\n📥 Downloading video from: {url}")

    # Generate output filename
    if output_path is None:
        output_template = os.path.join(DOWNLOAD_DIR, "%(title)s.%(ext)s")
    else:
        output_template = output_path

    # yt-dlp command
    # -f best: Download best quality
    # --merge-output-format mp4: Ensure MP4 output
    cmd = [
        'yt-dlp',
        '-f', 'best[ext=mp4]/best',  # Prefer MP4
        '--merge-output-format', 'mp4',
        '-o', output_template,
        '--no-playlist',  # Only download single video
        '--print', 'after_move:filepath',  # Print final file path
        url
    ]

    try:
        print("⏳ Downloading...")
        result = subprocess.run(cmd, capture_output=True, text=True, check=True)

        # Extract the output file path from yt-dlp output
        output_lines = result.stdout.strip().split('\n')
        downloaded_file = output_lines[-1]  # Last line contains filepath

        if os.path.exists(downloaded_file):
            print(f"✅ Downloaded: {downloaded_file}")
            return downloaded_file
        else:
            print(f"❌ File not found: {downloaded_file}")
            return None

    except subprocess.CalledProcessError as e:
        print(f"❌ Download failed: {e.stderr}")
        return None


def analyze_downloaded_video(video_path):
    """
    Automatically analyze downloaded video

    Args:
        video_path: Path to downloaded video
    """
    print(f"\n🔍 Analyzing video: {video_path}")

    # Import and run analyze_video
    analyze_script = os.path.join(BASE_DIR, "analyze_video.py")

    try:
        result = subprocess.run(
            ['python3', analyze_script, video_path],
            capture_output=True,
            text=True,
            check=True
        )
        print(result.stdout)
        print("\n✅ Analysis complete!")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Analysis failed: {e.stderr}")
        return False


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 download_youtube.py <youtube_url>")
        print("\nExample:")
        print("  python3 download_youtube.py 'https://www.youtube.com/watch?v=...'")
        sys.exit(1)

    url = sys.argv[1]

    print("=" * 70)
    print("🎬 YouTube Video Downloader & Analyzer")
    print("=" * 70)

    # Download video
    video_path = download_video(url)

    if video_path:
        # Analyze video
        analyze_downloaded_video(video_path)

        print("\n" + "=" * 70)
        print("✅ Complete!")
        print(f"📁 Video saved: {video_path}")
        print("🌐 Refresh your browser to view results")
        print("=" * 70)
    else:
        print("\n❌ Failed to download video")
        sys.exit(1)


if __name__ == "__main__":
    main()
