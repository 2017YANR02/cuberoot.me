"""Propose an unreported opening from two moving sticker regions and a contacting finger."""
from functools import lru_cache

import cv2
import numpy as np

from joint_crops import load_rgb
from layer_flow import sticker_region
from opening_first_slip import adjacent_travel, launch_driver, registered_digit
from opening_occluded_contact import tracked_joints
from opening_precontact import DIGITS, chain, material_masks, native_proposals
from opening_sticker_body import sticker_tracks, surface_fit


def color_plane(first, last):
    """Track color-channel corners on the held body and the exposed moving face."""
    seed = sticker_region(first)
    if seed is None:
        return None
    region, pitch = seed
    y, x = np.nonzero(region)
    skin, _ = material_masks(first)
    yy, xx = np.ogrid[:first.shape[0], :first.shape[1]]
    local = (abs(xx-np.median(x)) < 4*pitch) & (abs(yy-np.median(y)) < 4*pitch)
    # Saturated red/orange and cooler hues identify the extent of the cube.
    hue, sat, val = cv2.cvtColor(first, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    y, x = np.nonzero(local & (val > 44) & (((hue > 32) & (hue < 145) & (sat > 80)) | (sat > 163)))
    if len(y) < 30:
        return None
    hull = cv2.convexHull(np.int32(np.c_[x, y]))
    mask = np.zeros_like(region)
    cv2.fillConvexPoly(mask, hull, 1)
    mask[skin] = 0
    corners = []
    for channel in (cv2.cvtColor(first, cv2.COLOR_RGB2GRAY), first[:, :, 1], first[:, :, 2]):
        found = cv2.goodFeaturesToTrack(np.ascontiguousarray(channel), 180, .003, 2, mask=mask)
        if found is not None:
            corners.extend(found[:, 0])
    if len(corners) < 12:
        return None
    points = np.unique(np.float32(corners), axis=0)[:, None]
    args = dict(winSize=(9, 9), maxLevel=2)
    forward, seen, _ = cv2.calcOpticalFlowPyrLK(first, last, points, None, **args)
    back, valid, _ = cv2.calcOpticalFlowPyrLK(last, first, forward, None, **args)
    good = (seen & valid).ravel().astype(bool) & (np.linalg.norm(back-points, axis=2).ravel() < .7)
    src, dst = points[good, 0], forward[good, 0]
    lower = src[:, 1] > np.percentile(y, 65)
    upper = src[:, 1] < np.percentile(y, 40)
    body = surface_fit(src[lower], dst[lower], pitch)
    if body is None or upper.sum() < 6:
        return None
    layer, inliers = cv2.estimateAffine2D(src[upper], dst[upper], method=cv2.RANSAC,
                                         ransacReprojThreshold=max(.45, .03*pitch))
    if layer is None:
        return None
    upper[upper] = inliers.ravel().astype(bool)
    supported = src[upper]
    if len(supported) < 6 or np.ptp(supported[:, 0]) < pitch:
        return None
    residual = np.linalg.norm(dst-src @ body[:, :2].T-body[:, 2], axis=1)/pitch
    left = src[:, 0] < np.median(supported[:, 0])
    regions = [residual[upper & left], residual[upper & ~left]]
    if min(map(len, regions)) < 2:
        return None
    signal = min(np.median(v) for v in regions)
    noise = np.median(residual[lower])
    strength = float(signal) if noise <= .026 and signal >= 1.75*noise else 0.
    return strength, layer, body, pitch, supported


def first_departure(first, last, measurements):
    """Require two reference exposures, three moving intervals, and subsequent acceleration."""
    def peak(i):
        return max(measurements(i))

    for i in range(first, last-4):
        values = measurements(i)
        if sum(v >= .030 for v in values) < 2 or sum(v >= .030 for v in measurements(i-1)) >= 2:
            continue
        if min(peak(i+1), peak(i+2)) < .027:
            continue
        following = [peak(t) for t in range(i+1, min(last, i+7))]
        if max(following) >= .08 and sum(v >= .055 for v in following) >= 2:
            return i
    return None


def continued_travel(frames, start):
    """Reject a rocking grip whose accumulated drift mimics a slow departure."""
    steps = []
    for i in range(start, min(start+9, len(frames)-1)):
        a, b = frames[i:i+2]
        sparse = adjacent_travel(sticker_tracks(a, b)) or 0.
        plane = color_plane(a, b)
        steps.append(max(sparse, plane[0] if plane is not None else 0.))
    # Multi-reference displacements can count the same small deflection repeatedly.
    # Confirm travel in disjoint exposure pairs, across more than one instant.
    return sum(min(v, .10) for v in steps) >= .20 and sum(v >= .035 for v in steps) >= 3


def tracked_rim_driver(frames, paths, start, full):
    """Confirm a visible anatomical pad against the motion of nearby sticker corners."""
    size = np.array(frames[0].shape[1::-1])
    poses = [full.get(path.stem, {}).get('original', {}) for path in paths]
    if not any(poses):
        return None
    grays = [cv2.cvtColor(f, cv2.COLOR_RGB2GRAY) for f in frames]
    skin = [material_masks(f)[0].astype('float32') for f in frames]
    votes = {}
    before = start-2
    for i in range(before, start+3):
        for j in range(max(i+1, start+2), min(i+6, len(frames))):
            plane = color_plane(frames[i], frames[j])
            if plane is None:
                continue
            strength, layer, body, pitch, stickers = plane
            if strength < .055:
                continue
            for digit in DIGITS:
                sequence = [chain(poses[t], digit, size) for t in (before, i, j)]
                if not all(np.isfinite(q).all() for q in sequence):
                    continue
                initial, joints, final = sequence
                if registered_digit(poses[i], digit, poses[before], size) != digit:
                    continue
                tolerance = max(2., .5*np.linalg.norm(initial[0]-initial[1]))
                if tracked_joints(grays[before], grays[i], initial[None, :3], joints[None, :3], tolerance).sum() < 2:
                    continue
                pad, dest = [.7*q[-1]+.3*q[-2] for q in (joints, final)]
                if min(cv2.getRectSubPix(skin[t], (5, 5), tuple(pt)).mean()
                       for t, pt in ((i, pad), (j, dest))) < .50:
                    continue
                if np.min(np.linalg.norm(stickers-pad, axis=1)) > .50*pitch:
                    continue
                pos = np.append(pad, 1.)
                expected = (layer-body) @ pos
                if np.linalg.norm(expected) < .12*pitch:
                    continue
                if np.linalg.norm(dest-layer @ pos) < .4*np.linalg.norm(expected):
                    votes.setdefault(digit, set()).add(i)
    active = [d for d, times in votes.items() if min(times) <= start and max(times) > start]
    if len(active) == 1 and all(len(times) < 2 for d, times in votes.items() if d != active[0]):
        return active[0]
    return None


def review_missing_turn(obs, result):
    if result.get('onset') is not None or not obs.get('rgb_paths'):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    if len(paths) < 11 or any(int(b.stem)-int(a.stem) != 1 for a, b in zip(paths, paths[1:])):
        return result
    frames = [load_rgb(f) for f in paths]
    # Cheap veto for static frames before optical flow. A positive signal here
    # only enables measurement and cannot create an event.
    def changed(i):
        a, b = frames[i-2][::3, ::3], frames[i+2][::3, ::3]
        return np.mean(cv2.absdiff(a, b).max(axis=2) > 12) >= .012

    first = max(5, len(prefix))
    last = len(paths)-1
    moving = {i for i in range(first-1, last) if any(changed(t) for t in
              range(max(2, i), min(i+5, last-1)))}
    if not moving:
        return result

    def starts(dense):
        @lru_cache(None)
        def measurements(i):
            if i not in moving:
                return (0.,)
            values = []
            for lag in (0, 2, 3, 4):
                a, b = frames[i-lag], frames[i+1]
                if dense:
                    plane = color_plane(a, b)
                    values.append(plane[0] if plane is not None else 0.)
                else:
                    values.append(adjacent_travel(sticker_tracks(a, b)) or 0.)
            return values
        return first_departure(first, last, measurements)

    candidates = {starts(dense) for dense in (False, True)}
    for start in sorted(i for i in candidates if i is not None):
        begin, end = start-3, min(len(paths), start+7)
        images, clips = frames[begin:end], paths[begin:end]
        full = native_proposals(clips)
        if not full:
            continue
        digit = launch_driver(images, clips, 3, full=full) or tracked_rim_driver(images, clips, 3, full)
        if digit:
            if not continued_travel(frames, start):
                return result
            return dict(result, onset=[int(f.stem) for f in paths[start:start+2]], driver=digit,
                        stickerProposal=dict(evidence='relative-sticker-motion-and-pad'))
    return result
