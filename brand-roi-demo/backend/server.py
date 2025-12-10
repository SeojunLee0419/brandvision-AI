#!/usr/bin/env python3
"""
Simple API server for YouTube video download and analysis
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os
import subprocess
import threading

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "../uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Configure upload settings
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024  # 500MB max file size

ALLOWED_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv'}

# Track current analysis status
analysis_status = {
    "is_analyzing": False,
    "progress": "",
    "error": None
}


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def run_video_analysis(video_path):
    """Run video analysis in background"""
    global analysis_status

    analysis_status["is_analyzing"] = True
    analysis_status["progress"] = "Analyzing video..."
    analysis_status["error"] = None

    try:
        # Run analyze_video.py
        analyze_script = os.path.join(BASE_DIR, "analyze_video.py")

        process = subprocess.Popen(
            ['python3', analyze_script, video_path],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )

        stdout, stderr = process.communicate()

        if process.returncode == 0:
            analysis_status["progress"] = "Complete!"
            analysis_status["is_analyzing"] = False
        else:
            analysis_status["error"] = stderr or "Unknown error"
            analysis_status["is_analyzing"] = False

    except Exception as e:
        analysis_status["error"] = str(e)
        analysis_status["is_analyzing"] = False


def run_youtube_analysis(url):
    """Run YouTube download and analysis in background"""
    global analysis_status

    analysis_status["is_analyzing"] = True
    analysis_status["progress"] = "Starting download..."
    analysis_status["error"] = None

    try:
        # Run download_youtube.py
        script_path = os.path.join(BASE_DIR, "download_youtube.py")

        analysis_status["progress"] = "Downloading video..."
        process = subprocess.Popen(
            ['python3', script_path, url],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )

        stdout, stderr = process.communicate()

        if process.returncode == 0:
            analysis_status["progress"] = "Complete!"
            analysis_status["is_analyzing"] = False
        else:
            analysis_status["error"] = stderr or "Unknown error"
            analysis_status["is_analyzing"] = False

    except Exception as e:
        analysis_status["error"] = str(e)
        analysis_status["is_analyzing"] = False


@app.route('/api/analyze-youtube', methods=['POST'])
def analyze_youtube():
    """Endpoint to start YouTube video analysis"""
    data = request.json
    url = data.get('url')

    if not url:
        return jsonify({"error": "URL is required"}), 400

    if analysis_status["is_analyzing"]:
        return jsonify({"error": "Analysis already in progress"}), 409

    # Start analysis in background thread
    thread = threading.Thread(target=run_youtube_analysis, args=(url,))
    thread.start()

    return jsonify({
        "message": "Analysis started",
        "status": "processing"
    })


@app.route('/api/upload-video', methods=['POST'])
def upload_video():
    """Endpoint to upload and analyze a video file"""
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400

    if not allowed_file(file.filename):
        return jsonify({
            "error": f"File type not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
        }), 400

    if analysis_status["is_analyzing"]:
        return jsonify({"error": "Analysis already in progress"}), 409

    try:
        # Save uploaded file
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        # Start analysis in background thread
        thread = threading.Thread(target=run_video_analysis, args=(filepath,))
        thread.start()

        return jsonify({
            "message": "Upload successful, analysis started",
            "status": "processing",
            "filename": filename
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/status', methods=['GET'])
def get_status():
    """Get current analysis status"""
    return jsonify(analysis_status)


@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({"status": "ok"})


if __name__ == '__main__':
    print("🚀 Starting BrandVision API Server...")
    print("📍 Server running on http://localhost:5001")
    print("🌐 CORS enabled for React frontend")
    print("")
    app.run(debug=True, port=5001, host='0.0.0.0')
