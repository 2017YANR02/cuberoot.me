"""Recover a gradual start from moving stickers and an anatomically identified pad."""
from functools import lru_cache

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_occluded_contact import tracked_joints
from opening_precontact import DIGITS, chain, native_proposals, rim_contact_context
from opening_sticker_body import sticker_tracks, surface_fit


def adjacent_travel(tracks):
    if tracks is None:
        return None
    src, dst, pitch = tracks
    upper = src[:, 1] < np.median(src[:, 1])
    lower = src[:, 1] >= np.percentile(src[:, 1], 65)
    body = surface_fit(src[lower], dst[lower], pitch)
    if body is None or upper.sum() < 8:
        return None
    residual = np.linalg.norm(dst - src @ body[:, :2].T - body[:, 2], axis=1) / pitch
    left = src[:, 0] <= np.median(src[upper, 0])
    patches = [residual[upper & left], residual[upper & ~left]]
    if min(map(len, patches)) < 3:
        return None
    noise = np.median(residual[lower])
    signal = min(np.median(patch) for patch in patches)
    return float(signal) if noise <= .026 and signal >= 1.75 * noise else 0.


def sustained_start(frames, first, peak):
    @lru_cache(None)
    def motion(i, lag):
        return adjacent_travel(sticker_tracks(frames[i-lag], frames[i+1]))

    def supported(i, threshold):
        return all((motion(i, lag) or 0.) >= threshold for lag in (3, 4))

    candidates = []
    for i in range(max(5, first, peak-14), peak-3):
        if not supported(i, .030) or supported(i-1, .030):
            continue
        if not all(supported(t, .027) for t in (i+1, i+2)):
            continue
        # Re-acquisition during rapid motion can fail on one reference. Require
        # the acceleration and a connected path to the original release on either.
        strength = [max(motion(t, lag) or 0. for lag in (3, 4)) for t in range(i+1, peak)]
        if max(strength[:5]) >= .065 and min(strength) >= .023:
            candidates.append(i)
    return candidates[0] if len(candidates) == 1 else None


def registered_digit(crop, label, view, size):
    """Match both proximal chains to a physical hand, independently of crop chirality."""
    def roots(pose, hand):
        return np.array([chain(pose, hand+num, size)[:2] for num in ('2', '3')])

    sample = roots(crop, label[0])
    if not np.isfinite(sample).all():
        return None
    matches = []
    for hand in ('L', 'R'):
        ref = roots(view, hand)
        if not np.isfinite(ref).all():
            continue
        a, b = sample[:, 1]-sample[:, 0], ref[:, 1]-ref[:, 0]
        lengths = np.linalg.norm(b, axis=1)
        cosine = (a*b).sum(axis=1) / np.maximum(1., np.linalg.norm(a, axis=1)*lengths)
        if min(cosine) > .80 and np.all(np.linalg.norm(sample[:, 0]-ref[:, 0], axis=1) < .55*lengths):
            matches.append(hand+label[1])
    return matches[0] if len(matches) == 1 else None


def sticker_plane(first, last):
    tracks = sticker_tracks(first, last)
    if tracks is None:
        return None
    context = rim_contact_context(first, last, tracks=tracks)
    if context is None:
        return None
    src, dst, pitch = tracks

    def colored(points, mask):
        x, y = points.round().astype(int).T
        height, width = mask.shape
        visible = (x >= 0) & (x < width) & (y >= 0) & (y < height)
        fraction = cv2.boxFilter(mask.astype('float32'), -1, (5, 5))
        return visible & (fraction[y.clip(0, height-1), x.clip(0, width-1)] > .28)

    keep = colored(src, context[3]) & colored(dst, context[-1][1])
    if keep.sum() < 10:
        return None
    upper = keep & (src[:, 1] <= np.percentile(src[keep, 1], 45))
    points = src[upper]
    if len(points) < 6:
        return None
    affine, mask = cv2.estimateAffine2D(points, dst[upper], method=cv2.RANSAC,
                                        ransacReprojThreshold=max(.45, .035*pitch))
    if affine is None:
        return None
    inliers = points[mask.ravel().astype(bool)]
    if len(inliers) < max(6, .6*len(points)) or cv2.contourArea(cv2.convexHull(inliers)) < .6*pitch**2:
        return None
    return context, affine, inliers


