import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { Clock, DollarSign, TrendingUp, Activity } from 'lucide-react';
import { BRANDS } from '../data/mockAnalysis';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
);

const Dashboard = ({ currentTime, analysisData, onSeek }) => {
    // State for accumulated detection log
    const [detectionLog, setDetectionLog] = useState([]);
    const logContainerRef = useRef(null);
    const lastProcessedFrame = useRef(-1);

    // Add new detections to log as video plays
    useEffect(() => {
        if (!analysisData) return;

        const FPS = 25;
        const currentFrame = Math.floor(currentTime * FPS);

        // Only add new detections if we're moving forward
        if (currentFrame > lastProcessedFrame.current) {
            const currentDetections = analysisData[currentFrame] || [];

            if (currentDetections.length > 0) {
                const timestamp = new Date().toISOString().substr(11, 8);
                const newEntries = currentDetections.slice(0, 3).map((det, i) => ({
                    id: `${currentFrame}-${i}`,
                    timestamp,
                    brand: det.brand,
                    confidence: det.confidence,
                    time: currentTime.toFixed(1)
                }));

                setDetectionLog(prev => [...prev, ...newEntries].slice(-100)); // Keep last 100 entries
            }

            lastProcessedFrame.current = currentFrame;
        } else if (currentFrame < lastProcessedFrame.current - FPS) {
            // User seeked backward significantly, reset log
            setDetectionLog([]);
            lastProcessedFrame.current = -1;
        }
    }, [currentTime, analysisData]);

    // Auto-scroll to bottom when new entries are added
    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [detectionLog]);

    // Calculate Stats (Adapted for Frame-based Data)
    const stats = useMemo(() => {
        if (!analysisData) return { totalDuration: 0, totalValue: 0, brands: {}, chartLabels: [], chartData: [] };

        const FPS = 25;
        const VALUE_PER_SEC = 85.0; // Estimated media value per second for Nike

        let frameCount = 0;
        const brandFrames = {};
        const timeSeriesData = new Array(300).fill(0); // Setup buckets for 5 minutes

        // Calculate current frame from currentTime
        const currentFrame = Math.floor(currentTime * FPS);

        Object.entries(analysisData).forEach(([key, detections]) => {
            if (!detections || detections.length === 0) return;

            // Safe conversion (handle both string keys "0" and integer keys 0)
            const frameIdx = parseInt(key, 10);

            // Only count frames up to current time
            if (frameIdx > currentFrame) return;

            const second = Math.floor(frameIdx / FPS);

            // Unique brands in this frame
            const seenInFrame = new Set();
            detections.forEach(d => {
                if (!seenInFrame.has(d.brand)) {
                    seenInFrame.add(d.brand);
                    brandFrames[d.brand] = (brandFrames[d.brand] || 0) + 1;

                    // Accumulate timeline data for Nike
                    if (d.brand === 'NIKE' && second < timeSeriesData.length) {
                        timeSeriesData[second] += 1;
                    }
                }
            });

            if (detections.length > 0) frameCount++;
        });

        const nikeFrames = brandFrames['NIKE'] || 0;
        const nikeSeconds = nikeFrames / FPS;
        const totalValue = (nikeSeconds * VALUE_PER_SEC).toFixed(0);

        // Prepare Chart Data
        // Filter out empty trailing seconds
        // Get the maximum frame index, not the count of keys
        const frameIndices = Object.keys(analysisData).map(k => parseInt(k, 10));
        const maxFrame = frameIndices.length > 0 ? Math.max(...frameIndices) : 0;
        const maxSecond = Math.ceil(maxFrame / FPS) || 60;
        const validTimeSeries = timeSeriesData.slice(0, maxSecond + 1);

        const chartLabels = validTimeSeries.map((_, i) => {
            const m = Math.floor(i / 60);
            const s = i % 60;
            return `${m}:${s.toString().padStart(2, '0')}`;
        });

        // Convert frame count per second to "% intensity" (max 25 frames = 100%)
        const chartData = validTimeSeries.map(frames => Math.min(100, (frames / FPS * 100)).toFixed(0));

        return {
            totalDuration: nikeSeconds.toFixed(1),
            totalValue: totalValue,
            chartLabels,
            chartData,
            brandFrames
        };
    }, [analysisData, currentTime]); // Add currentTime dependency for real-time updates

    const { totalDuration, totalValue, chartLabels, chartData, brandFrames } = stats;

    // Line Chart Configuration
    const lineData = {
        labels: chartLabels,
        datasets: [
            {
                label: 'Nike Exposure Intensity (%)',
                data: chartData,
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                fill: true,
                tension: 0.4,
                pointRadius: 0, // Cleaner look without dots
                pointHitRadius: 10,
                borderWidth: 2,
            },
        ],
    };

    const lineOptions = {
        responsive: true,
        plugins: {
            legend: { display: false },
            tooltip: {
                mode: 'index',
                intersect: false,
                callbacks: { label: (c) => `Exposure: ${c.raw}%` }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                grid: { color: '#334155' },
                ticks: { color: '#94a3b8', font: { size: 10 } }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#94a3b8', maxTicksLimit: 8, font: { size: 10 } }
            }
        },
        interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false
        }
    };

    // Doughnut Chart Configuration
    const doughnutData = {
        labels: ['Nike', 'Others'],
        datasets: [{
            data: [brandFrames?.['NIKE'] || 0, 0], // Only Nike for now
            backgroundColor: ['#ef4444', '#334155'],
            borderWidth: 0,
            hoverOffset: 4
        }]
    };

    const doughnutOptions = {
        responsive: true,
        plugins: { legend: { display: false } },
        cutout: '75%'
    };

    return (
        <div className="h-full flex flex-col gap-4 p-4 bg-slate-900/50 backdrop-blur-md rounded-xl border border-slate-700 overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-8 bg-blue-500 rounded-full"></span>
                    Real-time Analysis Dashboard
                </div>
                <div className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-1 rounded border border-slate-700">
                    <span className="text-red-400 animate-pulse">●</span> LIVE
                </div>
            </h2>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <DollarSign size={14} /> Estimated Value
                    </div>
                    <div className="text-xl font-bold text-green-400">
                        ${Number(totalValue).toLocaleString()}
                    </div>
                </div>
                <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <Clock size={14} /> Total Exposure Time
                    </div>
                    <div className="text-xl font-bold text-blue-400">
                        {totalDuration}s
                    </div>
                </div>
            </div>

            {/* Share of Voice */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex-none min-h-[160px]">
                <h3 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                    <Clock size={16} /> Brand Share
                </h3>
                <div className="h-32 flex items-center justify-center relative">
                    <Doughnut data={doughnutData} options={doughnutOptions} />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xs text-slate-500 font-medium">NIKE</span>
                        <span className="text-xl font-bold text-red-500">100%</span>
                    </div>
                </div>
            </div>

            {/* Time Series Chart */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex-1 flex flex-col min-h-[200px]">
                <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
                    <Activity size={16} /> Exposure Over Time
                </h3>
                <div className="flex-1 w-full relative">
                    <Line data={lineData} options={lineOptions} />
                </div>
            </div>

            {/* Log */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <h3 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                    <TrendingUp size={16} /> Real-time Detection Log
                </h3>
                <div
                    ref={logContainerRef}
                    className="h-24 overflow-y-auto text-xs text-slate-400 font-mono space-y-1 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-800"
                >
                    {detectionLog.length > 0 ? (
                        detectionLog.map((entry) => (
                            <div key={entry.id} className="text-green-400">
                                • {entry.timestamp} ({entry.time}s) - {entry.brand} detected ({(entry.confidence * 100).toFixed(0)}%)
                            </div>
                        ))
                    ) : (
                        <div className="text-slate-500">• Waiting for detections...</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
