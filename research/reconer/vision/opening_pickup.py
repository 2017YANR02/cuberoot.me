"""Disambiguate a pickup from layer motion in registered native exposures."""

import cv2
import numpy as np

from opening_native_slip import native_frames
from opening_precontact import chain, native_proposals
from opening_rigid_cube import same_cube_through_pickup, static_stickers, sticker_patches


def unconfirmed_pickup(result):
    bilateral = result.get('bilateralReview', {})
    return (result.get('onset') is not None and bool(bilateral)
            and not any(bilateral['hand']) and not any(bilateral['finger'].values())
            and result.keys() <= {'onset', 'driver', 'votes', 'pairReview', 'previousReview', 'bilateralReview'})


def materials(image, *, for_layout=False):
    hue, sat, val = cv2.split(cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2HSV))
    floors = (125, 155, 110, 95, 100) if for_layout else (150, 178, 125, 110, 105)
    bands = ((hue < 9) | (hue > 165), (hue >= 9) & (hue < 21),
             (hue >= 21) & (hue < 40), (hue >= 40) & (hue < 91), (hue >= 91) & (hue < 150))
    result = np.zeros(hue.shape, np.uint8)
    for label, (band, floor) in enumerate(zip(bands, floors), 1):
        result[band & (sat > floor) & (val > (22 if for_layout else 32))] = label
    result[(sat < 35) & (val > (100 if for_layout else 120))] = 6
    return result


def resting_cluster(image):
    labels = materials(image, for_layout=True)
    centers, sizes, colors = [], [], []
    for color in range(1, 7):
        contours, _ = cv2.findContours((labels == color).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for c in contours:
            area = cv2.contourArea(c)
            if not .00011 * labels.size < area < .03 * labels.size:
                continue
            w, h = cv2.minAreaRect(c)[1]
            if min(w, h) < max(3, .12 * max(w, h)) or area < max(.57*w*h, .81*cv2.contourArea(cv2.convexHull(c))):
                continue
            m = cv2.moments(c)
            centers.append([m['m10']/m['m00'], m['m01']/m['m00']])
            sizes.append(np.sqrt(area))
            colors.append(color)
    centers, sizes, colors = map(np.asarray, (centers, sizes, colors))
    best, score = None, 0
    for point, size in zip(centers, sizes):
        near = (np.linalg.norm(centers-point, axis=1) < 3.5*size) & (sizes > .3*size) & (sizes < 2.2*size)
        diversity = len(set(colors[near]))
        if near.sum() >= 5 and diversity >= 3 and near.sum()*diversity > score:
            best = np.median(centers[near], axis=0), np.median(sizes[near])
            score = near.sum()*diversity
    return best


def body_step(image, lab, following, center, pitch):
    hue, sat, val = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    yy, xx = np.ogrid[:sat.shape[0], :sat.shape[1]]
    inside = (xx-center[0])**2 + (yy-center[1])**2 < (4.4*pitch)**2
    mask = inside & (sat > 93) & (val > 31) & ((hue < 10) | (hue > 23))
    mask = cv2.dilate(mask.astype('uint8'), np.ones((5, 5), np.uint8))
    points = cv2.goodFeaturesToTrack(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), 210, .004, max(3., .12*pitch), mask=mask)
    if points is None or len(points) < 12:
        return None
    points = points[:, 0]
    opts = dict(winSize=(15, 15), maxLevel=4)
    dest, seen, _ = cv2.calcOpticalFlowPyrLK(lab, following, points, None, **opts)
    back, valid, _ = cv2.calcOpticalFlowPyrLK(following, lab, dest, None, **opts)
    good = (seen & valid).ravel().astype(bool) & (np.linalg.norm(back-points, axis=1) < 1.7)
    src, dst = points[good], dest[good]
    if len(src) < 10:
        return None
    fit, support = cv2.estimateAffine2D(src, dst, ransacReprojThreshold=max(1.5, .06*pitch))
    if fit is None or support.sum() < 6 or not .35 < np.linalg.det(fit[:, :2]) < 2.8:
        return None
    anchors = support[:, 0].astype(bool)
    if np.linalg.norm(np.ptp(src[anchors], axis=0)) < 1.5*pitch:
        return None
    return fit, np.median((dst-src)[anchors], axis=0)