def follows_plane(plane, pad):
    (body, pitch, skin, _, _, gray, nxt, end_masks), layer, stickers = plane
    if np.linalg.norm(stickers-pad, axis=1).min() > 1.6*pitch:
        return False
    delta = (layer-body) @ np.append(pad, 1.)
    speed = np.linalg.norm(delta)
    if speed < .04*pitch:
        return False
    y, x = np.nonzero(skin)
    near = np.hypot(x-pad[0], y-pad[1]) < .55*pitch
    points = np.float32(np.c_[x[near], y[near]][::3, None])
    if len(points) < 5:
        return False
    args = dict(winSize=(7, 7), maxLevel=2)
    fwd, valid, _ = cv2.calcOpticalFlowPyrLK(gray, nxt, points, None, **args)
    back, seen, _ = cv2.calcOpticalFlowPyrLK(nxt, gray, fwd, None, **args)
    h, w = skin.shape
    xx, yy = fwd[:, 0].round().astype(int).T
    good = ((valid & seen).ravel().astype(bool) & (np.linalg.norm(back-points, axis=2).ravel() < .6)
            & (xx>=0) & (xx<w) & (yy>=0) & (yy<h) & end_masks[0][yy.clip(0,h-1), xx.clip(0,w-1)])
    if good.sum() < max(5, .45*len(points)):
        return False
    flow = np.median((fwd[:, 0]-points[:, 0] @ body[:, :2].T-body[:, 2])[good], axis=0)
    return np.linalg.norm(flow-delta) < .6*speed


def launch_driver(frames, paths, start, *, full=None):
    if full is None:
        full = native_proposals(paths)
    if not full:
        return None
    crops = native_proposals(paths, split=True)
    views = [{**full.get(f.stem, {}), **crops.get(f.stem, {})} for f in paths]
    size = np.array(frames[0].shape[1::-1])
    gray = [cv2.cvtColor(f, cv2.COLOR_RGB2GRAY) for f in frames]
    votes = {}
    for i in range(start-2, min(start+5, len(frames)-1)):
        pads = []
        for key, pose in views[i].items():
            for label in DIGITS:
                joints = chain(pose, label, size)
                if not np.isfinite(joints).all():
                    continue
                before = max(0, min(start-2, i-1))
                old = views[before].get(key, {})
                digit = registered_digit(pose, label, views[i].get('original', {}), size)
                if not digit or registered_digit(old, label, views[before].get('original', {}), size) != digit:
                    continue
                earlier = chain(old, label, size)[:3]
                if np.isfinite(earlier).all() and tracked_joints(gray[before], gray[i], earlier[None], joints[None, :3],
                        max(2., .55*np.linalg.norm(joints[1]-joints[0]))).sum() >= 2:
                    pads.append((digit, .7*joints[3]+.3*joints[2]))
        if not pads:
            continue
        for j in range(max(start+1, i+1), min(i+6, len(frames))):
            plane = sticker_plane(frames[i], frames[j])
            if plane is None:
                continue
            for digit, pad in pads:
                if follows_plane(plane, pad):
                    votes.setdefault(digit, set()).add(i)
    active = [d for d, times in votes.items() if min(times) <= start and max(times) > start]
    if len(active) == 1 and all(len(t) < 2 for d, t in votes.items() if d != active[0]):
        return active[0]
    return None


def review_first_slip(obs, result):
    onset = result.get('onset')
    hand = result.get('bilateralReview', {}).get('hand')
    if not onset or not result['driver'] or not hand or max(hand) or obs.get('corner_start') or obs.get('measured'):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    peak = len(prefix) + int(np.searchsorted(obs['numbers'], onset[0]))
    lo = max(0, peak-18)
    paths = paths[lo:peak+2]
    if len(paths) < 11 or any(int(b.stem)-int(a.stem) != 1 for a,b in zip(paths, paths[1:])):
        return result
    frames = [load_rgb(f) for f in paths]
    start = sustained_start(frames, len(prefix)-lo, peak-lo)
    if start is None:
        return result
    begin, end = start-3, min(len(paths), start+7)
    digit = launch_driver(frames[begin:end], paths[begin:end], start-begin)
    if not digit:
        return result
    return dict(result, onset=[int(p.stem) for p in paths[start:start+2]], driver=digit,
                firstSlipReview=dict(previousOnset=onset, previousDriver=result['driver']))
