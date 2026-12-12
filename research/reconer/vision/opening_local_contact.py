"""Check a disputed release against native sticker and pad tracks from the same exposures."""
from collections import defaultdict

import cv2
import numpy as np

from opening_native_slip import native_frames, sticker_corners
from opening_occluded_contact import tracked_joints
from opening_sticker_proposal import review_missing_turn
from opening_precontact import DIGITS, chain, material_masks, native_proposals


def disputed(result):
    if result.get('onset') is None:
        return True
    bilateral = result.get('bilateralReview', {})
    # This review is for a named hand without anatomical finger support. Preserve
    # decisions already independently resolved by another contact or timing review.
    return (result.get('driver') in DIGITS and bool(bilateral.get('finger')) and
            not any(bilateral['finger'].values()) and
            not set(result).difference({'onset', 'driver', 'votes', 'previousReview',
                                       'pairReview', 'bilateralReview'}))


def track(gray, following, points):
    args = dict(winSize=(17, 17), maxLevel=3)
    dst, ok, _ = cv2.calcOpticalFlowPyrLK(gray, following, points, None, **args)
    back, seen, _ = cv2.calcOpticalFlowPyrLK(following, gray, dst, None, **args)
    return dst, (ok & seen).ravel().astype(bool) & (np.linalg.norm(points-back, axis=1) < 1.)


def relative(gray, following, features):
    points, span = features
    dst, good = track(gray, following, points)
    held = good & (points[:, 1] >= np.percentile(points[:, 1], 68))
    top = good & (points[:, 1] <= np.percentile(points[:, 1], 40))
    if min(held.sum(), top.sum()) < 8:
        return None
    body, inliers = cv2.estimateAffinePartial2D(points[held], dst[held], ransacReprojThreshold=1.5)
    if body is None or inliers.sum() < 6:
        return None
    residual = dst - (points @ body[:, :2].T + body[:, 2])
    noise = np.median(np.linalg.norm(residual[held], axis=1))
    pts, vec = points[top], residual[top]
    # Measure two spatially separated patches in the held body's reference frame.
    left = pts[:, 0] < np.median(pts[:, 0])
    if min(left.sum(), (~left).sum()) < 3 or np.ptp(pts[:, 0]) < .2*span:
        return None
    travel = min(np.median(np.linalg.norm(vec[side], axis=1)) for side in (left, ~left))
    return travel, noise, pts, vec, body


def departure(images, gray, first, last):
    starts = []
    # Overlapping reference windows keep long-baseline occlusions local. Each
    # proposal needs independently tracked corners from a second resting exposure.
    for ref in range(max(0, first-8), last-5, 3):
        features = sticker_corners(images[ref], gray[ref])
        if features is None:
            continue
        span = features[1]
        curve = []
        for t in range(ref+1, min(len(gray), ref+16, last+7)):
            sample = relative(gray[ref], gray[t], features)
            curve.append((sample[0], sample[1]) if sample is not None else (np.nan, np.nan))
        curve = np.asarray(curve)
        threshold = max(2., .006*span)
        for j in range(2, len(curve)-4):
            signal, noise = curve[j:j+5].T
            if (np.max(curve[j-2:j, 0]) < threshold and min(signal[:3]) >= threshold
                    and np.all(signal[:3] > 1.4*noise[:3]) and np.max(signal) > 3*threshold):
                index = ref+j
                if first <= index <= last:
                    starts.append((index, ref))
                break
    if not starts or max(i for i, _ in starts)-min(i for i, _ in starts) > 2:
        return None
    return max(i for i, _ in starts) if len(starts) >= 2 else None


