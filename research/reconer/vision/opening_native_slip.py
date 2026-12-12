"""Localize a previously detected turn using the corresponding native video exposures."""

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_early_contact import possible_late_peak
from opening_first_slip import launch_driver, registered_digit
from opening_occluded_contact import tracked_joints
from opening_precontact import chain, native_proposals
from opening_sticker_proposal import tracked_rim_driver


def eligible(result):
    # A pad-only review identifies a digit without providing an independent time.
    bare = {k: v for k, v in result.items() if k != 'padFollowReview'}
    return possible_late_peak(bare) and (result['driver'] is None or 'padFollowReview' in result)


def native_frames(video, roi, paths):
    """Only accept original exposures whose downsample agrees with the scoring RGB."""
    cap = cv2.VideoCapture(str(video))
    images = []
    try:
        if not cap.isOpened() or not cap.set(cv2.CAP_PROP_POS_FRAMES, int(paths[0].stem)):
            return []
        for path in paths:
            ok, image = cap.read()
            if not ok:
                return []
            if roi is not None:
                x, y, w, h = roi
                if min(x, y) < 0 or min(w, h) <= 0 or x+w > image.shape[1] or y+h > image.shape[0]:
                    return []
                image = image[y:y+h, x:x+w]
            small = cv2.imread(str(path))
            if small is None or min(np.array(image.shape[:2])/small.shape[:2]) < 2:
                return []
            reduced = cv2.resize(image, small.shape[1::-1], interpolation=cv2.INTER_AREA)
            if not np.array_equal(small, reduced):
                return []
            images.append(image.copy())
    finally:
        cap.release()
    return images


def sticker_corners(bgr, gray):
    hue, sat, val = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).transpose(2, 0, 1)
    bright = (sat > 170) & (val > 65)
    y, x = np.nonzero(bright)
    if len(y) < 100:
        return None
    lo, hi = np.percentile(np.c_[x, y], [2, 98], axis=0)
    span = max(hi-lo)
    if span < 80:
        return None
    yy, xx = np.ogrid[:gray.shape[0], :gray.shape[1]]
    local = ((xx >= int(lo[0]-.1*span)) & (xx < int(hi[0]+.1*span))
             & (yy >= int(lo[1]-.1*span)) & (yy < int(hi[1]+.1*span)))
    color = bright | ((sat > 75) & (hue > 28) & (hue < 143) & (val > 55))
    mask = cv2.dilate((local & color).astype('uint8'), np.ones((5, 5), np.uint8))
    points = cv2.goodFeaturesToTrack(gray, 220, .009, max(4., span/65), mask=mask)
    if points is None or len(points) < 20:
        return None
    return points[:, 0], span


def native_crossing(images, gray, ref, end, short):
    features = sticker_corners(images[ref], gray[ref])
    if features is None:
        return None
    points, span = features
    lower = points[:, 1] > np.percentile(points[:, 1], 62)
    upper = points[:, 1] < np.percentile(points[:, 1], 48)
    def residual(t):
        args = dict(winSize=(15, 15), maxLevel=3)
        dest, seen, _ = cv2.calcOpticalFlowPyrLK(gray[ref], gray[t], points, None, **args)
        back, valid, _ = cv2.calcOpticalFlowPyrLK(gray[t], gray[ref], dest, None, **args)
        good = (seen & valid).ravel().astype(bool) & (np.linalg.norm(back-points, axis=1) < 1.)
        keep = lower & good
        if keep.sum() < 6:
            return None
        body, mask = cv2.estimateAffinePartial2D(points[keep], dest[keep], ransacReprojThreshold=1.5)
        if body is None or mask.sum() < 6:
            return None
        delta = np.linalg.norm(dest - (points @ body[:, :2].T + body[:, 2]), axis=1)
        delta[~good] = np.nan
        return delta

    final = residual(end)
    if final is None:
        return None
    threshold = max(2., (.009 if short else .005)*span)
    # The held region must resolve displacement smaller than this departure.
    # A good fit to a few corners alone can hide rocking or a split body plane.
    body_errors = final[lower & np.isfinite(final)]
    if len(body_errors) < 6 or np.median(body_errors) >= threshold:
        return None
    moving = upper & (final > max(5., .025*span))
    if moving.sum() < 6 or np.ptp(points[moving, 0]) < .13*span:
        return None
    left = points[:, 0] < np.median(points[moving, 0])
    patches = [moving & left, moving & ~left]
    curve = []
    for t in range(ref+1, end+1):
        travel = final if t == end else residual(t)
        if travel is None:
            return None
        samples = [travel[patch & np.isfinite(travel)] for patch in patches]
        if min(map(len, samples)) < 3:
            return None
        # During a short disputed interval insist on movement on both sides
        # of the tracked patch. Earlier departures can accumulate more gradually.
        curve.append(min(np.median(v) for v in samples) if short else np.median(np.concatenate(samples)))
    for i in range(1, len(curve)-2):
        if curve[i-1] < threshold <= min(curve[i:i+3]) and curve[-1] >= 2.5*threshold:
            return ref+i
    return None


