import React, { useState, useRef, useEffect } from 'react';
import VideoPlayer from './components/VideoPlayer';
import Dashboard from './components/Dashboard';
import Overlay from './components/Overlay';
import { MOCK_ANALYSIS } from './data/mockAnalysis';
import { Search } from 'lucide-react';

function App() {
  const [inputUrl, setInputUrl] = useState('');
  const [currentVideoId, setCurrentVideoId] = useState('eGUor824a74'); // Nike Football Commercial Short
  const [currentTime, setCurrentTime] = useState(0);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [realAnalysisData, setRealAnalysisData] = useState({}); // Store fetched data

  const playerRef = useRef(null);

  // Fetch real analysis data on mount (from public folder)
  useEffect(() => {
    fetch('/analysis_result.json')
      .then(res => res.json())
      .then(data => {
        console.log("✅ Loaded Analysis Data:", Object.keys(data).length, "seconds of data");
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

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (!inputUrl) return;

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
            placeholder="Search or paste YouTube URL..."
            className="w-full bg-slate-900 border border-slate-700 rounded-full pl-10 pr-5 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-600"
          />
        </form>

        <div className="flex items-center gap-3">
          <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-medium border border-blue-500/20 hidden sm:block">
            BETA
          </span>
          <button className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-blue-500/20 whitespace-nowrap">
            리포트 다운로드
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
                <h2 className="text-lg font-semibold text-white">프리미어 리그 하이라이트 분석</h2>
                <p className="text-slate-400 text-sm">실시간 브랜드 노출 및 ROI 자동 분석 중...</p>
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