def moving_pad(images, gray, paths, start):
    before = start-2
    if before < 1:
        return None
    end = min(len(images), start+7)
    poses = native_proposals(paths[before-1:end])
    votes = {}
    size = np.array(gray[0].shape[::-1])
    skin = {i: material_masks(images[i][:, :, ::-1])[0].astype('uint8')
            for i in range(before, end)}
    for i in range(before, min(start+2, end)):
        features = sticker_corners(images[i], gray[i])
        if features is None:
            continue
        span = features[1]
        view = poses.get(paths[i].stem, {})
        previous = poses.get(paths[i-1].stem, {}).get('original', {})
        intervals = {}
        for digit in DIGITS:
            joints = chain(view.get('original', {}), digit, size)
            old = chain(previous, digit, size)
            mirror = chain(view.get('reflected', {}), digit, size)
            if not all(np.isfinite(q).all() for q in (old, joints, mirror)):
                continue
            tol = max(2., .45*np.linalg.norm(joints[0]-joints[1]))
            if (np.linalg.norm(mirror-joints, axis=1).max() > tol or
                    tracked_joints(gray[i-1], gray[i], old[None], joints[None], tol)[0, :3].sum() < 2):
                continue
            pad = .78*joints[3]+.22*joints[2]
            radius = max(3, int(.055*span))
            region = np.zeros_like(skin[i])
            cv2.circle(region, tuple(pad.round().astype(int)), radius, 1, -1)
            interior = region & skin[i]
            if not interior.any() or interior.sum() < .5*region.sum():
                continue
            pads = cv2.goodFeaturesToTrack(gray[i], 20, .003, 3, mask=interior)
            if pads is None or len(pads) < 3:
                continue
            pads = pads[:, 0]
            for j in range(max(i+2, start+2), end):
                if j not in intervals:
                    intervals[j] = relative(gray[i], gray[j], features)
                sample = intervals[j]
                if sample is None:
                    continue
                _, noise, points, vec, body = sample
                distance = np.linalg.norm(points-pad, axis=1)
                near = distance < .22*span
                if near.sum() < 3 or distance.min() > .13*span:
                    continue
                layer = np.median(vec[near], axis=0)
                speed = np.linalg.norm(layer)
                if speed < max(3., .014*span, 2.2*noise, .90*np.median(np.linalg.norm(vec, axis=1))):
                    continue
                dst, valid = track(gray[i], gray[j], pads)
                x, y = dst.round().astype(int).T
                valid &= (x>=0)&(x<size[0])&(y>=0)&(y<size[1])
                valid &= skin[j][y.clip(0,size[1]-1),x.clip(0,size[0]-1)].astype(bool)
                after = chain(poses.get(paths[j].stem, {}).get('original', {}), digit, size)
                if not np.isfinite(after).all():
                    continue
                final_pad = .78*after[3]+.22*after[2]
                follows = final_pad - (pad@body[:, :2].T+body[:, 2])
                # A bracing pad stays close to its original position in body
                # coordinates. Skin on the nearby moving sticker can still flow.
                if np.linalg.norm(follows-layer) >= np.linalg.norm(follows):
                    continue
                if (np.linalg.norm(follows-layer) < .95*speed and follows@layer > .8*speed**2
                        and cv2.getRectSubPix(skin[j].astype('float32'), (7, 7), tuple(final_pad)).mean() > .7
                        and tracked_joints(gray[i], gray[j], joints[None], after[None], tol)[0, :3].sum() >= 2):
                    votes.setdefault(digit, set()).add(i)
                    break
                if valid.sum() < max(3, .5*len(pads)):
                    continue
                motion = np.median((dst-pads@body[:, :2].T-body[:, 2])[valid], axis=0)
                if np.linalg.norm(motion-layer) < .6*speed:
                    votes.setdefault(digit, set()).add(i)
                    break
    winners = [d for d, frames in votes.items() if len(frames) >= 2 and min(frames) <= start]
    return winners[0] if len(winners) == 1 and len(votes) == 1 else None


