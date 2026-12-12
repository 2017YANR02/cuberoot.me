"""Verify a missed layer stroke in registered, consecutive native exposures."""
from dataclasses import dataclass
from functools import lru_cache

import cv2
import numpy as np

from opening_native_slip import native_frames
from opening_pickup import materials, resting_cluster
from opening_precontact import DIGITS, chain, native_proposals


@dataclass(eq=False)
class Patch:
    color: int
    center: np.ndarray
    area: float


def sticker_regions(labels, cluster):
    if cluster is None:
        return []
    center, pitch = cluster
    x, y = np.maximum(0, (center-7*pitch).astype(int))
    end_x, end_y = np.minimum(labels.shape[1::-1], np.ceil(center+7*pitch).astype(int))
    crop = labels[y:end_y, x:end_x]
    patches = []
    for color in range(1, 7):
        contours, _ = cv2.findContours((crop == color).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for contour in contours:
            area = cv2.contourArea(contour)
            if not max(7, .06*pitch**2) < area < 7*pitch**2:
                continue
            if area <= .44*cv2.contourArea(cv2.convexHull(contour)):
                continue
            bx, by, w, h = cv2.boundingRect(contour)
            if bx == 0 or by == 0 or bx+w == crop.shape[1] or by+h == crop.shape[0]:
                continue
            moments = cv2.moments(contour)
            point = np.array([moments['m10'], moments['m01']])/area + [x, y]
            patches.append(Patch(color, point, area))
    return patches if len(patches) <= 96 else []


def closest(patch, others, reach):
    best, score = None, float('inf')
    for other in others:
        ratio = other.area/patch.area
        if other.color != patch.color or not .41 < ratio < 2.45:
            continue
        dist = np.linalg.norm(other.center-patch.center)/reach
        cost = dist + .23*abs(np.log(ratio))
        if dist < 1 and cost < score:
            best, score = other, cost
    return best


def body_registration(patch, neighbors, following, pitch):
    pairs = []
    for neighbor in neighbors:
        if neighbor is patch:
            continue
        found = closest(neighbor, following, 2.05*pitch)
        if found is not None and closest(found, neighbors, 2.05*pitch) is neighbor:
            pairs.append((neighbor, found))
    if len(pairs) < 4:
        return None
    src = np.array([a.center for a, _ in pairs])
    dst = np.array([b.center for _, b in pairs])
    fit, valid = cv2.estimateAffine2D(src, dst, ransacReprojThreshold=max(1., .29*pitch))
    if fit is None or np.linalg.det(fit[:, :2]) <= 0:
        return None
    scales = np.linalg.svd(fit[:, :2], compute_uv=False)
    if scales.min() < .55 or scales.max() > 1.82:
        return None
    keep = valid.ravel().astype(bool)
    if keep.sum() < 4 or len({a.color for (a, _), good in zip(pairs, keep) if good}) < 3:
        return None
    hull = cv2.convexHull(src[keep].astype('float32'))
    if cv2.contourArea(hull) < .65*pitch**2:
        return None
    return fit


def changed_slot(tables):
    """A tracked sticker takes a different neighbor's position after two intervals."""
    prior, now, first, second = tables
    for patch in now:
        if patch.color == 2 or patch.area < 25:
            continue
        pitch = np.sqrt(patch.area)
        neighbors = [r for r in now if .24 < r.area/patch.area < 5.5
                     and np.linalg.norm(r.center-patch.center) < 5.5*pitch]
        neighbors = [r for r in neighbors if any(k.color != r.color and np.linalg.norm(k.center-r.center) < 2.6*pitch for k in neighbors)]
        if len(neighbors) < 6:
            continue
        displacement = []
        for frame in (prior, first, second):
            tracked = closest(patch, frame, 2.8*pitch)
            if tracked is None:
                break
            fit = body_registration(patch, neighbors, frame, pitch)
            if fit is None:
                break
            displacement.append((tracked.center - fit @ np.r_[patch.center, 1])/pitch)
        if len(displacement) != 3:
            continue
        pre, move, follow = displacement
        step, end = np.linalg.norm(move), np.linalg.norm(follow)
        if np.linalg.norm(pre) > .42 or step < .38 or end < max(1., 1.25*step) or move @ follow < .8*step*end:
            continue
        if any(r.color != patch.color and np.linalg.norm(fit @ np.r_[r.center, 1]-tracked.center) < .70*pitch
               for r in neighbors):
            return True
    return False


def transported_colors(first, second, pad, dest, pitch):
    # Two colored surfaces must exchange pixels along the measured pad path.
    # A disappearing sticker covered by a skin-colored finger cannot vote.
    h, w = first.shape
    x, y = np.maximum(0, np.floor(pad-2.5*pitch)).astype(int)
    right, bottom = np.minimum([w, h], np.ceil(pad+2.5*pitch)).astype(int)
    region = first[y:bottom, x:right]
    yy, xx = np.nonzero((region > 0) & (region != 2) & (region != 6))
    xx, yy = xx+x, yy+y
    keep = (xx-pad[0])**2+(yy-pad[1])**2 < (2.5*pitch)**2
    xx, yy = xx[keep], yy[keep]
    color = first[yy, xx]
    lost = color != second[yy, xx]
    votes = set()
    for fraction in (.45, .70, 1.):
        dx, dy = np.rint(fraction*(dest-pad)).astype(int)
        ex, ey = xx+dx, yy+dy
        valid = (ex >= 0) & (ey >= 0) & (ex < w) & (ey < h)
        ex, ey = ex.clip(0, w-1), ey.clip(0, h-1)
        before = first[ey, ex]
        evidence = valid & lost & (second[ey, ex] == color) & (before != color) & (before != 0) & (before != 2)
        values, counts = np.unique(color[evidence], return_counts=True)
        votes.update(values[counts > .025*pitch**2])
    return votes


def driving_pad(poses, paths, size, cluster, labels):
    if cluster is None:
        return None
    center, pitch = cluster
    winners = []
    for view in ('original', 'reflected'):
        tracks = {}
        for digit in DIGITS:
            joints = [chain(poses.get(f.stem, {}).get(view, {}), digit, size)[-2:] for f in paths]
            if np.isfinite(joints).all():
                tracks[digit] = np.array([.8*q[1]+.2*q[0] for q in joints])
        active = []
        for digit, pads in tracks.items():
            pre, move, follow = np.diff(pads, axis=0)
            step, end = np.linalg.norm(move), np.linalg.norm(follow)
            if (np.linalg.norm(pads[1]-center) > 6*pitch or np.linalg.norm(pre) > .45*pitch
                    or min(step, end) < .65*pitch or move @ follow < .60*step*end):
                continue
            if not any(other != digit and np.max(np.linalg.norm(np.diff(q[1:], axis=0), axis=1)) < .45*min(step,end)
                       for other, q in tracks.items()):
                continue
            colors = [transported_colors(a, b, u, v, pitch)
                      for a, b, u, v in zip(labels, labels[1:], pads[1:], pads[2:])]
            if colors[0] & colors[1] and len(colors[0] | colors[1]) >= 2:
                active.append(digit)
        if len(active) != 1:
            return None
        winners.append(active[0])
    return winners[0] if winners[0] == winners[1] else None


def review_sticker_exchange(obs, result, source, roi, *, disputed_frame=None):
    if disputed_frame is None and (result.get('onset') is not None or set(result) != {'onset', 'driver'}):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    if not 4 <= len(paths) <= 40 or any(int(b.stem) != int(a.stem)+1 for a, b in zip(paths, paths[1:])):
        return result
    first = max(1, len(prefix))
    frames = range(first, len(paths)-2)
    if disputed_frame is not None:
        frames = [i for i in frames if int(paths[i].stem) == disputed_frame]
    if not frames:
        return result
    images = native_frames(source, roi, paths)
    if not images:
        return result

    @lru_cache(None)
    def cluster(i):
        return resting_cluster(images[i])

    @lru_cache(None)
    def layout(i):
        return materials(images[i], for_layout=True)

    @lru_cache(None)
    def labels(i):
        return materials(images[i])

    poses = None
    for i in frames:
        group = range(i-1, i+3)
        if cluster(i) is None:
            continue
        digit = None
        if disputed_frame is None:
            if poses is None:
                poses = native_proposals(paths)
            digit = driving_pad(poses, paths[i-1:i+3], np.array(images[i].shape[1::-1]),
                                cluster(i), [labels(j) for j in range(i, i+3)])
        if digit or changed_slot([sticker_regions(layout(j), cluster(i)) for j in group]):
            return dict(result, onset=[int(f.stem) for f in paths[i:i+2]], driver=digit,
                        stickerExchange={'evidence': 'pad-and-sticker-transport' if digit else 'registered-slot-change'})
    return result
