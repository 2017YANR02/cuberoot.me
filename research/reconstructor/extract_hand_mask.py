import cv2
import numpy as np
import mediapipe as mp
import sys
import os

def extract_hand_mask(image_path, output_path="frames/debug_hand_mask_standalone.png"):
    """
    Extracts the hand mask from an image using MediaPipe Hands.
    """
    print(f"Processing {image_path}...")

    if not os.path.exists(image_path):
        print(f"Error: Image not found at {image_path}")
        return

    img = cv2.imread(image_path)
    if img is None:
        print("Error: Could not read image.")
        return

    h, w = img.shape[:2]
    print(f"Image Size: {w}x{h}")

    # Preprocessing: Convert to RGB for MediaPipe
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    # --- MediaPipe Hand Detection ---
    mp_hands = mp.solutions.hands

    print("Initializing MediaPipe Hands...")
    # Run detection (static_image_mode=True for accuracy on single frame)
    # Lowered confidence to 0.1 for robustness, increased max_hands
    # Testing complexity=1 (Full) for 1080p - Best results for 42-44
    with mp_hands.Hands(static_image_mode=True, max_num_hands=4, min_detection_confidence=0.5, model_complexity=1) as hands:
        results = hands.process(img_rgb)

    # Create Hand Mask
    mask_hands = np.zeros((h, w), dtype=np.uint8)
    vis_img = img.copy()

    colors = [(0, 0, 255), (0, 255, 0), (255, 0, 0), (0, 255, 255)] # R, G, B, Yellow

    if results.multi_hand_landmarks:
        print(f"MediaPipe found {len(results.multi_hand_landmarks)} hands.")
        for i, hand_landmarks in enumerate(results.multi_hand_landmarks):
            color = colors[i % len(colors)]

            # Get coordinates
            points = []
            xs = []
            ys = []
            for lm in hand_landmarks.landmark:
                px = int(lm.x * w)
                py = int(lm.y * h)
                points.append((px, py))
                xs.append(px)
                ys.append(py)

                # Visualize landmarks
                cv2.circle(vis_img, (px, py), 4, color, -1)

            cx = int(sum(xs) / len(xs))
            cy = int(sum(ys) / len(ys))
            print(f"  Hand {i}: Centroid ({cx}, {cy})")

            # Draw Convex Hull of the hand to cover it completely
            points = np.array(points, dtype=np.int32)
            cv2.fillConvexPoly(mask_hands, points, 255)

            # Dilate the mask to cover cuffs/wrists
            # The user's cuff is huge, so we need a big dilation
            print(f"  Hand {i}: Applying dilation...")
            kernel_cuff = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (50, 50))

            # Draw on a temp mask to dilate individually (optional, but sticking to global mask for now)
            # Actually, let's keep adding to global mask.
            # But the dilation should be applied to the shapes we just drew?
            # If we dilate the whole mask every time, it's cumulative.
            # Better: Draw all hands, then dilate ONCE at the end.

    # Apply global dilation ONCE
    if np.sum(mask_hands) > 0:
        print("Applying global dilation to cover cuffs...")
        kernel_cuff = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (50, 50))
        mask_hands = cv2.dilate(mask_hands, kernel_cuff, iterations=2)

    else:
        print("No hands detected by MediaPipe.")

    # Save outputs
    print(f"Saving mask to {output_path}...")
    cv2.imwrite(output_path, mask_hands)

    # Create a visual overlay for "admiration"
    # Red overlay on hands
    overlay = vis_img.copy()
    overlay[mask_hands > 0] = (0, 0, 255) # Red hands

    # Blend
    cv2.addWeighted(overlay, 0.5, vis_img, 0.5, 0, vis_img)

    vis_path = output_path.replace(".png", "_vis.png")
    cv2.imwrite(vis_path, vis_img)
    print(f"Saved visualization to {vis_path}")

if __name__ == "__main__":
    # Default to frames/45.png if no arg provided
    target_img = "frames/45.png"
    output_path = None

    if len(sys.argv) > 1:
        target_img = sys.argv[1]

    if len(sys.argv) > 2:
        output_path = sys.argv[2]

    if output_path is None:
        # Derive from input
        base, ext = os.path.splitext(target_img)
        output_path = f"{base}_mask{ext}"

    extract_hand_mask(target_img, output_path)
