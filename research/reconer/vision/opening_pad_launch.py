"""Verify an unresolved opening from material motion near the hand."""
import cv2
import numpy as np

from opening_native_slip import native_frames
from opening_pickup import materials
from opening_precontact import DIGITS, chain, native_proposals
from opening_sticker_exchange import body_registration, closest, sticker_regions


def hand_center(poses, paths, size):
    points = [chain(poses.get(f.stem, {}).get('original', {}), digit, size)[-1]
              for f in paths for digit in DIGITS]
    visible = [point for point in points if np.isfinite(point).all()]
    return np.median(visible, axis=0) if visible else None


def row_departure(images, center, pitch):
    """Track two spatially separate sticker surfaces back to rest and through launch."""
    x, y = np.maximum(0, (center-5*pitch).astype(int))
    right, bottom = np.minimum(images[1].shape[1::-1], (center+5*pitch).astype(int))
    crops = [im[y:bottom, x:right] for im in images]
    labels = materials(crops[1], for_layout=True)
    mask = cv2.dilate(((labels > 0) & (labels != 2) & (labels != 6)).astype('uint8'),
                      np.ones((3, 3), np.uint8))
    labs = [cv2.cvtColor(im, cv2.COLOR_BGR2Lab) for im in crops]
    sites = [cv2.goodFeaturesToTrack(ch, 170, .005, max(2., .12*pitch), mask=mask)
             for ch in cv2.split(labs[1])]
    sites = [s[:, 0] for s in sites if s is not None]
    if not sites:
        return False
    src = np.unique(np.concatenate(sites), axis=0)
    opts = dict(winSize=(max(7, round(.75*pitch)//2*2+1),)*2, maxLevel=3)
    valid = np.ones(len(src), bool)
    destinations = []
    for j in (0, 2, 3):
        dst, found, _ = cv2.calcOpticalFlowPyrLK(labs[1], labs[j], src, None, **opts)
        back, seen, _ = cv2.calcOpticalFlowPyrLK(labs[j], labs[1], dst, None, **opts)
        valid &= (found & seen).ravel().astype(bool) & (np.linalg.norm(back-src, axis=1) < max(1., .09*pitch))
        destinations.append(dst)
    src = src[valid]
    if len(src) < 16:
        return False
    for angle in np.arange(12)*np.pi/6:
        axis = src @ [np.cos(angle), np.sin(angle)]
        held = axis < np.percentile(axis, 42)
        layer = axis > np.percentile(axis, 56)
        anchors = src[held]
        if len(anchors) < 5 or cv2.contourArea(cv2.convexHull(anchors)) < .2*pitch**2:
            continue
        residuals = []
        for dst in destinations:
            fit, good = cv2.estimateAffinePartial2D(anchors, dst[valid][held], ransacReprojThreshold=max(.65, .055*pitch))
            if fit is None or good.mean() < .70:
                break
            residuals.append((dst[valid]-src@fit[:, :2].T-fit[:, 2])/pitch)
        if len(residuals) != 3 or layer.sum() < 5:
            continue
        pre, first, later = residuals
        direction = np.median(first[layer], axis=0)
        step = np.linalg.norm(direction)
        if step < .03:
            continue
        direction /= step
        matched = (layer & (np.linalg.norm(pre, axis=1) < max(.08, .45*step))
                   & (first@direction > .5*step) & (later@direction > .8*step))
        if matched.sum() >= max(10, .45*layer.sum()) and np.ptp(src[matched], axis=0).max() >= pitch:
            initial_step = np.median(first[matched]@direction)
            if initial_step >= .15 and np.median(later[matched]@direction) > initial_step+.02:
                return True
    return False


def loaded_digit(tables, poses, paths, size, center, *, preparation=(), previous_driver=None):
    """A returning pad reaches a resting sticker and follows its registered displacement."""
    prior, now, first, later = tables
    for patch in now:
        pitch = np.sqrt(patch.area)
        if patch.color in (2, 6) or pitch < 5 or np.linalg.norm(patch.center-center) > 2*pitch:
            continue
        neighbors = [r for r in now if .18 < r.area/patch.area < 6
                     and np.linalg.norm(r.center-patch.center) < max(5*pitch, .162*size[1])]
        displacement = []
        for frame in (prior, first, later):
            other = closest(patch, frame, 2.8*pitch)
            fit = body_registration(patch, neighbors, frame, pitch)
            if fit is None or other is None:
                break
            displacement.append((other.center-fit@np.r_[patch.center, 1])/pitch)
        if len(displacement) != 3:
            continue
        pre, move, end = displacement
        step, travel = np.linalg.norm(move), np.linalg.norm(end)
        if np.linalg.norm(pre) > .20 or step < .36 or travel < max(.9, 1.3*step) or move@end < .8*step*travel:
            continue
        if previous_driver:
            # Follow the eventual contact sticker back to the reported start.
            # Its excursion throughout preparation must stay below launch travel.
            preparation_centers = []
            for _, frame in preparation:
                other = closest(patch, frame, 2.8*pitch)
                fit = body_registration(patch, neighbors, frame, pitch)
                if other is None or fit is None or np.linalg.norm(
                        other.center-fit@np.r_[patch.center, 1]) >= min(1/3, .75*step)*pitch:
                    break
                preparation_centers.append(other.center)
            if not preparation or len(preparation_centers) != len(preparation):
                continue
        winners = []
        for view in ('original', 'reflected'):
            tracks = {}
            for digit in DIGITS:
                tips = [chain(poses.get(f.stem, {}).get(view, {}), digit, size)[-1] for f in paths]
                if np.isfinite(tips).all():
                    tracks[digit] = np.array(tips)
            active = []
            for digit, tips in tracks.items():
                approach = np.linalg.norm(tips[0]-patch.center)-np.linalg.norm(tips[1]-patch.center)
                if approach < .30*pitch or np.linalg.norm(tips[1]-patch.center) > pitch:
                    continue
                if previous_driver:
                    if digit != previous_driver:
                        continue
                    # A genuine separate stroke must not be replaced by a later
                    # contact. Require this pad to lift away and then return.
                    previous = np.array([chain(poses.get(f.stem, {}).get(view, {}), digit, size)[-1]
                                         for f, _ in preparation])
                    if not np.isfinite(previous).all():
                        continue
                    distance = np.linalg.norm(previous-preparation_centers, axis=1)
                    if distance.max()-max(distance[0], np.linalg.norm(tips[1]-patch.center)) < .5*pitch:
                        continue
                support = tracks.get(DIGITS[DIGITS.index(digit)^1])
                if support is None:
                    continue
                relative = (tips-support)/pitch
                if ((relative[2]-relative[1])@move > .05*step and
                        (relative[3]-relative[1])@end > .45*travel):
                    active.append(digit)
            if len(active) == 1:
                winners.append(active[0])
        if len(winners) == 2 and winners[0] == winners[1]:
            return winners[0]
    return None


def review_pad_launch(obs, result, source, roi):
    missing = result == {'onset': None, 'driver': None}
    first = obs['rgb_paths'][0]
    evidence = result.get('bilateralReview', {})
    driver = result.get('driver')
    votes = result.get('pairReview', {}).get('votes', {})
    disputed = driver and votes and max(votes, key=votes.get) != driver
    weak_edge = (result.get('onset') and result['onset'][0] == int(first.stem) and (driver is None or disputed)
                 and evidence and not any(evidence['hand']) and not any(evidence['finger'].values())
                 and result.keys() <= {'onset', 'driver', 'votes', 'previousReview', 'pairReview', 'bilateralReview'})
    if not (missing or weak_edge):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    if not prefix or len(paths) > 40 or any(int(b.stem) != int(a.stem)+1 for a, b in zip(paths, paths[1:])):
        return result
    images = native_frames(source, roi, paths)
    if not images:
        return result
    poses = None
    size = np.array(images[0].shape[1::-1])
    for i in range(len(prefix), min(len(paths)-3, len(prefix)+8)):
        if missing:
            # A repeated exposure cannot confirm continued motion. Advance the
            # confirmation image, keeping the first departure in source frame time.
            local_delta = cv2.absdiff(images[i+1], images[i+2]).mean()
            if local_delta >= 1.5 or cv2.absdiff(images[i], images[i+1]).mean() <= 3:
                continue
        if poses is None:
            poses = native_proposals(paths)
        center = hand_center(poses, paths[i-1:i+2], size)
        if center is None:
            continue
        area = (center, size[1]*.081)
        now = sticker_regions(materials(images[i], for_layout=True), area)
        if missing:
            nearby = [q for q in now if q.color not in (2, 6) and
                      np.linalg.norm(q.center-center) < max(.12*size[1], 2.5*np.sqrt(q.area))]
            if len({q.color for q in nearby}) < 2:
                continue
            origin = np.median([q.center for q in nearby], axis=0)
            pitch = np.median([np.sqrt(q.area) for q in nearby])
            if pitch < 5 or not row_departure([images[j] for j in (i-1, i, i+1, i+3)], origin, pitch):
                continue
            digit = None
        else:
            tables = [now if j == i else sticker_regions(materials(images[j], for_layout=True), area)
                      for j in range(i-1, i+3)]
            preparation = []
            if driver:
                preparation = [(paths[j], sticker_regions(materials(images[j], for_layout=True), area))
                               for j in range(len(prefix), i)]
            digit = loaded_digit(tables, poses, paths[i-1:i+3], size, center,
                                 preparation=preparation, previous_driver=driver)
            if digit is None:
                continue
        return dict(result, onset=[int(f.stem) for f in paths[i:i+2]], driver=digit,
                    padLaunchReview=dict(previousOnset=result['onset'], evidence=(
                        'registered-row-after-repeat' if missing else 'loaded-pad-and-sticker')))
    return result