def review_local_contact(obs, result, video, roi):
    if not disputed(result):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    if len(paths) < 11:
        return result
    first, last = len(prefix), len(paths)-5
    if result['onset']:
        peak = next((i for i, f in enumerate(paths) if int(f.stem) == result['onset'][0]), None)
        if peak is None:
            return result
        first, last = max(first, peak-9), min(last, peak)
    # A window may span an entire solve. Only inspect bounded neighborhoods.
    if last < first or last-first > 32:
        return result
    lo = max(0, first-8)
    paths = paths[lo:last+7]
    if any(int(b.stem) != int(a.stem)+1 for a, b in zip(paths, paths[1:])):
        return result
    images = native_frames(video, roi, paths)
    if not images:
        return result
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    start = departure(images, gray, first-lo, last-lo)
    if start is None:
        return result
    driver = moving_pad(images, gray, paths, start)
    if driver is None:
        return result
    return dict(result, onset=[int(f.stem) for f in paths[start:start+2]], driver=driver,
                localContactReview=dict(previousOnset=result['onset'], previousDriver=result['driver']))


def index_rival(result):
    digit = result.get('driver')
    if not result.get('onset') or digit not in ('L2', 'R2') or not disputed(result):
        return None
    rival = 'L2' if digit == 'R2' else 'R2'
    votes = result.get('votes', {})
    # Both index fingers must be credible alternatives to the middle fingers.
    if (min(votes.get(digit, 0), votes.get(rival, 0)) >= .35 and
            min(votes[digit], votes[rival]) > max(votes.get('L3', 0), votes.get('R3', 0))):
        return rival
    return None


def competing_index(result):
    rival = index_rival(result)
    if rival and result['votes'][rival] >= .75*result['votes'][result['driver']]:
        return rival
    return None


def index_pad(joints):
    return .78*joints[3]+.22*joints[2]


def registered_index(crop, whole, digit, size):
    # During flexion the middle MCP and index tip can both disappear. Register
    # the index MCP/PIP and the adjacent middle PIP in the same exposure.
    def landmarks(view, index):
        return np.vstack((chain(view, index, size)[:2], chain(view, index[0]+'3', size)[1]))
    source = landmarks(crop, digit)
    reference = landmarks(whole, digit)
    if not np.isfinite([source, reference]).all():
        return False
    separation = np.linalg.norm(reference[1]-reference[2])
    length = np.linalg.norm(reference[0]-reference[1])
    return (separation > .28*length and length >= 4 and
            np.linalg.norm(source-reference, axis=1).max() < min(.65*separation, .5*length))


