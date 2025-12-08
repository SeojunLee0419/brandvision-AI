import React, { useRef, useEffect } from 'react';
import YouTube from 'react-youtube';

const VideoPlayer = React.forwardRef(({ videoId, videoSrc, onTimeUpdate, onReady }, ref) => {
    const playerRef = useRef(null);
    const htmlVideoRef = useRef(null);

    React.useImperativeHandle(ref, () => ({
        seekTo: (seconds) => {
            if (htmlVideoRef.current) {
                htmlVideoRef.current.currentTime = seconds;
            } else if (playerRef.current) {
                playerRef.current.seekTo(seconds, true);
            }
        },
        getCurrentTime: () => {
            if (htmlVideoRef.current) {
                return htmlVideoRef.current.currentTime;
            }
            return playerRef.current?.getCurrentTime() || 0;
        },
        setPlaybackRate: (rate) => {
            console.log(`Setting playback rate to ${rate}x`);
            if (htmlVideoRef.current) {
                htmlVideoRef.current.playbackRate = rate;
            } else if (playerRef.current && typeof playerRef.current.setPlaybackRate === 'function') {
                try {
                    playerRef.current.setPlaybackRate(rate);
                    console.log("YouTube plyaback rate set response:", playerRef.current.getPlaybackRate());
                } catch (e) {
                    console.error("Failed to set YouTube playback rate:", e);
                }
            } else {
                console.warn("Player reference not ready for playback rate change");
            }
        }
    }));

    useEffect(() => {
        const interval = setInterval(() => {
            if (htmlVideoRef.current) {
                onTimeUpdate(htmlVideoRef.current.currentTime);
            } else if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                const currentTime = playerRef.current.getCurrentTime();
                onTimeUpdate(currentTime);
            }
        }, 100);

        return () => clearInterval(interval);
    }, [onTimeUpdate]);

    const opts = {
        height: '100%',
        width: '100%',
        playerVars: {
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
        },
    };

    const _onReady = (event) => {
        playerRef.current = event.target;
        if (onReady) onReady(event);
    };

    if (videoSrc) {
        return (
            <div className="relative w-full h-full overflow-hidden rounded-xl shadow-2xl border border-slate-700 bg-black">
                <video
                    ref={htmlVideoRef}
                    src={videoSrc}
                    className="w-full h-full object-contain"
                    controls
                    playsInline
                    onLoadedMetadata={onReady}
                />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full overflow-hidden rounded-xl shadow-2xl border border-slate-700 bg-black">
            <YouTube
                videoId={videoId}
                opts={opts}
                onReady={_onReady}
                className="absolute top-0 left-0 w-full h-full"
                iframeClassName="w-full h-full"
            />
        </div>
    );
});

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
