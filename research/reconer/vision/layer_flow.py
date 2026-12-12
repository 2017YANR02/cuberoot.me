"""Upper-layer timing from local RGB motion when sticker identities disappear."""

import cv2
import numpy as np


def sticker_region(rgb):
    hue, saturation, value = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    cool = (hue >= 35) & (hue < 141) & (saturation > 86) & (value > 42)
    warm = ((hue < 35) | (hue > 160)) & (saturation > 152) & (value > 52)
    width = 2 * round(min(hue.shape) * .10) + 1
    densities = [cv2.boxFilter(mask.astype(np.float32), -1, (width, width)) for mask in (cool, warm)]
    overlap = np.minimum(*densities)
    if overlap.max() < .025:
        return None
    y, x = np.unravel_index(overlap.argmax(), hue.shape)
    yy, xx = np.ogrid[:hue.shape[0], :hue.shape[1]]
    nearby = (xx-x)**2 + (yy-y)**2 <= width**2
    colored = (cool | warm) & nearby
    coordinates = np.column_stack(np.nonzero(colored))
    if len(coordinates) < 30:
        return None
    low, high = np.percentile(coordinates, [5, 95], axis=0)
    pitch = max(1., max(high-low) / 3)
    white = (saturation < 45) & (value > 147)
    return np.uint8(colored | (white & nearby)), pitch


def layer_speed(rgb, next_rgb):
    """Estimate only relative speed. Corner tracks do not identify fingers or stickers."""
    region = sticker_region(rgb)
    if region is None:
        return None
    mask, pitch = region
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    next_gray = cv2.cvtColor(next_rgb, cv2.COLOR_RGB2GRAY)
    corners = cv2.goodFeaturesToTrack(gray, 100, .012, max(2, round(pitch*.22)),
                                     mask=cv2.dilate(mask, np.ones((3, 3), np.uint8)), blockSize=3)
    if corners is None or len(corners) < 10:
        return None
    lk = dict(winSize=(9, 9), maxLevel=2)
    forward, seen, _ = cv2.calcOpticalFlowPyrLK(gray, next_gray, corners, None, **lk)
    back, returned, _ = cv2.calcOpticalFlowPyrLK(next_gray, gray, forward, None, **lk)
    round_trip = np.linalg.norm(back-corners, axis=2).ravel()
    valid = (seen & returned).ravel().astype(bool) & (round_trip < max(.6, .055*pitch))
    src, dst = corners[valid, 0], forward[valid, 0]
    if len(src) < 10:
        return None

    lower = src[:, 1] >= np.median(src[:, 1])
    if lower.all():
        return None
    matrix, inliers = cv2.estimateAffinePartial2D(src[lower], dst[lower], method=cv2.RANSAC,
                                                  ransacReprojThreshold=max(.45, .045*pitch))
    if matrix is None or inliers.sum() < max(4, .55*lower.sum()):
        return None
    support = src[lower][inliers.ravel().astype(bool)]
    if cv2.contourArea(cv2.convexHull(support)) < .35*pitch**2:
        return None

    # Subtract the supported body's translation, in-plane roll and scale.
    upper = src[~lower]
    motion = (dst[~lower] - upper @ matrix[:, :2].T - matrix[:, 2]) / pitch
    speed = np.linalg.norm(motion, axis=1)
    distance = np.linalg.norm(upper[:, None]-upper[None, :], axis=2) / pitch
    difference = np.linalg.norm(motion[:, None]-motion[None, :], axis=2)
    neighbors = (distance < 1.65) & (difference < .055 + .35*speed[:, None])
    clusters = [np.median(speed[group]) for group in neighbors
                if group.sum() >= 3 and np.ptp(upper[group], axis=0).max() > .40*pitch]
    return float(max(clusters)) if clusters else None
