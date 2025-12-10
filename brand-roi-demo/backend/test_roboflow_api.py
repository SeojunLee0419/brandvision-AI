#!/usr/bin/env python3
"""
Test Roboflow Hosted API for Nike Logo Detection

This script demonstrates using Roboflow's cloud-hosted inference API
instead of running the model locally.

Cost: ~1 credit per 500 images
"""

import requests
import json
import cv2
import base64
import os

# Configuration from your Roboflow workspace
API_KEY = os.environ.get("ROBOFLOW_API_KEY", "YOUR_API_KEY_HERE")
WORKSPACE = "nike-nncv7"
WORKFLOW_ID = "find-nikes-2"

def encode_image_to_base64(image_path):
    """Convert image to base64 for API request"""
    with open(image_path, 'rb') as f:
        image_bytes = f.read()
    return base64.b64encode(image_bytes).decode('utf-8')

def test_roboflow_api(image_path):
    """
    Test Roboflow hosted API with a single image

    Args:
        image_path: Path to the image file to analyze
    """
    print(f"🔍 Testing Roboflow API with: {image_path}")

    # Roboflow Serverless API endpoint
    url = f"https://serverless.roboflow.com/{WORKSPACE}/workflows/{WORKFLOW_ID}"

    # Prepare request
    payload = {
        "api_key": API_KEY,
        "inputs": {
            "image": {
                "type": "url",
                "value": image_path  # Can also use base64 or URL
            }
        }
    }

    # Make API call
    print("📡 Calling Roboflow API...")
    response = requests.post(
        url,
        headers={'Content-Type': 'application/json'},
        data=json.dumps(payload)
    )

    if response.status_code == 200:
        result = response.json()
        print("✅ Success!")
        print(f"\nResponse: {json.dumps(result, indent=2)}")
        return result
    else:
        print(f"❌ Error: {response.status_code}")
        print(f"Response: {response.text}")
        return None

def extract_frame_from_video(video_path, frame_number=100):
    """Extract a single frame from video for testing"""
    cap = cv2.VideoCapture(video_path)
    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_number)
    success, frame = cap.read()
    cap.release()

    if success:
        output_path = "/tmp/test_frame.jpg"
        cv2.imwrite(output_path, frame)
        print(f"📸 Extracted frame {frame_number} to {output_path}")
        return output_path
    else:
        print("❌ Failed to extract frame")
        return None

def main():
    print("=" * 60)
    print("🎯 Roboflow Hosted API Test")
    print("=" * 60)

    # Check API key
    if API_KEY == "YOUR_API_KEY_HERE":
        print("❌ ERROR: Please set ROBOFLOW_API_KEY environment variable")
        print("   export ROBOFLOW_API_KEY='your_key_here'")
        return

    # Option 1: Test with extracted frame from video
    video_path = "../nike_commercial.mp4"
    if os.path.exists(video_path):
        print(f"\n1️⃣ Extracting test frame from video...")
        test_image = extract_frame_from_video(video_path, frame_number=500)

        if test_image:
            print(f"\n2️⃣ Testing API with extracted frame...")
            result = test_roboflow_api(test_image)
    else:
        print(f"⚠️ Video not found: {video_path}")
        print("Please provide an image path to test.")

    print("\n" + "=" * 60)
    print("💡 Notes:")
    print("- Roboflow API costs ~$1 per 500 images")
    print("- Good for production/serverless deployments")
    print("- Local model (current approach) is free but requires GPU")
    print("=" * 60)

if __name__ == "__main__":
    main()
