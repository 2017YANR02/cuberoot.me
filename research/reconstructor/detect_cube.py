import cv2
import numpy as np
import os
import sys
import mediapipe as mp

def detect_cube(img_path, prev_img_path=None):
    print(f"Processing {img_path}...")
    original_img = cv2.imread(img_path)
    if original_img is None:
        print("Error: Could not read image")
        return

    # Resize to fixed width for consistency
    target_w = 960
    scale = target_w / original_img.shape[1]
    target_h = int(original_img.shape[0] * scale)
    img = cv2.resize(original_img, (target_w, target_h))

    h, w = img.shape[:2]
    total_pixels = h * w
    center_x, center_y = w // 2, h // 2

    print(f"Resized image to {w}x{h} (Scale: {scale:.4f})")

    # --- Motion Detection ---
    mask_motion = np.ones((h, w), np.uint8) * 255
    if prev_img_path and os.path.exists(prev_img_path):
        prev_img_orig = cv2.imread(prev_img_path)
        if prev_img_orig is not None:
             prev_img = cv2.resize(prev_img_orig, (target_w, target_h))

             # Compute difference
             diff = cv2.absdiff(img, prev_img)
             gray_diff = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)

             # Threshold to find moving areas
             # Motion blur might be subtle, but cube rotation is significant
             # Increase threshold to ignore subtle lighting changes on static objects
             _, mask_motion = cv2.threshold(gray_diff, 30, 255, cv2.THRESH_BINARY)

             # Dilate motion mask to cover the whole object
             kernel_motion = np.ones((15, 15), np.uint8)
             mask_motion = cv2.dilate(mask_motion, kernel_motion, iterations=1)

             cv2.imwrite("frames/debug_mask_motion.png", mask_motion)
             print("Applied motion masking.")

    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

    # 1. Broad Color Masking - RELAXED
    # Rely mainly on Motion Detection + Center Location.
    # Strict color filtering is killing the cube (blur, lighting).

    # Very low saturation threshold just to avoid total grays
    lower_sat = np.array([0, 20, 0])
    upper_sat = np.array([180, 255, 255])
    mask_col = cv2.inRange(hsv, lower_sat, upper_sat)

    # Green Subtraction REMOVED - it might be killing the cube if it reflects the sleeve.

    # Special White Mask (Keep this)
    lower_white = np.array([0, 0, 100]) # Lowered Value thresh
    upper_white = np.array([180, 50, 255])
    mask_white = cv2.inRange(hsv, lower_white, upper_white)

    mask_combined = cv2.bitwise_or(mask_col, mask_white)

    # Apply Motion Mask
    mask_combined = cv2.bitwise_and(mask_combined, mask_motion)

    # HARD MASK BOTTOM of screen (Timer area)
    # Mask everything below 60% of screen.
    mask_combined[int(h*0.60):, :] = 0

    # 2. Re-enable Erode to separate hand from cube
    kernel_erode = np.ones((3, 3), np.uint8)
    mask_eroded = cv2.erode(mask_combined, kernel_erode, iterations=1)

    # 3. Filter Contours (Stickers)
    contours, _ = cv2.findContours(mask_eroded, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    mask_stickers = np.zeros((h, w), np.uint8)

    # Thresholds for 960x540 image:
    min_sticker_area = 20
    # Relax max area to allow merged hand+cube (Giant Blob)
    # The combined blob can be 40-50% of the screen.
    max_sticker_area = total_pixels * 0.60

    stickers_count = 0
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area > min_sticker_area and area < max_sticker_area:
            cv2.drawContours(mask_stickers, [cnt], -1, 255, -1)
            stickers_count += 1

    print(f"Kept {stickers_count} potential regions.")

    # 4. Dilate to merge
    kernel_dilate = np.ones((15, 15), np.uint8)
    mask_blob = cv2.dilate(mask_stickers, kernel_dilate, iterations=1)

    # 5. Find Cube Candidate
    contours_blob, _ = cv2.findContours(mask_blob, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    cube_candidates = []

    vis = img.copy()

    print(f"Found {len(contours_blob)} blobs after dilation.")

    for i, cnt in enumerate(contours_blob):
        area = cv2.contourArea(cnt)
        x, y, bw, bh = cv2.boundingRect(cnt)
        aspect_ratio = float(bw)/bh
        cx_blob = x + bw/2
        cy_blob = y + bh/2

        # STRONG CENTER BIAS
        # Cube must be in the central 40% of screen width
        # Center is w/2 = 480. Range: 288 to 672.
        is_central_x = (cx_blob > w * 0.30) and (cx_blob < w * 0.70)

        rejection_reason = ""

        if area < total_pixels * 0.001:
            rejection_reason = "Too small"
        elif aspect_ratio < 0.2 or aspect_ratio > 4.0:
            rejection_reason = "Bad AR"
        elif not is_central_x:
            rejection_reason = "Not Central"

        if rejection_reason:
            # Draw rejected blobs in RED
            cv2.rectangle(vis, (x, y), (x+bw, y+bh), (0, 0, 255), 1)
            # cv2.putText(vis, rejection_reason, (x, y-5), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0,0,255), 1)
            continue

        dist = np.sqrt((cx_blob - center_x)**2 + (cy_blob - center_y)**2)
        max_dist = np.sqrt(center_x**2 + center_y**2)

        # Heuristic: Prefer Upper Screen (Smaller Y) for Cube over Timer
        height_score = 1.0 + (1.0 - cy_blob / h)

        # Center Distance Score (High weight)
        center_score = 1.0 + 2.0 * (1.0 - dist / max_dist)

        score = area * center_score * height_score

        cv2.rectangle(vis, (x, y), (x+bw, y+bh), (0, 255, 0), 2)
        cv2.putText(vis, f"{score:.0f}", (x, y-5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,255,0), 1)
        cube_candidates.append((score, (x, y, bw, bh)))

    cube_candidates.sort(key=lambda x: x[0], reverse=True)

    if cube_candidates:
        print(f"Found {len(cube_candidates)} candidate blobs.")
        best_rect = cube_candidates[0][1]
        bx, by, bbw, bbh = best_rect

        # --- NEW STRATEGY: Refine Center using Corners within the Blob ---
        # The Blob (Hands+Cube) is large. We want the Cube (Dense Corners).

        # 1. Extract the blob ROI from the resized image for corner detection
        blob_roi = img[by:by+bbh, bx:bx+bbw]
        blob_gray = cv2.cvtColor(blob_roi, cv2.COLOR_BGR2GRAY)
        blob_gray = np.float32(blob_gray)

        # Harris Corner Detection
        # Low threshold to find all grid corners even with blur
        dst = cv2.cornerHarris(blob_gray, 2, 3, 0.04)
        mask_corners = np.zeros_like(blob_gray, dtype=np.uint8)
        mask_corners[dst > 0.001 * dst.max()] = 255

        # Debug: Visualize raw corners using goodFeaturesToTrack
        # Note: blob_gray is float32, goodFeaturesToTrack expects 8-bit. Convert.
        # Debug: Visualize raw corners using goodFeaturesToTrack
        # Note: blob_gray is float32.
        blob_gray_8bit = cv2.normalize(blob_gray, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)

    # Convert to grayscale for Corner Detection
    roi_gray = cv2.cvtColor(blob_roi, cv2.COLOR_BGR2GRAY)

    # Improve Contrast: Equalize Histogram
    # This helps detect corners on shadowed faces (e.g. Left side)
    roi_gray = cv2.equalizeHist(roi_gray)

    # Harris Corner Detection
    # maxCorners=500, qualityLevel=0.01, minDistance=10
    corners = cv2.goodFeaturesToTrack(roi_gray, maxCorners=500, qualityLevel=0.01, minDistance=10)

    mask_corners = np.zeros(roi_gray.shape, dtype=np.uint8)

    # Debug: Draw corners on a copy of ROI
    debug_corners_img = blob_roi.copy()

    if corners is not None:
        corners = np.int32(corners)
        for i in corners:
            x_corner, y_corner = i.ravel()

            # Mask out the bottom 30% (Timer/Mat)
            # This is relative to the blob_roi, not the full image.
            # The blob_roi itself is already above the main screen bottom mask.
            # So, this check might be redundant or need adjustment based on blob_roi's content.
            # For now, let's assume it's meant to filter within the blob_roi if needed.
            # However, the original code had "No need for bottom mask here, as blob_roi is already above the main screen bottom mask."
            # Let's remove the `if y > h * 0.7: continue` as it refers to `h` of the full image, not `blob_roi.shape[0]`.
            # The original `mask_corners[dst > 0.001 * dst.max()] = 255` was based on Harris corners, not goodFeaturesToTrack.
            # The user's provided code seems to mix concepts. I will try to make it syntactically correct and functional based on the provided snippet.
            # The `mask_corners` should be populated by the `goodFeaturesToTrack` results.

            cv2.circle(mask_corners, (x_corner, y_corner), 5, 255, -1) # Draw on mask_corners
            cv2.circle(debug_corners_img, (x_corner, y_corner), 5, (0, 0, 255), -1) # Draw on debug image

        cv2.imwrite("frames/debug_roi_raw_corners.png", debug_corners_img)

        # ALTERNATIVE: BlackHat Transform to find the Grid Lines
        # The cube has dark grid lines between stickers. Fur does not.
        # Morphological BlackHat = Closing - Input
        # It highlights dark details smaller than the kernel.
        kernel_grid = cv2.getStructuringElement(cv2.MORPH_RECT, (30, 30)) # Kernel size ~ sticker gap size
        blackhat = cv2.morphologyEx(roi_gray, cv2.MORPH_BLACKHAT, kernel_grid) # Use roi_gray here

        # Threshold to keep only strong dark lines
        _, mask_grid_lines = cv2.threshold(blackhat, 30, 255, cv2.THRESH_BINARY)

        cv2.imwrite("frames/debug_blackhat.png", blackhat)
        cv2.imwrite("frames/debug_blackhat_thresh.png", mask_grid_lines)

        # 3. Find Centroid of Corners
        # Moments of the corner mask
        M = cv2.moments(mask_corners)

        if M["m00"] > 0:
            # Centroid relative to Blob
            cx_corners = int(M["m10"] / M["m00"])
            cy_corners = int(M["m01"] / M["m00"])

            # Absolute Centroid on Resized Image
            blob_cx = bx + cx_corners
            blob_cy = by + cy_corners

            print(f"Corner-based Center: ({blob_cx}, {blob_cy})")

            # Visualize Center
            cv2.circle(vis, (blob_cx, blob_cy), 10, (255, 0, 0), -1)

        else:
            print("No corners found in blob. Fallback to Blob Center.")
            blob_cx = bx + bbw // 2
            blob_cy = by + bbh // 2


        # --- ROI Extraction from Original Image ---

        # Map center back to original scale
        orig_cx = int(blob_cx / scale)
        orig_cy = int(blob_cy / scale)

        # Increased Crop Size to 2000 to ensure we capture everything
        crop_size = 2000
        half_crop = crop_size // 2

        final_x = max(0, orig_cx - half_crop)
        final_y = max(0, orig_cy - half_crop)

        # Ensure we don't go out of bounds
        h_orig, w_orig = original_img.shape[:2]
        final_x = min(final_x, w_orig - crop_size)
        final_y = min(final_y, h_orig - crop_size)
        final_x = max(0, final_x) # Re-check 0 lower bound
        final_y = max(0, final_y)

        final_w = crop_size
        final_h = crop_size

        print(f"Cube ROI (Centered Crop): x={final_x} y={final_y} w={final_w} h={final_h}")

        # Save cropped ROI from ORIGINAL image
        roi = original_img[final_y:final_y+final_h, final_x:final_x+final_w]
        cv2.imwrite("frames/cube_roi.png", roi)

        # Draw on debug visualization (small image)
        cv2.rectangle(vis, (bx, by), (bx+bbw, by+bbh), (0, 0, 255), 3)

        # --- Step 2: Extract Grid from ROI ---
        grid_bbox_local = extract_face_grid(roi)

        # Save complete debug info
        cv2.imwrite("frames/debug_mask_col.png", mask_col)
        cv2.imwrite("frames/debug_mask_white.png", mask_white)
        # cv2.imwrite("frames/debug_mask_combined.png", mask_combined) # Clean up I/O
        # cv2.imwrite("frames/debug_mask_eroded.png", mask_eroded)
        # cv2.imwrite("frames/debug_stickers.png", mask_stickers)
        cv2.imwrite("frames/debug_contours.png", vis)
        print("Saved detailed debug images.")

        if grid_bbox_local:
            gx = final_x + grid_bbox_local[0]
            gy = final_y + grid_bbox_local[1]
            gw = grid_bbox_local[2]
            gh = grid_bbox_local[3]
            print(f"Global Cube BBox: {gx}, {gy}, {gw}, {gh}")
            return roi, (gx, gy, gw, gh)

        return roi, None

    else:
        print("No cube candidates found.")
        # Save debug even if failed
        cv2.imwrite("frames/debug_mask_combined.png", mask_combined)
        cv2.imwrite("frames/debug_contours.png", vis)
        return None, None

def extract_face_grid(roi_img):
    print("Extracting face grid from ROI using Corners...")
    h, w = roi_img.shape[:2]

    # Preprocessing
    # Convert to RGB for MediaPipe
    roi_rgb = cv2.cvtColor(roi_img, cv2.COLOR_BGR2RGB)

    # --- MediaPipe Hand Detection ---
    import mediapipe as mp
    mp_hands = mp.solutions.hands

    # Run detection (static_image_mode=True for accuracy on single frame)
    with mp_hands.Hands(static_image_mode=True, max_num_hands=2, min_detection_confidence=0.1) as hands:
        results = hands.process(roi_rgb)

    # Create Hand Mask
    mask_hands = np.zeros((h, w), dtype=np.uint8)

    if results.multi_hand_landmarks:
        print(f"MediaPipe found {len(results.multi_hand_landmarks)} hands.")
        for hand_landmarks in results.multi_hand_landmarks:
            # Draw landmarks as thick lines to cover the hand/cuff
            # We use distinct points to draw a hull or simplified block

            # Get coordinates
            points = []
            for lm in hand_landmarks.landmark:
                px = int(lm.x * w)
                py = int(lm.y * h)
                points.append((px, py))

            # Draw Convex Hull of the hand to cover it completely
            points = np.array(points, dtype=np.int32)
            cv2.fillConvexPoly(mask_hands, points, 255)

            # Dilate the mask to cover cuffs/wrists that might be just outside the landmarks
            # The user's cuff is huge, so we need a big dilation
            kernel_cuff = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (50, 50))
            mask_hands = cv2.dilate(mask_hands, kernel_cuff, iterations=2)

    # Save debug mask
    cv2.imwrite("frames/debug_mask_hands.png", mask_hands)

    # Convert to grayscale for Corner Detection
    gray = cv2.cvtColor(roi_img, cv2.COLOR_BGR2GRAY)

    # Apply Hand Mask: Zero out hands in the grayscale image
    # This prevents Harris from seeing ANY corners on the hands
    gray[mask_hands > 0] = 0

    # Improve Contrast: Equalize Histogram (after masking? No, before is better, but hands are bright)
    # If we zero out hands, equalization might be skewed by the black mass.
    # Let's equalize the original gray first, THEN mask.
    gray_eq = cv2.equalizeHist(cv2.cvtColor(roi_img, cv2.COLOR_BGR2GRAY))
    gray_eq[mask_hands > 0] = 0

    # 1. Harris Corner Detection
    # Cube has distinct grid structure with many corners. Hands are smooth (and now masked).
    gray_float = np.float32(gray_eq)
    dst = cv2.cornerHarris(gray_float, 2, 3, 0.04)

    # MASK BOTTOM of ROI (Timer/Mat often has patterns) BEFORE finding max
    # Exclude bottom 30%
    dst[int(h*0.7):, :] = 0

    # Threshold for an optimal value, it may vary depending on the image.
    # We want strong corners.
    vis_roi = roi_img.copy()

    # Create a binary image of corners
    mask_corners = np.zeros((h, w), np.uint8)
    # Lower threshold to find more faint corners in blur
    # Was 0.01, now 0.001
    # Note: dst.max() is now from the top 70% of image
    mask_corners[dst > 0.001 * dst.max()] = 255

    # Save debug
    cv2.imwrite("frames/roi_corners.png", mask_corners)

    # Note:    sigma_x = w / 5.0 # Tighter sigma (was w/3)
    sigma_x = w / 5.0 # Tighter sigma (was w/3)
    sigma_y = h / 5.0

    # Create Gaussian coordinates
    X_grid, Y_grid = np.meshgrid(np.arange(w), np.arange(h))
    gaussian_weights = np.exp(-((X_grid - w//2)**2 / (2 * sigma_x**2) + (Y_grid - h//2)**2 / (2 * sigma_y**2)))

    # Normalize weights to 0-1
    gaussian_weights = (gaussian_weights - gaussian_weights.min()) / (gaussian_weights.max() - gaussian_weights.min())

    # Apply weights to corner mask
    # This reduces the intensity of corners at the edges (cuffs)
    mask_corners_weighted = (mask_corners.astype(np.float32) * gaussian_weights).astype(np.uint8)

    # Debug: Check if we killed the edge corners
    non_zero_before = cv2.countNonZero(mask_corners)
    non_zero_after = cv2.countNonZero(mask_corners_weighted) # distinct from 0
    print(f"Gaussian Weighting applied. SigmaX={sigma_x:.1f}. NonZero pixels: {non_zero_before} -> {non_zero_after}")
    # Note: countNonZero counts anything > 0. But intensity is reduced.
    # Check max intensity at edge vs center? Hard to do quickly.

    # Use the WEIGHTED mask for dilation and heatmap
    # NOW THAT HANDS ARE MASKED, WE CAN BE AGGRESSIVE!
    # Bridge the gaps between stickers (grid lines).
    kernel_dilate_aggressive = cv2.getStructuringElement(cv2.MORPH_RECT, (30, 30))
    mask_corners_thick = cv2.dilate(mask_corners_weighted, kernel_dilate_aggressive, iterations=2)

    # Close any remaining small holes
    mask_corners_thick = cv2.morphologyEx(mask_corners_thick, cv2.MORPH_CLOSE, kernel_dilate_aggressive)

    # Blur to create density map.
    # Reduced to 51x51 to keep the blob tight around the cube.
    # The previous 201x201 was too spread out.
    heatmap = cv2.GaussianBlur(mask_corners_thick, (51, 51), 0)

    # Normalize to 0-255 range for consistent thresholding
    heatmap_norm = cv2.normalize(heatmap, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)

    # Apply ColorMap for User Visualization
    heatmap_color = cv2.applyColorMap(heatmap_norm, cv2.COLORMAP_JET)
    cv2.imwrite("frames/roi_heatmap.png", heatmap_color)

    # Calculate Hand Center (New Heuristic: Cube is between hands)
    hand_center_x = w // 2
    hand_center_y = h // 2

    if results.multi_hand_landmarks:
        all_landmarks_x = []
        all_landmarks_y = []
        for hand_landmarks in results.multi_hand_landmarks:
            for lm in hand_landmarks.landmark:
                all_landmarks_x.append(lm.x)
                all_landmarks_y.append(lm.y)

        if all_landmarks_x:
            # MediaPipe coords are normalized 0-1
            avg_x = sum(all_landmarks_x) / len(all_landmarks_x)
            avg_y = sum(all_landmarks_y) / len(all_landmarks_y)
            hand_center_x = int(avg_x * w)
            hand_center_y = int(avg_y * h)
            print(f"Hand Centric Prior: ({hand_center_x}, {hand_center_y})")

            # Debug: Draw Hand Center
            cv2.circle(vis_roi, (hand_center_x, hand_center_y), 10, (255, 255, 0), -1)

    # 3. REGION GROWING STRATEGY

    minVal, maxVal, minLoc, maxLoc = cv2.minMaxLoc(heatmap_norm)
    print(f"Heatmap Max Val (Norm): {maxVal}")

    # Lower thresholds to catch the edges of the now-clean cube blob
    # Re-enabled 0.1, 0.2 because 51x51 blur + solidity check is safe.
    # High thresholds only catch the "Red Face" (Brightest).
    # Low thresholds should catch the "Whole Cube".
    thresholds = [0.6, 0.5, 0.4, 0.3, 0.2, 0.1]

    # Search Center is now Hand Center (or Image Center if no hands)
    search_center_x = hand_center_x
    search_center_y = hand_center_y

    # Max dist is diagonal distance to corner from center?
    # Let's say max possible distance in ROI is sqrt(w^2 + h^2)
    max_dist_diag = np.sqrt(w**2 + h**2)

    candidate_history = []

    for thresh_ratio in thresholds:
        _, mask_density = cv2.threshold(heatmap_norm, thresh_ratio * maxVal, 255, cv2.THRESH_BINARY)

        # DEBUG: Save mask
        cv2.imwrite(f"frames/roi_mask_level_{thresh_ratio:.1f}.png", mask_density)

        contours, _ = cv2.findContours(mask_density, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        # Rank contours at this level
        level_candidates = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            x, y, bw, bh = cv2.boundingRect(cnt)
            ar = float(bw)/bh

            if area < 2000: continue

            # Stricter AR to ensure we get the WHOLE cube (approx square)
            # Relaxed slightly to 0.6 - 1.6 to allow for perspective/minor merges
            if ar < 0.6 or ar > 1.6:
                # print(f"  Rejecting AR {ar:.2f} Area={area}")
                continue

            cx = x + bw // 2
            cy = y + bh // 2

            # Distance from HAND CENTER
            dist = np.sqrt((cx - search_center_x)**2 + (cy - search_center_y)**2)

            # Penalize distance more heavily to reject sleeves at the edges
            # Was power 2, now power 4.
            # If dist is 0.5 * max_dist, score becomes (0.5)^4 = 0.0625 (was 0.25)
            position_score = (1.0 - (dist / max_dist_diag)) ** 4

            # Use Mean Density of the *original* heatmap within this new contour
            mask_cnt = np.zeros((h, w), np.uint8)
            cv2.drawContours(mask_cnt, [cnt], -1, 255, -1)
            mean_val = cv2.mean(heatmap_norm, mask=mask_cnt)[0]

            # Revised Scoring:
            # We want high density (Mean) and sufficient size, but NOT huge diffuse halos.
            # Using log(area) or weaker power to prevent huge blobs from winning just by size.
            # NEW: Solidity = Area / (bw * bh). Cube should be solid (~0.8-1.0). Halo is sparse.
            solidity = area / float(bw * bh)

            # Dampen area influence further: area^0.3 instead of 0.5
            score = mean_val * position_score * (area ** 0.3) * (solidity ** 2)

            level_candidates.append({'score': score, 'cnt': cnt, 'rect': (x, y, bw, bh), 'area': area, 'mean': mean_val, 'solidity': solidity, 'level': thresh_ratio, 'mask': mask_density})

        # Add all valid candidates from this level to history
        candidate_history.extend(level_candidates)

    # Sort ALL candidates globally by SCORE to find the "Anchor" (Best Core)
    candidate_history.sort(key=lambda x: x['score'], reverse=True)

    if candidate_history:
        best_core = candidate_history[0]
        print(f"Best Core Candidate: Level {best_core['level']} Area={best_core['area']} Score={best_core['score']:.2f}")

        bx, by, bbw, bbh = best_core['rect']
        core_cx = bx + bbw // 2
        core_cy = by + bbh // 2
        print(f"Core Center: ({core_cx}, {core_cy})")

        # --- CORE EXPANSION STRATEGY ---
        # The Core is likely just the Red face (Level 0.6).
        # We want to find a larger candidate (Level 0.3 etc.) that *contains* this Core.

        best_container = best_core

        for cand in candidate_history:
            if cand == best_core: continue

            # Check if this candidate contains the Core Center
            cx, cy, cw, ch = cand['rect']
            contains_core = (cx <= core_cx <= cx + cw) and (cy <= core_cy <= cy + ch)
            print(f"Checking Cand Level {cand['level']} Area={cand['area']} Rect={cand['rect']} ContainsCore={contains_core}")

            if contains_core:
                # It contains the core!
                # Is it "better"? We want the LARGEST valid container.
                # (All candidates in history are already AR-filtered).

                # We also want to avoid the "Sleeve" if it somehow passed filter.
                # But our AR filter (0.75 - 1.35) and Hand-Priority score should have filtered sleeves.
                # Wait, if score is low, it's at the bottom of the list.
                # But we are iterating the list.

                if cand['area'] > best_container['area']:
                    # Only accept if it's not MASSIVELY bigger than expected?
                    # Cube is maybe 40k pixels? 466k is definitely sleeve.
                    # Let's cap the expansion area to e.g. 5x the Core Area?
                    if cand['area'] < 100000: # Hand-wavey limit. 466k is too big. 26k is good.
                        print(f"  Promoting Container: Level {cand['level']} Area={cand['area']}")
                        best_container = cand
                    else:
                        print(f"  Rejecting Monster Container: Level {cand['level']} Area={cand['area']}")

        print(f"Final Selection: Level {best_container['level']} Area={best_container['area']}")
        grid_rect = best_container['rect']
        x, y, bw, bh = grid_rect
        cv2.rectangle(vis_roi, (x, y), (x+bw, y+bh), (0, 255, 0), 4)

    else:
        # print("No candidates found.")
        grid_rect = None

    cv2.imwrite("frames/roi_structure_detected.png", vis_roi)
    return grid_rect

if __name__ == "__main__":
    # Test run
    img_path = "frames/45.png"
    roi, bbox = detect_cube(img_path, "frames/44.png")

    if roi is not None and bbox is not None:
        print(f"Detection successful. ROI shape: {roi.shape}")
        print(f"Global Cube BBox: {bbox}")

        # Visualize the Key Sampling Points relative to BBox
        gx, gy, gw, gh = bbox

        # Heuristic Ratios (Calibrating based on BBox)
        # B-Face (White/Front?): Roughly Center-Left of BBox
        # R-Face (Red/Right?): Roughly Right of BBox

        # Facelet 46 (B Top)
        p_b_top = (int(gx + gw * 0.35), int(gy + gh * 0.35))
        # Facelet 47 (B Left)
        p_b_left = (int(gx + gw * 0.20), int(gy + gh * 0.50))
        # Facelet 45 (B Right)
        p_b_right = (int(gx + gw * 0.50), int(gy + gh * 0.50))

        # Facelet 13 (R Center)
        p_r_center = (int(gx + gw * 0.75), int(gy + gh * 0.60))

        debug_img = cv2.imread(img_path)
        if debug_img is None: debug_img = np.zeros((1080, 1920, 3), np.uint8)

        cv2.rectangle(debug_img, (gx, gy), (gx+gw, gy+gh), (0, 255, 0), 3)

        cv2.circle(debug_img, p_b_top, 8, (255, 255, 255), -1) # White
        cv2.putText(debug_img, "B_Top", p_b_top, cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,0), 1)

        cv2.circle(debug_img, p_b_left, 8, (255, 0, 0), -1) # Blue (for B-Left)
        cv2.putText(debug_img, "B_Left", p_b_left, cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)

        cv2.circle(debug_img, p_b_right, 8, (0, 255, 0), -1) # Green (for B-Right)
        cv2.putText(debug_img, "B_Right", p_b_right, cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,0), 1)

        cv2.circle(debug_img, p_r_center, 8, (0, 0, 255), -1) # Red (for R-Center)
        cv2.putText(debug_img, "R_Center", p_r_center, cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)

        cv2.imwrite("frames/debug_sampling_points.png", debug_img)
        print("Saved frames/debug_sampling_points.png for calibration.")
