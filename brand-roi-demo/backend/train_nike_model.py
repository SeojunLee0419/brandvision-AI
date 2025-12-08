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
WORKSPACE = "nike-nncv7"
PROJECT = "find-nikes"
VERSION = 1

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
    
    # Load base YOLOv8 nano model (fast training)
    model = YOLO('yolov8n.pt')
    
    # Train on the Nike logo dataset
    # Using small epochs for demo; increase for production
    results = model.train(
        data=data_yaml_path,
        epochs=100,          # Increased to 100 for small dataset
        imgsz=640,
        batch=8,
        name="nike_logo_detector",
        project="runs/detect",
        patience=5,
        verbose=True,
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
