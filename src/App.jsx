import React, { useState, useRef, useEffect } from 'react';
import VideoPlayer from './components/VideoPlayer';
import Dashboard from './components/Dashboard';
import Overlay from './components/Overlay';
import { MOCK_ANALYSIS } from './data/mockAnalysis';
import { Search, Upload } from 'lucide-react';

function App() {
  const [inputUrl, setInputUrl] = useState('');
  const [currentVideoId, setCurrentVideoId] = useState('eGUor824a74'); // Nike Football Commercial Short
  const [currentTime, setCurrentTime] = useState(0);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [realAnalysisData, setRealAnalysisData] = useState({}); // Store fetched data
  const [minConfidence, setMinConfidence] = useState(0.2); // Default 20%
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');

  const playerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Fetch real analysis data on mount (from public folder)
  useEffect(() => {
    // Add cache-busting timestamp to force fresh data
    const timestamp = new Date().getTime();
    fetch(`/analysis_result.json?t=${timestamp}`, {
      cache: 'no-cache',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    })
      .then(res => res.json())
      .then(data => {
        console.log("✅ Loaded Analysis Data:", Object.keys(data).length, "frames of data");
        setRealAnalysisData(data);
      })
      .catch(err => {
        console.warn("⚠️ Could not load real analysis data, using fallback.", err);
      });
  }, []); // Run on mount

  const handleVideoReady = () => {
    setIsVideoReady(true);
  };

  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const handleSeek = (time) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time);
    }
  };

  const handleUrlSubmit = async (e) => {
    e.preventDefault();
    if (!inputUrl) return;

    // Check if it's a YouTube URL
    const isYouTubeUrl = inputUrl.includes('youtube.com') || inputUrl.includes('youtu.be');

    if (isYouTubeUrl) {
      // Trigger download and analysis
      setIsAnalyzing(true);
      setAnalysisProgress('Starting download...');

      try {
        const response = await fetch('http://localhost:5001/api/analyze-youtube', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: inputUrl })
        });

        if (response.ok) {
          // Poll for status updates
          const checkStatus = setInterval(async () => {
            const statusRes = await fetch('http://localhost:5001/api/status');
            const status = await statusRes.json();

            setAnalysisProgress(status.progress);

            if (!status.is_analyzing) {
              clearInterval(checkStatus);
              setIsAnalyzing(false);

              if (status.error) {
                alert(`Error: ${status.error}`);
              } else {
                // Reload analysis data
                const timestamp = new Date().getTime();
                const dataRes = await fetch(`/analysis_result.json?t=${timestamp}`, {
                  cache: 'no-cache'
                });
                const data = await dataRes.json();
                setRealAnalysisData(data);
                alert('Analysis complete! Results updated.');
              }
            }
          }, 2000); // Check every 2 seconds
        } else {
          const error = await response.json();
          alert(`Error: ${error.error}`);
          setIsAnalyzing(false);
        }
      } catch (error) {
        console.error('Failed to start analysis:', error);
        alert('Failed to connect to backend server. Make sure it\'s running on port 5001.');
        setIsAnalyzing(false);
      }
    } else {
      // Simple extract ID for demo (supports standard youtube URLs)
      let videoId = inputUrl;
      try {
        const urlObj = new URL(inputUrl);
        if (urlObj.hostname.includes('youtube.com')) {
          videoId = urlObj.searchParams.get('v');
        } else if (urlObj.hostname.includes('youtu.be')) {
          videoId = urlObj.pathname.slice(1);
        }
      } catch (e) {
        // Assume direct ID if not URL
      }

      if (videoId) {
        setCurrentVideoId(videoId);
        console.log("Analyze requested for:", videoId);
      }
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check file type
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime', 'video/x-matroska', 'video/webm'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid video file (MP4, AVI, MOV, MKV, WebM)');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress('Uploading...');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:5001/api/upload-video', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        setAnalysisProgress('Processing...');

        // Poll for status updates
        const checkStatus = setInterval(async () => {
          const statusRes = await fetch('http://localhost:5001/api/status');
          const status = await statusRes.json();

          setAnalysisProgress(status.progress);

          if (!status.is_analyzing) {
            clearInterval(checkStatus);
            setIsAnalyzing(false);

            if (status.error) {
              alert(`Error: ${status.error}`);
            } else {
              // Reload analysis data
              const timestamp = new Date().getTime();
              const dataRes = await fetch(`/analysis_result.json?t=${timestamp}`, {
                cache: 'no-cache'
              });
              const data = await dataRes.json();
              setRealAnalysisData(data);
              alert('Analysis complete! Results updated.');
            }
          }
        }, 2000); // Check every 2 seconds
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
        setIsAnalyzing(false);
      }
    } catch (error) {
      console.error('Failed to upload:', error);
      alert('Failed to connect to backend server. Make sure it\'s running on port 5001.');
      setIsAnalyzing(false);
    }

    // Reset file input
    event.target.value = '';
  };

  // Dynamic getDetections using fetched data (Frame-based for smoothness)
  const getDetections = (time) => {
    // Use real data if available (Keyed by FRAME index)
    if (realAnalysisData && Object.keys(realAnalysisData).length > 0) {
      const fps = 25; // Known FPS of the processed video
      const frameIndex = Math.floor(time * fps);
      // Try exact frame, or fallback to previous frame if dropped
      return realAnalysisData[frameIndex] || realAnalysisData[frameIndex - 1] || [];
    }

    // Fallback to MOCK (Keyed by SECOND)
    const seconds = Math.floor(time);
    return MOCK_ANALYSIS[seconds] || [];
  };

  // Compute stats based on REAL data if available
  const activeData = Object.keys(realAnalysisData).length > 0 ? realAnalysisData : MOCK_ANALYSIS;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 flex items-center px-6 bg-slate-900/80 backdrop-blur sticky top-0 z-50 justify-between gap-4">
        <div className="flex items-center gap-3 min-w-fit">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            BrandVision AI
          </h1>
        </div>

        <form onSubmit={handleUrlSubmit} className="flex-1 max-w-2xl hidden md:block relative group">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors">
            <Search size={16} />
          </div>
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="Paste YouTube URL to download and analyze..."
            disabled={isAnalyzing}
            className="w-full bg-slate-900 border border-slate-700 rounded-full pl-10 pr-5 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {isAnalyzing && (
            <div className="absolute inset-y-0 right-3 flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
              <span className="text-xs text-blue-400">{analysisProgress}</span>
            </div>
          )}
        </form>

        <div className="flex items-center gap-3">
          <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-medium border border-blue-500/20 hidden sm:block">
            BETA
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzing}
            className="bg-green-600 hover:bg-green-500 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-green-500/20 whitespace-nowrap flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload size={16} />
            Upload Video
          </button>
          <button className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-blue-500/20 whitespace-nowrap">
            Download Report
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 h-[calc(100vh-64px)] overflow-hidden">
        <div className="grid grid-cols-12 gap-6 h-full">

          {/* Left Column: Video Player (8 cols) */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 h-full">
            {/* Video Container with fixed 16:9 Aspect Ratio */}
            <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl ring-1 ring-slate-800">
              <VideoPlayer
                ref={playerRef}
                videoId={currentVideoId}
                videoSrc={currentVideoId === 'eGUor824a74' ? "/annotated_video.mp4" : null}
                onTimeUpdate={handleTimeUpdate}
                onReady={handleVideoReady}
              />
              {/* Overlay Layer - Keep it visible to verify synchronization with burned-in boxes */}
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <Overlay
                  playerRef={playerRef}
                  getDetections={getDetections}
                  detections={[]}
                />
              </div>
            </div>

            {/* Video Controls / Info */}
            <div className="h-24 bg-slate-900/50 rounded-xl border border-slate-800 p-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Premier League Highlights Analysis</h2>
                <p className="text-slate-400 text-sm">Real-time brand exposure and ROI analysis in progress...</p>
              </div>

              <div className="flex gap-2 bg-slate-800/50 p-1 rounded-lg border border-slate-700">
                {[0.5, 1.0, 2.0].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => {
                      if (playerRef.current) {
                        playerRef.current.setPlaybackRate(rate);
                      }
                    }}
                    className="px-3 py-1 text-xs font-bold rounded-md hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-transparent hover:border-slate-600"
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Dashboard (4 cols) */}
          <div className="col-span-12 lg:col-span-4 h-full">
            <Dashboard
              currentTime={currentTime}
              analysisData={activeData}
              onSeek={handleSeek}
            />
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;
