# BrandVision AI

Real-time brand detection and ROI analysis for sports videos using AI-powered computer vision.

## Features

- **Real-time Brand Detection**: Detects Nike logos in video content using YOLOv8
- **YouTube Integration**: Download and analyze YouTube videos directly from the UI
- **File Upload**: Upload local video files (MP4, AVI, MOV, MKV, WebM) for analysis
- **ROI Analysis**: Calculates estimated media value based on brand exposure time
- **Live Dashboard**: Real-time analytics with exposure graphs and metrics
- **Detection Log**: Accumulating detection history with timestamps
- **Video Overlay**: Visual bounding boxes showing detected brands

## Quick Start

### 1. Install Dependencies

```bash
# Frontend
npm install

# Backend
cd backend
pip3 install -r requirements.txt
```

### 2. Start the Application

**Terminal 1: Start Frontend**
```bash
npm run dev
# Frontend runs on http://localhost:5173
```

**Terminal 2: Start Backend API**
```bash
./start_server.sh
# Backend API runs on http://localhost:5000
```

### 3. Analyze Videos

**Option A: Upload Video File (Easiest)**

1. Click the "Upload Video" button in the top right
2. Select a video file (MP4, AVI, MOV, MKV, WebM)
3. Wait for analysis to complete
4. Results will update automatically

**Option B: YouTube URL**

1. Paste a YouTube URL in the search bar
2. Press Enter
3. Video will be downloaded and analyzed
4. Results update when complete

**Option C: Command Line**

```bash
./quick_reanalyze.sh  # Re-analyze default video
# OR
python3 backend/analyze_video.py path/to/video.mp4
# OR
./analyze_youtube.sh "https://www.youtube.com/watch?v=VIDEO_ID"
```

## Project Structure

```
brand-roi-demo/
├── src/                    # React frontend
│   ├── components/
│   │   ├── VideoPlayer.jsx    # Video playback
│   │   ├── Dashboard.jsx      # Analytics dashboard
│   │   └── Overlay.jsx        # Detection overlay
│   └── App.jsx
├── backend/               # Python ML backend
│   ├── analyze_video.py       # Video analysis script
│   ├── download_youtube.py    # YouTube downloader
│   ├── server.py              # Flask API server
│   ├── train_nike_model.py    # Model training
│   └── models/
│       └── nike_logo.pt       # YOLOv8 trained model
├── public/
│   ├── analysis_result.json   # Detection data
│   └── annotated_video.mp4    # Processed video
├── downloads/             # Downloaded YouTube videos
└── quick_reanalyze.sh    # Quick re-analysis script
```

## Features in Detail

### YouTube Video Analysis
The app can now automatically download and analyze YouTube videos:
- Paste any YouTube URL in the search bar
- Automatic download using yt-dlp
- YOLOv8 brand detection with tracking
- Results displayed in real-time dashboard

### Detection Log
The detection log now accumulates messages as the video plays:
- Shows timestamp and video time for each detection
- Displays brand name and confidence score
- Auto-scrolls to show latest detections
- Keeps last 100 entries
- Resets when seeking backward

### Real-time Dashboard
- **Estimated Value**: Calculated media value based on exposure time
- **Total Exposure**: Cumulative brand visibility in seconds
- **Brand Share**: Percentage breakdown by brand
- **Exposure Timeline**: Frame-by-frame intensity graph
- **Detection Log**: Live feed of detected brands

## Model Information

- **Model**: YOLOv8s (Small)
- **Dataset**: Roboflow Brand Identification
- **Training Parameters**:
  - Image size: 1280px (for small object detection)
  - IoU threshold: 0.3 (improved sensitivity)
  - Confidence threshold: 0.01
- **Performance**: ~3000 detections in 87.4s of Nike exposure

## Development

### Re-training the Model
```bash
cd backend
python3 train_nike_model.py
```

### API Endpoints
- `POST /api/analyze-youtube` - Start YouTube video analysis
- `GET /api/status` - Get current analysis status
- `GET /api/health` - Health check

## Technical Stack

**Frontend**
- React 19.2.0
- Vite
- Chart.js for analytics
- Tailwind CSS for styling

**Backend**
- Python 3.12+
- YOLOv8 (Ultralytics)
- OpenCV for video processing
- Flask for API server
- yt-dlp for YouTube downloads

## Requirements

- Node.js 18+
- Python 3.12+
- GPU recommended for model training (optional for inference)

## License

MIT