def review_competing_indices(obs, result, video, roi):
    rival = competing_index(result)
    if rival is None:
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    peak = next((i for i, f in enumerate(paths) if int(f.stem) == result['onset'][0]), None)
    if peak is None or peak < max(len(prefix), 7) or peak+1 >= len(paths):
        return result
    paths = paths[peak-7:peak+2]
    if (int(paths[-1].stem) != result['onset'][1] or
            any(int(b.stem)-int(a.stem) != 1 for a, b in zip(paths, paths[1:]))):
        return result
    images = native_frames(video, roi, paths)
    if not images:
        return result
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    size = np.array(gray[0].shape[::-1])
    full = native_proposals(paths)
    digit = result['driver']
    braces, withdrawals = [], []
    for i in range(1, 6):
        pose = full.get(paths[i].stem, {})
        before = chain(pose.get('original', {}), digit, size)
        after = chain(full.get(paths[-1].stem, {}).get('original', {}), digit, size)
        if not np.isfinite([before, after]).all():
            continue
        features = sticker_corners(images[i], gray[i])
        if features is None:
            continue
        sample = relative(gray[i], gray[-1], features)
        if sample is None:
            continue
        _, noise, pts, vec, body = sample
        span = features[1]
        pad, end = index_pad(before), index_pad(after)
        near = np.linalg.norm(pts-pad, axis=1) < .22*span
        if near.sum() < 3 or np.linalg.norm(pts-pad, axis=1).min() > .14*span:
            continue
        layer = np.median(vec[near], axis=0)
        speed = np.linalg.norm(layer)
        if speed <= max(2*noise, .012*span):
            continue
        motion = end-(body[:, :2]@pad+body[:, 2])
        tolerance = max(2., .5*np.linalg.norm(before[0]-before[1]))
        if (np.linalg.norm(motion) < .45*speed and
                tracked_joints(gray[i], gray[-1], before[None], after[None], tolerance)[0, :3].sum() >= 2):
            braces.append(i)
        mirror = chain(pose.get('reflected', {}), digit, size)
        preceding = chain(full.get(paths[i-1].stem, {}).get('original', {}), digit, size)
        if not np.isfinite([mirror, preceding]).all():
            continue
        arrived = pts@body[:, :2].T+body[:, 2]+vec
        if (motion@layer < 0 and np.linalg.norm(motion) > .16*span and
                np.linalg.norm(arrived-end, axis=1).min() > .22*span and
                np.linalg.norm(mirror-before, axis=1).max() < tolerance and
                tracked_joints(gray[i-1], gray[i], preceding[None], before[None], tolerance)[0, :3].sum() >= 2):
            withdrawals.append(i)
    if len(braces) >= 2:
        # Reuse the independently timed sticker-and-pad proposal that also runs
        # on missing turns. A neighboring event cannot displace the current one.
        if len(obs['rgb_paths']) > 40:
            return result
        candidate = review_missing_turn(obs, dict(onset=None, driver=None))
        if (candidate['driver'] == rival and
                0 <= result['onset'][0]-candidate['onset'][0] <= 4):
            return dict(result, onset=candidate['onset'], driver=rival,
                        indexContactReview=dict(previousOnset=result['onset'], previousDriver=digit,
                                                evidence='braced-index-and-moving-rival'))
    if len(withdrawals) < 2:
        return result
    driver = following_index(images, gray, paths, full, rival)
    return dict(result, driver=driver,
                indexContactReview=dict(previousDriver=digit, evidence='withdrawn-index',
                                        followingIndex=driver))


def following_index(images, gray, paths, full, digit):
    """Require independent pre-occlusion references for the rival skin patch."""
    size = np.array(gray[0].shape[::-1])
    crops = native_proposals(paths, split=True)
    skin = [material_masks(im[:, :, ::-1])[0].astype('uint8') for im in images]
    votes = {}
    for i in range(1, len(paths)-2):
        j = min(i+4, len(paths)-1)
        features = sticker_corners(images[i], gray[i])
        if features is None:
            continue
        sample = relative(gray[i], gray[j], features)
        if sample is None:
            continue
        _, noise, pts, vec, body = sample
        span = features[1]
        for view, pose in crops.get(paths[i].stem, {}).items():
            source = chain(pose, digit, size)
            if not np.isfinite(source).all() or not registered_index(
                    pose, full.get(paths[i].stem, {}).get('original', {}), digit, size):
                continue
            previous = chain(crops.get(paths[i-1].stem, {}).get(view, {}), digit, size)
            if not np.isfinite(previous[:3]).all():
                continue
            tol = max(2., .5*np.linalg.norm(source[1]-source[0]))
            if tracked_joints(gray[i-1], gray[i], previous[None, :3], source[None, :3], tol).sum() < 2:
                continue
            pad = index_pad(source)
            distance = np.linalg.norm(pts-pad, axis=1)
            near = distance < .22*span
            if near.sum() < 3 or distance.min() > .10*span:
                continue
            layer = np.median(vec[near], axis=0)
            speed = np.linalg.norm(layer)
            if speed < max(3., .012*span, 2*noise):
                continue
            area = np.zeros_like(skin[i])
            cv2.circle(area, tuple(pad.round().astype(int)), max(3, int(.04*span)), 1, -1)
            interior = area & skin[i]
            if interior.sum() < .6*area.sum():
                continue
            points = cv2.goodFeaturesToTrack(gray[i], 32, .003, 3, mask=interior)
            if points is None or len(points) < 4:
                continue
            src = points[:, 0]
            end, good = track(gray[i], gray[j], src)
            tracked = int(good.sum())
            x, y = end.round().astype(int).T
            good &= (x>=0)&(x<size[0])&(y>=0)&(y<size[1])
            good &= skin[j][y.clip(0,size[1]-1), x.clip(0,size[0]-1)].astype(bool)
            # Occluded corners fail the round trip. The surviving skin points
            # must span the pad and individually follow the nearby stickers.
            if good.sum() < max(5, .6*tracked) or np.linalg.norm(np.ptp(src[good], axis=0)) < .04*span:
                continue
            motion = (end-src@body[:, :2].T-body[:, 2])[good]
            follows = np.linalg.norm(motion-layer, axis=1) < .65*speed
            if follows.sum() >= max(4, (2/3)*len(motion)):
                votes.setdefault(view, set()).add(i)
    return digit if any(len(times) >= 2 for times in votes.values()) else None


