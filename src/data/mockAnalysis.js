export const VIDEO_ID = "eGUor824a74"; // Nike Football Commercial Short

export const EVENTS = [
    { time: 13, type: 'GOAL', label: '골 장면 (Goal)' },
    { time: 35, type: 'VAR', label: 'VAR 판독' },
    { time: 55, type: 'CHANCE', label: '결정적 기회' }
];

export const BRANDS = {
    NIKE: { name: 'Nike', color: '#ef4444' }, // Red
};

// Helper: generate consistent random detections
const generateDetections = () => {
    // CLEARED MOCK DATA - Only showing real backend analysis now
    const data = {};
    return data;
};

export const MOCK_ANALYSIS = generateDetections();

// Helper to get detections for a specific time
// Helper to get detections for a specific time
// (Now handled dynamically in App.jsx via fetch)

export const getDetections = (time) => {
    const seconds = Math.floor(time);

    // Fallback to MOCK
    return MOCK_ANALYSIS[seconds] || [];
};
