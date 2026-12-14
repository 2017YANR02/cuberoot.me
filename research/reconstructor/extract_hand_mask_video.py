import cv2
import numpy as np
import mediapipe as mp
import sys
import os

def process_video(input_path, output_path=None, start_frame=1, end_frame=None):
    if not os.path.exists(input_path):
        print(f"Error: Input video not found at {input_path}")
        return

    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print("Error: Could not open video.")
        return

    # Get video properties
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    # NOTE: end_frame 为 None 时处理到视频末尾
    if end_frame is None:
        end_frame = total_frames

    print(f"Video Info: {width}x{height} @ {fps:.2f}fps, {total_frames} frames")
    print(f"Frame range: {start_frame} ~ {end_frame}")

    if output_path is None:
        base, ext = os.path.splitext(input_path)
        output_path = f"{base}_mask_vis_{start_frame}_{end_frame}.mp4"

    # Use MP4V codec for compatibility
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

    # MediaPipe Init
    mp_hands = mp.solutions.hands
    mp_drawing = mp.solutions.drawing_utils
    mp_drawing_styles = mp.solutions.drawing_styles

    # Use VIDEO MODE (static_image_mode=False) for better tracking stability in videos
    # Use complexity=1 (Full) for better accuracy on video frames
    # Use num_hands=2 or 4
    print("Initializing MediaPipe Hands (Video Mode)...")
    with mp_hands.Hands(
        static_image_mode=False, # Important for video!
        max_num_hands=2,
        min_detection_confidence=0.5, # Standard confidence sufficient for tracking?
        min_tracking_confidence=0.5,
        model_complexity=1
    ) as hands:

        # NOTE: 直接跳到起始帧，避免逐帧空跑前面的帧
        if start_frame > 1:
            cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame - 1)
            print(f"Seeked to frame {start_frame}")

        frame_idx = start_frame - 1
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            frame_idx += 1
            if frame_idx > end_frame:
                break

            if frame_idx % 10 == 0:
                print(f"Processing frame {frame_idx}/{total_frames}...")

            # Convert to RGB
            img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

            # Process
            results = hands.process(img_rgb)

            vis_img = frame.copy()

            if results.multi_hand_landmarks:
                for hand_landmarks in results.multi_hand_landmarks:
                    mp_drawing.draw_landmarks(
                        vis_img,
                        hand_landmarks,
                        mp_hands.HAND_CONNECTIONS,
                        mp_drawing_styles.get_default_hand_landmarks_style(),
                        mp_drawing_styles.get_default_hand_connections_style())

            out.write(vis_img)

    cap.release()
    out.release()
    print(f"Done! Saved to {output_path}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python extract_hand_mask_video.py <video_path> [start_frame] [end_frame]")
    else:
        sf = int(sys.argv[2]) if len(sys.argv) > 2 else 1
        ef = int(sys.argv[3]) if len(sys.argv) > 3 else None
        process_video(sys.argv[1], start_frame=sf, end_frame=ef)