def moving_sticker_patch(source, target, body, pad, span, colored):
    """Fit a second motion field to moving sticker features close to the pad."""
    residual = target-source@body[:, :2].T-body[:, 2]
    use = (colored & (np.linalg.norm(source-pad, axis=1) < .34*span) &
           (np.linalg.norm(residual, axis=1) > max(2., .007*span)))
    if use.sum() < 4:
        return None
    fit, inliers = cv2.estimateAffinePartial2D(source[use], target[use], ransacReprojThreshold=2.)
    if fit is None or inliers.sum() < 4:
        return None
    points = source[use][inliers.ravel().astype(bool)]
    return points, (fit-body)@np.r_[pad, 1.]


def follows_local_stickers(source, target, body, pad, span, motion, colored):
    patch = moving_sticker_patch(source, target, body, pad, span, colored)
    if patch is None:
        return False
    points, travel = patch
    if np.linalg.norm(points-pad, axis=1).min() > .16*span or np.linalg.norm(np.ptp(points, axis=0)) < .15*span:
        return False
    speed = np.linalg.norm(travel)
    return speed > .012*span and np.linalg.norm(travel-motion) < .6*speed


def tracked_index_skin(gray, skin, pose, previous, digit, size, span):
    joints = chain(pose, digit, size)
    old = chain(previous, digit, size)
    middle_pip = chain(pose, digit[0]+'3', size)[1]
    if not np.isfinite(joints).all() or not np.isfinite(old[:3]).all() or not np.isfinite(middle_pip).all():
        return None
    length = np.linalg.norm(joints[1]-joints[0])
    if length < 4 or np.linalg.norm(joints[1]-middle_pip) <= .28*length:
        return None
    tolerance = max(2., .5*length)
    if tracked_joints(gray[0], gray[1], old[None, :3], joints[None, :3], tolerance).sum() < 2:
        return None
    pad = index_pad(joints)
    mask = np.zeros_like(skin)
    cv2.circle(mask, tuple(pad.round().astype(int)), max(4, int(.05*span)), 1, -1)
    points = cv2.goodFeaturesToTrack(gray[1], 36, .001, 3, mask=mask & skin)
    if points is None or len(points) < 5:
        return None
    return pad, points[:, 0]


