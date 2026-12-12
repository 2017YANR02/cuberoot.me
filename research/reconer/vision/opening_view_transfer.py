"""Additional hand placements and body-relative onset evidence for opening clips."""
import cv2
import numpy as np

from opening_bilateral import PHASES, view_layout, view_distance
from opening_pair_review import DIGITS


def sustained_relative_start(speeds):
    """Find a quiet-to-moving transition supported by multiple body-compensated intervals."""
    for i in range(3, len(speeds) - 3):
        quiet = speeds[i-3:i]
        if any(s is None or s > .025 for s in quiet):
            continue
        window = speeds[i:i+4]
        if window[0] is None or window[0] < .035:
            continue
        if sum(s is not None and s > .045 for s in speeds[:i]) >= 2:
            continue
        if max((s or 0) for s in window) < .12 or sum(s is not None and s >= .065 for s in window) < 3:
            continue
        return i-1 if quiet[-1] > .02 and quiet[-1] > 2*min(quiet[:-1]) else i
    return None


def sparse_relative_start(speeds):
    # Intermittently visible corners can confirm a launch when the moving
    # finger itself can also be recovered at this placement.
    for i in range(3, len(speeds)-5):
        if speeds[i] is None or speeds[i] < .055:
            continue
        if any(s is None or s > .025 for s in speeds[i-3:i]):
            continue
        if any(s is not None and s > .045 for s in speeds[:i]):
            continue
        observed = [s for s in speeds[i:i+7] if s is not None and s >= .03]
        if len(observed) >= 3 and max(observed) >= .08:
            return i
    return None


def local_release(obs, start):
    motion = obs['motion']
    for i in range(max(2,start-3), min(len(motion)-2,start+2)):
        travel, counts = motion[i-2:i+1, 3:5].T
        # The older rest interval may lose both centers. In that case require
        # an independent corner measurement of the resting body.
        rest = obs['launch_speeds'][i-2]
        older_rest = travel[0] <= .03 if counts[0] else rest is not None and rest <= .02
        if not older_rest or min(counts[1:]) < 1 or travel[1] > .03 or travel[2] < .075:
            continue
        speeds = obs['launch_speeds'][i:i+5]
        if any(s is not None and s >= .11 for s in speeds):
            return i
    return None


def camera_contrasts(query, poses, finger_masks, grid, flow):
    # All four explanations share the same warp and support pixels. Independent
    # warps could make a neighboring finger look equally plausible.
    mean = poses.mean(axis=0)
    field = grid + flow.calc(mean[0].astype(np.uint8), query[0], None)
    aligned = np.float32([cv2.remap(frame, field, None, cv2.INTER_LINEAR,
                                     borderMode=cv2.BORDER_REPLICATE) for frame in query])
    region = finger_masks.max(axis=(0, 2)).astype(np.float32)/255
    def contrast(observed, refs, surface):
        weight = np.minimum(np.ptp(refs, axis=0), 64.) * surface
        distances = (weight * np.abs(refs - observed)).sum(axis=(1, 2, 3))
        scale = (weight * (12. + np.ptp(refs, axis=0))).sum()
        return (distances.mean()-distances) / max(scale, 1.)
    refs = poses.astype(np.float32)
    shape = contrast(aligned, refs, region)
    motion = contrast(np.diff(aligned,axis=0), np.diff(refs,axis=1),
                      np.maximum(region[1:],region[:-1]))
    return shape, motion


def placed_driver(obs, start, extra, original_bank):
    frames = obs['registration']
    if start < 0 or start + PHASES[-1] >= len(frames):
        return None
    query = np.uint8([frames[j] for j in start + PHASES])
    layout = view_layout(query)
    error = np.abs(extra['layouts'].astype(np.int16) - layout).mean(axis=(2,3,4)).min(axis=1)
    near = np.argsort(error)[:3]
    # Only apply the additional references in the part of the appearance space
    # they cover better than the original references.
    if error[near[1]] > extra['view_cut'] or error[near[0]] >= .8 * view_distance(layout, original_bank['layouts']):
        return None
    yy, xx = np.indices(query.shape[1:], dtype=np.float32)
    grid = np.dstack([xx, yy])
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    flow.setFinestScale(0)
    votes = np.array([camera_contrasts(query, extra['images'][j], extra['fingers'][j], grid, flow)
                      for j in near])
    shape, motion = np.median(votes, axis=0)
    best = int(shape.argmax())
    if motion.argmax() != best or sum(row[0].argmax()==best for row in votes) < 2:
        return None
    rivals = np.arange(len(DIGITS)) != best
    if shape[best]-shape[rivals].max() < .04 or motion[best]-motion[rivals].max() < .015:
        return None
    return DIGITS[best]
