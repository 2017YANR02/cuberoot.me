"""Recover a stationary, nearly face-on scramble before pickup.

Use original camera coordinates throughout. A drifting crop is not evidence
of a turn. There must be a single grid supported by separate frames, followed
by motion at that same position. Reject ambiguous or oblique openings.
"""
from __future__ import annotations
import cv2 as cv
import numpy as np


def votes(frame):
    h, s, v = cv.split(cv.cvtColor(frame, cv.COLOR_BGR2HSV))
    d = np.abs(h.astype(np.float32)[:, :, None] - np.float32([0, 60, 30, 15, 110]))
    d = np.minimum(d, 180 - d)
    hue = np.maximum(0, np.minimum(1, 2 - d / np.float32([7, 16, 8, 7, 17])))
    sat = np.clip((s.astype(np.float32) - 36) / 90, 0, 1)
    color = hue * sat[:, :, None]
    neutral = np.clip((v.astype(np.float32) - 125) / 84, 0, 1) * (1 - np.clip((s.astype(np.float32) - 22) / 52, 0, 1))
    return np.dstack((neutral, color)) * np.clip((v.astype(np.float32) - 55) / 75, 0, 1)[:, :, None]


def grid_points(order, length, tilt):
    coord = (np.arange(order, dtype=np.float32) + .5) / order - .5
    points = np.stack(np.meshgrid(coord, coord), axis=-1).reshape(-1, 2)
    c, s = np.cos(tilt), np.sin(tilt)
    return length * (points @ np.float32([[c, s], [-s, c]]))


def templates(initial):
    faces = np.stack([np.rot90(initial, k, axes=(1, 2)) for k in range(4)])
    patterns = np.eye(6, dtype=np.float32)[faces].reshape(24, -1)
    return patterns


def search(frame, initial, width, center):
    """Coarse matching against the simulated faces in 24 orientations."""
    n = initial.shape[1]
    ratio = 4*n / width
    h, w = np.rint(np.array(frame.shape[:2]) * ratio).astype(int)
    rgb = cv.resize(frame, (w, h), interpolation=cv.INTER_AREA)
    fields = votes(rgb)
    table = templates(initial)
    x, y = center * ratio
    xs = np.arange(max(0, int(x-1.55*4*n)), min(w, int(x+1.55*4*n)), 2)
    ys = np.arange(max(0, int(y-1.55*4*n)), min(h, int(y+1.55*4*n)), 2)
    centers = np.stack(np.meshgrid(xs, ys), axis=-1).reshape(-1, 2)
    if not len(centers):
        return None
    best = None
    for side in np.linspace(.52, 1.12, 7) * width:
        patch = cv.blur(fields, (3, 3))
        for tilt in np.radians(np.arange(-45, 45, 15)):
            offsets = grid_points(n, side*ratio, tilt).round().astype(int)
            q = (centers[:, 1]*w + centers[:, 0])[:, None] + (offsets[:, 1]*w+offsets[:, 0])[None, :]
            # The outer samples must stay inside the same camera patch.
            valid = (np.minimum(centers, [w-1, h-1]-centers) >= np.max(abs(offsets), axis=0)).all(1)
            if not valid.any():
                continue
            rows = patch.reshape(-1, 6)[q[valid]].reshape(-1, n*n*6)
            scores = rows @ table.T / (n*n)
            i, j = np.unravel_index(np.argmax(scores), scores.shape)
            if best is None or scores[i, j] > best[0]:
                best = float(scores[i, j]), (centers[valid][i]+.5)/ratio-.5, float(side), float(tilt), int(j)
    return best


def refine(frame, initial, first):
    score, center, side, angle, which = first
    n = initial.shape[1]
    fields = votes(frame)
    target = templates(initial)[which].reshape(-1, 6)
    radius = max(1, int(.29*side/n))
    fields = cv.blur(fields, (2*radius+1, 2*radius+1))
    def quality(x, y, length, tilt):
        pts = np.rint(grid_points(n, length, tilt)+[x, y]).astype(int)
        if (pts < radius).any() or (pts >= np.array(frame.shape[1::-1])-radius).any():
            return 0.
        rgb = fields[pts[:, 1], pts[:, 0]]
        return float(np.sum(rgb*target) / (n*n))
    best = np.r_[center, side, angle]
    fit = quality(*best)
    for fraction in [.055, .028, .014]:
        for step in np.diag([side, side, side*2, 2.]) * fraction:
            for trial in [best-step, best+step]:
                sc = quality(*trial)
                if sc > fit:
                    fit, best = sc, trial
    return fit, best[:2], best[2], best[3], which


def detect(images, initial, width, fps, center):
    """Require a stationary grid and observe its disappearance on pickup."""
    n = initial.shape[1]
    if len(images) < fps*.55 or n != 4 or width < n*4:
        return
    stride = max(1, round(fps*.22))
    for k in range(stride, len(images)-stride, stride):
        image = images[k]
        best = search(image, initial, width, center)
        if not best or best[0] < .54:
            continue
        fit, xy, length, angle, which = refine(image, initial, best)
        if fit < .72:
            continue
        pts = np.rint(grid_points(n, length, angle)+xy).astype(int)
        radius = max(1, round(.20*length/n))
        patch = np.arange(-radius, radius+1)
        grid = np.stack(np.meshgrid(patch, patch), axis=-1).reshape(1, -1, 2)
        loc = (pts[:, None, :]+grid).reshape(-1, 2)
        if (loc < 0).any() or (loc >= np.array(image.shape[1::-1])).any():
            continue
        def read(a):
            return a[loc[:, 1], loc[:, 0]].reshape(n*n, -1, 3)
        orig = read(image)
        def altered(i):
            delta = cv.absdiff(read(images[i]), orig).max(axis=-1)
            return (delta > 31).mean(axis=1) > .45
        if any(altered(i).sum() > 1 for i in (k-stride, k-stride//2, k+stride//2)):
            continue
        changes = np.array([altered(i).sum() for i in range(k, len(images))])
        # Reject transient hand shadows, compression noise, and a still shot.
        wait = max(2, int(fps*.09))
        on = next((i for i in range(len(changes)-wait) if changes[i]>=n and
                   (changes[i:i+wait]>=n).mean()>=.8 and changes[i:i+2*wait].max()>=n*n//2), None)
        if on is None:
            continue
        first = k + on
        while first > k and altered(first-1).sum() > 1:
            first -= 1
        return dict(x=float(xy[0]), y=float(xy[1]), width=float(length), angle=float(angle),
                    score=round(float(fit), 5), face=which%6, orientation=which//6, sample=k,
                    grid=pts.tolist(), lastStill=first-1, changed=first,
                    impact=changes[max(0, first-k-3):first-k+wait*2].tolist())