def exchanges(labels, first, second, center, pitch):
    """Contiguous sticker interior replaced after alignment and still displaced a frame later."""
    base, one, two = labels
    height, width = base.shape
    flags = cv2.WARP_INVERSE_MAP | cv2.INTER_NEAREST
    one = cv2.warpAffine(one, first, (width, height), flags=flags)
    two = cv2.warpAffine(two, second @ np.vstack([first, [0, 0, 1]]), (width, height), flags=flags)
    yy, xx = np.ogrid[:height, :width]
    near = (xx-center[0])**2 + (yy-center[1])**2 < (3.3*pitch)**2
    changes = []
    material_distance = {}
    kernel = np.ones((3, 3), np.uint8)
    for color in range(1, 7):
        interior = cv2.erode((base == color).astype('uint8'), kernel).astype(bool)
        moving = near & interior & (two != 0) & (two != color)
        for arriving in np.unique(one[moving]):
            # Orange includes skin. A reveal is provisional until a neighboring
            # sticker exchange verifies it. An arriving hand supplies no evidence.
            if arriving in (0, 2, color) or (color == 2 and arriving not in (3, 4, 5)):
                continue
            contours, _ = cv2.findContours((moving & (one == arriving)).astype('uint8'),
                                           cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            for contour in contours:
                fraction = cv2.contourArea(contour) / pitch**2
                if fraction >= .015:
                    point = contour[:, 0].mean(axis=0)
                    if arriving not in material_distance:
                        material_distance[arriving] = cv2.distanceTransform((base != arriving).astype('uint8'), cv2.DIST_L2, 5)
                    x, y = point.round().astype(int)
                    if material_distance[arriving][y, x] <= 1.5*pitch:
                        changes.append((fraction, color, arriving, point))
    return changes


def pickup_start(images, reported, *, cluster=None):
    if cluster is None:
        cluster = resting_cluster(images[0])
    if cluster is None:
        return None
    center, pitch = cluster
    origin = center.copy()
    lab = [cv2.cvtColor(im, cv2.COLOR_BGR2Lab) for im in images]
    labels = [materials(im) for im in images]
    steps, changes = [], []
    for i in range(len(images)-1):
        step = body_step(images[i], lab[i], lab[i+1], center, pitch)
        if step is None:
            break
        fit, travel = step
        steps.append((fit, center, travel))
        center = center+travel
        if i < 4 and np.linalg.norm(center-origin) > .18*pitch:
            return None
        if i >= 1:
            first, location, _ = steps[i-1]
            changes.append(exchanges(labels[i-1:i+2], first, fit, location, pitch))
    # Examine intervals preceding the classifier as well. A pre-existing local
    # departure invalidates the interpretation of its peak as an early pickup.
    for i, (current, following) in enumerate(zip(changes, changes[1:])):
        fit, center, _ = steps[i]
        for fraction, color, arriving, point in sorted(current, key=lambda c: -c[0]):
            if fraction < .10:
                break
            destination = fit @ np.r_[point, 1.]
            confirmed = any(area >= .08 and old != 2 and (color != 2 or old == arriving)
                            and np.linalg.norm(next_point-destination) < 1.8*pitch
                            for area, old, _, next_point in following)
            if not confirmed:
                continue
            if i <= reported or np.linalg.norm(steps[i+1][1]-origin) < .4*pitch:
                return None
            return i, pitch, fit, current, color == 2
    return None


def pickup_driver(paths, size, fit, changes, pitch):
    evidence = np.array([point for _, color, _, point in changes if color != 2])
    if not len(evidence):
        return None
    poses = native_proposals(paths)
    winners = []
    for view in ('original', 'reflected'):
        frames = [poses.get(f.stem, {}).get(view, {}) for f in paths]
        candidates = []
        for digit in ('L2', 'L3', 'R2', 'R3'):
            pre, start, end = (chain(frame, digit, size) for frame in frames)
            if not np.isfinite(pre[-2:]).all() or not np.isfinite(start[-2:]).all():
                continue
            if np.linalg.norm(start[-1]-pre[-1]) > 2.5*pitch:
                continue
            gap = np.linalg.norm(evidence-start[-1], axis=1).min()
            if gap > 2*pitch:
                continue
            motion = end[-2:] - (start[-2:] @ fit[:, :2].T + fit[:, 2])
            if not np.isfinite(motion).all() or motion[0] @ motion[1] <= 0:
                continue
            if min(np.linalg.norm(motion, axis=1)) > .45*pitch:
                candidates.append(digit)
        if len(candidates) != 1:
            return None
        winners.extend(candidates)
    return winners[0] if winners[0] == winners[1] else None


def review_pickup(obs, result, source, roi):
    if not unconfirmed_pickup(result) or obs.get('measured') is not None or obs.get('corner_start') is not None:
        return result
    paths = [*obs.get('prefix_paths', []), *obs['rgb_paths']]
    numbers = [int(f.stem) for f in paths]
    if not 12 <= len(paths) <= 40 or any(b != a+1 for a, b in zip(numbers, numbers[1:])):
        return result
    onset = result['onset']
    if onset[0] not in numbers or onset[1] != onset[0]+1:
        return result
    images = native_frames(source, roi, paths)
    if not images:
        return result
    cluster = resting_cluster(images[0])
    if cluster is None:
        return result
    patches = sticker_patches(images[0], *cluster)

    def withdraw(evidence):
        return {**result, 'onset': None, 'driver': None,
                'rigidReview': {'previousOnset': onset, 'previousDriver': result['driver'], 'evidence': evidence}}

    if static_stickers(images, patches, *cluster):
        return withdraw('registered-stationary-stickers')
    hit = pickup_start(images, numbers.index(onset[0]), cluster=cluster)
    if hit is None:
        return result
    i, pitch, fit, changes, reveal = hit
    driver = None if reveal else pickup_driver(paths[i-1:i+2], np.array(images[i].shape[1::-1]), fit, changes, pitch)
    if driver is None and not reveal and same_cube_through_pickup(images, patches):
        return withdraw('unchanged-adjacent-faces')
    return {**result, 'onset': numbers[i:i+2], 'driver': driver,
            'pickupReview': {'previousOnset': onset, 'previousDriver': result['driver'],
                             'evidence': 'sticker-reveal-and-exchange' if reveal else 'neighboring-sticker-exchange'}}
