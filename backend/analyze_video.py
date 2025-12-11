import cv2
import json
import os
import math
from ultralytics import YOLO
from collections import defaultdict
import numpy as np

# --- CONFIGURATION ---
# TODO: In production, URL comes from frontend request
DEFAULT_VIDEO_PATH = "nike_commercial.mp4" 
# Fix path: relative to this script file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_JSON = os.path.join(BASE_DIR, "../public/analysis_result.json")
OUTPUT_VIDEO = os.path.join(BASE_DIR, "../public/annotated_video.mp4")
CONFIDENCE_THRESHOLD = 0.01 

def analyze_video(video_path):
    print(f"Loading custom Nike Logo model: {os.path.join(BASE_DIR, 'models/nike_logo.pt')}")
    # Load Custom Trained Model
    model = YOLO(os.path.join(BASE_DIR, 'models/nike_logo.pt'))
    
    print(f"Opening video: {video_path}")
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        print("Error opening video file")
        return

    # Video Info
    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    print(f"Video Info: {width}x{height} @ {fps}fps, {total_frames} frames")

    # Output Video Writer
    # Use 'avc1' (H.264) for web compatibility, or 'mp4v' if avc1 fails locally
    # Note: mp4v might not play in all browsers, but openh264 usually works.
    fourcc = cv2.VideoWriter_fourcc(*'avc1') 
    out = cv2.VideoWriter(OUTPUT_VIDEO, fourcc, fps, (width, height))
    print(f"Recording annotated video to: {OUTPUT_VIDEO}")

    analysis_data = {}
    frames_processed = 0

    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break

        # Run Tracking (persist=True for ID tracking)
        # iou=0.3: Lower IoU threshold for better detection of small/overlapping logos
        # imgsz=1280: Larger image size for better small object detection
        results = model.track(
            frame,
            persist=True,
            conf=CONFIDENCE_THRESHOLD,
            iou=0.3,           # Lower IoU threshold
            imgsz=1280,        # Increase from default 640 for small objects
            verbose=False
        )
        
        # Analyze Detections
        if results[0].boxes.id is not None:
            boxes = results[0].boxes.xywh.cpu().numpy() # x_center, y_center, w, h
            track_ids = results[0].boxes.id.int().cpu().numpy()
            classes = results[0].boxes.cls.int().cpu().numpy()
            confs = results[0].boxes.conf.cpu().numpy()

            current_second = int(frames_processed / fps)

            for box, track_id, cls, conf in zip(boxes, track_ids, classes, confs):
                x_c, y_c, w, h = box

                # Draw on frame (Visualization)
                x1 = int(x_c - w/2)
                y1 = int(y_c - h/2)
                x2 = int(x_c + w/2)
                y2 = int(y_c + h/2)
                
                # Draw Box (Red)
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 4)
                # Draw Label
                brand_name = "NIKE" # Force NIKE for this specific task
                label = f"{brand_name} {conf:.2f}"
                cv2.putText(frame, label, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 255), 2)

                # --- JSON DATA ---
                # Normalize to percentages (0-100)
                x = (x_c - w/2) / width * 100
                y = (y_c - h/2) / height * 100
                w_pct = w / width * 100
                h_pct = h / height * 100

                # Metrics Calculation
                center_x = 50.0
                center_y = 50.0
                obj_center_x = x + (w_pct / 2)
                obj_center_y = y + (h_pct / 2)
                dist_from_center = math.sqrt((obj_center_x - center_x)**2 + (obj_center_y - center_y)**2)
                position_weight = max(0.5, 1.0 - (dist_from_center / 70))

                detection = {
                    "brand": brand_name,
                    "rect": [float(f"{x:.1f}"), float(f"{y:.1f}"), float(f"{w_pct:.1f}"), float(f"{h_pct:.1f}")],
                    "confidence": float(f"{conf:.2f}"),
                    "track_id": int(track_id),
                    "pos_weight": float(f"{position_weight:.2f}")
                }

                # Use Frame Index as key for smooth per-frame playback
                frame_key = str(frames_processed)

                if frame_key not in analysis_data:
                    analysis_data[frame_key] = []
                
                analysis_data[frame_key].append(detection)

        # Write frame to video
        out.write(frame)

        frames_processed += 1
        if frames_processed % 100 == 0:
            print(f"Processed {frames_processed}/{total_frames} frames ({frames_processed/total_frames*100:.1f}%)")

    cap.release()
    out.release()
    print(f"Saved annotated video to {OUTPUT_VIDEO}")

    # Save Analysis Result
    print(f"Total detections found: {sum(len(v) for v in analysis_data.values())}")
    print(f"Saving analysis to {OUTPUT_JSON}...")
    with open(OUTPUT_JSON, "w") as f:
        json.dump(analysis_data, f, indent=4)
    print("Done!")

if __name__ == "__main__":
    import sys
    video_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_VIDEO_PATH
    
    # Resolve absolute path if needed
    if not os.path.exists(video_path):
        video_path = os.path.join(BASE_DIR, video_path)

    analyze_video(video_path)