def contact_at(paths, start, peak):
    full = native_proposals(paths)
    if not full:
        return None
    def digit_at(i):
        subset = paths[i-3:i+7]
        if i < 3 or len(subset) < 7:
            return None
        frames = [load_rgb(f) for f in subset]
        return launch_driver(frames, subset, 3, full=full) or tracked_rim_driver(frames, subset, 3, full)

    digit = digit_at(start)
    if not digit and peak-start <= 3:
        digit = digit_at(peak)
    if not digit:
        return None

    # Support hands often move with the cube. A contacting chain must keep
    # both its pad track and its anatomical side in a second view at departure.
    subset = paths[start:start+2]
    crops = native_proposals(subset, split=True)
    previous = None
    for t in range(start-1, peak+1):
        path = paths[t]
        rgb = load_rgb(path)
        size = np.array(rgb.shape[1::-1])
        view = full.get(path.stem, {})
        original = view.get('original', {})
        joints = chain(original, digit, size)
        if not np.isfinite(joints).all():
            return None
        if t in (start, start+1):
            alternatives = [view.get('reflected', {}), *crops.get(path.stem, {}).values()]
            if not any(registered_digit(other, digit, original, size) == digit for other in alternatives):
                return None
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        if previous is not None:
            old_gray, old = previous
            tol = max(2., .45*np.linalg.norm(old[1]-old[0]))
            matched = tracked_joints(old_gray, gray, old[None], joints[None], tol)[0]
            if matched[:3].sum() < 2 or not matched[3]:
                return None
        previous = gray, joints
    return digit


def review_native_slip(obs, result, video, roi):
    if not eligible(result):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    peak = len(prefix) + int(np.searchsorted(obs['numbers'], result['onset'][0]))
    corner = obs.get('corner_start')
    short = corner is not None
    if short and (not obs.get('measured') or corner[0] <= result['onset'][0]+3):
        return result
    gaps = (7, 5) if short else (15, 12)
    first = peak-max(gaps)
    if first < 0 or peak+1 >= len(paths):
        return result
    if result['onset'] != [int(f.stem) for f in paths[peak:peak+2]]:
        return result
    section = paths[first:peak+2]
    if any(int(b.stem)-int(a.stem) != 1 for a, b in zip(section, section[1:])):
        return result
    images = native_frames(video, roi, section)
    if not images:
        return result
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in images]
    crossings = [native_crossing(images, gray, peak-first-gap, len(images)-1, short) for gap in gaps]
    if None in crossings or abs(crossings[0]-crossings[1]) > 1:
        return result
    start = first+max(crossings)
    if start < len(prefix) or not 1 <= peak-start <= (3 if short else 9):
        return result
    begin = max(0, start-3)
    digit = contact_at(paths[begin:peak+7], start-begin, peak-begin)
    if result['driver'] is not None and digit != result['driver']:
        return result
    if digit is None and obs.get('measured') != result['onset']:
        return result
    return dict(result, onset=[int(f.stem) for f in paths[start:start+2]], driver=digit,
                nativeSlipReview=dict(previousOnset=result['onset'], previousDriver=result['driver'],
                                      referenceOnsets=[int(section[i].stem) for i in crossings]))
