#!/usr/bin/env python3
"""
Nike Logo Detection Model Training Script

This script downloads the Nike Logo dataset from Roboflow Universe
and fine-tunes YOLOv8n on it for accurate Nike Swoosh detection.

Usage: python3 train_nike_model.py
Output: models/nike_logo.pt
"""

import os
from roboflow import Roboflow
from ultralytics import YOLO

# --- CONFIGURATION ---
ROBOFLOW_API_KEY = os.environ.get("ROBOFLOW_API_KEY")  # Set this in your environment

# Option 1: Original dataset (limited to commercial video frames)
# WORKSPACE = "nike-nncv7"
# PROJECT = "find-nikes"
# VERSION = 1

# Option 2: Brand logos dataset (more diverse, includes apparel)
# Recommended for better detection on clothing/hats
WORKSPACE = "roboflow-100"
PROJECT = "brand-identification"
VERSION = 2

# Option 3: You can also try these public datasets:
# - "logo-detection-zwbe2" (comprehensive brand logos)
# - "logo-recognition-ogrno" (various logo types)

# Model output path
MODEL_OUTPUT_DIR = "models"
MODEL_OUTPUT_PATH = os.path.join(MODEL_OUTPUT_DIR, "nike_logo.pt")

def download_dataset():
    """
    Download the Nike Logo dataset from Roboflow.
    Returns the path to the data.yaml file for training.
    """
    print("🔄 Downloading Nike Logo dataset from Roboflow...")
    
    if not ROBOFLOW_API_KEY:
        print("❌ ERROR: ROBOFLOW_API_KEY environment variable is not set.")
        print("   1. Go to https://app.roboflow.com/ and log in")
        print("   2. Find your API key in Settings > API Keys")
        print("   3. Run: export ROBOFLOW_API_KEY='your_key_here'")
        return None
    
    rf = Roboflow(api_key=ROBOFLOW_API_KEY)
    project = rf.workspace(WORKSPACE).project(PROJECT)
    dataset = project.version(VERSION).download("yolov8")
    
    # The download returns the path to the dataset folder
    data_yaml_path = os.path.join(dataset.location, "data.yaml")
    print(f"✅ Dataset downloaded to: {dataset.location}")
    return data_yaml_path

def train_model(data_yaml_path):
    """
    Fine-tune YOLOv8n on the Nike Logo dataset.
    """
    print("🚀 Starting YOLOv8 training on Nike logos...")
    
    # Create output directory
    os.makedirs(MODEL_OUTPUT_DIR, exist_ok=True)
    
    # Load base YOLOv8 small model (better accuracy for small objects)
    # Options: yolov8n.pt (nano), yolov8s.pt (small), yolov8m.pt (medium)
    model = YOLO('yolov8s.pt')  # Changed from nano to small for better detection
    
    # Train on the Nike logo dataset
    # Optimized parameters for small object detection (logos on apparel)
    results = model.train(
        data=data_yaml_path,
        epochs=150,          # Increased epochs for better learning
        imgsz=640,
        batch=8,
        name="nike_logo_detector",
        project="runs/detect",
        patience=10,         # More patience for convergence
        verbose=True,
        # Data augmentation for better generalization
        hsv_h=0.015,        # Hue augmentation
        hsv_s=0.7,          # Saturation augmentation
        hsv_v=0.4,          # Value augmentation
        degrees=10,          # Rotation augmentation
        translate=0.1,       # Translation augmentation
        scale=0.5,          # Scale augmentation (important for logos at different sizes)
        flipud=0.0,         # No vertical flip (logos have orientation)
        fliplr=0.5,         # Horizontal flip (50% chance)
        mosaic=1.0,         # Mosaic augmentation
    )
    
    # The best model is saved in runs/detect/nike_logo_detector/weights/best.pt
    best_model_path = "runs/detect/nike_logo_detector/weights/best.pt"
    
    # Copy to our desired output location
    import shutil
    if os.path.exists(best_model_path):
        shutil.copy(best_model_path, MODEL_OUTPUT_PATH)
        print(f"✅ Model saved to: {MODEL_OUTPUT_PATH}")
    else:
        print(f"⚠️ Could not find best model at: {best_model_path}")
    
    return MODEL_OUTPUT_PATH

def main():
    print("=" * 50)
    print("🎯 Nike Logo YOLOv8 Training Script")
    print("=" * 50)
    
    # Step 1: Download dataset
    data_yaml = download_dataset()
    if not data_yaml:
        return
    
    # Step 2: Train model
    model_path = train_model(data_yaml)
    
    print("\n" + "=" * 50)
    print("🎉 Training Complete!")
    print(f"   Model saved at: {model_path}")
    print("")
    print("   To use this model in analyze_video.py:")
    print("   Change: model = YOLO('yolov8n.pt')")
    print(f"   To:     model = YOLO('{model_path}')")
    print("=" * 50)

if __name__ == "__main__":
    main()