def patch_winner(images, paths):
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    size = np.array(gray[0].shape[::-1])
    masks = [material_masks(im[:, :, ::-1]) for im in images]
    skin = [pair[0].astype('uint8') for pair in masks]
    poses = native_proposals(paths)
    votes = defaultdict(list)
    for i in range(1, len(paths)-2):
        features = sticker_corners(images[i], gray[i])
        if features is None:
            continue
        pts, span = features
        pose = poses.get(paths[i].stem, {}).get('original', {})
        previous = poses.get(paths[i-1].stem, {}).get('original', {})
        pads = {d: tracked_index_skin(gray[i-1:i+1], skin[i], pose, previous, d, size, span)
                for d in ('L2', 'R2')}
        if not any(value is not None for value in pads.values()):
            continue
        _, sat, val = cv2.split(cv2.cvtColor(images[i], cv2.COLOR_BGR2HSV))
        colors = cv2.blur((masks[i][1] | ((sat < 25) & (val > 140))).astype(np.float32), (7, 7))
        for j in range(max(i+2, len(paths)-2), len(paths)):
            end, ok = track(gray[i], gray[j], pts)
            src, dst = pts[ok], end[ok]
            if len(src) < 10:
                continue
            body, keep = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=1.4)
            if body is None or keep.sum() < 6:
                continue
            x, y = src.round().astype(int).T
            colored = colors[y, x] > .35
            for digit, value in pads.items():
                if value is None:
                    continue
                pad, corners = value
                target, good = track(gray[i], gray[j], corners)
                x, y = target.round().astype(int).T
                good &= (x >= 0) & (x < size[0]) & (y >= 0) & (y < size[1])
                good &= skin[j][y.clip(0, size[1]-1), x.clip(0, size[0]-1)].astype(bool)
                if good.sum() < 5:
                    continue
                movement = np.median((target-corners@body[:, :2].T-body[:, 2])[good], axis=0)
                if follows_local_stickers(src, dst, body, pad, span, movement, colored):
                    votes[digit].append((i, j))
    if len(votes) == 1:
        digit, intervals = next(iter(votes.items()))
        starts, ends = zip(*intervals)
        if len(set(starts)) >= 2 and len(set(ends)) >= 2:
            return digit
    return None


def review_index_patch(obs, result, video, roi):
    rival = index_rival(result)
    if rival is None:
        return result
    paths = [*obs.get('prefix_paths', []), *obs['rgb_paths']]
    peak = next((i for i, path in enumerate(paths) if int(path.stem) == result['onset'][0]), None)
    if peak is None or peak < 5 or peak+1 >= len(paths):
        return result
    paths = paths[peak-5:peak+2]
    if (int(paths[-1].stem) != result['onset'][1] or
            any(int(b.stem)-int(a.stem) != 1 for a, b in zip(paths, paths[1:]))):
        return result
    images = native_frames(video, roi, paths)
    if images and patch_winner(images, paths) == rival:
        return dict(result, driver=rival, indexContactReview=dict(previousDriver=result['driver'],
                                                                  evidence='local-sticker-and-skin-motion'))
    return result


def departure_review_kind(result):
    if result.get('driver') not in ('L2', 'R2') or not result.get('onset'):
        return None
    if result.get('indexContactReview', {}).get('evidence') == 'local-sticker-and-skin-motion':
        return 'pad'
    initial = {'driver', 'onset', 'votes', 'bilateralReview', 'pairReview', 'previousReview', 'padFollowReview'}
    if result.keys() <= initial and not any(result.get('bilateralReview', {}).get('finger', {}).values()):
        return 'face'
    return None


def sustained_displacement(curve, threshold):
    # Each sample starts one exposure after the reference. Return the last
    # resting exposure only if the next three measurements stay above noise.
    for i in range(2, len(curve)-2):
        tail = np.asarray(curve[i:i+3])
        if (np.isfinite(curve[i-2:i+3]).all() and max(abs(x) for x in curve[i-2:i]) < .75*threshold
                and min(tail) >= threshold and tail[-1] > tail[0]):
            return i
    return None


