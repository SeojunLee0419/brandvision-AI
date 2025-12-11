import React, { useEffect, useState, useRef } from 'react';
import { BRANDS } from '../data/mockAnalysis';

const Overlay = ({ detections: initialDetections, playerRef, getDetections }) => {
    const [renderDetections, setRenderDetections] = useState(initialDetections || []);
    const requestRef = useRef();

    useEffect(() => {
        const animate = () => {
            if (playerRef?.current && typeof playerRef.current.getCurrentTime === 'function' && getDetections) {
                const time = playerRef.current.getCurrentTime();
                const currentData = getDetections(time);

                // Direct update for responsiveness
                setRenderDetections(currentData || []);
            }
            requestRef.current = requestAnimationFrame(animate);
        };

        if (playerRef && getDetections) {
            requestRef.current = requestAnimationFrame(animate);
        }

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [playerRef, getDetections]);

    // Use props detections if animation loop isn't active (fallback)
    const detectionsToRender = (playerRef && getDetections) ? renderDetections : initialDetections;

    if (!detectionsToRender || detectionsToRender.length === 0) return null;

    // Filter and Sort: 
    // 1. Sort by Area descending
    // 2. Filter unique track IDs
    // 3. Take top 3
    const uniqueDetections = [];
    const seenTracks = new Set();

    detectionsToRender
        .sort((a, b) => (b.rect[2] * b.rect[3]) - (a.rect[2] * a.rect[3]))
        .forEach(det => {
            if (!seenTracks.has(det.track_id)) {
                seenTracks.add(det.track_id);
                uniqueDetections.push(det);
            }
        });

    const visibleDetections = uniqueDetections.slice(0, 3);

    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
            {visibleDetections.map((det) => {
                const brandInfo = BRANDS[det.brand] || { color: '#ef4444', name: det.brand }; // Default to Red for Nike
                const [x, y, w, h] = det.rect;
                return (
                    <div
                        key={det.track_id}
                        // removed transition class, added border-2 for visibility
                        className="absolute border-2 rounded-lg will-change-transform"
                        style={{
                            left: `${x}%`,
                            top: `${y}%`,
                            width: `${w}%`,
                            height: `${h}%`,
                            borderColor: brandInfo?.color || '#ef4444',
                            // Premium Glow Effect
                            boxShadow: `0 0 12px ${brandInfo?.color}40`,
                            // Background fill
                            backgroundColor: `${brandInfo?.color}20`,
                        }}
                    >
                        {/* Minimal Label */}
                        <div
                            className="absolute -top-7 left-1/2 -translate-x-1/2 text-[10px] font-bold px-2 py-0.5 rounded-full text-white whitespace-nowrap shadow-sm backdrop-blur-sm"
                            style={{ backgroundColor: brandInfo?.color || '#ef4444' }}
                        >
                            {brandInfo?.name || det.brand} <span className="opacity-70 text-[9px]">{(det.confidence * 100).toFixed(0)}%</span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default Overlay;