def patch_departure(images, gray, ref, end, points, span, pad):
    dest, good = track(gray[ref], gray[end], points)
    source, target = points[good], dest[good]
    if len(source) < 10:
        return None
    body, support = cv2.estimateAffinePartial2D(source, target, ransacReprojThreshold=1.4)
    if body is None or support.sum() < 6:
        return None
    _, sat, val = cv2.split(cv2.cvtColor(images[ref], cv2.COLOR_BGR2HSV))
    colored = material_masks(images[ref][:, :, ::-1])[1] | ((sat < 25) & (val > 140))
    x, y = source.round().astype(int).T
    patch = moving_sticker_patch(source, target, body, pad, span, cv2.blur(colored.astype('float32'), (7, 7))[y, x] > .35)
    if patch is None:
        return None
    corners, direction = patch
    speed = np.linalg.norm(direction)
    if speed < max(4., .014*span) or np.linalg.norm(corners-pad, axis=1).min() > .18*span:
        return None
    direction = direction/speed
    curve = []
    for t in range(ref+1, end+1):
        dst, visible = track(gray[ref], gray[t], points)
        arrived, seen = track(gray[ref], gray[t], corners)
        if visible.sum() < 6 or seen.sum() < 3:
            return None
        fit, keep = cv2.estimateAffinePartial2D(points[visible], dst[visible], ransacReprojThreshold=1.4)
        if fit is None or keep.sum() < 6:
            return None
        curve.append(np.median(((arrived-corners@fit[:, :2].T-fit[:, 2])@direction)[seen]))
    return sustained_displacement(curve, 2.)


def face_departure(gray, ref, end, points, span, pad):
    y = points[:, 1]
    held = y >= np.percentile(y, 65)
    face = y <= np.percentile(y, 45)
    if np.linalg.norm(points[face]-pad, axis=1).min() > .14*span:
        return None
    left = points[:, 0] < np.median(points[face, 0])
    curve = []
    supported = []
    for t in range(ref+1, min(ref+8, end)+1):
        dst, good = track(gray[ref], gray[t], points)
        fixed, moving = good & held, good & face
        if fixed.sum() < 6 or min((moving & left).sum(), (moving & ~left).sum()) < 4:
            break
        fit, keep = cv2.estimateAffinePartial2D(points[fixed], dst[fixed], ransacReprojThreshold=1.4)
        if fit is None or keep.sum() < 6:
            break
        travel = np.linalg.norm(dst-points@fit[:, :2].T-fit[:, 2], axis=1)
        curve.append(np.median(travel[moving]))
        supported.append(np.median(travel[fixed]) < 1.5 and
                         min(np.median(travel[moving & side]) for side in (left, ~left)) > 1.)
    onset = sustained_displacement(curve, 2.)
    return onset if onset is not None and all(supported[onset:onset+3]) else None


def review_pad_departure(obs, result, video, roi):
    kind = departure_review_kind(result)
    if kind is None or obs.get('corner_start') or obs.get('measured'):
        return result
    paths = [*obs.get('prefix_paths', []), *obs['rgb_paths']]
    onset = result['onset']
    peak = next((i for i, f in enumerate(paths) if int(f.stem) == onset[0]), None)
    if peak is None or peak < 5 or peak+1 >= len(paths):
        return result
    paths = paths[max(0, peak-16):peak+2]
    if int(paths[-1].stem) != onset[1] or any(int(b.stem)-int(a.stem) != 1 for a, b in zip(paths, paths[1:])):
        return result
    images = native_frames(video, roi, paths)
    if not images:
        return result
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    size = np.array(gray[0].shape[::-1])
    poses = native_proposals(paths)
    votes = []
    for ref in range(len(paths)-5):
        joints = chain(poses.get(paths[ref].stem, {}).get('original', {}), result['driver'], size)
        if not np.isfinite(joints[2:]).all():
            continue
        features = sticker_corners(images[ref], gray[ref])
        if features is None:
            continue
        args = (gray, ref, len(paths)-1, *features, index_pad(joints))
        lag = patch_departure(images, *args) if kind == 'pad' else face_departure(*args)
        if lag is not None:
            votes.append(int(paths[ref+lag].stem))
    if len(votes) < 2 or max(votes)-min(votes) > 2:
        return result
    frame = max(votes)
    if not int(obs['rgb_paths'][0].stem) <= frame < onset[0]:
        return result
    return dict(result, onset=[frame, frame+1], padDepartureReview=dict(
        previousOnset=onset, evidence=kind, referenceStarts=votes))
